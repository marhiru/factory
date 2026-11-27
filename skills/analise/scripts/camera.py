#!/usr/bin/env python3
"""Câmera de um vídeo, medida por fluxo óptico denso (reverso de câmera 3D).

Uso: python3 -I camera.py ref/<slug>/source.mp4 [-o ref/<slug>/camera.json] [--cortes ref/<slug>/cortes.json]
Requer: opencv-python-headless, numpy (venv). Não faz parte do binário vf.

Por frame (unidades já em px da largura 1080, por frame a 30 fps):
  tx, ty   translação do fundo dominante (RANSAC afim parcial)
  zoom     variação de escala por frame em % (dolly/push-in > 0)
  rot      rotação em graus/frame (roll / orbita)
  par      paralaxe = |fluxo do terço de baixo| / |fluxo do terço de cima| (câmera 3D real >> 1 em trucks)
  inv      1 se o fluxo do centro tem sinal oposto ao da borda em x (orbita em torno do sujeito)
  mag      magnitude média do fluxo
  sharp    variância do Laplaciano normalizada pela mediana do plano (queda = motion blur)
Máscara: faixa de legenda (0,60-0,80 da altura) e topo (0-0,07: marca d'água/HUD).

Troca de cena (origem a4 p2, caso 24): entre duas imagens de cenas diferentes o fluxo óptico não tem correspondência e devolve
uma "velocidade" sem sentido (teste controlado: corte seco com câmera parada mede 56,5 px/f num quadro). Um quadro só é marcado
como troca de cena se as DUAS provas concordarem: histograma HSV muda (correlação < 0,6) E o fluxo não explica a imagem nova
(resíduo do warp >= 0,9 da diferença bruta). Salto de câmera dentro da mesma cena mantém o histograma (0,79-0,99 nos casos
reais reprovados) e continua medido. Só o quadro marcado ISOLADO (corte de 1 quadro) tem `mag` trocado pela média dos vizinhos; sequências (dissolve/dip) ficam brutas; `mag_bruto`, `hist` e
`resid` ficam no JSON e os quadros são listados na saída. Teste: camera_selftest.py.
"""
import sys, json, argparse
import numpy as np, cv2

ap = argparse.ArgumentParser()
ap.add_argument("video"); ap.add_argument("-o"); ap.add_argument("--cortes")
ap.add_argument("--w", type=int, default=270)
ap.add_argument("--confere", action="store_true", help="compara com os alvos cartoon-3d (skills/animacao/escopos/cartoon-3d.md); sai 1 se reprovar")
a = ap.parse_args()

