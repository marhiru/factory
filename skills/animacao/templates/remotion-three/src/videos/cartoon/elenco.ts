// Elenco do projeto a4 (Maria Antonieta e o bolo, partes 1 e 2). Reutiliza toon.ts SEM alterá-lo.
// Regra de estilo: personagens apenas descritivos, TODOS BRANCOS (cabeça branca quente + sombra fria suave, rosto genérico do
// toon.ts), a diferença vem só de roupa, silhueta e adereços. Mãos são pontos de tinta (como no template).
//
// Como funciona: `desenhar(p, papel, pose)` chama bodyFront/bodySide do toon.ts com uma Pen "EPen" que
//  - troca a sombra da cabeça por uma sombra fria (o toon usa uma sombra rosada fixa na pele);
//  - captura a cabeça, o torso e os braços; os braços que a pose controla (E / D) são redesenhados por cima do corpo
//    (cinemática de 2 ossos) com o objeto na mão;
// e depois pinta por cima: saia/vestido, avental, capa, estomaque, chapéus/perucas (a vista "costas" repinta a cabeça sem rosto).
// Tudo em espaço 600 x 1000, solas em y = 975, âncora [0.5, 0.975]. Sem estado global: mesmo input, mesmo desenho.
import { alcancar, cotovelo } from "./braco";
import {
  Pen, INK, bodyFront, bodySide, blobPts, thickAngle, mul, mix, shade, headBlob,
  Outfit, Expr, FrontOpts, SideOpts, Blob,
} from "./toon";

type P2 = [number, number];
const rad = (d: number) => (d * Math.PI) / 180;
const SOLE = 975;
const DEF_LIGHT = rad(-120);
const SH: [number, number, number] = [0.64, 0.66, 0.74]; // sombra de tecido: mais fria
const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));

// ---------------- paleta ----------------
/** corpo/pele: branco levemente quente; sombra fria suave (nunca cinza chapado) */
export const BRANCO = "#fbf5ec";
export const BRANCO_SOMBRA = "#d5d9ef";
export const PAL = {
  tinta: INK, branco: BRANCO, brancoSombra: BRANCO_SOMBRA,
  ouro: "#e8b94a", ouroEscuro: "#b88a2e", prata: "#c9ccd2", ferro: "#8d949c", madeira: "#8a5a34", madeiraEscura: "#5f3d25",
  pergaminho: "#f1e2bd", papel: "#f6edd6", tintaAzul: "#2a2f66", brioche: "#e5a23c", briocheClara: "#f3c56d",
  rosaMaria: "#d9708f", rosaClaro: "#f3b8c8", lilas: "#b9a3e3", peruca: "#cfc9e2", perucaClara: "#e6e2f1",
  turquesa: "#4fb3b0", vermelho: "#cf3f48", azulGuarda: "#2f4c8f", vinho: "#5b2a4a", bege: "#d8c49a",
};

// ---------------- tipos públicos ----------------
export type Vista = "frente" | "lado" | "costas";
/** posição da mão a partir do ombro, em alturas de cabeça (HH ~ 222): +x = direita da tela, +y = para baixo. "pend" = braço caído do toon */
export type Mao = "ponto" | "dedo" | "punho";
export type Arm = "pend" | [number, number];
export type PropSpec = string | [string, Record<string, any>];
/** expressões do projeto = presets sobre as Expr do toon.ts */
export const EXPR = {
  neutra: { expr: "neutral" }, serio: { expr: "stern" }, surpresa: { expr: "shock" }, medo: { expr: "nervous" },
  desdem: { expr: "smile", blink: 0.5 },             // sorriso de canto + pálpebra meia
  sorriso: { expr: "smile_closed" }, sorrisoLargo: { expr: "grin" }, riso: { expr: "laugh" }, assobio: { expr: "whistle" },
  vergonha: { expr: "nervous", blink: 0.5, headTilt: 7 }, // olhar para o chão (cabeça baixa + pálpebra meia + gota)
  alivio: { expr: "relief" }, dor: { expr: "pained" }, tonto: { expr: "dazed" },
} as const;
export type ExprName = keyof typeof EXPR | Expr;

export type Pose = {
  vista?: Vista; phase?: number; mode?: "march" | "stroll" | "stand"; expr?: ExprName; blink?: boolean | number; look?: number;
  /** transição de expressão (ver toon.ts FrontOpts.exprFrom): de `exprDe` para `expr` com `exprK` 0..1 (use estadoTween de atuacao.ts) */
  exprDe?: ExprName; exprK?: number;
  tilt?: number; headTilt?: number; light?: number; seed?: number; facing?: -1 | 0 | 1;
  lift?: number; stride?: number; stomp?: number;
  /** corre: passo alto e longo (panfleteiro) */ corre?: boolean;
  E?: Arm; D?: Arm; segura?: { E?: PropSpec; D?: PropSpec };
  /** gestos legíveis de longe: braço 1,7x mais grosso, manga clara, mão maior (padrão false = desenho antigo) */ forte?: boolean;
  /** mão desenhada no fim do braço (E/D): "dedo" = punho com indicador esticado na direção do antebraço, "punho" = punho fechado; padrão "ponto" (ponto de tinta) */
  mao?: { E?: Mao; D?: Mao };
  coroa?: boolean; colar?: boolean;
  /** só vista lado: foreshortening da caminhada, igual ao SideOpts.stride */
};

export type Saia = {
  cor: string; larg: number; cint?: number; sino?: number; curta?: number; barra?: string; babado?: string; pregas?: boolean; rosas?: string; fita?: string;
  /** "francesa": robe à la française (panier nos quadris, saia aberta na frente sobre anágua com babados, pregas Watteau nas costas) */
  corte?: "francesa"; anagua?: string;
};
export type Chapeu = {
  k: "perucaAlta" | "perucaMedia" | "cabeloLaco" | "touca" | "torto" | "tricornio" | "barrete" | "palha" | "gorro" | "bone" | "lenco";
  cor: string; cor2?: string; inclina?: number; alt?: number; pluma?: string;
  /** perucaAlta em pouf: três rolos empilhados, cachos laterais em canudo, cacho longo no ombro, pérolas, laço e plumas de avestruz; cobre a nuca de costas */
  pouf?: boolean;
};
export type Deco = {
  saia?: Saia; avental?: AventalT; capa?: { cor: string; forro: string }; sacola?: string;
  chapeu?: Chapeu; punhos?: string; maos?: [Arm, Arm]; estomaque?: { cor: string; laco: string; renda?: boolean }; gola?: string;
  /** manga até o cotovelo na cor do vestido + engageantes (babado de renda em dois níveis) */ engajantes?: string;
  colete?: string; faixa?: string;
  /** r10: peito = faixa de colete sob a casaca; pescoco = lenço com nó ou jabot; fichu = xale cruzado; corpete = cor do cordão laçado;
   *  casaca = abas de casaca (cor, forro dobrado, comprimento em alturas de cabeça abaixo do torso) */
  peito?: string; pescoco?: { cor: string; k?: "no" | "jabot" }; fichu?: string; corpete?: string; casaca?: { cor: string; forro: string; comp: number };
};
export type AventalT = { cor: string; mancha?: string; cintura?: boolean };
export type Papel = { id: string; nome: string; outfit: Outfit; deco: Deco; seed: number; afinar?: number; escala?: number };

// ---------------- Pen do elenco ----------------
type Op = { k: "g"; pts: P2[]; base: string; shadow: string; light: number; flat?: number; rot: number[] | null }
  | { k: "r"; pts: P2[]; w0: number; thick: number; kk?: number; col?: string; rot: number[] | null };
type Cfg = { skin: string; jacket: string; armCol: string; farCol: string; armW: number; handR: number; side: boolean; over: { E?: Arm; D?: Arm }; HH: number; prop: Record<"E" | "D", PropSpec | undefined> };
type Late = { fill: string; rot: number[] | null; S: P2; H: P2; slot: "E" | "D"; cuff?: string };

class EPen extends Pen {
  head: { pts: P2[]; rot: number[] | null } | null = null;
  torso: { pts: P2[]; rot: number[] | null } | null = null;
  ops: Op[] = [];
  late: Late[] = [];
  private nArm = 0;
  private skipDot = false;
  constructor(g: CanvasRenderingContext2D, public cfg: Cfg) { super(g); }
  private sr() { return this.rot ? [...this.rot] : null; }
  shadedFill(pts: P2[], base: string, shadow: string, light: number, R: number, shift?: number, r0?: number, r1?: number) {
    if (base === this.cfg.skin) { if (!this.head) this.head = { pts, rot: this.sr() }; shadow = BRANCO_SOMBRA; }
    super.shadedFill(pts, base, shadow, light, R, shift, r0, r1);
  }
  gradFill(pts: P2[], base: string, shadow: string, light: number, flat?: number) {
    if (base === this.cfg.jacket && !this.torso) this.torso = { pts, rot: this.sr() };
    this.ops.push({ k: "g", pts, base, shadow, light, flat, rot: this.sr() });
    super.gradFill(pts, base, shadow, light, flat);
  }
  inkRing(pts: P2[], w0: number, thick: number, k?: number, col?: string) {
    this.ops.push({ k: "r", pts, w0, thick, kk: k, col, rot: this.sr() });
    super.inkRing(pts, w0, thick, k, col);
  }
  stroke(pts: P2[], w: number, fill = INK) {
    const c = this.cfg;
    if (Math.abs(w - c.armW) < 1e-6 && (fill === c.armCol || fill === c.farCol) && pts.length > 3) {
      const slot: "E" | "D" = c.side ? (fill === c.armCol ? "D" : "E") : this.nArm === 0 ? "E" : "D";
      this.nArm++;
      const want = c.over[slot];
      if (want && want !== "pend") {
        const S = pts[0], H: P2 = [S[0] + want[0] * c.HH, S[1] + want[1] * c.HH];
        this.late.push({ fill, rot: this.sr(), S, H, slot });
        this.skipDot = true;
        return;
      }
    }
    super.stroke(pts, w, fill);
  }
  dot(cx: number, cy: number, r: number, fill = INK) {
    if (this.skipDot && fill === INK && Math.abs(r - this.cfg.handR) < 1e-6) { this.skipDot = false; return; }
    super.dot(cx, cy, r, fill);
  }
}

// ---------------- geometria capturada ----------------
type Geo = {
  W: number; HH: number; u: number; a: number; b: number; cx: number; cy: number; pts: P2[]; headRot: number[] | null;
  tcx: number; tTop: number; tBot: number; tW: number; torsoRot: number[] | null; chin: number; tpts: P2[];
};
const bb = (pts: P2[]) => {
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (const [x, y] of pts) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  return { x0, x1, y0, y1 };
};
const geoOf = (ep: EPen): Geo | null => {
  if (!ep.head || !ep.torso) return null;
  const h = bb(ep.head.pts), t = bb(ep.torso.pts);
  const W = h.x1 - h.x0, HH = h.y1 - h.y0;
  return { W, HH, u: W / 100, a: W / 2, b: HH / 2, cx: (h.x0 + h.x1) / 2, cy: (h.y0 + h.y1) / 2, pts: ep.head.pts, headRot: ep.head.rot,
    tcx: (t.x0 + t.x1) / 2, tTop: t.y0, tBot: t.y1, tW: t.x1 - t.x0, torsoRot: ep.torso.rot, chin: h.y1, tpts: ep.torso.pts };
};

// ---------------- helpers de desenho ----------------
const rotPts = (pts: P2[], a: number, cx: number, cy: number): P2[] =>
  pts.map(([x, y]) => [cx + (x - cx) * Math.cos(a) - (y - cy) * Math.sin(a), cy + (x - cx) * Math.sin(a) + (y - cy) * Math.cos(a)]);
const curve = (a: P2, k: P2, b: P2, n = 10): P2[] => {
  const c: P2 = [2 * k[0] - (a[0] + b[0]) / 2, 2 * k[1] - (a[1] + b[1]) / 2], out: P2[] = [];
  for (let i = 0; i <= n; i++) { const t = i / n, s = 1 - t; out.push([s * s * a[0] + 2 * s * t * c[0] + t * t * b[0], s * s * a[1] + 2 * s * t * c[1] + t * t * b[1]]); }
  return out;
};
const ellp = (cx: number, cy: number, rx: number, ry: number, rot = 0, a0 = 0, a1 = 360, n = 36): P2[] => {
  const r = rad(rot), out: P2[] = [];
  for (let i = 0; i <= n; i++) { const a = rad(a0 + ((a1 - a0) * i) / n), x = rx * Math.cos(a), y = ry * Math.sin(a); out.push([cx + x * Math.cos(r) - y * Math.sin(r), cy + x * Math.sin(r) + y * Math.cos(r)]); }
  return out;
};
const bl = (cx: number, cy: number, a: number, b: number, o: Partial<Blob> = {}) =>
  blobPts(cx, cy, { a, b, nTop: 2.1, nBot: 2.4, egg: 0, asym: 0, rot: 0, noise: 0, seed: 3, ...o });
const cloth = (p: Pen, pts: P2[], col: string, light: number, ow: number, flat?: number) => {
  p.gradFill(pts, col, mul(col, SH), light, flat);
  p.inkRing(pts, ow, thickAngle(light));
};
const round = (p: Pen, pts: P2[], col: string, light: number, R: number, ow: number) => {
  p.shadedFill(pts, col, mul(col, SH), light, R, 0.4);
  p.inkRing(pts, ow, thickAngle(light));
};
const bowAt = (p: Pen, x: number, y: number, s: number, col: string, rot = 0) => {
  const R = (pts: P2[]) => rotPts(pts, rad(rot), x, y);
  p.poly(R([[x, y], [x - 34 * s, y - 20 * s], [x - 38 * s, y + 16 * s]]), col, 5 * s + 2);
  p.poly(R([[x, y], [x + 34 * s, y - 20 * s], [x + 38 * s, y + 16 * s]]), col, 5 * s + 2);
  p.ell(x, y, 9 * s, 9 * s, shade(col, 0.85), 5 * s + 1.5);
};
const feather = (p: Pen, x: number, y: number, ang: number, len: number, col: string, bend = 0.25) => {
  const a = rad(ang), dx = Math.cos(a), dy = Math.sin(a), nx = -dy, ny = dx;
  const spine: P2[] = [];
  for (let i = 0; i <= 14; i++) { const t = i / 14; spine.push([x + dx * len * t + nx * len * bend * t * t, y + dy * len * t + ny * len * bend * t * t]); }
  const L: P2[] = [], R: P2[] = [];
  spine.forEach((q, i) => { const t = i / 14, w = len * 0.16 * Math.sin(Math.PI * Math.pow(t, 0.7)) + 1; L.push([q[0] + nx * w, q[1] + ny * w]); R.push([q[0] - nx * w, q[1] - ny * w]); });
  p.poly([...L, ...R.reverse()], col, 5);
  p.stroke(spine, 3);
};
const bodyU = (o: Outfit) => (2 * (o.build === "kid" ? 112 : 118)) / 100;

