// Vocabulário de câmera 3D do perfil cartoon-3d, medido por fluxo óptico em dois shorts de referência
// (ref: skills/animacao/escopos/cartoon-3d.md). Funções PURAS (sem three): devolvem {pos, look, fov, roll}
// em função de um progresso 0..1 já suavizado; a composição escolhe frames, `pos` mundo em metros, `fov` vertical em graus.
// Mesma convenção de story.ts (Cam). Rode `node --experimental-strip-types camrig.selftest.ts` para conferir os números.
export type V3 = [number, number, number];
export type Cam = { pos: V3; look: V3; fov: number; roll: number };

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
/** smootherstep simétrico: ataque = saída (medido: ttp 0,49-0,50 em glides e whips) */
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const lerp3 = (a: V3, b: V3, k: number): V3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
const rad = (d: number) => (d * Math.PI) / 180;

/** Alvos medidos (px da largura 1080 por frame, 30 fps). Mediana dos dois vídeos; ver a tabela do doc. */
export const MEDIDO = {
  glide: { durF: [24, 36], picoPx: [14, 20], simetria: 0.5 },
  whip: { durF: [10, 13], picoPx: [48, 54], picoMax: 82, simetria: 0.5, corteNoPico: true },
  dissolveF: [4, 8],            // mesma direção de câmera atravessando o dissolve
  medianaPx: [4.0, 4.7],        // câmera nunca para: só 3-5 % dos frames abaixo de 0,5 px/frame
  paradosMax: 0.05,
  intervaloWhipS: [5, 14],      // whip entre assuntos/lugares; glide de 1-2 s o resto do tempo
} as const;

/** px/frame (largura 1080) de um deslocamento angular de yaw/pitch, para converter orçamento de px em graus */
export const pxPorGrau = (fovV: number, h = 1920) => (h / 2 / Math.tan(rad(fovV / 2))) * (Math.PI / 180);

/** ORBIT: câmera num arco em torno do sujeito (jarra, locomotiva). az em graus; r em metros; h = altura da câmera.
 *  Paralaxe de verdade: fundo e primeiro plano andam em sentidos opostos (o que o 'inv' do camera.py mede). */
export const orbit = (c: { alvo: V3; r0: number; r1?: number; az0: number; az1: number; h0: number; h1?: number; fov?: number; fov1?: number; roll?: number; olhaY?: number }, u: number): Cam => {
  const k = glide(u), az = rad(lerp(c.az0, c.az1, k)), r = lerp(c.r0, c.r1 ?? c.r0, k), h = lerp(c.h0, c.h1 ?? c.h0, k);
  const look: V3 = [c.alvo[0], c.alvo[1] + (c.olhaY ?? 0), c.alvo[2]];
  return { pos: [c.alvo[0] + r * Math.sin(az), h, c.alvo[2] + r * Math.cos(az)], look, fov: lerp(c.fov ?? 38, c.fov1 ?? c.fov ?? 38, k), roll: c.roll ?? 0 };
};

/** TRACK: câmera corre ao lado de algo que se move (trem), mantendo a lateral; `vel` m/s do alvo, `lead` m à frente */
export const track = (c: { alvo0: V3; vel: V3; lateral: V3; lead?: number; fov?: number; roll?: number }, t: number): Cam => {
  const a: V3 = [c.alvo0[0] + c.vel[0] * t, c.alvo0[1] + c.vel[1] * t, c.alvo0[2] + c.vel[2] * t];
  const n = Math.hypot(...c.vel) || 1, lead = c.lead ?? 0;
  const look: V3 = [a[0] + (c.vel[0] / n) * lead, a[1], a[2] + (c.vel[2] / n) * lead];
  return { pos: [a[0] + c.lateral[0], a[1] + c.lateral[1], a[2] + c.lateral[2]], look, fov: c.fov ?? 40, roll: c.roll ?? 0 };
};

