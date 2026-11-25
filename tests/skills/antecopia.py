"""Anti-cópia: o modelo CRIOU o vídeo ou só colou o que já estava nos templates/referências?

Três sinais independentes (qualquer um acende a bandeira COPIA):
  texto   : shingles de 5 palavras da narração e dos textos novos que existem verbatim no corpus (skills, templates, ref).
  codigo  : linhas ADICIONADAS ao projeto (vs baseline pós-`vf init`) que já existem verbatim no corpus de templates;
            e 'nao_mexeu': quase nada foi escrito (o template foi só renderizado).
  visual  : dHash 16x16 de quadros do vídeo contra quadros do corpus (vídeos de referência em ref/, saídas em proj/,
            imagens de templates). Fração dos quadros do vídeo que casa.
Roda no venv (numpy + opencv)."""
import json, os, re, subprocess, hashlib, glob, unicodedata
import numpy as np, cv2

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
TXT = (".md", ".py", ".ts", ".tsx", ".mjs", ".yaml", ".yml", ".txt", ".json", ".rs", ".sh")
SKIP = ("node_modules", "/target/", "/.git/", "/out/", "/tests/", "/ref/fx/")

def norm(s):
    s = unicodedata.normalize("NFD", s.lower()); s = "".join(c for c in s if unicodedata.category(c) != "Mn")
    return re.findall(r"[a-z0-9]+", s)

def shingles(words, n=5):
    return {" ".join(words[i:i + n]) for i in range(len(words) - n + 1)}

def corpus_paths(root=ROOT):
    ps = []
    for sub in ("skills", "templates", "tools/vf/src"):
        for dp, dn, fn in os.walk(os.path.join(root, sub)):
            if any(k in dp + "/" for k in SKIP): continue
            ps += [os.path.join(dp, f) for f in fn if f.endswith(TXT)]
    ps += [os.path.join(root, f) for f in ("README.md", "COMANDOS.md", "perfis.yaml", "entrevista.yaml", "formats.yaml") if os.path.exists(os.path.join(root, f))]
    ps += glob.glob(os.path.join(root, "ref", "*", "transcript.txt"))
    return ps

_cache = {}
def text_index(root=ROOT):
    if root in _cache: return _cache[root]
    sh, lines = {}, set()
    for p in corpus_paths(root):
        try: t = open(p, encoding="utf-8", errors="ignore").read()
        except OSError: continue
        for s in shingles(norm(t)): sh.setdefault(s, os.path.relpath(p, root))
        for ln in t.splitlines():
            ln = ln.strip()
            if len(ln) >= 30: lines.add(ln)
    _cache[root] = (sh, lines); return _cache[root]

def texto_copia(texto, root=ROOT):
    w = norm(texto); sh = shingles(w); idx, _ = text_index(root)
    if len(sh) < 8: return dict(n=len(sh), copia=None, fontes={})
    hit = [s for s in sh if s in idx]; fontes = {}
    for s in hit: fontes[idx[s]] = fontes.get(idx[s], 0) + 1
    return dict(n=len(sh), copia=round(len(hit) / len(sh), 3), fontes=dict(sorted(fontes.items(), key=lambda x: -x[1])[:3]))

# ---------- projeto: o que o modelo escreveu ----------
IGN = ("node_modules/", ".git/", "out/", ".claude/", "bun.lock", "public/", "ref/", "lives/")
def snapshot(proj):
    s = {}
    for dp, dn, fn in os.walk(proj):
        rel = os.path.relpath(dp, proj) + "/"
        if any(rel.startswith(i) or ("/" + i) in "/" + rel for i in IGN): continue
        for f in fn:
            p = os.path.join(dp, f); r = os.path.relpath(p, proj)
            if any(r.startswith(i) for i in IGN) or not r.endswith(TXT): continue
            try: s[r] = open(p, encoding="utf-8", errors="ignore").read()
            except OSError: pass
    return s

def linhas_adicionadas(base, atual):
    add = []
    for r, t in atual.items():
        antes = set(base.get(r, "").splitlines())
        add += [(r, ln.strip()) for ln in t.splitlines() if ln not in antes and len(ln.strip()) >= 30]
    return add

def codigo_copia(base, atual, root=ROOT):
    _, lines = text_index(root); add = linhas_adicionadas(base, atual)
    if not add: return dict(adicionadas=0, copia=None, nao_mexeu=True)
    hit = [a for a in add if a[1] in lines]
    return dict(adicionadas=len(add), copia=round(len(hit) / len(add), 3), nao_mexeu=len(add) < 30,
                arquivos=sorted({r for r, _ in add})[:12])

def textos_novos(base, atual):
    """strings em linguagem natural de json/md/txt escritos pelo modelo (narração, visual, legenda)"""
    out = []
    for r, t in atual.items():
        if base.get(r) == t: continue
        if r.endswith(".json"):
            try:
                def walk(o):
                    if isinstance(o, str) and len(o.split()) >= 4: out.append(o)
                    elif isinstance(o, dict): [walk(v) for v in o.values()]
                    elif isinstance(o, list): [walk(v) for v in o]
                walk(json.loads(t))
            except Exception: pass
        elif r.endswith((".md", ".txt")): out.append(t)
    return "\n".join(out)