// ---------------- saias (vestido, saia, casaca) ----------------
const saia = (p: EPen, g: Geo, s: Saia, vista: Vista, light: number, phase: number) => {
  p.rot = g.torsoRot;
  const { W, HH, u } = g, side = vista === "lado", ow = 5 * u, N = 16;
  const cx = side ? g.tcx - 0.03 * W : g.tcx;
  const wy = g.tBot - 0.46 * HH;
  const hem = s.curta !== undefined ? g.tBot + s.curta * HH : 958;
  const cw = (s.cint ?? 0.35) * W * (side ? 0.9 : 1), hw = s.larg * W * (side ? 0.52 : 1);
  const sway = side ? 0.05 * W * Math.sin(2 * Math.PI * phase) : 0, ex = s.sino ?? 1.3;
  const xs = (t: number) => cw + (hw - cw) * Math.pow(t, ex);
  const pts: P2[] = [];
  for (let i = 0; i <= N; i++) { const t = i / N; pts.push([cx - xs(t) + sway * t, wy + (hem - wy) * t]); }
  const M = 12;
  for (let j = 1; j < M; j++) { const f = j / M; pts.push([cx - hw + 2 * hw * f + sway, hem + (s.babado ? 0 : 0.03 * HH * Math.sin(Math.PI * f))]); }
  for (let i = N; i >= 0; i--) { const t = i / N; pts.push([cx + xs(t) + sway * t, wy + (hem - wy) * t]); }
  for (let j = 1; j < 6; j++) { const f = j / 6; pts.push([cx + cw - 2 * cw * f, wy - 0.035 * HH * Math.sin(Math.PI * f)]); }
  if (s.babado) { // renda contínua em festões com ilhoses (r10; antes: fileira de círculos soltos)
    const lace: P2[] = [], K = 14, ly = hem + 0.036 * HH;
    lace.push([cx - hw * 1.02 + sway, hem - 0.025 * HH]);
    for (let j = 0; j <= K * 6; j++) { const f = j / (K * 6), ph = (j % 6) / 6; lace.push([cx - hw * 1.02 + 2.04 * hw * f + sway, ly - 0.024 * HH * (1 - Math.sin(Math.PI * ph))]); }
    lace.push([cx + hw * 1.02 + sway, hem - 0.025 * HH]);
    p.poly(lace, s.babado, 1.6 * u);
    for (let j = 0; j < K; j++) p.ell(cx - hw + 2 * hw * (j + 0.5) / K + sway, ly - 0.022 * HH, 1.6 * u, 1.3 * u, mix(s.babado, INK, 0.4), 0);
  }
  p.gradFill(pts, s.cor, mul(s.cor, SH), light, 0.3);
  p.clip(pts, () => {
    if (s.pregas) for (const f of hw > 0.7 * W ? [-0.7, -0.38, -0.08, 0.24, 0.56] : [-0.55, -0.15, 0.25, 0.6]) { // pregas em lâmina (r10)
      const sg = f < 0 ? -1 : 1, L: P2[] = [], R: P2[] = [], H: P2[] = [];
      for (let i = 0; i <= 10; i++) { const t = 0.08 + 0.92 * i / 10, x = cx + f * xs(t) * 0.95 + sway * t, y = wy + (hem - wy) * t, w = (0.004 + 0.03 * t) * W; L.push([x, y]); R.push([x + sg * w, y]); H.push([x - sg * 2.2 * u, y]); }
      p.poly([...L, ...R.reverse()], mix(s.cor, INK, 0.24), 0);
      p.stroke(H, 1.6 * u, mix(s.cor, "#ffffff", 0.25));
    }
    if (s.barra) p.band([[cx - hw - 20, hem - 0.05 * HH], [cx + hw + 20, hem - 0.05 * HH]], s.barra, 0.1 * HH, 2 * u);
    if (s.fita) p.band([[cx - cw - 10, wy + 0.03 * HH], [cx + cw + 10, wy + 0.03 * HH]], s.fita, 0.07 * HH, 1.8 * u);
    if (s.rosas) for (let i = 0; i < 7; i++) {
      const f = ((i * 0.37 + 0.1) % 1), t = 0.25 + 0.6 * ((i * 0.61) % 1), x = cx + (f - 0.5) * 2 * xs(t) * 0.8, y = wy + (hem - wy) * t;
      p.ell(x, y, 8 * u, 6.5 * u, s.rosas, 1.6 * u); p.dot(x, y, 2 * u, INK);
    }
  });
  p.inkRing(pts, ow, thickAngle(light));
  if (s.fita && vista !== "lado") bowAt(p, cx + (vista === "costas" ? 0 : cw * 0.75), wy + 0.035 * HH, 0.38, s.fita, -10);
  p.rot = null;
};

/** rosa de guirlanda: botão com espiral e duas folhas (legível a ~1/3 do tamanho) */
const rosa = (p: EPen, x: number, y: number, r: number, col: string, u: number) => {
  for (const sg of [-1, 1]) p.ell(x + sg * r * 1.05, y + r * 0.35, r * 0.62, r * 0.32, mix(PAL.turquesa, "#3f8a5a", 0.5), 1.2 * u, 0, 360, sg * 28);
  p.ell(x, y, r, r * 0.88, col, 1.5 * u);
  p.arc(x, y, r * 0.55, r * 0.45, 190, 470, 1.2 * u, mix(col, INK, 0.5));
};
/** robe à la française: panier (quadris largos e queda quase reta), sobressaia aberta na frente sobre anágua com três
 *  falbalas, galão e guirlanda de rosas nas bordas da abertura, pregas em lâmina (sombra + luz), barra com ondas nas
 *  pregas e renda contínua com ilhoses; de costas, as pregas Watteau descem do decote. */
const saiaFrancesa = (p: EPen, g: Geo, s: Saia, vista: Vista, light: number, phase: number) => {
  p.rot = g.torsoRot;
  const { W, HH, u } = g, side = vista === "lado", costas = vista === "costas", ow = 5 * u, N = 22;
  const cx = side ? g.tcx - 0.03 * W : g.tcx;
  const wy = g.tBot - 0.46 * HH, hem = 956;
  const cw = (s.cint ?? 0.35) * W * (side ? 0.9 : 1), hw = s.larg * W * (side ? 0.55 : 1);
  const sway = side ? 0.05 * W * Math.sin(2 * Math.PI * phase) : 0;
  const prof = (t: number) => side ? Math.pow(t, 0.8) : 0.8 * (1 - Math.pow(1 - Math.min(t / 0.32, 1), 2)) + 0.2 * t;
  const xs = (t: number) => cw + (hw - cw) * prof(t);
  const X = (f: number, t: number) => cx + f * xs(t) + sway * t, Y = (t: number) => wy + (hem - wy) * t;
  const sombra = mix(s.cor, INK, 0.28), luz = mix(s.cor, "#ffffff", 0.3), renda = s.babado ?? "#fff4ec";
  const NW = side ? 4 : 7; // ondas da barra = pregas
  const pts: P2[] = [];
  for (let i = 0; i <= N; i++) pts.push([X(-1, i / N), Y(i / N)]);
  for (let j = 1; j < 48; j++) { const f = j / 48; pts.push([cx - hw + 2 * hw * f + sway, hem + 0.014 * HH * Math.abs(Math.sin(Math.PI * NW * f))]); }
  for (let i = N; i >= 0; i--) pts.push([X(1, i / N), Y(i / N)]);
  for (let j = 1; j < 6; j++) { const f = j / 6; pts.push([cx + cw - 2 * cw * f, wy - 0.035 * HH * Math.sin(Math.PI * f)]); }
  // renda da anágua por baixo da barra: festões + ilhoses
  const lace: P2[] = [], M = 18, ly = hem + 0.034 * HH;
  lace.push([cx - hw * 1.02 + sway, hem - 0.02 * HH]);
  for (let j = 0; j <= M * 6; j++) { const f = j / (M * 6), ph = (j % 6) / 6; lace.push([cx - hw * 1.02 + 2.04 * hw * f + sway, ly - 0.022 * HH * (1 - Math.sin(Math.PI * ph))]); }
  lace.push([cx + hw * 1.02 + sway, hem - 0.02 * HH]);
  p.poly(lace, renda, 1.6 * u);
  for (let j = 0; j < M; j++) p.ell(cx - hw + 2 * hw * (j + 0.5) / M + sway, ly - 0.02 * HH, 1.7 * u, 1.4 * u, mix(renda, INK, 0.4), 0);
  p.gradFill(pts, s.cor, mul(s.cor, SH), light, 0.3);
  p.clip(pts, () => {
    // pregas em lâmina: faixa de sombra que abre para a barra + fio de luz ao lado
    const fs = side ? [-0.6, -0.15, 0.35, 0.75] : [-0.84, -0.6, -0.36, 0.36, 0.6, 0.84];
    for (const f of fs) {
      const sg = f < 0 ? -1 : 1, L: P2[] = [], R: P2[] = [], H: P2[] = [];
      for (let i = 0; i <= 12; i++) { const t = 0.06 + 0.94 * i / 12, w = (0.004 + 0.034 * t) * W; L.push([X(f, t), Y(t)]); R.push([X(f, t) + sg * w, Y(t)]); H.push([X(f, t) - sg * 2.4 * u, Y(t)]); }
      p.poly([...L, ...R.reverse()], sombra, 0);
      p.stroke(H, 1.8 * u, luz);
    }
    if (!side && !costas) {
      // abertura frontal com a anágua
      const oh = (t: number) => 0.1 * cw + (0.48 * hw - 0.1 * cw) * Math.pow(t, 0.9);
      const Lp: P2[] = [], Rp: P2[] = [];
      for (let i = 0; i <= 16; i++) { const t = i / 16; Lp.push([cx - oh(t), Y(t)]); Rp.push([cx + oh(t), Y(t)]); }
      Lp.push([cx - oh(1), hem + 30]); Rp.push([cx + oh(1), hem + 30]);
      const ab = [...Lp, ...Rp.reverse()];
      const an = s.anagua ?? mix(s.cor, "#ffffff", 0.55); // anágua clara da mesma cor (variantes da dama na p2 herdam sem destoar)
      p.gradFill(ab, an, mul(an, SH), light, 0.35);
      p.clip(ab, () => {
        for (const t of [0.5, 0.68, 0.86]) { // três falbalas: sombra embaixo, festão de renda na borda
          const y = Y(t), w = oh(t) + 6, F: P2[] = [];
          for (let j = 0; j <= 40; j++) { const f = j / 40, ph = (j % 5) / 5; F.push([cx - w + 2 * w * f, y + 0.03 * HH * Math.sin(Math.PI * ph)]); }
          p.poly([[cx - w, y - 0.05 * HH], [cx + w, y - 0.05 * HH], ...F.slice().reverse()], mix(an, INK, 0.16), 0);
          p.poly([[cx - w, y - 0.065 * HH], [cx + w, y - 0.065 * HH], ...F.map(([a, b]) => [a, b - 0.02 * HH] as P2).reverse()], an, 0);
          p.stroke(F.map(([a, b]) => [a, b - 0.02 * HH] as P2), 1.6 * u, mix(an, INK, 0.45));
          p.stroke([[cx - w, y - 0.065 * HH], [cx + w, y - 0.065 * HH]], 2.2 * u, renda);
        }
      });
      // galão nas bordas da abertura + guirlanda de rosas
      for (const E of [Lp.slice(0, 17), Rp.slice(1, 18)]) p.band(E, s.barra ?? PAL.ouro, 0.024 * HH, 1.2 * u);
      if (s.rosas) for (const t of [0.16, 0.34, 0.52, 0.7, 0.88]) for (const sg of [-1, 1]) rosa(p, cx + sg * (oh(t) + 0.012 * HH), Y(t), 0.038 * HH, s.rosas, u);
    }
    if (s.barra) p.band([[cx - hw - 20, hem - 0.035 * HH], [cx + hw + 20, hem - 0.035 * HH]], s.barra, 0.045 * HH, 1.4 * u);
  });
  p.inkRing(pts, ow, thickAngle(light));
  if (costas) { // pregas Watteau: duas lâminas largas do decote até a barra
    const y0 = g.chin + 0.03 * HH, tw = 0.09 * W;
    for (const sg of [-1, 1]) {
      const pan: P2[] = [[cx + sg * 0.01 * W, y0], [cx + sg * tw, y0], [cx + sg * 0.3 * hw, hem - 0.01 * HH], [cx + sg * 0.02 * hw, hem - 0.01 * HH]];
      p.gradFill(pan, mix(s.cor, "#ffffff", 0.08), mul(s.cor, SH), light, 0.4);
      p.stroke([[cx + sg * tw * 0.55, y0 + 0.04 * HH], [cx + sg * 0.17 * hw, hem - 0.03 * HH]], 1.8 * u, sombra);
      p.inkRing(pan, 1.8 * u, thickAngle(light));
    }
  }
  p.rot = null;
};

// ---------------- cabeça: perucas, chapéus ----------------
const capPts = (g: Geo, frac: number, k = 1.04, dip = 0.12): P2[] => {
  const yl = g.cy - frac * g.b, n = g.pts.length, keep = (q: P2) => q[1] < yl;
  let s = g.pts.findIndex((q, i) => keep(q) && !keep(g.pts[(i + n - 1) % n]));
  if (s < 0) s = 0;
  const run: P2[] = [];
  for (let i = 0; i < n; i++) { const q = g.pts[(s + i) % n]; if (!keep(q)) break; run.push([g.cx + (q[0] - g.cx) * k, g.cy + (q[1] - g.cy) * k]); }
  const [x0, y0] = run[run.length - 1], [x1, y1] = run[0];
  for (let i = 1; i < 8; i++) { const t = i / 8; run.push([x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + dip * g.b * Math.sin(Math.PI * t)]); }
  return run;
};

export const coroa = (p: Pen, x: number, y: number, o: { s?: number; rot?: number } = {}) => {
  const s = o.s ?? 1, R = (pts: P2[]) => rotPts(pts.map(([a, b]) => [x + a * s, y + b * s] as P2), rad(o.rot ?? 0), x, y);
  const body: P2[] = [[-62, 0], [-70, -62], [-36, -34], [-18, -82], [0, -40], [18, -82], [36, -34], [70, -62], [62, 0]];
  p.poly(R(body), PAL.ouro, 7 * s + 1);
  p.poly(R([[-64, 0], [64, 0], [64, 18], [-64, 18]]), PAL.ouroEscuro, 6 * s + 1);
  for (const [a, b, c] of [[-70, -64, PAL.vermelho], [-18, -84, "#4a7fd6"], [18, -84, PAL.vermelho], [70, -64, "#4a7fd6"]] as [number, number, string][])
    { const [qx, qy] = R([[a, b]])[0]; p.ell(qx, qy, 8 * s, 8 * s, c, 3 * s + 1); }
  for (const a of [-36, 0, 36]) { const [qx, qy] = R([[a, 9]])[0]; p.ell(qx, qy, 6 * s, 5 * s, "#cfe9ff", 2.5 * s + 1); }
};

