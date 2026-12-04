# Template: YouTube longo "lista ou tese" (20-30 min, 16:9) — perfil `long`

Um narrador, sem aparecer, explica **qualquer assunto** em um de dois formatos: **lista regressiva** (N itens, do menos ao mais grave/surpreendente) ou **tese** (uma afirmação provada em blocos). O formato não sabe do assunto: o assunto, o público, as fontes, o tom e o look vêm do **tema** (`tema=<nome>`, arquivo `skills/canal/temas/<nome>.md`; modelo em `_modelo.md`). Estende `yt-long-estatico.md` (mesmos tipos de beat e mesma trava `roteiro-check.mjs`); aqui ficam só as diferenças. Medido em 7 canais (`skills/analise/escopos/long-referencias.md`).

```bash
vf init type=long platform=yt perfil=long tema=automotivo
vf perfil set long tema=automotivo            # num projeto existente
vf perfil temas                                # temas disponíveis
```

## Dois formatos

| | **`lista`** (regressiva) | **`tese`** |
|---|---|---|
| Título | `N [coisas/itens/erros/opções…] + [palavra de risco ou promessa] + [contexto, ano]` | `[Sujeito] + [verbo forte] + [contexto]`, ou "Investiguei N… só K…" |
| Gancho | cena concreta de 1 pessoa/objeto, ou a promessa numerada | 1 número específico e seu "mas" |
| Corpo | N itens de 1,0-2,6 min (mediana 1,6), sobe a gravidade | 4-6 blocos de 2-3 min, cada um com 1 dado e 1 consequência |
| Capítulo final | takeaway + 3 tarefas | riscos honestos + checklist |
| Duração | 19-33 min | 19-30 min |

Escolha pelo assunto: **lista** para regras, erros, rankings, "coisas que você não sabe"; **tese** para uma notícia, um preço, um produto, uma mudança. Não misture.

## Ritmo
- Fala: **155-180 wpm**, 3.000-5.300 palavras. Frase curta nas viradas, longa só para explicar.
- Plano: as referências cortam a cada 3,4-4,4 s. **Alvo da fábrica: 4-5 s**, 2-3 s nos primeiros 40 s. ~35% dos planos são cards em HTML (custo zero), ~65% imagens do Flow, reaproveitadas com recortes diferentes (3 enquadramentos por cenário).
- Interrupção visual a cada ≤ 40 s: card de dado, citação, comparação, selo, mudança de enquadramento.

## Esquemática — `lista`
| Bloco | Tempo | `tipo` | O que acontece |
|---|---|---|---|
| Frame 0 + 1ª frase | 0-10 s | `gancho` | **Uma entre três aberturas:** (a) cena concreta com lugar e objeto; (b) o item mais barato/leve da lista com seu custo; (c) o perfil de quem assiste ("N coisas que quem faz isso há 40 anos ainda erra"). |
| Promessa + regra do jogo | 10-45 s | `promessa` | "N down to 1." Diz que a **gravidade sobe**. Planta o prêmio ("o nº 1 pode custar X"). Isca para ficar até o fim. |
| Grade de progresso | 10-30 s | `card` | Painel N…1 com cadeados que abrem a cada item. Mostra a extensão e promete cada item. |
| Item N (× N) | 1,0-2,6 min cada | `capitulo` | Receita do item (abaixo). |
| Re-hook do meio | 40-60% | `revelacao` | O item que muda o sentido dos anteriores. |
| Recap rápido | 30-60 s | `payoff` | Os N itens em uma linha cada, em ritmo de contagem. |
| Takeaway | 60-90 s | `payoff` | Uma conclusão humana e honesta, que tira a culpa do espectador. |
| 3 tarefas | 45-75 s | `payoff` | 3 ações **de custo zero, esta semana, ≤ 20 min no total**. É o que torna o vídeo útil e compartilhável. |
| Pergunta aos comentários | 20-30 s | `fecho` | Perguntas específicas ("qual destes você não sabia? há quanto tempo faz isso?"). |
| Aviso de fontes | 20-30 s | `fecho` | Fontes por categoria + "valores e regras mudam" + "não é aconselhamento". Em fala e na descrição. |
| Assinatura | 5 s | `fecho` | Frase fixa do canal (campo `assinatura` do tema). |