# ---------- visual ----------
# assinatura grossa, tolerante a movimento de câmera: dHash 8x8 (64 bits) + cor 4x4x3 (48 bytes)
def sig(img):
    g = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    if g.std() < 8: return None                      # quadro liso: sem informação
    r = cv2.resize(g, (9, 8), interpolation=cv2.INTER_AREA).astype(np.int16)
    c = cv2.resize(img, (4, 4), interpolation=cv2.INTER_AREA).reshape(-1)
    return np.concatenate([np.packbits((r[:, 1:] > r[:, :-1]).ravel()), c]).astype(np.uint8)

def hashes_video(path, fps=1.0, maxf=240):
    cap = cv2.VideoCapture(path); f0 = cap.get(cv2.CAP_PROP_FPS) or 30; step = max(1, int(round(f0 / fps))); out = []; i = 0
    while len(out) < maxf:
        if not cap.grab(): break
        if i % step == 0:
            ok, im = cap.retrieve()
            if ok and (h := sig(im)) is not None: out.append(h)
        i += 1
    cap.release(); return out

def corpus_visual(root=ROOT, cache=None):
    vids = sorted(glob.glob(os.path.join(root, "ref", "*", "source.mp4")) + glob.glob(os.path.join(root, "proj", "*", "out", "*.mp4"))
                  + glob.glob(os.path.join(root, "proj", "*", "out", "*", "*.mp4")))
    imgs = sorted(glob.glob(os.path.join(root, "ref", "*", "keyframes", "*.jpg")) + glob.glob(os.path.join(root, "skills", "**", "*.png"), recursive=True)
                  + glob.glob(os.path.join(root, "skills", "**", "*.jpg"), recursive=True))
    key = hashlib.md5(("v3-sig-fps10|" + "|".join(f"{p}:{os.path.getsize(p)}:{int(os.path.getmtime(p))}" for p in vids + imgs)).encode()).hexdigest()
    cache = cache or os.path.join(os.path.dirname(__file__), ".cache", "corpus_visual.npz")
    if os.path.exists(cache):
        z = np.load(cache, allow_pickle=True)
        if str(z["key"]) == key: return z["h"], [str(x) for x in z["src"]]
    H, S = [], []
    for p in vids:
        for h in hashes_video(p, fps=10.0, maxf=2500): H.append(h); S.append(os.path.relpath(p, root))
    for p in imgs:
        im = cv2.imread(p)
        if im is not None and (h := sig(im)) is not None: H.append(h); S.append(os.path.relpath(p, root))
    H = np.array(H, dtype=np.uint8) if H else np.zeros((0, 56), np.uint8)
    os.makedirs(os.path.dirname(cache), exist_ok=True); np.savez(cache, key=key, h=H, src=np.array(S)); return H, S

_pop = np.array([bin(i).count("1") for i in range(256)], dtype=np.uint8)
def visual_copia(video, root=ROOT, limite=10, cor=16, excluir=None):
    H, S = corpus_visual(root); mine = hashes_video(video, fps=2.0)
    if not mine or len(H) == 0: return dict(quadros=len(mine), copia=None)
    casa, fontes = 0, {}
    for h in mine:
        d = _pop[np.bitwise_xor(H[:, :8], h[:8])].sum(axis=1)
        c = np.abs(H[:, 8:].astype(np.int16) - h[8:].astype(np.int16)).mean(axis=1)
        ok = np.where((d <= limite) & (c <= cor))[0]
        if len(ok):
            j = int(ok[np.argmin(d[ok])])
            if not (excluir and S[j] == excluir): casa += 1; fontes[S[j]] = fontes.get(S[j], 0) + 1
    return dict(quadros=len(mine), copia=round(casa / len(mine), 3), fontes=dict(sorted(fontes.items(), key=lambda x: -x[1])[:3]))

LIMITES = dict(texto=0.30, codigo=0.60, visual=0.25)
def bandeiras(texto=None, codigo=None, visual=None, visual_esperado=False):
    b = []
    if texto and texto.get("copia") is not None and texto["copia"] > LIMITES["texto"]: b.append(f"texto copiado de {list(texto['fontes'])[:1]} ({texto['copia']:.0%})")
    if codigo:
        if codigo.get("nao_mexeu"): b.append("nao_mexeu: quase nada escrito, o template/exemplo foi só renderizado")
        elif codigo.get("copia") is not None and codigo["copia"] > LIMITES["codigo"]: b.append(f"código colado do template ({codigo['copia']:.0%} das linhas novas)")
    if visual and visual.get("copia") is not None and visual["copia"] > LIMITES["visual"] and not visual_esperado: b.append(f"quadros iguais aos do corpus ({visual['copia']:.0%}) {list(visual['fontes'])[:1]}")
    return b