const perucaAlta = (p: EPen, g: Geo, c: Chapeu, side: boolean, light: number, coroaOn: boolean, media = false) => {
  const { a, b, u, HH } = g, ow = 5 * u, sx = side ? -0.25 * a : 0;
  const th = (c.alt ?? (media ? 0.55 : 1.2)) * HH, cx = g.cx + sx, top = g.cy - b * 0.9;
  const tower = bl(cx, top - th * 0.4, a * (media ? 0.72 : 0.8), th * 0.58, { egg: 0.12, nTop: 2.0, nBot: 2.6, seed: 5 });
  cloth(p, tower, c.cor, light, ow, 0.25);
  p.clip(tower, () => { for (let i = 0; i < 4; i++) p.arc(cx, top - th * (0.1 + i * 0.22), a * (0.6 - i * 0.07), 0.07 * HH, 20, 160, 2.4 * u, mix(c.cor, INK, 0.35)); });
  const cap = capPts(g, 0.8, 1.05, 0.1);
  cloth(p, cap, c.cor, light, ow, 0.25);
  // cachos laterais (rolos) e bandeau
  const rolls: [number, number, number][] = side ? [[g.cx - 0.98 * a, g.cy + 0.05 * b, 0.26], [g.cx - 0.9 * a, g.cy + 0.4 * b, 0.22]]
    : [[g.cx - 1.05 * a, g.cy - 0.05 * b, 0.22], [g.cx - 1.0 * a, g.cy + 0.3 * b, 0.2], [g.cx + 1.05 * a, g.cy - 0.05 * b, 0.22], [g.cx + 1.0 * a, g.cy + 0.3 * b, 0.2]];
  for (const [rx, ry, k] of rolls) round(p, ellp(rx, ry, k * a, 0.15 * b + 4, 0), c.cor, light, a * 0.3, ow * 0.8);
  if (c.cor2) { // fita de cor em volta da base da torre
    p.clip(tower, () => p.band([[cx - a, top + 0.02 * HH], [cx + a, top + 0.02 * HH]], c.cor2!, 0.09 * HH, 2 * u));
    p.inkRing(tower, ow, thickAngle(light));
  }
  for (let i = 0; i < 6; i++) { const t = (i + 0.5) / 6, [qx, qy] = [g.cx + (side ? -0.2 : 0) * a + (t - 0.5) * a * 1.5, g.cy - b * (0.8 + 0.05 * Math.sin(t * Math.PI * 2))]; p.ell(qx, qy, 4.5 * u, 4.5 * u, "#ffffff", 1.6 * u); }
  if (c.pluma) {
    feather(p, cx - 6 * u, top - th * 0.9, -112, 0.4 * HH, c.pluma, -0.3);
    feather(p, cx + 4 * u, top - th * 0.92, -72, 0.45 * HH, mix(c.pluma, "#ffffff", 0.2), 0.3);
    feather(p, cx + 8 * u, top - th * 0.86, -48, 0.36 * HH, shade(c.pluma, 0.9), 0.3);
  }
  if (coroaOn) coroa(p, cx, top - th * (media ? 0.7 : 0.75) + 20 * u, { s: 0.75 * a / 118 });
};

/** pluma de avestruz: borda franjada (ondas regulares), ponta que cai, raque fina */
const plumaAvestruz = (p: Pen, x: number, y: number, ang: number, len: number, col: string, bend: number, u: number) => {
  const a = rad(ang), dx = Math.cos(a), dy = Math.sin(a), nx = -dy, ny = dx, K = 24;
  const spine: P2[] = [];
  for (let i = 0; i <= K; i++) { const t = i / K; spine.push([x + dx * len * t + nx * len * bend * t * t, y + dy * len * t + ny * len * bend * t * t]); }
  const L: P2[] = [], R: P2[] = [];
  spine.forEach((q, i) => {
    const t = i / K, env = t < 0.22 ? Math.sin((Math.PI / 2) * t / 0.22) : t < 0.8 ? 1 : Math.sqrt(Math.max(0, 1 - ((t - 0.8) / 0.2) ** 2));
    const w = len * 0.2 * env * (0.88 + 0.12 * Math.cos(t * Math.PI * 10)) + 1; // ponta redonda (pluma), nunca ponta de folha
    const [tx, ty] = i < K ? [spine[i + 1][0] - q[0], spine[i + 1][1] - q[1]] : [q[0] - spine[i - 1][0], q[1] - spine[i - 1][1]];
    const l = Math.hypot(tx, ty) || 1, mx = -ty / l, my = tx / l;
    L.push([q[0] + mx * w, q[1] + my * w]); R.push([q[0] - mx * w, q[1] - my * w]);
  });
  const body = [...L, ...R.reverse()];
  // pluma macia: contorno arredondado, sombra suave de um lado, brilho do outro; sem nervuras (nervura = folha)
  p.poly(body, col, 2 * u);
  p.clip(body, () => {
    p.stroke(L.map(([qx, qy], i) => [qx * 0.6 + spine[i][0] * 0.4, qy * 0.6 + spine[i][1] * 0.4] as P2), len * 0.09, mix(col, "#ffffff", 0.45));
    p.stroke(R.slice().reverse().map(([qx, qy], i) => [qx * 0.55 + spine[i][0] * 0.45, qy * 0.55 + spine[i][1] * 0.45] as P2), len * 0.08, mix(col, INK, 0.14));
  });
  p.stroke(spine.slice(0, 18), 1.2 * u, mix(col, INK, 0.4));
};
/** contorno de rolo com 8 lóbulos regulares (cachos organizados, não ruído) */
const lobos = (cx: number, cy: number, rx: number, ry: number, n = 8, amp = 0.05): P2[] => {
  const out: P2[] = [];
  for (let i = 0; i < 96; i++) { const t = (i / 96) * Math.PI * 2, k = 1 + amp * (0.5 + 0.5 * Math.cos(n * t)); out.push([cx + rx * k * Math.cos(t), cy + ry * k * Math.sin(t)]); }
  return out;
};
/** peruca pouf da rainha: três rolos empilhados, cachos de testa, canudos laterais, cacho longo no ombro, pérolas, laço,
 *  agrafe com três plumas; de costas cobre a nuca e mostra o coque com laço. */
const perucaPouf = (p: EPen, g: Geo, c: Chapeu, side: boolean, costas: boolean, light: number, coroaOn: boolean) => {
  const { a, b, u, HH } = g, ow = 5 * u, thick = thickAngle(light);
  const sx = side ? -0.22 * a : 0, cx = g.cx + sx, top = g.cy - b * 0.86, th = (c.alt ?? 0.62) * HH, sw = side ? 0.82 : 1;
  const claro = mix(c.cor, "#ffffff", 0.5), fundo = mix(c.cor, INK, 0.38);
  const rolo = (x: number, y: number, rx: number, ry: number, n: number) => {
    const pts = lobos(x, y, rx, ry, n);
    round(p, pts, c.cor, light, rx, ow * 0.9);
    p.clip(pts, () => {
      p.arc(x - 0.1 * rx, y - 0.1 * ry, 0.62 * rx, 0.55 * ry, 205, 320, 2.6 * u, claro);
      for (const sg of side ? [-1] : [-1, 1]) p.arc(x + sg * 0.74 * rx, y + 0.05 * ry, 0.16 * rx, 0.46 * ry, sg < 0 ? -80 : 100, sg < 0 ? 160 : 340, 2 * u, fundo);
    });
  };
  // 1) cacho longo (anglaise) que cai atrás da orelha até o ombro
  const anglaise = (x: number, sg: number) => {
    for (let k = 0; k < 3; k++) {
      const y = g.cy + 0.44 * b + k * 0.24 * b, rx = (0.15 - 0.02 * k) * a, ry = 0.17 * b;
      round(p, ellp(x + sg * (k % 2 ? 0.03 : -0.01) * a, y, rx, ry, sg * (k % 2 ? -24 : 24)), c.cor, light, rx * 1.6, ow * 0.7);
      p.arc(x + sg * (k % 2 ? 0.03 : -0.01) * a, y, rx * 0.5, ry * 0.5, 200, 380, 1.4 * u, fundo);
    }
  };
  if (costas) anglaise(g.cx - 0.55 * a, -1), anglaise(g.cx + 0.55 * a, 1);
  else if (side) anglaise(g.cx - 0.86 * a, -1);
  else { anglaise(g.cx - 1.0 * a, -1); anglaise(g.cx + 1.0 * a, 1); }
  // 2) torre: três rolos, de cima para baixo (o de baixo cobre o de cima)
  rolo(cx + (side ? -0.06 * a : 0), top - th * 0.84, 0.62 * a * sw, 0.36 * th, 7);
  rolo(cx, top - th * 0.52, 0.8 * a * sw, 0.34 * th, 8);
  rolo(cx, top - th * 0.18, 0.9 * a * sw, 0.32 * th, 9);
  // 3) touca de cabelo sobre o crânio (de costas desce até a nuca)
  const cap = capPts(g, costas ? -0.45 : side ? 0.5 : 0.62, 1.05, costas ? 0.06 : 0.14);
  round(p, cap, c.cor, light, a, ow);
  if (costas) {
    p.clip(cap, () => { for (let i = -2; i <= 2; i++) p.stroke(curve([g.cx + i * 0.22 * a, g.cy - 0.95 * b], [g.cx + i * 0.3 * a, g.cy - 0.2 * b], [g.cx + i * 0.12 * a, g.cy + 0.4 * b], 10), 1.8 * u, fundo); });
    round(p, lobos(g.cx, g.cy + 0.42 * b, 0.32 * a, 0.2 * b, 6), c.cor, light, 0.32 * a, ow * 0.85); // coque
    if (c.cor2) bowAt(p, g.cx, g.cy + 0.64 * b, 0.42, c.cor2);
  } else {
    // cachos de testa: fileira regular na borda da touca
    const n = side ? 3 : 5, y0 = g.cy - (side ? 0.5 : 0.62) * b;
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n, x = side ? g.cx - 0.1 * a + (t - 0.5) * 1.3 * a : g.cx + (t - 0.5) * 1.7 * a;
      const y = y0 + (side ? 0.04 : 0.12) * b * Math.sin(Math.PI * t) - 4 * u;
      round(p, ellp(x, y, 0.2 * a, 0.13 * b, 0), c.cor, light, 0.4 * a, ow * 0.6);
      p.arc(x, y, 0.08 * a, 0.05 * b, 200, 470, 1.4 * u, fundo);
    }
  }
  // 4) canudos laterais: dois rolos horizontais com a ponta enrolada
  const canudo = (x: number, y: number, sg: number, k: number) => {
    const rx = 0.26 * a * k, ry = (0.1 * b + 3) * k, pts = ellp(x, y, rx, ry, 0);
    round(p, pts, c.cor, light, rx, ow * 0.75);
    p.ell(x + sg * 0.62 * rx, y, 0.3 * rx, 0.62 * ry, mix(c.cor, "#ffffff", 0.2), 1.6 * u);
    p.dot(x + sg * 0.62 * rx, y, 1.6 * u, fundo);
  };
  if (side) { canudo(g.cx - 0.96 * a, g.cy - 0.06 * b, -1, 1); canudo(g.cx - 0.9 * a, g.cy + 0.22 * b, -1, 0.9); }
  else for (const sg of [-1, 1]) { canudo(g.cx + sg * 1.02 * a, g.cy - 0.08 * b, sg, 1); canudo(g.cx + sg * 0.98 * a, g.cy + 0.2 * b, sg, 0.9); }
  if (!costas) {
    // 5) fio de pérolas em guirlanda no rolo de baixo + laço lateral
    const y1 = top - th * 0.18, rx1 = 0.9 * a * sw, ry1 = 0.32 * th;
    const sw1 = curve([cx - 0.86 * rx1, y1 - 0.1 * ry1], [cx + 0.04 * a, y1 + 0.62 * ry1], [cx + 0.86 * rx1, y1 - 0.1 * ry1], 9);
    p.stroke(sw1, 1.2 * u, fundo);
    sw1.forEach((q) => p.ell(q[0], q[1], 4.2 * u, 4.2 * u, "#fbfbff", 1.3 * u));
    if (c.cor2) bowAt(p, cx + (side ? 0.5 : -0.74) * a * sw, top - th * 0.5, 0.62, c.cor2, side ? 10 : -16);
  }
  // 6) agrafe e plumas de avestruz (presas na torre, caindo para trás)
  if (c.pluma) {
    const ax = cx + (side ? -0.25 : 0.22) * a, ay = top - th * 0.9, dir = side ? -1 : 1;
    plumaAvestruz(p, ax, ay, -90 + 40 * dir, 0.36 * HH, shade(c.pluma, 0.9), 0.5 * dir, u);
    plumaAvestruz(p, ax, ay, -90 - 26 * dir, 0.42 * HH, mix(c.pluma, "#ffffff", 0.6), -0.46 * dir, u);
    plumaAvestruz(p, ax, ay, -90 + 6 * dir, 0.46 * HH, mix(c.pluma, "#ffffff", 0.15), 0.48 * dir, u);
    if (!costas) { p.ell(ax, ay + 2 * u, 7 * u, 6 * u, PAL.ouro, 1.8 * u); p.ell(ax, ay + 2 * u, 3.4 * u, 3.4 * u, PAL.vermelho, 1.2 * u); }
  }
  if (coroaOn && !costas) coroa(p, cx, top - th * 0.4, { s: 0.62 * a / 118 });
};

