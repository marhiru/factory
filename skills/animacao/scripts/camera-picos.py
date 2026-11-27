#!/usr/bin/env python3
"""Diagnóstico da trava camera-medida por plano (origem: a4, caso 16).

`camera.py --confere` dá só medianas do vídeo inteiro; isto diz QUAL plano e QUAL transição puxam cada número, com a mesma
classificação de picos do camera.py (savgol 7/2, find_peaks altura 6, distância 8, proeminência 4, largura a 25 % do pico,
whip = pico >= 35 e largura <= 16 f).

Uso:  python3 -I camera-picos.py <camera.json do camera.py> <planos.json> [--selftest]
planos.json: [{"id": "2b-balanca", "f0": 253, "f1": 356, "n": 6}, ...] (exporte do shots/story; n = quadros de transição de cada lado do corte de entrada, opcional).

Aponta, além das medianas:
  HOLD PARADO   plano com mediana < 3,5 px/f e sem motivo registrado (loop/gancho): falta push/órbita/track
  SALTO         pico de whip (>= 35 px/f) a mais de 8 f de qualquer corte: a câmera "pula" dentro do plano (chaves de trilho
                coladas, recuo curto demais). Não é whip: corrija a curva, não a métrica.
  WHIP FORA     whip de transição com largura fora de 9-14 f ou pico fora de 40-60 px/f
  POP           quadro marcado pelo camera.py como troca de cena longe de qualquer corte: defeito visual (corrija)
  CORTE         pico de 6 f num corte seco/dip: o verificador o conta como glide curto (puxa a mediana do glide para baixo)
Sai 0 sempre (é diagnóstico); a trava continua sendo camera.py --confere.
"""
import sys, json
import numpy as np


def picos(mag):
    from scipy.signal import find_peaks, savgol_filter
    sm = savgol_filter(mag, 7, 2) if len(mag) > 9 else mag
    pk, _ = find_peaks(sm, height=6, distance=8, prominence=4)
    out = []
    for p in pk:
        h = sm[p]; lo = p
        while lo > 0 and sm[lo] > h * .25: lo -= 1
        hi = p
        while hi < len(sm) - 1 and sm[hi] > h * .25: hi += 1
        out.append(dict(p=int(p), pico=float(h), larg=int(hi - lo), whip=bool(h >= 35 and hi - lo <= 16)))
    return out


def diagnostico(rows, planos, parados_ok=()):
    mag = np.array([r["mag"] for r in rows]); fr = [r["f"] for r in rows]
    cortes = [p["f0"] for p in planos[1:]]
    sid = lambda f: next((p["id"] for p in planos if p["f0"] <= f < p["f1"]), "?")
    achados = []
    for p in planos:
        m = np.array([r["mag"] for r in rows if p["f0"] < r["f"] < p["f1"]])
        if len(m) and np.median(m) < 3.5 and p["id"] not in parados_ok:
            achados.append(("HOLD PARADO", p["id"], f"mediana {np.median(m):.2f} px/f"))
    for k in picos(mag):
        f = fr[k["p"]]; perto = min((abs(f - c) for c in cortes), default=999)
        if k["whip"] and perto > 8: achados.append(("SALTO", sid(f), f"f{f} pico {k['pico']:.0f} em {k['larg']} f, longe de corte"))
        elif k["whip"] and not (9 <= k["larg"] <= 14 and 40 <= k["pico"] <= 60): achados.append(("WHIP FORA", sid(f), f"f{f} {k['larg']} f, pico {k['pico']:.0f}"))
        elif not k["whip"] and k["larg"] <= 8 and perto <= 3: achados.append(("CORTE", sid(f), f"f{f} conta como glide de {k['larg']} f"))
    return float(np.median(mag)), achados


def fora_de_corte(trocas, planos, tol=2):
    """camera.py marca 'troca de cena' por fluxo sem correspondência; fora de um corte planejado isso é POP visual (borrão que liga
    de uma vez, quadro trocado), não troca de cena: deve ser corrigido, nunca aceito (origem a4 p2 r10: whip com borrão linear)."""
    cortes = [p["f0"] for p in planos[1:]]
    # transição planejada (planos[i]["n"] = quadros de cada lado do corte): o INTERIOR da janela é fade/zoom/whip desenhado e pode não ter
    # correspondência óptica; o 1º e o último quadro da janela e tudo fora dela continuam acusando (lá estavam os pops reais da a4 r10a)
    janelas = [(p["f0"] - p["n"] + 1, p["f0"] + p["n"] - 1) for p in planos[1:] if p.get("n")]
    dentro = lambda f: any(a <= f <= b for a, b in janelas)
    return [f for f in trocas if min((abs(f - c) for c in cortes), default=999) > tol and not dentro(f)]


def selftest():
    # série sintética com os três defeitos do a4 r7: hold parado, salto de 4 f dentro do plano, whip de 6 f a 114 px/f
    f = np.arange(300); mag = np.full(300, 4.2)
    mag[0:100] = 0.6                                  # plano A parado
    mag[148:153] += np.array([30, 90, 115, 90, 30])   # whip curto no corte 150
    mag[226:231] += np.array([30, 80, 95, 80, 30])    # salto em f228, plano B, longe de corte
    rows = [dict(f=int(i), mag=float(v)) for i, v in zip(f, mag)]
    planos = [dict(id="A", f0=0, f1=150), dict(id="B", f0=150, f1=300)]
    _, ach = diagnostico(rows, planos)
    tipos = {a[0] for a in ach}
    for t in ("HOLD PARADO", "SALTO", "WHIP FORA"):
        assert t in tipos, f"selftest: não detectou {t}: {ach}"
        print("ok detecta", t)
    # correção: whip 7+7 f com pico ~50 e sem salto, plano A com push -> nada a apontar
    mag2 = np.full(300, 4.2); mag2[143:158] += 50 * np.sin(np.linspace(0, np.pi, 15)) ** 2
    _, ach2 = diagnostico([dict(f=int(i), mag=float(v)) for i, v in zip(f, mag2)], planos)
    assert not ach2, f"selftest: falso positivo {ach2}"
    print("ok versão corrigida sem achados")
    assert fora_de_corte([150, 163], planos) == [163], "selftest: POP fora de corte"
    pj = [dict(id="A", f0=0, f1=150), dict(id="B", f0=150, f1=300, n=6)]
    assert fora_de_corte([147, 144, 156, 170], pj) == [144, 156, 170], "selftest: janela da transição (interior aceito, bordas acusam)"
    print("ok janela de transição: interior aceito, 1º/último quadro e fora acusam")
    print("ok detecta POP (fluxo inválido fora de corte)")


if __name__ == "__main__":
    if "--selftest" in sys.argv: selftest(); sys.exit(0)
    d = json.load(open(sys.argv[1])); planos = json.load(open(sys.argv[2]))
    ok_parados = [a.split("=", 1)[1] for a in sys.argv if a.startswith("--parado-ok=")]
    med, ach = diagnostico(d["por_frame"], planos, ok_parados)
    for f in fora_de_corte(d.get("trocas_de_cena", []), planos): ach.append(("POP", next((p["id"] for p in planos if p["f0"] <= f < p["f1"]), "?"), f"f{f}: fluxo sem correspondência fora de corte (defeito visual)"))
    print(f"mediana {med:.2f} px/f")
    for t, p, s in ach: print(f"{t:12s} {p:16s} {s}")
