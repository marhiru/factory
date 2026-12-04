// Torso 3D do elenco (three.js): SÓ O TRONCO é 3D (volume, luz two-tone, contorno do InkPass). Braços e pernas (2 ossos cada, rig3d.ts) são TRAÇOS 2D de nanquim voltados para a câmera,
// mãos = pontos de tinta e pés = sapatinhos chatos 2D (decisão do usuário, 27/11: pés/pernas 3D leem como boneco de plástico, não como o desenho). Animado por rig3d.ts, com a CABEÇA-card 2D ancorada no
// pescoço (Palco.cabeca). Os meshes ficam na camada 0: o InkPass os contorna (silhueta/profundidade/dobra) com o mesmo nanquim do cenário e a luz two-tone
// do mundo (shade.ts twoTone). Cores vêm do Outfit do Papel (jaqueta, calça, botas; membros escuros como no desenho 2D).
// LIMITES desta fatia: sem saia/capa/casaca/avental (deco do elenco.ts é 2D); escala fixa 1 (adulto); props = qualquer THREE.Object3D preso à mão (cartaz 3D, etc.),
// os props-card do elenco.ts (leque, tocha...) ainda não têm versão 3D.
import * as THREE from "three";
import { INK, mix } from "./toon";
import { NOINK } from "./ink";
import { twoTone } from "./shade";
import { juntas, vistaCabeca, M, type Pose3, type V3 } from "./rig3d";
import type { Papel } from "./elenco";

const Y = new THREE.Vector3(0, 1, 0), tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3(), mtx = new THREE.Matrix4();
const v3 = (a: V3) => new THREE.Vector3(a[0], a[1], a[2]);
const mat = (color: string) => { const m = twoTone(new THREE.MeshLambertMaterial({ color }), 0.5); return m; };

