#!/usr/bin/env python3
"""som-espectro: mede BRILHO (energia > 6 kHz) e PESO (energia < 150 Hz) de um áudio/vídeo e confere contra as referências do cartoon-3d.

uso: python3 -I som-espectro.py <arquivo.wav|mp4> [mais arquivos] [--json out.json]     (precisa de numpy, scipy e ffmpeg no PATH)
Mede o MIX FINAL (voz + música + SFX) em mono. Fração da energia total do espectro (PSD de Welch, resolução ~5 Hz):
  brilho  energia > 6 kHz   refs A/B: 0,042 / 0,042   a4 antes do acabamento: 0,014-0,015 (SFX/música sem ar; a voz sozinha já dá ~0,012)
  peso    energia < 150 Hz  refs A/B: 0,107 / 0,161   a4 antes do acabamento: 0,062 (p2) e 0,096 (p1) (impactos sem corpo)
Alvos (pisos, ~20-30 % abaixo da menor referência): brilho >= 0,030, peso >= 0,085. Saída 1 se algum falhar.
Limites conhecidos: n = 2 referências; é o mix inteiro, então a voz entra (uma voz mais sibilante ou mais grave desloca a medida e não separa SFX
de voz); mede equilíbrio espectral, NÃO qualidade de construção do efeito (camadas, cauda, variação: ver skills/assets/templates/sfx-musica.md).
"""
import sys, json, subprocess, tempfile, os
import numpy as np
from scipy import signal
import scipy.io.wavfile as wav

PISO = {"brilho": 0.030, "peso": 0.085}

def carregar(path, sr=44100):
    tmp = tempfile.mktemp(suffix=".wav")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", path, "-vn", "-ac", "1", "-ar", str(sr), "-f", "wav", tmp], check=True)
    r, x = wav.read(tmp); os.remove(tmp)
    return r, x.astype(float) / (32768.0 if x.dtype == np.int16 else 2147483648.0 if x.dtype == np.int32 else 1.0)

def espectro(x, sr):
    # PSD de Welch com resolução ~5 Hz (nperseg 8192 a 44,1/48 kHz): a fração por faixa não depende da taxa de amostragem
    # (com STFT de 2048 a borda de 150 Hz caía em bins diferentes a 44,1 e 48 kHz e a medida variava ~20 %)
    f, P = signal.welch(x, sr, nperseg=8192); tot = P.sum() + 1e-18
    return {"brilho": float(P[f > 6000].sum() / tot), "peso": float(P[f < 150].sum() / tot)}

def medir(path):
    sr, x = carregar(path); e = espectro(x, sr)
    return {k: round(v, 4) for k, v in e.items()}

def conferir(m):
    return [f"{k} = {m[k]} < {lim}" for k, lim in PISO.items() if m[k] < lim]

if __name__ == "__main__":
    a = [x for x in sys.argv[1:] if not x.startswith("--")]
    if "--json" in sys.argv: a = [x for x in a if x != sys.argv[sys.argv.index("--json") + 1]]
    if not a: print(__doc__); raise SystemExit(2)
    falhou = False; out = {}
    for p in a:
        m = medir(p); f = conferir(m); out[p] = {**m, "falhas": f}
        print(f"som-espectro · {os.path.basename(p)}  brilho(>6k)={m['brilho']}  peso(<150)={m['peso']}  {'FALHAS: ' + '; '.join(f) if f else 'OK'}")
        falhou |= bool(f)
    if "--json" in sys.argv: json.dump(out, open(sys.argv[sys.argv.index("--json") + 1], "w"), indent=1)
    print("REPROVA: som" if falhou else "OK: som")
    raise SystemExit(1 if falhou else 0)
