# Escopo `reverso` da skill analise

> Carregado só quando se aplica: só no modo "reverter" (reconstruir um vídeo). O perfil ativo decide (`$VF perfil leitura etapa=<etapa>`); não leia escopos de outros perfis.

## Reverter um vídeo (reconstruir quadro a quadro)

`VF=${CLAUDE_PLUGIN_ROOT}/bin/vf`

Adaptado do `reverse-any-video` do HyperFrames ([Origem: reverse-any-video (HyperFrames)](origem.md#origem-reverse-any-video-hyperframes)). O resultado é um projeto da fábrica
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
| **Pessoa em cena** | regerada por plano: [Regerar uma pessoa em cena](pessoas.md#regerar-uma-pessoa-em-cena) |
| **Filme animado ou pintado** | [Filmes animados e pintados](animado.md#filmes-animados-e-pintados) |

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
[Origem: reverse-any-video (HyperFrames)](origem.md#origem-reverse-any-video-hyperframes)). Vale para o reverso e para o estudo: são as mesmas medidas.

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