export class Torso3D {
  root = new THREE.Group();
  private tronco: THREE.Mesh; private mb: THREE.Mesh[] = []; private pernas: THREE.Mesh[] = []; private maos: THREE.Mesh[] = []; private botas: THREE.Mesh[] = [];
  /** objetos presos às mãos (E = esquerda da tela quando yaw 0) */
  segura: { E?: THREE.Object3D; D?: THREE.Object3D } = {};
  /** saia longa/curta ou abas de casaca: um tronco de cone pendurado no quadril (cobre as pernas; não acompanha a passada: fatia simples) */
  private roupa?: THREE.Mesh; private roupaH = 0;
  constructor(parent: THREE.Object3D, papel: Papel) {
    const o = papel.outfit, braco = mat(mix(o.jacket, INK, 0.5)), perna = mat(mix(o.pants, INK, 0.55)), jaqueta = mat(o.jacket), bota = mat(o.boots), pele = mat(INK);
    const cap = (r: number, l: number, m: THREE.Material) => { const g = new THREE.CapsuleGeometry(r, l, 4, 10), me = new THREE.Mesh(g, m); me.castShadow = true; this.root.add(me); return me; };
    this.tronco = cap(0.16, M.TORSO - 0.32, jaqueta); this.tronco.scale.set(1.3, 1, 0.62);
    void braco; void perna; void bota;
    // MEMBROS EM TRAÇO 2D (como no desenho do elenco): braços e pernas são faixas finas de nanquim voltadas para a câmera (camada NOINK, sem contorno),
    // mãos = pontos de tinta, pés = sapatinho chato 2D. SÓ o tronco é 3D (corpo com volume, luz two-tone e contorno do InkPass).
    const tinta = new THREE.MeshBasicMaterial({ color: INK, side: THREE.DoubleSide }), faixa = new THREE.PlaneGeometry(1, 1), disco = new THREE.CircleGeometry(0.5, 20);
    const f2 = (g: THREE.BufferGeometry) => { const m = new THREE.Mesh(g, tinta); m.layers.set(NOINK); this.root.add(m); return m; };
    for (let i = 0; i < 4; i++) this.mb.push(f2(faixa));
    for (let i = 0; i < 4; i++) this.pernas.push(f2(faixa));
    for (let i = 0; i < 2; i++) { this.maos.push(f2(disco)); this.botas.push(f2(disco)); }
    void pele;
    const d = papel.deco, sa = d.saia, ca = d.casaca;
    if (sa || ca) {
      this.roupaH = sa ? (sa.curta !== undefined ? 0.3 : M.HIP_Y - 0.05) : Math.min(M.HIP_Y - 0.1, ca!.comp * 0.48);
      const rBot = sa ? Math.max(0.24, 0.51 * sa.larg * 0.85) : 0.25, g = new THREE.CylinderGeometry(sa ? 0.17 : 0.19, rBot, this.roupaH, 28, 1, true);
      const m = twoTone(new THREE.MeshLambertMaterial({ color: sa ? sa.cor : ca!.cor, side: THREE.DoubleSide }), 0.5);
      this.roupa = new THREE.Mesh(g, m); this.roupa.castShadow = true; if (ca && !sa) this.roupa.scale.set(1, 1, 0.55); this.root.add(this.roupa);
    }
    parent.add(this.root);
  }
  /** traço a -> b: faixa fina voltada para a câmera, girada para a direção projetada do segmento (pontas redondas = discos nos joints) */
  private seg(m: THREE.Mesh, a: V3, b: V3, cam: THREE.Camera, w = 0.034) {
    const R = tmp.setFromMatrixColumn(cam.matrixWorld, 0).clone(), U = tmp2.setFromMatrixColumn(cam.matrixWorld, 1).clone();
    const dx = (b[0] - a[0]) * R.x + (b[1] - a[1]) * R.y + (b[2] - a[2]) * R.z, dy = (b[0] - a[0]) * U.x + (b[1] - a[1]) * U.y + (b[2] - a[2]) * U.z, L = Math.hypot(dx, dy);
    if (L < 1e-4) { m.visible = false; return; }
    m.visible = true; m.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
    m.quaternion.copy(cam.quaternion); m.rotateZ(Math.atan2(dy, dx) - Math.PI / 2); m.scale.set(w, L + w, 1);
  }
  /** raiz = pés no mundo. Devolve o QUEIXO (onde ancorar a cabeça-card) e a vista da cabeça para a câmera. */
  update(raiz: V3, p: Pose3, cam: THREE.Camera) {
    const j = juntas(raiz, p);
    // tronco: do quadril ao pescoço (eixo y), lateral e frente do personagem (base ortonormal: lateral x cima = frente)
    const upv = tmp.set(j.pescoco[0] - j.quadril[0], j.pescoco[1] - j.quadril[1], j.pescoco[2] - j.quadril[2]).normalize().clone();
    const lat = v3(j.lateral), f2 = new THREE.Vector3().crossVectors(lat, upv).normalize();
    this.tronco.quaternion.setFromRotationMatrix(mtx.makeBasis(lat, upv, f2));
    this.tronco.position.set((j.quadril[0] + j.pescoco[0]) / 2, (j.quadril[1] + j.pescoco[1]) / 2, (j.quadril[2] + j.pescoco[2]) / 2); this.tronco.scale.set(1.3, 1, 0.62);
    if (this.roupa) { this.roupa.position.set(j.quadril[0], j.quadril[1] + 0.03 - this.roupaH / 2, j.quadril[2]); this.roupa.rotation.set(0, p.yaw, 0); }
    const C = cam;
    this.seg(this.mb[0], j.ombroE, j.cotoveloE, C); this.seg(this.mb[1], j.cotoveloE, j.maoE, C); this.seg(this.mb[2], j.ombroD, j.cotoveloD, C); this.seg(this.mb[3], j.cotoveloD, j.maoD, C);
    this.seg(this.pernas[0], j.quadrilE, j.joelhoE, C); this.seg(this.pernas[1], j.joelhoE, j.peE, C); this.seg(this.pernas[2], j.quadrilD, j.joelhoD, C); this.seg(this.pernas[3], j.joelhoD, j.peD, C);
    const face = (m: THREE.Mesh, p: V3, sx: number, sy: number, dx = 0, dy = 0) => { // disco 2D voltado para a câmera, deslocado (dx, dy) no plano da câmera
      const R = tmp.setFromMatrixColumn(cam.matrixWorld, 0), U = tmp2.setFromMatrixColumn(cam.matrixWorld, 1);
      m.position.set(p[0] + R.x * dx + U.x * dy, p[1] + R.y * dx + U.y * dy, p[2] + R.z * dx + U.z * dy); m.quaternion.copy(cam.quaternion); m.scale.set(sx, sy, 1); m.visible = true; };
    face(this.maos[0], j.maoE, 0.07, 0.07); face(this.maos[1], j.maoD, 0.07, 0.07);
    const Rv = tmp.setFromMatrixColumn(cam.matrixWorld, 0), sinal = j.frente[0] * Rv.x + j.frente[1] * Rv.y + j.frente[2] * Rv.z >= 0 ? 1 : -1;
    const sob = Math.abs(j.frente[0] * Rv.x + j.frente[2] * Rv.z); // 1 = de perfil (sapato alongado), 0 = de frente/costas (sapato curto)
    for (const [i, pe] of [j.peE, j.peD].entries()) face(this.botas[i], pe, 0.075 + 0.1 * sob, 0.05, sinal * (0.02 + 0.05 * sob), 0.02);
    for (const [lado, mao] of [["E", j.maoE], ["D", j.maoD]] as const) { const o = this.segura[lado]; if (o) { o.position.set(...mao); o.rotation.set(0, p.yaw, 0); } }
    // vista da cabeça para a câmera
    const cx = cam.position.x - raiz[0], cz = cam.position.z - raiz[2], cl = Math.hypot(cx, cz) || 1;
    const theta = Math.atan2((cx * j.lateral[0] + cz * j.lateral[2]) / cl, (cx * j.frente[0] + cz * j.frente[2]) / cl);
    const vc = vistaCabeca(theta); tmp2.setFromMatrixColumn(cam.matrixWorld, 0);
    const olhaDireita = j.frente[0] * tmp2.x + j.frente[2] * tmp2.z >= 0;            // frente do personagem aponta para a direita da tela?
    return { queixo: [j.pescoco[0], j.pescoco[1] + 0.01, j.pescoco[2]] as V3, vista: vc.vista, xs: vc.xs, mirror: vc.vista === "lado" && !olhaDireita, theta, juntas: j };
  }
}
