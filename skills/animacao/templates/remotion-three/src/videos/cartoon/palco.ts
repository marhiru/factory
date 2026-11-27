// Palco 3D: cards dos atores (elenco.ts) + FX em um grupo, com pool de canvases (cast.ts Pool/Actor/Fx). Origem: a4 (p1/stage.ts), promovido ao template.
// begin(cam) no começo do quadro, ator()/fx() por ator, end() no fim; `reg` é o registro por quadro que alimenta contatos e trilha.
import * as THREE from "three";
import { Pen, fxContact } from "./toon";
import { Pool, Actor, Fx, SU, cardGeo, cardPx, cardDraw, CARD_M } from "./cast";
import { desenhar, cabecaMedidas, Papel, Pose } from "./elenco";

const q2 = (_k: string, v: unknown) => (typeof v === "number" ? Math.round(v * 100) / 100 : v);
const tier = (d: number): [number, number, number] =>
  d < 3.2 ? [1800, 3000, 3.0] : d < 6.5 ? [1080, 1800, 1.8] : d < 16 ? [480, 800, 0.8] : [240, 400, 0.4];

/** pano (r7): deformação do card abaixo da cintura, em fração da largura do card. sway = saia/casaca atrasada em relação ao corpo
 *  (follow-through, positivo = para a direita do quadro); flare = abre a barra (pouso de pulo, giro); cint/barra = alturas da canvas (0..1, topo = 0) */
export type Pano = { sway?: number; flare?: number; cint?: number; barra?: number };
export type AtorOpts = { s?: number; mirror?: boolean; xs?: number; ys?: number; sombra?: number; yaw?: number; dy?: number; pano?: Pano;
  /** raio do corpo (m, antes da escala) para a regressão de contatos; padrão 0,2 (saia longa: 0,36) */ raio?: number };
/** registro por quadro dos atores (regressão de contatos: P1.tsx/P2.tsx em modo `contatos`) */
export type Registro = { id: string; x: number; y: number; z: number; s: number; r: number; h: number; vista?: string; mode?: string; mirror?: boolean; xs?: number; ys?: number };
const SEG_X = 4, SEG_Y = 24;
/** geometria própria por ator (o BODY do cast é compartilhado e não pode ser deformado): mesmas medidas, subdividida */
const corpoGeo = () => { const g = cardGeo(CARD_M, SEG_X, SEG_Y); g.userData.base = Float32Array.from(g.attributes.position.array as Float32Array); return g; };
/** aplica o pano: x += sway * peso + flare * x * peso, peso = ((y_cint - y) / (y_cint - y_barra))^1.6 só abaixo da cintura */
const deformar = (g: THREE.BufferGeometry, p?: Pano) => {
  const pos = g.attributes.position as THREE.BufferAttribute, b = g.userData.base as Float32Array, a = pos.array as Float32Array;
  const sw = p?.sway ?? 0, fl = p?.flare ?? 0, key = `${sw.toFixed(4)}|${fl.toFixed(4)}`;
  if (g.userData.key === key) return; g.userData.key = key;
  const yc = (975 - 1000 * (p?.cint ?? 0.56)) * SU, yb = (975 - 1000 * (p?.barra ?? 0.958)) * SU, W = 600 * SU;
  for (let i = 0; i < b.length; i += 3) {
    const x = b[i], y = b[i + 1], k = y >= yc ? 0 : Math.pow(Math.min(1, (yc - y) / (yc - yb)), 1.6);
    a[i] = x + (sw * W + fl * x) * k; a[i + 1] = y; a[i + 2] = b[i + 2];
  }
  pos.needsUpdate = true; g.computeBoundingSphere();
};
export type FxCard = { key: string; cw: number; ch: number; draw: (p: Pen) => void; x: number; y: number; z: number; w: number; h: number; flat?: boolean; rot?: number; soft?: boolean; billboard?: boolean };

/** geometria só da CABEÇA do card do ator (mesmo mapeamento de UV do cartão cheio; origem local = o queixo): chapéu/peruca cabem em ~1,9 HH acima do queixo.
 *  O corpo 2D fica de fora: o corpo é 3D (torso3d.ts) e esta cabeça é ancorada no pescoço. */