cap = cv2.VideoCapture(a.video)
fps = cap.get(cv2.CAP_PROP_FPS) or 30
W0 = cap.get(cv2.CAP_PROP_FRAME_WIDTH)
w = a.w; k = W0 / w                      # fator para px do vídeo original
rows = []
prev = None; i = 0; hprev = None
HIST_CORTE, RESID_CORTE = 0.6, 0.9
while True:
    ok, fr = cap.read()
    if not ok: break
    g = cv2.cvtColor(cv2.resize(fr, (w, int(fr.shape[0] * w / fr.shape[1])), interpolation=cv2.INTER_AREA), cv2.COLOR_BGR2GRAY)
    h = g.shape[0]
    lap = cv2.Laplacian(g, cv2.CV_32F).var()
    hsv = cv2.cvtColor(cv2.resize(fr, (w, int(fr.shape[0] * w / fr.shape[1])), interpolation=cv2.INTER_AREA), cv2.COLOR_BGR2HSV)
    hist = cv2.calcHist([hsv], [0, 1], None, [32, 32], [0, 180, 0, 256]); cv2.normalize(hist, hist)
    if prev is not None:
        fl = cv2.calcOpticalFlowFarneback(prev, g, None, 0.5, 4, 21, 3, 7, 1.5, 0)
        m = np.ones((h, w), bool); m[int(.60*h):int(.80*h)] = False; m[:int(.07*h)] = False
        ys, xs = np.mgrid[0:h:6, 0:w:6]
        sel = m[ys, xs]
        p0 = np.stack([xs[sel], ys[sel]], 1).astype(np.float32)
        d = fl[ys[sel], xs[sel]]
        M, inl = cv2.estimateAffinePartial2D(p0, p0 + d, method=cv2.RANSAC, ransacReprojThreshold=1.0)
        if M is None: M = np.array([[1,0,0],[0,1,0]], float)
        sc = float(np.hypot(M[0,0], M[1,0])); rot = float(np.degrees(np.arctan2(M[1,0], M[0,0])))
        # translação medida no centro do quadro (afim parcial: tx,ty são do canto (0,0)); remove componente de escala
        cx, cy = w/2, h/2
        tx = float(M[0,0]*cx + M[0,1]*cy + M[0,2] - cx); ty = float(M[1,0]*cx + M[1,1]*cy + M[1,2] - cy)
        mag = np.hypot(fl[...,0], fl[...,1])
        top = mag[int(.07*h):int(.33*h)].mean(); bot = mag[int(.67*h):].mean()
        par = float(bot / (top + 1e-3))
        c = fl[int(.35*h):int(.6*h), int(.3*w):int(.7*w), 0].mean()
        e = np.r_[fl[int(.35*h):int(.6*h), :int(.15*w), 0].ravel(), fl[int(.35*h):int(.6*h), int(.85*w):, 0].ravel()].mean()
        inv = int(c*e < 0 and abs(c) > .15 and abs(e) > .15)
        hc = float(cv2.compareHist(hprev, hist, cv2.HISTCMP_CORREL)); resid = None; corte = False
        if hc < HIST_CORTE:  # candidato a troca de cena: o fluxo explica a imagem nova? (warp do quadro anterior pelo fluxo de volta)
            flb = cv2.calcOpticalFlowFarneback(g, prev, None, 0.5, 4, 21, 3, 7, 1.5, 0)
            gx, gy = np.meshgrid(np.arange(w, dtype=np.float32), np.arange(h, dtype=np.float32))
            wp = cv2.remap(prev, gx + flb[..., 0], gy + flb[..., 1], cv2.INTER_LINEAR).astype(np.float32)
            resid = float(np.abs(wp - g)[m].mean() / (np.abs(prev.astype(np.float32) - g)[m].mean() + 1e-3)); corte = resid >= RESID_CORTE
        rows.append(dict(f=i, tx=tx*k, ty=ty*k, zoom=(sc-1)*100, rot=rot, par=par, inv=inv, mag=float(mag.mean())*k, mag_bruto=float(mag.mean())*k, lap=float(lap),
                         hist=hc, resid=resid, corte_cena=corte))
    prev = g; hprev = hist; i += 1
cap.release()
# quadros de troca de cena: fluxo sem correspondência -> média dos vizinhos válidos (o bruto fica em mag_bruto)
# só o corte ISOLADO (1 quadro, vizinhos válidos dos dois lados) é trocado: sequências (dissolve/dip/borrão) ficam brutas e listadas
iso = lambda j: rows[j]["corte_cena"] and 0 < j < len(rows) - 1 and not rows[j - 1]["corte_cena"] and not rows[j + 1]["corte_cena"]
cortes_cena = [r["f"] for j, r in enumerate(rows) if iso(j)]
seq_invalida = [r["f"] for j, r in enumerate(rows) if r["corte_cena"] and not iso(j)]
for j, r in enumerate(rows):
    if iso(j): r["mag"] = float((rows[j - 1]["mag"] + rows[j + 1]["mag"]) / 2); r["tx"] = r["ty"] = r["zoom"] = r["rot"] = 0.0

# cortes -> planos
cut = [0]
if a.cortes:
    try:
        cj = json.load(open(a.cortes)); lst = cj["cortes"] if isinstance(cj, dict) else cj
        cut += [int(c["frame"]) for c in lst]
    except Exception as ex: print("cortes ignorados:", ex, file=sys.stderr)
