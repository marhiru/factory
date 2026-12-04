// cartoon3d-v2 / esqueleto: esqueleto 3D de verdade (funções puras). O personagem NÃO é desenhado em 3D: estas juntas só dizem onde cada parte está;
// desenho.ts redesenha o corpo todo em 2D a cada quadro a partir delas. Pés plantados (IK), joelho e cotovelo dobram como junta real.
// Corpo: x = esquerda do personagem (aparece à direita da tela quando yaw = 0), y = cima, z = frente. Metros.
export type V3 = [number, number, number];
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const len = (a: V3) => Math.hypot(a[0], a[1], a[2]);
const nrm = (a: V3): V3 => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const lerp3 = (a: V3, b: V3, k: number): V3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
export const ss = (u: number) => { const x = Math.min(1, Math.max(0, u)); return x * x * (3 - 2 * x); };

export const M = { leg: 0.34, torso: 0.5, neck: 0.05, head: 0.25, up: 0.25, fore: 0.23, hipW: 0.09, shW: 0.17, ankle: 0.06 };

/** 2 ossos: o fim para no alcance (nunca estica por completo); `polo` = para onde o cotovelo/joelho aponta */
export const ik2 = (S: V3, T: V3, l1: number, l2: number, polo: V3) => {
  const v = sub(T, S), d0 = len(v), R = (l1 + l2) * 0.99, end = d0 > R ? add(S, mul(v, R / d0)) : T;
  const w = sub(end, S), d = Math.max(1e-4, len(w)), u = nrm(w), a = Math.min(d, Math.max(0, (l1 * l1 - l2 * l2 + d * d) / (2 * d))), h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  let pn = sub(polo, mul(u, dot(polo, u))); const lp = len(pn); pn = lp < 1e-6 ? [0, 0, 1] : mul(pn, 1 / lp);
  return { mid: add(add(S, mul(u, a)), mul(pn, h)), end };
};

/** pose = o que importa mudar: bacia, inclinação do tronco, alvos de mãos e pés (absolutos, no referencial do corpo), cabeça */
export type Pose = { pelvis: V3; lean: number; roll: number; twist: number; handL: V3; handR: V3; footL: V3; footR: V3; toeL: number; toeR: number; look: number; tilt: number };

const upDir = (lean: number): V3 => [0, Math.cos(lean), Math.sin(lean)];
export const ombro = (p: Pose, lado: 1 | -1): V3 => {
  const up = upDir(p.lean), chest = add(p.pelvis, mul(up, M.torso)), c = Math.cos(p.twist), s = Math.sin(p.twist);
  return add(chest, [lado * M.shW * c, lado * p.roll * 0.12, -lado * M.shW * s]);
};
const pend = (p: Pose, lado: 1 | -1, balanco = 0): V3 => add(ombro(p, lado), [lado * 0.03, -(M.up + M.fore) * 0.93, balanco]);

export type Juntas = { pelvis: V3; chest: V3; neck: V3; head: V3; hipL: V3; hipR: V3; shL: V3; shR: V3; elL: V3; elR: V3; haL: V3; haR: V3; knL: V3; knR: V3; anL: V3; anR: V3; toL: V3; toR: V3; headTilt: number; look: number; lean: number };
export const juntas = (p: Pose): Juntas => {
  const up = upDir(p.lean), chest = add(p.pelvis, mul(up, M.torso)), neck = add(chest, mul(up, M.neck)), hu = upDir(p.lean * 0.35), head = add(neck, mul(hu, M.head));
  const shL = ombro(p, 1), shR = ombro(p, -1), hipL = add(p.pelvis, [M.hipW, 0, 0]), hipR = add(p.pelvis, [-M.hipW, 0, 0]);
  const aL = ik2(shL, p.handL, M.up, M.fore, [0.35, -0.25, -0.9]), aR = ik2(shR, p.handR, M.up, M.fore, [-0.35, -0.25, -0.9]);
  const anL: V3 = add(p.footL, [0, M.ankle, 0]), anR: V3 = add(p.footR, [0, M.ankle, 0]);
  const lL = ik2(hipL, anL, M.leg, M.leg, [0.1, 0, 1]), lR = ik2(hipR, anR, M.leg, M.leg, [-0.1, 0, 1]);
  const toe = (an: V3, a: number): V3 => add(an, [Math.sin(a) * 0.14, -M.ankle + 0.015, Math.cos(a) * 0.14]);
  return { pelvis: p.pelvis, chest, neck, head, hipL, hipR, shL, shR, elL: aL.mid, elR: aR.mid, haL: aL.end, haR: aR.end, knL: lL.mid, knR: lR.mid, anL: lL.end, anR: lR.end, toL: toe(lL.end, p.toeL), toR: toe(lR.end, p.toeR), headTilt: p.tilt, look: p.look, lean: p.lean };
};