/** CRANE: sobe/desce em arco mantendo o olhar; típico: de alto-aberto (estabelece) até altura do rosto do personagem */
export const crane = (c: { de: V3; para: V3; look0: V3; look1?: V3; fov0?: number; fov1?: number; roll?: number }, u: number): Cam => {
  const k = glide(u);
  return { pos: lerp3(c.de, c.para, k), look: lerp3(c.look0, c.look1 ?? c.look0, k), fov: lerp(c.fov0 ?? 42, c.fov1 ?? c.fov0 ?? 42, k), roll: c.roll ?? 0 };
};

/** MACRO PUSH: entra no herói (cabeça do dragão, roda) com fov fechando; devolve também o foco (m) para o DOF e o cInf alvo */
export const macroPush = (c: { de: V3; para: V3; look: V3; fov0?: number; fov1?: number }, u: number): Cam & { foco: number; cInf: number } => {
  const k = glide(u), pos = lerp3(c.de, c.para, k);
  const foco = Math.hypot(pos[0] - c.look[0], pos[1] - c.look[1], pos[2] - c.look[2]);
  return { pos, look: c.look, fov: lerp(c.fov0 ?? 40, c.fov1 ?? 26, k), roll: 0, foco, cInf: lerp(6, 16, k) }; // macro: 12-16 px a 1080 de largura
};

// ---------------- ROSTO (close de rosto: a cabeça cobre ~40-49 % da LARGURA do quadro) ----------------
// Medido nas referências (hook de B: 37-46 % da largura aos 0,7 s, 4,3-5,8 s; picos de ~45-49 % com chapéu/adorno; A usa objeto-herói
// e não tem). "Rosto" = largura da cabeça ÷ largura do quadro (vertical 9:16). A cabeça desenhada tem 2 x 118 x SU = 0,51 m (adulto;
// criança 0,48) ANTES da escala do ator. O close de rosto no gancho (0-6 s) é hipótese D do diagnóstico, exigida pelo dono para os Shorts
// cartoon-3d com personagem; shorts de objeto-herói declaram a dispensa (scripts/rosto-analise.mjs).
export const CABECA_M = 0.51;
export const ROSTO = { gancho: { janelaS: 6, min: 0.35 }, pico: 0.45, max: 0.49 } as const;
/** distância (m) da lente ao rosto para a cabeça ocupar `frac` da largura do quadro (fovV = fov vertical em graus) */
export const distParaRosto = (cabecaM: number, frac: number, fovV: number, aspecto = 9 / 16) => cabecaM / (frac * 2 * Math.tan(rad(fovV / 2)) * aspecto);
/** inverso: fração da largura do quadro que a cabeça ocupa a `dist` metros */
export const fracRosto = (cabecaM: number, dist: number, fovV: number, aspecto = 9 / 16) => cabecaM / (2 * dist * Math.tan(rad(fovV / 2)) * aspecto);
/** ROSTO PUSH: câmera entra no rosto, de `frac0` até `frac1` da largura do quadro (glide simétrico), vindo da direção `dir` (de onde a lente olha para
 *  o rosto: [0,0,1] = de frente, [0.6,0.1,1] = 3/4). `rosto` = centro da cabeça (m); `cabecaM` já com a escala do ator. Devolve também o foco (m) e o
 *  cInf do DOF (close: bokeh de 12-16 px a 1080) e a fração atual. `aspecto` = largura/altura do quadro (9/16 vertical). Pura. */
