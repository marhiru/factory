// Física de atuação (origem: a4 r7, revisão de contatos/roupas): mola de 2ª ordem, atraso (follow-through), transferência de peso e pano.
// Tudo é função pura do tempo: a mola integra o histórico do sinal numa janela curta, então o Remotion pode renderizar
// quadros fora de ordem e em paralelo sem estado entre quadros. Nada aqui gera tremulação sem causa: só reage a movimento
// do corpo (deslocamento, inclinação, pulo) ou a um gatilho de palavra.

export type Sinal = (t: number) => number;
export type Mola = { f?: number; z?: number; janela?: number };

/** posição de uma massa presa ao sinal por mola (freq f Hz, amortecimento z), integrada em passos de 1/240 s */
export const segue = (sig: Sinal, t: number, o: Mola = {}) => {
  const f = o.f ?? 2.0, z = o.z ?? 0.38, J = o.janela ?? Math.min(2.4, 3.2 / (f * z + 0.2)), dt = 1 / 240, w = 2 * Math.PI * f;
  let tt = t - J, x = sig(tt), v = 0;
  const n = Math.round(J / dt);
  for (let i = 0; i < n; i++) { const u = sig(tt); v += (w * w * (u - x) - 2 * z * w * v) * dt; x += v * dt; tt += dt; }
  return x;
};
/** atraso da massa em relação ao corpo (follow-through): positivo quando o corpo já foi além e a massa ainda não chegou */
export const atraso = (sig: Sinal, t: number, o: Mola = {}) => segue(sig, t, o) - sig(t);
export const vel = (sig: Sinal, t: number, h = 1 / 60) => (sig(t + h) - sig(t - h)) / (2 * h);
export const acel = (sig: Sinal, t: number, h = 1 / 30) => (sig(t + h) - 2 * sig(t) + sig(t - h)) / (h * h);

const cl = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ss = (u: number) => { const x = cl(u); return x * x * x * (x * (6 * x - 15) + 10); };

/** deslocamento com antecipação e assentamento: sai de a para b entre t0 e t1; recua `ant` (fração do curso) antes de partir e
 *  passa `over` do alvo, voltando com mola (o corpo freia e acomoda) */
export const curso = (t: number, t0: number, t1: number, a: number, b: number, o: { ant?: number; pre?: number; over?: number } = {}) => {
  const d = b - a, pre = o.pre ?? 0.14, ant = o.ant ?? 0.06, over = o.over ?? 0.05;
  if (t < t0 - pre) return a;
  if (t < t0) return a - d * ant * Math.sin((Math.PI * (t - (t0 - pre))) / pre);
  if (t < t1) return a + d * ss((t - t0) / (t1 - t0));
  const u = t - t1; return b + d * over * Math.exp(-u * 7) * Math.sin(u * 16);
};

/** pulso de reação a um gatilho (susto, risada, impacto): antecipação curta, pico e assentamento amortecido; 0 fora do evento */
export const reacao = (t: number, t0: number, o: { pre?: number; f?: number; z?: number; amp?: number } = {}) => {
  const pre = o.pre ?? 0.1, amp = o.amp ?? 1, f = o.f ?? 2.6, z = o.z ?? 0.3;
  if (t < t0 - pre) return 0;
  if (t < t0) return -0.25 * amp * Math.sin((Math.PI * (t - (t0 - pre))) / pre);
  const u = t - t0, w = 2 * Math.PI * f; return amp * Math.exp(-z * w * u) * Math.sin(w * Math.sqrt(1 - z * z) * u + 0.0) * 1.15;
};

/** corpo andando/parando de lado no quadro: inclinação (graus) por transferência de peso = −aceleração lateral, com atraso;
 *  saia/casaca = atraso do quadril (follow-through) em fração da largura do card. `x` é a posição lateral no quadro (m). */
export const peso = (x: Sinal, t: number, o: { incl?: number; pano?: number; f?: number } = {}) => {
  const a = segue((tt) => acel(x, tt), t, { f: 3.2, z: 0.7 });
  const lag = atraso(x, t, { f: o.f ?? 2.2, z: 0.32 });
  return { tilt: cl(-(o.incl ?? 2.4) * a, -9, 9), sway: cl((o.pano ?? 0.22) * lag, -0.07, 0.07) };
};

/** pano de quem pula no lugar: a barra fica para trás na subida (fecha) e abre no pouso, assentando em ~0,3 s */
export const panoPulo = (y: Sinal, t: number, k = 1) => {
  const lag = atraso(y, t, { f: 3.0, z: 0.28 });
  return { flare: cl(-1.6 * lag * k, -0.05, 0.09) };
};

/** pano de quem inclina o corpo (tilt em graus): a saia segue a inclinação com atraso */
export const panoTilt = (tilt: Sinal, t: number, k = 1) => cl(-0.006 * k * atraso(tilt, t, { f: 2.4, z: 0.3 }), -0.06, 0.06);

/** caminhada vista de frente/costas: o quadril alterna a cada passo e a saia balança atrasada ~1/8 de ciclo */
export const panoPasso = (fase: number, amp = 0.018) => amp * Math.sin(2 * Math.PI * (fase - 0.12));

/** virar o corpo (r11b): troca de vista com transição em vez de pop. k 0..1 ao longo do giro (~0,25 s); o card achata até 30 % da
 *  largura (perfil de cos) e o desenho troca de vista no meio, quando está mais estreito. Fora do giro xs = 1. */
export const virar = <V extends string>(k: number, de: V, para: V) => {
  const c = Math.min(1, Math.max(0, k));
  return { vista: (c < 0.5 ? de : para) as V, xs: c <= 0 || c >= 1 ? 1 : 0.3 + 0.7 * Math.abs(Math.cos(Math.PI * c)) }; // mínimo 30 %: com 12 % o personagem sumia num quadro
};

/** vista de quem anda e PARA. Causa do "giro de 180° ao parar" medido no a4: a pose parada não dizia a vista, caía no padrão
 *  `frente`, e toda parada virava uma troca lado -> frente sem giro. Pura em t.
 *  - `depois` igual a `andando` (padrão): fica de perfil, sem giro nenhum (parar é só parar).
 *  - `depois` diferente: gira com `virar` em torno de `tParou` (dur s, centrado) e troca a vista no ponto mais estreito.
 *  Use SEMPRE o retorno nos dois ramos (andando e parado): { vista, xs }; nunca deixe `vista` implícito na pose parada. */
export const vistaAoParar = <V extends string>(t: number, tParou: number, o: { andando?: V; depois?: V; dur?: number } = {}) => {
  const andando = (o.andando ?? "lado") as V, depois = (o.depois ?? andando) as V, dur = o.dur ?? 0.3;
  if (depois === andando) return { vista: andando, xs: 1 };
  return virar(cl((t - (tParou - dur / 2)) / dur), andando, depois);
};

