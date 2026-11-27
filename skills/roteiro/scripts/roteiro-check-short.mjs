#!/usr/bin/env bun
// Trava do roteiro de Short (hook rate, retenção e gatilho de ação). Roda ANTES da aprovação humana
// (tempos estimados pelo wpm) e de novo depois do `vf align` (tempos reais).
// Regras vêm das medições dos Shorts próprios (nov/2026): ver templates/ganchos.md#onde-os-shorts-próprios-perdem-gente
// uso: bun roteiro-check-short.mjs [roteiro/beats.json] [--wpm 210] [--gravar-copy]
// --gravar-copy grava os campos derivados de "copy" (duracao_s, wpm, numero_na_1a_frase, posicao_da_resposta_pct,
// ritmo_recompensa_s; beat2 só se vazio) no próprio beats.json. Os demais campos de copy são do roteirista.
// ERRO reprova (código 1): só estrutura mínima. AVISO é hipótese de n pequeno e NÃO reprova, por mais que se acumulem:
// o Short do Brasil (xTA8sc7RC4Y) disparava 8 deles e estourou (4.900 views, hook rate 76,4 %). Use os avisos como
// lista de testes A/B, não como regra. Ao medir o resultado, atualize templates/ganchos.md.
import fs from "node:fs";

const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(`--${k}`); return i >= 0 ? args[i + 1] : d; };
const p = args.find((a, i) => !a.startsWith("--") && !(args[i - 1] ?? "").startsWith("--")) ?? "roteiro/beats.json";
const B = JSON.parse(fs.readFileSync(p, "utf8"));
const WPM = Number(opt("wpm", B.wpm ?? 210));
const beats = B.beats ?? [];
const errs = [], warns = [];
const words = (t) => String(t ?? "").trim().split(/\s+/).filter(Boolean);
const sentences = (t) => String(t ?? "").split(/(?<=[.!?])\s+/).filter(Boolean);

const real = beats.length > 0 && beats.every((b) => typeof b.start === "number");
let t = 0;
for (const b of beats) {
  if (real) { b._a = b.start; b._b = b.end; } else { b._a = t; t += (words(b.texto).length / WPM) * 60 + 0.15; b._b = t; }
}
const D = beats.at(-1)?._b ?? 0;
const src = real ? "real" : `estimado a ${WPM} wpm`;
const NUM = /\d|\b(um|uma|dois|duas|três|quatro|cinco|seis|sete|oito|nove|dez|cem|mil|milh[ãa]o|milh[õo]es|bilh[ãa]o|bilh[õo]es|metade|todos|ningu[ée]m|nunca)\b/i;
const PREP = /^(ol[áa]|oi\b|e a[ií]\b|fala\b|bem[- ]vind|neste v[ií]deo|hoje (eu )?(vou|vamos)|voc[eê] sabia que|antes de come[çc]ar|se inscrev)/i;
// beat 2 que situa/explica em vez de subir a aposta. O prefixo opcional "Veja,"/"É que" não esconde a descrição
// (o roteiro do a4, "Veja, em 1789 a França passava fome", era classificado como "aposta" sem ele).
const DESCRIBE = /^((veja|olha|ou seja),?\s+)?(hoje\b|atualmente\b|[ée] \d{4}\b|em \d{4}\b|o (pa[ií]s|brasil|mundo) [ée]\b|a (terra|europa) [ée]\b|[ée] que\b|ningu[ée]m (ali )?sabia\b)/i;

if (beats.length < 5) errs.push(`só ${beats.length} beats (Short precisa de gancho, contexto, escalada, payoff e fecho)`);

