---
name: analise
description: "Estuda e reverte vídeos de referência (arquivo ou URL do YouTube/TikTok) quadro a quadro com a CLI Rust vf (tudo no `vf analyze`, sem script à parte): cortes com frame exato (inclusive jump cuts e punch-ins), crossfades, faixas de frames consecutivos, trocas de legenda pelos pixels, tamanho de texto pela tinta, transcrição por palavra, métricas de ritmo (cortes/min, duração de plano, WPM, gancho, pausas) e diff render × original (cortes faltando, offset do som, SSIM, lado a lado). Use quando o usuário mandar um vídeo/link de referência, pedir para analisar, transcrever, entender por que um vídeo funciona, ou para recriar/reverter/refazer/replicar um vídeo igual ao original como projeto editável."
---

# Análise de referência (etapa 0 da fábrica)

## Antes de qualquer passo: leituras e travas do perfil
`$VF perfil leitura etapa=analise` (o mesmo que `factory.yaml > leitura.analise`): leia **todos** os arquivos listados antes de
começar. Não são opcionais e não dependem de o usuário pedir: o perfil (`cartoon-3d` por padrão em short, `estatico` em
long) já decidiu. A etapa só vira `feito` com as travas de `$VF perfil travas etapa=analise` satisfeitas. Sem projeto
(fora de uma pasta com `factory.yaml`), use `$VF perfil leitura etapa=analise perfil=<perfil do canal ou padrão>`.


