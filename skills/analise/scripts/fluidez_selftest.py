#!/usr/bin/env python3
"""Self-test do fluidez.py v2: separa câmera de ator e detecta pop, com legenda excluída.

Uso: python3 -I fluidez_selftest.py   (venv com opencv-python-headless e numpy)
Cenas sintéticas 270x480, 60 q:
  A) fundo texturizado em pan constante + quadrado andando suave  -> câmera móvel, ator ativo, 0 pops
  B) igual a A, mas o quadrado teleporta no quadro 30              -> >= 1 pop perto de f30
  C) fundo parado + legenda piscando na faixa 0,69-0,72 excluída   -> câmera parada, legenda não vira ator
"""
import os, sys, json, subprocess, tempfile
import numpy as np, cv2

AQUI = os.path.dirname(os.path.abspath(__file__))
W, H, N = 270, 480, 60
rng = np.random.default_rng(7)
TEX = cv2.GaussianBlur((rng.random((H, W * 3)) * 255).astype(np.uint8), (0, 0), 2)


def cena(path, pan, teleporte=False, legenda=False):
    vw = cv2.VideoWriter(path, cv2.VideoWriter_fourcc(*"mp4v"), 30, (W, H))
    for f in range(N):
        x0 = int(f * pan)
        img = cv2.cvtColor(TEX[:, x0:x0 + W].copy(), cv2.COLOR_GRAY2BGR)
        cx = 60 + f * 2 + (60 if teleporte and f >= 30 else 0)
        cv2.rectangle(img, (cx, 150), (cx + 50, 260), (255, 255, 255), -1)
        cv2.circle(img, (cx + 25, 200), 10, (0, 0, 0), -1)
        if legenda and f % 4 < 2:
            cv2.putText(img, "LEGENDA", (40, int(0.71 * H)), cv2.FONT_HERSHEY_SIMPLEX, 0.9, (0, 255, 255), 2)
        vw.write(img)
    vw.release()


def roda(path, *extra):
    out = path + ".json"
    subprocess.run([sys.executable, "-I", os.path.join(AQUI, "fluidez.py"), path, "-o", out, "--largura", str(W), *extra],
                   check=True, capture_output=True)
    return json.load(open(out))


falhas = []
with tempfile.TemporaryDirectory() as d:
    A, B, C = (os.path.join(d, n + ".mp4") for n in "ABC")
    cena(A, 2)
    cena(B, 2, teleporte=True)
    cena(C, 0, legenda=True)
    ra, rb, rc = roda(A), roda(B), roda(C, "--excluir", "0.66,0.75")
    if ra["camera"]["mag_mediana"] < 1.0: falhas.append(f"A: câmera devia andar ({ra['camera']})")
    if ra["ator_ativo_pct"] < 50: falhas.append(f"A: ator devia estar ativo ({ra['ator_ativo_pct']})")
    if ra["pops"] != 0: falhas.append(f"A: não devia haver pop ({ra['pops_quadros']})")
    if not any(28 <= p["f"] <= 32 for p in rb["pops_quadros"]): falhas.append(f"B: pop em f30 não detectado ({rb['pops_quadros']})")
    if rc["camera"]["camera_parada_pct"] < 90: falhas.append(f"C: câmera devia estar parada ({rc['camera']})")
    if rc["pops"] != 0: falhas.append(f"C: legenda excluída virou pop ({rc['pops_quadros']})")
    print(f"A cam {ra['camera']['mag_mediana']} ativo {ra['ator_ativo_pct']}% pops {ra['pops']} | "
          f"B pops {[p['f'] for p in rb['pops_quadros']]} | C parada {rc['camera']['camera_parada_pct']}% pops {rc['pops']}")
print("OK" if not falhas else "FALHA:\n- " + "\n- ".join(falhas))
sys.exit(1 if falhas else 0)