const chapeu = (p: EPen, g: Geo, c: Chapeu, side: boolean, light: number, o: { coroa?: boolean; costas?: boolean }) => {
  p.rot = g.headRot;
  const { a, b, u, W, HH } = g, ow = 5 * u, thick = thickAngle(light), cx = g.cx, cy = g.cy, crown = cy - b;
  const tilt = rad(c.inclina ?? 0);
  const R = (pts: P2[]) => (tilt ? rotPts(pts, tilt, cx, cy) : pts);
  const fill = (pts: P2[], col: string) => { p.gradFill(R(pts), col, mul(col, SH), light, 0.3); p.inkRing(R(pts), ow, thick); };
  switch (c.k) {
    case "perucaAlta": if (c.pouf) perucaPouf(p, g, c, side, !!o.costas, light, !!o.coroa); else perucaAlta(p, g, c, side, light, !!o.coroa); break;
    case "perucaMedia": perucaAlta(p, g, c, side, light, !!o.coroa, true); break;
    case "cabeloLaco": {
      const cap = capPts(g, 0.58, 1.06, 0.15);
      cloth(p, cap, c.cor, light, ow, 0.3);
      // r10: cachos em canudo de 3 elos (antes: dois blocos lisos que liam como orelhas) + franja em 3 mechas
      if (side) canudoCacho(p, cx - 0.98 * a, cy + 0.0 * b, a, b, -1, c.cor, light, ow, u);
      else for (const sgn of [-1, 1]) canudoCacho(p, cx + sgn * 1.0 * a, cy + 0.0 * b, a, b, sgn, c.cor, light, ow, u);
      if (!side) for (const k of [-1, 0, 1]) round(p, ellp(cx + k * 0.42 * a, cy - 0.56 * b + Math.abs(k) * 0.03 * b, 0.2 * a, 0.1 * b, k * 12), c.cor, light, 0.3 * a, ow * 0.55);
      bowAt(p, cx + (side ? -0.55 : 0.45) * a, crown + 0.1 * HH, 1.0 * u * 0.62 + 0.3, c.cor2 ?? PAL.vermelho, side ? 12 : -14);
      break;
    }
    case "touca": {
      const cap = capPts(g, 0.55, 1.08, 0.1);
      cloth(p, cap, c.cor, light, ow, 0.3);
      // r10: copa franzida (gomos que convergem ao topo) + babado contínuo em festões (antes: contas soltas que liam como dentes)
      p.clip(cap, () => { for (let i = -3; i <= 3; i++) p.stroke(curve([cx + i * 0.15 * a, cy - 0.62 * b], [cx + i * 0.12 * a, cy - 0.86 * b], [cx + i * 0.04 * a, crown + 0.03 * HH], 6), 1.4 * u, mix(c.cor, INK, 0.22)); });
      if (c.cor2) p.clip(cap, () => p.band([[cx - 1.2 * a, cy - 0.7 * b], [cx + 1.2 * a, cy - 0.7 * b]], c.cor2!, 0.1 * b, 1.8 * u));
      p.inkRing(cap, ow, thick);
      const cb = bb(cap), x0 = cb.x0 - 0.06 * a, x1 = cb.x1 + 0.06 * a, yl = cy - 0.55 * b, K = side ? 6 : 9, top: P2[] = [], bot: P2[] = [];
      for (let j = 0; j <= K * 5; j++) { const t = j / (K * 5), ph = (j % 5) / 5, x = x0 + (x1 - x0) * t, yc = yl + (side ? 0.03 : 0.1) * b * Math.sin(Math.PI * t);
        top.push([x, yc - 0.07 * b]); bot.push([x, yc + 0.06 * b + 0.06 * b * Math.sin(Math.PI * ph)]); }
      const rf = [...top, ...bot.reverse()];
      p.gradFill(rf, c.cor, mul(c.cor, SH), light, 0.5);
      p.clip(rf, () => { for (let j = 1; j < K; j++) { const q = bot[bot.length - 1 - j * 5]; p.stroke([[q[0], q[1] - 0.1 * b], [q[0], q[1] - 0.02 * b]], 1.2 * u, mix(c.cor, INK, 0.3)); } });
      p.inkRing(rf, 2 * u, thick);
      if (c.cor2) bowAt(p, side ? x0 + 0.1 * a : x1 - 0.12 * a, yl - 0.12 * b, 0.32, c.cor2, side ? 10 : -12);
      break;
    }
    case "torto": { // chapéu mole torto: copa com ponta caída + aba
      const by = crown + 0.24 * HH;
      const dome = bl(cx, by - 0.2 * HH, 0.43 * W, 0.3 * HH, { egg: 0.18, nTop: 1.9, nBot: 3 });
      fill(dome, c.cor);
      const tip = ellp(cx + 0.34 * W, by - 0.38 * HH, 0.13 * W, 0.09 * HH, 28);
      fill(tip, c.cor);
      p.clip(R(dome), () => p.band(R([[cx - W, by - 0.06 * HH], [cx + W, by - 0.06 * HH]]), c.cor2 ?? shade(c.cor, 0.75), 0.07 * HH, 1.6 * u));
      p.inkRing(R(dome), ow, thick);
      p.poly(R(ellp(cx, by + 0.01 * HH, 0.52 * W, 0.07 * HH)), shade(c.cor, 0.88), ow);
      break;
    }
    case "tricornio": {
      const by = crown + 0.3 * HH;
      const hatP: P2[] = [[cx - 0.66 * W, by - 0.02 * HH], [cx - 0.5 * W, by - 0.22 * HH], [cx - 0.2 * W, by - 0.42 * HH], [cx + 0.2 * W, by - 0.42 * HH], [cx + 0.5 * W, by - 0.22 * HH],
        [cx + 0.66 * W, by - 0.02 * HH], [cx + 0.34 * W, by + 0.05 * HH], [cx, by + 0.09 * HH], [cx - 0.34 * W, by + 0.05 * HH]];
      fill(hatP, c.cor);
      if (c.cor2) p.stroke(R([[cx - 0.64 * W, by - 0.02 * HH], [cx - 0.34 * W, by + 0.04 * HH], [cx, by + 0.08 * HH], [cx + 0.34 * W, by + 0.04 * HH], [cx + 0.64 * W, by - 0.02 * HH]]), 3.2 * u, c.cor2);
      if (c.pluma) feather(p, R([[cx + 0.5 * W, by - 0.2 * HH]])[0][0], R([[cx + 0.5 * W, by - 0.2 * HH]])[0][1], -40, 0.5 * HH, c.pluma, 0.4);
      break;
    }
    case "barrete": { // barrete frígio: copa mole com ponta tombada
      const cap = capPts(g, 0.5, 1.08, 0.04);
      cloth(p, cap, c.cor, light, ow, 0.3);
      const tipP = bl(cx + 0.5 * a, crown - 0.05 * HH, 0.4 * a, 0.2 * HH, { rot: rad(-35), egg: 0.2 });
      round(p, tipP, c.cor, light, a * 0.4, ow * 0.85);
      p.ell(cx - 0.12 * a * (side ? 1 : 0), cy - 0.58 * b, 0.1 * a, 0.1 * a, "#ffffff", 2.4 * u);
      break;
    }
    case "gorro": {
      const cap = capPts(g, 0.55, 1.07, 0.04);
      cloth(p, cap, c.cor, light, ow, 0.3);
      p.band([[cx - 1.05 * a, cy - 0.56 * b], [cx + 1.05 * a, cy - 0.56 * b]], c.cor2 ?? shade(c.cor, 0.8), 0.14 * b, 2 * u);
      p.ell(cx, crown - 0.04 * HH, 0.13 * a, 0.13 * a, c.cor2 ?? shade(c.cor, 0.8), 3 * u);
      break;
    }
    case "bone": {
      const cap = capPts(g, 0.5, 1.05, 0.05);
      cloth(p, cap, c.cor, light, ow, 0.3);
      p.poly(side ? [[cx + 0.5 * a, cy - 0.55 * b], [cx + 1.4 * a, cy - 0.45 * b], [cx + 0.5 * a, cy - 0.38 * b]] : ellp(cx + 0.1 * a, cy - 0.5 * b, 0.9 * a, 0.09 * b, 0, 0, 180), shade(c.cor, 0.8), ow * 0.85);
      break;
    }
    case "palha": {
      const by = crown + 0.3 * HH;
      fill(bl(cx, by - 0.12 * HH, 0.34 * W, 0.2 * HH, { nTop: 2, nBot: 3, egg: 0.08 }), c.cor);
      p.band(R([[cx - 0.34 * W, by - 0.07 * HH], [cx + 0.34 * W, by - 0.07 * HH]]), c.cor2 ?? PAL.vermelho, 0.07 * HH, 1.5 * u);
      p.poly(R(ellp(cx, by + 0.02 * HH, 0.66 * W, 0.08 * HH)), shade(c.cor, 0.9), ow);
      break;
    }
    case "lenco": {
      const cap = capPts(g, 0.5, 1.07, 0.18);
      cloth(p, cap, c.cor, light, ow, 0.3);
      p.clip(cap, () => { for (let i = 0; i < 6; i++) p.ell(cx - a + i * 0.4 * a, cy - 0.9 * b + (i % 2) * 0.2 * b, 3 * u, 3 * u, c.cor2 ?? "#ffffff", 0); });
      p.inkRing(cap, ow, thick);
      const kn = side ? [cx - 1.05 * a, cy - 0.3 * b] : [cx + 0.95 * a, cy - 0.5 * b];
      p.poly([[kn[0], kn[1]], [kn[0] + 0.3 * a, kn[1] - 0.2 * b], [kn[0] + 0.35 * a, kn[1] + 0.2 * b]], c.cor, 4 * u);
      break;
    }
  }
  p.rot = null;
};

