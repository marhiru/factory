// Trilha dos atores (genérico): troca de vista/espelho sem giro (VIRA_SECO = o "giro de 180° ao parar"), teleporte (SALTO), escala,
// SURGE/SOME, ESTADO e PASSO_RAPIDO. Roda no projeto, com o bundler dele.
//   bun <skill>/scripts/trilha-check.mjs <entry.ts> <ComposicaoId> <rotulo> [f0 f1] [--props '{"chave":"valor"}'] [--rosto-dispensa "motivo"]
// Também confere o CLOSE DE ROSTO (rosto-analise.mjs: >= 35 % da largura nos 6 primeiros s e >= 45 % em algum ponto; medida geométrica do logTrilha).
// Short de objeto-herói (sem personagem em close) declara a dispensa com motivo; sem dispensa, rosto fora do alvo reprova.
// A composição precisa aceitar inputProps { trilha: true } e chamar logTrilha(f, shot, palco, cam) (templates/remotion-three/.../contatos3d.ts)
// por quadro. Renderiza em 1/4 da resolução, grava out/trilha/<rotulo>.json (+ .bruto.json) e sai com 1 se reprovar
// (SALTO, ESCALA, SURGE, SOME ou VIRA_SECO). Análise pura em trilha-analise.mjs (selftest: trilha-analise.selftest.mjs).
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { createRequire } from "node:module";
import { analisar, reprova } from "./trilha-analise.mjs";
import { analisar as analisarRosto, reprova as reprovaRosto } from "./rosto-analise.mjs";
const argv = process.argv.slice(2), ip = argv.indexOf("--props"), ir = argv.indexOf("--rosto-dispensa");
const extra = ip >= 0 ? JSON.parse(argv[ip + 1]) : {};
const dispensaRosto = ir >= 0 ? argv[ir + 1] : null;
const pos = argv.filter((_, i) => ip < 0 || (i !== ip && i !== ip + 1)).filter((_, i, a) => ir < 0 || (a[i] !== "--rosto-dispensa" && a[i - 1] !== "--rosto-dispensa"));
const [entry, id, rot = "atual", a, b] = pos;
if (!entry || !id) { console.error("uso: trilha-check.mjs <entry.ts> <ComposicaoId> <rotulo> [f0 f1] [--props '{...}']"); process.exit(2); }
const req = createRequire(path.resolve("package.json"));
const { bundle } = req("@remotion/bundler");
const { selectComposition, renderMedia } = req("@remotion/renderer");
const inputProps = { ...extra, trilha: true };
const serveUrl = await bundle({ entryPoint: path.resolve(entry) });
const composition = await selectComposition({ serveUrl, id, inputProps });
const Q = new Map();
await renderMedia({ composition, serveUrl, inputProps, codec: "h264", outputLocation: path.join(os.tmpdir(), `trilha-${id}-${rot}.mp4`), scale: 0.25, concurrency: 4,
  timeoutInMilliseconds: 180000, frameRange: a ? [Number(a), Number(b ?? a)] : null, chromiumOptions: { gl: "angle" },
  browserExecutable: process.env.REMOTION_BROWSER || undefined,
  onBrowserLog: (l) => { if (l.text.startsWith("TRILHA\t")) { const r = JSON.parse(l.text.slice(7)); Q.set(r.f, r); } } });
const ach = analisar(Q);
fs.mkdirSync("out/trilha", { recursive: true });
fs.writeFileSync(`out/trilha/${rot}.json`, JSON.stringify({ quadros: Q.size, achados: ach }, null, 1));
fs.writeFileSync(`out/trilha/${rot}.bruto.json`, JSON.stringify([...Q.values()]));
console.log(`quadros: ${Q.size}`);
for (const x of ach) console.log(Object.entries(x).map(([k, v]) => `${k}=${v}`).join("  "));
const ro = analisarRosto(Q, { dispensa: dispensaRosto });
fs.writeFileSync(`out/trilha/${rot}.rosto.json`, JSON.stringify(ro, null, 1));
console.log(`rosto: gancho ${(ro.gancho.cw * 100).toFixed(0)} % (f${ro.gancho.f}) · pico ${(ro.pico.cw * 100).toFixed(0)} % (f${ro.pico.f}, ${ro.pico.id ?? "-"}) · planos com close: ${ro.planos_com_close.map((p) => p.shot).join(", ") || "nenhum"}`);
for (const x of ro.falhas) console.log(`ROSTO  ${x.k}  ${x.msg}${ro.dispensa ? `  [dispensado: ${ro.dispensa}]` : ""}`);
const falha = reprova(ach) || reprovaRosto(ro);
console.log(falha ? "REPROVA: trilha" : "OK: trilha");
process.exit(falha ? 1 : 0);
