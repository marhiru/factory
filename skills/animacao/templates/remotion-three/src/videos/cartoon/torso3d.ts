// Torso 3D do elenco (three.js): corpo de verdade (tronco, braços e pernas em 2 ossos, mãos, botas) animado por rig3d.ts, com a CABEÇA-card 2D ancorada no
// pescoço (Palco.cabeca). Os meshes ficam na camada 0: o InkPass os contorna (silhueta/profundidade/dobra) com o mesmo nanquim do cenário e a luz two-tone
// do mundo (shade.ts twoTone). Cores vêm do Outfit do Papel (jaqueta, calça, botas; membros escuros como no desenho 2D).
// LIMITES desta fatia: sem saia/capa/casaca/avental (deco do elenco.ts é 2D); escala fixa 1 (adulto); props = qualquer THREE.Object3D preso à mão (cartaz 3D, etc.),
// os props-card do elenco.ts (leque, tocha...) ainda não têm versão 3D.
import * as THREE from "three";
import { INK, mix } from "./toon";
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
    for (let i = 0; i < 4; i++) this.mb.push(cap(0.026, 1, braco));              // braço: 2 ossos x 2 lados
    for (let i = 0; i < 4; i++) this.pernas.push(cap(0.03, 1, perna));
    for (let i = 0; i < 2; i++) { const h = new THREE.Mesh(new THREE.SphereGeometry(0.04, 12, 10), pele); this.root.add(h); this.maos.push(h);
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.06, 0.17), bota); b.castShadow = true; this.root.add(b); this.botas.push(b); }
    const d = papel.deco, sa = d.saia, ca = d.casaca;
    if (sa || ca) {
      this.roupaH = sa ? (sa.curta !== undefined ? 0.3 : M.HIP_Y - 0.05) : Math.min(M.HIP_Y - 0.1, ca!.comp * 0.48);
      const rBot = sa ? Math.max(0.24, 0.51 * sa.larg * 0.85) : 0.25, g = new THREE.CylinderGeometry(sa ? 0.17 : 0.19, rBot, this.roupaH, 28, 1, true);
      const m = twoTone(new THREE.MeshLambertMaterial({ color: sa ? sa.cor : ca!.cor, side: THREE.DoubleSide }), 0.5);
      this.roupa = new THREE.Mesh(g, m); this.roupa.castShadow = true; if (ca && !sa) this.roupa.scale.set(1, 1, 0.55); this.root.add(this.roupa);
    }
    parent.add(this.root);
  }
  /** segmento a -> b com uma cápsula de raio fixo (comprimento do cilindro = distância; as tampas ficam nas pontas) */
  private seg(m: THREE.Mesh, a: V3, b: V3) {
    tmp.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const L = tmp.length(); if (L < 1e-6) { m.visible = false; return; }
    m.visible = true; m.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
    m.quaternion.setFromUnitVectors(Y, tmp.normalize()); const r = (m.geometry as THREE.CapsuleGeometry).parameters.radius; m.scale.set(1, Math.max(0.05, (L + 0) / (1 + 2 * r)), 1);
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
    this.seg(this.mb[0], j.ombroE, j.cotoveloE); this.seg(this.mb[1], j.cotoveloE, j.maoE); this.seg(this.mb[2], j.ombroD, j.cotoveloD); this.seg(this.mb[3], j.cotoveloD, j.maoD);
    this.seg(this.pernas[0], j.quadrilE, j.joelhoE); this.seg(this.pernas[1], j.joelhoE, j.peE); this.seg(this.pernas[2], j.quadrilD, j.joelhoD); this.seg(this.pernas[3], j.joelhoD, j.peD);
    this.maos[0].position.set(...j.maoE); this.maos[1].position.set(...j.maoD);
    for (const [i, pe] of [j.peE, j.peD].entries()) { this.botas[i].position.set(pe[0] + j.frente[0] * 0.04, pe[1] + 0.03, pe[2] + j.frente[2] * 0.04); this.botas[i].rotation.set(0, p.yaw, 0); }
    for (const [lado, mao] of [["E", j.maoE], ["D", j.maoD]] as const) { const o = this.segura[lado]; if (o) { o.position.set(...mao); o.rotation.set(0, p.yaw, 0); } }
    // vista da cabeça para a câmera
    const cx = cam.position.x - raiz[0], cz = cam.position.z - raiz[2], cl = Math.hypot(cx, cz) || 1;
    const theta = Math.atan2((cx * j.lateral[0] + cz * j.lateral[2]) / cl, (cx * j.frente[0] + cz * j.frente[2]) / cl);
    const vc = vistaCabeca(theta); tmp2.setFromMatrixColumn(cam.matrixWorld, 0);
    const olhaDireita = j.frente[0] * tmp2.x + j.frente[2] * tmp2.z >= 0;            // frente do personagem aponta para a direita da tela?
    return { queixo: [j.pescoco[0], j.pescoco[1] + 0.01, j.pescoco[2]] as V3, vista: vc.vista, xs: vc.xs, mirror: vc.vista === "lado" && !olhaDireita, theta, juntas: j };
  }
}
