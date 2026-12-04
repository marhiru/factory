// Rig 3D do torso do elenco (funções PURAS, sem three): o corpo é 3D de verdade (rotação contínua com a câmera, braços e pernas em 2 ossos,
// objeto preso à mão) e só a CABEÇA continua um card 2D (rosto, expressões, chapéu/peruca do elenco.ts). Resolve pela raiz os defeitos do corpo-card
// medidos no a4: giro lado→frente sem rotação ("180° ao parar"), braço de 2 ossos desenhado em 2D, objeto desencaixado, câmera que gira em volta de um adesivo.
// Referencial do corpo (metros): x = DIREITA DA TELA quando yaw = 0 (personagem de frente para a câmera), y = cima, z = frente do personagem.
// Mundo: raiz = pé (x, y, z); yaw gira em Y: frente = (sin yaw, 0, cos yaw), lateral = (cos yaw, 0, -sin yaw). Medidas = as do desenho 2D (1000 un = 2,16 m).
export type V3 = [number, number, number];
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const len = (a: V3) => Math.hypot(a[0], a[1], a[2]);
const nrm = (a: V3): V3 => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
export const FOLGA = 0.985;

/** medidas do adulto (m). ARM/LEG = comprimento de CADA osso; o cabeça-card usa HEAD_UP acima do queixo. */
export const M = { HIP_Y: 0.64, TORSO: 0.53, SHOULDER: 0.2, HIP_W: 0.09, ARM: 0.24, LEG: 0.34, HEAD_W: 0.51 };

/** alvo da mão no referencial do corpo, RELATIVO AO OMBRO, em metros; "pend" = braço caído (balança na caminhada) */
export type Arm3 = "pend" | V3;
export type Pose3 = { yaw: number; fase?: number; modo?: "stand" | "stroll" | "march"; tilt?: number; E?: Arm3; D?: Arm3; passo?: number };
export type Juntas = {
  quadril: V3; pescoco: V3; ombroE: V3; ombroD: V3; cotoveloE: V3; cotoveloD: V3; maoE: V3; maoD: V3;
  quadrilE: V3; quadrilD: V3; joelhoE: V3; joelhoD: V3; peE: V3; peD: V3; frente: V3; lateral: V3;
};

/** 2 ossos em 3D. `polo` = para onde o cotovelo/joelho aponta (projetado perpendicular à corda). Alvo fora do alcance: a mão para no alcance (nunca estica). */
export const ik3 = (S: V3, alvo: V3, l1: number, l2: number, polo: V3): { med: V3; ponta: V3 } => {
  const v = sub(alvo, S), d0 = len(v), R = (l1 + l2) * FOLGA;
  const ponta = d0 > R ? add(S, mul(v, R / d0)) : alvo, w = sub(ponta, S), d = clamp(len(w), 1e-4, R), u = nrm(w);
  const a = clamp((l1 * l1 - l2 * l2 + d * d) / (2 * d), 0, d), h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  let pn = sub(polo, mul(u, dot(polo, u))); const lp = len(pn);
  pn = lp < 1e-6 ? nrm(sub([0, 0, 1], mul(u, u[2]))) : mul(pn, 1 / lp);
  return { med: add(add(S, mul(u, a)), mul(pn, h)), ponta };
};

/** vista da cabeça-card conforme o ângulo da câmera em relação ao rosto: frente | lado | costas, com achatamento (xs) no ponto de troca
 *  (a mesma ideia do `virar`: nunca pop). theta = ângulo da câmera em torno do personagem, 0 = câmera à frente; |theta| em rad. mirror: personagem olha para a esquerda da tela. */