// ---------------- adereços de corpo ----------------
const colarBody = (p: EPen, g: Geo) => {
  p.rot = g.torsoRot;
  const y0 = g.chin + 0.06 * g.HH, u = g.u;
  // rivière: corrente de ouro fina, pedras redondas graduadas (maiores no centro) com brilho, pingente em gota com aro
  const pts = curve([g.tcx - 0.28 * g.W, y0 - 3 * u], [g.tcx, y0 + 0.3 * g.HH], [g.tcx + 0.28 * g.W, y0 - 3 * u], 14);
  p.stroke(pts, 2.8 * u, INK); p.stroke(pts, 1.2 * u, PAL.ouro);
  pts.forEach((q, i) => { const r = (2.4 + 2.2 * (1 - Math.abs(i - 7) / 7)) * u; p.ell(q[0], q[1], r, r, "#e3f2ff", 1.3 * u); p.dot(q[0] - 0.35 * r, q[1] - 0.35 * r, 0.32 * r, "#ffffff"); });
  const m = pts[7];
  p.ell(m[0], m[1] + 7 * u, 4.2 * u, 3.6 * u, PAL.ouro, 1.4 * u);
  const gota: P2[] = [[m[0], m[1] + 9 * u], ...ellp(m[0], m[1] + 21 * u, 8 * u, 9 * u, 0, -30, 210, 18)];
  p.poly(gota, "#d8efff", 2 * u);
  p.stroke(curve([m[0] - 4 * u, m[1] + 18 * u], [m[0] - 4.5 * u, m[1] + 23 * u], [m[0] - 2 * u, m[1] + 26 * u], 6), 1.4 * u, "#ffffff");
  p.rot = null;
};
const avental = (p: EPen, g: Geo, av: AventalT, vista: Vista, light: number) => {
  p.rot = g.torsoRot;
  if (av.cintura) { // avental de cintura sobre a saia: franzido no cós, barra com bainha, laço atrás
    const { W, HH, u } = g, cx = g.tcx, wy = g.tBot - 0.46 * HH, bot = g.tBot + 1.02 * HH;
    if (vista === "costas") { p.band([[cx - 0.3 * W, wy + 0.02 * HH], [cx + 0.3 * W, wy + 0.02 * HH]], av.cor, 0.04 * HH, 1.2 * u); bowAt(p, cx, wy + 0.03 * HH, 0.42, av.cor); p.rot = null; return; }
    const side = vista === "lado", fx = side ? cx + 0.12 * W : cx, t0 = side ? 0.05 * W : 0.24 * W, t1 = side ? 0.08 * W : 0.34 * W;
    const pts: P2[] = [[fx - t0, wy], [fx + t0, wy], [fx + t1, bot - 0.04 * HH], [fx + t1 * 0.94, bot], [fx - t1 * 0.94, bot], [fx - t1, bot - 0.04 * HH]];
    p.gradFill(pts, av.cor, mul(av.cor, SH), light, 0.35);
    p.clip(pts, () => {
      for (const f of side ? [0] : [-0.55, -0.18, 0.18, 0.55]) p.stroke([[fx + f * t0, wy + 0.04 * HH], [fx + f * t1 * 1.05, bot - 0.06 * HH]], 1.4 * u, mix(av.cor, INK, 0.2));
      p.stroke([[fx - t1, bot - 0.07 * HH], [fx + t1, bot - 0.07 * HH]], 1.4 * u, mix(av.cor, INK, 0.3)); // bainha
    });
    p.inkRing(pts, 3.6 * u, thickAngle(light));
    p.band([[fx - t0 * 1.15, wy], [fx + t0 * 1.15, wy]], av.cor, 0.035 * HH, 1.2 * u); // cós
    p.rot = null; return;
  }
  const { W, HH, u } = g, ow = 4.2 * u, cx = g.tcx, top = g.tTop + 0.35 * HH, bot = g.tBot + 0.62 * HH;
  const side = vista === "lado";
  if (vista === "costas") { // só as alças cruzadas e o laço nas costas
    p.stroke([[cx - 0.25 * W, g.chin + 0.02 * HH], [cx + 0.2 * W, g.tBot - 0.35 * HH]], 3.6 * u, av.cor);
    p.stroke([[cx + 0.25 * W, g.chin + 0.02 * HH], [cx - 0.2 * W, g.tBot - 0.35 * HH]], 3.6 * u, av.cor);
    bowAt(p, cx, g.tBot - 0.3 * HH, 0.9 * u / 2.36 + 0.2, av.cor);
    p.rot = null; return;
  }
  const hw = side ? 0.12 * W : 0.3 * W, cw = side ? 0.1 * W : 0.34 * W, fx = side ? cx + 0.18 * W : cx;
  const pts: P2[] = [[fx - hw * 0.9, top], [fx + hw * 0.9, top], [fx + cw, g.tBot - 0.5 * HH], [fx + cw * 1.12, bot - 0.05 * HH], [fx + cw * 0.9, bot], [fx - cw * 0.9, bot], [fx - cw * 1.12, bot - 0.05 * HH], [fx - cw, g.tBot - 0.5 * HH]];
  p.gradFill(pts, av.cor, mul(av.cor, SH), light, 0.3);
  p.clip(pts, () => {
    p.stroke([[fx - cw, g.tBot - 0.5 * HH], [fx + cw, g.tBot - 0.5 * HH]], 2 * u, mix(av.cor, INK, 0.3));
    if (!side) p.poly([[fx - 0.17 * W, g.tBot - 0.3 * HH], [fx + 0.17 * W, g.tBot - 0.3 * HH], [fx + 0.16 * W, g.tBot - 0.08 * HH], [fx - 0.16 * W, g.tBot - 0.08 * HH]], null, 2 * u);
    if (av.mancha) {
      p.ell(fx - 0.14 * W, g.tBot + 0.18 * HH, 12 * u, 9 * u, av.mancha, 0); p.ell(fx + 0.1 * W, g.tBot + 0.34 * HH, 8 * u, 11 * u, av.mancha, 0); p.ell(fx + 0.2 * W, g.tBot - 0.2 * HH, 6 * u, 5 * u, av.mancha, 0);
      p.ell(fx - 0.05 * W, g.tBot - 0.02 * HH, 14 * u, 7 * u, av.mancha, 0);
      for (const dx of [-0.07, 0, 0.07]) p.stroke([[fx + dx * W, g.tBot - 0.22 * HH], [fx + dx * W, g.tBot - 0.12 * HH]], 2.4 * u, av.mancha);
    }
  });
  p.inkRing(pts, ow, thickAngle(light));
  if (!side) for (const s of [-1, 1]) p.stroke([[fx + s * hw * 0.8, top + 2 * u], [fx + s * 0.34 * W, g.chin + 0.0 * HH]], 3.4 * u, av.cor);
  p.rot = null;
};
const estomaque = (p: EPen, g: Geo, e: { cor: string; laco: string; renda?: boolean }, light: number) => {
  p.rot = g.torsoRot;
  const { W, HH, u } = g, cx = g.tcx, y0 = g.chin + 0.04 * HH, y1 = g.tBot - 0.3 * HH;
  if (e.renda) {
    // estomaque com laterais curvas (corpete armado), échelle de laços graduados e renda do decote em festões
    const L = curve([cx - 0.21 * W, y0], [cx - 0.12 * W, (y0 + y1) / 2], [cx - 0.06 * W, y1], 10), R = curve([cx + 0.06 * W, y1], [cx + 0.12 * W, (y0 + y1) / 2], [cx + 0.21 * W, y0], 10);
    const st = [...L, ...R];
    p.gradFill(st, e.cor, mul(e.cor, SH), light, 0.45);
    p.clip(st, () => { for (const f of [-0.5, 0.5]) p.stroke(curve([cx + f * 0.3 * W, y0], [cx + f * 0.17 * W, (y0 + y1) / 2], [cx + f * 0.08 * W, y1], 8), 1.2 * u, mix(e.cor, INK, 0.3)); });
    p.inkRing(st, 2.6 * u, thickAngle(light));
    for (let i = 0; i < 3; i++) bowAt(p, cx, y0 + 0.1 * HH + i * 0.15 * HH, (0.5 - 0.06 * i) * u / 2.36 + 0.12, e.laco);
    const F: P2[] = [];
    for (let j = 0; j <= 40; j++) { const f = j / 40, ph = (j % 5) / 5, x = cx - 0.27 * W + 0.54 * W * f; F.push([x, y0 - 0.025 * HH + 0.05 * HH * Math.sin(Math.PI * f) + 0.022 * HH * Math.sin(Math.PI * ph)]); }
    p.poly([[cx - 0.27 * W, y0 - 0.035 * HH], ...curve([cx - 0.27 * W, y0 - 0.035 * HH], [cx, y0 + 0.01 * HH], [cx + 0.27 * W, y0 - 0.035 * HH], 10), ...F.slice().reverse()], "#fffaf3", 1.5 * u);
    p.rot = null; return;
  }
  p.poly([[cx - 0.2 * W, y0], [cx + 0.2 * W, y0], [cx + 0.06 * W, y1], [cx - 0.06 * W, y1]], e.cor, 3 * u);
  for (let i = 0; i < 3; i++) bowAt(p, cx, y0 + 0.1 * HH + i * 0.16 * HH, 0.5 * u / 2.36 + 0.12, e.laco);
  p.arc(cx, y0 - 0.02 * HH, 0.2 * W, 0.08 * HH, 10, 170, 3.4 * u, "#ffffff"); // renda do decote
  p.rot = null;
};
/** bico do corpete por cima da saia (cintura em ponta, típica do corpete do séc. XVIII) */
const bico = (p: EPen, g: Geo, e: { cor: string }) => {
  p.rot = g.torsoRot;
  const { W, HH, u } = g, cx = g.tcx, wy = g.tBot - 0.46 * HH;
  const pts: P2[] = [[cx - 0.085 * W, wy - 0.02 * HH], [cx + 0.085 * W, wy - 0.02 * HH], ...curve([cx + 0.085 * W, wy - 0.02 * HH], [cx + 0.03 * W, wy + 0.08 * HH], [cx, wy + 0.13 * HH], 6), ...curve([cx, wy + 0.13 * HH], [cx - 0.03 * W, wy + 0.08 * HH], [cx - 0.085 * W, wy - 0.02 * HH], 6)];
  p.poly(pts, e.cor, 2.4 * u);
  p.rot = null;
};
// ---------------- peças de figurino do elenco (r10): colete, peito, lenço, fichu, corpete laçado, casaca ----------------
/** reaplica o contorno do torso depois de pintar por dentro dele */
const abaixoQueixo = (g: Geo): P2[] => [[-600, g.chin - 1], [1200, g.chin - 1], [1200, 1100], [-600, 1100]];
/** o torso continua por baixo da cabeça: tudo que repinta o torso fica abaixo do queixo, senão o contorno vira "barba" no rosto */
const noTorso = (p: EPen, g: Geo, fn: () => void) => p.clip(abaixoQueixo(g), () => p.clip(g.tpts, fn));
const torsoInk = (p: EPen, g: Geo, light: number) => p.clip(abaixoQueixo(g), () => p.inkRing(g.tpts, 4.6 * g.u, thickAngle(light)));
/** colete aberto sobre a camisa: painéis laterais com borda da frente, botões e bolso; costas lisas com pala */
const colete = (p: EPen, g: Geo, cor: string, vista: Vista, light: number) => {
  p.rot = g.torsoRot;
  const { W, HH, u, tcx: cx, tTop, tBot, tW } = g, y0 = g.chin + 0.01 * HH, yb = tBot - 0.13 * HH;
  const sh = mix(cor, INK, 0.3);
  noTorso(p, g, () => {
    if (vista === "costas") {
      p.gradFill(g.tpts, cor, mul(cor, SH), light, 0.3);
      p.band([[cx - tW, tBot - 0.28 * HH], [cx + tW, tBot - 0.28 * HH]], mix(cor, INK, 0.18), 0.05 * HH, 1.2 * u); // pala/fivela
      p.stroke([[cx, y0 + 0.05 * HH], [cx, tBot]], 1.6 * u, sh);
      return;
    }
    const pans: { pts: P2[]; edge: P2[]; s: number }[] = vista === "lado"
      ? [{ pts: [[cx - tW, tTop - 20], [cx + 0.12 * tW, tTop - 20], [cx + 0.2 * tW, yb], [cx + 0.08 * tW, tBot + 20], [cx - tW, tBot + 20]], edge: [[cx + 0.12 * tW, y0], [cx + 0.2 * tW, yb], [cx + 0.08 * tW, tBot + 4]], s: 1 }]
      : [-1, 1].map((s) => ({ s, pts: [[cx + s * tW, tTop - 20], [cx + s * 0.09 * W, y0], [cx + s * 0.07 * W, yb], [cx + s * 0.01 * W, tBot + 0.03 * HH], [cx + s * tW, tBot + 20]] as P2[],
        edge: [[cx + s * 0.09 * W, y0], [cx + s * 0.07 * W, yb], [cx + s * 0.01 * W, tBot + 0.03 * HH]] as P2[] }));
    for (const pn of pans) {
      p.gradFill(pn.pts, cor, mul(cor, SH), light, 0.3);
      p.stroke(pn.edge, 2.4 * u, INK);
      const px = vista === "lado" ? cx - 0.1 * tW : cx + pn.s * 0.24 * W, py = tBot - 0.22 * HH;
      p.band([[px - 0.06 * W, py], [px + 0.06 * W, py]], sh, 0.022 * HH, 1 * u); // bolso
    }
    const [e0, e1] = pans[0].edge;
    for (const t of [0.15, 0.45, 0.75]) p.ell(e0[0] + (e1[0] - e0[0]) * t + (vista === "lado" ? -2.6 : 2.6) * u * (vista === "lado" ? 1 : -1), e0[1] + (e1[1] - e0[1]) * t, 2.6 * u, 2.6 * u, PAL.ouro, 1.1 * u);
  });
  torsoInk(p, g, light);
  p.rot = null;
};
/** peito: faixa central de colete sob a casaca (Rousseau): bordas da casaca, botões, sem cobrir os lados */
const peito = (p: EPen, g: Geo, cor: string, vista: Vista, light: number) => {
  if (vista === "costas") return;
  p.rot = g.torsoRot;
  const { W, HH, u, tcx: cx, tBot, tW } = g, y0 = g.chin + 0.01 * HH, side = vista === "lado";
  const pts: P2[] = side ? [[cx + 0.22 * tW, y0], [cx + tW, y0], [cx + tW, tBot], [cx + 0.3 * tW, tBot]]
    : [[cx - 0.1 * W, y0], [cx + 0.1 * W, y0], [cx + 0.075 * W, tBot + 4], [cx - 0.075 * W, tBot + 4]];
  noTorso(p, g, () => {
    p.gradFill(pts, cor, mul(cor, SH), light, 0.4);
    for (let i = 0; i < 4; i++) { const y = y0 + 0.06 * HH + i * (tBot - y0 - 0.08 * HH) / 3; p.ell(side ? cx + 0.6 * tW : cx, y, 2.4 * u, 2.4 * u, mix(cor, INK, 0.45), 0.9 * u); }
    if (side) p.stroke([pts[0], pts[3]], 2.4 * u, INK);
    else { p.stroke([pts[0], pts[3]], 2.4 * u, INK); p.stroke([pts[1], pts[2]], 2.4 * u, INK); }
  });
  torsoInk(p, g, light);
  p.rot = null;
};
/** lenço de pescoço com nó e pontas, ou jabot de renda em três festões */
const pescoco = (p: EPen, g: Geo, n: { cor: string; k?: "no" | "jabot" }, vista: Vista, light: number) => {
  p.rot = g.torsoRot;
  // tudo abaixo do queixo: faixa acima dele vira "barba" (r10, reprovado na 1ª prancha)
  const { W, HH, u, tcx: cx } = g, y = g.chin + 0.02 * HH, side = vista === "lado", fx = side ? cx + 0.16 * W : cx;
  if (vista === "costas") { p.band([[cx - 0.14 * W, g.chin + 0.03 * HH], [cx + 0.14 * W, g.chin + 0.03 * HH]], n.cor, 0.035 * HH, 1.2 * u); p.rot = null; return; }
  {
    if (n.k === "jabot") {
      for (let i = 0; i < 3; i++) {
        const yy = y + 0.03 * HH + i * 0.045 * HH, w = (0.07 - 0.012 * i) * W, F: P2[] = [];
        for (let j = 0; j <= 15; j++) { const f = j / 15, ph = (j % 5) / 5; F.push([fx - w + 2 * w * f, yy + 0.055 * HH + 0.015 * HH * Math.sin(Math.PI * ph)]); }
        p.poly([[fx - 0.6 * w, yy], [fx + 0.6 * w, yy], ...F.slice().reverse()], n.cor, 1.5 * u);
      }
    } else {
      for (const s of side ? [1] : [-1, 1]) p.poly([[fx, y + 0.02 * HH], [fx + s * 0.065 * W, y + 0.16 * HH], [fx + s * 0.015 * W, y + 0.15 * HH]], mix(n.cor, INK, 0.1), 1.6 * u);
      p.ell(fx, y + 0.028 * HH, 0.032 * W, 0.026 * HH, n.cor, 1.6 * u);
    }
  }
  p.rot = null;
};
/** fichu: xale triangular cruzado no peito (frente), ponta nas costas, faixa de lado */
const fichu = (p: EPen, g: Geo, cor: string, vista: Vista, light: number) => {
  p.rot = g.torsoRot;
  const { W, HH, u, tcx: cx, tBot } = g, y0 = g.chin - 0.015 * HH, yx = tBot - 0.3 * HH, ow = 2.2 * u;
  const pano = (pts: P2[]) => { p.gradFill(pts, cor, mul(cor, SH), light, 0.4); p.inkRing(pts, ow, thickAngle(light)); };
  if (vista === "costas") { const t: P2[] = [[cx - 0.4 * W, y0], [cx + 0.4 * W, y0], [cx, y0 + 0.3 * HH]]; pano(t); p.stroke([[cx, y0 + 0.02 * HH], [cx, y0 + 0.24 * HH]], 1.2 * u, mix(cor, INK, 0.3)); }
  else if (vista === "lado") pano([[cx - 0.22 * W, y0], [cx + 0.24 * W, y0], [cx + 0.3 * W, y0 + 0.2 * HH], [cx + 0.14 * W, y0 + 0.22 * HH], [cx - 0.14 * W, y0 + 0.1 * HH]]);
  else for (const s of [-1, 1]) {
    pano([[cx + s * 0.4 * W, y0], [cx + s * 0.1 * W, y0 + 0.01 * HH], [cx - s * 0.13 * W, yx], [cx - s * 0.01 * W, yx + 0.04 * HH]]);
    p.stroke(curve([cx + s * 0.3 * W, y0 + 0.02 * HH], [cx + s * 0.1 * W, y0 + 0.12 * HH], [cx - s * 0.04 * W, yx], 6), 1.2 * u, mix(cor, INK, 0.28));
  }
  p.rot = null;
};
/** corpete laçado: ilhoses em duas fileiras e cordão cruzado, laço no topo */
const corpete = (p: EPen, g: Geo, cor: string, vista: Vista) => {
  if (vista !== "frente") return;
  p.rot = g.torsoRot;
  const { W, HH, u, tcx: cx, tBot } = g, y0 = g.chin + 0.09 * HH, y1 = tBot - 0.1 * HH, n = 4;
  const P = (i: number, s: number): P2 => [cx + s * (0.055 - 0.012 * i / n) * W, y0 + (y1 - y0) * i / n];
  const lace: P2[] = [];
  for (let i = 0; i <= n; i++) lace.push(P(i, i % 2 ? 1 : -1));
  const lace2: P2[] = [];
  for (let i = 0; i <= n; i++) lace2.push(P(i, i % 2 ? -1 : 1));
  p.stroke(lace, 1.8 * u, cor); p.stroke(lace2, 1.8 * u, cor);
  for (let i = 0; i <= n; i++) for (const s of [-1, 1]) { const [x, y] = P(i, s); p.ell(x, y, 2 * u, 2 * u, "#f3ecdc", 1 * u); }
  bowAt(p, cx, y0 - 0.02 * HH, 0.3, cor);
  p.rot = null;
};
/** abas de casaca do séc. XVIII: duas abas que abrem em corte (pernas visíveis no meio), forro dobrado na borda, bolso com botões;
 *  de costas, abertura (racha) no centro com forro */
const casaca = (p: EPen, g: Geo, c: { cor: string; forro: string; comp: number }, vista: Vista, light: number) => {
  p.rot = g.torsoRot;
  const { HH, u, tcx: cx, tBot, tW } = g, hw = tW * 0.5, wy = tBot - 0.16 * HH, hem = tBot + c.comp * HH, ow = 4.6 * u;
  const sh = mix(c.cor, INK, 0.3);
  const aba = (pts: P2[], forro: P2[], bolso: [number, number]) => {
    p.gradFill(pts, c.cor, mul(c.cor, SH), light, 0.3);
    p.clip(pts, () => {
      p.poly(forro, c.forro, 0);
      p.stroke(curve(pts[1], [(pts[1][0] + pts[2][0]) / 2, (pts[1][1] + pts[2][1]) / 2 + 4], pts[2], 6).map(([x, y]) => [x + (bolso[0] > cx ? -1 : 1) * 0.15 * hw, y] as P2), 1.6 * u, sh);
    });
    p.inkRing(pts, ow, thickAngle(light));
    p.band([[bolso[0] - 0.22 * hw, bolso[1]], [bolso[0] + 0.22 * hw, bolso[1]]], c.cor, 0.035 * HH, 1.2 * u);
    for (const k of [-0.12, 0, 0.12]) p.ell(bolso[0] + k * hw, bolso[1] + 0.025 * HH, 1.8 * u, 1.8 * u, PAL.ouro, 0.8 * u);
  };
  if (vista === "lado") {
    const pts: P2[] = [[cx + 0.35 * tW, wy], [cx - 0.5 * tW, wy], [cx - 0.72 * tW, hem + 0.02 * HH], [cx - 0.05 * tW, hem], [cx + 0.2 * tW, wy + 0.4 * (hem - wy)]];
    aba(pts, [[cx + 0.35 * tW, wy], [cx + 0.2 * tW, wy + 0.4 * (hem - wy)], [cx - 0.05 * tW, hem], [cx - 0.2 * tW, hem], [cx + 0.05 * tW, wy + 0.4 * (hem - wy)], [cx + 0.25 * tW, wy]], [cx - 0.3 * tW, wy + 0.22 * HH]);
  } else for (const s of [-1, 1]) {
    const costas = vista === "costas", ix = costas ? 0.03 * hw : 0.2 * hw;
    const inner: P2[] = costas ? [[cx + s * ix, wy], [cx + s * ix, hem]] : curve([cx + s * ix, wy], [cx + s * 0.32 * hw, wy + 0.55 * (hem - wy)], [cx + s * 0.75 * hw, hem], 8);
    const pts: P2[] = [...inner, [cx + s * 1.3 * hw, hem + 0.01 * HH] as P2, [cx + s * 1.02 * hw, wy] as P2];
    const fo: P2[] = [...inner, ...inner.slice().reverse().map(([x, y]) => [x + s * 0.16 * hw, y] as P2)];
    aba(pts, fo, [cx + s * 0.75 * hw, wy + 0.2 * HH]);
  }
  p.rot = null;
};
/** cacho em canudo (3 elos alternados) para cabelos */
const canudoCacho = (p: EPen, x: number, y0: number, a: number, b: number, sg: number, col: string, light: number, ow: number, u: number) => {
  for (let k = 0; k < 3; k++) {
    const y = y0 + k * 0.24 * b, rx = (0.16 - 0.02 * k) * a, ry = 0.17 * b, xx = x + sg * (k % 2 ? 0.03 : -0.01) * a;
    round(p, ellp(xx, y, rx, ry, sg * (k % 2 ? -24 : 24)), col, light, rx * 1.6, ow * 0.7);
    p.arc(xx, y, rx * 0.5, ry * 0.5, 200, 380, 1.4 * u, mix(col, INK, 0.38));
  }
};

