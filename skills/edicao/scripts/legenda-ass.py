#!/usr/bin/env python3
"""Legenda palavra a palavra (Shorts) em ASS para queimar com ffmpeg -vf ass=...

Uso:
  python3 -I legenda-ass.py words.json saida.ass --dur 64.43 [--fps 30] [--y 1354]
      [--fix fixes.json] [--alto "f0-f1" ...] [--y-alto 1000]

words.json: lista [{word, start, end}] (data/<parte>/words.json).
fixes.json: {"troca": {"fone.": "fome"}, "junta": [["vem", "de", "VENDE"]]}
  - troca: palavra da transcrição -> texto certo (antes de tirar pontuação).
  - junta: sequência de palavras seguidas que vira uma só (início da 1ª, fim da última).
--alto: faixas de quadros (ex.: 1406-1488) em que a legenda sobe para --y-alto,
  para não cobrir rosto/ação. Confira as faixas nas folhas de contato.
Saída extra: <saida>.json com os eventos em quadros, para revisão.
Padrão: branca, Arial Black 96, contorno preto 9, pop de entrada, y=1354 (0,705 da altura 1920).
"""
import argparse, json, re

ap = argparse.ArgumentParser()
ap.add_argument("words"); ap.add_argument("out")
ap.add_argument("--dur", type=float, required=True)
ap.add_argument("--fps", type=int, default=30)
ap.add_argument("--y", type=int, default=1354)
ap.add_argument("--x", type=int, default=520)
ap.add_argument("--y-alto", type=int, default=1000)
ap.add_argument("--alto", nargs="*", default=[])
ap.add_argument("--fix")
ap.add_argument("--min-frames", type=int, default=4)
ap.add_argument("--tail", type=float, default=0.35)
a = ap.parse_args()

W = json.load(open(a.words))
fx = json.load(open(a.fix)) if a.fix else {}
troca, junta = fx.get("troca", {}), fx.get("junta", [])
FPS, MINF = a.fps, a.min_frames

words, i = [], 0
while i < len(W):
    hit = None
    for seq in junta:
        src, dst = seq[:-1], seq[-1]
        if [re.sub(r"[.,:;]+$", "", x["word"]) for x in W[i:i + len(src)]] == src:
            hit = (len(src), dst); break
    if hit:
        n, dst = hit
        words.append({"word": dst, "start": W[i]["start"], "end": W[i + n - 1]["end"]}); i += n; continue
    w = dict(W[i]); t = troca.get(w["word"], w["word"])
    w["word"] = re.sub(r"[.,:;]+$", "", t).upper(); words.append(w); i += 1

fr = lambda s: round(s * FPS)
end_all = fr(a.dur)
starts = []
for w in words:
    s = fr(w["start"])
    if starts: s = max(s, starts[-1] + MINF)
    starts.append(s)
ev = []
for k, w in enumerate(words):
    s = starts[k]
    nxt = starts[k + 1] if k + 1 < len(words) else end_all
    gap = (words[k + 1]["start"] - w["end"]) if k + 1 < len(words) else 9
    e = nxt if gap <= 0.5 else min(nxt, max(s + MINF, fr(w["end"] + a.tail)))
    ev.append({"word": w["word"], "f0": s, "f1": min(e, end_all)})

altos = [tuple(map(int, r.split("-"))) for r in a.alto]
def ts(f):
    cs = round(f / FPS * 100); h, cs = divmod(cs, 360000); m, cs = divmod(cs, 6000); s, cs = divmod(cs, 100)
    return f"{h}:{m:02d}:{s:02d}.{cs:02d}"
hdr = """[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 2
ScaledBorderAndShadow: yes
YCbCr Matrix: TV.709

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Pop,Arial Black,96,&H00FFFFFF,&H00FFFFFF,&H00000000,&H64000000,0,0,0,0,100,100,1,0,1,9,3,5,40,120,0,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
lines = []
for e in ev:
    y = a.y_alto if any(f0 <= e["f0"] <= f1 for f0, f1 in altos) else a.y
    e["y"] = y
    lines.append(f"Dialogue: 0,{ts(e['f0'])},{ts(e['f1'])},Pop,,0,0,0,,{{\\pos({a.x},{y})\\fscx72\\fscy72\\t(0,90,\\fscx108\\fscy108)\\t(90,160,\\fscx100\\fscy100)}}{e['word']}")
open(a.out, "w").write(hdr + "\n".join(lines) + "\n")
json.dump(ev, open(re.sub(r"\.ass$", "", a.out) + ".json", "w"), ensure_ascii=False, indent=1)
print(f"{len(ev)} eventos; menor {min(e['f1'] - e['f0'] for e in ev)} q; último {ev[-1]}")
