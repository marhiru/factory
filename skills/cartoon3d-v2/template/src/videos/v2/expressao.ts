// cartoon3d-v2 / expressao: o rosto NÃO é uma face fixa por emoção. É um vetor de canais contínuos; emoções se misturam (ex. 0,6 surpresa + 0,4 preocupado)
// e a troca leva vários quadros: sobrancelha primeiro, boca depois; a troca de forma do olho fica escondida numa piscada; a cabeça dá um pequeno pulo.
export type Face = { browY: number; browAng: number; eye: number; mouthOpen: number; mouthCurve: number; mouthW: number };
export const EXPR: Record<string, Face> = {
  neutra:       { browY: 0,    browAng: 0,    eye: 1,    mouthOpen: 0,   mouthCurve: 0,    mouthW: 0.5 },
  surpresa:     { browY: 0.9,  browAng: 0.2,  eye: 1.3,  mouthOpen: 0.8, mouthCurve: 0,    mouthW: 0.35 },
  medo:         { browY: 0.6,  browAng: 0.7,  eye: 1.25, mouthOpen: 0.5, mouthCurve: -0.4, mouthW: 0.7 },
  riso:         { browY: 0.3,  browAng: 0,    eye: 0.3,  mouthOpen: 0.9, mouthCurve: 1,    mouthW: 1 },
  serio:        { browY: -0.2, browAng: -0.3, eye: 0.8,  mouthOpen: 0,   mouthCurve: -0.1, mouthW: 0.5 },
  preocupado:   { browY: 0.3,  browAng: 0.8,  eye: 1,    mouthOpen: 0,   mouthCurve: -0.35, mouthW: 0.6 },
  dor:          { browY: 0.1,  browAng: 0.9,  eye: 0.25, mouthOpen: 0.4, mouthCurve: -0.7, mouthW: 0.8 },
  raiva:        { browY: -0.5, browAng: -1,   eye: 0.85, mouthOpen: 0.3, mouthCurve: -0.5, mouthW: 0.8 },
  sorrisoLargo: { browY: 0.2,  browAng: 0,    eye: 0.6,  mouthOpen: 0.5, mouthCurve: 1,    mouthW: 1.2 },
};
const K = Object.keys(EXPR[("neutra")]) as (keyof Face)[];
/** mistura de emoções: pesos {surpresa: 0.6, preocupado: 0.4} (normalizados) */
export const mistura = (w: Record<string, number>): Face => {
  const tot = Object.values(w).reduce((a, b) => a + b, 0) || 1, o = {} as Face;
  for (const k of K) o[k] = Object.entries(w).reduce((s, [n, x]) => s + EXPR[n][k] * x, 0) / tot;
  return o;
};
const e = (u: number) => { const x = Math.min(1, Math.max(0, u)); return x * x * (3 - 2 * x); };
export const piscada = (k: number) => Math.max(0, 1 - Math.abs(k - 0.5) / 0.14);   // 1 no meio da troca, 0 fora dela
/** troca de a para b com k = 0..1 (use ~6-8 quadros): sobrancelha lidera, boca atrasa 25 %, olho troca escondido pela piscada. pop = pulo da cabeça */
export const trocar = (a: Face, b: Face, k: number): { face: Face; pop: number } => {
  const kb = e(k * 1.5), km = e((k - 0.25) * 1.5), eyeBase = k < 0.5 ? a.eye : b.eye;
  return { face: { browY: a.browY + (b.browY - a.browY) * kb, browAng: a.browAng + (b.browAng - a.browAng) * kb, eye: eyeBase * (1 - piscada(k)),
    mouthOpen: a.mouthOpen + (b.mouthOpen - a.mouthOpen) * km, mouthCurve: a.mouthCurve + (b.mouthCurve - a.mouthCurve) * km, mouthW: a.mouthW + (b.mouthW - a.mouthW) * km }, pop: Math.sin(Math.PI * Math.min(1, k)) };
};
