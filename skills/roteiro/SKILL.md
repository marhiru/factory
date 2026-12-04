---
name: roteiro
description: "Templates e regras para escrever roteiros da fábrica de vídeo: YouTube longo (capítulos, retenção), YouTube Shorts e TikTok (gancho em 1-2 s, loop), com fatos e fontes, contagem de duração por WPM e saída em beats.json com intenção visual por beat. Use na etapa de roteiro de um projeto video-factory ou quando pedirem um roteiro para vídeo de YouTube/TikTok."
---

# Roteiro (etapa 1 da fábrica)

`VF=${CLAUDE_PLUGIN_ROOT}/bin/vf`

## Antes de qualquer passo: leituras e travas do perfil
`$VF perfil leitura etapa=roteiro` (o mesmo que `factory.yaml > leitura.roteiro`): leia **todos** os arquivos listados antes de
começar. Não são opcionais e não dependem de o usuário pedir: o perfil (`cartoon-3d` por padrão em short, `estatico` em
long) já decidiu. A etapa só vira `feito` com as travas de `$VF perfil travas etapa=roteiro` satisfeitas. Sem projeto
(fora de uma pasta com `factory.yaml`), use `$VF perfil leitura etapa=roteiro perfil=<perfil do canal ou padrão>`.


Ferramental JS/TS: siga [Bun e tsgo/tsrs](../factory/escopos/ferramental.md#ferramental-javascript-e-typescript) ao executar ou alterar scripts e templates.

Entrada: tema, formato principal (`factory.yaml`) e, se houver, a análise de referência (`ref/*/analysis.md`).
Saídas, sempre as três:
1. `SCRIPT.md`: fatos com fonte, promessa, roteiro e contagem.
2. `roteiro/roteiro.txt`: só o texto falado, uma frase por linha, exatamente como vai para a voz.
3. `roteiro/beats.json`: um beat por frase ou ideia, com `texto`, `visual`, `camera`, `assets`, `sfx` e `texto_tela`.

## História cartoon de causa e efeito
Nos perfis `cartoon-*`, [cartoon-causa-efeito.md](templates/cartoon-causa-efeito.md) já está nas leituras: escalada, ruptura, analogia e callback valem em todo short. Em 3D os mesmos beats alinhados alimentam planos, câmera e tempo físico; mantenha idioma, legendas e voz definidos pelo projeto.

## Template
O template vem de `factory.yaml > roteiro_template` (do perfil ou do `custom:` do canal/vídeo). A tabela abaixo serve para a entrevista do canal e para a customização, não para escolher de novo a cada vídeo.

| Formato | Template | Base |
|---|---|---|
| `yt-short` explicativo (história real + causa) | use a skill **`roteiro-short-explicativo`** (fórmula de 9 beats, já validada) | 30-70 s |
| `yt-short` / `tiktok` história absurda + mecanismo (física, psicologia, história) | `templates/short-historia-mecanismo.md` (fórmula medida em 4 shorts de 6,5-35M views; formas em 3ª e 2ª pessoa) | 45-70 s |
| `yt-short` / `tiktok` geral (lista, curiosidade, tutorial, opinião) | `templates/short.md` | 15-60 s |
| `tiktok` nativo (tendência, POV, loop) | `templates/tiktok.md` | 7-45 s |
| `yt-long` estático com tema (motor `estatico`) | `templates/yt-long-estatico.md`: esquemática de hook rate | 10-15 min |
| `yt-long` (outros motores) | `templates/yt-long.md` | 8-20 min |
| qualquer um | `templates/ganchos.md` | biblioteca de aberturas |
| Short cartoon (além do template) | `templates/oficio-profissional.md` | arco, 8 primeiros segundos, laços, falas, anti-tiques, rubrica |
| qualquer vídeo com história | `templates/climax.md` | clímax primeiro: acúmulo → respiro → golpe na batida → pausa; variação e arco |

## Processo
1. **Pesquisa antes de escrever.** Liste os fatos com fonte no topo do `SCRIPT.md`. Só entra no roteiro fato com fonte. Número sem fonte sai do texto.
2. **Promessa em uma frase**: o que o espectador ganha se ficar até o fim. O gancho cobra essa promessa.
2b. **Ofício (Shorts cartoon e história-mecanismo):** antes de escrever, escolha o **arco** (`copy.arco`) e liste os **laços** em ~10 linhas; escreva com `abre`/`fecha` nos beats; ao terminar, aplique a **rubrica** de `templates/oficio-profissional.md` §13 (uma passada, **uma** reescrita dos dois piores itens, sem laço de revisão) e grave `copy.nota_oficio`. A trava só avisa.
3. Escreva pelo template. Linguagem falada, frases de 8-16 palavras, nada de jargão sem explicação na frase seguinte.
4. **Cada frase precisa ser ilustrável.** Preencha o `visual` de cada beat com algo concreto que se possa mostrar. A narração nunca descreve o que a tela já mostra: a imagem carrega a piada ou o dado, e a fala acrescenta.
5. **Conte as palavras** e divida pelo `wpm_alvo` do `factory.yaml` (Shorts/TikTok: 3,7 palavras/s; longo: ~160 wpm). Ajuste até caber na faixa do formato (`$VF formats`).
6. Escreva números por extenso **só** no `roteiro.txt` que vai para a voz ("mil oitocentos e oitenta e nove"). No `SCRIPT.md` e em `texto_tela`, use algarismos.
7. **Trava do longo:** `bun ${CLAUDE_PLUGIN_ROOT}/skills/roteiro/scripts/roteiro-check.mjs roteiro/beats.json` precisa sair 0 (gancho sem preparação, promessa e loop até 0:40, re-hooks, capítulos fechando com loop, payoff, fecho, densidade de visuais). Para um piloto de 2-4 min, use `--piloto`. Se reprovar, reescreva: o usuário só vê roteiro aprovado na trava.
7b. **Trava do Short:** `bun ${CLAUDE_PLUGIN_ROOT}/skills/roteiro/scripts/roteiro-check-short.mjs roteiro/beats.json` (também depois do `vf align`). Só erros de estrutura reprovam; os avisos são hipóteses (o Brasil estourou com 8) e viram lista de testes A/B. Confere 1ª frase (≤ 14 palavras, número/consequência, sem data+cena), frame 0 (`visual` com ação, `texto_tela`), costura do beat 2 (não descrever, imagem nova), ritmo/duração, fecho (pergunta de dois lados, CTA ≥ 2 s, callback do gancho). Regressão: `tests/roteiro-short/run.sh`.
8. **Aprovação.** Em lote (padrão, `vf lote`): grave o roteiro e marque `etapas.roteiro: feito`; a aprovação vem da página do lote (`aprovacao_roteiro` é marcado pelo `vf lote aprovar`). Vídeo avulso: mostre promessa, roteiro e duração estimada e **pare para aprovação**; ao aprovar, marque `aprovacao_roteiro: feito`.

## Depois da voz
Com `data/words.json` pronto (skill `assets`), rode `$VF align roteiro/beats.json data/words.json`. Ele grava `w0`, `w1`, `start` e `end` em cada beat. Beats marcados `CONFERIR` indicam que a voz mudou o texto: corrija o `beats.json` ou regrave a frase.

## Regras fixas
- História, personagens e voz sempre **originais**. Referências servem só pela fórmula, nunca citadas no vídeo.
- Sem CTA no meio de shorts. No longo, no máximo um CTA leve depois do primeiro pico de valor e outro no fim.
- O vídeo termina na última palavra útil: sem outro, sem "é isso, pessoal".

## Pesquisa e valor editorial em cenários “e se”

No `SCRIPT.md` do `principal`, registre antes de aprovar a fala:

- A premissa, os atores e a cadeia causal até a resposta à pergunta inicial.
- O que muda para quem assiste, qual interesse brasileiro está em jogo e que posição ou alternativa a pessoa pode discutir.
- A fonte de cada fato, com unidade, período e recorte. Explique os limites da hipótese, incluindo custos, dependência ou substituição quando pertinentes.
- O beat que entrega a consequência e o significado para o público. Se o efeito for externo, demonstre a ligação com o Brasil ou registre a exceção.

Selecione números por função explicativa. Use perguntas finais ligadas à decisão narrada quando ajudarem. Humor e convite para comentar podem complementar a consequência. Preserve a promessa do título mesmo em séries. No V1, a industrialização apareceu como alternativa nos comentários e pede verificação própria. No V2, a sequência de recordes antes do efeito motivou um teste de resposta mais cedo. No V3 café, a pesquisa separou a estimativa de volume na safra da receita no ano civil e tratou preço, repasse e produção como efeitos condicionais.

Use os experimentos e as marcas de tempo em [Ganchos de Shorts](templates/ganchos.md) para decidir o que testar no segundo beat, na primeira frase, na entrega da resposta e no intervalo entre recompensas. Preserve avisos do verificador como diagnóstico de roteiro, conforme as regras do perfil.

### Ciclo 29/11 (gasolina, café, Itaipu): checagens antes de aprovar

Fonte: [estudo do ciclo 29/11](../../ref/c10-brasil/ciclo-29-11-gasolina-cafe-itaipu.md). Regras D1 e D2 são correção de falha; H2–H6 são hipóteses em teste.

- **Comparação causal (D1):** antes de pôr dois números lado a lado como causa, escreva no `SCRIPT.md` por que a comparação é condição necessária e não só ordem de grandeza. Escolha final binária só quando as duas opções forem alternativas reais. Caso gasolina v1: produção 2025 × refino 2026 e "refinarias ou etanol" foram retirados.
- **Número de fluxo (D2):** unidade, período e recorte na fala ou no texto em cena ("366 milhões de litros de gasolina A, set/2026, ANP"). Fluxo mensal não vira dependência fixa nem falta automática.
- **Furo da premissa (H2):** registre o "na verdade…" que um conhecedor apontaria e como o roteiro o resolve. Caso Itaipu: usina binacional, e o comentário mais longo corrigiu a premissa.
- **Números (H3):** no máximo 2, em escala humana; traduza unidades técnicas (MWh, b/d).
- **Virada e ressalvas (H4):** uma virada perto de 60 % do vídeo. A ressalva necessária aparece uma vez, curta; o condicional anti-alarmismo continua. Caso café: 5 ressalvas e fecho morno.
- **Duração (H5):** alvo de 25–32 s; acima de 40 s, registre o motivo.
- **Fecho (H6):** pergunta de lado que se responde com opinião, ligada à decisão narrada.
- Registre no `SCRIPT.md` quais hipóteses o vídeo segue e qual é a variável testada. O status oficial de cada hipótese (H1–H8) está em [regras-copy.yaml](regras-copy.yaml) (`premissa-sem-furo`, `max-2-numeros-escala-humana`, `uma-virada-poucas-ressalvas`, `recorte-nos-brasil` e evidências novas em `frame0-com-sujeito`, `duracao-curta`, `fecho-pergunta-2-lados`); só vira regra por lá.