export const mixPose = (a: Pose, b: Pose, k: number): Pose => ({
  pelvis: lerp3(a.pelvis, b.pelvis, k), lean: lerp(a.lean, b.lean, k), roll: lerp(a.roll, b.roll, k), twist: lerp(a.twist, b.twist, k),
  handL: lerp3(a.handL, b.handL, k), handR: lerp3(a.handR, b.handR, k), footL: lerp3(a.footL, b.footL, k), footR: lerp3(a.footR, b.footR, k),
  toeL: lerp(a.toeL, b.toeL, k), toeR: lerp(a.toeR, b.toeR, k), look: lerp(a.look, b.look, k), tilt: lerp(a.tilt, b.tilt, k),
});

/** monta uma pose: mãos "pend" caem ao lado (com balanço opcional) */
export const pose = (o: Partial<Pose> & { balL?: number; balR?: number }): Pose => {
  const p: Pose = { pelvis: [0, 0.66, 0], lean: 0.03, roll: 0, twist: 0, handL: [0, 0, 0], handR: [0, 0, 0], footL: [0.1, 0, 0], footR: [-0.1, 0, 0], toeL: 0.15, toeR: -0.15, look: 0, tilt: 0, ...o };
  if (!o.handL) p.handL = pend(p, 1, o.balL ?? 0); if (!o.handR) p.handR = pend(p, -1, o.balR ?? 0);
  return p;
};

export const POSES = {
  parado: () => pose({}),
  sentado: () => pose({ pelvis: [0, 0.42, -0.05], lean: 0.2, footL: [0.12, 0, 0.42], footR: [-0.12, 0, 0.38], toeL: 0.1, toeR: -0.1, handL: [0.13, 0.5, 0.3], handR: [-0.13, 0.5, 0.3] }),
  ajoelhado: () => pose({ pelvis: [0, 0.4, 0], lean: 0.05, footL: [0.12, 0, 0.36], footR: [-0.1, 0.0, -0.3], toeL: 0.1, toeR: -0.1, handL: [0.15, 0.5, 0.33], handR: [-0.12, 0.4, 0.2] }),
  agachado: () => pose({ pelvis: [0, 0.38, -0.08], lean: 0.75, footL: [0.13, 0, 0.1], footR: [-0.13, 0, 0.1], toeL: 0.12, toeR: -0.12, handL: [0.12, 0.05, 0.52], handR: [-0.1, 0.18, 0.45], look: 0.0 }),
  susto: () => pose({ pelvis: [0, 0.7, -0.08], lean: -0.18, footL: [0.14, 0, 0.12], footR: [-0.14, 0, -0.18], toeL: 0.2, toeR: -0.2, handL: [0.32, 1.52, 0.12], handR: [-0.32, 1.5, 0.12], tilt: -0.06 }),
  alcancar: () => pose({ pelvis: [0, 0.64, 0], lean: 0.2, footL: [0.1, 0, 0.05], footR: [-0.1, 0, -0.1], handR: [-0.1, 1.22, 0.62], handL: [0.12, 0.7, 0.05], twist: 0.2 }),
  corrida: (f: number) => andar(f, true),
};

/** ciclo de passo: pé em apoio PARADO no mundo (o corpo avança `passo` por apoio), pé em balanço faz arco; braços opostos às pernas */
export const PASSO = 0.42;
export const andar = (fase: number, corre = false): Pose => {
  const S = corre ? PASSO * 1.5 : PASSO, apoio = corre ? 0.45 : 0.62, y0 = corre ? 0.6 : 0.62;
  const foot = (off: number): { p: V3; u: number } => {
    const u = (((fase + off) % 1) + 1) % 1;
    if (u < apoio) return { p: [0, 0, S / 2 - S * (u / apoio)], u };
    const v = (u - apoio) / (1 - apoio); return { p: [0, (corre ? 0.22 : 0.1) * Math.sin(Math.PI * v), -S / 2 + S * ss(v)], u };
  };
  const L = foot(0), R = foot(0.5), bob = (corre ? 0.05 : 0.025) * (1 + Math.cos(4 * Math.PI * fase)) / 2;
  const sw = Math.sin(2 * Math.PI * fase), A = corre ? 0.3 : 0.17;
  return pose({
    pelvis: [0.015 * Math.sin(2 * Math.PI * fase), y0 - 0.02 + bob, 0], lean: corre ? 0.22 : 0.07, twist: -0.12 * sw, roll: 0.1 * sw,
    footL: [0.09, L.p[1], L.p[2]], footR: [-0.09, R.p[1], R.p[2]], toeL: 0.1, toeR: -0.1, balL: A * sw, balR: -A * sw, tilt: 0.02 * sw,
  });
};
