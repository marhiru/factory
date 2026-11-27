#!/usr/bin/env bun
// Trava `detalhe-trabalhado` (perfil cartoon-3d, etapa assets; Plano Mestre v4 item 2.5, requisitos 26–33 e 41–44 de
// skills/analise/escopos/requisitos-analise.md). O gap do a4 não era "fazer bonito": era detalhe nomeado e conferível.
// Lê assets/detalhe/detalhe.json do projeto e reprova (código 1) se faltar estrutura, folha, termo concreto ou aprovação
// independente. Não julga estética: prova que cada detalhe foi decidido, desenhado em folha e conferido por outra pessoa.
//
// uso: bun detalhe-trabalhado.mjs [assets/detalhe/detalhe.json] [--modelo]     (--modelo imprime um esqueleto para preencher)
//
// Por personagem: folhas (cabelo, roupa, aderecos, expressoes, mao_objeto) existentes; cabelo {copa, mecha, raiz, brilho,
// penteado}; roupa {pecas[], dobra, costura, textura, cores[]}; aderecos [{nome, funcao, beats[]}] (≥ 1); expressoes
// [{beat, sobrancelha, olho, boca}] (≥ 3, em ≥ 3 beats diferentes); contato_mao_objeto [{beat, objeto, prova}] com arquivo
// de prova existente para cada adereço de mão.
// Projeto: comparacao_referencia {gancho, mecanismo, virada, diagrama, desfecho} (5 folhas lado a lado com a referência);
// vida_cenario [{plano, o_que_move}] (req. 42); correspondencia [{beat, evento, reacao, atraso_q}] (req. 43);
// feedback_sensorial [{beat, estimulo, reacao}] (req. 44); autor, revisor (≠ autor) e aprovado: true.
// Termos vagos ("bonito", "caprichado", "bem feito", "detalhado", "legal", "ok") não contam como descrição.
import fs from "node:fs";
import path from "node:path";

const args = process.argv.slice(2);
const MODELO = {
  referencia: "ref/pl-yro2mey4",
  autor: "Assets · <canal>",
  revisor: "<outra pessoa/agente>",
  aprovado: false,
  personagens: [
    {
      id: "<personagem>",
      folhas: { cabelo: "assets/detalhe/<p>/cabelo.png", roupa: "assets/detalhe/<p>/roupa.png", aderecos: "assets/detalhe/<p>/aderecos.png", expressoes: "assets/detalhe/<p>/expressoes.png", mao_objeto: "assets/detalhe/<p>/mao-objeto.png" },
      cabelo: { copa: "", mecha: "", raiz: "", brilho: "", penteado: "" },
      roupa: { pecas: [""], dobra: "", costura: "", textura: "", cores: [""] },
      aderecos: [{ nome: "", funcao: "", beats: [1] }],
      expressoes: [{ beat: 1, sobrancelha: "", olho: "", boca: "" }],
      contato_mao_objeto: [{ beat: 1, objeto: "", prova: "assets/detalhe/<p>/contato-b1.png" }],
    },
  ],
  comparacao_referencia: { gancho: "", mecanismo: "", virada: "", diagrama: "", desfecho: "" },
  vida_cenario: [{ plano: 1, o_que_move: "" }],
  correspondencia: [{ beat: 1, evento: "", reacao: "", atraso_q: 4 }],
  feedback_sensorial: [{ beat: 1, estimulo: "", reacao: "" }],
};
if (args.includes("--modelo")) { console.log(JSON.stringify(MODELO, null, 1)); process.exit(0); }

const p = args.find((a) => !a.startsWith("--")) ?? "assets/detalhe/detalhe.json";
if (!fs.existsSync(p)) { console.log(`detalhe-trabalhado · ${p} não existe: REPROVADO (gere o esqueleto com --modelo)`); process.exit(1); }
const base = path.resolve(path.dirname(p), "../..");
const D = JSON.parse(fs.readFileSync(p, "utf8"));
const errs = [];
const VAGO = /^(bonit[oa]|caprichad[oa]|bem feit[oa]|detalhad[oa]|legal|ok|bom|boa|normal|padr[aã]o|-|\?)$/i;
const txt = (v, onde, minPal = 2) => {
  const s = String(v ?? "").trim();
  if (!s) { errs.push(`${onde} vazio`); return false; }
  if (VAGO.test(s) || s.split(/\s+/).length < minPal) { errs.push(`${onde} = "${s}" não descreve (use termo concreto${minPal > 1 ? `, ≥ ${minPal} palavras` : ""})`); return false; }
  return true;
};
const arq = (f, onde) => {
  if (!String(f ?? "").trim()) { errs.push(`${onde}: caminho vazio`); return; }
  const abs = path.isAbsolute(f) ? f : path.join(base, f);
  if (!fs.existsSync(abs)) errs.push(`${onde}: arquivo não existe (${f})`);
};
const lista = (v, min, onde) => {
  if (!Array.isArray(v) || v.length < min) { errs.push(`${onde}: precisa de ≥ ${min} item(ns)`); return []; }
  return v;
};

