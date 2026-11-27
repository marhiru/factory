import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { dentro } from "./contatos-malha.ts";
const ok = (c: boolean, m: string) => { if (!c) { console.error("FALHOU", m); process.exit(1); } console.log("ok", m); };
// mesa (1,0;-2,6) 2,2x1,0, tampo 0,78 e escrivaninha (-2,2;-2,0) 1,6x0,8 mescladas num mesh só (caso joalheria p2)
const g1 = new THREE.BoxGeometry(2.2, 0.78, 1.0).translate(1.0, 0.39, -2.6), g2 = new THREE.BoxGeometry(1.6, 0.76, 0.8).translate(-2.2, 0.38, -2.0);
const m = new THREE.Mesh(mergeGeometries([g1, g2]), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })); m.updateMatrixWorld(true);
ok(!dentro(m, -0.6, -2.95, 0.2, 0.1, 0.7), "ator no vão entre os móveis (dentro da caixa unida) não é colisão");
ok(dentro(m, 1.35, -2.1, 0.34, 0.1, 0.7), "dama no plano da borda da mesa (r6 p1) é colisão");
ok(dentro(m, 1.0, -2.6, 0.2, 0.1, 0.7), "ator no meio da mesa é colisão (paridade)");
ok(!dentro(m, -0.6, -2.78, 0.36, 0.1, 0.7), "Maria na cabeceira r7 não é colisão");
