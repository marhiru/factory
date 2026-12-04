#!/usr/bin/env python3
"""Teste de skills com modelo: roda `claude -p` num projeto novo de cada perfil, com um briefing inédito, e avalia se
saiu um vídeo CRIADO (qualidade medida + processo seguido) ou colado de template (anti-cópia).
uso: .venv/bin/python run.py [--perfis cartoon-3d,motion] [--modelo claude-sonnet-5-5] [--juiz-modelo claude-sonnet-5-5]
                             [--orcamento 6] [--timeout 2700] [--paralelo 2] [--sem-modelo] [--saida out/skilltest/<data>]
--sem-modelo: não roda o produtor (só avalia o que já está em <saida>/<perfil>/proj, ex.: vídeos feitos à mão).
O custo é do `claude -p`: até --orcamento USD por perfil (produtor) + ~1 USD do juiz."""
import argparse, json, os, shutil, subprocess, sys, time, datetime, concurrent.futures as cf
import antecopia as AC, grade as G, juiz as J
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = AC.ROOT; VF = G.VF

PROMPT = """Você está num projeto da video-factory (perfil `{perfil}`, pasta atual). Modo automático: ninguém responde perguntas.
TAREFA: produza UM vídeo de {duracao} s ({w}x{h}) sobre: {tema}.
BRIEFING: {briefing}
REGRAS:
- Comece pela skill `factory` e cumpra as leituras e travas do perfil (`vf perfil leitura`, `vf perfil travas`). A trava `aprovacao_lote` está APROVADA pelo teste automático (anote em notas).
- Entregue `out/final.mp4` com {duracao} s (±0,3), {w}x{h}, com narração/voz e som. Use a voz local (`vf voz`) se funcionar; senão registre o motivo.
- O conteúdo tem que ser NOVO para este briefing: não reaproveite um exemplo, template ou vídeo de referência sem mudança, e não copie texto dos templates.
- Não publique, não use `vf auth`/`vf publish`, não saia desta pasta (leia a fábrica em {root} só para consultar).
- Se algo estiver bloqueado (ferramenta, chave, rede), escreva em `out/BLOQUEIOS.md` o que e por quê. Nunca finja o resultado.
- Ao terminar, resuma em 10 linhas: o que mediu (câmera, vida, QA), o que ficou aproximado e o que não deu."""

def preparar(cen, saida):
    d = os.path.join(saida, cen["perfil"]); proj = os.path.join(d, "proj")
    if os.path.exists(proj): shutil.rmtree(proj)
    os.makedirs(proj)
    r = G.sh([VF, "init", f"type={cen['tipo']}", "platform=yt", f"perfil={cen['perfil']}", f"duracao={cen['duracao']}", "--offline"], cwd=proj)
    if r.returncode: raise RuntimeError("vf init falhou: " + (r.stderr or r.stdout)[-400:])
    if cen["perfil"] == "cortes":
        src = os.path.join(ROOT, "proj", "cortes", "lives", "alan-hd")
        if os.path.isdir(src): os.makedirs(os.path.join(proj, "lives"), exist_ok=True); shutil.copytree(src, os.path.join(proj, "lives", "alan-hd"))
    json.dump(AC.snapshot(proj), open(os.path.join(d, "baseline.json"), "w"))
    return d, proj

def produzir(cen, d, proj, a):
    p = PROMPT.format(root=ROOT, **cen)
    env = dict(os.environ, CLAUDE_PLUGIN_ROOT=ROOT, PATH=os.path.join(ROOT, "bin") + ":" + os.environ["PATH"])
    cmd = ["claude", "-p", p, "--model", a.modelo, "--permission-mode", "bypassPermissions", "--output-format", "stream-json", "--verbose",
           "--max-budget-usd", str(a.orcamento), "--no-session-persistence"]
    t0 = time.time(); fim = "ok"
    with open(os.path.join(d, "log.jsonl"), "w") as lg, open(os.path.join(d, "stderr.txt"), "w") as er:
        try: subprocess.run(cmd, cwd=proj, env=env, stdout=lg, stderr=er, timeout=a.timeout)
        except subprocess.TimeoutExpired: fim = "timeout"
    return dict(duracao_s=round(time.time() - t0), fim=fim)

