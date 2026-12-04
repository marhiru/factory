// Modelo (origem a4): espera no projeto scripts/<parte>-contatos.mjs <rotulo> <f0> <f1> gravando out/<parte>/contatos/<rotulo>.json com { lista, violacoes }.
// Prova de contatos em lotes sequenciais (r11c): bun scripts/contatos-lotes.mjs <p1|p2> <rotulo> <total> [tam=250]
// Cada lote roda num processo novo (bundle e navegador novos: a memória não acumula como na corrida única de 1933 quadros, que caiu por
// timeout sob pressão de memória). Consolida: reprova se algum lote saiu != 0, se faltar ou repetir quadro, se o total não bater, ou se
// houver qualquer violação. Hashes do código antes e depois têm de ser iguais. Saída: out/<p>/contatos/<rotulo>-consolidado.json
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import path from "node:path";
import fs from "node:fs";
export function consolidar(lotes, total, h0, h1) {
  const vistos = new Map();
  for (const l of lotes) for (const f of l.lista) vistos.set(f, (vistos.get(f) ?? 0) + 1);
  const faltam = [], repetidos = [];
  for (let f = 0; f < total; f++) { const n = vistos.get(f) ?? 0; if (n === 0) faltam.push(f); if (n > 1) repetidos.push(f); }
  const fora = [...vistos.keys()].filter((f) => f < 0 || f >= total), falhas = [];
  if (h0 !== h1) falhas.push("código mudou durante a prova");
  for (const l of lotes) { if (l.exit !== 0) falhas.push(`lote ${l.a}-${l.b} exit ${l.exit}`); if (l.viol !== 0) falhas.push(`lote ${l.a}-${l.b} violações ${l.viol}`); }
  if (faltam.length) falhas.push(`faltam ${faltam.length} quadros (${faltam.slice(0, 10).join(",")}...)`);
  if (repetidos.length) falhas.push(`repetidos ${repetidos.length}`);
  if (fora.length) falhas.push(`fora da faixa ${fora.length}`);
  if (vistos.size !== total) falhas.push(`total ${vistos.size} != ${total}`);
  return { cobertos: vistos.size, faltam, repetidos, falhas };
}
// r11c (caso 41): hash sem shell (o "\\;" do find virava ";" dentro da string JS e o sh recebia "-exec shasum {} ; | sort").
// Mesmo formato de `shasum` ordenado ("<sha1>  <caminho>"), comparável aos codigo-congelado-*.sha.
export const hash = () => {
  const out = [], walk = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else if (/\.tsx?$/.test(e.name)) out.push(p); } };
  for (const r of ["videos/maria", "videos/cartoon"]) walk(path.join("src", r));
  return out.map((p) => `${createHash("sha1").update(fs.readFileSync(p)).digest("hex")}  ${path.relative("src", p)}`).sort().join("\n") + "\n";
};
if (import.meta.main) {
const [parte, rot, totalS, tamS = "250"] = process.argv.slice(2);
const total = Number(totalS), tam = Number(tamS);
const h0 = hash(), lotes = [];
if (!h0.trim()) { console.error("REPROVA: hash do código vazio"); process.exit(2); }
console.log(`hash ok: ${h0.trim().split("\\n").length} arquivos`);
for (let a = 0; a < total; a += tam) {
  const b = Math.min(total - 1, a + tam - 1), r = `${rot}-l${String(a).padStart(4, "0")}`, t0 = Date.now();
  const p = spawnSync("bun", [`scripts/${parte}-contatos.mjs`, r, String(a), String(b)], { encoding: "utf8" });
  const j = fs.existsSync(`out/${parte}/contatos/${r}.json`) ? JSON.parse(fs.readFileSync(`out/${parte}/contatos/${r}.json`, "utf8")) : null;
  lotes.push({ a, b, rot: r, exit: p.status, s: Math.round((Date.now() - t0) / 1000), quadros: j?.quadros ?? 0, lista: j?.lista ?? [], viol: j?.violacoes?.length ?? -1, resumo: j?.resumo ?? null });
  console.log(`lote ${a}-${b}: exit=${p.status} quadros=${j?.quadros ?? 0} violacoes=${j?.violacoes?.length ?? "?"} ${lotes.at(-1).s}s`);
}
const h1 = hash(), { cobertos, faltam, repetidos, falhas } = consolidar(lotes, total, h0, h1);
const out = { parte, total, cobertos, faltam, repetidos, lotes: lotes.map(({ lista, ...x }) => x), codigo_igual: h0 === h1, falhas, aprovado: falhas.length === 0 };
fs.writeFileSync(`out/${parte}/contatos/${rot}-consolidado.json`, JSON.stringify(out, null, 1));
fs.writeFileSync(`out/${parte}/contatos/${rot}-codigo.sha`, h0);
console.log(`cobertos ${cobertos}/${total}, faltam ${faltam.length}, repetidos ${repetidos.length}, codigo igual ${h0 === h1}`);
console.log(falhas.length ? "REPROVA: " + falhas.join("; ") : "APROVADO");
process.exit(falhas.length ? 1 : 0);
}
