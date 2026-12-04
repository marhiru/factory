#!/usr/bin/env bun
// Harness da fábrica (regra `olhar-depois-de-renderizar`). Ideia vinda do reelmimic (hooks look-after-render), reescrita para a nossa fábrica.
//   post  Bash que renderizou um vídeo novo em <projeto>/out → folha de contato + varredura de preto/congelado devolvidas ao agente
//         como contexto, e o render fica "pendente de olhar". Read de imagem → marca os renders pendentes como vistos.
//   stop  se a sessão renderizou e nunca olhou uma imagem, manda o agente de volta UMA vez (stop_hook_active libera a segunda parada).
// Só age dentro de uma pasta de projeto da fábrica (factory.yaml no cwd ou acima). Falha ABERTA: erro aqui nunca trava o agente.
// Uso: bun hooks/vf-harness.mjs post|stop   (evento do Claude Code em JSON no stdin). Teste: bun hooks/vf-harness.selftest.mjs
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";

const STATE = process.env.VF_HARNESS_STATE || path.join(os.homedir(), ".cache/vf/harness");
const IMAGE = /\.(png|jpe?g|webp|gif)$/i;
const RENDER_CMD = /remotion\s+render|\bvf\s+(export|render)\b|vf-render-hf|hyperframes[^\n]*\brender\b|render\.mjs|\bmygo\b[^\n]*\brender\b/;
const FRESH_MS = 120_000, STALE_MS = 6 * 3600_000, SCAN_MAX_S = 300;

const audit = (rec) => { try { fs.mkdirSync(STATE, { recursive: true }); fs.appendFileSync(path.join(STATE, "audit.jsonl"), JSON.stringify({ ts: new Date().toISOString(), ...rec }) + "\n"); } catch {} };
const sdir = (session) => path.join(STATE, String(session || "default").replace(/[^\w.-]/g, "_"));
const listPending = (session) => { try { return fs.readdirSync(sdir(session)).filter((f) => f.endsWith(".json")).map((f) => JSON.parse(fs.readFileSync(path.join(sdir(session), f), "utf8"))); } catch { return []; } };
const addPending = (session, p) => { fs.mkdirSync(sdir(session), { recursive: true }); fs.writeFileSync(path.join(sdir(session), `${p.id}.json`), JSON.stringify(p)); };
const clearPending = (session, id) => { try { fs.rmSync(path.join(sdir(session), `${id}.json`)); } catch {} };

const projectRoot = (cwd) => { for (let d = path.resolve(cwd || process.cwd()); ; d = path.dirname(d)) { if (fs.existsSync(path.join(d, "factory.yaml"))) return d; if (path.dirname(d) === d) return null; } };

const walk = (dir, depth, out) => {
  let es; try { es = fs.readdirSync(dir, { withFileTypes: true }); } catch { return; }
  for (const e of es) {
    if (e.name.startsWith(".") || e.name === "tmp" || e.name === "node_modules") continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) { if (depth > 0) walk(p, depth - 1, out); } else if (/\.mp4$/i.test(e.name)) out.push(p);
  }
};
const freshVideos = (root, now) => { const L = []; walk(path.join(root, "out"), 3, L); return L.filter((f) => now - fs.statSync(f).mtimeMs < FRESH_MS).sort((a, b) => fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs); };

