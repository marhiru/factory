// Adaptador de contatos e trilha para a composição (origem: a4 maria/contatos3d.ts, promovido ao template).
// checarContatos: inputProps { contatos: true }; cada violação vira "CONTATO\t{json}" (scripts/contatos-check.mjs).
// logTrilha: inputProps { trilha: true }; "TRILHA\t{json}" por quadro (scripts/trilha-check.mjs -> trilha-analise.mjs: SALTO, VIRA_SECO, ...).
import * as THREE from "three";
import type { Palco } from "./palco";
// ---------------- regressão de contatos (r7): só com inputProps { contatos: true }; cada violação vira uma linha de log "CONTATO\t{json}"
// que scripts/p1-contatos.mjs coleta. Corpo = coluna (raio do registro do Palco, 8 cm acima da sola até 80 % da altura).
// Sólido = mesh visível do cenário com 0,2-3,2 m de altura, até 4,5 m de lado e espessura > 3 cm; superfície de apoio (topo abaixo da sola + 5 cm) não conta.
const rc = new THREE.Raycaster(), bx = new THREE.Box3(), sz = new THREE.Vector3(), DOWN = new THREE.Vector3(0, -1, 0), ORG = new THREE.Vector3();
const visivel = (o: THREE.Object3D) => { for (let p: THREE.Object3D | null = o; p; p = p.parent) if (!p.visible) return false; return true; };
const nome = (o: THREE.Object3D) => { for (let p: THREE.Object3D | null = o; p; p = p.parent) if (p.name) return p.name; return o.type; };
const rcS = new THREE.Raycaster(), P = new THREE.Vector3(), D = new THREE.Vector3();
export function dentro(o: THREE.Object3D, x: number, z: number, r: number, ya: number, yb: number) {
  for (const y of [ya + (yb - ya) * 0.25, ya + (yb - ya) * 0.75]) {
    P.set(x, y, z); D.set(1, 0, 0); rcS.set(P, D); rcS.far = 50;
    const n = rcS.intersectObject(o, false).length; if (n % 2 === 1) return true; // centro da coluna dentro do volume
    for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; D.set(Math.cos(a), 0, Math.sin(a)); rcS.set(P, D); rcS.far = r; if (rcS.intersectObject(o, false).length) return true; }
  }
  return false;
}
export function checarContatos(f: number, shot: string, roots: THREE.Object3D[], palco: Palco, cam: THREE.Camera) {
  const solidos: { b: THREE.Box3; n: string; o: THREE.Object3D }[] = [], malhas: THREE.Object3D[] = [];
  for (const root of roots) root.updateMatrixWorld(true);
  for (const root of roots) root.traverse((o) => {
    const m = (o as THREE.Mesh).material as THREE.Material | undefined;
    if (!(o as THREE.Mesh).isMesh || !visivel(o) || !m || Array.isArray(m) || m.transparent || !m.depthWrite) return; // volumes, halos e chuva não são sólidos
    malhas.push(o);
    bx.setFromObject(o); bx.getSize(sz);
    if (sz.y > 0.2 && sz.y < 3.2 && sz.x < 4.5 && sz.z < 4.5 && Math.min(sz.x, sz.z) > 0.03) { const c = bx.getCenter(new THREE.Vector3()); solidos.push({ o, b: bx.clone(), n: `${nome(o)}@${c.x.toFixed(1)},${c.z.toFixed(1)} ${sz.x.toFixed(1)}x${sz.y.toFixed(1)}x${sz.z.toFixed(1)}` }); }
  });
  const out: Record<string, unknown>[] = [];
  const R = palco.reg;
  R.forEach((a, i) => {
    const y0 = a.y + 0.08, y1 = a.y + 0.8 * a.h;
    for (const s of solidos) {
      if (s.b.max.y <= a.y + 0.05) continue; // apoio (piso, tablado, degrau)
      const ox = Math.min(a.x + a.r, s.b.max.x) - Math.max(a.x - a.r, s.b.min.x), oz = Math.min(a.z + a.r, s.b.max.z) - Math.max(a.z - a.r, s.b.min.z), oy = Math.min(y1, s.b.max.y) - Math.max(y0, s.b.min.y);
      // r10: a caixa só nomeia o candidato; malhas mescladas (mesa + escrivaninha num mesh só) têm caixa que cobre o vão entre os móveis.
      // Confirma com a geometria real: coluna dentro da malha (paridade de raio) ou face a menos de r da coluna em 8 direções, a 2 alturas.
      if (ox > 0.03 && oz > 0.03 && oy > 0.05 && dentro(s.o, a.x, a.z, a.r, Math.max(y0, s.b.min.y + 0.02), Math.min(y1, s.b.max.y - 0.02))) out.push({ f, shot, k: "solido", id: a.id, i, alvo: s.n, prof: +Math.min(ox, oz).toFixed(3) });
    }
    ORG.set(a.x, a.y + 0.6, a.z); rc.set(ORG, DOWN); rc.camera = cam; rc.far = 3;
    const hit = rc.intersectObjects(malhas, false)[0];
    if (hit) { const d = a.y - hit.point.y; if (d < -0.025 || d > 0.08) out.push({ f, shot, k: d < 0 ? "afunda" : "flutua", id: a.id, i, alvo: nome(hit.object), prof: +d.toFixed(3), em: [+a.x.toFixed(2), +a.y.toFixed(2), +a.z.toFixed(2)], topo: +hit.point.y.toFixed(2) }); }
    else if (a.y > 0.08) out.push({ f, shot, k: "sem-chao", id: a.id, i, prof: +a.y.toFixed(3) });
    for (let j = i + 1; j < R.length; j++) {
      const b = R[j], d = Math.hypot(a.x - b.x, a.z - b.z), lim = 0.7 * (a.r + b.r);
      if (d < lim && Math.abs(a.y - b.y) < 0.5) out.push({ f, shot, k: "ator", id: a.id, i, alvo: b.id, j, prof: +(lim - d).toFixed(3) });
    }
  });
  for (const o of out) console.log("CONTATO\t" + JSON.stringify(o));
  console.log("CONTATO\t" + JSON.stringify({ f, shot, k: "ok", n: R.length }));
}