const P = lista(D.personagens, 1, "personagens");
for (const c of P) {
  const id = c.id || "?";
  for (const k of ["cabelo", "roupa", "aderecos", "expressoes", "mao_objeto"]) arq(c.folhas?.[k], `${id}.folhas.${k}`);
  for (const k of ["copa", "mecha", "raiz", "brilho", "penteado"]) txt(c.cabelo?.[k], `${id}.cabelo.${k}`);
  lista(c.roupa?.pecas, 1, `${id}.roupa.pecas`).forEach((x, i) => txt(x, `${id}.roupa.pecas[${i}]`, 1));
  for (const k of ["dobra", "costura", "textura"]) txt(c.roupa?.[k], `${id}.roupa.${k}`);
  lista(c.roupa?.cores, 1, `${id}.roupa.cores`);
  for (const [i, a] of lista(c.aderecos, 1, `${id}.aderecos`).entries()) {
    txt(a.nome, `${id}.aderecos[${i}].nome`, 1); txt(a.funcao, `${id}.aderecos[${i}].funcao`);
    lista(a.beats, 1, `${id}.aderecos[${i}].beats`);
  }
  const ex = lista(c.expressoes, 3, `${id}.expressoes`);
  if (ex.length >= 3 && new Set(ex.map((e) => e.beat)).size < 3) errs.push(`${id}.expressoes: precisa de expressões em ≥ 3 beats diferentes (expressão por beat, req. 31)`);
  ex.forEach((e, i) => ["sobrancelha", "olho", "boca"].forEach((k) => txt(e[k], `${id}.expressoes[${i}].${k}`)));
  const cm = lista(c.contato_mao_objeto, 1, `${id}.contato_mao_objeto`);
  cm.forEach((x, i) => { txt(x.objeto, `${id}.contato_mao_objeto[${i}].objeto`); arq(x.prova, `${id}.contato_mao_objeto[${i}].prova`); });
  for (const a of c.aderecos ?? []) if (a.nome && !cm.some((x) => String(x.objeto ?? "").toLowerCase().includes(String(a.nome).toLowerCase())))
    errs.push(`${id}: adereço "${a.nome}" sem prova de contato mão–objeto (req. 33)`);
}
for (const k of ["gancho", "mecanismo", "virada", "diagrama", "desfecho"]) arq(D.comparacao_referencia?.[k], `comparacao_referencia.${k}`);
lista(D.vida_cenario, 1, "vida_cenario (req. 42)").forEach((v, i) => txt(v.o_que_move, `vida_cenario[${i}].o_que_move`));
lista(D.correspondencia, 1, "correspondencia (req. 43)").forEach((v, i) => {
  txt(v.evento, `correspondencia[${i}].evento`); txt(v.reacao, `correspondencia[${i}].reacao`);
  if (!Number.isFinite(v.atraso_q)) errs.push(`correspondencia[${i}].atraso_q precisa ser número de quadros`);
});
lista(D.feedback_sensorial, 1, "feedback_sensorial (req. 44)").forEach((v, i) => { txt(v.estimulo, `feedback_sensorial[${i}].estimulo`); txt(v.reacao, `feedback_sensorial[${i}].reacao`); });
if (!String(D.autor ?? "").trim() || !String(D.revisor ?? "").trim()) errs.push("autor e revisor obrigatórios");
else if (D.autor.trim().toLowerCase() === D.revisor.trim().toLowerCase()) errs.push("revisor igual ao autor: quem faz não aprova");
if (D.aprovado !== true) errs.push("aprovado ≠ true: o revisor ainda não aprovou as folhas");

console.log(`detalhe-trabalhado · ${p} · ${P.length} personagem(ns)`);
for (const e of errs.slice(0, 60)) console.log(`  ERRO   ${e}`);
if (errs.length > 60) console.log(`  … mais ${errs.length - 60}`);
console.log(errs.length ? `REPROVADO (${errs.length})` : "APROVADO");
process.exit(errs.length ? 1 : 0);
