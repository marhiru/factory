// Checa se o desenho do elenco cabe no cartão (perfis cartoon-*): tinta fora de 600 x 1000 unidades é cortada
// em linha reta no render (leque, tocha, braço ou saia "picotados" na borda do card).
//
// uso (na pasta do projeto): bun <skill assets>/scripts/cartao-limites.mjs [poses.json] [--margem=0]
//   poses.json (opcional): [{ "papel": "maAdulta" | "mulher:3" | "povo:1", "pose": { ...Pose } , "rotulo": "salao f590" }]
//   --margem=X[,TOPO[,BASE]]: folga do cartão em unidades de desenho (cast.ts CARD_M usado pelo Palco); o limite vira
//   -X..600+X na horizontal e -TOPO..1000+BASE na vertical. Sem folga (padrão) o limite é o cartão 600 x 1000.
// Saída: tabela no stdout e out/qa/cartao-limites.json. Código 1 se algum desenho sair do cartão.
// Sem poses.json, varre ELENCO x POSES x vistas (frente/lado) + mulher(0..5) e povo(0..5) nas poses-base.
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";

const args = process.argv.slice(2);
const posesArg = args.find((a) => !a.startsWith("--"));
const mg = (args.find((a) => a.startsWith("--margem=")) ?? "--margem=0").split("=")[1].split(",").map(Number);
const margem = { x: mg[0] || 0, topo: mg[1] ?? (mg[0] || 0), base: mg[2] ?? 0 };
const proj = process.cwd();
const elenco = path.join(proj, "src/videos/cartoon/elenco.ts");
const toon = path.join(proj, "src/videos/cartoon/toon.ts");
if (!fs.existsSync(elenco)) { console.error(`sem ${elenco}: rode na pasta de um projeto cartoon`); process.exit(2); }
const tmp = path.join(proj, "out/qa/_limites");
fs.mkdirSync(tmp, { recursive: true });
const extra = posesArg ? JSON.parse(fs.readFileSync(path.resolve(posesArg), "utf8")) : [];

const page = `
import { Pen } from ${JSON.stringify(toon)};
import { desenhar, ELENCO, POSES, mulher, povo } from ${JSON.stringify(elenco)};
const M = 500, W = 600, H = 1000, MG = ${JSON.stringify(margem)};
const EXTRA = ${JSON.stringify(extra)};
const papelDe = (id) => { const [k, n] = String(id).split(":"); if (k === "mulher") return mulher(Number(n)); if (k === "povo") return povo(Number(n)); return ELENCO[k]; };
const cv = document.createElement("canvas"); cv.width = W + 2 * M; cv.height = H + 2 * M;
const g = cv.getContext("2d", { willReadFrequently: true });
const caixa = (papel, pose) => {
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); g.setTransform(1, 0, 0, 1, M, M);
  desenhar(new Pen(g), papel, pose);
  const d = g.getImageData(0, 0, cv.width, cv.height).data;
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (let y = 0; y < cv.height; y++) for (let x = 0; x < cv.width; x++) if (d[(y * cv.width + x) * 4 + 3] > 24) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  return [x0 - M, y0 - M, x1 + 1 - M, y1 + 1 - M];
};
const casos = [];
const add = (rotulo, papel, pose) => casos.push({ rotulo, papel, pose });
const papeis = [...Object.entries(ELENCO), ...[0, 1, 2, 3, 4, 5].map((v) => ["mulher:" + v, mulher(v)]), ...[0, 1, 2, 3, 4, 5].map((v) => ["povo:" + v, povo(v)])];
if (!EXTRA.length) for (const [id, p] of papeis) for (const [nome, pose] of Object.entries(POSES)) { if (typeof pose === "function") continue; for (const vista of ["frente", "lado"]) add(id + " " + nome + " " + vista, p, { ...pose, vista }); }
for (const e of EXTRA) add(e.rotulo ?? (e.papel + " " + JSON.stringify(e.pose)), papelDe(e.papel), e.pose);
const out = [];
for (const c of casos) {
  let b; try { b = caixa(c.papel, c.pose); } catch (err) { out.push({ rotulo: c.rotulo, erro: String(err) }); continue; }
  const fora = { esq: Math.max(0, -MG.x - b[0]), dir: Math.max(0, b[2] - (W + MG.x)), topo: Math.max(0, -MG.topo - b[1]), base: Math.max(0, b[3] - (H + MG.base)) };
  out.push({ rotulo: c.rotulo, caixa: b, fora, corta: fora.esq + fora.dir + fora.topo + fora.base > 1 });
}
document.body.textContent = "@@" + JSON.stringify(out) + "@@";
`;
fs.writeFileSync(path.join(tmp, "page.ts"), page);
const r = await Bun.build({ entrypoints: [path.join(tmp, "page.ts")], outdir: tmp, target: "browser" });
if (!r.success) { console.error(r.logs.join("\n")); process.exit(2); }
fs.writeFileSync(path.join(tmp, "page.html"), `<!doctype html><meta charset=utf-8><body><script src="page.js"></script>`);
const chrome = process.env.CHROME ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const res = spawnSync(chrome, ["--headless=new", "--disable-gpu", "--virtual-time-budget=60000", "--dump-dom", `file://${path.join(tmp, "page.html")}`], { encoding: "utf8", maxBuffer: 1 << 28 });
const m = /@@(.*)@@/s.exec(res.stdout ?? "");
if (!m) { console.error("a página não devolveu resultado", (res.stderr ?? "").slice(0, 800)); process.exit(2); }
const rows = JSON.parse(m[1]);
fs.writeFileSync(path.join(proj, "out/qa/cartao-limites.json"), JSON.stringify({ margem, rows }, null, 1));
const bad = rows.filter((x) => x.corta || x.erro);
for (const x of bad) console.log(x.erro ? `ERRO  ${x.rotulo}: ${x.erro}` : `CORTA ${x.rotulo}: caixa ${x.caixa.join(",")} fora ${JSON.stringify(x.fora)}`);
console.log(`${rows.length} desenhos, ${bad.length} fora do cartão (folga ${JSON.stringify(margem)}) -> out/qa/cartao-limites.json`);
process.exit(bad.length ? 1 : 0);
