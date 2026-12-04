// Braço de 2 ossos (funções PURAS, sem three nem canvas): o desenho do elenco usa isto para ombro → cotovelo → mão.
// Corrige os dois defeitos medidos no `ik` antigo do a4 (varredura de 6 trajetórias comuns de gesto):
//  1. POP do cotovelo: a escolha do lado era um score discreto; quando a mão cruzava a linha ombro-"cotovelo natural" o cotovelo
//     saltava 93-166 % do osso num quadro. Agora o lado é um blend contínuo (tanh) que passa pela corda reta ombro-mão.
//  2. ESTICAR: com o alvo além do alcance o braço desenhado chegava a 1,32 x o nominal e a mão ficava longe do objeto.
//     Agora `alcancar` prende a mão ao alcance dos ossos; o objeto na mão segue a MÃO, nunca o alvo.
// Convenção do canvas: y para baixo; `out` = +1 para o braço D (cotovelo para fora/direita), -1 para o E.
export type P2 = [number, number];
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/** fração do alcance total (l1 + l2) que a mão pode usar: abaixo de 1 para o braço nunca travar totalmente reto */
export const FOLGA = 0.985;
/** largura (em unidades do score) da zona em que o cotovelo troca de lado; menor = troca mais seca */
export const LARG_LADO = 0.22;

/** mão efetiva: o alvo, se couber; senão o ponto do alcance máximo na mesma direção */
export const alcancar = (S: P2, alvo: P2, l1: number, l2: number): P2 => {
  const dx = alvo[0] - S[0], dy = alvo[1] - S[1], d = Math.hypot(dx, dy), R = (l1 + l2) * FOLGA;
  return d <= R || d === 0 ? alvo : [S[0] + (dx / d) * R, S[1] + (dy / d) * R];
};

/** cotovelo contínuo. `H` deve ser a mão já passada por `alcancar`. */
export const cotovelo = (S: P2, H: P2, l1: number, l2: number, out: number): P2 => {
  const dx = H[0] - S[0], dy = H[1] - S[1], d = clamp(Math.hypot(dx, dy), 1, (l1 + l2) * FOLGA), b = Math.atan2(dy, dx);
  const proj = clamp((l1 * l1 + d * d - l2 * l2) / (2 * d), 0, d);          // distância do ombro ao pé da perpendicular do cotovelo
  const h = Math.sqrt(Math.max(0, l1 * l1 - proj * proj));                  // altura do cotovelo sobre a corda ombro-mão
  // lado natural: cotovelo para baixo e para fora. g > 0 escolhe o lado b + A (mesmo sinal do score antigo).
  const g = 0.7 * Math.cos(b) - 0.5 * out * Math.sin(b), s = Math.tanh(g / LARG_LADO);
  const ux = Math.cos(b), uy = Math.sin(b);
  return [S[0] + proj * ux - s * h * uy, S[1] + proj * uy + s * h * ux];
};

/** comprimento da poligonal ombro → cotovelo → mão (para as travas) */
export const compBraco = (S: P2, el: P2, H: P2) => Math.hypot(el[0] - S[0], el[1] - S[1]) + Math.hypot(H[0] - el[0], H[1] - el[1]);
