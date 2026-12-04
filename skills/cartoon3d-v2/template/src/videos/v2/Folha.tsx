// Folhas de conferência do personagem v2 (para revisão humana): poses × giros, e rostos + troca de expressão.
import React, { useLayoutEffect, useRef } from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { POSES, andar, mixPose, type Pose } from "./esqueleto";
import { EXPR, mistura, trocar } from "./expressao";
import { desenhar, ROUSSEAU, type View } from "./desenho";

const LUZ: [number, number] = [-0.7, 0.7];
const celula = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, titulo: string, p: Pose, yaw: number, face = EXPR.neutra, px = 170, extra = 0) => {
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  g.fillStyle = "#e9dcc3"; g.fillRect(x, y, w, h); g.fillStyle = "#c7a77a"; g.fillRect(x, y + h - 26, w, 26);
  const v: View = { yaw, px, ox: x + w / 2, oy: y + h - 26 + extra, luz: LUZ };
  desenhar(g, p, face, ROUSSEAU, v);
  g.restore(); g.fillStyle = "#222"; g.font = "13px sans-serif"; g.fillText(titulo, x + 6, y + 15);
};
export const POSES_LISTA: [string, Pose][] = [["parado", POSES.parado()], ["andar 0,05", andar(0.05)], ["andar 0,35", andar(0.35)], ["correr 0,2", andar(0.2, true)], ["sentado", POSES.sentado()], ["ajoelhado", POSES.ajoelhado()], ["agachado", POSES.agachado()], ["susto", POSES.susto()], ["alcançar", POSES.alcancar()]];

export const FolhaPoses: React.FC = () => {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const g = ref.current!.getContext("2d")!, W = 1920 / POSES_LISTA.length, H = 360;
    [0, 0.8, Math.PI / 2].forEach((yaw, r) => POSES_LISTA.forEach(([n, p], c) => celula(g, c * W, r * H, W, H, `${n}  yaw ${yaw.toFixed(2)}`, p, yaw)));
  }, []);
  return <AbsoluteFill style={{ background: "#fff" }}><canvas ref={ref} width={1920} height={1080} /></AbsoluteFill>;
};

export const FolhaRostos: React.FC = () => {
  const ref = useRef<HTMLCanvasElement>(null), f = useCurrentFrame();
  useLayoutEffect(() => {
    const g = ref.current!.getContext("2d")!, nomes = Object.keys(EXPR), W = 1920 / nomes.length, H = 330, base = POSES.parado();
    g.clearRect(0, 0, 1920, 1080);
    nomes.forEach((n, c) => celula(g, c * W, 0, W, H, n, base, 0.0, EXPR[n], 330, 250));                                   // frente
    nomes.forEach((n, c) => celula(g, c * W, H, W, H, n + " 3/4", base, 0.8, EXPR[n], 330, 250));                          // giro: rosto e chapéu acompanham
    // misturas (emoções que não existem como preset) e a troca ao longo de 8 quadros: surpresa -> preocupado
    const mx = [mistura({ surpresa: 0.6, preocupado: 0.4 }), mistura({ riso: 0.5, medo: 0.5 }), mistura({ raiva: 0.5, dor: 0.5 }), mistura({ serio: 0.7, sorrisoLargo: 0.3 })];
    mx.forEach((fc, c) => celula(g, c * W, 2 * H, W, H, "mistura " + (c + 1), base, 0.3, fc, 330, 250));
    for (let i = 0; i < 5; i++) { const k = i / 4, t = trocar(EXPR.surpresa, EXPR.preocupado, k); celula(g, (4 + i) * W, 2 * H, W, H, `troca k=${k.toFixed(2)} pop ${t.pop.toFixed(2)}`, base, 0.3, t.face, 330, 250); }
  }, [f]);
  return <AbsoluteFill style={{ background: "#fff" }}><canvas ref={ref} width={1920} height={1080} /></AbsoluteFill>;
};