export const B_FL = 0.62, B_LC = 2.55, JANELA = 0.2;
export const vistaCabeca = (theta: number) => {
  const t = Math.atan2(Math.sin(theta), Math.cos(theta)), a = Math.abs(t);
  const vista = a < B_FL ? "frente" : a < B_LC ? "lado" : "costas";
  const perto = (b: number) => (Math.abs(a - b) < JANELA ? 0.3 + 0.7 * Math.abs(Math.sin((Math.PI / 2) * (a - b) / JANELA)) : 1);
  return { vista: vista as "frente" | "lado" | "costas", xs: Math.min(perto(B_FL), perto(B_LC)), mirror: t < 0 && vista === "lado" };
};

export const juntas = (raiz: V3, p: Pose3): Juntas => {
  const y = p.yaw, f: V3 = [Math.sin(y), 0, Math.cos(y)], r: V3 = [Math.cos(y), 0, -Math.sin(y)], up: V3 = [0, 1, 0];
  const W = (v: V3): V3 => add(add(add(raiz, mul(r, v[0])), mul(up, v[1])), mul(f, v[2]));          // corpo -> mundo
  const ph = p.fase ?? 0, modo = p.modo ?? "stand", S = p.passo ?? (modo === "march" ? 0.55 : modo === "stroll" ? 0.4 : 0), lift = modo === "march" ? 0.14 : 0.09;
  const tilt = p.tilt ?? 0, bob = modo === "stand" ? 0 : 0.012 * Math.cos(4 * Math.PI * ph);
  // o quadril desce o que for preciso para o pé de apoio (no máx. S/2 à frente/atrás) alcançar o chão: sem isso a perna estica e o pé flutua
  const R = 2 * M.LEG * FOLGA, hMax = 0.985 * Math.sqrt(Math.max(0, R * R - (S / 2) * (S / 2)));
  const quadrilL: V3 = [0, Math.min(M.HIP_Y + bob, hMax), 0];
  const pescL: V3 = [0, quadrilL[1] + M.TORSO * Math.cos(tilt), M.TORSO * Math.sin(tilt)];
  const ombL = (s: number): V3 => [s * M.SHOULDER, pescL[1] - 0.05 * Math.cos(tilt), pescL[2] - 0.05 * Math.sin(tilt)];
  const perna = (s: number) => {                                   // s = +1 lado +x, -1 lado -x; fases opostas
    const th = 2 * Math.PI * (ph + (s > 0 ? 0 : 0.5)), fz = (S / 2) * Math.cos(th), fy = modo === "stand" ? 0 : lift * Math.max(0, -Math.sin(th));
    const q: V3 = [s * M.HIP_W, quadrilL[1], 0], pe: V3 = [s * M.HIP_W, fy, fz];
    return { q, ...ik3(W(q), W(pe), M.LEG, M.LEG, f) };               // joelho para a frente do personagem
  };
  const braco = (s: number, alvo: Arm3 | undefined) => {
    const S0 = ombL(s), swing = modo === "stand" ? 0 : 0.16 * Math.sin(2 * Math.PI * (ph + (s > 0 ? 0.5 : 0))) * (S / 0.4);
    const rel: V3 = !alvo || alvo === "pend" ? [s * 0.03, -(M.ARM * 2) * 0.93, swing] : alvo;
    const polo: V3 = [s * 0.5, -0.8, -0.35];                         // cotovelo para baixo, fora e um pouco atrás
    const ws = W(S0); return { ws, ...ik3(ws, W(add(S0, rel)), M.ARM, M.ARM, add(add(mul(r, polo[0]), mul(up, polo[1])), mul(f, polo[2]))) };
  };
  const pD = perna(+1), pE = perna(-1), aD = braco(+1, p.D), aE = braco(-1, p.E);
  return { quadril: W(quadrilL), pescoco: W(pescL), ombroE: aE.ws, ombroD: aD.ws, cotoveloE: aE.med, cotoveloD: aD.med, maoE: aE.ponta, maoD: aD.ponta,
    quadrilE: W([-M.HIP_W, quadrilL[1], 0]), quadrilD: W([M.HIP_W, quadrilL[1], 0]), joelhoE: pE.med, joelhoD: pD.med, peE: pE.ponta, peD: pD.ponta, frente: f, lateral: r };
};
