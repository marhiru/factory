// Demonstração e FIXTURE das travas de atuação (braço, giro ao parar, rosto). Três atores num palco simples (elenco.ts + palco.ts):
//   A andarilho  anda de lado e para. inputProps.giro: "frente" (padrão: gira com virar, sem pop) | "perfil" (fica de lado, sem giro) |
//                "bug" (reproduz o defeito do a4: a pose parada não diz a vista e cai em `frente` sem giro; a trilha acusa VIRA_SECO).
//   B gesticulador  a mão cruza o corpo e passa do alcance segurando um cartaz (o cotovelo não pode saltar, o cartaz segue a mão).
//   C rosto  troca de expressão: transição de 4 quadros (sobrancelha interpolada, pálpebra fecha no meio, pop) ou hold seco com inputProps.tween=false.
// (Laboratório em 1920x1080 para caberem os 3 atores; a produção é vertical.) Rode: bun x remotion still src/index.ts Atuacao out/atuacao.png --frame=60 ; trilha: bun <skill>/scripts/trilha-check.mjs src/index.ts Atuacao demo
import React, { useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame, getInputProps } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { Palco } from "../cartoon/palco";
import { povo, ELENCO } from "../cartoon/papeis-exemplo";
import { vistaAoParar } from "../cartoon/fisica";
import { estadoTween } from "../cartoon/atuacao";
import { logTrilha } from "../cartoon/contatos3d";
import { rostoPush, CABECA_M } from "../cartoon/camrig";
import { NOINK } from "../cartoon/ink";
import type { Pose, ExprName } from "../cartoon/elenco";

export const FPS = 30;
export const ATUACAO_FRAMES = 6 * FPS;
const P = getInputProps() as { giro?: "frente" | "perfil" | "bug"; trilha?: boolean; tween?: boolean; rosto?: boolean };
const ss = (u: number) => { const x = Math.min(1, Math.max(0, u)); return x * x * (3 - 2 * x); };
const ph = (d: number, stride = 0.9) => ((d / stride) % 1 + 1) % 1;

const T_ANDA0 = 0.2, T_PAROU = 3.0, X0 = -2.0, X1 = 0.2;
const KEYS_C: { f: number; expr: ExprName }[] = ([[0, "neutra"], [1.0, "surpresa"], [1.7, "medo"], [2.5, "riso"], [3.4, "serio"], [4.2, "sorrisoLargo"], [5.0, "dor"]] as [number, ExprName][]).map(([t, expr]) => ({ f: Math.round(t * FPS), expr }));
const exAt = (f: number) => { let e = KEYS_C[0].expr; for (const k of KEYS_C) if (f >= k.f) e = k.expr; return e; }; // hold seco (tween: false)

const Inner: React.FC = () => {
  const f = useCurrentFrame(), t = f / FPS;
  const { camera } = useThree(), cm = camera as THREE.PerspectiveCamera;
  const palco = useMemo(() => new Palco(), []);
  const luz = useMemo(() => { const g = new THREE.Group(); const sun = new THREE.DirectionalLight("#fff1d6", 2.2); sun.position.set(-4, 7, 5); g.add(sun, sun.target, new THREE.AmbientLight("#b8c4ff", 0.9));
    const chao = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshLambertMaterial({ color: "#c9d6a0" })); chao.rotation.x = -Math.PI / 2; g.add(chao); return g; }, []);
  cm.layers.enable(NOINK); // os cards do elenco vivem na camada NOINK; sem InkPass a câmera precisa habilitá-la (senão os atores não aparecem)
  if (P.rosto) { // câmera de rosto: entra na cabeça do gesticulador (B) de 20 % a 48 % da largura em 2,5 s (camrig.rostoPush; quadro 16:9 do laboratório)
    const r = rostoPush({ rosto: [1.7, 0.86 * 1.75, 0.2], cabecaM: CABECA_M, frac0: 0.2, frac1: 0.48, dir: [0.2, 0.02, 1], aspecto: 16 / 9 }, Math.min(1, t / 2.5));
    cm.position.set(...r.pos); cm.up.set(0, 1, 0); cm.lookAt(...r.look); cm.fov = r.fov;
  } else { cm.position.set(0, 1.1, 6.4); cm.up.set(0, 1, 0); cm.lookAt(0, 0.95, 0); cm.fov = 40; }
  cm.near = 0.2; cm.far = 200; cm.updateProjectionMatrix(); cm.updateMatrixWorld();
  palco.begin(cm);
  // ---- A: andarilho ----
  const x = X0 + (X1 - X0) * ss((t - T_ANDA0) / (T_PAROU - T_ANDA0)), andando = t < T_PAROU;
  const v = P.giro === "bug" ? { vista: "lado" as const, xs: 1 } : vistaAoParar(t, T_PAROU, { andando: "lado", depois: P.giro === "perfil" ? "lado" : "frente" });
  const poseA: Pose = andando
    ? { vista: "lado", mode: "stroll", phase: ph(x - X0), expr: "serio" }
    : P.giro === "bug" ? { expr: "serio" } /* sem vista: cai em `frente` */ : { vista: v.vista, mode: "stand", expr: "serio" };
  palco.ator(povo(2), andando ? { ...poseA, vista: P.giro === "bug" ? "lado" : v.vista } : poseA, x, 0, 0.2, { xs: andando ? 1 : v.xs, sombra: 1 });
  // ---- B: gesticulador (mão cruza o corpo e passa do alcance), cartaz na mão D ----
  const w = 2 * Math.PI * (t / 3), mao: [number, number] = [0.5 * Math.cos(w) + 0.3, 0.45 + 0.55 * Math.sin(w) + (t > 3 ? 0.6 * Math.sin((t - 3) * 3) : 0)];
  const longe: [number, number] = [mao[0] + 0.55, mao[1] - 0.25];
  palco.ator(ELENCO.panfleteiro, { D: t < 3 ? mao : longe, E: [-0.3 + 0.9 * Math.sin(w * 0.5), 0.5], expr: "sorriso", segura: { D: ["cartaz", { texto: "OI", rot: -4 }] } }, 1.7, 0, 0.2, { sombra: 1 });
  // ---- C: rosto ----
  const st = estadoTween<ExprName, { f: number; expr: ExprName }>(KEYS_C, 0, f, 4);
  palco.ator(ELENCO.rousseau, P.tween === false ? { expr: exAt(f) } : { expr: st.expr, exprDe: st.exprDe, exprK: st.exprK }, -3.2, 0, 0.2, { sombra: 1, ys: P.tween === false ? 1 : 1 + 0.04 * st.pop, xs: P.tween === false ? 1 : 1 - 0.02 * st.pop });
  palco.end();
  if (P.trilha) logTrilha(f, "demo", palco, cm);
  return (<><primitive object={luz} dispose={null} /><primitive object={palco.root} dispose={null} /></>);
};

export const Atuacao: React.FC = () => (
  <AbsoluteFill style={{ background: "#9fd2ff" }}>
    <ThreeCanvas width={1920} height={1080} gl={{ antialias: true }} camera={{ fov: 40, near: 0.2, far: 200 }}>
      <Inner />
    </ThreeCanvas>
  </AbsoluteFill>
);
