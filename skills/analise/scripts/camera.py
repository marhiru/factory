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
"""
import sys, json, argparse
import numpy as np, cv2

ap = argparse.ArgumentParser()
ap.add_argument("video"); ap.add_argument("-o"); ap.add_argument("--cortes")
ap.add_argument("--w", type=int, default=270)
ap.add_argument("--confere", action="store_true", help="compara com os alvos cartoon-3d (skills/animacao/SKILL.md#câmera-3d-transições-e-detalhamento-reverso-de-duas-referências); sai 1 se reprovar")
a = ap.parse_args()

cap = cv2.VideoCapture(a.video)
fps = cap.get(cv2.CAP_PROP_FPS) or 30
W0 = cap.get(cv2.CAP_PROP_FRAME_WIDTH)
w = a.w; k = W0 / w                      # fator para px do vídeo original
rows = []
prev = None; i = 0
while True:
    ok, fr = cap.read()
    if not ok: break
    g = cv2.cvtColor(cv2.resize(fr, (w, int(fr.shape[0] * w / fr.shape[1])), interpolation=cv2.INTER_AREA), cv2.COLOR_BGR2GRAY)
    h = g.shape[0]
    lap = cv2.Laplacian(g, cv2.CV_32F).var()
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
        rows.append(dict(f=i, tx=tx*k, ty=ty*k, zoom=(sc-1)*100, rot=rot, par=par, inv=inv, mag=float(mag.mean())*k, lap=float(lap)))
    prev = g; i += 1
cap.release()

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
out = dict(video=a.video, fps=fps, frames=i, planos=planos, por_frame=[{k_: (round(v,3) if isinstance(v,float) else v) for k_, v in r.items()} for r in rows])
o = a.o or a.video.rsplit("/",1)[0] + "/camera.json"
json.dump(out, open(o, "w"))
for p in planos:
    print(f"{p['ini']:5d}-{p['fim']:5d} {p['dur']:5.1f}s {p['dominante']:14s} net tx{p['net']['tx']:7.0f} ty{p['net']['ty']:7.0f} z{p['net']['zoom']:6.1f}% rot{p['net']['rot']:5.1f}° | mag med {p['mag_med']:5.1f} p95 {p['mag_p95']:5.1f} max {p['mag_max']:5.1f} | par {p['par_med']:.2f} orb {p['orbita_frac']:.2f} blur {p['blur_hi']:.2f}")
print("->", o)

if a.confere:
    from scipy.signal import find_peaks, savgol_filter
    mag = np.array([r["mag"] for r in rows]); sm = savgol_filter(mag, 7, 2) if len(mag) > 9 else mag
    pk, _ = find_peaks(sm, height=6, distance=8, prominence=4)
    wh, gl = [], []
    for p in pk:
        h = sm[p]; lo = p
        while lo > 0 and sm[lo] > h * .25: lo -= 1
        hi = p
        while hi < len(sm) - 1 and sm[hi] > h * .25: hi += 1
        (wh if (h >= 35 and hi - lo <= 16) else gl).append((hi - lo, float(h), (p - lo) / max(hi - lo, 1)))
    med = lambda L, i: float(np.median([x[i] for x in L])) if L else None
    chk = [("mediana px/f 3,5-6", 3.5 <= float(np.median(mag)) <= 6, round(float(np.median(mag)), 1)),
           ("parados <= 6 %", float(np.mean(mag < .5)) <= .06, round(float(np.mean(mag < .5)), 3)),
           ("glide dur 22-38 f", (not gl) or 22 <= med(gl, 0) <= 38, med(gl, 0)), ("glide pico <= 22", (not gl) or med(gl, 1) <= 22, med(gl, 1)),
           ("glide simetria 0,4-0,6", (not gl) or .4 <= med(gl, 2) <= .6, med(gl, 2)),
           ("whips existem (>= 1 por 15 s)", len(wh) >= max(1, int(i / fps / 15)), len(wh)),
           ("whip dur 9-14 f", (not wh) or 9 <= med(wh, 0) <= 14, med(wh, 0)), ("whip pico 40-60", (not wh) or 40 <= med(wh, 1) <= 60, med(wh, 1))]
    bad = 0
    for n, ok, v in chk:
        print(("OK  " if ok else "FALHA"), n, "->", v); bad += (not ok)
    sys.exit(1 if bad else 0)
