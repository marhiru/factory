// Confirmação de colisão contra a geometria real (origem a4 r10): use depois de contatos.ts quando a caixa (Box3) acusar um sólido.
// Malhas mescladas (vários móveis num mesh) têm caixa que cobre o vão entre eles; isto separa o vão (falso positivo) da colisão real.
import * as THREE from "three";
const rc = new THREE.Raycaster(), P = new THREE.Vector3(), D = new THREE.Vector3();
/** coluna (x, z, raio r, de ya a yb) toca/entra na malha o? paridade de um raio +x a partir do centro, depois 8 raios de comprimento r a 2 alturas */
export function dentro(o: THREE.Object3D, x: number, z: number, r: number, ya: number, yb: number) {
  for (const y of [ya + (yb - ya) * 0.25, ya + (yb - ya) * 0.75]) {
    P.set(x, y, z); D.set(1, 0, 0); rc.set(P, D); rc.far = 50;
    if (rc.intersectObject(o, false).length % 2 === 1) return true;
    for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; D.set(Math.cos(a), 0, Math.sin(a)); rc.set(P, D); rc.far = r; if (rc.intersectObject(o, false).length) return true; }
  }
  return false;
}
