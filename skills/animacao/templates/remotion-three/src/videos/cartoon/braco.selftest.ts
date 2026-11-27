// node --experimental-strip-types braco.selftest.ts
// Regressão do braço de 2 ossos: 6 trajetórias de gesto que reproduziam os defeitos do a4 (pop do cotovelo e braço esticado).
import { alcancar, cotovelo, compBraco, type P2 } from "./braco.ts";
const ok = (c: boolean, m: string) => { if (!c) { console.error("FALHOU:", m); process.exit(1); } console.log("ok", m); };
const HH = 222, l = HH * 0.5, S: P2 = [0, 0], nominal = 2 * l, N = 240;
const trajs: Record<string, (u: number) => [number, number]> = {
  "sobe ao lado (aponta)": (u) => [0.5, 0.6 - 1.35 * u],
  "cruza o corpo (cruzar braços)": (u) => [0.5 - 1.0 * u, 0.45],
  "segue objeto longe (alvo além do alcance)": (u) => [0.9 + 0.4 * u, 0.2],
  "aceno por cima do ombro": (u) => [0.9 - 1.1 * u, -0.9 + 0.4 * Math.sin(u * Math.PI)],
  "passa por baixo do peito": (u) => [0.1 + 0.6 * Math.cos(u * Math.PI), 0.5 + 0.3 * Math.sin(u * Math.PI)],
  "gesticula em círculo": (u) => [0.5 * Math.cos(u * 2 * Math.PI), 0.5 + 0.5 * Math.sin(u * 2 * Math.PI)],
};
for (const out of [1, -1]) for (const [nome, f] of Object.entries(trajs)) {
  let prev: P2 | null = null, salto = 0, maxL = 0, maxErro = 0;
  for (let i = 0; i <= N; i++) {
    const [x, y] = f(i / N), alvo: P2 = [x * HH * out, y * HH], H = alcancar(S, alvo, l, l), el = cotovelo(S, H, l, l, out);
    maxL = Math.max(maxL, compBraco(S, el, H));
    maxErro = Math.max(maxErro, Math.abs(Math.hypot(el[0], el[1]) - l)); // osso 1 mantém o comprimento (a menos da corda reta)
    if (prev) salto = Math.max(salto, Math.hypot(el[0] - prev[0], el[1] - prev[1]));
    prev = el;
  }
  ok(salto / l < 0.12, `${nome} (out ${out}): maior salto do cotovelo ${(100 * salto / l).toFixed(1)} % do osso por passo (< 12 %)`);
  ok(maxL <= nominal * 1.0001, `${nome} (out ${out}): braço nunca passa do nominal (${(maxL / nominal).toFixed(3)} x)`);
}
// a mão presa ao alcance: objeto segue a mão
const longe = alcancar(S, [3 * HH, 0], l, l); ok(Math.hypot(longe[0], longe[1]) <= nominal * 0.9851, "alvo além do alcance: a mão para no alcance dos ossos");
const perto = alcancar(S, [10, 20], l, l); ok(perto[0] === 10 && perto[1] === 20, "alvo dentro do alcance: a mão é o alvo");
// lado natural: mão para baixo => cotovelo para fora (D: x > 0; E: x < 0)
ok(cotovelo(S, [0, 150], l, l, 1)[0] > 0 && cotovelo(S, [0, 150], l, l, -1)[0] < 0, "mão embaixo: cotovelo para fora nos dois braços");
// mão estendida para o lado: cotovelo cai (y > 0), não sobe
ok(cotovelo(S, [200, 0], l, l, 1)[1] > 0 && cotovelo(S, [-200, 0], l, l, -1)[1] > 0, "braço estendido ao lado: cotovelo para baixo");
console.log("braco.selftest ok");
