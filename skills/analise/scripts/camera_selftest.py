#!/usr/bin/env python3
"""Teste controlado do camera.py (origem a4 p2, caso 24): separa troca de cena, whip dentro do plano e salto real de câmera.
Uso: python3 -I camera_selftest.py   (mesmo venv do camera.py: opencv, numpy, scipy). Sai 1 se algum caso falhar.
  A corte seco, câmera parada        -> troca de cena marcada e mag ~0 (antes: 56,5 px/f falsos)
  B whip/pan dentro do mesmo plano   -> nada marcado, pico medido (> 20)
  C salto real de 120 px no plano    -> nada marcado, salto continua medido (> 50): o conserto não esconde salto
  D whip que atravessa um corte      -> só o quadro do corte é marcado; os dois lados do whip continuam medidos
Limite conhecido: troca entre duas cenas de paleta quase igual não é marcada (histograma igual) e o pico continua contando:
erro para o lado rigoroso, nunca esconde salto.
"""
import os, sys, json, subprocess, tempfile
import numpy as np, cv2
W, H = 1080, 1920
def cena(seed, base):
    r = np.random.default_rng(seed); im = np.full((H * 2, W * 2, 3), base, np.uint8)
    for _ in range(900):
        x, y = int(r.integers(0, W * 2)), int(r.integers(0, H * 2)); c = tuple(int(np.clip(v + r.integers(-50, 50), 0, 255)) for v in base)  # paleta própria da cena
        cv2.rectangle(im, (x, y), (x + int(r.integers(20, 160)), y + int(r.integers(20, 160))), c, -1)
    return cv2.GaussianBlur(im, (5, 5), 0)
A, B = cena(1, (60, 120, 200)), cena(2, (200, 80, 60))
crop = lambda im, x: im[480:480 + H, int(round(x)):int(round(x)) + W].copy()
def escreve(p, fr):
    vw = cv2.VideoWriter(p, cv2.VideoWriter_fourcc(*"mp4v"), 30, (W, H)); [vw.write(f) for f in fr]; vw.release()
d = tempfile.mkdtemp(prefix="camtest-"); x0 = 540
casos = {}
casos["A"] = [crop(A, x0)] * 30 + [crop(B, x0)] * 30
xs = [x0] * 20
for i in range(12): xs.append(xs[-1] + 50 * np.sin(np.pi * (i + 0.5) / 12) ** 2)
casos["B"] = [crop(A, x) for x in xs + [xs[-1]] * 20]
casos["C"] = [crop(A, x0)] * 30 + [crop(A, x0 + 120)] * 30
fr = [crop(A, x0)] * 20; x = x0
for i in range(10): x += 6 * (i + 1); fr.append(crop(A, x))
x = x0 + 400
for i in range(10): fr.append(crop(B, x)); x -= 6 * (10 - i)
casos["D"] = fr + [crop(B, x)] * 20
cam = os.path.join(os.path.dirname(os.path.abspath(__file__)), "camera.py")
res = {}
for k, f in casos.items():
    p = os.path.join(d, k + ".mp4"); escreve(p, f)
    subprocess.run([sys.executable, "-I", cam, p, "-o", p + ".json"], check=True, capture_output=True)
    res[k] = json.load(open(p + ".json"))
mx = lambda k, c="mag": max(r[c] for r in res[k]["por_frame"])
falha = 0
def ok(c, m):
    global falha; print(("ok   " if c else "FALHA"), m); falha += (not c)
ok(res["A"]["trocas_de_cena"] == [30] and mx("A") < 1 and mx("A", "mag_bruto") > 20, f"A corte seco: marcado {res['A']['trocas_de_cena']}, mag {mx('A'):.1f} (bruto {mx('A','mag_bruto'):.1f})")
ok(res["B"]["trocas_de_cena"] == [] and mx("B") > 20, f"B whip no plano: nada marcado, pico {mx('B'):.1f}")
ok(res["C"]["trocas_de_cena"] == [] and mx("C") > 50, f"C salto real: nada marcado, salto medido {mx('C'):.1f}")
dm = [r["mag"] for r in res["D"]["por_frame"]]
ok(res["D"]["trocas_de_cena"] == [30] and min(dm[27], dm[31]) > 15, f"D whip com corte: marcado {res['D']['trocas_de_cena']}, lados {dm[27]:.1f} / {dm[31]:.1f}")
sys.exit(1 if falha else 0)