// 1) duração e ritmo
const tol = real ? 0 : 0.1; // estimativa por wpm erra ~5%: perto do limite só avisa
if (D < 30 * (1 - tol) || D > 75 * (1 + tol)) errs.push(`duração ${D.toFixed(0)} s fora de 30-75 s (${src})`);
else if (D < 30 || D > 75) warns.push(`duração ${D.toFixed(0)} s na borda de 30-75 s (${src}); confira depois do vf align`);
else if (D < 45 || D > 65) warns.push(`duração ${D.toFixed(0)} s fora do alvo 45-65 s dos Shorts que escalaram (${src}); Terra 100 s reteve 16% até o fim`);
if (!real && WPM < 190) warns.push(`${WPM} wpm abaixo de 195-225 dos virais medidos; pausas longas custam retenção`);

// 2) gancho: 1º beat, 1ª frase curta, sem preparação, com aposta concreta
const f0 = beats[0];
if (f0) {
  if (f0.tipo !== "gancho") errs.push(`o 1º beat precisa ser tipo "gancho" (é "${f0.tipo}")`);
  const first = sentences(f0.texto)[0] ?? "";
  const n = words(first).length;
  if (PREP.test(first.trim())) errs.push(`1ª frase começa com preparação/saudação: "${first}"`);
  if (n > 14) errs.push(`1ª frase com ${n} palavras (máx 14): "${first}"`);
  const secs = (n / WPM) * 60;
  if (secs > 5) errs.push(`1ª frase dura ~${secs.toFixed(1)} s (o gancho dos virais fecha em 3,4-5 s)`);
  if (!NUM.test(first)) warns.push(`1ª frase sem número nem consequência concreta: "${first}". A aposta mais forte do vídeo precisa estar aqui, não aos 8-20 s (Brasil/Terra/Peste)`);
  if (/^(em|no ano de) \d{4}\b/i.test(first.trim())) warns.push(`1ª frase abre com data e cena ("${first}"): Peste Negra fez isso e teve o pior hook rate (50,8%); abra com a consequência`);
  // frame 0: o primeiro quadro já mostra o assunto, nunca cenário vazio
  const vis = String(f0.visual ?? "").trim();
  if (!vis) errs.push(`beat 1 sem "visual": descreva o assunto em movimento no frame 0 (não cenário vazio)`);
  else if (/(fundo|cen[áa]rio|mapa|panorama|tela preta)\b/i.test(vis) && !/(entra|surge|aparece|destaca|acende|cai|explode|gira|para|corre|abre)/i.test(vis))
    warns.push(`beat 1: visual "${vis}" parece cenário sem ação; o assunto precisa aparecer/mover já no frame 0`);
  if (!String(f0.texto_tela ?? "").trim()) warns.push(`beat 1 sem "texto_tela": a 1ª palavra legendada deve estar no frame 0 (use a legenda palavra-a-palavra ou texto_tela)`);
}

// 3) costura gancho→contexto (a maior queda de retenção nos 4 Shorts medidos)
const b2 = beats[1];
if (b2) {
  const s1 = sentences(b2.texto)[0] ?? "";
  if (DESCRIBE.test(s1.trim())) warns.push(`beat 2 abre descrevendo ("${s1}"): foi aí que 3 de 3 vídeos perderam 10-27 pts. Suba a aposta (nova consequência) em vez de situar`);
  const v1 = String(f0?.visual ?? "").trim().toLowerCase(), v2 = String(b2.visual ?? "").trim().toLowerCase();
  if (!v2) errs.push(`beat 2 sem "visual": o contexto precisa de imagem nova`);
  else if (v1 && v1 === v2) warns.push(`beat 2 com o mesmo visual do gancho: troque a imagem na costura (2-6 s)`);
  if (b2._b - b2._a > 8) warns.push(`beat 2 dura ${(b2._b - b2._a).toFixed(0)} s; contexto em uma frase (≤ 6 s)`);
}

