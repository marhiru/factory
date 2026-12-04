#!/usr/bin/env python3
"""som-acabamento: dá BRILHO (ar) e PESO (corpo) aos barramentos de SFX e música e refaz o mix, sem tocar na voz.

uso: python3 -I som-acabamento.py --voz voz.wav --musica musica.wav --sfx sfx.wav --saida mix.wav
         [--ganho-voz 1.0] [--teto-dbfs -1.0] [--so-sfx]                  (AUTO: adiciona só o que falta até a meta das referências)
         [--ar DB] [--peso DB] [--exciter 0..1]                           (manual: desliga o auto)
     (numpy + scipy; os stems devem estar NO GANHO DE MIX, como em audio/<parte>/stems/ do build.py; música já com ducking)

Por quê: o mix medido do a4 tinha 0,014 da energia acima de 6 kHz e 0,062-0,096 abaixo de 150 Hz, contra 0,042 e 0,107-0,161 das referências
(som-espectro.py): SFX e música sem ar nem corpo, e a voz sozinha respondendo por quase todo o agudo. O que este script faz em cada barramento:
  AR    shelf alto (+`ar` dB em 6 kHz) + exciter: satura a banda 2-5 kHz (tanh) e soma só o que passa de 6 kHz (`exciter` = quantidade 0..1);
  PESO  shelf baixo (+`peso` dB em 110 Hz) + saturação suave da banda 50-180 Hz (harmônicas dão corpo audível em alto-falante de celular).
AUTO (padrão): mede o mix e procura o MENOR ar (0-14 dB, exciter proporcional) e o MENOR peso (0-10 dB) que levam o brilho a 0,040 e o peso a 0,110
(a menor das referências: 0,042 / 0,107); o que já está acima da meta não recebe nada. a4 p2: 0,014 / 0,062 -> ~0,040 / ~0,110. SFX fica 14 dB abaixo da voz, então o shelf forte no SFX não vira chiado de voz; OUÇA o resultado (sibilância, fadiga) antes de aprovar.
A voz entra no mix sem processamento (só `ganho-voz`). Soma, e se o pico passar de `teto-dbfs` aplica UM ganho global transparente
(o master final -14 LUFS / -1 dBTP continua sendo do `vf export`). Escreve WAV estéreo 24 bits.
Limites: processa o barramento inteiro (não seleciona eventos); impacto realmente bom precisa de camadas desde a síntese (templates/sfx-musica.md).
"""
import sys, numpy as np
from scipy import signal
import scipy.io.wavfile as wav

def ler(p):
    sr, x = wav.read(p); x = x.astype(float)
    x /= (2147483648.0 if x.dtype == np.int32 or np.abs(x).max() > 40000 else 32768.0)
    if x.ndim == 1: x = np.stack([x, x], 1)
    return sr, x

def biquad_shelf(kind, f0, gain_db, sr, S=1.0):
    A = 10 ** (gain_db / 40); w0 = 2 * np.pi * f0 / sr; cw, sw = np.cos(w0), np.sin(w0)
    al = sw / 2 * np.sqrt((A + 1 / A) * (1 / S - 1) + 2); tA = 2 * np.sqrt(A) * al
    if kind == "high":
        b = [A * ((A + 1) + (A - 1) * cw + tA), -2 * A * ((A - 1) + (A + 1) * cw), A * ((A + 1) + (A - 1) * cw - tA)]
        a = [(A + 1) - (A - 1) * cw + tA, 2 * ((A - 1) - (A + 1) * cw), (A + 1) - (A - 1) * cw - tA]
    else:
        b = [A * ((A + 1) - (A - 1) * cw + tA), 2 * A * ((A - 1) - (A + 1) * cw), A * ((A + 1) - (A - 1) * cw - tA)]
        a = [(A + 1) + (A - 1) * cw + tA, -2 * ((A - 1) + (A + 1) * cw), (A + 1) + (A - 1) * cw - tA]
    return np.array(b) / a[0], np.array(a) / a[0]

