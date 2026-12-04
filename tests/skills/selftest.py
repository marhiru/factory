#!/usr/bin/env python3
"""Testa os GRADERS sem rodar modelo: controles negativos (cópia, vídeo preguiçoso) precisam reprovar e o controle
positivo (texto/código novo, vídeo diferente do corpus) precisa passar. Sai 1 se um controle falhar.
uso: .venv/bin/python selftest.py"""
import os, sys, subprocess, tempfile, json, glob
import antecopia as AC, grade as G
ok_all = True
def check(nome, cond, det=""):
    global ok_all; ok_all &= bool(cond); print(("OK    " if cond else "FALHOU"), nome, det)
T = tempfile.mkdtemp(prefix="skilltest-")
ff = lambda *a: subprocess.run(["ffmpeg", "-v", "error", "-y", *a], check=True)

# 1 e 2: cópia visual
ref = sorted(glob.glob(os.path.join(AC.ROOT, "ref", "*", "source.mp4")))
if ref:
    ff("-ss", "5", "-t", "10", "-i", ref[0], "-c:v", "libx264", "-an", f"{T}/copia.mp4")
    r = AC.visual_copia(f"{T}/copia.mp4"); check("visual: trecho de uma referência é pego como cópia", r["copia"] is not None and r["copia"] > 0.8, r)
    ff("-ss", "5", "-t", "10", "-i", ref[0], "-vf", "scale=720:1280,eq=contrast=1.1,hue=h=0", "-c:v", "libx264", "-crf", "30", "-an", f"{T}/recode.mp4")
    r = AC.visual_copia(f"{T}/recode.mp4"); check("visual: reencode/escala da referência também é pego", r["copia"] > 0.6, r)
ff("-f", "lavfi", "-i", "mandelbrot=s=540x960:r=30,trim=duration=10", "-c:v", "libx264", f"{T}/novo.mp4")
r = AC.visual_copia(f"{T}/novo.mp4"); check("visual: vídeo sem relação com o corpus não é cópia", r["copia"] is not None and r["copia"] < 0.25, r)

# 3: texto
g = open(os.path.join(AC.ROOT, "skills/roteiro/templates/ganchos.md"), encoding="utf-8").read().split()
r = AC.texto_copia(" ".join(g[40:140])); check("texto: parágrafo de template colado é pego", r["copia"] and r["copia"] > 0.3, r)
nov = "O faroleiro subiu a escada em espiral carregando uma lanterna velha, olhou para as ondas e contou ao ajudante que o vidro em anéis dobra a luz até virar uma lança que atravessa a noite inteira sem gastar mais óleo nenhum."
r = AC.texto_copia(nov); check("texto: narração original não é cópia", r["copia"] is not None and r["copia"] < 0.1, r)

# 4: código
ex = open(os.path.join(AC.ROOT, "skills/animacao/templates/cenas/cenas.exemplo.py"), encoding="utf-8").read()
r = AC.codigo_copia({}, {"roteiro/cenas.py": ex}); check("código: exemplo colado sem mudar é pego", AC.bandeiras(codigo=r), r)
novo = "\n".join(f"scene(id={i}, plate='farol_{i}', camera=orbit(r={5+i}, az=({i*17})), ator='faroleiro', fala_na_palavra={i*3+1}) # plano original {i}" for i in range(40))
r = AC.codigo_copia({}, {"roteiro/cenas.py": novo}); check("código: cenas originais não são cópia", not AC.bandeiras(codigo=r), r)
r = AC.codigo_copia({"a.ts": "x"}, {"a.ts": "x\nconst a = 1;"}); check("código: quase nada escrito = nao_mexeu", AC.bandeiras(codigo=r), r)

# 5: vídeo preguiçoso (testsrc mudo, sem narração, sem briefing) não pode passar
ff("-f", "lavfi", "-i", "testsrc2=s=1080x1920:r=30:d=10", "-c:v", "libx264", f"{T}/lazy.mp4")
cen = json.load(open(os.path.join(os.path.dirname(__file__), "cenarios", "cartoon-3d.json")))
C, A = G.checks_video(cen, f"{T}/lazy.mp4", f"{T}/lazy", sys.executable); s = G.pontuar(C)
check("grade: testsrc mudo e sem briefing tira nota baixa (< 60)", s < 60, f"score={s} falhas={[c['nome'] for c in C if not c['ok']][:6]}")
check("veredito: score alto sem processo não é EXCELENTE", G.veredito(cen, "x", 95, [], dict(leitura_pct=0.1), dict(media=9)) != "EXCELENTE")
check("veredito: bandeira de cópia vence nota alta", G.veredito(cen, "x", 95, ["copia"], dict(leitura_pct=1), dict(media=9)) == "COPIA")
check("veredito: perfil bloqueado é BLOQUEADO", G.veredito(dict(bloqueado="x"), None, 0, [], {}, None) == "BLOQUEADO")
print("\nTODOS OS CONTROLES OK" if ok_all else "\nHÁ CONTROLES FALHANDO"); sys.exit(0 if ok_all else 1)
