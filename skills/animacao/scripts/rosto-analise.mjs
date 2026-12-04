// Análise pura do "close de rosto" a partir da trilha (quadros = Map f -> { f, shot, a: [{ id, vis, sx, cw, ... }] }; cw = largura da cabeça ÷ largura do quadro,
// medida GEOMÉTRICA do logTrilha, sem detecção de imagem). Alvos calibrados nas referências (camrig.ts ROSTO): B tem 37-46 % aos 0,7 s e 4,3-5,8 s (hook) e picos de
// ~45-49 %; A (objeto-herói) não tem. Exigido nos Shorts cartoon-3d COM personagem; objeto-herói declara a dispensa com motivo.
//   gancho: algum quadro com cw >= 0,35 nos primeiros 6 s;  pico: algum quadro com cw >= 0,45 em qualquer ponto.
export const ALVO = { janelaS: 6, gancho: 0.35, pico: 0.45, fps: 30 };
const visivel = (p) => p.vis !== false && p.sx > -0.1 && p.sx < 1.1 && (p.cw ?? 0) > 0;
/** série de rosto por quadro: maior cw entre os atores visíveis, com o ator */
export function serie(Q) {
  return [...Q.values()].sort((a, b) => a.f - b.f).map((q) => {
    let best = { cw: 0, id: null };
    for (const p of q.a ?? []) if (visivel(p) && p.cw > best.cw) best = { cw: p.cw, id: p.id };
    return { f: q.f, shot: q.shot, cw: best.cw, id: best.id };
  });
}
/** resumo e veredito. `dispensa` = motivo (string) para shorts de objeto-herói (registrado, não reprova). */
export function analisar(Q, o = {}) {
  const A = { ...ALVO, ...o }, S = serie(Q), j = Math.round(A.janelaS * A.fps);
  const max = (xs) => xs.reduce((m, x) => (x.cw > m.cw ? x : m), { cw: 0, f: null, id: null, shot: null });
  const gancho = max(S.filter((x) => x.f < j)), pico = max(S);
  const planos = new Map(); for (const x of S) if (x.cw >= A.gancho) planos.set(x.shot, Math.max(planos.get(x.shot) ?? 0, x.cw));
  const falhas = [];
  if (gancho.cw < A.gancho) falhas.push({ k: "ROSTO_GANCHO", msg: `nenhum close de rosto >= ${(A.gancho * 100).toFixed(0)} % da largura nos primeiros ${A.janelaS} s (máx ${(gancho.cw * 100).toFixed(0)} %)` });
  if (pico.cw < A.pico) falhas.push({ k: "ROSTO_PICO", msg: `nenhum close de rosto >= ${(A.pico * 100).toFixed(0)} % da largura no vídeo (máx ${(pico.cw * 100).toFixed(0)} %)` });
  return { gancho, pico, planos_com_close: [...planos.entries()].map(([shot, cw]) => ({ shot, cw: +cw.toFixed(3) })), falhas,
    dispensa: typeof o.dispensa === "string" && o.dispensa.trim() ? o.dispensa.trim() : null };
}
/** reprova se houver falha e não houver dispensa com motivo */
export const reprova = (r) => r.falhas.length > 0 && !r.dispensa;
