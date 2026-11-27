// node --experimental-strip-types rig3d.selftest.ts
import { ik3, juntas, vistaCabeca, M, type V3, type Pose3 } from "./rig3d.ts";
const ok = (c: boolean, m: string) => { if (!c) { console.error("FALHOU:", m); process.exit(1); } console.log("ok", m); };
const d = (a: V3, b: V3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const tol = 1e-6;
// 1) ik3: comprimentos de osso constantes quando alcançável; mão presa ao alcance quando não
{
  const S: V3 = [0, 1.2, 0], polo: V3 = [0.5, -0.8, -0.3], l = 0.24;
  for (const alvo of [[0.2, 1.0, 0.2], [0.35, 1.3, 0.1], [-0.2, 1.0, 0.2], [0.1, 1.5, 0.2]] as V3[]) {
    const { med, ponta } = ik3(S, alvo, l, l, polo);
    ok(Math.abs(d(S, med) - l) < tol && Math.abs(d(med, ponta) - l) < tol && d(ponta, alvo) < tol, `ik3 alcançável: ossos ${l} m e a mão no alvo`);
  }
  const far = ik3(S, [3, 1.2, 0], l, l, polo); ok(d(S, far.ponta) <= 2 * l * 0.9851 && Math.abs(d(S, far.med) - l) < tol, "ik3 fora do alcance: a mão para no alcance e o osso 1 mantém o comprimento");
}
// 2) varredura de gestos em 3D: cotovelo contínuo (sem pop) e comprimento sempre constante
{
  const traj: Record<string, (u: number) => V3> = {
    "sobe ao lado": (u) => [0.34, 0.1 - 0.5 * u, 0.1], "cruza o corpo": (u) => [0.3 - 0.55 * u, -0.25, 0.22],
    "círculo à frente": (u) => [0.2 * Math.cos(u * 2 * Math.PI), -0.25 + 0.2 * Math.sin(u * 2 * Math.PI), 0.25], "acena por cima": (u) => [0.3 - 0.5 * u, 0.2 + 0.1 * Math.sin(u * Math.PI), 0.12],
    "passa por baixo": (u) => [0.05 + 0.25 * Math.cos(u * Math.PI), -0.3, 0.2 + 0.1 * Math.sin(u * Math.PI)],
  };
  for (const [nome, f] of Object.entries(traj)) for (const yaw of [0, 1.1, 2.6, -2.0]) {
    let prev: V3 | null = null, salto = 0, comp = 0;
    for (let i = 0; i <= 240; i++) {
      const j = juntas([0, 0, 0], { yaw, D: f(i / 240) }); comp = Math.max(comp, Math.abs(d(j.ombroD, j.cotoveloD) - M.ARM), Math.abs(d(j.cotoveloD, j.maoD) - M.ARM));
      if (prev) salto = Math.max(salto, d(j.cotoveloD, prev)); prev = j.cotoveloD;
    }
    ok(comp < 1e-6 && salto / M.ARM < 0.12, `braço 3D "${nome}" yaw ${yaw}: ossos constantes e salto do cotovelo ${(100 * salto / M.ARM).toFixed(1)} % (< 12 %)`);
  }
}
// 3) rotação rígida: girar o yaw não deforma o corpo (distâncias entre juntas iguais em qualquer yaw)
{
  const base = (yaw: number) => juntas([1, 0, 2], { yaw, fase: 0.3, modo: "stroll", D: [0.3, -0.1, 0.2], E: "pend" });
  const a = base(0), b = base(2.2);
  ok(Math.abs(d(a.ombroD, a.maoD) - d(b.ombroD, b.maoD)) < tol && Math.abs(d(a.peD, a.peE) - d(b.peD, b.peE)) < tol && Math.abs(d(a.pescoco, a.quadril) - d(b.pescoco, b.quadril)) < tol, "girar o yaw é rotação rígida (sem deformar)");
  const ys = [0, 0.7, 1.4, 2.1, 2.8, 3.5, 4.2, 5.0, 5.7, 6.28].map((y) => juntas([0, 0, 0], { yaw: y }).pescoco[1]);
  ok(Math.max(...ys) - Math.min(...ys) < tol, "a altura do corpo não muda ao girar (360°)");
}
// 4) caminhada: pé de apoio no chão, pé de balanço levanta, e a fase é periódica (0 = 1)
{
  let minY = 1, maxApoioY = 0, levanta = 0;
  for (let i = 0; i < 100; i++) { const j = juntas([0, 0, 0], { yaw: 0, fase: i / 100, modo: "stroll" }); minY = Math.min(minY, j.peD[1], j.peE[1]); levanta = Math.max(levanta, j.peD[1], j.peE[1]); maxApoioY = Math.max(maxApoioY, Math.min(j.peD[1], j.peE[1])); }
  ok(Math.abs(minY) < 1e-9, "algum pé está sempre no chão (y = 0)"); ok(maxApoioY < 1e-9, "o pé mais baixo nunca sai do chão");
  ok(levanta > 0.05 && levanta < 0.12, `o pé de balanço levanta ${(levanta * 100).toFixed(0)} cm no passeio (5-12 cm)`);
  const a = juntas([0, 0, 0], { yaw: 0.5, fase: 0, modo: "march" }), b = juntas([0, 0, 0], { yaw: 0.5, fase: 1, modo: "march" });
  ok(d(a.peD, b.peD) < 1e-9 && d(a.joelhoE, b.joelhoE) < 1e-9, "fase periódica: fase 0 e 1 dão o mesmo corpo");
  const j = juntas([0, 0, 0], { yaw: 0, fase: 0.17, modo: "march" }); ok(Math.abs(d(j.quadrilD, j.joelhoD) - M.LEG) < 1e-6 && Math.abs(d(j.joelhoD, j.peD) - M.LEG) < 1e-6, "ossos da perna constantes na caminhada");
  const par = juntas([0, 0, 0], { yaw: 0, fase: 0, modo: "stand" }); ok(par.peD[1] === 0 && par.peE[1] === 0 && Math.abs(par.peD[2]) < 1e-9, "parado: os dois pés no chão e lado a lado (parar é só parar, sem giro)");
}
// 5) vista da cabeça: troca só no ponto mais estreito (xs baixo), nunca com o card cheio
{
  let ant = vistaCabeca(0), pop = 0, minXs = 1;
  for (let i = 1; i <= 720; i++) { const v = vistaCabeca((i / 720) * 2 * Math.PI); minXs = Math.min(minXs, v.xs); if (v.vista !== ant.vista && Math.min(v.xs, ant.xs) >= 0.6) pop++; ant = v; }
  ok(pop === 0, "volta completa da câmera: nenhuma troca de vista com o card cheio (sem VIRA_SECO)"); ok(minXs >= 0.3, "o card nunca some (xs >= 0,3)");
  ok(vistaCabeca(0).vista === "frente" && vistaCabeca(1.5).vista === "lado" && vistaCabeca(3.1).vista === "costas", "frente / lado / costas pelo ângulo");
  ok(vistaCabeca(1.5).mirror === false && vistaCabeca(-1.5).mirror === true, "espelha o perfil conforme o lado da câmera");
}
console.log("rig3d.selftest ok");
