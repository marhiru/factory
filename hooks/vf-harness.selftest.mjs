// Teste do harness: bun hooks/vf-harness.selftest.mjs  (precisa de ffmpeg). Cria um projeto falso e um vídeo sintético com um trecho preto.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";

const HOOK = path.join(import.meta.dir, "vf-harness.mjs");
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "vfh-"));
const proj = path.join(tmp, "proj"), outside = path.join(tmp, "fora"), state = path.join(tmp, "state");
fs.mkdirSync(path.join(proj, "out"), { recursive: true }); fs.mkdirSync(outside); fs.writeFileSync(path.join(proj, "factory.yaml"), "nome: t\n");
const video = path.join(proj, "out", "final.mp4");
const mk = spawnSync("ffmpeg", ["-v", "error", "-y", "-f", "lavfi", "-i", "testsrc2=size=320x240:rate=15:duration=6", "-vf", "drawbox=enable='between(t,2,3.2)':x=0:y=0:w=iw:h=ih:color=black:t=fill", "-pix_fmt", "yuv420p", video]);
if (mk.status !== 0) { console.error("ffmpeg falhou"); process.exit(1); }

const call = (mode, ev) => { const r = spawnSync("bun", [HOOK, mode], { input: JSON.stringify({ session_id: "s1", ...ev }), encoding: "utf8", env: { ...process.env, VF_HARNESS_STATE: state } }); return r.stdout ? JSON.parse(r.stdout) : null; };
let fails = 0; const ok = (c, m) => { console.log(`${c ? "ok  " : "FALHA"} ${m}`); if (!c) fails++; };

const bash = { cwd: proj, tool_name: "Bash", tool_input: { command: "bunx remotion render src/index.ts Curto out/final.mp4" } };
let r = call("post", bash);
const ctx = r?.hookSpecificOutput?.additionalContext || "";
ok(/Folha de contato/.test(ctx), "render novo gera folha de contato");
ok(fs.existsSync(path.join(proj, "out/.harness/final_sheet.jpg")), "folha existe em out/.harness");
ok(/preta/.test(ctx), "acusa o trecho preto");
r = call("stop", { cwd: proj });
ok(r?.decision === "block", "stop bloqueia: render nunca visto");
ok(call("stop", { cwd: proj, stop_hook_active: true }) === null, "stop_hook_active libera a segunda parada");
ok(call("post", { cwd: proj, tool_name: "Read", tool_input: { file_path: path.join(proj, "out/.harness/final_sheet.jpg") } }) === null, "Read de imagem não gera saída");
ok(call("stop", { cwd: proj }) === null, "depois de olhar, stop libera");
ok(call("post", { ...bash, cwd: outside }) === null, "fora de projeto da fábrica: silêncio");
ok(call("post", { cwd: proj, tool_name: "Bash", tool_input: { command: "ls out" } }) === null, "comando que não renderiza: silêncio");
r = call("post", { cwd: proj, tool_name: "Bash", tool_input: { command: "bunx remotion render x y.mp4", run_in_background: true } });
ok(/segundo plano/.test(r?.hookSpecificOutput?.additionalContext || ""), "render em segundo plano avisa");
fs.utimesSync(video, new Date(Date.now() - 600_000), new Date(Date.now() - 600_000));
r = call("post", bash);
ok(/nenhum vídeo novo/.test(r?.hookSpecificOutput?.additionalContext || ""), "render sem vídeo novo é avisado");
const bad = spawnSync("bun", [HOOK, "post"], { input: "{lixo", encoding: "utf8", env: { ...process.env, VF_HARNESS_STATE: state } });
ok(bad.status === 0 && !bad.stdout, "JSON inválido: falha aberta");
fs.rmSync(tmp, { recursive: true, force: true });
console.log(fails ? `${fails} falha(s)` : "vf-harness.selftest ok");
process.exit(fails ? 1 : 0);
