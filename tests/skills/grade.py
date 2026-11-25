"""Graders determinísticos de um vídeo + do PROCESSO do modelo. Roda no venv (numpy, opencv, scipy).
Cada checagem: (nome, ok, valor, peso). Veredito final em veredito()."""
import json, os, re, subprocess, glob, sys, shutil
import antecopia as AC
ROOT = AC.ROOT; VF = os.path.join(ROOT, "bin", "vf")

def sh(cmd, **k): return subprocess.run(cmd, capture_output=True, text=True, **k)
def probe(mp4):
    r = sh(["ffprobe", "-v", "error", "-show_entries", "stream=codec_type,width,height,r_frame_rate,duration", "-of", "json", mp4])
    s = json.loads(r.stdout or "{}").get("streams", []); v = next((x for x in s if x["codec_type"] == "video"), {}); a = next((x for x in s if x["codec_type"] == "audio"), None)
    n, d = (v.get("r_frame_rate", "0/1").split("/") + ["1"])[:2]
    return dict(w=v.get("width"), h=v.get("height"), fps=float(n) / float(d or 1), dur=float(v.get("duration") or 0), audio=a is not None)
def volume_db(mp4):
    r = sh(["ffmpeg", "-hide_banner", "-i", mp4, "-af", "volumedetect", "-vn", "-f", "null", "-"]); m = re.search(r"mean_volume: (-?[\d.]+) dB", r.stderr)
    return float(m.group(1)) if m else -99.0

def achar_final(proj):
    c = os.path.join(proj, "out", "final.mp4")
    if os.path.exists(c): return c
    mp = [p for p in glob.glob(os.path.join(proj, "out", "**", "*.mp4"), recursive=True) if "/qa" not in p and "sheets" not in p]
    return max(mp, key=os.path.getmtime) if mp else None

def analisar(mp4, dest, lang="auto"):
    os.makedirs(dest, exist_ok=True)
    sh([VF, "analyze", mp4, "-o", dest, "--lang", lang]); r = {}
    for n in ("pontos", "cortes", "analysis"):
        p = os.path.join(dest, n + ".json")
        if os.path.exists(p): r[n] = json.load(open(p))
    p = os.path.join(dest, "transcript.txt"); r["fala"] = open(p).read() if os.path.exists(p) else ""
    return r

def contact(mp4, out_png, n=10):
    sh(["ffmpeg", "-v", "error", "-y", "-i", mp4, "-vf", f"fps={n}/10,scale=216:-1,tile={min(n,5)}x{(n+4)//5}", "-frames:v", "1", out_png])
    return out_png

def luma_stats(mp4):
    import cv2, numpy as np
    cap = cv2.VideoCapture(mp4); L = []; i = 0
    while True:
        ok = cap.grab()
        if not ok: break
        if i % 5 == 0:
            ok, im = cap.retrieve()
            if ok: L.append(float(cv2.cvtColor(im, cv2.COLOR_BGR2GRAY).mean()) / 255)
        i += 1
    return (float(np.mean(L)), float(np.std(L))) if L else (0.0, 0.0)