const run = (cmd, args) => spawnSync(cmd, args, { encoding: "utf8", maxBuffer: 64 << 20 });
const duration = (f) => parseFloat(run("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f]).stdout) || 0;

const contactSheet = (file, root) => {
  const dur = duration(file), n = Math.min(12, Math.max(2, Math.round(dur))), cols = 4, rows = Math.ceil(n / cols);
  const dir = path.join(root, "out", ".harness"); fs.mkdirSync(dir, { recursive: true });
  const sheet = path.join(dir, `${path.basename(file, path.extname(file))}_sheet.jpg`);
  const r = run("ffmpeg", ["-v", "error", "-y", "-i", file, "-vf", `fps=${(n / Math.max(dur, 0.1)).toFixed(4)},scale=270:-2,tile=${cols}x${rows}`, "-frames:v", "1", "-q:v", "4", sheet]);
  const times = Array.from({ length: n }, (_, i) => ((i + 0.5) * dur / n).toFixed(1));
  return { dur, sheet: r.status === 0 && fs.existsSync(sheet) ? sheet : null, times, cols };
};

const spans = (txt, startRe, endRe) => { const S = [], a = [...txt.matchAll(startRe)].map((m) => +m[1]), b = [...txt.matchAll(endRe)].map((m) => +m[1]); a.forEach((s, i) => S.push([s, b[i] ?? s])); return S; };
const defects = (file, dur) => {
  if (dur > SCAN_MAX_S) return { scanned: false, black: [], frozen: [] };
  const r = run("ffmpeg", ["-v", "info", "-i", file, "-an", "-vf", "blackdetect=d=0.3:pix_th=0.10,freezedetect=n=-60dB:d=2.5", "-f", "null", "-"]);
  const t = r.stderr || "";
  return { scanned: true, black: spans(t, /black_start:([\d.]+)/g, /black_end:([\d.]+)/g), frozen: spans(t, /freeze_start:\s*([\d.]+)/g, /freeze_end:\s*([\d.]+)/g) };
};
const fmt = (L) => L.map(([a, b]) => `${a.toFixed(1)}–${b.toFixed(1)} s`).join(", ");

const post = (e) => {
  const session = e.session_id, root = projectRoot(e.cwd); if (!root) return null;
  const input = e.tool_input || {};
  if (e.tool_name === "Read") {
    if (!IMAGE.test(String(input.file_path || ""))) return null;
    for (const p of listPending(session)) clearPending(session, p.id);   // qualquer imagem lida depois do render conta como "olhou"
    return null;
  }
  if (e.tool_name !== "Bash") return null;
  const command = String(input.command || "");
  if (!RENDER_CMD.test(command)) return null;
  if (input.run_in_background) return { hookSpecificOutput: { hookEventName: "PostToolUse", additionalContext: "Render em segundo plano. Quando terminar, gere a folha de contato (ffmpeg fps+tile) e leia a imagem antes de seguir (regra olhar-depois-de-renderizar)." } };
  const now = Date.now(), vids = freshVideos(root, now);
  if (!vids.length) return { hookSpecificOutput: { hookEventName: "PostToolUse", additionalContext: "O comando de render rodou mas nenhum vídeo novo apareceu em out/ (últimos 2 min): confira a saída antes de supor que renderizou." } };
  const out = vids[0], cs = contactSheet(out, root), d = defects(out, cs.dur);
  addPending(session, { id: `${now}`, path: out, sheet: cs.sheet, at: now });
  const L = [`Renderizado ${path.relative(root, out)} (${cs.dur.toFixed(1)} s).${cs.sheet ? ` Folha de contato: ${cs.sheet} (quadros em ${cs.times.join(", ")} s, ${cs.cols} por linha). Leia-a agora com a ferramenta de imagem; abra quadros inteiros dos trechos duvidosos (regra olhar-depois-de-renderizar).` : " Não consegui gerar a folha de contato: extraia quadros com ffmpeg e leia-os."}`];
  const tail = (s) => s[1] >= cs.dur - 0.05;
  if (d.black.length) L.push(`Imagem preta em ${fmt(d.black)}${d.black.every(tail) ? " (só no fim: fade final?)" : ": confira se é intencional"}.`);
  if (d.frozen.length) L.push(`Imagem congelada ≥ 2,5 s em ${fmt(d.frozen)}: segura de propósito ou render parado?`);
  if (!d.scanned) L.push("(Mais de 5 min: varredura de preto/congelado pulada.)");
  return { hookSpecificOutput: { hookEventName: "PostToolUse", additionalContext: L.join(" ") } };
};

const stop = (e) => {
  if (e.stop_hook_active) return null;
  if (!projectRoot(e.cwd)) return null;
  const left = listPending(e.session_id).filter((p) => Date.now() - p.at < STALE_MS);
  if (!left.length) return null;
  return { decision: "block", reason: `Regra olhar-depois-de-renderizar: estes renders nunca foram vistos:\n${left.map((p) => `- ${p.path}${p.sheet ? ` (folha ${p.sheet})` : ""}`).join("\n")}\nLeia a folha ou quadros deles e corrija o que ver antes de terminar. Se foi substituído por um render posterior, leia o mais novo.` };
};

let raw = "";
process.stdin.setEncoding("utf8");
for await (const c of process.stdin) raw += c;
let e = {};
try {
  e = JSON.parse(raw || "{}");
  const out = process.argv[2] === "post" ? post(e) : process.argv[2] === "stop" ? stop(e) : null;
  if (out) { audit({ hook: process.argv[2], session: e.session_id, out }); process.stdout.write(JSON.stringify(out)); }
} catch (err) { audit({ hook: process.argv[2], error: String(err?.stack || err) }); }   // falha aberta
