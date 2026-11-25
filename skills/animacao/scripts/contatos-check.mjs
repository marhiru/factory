// Regressão temporal de contatos (cards 2D em mundo 3D, Remotion): roda no projeto, com o bundler dele.
//   bun <skill>/scripts/contatos-check.mjs <entry.ts> <ComposicaoId> <rotulo> [f0 f1]
// A composição precisa aceitar inputProps { contatos: true } e logar, por quadro, cada violação de
// templates/remotion-three/src/videos/cartoon/contatos.ts como `CONTATO\t{json}` (com f e shot) e uma linha {k:"ok"} por quadro.
// Renderiza em 1/4 da resolução, grava out/contatos/<rotulo>.json e sai com 1 se reprovar (sólido, ator, sem chão, pé afundado > 5 cm).
// Still isolado não aprova física: esta checagem cobre TODOS os quadros; a leitura em sequência densa/preview confirma o movimento.
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
const req = createRequire(path.resolve("package.json"));
const { bundle } = req("@remotion/bundler");
const { selectComposition, renderMedia } = req("@remotion/renderer");
const [entry, id, rot = "atual", a, b] = process.argv.slice(2);
if (!entry || !id) { console.error("uso: contatos-check.mjs <entry.ts> <ComposicaoId> <rotulo> [f0 f1]"); process.exit(2); }
const inputProps = { contatos: true };
const serveUrl = await bundle({ entryPoint: path.resolve(entry) });
const composition = await selectComposition({ serveUrl, id, inputProps });
const linhas = [];
await renderMedia({ composition, serveUrl, inputProps, codec: "h264", outputLocation: `/tmp/contatos-${id}-${rot}.mp4`, scale: 0.25, concurrency: 4,
  frameRange: a ? [Number(a), Number(b ?? a)] : null, onBrowserLog: (l) => { if (l.text.startsWith("CONTATO\t")) linhas.push(JSON.parse(l.text.slice(8))); } });
const viol = linhas.filter((x) => x.k !== "ok"), quadros = new Set(linhas.filter((x) => x.k === "ok").map((x) => x.f));
if (!quadros.size) { console.error("nenhum quadro logado: a composição não implementa o modo contatos"); process.exit(2); }
const res = {};
for (const v of viol) { const k = `${v.shot} ${v.k} ${v.id}${v.alvo ? " x " + v.alvo : ""}`; const r = (res[k] ??= { n: 0, f0: v.f, f1: v.f, max: 0 }); r.n++; r.f0 = Math.min(r.f0, v.f); r.f1 = Math.max(r.f1, v.f); r.max = Math.max(r.max, Math.abs(v.prof)); }
fs.mkdirSync("out/contatos", { recursive: true });
fs.writeFileSync(`out/contatos/${rot}.json`, JSON.stringify({ quadros: quadros.size, resumo: res, violacoes: viol }, null, 1));
console.log(`quadros checados: ${quadros.size}`);
for (const [k, r] of Object.entries(res).sort((x, y) => x[1].f0 - y[1].f0)) console.log(`${k.padEnd(70)} ${String(r.n).padStart(5)} q  f${r.f0}-${r.f1}  max ${r.max.toFixed(3)} m`);
const reprova = viol.some((v) => v.k === "solido" || v.k === "ator" || v.k === "sem-chao" || (v.k === "afunda" && v.prof < -0.05));
console.log(reprova ? "REPROVA: contatos" : "OK: contatos");
process.exit(reprova ? 1 : 0);
