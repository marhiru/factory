// Teste representativo da regressão de contatos e da física de atuação (casos reais do a4, revisão r7):
// node --experimental-strip-types contatos.selftest.ts
import { checar, reprova, type Caixa } from "./contatos.ts";
import { segue, curso, atraso, peso } from "./fisica.ts";
const ok = (c: boolean, m: string) => { if (!c) { console.error("FALHOU:", m); process.exit(1); } console.log("ok", m); };
const chaoPlano = () => 0;
// salão: mesa 2,2 x 1,0 m (tampo 0,78) centrada em (1,0; -2,6); r6 punha a dama em z -2,1 (plano da borda da frente) e a Maria a 10 cm da borda de trás
const mesa: Caixa = { n: "mesa", min: [-0.1, 0, -3.1], max: [2.1, 0.78, -2.1] };
ok(reprova(checar([{ id: "dama", x: 1.35, y: 0, z: -2.1, r: 0.34, h: 1.7 }], [mesa], chaoPlano)), "dama no plano da borda da mesa reprova (era o 'picotado' do frame 590)");
ok(!reprova(checar([{ id: "maria", x: -0.6, y: 0, z: -2.78, r: 0.36, h: 1.75 }, { id: "dama", x: -1.36, y: 0, z: -3.6, r: 0.34, h: 1.7 }], [mesa], chaoPlano)), "layout r7 (cabeceira + atrás do ombro) passa");
// pilha de panfletos: folhas de 3 cm não são 'sólido', mas o raio de chão pega o topo: andar por cima/dentro reprova
const pilha = (x: number, z: number) => (Math.abs(x + 1.6) < 0.21 && Math.abs(z + 1.3) < 0.15 ? 0.27 : 0);
ok(reprova(checar([{ id: "panfleteiro", x: -1.6, y: 0, z: -1.3, r: 0.17, h: 1.5 }], [], pilha)), "passar por dentro da pilha de panfletos reprova (pé 27 cm abaixo do topo)");
// pulo: flutuar é aviso, não reprova
ok(!reprova(checar([{ id: "crianca", x: 0, y: 0.045, z: 0, r: 0.2, h: 1.2 }], [], chaoPlano)), "pulinho de 4,5 cm não reprova");
// dois atores no mesmo lugar
ok(reprova(checar([{ id: "a", x: 0, y: 0, z: 0, r: 0.2, h: 1.7 }, { id: "b", x: 0.1, y: 0, z: 0.05, r: 0.2, h: 1.7 }], [], chaoPlano)), "atores sobrepostos reprovam");
// física: pura no tempo (ordem de avaliação não muda nada), antecipação contrária, overshoot e atraso
const x = (t: number) => curso(t, 1, 2, 0, 1, { ant: 0.08, over: 0.06 });
ok(x(0.93) < 0 && Math.max(...Array.from({ length: 60 }, (_, i) => x(2 + i / 60))) > 1, "curso antecipa ao contrário e passa do alvo");
const a1 = segue(x, 1.6), a2 = (segue(x, 3), segue(x, 1.6));
ok(a1 === a2, "mola é função pura do tempo (render fora de ordem/paralelo dá o mesmo quadro)");
ok(atraso(x, 1.5) < 0 && Math.abs(atraso(x, 5)) < 1e-3, "pano/cabeça atrasam no movimento e assentam no fim");
const p = peso(x, 1.2), q = peso(x, 2.1);
ok(Math.sign(p.tilt) !== Math.sign(q.tilt) && p.tilt !== 0, "transferência de peso: inclina ao arrancar e ao contrário ao frear");
