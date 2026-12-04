#!/usr/bin/env python3
"""Fluidez de atuação separada da câmera (v2, revisão de 2026-11-26).

Uso:
  python3 -I fluidez.py <video> [-o fluidez.json] [--cortes cortes.json|shots.json] [--legendas legendas.json]
                        [--excluir y0,y1 ...] [--largura 270] [--janela 3] [--por-quadro]

O que mede, por quadro, sem modelo e sem scene graph:
1. fluxo óptico denso (Farneback) no quadro inteiro, em escala reduzida;
2. a CÂMERA como movimento global: afim parcial (translação + zoom + rotação) ajustado por RANSAC aos vetores de fluxo;
3. o ATOR como o resíduo: pixels cujo fluxo difere do movimento da câmera (movimento próprio). Vale para câmera parada
   (referências 2D) e para câmera em movimento (cartoon-3d), sem depender de onde o personagem está na tela.

Excluídos da medida: a faixa de legenda (de legendas.json -> "faixa", com margem de 0,03, ou --excluir y0,y1 em fração da
altura) e as janelas de ±N quadros em volta de cada corte/dissolve (cortes.json do vf analyze ou shots.json do vf qa).
A aceleração nunca atravessa um corte.

Saída (px por quadro na resolução ORIGINAL):
- camera.mag_mediana / camera_parada_pct: quanto a câmera anda;
- ator.mag_mediana: velocidade típica dos pixels que se movem por conta própria;
- energia = soma do resíduo dos pixels ativos / área útil (px/q): movimento próprio ponderado pela área, robusto a poucos pixels;
- ator.acel_mediana / ator.acel_p95: variação da energia entre quadros (mudança de velocidade);
- ator.area_mediana_pct: fração do quadro com movimento próprio;
- ator_ativo_pct: quadros válidos com movimento próprio relevante (área >= 0,5 % e mag >= limiar);
- pops / pops_por_min / pops_quadros: aceleração da energia > --pop-min e > 4x a mediana local (±5 q) — o "pop" de articulação.
  A velocidade é média móvel de --suavizar quadros (padrão 2) para não punir animação em dois quadros ("on twos").
  Só pixels com textura (gradiente > --textura) entram: fluxo em área lisa/escura é ruído.

Quadros com câmera > --salto-camera (padrão 25 px/q) são tratados como transição não listada (whip, corte perdido) e saem
com ±janela; a lista vai em "transicoes_nao_listadas" para conferência na folha.

Pops são CANDIDATOS, não nota: na conferência de 2026-11-26 os maiores pops vieram de luz piscando (referência f566) e de
panfletos/FX voando (a4 p1 f1486), não de articulação. Abra cada pop na folha antes de afirmar defeito de atuação.

Limites conhecidos: paralaxe forte (camadas 3D muito separadas) aparece como resíduo; FX e partículas contam como movimento
próprio; legenda não declarada contamina. Compare só com referência do MESMO perfil e abra os quadros dos pops.
Requer opencv-python-headless e numpy (venv em tests/skills/.venv). Teste: fluidez_selftest.py.
"""
import json, argparse
import numpy as np, cv2

ap = argparse.ArgumentParser()
ap.add_argument("video")
ap.add_argument("-o")
ap.add_argument("--cortes", help="cortes.json (vf analyze) ou shots.json (vf qa)")
ap.add_argument("--legendas", help="legendas.json (vf analyze): exclui a faixa de legenda")
ap.add_argument("--excluir", action="append", default=[], help="faixa y0,y1 em fração da altura (repetível)")
ap.add_argument("--largura", type=int, default=270)
ap.add_argument("--janela", type=int, default=3, help="quadros ignorados antes/depois de cada corte")
ap.add_argument("--limiar", type=float, default=0.6, help="resíduo mínimo (px/q na escala de análise) para contar como ator")
ap.add_argument("--textura", type=float, default=12.0, help="gradiente mínimo (0-255) para confiar no fluxo do pixel")
ap.add_argument("--suavizar", type=int, default=2, help="média móvel da velocidade do ator (2 = tolera animação em dois quadros)")
ap.add_argument("--salto-camera", type=float, default=25.0, help="câmera acima disto (px/q) = transição não listada: sai da medida com ±janela")
ap.add_argument("--pop-min", type=float, default=0.5, help="aceleração mínima da energia do ator (px/q) para contar pop")
ap.add_argument("--por-quadro", action="store_true", help="grava a série por quadro no JSON")
a = ap.parse_args()


def ler_cortes(path, janela):
    if not path:
        return set()
    d = json.load(open(path))
    marcos = []
    if "cortes" in d:  # vf analyze
        for c in d["cortes"]:
            f = int(c["frame"])
            tipo = str(c.get("tipo", ""))
            if tipo.startswith("dissolve") and " " in tipo:
                try:
                    f0, f1 = (int(x) for x in tipo.split(" ", 1)[1].split("-"))
                    marcos.append((f0, f1))
                    continue
                except ValueError:
                    pass
            marcos.append((f, f))
    elif "shots" in d:  # vf qa / vf frames
        for s in d["shots"][1:]:
            marcos.append((int(s["a"]), int(s["a"])))
    ruins = set()
    for f0, f1 in marcos:
        ruins.update(range(f0 - janela, f1 + janela + 1))
    return ruins


ruins = ler_cortes(a.cortes, a.janela)
faixas = []
if a.legendas:
    lf = json.load(open(a.legendas)).get("faixa")
    if lf:
        faixas.append((max(0.0, lf[0] - 0.03), min(1.0, lf[1] + 0.03)))
for e in a.excluir:
    y0, y1 = (float(x) for x in e.split(","))
    faixas.append((y0, y1))

