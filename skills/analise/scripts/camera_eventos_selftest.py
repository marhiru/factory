#!/usr/bin/env python3
"""Testes da segmentação de eventos (camera_eventos.py, a4 caso 42). python3 -I camera_eventos_selftest.py ; sai 1 se falhar."""
import os, sys, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from camera_eventos import eventos, criterios
falha = 0
def ok(c, m):
    global falha; print(("ok   " if c else "FALHA"), m); falha += (not c)
base = lambda n: np.full(n, 3.0)
def bump(s, c, w, h): x = np.arange(len(s)); s += h * np.exp(-0.5 * ((x - c) / w) ** 2); return s
G = lambda ev: [e for e in ev if e["tipo"] == "glide"]; W = lambda ev: [e for e in ev if e["tipo"] == "whip"]
# 1 glide longo único continua longo e reprova a duração (não é cortado por ninguém)
s = bump(base(300), 150, 18, 14); ev = eventos(s)
ok(len(G(ev)) == 1 and G(ev)[0]["larg"] > 38 and not dict((n, k) for n, k, _ in criterios(s, ev))["glide dur 22-38 f"], f"glide longo único: 1 evento de {G(ev)[0]['larg']} f, reprova duração")
# 2 dois eventos separados por vale fundo medem separado
s = bump(bump(base(300), 110, 6, 13), 170, 6, 12); ev = eventos(s)
ok(len(G(ev)) == 2, f"dois glides separados por vale: {len(G(ev))} eventos")
# 3 pico duplo do mesmo evento (vale raso) conta uma vez
s = bump(bump(base(300), 140, 7, 10), 152, 7, 10); ev = eventos(s)
ok(len(ev) == 1, f"pico duplo do mesmo evento: {len(ev)} evento(s)")
# 4 glide fraco junto a whip forte não atravessa o whip (caso real a4: glide 7,2 ao lado de whip 52)
s = base(400); s = bump(s, 120, 2.2, 49); s = bump(s, 170, 14, 4.5); ev = eventos(s); ev0 = eventos(s, nova=False)
g = [e for e in G(ev) if abs(e["pico_i"] - 170) < 20]; g0 = [e for e in G(ev0) if abs(e["pico_i"] - 170) < 20]
ok(bool(g) and g[0]["lo"] > 125 and len(W(ev)) == 1, f"glide fraco não atravessa o whip: nova [{g[0]['lo'] if g else '?'}-{g[0]['hi'] if g else '?'}] (antiga [{g0[0]['lo'] if g0 else '?'}-{g0[0]['hi'] if g0 else '?'}])")
# 5 whip que atravessa um corte conta UM evento (vale no corte não separa)
s = base(300); s = bump(s, 146, 2.0, 55); s = bump(s, 155, 2.0, 50); s[150] = 20; ev = eventos(s, trocas=[150]); evs = eventos(s, trocas=[])
ok(len([e for e in ev if e["pico"] >= 35]) == 1, f"transição através de corte: {len([e for e in ev if e['pico'] >= 35])} evento (sem marcar o corte seriam {len([e for e in evs if e['pico'] >= 35])})")
# 6 corte seco (quadro já interpolado pelo camera.py, fluxo baixo dos dois lados) não cria whip
s = base(200); ev = eventos(s, trocas=[100]); ok(len(W(ev)) == 0, "corte seco sem movimento não cria whip")
# 7 salto real (1 quadro a 71 px/q) continua detectado e reprova o pico do whip
s = base(300); s[150] = 71; s[151] = 40; ev = eventos(s); c = dict((n, k) for n, k, _ in criterios(s, ev))
ok(len(W(ev)) == 1 and not (c["whip pico 40-60"] and c["whip dur 9-14 f"]), "salto real de 1 quadro: whip detectado e reprovado")
# 8 whip rápido demais (6 f, 110 px/q) continua reprovando
s = bump(base(300), 150, 1.4, 107); ev = eventos(s); c = dict((n, k) for n, k, _ in criterios(s, ev))
ok(len(W(ev)) == 1 and not c["whip pico 40-60"], f"whip curto e forte demais: reprova (larg {W(ev)[0]['larg'] if W(ev) else '?'}, pico {W(ev)[0]['pico']:.0f})")
# 9 whip válido isolado mede igual nas duas segmentações
s = bump(base(300), 150, 2.4, 50); a1, a0 = W(eventos(s)), W(eventos(s, nova=False))
ok(len(a1) == len(a0) == 1 and a1[0]["larg"] == a0[0]["larg"], f"whip isolado: nova e antiga iguais ({a1[0]['larg']} f)")
# 10 glide distinto logo depois de um whip (só encosta) continua separado do whip
s = base(400); s = bump(s, 150, 2.2, 47); s = bump(s, 185, 12, 22); ev = eventos(s, trocas=[154])
ok(len(W(ev)) == 1 and len(G(ev)) >= 1, f"glide que só encosta no whip continua separado: {len(W(ev))} whip + {len(G(ev))} glide")
sys.exit(1 if falha else 0)