### Receita do item (`lista`), 90-150 s, 220-450 palavras
1. **Anúncio + custo**: "Número 12. Até £1.000." O custo/consequência vem **antes** da explicação.
2. **Quem sofre**: uma pessoa-tipo com nome, idade/profissão e lugar (o tema decide se é apresentada como ilustrativa ou como caso).
3. **A regra ou o fato**: nome, artigo/órgão/fonte e ano.
4. **O porquê**: o mecanismo, por que isso existe ou acontece. É aqui que está o valor educacional.
5. **Caso real**: data, local, valor. Fonte no `SCRIPT.md`.
6. **Escala ou contraste**: "uma sacola não destrói a costa, um milhão por verão sim".
7. **A ressalva** ("em todo caso…"): onde a regra tem exceção. Dá credibilidade.
8. **Regra de bolso**: 1 frase de ação.
9. **Ponte** para o próximo, um `loop` curto: "O número 11 está vivo. Ou estava, até que alguém…". Vai nos últimos ≤ 10 s do item.

Ordem dos itens: sobe a gravidade, **mas** alterne leve/pesado (nunca 3 de mesma gravidade seguidos) e deixe o mais surpreendente (não o mais caro) como nº 1 ou nº 2.

## Esquemática — `tese`
| Bloco | Tempo | `tipo` | O que acontece |
|---|---|---|---|
| Gancho | 0-20 s | `gancho` | Um número exato e específico + o "mas": "quando um número parece bom demais, eu não leio o release, eu vou olhar o chão". |
| Tese | 20-120 s | `promessa` | A afirmação contra-intuitiva que o vídeo vai provar e **a lista do que vai ser checado**. |
| Blocos de prova | 2-3 min × 4-6 | `capitulo` | Dado oficial → o que a versão pública diz → o que os dados mostram → consequência para o bolso/vida do espectador. Selos de dado na tela. |
| Re-hook do meio | 40-60% | `revelacao` | Uma distinção que reescreve o resto ("'registrado' nem sempre é 'vendido'"). |
| Riscos honestos | 3-5 min | `payoff` | Os riscos **a favor e contra**. O equilíbrio sustenta a credibilidade. |
| Checklist | 2-3 min | `payoff` | 5-7 perguntas ou verificações numeradas que o espectador faz antes de decidir. |
| Aviso de fontes + assinatura | 30 s | `fecho` | Como em `lista`. |

## Regras de copy do formato
- **Concreto sempre**: nome, lugar, data, valor exato, na unidade e moeda do contexto do tema.
- **Gancho = título = thumbnail** (mesma promessa). Título com número, a palavra de risco ou promessa, o contexto e o ano.
- **Fórmulas de título que performaram** (trocar `[ ]` pelo assunto do tema): "N Common Things [Público] Don't Know Are [RISCO] in [contexto] ([ano])", "Massive New [Mudanças] Just Dropped in [contexto]", "I Investigated N [empresas/produtos] — Only K…", "What Happens to [objeto] After…", "[Coisa] Nobody Wants in [contexto]", "N [Coisas] That Last Forever (and the K That'll Bankrupt You)".
- **Narrador:** quem fala (nome, papel, 1ª pessoa) é definido pelo campo `narrador` do tema; o formato não impõe persona.
- **Toda afirmação factual tem fonte** no topo do `SCRIPT.md` (lei/estudo/órgão, data de consulta). Valores que mudam são confirmados na fonte oficial e levam a data da checagem; sem fonte, o item sai.
- **Nada de aconselhamento individual** (jurídico, médico, financeiro): "confirme com o órgão X". O aviso de fontes é falado e vai na descrição.
- **Fecho com pergunta específica aos comentários** é preferido a "se inscreva".

## beats.json
Igual a `yt-long-estatico.md`, mais:
- Beat de item: `capitulo` com `titulo` = o item (vira capítulo do YouTube) e `ordem` (N…1).
- `card.kind` extras: `lista-progresso` (grade N…1 com cadeados), `checklist` (itens que ganham ✓), `selo-dado` (selo curto: "5 STARS", "54 PERCENT"), `comparacao-2` (2 cartões lado a lado), `documento` (cartão de papel com a citação).
- `legenda`: texto grande embaixo, sans bold, **1 palavra de ênfase em serifa itálica colorida** por frase (marca visual das referências).
- Capítulos para a descrição: `0:00 resumo de 1 frase` + 1 linha por item, no formato do YouTube.

## Checklist antes de mostrar ao usuário
- [ ] `roteiro-check.mjs` sai 0.
- [ ] Título, thumbnail e frame 0 contam a mesma promessa.
- [ ] Cada item cumpre a receita (custo antes, fonte com nome, porquê, ressalva, regra de bolso, ponte).
- [ ] Fonte e data de checagem para toda lei, valor e estatística.
- [ ] 3 tarefas de custo zero no final; pergunta específica aos comentários.
- [ ] O que o tema exige (`riscos`, `fontes`, `assinatura`) está cumprido.
