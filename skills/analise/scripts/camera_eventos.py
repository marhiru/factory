"""Segmentação de eventos de câmera (glides/whips) sobre o fluxo médio (r12e, a4 caso 42). Mesmo sinal (mag), mesmos limiares de
detecção (savgol 7/2, find_peaks altura 6, distância 8, proeminência 4, borda a 25 % do pico, whip = pico >= 35 e largura <= 16) e
mesmos alvos do --confere. Muda só a FRONTEIRA do evento:
  1. a janela de um pico não atravessa um vale VERDADEIRO até o pico vizinho: vale fora de corte e abaixo de 50 % do pico menor
     (o movimento parou de verdade). Antes a janela ia até 25 % do próprio pico e, com um pico baixo (ator andando), engolia o
     whip vizinho (a4 p2: glide de 314 quadros atravessando um whip de 52 px/q);
  2. vale num corte de cena (±2 quadros de uma troca de cena marcada) NÃO separa: a transição que atravessa o corte é UM evento
     (sem isto cada whip de transição virava dois whips de 9-11 quadros);
  3. o mesmo evento não conta duas vezes: janelas que coincidem (IoU > 0,7) contam uma vez, com o pico maior; janelas que só
     encostam (glide do plano seguinte depois de um whip, IoU 0,24 no a4) continuam eventos distintos.
"""
import numpy as np
from scipy.signal import find_peaks, savgol_filter

VALE_SEPARA = 0.5   # vale/pico menor abaixo disto = eventos separados (fora de corte)
IOU_MESMO = 0.7     # janelas que coincidem acima disto são o mesmo evento

def eventos(mag, trocas=(), nova=True):
    """mag: fluxo médio por quadro; trocas: índices (posição em mag) de troca de cena. Devolve lista de eventos."""
    mag = np.asarray(mag, float); sm = savgol_filter(mag, 7, 2) if len(mag) > 9 else mag
    pk, _ = find_peaks(sm, height=6, distance=8, prominence=4)
    tr = set(int(t) for t in trocas)
    def barreira(a, b):  # vale entre picos a<b; devolve índice do vale se ele separa, senão None
        v = a + int(np.argmin(sm[a:b + 1]))
        if any(abs(v - t) <= 2 for t in tr): return None
        return v if sm[v] < VALE_SEPARA * min(sm[a], sm[b]) else None
    ev = []
    for k, p in enumerate(pk):
        h = sm[p]; lim_lo, lim_hi = 0, len(sm) - 1
        if nova:
            for j in range(k - 1, -1, -1):
                v = barreira(pk[j], p)
                if v is not None: lim_lo = v; break
            for j in range(k + 1, len(pk)):
                v = barreira(p, pk[j])
                if v is not None: lim_hi = v; break
        lo = p
        while lo > lim_lo and sm[lo] > h * .25: lo -= 1
        hi = p
        while hi < lim_hi and sm[hi] > h * .25: hi += 1
        e = dict(pico_i=int(p), lo=int(lo), hi=int(hi), larg=int(hi - lo), pico=float(h), sim=(p - lo) / max(hi - lo, 1))
        e["tipo"] = "whip" if (h >= 35 and hi - lo <= 16) else "glide"
        ev.append(e)
    if nova:  # mesmo evento = janelas que coincidem (IoU > 0,7): fica o pico maior; janelas que só encostam continuam separadas
        iou = lambda x, y: max(0, min(x["hi"], y["hi"]) - max(x["lo"], y["lo"])) / max(1, max(x["hi"], y["hi"]) - min(x["lo"], y["lo"]))
        fica = []
        for e in sorted(ev, key=lambda z: -z["pico"]):
            if all(iou(e, f) <= IOU_MESMO for f in fica): fica.append(e)
        ev = sorted(fica, key=lambda z: z["pico_i"])
    return ev

def criterios(mag, ev, fps=30):
    mag = np.asarray(mag, float); wh = [e for e in ev if e["tipo"] == "whip"]; gl = [e for e in ev if e["tipo"] == "glide"]
    med = lambda L, k: float(np.median([e[k] for e in L])) if L else None
    n = len(mag) / fps
    return [("mediana px/f 3,5-6", 3.5 <= float(np.median(mag)) <= 6, round(float(np.median(mag)), 1)),
            ("parados <= 6 %", float(np.mean(mag < .5)) <= .06, round(float(np.mean(mag < .5)), 3)),
            ("glide dur 22-38 f", (not gl) or 22 <= med(gl, "larg") <= 38, med(gl, "larg")), ("glide pico <= 22", (not gl) or med(gl, "pico") <= 22, med(gl, "pico")),
            ("glide simetria 0,4-0,6", (not gl) or .4 <= med(gl, "sim") <= .6, med(gl, "sim")),
            ("whips existem (>= 1 por 15 s)", len(wh) >= max(1, int(n / 15)), len(wh)),
            ("whip dur 9-14 f", (not wh) or 9 <= med(wh, "larg") <= 14, med(wh, "larg")), ("whip pico 40-60", (not wh) or 40 <= med(wh, "pico") <= 60, med(wh, "pico"))]
