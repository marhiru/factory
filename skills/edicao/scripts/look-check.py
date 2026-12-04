#!/usr/bin/env python3
"""look-check: mede o LOOK (cor e brilho) de um vídeo e confere contra os alvos medidos nas referências do cartoon-3d.

uso: python3 -I look-check.py <video.mp4> [--passo 15] [--alvo ref|<json>] [--json saida.json]
     (precisa de opencv-python-headless e numpy: venv da fábrica, ex. tests/skills/.venv/bin/python)

O que mede (média sobre os quadros amostrados; luma em 0..1):
  luma_p50   mediana de luma. Refs A/B: 0,38 / 0,43 (a4 antes do rework: 0,58 / 0,61 = meio-tom claro e achatado).
  pop        p95 / p50 (média por quadro) = separação entre realce e meio-tom, o que faz o brilho/bloom "estourar". Refs 2,09 / 1,91; a4 1,62 / 1,47.
  vinheta    luma nas bordas / luma no centro. Refs 0,91 / 0,81; a4 1,00 / 0,94.
  croma      dispersão de croma Lab (informativo: o a4 já tinha MAIS croma que as refs, então saturação não era o problema).
Alvos (faixas) calibrados nas duas referências: luma_p50 0,30-0,50 e pop >= 1,65 REPROVAM (saída 1). A vinheta (<= 0,93) é só AVISO: a medida
mistura o grade com o conteúdo (céu claro na borda superior, cenário claro nas laterais) e não separa os dois; os looks já trazem vinheta própria.
Limites conhecidos: duas referências (n=2) e um só mercado de estilo; os alvos são faixas, não uma única medida; não mede bloom diretamente
(o efeito dele aparece em pop e no realce); medir sempre na prévia integral, não em um still.
"""
import sys, json
import numpy as np, cv2

ALVO_REF = {"luma_p50": [0.30, 0.50], "pop": [1.65, None]}
AVISO_REF = {"vinheta": [None, 0.93]}
REFS = {"A": {"luma_p50": 0.377, "pop": 2.09, "vinheta": 0.91}, "B": {"luma_p50": 0.432, "pop": 1.91, "vinheta": 0.81}}

def medir(path, passo=15, largura=270):
    cap = cv2.VideoCapture(path); i = 0; R = []
    while True:
        ok, f = cap.read()
        if not ok: break
        if i % passo == 0:
            h, w = f.shape[:2]; s = cv2.resize(f, (largura, int(h * largura / w)))
            g = cv2.cvtColor(s, cv2.COLOR_BGR2GRAY).astype(float) / 255
            H, W = g.shape
            c = g[H // 4:3 * H // 4, W // 4:3 * W // 4].mean()
            e = np.concatenate([g[:H // 8].ravel(), g[-H // 8:].ravel(), g[:, :W // 8].ravel(), g[:, -W // 8:].ravel()]).mean()
            lab = cv2.cvtColor(s, cv2.COLOR_BGR2LAB).astype(float)
            p50 = np.percentile(g, 50); p95 = np.percentile(g, 95)
            R.append([p50, p95 / max(p50, 1e-6), e / max(c, 1e-6), lab[..., 1].std() + lab[..., 2].std()])
        i += 1
    if not R: raise SystemExit("nenhum quadro lido")
    m = np.mean(R, 0)
    return {"quadros": len(R), "luma_p50": round(float(m[0]), 3), "pop": round(float(m[1]), 2), "vinheta": round(float(m[2]), 2), "croma": round(float(m[3]), 1)}

def conferir(r, alvo=ALVO_REF):
    falhas = []
    for k, (lo, hi) in alvo.items():
        v = r[k]
        if lo is not None and v < lo: falhas.append(f"{k} = {v} < {lo}")
        if hi is not None and v > hi: falhas.append(f"{k} = {v} > {hi}")
    return falhas

def avisos(r, aviso=AVISO_REF):
    return conferir(r, aviso)

if __name__ == "__main__":
    a = sys.argv[1:]
    if not a or a[0].startswith("-"): print(__doc__); raise SystemExit(2)
    passo = int(a[a.index("--passo") + 1]) if "--passo" in a else 15
    alvo = ALVO_REF
    if "--alvo" in a and a[a.index("--alvo") + 1] != "ref": alvo = json.loads(a[a.index("--alvo") + 1])
    r = medir(a[0], passo); falhas = conferir(r, alvo)
    print(f"look-check · {a[0].split('/')[-1]} · {r['quadros']} quadros")
    print(f"  luma_p50={r['luma_p50']}  pop(p95/p50)={r['pop']}  vinheta={r['vinheta']}  croma={r['croma']}")
    for f_ in falhas: print(f"  FALHA {f_}")
    for w_ in avisos(r): print(f"  AVISO {w_} (informativo: depende do conteúdo)")
    print("REPROVA: look" if falhas else "OK: look")
    if "--json" in a: json.dump({**r, "falhas": falhas}, open(a[a.index("--json") + 1], "w"), indent=1)
    raise SystemExit(1 if falhas else 0)
