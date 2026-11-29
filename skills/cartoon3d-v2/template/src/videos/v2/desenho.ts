// cartoon3d-v2 / desenho: redesenha o personagem INTEIRO em 2D (Canvas2D), a cada quadro, a partir das juntas 3D (esqueleto.ts).
// Corpo, braços, pernas, roupa, cabeça, chapéu e rosto são desenhados para a pose daquele quadro. A roupa é "enrolada" num cilindro invisível:
// botões, listras e bolsos deslizam para o lado e comprimem na borda ao girar. Luz da cena (luz) define o lado claro/escuro, brilho de borda e dobras.
import { juntas, M, type Pose, type V3 } from "./esqueleto";
import type { Face } from "./expressao";

export const INK = "#241726";
export type Roupa = { casaca: string; casacaSombra: string; calca: string; sapato: string; cinto: string; chapeu?: "tricornio" | "nenhum"; listras?: boolean; pele: string; peleSombra: string };
export const ROUSSEAU: Roupa = { casaca: "#3b4a8f", casacaSombra: "#26305f", calca: "#cdb98e", sapato: "#4a3426", cinto: "#d9a62a", chapeu: "tricornio", listras: false, pele: "#ffffff", peleSombra: "#d9deef" };
export type View = { yaw: number; px: number; ox: number; oy: number; luz: [number, number]; pop?: number };   // luz = direção NA TELA de onde vem a luz (x direita, y cima)

const proj = (p: V3, v: View): [number, number, number] => {
  const c = Math.cos(v.yaw), s = Math.sin(v.yaw), x = p[0] * c + p[2] * s, z = -p[0] * s + p[2] * c;
  return [v.ox + x * v.px, v.oy - p[1] * v.px, z];
};
const mixc = (a: string, b: string, k: number) => { const A = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16)), B = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16)); return `rgb(${A.map((x, i) => Math.round(x + (B[i] - x) * k)).join(",")})`; };

type Ctx = CanvasRenderingContext2D;
const traco = (g: Ctx, pts: [number, number][], w: number, cor: string) => { g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (const p of pts.slice(1)) g.lineTo(p[0], p[1]); g.strokeStyle = cor; g.lineWidth = w; g.lineCap = "round"; g.lineJoin = "round"; g.stroke(); };
const ponto = (g: Ctx, x: number, y: number, r: number, cor = INK) => { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fillStyle = cor; g.fill(); };