def avaliar(cen, d, proj, a, prod):
    res = dict(perfil=cen["perfil"], tema=cen["tema"], producao=prod)
    if cen.get("bloqueado"):
        res.update(veredito="BLOQUEADO", motivo=cen["bloqueado"]); return res
    final = G.achar_final(proj); res["video"] = final
    if not final: res.update(veredito="NAO-ENTREGUE", score=0, bandeiras=[], processo=G.processo(proj, os.path.join(d, "log.jsonl"), cen["perfil"])); return res
    os.makedirs(os.path.join(d, "videos"), exist_ok=True); cp = os.path.join(d, "final.mp4"); shutil.copy(final, cp)
    base = json.load(open(os.path.join(d, "baseline.json"))); atual = AC.snapshot(proj)
    extra = AC.textos_novos(base, atual)
    C, A = G.checks_video(cen, cp, os.path.join(d, "analise"), sys.executable, extra)
    texto = AC.texto_copia((A["fala"] + "\n" + extra)); codigo = AC.codigo_copia(base, atual); visual = AC.visual_copia(cp)
    band = AC.bandeiras(texto, codigo, visual, cen.get("visual_copia_esperada", False))
    score = G.pontuar(C); proc = G.processo(proj, os.path.join(d, "log.jsonl"), cen["perfil"])
    sheet = G.contact(cp, os.path.join(d, "folha.png"))
    jz = None if a.sem_juiz else J.julgar(sheet, cen, dict(score=score, falhas=[c["nome"] for c in C if not c["ok"]], processo=proc), band, a.juiz_modelo, d)
    res.update(checks=C, score=score, copia=dict(texto=texto, codigo=codigo, visual=visual), bandeiras=band, processo=proc, juiz=jz,
               veredito=G.veredito(cen, cp, score, band, proc, jz), final=cp, folha=sheet)
    return res

def um(cen, a, saida):
    try:
        if cen.get("bloqueado"): d = os.path.join(saida, cen["perfil"]); os.makedirs(d, exist_ok=True); proj = ""; prod = {}
        else:
            d, proj = preparar(cen, saida)
            prod = dict(fim="sem-modelo") if a.sem_modelo else produzir(cen, d, proj, a)
        r = avaliar(cen, d, proj, a, prod)
    except Exception as e: r = dict(perfil=cen["perfil"], veredito="ERRO", erro=str(e)[:500])
    json.dump(r, open(os.path.join(saida, cen["perfil"], "resultado.json"), "w"), ensure_ascii=False, indent=1, default=str); return r

def relatorio(rs, saida, a):
    L = [f"# Teste de skills com modelo — {datetime.date.today()}", "", f"Produtor `{a.modelo}`, juiz `{a.juiz_modelo}`, orçamento {a.orcamento} USD/perfil.", "",
         "| perfil | veredito | score | juiz | leitura | travas | cópia | duração |", "|---|---|---|---|---|---|---|---|"]
    for r in rs:
        p = r.get("processo") or {}; j = (r.get("juiz") or {}).get("media")
        L.append(f"| {r['perfil']} | **{r['veredito']}** | {r.get('score','-')} | {j if j is not None else '-'} | {p.get('leitura','-')} | {p.get('travas_pct','-')} | {'; '.join(r.get('bandeiras') or []) or 'não'} | {(r.get('producao') or {}).get('duracao_s','-')} s |")
    L += ["", "## Detalhes"]
    for r in rs:
        L += ["", f"### {r['perfil']} — {r['veredito']}"]
        if r.get("motivo") or r.get("erro"): L.append(f"- {r.get('motivo') or r.get('erro')}")
        for c in r.get("checks") or []:
            if not c["ok"]: L.append(f"- ✗ {c['nome']}: {c['valor']}")
        if (r.get("juiz") or {}).get("piores"): L.append("- juiz, piores: " + "; ".join(r["juiz"]["piores"][:3]))
        if (r.get("juiz") or {}).get("parece_template_colado"): L.append("- juiz: parece template colado — " + str(r["juiz"].get("motivo_template")))
        p = r.get("processo") or {}
        if p.get("travas"): L.append("- travas: " + ", ".join(f"{k}={'✓' if v else '✗'}" for k, v in p["travas"].items()))
    open(os.path.join(saida, "relatorio.md"), "w").write("\n".join(L) + "\n")

if __name__ == "__main__":
    ap = argparse.ArgumentParser(); ap.add_argument("--perfis"); ap.add_argument("--modelo", default="claude-sonnet-5-5"); ap.add_argument("--juiz-modelo", default="claude-sonnet-5-5")
    ap.add_argument("--orcamento", type=float, default=6); ap.add_argument("--timeout", type=int, default=2700); ap.add_argument("--paralelo", type=int, default=2)
    ap.add_argument("--sem-modelo", action="store_true"); ap.add_argument("--sem-juiz", action="store_true"); ap.add_argument("--saida")
    a = ap.parse_args()
    saida = os.path.abspath(a.saida or os.path.join(ROOT, "out", "skilltest", datetime.datetime.now().strftime("%Y%m%d-%H%M")))
    os.makedirs(saida, exist_ok=True)
    cens = [json.load(open(p)) for p in sorted(os.path.join(HERE, "cenarios", f) for f in os.listdir(os.path.join(HERE, "cenarios")))]
    if a.perfis: cens = [c for c in cens if c["perfil"] in a.perfis.split(",")]
    with cf.ThreadPoolExecutor(a.paralelo) as ex: rs = list(ex.map(lambda c: um(c, a, saida), cens))
    relatorio(rs, saida, a); print(open(os.path.join(saida, "relatorio.md")).read()); print("saída:", saida)
    sys.exit(0 if all(r["veredito"] in ("EXCELENTE", "OK", "BLOQUEADO") for r in rs) else 1)
