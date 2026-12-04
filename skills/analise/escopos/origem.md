# Escopo `origem` da skill analise

> Carregado só quando se aplica: só para saber a origem e a licença do método (nunca automático). O perfil ativo decide (`$VF perfil leitura etapa=<etapa>`); não leia escopos de outros perfis.

## Origem: reverse-any-video (HyperFrames)

- Fonte: https://github.com/heygen-com/hyperframes/tree/main/skills/reverse-any-video
- Commit estudado: `e0470b0add0569e158b0b07109155a9c760a72e3` (2026-11-18)
- Licença: Apache-2.0 (© HeyGen). Texto traduzido e adaptado; esta nota registra a origem e as mudanças.

### Para onde foi cada arquivo
| Upstream | Aqui |
|---|---|
| `SKILL.md` (contrato do quadro, camadas, conferência no fim, `REVERSE.md`) | [Reverter um vídeo (reconstruir quadro a quadro)](reverso.md#reverter-um-vídeo-reconstruir-quadro-a-quadro) + modo "Reverter" do `SKILL.md` |
| `references/match.md` | [Casar o que é desenhado](reverso.md#casar-o-que-é-desenhado) |
| `references/people.md` | [Regerar uma pessoa em cena](pessoas.md#regerar-uma-pessoa-em-cena) |
| `references/animated.md` | [Filmes animados e pintados](animado.md#filmes-animados-e-pintados) |
| `references/start.md` (login, plano Pro, créditos, entrega) | só a parte de entrega e tempo, em `reverso.md` §4 |

### O que mudou
- **Medições locais:** `measure cuts`, `measure frames`, `measure events`, `diff` e `diff --sbs` do CLI HyperFrames
  viraram subcomandos do `vf` em Rust (`faixa`, `eventos`, `tinta`, `diff`, `pontos`), e cortes exatos, legendas
  e faixas saem sempre no `vf analyze`, sem conta nem rede. `measure face` não foi portado (caixa de rosto medida à mão nos frames).
- **Fora:** beacon de uso/telemetria, `reverse start`, gate do plano Pro, `billing`, créditos e login HeyGen. A fábrica
  roda o HyperFrames com telemetria desligada (`render-hf.sh`).
- **Regeração de pessoas:** HeyGen vira "o gerador de vídeo do projeto" (Flow/Veo, Kling…; HeyGen se houver conta).
- **Direitos:** reverso de terceiros é só estudo; nada do original vai para vídeo publicado (regra "Não copiar").
- **Saída:** projeto em `ref/<slug>/reverso/`, relatório `REVERSO.md`, aprendizado distribuído pelas skills.