const capaFundo = (p: EPen, g: Geo, c: { cor: string; forro: string }, light: number) => {
  p.rot = g.torsoRot;
  const { W, HH, u } = g, cx = g.tcx, y0 = g.chin + 0.04 * HH, hem = 905;
  const pts: P2[] = [[cx - 0.5 * W, y0], [cx - 0.78 * W, g.tBot], [cx - 0.98 * W, hem], [cx - 0.5 * W, hem + 14], [cx, hem + 4], [cx + 0.5 * W, hem + 14], [cx + 0.98 * W, hem], [cx + 0.78 * W, g.tBot], [cx + 0.5 * W, y0]];
  p.gradFill(pts, c.cor, mul(c.cor, SH), light, 0.2);
  p.clip(pts, () => { // r10: caimento em pregas e forro aparecendo na barra
    for (const f of [-0.85, -0.62, 0.62, 0.85]) { const L: P2[] = [], R: P2[] = []; for (let i = 0; i <= 8; i++) { const t = i / 8, x = cx + f * (0.5 + 0.48 * t) * W, y = y0 + (hem - y0) * t, w = (0.004 + 0.03 * t) * W * Math.sign(f); L.push([x, y]); R.push([x + w, y]); } p.poly([...L, ...R.reverse()], mix(c.cor, INK, 0.25), 0); }
    p.band([[cx - W, hem + 6], [cx + W, hem + 6]], c.forro, 0.035 * HH, 1.2 * u);
  });
  p.inkRing(pts, 5 * u, thickAngle(light));
  p.rot = null;
};
const capaFrente = (p: EPen, g: Geo, c: { cor: string; forro: string }, vista: Vista, light: number) => {
  p.rot = g.torsoRot;
  const { W, HH, u } = g, cx = g.tcx, y0 = g.chin + 0.02 * HH;
  if (vista === "costas") {
    const pts: P2[] = [[cx - 0.5 * W, y0], [cx - 0.98 * W, 905], [cx - 0.5 * W, 920], [cx, 910], [cx + 0.5 * W, 920], [cx + 0.98 * W, 905], [cx + 0.5 * W, y0]];
    p.gradFill(pts, c.cor, mul(c.cor, SH), light, 0.2);
    p.clip(pts, () => { for (const f of [-0.7, -0.35, 0, 0.35, 0.7]) { const L: P2[] = [], R: P2[] = []; for (let i = 0; i <= 8; i++) { const t = 0.1 + 0.9 * i / 8, x = cx + f * (0.5 + 0.48 * t) * W, y = y0 + (905 - y0) * t, w = (0.004 + 0.035 * t) * W; L.push([x, y]); R.push([x + w, y]); } p.poly([...L, ...R.reverse()], mix(c.cor, INK, 0.25), 0); p.stroke(L.map(([x, y]) => [x - 2 * u, y] as P2), 1.4 * u, mix(c.cor, "#ffffff", 0.18)); } });
    p.inkRing(pts, 5 * u, thickAngle(light));
  } else {
    // aba da capa jogada sobre o ombro esquerdo (do personagem = direita da tela) e gola alta
    const pts: P2[] = [[cx - 0.55 * W, y0 - 0.02 * HH], [cx - 0.3 * W, y0 + 0.2 * HH], [cx - 0.55 * W, g.tBot + 0.35 * HH], [cx - 0.9 * W, 890], [cx - 0.92 * W, g.tBot - 0.1 * HH]];
    cloth(p, pts, c.cor, light, 5 * u, 0.2);
    p.poly([[cx - 0.55 * W, y0 - 0.02 * HH], [cx - 0.3 * W, y0 + 0.2 * HH], [cx - 0.38 * W, y0 + 0.28 * HH], [cx - 0.62 * W, y0 + 0.08 * HH]], c.forro, 3 * u);
  }
  p.ell(cx, y0 + 0.02 * HH, 0.34 * W, 0.07 * HH, c.cor, 5 * u * 0.9, 0, 360); // gola
  p.ell(cx, y0 + 0.02 * HH, 0.34 * W, 0.07 * HH, null, 0);
  if (vista !== "costas") { // broche duplo com corrente (r10; antes: trapézio chapado)
    p.stroke(curve([cx - 11 * u, y0 + 0.09 * HH], [cx, y0 + 0.13 * HH], [cx + 11 * u, y0 + 0.09 * HH], 8), 1.8 * u, PAL.ouroEscuro);
    for (const s of [-1, 1]) { p.ell(cx + s * 11 * u, y0 + 0.09 * HH, 6 * u, 6 * u, PAL.ouro, 1.8 * u); p.dot(cx + s * 11 * u, y0 + 0.09 * HH, 2.2 * u, c.forro); }
  }
  p.rot = null;
};
const sacola = (p: EPen, g: Geo, col: string, vista: Vista, light: number) => {
  p.rot = g.torsoRot;
  const { W, HH, u } = g, cx = g.tcx;
  if (vista !== "lado") p.band([[cx - 0.36 * W, g.chin + 0.06 * HH], [cx + 0.3 * W, g.tBot - 0.2 * HH]], col, 4.4 * u, 1.6 * u);
  const bx = vista === "lado" ? cx - 0.12 * W : cx + 0.42 * W, by = g.tBot + 0.03 * HH;
  p.poly([[bx - 0.12 * W, by - 0.12 * HH], [bx + 0.12 * W, by - 0.12 * HH], [bx + 0.14 * W, by + 0.16 * HH], [bx - 0.14 * W, by + 0.16 * HH]], col, 4 * u);
  p.arc(bx, by - 0.12 * HH, 0.12 * W, 0.06 * HH, 180, 360, 3 * u, mix(col, INK, 0.5));
  p.rot = null;
};

// ---------------- props ----------------
export type Prop = (p: Pen, x: number, y: number, o?: Record<string, any>) => void;
const R2 = (pts: P2[], x: number, y: number, s: number, rot: number): P2[] => rotPts(pts.map(([a, b]) => [x + a * s, y + b * s] as P2), rad(rot), x, y);

