// bun skills/animacao/scripts/rosto-analise.selftest.mjs
import { analisar, reprova, serie, ALVO } from "./rosto-analise.mjs";
const ok = (c, m) => { if (!c) { console.error("FALHOU:", m); process.exit(1); } console.log("ok", m); };
const quadro = (f, cw, extra = {}) => [f, { f, shot: extra.shot ?? "s1", a: [{ id: "a", vis: true, sx: 0.5, cw }, { id: "b", vis: true, sx: 0.2, cw: cw / 3 }] }];
const Q = (xs) => new Map(xs.map(([f, cw, e]) => quadro(f, cw, e)));
const wide = Q(Array.from({ length: 300 }, (_, f) => [f, 0.12]));
ok(reprova(analisar(wide)), "plano aberto o vídeo todo (12 %): reprova gancho e pico");
ok(analisar(wide).falhas.length === 2, "duas falhas: ROSTO_GANCHO e ROSTO_PICO");
const bom = Q(Array.from({ length: 300 }, (_, f) => [f, f < 60 ? 0.12 + 0.0055 * f : f < 180 ? 0.15 : 0.46]));   // 0,45 aos 6 s e 0,46 depois
ok(!reprova(analisar(bom)), "close >= 35 % no gancho e >= 45 % no pico: aprova");
const sóTarde = Q(Array.from({ length: 300 }, (_, f) => [f, f > 200 ? 0.47 : 0.12]));
const r = analisar(sóTarde); ok(r.falhas.length === 1 && r.falhas[0].k === "ROSTO_GANCHO", "close só depois dos 6 s (como o a4): falha só o gancho");
ok(analisar(Q([[0, 0.5, {}]])).gancho.cw === 0.5 && analisar(Q([[0, 0.5]])).falhas.length === 0, "quadro 0 com 50 %: aprova");
ok(!reprova(analisar(wide, { dispensa: "objeto-herói (trem)" })) && analisar(wide, { dispensa: "objeto-herói (trem)" }).dispensa === "objeto-herói (trem)", "dispensa com motivo não reprova e fica registrada");
ok(reprova(analisar(wide, { dispensa: "   " })), "dispensa sem motivo não vale");
const fora = new Map([[0, { f: 0, shot: "s", a: [{ id: "a", vis: true, sx: 1.6, cw: 0.9 }, { id: "b", vis: false, sx: 0.5, cw: 0.9 }] }]]);
ok(serie(fora)[0].cw === 0, "ator fora do quadro ou invisível não conta");
ok(ALVO.gancho === 0.35 && ALVO.pico === 0.45, "alvos calibrados nas referências");
console.log("rosto-analise.selftest ok");