const cabecaGeo = (chinY: number, HH: number, m = CARD_M) => {
  const x0 = 300 - 215, x1 = 300 + 215, y0 = chinY - 1.9 * HH, y1 = chinY + 0.3 * HH, W = 600 + 2 * m.x, Hc = 1000 + m.top + m.bot;
  const g = new THREE.PlaneGeometry(1, 1), pos = g.attributes.position as THREE.BufferAttribute, uv = g.attributes.uv as THREE.BufferAttribute;
  const P = [[x0, y0], [x1, y0], [x0, y1], [x1, y1]]; // ordem do PlaneGeometry: topo-esq, topo-dir, base-esq, base-dir
  P.forEach(([xd, yd], i) => { pos.setXYZ(i, (xd - 300) * SU, (chinY - yd) * SU, 0); uv.setXY(i, (xd + m.x) / W, 1 - (yd + m.top) / Hc); });
  pos.needsUpdate = true; uv.needsUpdate = true; g.computeBoundingSphere(); g.userData.cardM = m; return g;
};

export class Palco {
  root = new THREE.Group();
  private heads: Actor[] = []; private nh = 0; private hused: Actor[] = [];
  private pool = new Pool();
  private actors: Actor[] = []; private fxs: Fx[] = [];
  private na = 0; private nf = 0; private used: Actor[] = []; private fused: Fx[] = [];
  cam!: THREE.PerspectiveCamera;
  /** chame no começo do frame */
  begin(cam: THREE.PerspectiveCamera) { this.cam = cam; this.nh = 0; this.hused = []; this.na = 0; this.nf = 0; this.used = []; this.fused = []; this.reg = []; this.saidas = []; }
  /** saída de cena DECLARADA pela atuação (r11b): o ator some de propósito neste quadro (ex.: rainha no impacto da lâmina, coberta pelo clarão).
   *  Só vai para o log da trilha; não muda o render. */ saidas: string[] = [];
  saida(id: string) { this.saidas.push(id); }
  /** atores do quadro (regressão de contatos) */ reg: Registro[] = [];
  private actor(i: number) { while (this.actors.length <= i) this.actors.push(new Actor(this.root, corpoGeo())); return this.actors[i]; }
  private fxm(i: number) { while (this.fxs.length <= i) this.fxs.push(new Fx(this.root)); return this.fxs[i]; }
  /** pés em (x, y, z); o card sempre vira para a câmera (só guinada) */
  ator(papel: Papel, pose: Pose, x: number, y: number, z: number, o: AtorOpts = {}) {
    const sc = o.s ?? 1;
    const d = Math.hypot(this.cam.position.x - x, this.cam.position.z - z);
    const [w, h, k] = tier(d / sc);
    const key = `${papel.id}|${JSON.stringify(pose, q2)}`;
    const a = this.actor(this.na++);
    const [cw, ch] = cardPx(k); void w; void h;
    a.r = this.pool.req(key, cw, ch, k, cardDraw((p) => desenhar(p, papel, pose)));
    a.mesh.visible = true;
    a.mesh.position.set(x, y + (o.dy ?? 0), z);
    a.mesh.rotation.set(0, o.yaw ?? Math.atan2(this.cam.position.x - x, this.cam.position.z - z), 0);
    a.mesh.scale.set((o.mirror ? -1 : 1) * sc * (o.xs ?? 1), sc * (o.ys ?? 1), sc);
    a.mesh.castShadow = !!o.sombra;
    // espelhado: o sway é em coordenada de quadro, então inverte junto com a escala x
    // r10: pano automático de quem anda (todo o elenco, p1 e p2): a barra da saia/casaca balança atrasada ~1/8 de ciclo em relação ao passo
    // (fase vem da pose: a mesma que move as pernas), soma com o pano explícito da cena. De lado o desenho já inclina a saia: só o atraso.
    // cena com pano explícito já cuida do passo (sem dobrar)
    const andando = (pose.mode === "march" || pose.mode === "stroll") && pose.phase !== undefined;
    const temPano = !!(papel.deco.saia || papel.deco.capa || papel.deco.avental || papel.deco.casaca); // r10: abas de casaca também balançam
    const auto = andando && temPano && !o.pano ? { sway: (pose.vista === "lado" ? 0.012 : 0.02) * Math.sin(2 * Math.PI * ((pose.phase ?? 0) - 0.12)) * (pose.corre ? 1.5 : 1), flare: 0.012 * Math.abs(Math.sin(2 * Math.PI * ((pose.phase ?? 0) - 0.12))) } : undefined;
    const pano = o.pano || auto ? { ...o.pano, sway: (o.pano?.sway ?? 0) + (auto?.sway ?? 0), flare: (o.pano?.flare ?? 0) + (auto?.flare ?? 0) } : undefined;
    deformar(a.mesh.geometry, pano ? { ...pano, sway: (pano.sway ?? 0) * (o.mirror ? -1 : 1) / (o.xs ?? 1) } : undefined);
    // r10: raio de contato acompanha a roupa desenhada (figurino r10 alargou as saias): saia longa = meia-largura da barra
    // (larg × cabeça ~0,51 m: rainha 1,12 -> 0,57 m); saia curta/abas de casaca (Rousseau, guarda) 0,26 m; resto 0,2 m
    const sa = papel.deco.saia, saiaLonga = !!sa && sa.curta === undefined;
    const rRoupa = saiaLonga ? Math.max(0.36, 0.51 * sa!.larg) : sa || papel.deco.casaca ? 0.26 : 0.2;
    this.reg.push({ id: papel.id, x, y: y + (o.dy ?? 0), z, s: sc, r: (o.raio ?? rRoupa) * sc, h: 1.75 * sc * (o.ys ?? 1), vista: pose.vista ?? "frente", mode: pose.mode ?? "stand", mirror: !!o.mirror, xs: o.xs ?? 1, ys: o.ys ?? 1 });
    this.used.push(a);
    if (o.sombra !== -1) this.fx({ key: "blob|contact|#7b7e95", cw: 128, ch: 128, draw: (p) => fxContact(p, "#7b7e95"), x, y: y + 0.022, z, w: 0.62 * sc, h: 0.42 * sc, flat: true });
  }
  /** registra no palco um ator desenhado FORA dele (ex.: torso3d.ts): entra no registro por quadro (contatos, trilha, rosto) como qualquer ator */
  registrar(r: Registro) { this.reg.push(r); }
  /** CABEÇA-card ancorada em (x, y, z) = o QUEIXO no mundo (pescoço do corpo 3D). Sempre vira para a câmera (guinada); `pose.vista` escolhe frente/lado/costas
   *  (use rig3d.vistaCabeca) e `xs` é o achatamento do giro. O corpo NÃO é desenhado aqui: é o torso3d. */
  cabeca(papel: Papel, pose: Pose, x: number, y: number, z: number, o: { s?: number; xs?: number; ys?: number; mirror?: boolean } = {}) {
    const sc = o.s ?? 1, d = Math.hypot(this.cam.position.x - x, this.cam.position.z - z), [, , k] = tier(d / sc), med = cabecaMedidas(papel, pose.seed);
    while (this.heads.length <= this.nh) this.heads.push(new Actor(this.root, cabecaGeo(med.chinY, med.HH)));
    const a = this.heads[this.nh++], [cw, ch] = cardPx(k);
    a.r = this.pool.req(`H|${papel.id}|${JSON.stringify(pose, q2)}`, cw, ch, k, cardDraw((p) => desenhar(p, papel, pose)));
    a.mesh.visible = true; a.mesh.position.set(x, y, z);
    a.mesh.rotation.set(0, Math.atan2(this.cam.position.x - x, this.cam.position.z - z), 0);
    a.mesh.scale.set((o.mirror ? -1 : 1) * sc * (o.xs ?? 1), sc * (o.ys ?? 1), sc);
    this.hused.push(a);
  }
  fx(f: FxCard) {
    const e = this.fxm(this.nf++);
    e.r = this.pool.req(f.key, f.cw, f.ch, 1, f.draw);
    e.use(!!f.soft);
    e.mesh.visible = true;
    e.mesh.position.set(f.x, f.y, f.z);
    if (f.flat) e.mesh.rotation.set(-Math.PI / 2, 0, f.rot ?? 0);
    else { e.mesh.quaternion.copy(this.cam.quaternion); e.mesh.rotateZ(f.rot ?? 0); }
    e.mesh.scale.set(f.w, f.h, 1);
    this.fused.push(e);
  }
  /** chame no fim do frame */
  end() {
    for (let i = this.nh; i < this.heads.length; i++) this.heads[i].mesh.visible = false;
    for (let i = this.na; i < this.actors.length; i++) this.actors[i].mesh.visible = false;
    for (let i = this.nf; i < this.fxs.length; i++) this.fxs[i].mesh.visible = false;
    this.pool.flush();
    for (const h of this.hused) h.bind();                       // depois do flush: é ele que cria as texturas do quadro
    for (const a of this.used) a.bind();
    for (const e of this.fused) e.bind();
  }
}