export const leque: Prop = (p, x, y, o = {}) => {
  const open = o.abre ?? 1, rot = o.rot ?? -62, len = 170 * (o.s ?? 1), span = 120 * open;
  const A = (d: number): P2 => [x + len * Math.cos(rad(rot + d)), y + len * Math.sin(rad(rot + d))];
  // folha plissada (gomos alternando luz/sombra) com borda em festões, varetas à mostra perto do rebite, faixa pintada
  const NP = 10, r0 = 0.36, B = (d: number, r: number): P2 => [x + len * r * Math.cos(rad(rot + d)), y + len * r * Math.sin(rad(rot + d))];
  const dd = (i: number) => -span / 2 + (span * i) / NP;
  const edge: P2[] = []; for (let i = 0; i <= NP * 4; i++) edge.push(B(-span / 2 + (span * i) / (NP * 4), 1 + 0.035 * Math.sin(Math.PI * ((i % 4) / 4))));
  const inner: P2[] = []; for (let i = NP * 2; i >= 0; i--) inner.push(B(-span / 2 + (span * i) / (NP * 2), r0));
  const leaf = [...edge, ...inner];
  for (let i = 1; i < NP; i++) p.stroke([[x, y], B(dd(i), r0 + 0.02)], 3.2, PAL.ouroEscuro);
  p.poly(leaf, PAL.lilas, 0);
  p.clip(leaf, () => {
    for (let i = 0; i < NP; i += 2) p.poly([[x, y], B(dd(i), 1.1), B(dd(i + 1), 1.1)], mix(PAL.lilas, INK, 0.14), 0);
    for (let i = 1; i < NP; i++) p.stroke([B(dd(i), r0), B(dd(i), 1.04)], 1.4, mix(PAL.lilas, INK, 0.4));
    const band: P2[] = []; for (let i = 0; i <= 30; i++) band.push(B(-span / 2 + (span * i) / 30, 0.8));
    p.stroke(band, 5, PAL.rosaMaria);
    for (let i = 0; i < NP; i++) p.ell(...B(dd(i + 0.5), 0.62), 3.2, 3.2, "#ffffff", 1.2);
  });
  p.poly(leaf, null, 5);
  for (const d of [-span / 2, span / 2]) p.band([[x, y], A(d)], PAL.ouro, 5, 2, "round");
  p.ell(x, y, 7, 7, PAL.ouroEscuro, 2); p.dot(x, y, 2.4, "#fff4d6");
};
export const brioche: Prop = (p, x, y, o = {}) => {
  const s = o.s ?? 1;
  const base = bl(x, y - 42 * s, 92 * s, 46 * s, { nTop: 2.4, nBot: 3.2, egg: 0.04 });
  p.shadedFill(base, PAL.brioche, mul(PAL.brioche, [0.8, 0.7, 0.62]), -2, 92 * s, 0.5);
  p.inkRing(base, 8 * s + 2, 1);
  p.clip(base, () => { for (const k of [-0.5, 0, 0.5]) p.stroke([[x + k * 70 * s, y - 80 * s], [x + k * 90 * s + 4, y - 4 * s]], 3.4 * s + 0.6, mix(PAL.brioche, INK, 0.38)); p.ell(x - 28 * s, y - 62 * s, 30 * s, 9 * s, PAL.briocheClara, 0); });
  const knob = bl(x, y - 98 * s, 30 * s, 24 * s);
  p.shadedFill(knob, PAL.brioche, mul(PAL.brioche, [0.8, 0.7, 0.62]), -2, 30 * s, 0.5);
  p.inkRing(knob, 7 * s + 1.5, 1);
};
export const colar: Prop = (p, x, y, o = {}) => {
  const s = o.s ?? 1, pts = curve([x - 120 * s, y], [x, y + 120 * s], [x + 120 * s, y], 16);
  p.stroke(pts, 8 * s, INK); p.stroke(pts, 3 * s, PAL.ouro);
  pts.forEach((q, i) => { if (i % 2 === 0) p.poly([[q[0], q[1] - 12 * s], [q[0] + 9 * s, q[1]], [q[0], q[1] + 12 * s], [q[0] - 9 * s, q[1]]], "#d8efff", 3.5 * s); });
  const m = pts[8];
  p.poly([[m[0], m[1] + 4 * s], [m[0] + 22 * s, m[1] + 26 * s], [m[0], m[1] + 70 * s], [m[0] - 22 * s, m[1] + 26 * s]], "#d8efff", 5 * s);
  p.stroke([[m[0], m[1] + 4 * s], [m[0], m[1] + 70 * s]], 2 * s); p.stroke([[m[0] - 22 * s, m[1] + 26 * s], [m[0] + 22 * s, m[1] + 26 * s]], 2 * s);
};
/** folha de panfleto 220 x 300 centrada em (x, y). tipo: "charge" (rainha coberta de joias, sem rosto), "frase" (letras enormes), "branco" */
export const panfleto: Prop = (p, x, y, o = {}) => {
  const s = o.s ?? 1, rot = o.rot ?? 0, w = 110, h = 150, tipo = o.tipo ?? "charge";
  const R = (pts: P2[]) => R2(pts, x, y, s, rot);
  p.poly(R([[-w, -h], [w - 28, -h], [w, -h + 28], [w, h], [-w, h]]), PAL.papel, 7 * s + 1);
  p.poly(R([[w - 28, -h], [w - 28, -h + 28], [w, -h + 28]]), mix(PAL.papel, INK, 0.2), 4 * s + 1);
  if (tipo === "charge") {
    const wig = R(bl(0, -22, 46, 52, { egg: 0.15 }).map(([a, b]) => [a, b] as P2).map(([a, b]) => [a, b]));
    p.poly(wig, PAL.peruca, 5 * s + 1);
    p.poly(R(ellp(0, 28, 32, 36)), PAL.branco, 5 * s + 1);
    p.stroke(R([[-14, 14], [-6, 14]]), 4 * s); p.stroke(R([[6, 14], [14, 14]]), 4 * s); p.stroke(R([[-9, 38], [9, 38]]), 4 * s);
    p.poly(R([[-60, 64], [60, 64], [88, 150], [-88, 150]]), PAL.rosaMaria, 5 * s + 1);
    for (let i = 0; i < 7; i++) { const t = i / 6, qx = -56 + 112 * t, qy = 70 + 30 * Math.sin(Math.PI * t); p.poly(R([[qx, qy - 9], [qx + 8, qy], [qx, qy + 9], [qx - 8, qy]]), "#d8efff", 3 * s); }
    p.stroke(R([[-90, -125], [-40, -125]]), 5 * s); p.stroke(R([[40, -125], [90, -125]]), 5 * s);
  } else if (tipo === "frase") {
    for (const [i, wd] of [[0, 170], [1, 140], [2, 180], [3, 110]] as const) p.stroke(R([[-wd / 2 - 4, -90 + i * 52], [wd / 2 - 4, -90 + i * 52]]), 24 * s, INK);
    p.stroke(R([[-90, 120], [90, 120]]), 5 * s);
  } else for (let i = 0; i < 5; i++) p.stroke(R([[-80, -70 + i * 38], [70 - (i % 2) * 24, -70 + i * 38]]), 4 * s, mix(PAL.papel, INK, 0.45));
};
export const pilha: Prop = (p, x, y, o = {}) => {
  const n = o.n ?? 6, s = o.s ?? 1;
  for (let i = 0; i < n; i++) p.poly(R2([[-90, -8], [90, -8], [90, 8], [-90, 8]].map(([a, b]) => [a + ((i * 37) % 11) - 5, b - i * 14] as P2), x, y, s, ((i * 53) % 7) - 3), i % 2 ? PAL.papel : "#efe0b6", 5 * s + 1);
};
export const prensa: Prop = (p, x, y, o = {}) => { // (x, y) = centro da base; k 0..1: alavanca puxada
  const s = o.s ?? 1, k = clamp(o.k ?? 0, 0, 1), W = PAL.madeira, D = PAL.madeiraEscura;
  const Q = (pts: P2[]) => pts.map(([a, b]) => [x + a * s, y + b * s] as P2);
  p.poly(Q([[-170, -50], [170, -50], [170, 0], [-170, 0]]), D, 8);
  for (const sx of [-1, 1]) p.poly(Q([[sx * 120 - 18, -50], [sx * 120 + 18, -50], [sx * 120 + 18, -400], [sx * 120 - 18, -400]]), W, 8);
  p.poly(Q([[-150, -400], [150, -400], [150, -350], [-150, -350]]), D, 8);
  const plat = 130 + 110 * k; // platina desce com a alavanca
  p.poly(Q([[-6, -350], [6, -350], [6, -plat - 60], [-6, -plat - 60]]), PAL.ferro, 6);
  p.poly(Q([[-90, -plat - 60], [90, -plat - 60], [90, -plat - 20], [-90, -plat - 20]]), PAL.ferro, 8);
  p.poly(Q([[-100, -92], [100, -92], [100, -50], [-100, -50]]), mix(W, "#ffffff", 0.15), 8);
  p.ell(x, y - 94 * s, 90 * s, 12 * s, PAL.papel, 5);
  const ang = rad(-18 + 150 * k), L = 190 * Math.cos(ang), lv = -360 + 14 * Math.sin(ang);
  p.band(Q([[-L, lv], [L * 0.5, lv + 4]]), PAL.ferro, 12 * s, 4, "round");
  p.dot(x - L * s, y + lv * s, 17 * s, PAL.madeiraEscura); p.ell(x - L * s, y + lv * s, 15 * s, 15 * s, PAL.madeiraEscura, 5);
  p.ell(x, y - 352 * s, 20 * s, 14 * s, PAL.ferro, 7);
};
export const pena: Prop = (p, x, y, o = {}) => { // (x, y) = ponta
  const s = o.s ?? 1, rot = o.rot ?? -58;
  const a = rad(rot), dx = Math.cos(a), dy = Math.sin(a);
  p.stroke([[x, y], [x + dx * 36 * s, y + dy * 36 * s]], 5 * s + 1);
  feather(p, x + dx * 30 * s, y + dy * 30 * s, rot, 200 * s, "#f4efe4", 0.18);
};
export const papel: Prop = (p, x, y, o = {}) => { // centro
  const s = o.s ?? 1, w = (o.w ?? 190) * s, h = (o.h ?? 250) * s, rot = o.rot ?? 0;
  const R = (pts: P2[]) => rotPts(pts.map(([a, b]) => [x + a, y + b] as P2), rad(rot), x, y);
  p.poly(R([[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]]), PAL.pergaminho, 7 * s + 1);
  if (o.texto) {
    const g = p.g; g.save(); g.translate(x, y); g.rotate(rad(rot)); g.fillStyle = INK; g.font = `italic ${Math.round(0.14 * h)}px Georgia, serif`; g.textAlign = "center";
    const lines = String(o.texto).split("\n"); lines.forEach((l, i) => g.fillText(l, 0, -h * 0.18 + i * h * 0.19, w * 0.9)); g.restore();
  } else for (let i = 0; i < 5; i++) p.stroke(R([[-w * 0.38, -h * 0.3 + i * h * 0.16], [w * 0.38 - (i % 2) * 0.2 * w, -h * 0.3 + i * h * 0.16]]), 3.4 * s + 0.6, mix(PAL.pergaminho, INK, 0.5));
};
export const celular: Prop = (p, x, y, o = {}) => { // (x, y) = centro da base
  const s = o.s ?? 1, w = 210 * s, h = 430 * s, t = o.t ?? 0;
  p.poly(rrectP(x - w, y - 2 * h, x + w, y, 40 * s), "#2d2a4a", 10 * s);
  p.poly(rrectP(x - w + 22 * s, y - 2 * h + 60 * s, x + w - 22 * s, y - 28 * s, 14 * s), "#eaf0ff", 0);
  p.poly(rrectP(x - 46 * s, y - 2 * h + 22 * s, x + 46 * s, y - 2 * h + 40 * s, 9 * s), INK, 0);
  const msgs: [number, number][] = [[0, 0.5], [1, 0.8], [0, 0.65], [1, 0.9], [0, 0.4]];
  msgs.forEach(([mine, wd], i) => {
    const show = clamp((t * 6 - i) * 2 + (o.t === undefined ? 5 : 0), 0, 1); if (show <= 0) return;
    const bw = (w - 60 * s) * wd * show, by = y - 2 * h + 100 * s + i * 130 * s, bx = mine ? x + w - 38 * s - bw : x - w + 38 * s;
    p.poly(rrectP(bx, by, bx + bw, by + 78 * s, 26 * s), mine ? "#7bd88f" : "#ffffff", 5 * s);
    p.stroke([[bx + 18 * s, by + 28 * s], [bx + bw - 18 * s, by + 28 * s]], 6 * s, mix("#7a7f99", "#ffffff", 0.2));
    p.stroke([[bx + 18 * s, by + 52 * s], [bx + bw * 0.6, by + 52 * s]], 6 * s, mix("#7a7f99", "#ffffff", 0.2));
  });
};
export const panela: Prop = (p, x, y, o = {}) => {
  const s = o.s ?? 1, rot = o.rot ?? 0, R = (pts: P2[]) => R2(pts, x, y, s, rot);
  p.poly(R([[-64, -48], [64, -48], [70, 34], [40, 56], [-40, 56], [-70, 34]]), "#6f7586", 8 * s + 1);
  p.poly(R(ellp(0, -48, 66, 14)), "#4a4e5e", 7 * s + 1);
  p.band(R([[64, -30], [118, -40]]), "#6f7586", 11 * s, 3.5, "round");
  p.stroke(R([[-52, -6], [52, -6]]), 3 * s + 0.6, "#8d93a6");
};
export const forcado: Prop = (p, x, y, o = {}) => { // (x, y) = mão
  const s = o.s ?? 1, rot = o.rot ?? -8, R = (pts: P2[]) => R2(pts, x, y, s, rot);
  p.band(R([[0, 110], [0, -230]]), PAL.madeira, 11 * s, 3.4, "round");
  p.stroke(R([[-34, -250], [34, -250]]), 10 * s, PAL.ferro);
  for (const dx of [-34, 0, 34]) { p.band(R([[dx, -240], [dx, -330]]), PAL.ferro, 8 * s, 3, "round"); }
  p.band(R([[-34, -250], [34, -250]]), PAL.ferro, 10 * s, 3.5, "butt");
};
export const tocha: Prop = (p, x, y, o = {}) => {
  const s = o.s ?? 1, rot = o.rot ?? -10, t = o.t ?? 0, R = (pts: P2[]) => R2(pts, x, y, s, rot);
  p.band(R([[0, 90], [0, -140]]), PAL.madeira, 12 * s, 3.4, "round");
  const f = 1 + 0.12 * Math.sin(t * 20);
  p.poly(R([[-28, -140], [-36, -190 * f], [-8, -170], [0, -250 * f], [14, -180], [34, -200 * f], [32, -140]]), "#ff9f2e", 6 * s + 1);
  p.poly(R([[-14, -142], [-8, -180 * f], [4, -162], [10, -176 * f], [18, -142]]), "#ffe27a", 3 * s);
};
export const moedas: Prop = (p, x, y, o = {}) => {
  const n = o.n ?? 5, s = o.s ?? 1;
  for (let i = 0; i < n; i++) p.poly(ellp(x + ((i * 13) % 5 - 2) * s, y - i * 13 * s, 34 * s, 11 * s), PAL.ouro, 5 * s + 1);
  for (let i = 0; i < n; i++) p.stroke([[x - 34 * s + ((i * 13) % 5 - 2) * s, y - i * 13 * s + 4 * s], [x + 34 * s + ((i * 13) % 5 - 2) * s, y - i * 13 * s + 4 * s]], 3 * s, PAL.ouroEscuro);
};
export const cartaz: Prop = (p, x, y, o = {}) => { // (x, y) = mão que segura a haste; placa acima
  const s = o.s ?? 1, rot = o.rot ?? 0, w = (o.w ?? 230) * s, h = (o.h ?? 150) * s;
  const R = (pts: P2[]) => rotPts(pts, rad(rot), x, y);
  p.band(R([[x, y + 100 * s], [x, y - 120 * s]]), PAL.madeira, 10 * s, 3.4, "round");
  p.poly(R([[x - w / 2, y - 120 * s - h], [x + w / 2, y - 120 * s - h], [x + w / 2, y - 120 * s], [x - w / 2, y - 120 * s]]), o.cor ?? "#f1e3b8", 7 * s + 1);
  const g = p.g; g.save(); g.translate(x, y - 120 * s - h / 2); g.rotate(rad(rot)); g.fillStyle = INK; g.textAlign = "center"; g.textBaseline = "middle";
  const lines = String(o.texto ?? "").split("\n"), fs = Math.min(h / (lines.length + 0.5), w / (Math.max(...lines.map((l) => l.length), 1) * 0.62));
  g.font = `900 ${Math.round(fs)}px "Arial Black", Impact, sans-serif`;
  lines.forEach((l, i) => g.fillText(l, 0, (i - (lines.length - 1) / 2) * fs * 1.05, w * 0.92)); g.restore();
};
export const balaoFome: Prop = (p, x, y, o = {}) => { // (x, y) = centro; rabicho para baixo-esquerda
  const s = o.s ?? 1, t = o.t ?? 0, j = 4 * Math.sin(t * 30);
  p.poly(R2([[-30, 70], [-80, 140], [-6, 90]], x, y, s, 0), "#ffffff", 8 * s + 1);
  p.ell(x, y, 140 * s, 90 * s, "#ffffff", 9 * s + 1);
  p.poly(R2([[-34, 74], [-6, 90], [-26, 86]], x, y, s, 0), "#ffffff", 0);
  const zig = (cx0: number, cy0: number, ww: number) => { const pts: P2[] = []; for (let i = 0; i < 9; i++) pts.push([cx0 - ww + (2 * ww * i) / 8 + j, cy0 + (i % 2 ? -14 : 14) * s]); p.stroke(pts, 7 * s + 1); };
  zig(x, y - 26 * s, 80 * s); zig(x, y + 12 * s, 96 * s); zig(x, y + 46 * s, 62 * s);
};
export const balaoPensamento: Prop = (p, x, y, o = {}) => {
  const s = o.s ?? 1;
  for (const [dx, dy, r] of [[-60, 150, 12], [-84, 190, 18], [-116, 236, 26]] as const) p.ell(x + dx * s, y + dy * s, r * s, r * s, "#ffffff", 6 * s + 1);
  const pts: P2[] = [];
  for (let i = 0; i < 36; i++) { const a = (i / 36) * Math.PI * 2, k = 1 + 0.09 * Math.cos(a * 7); pts.push([x + Math.cos(a) * 190 * s * k, y + Math.sin(a) * 125 * s * k]); }
  p.poly(pts, "#ffffff", 8 * s + 1);
};
export const cesta: Prop = (p, x, y, o = {}) => {
  const s = o.s ?? 1;
  for (const [dx, dy] of [[-40, -48], [34, -52], [0, -66]] as const) brioche(p, x + dx * s, y + dy * s - 6 * s, { s: 0.42 * s });
  p.poly([[x - 90 * s, y - 40 * s], [x + 90 * s, y - 40 * s], [x + 70 * s, y + 36 * s], [x - 70 * s, y + 36 * s]], "#b98a4f", 7 * s + 1);
  for (const f of [-0.5, 0, 0.5]) p.stroke([[x + f * 150 * s, y - 36 * s], [x + f * 120 * s, y + 32 * s]], 3 * s + 0.5, PAL.madeiraEscura);
};
export const papelAssinatura: Prop = (p, x, y, o = {}) => { // folha com assinatura sendo forjada; t 0..1 traça a assinatura
  const s = o.s ?? 1, t = clamp(o.t ?? 1, 0, 1);
  papel(p, x, y, { s, w: 260, h: 190 });
  for (let i = 0; i < 3; i++) p.stroke([[x - 100 * s, y - 50 * s + i * 22 * s], [x + 90 * s - i * 28 * s, y - 50 * s + i * 22 * s]], 3 * s + 0.5, mix(PAL.pergaminho, INK, 0.5));
  const sig: P2[] = [];
  for (let i = 0; i <= 40; i++) { const q = i / 40; sig.push([x - 90 * s + q * 170 * s, y + 46 * s + Math.sin(q * 18) * 14 * s * (1 - q * 0.4)]); }
  p.stroke(sig.slice(0, Math.max(2, Math.round(41 * t))), 4.5 * s, PAL.tintaAzul);
};
export const bolsaDinheiro: Prop = (p, x, y, o = {}) => {
  const s = o.s ?? 1;
  p.poly(bl(x, y - 44 * s, 52 * s, 48 * s, { egg: 0.3, nTop: 2, nBot: 2.6 }), "#a47b45", 7 * s + 1);
  p.poly([[x - 26 * s, y - 88 * s], [x + 26 * s, y - 88 * s], [x + 36 * s, y - 112 * s], [x - 36 * s, y - 112 * s]], "#a47b45", 6 * s + 1);
  p.stroke([[x - 24 * s, y - 88 * s], [x + 24 * s, y - 88 * s]], 5 * s, PAL.vinho);
  const g = p.g; g.save(); g.fillStyle = INK; g.font = `900 ${Math.round(40 * s)}px "Arial Black", sans-serif`; g.textAlign = "center"; g.fillText("$", x, y - 28 * s); g.restore();
};
export const guilhotinaCesto: Prop = (_p, _x, _y) => { /* reservado: a guilhotina é cenário */ };

const rrectP = (x0: number, y0: number, x1: number, y1: number, r: number): P2[] => {
  const pts: P2[] = [];
  for (const [cx, cy, a] of [[x1 - r, y0 + r, -90], [x1 - r, y1 - r, 0], [x0 + r, y1 - r, 90], [x0 + r, y0 + r, 180]] as const)
    for (let i = 0; i <= 6; i++) pts.push([cx + r * Math.cos(rad(a + (90 * i) / 6)), cy + r * Math.sin(rad(a + (90 * i) / 6))]);
  return pts;
};

export const PROPS: Record<string, Prop> = {
  leque, brioche, coroa, colar, panfleto, pilha, prensa, pena, papel, celular, panela, forcado, tocha, moedas, cartaz, balaoFome,
  balaoPensamento, cesta, papelAssinatura, bolsaDinheiro,
};

// ---------------- desenhar ----------------
const scratch = (() => { let c: HTMLCanvasElement | null = null; return () => (c ??= (() => { const e = document.createElement("canvas"); e.width = 600; e.height = 1000; return e; })()); })();
const resolve = (e: ExprName | undefined): { expr: Expr; blink: number; headTilt: number } => {
  if (!e) return { expr: "neutral", blink: 0, headTilt: 0 };
  const r = (EXPR as Record<string, { expr: Expr; blink?: number; headTilt?: number }>)[e];
  return r ? { expr: r.expr, blink: r.blink ?? 0, headTilt: r.headTilt ?? 0 } : { expr: e as Expr, blink: 0, headTilt: 0 };
};
/** medidas da cabeça no espaço de desenho 600 x 1000 (mesmas do toon.ts BUILD/headBlob): queixo (y), altura da cabeça (HH) e largura (W).
 *  Usado pelo torso 3D (rig3d.ts / palco.cabeca) para recortar só a cabeça do card e ancorá-la no pescoço do corpo 3D. */
const BUILD_CAB = { adult: { a: 118, torso: 1.1, legs: 1.4 }, stout: { a: 118, torso: 1.15, legs: 1.32 }, kid: { a: 112, torso: 0.85, legs: 1.0 } } as const;
export const cabecaMedidas = (papel: Papel, seed?: number) => {
  const bd = BUILD_CAB[papel.outfit.build ?? "adult"], H = headBlob(seed ?? papel.seed, bd.a, 0), HH = 2 * H.b, k = papel.escala ?? 1, af = papel.afinar ?? 1;
  const chin = SOLE - (bd.torso + bd.legs) * HH;                                   // y do queixo antes de afinar/escalar
  return { chinY: SOLE + (chin - SOLE) * k, HH: HH * k, W: 2 * H.a * k * af, cx: 300 };
};
const specOf = (s: PropSpec): [Prop, Record<string, any>] => (typeof s === "string" ? [PROPS[s], {}] : [PROPS[s[0]], s[1]]);

