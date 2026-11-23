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


Ferramental JS/TS: siga [Bun e tsgo/tsrs](../factory/SKILL.md#ferramental-javascript-e-typescript) ao executar ou alterar scripts e templates.

```
VF=${CLAUDE_PLUGIN_ROOT}/bin/vf          # se não existir: ${CLAUDE_PLUGIN_ROOT}/scripts/build.sh
```

## Dois modos
| Modo | Pergunta | Saída |
|---|---|---|
| **Estudar** (padrão) | Qual é a fórmula? Por que funciona? | `ref/<slug>/notas.md`, regras distribuídas pelas skills |
| **Reverter** ("recria igual", "refaz esse vídeo", "copia esse estilo exato") | A gente sabe fazer igual, frame a frame? | projeto editável em `ref/<slug>/reverso/`, `REVERSO.md`, diff com números |

Os dois começam igual (`vf analyze`) e usam as mesmas regras quadro a quadro abaixo. Para reverter, siga
[Reverter um vídeo (reconstruir quadro a quadro)](#reverter-um-vídeo-reconstruir-quadro-a-quadro) depois da abertura. Na dúvida sobre o modo, estude; ofereça o reverso quando o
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

## Ferramentas
| Comando | Saída |
|---|---|
| `$VF probe <arq>` | specs (tamanho, fps, frames) |
| `$VF frames <arq> -o <dir>` | `frames.jsonl` (luma, croma, movimento, diferença de histograma por frame), `shots.json` (planos + `xfade`) |
| `$VF keyframes <arq> -o <dir> [--every 1]` | keyframes + sheets (por plano ou a cada N s) |
| `$VF transcribe <arq> -o <dir> --lang pt` | `words.json`, `transcript.srt`, `transcript.txt` |
| `$VF faixa <arq> --de A --ate B [--roi x,y,w,h] [--max 16]` | folha de frames **consecutivos** rotulados `fN` (a única forma de ver timing de 1-3 frames) |
| `$VF eventos <arq> --roi <faixa> [--branco]` | frames em que a região troca (legenda de outra cor, elemento que aparece) + segmentos com/sem tinta; `--branco` compara só a tinta branca |
| `$VF tinta <img\|vídeo> [--t s] --roi <caixa>` | caixa da tinta em px da fonte, cobertura e peso (tamanho e peso de texto) |
| `$VF diff <original> <nosso> [--at t,t] [--sbs]` | tamanho/fps/frames, cortes faltando/sobrando/1 frame fora, offset do som, SSIM por segundo, piores momentos, lado a lado |
| `$VF pontos <pasta> [--video arq]` | recalcula `pontos.json` de uma pasta do `vf frames` (ex.: o nosso render) |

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
   [Casar o que é desenhado](#casar-o-que-é-desenhado).
6. **Separe as camadas:** componente (texto, legenda, card, UI, gráfico), sub-asset (foto, clipe, logo), pessoa,
   mundo pintado/animado. Cada uma tem medida e receita próprias ([Reverter um vídeo (reconstruir quadro a quadro)](#reverter-um-vídeo-reconstruir-quadro-a-quadro) §2).

## Ler (nesta ordem)
1. `ref/<slug>/analysis.md`: specs, ritmo, gancho, tabela de planos com a fala de cada um. `cortes.json` para os frames.
2. **Abra as sheets** `ref/<slug>/sheets/shots_*.jpg` com a ferramenta de leitura de imagem (cada célula é um plano com `#id tempo duração`). Para os 3-5 planos mais importantes, abra a keyframe em `keyframes/`.
3. Para movimento num trecho: `$VF faixa` nos cortes e entradas (frame a frame), ou `$VF keyframes <arq> -o ref/<slug>/zoom --every 0.25` para uma visão geral do trecho.

## Abstrair (o que escrever em `ref/<slug>/notas.md`)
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

## Reverter (resumo; detalhe em [Reverter um vídeo (reconstruir quadro a quadro)](#reverter-um-vídeo-reconstruir-quadro-a-quadro))
1. Canvas, fps e duração do probe; cada corte no frame do `cortes.json`; som do original num `<audio>` só enquanto se casa.
2. Cada camada pelo seu caminho: componentes em HTML/React (HyperFrames para motion graphics e cards, Remotion para React/three.js), sub-assets recortados na própria caixa, pessoas regeradas plano a plano ([Regerar uma pessoa em cena](#regerar-uma-pessoa-em-cena)), filme pintado/3D dividido entre código e gerado ([Filmes animados e pintados](#filmes-animados-e-pintados)). Nunca o quadro inteiro do original.
3. Conferir com `$VF diff --at` durante, e uma vez no fim com `$VF diff --sbs`; corrigir o que ele aponta e você vê, renderizar e diffar mais uma vez, parar.
4. `REVERSO.md` curto (o que é código, recortado, gerado, aproximado; números do último diff). Comandos ali são nota, não script.

Reverso de vídeo de terceiro é só estudo: não sai de `ref/`, e para um vídeo nosso vão receitas, tempos e componentes.

## Notas
- Downloads ficam em `ref/<slug>/source.*` (já no `.gitignore`). São só para estudo, nunca entram no vídeo.
- A primeira transcrição baixa o modelo `large-v3-turbo-q5_0` (~550 MB) para `~/.cache/vf/models`.
- Tudo é Rust + ffmpeg dentro do `vf`; nenhum script Python na análise.

## Referência cartoon 2D/3D
Nos perfis `cartoon-*`, [Medir o look cartoon: 2D em 3D](#medir-o-look-cartoon-2d-em-3d) está incorporado a esta skill (apêndice): meça desenho, atuação, câmera, luz, textura, contorno, grade e profundidade em toda referência. Registre resolução, FPS, máscara de legendas e método; use os relatórios corrigidos de movimento, não a hipótese inicial de câmera em bursts. Para reconstruir um filme desses, [Filmes animados e pintados](#filmes-animados-e-pintados).

## Estudar FX e transições (quadro a quadro)
As sheets por plano mostram composição, mas não os efeitos. Para FX, faça folhas densas nos momentos de ação (picos de `motion` em `frames.jsonl` ou palavras de impacto na transcrição):
```
ffmpeg -ss <início> -t <dur> -i ref/<slug>/source.mp4 -vf "fps=10,scale=240:-1,tile=8x4" -frames:v 1 ref/<slug>/fx_<momento>.jpg   # visão do trecho
$VF faixa ref/<slug>/source.mp4 --de <A> --ate <B>                                                                                    # todos os frames
```
10 fps pega holds de impacto e transições de zoom-through. Para dissolves e chicotes, use a faixa com **todos os frames** do trecho: os dissolves do estilo estudado duram 6-10 frames e a câmera continua andando através deles; estimativa a olho a 4-10 fps erra para menos (já erramos: "2-3 frames"). Anote cada FX com **momento do roteiro, por que funciona e a receita na fábrica** (receitas prontas em [Casar o que é desenhado](#casar-o-que-é-desenhado)).

### Onde gravar o que se aprendeu
O estudo não fica numa nota solta: cada achado vira regra na skill da etapa (no `SKILL.md` dela, na seção certa), e o estudo do canal fica em `ref/<canal>/ESTUDO.md` do projeto com
só fontes, números, correções e o mapa de onde cada regra foi parar. Estudo que já virou base está no apêndice desta skill (seção de evidências).

| Achado | Vai para |
|---|---|
| fórmula de roteiro, ritmo de fala | `roteiro/templates/` |
| FX com receita, câmera, direção | `animacao/templates/glossario-fx.md`, `animacao/SKILL.md` |
| luz | `skills/animacao/SKILL.md#luz-de-cenário-fx-e-shaders` |
| posicionamento, identidade, câmera, luz/FX como critério de aceite | `skills/edicao/SKILL.md#qa-visual-em-cinco-etapas--luz-e-fx` |
| legendas (tempo pelos pixels, tamanho pela tinta), títulos | `edicao/SKILL.md`, `edicao/templates/publicacao.md` |
| componente reconstruído no reverso (card, legenda, transição) | tipo de clipe no EDL / `src/components/`, citado em `animacao/SKILL.md` |
| operação do canal, originalidade | `canal/SKILL.md` |

## Medir pelos pontos de qualidade
Depois do `analyze`, `$VF pontos ref/<slug>` mede transições
(dissolves × cortes secos, duração), vida (frames parados), arco de luz (temperatura e luma por plano) e a faixa
da legenda, e grava `ref/<slug>/pontos.json`. Leia então quadro a quadro com faixas os trechos de cada
ponto (cenário persistente, identidade, junções de câmera, luz, FX) e compare com o QA visual (etapas 3, 3b, 5, 6).
Rode o mesmo script no nosso render para comparar número com número, e `$VF diff` quando o nosso for uma reconstrução
direta da referência.

## Estudos salvos
- Seção «Evidências, canal de shorts história absurda → mecanismo» (apêndice abaixo): evidências de 4 shorts "história absurda → mecanismo" (6,5-35M views): vídeos, números medidos, correções do estudo e o mapa de onde cada regra mora nas skills.
- Seção «Origem: reverse-any-video (HyperFrames)» (apêndice abaixo): de onde veio o método de reverso (HyperFrames `reverse-any-video`, Apache-2.0) e o que mudou.

Ao estudar um canal novo, cubra as mesmas dimensões: números (ritmo, fala, movimento, cor, `pontos.json`, `cortes.json`, `legendas.json`), fórmula de roteiro, texto e legenda (tinta, trocas pelos pixels), como o mundo é feito, FX com receita, os 5 pontos de qualidade (posicionamento, identidade, câmera, luz, FX), operação (cadência, títulos, descrição) e o que **não** copiar; depois distribua pela tabela acima. Meça o movimento com `vf frames` (campo `slow`) e compare com os nossos vídeos.

---

# Referências incorporadas (base permanente desta skill)

Estas seções eram arquivos soltos em `references/`; agora fazem parte da base e valem **sempre**, sem o usuário precisar pedir.
Em conflito com o texto acima, vale a seção mais específica e mais recente (reversos medidos > regra genérica).

## Reverter um vídeo (reconstruir quadro a quadro)

`VF=${CLAUDE_PLUGIN_ROOT}/bin/vf`

Adaptado do `reverse-any-video` do HyperFrames ([Origem: reverse-any-video (HyperFrames)](#origem-reverse-any-video-hyperframes)). O resultado é um projeto da fábrica
(HyperFrames ou Remotion) cujo render bate com o original **frame a frame** e continua editável. É o nível acima do
estudo: o estudo diz *qual é a fórmula*; o reverso prova que a gente sabe *fazer igual*, e deixa componentes,
receitas e tempos reaproveitáveis.

### Quando, e com que direito
- Reverta vídeos que o usuário tem direito de usar (próprios, encomendados, licenciados). Vídeo de terceiro se reverte
  **só para estudo**: o projeto fica em `ref/<slug>/reverso/`, nunca é publicado, e o que sai dali para um vídeo
  nosso são receitas, tempos e componentes, nunca roteiro, voz, personagens, marca ou planos (regra "Não copiar").
- Reconstrua o vídeo como ele é. Remix só quando o usuário pedir.
- Trabalhe sozinho: um agente segurando o filme inteiro rende mais que sub-agentes que reassistem cada um um pedaço.
  Vídeo de mais de ~1 min: trabalhe por seções (diga quantas) e feche cada uma antes da próxima.

### 0. Abrir
```
$VF analyze "<url ou arquivo>" -o ref/<slug> --lang auto
```
Já sai com specs, sheets, `words.json`, `cortes.json` (frame exato + candidatos a jump cut), `faixas/` em cada corte,
`legendas.json` (trocas pelos pixels + lead contra a voz) e `pontos.json`.
Retomando (já existe `ref/<slug>/REVERSO.md` ou projeto pela metade): leia o `REVERSO.md`, recomece do primeiro item
não fechado. Um passo que a sessão anterior abandonou ganha mais uma tentativa; depois pergunte ao usuário.

### 1. O original decide o quadro
1. **Canvas = probe.** A composição raiz tem exatamente o tamanho do original; o fps é o dele (NTSC fica fração:
   `30000/1001`); a duração é frames ÷ fps do vídeo, não o comprimento do áudio. O padrão do template quase nunca serve.
2. **Cada corte no seu frame.** `cortes.json` lista os cortes e os **candidatos** (picos de movimento que
   o histograma não marca: jump cut, punch-in na mesma tomada, flash). Leia `faixas/corte_<frame>.jpg` de cada candidato e decida.
   Todo plano começa no tempo listado. Tempo = frame ÷ fps **arredondado para baixo** (frame 83 a 30 fps = `2.766666`;
   `2.767` cai um frame atrasado). No Remotion, trabalhe direto em frames.
3. **O som é o do original** enquanto o objetivo é casar: um `<audio>` com o arquivo original sobre o filme inteiro
   (sem extrair nem recodificar), todos os clipes mudos. Num vídeo nosso derivado do reverso, a trilha vira a nossa
   (`vf voz`, `vf mix`), e o diff de som passa a medir só o offset da nossa narração.
4. **Leia frames consecutivos onde algo muda**: cada corte, entrada, saída e transição, alguns frames de cada lado.
   ```
   $VF faixa ref/<slug>/source.mp4 --de 240 --ate 255 [--roi x,y,w,h] -o ref/<slug>/faixas/f240.jpg
   ```
   Folhas a cada 1 s ou 0,25 s perdem o timing de 1-3 frames, a direção de entrada/saída, blur e dissolve no corte e
   flashes de um frame. Se a faixa avisar "não são consecutivos", estreite o intervalo.

### 2. Cada camada
| Camada | Como entra |
|---|---|
| **Componente** (texto, legendas, stickers, cards, UI, gravação de tela, gráficos, mapas) | refeito em HTML/React (HyperFrames ou Remotion) |
| **Sub-asset** dentro do quadro (foto, clipe, capa, logo, ícone, pessoas dentro de uma foto/colagem) | recortado do original na sua própria caixa. Logo: recortado onde aparece maior, ou a marca real (SVG oficial); nunca desenhado à mão |
| **Pessoa em cena** | regerada por plano: [Regerar uma pessoa em cena](#regerar-uma-pessoa-em-cena) |
| **Filme animado ou pintado** | [Filmes animados e pintados](#filmes-animados-e-pintados) |

Nunca toque o quadro inteiro do original como fundo. O que decide se o desenhado bate (texto pela tinta, troca de
legenda pelos pixels, cortes duros, fundo, motion blur, receitas de vidro, gradiente, preenchimento e contorno):
[Casar o que é desenhado](#casar-o-que-é-desenhado). Olhe cada palavra grande pela vida inteira dela antes de construí-la.

Renderer: **HyperFrames** (HTML + GSAP, timeline buscada: as receitas de `casar-desenho.md` entram direto) para
motion graphics, cards, legendas e vídeo-com-camadas; **Remotion** quando precisar de componente React, three.js ou
`remotion-three`. Ver tabela de renderers em `animacao/SKILL.md`.

### 3. Conferir uma vez, no fim
1. Durante a construção, confira momentos sem render completo: still do nosso (`render-hf.sh --from t --to t+0.1`,
   `npx remotion still`, `$VFM -still N`) e
   `$VF diff <original> <nosso.mp4|still> --at t,t,…` (SSIM e lado a lado nesses instantes).
2. Quando todo plano tiver conteúdo: lint do renderer (`hyperframes lint`, `tsgo`) e corrija os erros. Mantenha o que o
   próprio original faz (cores, texto minúsculo) mesmo que o lint ou o `vf qa` reclame. Depois render completo no fps
   do original e:
   ```
   $VF diff ref/<slug>/source.mp4 ref/<slug>/reverso/out.mp4 --sbs -o ref/<slug>/reverso/diff
   ```
   O diff dá: tamanho/fps/frames diferentes, cortes do original que faltam no nosso, cortes sobrando e cortes um frame
   fora, offset do som, trechos com SSIM < 0,6 (conteúdo faltando) e os piores momentos com o lado a lado
   (original | nosso).
3. Corrija o que ele aponta e você **vê**: corte ou elemento faltando, tempo, tamanho, peso ou cor errados. Renderize
   e rode o diff mais uma vez, e pare. Grão, compressão e fonte substituta baixam o SSIM de qualquer jeito: case o
   aspecto, não o pixel.

### 4. Entregar
- `ref/<slug>/REVERSO.md` curto: o que foi refeito em código, recortado e regerado; o que é aproximado (fonte
  substituta, plano gerado); os números do último diff. Um comando escrito ali é **nota, não script**: ao retomar,
  remonte-o pela receita de onde veio (todas as flags, `--prompt` incluso) e nunca rode como está escrito.
- Mostre ao usuário o lado a lado (`diff/lado_a_lado.jpg`) e abra o preview do projeto (HyperFrames preview ou Remotion
  Studio) para ele continuar editando.
- O que o reverso ensinou vai para as skills pela tabela "Onde gravar o que se aprendeu" do `SKILL.md`. Componentes
  reaproveitáveis (tipo de legenda, card, transição) viram tipo de clipe no EDL ou componente em `src/components/`.

## Casar o que é desenhado

`VF=${CLAUDE_PLUGIN_ROOT}/bin/vf`

Onde reconstruções anteriores perderam pontos nas camadas desenhadas, e o que resolveu (do `reverse-any-video`,
[Origem: reverse-any-video (HyperFrames)](#origem-reverse-any-video-hyperframes)). Vale para o reverso e para o estudo: são as mesmas medidas.

### Tempo
- Gráfico muda em frame exato. Um elemento que está inteiro no frame 241 é posto ali, não entra com fade; só anime
  (tween) o que você viu se mover por vários frames. Câmera que chega em um frame é um `set`, não um tween.
- **Legendas:** o primeiro e o último frame de cada grupo saem dos **pixels da faixa da legenda**, frame a frame:
  ```
  $VF eventos ref/<slug>/source.mp4 --roi <faixa> [--branco] -o ref/<slug>/eventos_<nome>.json   # só se o analyze não pegou
  ```
  Legenda branca: o `vf analyze` já grava `legendas.json` com a faixa e as trocas; outra cor: faixa lida à mão + `vf eventos --roi`. As palavras vêm do
  `vf transcribe` (que pode errar nomes); os tempos de troca vêm dos pixels, porque legendas costumam adiantar ou
  atrasar a voz. Troque seco, a menos que o original faça fade.
- Blur, dissolve ou wipe num corte fazem parte do corte: reconstrua nos frames medidos (dissolves deste tipo de vídeo
  duram 6-10 frames; estimativa a olho erra para menos).

### Tamanho, tipo e posição
- **Tamanho do texto pela tinta, não a olho:** meça a mesma linha no original e num still do nosso e compare altura e
  largura da caixa de tinta; ajuste `font-size`, depois `letter-spacing`, até baterem por poucos pixels.
  ```
  $VF tinta ref/<slug>/source.mp4 --t 4.2 --roi 60,1300,960,220
  $VF tinta out/still_4.2.png --roi 60,1300,960,220
  ```
  Fonte substituta costuma compor mais larga; compare os numerais também. Depois compare o `peso` (escuridão média da
  tinta) para o peso da fonte, e procure contorno ou sombra.
- Família pelos traços (geometria, contraste, altura-x, terminais): teste 2-3 candidatas no tamanho medido antes de
  escolher. Prefira fonte já no projeto, depois Google Fonts em `assets/fonts/` (licenças em
  `assets/templates/fontes-cc0.md`). Diga no `REVERSO.md` quais são substitutas.
- Posições vêm de caixas medidas em pixels da fonte; o canvas tem o tamanho do original, então entram como medidas.

### Aspecto
- **Motion graphics:** o fundo cobre a maior parte do quadro. Amostre uma grade do fundo vazio em vários momentos e
  case gradiente e brilho ao longo do tempo.
- **Movimento rápido no original tem motion blur;** bloco nítido em velocidade conta como errado. Borre ao longo do
  movimento enquanto ele está rápido (receita abaixo).
- **Pontos e texturas de pixel:** meça a malha (passo, deslocamento, cor) num frame e renderize dessa grade.
- **Gráfico plano que se move como filmagem** (mapa sob câmera, diagrama que rola): trace cada plate em formas de cor
  chapada e ajuste o movimento de câmera; casa muito melhor que redesenhar a partir de dados de fora.

### Cada palavra grande, pela vida inteira
Faça uma faixa de frames consecutivos sobre a caixa dela, do frame em que aparece ao frame em que sai:
```
$VF faixa ref/<slug>/source.mp4 --de <entra> --ate <sai> --roi <caixa> --max 16
```
Leia como chega (pop, escala, fade, digitação, palavra a palavra, wipe), como muda na tela (preenchimento varrendo,
brilho, contador, troca de cor: direção e duração) e como sai. Depois amplie em tamanho real e diga de que as letras
são feitas: sólido, gradiente, vidro, contorno, glow, vazado.

### Receitas que uma timeline buscada reproduz (HyperFrames/GSAP ou Remotion)
- **Preenchimento que varre as letras:** duas cópias da palavra; a acesa por cima, `clip-path: inset(0 100% 0 0)`
  animado até `inset(0 0 0 0)` no tempo e direção medidos.
- **Texto em gradiente:** `background: linear-gradient(<direção>, <as duas cores>)` com `background-clip: text` e
  preenchimento transparente.
- **Texto de vidro sobre filmagem** (letras mostram a filmagem de trás entortada, borda escura e aresta clara): uma
  segunda cópia do plano dentro das letras, recortada por um `<clipPath>` SVG com o `<text>`, entortada por
  `feTurbulence` (`baseFrequency` ~0,02, seed fixa) em `feDisplacementMap` (scale 40-60); uma cópia mais escura do
  texto multiplicada por cima a 15-35%, contorno escuro de 2-3 px, aresta clara em cima. Fica no grupo de câmera do plano.
- **Texto vazado em contorno:** `-webkit-text-stroke` na largura medida, preenchimento transparente.
- **Motion blur direcional:** `<feGaussianBlur stdDeviation="0 0">` SVG no wrapper que se move, com `stdDeviation`
  animado (`"24 0"` borra na horizontal). `blur()` do CSS é simétrico e fica errado.
- **Rastro fantasma:** 2-4 clones atrás do elemento ao longo do movimento, opacidade ~0,5, 0,3, 0,15.
- **Glow:** `text-shadow` ou `drop-shadow` empilhados, animando raio e alfa.
- **Máscaras e wipes:** `clip-path` ou `mask-image` com parada animada.
- **Flash:** camada de quadro inteiro exatamente nos frames medidos.
- **Grão:** `feTurbulence` SVG com seed fixa, trocada por frame para grão em movimento. Grão baixa o SSIM de qualquer
  jeito: case o aspecto, não os pixels.

No mygo/EDL, várias dessas já existem como transição ou overlay (`blur`, `flash`, `punch`, grão, vinheta): use o
tipo existente antes de escrever um novo, e registre receita nova em `animacao/templates/glossario-fx.md`.

## Regerar uma pessoa em cena

`VF=${CLAUDE_PLUGIN_ROOT}/bin/vf`

Adaptado do `people.md` do `reverse-any-video` ([Origem: reverse-any-video (HyperFrames)](#origem-reverse-any-video-hyperframes)). Lá a regeração é com HeyGen; aqui é com o
gerador de vídeo IA que o projeto usa (`animacao/templates/ia-video.md`: Veo pelo Google Flow, Kling, Runway…) ou
HeyGen se o usuário tiver conta. O método é o mesmo.

Toda pessoa em cena, falando ou não, é regerada, para que o rosto do original e o texto gravado sobre ele nunca saiam
no nosso. O que faz a pessoa regerada casar é **o próprio clipe do original guiando o movimento** e **um plano gerado
por plano do original**. Se o usuário disser para não regerar, recorte a pessoa na própria caixa e avise que o texto
gravado veio junto (isso só serve para estudo, nunca para publicar).

### A receita
1. **Um plano por plano do original.** Pelo `cortes.json`: um plano gerado nunca atravessa um corte, jump cuts e
   punch-ins inclusos. Uma tomada atravessando um jump cut apaga o corte; um guia de movimento que cruza um corte faz o
   gerador cortar onde quiser. Geradores fazem 5-15 s (Veo ~8 s): plano menor é pedido no mínimo e aparado; plano maior
   é dividido onde o original reenquadra, senão encadeado: a referência da parte seguinte é o último frame da anterior.
2. **Um plate por plano:** um frame real do plano, no aspecto do original, com todo o desenhado e todo **outro** rosto
   (foto na parede, sticker) apagado, porque o gerador pode animar o rosto errado. Marca pequena: inpaint; onde a pessoa
   se mexe: mediana temporal; texto grande ou cruzando a pessoa: edição de imagem (Nano Banana no Flow, pedindo para
   remover o texto e manter todo o resto). Confira que o cenário continuou nítido.
3. **Gere todos os planos de uma vez,** em segundo plano, e construa os gráficos enquanto renderizam. Por plano:
   plate como referência/primeiro frame, o plano original como guia de movimento quando o gerador aceita (HeyGen
   `--motion`; Veo/Kling: image-to-video + prompt descrevendo o movimento e a câmera medidos), a voz do original naquele
   trecho para sincronia labial quando o gerador aceita, aspecto do original, duração do plano, prompt "quem, onde, o
   que faz, a câmera". Guia com texto gravado: mascare a caixa do texto, nunca uma faixa inteira (gesto embaixo de
   máscara se perde). Pessoa que não fala não recebe áudio. Limite de cota/crédito que o usuário deu: orce antes e
   pergunte antes de cortar uma pessoa para caber.
4. **Confira cada plano quando chegar:** sem corte dentro (`$VF frames <plano>` não pode listar corte; flash ou chicote
   lidos na faixa são exceção), nenhum texto do original, rosto com caixa a até 5% da do original (meça as duas caixas
   em frames do início e do fim). Plano que falha: regere uma vez; depois apare para a parte boa. Plano recusado ou que
   falhou ganha mais uma tentativa nesta sessão ou na retomada; depois pare e pergunte se fica o original por enquanto
   (só estudo) ou se o plano cai. Registre provedor, modelo, seed e prompt no manifest.
5. **Enquadre:** escale e mova cada plano para a caixa do rosto cair sobre a do original no início e no fim do plano,
   animando entre elas só onde a câmera do original se move. O enquadramento salta nos cortes e em nenhum outro lugar.
6. **Texto atrás da pessoa:** onde o texto do original passa atrás dela, recorte-a do plano (remoção de fundo para
   `.webm` com alfa) e empilhe plano, texto, recorte.

Mantenha a voz do original como trilha **só enquanto casa** e os planos mudos. Não clone voz nem faça avatar de quem
está no original: num vídeo nosso, a voz é a nossa (`vf voz`) e a pessoa é personagem nosso do elenco travado
(`animacao/scripts/elenco-lock.mjs`). Pessoas dentro de uma foto, colagem ou print são sub-assets, recortadas junto.

## Filmes animados e pintados

Adaptado do `animated.md` do `reverse-any-video` ([Origem: reverse-any-video (HyperFrames)](#origem-reverse-any-video-hyperframes)). Para medir o look (contorno, luz, grade,
DOF, atuação), use [Medir o look cartoon: 2D em 3D](#medir-o-look-cartoon-2d-em-3d); este arquivo trata de **reconstruir**.

Num filme pintado à mão ou animado em 3D, personagem, mundo e câmera são uma imagem só: as camadas não se separam.
Decida plano a plano: construa o que o código carrega e gere o resto. Avise antes de começar, na língua do usuário:

> Este filme é pintado, então vou reconstruir em código o que der e regerar o resto a partir dos próprios frames,
> plano a plano. As partes em código ficam editáveis; os planos gerados voltam como clipes que dá para trocar, não
> camadas que dá para mexer.

### O que é código e o que é gerado
- **Código:** texto e letreiro à mão, logos, cartela final, luz que fica sobre a imagem (flashes, glows, o anel de um
  portal), e câmera andando sobre um mundo parado: meça a câmera e reconstrua o mundo como camadas separadas a partir
  de plates limpos (o pipeline de plates/sprites do `cutout-2d` e o `remotion-three` da fábrica), nunca o quadro inteiro.
- **Gerado:** personagem atuando, imagem que se transforma, e detalhe fino que escorre (linhas de fluxo), que o código
  desenha no formato errado.
- **Os dois:** num plano misto, gere a atuação e ponha o código por cima.

### A receita de um plano gerado
Igual a [Regerar uma pessoa em cena](#regerar-uma-pessoa-em-cena), um plano gerado por plano do original, com estas mudanças:
1. **Leia os cortes a olho.** Luz repentina dentro de um plano pode ser listada como corte (pico de histograma pode ser
   flash). Olhe a faixa de cada um: a mesma imagem sob outra luz é um plano só. Junte os pedaços num guia só.
2. **O plate é o primeiro frame do plano** com texto e logos removidos por edição de imagem.
3. **Gere a partir do plate, com o plano como guia** (image-to-video; com guia de movimento quando o gerador aceita),
   no aspecto do original, prompt com o estilo da pintura, o que se move e a câmera. Mascare texto desenhado no guia.
   Apare o guia aos frames do próprio plano: deixe de fora os frames misturados de um dissolve nas pontas, senão
   volta como o plano vizinho.
4. **Enquadre** comparando uma forma estável no início e no fim do plano com
   `vf diff <original> <nosso> --at t,t,…`, e ajuste escala e posição à mão (medir rosto é para rosto real).
5. **Retime.** Geradores executam os movimentos de câmera atrasados, então um plano gerado raramente alinha como vem.
   Case os movimentos dele com os frames do original e ajuste início do clipe (`trim`/`data-media-start`) e velocidade
   (`playback-rate`) plano a plano.

O `REVERSO.md` lista quais planos são gerados e quais camadas são código.

## Medir o look cartoon: 2D em 3D

Derivado do estudo em [claude-animated-shorts](https://github.com/mromidev/claude-animated-shorts). Origem fixada em `skills/animacao/templates/remotion-three/ORIGEM.md`. Os números abaixo são alvos iniciais de um estilo estudado, não medições de todo vídeo cartoon.

### Protocolo de análise

Além de cortes/WPM, analise movimento, profundidade, texturas, personagens, luz, contorno e grade. Salve números, método, resolução/FPS, incerteza e frames usados em `ref/<slug>/reports/<tema>.md`. O relatório alimenta a style bible e os critérios por plano. Mascare legendas gravadas antes de medir cor/ink ou estimar movimento.

Uma folha por plano não mede câmera nem atuação. Extraia trechos densos e acompanhe fundo e personagem separadamente. Corrija o movimento da câmera antes de avaliar bob, passada, piscada e pé deslizando. Um pico de histograma pode ser flash, não corte. Movimento subpixel não pode ser tratado como ausência de movimento: o estudo inicial dizia “ease-out bursts/80% holds”; a análise posterior com ajuste subpixel corrigiu isso para glides simétricos e câmera quase sempre ativa. Prefira a medição corrigida.

| Dimensão | Ponto de partida medido / o que comparar |
|---|---|
| Formato/fala | vertical 30 fps, mediana ~60 s, 3,5–4,1 palavras/s; voz já no início |
| Movimento | glide ~23 frames, ~10 de ataque e 10 de saída; pico típico 14–16 px/frame a 720p, teto de trabalho ~25 |
| Câmera 3D (2 refs, 2,5 M e 35 M views) | glide 28 f a 14-20 px/f + whip 10-13 f a 48-54 px/f com corte no pico; mediana 4-5 px/f; ≤ 6 % parados: [Câmera 3D, transições e detalhamento (reverso de duas referências)](../animacao/SKILL.md#câmera-3d-transições-e-detalhamento-reverso-de-duas-referências), `scripts/camera.py` |
| Atuação (2 refs) | rosto em poses (~1 troca/3 f nas reações, hold ≤ 8 f), blink de cobertura 2 f, pop 1-2 f, mola 1,0→1,25 em ~8 f, cascata 3-6 f, caminhada de pânico 12 f: [Atuação dos personagens: gesto, fluidez e expressão (reverso de duas referências)](../animacao/SKILL.md#atuação-dos-personagens-gesto-fluidez-e-expressão-reverso-de-duas-referências) |
| Holds/impactos | push ~0,14%/frame na mediana quieta; kick alterna sinal e acaba em 6–8 frames; sem float de câmera de mão |
| Desenho | cabeça não circular, adulto ~3,5 cabeças, contorno ameixa próprio, membros simples |
| Atuação | a cada frame durante ação; bob 3–7%, lean 1–7°, passo 9–12 frames, pé apoiado estável |
| Piscada | quatro frames, intervalo 0,5–2,3 s, cobre expressão |
| Ink do mundo | ~3 px a 1080 de largura, silhueta/depth/normal; não horizonte nem contorno duplo do card |
| Cor dia | luma mediana ~0,57, p5 sem ink ~0,23, chroma C* p90 iluminado ~55; manter pretos coloridos fora da tinta |
| Golden | horizonte pêssego, sombra violeta-azul, contraluz; não monocromia laranja |
| Profundidade | DOF em CU/MS/inserts em ~1/3 do tempo, 10–16 px a 1080, abertos nítidos, fog cor do horizonte |
| Textura | juntas, volumes e pinceladas visíveis em escala útil, sem ruído cobrindo o material |

Fórmula narrativa e som: gancho paradoxal, contexto breve, escalada, mistério, mecanismo com analogia e payoff irônico; música e SFX sob a voz. Legenda observada na referência não implica legenda obrigatória no projeto.

Compare cortes equivalentes (dia/golden, CU/aberto) e normalize resolução/recorte antes de concluir. Separe diferenças de albedo, luz e pós: uma curva global não conserta sombra sem cor ou card emissivo. Para convergir, siga `skills/edicao/SKILL.md#revisão-visual-e-entrega-cartoon`. Frames e vídeos de referência são material de estudo local, nunca entrega nem ingrediente do vídeo.

## Evidências: canal de shorts "história absurda → mecanismo"

Registro das medições que sustentam as regras da fábrica. **As regras moram nas skills de etapa** (mapa no
fim); este arquivo guarda só fontes, números e correções, para reestudar ou contestar uma regra com dados.
Serve pela **gramática**: nunca copie roteiro, personagens, marca, voz, cenários ou planos.

### Vídeos estudados

| Id | Título | Views (na coleta) | Coleta | Método |
|---|---|---|---|---|
| A | The Ancient Jar That Warned an Empire (`VS1Z_Q-Klt8`) | 35,0M | 16 e 17/11/2026 | `vf analyze` + `pontos` + folhas densas |
| B | Why Perfect Railroads Don't Work (`7xS87iActkU`) | 29,9M | 16 e 17/11/2026 | idem |
| C | The Job Nobody Wants in Japan (`0m6G8pDtzNs`) | 18,6M | 17/11/2026 | idem |
| D | short "árvore na estrada" (o de mais FX) | 6,5M | 16/11/2026 | `vf analyze` + folhas densas (id não registrado) |
| — | títulos e views de 152 shorts do canal | — | 16/11/2026 | lista pública |

### Números (medição de 17/11/2026; a de 16/11 entre parênteses quando diferente)

| | A | B | C | D |
|---|---|---|---|---|
| Duração | 64,8 s | 65,2 s | 60,5 s | 59,4 s |
| Palavras / WPM | 235 / 218 | 213 / 197 | 224 / 223 | — / 220 |
| Fala ocupa / maior pausa | 95 % / 0,24 s | 99 % / 0,07 s | 94 % / 0,42 s | 96 % / 0,22 s |
| Fala começa em | 0,02 s | 0,07 s | 0,03 s | 0,04 s |
| Fim do gancho | 5,0 s | ~3,4 s | 4,2 s | — |
| Planos detectados | 20 (18) | 13 (14) | 27 | 20 |
| Cortes/min · mediana | 17,6 · 2,8 s | 11,0 · 3,7 s | 25,8 · 2,0 s | 19 · 2,7 s |
| Transições suaves | 15 de 19 | 12 de 12 | 20 de 26 | — |
| Dissolve mediano | 7 f (0,23 s) | 9,5 f (0,32 s) | 7 f (0,23 s) | — |
| Frames parados · vida mediana | 0,05 % · 0,120 | 0,05 % · 0,149 | 0,06 % · 0,137 | 0 % · 0,125 |
| Luma (média · mín-máx por plano) | 0,43 · 0,30-0,61 | 0,44 · 0,26-0,68 | 0,51 · 0,27-0,70 | 0,43 |
| Arco de temperatura (Q quente, F frio) | `·Qqq··QQQQQFffFFFqQQ` | `QFq·QqQffQQqq` | `··FQF···Fff·fFFQqQFqFFFF·FF` | — |
| Faixa da legenda (altura) | 0,70-0,72 | 0,69-0,72 | 0,70-0,72 | — |

Nosso short cutout de referência, na mesma régua: vida mediana ~0,035 (4x menos movimento).

### Correções feitas em 17/11/2026 (o que o estudo de 16/11 dizia e estava errado)

| Antes | Medido | Onde foi corrigido |
|---|---|---|
| dissolves de 2-3 frames (estimativa visual) | 6-10 frames (0,2-0,3 s), conferido quadro a quadro em C 7,8 s | glossário, `animacao` SKILL, QA etapa 5 |
| 4 / 11 / 13 dissolves por vídeo | 15 de 19, 12 de 12, 20 de 26 transições suaves (`pontos.json`) | este registro |
| legenda a ~62 % da altura | 0,69-0,72 nos três vídeos | `edicao` SKILL (legendas), QA etapa 3 |
| a 2ª frase sempre abre com "Veja," | A e B: sim (3-7 s); C: "Veja" só abre o mecanismo (82 %) | `roteiro/templates/short-historia-mecanismo.md` |
| beat de pergunta antes do payoff | presente em D; A, B e C vão direto | idem (beat opcional) |
| golden hour é a luz padrão | a temperatura muda por ato; golden é um dos climas | glossário (seção 4), `mundo-3d-blender.md` |
| luma ~0,43 em todas as cenas | média 0,43-0,51; por plano 0,26-0,70; noite ≥ 0,26 | `mundo-3d-blender.md`, QA etapa 6 |
| A tinha 18 planos, B 14 | 20 e 13: o detector junta enquadramentos costurados por movimento | este registro (planos ≠ enquadramentos) |

### Mapa: onde cada parte do estudo virou regra

| Tema | Skill / arquivo |
|---|---|
| Fórmula do roteiro, ritmo de fala, variações A/B/C, visual por beat | `roteiro/templates/short-historia-mecanismo.md` |
| Catálogo de FX com receitas (D + A/B/C) e vocabulário | `animacao/templates/glossario-fx.md` (seção 7) |
| Luz: arco de temperatura, ênfase quente, gobo, poça, contraluz, noite legível | `skills/animacao/SKILL.md#luz-de-cenário-fx-e-shaders` |
| Câmera: junções, dissolve andando, chicote, porta, cortina de FX, rack focus | `animacao/SKILL.md` + QA etapa 5 |
| Direção: câmera nunca para, pose-to-pose com hold, uma ideia por plano | `animacao/SKILL.md` (direção de animação) |
| Como o mundo é feito (cards 2D em PBR, luz de cinema, fratura, ferramenta) | `animacao/templates/mundo-3d-blender.md` |
| Posicionamento, identidade, cenário persistente, faixa da legenda | `skills/edicao/SKILL.md#qa-visual-em-cinco-etapas--luz-e-fx` (3, 3b) |
| Legendas e títulos | `edicao/SKILL.md` (legendas) e `edicao/templates/publicacao.md` |
| Operação do canal, voz como marca, pivô de formato, risco de cópia | `canal/SKILL.md` |
| Método de medição (`pontos.json`, faixas, quadro a quadro) | `analise/SKILL.md` |

## Origem: reverse-any-video (HyperFrames)

- Fonte: https://github.com/heygen-com/hyperframes/tree/main/skills/reverse-any-video
- Commit estudado: `e0470b0add0569e158b0b07109155a9c760a72e3` (2026-11-18)
- Licença: Apache-2.0 (© HeyGen). Texto traduzido e adaptado; esta nota registra a origem e as mudanças.

### Para onde foi cada arquivo
| Upstream | Aqui |
|---|---|
| `SKILL.md` (contrato do quadro, camadas, conferência no fim, `REVERSE.md`) | [Reverter um vídeo (reconstruir quadro a quadro)](#reverter-um-vídeo-reconstruir-quadro-a-quadro) + modo "Reverter" do `SKILL.md` |
| `references/match.md` | [Casar o que é desenhado](#casar-o-que-é-desenhado) |
| `references/people.md` | [Regerar uma pessoa em cena](#regerar-uma-pessoa-em-cena) |
| `references/animated.md` | [Filmes animados e pintados](#filmes-animados-e-pintados) |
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