cut = sorted(set(cut)) + [i]
def stats(seg):
    if not seg: return None
    A = lambda n: np.array([r[n] for r in seg])
    tx, ty, z, rt, par, mag, lap = A("tx"), A("ty"), A("zoom"), A("rot"), A("par"), A("mag"), A("lap")
    # sharp relativa: frames em alta velocidade vs mediana (queda = motion blur)
    hi = mag > np.percentile(mag, 80); lo = mag < np.percentile(mag, 40)
    blur = float(1 - np.median(lap[hi]) / (np.median(lap[lo]) + 1e-6)) if hi.any() and lo.any() else 0.0
    n = len(seg); t = n / fps
    net = dict(tx=float(tx.sum()), ty=float(ty.sum()), zoom=float(z.sum()), rot=float(rt.sum()))
    dom = max(("trucking" if abs(net["tx"]) > abs(net["ty"]) else "pedestal/tilt", max(abs(net["tx"]), abs(net["ty"]))/4),
              ("dolly" + ("-in" if net["zoom"] > 0 else "-out"), abs(net["zoom"]) * 12),
              ("roll", abs(net["rot"]) * 20), key=lambda x: x[1])
    pk = int(np.argmax(mag))
    return dict(frames=n, dur=round(t,2), net={k_: round(v,1) for k_, v in net.items()},
                mag_med=round(float(np.median(mag)),1), mag_p95=round(float(np.percentile(mag,95)),1), mag_max=round(float(mag.max()),1),
                par_med=round(float(np.median(par)),2), orbita_frac=round(float(np.mean([r["inv"] for r in seg])),2),
                blur_hi=round(blur,2), dominante=dom[0], pico_em=seg[pk]["f"], parado=round(float(np.mean(mag < 0.5)),3))
planos = []
for a_, b_ in zip(cut[:-1], cut[1:]):
    seg = [r for r in rows if a_ < r["f"] <= b_ - 1]
    s = stats(seg)
    if s: s["ini"] = a_; s["fim"] = b_; planos.append(s)
out = dict(video=a.video, fps=fps, frames=i, planos=planos, trocas_de_cena=cortes_cena, fluxo_invalido_sequencia=seq_invalida, por_frame=[{k_: (round(v,3) if isinstance(v,float) else v) for k_, v in r.items()} for r in rows])
o = a.o or a.video.rsplit("/",1)[0] + "/camera.json"
json.dump(out, open(o, "w"))
for p in planos:
    print(f"{p['ini']:5d}-{p['fim']:5d} {p['dur']:5.1f}s {p['dominante']:14s} net tx{p['net']['tx']:7.0f} ty{p['net']['ty']:7.0f} z{p['net']['zoom']:6.1f}% rot{p['net']['rot']:5.1f}° | mag med {p['mag_med']:5.1f} p95 {p['mag_p95']:5.1f} max {p['mag_max']:5.1f} | par {p['par_med']:.2f} orb {p['orbita_frac']:.2f} blur {p['blur_hi']:.2f}")
print("->", o)
print("trocas de cena isoladas (fluxo sem correspondência, mag = média dos vizinhos; bruto em mag_bruto):", cortes_cena if cortes_cena else "nenhuma")
if seq_invalida: print("fluxo sem correspondência em sequência (dissolve/dip), mantido BRUTO:", seq_invalida)

if a.confere:
    # r12e (a4 caso 42): segmentação por vales verdadeiros + transição através de corte = 1 evento + deduplicação (camera_eventos.py).
    # Mesmo sinal, mesmos limiares, mesmos alvos. A medição pela segmentação antiga sai junto (ANTIGA) para rastreio; o gate é a NOVA.
    import os
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    from camera_eventos import eventos, criterios
    mag = np.array([r["mag"] for r in rows])
    idx = {r["f"]: k for k, r in enumerate(rows)}
    trocas_i = [idx[f] for f in cortes_cena + seq_invalida if f in idx]
    ev_new, ev_old = eventos(mag, trocas_i, True), eventos(mag, trocas_i, False)
    ref = lambda e: dict(f_pico=rows[e["pico_i"]]["f"], f_ini=rows[e["lo"]]["f"], f_fim=rows[e["hi"]]["f"], larg=e["larg"], pico=round(e["pico"], 1), tipo=e["tipo"])
    out["eventos"] = [ref(e) for e in ev_new]; out["eventos_segmentacao_antiga"] = [ref(e) for e in ev_old]
    json.dump(out, open(o, "w"))
    for n, ok, v in criterios(mag, ev_old): print("ANTIGA", ("OK  " if ok else "FALHA"), n, "->", v)
    bad = 0
    for n, ok, v in criterios(mag, ev_new):
        print(("OK  " if ok else "FALHA"), n, "->", v); bad += (not ok)
    print("eventos (nova):", ", ".join(f"{e['tipo']} f{rows[e['pico_i']]['f']} [{rows[e['lo']]['f']}-{rows[e['hi']]['f']}] {e['larg']}f {e['pico']:.0f}" for e in ev_new if e["tipo"] == "whip"))
    sys.exit(1 if bad else 0)