// 4) escalada e virada
const esc = beats.filter((b) => b.tipo === "escalada").length;
if (esc < 2) warns.push(`só ${esc} beat(s) de escalada (3-5 no template): cada um precisa de visual novo e aposta maior`);
if (!beats.some((b) => ["virada", "pergunta", "revelacao", "reganho"].includes(b.tipo))) errs.push(`sem virada/pergunta/revelação: sem re-hook no meio a retenção cai (Terra: 0,38 aos 50 s)`);
if (!beats.some((b) => b.tipo === "payoff")) errs.push(`sem beat "payoff" (o mecanismo/resposta que cumpre o gancho)`);

// 5) fecho: gatilho de ação (comentário/compartilhamento) e loop
const last = beats.at(-1);
if (last) {
  if (last.tipo !== "fecho") errs.push(`o último beat precisa ser "fecho" (é "${last.tipo}")`);
  const tail = beats.slice(-2).map((b) => String(b.texto ?? "")).join(" ");
  const fechoDeclarado = ["callback", "cliffhanger-parte-2"].includes(B.copy?.fecho); // escolha consciente (oficio-profissional.md §8)
  if (!fechoDeclarado && !/\?/.test(tail) && !/\b(mande|manda|marque|marca|compartilh|comenta|conta)\b/i.test(tail)) warns.push(`fecho sem pergunta nem pedido de ação: 0 comentários e 0-1 shares nos Shorts medidos (se for um fecho de cena de propósito, declare copy.fecho = "callback")`);
  else if (/coment[ae]\w*\s*a[ií]\s*[!.]?\s*$/i.test(String(last.texto).trim()) && !/\?/.test(tail)) warns.push(`fecho "comenta aí" sem pergunta com dois lados: peça um lado ("Sim ou não?")`);
  if (words(last.texto).length < 4 && !String(last.texto_tela ?? "").trim()) warns.push(`fecho curto demais (${words(last.texto).length} palavras) e sem texto_tela: o CTA fica < 2 s na tela`);
  if (last._b - last._a < 2 && !real) warns.push(`fecho com ~${(last._b - last._a).toFixed(1)} s: o CTA precisa ficar ≥ 2 s na tela (Brasil: 0,5 s, 0 comentários)`);
  const lw = String(last.texto ?? "").toLowerCase(), fw = String(f0?.texto ?? "").toLowerCase();
  const key = words(fw).map((w) => w.replace(/[^\p{L}\d]/gu, "")).filter((w) => w.length > 4);
  if (key.length && !key.some((w) => lw.includes(w)) && !/volta|de novo|começ|primeir/i.test(lw)) warns.push(`fecho não faz callback do gancho (loop): repita uma palavra/imagem do começo para provocar replay (Peste: 58% chegaram ao fim)`);
}