def aplicar(x, sr, ar_db, peso_db, exciter):
    y = x.copy()
    for k, (kind, f0, g) in enumerate([("high", 6000.0, ar_db), ("low", 110.0, peso_db)]):
        if abs(g) < 0.01: continue
        b, a = biquad_shelf(kind, f0, g, sr); y = signal.lfilter(b, a, y, axis=0)
    if exciter > 0:    # ar: harmônicas de 2-5 kHz acima de 6 kHz
        bp = signal.butter(2, [2000, 5000], "bandpass", fs=sr, output="sos"); hp = signal.butter(4, 6000, "highpass", fs=sr, output="sos")
        band = signal.sosfilt(bp, x, axis=0); sat = np.tanh(4.0 * band) / 4.0
        y += exciter * signal.sosfilt(hp, sat, axis=0) * 3.0
    if peso_db > 0:    # peso: saturação suave da banda grave (corpo)
        bp = signal.butter(2, [50, 180], "bandpass", fs=sr, output="sos"); low = signal.sosfilt(bp, x, axis=0)
        y += 0.5 * (np.tanh(3.0 * low) / 3.0 - low * 0.0)
    return y

META = {"brilho": 0.040, "peso": 0.110}

def espectro_mono(mix, sr):
    f, P = signal.welch(mix.mean(1), sr, nperseg=8192); t = P.sum() + 1e-18   # mesma medida do som-espectro.py (independe da taxa)
    return float(P[f > 6000].sum() / t), float(P[f < 150].sum() / t)

def auto(voz, mus, sfx, gv, sr, so_sfx):
    """menor `peso` e menor `ar` (com exciter proporcional) que levam o mix à META; busca em grade, sem ultrapassar"""
    mk = lambda ar, pe, ex: gv * voz + (mus if so_sfx else aplicar(mus, sr, ar * 0.6, pe * 0.5, ex * 0.4)) + aplicar(sfx, sr, ar, pe, ex)
    peso = 0.0
    if espectro_mono(mk(0, 0, 0), sr)[1] < META["peso"]:
        for pe in np.arange(1.0, 10.5, 1.0):
            peso = float(pe)
            if espectro_mono(mk(0, peso, 0), sr)[1] >= META["peso"]: break
    ar = 0.0
    if espectro_mono(mk(0, peso, 0), sr)[0] < META["brilho"]:
        for a_ in np.arange(1.0, 14.5, 1.0):
            ar = float(a_)
            if espectro_mono(mk(ar, peso, min(1.0, ar / 12)), sr)[0] >= META["brilho"]: break
    # o ar soma energia ao total e dilui a fração de grave: reajusta o peso com o ar já aplicado
    ex = min(1.0, ar / 12)
    if espectro_mono(mk(ar, peso, ex), sr)[1] < META["peso"]:
        for pe in np.arange(peso + 1.0, 10.5, 1.0):
            peso = float(pe)
            if espectro_mono(mk(ar, peso, ex), sr)[1] >= META["peso"]: break
    return ar, peso, ex

def main(a):
    g = lambda k, d=None: a[a.index(k) + 1] if k in a else d
    if not all(k in a for k in ("--voz", "--musica", "--sfx", "--saida")): print(__doc__); return 2
    sr, voz = ler(g("--voz")); sr2, mus = ler(g("--musica")); sr3, sfx = ler(g("--sfx"))
    assert sr == sr2 == sr3, "taxas de amostragem diferentes"
    n = min(len(voz), len(mus), len(sfx)); voz, mus, sfx = voz[:n], mus[:n], sfx[:n]
    gv = float(g("--ganho-voz", 1.0)); teto = float(g("--teto-dbfs", -1.0))
    if any(k in a for k in ("--ar", "--peso", "--exciter")): ar = float(g("--ar", 11)); peso = float(g("--peso", 6)); exc = float(g("--exciter", 0.8)); modo = "manual"
    else: ar, peso, exc = auto(voz, mus, sfx, gv, sr, "--so-sfx" in a); modo = "auto"
    print(f"{modo}: ar {ar:.0f} dB, peso {peso:.0f} dB, exciter {exc:.2f}")
    sfx2 = aplicar(sfx, sr, ar, peso, exc)
    mus2 = mus if "--so-sfx" in a else aplicar(mus, sr, ar * 0.6, peso * 0.5, exc * 0.4)
    mix = gv * voz + mus2 + sfx2
    pico = np.abs(mix).max(); lim = 10 ** (teto / 20)
    if pico > lim: mix *= lim / pico; print(f"ganho global {20 * np.log10(lim / pico):.2f} dB para o pico ficar em {teto} dBFS")
    wav.write(g("--saida"), sr, (np.clip(mix, -1, 1) * 2147483647).astype(np.int32))
    print(f"escrito {g('--saida')} ({n / sr:.1f} s, {sr} Hz)"); return 0

if __name__ == "__main__":
    raise SystemExit(main(sys.argv[1:]))