Ferramental JS/TS: siga [Bun e tsgo/tsrs](../factory/escopos/ferramental.md#ferramental-javascript-e-typescript) ao executar ou alterar scripts e templates.

```
VF=${CLAUDE_PLUGIN_ROOT}/bin/vf          # se não existir: ${CLAUDE_PLUGIN_ROOT}/scripts/build.sh
```

## Escopos desta skill (carregue só o que o perfil ativo manda)

O núcleo acima vale para todo perfil. O resto fica em `escopos/` e só entra quando o perfil (ou o passo) precisa; `$VF perfil leitura etapa=<etapa>` lista exatamente o que ler.

| Escopo (`escopos/<nome>.md`) | Quando |
|---|---|
| **[requisitos de análise e de controle de qualidade](escopos/requisitos-analise.md)** | **sempre, em qualquer análise de referência e em qualquer perfil — obrigatório mesmo que o perfil não liste mais nada** |
| [animado](escopos/animado.md) | só ao reconstruir filme animado/pintado |
| [cartoon](escopos/cartoon.md) | perfis `cartoon-3d` e `cartoon-2d` |
| [estilo-distancia](escopos/estilo-distancia.md) | medir ritmo/câmera/tensão do nosso render contra uma referência (ferramenta; leia o escopo do growth antes de decidir pelo número) |
| [origem](escopos/origem.md) | só para saber a origem e a licença do método (nunca automático) |
| [pessoas](escopos/pessoas.md) | só ao regerar pessoas (reverso, perfil ia-video) |
| [reverso](escopos/reverso.md) | só no modo "reverter" (reconstruir um vídeo) |

## Engenharia reversa dos próprios arquivos gerados (obrigatório)

A análise não termina no `analysis.md`: ela tem que **analisar o que gerou**. Todo JSON produzido pela passada é fonte de engenharia reversa do vídeo, tanto na referência quanto no vídeo que a fábrica entrega. A analysis só vira `feito` quando cada arquivo abaixo foi lido e virou uma afirmação com número em `notas.md` (ou no relatório de QA, quando for o nosso render):

| Arquivo | O que a engenharia reversa extrai |
|---|---|
| `probe.json` | canvas, fps, duração em frames e codec — a base de todo tempo |
| `shots.json` | planos, `xfade`, limites `a/b`; cada plano é uma unidade de reconstrução |
| `frames.jsonl` | luma, croma, `motion`, `skip2`, `hdiff`, `slow` **por quadro** — ritmo, vida e luz numerados |
| `cortes.json` | frame exato e tipo de cada corte + candidatos a jump cut/punch-in/flash |
| `pontos.json` | transições suaves × secas, frames parados, arco de luz, faixa da legenda |
| `legendas.json` | faixa, trocas por pixel, grupos, palavras/grupo e lead contra a voz |
| `words.json` | palavra por palavra com `start`/`end` — sincronismo de fala, boca e legenda |
| `analysis.json` | `pace` integral: cortes/min, ASL, WPM, pausas, gancho |
| `fluidez.json` | câmera (movimento global) separada do movimento próprio do ator; energia, aceleração e pops candidatos, sem legenda e sem cortes |
| `qa.json` (nosso render) | checagens, loudness e specs do arquivo entregue |

Regras:

1. **Não basta "o analyze rodou".** Cada JSON precisa virar pelo menos uma frase com número e interpretação. Exemplo: "`cortes.json`: 9 cortes, 6 dissolves de 7 frames, 3 secos — o corte seco marca a virada de contexto".
2. **Compare referência × produção com os mesmos campos.** Rode `vf analyze` na referência e `vf qa` no vídeo entregue; cruze `pace`, `pontos`, `legendas` e `fluidez` campo a campo. `vf diff` entra quando a reconstrução é direta.
3. **Toda diferença vira hipótese de regra da skill**, com o número que a originou, e entra no retrabalho descrito em `skills/factory/escopos/revisao-implementacoes.md`.
4. **`source.info.json` é metadado de download**, não medição; use só título/canal/views quando disponível.

## Dois modos
| Modo | Pergunta | Saída |
|---|---|---|
| **Estudar** (padrão) | Qual é a fórmula? Por que funciona? | `ref/<slug>/notas.md`, regras distribuídas pelas skills |
| **Reverter** ("recria igual", "refaz esse vídeo", "copia esse estilo exato") | A gente sabe fazer igual, frame a frame? | projeto editável em `ref/<slug>/reverso/`, `REVERSO.md`, diff com números |

Os dois começam igual (`vf analyze`) e usam as mesmas regras quadro a quadro abaixo. Para reverter, siga
[Reverter um vídeo (reconstruir quadro a quadro)](escopos/reverso.md#reverter-um-vídeo-reconstruir-quadro-a-quadro) depois da abertura. Na dúvida sobre o modo, estude; ofereça o reverso quando o
usuário quiser um template/componente idêntico ao da referência.

## Abrir (os dois modos)
```
$VF analyze "<url ou arquivo>" -o ref/<slug> --lang pt      # --lang auto se não souber
```
Numa passada só, **sempre** (nada para lembrar de rodar depois): download (yt-dlp, até 1080p) → decode reduzido →
cortes e crossfades → transcrição (whisper.cpp Metal, em paralelo) → keyframe por plano → contact sheets →
medições quadro a quadro → `analysis.md` e `analysis.json`. As medições gravam:

| Arquivo | O que tem |
|---|---|
| `cortes.json` | cada corte com frame, tempo (frame ÷ fps arredondado para baixo) e tipo (seco ou dissolve a-b), mais **candidatos**: picos de movimento isolados que o histograma não marca (jump cut, punch-in, flash) |
| `faixas/corte_NNNNNN.jpg` | ±3 frames consecutivos em cada corte e candidato |
| `legendas.json` | faixa da legenda gravada, trocas pelos pixels (máscara de tinta branca, imune ao fundo), grupos com as palavras, palavras por grupo, trocas/min e **lead da legenda contra a voz** |
| `pontos.json` | transições suaves × secas, vida (frames parados), arco de luz por plano, faixa da legenda |

O `analysis.md` traz as seções Cortes exatos, Legendas e Pontos. Leia a faixa de cada candidato antes de decidir se é corte.

### Análise quadro a quadro — parte obrigatória do `analyze`
A medição quadro a quadro **já acontece dentro do `vf analyze`** (`frames::analyze`); não é um passo opcional nem um comando separado que o agente precisa lembrar de rodar. Ela grava `frames.jsonl` (um registro por quadro: `i`, `t`, `luma`, `sat`, `motion`, `skip2`, `hdiff`, `slow`), `shots.json`, `pontos.json`, `cortes.json` e as faixas `faixas/corte_NNNNNN.jpg` com ±3 quadros em cada corte/candidato.

Obrigações antes de marcar a análise como `feito`:

1. **Leia `frames.jsonl`**, não só o resumo: identifique picos de `motion`, trechos com `slow` alto e mudanças de `luma`/`sat`. Os números por quadro são a base dos requisitos 6–12 e 19–25.
2. **Abra as faixas de cada corte e candidato** em `faixas/`: é a única forma de ver direção de entrada/saída, blur, flash de um quadro e dissolve no corte.
3. **Rode `python3 -I skills/analise/scripts/fluidez.py <source> -o <pasta>/fluidez.json --cortes <pasta>/cortes.json --legendas <pasta>/legendas.json`** na mesma passada (no nosso render: `--cortes <qa>/shots.json --excluir y0,y1` da legenda). Separa câmera de movimento próprio e lista pops candidatos; abra cada pop na folha antes de chamar de defeito. Compare só com referência do mesmo perfil. Teste: `fluidez_selftest.py`.
4. **Cruze com `camera.py`, `camera_eventos.py` e `trilha-analise.mjs`** quando o projeto tiver atores animados: fluxo global, glides/whips e salto/estado por ator.
5. Registre em `notas.md` pelo menos um trecho por tipo de ocorrência com `frame → medida → interpretação`. "Olhei a folha" não substitui número de quadro.

Se `frames.jsonl`, `cortes.json` ou `faixas/` não existirem na pasta de análise, o `analyze` não foi concluído — refaça antes de continuar.

## Ferramentas
| Comando | Saída |
|---|---|
| `$VF probe <arq>` | specs (tamanho, fps, frames) |
| `$VF frames <arq> -o <dir>` | `frames.jsonl` (luma, croma, movimento, diferença de histograma por frame), `shots.json` (planos + `xfade`). **Não rode isto numa referência já analisada:** o `vf analyze` já gravou os mesmos arquivos em `ref/<slug>/`. Uso legítimo: recalcular pontos de um diretório que não passou por `analyze`/`qa`, ou um plano isolado |
| `$VF keyframes <arq> -o <dir> [--every 1]` | keyframes + sheets (por plano ou a cada N s) |
| `$VF transcribe <arq> -o <dir> --lang pt` | `words.json`, `transcript.srt`, `transcript.txt` |
| `$VF faixa <arq> --de A --ate B [--roi x,y,w,h] [--max 16]` | folha de frames **consecutivos** rotulados `fN` (a única forma de ver timing de 1-3 frames) |
| `$VF eventos <arq> --roi <faixa> [--branco]` | frames em que a região troca (legenda de outra cor, elemento que aparece) + segmentos com/sem tinta; `--branco` compara só a tinta branca |
| `$VF tinta <img\|vídeo> [--t s] --roi <caixa>` | caixa da tinta em px da fonte, cobertura e peso (tamanho e peso de texto) |
| `$VF diff <original> <nosso> [--at t,t] [--sbs]` | tamanho/fps/frames, cortes faltando/sobrando/1 frame fora, offset do som, SSIM por segundo, piores momentos, lado a lado |
| `$VF pontos <pasta> [--video arq]` | recalcula `pontos.json` de uma pasta já com `frames.jsonl`. Para o nosso render, o `vf qa` já gravou essa pasta; para referência, o `vf analyze` já gravou. Só rode `vf frames` antes se a pasta não tiver os dados |

Ajustes do `vf`: `--threshold 0.3` deixa a detecção de corte mais sensível (o padrão é 0.4). `--min-shot` é a duração
mínima de plano em frames. `--no-transcribe` pula a fala. ROIs são sempre em pixels do vídeo original.

## Regras quadro a quadro (os dois modos)
1. **O original decide o quadro.** Anote tamanho, fps (NTSC é fração: `30000/1001`) e duração em frames do probe.
   Tempo de evento = frame ÷ fps arredondado para baixo (frame 83 a 30 fps = `2.766666`, não `2.767`).
2. **Leia frames consecutivos onde algo muda:** cada corte, entrada, saída e transição, alguns frames de cada lado
   (`$VF faixa`). Sheets a cada 1 s ou 0,25 s perdem o timing de 1-3 frames, a direção de entrada/saída, blur e
   dissolve no corte e flashes de um frame.
3. **Legenda pelos pixels, palavras pela transcrição.** O `analyze` já grava `legendas.json` (troca no frame
   exato, texto do `words.json`, lead contra a voz); legenda de outra cor: `$VF eventos --roi`. Legendas costumam adiantar ou atrasar a voz: meça
   quanto, isso é parte da fórmula.
4. **Texto pela tinta, não a olho.** `$VF tinta` no original e no nosso still, mesma caixa; compare altura, largura e
   peso. Família pelos traços (geometria, contraste, altura-x, terminais).
5. **Cada palavra grande pela vida inteira:** faixa sobre a caixa dela do frame em que entra ao frame em que sai.
   Como chega, como muda, como sai, de que é feita (sólido, gradiente, vidro, contorno, glow). Receitas em
   [Casar o que é desenhado](escopos/reverso.md#casar-o-que-é-desenhado).
6. **Separe as camadas:** componente (texto, legenda, card, UI, gráfico), sub-asset (foto, clipe, logo), pessoa,
   mundo pintado/animado. Cada uma tem medida e receita próprias ([Reverter um vídeo (reconstruir quadro a quadro)](escopos/reverso.md#reverter-um-vídeo-reconstruir-quadro-a-quadro) §2).

## Ler (nesta ordem)
1. `ref/<slug>/analysis.md`: specs, ritmo, gancho, tabela de planos com a fala de cada um. `cortes.json` para os frames.
2. **Abra as sheets** `ref/<slug>/sheets/shots_*.jpg` com a ferramenta de leitura de imagem (cada célula é um plano com `#id tempo duração`). Para os 3-5 planos mais importantes, abra a keyframe em `keyframes/`.
3. Para movimento num trecho: `$VF faixa` nos cortes e entradas (frame a frame), ou `$VF keyframes <arq> -o ref/<slug>/zoom --every 0.25` para uma visão geral do trecho.

## Abstrair (o que escrever em `ref/<slug>/notas.md`)
**Obrigatório antes de escrever:** abra [requisitos de análise e de controle de qualidade](escopos/requisitos-analise.md) e cubra os requisitos de análise e de controle de qualidade com evidência (número, arquivo, frame ou `ausente`). A análise só termina quando cada requisito tem `requisito → evidência → regra para a produção → onde a regra mora`. "Bem feito", "caprichado" e "bonito" não são descrições aceitáveis — é exatamente esse vocabulário vago que causa o gap de qualidade em assets, animação e edição. Os requisitos 26–33 (cabelo, roupa, adereço, expressão, contato mão–objeto) alimentam a trava `detalhe-trabalhado` do perfil `cartoon-3d`.

| Dimensão | Pergunta | Métrica |
|---|---|---|
| Gancho | O que acontece nos primeiros 1-3 s (fala E imagem)? Qual padrão de `roteiro/templates/ganchos.md`? | `hook_end`, `speech_start` |
| Ritmo | Cortes/min, duração mediana de plano, variação (planos longos de propósito?), jump cuts e punch-ins | `cuts_per_min`, `asl_median`, buckets, `cortes.json` |
| Fala | WPM, pausas, densidade (fala ocupa quantos % do vídeo) | `wpm`, `pauses_total`, `speech_ratio` |
| Estrutura | Beats: contexto → escalada → virada → payoff. Onde estão os loops abertos? | tabela de planos + transcrição |
| Visual | Paleta (luma/croma), tipo de plano dominante, texto na tela, movimento | sheets, `motion_mean` |
| Texto/legenda | Fonte (por traços), tamanho pela tinta, faixa, palavras por grupo, lead/lag contra a voz, entrada/saída | `$VF eventos`, `$VF tinta`, faixas |
| Som | Música contínua? SFX em cortes? | ouvir o trecho ou `vf qa` (loudness) |
| Final | Loop, CTA ou corte seco? | último plano |

Termine com **"Fórmula para copiar"** (5-8 regras mensuráveis, ex.: "corte a cada 1,8 s", "gancho com número nos primeiros 6 palavras", "legenda troca 2 frames antes da palavra") e **"Não copiar"** (roteiro, personagens, marca, planos específicos, voz). Leve as regras para `factory.yaml > referencias` e para o roteiro.

Comparando vários vídeos de um canal: rode `analyze` em 3-5 vídeos e monte uma tabela com as métricas de `analysis.json > pace` de cada um. A fórmula é o que se repete em todos.

## Reverter (resumo; detalhe em [Reverter um vídeo (reconstruir quadro a quadro)](escopos/reverso.md#reverter-um-vídeo-reconstruir-quadro-a-quadro))
1. Canvas, fps e duração do probe; cada corte no frame do `cortes.json`; som do original num `<audio>` só enquanto se casa.
2. Cada camada pelo seu caminho: componentes em HTML/React (HyperFrames para motion graphics e cards, Remotion para React/three.js), sub-assets recortados na própria caixa, pessoas regeradas plano a plano ([Regerar uma pessoa em cena](escopos/pessoas.md#regerar-uma-pessoa-em-cena)), filme pintado/3D dividido entre código e gerado ([Filmes animados e pintados](escopos/animado.md#filmes-animados-e-pintados)). Nunca o quadro inteiro do original.
3. Conferir com `$VF diff --at` durante, e uma vez no fim com `$VF diff --sbs`; corrigir o que ele aponta e você vê, renderizar e diffar mais uma vez, parar.
4. `REVERSO.md` curto (o que é código, recortado, gerado, aproximado; números do último diff). Comandos ali são nota, não script.

Reverso de vídeo de terceiro é só estudo: não sai de `ref/`, e para um vídeo nosso vão receitas, tempos e componentes.

## Notas
- Downloads ficam em `ref/<slug>/source.*` (já no `.gitignore`). São só para estudo, nunca entram no vídeo.
- A primeira transcrição baixa o modelo `large-v3-turbo-q5_0` (~550 MB) para `~/.cache/vf/models`.
- Tudo é Rust + ffmpeg dentro do `vf`; nenhum script Python na análise.

## Medir pelos pontos de qualidade
Depois do `analyze`, `$VF pontos ref/<slug>` mede transições
(dissolves × cortes secos, duração), vida (frames parados), arco de luz (temperatura e luma por plano) e a faixa
da legenda, e grava `ref/<slug>/pontos.json`. Leia então quadro a quadro com faixas os trechos de cada
ponto (cenário persistente, identidade, junções de câmera, luz, FX) e compare com o QA visual (etapas 3, 3b, 5, 6).
Rode o mesmo script no nosso render para comparar número com número, e `$VF diff` quando o nosso for uma reconstrução
direta da referência.

## Estudos salvos
- Escopo `cartoon` (`escopos/cartoon.md`), seção «Evidências, canal de shorts história absurda → mecanismo»: evidências de 4 shorts "história absurda → mecanismo" (6,5-35M views): vídeos, números medidos, correções do estudo e o mapa de onde cada regra mora nas skills.
- Escopo `origem` (`escopos/origem.md`, só sob demanda): de onde veio o método de reverso (HyperFrames `reverse-any-video`, Apache-2.0) e o que mudou.

Ao estudar um canal novo, cubra as mesmas dimensões: números (ritmo, fala, movimento, cor, `pontos.json`, `cortes.json`, `legendas.json`), fórmula de roteiro, texto e legenda (tinta, trocas pelos pixels), como o mundo é feito, FX com receita, os 5 pontos de qualidade (posicionamento, identidade, câmera, luz, FX), operação (cadência, títulos, descrição) e o que **não** copiar; depois distribua pela tabela acima. Meça o movimento com o campo `slow` do `frames.jsonl` que o próprio `vf analyze` já gravou (não rode `vf frames` de novo) e compare com os nossos vídeos via `vf qa`.

---

## Análise de referências e pesquisas do canal

- Registre por observação o vídeo, a versão analisada, o tempo e a prova visual, sonora ou de dados. Use as categorias fato medido, interpretação e hipótese causal. Cruze transcrição, quadros e curva quando disponível.
- Em Shorts “e se” do `principal`, localize a primeira resposta à hipótese, a virada e o desfecho. Marque quem sofre cada consequência e o trecho que dá ao público uma posição discutível. No V1 minério, a substituição pelo comprador desloca a consequência para a receita do Brasil. No V2 Itaipu, a exposição de recordes antes de desenvolver a consequência vira hipótese de teste. A posição da queda só pode ser examinada com a curva correspondente.
- Em comentários, informe tamanho e ordenação da amostra, cobertura de respostas e sobreposição das categorias. No V1, a Análise viu 16 comentários legíveis e Métricas coletou 10 principais. Use temas como industrialização, valor agregado e humor para formular pautas. Registre quando mudanças de título, respostas do canal ou divergências nas séries impedirem atribuição.
- Nos Shorts próprios estudados em novembro de 2026, quatro curvas permitiram localizar quedas na transição do gancho para o contexto. O vídeo Brasil/comida expandiu apesar dessa queda. Use o trecho de contexto para formular um teste, com exemplos temporizados. Encaminhe cada checagem reaproveitável à skill que a executa.

Ciclo 29/11 ([estudo](../../ref/c10-brasil/ciclo-29-11-gasolina-cafe-itaipu.md)): ao analisar Shorts próprios do `principal`, diga em qual porta do funil cada vídeo parou (gancho, primeira onda, segunda onda) e procure nos comentários correções factuais da premissa ("na verdade…"), sinal de furo como no Itaipu. Cite o horário de cada captura e não use a série por hora da extensão sem a validação da `metricas`.
