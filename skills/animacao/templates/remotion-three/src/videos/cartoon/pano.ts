// Pano (saia, casaca, avental) em card 2D (origem: a4 r7): o card do ator vira uma malha subdividida e só a parte abaixo da
// cintura deforma. sway = atraso lateral da barra (follow-through, fração da largura do card, + = direita do quadro);
// flare = barra abrindo (pouso de pulo, giro). Use com fisica.ts: sway = atraso(posição/inclinação), flare = panoPulo().
// Uso: new Actor(root, corpoGeo()) uma vez por ator do pool; a cada quadro deformar(actor.mesh.geometry, pano, espelhado).
import * as THREE from "three";
import { SU } from "./cast";

export type Pano = { sway?: number; flare?: number; cint?: number; barra?: number };

/** mesmas medidas do BODY do cast (600 x 1000 unidades, sola em y = 975), subdividida para deformar */
export const corpoGeo = (segX = 4, segY = 24) => {
  const g = new THREE.PlaneGeometry(600 * SU, 1000 * SU, segX, segY);
  g.translate(0, (975 - 500) * SU, 0);
  g.userData.base = Float32Array.from(g.attributes.position.array as Float32Array);
  return g;
};

/** x += (sway·W + flare·x)·peso, peso = ((y_cint − y)/(y_cint − y_barra))^1.6 só abaixo da cintura (cint/barra em fração da canvas, topo = 0) */
export const deformar = (g: THREE.BufferGeometry, p?: Pano, espelhado = false) => {
  const pos = g.attributes.position as THREE.BufferAttribute, b = g.userData.base as Float32Array, a = pos.array as Float32Array;
  const sw = (p?.sway ?? 0) * (espelhado ? -1 : 1), fl = p?.flare ?? 0, key = `${sw.toFixed(4)}|${fl.toFixed(4)}`;
  if (g.userData.key === key) return;
  g.userData.key = key;
  const yc = (975 - 1000 * (p?.cint ?? 0.56)) * SU, yb = (975 - 1000 * (p?.barra ?? 0.958)) * SU, W = 600 * SU;
  for (let i = 0; i < b.length; i += 3) {
    const x = b[i], y = b[i + 1], k = y >= yc ? 0 : Math.pow(Math.min(1, (yc - y) / (yc - yb)), 1.6);
    a[i] = x + (sw * W + fl * x) * k; a[i + 1] = y; a[i + 2] = b[i + 2];
  }
  pos.needsUpdate = true;
  g.computeBoundingSphere();
};