/** trilha (r11, "teleporte ao trocar de estado"): por quadro, cada ator com posição no mundo, centro e altura NA TELA (0..1) e estado
 *  (vista/mode/espelho/escala). scripts/trilha.mjs procura saltos de um quadro para o outro dentro do mesmo plano. */
const PV = new THREE.Vector3(), PR = new THREE.Vector3(), PL = new THREE.Vector3(), RX = new THREE.Vector3();
/** largura da CABEÇA do ator na tela como fração da largura do quadro (0..1+): projeta a cabeça (centro a 86 % da altura, 0,51 m x escala x xs de largura)
 *  e mede a distância horizontal entre os dois lados. É a medida do "close de rosto" (camrig.ts ROSTO; scripts/rosto-analise.mjs). */
const larguraCabeca = (a: { x: number; y: number; z: number; s: number; h: number; xs?: number }, cam: THREE.Camera) => {
  RX.setFromMatrixColumn(cam.matrixWorld, 0).normalize();
  const m = 0.255 * a.s * (a.xs ?? 1);
  PL.set(a.x, a.y + 0.86 * a.h, a.z).addScaledVector(RX, -m).project(cam); PR.set(a.x, a.y + 0.86 * a.h, a.z).addScaledVector(RX, m).project(cam);
  return Math.abs(PR.x - PL.x) / 2;
};
export function logTrilha(f: number, shot: string, palco: Palco, cam: THREE.Camera) {
  const t = palco.reg.map((a, i) => {
    PV.set(a.x, a.y + a.h * 0.5, a.z).project(cam); const cx = (PV.x + 1) / 2, cy = (1 - PV.y) / 2, ok = PV.z < 1;
    PV.set(a.x, a.y, a.z).project(cam); const pe = (1 - PV.y) / 2; PV.set(a.x, a.y + a.h, a.z).project(cam); const topo = (1 - PV.y) / 2;
    return { i, id: a.id, x: +a.x.toFixed(3), y: +a.y.toFixed(3), z: +a.z.toFixed(3), s: +a.s.toFixed(3), sx: +cx.toFixed(4), sy: +cy.toFixed(4), sh: +(pe - topo).toFixed(4), vis: ok, v: a.vista, m: a.mode, mir: a.mirror, xs: +(a.xs ?? 1).toFixed(3), ys: +(a.ys ?? 1).toFixed(3), cw: +larguraCabeca(a, cam).toFixed(4) };
  });
  console.log("TRILHA\t" + JSON.stringify({ f, shot, a: t, saidas: palco.saidas }));
}