cap = cv2.VideoCapture(a.video)
W0 = cap.get(cv2.CAP_PROP_FRAME_WIDTH) or 1080
H0 = cap.get(cv2.CAP_PROP_FRAME_HEIGHT) or 1920
fps = cap.get(cv2.CAP_PROP_FPS) or 30
w = a.largura
h = int(round(H0 * w / W0))
scale = W0 / w

mask = np.ones((h, w), bool)
for y0, y1 in faixas:
    mask[int(y0 * h):int(np.ceil(y1 * h)), :] = False
ys, xs = np.mgrid[0:h, 0:w].astype(np.float32)
amostra = (ys.astype(int) % 6 == 0) & (xs.astype(int) % 6 == 0) & mask
pts = np.stack([xs[amostra], ys[amostra]], 1).astype(np.float32)

prev = None
rows = []
i = 0
while True:
    ok, fr = cap.read()
    if not ok:
        break
    g = cv2.cvtColor(cv2.resize(fr, (w, h), interpolation=cv2.INTER_AREA), cv2.COLOR_BGR2GRAY)
    if prev is not None and i not in ruins:
        flow = cv2.calcOpticalFlowFarneback(prev, g, None, 0.5, 3, 15, 3, 5, 1.2, 0)
        dst = pts + flow[amostra]
        M, _ = cv2.estimateAffinePartial2D(pts, dst, method=cv2.RANSAC, ransacReprojThreshold=1.0)
        if M is None:
            M = np.array([[1, 0, 0], [0, 1, 0]], np.float32)
        px = M[0, 0] * xs + M[0, 1] * ys + M[0, 2] - xs
        py = M[1, 0] * xs + M[1, 1] * ys + M[1, 2] - ys
        cam = np.sqrt(px ** 2 + py ** 2)
        rmag = np.sqrt((flow[..., 0] - px) ** 2 + (flow[..., 1] - py) ** 2)
        gx = cv2.Sobel(g, cv2.CV_32F, 1, 0, ksize=3)
        gy = cv2.Sobel(g, cv2.CV_32F, 0, 1, ksize=3)
        conf = mask & (np.sqrt(gx ** 2 + gy ** 2) > a.textura)
        ativo = (rmag > a.limiar) & conf
        area = float(ativo.sum()) / float(mask.sum())
        amag = float(np.median(rmag[ativo])) if ativo.sum() >= 20 else 0.0
        rows.append({"f": i, "t": round(i / fps, 3), "cam": round(float(np.median(cam[mask])) * scale, 3),
                     "ator": round(amag * scale, 3), "area": round(100 * area, 2),
                     "energia": round(float(rmag[ativo].sum()) / float(mask.sum()) * scale, 4)})
    prev = g
    i += 1
cap.release()

saltos = sorted(r["f"] for r in rows if r["cam"] > a.salto_camera)
fora = {f + d for f in saltos for d in range(-a.janela, a.janela + 1)}
rows = [r for r in rows if r["f"] not in fora]
validos = {r["f"]: r for r in rows}
k = max(1, a.suavizar)
vel = {}
for f in validos:
    jan = [validos[f - j]["energia"] for j in range(k) if f - j in validos]
    if len(jan) == k:
        vel[f] = sum(jan) / k
acel = [(f, abs(vel[f] - vel[f - 1])) for f in sorted(vel) if f - 1 in vel]
amap = dict(acel)
pops = []
for f, x in acel:
    viz = [amap[k] for k in range(f - 5, f + 6) if k != f and k in amap]
    if len(viz) >= 4 and x > a.pop_min and x > 4 * max(float(np.median(viz)), a.pop_min / 8):
        pops.append({"f": f, "t": round(f / fps, 3), "acel": round(x, 2)})


def p(v, q):
    return round(float(np.percentile(v, q)), 3) if v else 0.0


av = [x for _, x in acel]
cam = [r["cam"] for r in rows]
area = [r["area"] for r in rows]
ativos = [r for r in rows if r["area"] >= 0.5 and r["ator"] >= a.limiar * scale]
dur_valida = len(rows) / fps
saida = {
    "video": a.video, "versao": 2, "fps": fps, "quadros_total": i, "quadros_validos": len(rows),
    "excluidos_por_corte": len([f for f in ruins if 0 <= f < i]), "transicoes_nao_listadas": saltos, "faixas_excluidas": faixas, "largura_analise": w,
    "camera": {"mag_mediana": p(cam, 50), "mag_p90": p(cam, 90),
               "camera_parada_pct": round(100 * sum(1 for x in cam if x < 0.3) / max(1, len(cam)), 1)},
    "ator": {"mag_mediana": p([r["ator"] for r in ativos], 50), "energia_mediana": p([r["energia"] for r in rows], 50), "acel_mediana": p(av, 50), "acel_p95": p(av, 95),
             "area_mediana_pct": p(area, 50)},
    "ator_ativo_pct": round(100 * len(ativos) / max(1, len(rows)), 1),
    "pops": len(pops), "pops_por_min": round(60 * len(pops) / max(dur_valida, 1e-6), 2),
    "pops_quadros": pops[:60],
    "nota": "ator = movimento próprio (resíduo do fluxo depois de tirar a câmera); compare só com referência do mesmo perfil",
}
if a.por_quadro:
    saida["por_quadro"] = rows
texto = json.dumps(saida, indent=1, ensure_ascii=False)
if a.o:
    with open(a.o, "w") as fh:
        fh.write(texto)
    print(f"{a.o}: {len(rows)}/{i} quadros válidos | câmera parada {saida['camera']['camera_parada_pct']}% | "
          f"ator ativo {saida['ator_ativo_pct']}% | acel p95 {saida['ator']['acel_p95']} | pops/min {saida['pops_por_min']}")
else:
    print(texto)
