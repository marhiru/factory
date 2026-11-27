#!/usr/bin/env python3
"""Câmera ou ator? (origem a4 p2, caso 42) — antes de mexer em câmera ou atuação quando camera.py reprova uma versão nova.

Uso: python3 -I camera-vs-ator.py <camera.json aprovado> <camera.json novo> [f0 f1]
Compara, quadro a quadro, o movimento GLOBAL do fundo (tx, ty, zoom do RANSAC: é a câmera) com a magnitude MÉDIA do fluxo (mag:
câmera + tudo que se mexe na imagem). Se o fundo é igual e só a mag muda, quem mudou foi o ator/FX, não a câmera.
Saída: veredito CAMERA (fundo mudou), ATOR (fundo igual, mag mudou) ou IGUAL, com os quadros que mais diferem.
No a4: r11 x r12 em f176-231 -> fundo |dtx|+|dty| mediana 0,15 px/q, zoom igual; mag +8,8 px/q em f182-206 -> ATOR
(Rousseau a 2,64 m/s depois da correção do teleporte). Depois: confira a velocidade do ator na trilha (PASSO_RAPIDO).
"""
import sys, json, statistics as st
a = {r["f"]: r for r in json.load(open(sys.argv[1]))["por_frame"]}
b = {r["f"]: r for r in json.load(open(sys.argv[2]))["por_frame"]}
fs = sorted(set(a) & set(b))
if len(sys.argv) > 4: fs = [f for f in fs if int(sys.argv[3]) <= f <= int(sys.argv[4])]
# quadros de troca de cena (sem correspondência óptica) não medem câmera: fora da comparação, nos dois lados
corte = set(json.load(open(sys.argv[1])).get("trocas_de_cena", [])) | set(json.load(open(sys.argv[2])).get("trocas_de_cena", []))
corte |= {f + d for f in list(corte) for d in (-1, 1)}
fs = [f for f in fs if f not in corte]
dbg = [abs(a[f]["tx"] - b[f]["tx"]) + abs(a[f]["ty"] - b[f]["ty"]) + 10 * abs(a[f]["zoom"] - b[f]["zoom"]) for f in fs]
dmag = [b[f]["mag"] - a[f]["mag"] for f in fs]
p90 = sorted(dbg)[int(0.9 * (len(dbg) - 1))]
cam = st.median(dbg) > 1.0 or p90 > 2.0  # câmera mudou de fato: diferença sistemática no fundo, não um quadro instável do RANSAC
ator = not cam and max(abs(x) for x in dmag) > 3.0
print(f"quadros {len(fs)} (sem trocas de cena): fundo dif mediana {st.median(dbg):.2f} p90 {p90:.2f} px/q | mag dif mediana {st.median(dmag):.2f} max {max(dmag):.2f}")
print("VEREDITO:", "CAMERA" if cam else "ATOR" if ator else "IGUAL")
for f, d in sorted(zip(fs, dmag), key=lambda x: -abs(x[1]))[:8]: print(f"  f{f}: mag {a[f]['mag']:.1f} -> {b[f]['mag']:.1f}, fundo tx {a[f]['tx']:.1f}->{b[f]['tx']:.1f} ty {a[f]['ty']:.1f}->{b[f]['ty']:.1f}")
