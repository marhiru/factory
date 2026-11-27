// Papéis de EXEMPLO (origem: a4, Maria Antonieta). Copie e troque: um Papel = outfit + deco + seed (elenco.ts).
// O motor (elenco.ts) não depende deste arquivo. Regra do estilo: personagens descritivos, todos de pele branca; a diferença vem
// de roupa, silhueta e adereços.
import { INK, mix, type Outfit } from "./toon";
import { PAL, BRANCO, type Papel, type Figurante, type ExprName, type Arm, type PropSpec, type Chapeu } from "./elenco";
const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
// ---------------- elenco ----------------
export const base = (jacket: string, pants: string, boots: string, extra: Partial<Outfit> = {}): Outfit => ({ jacket, pants, boots, skin: BRANCO, hat: null, belt: null, ...extra });

/** 1. Maria Antonieta adulta: vestido volumoso largo rosa, peruca alta empoada com plumas, leque; estomaque creme; coroa/colar por pose */
export const MARIA_ADULTA: Papel = {
  id: "maAdulta", nome: "Maria Antonieta (rainha)", seed: 3,
  outfit: base(PAL.rosaMaria, PAL.rosaMaria, "#f3e3c9"),
  deco: {
    saia: { cor: PAL.rosaMaria, larg: 1.12, cint: 0.36, sino: 0.85, barra: PAL.ouro, babado: "#fff4ec", pregas: true, rosas: PAL.rosaClaro, corte: "francesa", anagua: PAL.rosaClaro },
    estomaque: { cor: "#f6e6c8", laco: PAL.vermelho, renda: true }, punhos: "#fff4ec", engajantes: "#fff4ec",
    chapeu: { k: "perucaAlta", cor: PAL.peruca, cor2: PAL.turquesa, alt: 0.62, pluma: PAL.turquesa, pouf: true },
    maos: [[-0.64, 0.62], [0.64, 0.62]],
  },
};
/** 2. Maria Antonieta criança (10 anos, Viena): mesma silhueta menor, vestido azul-claro, laço no cabelo, pena e papel */
export const MARIA_CRIANCA: Papel = {
  id: "maCrianca", nome: "Maria Antonieta criança", seed: 3, escala: 0.74,
  outfit: base("#8fb6e8", "#8fb6e8", "#f3e3c9", { build: "kid" }),
  deco: {
    saia: { cor: "#8fb6e8", larg: 0.78, cint: 0.34, sino: 0.95, barra: "#ffffff", babado: "#ffffff", fita: PAL.vermelho, pregas: true },
    estomaque: { cor: "#eef4fc", laco: PAL.vermelho, renda: true }, engajantes: "#ffffff",
    punhos: "#ffffff", chapeu: { k: "cabeloLaco", cor: "#e2b659", cor2: PAL.vermelho },
  },
};
/** 3. Panfleteiro (personagem-piada): chapéu mole torto mostarda, camisa vinho, avental de gráfica creme com manchas de tinta, sorriso largo */
export const PANFLETEIRO: Papel = {
  id: "panfleteiro", nome: "Panfleteiro de Paris", seed: 4,
  outfit: base("#a9473c", "#6b4a35", INK, { build: "stout" }),
  deco: { colete: PAL.madeiraEscura, pescoco: { cor: "#e6a92a" }, avental: { cor: "#efe6cf", mancha: PAL.tintaAzul }, chapeu: { k: "torto", cor: "#e6a92a", cor2: "#8a5a1a", inclina: 13 }, punhos: "#efe6cf" },
};
/** 4. Rousseau: magro, casaca escura longa, sacola vazia, tricórnio */
export const ROUSSEAU: Papel = {
  id: "rousseau", nome: "Rousseau", seed: 6, afinar: 0.84,
  outfit: base("#33385c", "#cdb98e", "#4a3426"),
  // r10: casaca de abas abertas (antes: saia curta que lia como kilt), colete bege e jabot
  deco: { casaca: { cor: "#33385c", forro: "#5d6696", comp: 0.78 }, peito: "#cdb98e", pescoco: { cor: "#f3ecdc", k: "jabot" }, sacola: "#9a7345", chapeu: { k: "tricornio", cor: "#3a2f45", cor2: PAL.ouroEscuro }, punhos: "#efe6cf" },
};
/** 7. Dama da corte: vestido verde-azulado, peruca média, leque fechado */
export const DAMA: Papel = {
  id: "dama", nome: "Dama da corte", seed: 5,
  outfit: base(PAL.turquesa, PAL.turquesa, "#f3e3c9"),
  deco: {
    saia: { cor: PAL.turquesa, larg: 0.92, cint: 0.35, sino: 0.9, babado: "#fff4ec", barra: "#e8c45a", pregas: true, corte: "francesa", rosas: PAL.rosaClaro },
    estomaque: { cor: "#f6e6c8", laco: PAL.rosaMaria, renda: true }, punhos: "#fff4ec", engajantes: "#fff4ec",
    chapeu: { k: "perucaAlta", cor: PAL.perucaClara, cor2: PAL.rosaMaria, alt: 0.5, pouf: true },
    maos: [[-0.6, 0.6], [0.6, 0.6]],
  },
};
/** 8. Golpista de capa (parte 2): capa vinho com forro, tricórnio preto-ameixa com pluma vermelha, calça escura */
export const GOLPISTA: Papel = {
  id: "golpista", nome: "Golpista de capa", seed: 2,
  outfit: base("#3a2a45", "#2e2838", INK),
  deco: { capa: { cor: PAL.vinho, forro: PAL.vermelho }, chapeu: { k: "tricornio", cor: "#2b2233", cor2: PAL.ouro, pluma: PAL.vermelho }, punhos: "#efe6cf" },
};
/** 9. Guarda real: casaca azul, cinto branco, shako do toon.ts, fuzil */
export const GUARDA: Papel = {
  id: "guarda", nome: "Guarda", seed: 1,
  outfit: base(PAL.azulGuarda, "#d9d4c4", INK, { hat: "shako", belt: "#f1efe6", buttons: "#e8c45a", rifle: true }),
  deco: { casaca: { cor: PAL.azulGuarda, forro: "#f1efe6", comp: 0.6 }, pescoco: { cor: "#2b2233" } }, // r10: abas com forro branco dobrado
};