// 5b) ofício (templates/oficio-profissional.md). Só AVISO: são hipóteses de n pequeno (regras-copy.yaml) e não reprovam.
// ERRO só para dado inconsistente que o próprio roteirista escreveu (laço fechado sem ter sido aberto).
const allText = beats.map((b) => String(b.texto ?? "")).join(" ");
const nSorte = (allText.match(/\b(por sorte|por azar|infelizmente|felizmente)\b/gi) ?? []).length;
const nVeja = (allText.match(/\bveja,/gi) ?? []).length;
const falas = (allText.match(/[“"][^”"]{4,}[”"]/g) ?? []).length;
if (nSorte >= 2) warns.push(`ofício: "por sorte/por azar" ${nSorte}×: fórmula repetida (5 de 5 roteiros nossos; referências A e B: 0). Máx. 1 par e só se os fatos fizerem a piada`);
if (nVeja >= 2) warns.push(`ofício: "Veja," ${nVeja}× (máx. 1, só se a explicação for encenável)`);
if (falas < 2) warns.push(`ofício: ${falas} fala(s) citada(s) entre aspas (referências: 2-3). Use citação documentada ou fala de figurante dramatizada (marque no SCRIPT.md); nunca invente fala de pessoa real`);
const L = (x) => (Array.isArray(x) ? x : x ? [x] : []);
const lacos = { n: 0, maior_intervalo_s: null };
if (!beats.some((b) => L(b.abre).length || L(b.fecha).length)) warns.push(`ofício: sem laços abertos (abre/fecha nos beats): o ritmo de recompensa não está escrito (oficio-profissional.md §10)`);
else {
  const abertos = new Set(), tAbre = [], iPay = beats.findIndex((b) => b.tipo === "payoff");
  let semLaco = null;
  beats.forEach((b, i) => {
    for (const id of L(b.abre)) { abertos.add(id); tAbre.push(b._a); lacos.n++; }
    for (const id of L(b.fecha)) { if (!abertos.has(id)) errs.push(`beat ${b.id ?? i + 1} fecha o laço "${id}", que nenhum beat anterior abriu`); abertos.delete(id); }
    if (iPay >= 0 && i < iPay && abertos.size === 0 && semLaco == null) semLaco = b.id ?? i + 1;
  });
  if (!L(beats[0]?.abre).length) warns.push(`ofício: o gancho não abre nenhum laço (abre) no beat 1`);
  const fimJanela = iPay >= 0 ? beats[iPay]._a : D, marcos = [...tAbre.filter((x) => x <= fimJanela), fimJanela];
  const gaps = marcos.slice(1).map((x, i) => x - marcos[i]);
  lacos.maior_intervalo_s = gaps.length ? Number(Math.max(...gaps).toFixed(1)) : null;
  if (lacos.maior_intervalo_s > 10) warns.push(`ofício: ${lacos.maior_intervalo_s} s sem abrir laço novo antes do payoff (alvo ≤ 8 s): o espectador não tem nada novo a esperar`);
  if (semLaco != null) warns.push(`ofício: nenhum laço aberto depois do beat ${semLaco}, antes do payoff`);
  const deProposito = new Set(L(B.copy?.lacos_de_proposito));
  const sobrou = [...abertos].filter((id) => !deProposito.has(id));
  if (sobrou.length) warns.push(`ofício: laço(s) ${sobrou.join(", ")} nunca fechado(s) (se for parte 2 de propósito, liste em copy.lacos_de_proposito)`);
}

// 6) variáveis de copy (Plano Mestre v4, C2): cada vídeo vira um ponto de dados em factory_resultados.
// Campos derivados são calculados aqui; os de julgamento são do roteirista e conferidos pelo revisor.
// Bloco ausente só avisa; valor fora da lista reprova (o dado não entraria na análise dos experimentos).
const COPY_ENUM = {
  abertura: ["pergunta-hipotetica", "afirmacao-absurda", "data-e-cena", "mito-desmontado", "2a-pessoa"],
  beat2: ["descricao", "aposta"],
  fecho: ["pergunta-2-lados", "cliffhanger-parte-2", "callback", "nenhum"],
};
const COPY_BOOL = ["stake_nacional", "promessa_titulo_entregue"];
const firstSent = sentences(f0?.texto)[0] ?? "";
const totalWords = beats.reduce((n, b) => n + words(b.texto).length, 0);
const payoff = beats.find((b) => b.tipo === "payoff");
const novos = beats.filter((b) => ["escalada", "virada", "revelacao", "payoff", "reganho"].includes(b.tipo)).map((b) => b._a);
const gaps = novos.slice(1).map((x, i) => x - novos[i]);
const derivado = {
  numero_na_1a_frase: NUM.test(firstSent),
  duracao_s: Math.round(D),
  wpm: D > 0 ? Math.round((totalWords / D) * 60) : null,
  posicao_da_resposta_pct: payoff && D > 0 ? Math.round((payoff._a / D) * 100) : null,
  ritmo_recompensa_s: gaps.length ? Number((gaps.reduce((a, b) => a + b, 0) / gaps.length).toFixed(1)) : null,
  beat2_sugerido: b2 ? (DESCRIBE.test((sentences(b2.texto)[0] ?? "").trim()) ? "descricao" : "aposta") : null,
  falas_citadas: falas,
  tiques_sorte_azar: nSorte,
  tiques_veja: nVeja,
  lacos: lacos.n,
  maior_intervalo_laco_s: lacos.maior_intervalo_s,
};
const C = B.copy;
if (!C || typeof C !== "object") warns.push(`sem bloco "copy" (C2): preencha abertura, stake_nacional, beat2, fecho, promessa_titulo_entregue e serie; derivados calculados abaixo`);
else {
  for (const [k, vals] of Object.entries(COPY_ENUM)) {
    if (C[k] == null) warns.push(`copy.${k} vazio (valores: ${vals.join(" | ")})`);
    else if (!vals.includes(C[k])) errs.push(`copy.${k} = "${C[k]}" fora da lista (${vals.join(" | ")})`);
  }
  for (const k of COPY_BOOL) {
    if (C[k] == null) warns.push(`copy.${k} vazio (true | false)`);
    else if (typeof C[k] !== "boolean") errs.push(`copy.${k} precisa ser true ou false`);
  }
  if (C.beat2 && derivado.beat2_sugerido && C.beat2 !== derivado.beat2_sugerido) warns.push(`copy.beat2 = "${C.beat2}", mas a 1ª frase do beat 2 parece "${derivado.beat2_sugerido}": o revisor confere`);
  if (C.serie != null && !(Number.isInteger(C.serie) && C.serie >= 0)) errs.push(`copy.serie precisa ser inteiro (0 = avulso, N = parte N)`);
  // ofício (oficio-profissional.md §2 e §13). O prefixo "ofício:" mantém estes avisos fora do grupo "copy.*" do C2.
  const ARCOS = ["genio-ridicularizado", "culatra", "boato", "voce-no-cenario", "misterio"];
  if (C.arco == null) warns.push(`ofício: copy.arco vazio (${ARCOS.join(" | ")})`);
  else if (!ARCOS.includes(C.arco)) errs.push(`copy.arco = "${C.arco}" fora da lista (${ARCOS.join(" | ")})`);
  if (C.nota_oficio == null) warns.push(`ofício: copy.nota_oficio vazio (0-20, rubrica do §13)`);
  else if (!(Number.isInteger(C.nota_oficio) && C.nota_oficio >= 0 && C.nota_oficio <= 20)) errs.push(`copy.nota_oficio precisa ser inteiro de 0 a 20`);
  else if (C.nota_oficio < 16) warns.push(`ofício: nota ${C.nota_oficio} < 16: reescreva só os dois piores itens da rubrica, uma vez, e siga`);
}
if (args.includes("--gravar-copy")) {
  B.copy = { ...(C ?? {}), ...Object.fromEntries(Object.entries(derivado).filter(([k]) => k !== "beat2_sugerido")) };
  if (!B.copy.beat2 && derivado.beat2_sugerido) B.copy.beat2 = derivado.beat2_sugerido;
  if (B.copy.numero_na_1a_frase == null) B.copy.numero_na_1a_frase = derivado.numero_na_1a_frase;
  for (const b of B.beats ?? []) { delete b._a; delete b._b; }
  fs.writeFileSync(p, JSON.stringify(B, null, 1) + "\n");
}

const status = errs.length ? "REPROVADO" : warns.length ? "APROVADO COM AVISOS" : "APROVADO";
console.log(`roteiro-check-short · ${p} · ${D.toFixed(0)} s (${src}) · ${beats.length} beats`);
for (const e of errs) console.log(`  ERRO   ${e}`);
for (const w of warns) console.log(`  AVISO  ${w}`);
console.log(`  COPY   derivado: ${JSON.stringify(derivado)}${args.includes("--gravar-copy") ? " (gravado em copy)" : ""}`);
console.log(status);
process.exit(errs.length ? 1 : 0);
