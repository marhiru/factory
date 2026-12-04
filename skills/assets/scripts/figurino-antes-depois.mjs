// Prancha antes x depois de UM papel do elenco (perfis cartoon-*): frente, frente com prop, lado e costas, no tamanho de
// desenho e no tamanho de celular. Serve para provar melhora de cabelo/peruca, roupa e adereços sem render do vídeo.
//
// uso (na pasta do projeto): bun <skill assets>/scripts/figurino-antes-depois.mjs <elenco-antes.ts> <papel> [-o out.png]
//   [--poses=poses.json] [--margem=180,60,10] [--nuca[=0.08]]
//   <elenco-antes.ts>: cópia da versão anterior de src/videos/cartoon/elenco.ts (guarde-a antes de editar)
//   <papel>: chave de ELENCO (ex.: maAdulta)
//   poses.json (opcional): [{ "rotulo": "salão leque", "pose": { ...Pose } }]; padrão: frente neutra, frente leque+coroa+colar, lado, costas
// Saída: PNG (padrão out/qa/figurino-<papel>.png) com 3 faixas: ANTES, DEPOIS (escala 0,5 do cartão com folga) e CELULAR
// (os dois lado a lado a ~1/3 da altura do personagem num quadro 1080 x 1920 visto no telefone). A borda tracejada é o
// limite do cartão com folga: tinta encostada nela será cortada.
// --nuca: teste para papéis com cabelo/peruca. Na vista costas, mede a fração de pele branca (BRANCO do elenco) acima do
// queixo (y < 420 no espaço 600 x 1000). Cabeça "careca" de costas (cabelo só na frente) reprova. Limite padrão 0,08.
// Grava out/qa/figurino-<papel>.json; código 1 se o DEPOIS reprovar.
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";

