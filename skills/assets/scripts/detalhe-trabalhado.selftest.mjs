#!/usr/bin/env bun
// Self-test da trava detalhe-trabalhado: um projeto completo aprova; os defeitos que o a4 teve (cabelo "liso", adereço sem
// contato, revisor = autor, descrição vaga, expressão única) reprovam. uso: bun detalhe-trabalhado.selftest.mjs
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";

const S = path.join(path.dirname(new URL(import.meta.url).pathname), "detalhe-trabalhado.mjs");
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "detalhe-"));
const det = path.join(tmp, "assets/detalhe");
fs.mkdirSync(path.join(det, "maria"), { recursive: true });
const img = (n) => { const f = path.join(det, n); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, "x"); return `assets/detalhe/${n}`; };
const bom = () => ({
  referencia: "ref/pl-yro2mey4", autor: "Assets · principal", revisor: "Revisor independente", aprovado: true,
  personagens: [{
    id: "maria",
    folhas: { cabelo: img("maria/cabelo.png"), roupa: img("maria/roupa.png"), aderecos: img("maria/aderecos.png"), expressoes: img("maria/expressoes.png"), mao_objeto: img("maria/mao.png") },
    cabelo: { copa: "pouf alto empoado", mecha: "três cachos laterais por lado", raiz: "linha da testa marcada", brilho: "reflexo cinza claro no topo", penteado: "pouf com pluma à esquerda" },
    roupa: { pecas: ["robe à la française", "anágua de renda"], dobra: "pregas Watteau nas costas", costura: "barra com galão dourado", textura: "seda listrada fosca", cores: ["rosa antigo", "dourado"] },
    aderecos: [{ nome: "leque", funcao: "abre na fala do bolo", beats: [3, 5] }],
    expressoes: [{ beat: 1, sobrancelha: "arqueada para cima", olho: "meio fechado", boca: "sorriso de lado" }, { beat: 3, sobrancelha: "franzida ao centro", olho: "arregalado redondo", boca: "o pequeno aberto" }, { beat: 6, sobrancelha: "caída nas pontas", olho: "olhando para baixo", boca: "linha reta fechada" }],
    contato_mao_objeto: [{ beat: 3, objeto: "leque na mão direita", prova: img("maria/contato-b3.png") }],
  }],
  comparacao_referencia: { gancho: img("cmp/gancho.png"), mecanismo: img("cmp/mecanismo.png"), virada: img("cmp/virada.png"), diagrama: img("cmp/diagrama.png"), desfecho: img("cmp/desfecho.png") },
  vida_cenario: [{ plano: 1, o_que_move: "poeira dourada na luz da janela" }],
  correspondencia: [{ beat: 3, evento: "povo grita pão", reacao: "Maria vira a cabeça para a janela", atraso_q: 6 }],
  feedback_sensorial: [{ beat: 5, estimulo: "estrondo da porta", reacao: "ombros sobem e piscada dupla" }],
});
const roda = (d) => { fs.writeFileSync(path.join(det, "detalhe.json"), JSON.stringify(d)); return spawnSync("bun", [S, path.join(det, "detalhe.json")], { encoding: "utf8" }); };
let ok = true;
const espera = (nome, d, codigo, trecho) => {
  const r = roda(d);
  const passou = r.status === codigo && (!trecho || r.stdout.includes(trecho));
  if (!passou) { ok = false; console.log(`FALHA ${nome}: código ${r.status} (esperado ${codigo})${trecho ? `, procurava "${trecho}"` : ""}\n${r.stdout}`); }
};
espera("completo aprova", bom(), 0, "APROVADO");
espera("cabelo vago", (() => { const d = bom(); d.personagens[0].cabelo.mecha = "bonito"; return d; })(), 1, "cabelo.mecha");
espera("adereço sem contato", (() => { const d = bom(); d.personagens[0].aderecos.push({ nome: "colar", funcao: "brilha quando ela ri", beats: [2] }); return d; })(), 1, "colar");
espera("revisor = autor", (() => { const d = bom(); d.revisor = d.autor; return d; })(), 1, "quem faz não aprova");
espera("expressão única", (() => { const d = bom(); d.personagens[0].expressoes = d.personagens[0].expressoes.map((e) => ({ ...e, beat: 1 })); return d; })(), 1, "3 beats diferentes");
espera("folha ausente", (() => { const d = bom(); d.personagens[0].folhas.roupa = "assets/detalhe/maria/nao-existe.png"; return d; })(), 1, "não existe");
espera("não aprovado", (() => { const d = bom(); d.aprovado = false; return d; })(), 1, "aprovado");
espera("sem feedback sensorial", (() => { const d = bom(); d.feedback_sensorial = []; return d; })(), 1, "req. 44");
fs.rmSync(tmp, { recursive: true, force: true });
console.log(ok ? "ok" : "FALHOU");
process.exit(ok ? 0 : 1);