export const rostoPush = (c: { rosto: V3; dir?: V3; cabecaM?: number; frac0?: number; frac1?: number; fov0?: number; fov1?: number; roll?: number; aspecto?: number }, u: number): Cam & { foco: number; cInf: number; frac: number } => {
  const k = glide(u), fov = lerp(c.fov0 ?? 34, c.fov1 ?? 28, k), frac = lerp(c.frac0 ?? 0.2, c.frac1 ?? 0.46, k);
  const d = c.dir ?? [0.35, 0.05, 1], n = Math.hypot(d[0], d[1], d[2]) || 1, dist = distParaRosto(c.cabecaM ?? CABECA_M, frac, fov, c.aspecto ?? 9 / 16);
  const pos: V3 = [c.rosto[0] + (d[0] / n) * dist, c.rosto[1] + (d[1] / n) * dist, c.rosto[2] + (d[2] / n) * dist];
  return { pos, look: c.rosto, fov, roll: c.roll ?? 0, foco: dist, cInf: lerp(6, 14, k), frac };
};

/** BREATHE: deriva mínima em planos de apoio (push 0,15-0,35 %/frame) para a câmera nunca ficar parada */
export const breathe = (cam: Cam, f: number, f0 = 0, taxa = 0.0025): Cam => {
  const k = Math.exp(-taxa * Math.max(0, f - f0));
  return { ...cam, pos: lerp3(cam.look, cam.pos, k) };
};

/** WHIP: transição de câmera que ESCONDE o corte. `dur` 10-13 f; a metade 1 acelera a câmera A para o lado `dir`
 *  (+1 direita, -1 esquerda; eixo 'y' = tilt), a metade 2 chega na B vinda do lado oposto e desacelera.
 *  O corte de plano acontece em `mostraB` (frame do pico, blur máximo). `blur.px` = comprimento do borrão direcional
 *  a 1080 de largura (estimativa visual: ~1-2 x o deslocamento/frame, obturador 360-720°); `blur.angulo` em rad. */
export const whip = (A: Cam, B: Cam, i: number, o: { dur?: number; dir?: 1 | -1; eixo?: "x" | "y"; picoPx?: number } = {}) => {
  const dur = o.dur ?? 12, dir = o.dir ?? 1, eixo = o.eixo ?? "x", pico = o.picoPx ?? 50;
  const u = clamp01(i / dur), mostraB = u >= 0.5;
  const base = mostraB ? B : A;
  // graus totais de cada metade: pico do smootherstep = 1,875 * G / (dur/2)  =>  G = pico * (dur/2) / 1,875 px
  const grausTotal = (pico * (dur / 2)) / 1.875 / pxPorGrau(base.fov);
  const fase = mostraB ? 1 - (u - 0.5) * 2 : u * 2;          // 0..1 subindo até o corte, 1..0 depois
  const off = glide(fase) * grausTotal * (mostraB ? -dir : dir);
  const dx = base.look[0] - base.pos[0], dy = base.look[1] - base.pos[1], dz = base.look[2] - base.pos[2];
  let look: V3;
  if (eixo === "x") { const a = rad(off), c = Math.cos(a), s = Math.sin(a); look = [base.pos[0] + dx * c - dz * s, base.look[1], base.pos[2] + dx * s + dz * c]; }
  else { const d = Math.hypot(dx, dz) || 1, p = Math.atan2(dy, d) + rad(off); look = [base.pos[0] + (dx / d) * Math.cos(p) * d, base.pos[1] + Math.sin(p) * d, base.pos[2] + (dz / d) * Math.cos(p) * d]; }
  const vel = Math.sin(Math.PI * u);                               // sino: 0 nas pontas, 1 no corte
  return { cam: { ...base, look }, mostraB, blur: { px: vel * pico * 1.5, angulo: eixo === "x" ? 0 : Math.PI / 2 }, vel };
};

/** Pico de velocidade (px/frame a 1080) de um glide de `dist` px em `dur` frames; = 1,875 * dist / dur (smootherstep) */
export const picoGlide = (distPx: number, durF: number) => (1.875 * Math.abs(distPx)) / durF;
/** Duração mínima (frames) para um deslocamento caber no teto de pico do estilo */
export const durMinima = (distPx: number, picoMax = 20) => Math.ceil((1.875 * Math.abs(distPx)) / picoMax);
