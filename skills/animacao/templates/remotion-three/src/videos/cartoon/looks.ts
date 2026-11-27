// LOOK por vídeo: curva tonal + saturação por zona + split-tone + vinheta (GradeEffect) e bloom. Um look dá PERSONALIDADE de cor ao vídeo e
// o "brilho que chama atenção" (bloom). Diagnóstico (a4 vs refs A/B, skills/edicao/scripts/look-check.py): o a4 tinha meio-tom claro e achatado
// (luma p50 0,58-0,61 vs 0,38-0,43), pouca separação realce/meio-tom (p95/p50 1,4-1,6 vs 1,9-2,1) e nenhuma vinheta (1,00 vs 0,81-0,91);
// a saturação já era MAIOR que a das refs, então "mais saturação" não resolve. O bloom a 0,5 só em emissivos HDR (limiar 1,0) quase não aparece
// sobre meio-tom claro. Os looks abaixo escurecem o meio-tom, alongam o realce, ligam vinheta e baixam o limiar do bloom.
// Escolha: `factory.yaml > look: <id>` (o projeto passa como inputProps.look) ou por vídeo na entrevista do canal. `padrao` = comportamento antigo
// (pixel a pixel igual ao anterior). Confira SEMPRE com `python3 -I skills/edicao/scripts/look-check.py <previa.mp4>`.
import type { GradeParams } from "./grade";

export type BloomParams = { intensity: number; threshold: number; smoothing: number; radius: number; levels: number };
export type Look = {
  id: string; descricao: string;
  /** um GradeParams por luz do story (day | golden); `amount` 0..1 mistura o grade com a imagem original */
  grade: Record<"day" | "golden", GradeParams>; amount: number;
  bloom: BloomParams;
};

const BLOOM_PADRAO: BloomParams = { intensity: 0.5, threshold: 1.0, smoothing: 0.2, radius: 0.6, levels: 6 };

export const LOOKS: Record<string, Look> = {
  // comportamento anterior; não mexa (regressão pixel a pixel contra a ponte)
  padrao: {
    id: "padrao", descricao: "look antigo do template (S-curve suave, bloom só em emissivos HDR)", amount: 1, bloom: BLOOM_PADRAO,
    grade: {
      day: { ky: [0, 0.1, 0.28, 0.6, 0.835, 0.945, 1], sat: [1.0, 1.05, 1.0], tintS: [0.01, 0.002], tintM: [0, 0], tintH: [0.006, 0], vig: [0.12, 0.45] },
      golden: { ky: [0, 0.09, 0.245, 0.54, 0.8, 0.93, 1], sat: [1.0, 1.12, 1.15], tintS: [0.02, 0.002], tintM: [0, 0], tintH: [-0.012, 0.006], vig: [0.2, 0.4] },
    },
  },
  // golden hour de cinema: meio-tom escuro, realce quente que brilha, sombra azul-violeta, vinheta forte, bloom em tudo que é claro
  "ouro-glow": {
    id: "ouro-glow", descricao: "golden hour de cinema: meio-tom escuro, realce quente com bloom, sombra azul-violeta", amount: 1,
    bloom: { intensity: 1.1, threshold: 0.62, smoothing: 0.3, radius: 0.8, levels: 6 },
    grade: {
      day: { ky: [0, 0.075, 0.21, 0.46, 0.74, 0.91, 1], sat: [1.0, 1.12, 1.1], tintS: [0.03, 0.006], tintM: [0, 0.004], tintH: [-0.012, 0.012], vig: [0.48, 0.34] },
      golden: { ky: [0, 0.065, 0.19, 0.44, 0.72, 0.9, 1], sat: [1.0, 1.15, 1.2], tintS: [0.04, 0.004], tintM: [-0.004, 0.006], tintH: [-0.022, 0.018], vig: [0.52, 0.3] },
    },
  },
  // pop vivo: meio-tom firme, cores cheias, realce frio-limpo, bloom moderado
  "pop-vivo": {
    id: "pop-vivo", descricao: "cores cheias e meio-tom firme, realce limpo, bloom moderado", amount: 1,
    bloom: { intensity: 0.85, threshold: 0.72, smoothing: 0.22, radius: 0.7, levels: 6 },
    grade: {
      day: { ky: [0, 0.075, 0.21, 0.45, 0.75, 0.915, 1], sat: [1.05, 1.22, 1.15], tintS: [0.018, 0.0], tintM: [0, 0], tintH: [0.004, 0.004], vig: [0.4, 0.36] },
      golden: { ky: [0, 0.07, 0.2, 0.44, 0.74, 0.91, 1], sat: [1.05, 1.25, 1.2], tintS: [0.025, 0.002], tintM: [0, 0.002], tintH: [-0.01, 0.01], vig: [0.44, 0.32] },
    },
  },
  // noite azul: sombras frias profundas, luzes quentes pontuais com bloom forte
  "noite-azul": {
    id: "noite-azul", descricao: "noite fria: sombras azuis profundas, luzes quentes que brilham", amount: 1,
    bloom: { intensity: 1.0, threshold: 0.65, smoothing: 0.3, radius: 0.85, levels: 6 },
    grade: {
      day: { ky: [0, 0.065, 0.185, 0.43, 0.72, 0.9, 1], sat: [1.1, 1.1, 1.0], tintS: [0.05, -0.006], tintM: [0.012, -0.004], tintH: [-0.01, 0.01], vig: [0.42, 0.34] },
      golden: { ky: [0, 0.06, 0.175, 0.42, 0.71, 0.89, 1], sat: [1.1, 1.12, 1.05], tintS: [0.055, -0.004], tintM: [0.01, 0], tintH: [-0.018, 0.016], vig: [0.46, 0.32] },
    },
  },
};

export const LOOK_IDS = Object.keys(LOOKS);
/** look pelo id (inputProps.look / factory.yaml); id desconhecido cai em `padrao` e AVISA no console (não em silêncio) */
export const lookDe = (id?: string): Look => {
  if (!id) return LOOKS.padrao;
  const l = LOOKS[id];
  if (!l) { console.warn(`look "${id}" desconhecido (${LOOK_IDS.join(" | ")}); usando "padrao"`); return LOOKS.padrao; }
  return l;
};
