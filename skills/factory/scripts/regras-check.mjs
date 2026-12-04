// Confere skills/factory/regras.yaml: cada arquivo existe e contém a âncora. Mostra a camada mais forte de cada regra e marca "só prompt".
// Uso: bun skills/factory/scripts/regras-check.mjs [--md]   (--md imprime a tabela em Markdown, para skills/factory/escopos/harness.md)
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dir, "../../..");
const ORDEM = ["hook", "trava", "ferramenta", "prompt"];
const { regras } = Bun.YAML.parse(fs.readFileSync(path.join(import.meta.dir, "../regras.yaml"), "utf8"));
let erros = 0; const linhas = [];
for (const r of regras) {
  const falhas = [];
  for (const i of r.impoe) {
    const f = path.join(ROOT, i.arquivo);
    if (!fs.existsSync(f)) { falhas.push(`${i.arquivo}: arquivo não existe`); continue; }
    if (!fs.readFileSync(f, "utf8").includes(i.ancora)) falhas.push(`${i.arquivo}: âncora "${i.ancora}" não encontrada`);
  }
  const forte = ORDEM.find((c) => r.impoe.some((i) => i.camada === c));
  linhas.push({ id: r.id, forte, quem: r.impoe.map((i) => `${i.camada}: ${i.arquivo}`).join("; "), falhas });
  erros += falhas.length;
}
if (process.argv.includes("--md")) {
  console.log("| regra | camada mais forte | imposta por |\n|---|---|---|");
  for (const l of linhas) console.log(`| \`${l.id}\` | ${l.forte === "prompt" ? "⚠️ só prompt" : l.forte} | ${l.quem} |`);
} else {
  for (const l of linhas) console.log(`${l.falhas.length ? "FALHA" : "ok   "} ${l.id.padEnd(28)} ${l.forte === "prompt" ? "(só prompt)" : l.forte}${l.falhas.map((f) => `\n        ${f}`).join("")}`);
  console.log(erros ? `${erros} problema(s)` : `${linhas.length} regras, todas as âncoras existem; ${linhas.filter((l) => l.forte === "prompt").length} só em prompt`);
}
process.exit(erros ? 1 : 0);