const MULHER_TECIDO = ["#c98f3c", "#b85c40", "#6f8a4a", "#5b7fa6", "#8a3f55", "#a9815a"];
const MULHER_TOUCA = ["#efe6d0", "#e4e0d2", "#f2e8d8", "#dfe2e6"];
/** 5. Mulher da marcha (v = variação de roupa): touca, saia simples, avental; adereço de mão via `segura` */
export const mulher = (v: number): Papel => {
  const c = MULHER_TECIDO[v % 6], c2 = MULHER_TECIDO[(v * 5 + 2) % 6];
  return {
    id: `mulher${v % 6}`, nome: `Mulher da marcha ${v % 6}`, seed: ((v * 5 + 3) % 7) + 1,
    outfit: base(v % 2 ? c2 : mix(c, "#efe6d0", 0.25), c, "#4a3426"),
    // r10: fichu cruzado (pares) ou corpete laçado (ímpares); avental de cintura em 2 de cada 3 (antes: avental nunca aparecia)
    deco: { saia: { cor: c, larg: 0.74 + 0.05 * (v % 3), cint: 0.34, sino: 1.1, pregas: true, babado: v % 3 === 0 ? "#efe6d0" : undefined, fita: v % 2 ? c2 : undefined },
      fichu: v % 2 ? undefined : MULHER_TOUCA[(v + 1) % 4], corpete: v % 2 ? mix(c2, INK, 0.35) : undefined,
      avental: v % 3 === 2 ? undefined : { cor: v % 2 ? "#e9e1cf" : "#efe6d0", cintura: true }, chapeu: { k: "touca", cor: MULHER_TOUCA[v % 4], cor2: v % 2 ? c2 : undefined } },
  };
};
const POVO_CAMISA = ["#7b8fc4", "#a9473c", "#6f8a4a", "#d4a64a", "#5f7a8a", "#9a6f8a", "#c98f3c", "#4f6f55"];
const POVO_CALCA = ["#5a4636", "#3f4560", "#6b5a45", "#4a4a52"];
const POVO_COLETE = ["#6b4a35", "#3f4560", "#7a6a48", "#5b2a4a"], POVO_LENCO = [PAL.vermelho, "#efe6d0", "#d4a64a", "#5f7a8a"];
/** 6. Povo da praça (v = variação): camisa/calça/chapéu variados; cartaz por `segura` */
export const povo = (v: number): Papel => {
  const hats: (Chapeu | undefined)[] = [{ k: "barrete", cor: PAL.vermelho }, { k: "palha", cor: "#d9bd7a", cor2: PAL.vermelho }, { k: "gorro", cor: "#5f7a8a", cor2: "#e8e2d0" },
    { k: "bone", cor: "#4f6f55" }, undefined, { k: "lenco", cor: "#d4a64a", cor2: "#ffffff" }, { k: "barrete", cor: "#c1623a" }, { k: "gorro", cor: "#8a3f55", cor2: "#e8e2d0" }];
  const fem = v % 3 === 2;
  return {
    id: `povo${v % 8}`, nome: `Povo da praça ${v % 8}`, seed: ((v * 3 + 1) % 7) + 1,
    outfit: base(POVO_CAMISA[v % 8], POVO_CALCA[v % 4], "#4a3426", { build: v % 5 === 4 ? "stout" : "adult" }),
    // r10: homens com lenço de pescoço e colete (5 de 8); mulheres com fichu e avental de cintura
    deco: fem ? { saia: { cor: POVO_CAMISA[(v + 3) % 8], larg: 0.7, cint: 0.34, sino: 1.1, pregas: true }, fichu: MULHER_TOUCA[(v + 2) % 4], avental: { cor: "#e9e1cf", cintura: true }, chapeu: { k: "touca", cor: MULHER_TOUCA[v % 4] } }
      : { chapeu: hats[v % 8], colete: [0, 1, 3, 4, 6].includes(v % 8) ? POVO_COLETE[v % 4] : undefined, pescoco: { cor: POVO_LENCO[v % 4] } },
  };
};

