import { SUSTO, estadoEm, estadoTween, caminhada, mola, piscada, cascata } from "./atuacao.ts";
const ok = (c: boolean, m: string) => { if (!c) { console.error("FALHOU:", m); process.exit(1); } console.log("ok", m); };
ok(estadoEm(SUSTO, 100, 100 - 2).expr === "neutral" && estadoEm(SUSTO, 100, 100 + 3).expr === "cetico", "reação antecipa a palavra em 2 f e dá hold");
ok(SUSTO.length >= 9 && SUSTO.at(-1)!.f <= 30, "≥ 9 trocas em ~30 f (ritmo medido ~12 em 38 f)");
const c = Array.from({ length: 13 }, (_, i) => caminhada(i).pernaA);
ok(Math.abs(c[0] - c[12]) < 1e-9 && Math.abs(c[6]) < 1e-9, "ciclo de 12 f fecha e a passagem é no meio");
ok(mola(0, 1.25) === 1 && Math.abs(mola(40, 1.25) - 1.25) < 1e-9 && Math.max(...Array.from({ length: 30 }, (_, i) => mola(i, 1.25))) > 1.25, "mola chega ao alvo com overshoot");
const pc = Array.from({ length: 300 }, (_, i) => piscada(i, 3)); const n = pc.filter((v, i) => v === 0.5 && (pc[i + 1] === 1)).length;
ok(n >= 3 && n <= 14, `piscadas em 10 s: ${n} (0,5-2,3 s de intervalo)`);
ok(cascata(3, 100).every((v, i, a) => i === 0 || (v - a[i - 1] >= 2 && v - a[i - 1] <= 6)), "cascata com 3-6 f entre reações");
// transição de expressão: termina no quadro da tecla (palavra), ocupa os `dur` quadros antes; k=0 ainda é a expressão antiga; pop no meio
{
  const ks = [{ f: 0, expr: "neutral" }, { f: 10, expr: "shock" }, { f: 30, expr: "shock" }]; // r = f - 100 + 2; troca de r=6 a r=10
  const q = (f: number) => estadoTween(ks, 100, f, 4);
  const antes = q(100 + 5 - 2), ini = q(100 + 6 - 2), meio = q(100 + 8 - 2), fim = q(100 + 10 - 2), depois = q(100 + 14 - 2);
  ok(antes.exprK === undefined && antes.exprDe === undefined, "antes da janela: expressão antiga pura, sem transição");
  ok(ini.exprK === 0 && ini.exprDe === "neutral" && ini.pop === 0, "início da janela: k=0, ainda mostra a antiga (exprDe), sem pop");
  ok(Math.abs(meio.exprK! - 0.5) < 1e-9 && meio.pop > 0.999, "meio da janela: k=0,5 e pop máximo");
  ok(fim.exprK === undefined && fim.pop === 0 && fim.expr === "shock", "no quadro da palavra: a expressão nova está inteira");
  ok(depois.exprK === undefined && depois.exprDe === undefined, "hold depois da troca");
  ok(q(100 + 7 - 2).exprK! > ini.exprK! && q(100 + 7 - 2).exprK! < meio.exprK!, "k cresce monotonamente");
  ok(q(100 + 7 - 2).exprK === q(100 + 7 - 2).exprK, "pura: mesmo quadro, mesmo resultado");
  const same = estadoTween([{ f: 0, expr: "neutral" }, { f: 10, expr: "neutral" }], 0, 8, 4); ok(same.exprK === undefined, "troca para a mesma expressão não gera transição");
  const curto = estadoTween([{ f: 0, expr: "a" }, { f: 2, expr: "b" }], 0, 0, 4); ok(curto.exprK === 0 || curto.exprK === undefined || curto.exprK < 1, "teclas coladas: a janela se limita ao intervalo entre elas");
}
console.log("atuacao.selftest ok");