/** desenha o personagem no espaço 600 x 1000 (sola em y = 975, x = 300). Chame dentro do draw(p) do cast.ts. */
export const desenhar = (p: Pen, papel: Papel, pose: Pose = {}) => {
  const g = p.g, o = papel.outfit, d = papel.deco, vista = pose.vista ?? "frente", light = pose.light ?? DEF_LIGHT, seed = pose.seed ?? papel.seed;
  const ex = resolve(pose.expr), side = vista === "lado";
  const blink = Math.max(Number(pose.blink === true ? 1 : pose.blink || 0), ex.blink);
  const u = bodyU(o), cfg = (over: Cfg["over"]): Cfg => ({ skin: o.skin ?? BRANCO, jacket: o.jacket, armCol: mix(o.jacket, INK, 0.5), farCol: mix(o.jacket, INK, 0.68),
    armW: 5.2 * u, handR: 5.5 * u, side, over, HH: 2 * headBlob(seed, o.build === "kid" ? 112 : 118, pose.facing ?? 0).b, prop: { E: undefined, D: undefined } });
  const walkMode = pose.mode ?? "stand";
  const stomp = pose.stomp ?? (pose.corre ? 1.9 : walkMode === "stroll" ? 0.55 : 1);
  const run = (ep: EPen) => {
    if (side) {
      const so: SideOpts = { phase: pose.phase ?? 0, expr: ex.expr, mode: walkMode === "stand" ? "stand" : "march", blink, stomp, stride: pose.stride ?? (pose.corre ? 1.5 : walkMode === "stroll" ? 0.875 : 1), light, seed };
      bodySide(ep, o, so);
    } else {
      const fo: FrontOpts = { phase: pose.phase ?? 0, expr: ex.expr, mode: walkMode, look: pose.look ?? 0, blink, lift: pose.lift ?? (pose.corre ? 90 : 60), tilt: pose.tilt ?? 0,
        headTilt: (pose.headTilt ?? 0) + ex.headTilt, light, facing: pose.facing ?? 0, seed,
        exprFrom: pose.exprDe ? resolve(pose.exprDe).expr : undefined, exprK: pose.exprDe ? pose.exprK : undefined };
      bodyFront(ep, o, fo);
    }
  };
  const over = { E: pose.E ?? d.maos?.[0], D: pose.D ?? d.maos?.[1] };
  g.save();
  if (papel.afinar || papel.escala) { const k = papel.escala ?? 1; g.translate(300, SOLE); g.scale((papel.afinar ?? 1) * k, k); g.translate(-300, -SOLE); }
  // pré-camada (capa atrás do corpo): passada seca só para medir
  if (d.capa) {
    const dry = scratch().getContext("2d")!; dry.setTransform(1, 0, 0, 1, 0, 0); dry.clearRect(0, 0, 600, 1000);
    const dp = new EPen(dry, cfg(over)); dp.ol = p.ol; run(dp);
    const gg = geoOf(dp); if (gg) capaFundo(new EPen(g, cfg(over)), gg, d.capa, light);
  }
  const ep = new EPen(g, cfg(over)); ep.ol = p.ol;
  run(ep);
  const G = geoOf(ep);
  if (G) {
    if (vista === "costas") { // repinta o torso sem botões e a cabeça sem rosto
      for (const op of ep.ops) {
        if (op.pts === ep.head!.pts) continue;
        ep.rot = op.rot;
        if (op.k === "g") Pen.prototype.gradFill.call(ep, op.pts, op.base, op.shadow, op.light, op.flat);
        else Pen.prototype.inkRing.call(ep, op.pts, op.w0, op.thick, op.kk, op.col);
      }
    }
    if (d.estomaque && vista === "frente") estomaque(ep, G, d.estomaque, light);
    if (d.colete) colete(ep, G, d.colete, vista, light);
    if (d.peito) peito(ep, G, d.peito, vista, light);
    if (d.corpete) corpete(ep, G, d.corpete, vista);
    if (d.fichu) fichu(ep, G, d.fichu, vista, light);
    if (d.pescoco) pescoco(ep, G, d.pescoco, vista, light);
    if (d.avental && !d.saia) avental(ep, G, d.avental, vista, light);
    if (d.casaca) casaca(ep, G, d.casaca, vista, light);
    if (d.sacola) sacola(ep, G, d.sacola, vista, light);
    if (d.saia) (d.saia.corte === "francesa" ? saiaFrancesa : saia)(ep, G, d.saia, vista, light, pose.phase ?? 0);
    if (d.avental && d.saia) avental(ep, G, d.avental, vista, light); // avental de saia vai por cima da saia
    if (d.estomaque?.renda && vista === "frente") bico(ep, G, d.estomaque);
    if (d.capa) capaFrente(ep, G, d.capa, vista, light);
    if (pose.colar && vista === "frente") colarBody(ep, G);
    // braços da pose (por cima), com punho e objeto
    for (const l of ep.late) {
      ep.rot = l.rot;
      const lo = G.HH * 0.5, S = l.S, H = alcancar(S, l.H, lo, lo), el = cotovelo(S, H, lo, lo, l.slot === "D" ? 1 : -1); // mão presa ao alcance: o objeto segue a mão (braco.ts)
      const forte = !!pose.forte, mao = pose.mao?.[l.slot] ?? "ponto", ang = Math.atan2(H[1] - el[1], H[0] - el[0]);
      if (forte) {
        // braço grosso, manga clara (contraste com o corpo e com o fundo) e ombro redondo
        const sleeve = mix(o.jacket, "#ffffff", 0.18);
        ep.line(curve(S, el, H), sleeve, 8.8 * G.u, true);
        ep.dot(S[0], S[1], 4.6 * G.u, sleeve);
      } else {
        ep.stroke(curve(S, el, H), 5.2 * G.u, l.fill);
        if (d.engajantes) {
          // manga até o cotovelo na cor do vestido + engageantes: dois babados de renda que abrem para o punho
          const arm = curve(S, el, H, 10), up = arm.slice(0, 6);
          ep.line(up, o.jacket, 6.4 * G.u, true);
          const fa = Math.atan2(arm[7][1] - arm[5][1], arm[7][0] - arm[5][0]), c = Math.cos(fa), s = Math.sin(fa), u = G.u;
          for (const [off, len, wd] of [[0, 14, 11], [6, 11, 8]] as [number, number, number][]) {
            // sino de renda: laterais curvas e borda com 3 festões redondos
            const bx = el[0] + c * off * u, by = el[1] + s * off * u, F: P2[] = [];
            for (let j = 0; j <= 18; j++) { const f = j / 18 - 0.5, sc = 0.92 + 0.14 * Math.sin(Math.PI * ((j % 6) / 6)); F.push([bx + c * len * u * sc - s * f * 2 * wd * u, by + s * len * u * sc + c * f * 2 * wd * u]); }
            const Lc = curve([bx + s * 3 * u, by - c * 3 * u], [bx + c * 0.5 * len * u + s * 0.6 * wd * u, by + s * 0.5 * len * u - c * 0.6 * wd * u], F[18], 6);
            const Rc = curve(F[0], [bx + c * 0.5 * len * u - s * 0.6 * wd * u, by + s * 0.5 * len * u + c * 0.6 * wd * u], [bx - s * 3 * u, by + c * 3 * u], 6);
            ep.poly([...Lc, ...F.slice().reverse().slice(1, -1), ...Rc], d.engajantes, 1.5 * u);
          }
        }
      }
      if (d.punhos) ep.ell(H[0] - Math.cos(ang) * 6 * G.u, H[1] - Math.sin(ang) * 6 * G.u, 7.5 * G.u, 7.5 * G.u, d.punhos, 2.2 * G.u);
      if (mao === "ponto") Pen.prototype.dot.call(ep, H[0], H[1], (forte ? 7.5 : 5.5) * G.u, INK);
      else {
        const u = G.u, c = Math.cos(ang), s = Math.sin(ang);
        // punho branco (pele branca) com contorno
        const fx = H[0] + c * 5 * u, fy = H[1] + s * 5 * u;
        if (mao === "dedo") {
          const tip: P2 = [fx + c * 40 * u, fy + s * 40 * u];
          ep.line([[fx, fy], tip], BRANCO, 6.4 * u); // indicador esticado
                    ep.line([[fx + s * 9 * u, fy - c * 9 * u], [fx + s * 12 * u + c * 12 * u, fy - c * 12 * u + s * 12 * u]], BRANCO, 4.2 * u); // polegar
        }
        ep.ell(fx, fy, 11.5 * u, 10 * u, BRANCO, 2.4 * u, 0, 360, ang * 180 / Math.PI);
        ep.stroke([[fx + c * 4 * u + s * 6 * u, fy + s * 4 * u - c * 6 * u], [fx + c * 4 * u - s * 6 * u, fy + s * 4 * u + c * 6 * u]], 1.4 * u, INK); // dobra dos dedos
      }
      const sp = pose.segura?.[l.slot];
      if (sp) { const [fn, opt] = specOf(sp); fn(ep, H[0], H[1], opt); }
    }
    ep.rot = null;
    if (vista === "costas") { // cobre o rosto: cabeça inteira de novo
      ep.rot = G.headRot;
      ep.shadedFill(G.pts, o.skin ?? BRANCO, BRANCO_SOMBRA, light, G.a);
      ep.inkRing(G.pts, 5 * G.u, thickAngle(light));
      ep.rot = null;
    }
    if (d.chapeu) chapeu(ep, G, d.chapeu, side, light, { coroa: pose.coroa, costas: vista === "costas" });
    else if (pose.coroa) { ep.rot = G.headRot; coroa(ep, G.cx, G.cy - G.b + 6 * G.u, { s: 0.7 }); ep.rot = null; }
  }
  g.restore();
};

const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
export type Figurante = { papel: Papel; seed: number; fase: number; dx: number; dz: number; expr: ExprName; segura?: { E?: PropSpec; D?: PropSpec }; E?: Arm; D?: Arm; escala: number };

// ---------------- poses prontas (gestos) ----------------
/** poses-chave: `{ ...POSES.leque, expr: "desdem" }`. Mãos em alturas de cabeça a partir do ombro. */
export const POSES = {
  parado: {} as Pose,
  /** rainha com leque aberto na mão direita da tela */
  leque: { D: [0.62, -0.05], E: [-0.5, 0.6], segura: { D: ["leque", { abre: 1 }] } } as Pose,
  lequeFechado: { D: [0.55, 0.0], E: [-0.5, 0.6], segura: { D: ["leque", { abre: 0.12, rot: -80 }] } } as Pose,
  /** mãos no vestido */
  vestido: { D: [0.62, 0.62], E: [-0.62, 0.62] } as Pose,
  /** panfleteiro: estala a prensa (use PROPS.prensa ao lado; k 0..1 puxa) */
  puxaAlavanca: { D: [0.55, -0.15], E: [0.2, -0.2] } as Pose,
  /** corre com pilha de folhas nos dois braços */
  pilha: { D: [0.35, 0.15], E: [-0.15, 0.2], segura: { D: ["pilha", { n: 8, s: 0.85 }] } } as Pose,
  /** conta dinheiro: moedas numa mão, a outra conta */
  contaDinheiro: { D: [0.3, 0.45], E: [-0.05, 0.38], segura: { D: ["moedas", { n: 6, s: 0.9 }] } } as Pose,
  /** mão aberta pedindo dinheiro / apontando */
  aponta: { D: [0.97, -0.1], forte: true, mao: { D: "dedo" }, tilt: 7, facing: 1 } as Pose,
  apontaD: { D: [0.97, -0.1], forte: true, mao: { D: "dedo" }, tilt: 7, facing: 1 } as Pose,
  apontaE: { E: [-0.97, -0.1], forte: true, mao: { E: "dedo" }, tilt: -7, facing: -1 } as Pose,
  /** punho erguido (vaia): braço dobrado acima da cabeça. Troque D por E para o outro lado */
  vaia: { D: [0.42, -0.98], forte: true, mao: { D: "punho" }, tilt: 3, facing: 1 } as Pose,
  /** dedo em riste (acusa): braço dobrado, antebraço quase na vertical, indicador para cima */
  acusa: { D: [0.74, -0.8], forte: true, mao: { D: "dedo" }, tilt: 4, facing: 1 } as Pose,
  /** escreve: pena na mão direita (papel na mesa, desenhado à parte) */
  escreve: { D: [0.35, 0.5], E: [-0.3, 0.55], segura: { D: ["pena", { rot: -52 }] } } as Pose,
  /** segura papel/panfleto */
  segurePapel: { D: [0.3, 0.4], E: [-0.25, 0.42], segura: { D: ["panfleto", { s: 0.7, tipo: "charge" }] } } as Pose,
  maosCima: { D: [0.55, -0.85], E: [-0.55, -0.85] } as Pose,
} as const;

// ---------------- gestos de apontar / acusar legíveis em 540x960 ----------------
/**
 * Aponta com o braço inteiro esticado. `ang` em graus: 0 = direita da tela, 90 = para cima, 180 = esquerda (-90 = baixo).
 * Escolhe o braço do lado do alvo, inclina o tronco 6-10 graus e vira a cabeça para o alvo. `reach` 0..1 (esticada) anima o gesto.
 * Uso: `desenhar(p, povo(2), { ...apontar(160), expr: "serio" })`.
 */
export const apontar = (ang: number, o: { reach?: number; dedo?: boolean; tilt?: number } = {}): Pose => {
  const a = rad(ang), c = Math.cos(a), r = clamp(o.reach ?? 1, 0, 1), L = 0.97 * r;
  const slot: "E" | "D" = c >= 0 ? "D" : "E", s = c >= 0 ? 1 : -1;
  const h: Arm = [Math.cos(a) * L, -Math.sin(a) * L + (1 - r) * 0.45];
  return { [slot]: h, forte: true, mao: { [slot]: o.dedo === false ? "punho" : "dedo" }, tilt: (o.tilt ?? 8) * s * Math.min(1, Math.abs(c) * 1.5 + 0.35) * r, facing: Math.abs(c) < 0.15 ? 0 : (s as 1 | -1) } as Pose;
};
/** vaia: punho erguido (lado `lado`: 1 = braço D da tela, -1 = E). `k` 0..1 sobe/desce o punho */
export const vaiar = (lado: 1 | -1 = 1, k = 1): Pose => {
  const slot = lado > 0 ? "D" : "E", h: Arm = [lado * (0.5 - 0.1 * k), 0.2 - 1.18 * k];
  return { [slot]: h, forte: true, mao: { [slot]: "punho" }, tilt: 3 * lado, facing: lado } as Pose;
};
/** acusa: dedo em riste, braço dobrado (cotovelo para fora), em direção ao alvo (graus, como em apontar) */
export const acusar = (ang = 70, lado: 1 | -1 = 1): Pose => {
  const a = rad(ang), slot = lado > 0 ? "D" : "E", h: Arm = [lado * (0.62 + 0.12 * Math.abs(Math.cos(a))), -0.45 - 0.4 * Math.sin(a)];
  return { [slot]: h, forte: true, mao: { [slot]: "dedo" }, tilt: 4 * lado, facing: lado } as Pose;
};
/**
 * 'multidao_aponta': pose barata para dezenas de figurantes; só `i` e `seed` variam (fase e ângulo, determinístico).
 * `alvo` = ângulo médio em graus (ex.: 0 = direita, 180 = esquerda, 60 = cima-direita); variação +-12 graus; `fase` anima o balanço do braço.
 */
export const multidaoAponta = (i: number, seed = 5, alvo = 0, t = 0): Pose => {
  const j = (hh(i, seed) - 0.5) * 24, ph = hh(i, seed + 1) * Math.PI * 2, osc = 4 * Math.sin(t * Math.PI * 2 + ph);
  const base = apontar(alvo + j + osc);
  return { ...base, expr: (["serio", "surpresa", "desdem", "serio"] as ExprName[])[Math.floor(hh(i, seed + 2) * 4)] };
};
(POSES as Record<string, unknown>).multidao_aponta = multidaoAponta;
