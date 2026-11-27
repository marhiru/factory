// Comparação card 2D x TORSO 3D com a câmera orbitando (fixture do torso 3D). inputProps: corpo "3d" | "card" (padrão 3d), az (graus; sem az = órbita de 0 a 180° em 6 s),
// trilha (loga a trilha). O ator anda no lugar (passeio) e segura um cartaz com a mão da direita da tela.
import React, { useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame, getInputProps } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { EffectComposer } from "@react-three/postprocessing";
import { ToneMappingEffect, ToneMappingMode } from "postprocessing";
import { InkPass, noInkFallback } from "../cartoon/ink";
import { Palco } from "../cartoon/palco";
import { Torso3D } from "../cartoon/torso3d";
import { ELENCO } from "../cartoon/papeis-exemplo";
import { logTrilha } from "../cartoon/contatos3d";

export const FPS = 30, TORSO3D_FRAMES = 6 * FPS;
const P = getInputProps() as { corpo?: "3d" | "card"; az?: number; trilha?: boolean };
const papel = ELENCO.rousseau;

const cartaz = () => {
  const c = document.createElement("canvas"); c.width = 256; c.height = 180; const g = c.getContext("2d")!;
  g.fillStyle = "#f5ecd0"; g.fillRect(0, 0, 256, 180); g.strokeStyle = "#1a1620"; g.lineWidth = 10; g.strokeRect(5, 5, 246, 170);
  g.fillStyle = "#1a1620"; g.font = "900 96px Arial Black, Impact, sans-serif"; g.textAlign = "center"; g.fillText("OI", 128, 120);
  const tex = new THREE.CanvasTexture(c), grp = new THREE.Group();
  const placa = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.26, 0.015), [0, 1, 2, 3, 4, 5].map((i) => new THREE.MeshLambertMaterial(i === 4 ? { map: tex } : { color: "#f5ecd0" })));
  placa.position.set(0, 0.2, 0.02); const haste = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.55, 8), new THREE.MeshLambertMaterial({ color: "#6b4a2b" })); haste.position.set(0, 0.02, 0);
  grp.add(placa, haste); return grp;
};

const Inner: React.FC = () => {
  const f = useCurrentFrame(), t = f / FPS;
  const { camera, scene } = useThree(), cm = camera as THREE.PerspectiveCamera;
  const palco = useMemo(() => new Palco(), []);
  const mundo = useMemo(() => { const g = new THREE.Group(); const sun = new THREE.DirectionalLight("#fff1d6", 2.4); sun.position.set(-3, 6, 4); sun.castShadow = true; g.add(sun, sun.target, new THREE.AmbientLight("#b8c4ff", 0.9));
    const chao = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshLambertMaterial({ color: "#c9d6a0" })); chao.rotation.x = -Math.PI / 2; chao.receiveShadow = true; g.add(chao); return g; }, []);
  const corpo = useMemo(() => { const c = new Torso3D(new THREE.Group(), papel); return c; }, []);
  const sign = useMemo(() => cartaz(), []);
  const ink = useMemo(() => new InkPass(scene, cm), [scene, cm]);
  const tone = useMemo(() => new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }), []);
  const az = ((P.az ?? 180 * Math.min(1, t / 6)) * Math.PI) / 180;
  cm.position.set(4.0 * Math.sin(az), 1.15, 4.0 * Math.cos(az)); cm.up.set(0, 1, 0); cm.lookAt(0, 0.95, 0); cm.fov = 34; cm.near = 0.2; cm.far = 200; cm.updateProjectionMatrix(); cm.updateMatrixWorld();
  cm.layers.enable(3);
  palco.begin(cm);
  const modo3d = P.corpo !== "card", fase = (t * 0.8) % 1, mao: [number, number, number] = [0.3, 0.02, 0.3];
  if (modo3d) {
    corpo.segura.D = sign; if (sign.parent !== corpo.root) corpo.root.add(sign);
    const r = corpo.update([0, 0, 0], { yaw: 0, fase, modo: "stroll", D: mao, E: "pend" }, cm);
    palco.cabeca(papel, { vista: r.vista, expr: "serio" }, r.queixo[0], r.queixo[1], r.queixo[2], { xs: r.xs, mirror: r.mirror });
    palco.registrar({ id: papel.id, x: 0, y: 0, z: 0, s: 1, r: 0.2, h: 1.75, vista: r.vista, mode: "stroll", mirror: r.mirror, xs: r.xs, ys: 1 }); // a trilha confere a troca de vista da cabeça
  } else {
    palco.ator(papel, { vista: "frente", mode: "stroll", phase: fase, expr: "serio", D: [0.5, 0.0], segura: { D: ["cartaz", { texto: "OI", rot: -4 }] } }, 0, 0, 0, { sombra: 1 });
  }
  corpo.root.visible = modo3d;
  palco.end(); noInkFallback(palco.root);
  if (P.trilha) logTrilha(f, "torso", palco, cm);
  return (<>
    <primitive object={mundo} dispose={null} /><primitive object={corpo.root} dispose={null} /><primitive object={palco.root} dispose={null} />
    <EffectComposer multisampling={4}><primitive object={ink} dispose={null} /><primitive object={tone} dispose={null} /></EffectComposer>
  </>);
};

export const Torso3DDemo: React.FC = () => (
  <AbsoluteFill style={{ background: "#9fd2ff" }}>
    <ThreeCanvas width={1080} height={1920} shadows gl={{ antialias: false, stencil: false }} camera={{ fov: 34, near: 0.2, far: 200 }}><Inner /></ThreeCanvas>
  </AbsoluteFill>
);