const args = process.argv.slice(2);
const pos = args.filter((a) => !a.startsWith("-") && args[args.indexOf(a) - 1] !== "-o");
const [antesArg, papelId] = pos;
if (!antesArg || !papelId) { console.error("uso: figurino-antes-depois.mjs <elenco-antes.ts> <papel> [-o out.png] [--poses=x.json]"); process.exit(2); }
const outArg = args.includes("-o") ? args[args.indexOf("-o") + 1] : `out/qa/figurino-${papelId}.png`;
const mg = (args.find((a) => a.startsWith("--margem=")) ?? "--margem=180,60,10").split("=")[1].split(",").map(Number);
const posesArg = args.find((a) => a.startsWith("--poses="))?.split("=")[1];
const nucaArg = args.find((a) => a.startsWith("--nuca"));
const nucaMax = nucaArg ? Number(nucaArg.split("=")[1] ?? 0.08) : null;
const proj = process.cwd();
const dir = path.join(proj, "src/videos/cartoon");
if (!fs.existsSync(path.join(dir, "elenco.ts"))) { console.error("rode na pasta de um projeto cartoon"); process.exit(2); }
const tmp = path.join(proj, "out/qa/_figurino");
fs.mkdirSync(tmp, { recursive: true });
// a versão antiga importa "./toon" etc.: reescreve imports relativos para a pasta real
const antigo = fs.readFileSync(path.resolve(antesArg), "utf8").replace(/from "\.\/([^"]+)"/g, (_, m) => `from ${JSON.stringify(path.join(dir, m))}`);
fs.writeFileSync(path.join(tmp, "elenco_antes.ts"), antigo);
const poses = posesArg ? JSON.parse(fs.readFileSync(path.resolve(posesArg), "utf8")) : [
  { rotulo: "frente", pose: { expr: "neutra" } },
  { rotulo: "frente leque/coroa/colar", pose: { expr: "desdem", coroa: true, colar: true, D: [0.62, -0.05], E: [-0.5, 0.6], segura: { D: ["leque", { abre: 1 }] } } },
  { rotulo: "lado", pose: { vista: "lado", expr: "neutra", coroa: true } },
  { rotulo: "costas", pose: { vista: "costas" } },
];
const [MX, MT, MB] = [mg[0] ?? 180, mg[1] ?? 60, mg[2] ?? 10];
const page = `
import { Pen } from ${JSON.stringify(path.join(dir, "toon.ts"))};
import * as A from ${JSON.stringify(path.join(tmp, "elenco_antes.ts"))};
import * as D from ${JSON.stringify(path.join(dir, "elenco.ts"))};
const POSES = ${JSON.stringify(poses)}, ID = ${JSON.stringify(papelId)}, MX = ${MX}, MT = ${MT}, MB = ${MB};
const CW = 600 + 2 * MX, CH = 1000 + MT + MB, K = 0.5, PK = 0.17, LAB = 34;
const n = POSES.length, W = n * CW * K, H = 2 * (CH * K + LAB) + (CH * PK + LAB);
const cv = document.createElement("canvas"); cv.width = W; cv.height = H; document.body.style.margin = "0"; document.body.appendChild(cv);
const g = cv.getContext("2d"); g.fillStyle = "#e9e6ef"; g.fillRect(0, 0, W, H);
const card = (mod, pose) => { const c = document.createElement("canvas"); c.width = CW; c.height = CH; const cg = c.getContext("2d"); cg.translate(MX, MT); mod.desenhar(new Pen(cg), mod.ELENCO[ID], pose); return c; };
const lab = (t, x, y) => { g.fillStyle = "#222"; g.font = "bold 22px sans-serif"; g.fillText(t, x + 8, y + 24); };
[["ANTES", A], ["DEPOIS", D]].forEach(([nome, mod], r) => {
  const y0 = r * (CH * K + LAB);
  POSES.forEach((e, i) => {
    const x0 = i * CW * K; lab(nome + " · " + e.rotulo, x0, y0);
    g.save(); g.setLineDash([8, 6]); g.strokeStyle = "#9a93b0"; g.strokeRect(x0 + 1, y0 + LAB, CW * K - 2, CH * K - 2); g.restore();
    g.drawImage(card(mod, e.pose), x0, y0 + LAB, CW * K, CH * K);
  });
});
const yp = 2 * (CH * K + LAB); lab("CELULAR (~1/3): antes | depois por vista", 0, yp);
POSES.forEach((e, i) => { [A, D].forEach((mod, j) => g.drawImage(card(mod, e.pose), i * CW * K + j * CW * PK * 1.05, yp + LAB, CW * PK, CH * PK)); });
// teste da nuca: pele branca acima do queixo na vista costas
const nuca = (mod) => {
  const c = card(mod, { vista: "costas" }), d = c.getContext("2d").getImageData(0, 0, CW, MT + 420).data;
  const [br, bg, bb] = [0xfb, 0xf5, 0xec]; let pele = 0, tinta = 0;
  for (let i = 0; i < d.length; i += 4) { if (d[i + 3] < 128) continue; tinta++; if (Math.abs(d[i] - br) + Math.abs(d[i + 1] - bg) + Math.abs(d[i + 2] - bb) < 40) pele++; }
  return +(pele / Math.max(1, tinta)).toFixed(3);
};
const div = document.createElement("div"); div.style.display = "none";
div.textContent = "@@" + JSON.stringify({ nuca: { antes: nuca(A), depois: nuca(D) } }) + "@@"; document.body.appendChild(div);
`;
fs.writeFileSync(path.join(tmp, "page.ts"), page);
const r = await Bun.build({ entrypoints: [path.join(tmp, "page.ts")], outdir: tmp, target: "browser" });
if (!r.success) { console.error(r.logs.join("\n")); process.exit(2); }
fs.writeFileSync(path.join(tmp, "page.html"), `<!doctype html><meta charset=utf-8><body><script src="page.js"></script>`);
const n = poses.length, CW = 600 + 2 * MX, CH = 1000 + MT + MB;
const W = Math.ceil(n * CW * 0.5), H = Math.ceil(2 * (CH * 0.5 + 34) + CH * 0.17 + 34);
const chrome = process.env.CHROME ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const out = path.resolve(outArg);
fs.mkdirSync(path.dirname(out), { recursive: true });
const res = spawnSync(chrome, ["--headless=new", "--disable-gpu", "--hide-scrollbars", "--force-device-scale-factor=1", `--window-size=${W},${H}`,
  "--virtual-time-budget=8000", `--screenshot=${out}`, `file://${path.join(tmp, "page.html")}`], { encoding: "utf8" });
const err = (res.stderr || "").split("\n").filter((l) => /Uncaught|ERROR:.*console/.test(l)).join(" ");
if (res.status !== 0 || !fs.existsSync(out)) { console.error("falhou", err.slice(0, 600)); process.exit(1); }
console.log(`${out} (${W}x${H})${err ? " avisos: " + err.slice(0, 300) : ""}`);
const dom = spawnSync(chrome, ["--headless=new", "--disable-gpu", "--virtual-time-budget=8000", "--dump-dom", `file://${path.join(tmp, "page.html")}`], { encoding: "utf8", maxBuffer: 1 << 26 });
const m = /@@(.*?)@@/s.exec(dom.stdout ?? "");
const med = m ? JSON.parse(m[1]) : null;
const rel = { papel: papelId, prancha: out, ...med, nucaMax, nucaOk: nucaMax === null || !med ? null : med.nuca.depois <= nucaMax };
fs.writeFileSync(path.join(proj, `out/qa/figurino-${papelId}.json`), JSON.stringify(rel, null, 1));
if (med) console.log(`nuca (pele branca acima do queixo, costas): antes ${med.nuca.antes} | depois ${med.nuca.depois}${nucaMax !== null ? ` | limite ${nucaMax} -> ${rel.nucaOk ? "OK" : "REPROVA"}` : ""}`);
if (rel.nucaOk === false) process.exit(1);