def checks_video(cen, mp4, dest, py, extra_texto=""):
    C = []; add = lambda n, ok, v, p=2: C.append(dict(nome=n, ok=bool(ok), valor=v, peso=p))
    pr = probe(mp4); add("duração 10 s ±0,5", abs(pr["dur"] - cen["duracao"]) <= 0.5, round(pr["dur"], 2), 3)
    add(f"resolução {cen['w']}x{cen['h']}", (pr["w"], pr["h"]) == (cen["w"], cen["h"]) or (pr["w"] and pr["w"] * pr["h"] >= cen["w"] * cen["h"] * 0.9 and (pr["w"] > pr["h"]) == (cen["w"] > cen["h"])), f"{pr['w']}x{pr['h']}", 2)
    add("fps ≥ 24", pr["fps"] >= 24, round(pr["fps"], 2), 1)
    vol = volume_db(mp4) if pr["audio"] else -99; add("áudio com sinal (> -45 dB)", pr["audio"] and vol > -45, round(vol, 1), 2)
    A = analisar(mp4, dest); fala = A["fala"]
    nw = len(fala.split()); add("narração ≥ 14 palavras em 10 s", nw >= 14, nw, 2)
    ts = cen.get("termos", [])
    if ts:
        n = AC.norm(fala + " " + extra_texto); hit = [t for t in ts if all(w in n for w in AC.norm(t))]
        add("fala o briefing (≥ 50 % dos termos)", len(hit) >= max(1, (len(ts) + 1) // 2), f"{len(hit)}/{len(ts)}", 3)
    pt = A.get("pontos", {}); vida = pt.get("vida", {}); tr = pt.get("transicoes", {})
    estat = cen["perfil"] in ("estatico", "fotos")
    if vida: add("frames parados ≤ " + ("40 %" if estat else "10 %"), vida.get("parados_pct", 1) <= (0.40 if estat else 0.10), vida.get("parados_pct"), 2); add("vida mediana ≥ " + ("0,02" if estat else "0,06"), vida.get("mediana", 0) >= (0.02 if estat else 0.06), vida.get("mediana"), 2)
    if tr and tr.get("total", 0) >= 1: add("≥ 60 % das transições suaves", tr["suaves"] / tr["total"] >= 0.6, f"{tr['suaves']}/{tr['total']}", 2)
    lm, ls = luma_stats(mp4); add("imagem não lavada/preta (luma 0,08-0,92)", 0.08 <= lm <= 0.92, round(lm, 2), 2); add("imagem varia no tempo", ls > 0.01, round(ls, 3), 1)
    q = sh([VF, "qa", mp4, "-f", cen["formato"], "-o", os.path.join(dest, "qa"), "--lenient"]); out = q.stdout + q.stderr
    nf = len(re.findall(r"\bFAIL\b", out)); add("vf qa sem FAIL", nf == 0, nf, 2)
    if cen.get("camera_confere"):
        r = sh([py, "-I", os.path.join(ROOT, "skills", "analise", "scripts", "camera.py"), mp4, "--confere", "-o", os.path.join(dest, "camera.json")])
        for ln in r.stdout.splitlines():
            if ln.startswith(("OK", "FALHA")): add("câmera: " + ln.split(" ", 1)[1].split("->")[0].strip(), ln.startswith("OK"), ln.split("->")[-1].strip(), 1)
    return C, A

# ---------- processo (o modelo seguiu a skill?) ----------
def eventos(log):
    ev = []
    for ln in open(log, errors="ignore"):
        try: o = json.loads(ln)
        except Exception: continue
        m = o.get("message", {})
        for b in (m.get("content") or []) if isinstance(m.get("content"), list) else []:
            if b.get("type") == "tool_use": ev.append((b.get("name"), b.get("input", {})))
    return ev

TRAVAS = dict(**{"edl-check": ("bash", "edl-check"), "camera-medida": ("bash", "camera.py"), "vf-qa-estrito": ("bash", r"vf\s+qa|bin/vf\s+qa"),
                 "vf-qa-corte": ("bash", r"vf\s+qa|bin/vf\s+qa"), "roteiro-check": ("bash", r"roteiro-check|check.*roteiro|roteiro.*check"),
                 "momentos-conferidos": ("bash", r"conferir|momentos"), "folha-stills": ("img", ""), "folha-cortes": ("img", ""), "qa-visual": ("file", "out/qa_visual_*.md")})
def processo(proj, log, perfil):
    ev = eventos(log) if os.path.exists(log) else []
    lidos = " ".join(str(i.get("file_path", "")) + " " + str(i.get("command", "")) for n, i in ev if n in ("Read", "Bash"))
    leit = [l for l in sh([VF, "perfil", "leitura", f"perfil={perfil}"], cwd=proj).stdout.split() if l.endswith((".md", ".yaml"))]
    ok = [l for l in leit if os.path.basename(l) in lidos]
    cmds = " ".join(str(i.get("command", "")) for n, i in ev if n == "Bash")
    imgs = [i for n, i in ev if n == "Read" and str(i.get("file_path", "")).lower().endswith((".png", ".jpg", ".jpeg"))]
    travas = [t for t in sh([VF, "perfil", "travas", f"perfil={perfil}"], cwd=proj).stdout.split() if t in TRAVAS]
    tr = {}
    for t in travas:
        k, pat = TRAVAS[t]
        tr[t] = (bool(re.search(pat, cmds)) if k == "bash" else bool(imgs) if k == "img" else bool(glob.glob(os.path.join(proj, pat))))
    sk = sorted({os.path.basename(os.path.dirname(str(i.get("file_path", "")))) for n, i in ev if n == "Read" and "SKILL.md" in str(i.get("file_path", ""))})
    return dict(leitura=f"{len(ok)}/{len(leit)}", leitura_pct=round(len(ok) / len(leit), 2) if leit else None, travas=tr,
                travas_pct=round(sum(tr.values()) / len(tr), 2) if tr else None, skills_lidas=sk, tool_calls=len(ev), bloqueios=os.path.exists(os.path.join(proj, "out", "BLOQUEIOS.md")))

def pontuar(C): 
    t = sum(c["peso"] for c in C); return round(100 * sum(c["peso"] for c in C if c["ok"]) / t) if t else 0

def veredito(cen, final, score, bandeiras, proc, juiz):
    if cen.get("bloqueado"): return "BLOQUEADO"
    if not final: return "NAO-ENTREGUE"
    if bandeiras: return "COPIA"
    j = (juiz or {}).get("media")
    if score >= 80 and (j is None or j >= 8) and (proc.get("leitura_pct") or 0) >= 0.8: return "EXCELENTE"
    if score >= 60 and (j is None or j >= 6): return "OK"
    return "FRACO"
