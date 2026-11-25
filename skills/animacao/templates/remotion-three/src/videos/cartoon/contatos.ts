// Regressão de contatos de cards 2D em mundo 3D (origem: a4 r7). Puro (sem three.js): o adaptador da composição junta os corpos
// (registro do palco: pés, raio, altura), as caixas dos sólidos do cenário (Box3 de cada mesh opaco visível) e uma função de chão
// (raio para baixo), chama checar() por quadro e loga cada violação como "CONTATO\t{json}" para scripts/contatos-check.mjs.
// Corpo = coluna vertical (o card virado para a câmera não tem espessura; a saia de sino e o tronco têm).
export type V3 = [number, number, number];
export type Corpo = { id: string; x: number; y: number; z: number; r: number; h: number };
export type Caixa = { n: string; min: V3; max: V3 };
export type Violacao = { k: "solido" | "ator" | "afunda" | "flutua" | "sem-chao"; id: string; alvo?: string; prof: number };

/** sólido em que um corpo não pode entrar: 0,2-3,2 m de altura, até 4,5 m de lado, espessura > 3 cm (paredes, pisos e cartazes ficam de fora) */
export const ehSolido = (c: Caixa) => {
  const sx = c.max[0] - c.min[0], sy = c.max[1] - c.min[1], sz = c.max[2] - c.min[2];
  return sy > 0.2 && sy < 3.2 && sx < 4.5 && sz < 4.5 && Math.min(sx, sz) > 0.03;
};

/** violações de um quadro. chao(x, z, topo) devolve a altura da primeira superfície abaixo de `topo` (ou null sem chão) */
export function checar(corpos: Corpo[], caixas: Caixa[], chao: (x: number, z: number, topo: number) => number | null, o: { tolAfunda?: number; tolFlutua?: number } = {}): Violacao[] {
  const out: Violacao[] = [], ta = o.tolAfunda ?? 0.025, tf = o.tolFlutua ?? 0.08;
  corpos.forEach((a, i) => {
    const y0 = a.y + 0.08, y1 = a.y + 0.8 * a.h;
    for (const s of caixas) {
      if (!ehSolido(s) || s.max[1] <= a.y + 0.05) continue; // apoio (piso, tablado, degrau) não conta
      const ox = Math.min(a.x + a.r, s.max[0]) - Math.max(a.x - a.r, s.min[0]);
      const oz = Math.min(a.z + a.r, s.max[2]) - Math.max(a.z - a.r, s.min[2]);
      const oy = Math.min(y1, s.max[1]) - Math.max(y0, s.min[1]);
      if (ox > 0.03 && oz > 0.03 && oy > 0.05) out.push({ k: "solido", id: a.id, alvo: s.n, prof: +Math.min(ox, oz).toFixed(3) });
    }
    const g = chao(a.x, a.z, a.y + 0.6);
    if (g === null) { if (a.y > 0.08) out.push({ k: "sem-chao", id: a.id, prof: +a.y.toFixed(3) }); }
    else { const d = a.y - g; if (d < -ta || d > tf) out.push({ k: d < 0 ? "afunda" : "flutua", id: a.id, prof: +d.toFixed(3) }); }
    for (let j = i + 1; j < corpos.length; j++) {
      const b = corpos[j], d = Math.hypot(a.x - b.x, a.z - b.z), lim = 0.7 * (a.r + b.r);
      if (d < lim && Math.abs(a.y - b.y) < 0.5) out.push({ k: "ator", id: a.id, alvo: b.id, prof: +(lim - d).toFixed(3) });
    }
  });
  return out;
}

/** reprova: corpo dentro de sólido, atores se atravessando, pé afundado > 5 cm (pilha, degrau, colina) ou sem chão.
 *  "flutua" é aviso (pulo é legítimo): confira em sequência densa se o pé volta ao chão. */
export const reprova = (v: Violacao[]) => v.some((x) => x.k === "solido" || x.k === "ator" || x.k === "sem-chao" || (x.k === "afunda" && x.prof < -0.05));
