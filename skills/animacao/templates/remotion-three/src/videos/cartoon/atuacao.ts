// Atuação dos personagens 2D (expressão, gesto, caminhada) medida/lida quadro a quadro em dois shorts de referência
// (skills/animacao/SKILL.md#atuação-dos-personagens-gesto-fluidez-e-expressão-reverso-de-duas-referências). Funções puras e determinísticas (render fora de ordem
// dá o mesmo quadro). As expressões usam os nomes de `Expr` do toon.ts; as marcadas "NOVA" precisam ser desenhadas
// em FACE (ver doc, seção 3) e entram aqui como string para o desenhista cobrir.
// Convenção: f = frames a 30 fps RELATIVOS à palavra-âncora (0 = início da palavra no words.json).
// A expressão antecipa a palavra em `ADIANTA` frames (reação antes da fala), e toda troca grande esconde-se num blink.
export const FPS = 30;
export const ADIANTA = 2;

export type ExprRef =
  | "neutral" | "stern" | "grin" | "laugh" | "nervous" | "shock" | "relief" | "pained"          // existentes em toon.ts
  | "cetico" | "olhos_fechados" | "esbugalhado" | "preocupado" | "grito" | "risada_dentes" | "risada_chorando" | "arco_feliz"; // NOVAS
export type Fx2D = "suor" | "linhas_velocidade" | "blush" | "lagrima" | "zzz" | "sparkle" | "impacto";
export type Tecla = { f: number; expr: ExprRef; fx?: Fx2D[]; escala?: number; rot?: number; gesto?: string; olhar?: [number, number] };

/** Linha do tempo de "choque": cético → blink → olhos esbugalhados → preocupado + suor → grito → susto com punch.
 *  Lida em B (4,0-5,3 s): ~12 trocas em 38 f; holds de 6-7 f nos trechos calmos, 2-3 f nos de reação. */
export const SUSTO: Tecla[] = [
  { f: 0, expr: "neutral", gesto: "braco_segue_objeto" },
  { f: 3, expr: "cetico" },
  { f: 9, expr: "olhos_fechados" },            // blink de cobertura (2 f)
  { f: 11, expr: "esbugalhado", escala: 1.0 }, // pop: de fenda a círculo com aro
  { f: 14, expr: "preocupado" },
  { f: 17, expr: "preocupado", fx: ["suor"] },
  { f: 20, expr: "grito", gesto: "braco_sobe_overshoot" },
  { f: 21, expr: "olhos_fechados" },           // blink de cobertura no grito
  { f: 23, expr: "shock", fx: ["suor", "linhas_velocidade"], escala: 1.0, gesto: "aponta" },
  { f: 29, expr: "shock", fx: ["suor", "linhas_velocidade"], escala: 1.25, rot: -2 }, // punch-in junto da câmera
];

/** Riso em escalada: sério → arcos → blush → boca com dentes → cabeça rola → lágrimas; loop de 4-6 f depois. */
export const RISADA: Tecla[] = [
  { f: 0, expr: "stern" },
  { f: 4, expr: "arco_feliz" },
  { f: 6, expr: "arco_feliz", fx: ["blush"] },
  { f: 8, expr: "risada_dentes", fx: ["blush"], rot: 0 },
  { f: 11, expr: "risada_dentes", fx: ["blush"], rot: -12 },          // cabeça rola para trás 10-15°
  { f: 14, expr: "risada_chorando", fx: ["blush", "lagrima"], rot: -12 },
];
/** Oscilação do loop do riso: cabeça ±3-4° e corpo ±2 %, período 4-6 f */
export const loopRiso = (f: number, per = 5, rotAmp = 3.5) => ({ rot: Math.sin((2 * Math.PI * f) / per) * rotAmp, bob: Math.sin((2 * Math.PI * f) / per + 1.1) * 0.02 });

/** Caminhada de pânico (A, cozinha): ciclo completo = 12 f (2 passos, 5 passos/s), personagem fica no lugar e o piso corre */
export const caminhada = (f: number, o: { ciclo?: number; bob?: number; lean?: number } = {}) => {
  const c = o.ciclo ?? 12, ph = ((f % c) + c) % c / c, s = Math.sin(2 * Math.PI * ph);
  return { fase: ph, pernaA: s, pernaB: -s, bracos: -s * 0.6, bob: Math.abs(s) * (o.bob ?? 0.05), lean: (o.lean ?? 4) * (0.5 + 0.5 * Math.cos(4 * Math.PI * ph)) };
};

/** Cascata de reação do grupo: cada um entra `passo` f depois do anterior (3-6 f nas referências) */
export const cascata = (n: number, base: number, passo = 4, jitter = (i: number) => ((i * 7) % 3) - 1) => Array.from({ length: n }, (_, i) => base + i * passo + jitter(i));

/** Mola subamortecida para escala/gesto com overshoot (punch-in de cabeça, braço que sobe): 1 → alvo com ~10 % de overshoot em ~8 f */
export const mola = (f: number, alvo: number, de = 1, durF = 8) => {
  const u = Math.max(0, f) / durF; if (u >= 3) return alvo;
  return alvo + (de - alvo) * Math.exp(-4.5 * u) * Math.cos(2 * Math.PI * 0.55 * u * 1.0);
};

/** Estado numa linha do tempo ancorada em `fAncora` (frame absoluto da palavra). Hold da última tecla; sem tween de expressão. */
export const estadoEm = (keys: Tecla[], fAncora: number, f: number): Tecla => {
  const r = f - fAncora + ADIANTA; let cur = keys[0];
  for (const k of keys) if (r >= k.f) cur = k; else break;
  return cur;
};

/** Piscada automática de 4 f (meio→fechado→fechado→meio), intervalo 0,5-2,3 s por semente; devolve 0..1 de fechamento */
export const piscada = (f: number, seed = 1) => {
  let t = 0, i = 0;
  for (;;) {
    const r = Math.sin(seed * 91.7 + i * 12.9898) * 43758.5453, gap = Math.round((0.5 + 1.8 * (r - Math.floor(r))) * FPS);
    t += gap; const d = f - t;
    if (d < 0) return 0;
    if (d < 4) return [0.5, 1, 1, 0.5][d];
    t += 4; i++;
  }
};
