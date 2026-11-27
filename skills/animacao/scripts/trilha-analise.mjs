// Análise pura da trilha (r11b): quadros = Map f -> { f, shot, a: [{ i, id, x, y, z, s, ys, sx, sy, sh, vis, v, m, mir }] }
// Correspondência entre quadros: pelo ÍNDICE de chamada quando a sequência de ids é igual (a ordem do código é determinística);
// senão, por id + vizinho mais próximo com atribuição gulosa global (menor distância primeiro), nunca o "primeiro que achar".
// SALTO = descontinuidade de velocidade: deslocamento no quadro > 0,05 m E > 3x a velocidade do MESMO ator nos quadros vizinhos
// (antes e depois, cada um com sua própria correspondência). Quem corre a 0,17 m/quadro de forma contínua não dispara; um salto de
// 0,5 m em quem anda a 0,03 m/quadro dispara. ESCALA > 4 % num quadro (escala × ys: o achatamento do giro é em xs e não conta).
// VIRA_SECO = vista/espelho muda sem o card achatado (xs < 0,6) em nenhum dos dois quadros: virou sem giro. ESTADO = troca de vista/mode/espelho (listada; a revisão
// visual decide). SURGE/SOME longe da borda dentro do plano.
export function correspondencia(A, B) {
  const ids = (L) => L.map((r) => r.id).join("|");
  if (A.a.length === B.a.length && ids(A.a) === ids(B.a)) return A.a.map((p, k) => [p, B.a[k]]);
  const cand = [];
  for (const p of A.a) for (const q of B.a) if (p.id === q.id) cand.push([Math.hypot(p.x - q.x, p.z - q.z), p, q]);
  cand.sort((x, y) => x[0] - y[0]);
  const up = new Set(), uq = new Set(), out = [];
  for (const [d, p, q] of cand) { if (d > 1.0 || up.has(p) || uq.has(q)) continue; up.add(p); uq.add(q); out.push([p, q]); }
  return out;
}
const dist = (p, q) => Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z);
export function analisar(Q) {
  const fs_ = [...Q.keys()].sort((x, y) => x - y), ach = [];
  const par = (f0, f1) => { const A = Q.get(f0), B = Q.get(f1); return A && B && A.shot === B.shot ? correspondencia(A, B) : null; };
  const borda = (q) => q.sx < 0.04 || q.sx > 0.96 || q.sy < 0.04 || q.sy > 0.96 || !q.vis;
  for (const f of fs_) {
    const P = par(f - 1, f); if (!P) continue;
    const ant = par(f - 2, f - 1), seg = par(f, f + 1);
    const vAnt = new Map((ant ?? []).map(([a, b]) => [b, dist(a, b)])), vSeg = new Map((seg ?? []).map(([a, b]) => [a, dist(a, b)]));
    for (const [p, q] of P) {
      const d = dist(p, q), viz = Math.max(vAnt.get(p) ?? 0, vSeg.get(q) ?? 0), temViz = vAnt.has(p) || vSeg.has(q);
      const estado = p.v !== q.v || p.m !== q.m || p.mir !== q.mir;
      const B = Q.get(f), dTela = Math.hypot(p.sx - q.sx, p.sy - q.sy);
      if (d > 0.05 && d > 3 * viz) ach.push({ k: "SALTO", f, shot: B.shot, id: q.id, mundo_m: +d.toFixed(3), viz_m: +viz.toFixed(3), viz: temViz, tela: +dTela.toFixed(3), estado: estado ? `${p.v}/${p.m}/${p.mir}->${q.v}/${q.m}/${q.mir}` : "" });
      const e0 = p.s * (p.ys ?? 1), e1 = q.s * (q.ys ?? 1);
      if (Math.abs(e1 - e0) / Math.max(1e-3, e0) > 0.04) ach.push({ k: "ESCALA", f, shot: B.shot, id: q.id, de: +e0.toFixed(3), para: +e1.toFixed(3) });
      // troca de ORIENTAÇÃO (vista/espelho) sem giro: nem o quadro de antes nem o de depois está achatado (xs < 0,6) -> pop de desenho
      if ((p.v !== q.v || p.mir !== q.mir) && Math.min(p.xs ?? 1, q.xs ?? 1) >= 0.6) ach.push({ k: "VIRA_SECO", f, shot: B.shot, id: q.id, troca: `${p.v}${p.mir ? "/esp" : ""}->${q.v}${q.mir ? "/esp" : ""}` });
      // r12d (caso 42): passo rápido = quem anda (stroll/march) a mais de 1,6 m/s x escala num quadro. É AVISO (corrida legítima existe:
      // panfleteiro); revisar à vista. Pega o "curso() de ponta a ponta" que leva o pico a 1,9x a média ao consertar um teleporte.
      if ((q.m === "stroll" || q.m === "march") && p.m === q.m && d > (1.6 / 30) * (q.s ?? 1) && d <= 3 * Math.max(viz, 1e-6)) ach.push({ k: "PASSO_RAPIDO", f, shot: B.shot, id: q.id, m_s: +(d * 30).toFixed(2), lim_m_s: +(1.6 * (q.s ?? 1)).toFixed(2) });
      if (estado) ach.push({ k: "ESTADO", f, shot: B.shot, id: q.id, troca: `${p.v}/${p.m}/${p.mir ? "esp" : ""}->${q.v}/${q.m}/${q.mir ? "esp" : ""}`, mundo_m: +d.toFixed(3), tela: +dTela.toFixed(3) });
    }
    const A = Q.get(f - 1), B = Q.get(f), usA = new Set(P.map((x) => x[0])), usB = new Set(P.map((x) => x[1]));
    const decl = new Set([...(A.saidas ?? []), ...(B.saidas ?? [])]); // saída declarada pela cena no quadro: listada, não reprova
    for (const p of A.a) if (!usA.has(p) && !borda(p)) ach.push({ k: decl.has(p.id) ? "SAIDA_DECLARADA" : "SOME", f, shot: B.shot, id: p.id, sx: p.sx, sy: p.sy });
    for (const q of B.a) if (!usB.has(q) && !borda(q)) ach.push({ k: "SURGE", f, shot: B.shot, id: q.id, sx: q.sx, sy: q.sy });
  }
  return ach;
}
export const reprova = (ach) => ach.some((x) => ["SALTO", "ESCALA", "SURGE", "SOME", "VIRA_SECO"].includes(x.k));
