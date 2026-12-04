// bun scripts/trilha-analise.selftest.mjs : casos controlados do detector de teleporte
import { analisar, reprova } from "./trilha-analise.mjs";
const ok = (c, m) => { if (!c) { console.error("FALHOU", m); process.exit(1); } console.log("ok", m); };
const ator = (i, id, x, z, o = {}) => ({ i, id, x, y: 0, z, s: 1, ys: 1, sx: 0.5, sy: 0.5, sh: 0.3, vis: true, v: "frente", m: "stand", mir: false, ...o });
const mk = (fr) => new Map(fr.map((a, f) => [f, { f, shot: "s", a }]));
// 1 controle: corredor contínuo a 0,17 m/quadro -> nada
ok(!analisar(mk(Array.from({ length: 20 }, (_, f) => [ator(0, "pan", 0.17 * f, 0, { m: "march" })]))).some((x) => x.k === "SALTO"), "corrida contínua a 0,17 m/q não acusa SALTO (só aviso de passo rápido)");
// 2 caso original (Rousseau p2 f204): anda 0,034 m/q e, ao parar, aparece 0,51 m adiante trocando lado/stroll -> frente/stand
const r = Array.from({ length: 20 }, (_, f) => [f < 10 ? ator(0, "rous", 0.034 * f, 0, { v: "lado", m: "stroll" }) : ator(0, "rous", 0.034 * 9 + 0.51, 0)]);
const ar = analisar(mk(r));
ok(ar.some((x) => x.k === "SALTO" && x.f === 10), "salto de 0,51 m na troca de estado acusa (f10)");
// 3 dois figurantes do mesmo id a 0,8 m, cruzando: o pareamento por ordem não troca identidades
const cruz = Array.from({ length: 20 }, (_, f) => [ator(0, "povo1", -0.4 + 0.04 * f, 0), ator(1, "povo1", 0.4 - 0.04 * f, 0)]);
ok(analisar(mk(cruz)).length === 0, "dois povo1 cruzando não viram salto (sem troca de identidade)");
// 4 escala 1 -> 1,3 num quadro (rainha p2 f1325) acusa
ok(analisar(mk(Array.from({ length: 6 }, (_, f) => [ator(0, "maria", 0, 0, { s: f < 3 ? 1 : 1.3 })]))).some((x) => x.k === "ESCALA"), "escala 1->1,3 acusa");
// 5 sem vizinho anterior (1º quadro do plano): salto pequeno não vira falso positivo nem crasha
const ini = new Map([[0, { f: 0, shot: "s", a: [ator(0, "a", 0, 0)] }], [1, { f: 1, shot: "s", a: [ator(0, "a", 0.03, 0)] }], [2, { f: 2, shot: "s", a: [ator(0, "a", 0.06, 0)] }]]);
ok(analisar(ini).length === 0, "começo do plano sem vizinho anterior: movimento contínuo não acusa");
// 6 giro: costas -> frente com o card achatando (xs) passa; a mesma troca seca reprova
const giro = Array.from({ length: 12 }, (_, f) => { const k = Math.min(1, Math.max(0, (f - 4) / 4)); return [ator(0, "q", 0, 0, { v: k < 0.5 ? "costas" : "frente", xs: k <= 0 || k >= 1 ? 1 : 0.12 + 0.88 * Math.abs(Math.cos(Math.PI * k)) })]; });
ok(!analisar(mk(giro)).some((x) => x.k === "VIRA_SECO"), "giro com achatamento não é VIRA_SECO");
ok(analisar(mk(Array.from({ length: 6 }, (_, f) => [ator(0, "q", 0, 0, { v: f < 3 ? "costas" : "frente" })]))).some((x) => x.k === "VIRA_SECO"), "troca seca costas->frente acusa VIRA_SECO");
// 8 saída declarada pela cena não reprova; a mesma saída sem declaração reprova
const sai = (decl) => new Map([0, 1, 2, 3].map((f) => [f, { f, shot: "s", a: f < 2 ? [ator(0, "rainha", 0, 0)] : [], saidas: decl && f === 2 ? ["rainha"] : [] }]));
ok(analisar(sai(true)).some((x) => x.k === "SAIDA_DECLARADA") && !analisar(sai(true)).some((x) => x.k === "SOME"), "saída declarada vira SAIDA_DECLARADA");
ok(analisar(sai(false)).some((x) => x.k === "SOME"), "saída sem declaração continua SOME (reprova)");
// 10 passo rápido: caminhada a 2,64 m/s (caso 42, r12) avisa; a 1,0 m/s não; e não reprova sozinho
const anda = (v) => Array.from({ length: 12 }, (_, f) => [ator(0, "rous", v * f, 0, { m: "stroll", v: "lado", s: 1.3 })]);
const r12 = analisar(mk(anda(0.088)));
ok(r12.some((x) => x.k === "PASSO_RAPIDO") && !reprova(r12), "2,64 m/s avisa PASSO_RAPIDO sem reprovar");
ok(!analisar(mk(anda(0.034))).some((x) => x.k === "PASSO_RAPIDO"), "1,0 m/s não avisa");
