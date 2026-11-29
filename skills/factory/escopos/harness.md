# Escopo `harness` da skill factory

Ideia do reelmimic (docs/HARNESS.md): **regra que só existe em prompt é desejo**. Cada regra da fábrica tem uma lista do que a impõe, da camada mais forte (hook) à mais fraca (prompt), e um script confere que a imposição ainda existe.

- **Fonte das regras:** `skills/factory/regras.yaml`. Confira com `bun skills/factory/scripts/regras-check.mjs` (sai 1 se um arquivo ou uma âncora sumiu). Regra marcada "só prompt" é uma dívida: ninguém a verifica.
- **Hooks do plugin:** `hooks/hooks.json` liga `hooks/vf-harness.mjs` (Bun) em dois eventos e só age dentro de pasta com `factory.yaml`; falha aberta (erro do hook nunca trava o agente).
  - `PostToolUse` (Bash): comando de render (`remotion render`, `vf export|render`, `vf-render-hf`, `hyperframes … render`, `render.mjs`) que gerou um `.mp4` novo em `out/` → devolve ao agente uma **folha de contato** (`out/.harness/<nome>_sheet.jpg`) e a varredura de **preto** e **congelado** (≥ 2,5 s); o render fica pendente. `PostToolUse` (Read de imagem) → marca como visto.
  - `Stop`: render pendente e nunca visto → o agente é mandado de volta **uma vez** (a segunda parada passa, para um render impossível de conferir não prender o agente).
  - Teste: `bun hooks/vf-harness.selftest.mjs`. Registro: `~/.cache/vf/harness/audit.jsonl`.
- **Fora do plugin** (projeto com `vf init` sem `--plugin`): copie o bloco de `hooks/hooks.json` para `.claude/settings.json` do projeto trocando `${CLAUDE_PLUGIN_ROOT}` pelo caminho real da fábrica.
- **Limites:** guarda contra descuido, não é sandbox. Render em segundo plano só gera aviso (a folha tem de ser pedida depois). O hook de leitura considera "olhou" qualquer imagem lida depois do render, não prova que olhou a certa.

## Tabela de regras (gerada; não edite à mão)
<!-- regras:tabela -->
| regra | camada mais forte | imposta por |
|---|---|---|
| `olhar-depois-de-renderizar` | hook | hook: hooks/vf-harness.mjs; hook: hooks/hooks.json; prompt: skills/factory/templates/esteira.md |
| `roteiro-check` | trava | ferramenta: skills/roteiro/scripts/roteiro-check.mjs; trava: perfis.yaml |
| `edl-check` | trava | ferramenta: skills/animacao/scripts/edl-check.mjs; trava: perfis.yaml |
| `qa-estrito` | trava | trava: perfis.yaml; ferramenta: tools/vf/src/qa.rs |
| `publicacao-rascunho-padrao` | ferramenta | ferramenta: tools/vf/src/platform.rs |
| `sem-rotulo-ia` | ferramenta | ferramenta: tools/vf/src/platform.rs |
| `sfx-licenca-registrada` | ferramenta | ferramenta: skills/assets/scripts/sfx-fetch.mjs |
| `revisao-prova-e-limite` | ⚠️ só prompt | prompt: skills/factory/templates/esteira.md |
| `preflight-r1-r2` | ⚠️ só prompt | prompt: skills/growth/SKILL.md |
| `originalidade` | ⚠️ só prompt | prompt: skills/canal/SKILL.md |
<!-- /regras:tabela -->