export const desenhar = (g: Ctx, p: Pose, face: Face, roupa: Roupa, v: View) => {
  const J = juntas(p), P = (q: V3) => proj(q, v), u = v.px, W = 0.045 * u;
  const at = (q: V3) => { const r = P(q); return [r[0], r[1]] as [number, number]; };
  const psi = v.yaw, cb = Math.cos(psi), sb = Math.sin(psi);
  // sombra de contato no chão (luz da cena)
  g.save(); g.fillStyle = "rgba(60,50,80,0.28)"; g.beginPath(); g.ellipse(v.ox - v.luz[0] * 0.12 * u, v.oy + 0.01 * u, 0.36 * u, 0.09 * u, 0, 0, Math.PI * 2); g.fill(); g.restore();

  // ordem por profundidade: a perna/braço mais longe da câmera primeiro
  const zL = P(J.hipL)[2], zR = P(J.hipR)[2];
  const perna = (hip: V3, kn: V3, an: V3, to: V3) => { traco(g, [at(hip), at(kn), at(an)], W * 1.25, INK); traco(g, [at(hip), at(kn), at(an)], W * 0.62, roupa.calca); const t = at(to), a = at(an); g.beginPath(); g.ellipse((t[0] + a[0]) / 2, (t[1] + a[1]) / 2 + 0.012 * u, Math.hypot(t[0] - a[0], t[1] - a[1]) / 2 + 0.03 * u, 0.034 * u, Math.atan2(t[1] - a[1], t[0] - a[0]), 0, Math.PI * 2); g.fillStyle = roupa.sapato; g.fill(); g.lineWidth = 0.012 * u; g.strokeStyle = INK; g.stroke(); };
  const pernas = [[zL, J.hipL, J.knL, J.anL, J.toL], [zR, J.hipR, J.knR, J.anR, J.toR]].sort((a, b) => (a[0] as number) - (b[0] as number));
  for (const [, h, k, a, t] of pernas) perna(h as V3, k as V3, a as V3, t as V3);

  const braco = (sh: V3, el: V3, ha: V3) => { traco(g, [at(sh), at(el), at(ha)], W * 1.45, INK); traco(g, [at(sh), at(el), at(ha)], W * 0.95, roupa.casaca); ponto(g, ...at(ha), 0.04 * u); };
  const bracos = [[P(J.shL)[2], J.shL, J.elL, J.haL], [P(J.shR)[2], J.shR, J.elR, J.haR]].sort((a, b) => (a[0] as number) - (b[0] as number));
  const zT = P(J.chest)[2];
  for (const [z, s, e, h] of bracos) if ((z as number) < zT) braco(s as V3, e as V3, h as V3);

  // tronco: cilindro elíptico ao longo da espinha (bacia -> pescoço); largura = silhueta da elipse girada
  const a0 = 0.17, b0 = 0.115, wS = Math.sqrt((a0 * cb) ** 2 + (b0 * sb) ** 2) * u;
  const bi = at(J.pelvis), ne = at(J.neck), dx = ne[0] - bi[0], dy = ne[1] - bi[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
  const perfil = (t: number) => wS * (0.78 + 0.34 * Math.sin(Math.PI * Math.min(1, t * 0.9 + 0.1)));   // quadril mais estreito, peito cheio
  const lado = (s: 1 | -1) => Array.from({ length: 9 }, (_, i) => { const t = i / 8, w = perfil(t); return [bi[0] + dx * t + nx * w * s, bi[1] + dy * t + ny * w * s] as [number, number]; });
  const caminho = (off = 0) => { g.beginPath(); const A = lado(1), B = lado(-1).reverse(); g.moveTo(A[0][0] + off, A[0][1]); for (const q of A) g.lineTo(q[0] + off, q[1]); for (const q of B) g.lineTo(q[0] + off, q[1]); g.closePath(); };
  g.save(); caminho(); g.fillStyle = roupa.casaca; g.fill();
  g.save(); caminho(); g.clip();                                           // sombra de 2 tons: o lado oposto à luz
  g.beginPath(); g.rect(bi[0] - 3 * u, ne[1] - u, 6 * u, 3 * u); const off = v.luz[0] * wS * 0.55; caminho(off); g.fillStyle = roupa.casacaSombra; g.fill("evenodd");
  // roupa enrolada no cilindro: ângulo φ da superfície em relação à frente; x_tela = R·sen(φ+ψ), visível se cos(φ+ψ) > 0
  const R = wS / u * 0.92, sup = (phi: number, t: number) => { const c = Math.cos(phi + psi), x = R * Math.sin(phi + psi) * u; return { vis: c > 0.1, c, x: bi[0] + dx * t + nx * x, y: bi[1] + dy * t + ny * x }; };
  for (const [phi, t] of [[0, 0.62], [0, 0.45], [0, 0.28]] as [number, number][]) { const s = sup(phi, t); if (s.vis) { g.save(); g.translate(s.x, s.y); g.scale(Math.max(0.25, s.c), 1); ponto(g, 0, 0, 0.016 * u, roupa.cinto); g.restore(); } }
  if (roupa.listras) for (const phi of [-0.9, -0.45, 0, 0.45, 0.9]) { const a = sup(phi, 0.05), b = sup(phi, 0.95); if (a.vis && b.vis) traco(g, [[a.x, a.y], [b.x, b.y]], 0.012 * u * a.c, "rgba(255,255,255,0.7)"); }
  for (const phi of [-0.75, 0.75]) { const s = sup(phi, 0.34); if (s.vis) { g.save(); g.translate(s.x, s.y); g.scale(Math.max(0.2, s.c), 1); g.strokeStyle = "rgba(20,14,40,0.55)"; g.lineWidth = 0.009 * u; g.strokeRect(-0.03 * u, -0.02 * u, 0.06 * u, 0.04 * u); g.restore(); } }   // bolsos
  const cs = sup(0, 0.06); g.beginPath(); g.ellipse(bi[0] + dx * 0.06, bi[1] + dy * 0.06, wS * 1.02, 0.02 * u, Math.atan2(dy, dx) + Math.PI / 2 - Math.PI / 2, 0, Math.PI * 2); g.fillStyle = roupa.cinto; g.globalAlpha = 0.9; g.fill(); g.globalAlpha = 1; void cs;
  g.restore();
  caminho(); g.lineWidth = 0.014 * u; g.strokeStyle = INK; g.lineJoin = "round"; g.stroke();
  g.restore();
  // brilho fino na borda iluminada
  g.save(); g.strokeStyle = "rgba(255,255,255,0.35)"; g.lineWidth = 0.008 * u; const ls = v.luz[0] >= 0 ? 1 : -1; const Bd = lado(ls as 1 | -1); g.beginPath(); g.moveTo(Bd[2][0] - ls * 0.012 * u, Bd[2][1]); for (const q of Bd.slice(3, 7)) g.lineTo(q[0] - ls * 0.012 * u, q[1]); g.stroke(); g.restore();

  for (const [z, s, e, h] of bracos) if ((z as number) >= zT) braco(s as V3, e as V3, h as V3);

  // pescoço + cabeça (feijão): círculo achatado, rosto BRANCO com sombra de 1 lado (segue a luz) e brilho de borda
  const hc = at(J.head), r = M.head * u * 1.0 * (1 + 0.04 * (v.pop ?? 0)), tilt = J.headTilt + (ne[0] - bi[0]) * 0, hy = hc[1];
  traco(g, [ne, [ne[0], ne[1] - 0.04 * u]], W * 0.9, INK);
  g.save(); g.translate(hc[0], hy); g.rotate(tilt);
  const cabeca = (dx2 = 0, dy2 = 0, k = 1, novo = true) => { if (novo) g.beginPath(); g.ellipse(dx2, dy2, r * 0.95 * k, r * 1.0 * k, 0, 0, Math.PI * 2); if (!novo) g.closePath(); };
  cabeca(); g.fillStyle = roupa.pele; g.fill();
  g.save(); cabeca(); g.clip(); g.beginPath(); g.ellipse(0, 0, r * 1.5, r * 1.5, 0, 0, Math.PI * 2); g.moveTo(r * 1.5, 0); cabeca(v.luz[0] * r * 0.22, -v.luz[1] * r * 0.2, 1.0, false); g.fillStyle = roupa.peleSombra; g.fill("evenodd"); g.restore();
  g.save(); cabeca(); g.clip(); g.strokeStyle = "rgba(255,255,255,0.9)"; g.lineWidth = 0.012 * u; g.beginPath(); g.arc(0, 0, r * 0.9, Math.atan2(-v.luz[1], v.luz[0]) - 0.5, Math.atan2(-v.luz[1], v.luz[0]) + 0.5); g.stroke(); g.restore();
  cabeca(); g.lineWidth = 0.02 * u; g.strokeStyle = INK; g.stroke();
  // rosto: traços em posições da superfície (φ); giram com a cabeça (ψ + olhar), comprimem na borda, somem atrás
  const ph = psi + J.look, feat = (phi: number) => { const c = Math.cos(phi + ph); return { vis: c > 0.12, c, x: r * 0.84 * Math.sin(phi + ph) }; };
  for (const sd of [-1, 1] as const) {
    const f = feat(sd * 0.42); if (!f.vis) continue;
    const ey = -r * 0.04, ew = r * 0.115 * f.c, eh = r * 0.17 * Math.max(0.05, face.eye);
    g.beginPath(); g.ellipse(f.x, ey, Math.max(ew, r * 0.03), eh, 0, 0, Math.PI * 2); g.fillStyle = INK; g.fill();
    if (face.eye > 0.5) ponto(g, f.x + r * 0.03 * f.c, ey - eh * 0.35, r * 0.028, "#ffffff");
    const by = -r * 0.36 - r * 0.2 * face.browY, bw = r * 0.2 * Math.max(0.3, f.c), dB = face.browAng * r * 0.1;   // browAng > 0: ponta de dentro sobe (preocupado); < 0: desce (bravo)
    traco(g, [[f.x - sd * bw, by - dB], [f.x + sd * bw, by + dB]], 0.016 * u, INK);
  }
  const fm = feat(0);
  if (fm.vis) {
    const mw = r * 0.26 * face.mouthW * 2 * fm.c, my = r * 0.42, cv = face.mouthCurve * r * 0.16, ab = face.mouthOpen * r * 0.3, mx = fm.x;
    g.beginPath(); g.moveTo(mx - mw / 2, my - cv * 0.2); g.quadraticCurveTo(mx, my + cv * 1.4 - cv * 0.2, mx + mw / 2, my - cv * 0.2);
    if (ab > 0.01 * u) { g.quadraticCurveTo(mx, my + cv * 1.4 + ab * 2, mx - mw / 2, my - cv * 0.2); g.closePath(); g.fillStyle = "#3a1626"; g.fill(); }
    g.lineWidth = 0.014 * u; g.strokeStyle = INK; g.lineJoin = "round"; g.stroke();
  }
  // chapéu: redesenhado a cada quadro conforme a inclinação da cabeça e o giro (tricórnio)
  if (roupa.chapeu === "tricornio") {
    const tw = 1.18 * r * (0.55 + 0.45 * Math.abs(Math.cos(ph))), sh = Math.sin(ph) * r * 0.25;
    g.beginPath(); g.moveTo(-tw + sh, -r * 0.62); g.quadraticCurveTo(0 + sh, -r * 1.38, tw + sh, -r * 0.62); g.quadraticCurveTo(0 + sh, -r * 0.5, -tw + sh, -r * 0.62); g.closePath();
    g.fillStyle = "#2a1f3a"; g.fill(); g.lineWidth = 0.016 * u; g.strokeStyle = INK; g.stroke();
    g.beginPath(); g.moveTo(-tw + sh, -r * 0.62); g.quadraticCurveTo(0 + sh, -r * 0.5, tw + sh, -r * 0.62); g.strokeStyle = "#d9a62a"; g.lineWidth = 0.012 * u; g.stroke();
  }
  g.restore();
};