export const ELENCO = { maAdulta: MARIA_ADULTA, maCrianca: MARIA_CRIANCA, panfleteiro: PANFLETEIRO, rousseau: ROUSSEAU, dama: DAMA, golpista: GOLPISTA, guarda: GUARDA } as const;

/** mulheres da marcha: cada uma com um adereço (panela / forcado / tocha / punho); determinístico por (n, seed) */
export const multidaoMarcha = (n: number, seed = 7): Figurante[] =>
  Array.from({ length: n }, (_, i) => {
    const k = Math.floor(hh(i, seed) * 4), v = Math.floor(hh(i, seed + 1) * 6);
    const adereco: Pick<Figurante, "segura" | "E" | "D"> =
      k === 0 ? { D: [0.55, -0.35], segura: { D: ["panela", { rot: -15 }] } } :
      k === 1 ? { D: [0.5, 0.05], segura: { D: ["forcado", { rot: -6 }] } } :
      k === 2 ? { D: [0.5, -0.4], E: [-0.4, 0.3], segura: { D: ["tocha", { rot: 8 }] } } :
      { D: [0.5, -0.75], segura: { D: ["panela", { rot: 20 }] } };
    return { papel: mulher(v), seed: Math.floor(hh(i, seed + 2) * 7) + 1, fase: hh(i, seed + 3), dx: hh(i, seed + 4) - 0.5, dz: hh(i, seed + 5) - 0.5,
      expr: (["serio", "serio", "surpresa", "neutra"] as ExprName[])[Math.floor(hh(i, seed + 6) * 4)], escala: 0.94 + 0.1 * hh(i, seed + 8), ...adereco };
  });
/** povo da praça: parte com cartaz ("Madame Déficit", "a Austríaca"), parte de braços para o alto */
export const multidaoPraca = (n: number, seed = 11, textos: string[] = ["MADAME\nDÉFICIT", "A\nAUSTRÍACA"]): Figurante[] =>
  Array.from({ length: n }, (_, i) => {
    const t = Math.floor(hh(i, seed) * 3), v = Math.floor(hh(i, seed + 1) * 8);
    const adereco: Pick<Figurante, "segura" | "E" | "D"> = t === 0 ? { D: [0.4, -0.3], segura: { D: ["cartaz", { texto: textos[i % textos.length], rot: -4 + 8 * hh(i, 9) }] } } : t === 1 ? { D: [0.55, -0.85] } : {};
    return { papel: povo(v), seed: Math.floor(hh(i, seed + 2) * 7) + 1, fase: hh(i, seed + 3), dx: hh(i, seed + 4) - 0.5, dz: hh(i, seed + 5) - 0.5,
      expr: (["serio", "desdem", "serio", "surpresa"] as ExprName[])[Math.floor(hh(i, seed + 6) * 4)], escala: 0.94 + 0.1 * hh(i, seed + 8), ...adereco };
  });

