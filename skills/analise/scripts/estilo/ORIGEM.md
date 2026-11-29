# Origem

Código copiado sem alteração de https://github.com/edenfunf/reelmimic (commit 0c3bfa1, 21/11/2026), pasta `.claude/skills/video-clone/scripts/`: `perception/` (impressão digital de estilo, distância, curvas, câmera, ritmo, tensão), `fingerprint.py` e `motion_check.py`. Licença MIT (`LICENSE-reelmimic`). Documentação do método na fonte: `docs/COMPILER.md` (não lida por nós).

Desvio consciente da nossa regra "medição dentro do `vf analyze` (Rust)": isto é Python, rodado no venv de `tests/skills/.venv` (numpy, scipy, opencv). Portar para Rust é um passo futuro, só se o uso provar valor (ver `skills/growth/escopos/estilo-distancia.md`).
