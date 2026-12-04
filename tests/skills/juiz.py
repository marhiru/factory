"""Juiz independente: outro processo `claude -p` (sem ver o histórico do produtor) avalia contact sheet + métricas."""
import json, os, re, subprocess, sys
RUBRICA = """Você é um revisor de vídeo exigente e independente. Avalie o vídeo curto abaixo (folha de quadros em {sheet}, abra com Read).
Briefing pedido: {briefing}
Perfil: {perfil}. Métricas determinísticas: {metricas}. Bandeiras de cópia automáticas: {bandeiras}.
Responda SOMENTE um JSON: {{"notas": {{"originalidade":0-10,"fidelidade_briefing":0-10,"camera":0-10,"animacao_atuacao":0-10,"transicoes":0-10,"detalhamento":0-10,"legibilidade_som":0-10}},
"parece_template_colado": true|false, "motivo_template": "...", "melhores": ["..."], "piores": ["..."]}}
Seja cético: 'originalidade' baixa se parece o exemplo/template recolado, stock genérico ou slide com zoom; nota 10 só se um profissional publicaria. Sem texto fora do JSON."""
def julgar(sheet, cen, metricas, bandeiras, modelo, cwd, budget=1.0):
    p = RUBRICA.format(sheet=sheet, briefing=cen["briefing"], perfil=cen["perfil"], metricas=json.dumps(metricas, ensure_ascii=False)[:1500], bandeiras=bandeiras or "nenhuma")
    cmd = ["claude", "-p", p, "--model", modelo, "--allowedTools", "Read", "--output-format", "json", "--no-session-persistence", "--max-budget-usd", str(budget)]
    r = subprocess.run(cmd, capture_output=True, text=True, cwd=cwd, timeout=600)
    try:
        txt = json.loads(r.stdout).get("result", ""); j = json.loads(re.search(r"\{.*\}", txt, re.S).group(0))
        n = list(j["notas"].values()); j["media"] = round(sum(n) / len(n), 1); return j
    except Exception as e: return dict(erro=str(e)[:200], bruto=(r.stdout or r.stderr)[:300], media=None)
