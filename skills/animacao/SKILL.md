---
name: animacao
description: "Animação da fábrica: cutout 2D com sprites e plates no mygo/Remotion, desenho e atuação cartoon Canvas2D, personagens 2D iluminados em mundo 3D com three.js (template incluído), câmera, ink, DOF e pós; também motion graphics, vídeo IA, mapas 3D e motor estático para yt-long. Use para animar personagens/cenas ou preparar cenas e EDL de um projeto video-factory. Inclui edl-check e checagem visual; Ken Burns não conta como animação no perfil animado."
---

# Animação (etapa 3 da fábrica)

## Antes de qualquer passo: leituras e travas do perfil
`$VF perfil leitura etapa=animacao` (o mesmo que `factory.yaml > leitura.animacao`): leia **todos** os arquivos listados antes de
começar. Não são opcionais e não dependem de o usuário pedir: o perfil (`cartoon-3d` por padrão em short, `estatico` em
long) já decidiu. A etapa só vira `feito` com as travas de `$VF perfil travas etapa=animacao` satisfeitas. Sem projeto
(fora de uma pasta com `factory.yaml`), use `$VF perfil leitura etapa=animacao perfil=<perfil do canal ou padrão>`.


Ferramental JS/TS: siga [Bun e tsgo/tsrs](../factory/SKILL.md#ferramental-javascript-e-typescript) ao executar ou alterar scripts e templates.

Entrada: `roteiro/beats.json` com tempos (`vf align`), `data/words.json`, `assets/style-bible.md`. Saída: `data/edl.json` com **cenas animadas**, aprovado pelo `edl-check`, e stills de checagem conferidos.

`VF=${CLAUDE_PLUGIN_ROOT}/bin/vf` · `VFM=${CLAUDE_PLUGIN_ROOT}/bin/vf-mygo` · `B2E=${CLAUDE_PLUGIN_ROOT}/skills/animacao/scripts/beats2edl.mjs` · `CHK=${CLAUDE_PLUGIN_ROOT}/skills/animacao/scripts/edl-check.mjs`

## Cartoon 2D e personagens 2D em mundo 3D
Nos perfis `cartoon-3d` (padrão de short) e `cartoon-2d`, tudo isto, mais o apêndice «Referências incorporadas» no fim deste arquivo (câmera 3D, atuação, mundo 3D, desenho 2D, luz/FX), é base permanente: não depende de o usuário pedir.
- Desenho Canvas2D, proporções, expressões, piscadas, atuação e exportação: [cartoon 2D](#desenho-e-atuação-cartoon-2d).
- **Câmera, transições e detalhamento (medidos em 2 referências de 2,5 M e 35 M views; leia primeiro):** [Câmera 3D, transições e detalhamento (reverso de duas referências)](#câmera-3d-transições-e-detalhamento-reverso-de-duas-referências). Movimentos obrigatórios do perfil: track lateral baixo, macro push, orbit, crane, whip com borrão direcional que esconde o corte, vapor→creme e oclusor de primeiro plano. Código: `templates/remotion-three/src/videos/cartoon/camrig.ts` + `whipblur.ts`. Trava medida: `python3 -I skills/analise/scripts/camera.py out/video.mp4 --confere` (código 0).
- **Atuação (gesto, fluidez, expressões; lida quadro a quadro nas mesmas referências):** [Atuação dos personagens: gesto, fluidez e expressão (reverso de duas referências)](#atuação-dos-personagens-gesto-fluidez-e-expressão-reverso-de-duas-referências). Rosto em pose-to-pose com blink de cobertura, corpo contínuo com mola, cascata de grupo, FX 2D de emoção. Código: `atuacao.ts` (`SUSTO`, `RISADA`, `caminhada`, `mola`, `cascata`, `piscada`).
- Timeline, mundo, cards iluminados, câmera, ink, DOF e pós: [2D em mundo 3D](#cards-2d-em-mundo-3d-remotion--threejs) (onde divergir da câmera, vale o camera-3d-reverso).
- Template executável local: `templates/remotion-three/`; origem MIT em `ORIGEM.md`. Use `toon.ts` para sprites mesmo quando o renderer final for mygo.
- **Luz de cenário, FX e shaders:** [Luz de cenário, FX e shaders](#luz-de-cenário-fx-e-shaders). Rig por cenário (interno e global) para harmonia, cues dinâmicos (`spot`, `rays`, exposição, temperatura) para destacar personagem e exaltar a cena, régua de qualidade de FX e o motor GLSL em `templates/remotion-three/src/fx/` (`ShaderFx`, `LightCueEffect`, composições `FxSheet`/`FxLab`).
- FX em sprites para o mygo: `bun scripts/fx-pack.mjs <efeito-pixelfx | sheet.json | pasta de PNGs> public/sprites/fx-<nome>` (pixelfx e pixel-splats ficam em `ref/fx/` depois do `vf init`).
- Neste perfil, atuação pontual e câmera podem sustentar o plano; não imponha idle em figurantes. O movimento precisa existir na imagem, e não só nas flags do EDL.

## Regra número 1: animar é obrigatório
Stills com zoom e pan (Ken Burns) e cartelas de texto **não são animação**. Num vídeo animado, alguém ou algo **faz** alguma coisa em cada plano: entra, anda, marcha, acena, muda de expressão na palavra certa, um prop cai, um balão aparece.

- Ken Burns é só respiro: no máximo 30% do tempo, e nunca mais de 6 s seguidos.
- **Trava:** `bun $CHK data/edl.json` precisa sair com código 0 (pelo menos 70% do tempo com animação real, e nenhum trecho sem animação acima de 6 s) antes de marcar `etapas.animacao: feito`. Se reprovar, a etapa continua `em_andamento`, sem exceção.
- Erro registrado: num projeto anterior (short de história), a fábrica entregou só stills com Ken Burns e marcou `animacao: feito`. Foi por isso que essa trava foi criada.

## Contrato: `data/edl.json`
Uma timeline em segundos com clipes `scene | image | video | text | color`, faixas de áudio e legendas. A especificação completa, incluindo `scene` e o `sprite.json`, está em `templates/edl.schema.md`. Quem renderiza é o `renderer` do `factory.yaml`.

## Pipeline cutout 2D (padrão dos motores `cutout-2d` e `remotion-2d`)
1. **Elenco (sprites).** Cada personagem e prop vira um *pack* em `public/sprites/<nome>/`: PNGs com transparência e um `sprite.json`. Os estados são as expressões (cada uma com o frame de piscada) e os ciclos (marcha, passeio, aceno, dança e efeitos de 8 frames).
   - Se o projeto desenha personagens em código (Canvas2D), use o exportador `templates/sprites/`. Registre os desenhos em `sprites/registry.ts` (tipo `Pack` de `types.ts`) e rode:
     `REMOTION_BROWSER=<chrome-headless-shell> bun sprites/export-sprites.mjs sprites/index.ts public/sprites`
     Referência de tempo: 371 PNGs em ~4 min.
   - Se os personagens vêm de imagem (ilustração, IA, banco), recorte em PNG com alpha, um arquivo por expressão e por frame de ciclo, e escreva o `sprite.json` à mão.
   - O mínimo por personagem principal: 3 expressões com piscada e 1 ciclo. Coadjuvante: neutro, reação e um ciclo de comemoração.
2. **Cenários (plates).** Um fundo por plano, **sem personagens**, em `public/img/plates/`.
   - Se existe um mundo 3D (Remotion + three.js), renderize o mesmo quadro sem o elenco: um interruptor `nocast` no `stage()` e um still por plano (~1,8 s cada, ver `templates/remotion-three.md`).
   - Se não existe, use ilustração, foto CC0 ou uma pintura gerada, no formato vertical ou horizontal certo.
3. **Cenas.** Um clipe `scene` por plano: plate, `camera` (push ou pan, com parallax pela `depth`) e `actors`.
   - Para cada ator: posição (`x`, `y` = ponto dos pés, em fração do quadro), altura `h`, `state` inicial, `keys` (movimento e troca de estado), `enter`/`exit` (`pop`, `slide-left/right`, `drop`, `rise`, `fade`), `idle` (`breathe`, `bob`, `sway`, `float`, `jitter`), `shadow` e `clip_y` (atrás de mesa ou muro).
   - **Toda ação cai numa palavra:** `at_word: N` (o motor adianta 2 frames) ou o tempo calculado de `data/words.json`.
   - Escreva as cenas como script com a biblioteca `vfscene.py` (o `novo.sh` copia para `roteiro/`, com o exemplo em `roteiro/cenas.py`: `init()`, `w(i)`, `find("palavra")`, `scene()`, `A()`, `fx()`, `st()`, `push()`, `pan()`, `save()`), não como JSON à mão: refazer depois de mudar a voz vira um comando.
   - O `beats2edl.mjs` gera só um **animatic** de stills, útil para cronometrar. Ele não substitui as cenas.
4. **Trava:** `bun $CHK data/edl.json` precisa sair com código 0.
5. **Checagem visual** (abaixo) e render.

### Reaproveitar um projeto 3D ou animado que já existe
Quando já existe um vídeo (Remotion + three.js, por exemplo) e a ideia é refazer ou derivar em cutout 2D:
1. **Planos do original:** `$VF frames <video_original.mp4> -o ref/orig` gera `shots.json` com os cortes. Uma cena por plano mantém o ritmo que já funcionava.
2. **Plates sem elenco:** adicione uma inputProp (`nocast`) que esconde o elenco no `stage()`/world do projeto e rode `templates/plates/plates.mjs --composition <Id> --frames <frame:nome,...> --scale 1.3333` (~1,8 s por plate).
3. **Sprites dos mesmos desenhos:** importe as funções de desenho do projeto no `sprites/registry.ts` e use os construtores de `templates/sprites/packs.ts` (`front`, `side`, `fx`, `marchFrames`, `strollFrames`, `cheerFrames`, `danceFrames`).
4. **Cenas:** `roteiro/cenas.py` com `vfscene.py`, posicionando os atores onde estavam no original (stills de `ref/orig` lado a lado com `-still`).

Lições do primeiro projeto feito assim (short de 110 s, 33 cenas):
- O QA pegou duas cenas sem vida (personagem sozinho sobre fundo desfocado, cenário escuro). Fundo liso ou desfocado pede mais câmera e uma ação a mais.
- Um personagem sozinho num plano > 3 s precisa de pelo menos 2 ações (troca de expressão + gesto ou deslocamento).
- Gerar a cena num script (`vfscene.py`) permitiu reajustar 33 cenas em segundos quando os tempos da voz mudaram.

### FX de exagero (o que faz o short "explodir")
Catálogo com receitas no [glossário de FX, seção 7](templates/glossario-fx.md) (4 shorts de 6,5-35M views no estilo bonecos 2D em mundo 3D):
- **Um FX de exagero por ato:**
  - impacto com *hold* no ar: `rot` sobe em 0,15 s, segura ~0,8 s e cai;
  - fúria/hipérbole no clímax: olhos vermelhos, chão rachando, onda de choque com flash;
  - **mudança de clima** na explicação: noite, chuva, POV.
- **Transição de assinatura** na passagem história → explicação: zoom-through no olho (clipe de 0,3 s com câmera `scale` 1,2 → 6 no olho), whip ou cortina de poeira (`ShaderFx("dust")`).
- **Props que contam o tempo:** calendário que avança, termômetro, relógio; estados de um mesmo prop trocados na palavra.
- **Props-piada que contam a história:** placa-contador que vira de 7 para 0 na batida, letreiro com lâmpadas piscando (ciclo de 2 frames).
- **Termo do fenômeno dentro do mundo:** placa de rodovia ou letreiro, e não cartela.
- **Plano longo só com câmera trabalhando:** vários enquadramentos do mesmo cenário costurados por dissolves de 0,2-0,3 s (`fade` 0,2-0,3) com a câmera seguindo no mesmo sentido através do dissolve (medido: 75-100 % das transições das referências).

### Direção de animação (o que faz parecer vivo)
Régua medida: vida mediana 0,12-0,15 no `vf frames` (nosso cutout: ~0,035) e 0,05 % de frames parados. Sete regras
do estilo (contadas por terceiros em 25 vídeos; as 4 primeiras confirmadas pelas nossas medições): câmera nunca
para; movimentos longos e lentos; quase sem cortes secos; cores suaves; o mundo "brilha" (partículas, glints);
personagem **entra na pose e congela** (pose-to-pose com hold que respira); **uma ideia por plano**.
- Personagem parado sempre respira (`idle: breathe`) e pisca sozinho (automático, 0,5-2,3 s). Na troca de expressão o motor fecha os olhos para esconder o corte.
- **Reação antes da fala:** a expressão muda 0-3 frames antes da palavra (o `at_word` já faz isso).
- Quem fala do lugar onde está: grupo reagindo em cascata, com 0,06-0,25 s entre cada um.
- Prop entra com física: `drop` com quique, `pop` com mola. Impacto ganha um efeito de 0,3 s (burst).
- Andar ou marchar = estado em ciclo + `keys` movendo `x`/`y`. Aproximar da câmera = `y` e `scale` crescendo juntos.
- Balões de pensamento e boato entram em `pop` na palavra e flutuam (`idle: float`).
- A câmera nunca para: push de 4-15% por plano, ou pan com `scale ≥ 1 + 2|x|`. Plano longo (> 5 s) ou fundo liso pede mais câmera e mais ação.
- **Trocar de assunto no mesmo lugar:** chicote (pan rápido de 4-6 frames com `scale` subindo), atravessar porta/janela (push até a moldura encher o quadro), rack focus no 3D, ou FX `dust` como cortina. Corte seco ≤ 25 % das transições.
- **Trechos contínuos com contexto semelhante:** mesmo cenário, sem corte. A câmera faz zoom-out do enquadramento atual e zoom-in no novo ponto de interesse numa `scene` só: `cam=junta(s_a, foco_a, s_b, foco_b)` do `vfscene.py` (câmera `from → via → to`, mygo e Remotion). O `edl-check` reprova corte seco entre clipes vizinhos com o mesmo plate. Corte ou transição só quando muda lugar, tempo ou assunto.

## Motor `estatico` (yt-long com tema)
Exceção à regra 1, só para vídeo longo: imagens curadas + `roteiro/cenas.py` (cópia de `templates/cenas/estatico.py`) → `data/edl.json` com `perfil: estatico` → `edl-check` no perfil estático → HyperFrames. Regras, cards e técnicas de edição em `templates/estatico.md`.

## Renderer: `mygo`, `hyperframes` ou `remotion`
| | `mygo` (`bin/vf-mygo`) | `hyperframes` (`scripts/edl2hf.mjs`) | `remotion` (template `remotion-2d/`) |
|---|---|---|---|
| Como | Go nativo, GPU (Metal), encoder de hardware, sem navegador | HTML + GSAP compilado do edl.json, Chrome headless com workers | Chrome headless, um screenshot por frame |
| Velocidade medida (M4) | short animado (110 s, 33 cenas, 141 atores): **30 s em 2K**, 19 s em 1080p | 60 s de 1080p em 39 s (12 min ≈ 8 min) | ~4x mais lento que o mygo |
| Cobre | `scene` (cutout completo), image, video, text, color, transições, legendas | image (zoom/pan/camadas), video, text, color, **`card`** (capítulo, dado, citação, mapa, comparação), transições (fade, blur, dip, flash, slide, punch), **overlays** (grão, vinheta, light leak, graduação) | tudo do mygo + componentes React, three.js, Studio |
| Padrão para | shorts/TikTok (cutout) | vídeo longo (`estatico`; `kenburns`/`ia-video` em yt-long) | componente sob medida |

- mygo: `$VFM -project . -formato <f> -o out/video_<f>.mp4` (`-scale 1.3333` para 2K, `-still N -o f.png` para checagem). Sai sem áudio: o som entra no `vf export --audio`.
- hyperframes: `${CLAUDE_PLUGIN_ROOT}/skills/edicao/scripts/render-hf.sh <formato> out/video_<f>.mp4` (compila, faz lint e renderiza; `--draft`, `--from/--to`). Sai sem áudio. Paridade com o mygo em clipes de Ken Burns: SSIM ≥ 0,99. Recusa clipes `scene`.
- A matemática de animação é a mesma nos três (`tools/vf-mygo/scene.go` = `src/lib/anim.ts`). Tipo de clipe novo precisa ser implementado nos dois, ou o projeto fica só no Remotion.

## Outros motores
- **`ia-video`:** gere `data/shots.yaml` com `templates/ia-video.md`, produza os clipes (image-to-video a partir do plate e do elenco, para manter consistência) e use clipes `video`. Clipe com defeito (mãos, texto, morph) é cortado, nunca entregue. Clipes de IA contam como animação no `edl-check`.
- **`remotion-three`:** use o template local `templates/remotion-three/` e [2D em mundo 3D](#cards-2d-em-mundo-3d-remotion--threejs). O `beats.json` alinhado fornece planos e reações; confira a animação no clipe renderizado antes de registrá-lo como `video` no EDL.
- **`mapas-3d`:** delegue à skill **`mapas-3d-videos-virais`**.
- **Motion graphics** (gráfico, mapa 2D, diagrama): componente em `src/components/` + tipo de clipe novo. Cartela parada não conta como animação, o elemento precisa se construir ou se mover.
- **`kenburns`:** só para trechos de respiro dentro de um vídeo animado, ou quando o usuário pedir explicitamente um vídeo de fotos (documentário de arquivo). Nesse caso, registre o pedido em `factory.yaml > notas` e rode o `edl-check` com `--min 0`.

## Luz e FX (passes 3 e 4 da esteira)
- Iluminador e artista de FX são agentes próprios (esteira, seção 3b). Nenhum plano fica com luz chapada sem fonte, e nenhum FX entra sem antecipação → pico → dissipação e luz no entorno.
- Ordem no pós do `remotion-three`: ink → DOF → **LightCue** → bloom → tone mapping → grade. Os FX `ShaderFx` emitem acima de 1 para florescer.
- Confira no `FxLab` (stills em 3 frames) antes de usar um shader novo; no mygo, confira o pack de FX sobre o plate claro e o escuro do vídeo.

## Checagem visual (sempre, antes da edição)
1. Um still por cena, no momento da ação principal (`$VFM ... -still N`, ~3 s por still com sprites), juntado numa folha. Confira posição dos pés no chão do plate, escala coerente com a perspectiva, quem fica atrás de quê (`clip_y`), legibilidade no celular e safe zone.
2. Render completo com o mygo e `$VF qa`. A folha densa (`out/qa_*/sheets`) mostra a animação quadro a quadro: confirme que as ações acontecem nas palavras certas.
3. Congelamento no QA = cena sem vida suficiente. Aumente a câmera ou dê uma ação a alguém, não esconda o aviso.
4. Só então marque `etapas.animacao: feito`, com o resultado do `edl-check` em `notas`.

## Regras de movimento (padrão da fábrica)
- Nenhum hold estático de 12 frames ou mais (o `vf qa` acusa).
- Cutout/mygo: corte seco é o padrão; fade (0,25-0,3 s) só em mudança de tempo ou lugar; flash branco só logo depois do gancho. **No perfil `cartoon-3d`** vale a gramática medida do apêndice «Câmera 3D, transições…»: ≥ 75-80 % das transições suaves (whip, vapor→creme, oclusor, dissolve 4-8 f com a câmera andando), corte seco ≤ 20-25 %.
- O visual reage 0-3 frames **antes** da palavra.
- Plano médio nos shorts: 1,5-3 s. No longo: 3-6 s, até 8 s com movimento forte.
- Texto na tela: no máximo 5 palavras, por no mínimo 1 s, e dentro da safe zone.

## Contato, coesão e câmera

Antes de aceitar cenas compostas, siga as etapas 2, 3 e 5 do [QA visual em cinco etapas](../edicao/SKILL.md#qa-visual-em-cinco-etapas--luz-e-fx).
Defina contatos de assento/colo/mãos/pés e suportes dos props; confira início, extremos e fim
em vídeo. Billboards sentados não podem girar para dentro do móvel. Efeitos usam o referencial
e a fase do objeto. Reveja margens e oclusões depois de qualquer mudança de pose ou câmera.
Asset mal posicionado, que quebre a harmonia do cenário ou tape a cena reprova. Rosto e ação principal ficam fora da faixa da legenda (0,66-0,76 da altura). Props e luz do cenário ficam no mesmo lugar em todos os ângulos.
Identidade: com o elenco aprovado, `bun scripts/elenco-lock.mjs snapshot`; toda correção roda `elenco-lock.mjs check --pedido <posicao|pose|novo-estado>` (código 0). Emoção e passagem de tempo são estados do mesmo pack. Correção pedida
pelo usuário mexe só no layout/pose do mesmo asset (mesmo pack), nunca o troca por outro
parecido (etapa 3b).
O `edl-check` mede cobertura de animação e não certifica essas propriedades.

---

# Referências incorporadas (base permanente desta skill)

Estas seções eram arquivos soltos em `references/`; agora fazem parte da base e valem **sempre**, sem o usuário precisar pedir.
Em conflito com o texto acima, vale a seção mais específica e mais recente (reversos medidos > regra genérica).

## Câmera 3D, transições e detalhamento (reverso de duas referências)

Base permanente do perfil `cartoon-3d`. Onde divergir, vale sobre as regras antigas da seção «Cards 2D em mundo 3D» ("grandes saltos pedem corte", "sem fly-through"): as duas referências abaixo mostram câmera 3D
de verdade com **orbit, crane, track, macro push e whip que esconde o corte**.

Referências (só estudo local em `ref/cam-*`, nunca entram no vídeo; o que sai daqui são receitas, tempos e números):
- **A** `t62JpTmUGNs` (Segment Zero, "Why Every Train Carries Sand", 61,7 s, 2,5 M views): locomotivas, golden hour/outono.
- **B** `VS1Z_Q-Klt8` (Ricks Clips, "The Ancient Jar That Warned an Empire", 64,8 s, 35,5 M views): corte imperial, jarra com dragões.
Ambos 1080×1920 a 30 fps, legenda na faixa 0,68-0,72 da altura, personagem 2D de cabeça redonda sobre mundo 3D renderizado.

### 1. Como foi medido (reproduza no nosso render)
```
$VF analyze "<url>" -o ref/<slug>                       # cortes, folhas, pontos
python3 -I skills/analise/scripts/camera.py ref/<slug>/source.mp4 --cortes ref/<slug>/cortes.json
```
`camera.py` (OpenCV em venv: `python3 -m venv .venv && .venv/bin/pip install opencv-python-headless numpy scipy`; fora do binário `vf`) grava `camera.json`: por frame, translação do fundo (RANSAC afim parcial),
zoom %/frame, roll, paralaxe (fluxo embaixo ÷ em cima), inversão de paralaxe (órbita) e queda de nitidez (blur). Máscara na
faixa da legenda e no topo. Unidades: px da largura 1080 por frame. **Incerteza:** dentro de um whip o ajuste afim falha
(picos de 80 px/f podem incluir o salto do corte escondido); o comprimento do borrão não foi medido espectralmente, só
estimado nos frames (±50 %); fov e alturas de câmera em metros são estimativas visuais, não medições.

#### Números (A e B)
| Medida | A | B | Alvo do nosso |
|---|---|---|---|
| Cortes/min (planos) | 11,7 (13) | 17,6 (20) | 12-18, com ≥ 75 % das transições suaves |
| Transições suaves | 10/12 | 15/19 | ≥ 80 % |
| Dissolve mediano | 4 f | 7 f | 4-8 f **com a câmera seguindo no mesmo sentido** |
| Velocidade mediana da câmera | 4,7 px/f | 4,0 px/f | 4-5 |
| Frames parados (< 0,5 px/f) | 3 % | 5 % | ≤ 5 % |
| **Glide** (evento lento) | 28 f, pico 20 px/f | 29 f, pico 14 px/f | 24-36 f, pico 14-20 |
| **Whip** (evento rápido) | 13 f, pico 48 px/f (máx 82) | 10,5 f, pico 54 | 10-13 f, pico 48-54 |
| Forma da curva | pico a 0,46-0,50 da duração | 0,49-0,50 | smootherstep simétrico |
| Whips no vídeo | 7 (5-14 s entre eles, rajada no fim) | 4 | 1 por mudança de assunto/lugar |
| Luma / croma média | 0,40 / 0,15 | 0,43 / 0,24 | A dessaturado; B saturado |

Leitura: o ritmo é **glide longo (~1 s, ~15 px/f) + whip curto (~0,4 s, ~50 px/f) que troca de plano no pico**, não
"ease-out e hold". O plano 1 de A (15,7 s, sem corte detectado) tem vários enquadramentos costurados por whips.

### 2. O que as câmeras fazem (vocabulário)
Implementado em `templates/remotion-three/src/videos/cartoon/camrig.ts` (funções puras;
`node --experimental-strip-types camrig.selftest.ts` confere os números) e `whipblur.ts` (passe de borrão direcional).

| Move | Visto em | Parâmetros | Função |
|---|---|---|---|
| **Track lateral baixo** (3/4 da locomotiva, altura ~1,2-1,8 m, lente ~35-45° vertical) | A 0-3 s, 16-19 s, 33-40 s | glide 28 f, paralaxe forte, push 0,2 %/f | `track` + `breathe` |
| **Macro push** no herói (roda, cabeça de dragão, bola de bronze), fov 40→26°, DOF 12-16 px | A 3-4 s, B 0,7-2 s | 18-24 f, hold de 0,5-1 s com glint | `macroPush` |
| **Orbit** em volta da jarra/trem, 25-70° em 2-6 s, raio ~constante, altura sobe 10-30 % | B 7,5-13,6 s, 17,9-22,6 s | paralaxe invertida em ~54 % dos frames | `orbit` |
| **Crane down + push** do aberto até o rosto do personagem | B 13,6-17,9 s, A 4,5-7 s | 3-4 s, pico 14 px/f | `crane` |
| **Rolagem/tilt dentro de mecanismo** (pêndulo) | B 32-40 s | roll líquido ~88° em 9 s | `crane` + `roll` |
| **Whip** (pan/tilt/zoom rápido, borrão direcional, corte no pico) | A 4,5 s, 13 s, 27 s, 32 s; B 0,8 s, 4,8 s | 10-13 f, pico 48-54 px/f, blur ≈ 1-2 × deslocamento/f | `whip` + `WhipBlurEffect` |
| **Mesmo cenário em 2-4 enquadramentos** ligados por whip | A 0-15 s | ~2 s por enquadramento, uma ideia cada | `whip` entre os acima |

Regras: (1) câmera nunca para. (2) Todo glide é simétrico. (3) A direção **continua através** do dissolve e do whip
(a saída acelera para o lado X, a entrada chega vinda do lado X e desacelera). (4) Orçamento: `picoGlide(dist, dur) =
1,875 × dist / dur` ≤ 20 px/f; use `durMinima(dist)`. (5) Whip **sempre com borrão direcional** no pico. (6) Dois whips
seguidos só com assuntos diferentes. Ordem do pós: ink → lens pre → lens main → **whip** → bloom → tone → grade.

### 3. Transições (todas escondem o corte)
1. **Whip no pico** (acima), a mais usada dentro do mesmo cenário.
2. **Vapor → creme → emerge** (assinatura de A, 5 de 12 transições): nuvem de vapor/poeira cruza a lente em 3-4 f, a imagem
   lava para creme/papel (~#f2e6d0, 8-11 f, silhueta fantasma da próxima cena, chips da UI encolhem), a próxima cena emerge
   em 4 f. Total ~0,37 s. Receita: `ShaderFx("dust")` ou sprite de vapor + overlay creme com opacidade smootherstep; a
   cena seguinte já entra com a câmera em movimento.
3. **Oclusor de primeiro plano** (B 5,2 s, 17,9 s): bandeira ou silhueta da jarra cruza a lente e vira o plano seguinte.
   O oclusor existe no mundo, na linha da câmera, desfocado.
4. **Dissolve 6-8 f na mesma direção** (maioria de B) para lugar/tempo.
5. **Match por forma**: objeto do fim do plano tem a silhueta do começo do próximo (taça com vinho → rosto na taça, B 4 s).
Corte seco ≤ 20-25 %. Em B, cada cena tem **paleta própria** (dia, pôr do sol, noite de lua, manhã): troca de hora é transição.

### 4. Detalhamento que as referências têm
- **Overlays diegéticos 3D**: modelo em raio-X ciano com tubos dourados fluindo (areia da caixa até as rodas), vagão de
  vidro com carvão laranja e água azul, chips "1 TON / $0 / COAL / WATER" ancorados em coordenada de mundo (acompanham a
  paralaxe, entram em pop 6-8 f), mini-HUD de perfil de colina com marcador por fase, "GRIP ✗ → ✓". Todo conceito abstrato
  do mecanismo vira objeto ou overlay no mundo, nunca cartela.
- **Partículas e luz viva**: faíscas nas rodas, vapor volumétrico, folhas caindo, brasas, raios de luz, glints com cruzeta em
  metal dourado, vagalumes à noite. Pelo menos um sistema de partículas por plano.
- **Modelos hero com acabamento** (material com roughness/metal, normal, AO): locomotiva (faixas de latão, rebites, rodas
  raiadas com biela), jarra de bronze com 8 dragões dourados e sapos, trono acolchoado em losangos, castelo/cidade em
  escala com milhares de instâncias, pêndulo mecânico. Cenário em **3 camadas** de profundidade em todo quadro.
- **Luz**: golden hour com contraluz e sombra azul-violeta (A); interior de velas quentes contra janelas frias e noite de
  lua cheia com rim frio (B); fog cor do horizonte; bloom em lâmpada/sol/metal.
- **DOF**: macro e CU com bokeh (12-16 px a 1080); abertos e aéreos nítidos; rack focus do primeiro plano ao herói.
- **Personagem 2D no mundo**: cabeça redonda branca, nanquim, corpo simples; pequeno nos abertos (~1/6 do quadro), grande
  no CU; **ancorado** em objetos 3D (em pé na caldeira, na janela do vagão); recebe tint quente/frio, sombra de contato e
  FX 2D próprios (linhas de velocidade, gota de suor, "Z Z", sparkle, impact lines). Expressão 0-3 f antes da palavra;
  grupo reage em cascata.
- **Legenda**: caixa-alta grande com contorno, 3-4 palavras/grupo, ~190 trocas/min; palavra-chave com cor/zoom.

### 5. Receita por beat (cartoon-3d)
| Beat | Câmera | Saída |
|---|---|---|
| Gancho (0-5 s) | track lateral baixo com herói + personagem, push 0,25 %/f; no verbo-ação, macro push no objeto-chave | whip para o aberto |
| Contexto/regra | crane down do aberto ao personagem; chips de mundo em pop | vapor→creme ou dissolve 6 f |
| Escalada | 2-3 enquadramentos do mesmo cenário (track → macro → aberto), whips de 12 f, 1 ação nova em cada | whip |
| Mecanismo (analogia) | modelo raio-X com câmera orbitando 30-60°; fluxo dourado no ritmo da fala; hero em macro | match por forma |
| Payoff irônico | muda paleta/hora (golden → noite), plano largo com crane up lento | dissolve 8 f |
Palavra de impacto: zoom ou whip no pico da palavra, reação 0-3 f antes.

### 6. Como superar as referências
1. **Transições**: 100 % com a câmera em movimento no corte; ≥ 80 % suaves; borrão do whip sempre direcional, no sentido da câmera.
2. **Animação**: toda cena com ação de personagem **e** partículas **e** movimento de câmera; antecipação/overshoot nas
   poses; props com física.
3. **Detalhe**: ≥ 3 níveis de profundidade, 1 overlay diegético por beat do mecanismo, 1 modelo hero por vídeo que aguente
   macro a 26° de fov.
4. **Consistência**: mesmo cenário, props e luz em todos os ângulos; elenco travado (`elenco-lock`).
5. **Medido**: `python3 -I skills/analise/scripts/camera.py out/video.mp4 --confere` (sai 1 se reprovar; as duas referências passam, B com
   5,1 % parados no limite). Alvos: mediana 4-5 px/f, ≤ 6 % parados, glides 22-38 f ≤ 22 px/f, whips 9-14 f a 40-60 px/f. Fora da faixa reprova a etapa.

### 7. O que não copiar
Personagens, cenas, roteiro, marca d'água, voz e planos de A e B. Só gramática de câmera, tempos, receitas de transição
e estrutura de overlays.

## Atuação dos personagens: gesto, fluidez e expressão (reverso de duas referências)

Complemento de [Câmera 3D, transições e detalhamento (reverso de duas referências)](#câmera-3d-transições-e-detalhamento-reverso-de-duas-referências) (mesmas referências A `t62JpTmUGNs` e B `VS1Z_Q-Klt8`) e de
[Desenho e atuação cartoon 2D](#desenho-e-atuação-cartoon-2d). Código: `templates/remotion-three/src/videos/cartoon/atuacao.ts`
(`node --experimental-strip-types atuacao.selftest.ts`). Material de estudo em `ref/cam-*`, nunca entra no vídeo.

**Como foi obtido (e a incerteza):** leitura de **todos os frames** (30 fps, folhas de 40-60 quadros por gesto) de quatro
trechos: choque do ministro (B, 4,0-5,3 s), riso da corte (B, 5,8-7,9 s), caminhada de pânico na cozinha (A, 41,4-43,4 s),
engenheiro rindo na janela (A, 25 s). Os tempos abaixo são contagens de frames lidos, **não** medição automática: tentei
medir "desenhos por segundo" por diferença de frame na caixa do personagem, mas o movimento de câmera e a paralaxe
contaminam a caixa (30/s em tudo), então **não afirmo se a atuação é "on twos" ou "on ones"**; o que se vê é: troca de
expressão em poses (sem interpolar o rosto) e transformações de corpo/cabeça contínuas quadro a quadro.

### 1. Princípios observados
1. **Rosto = pose-to-pose, corpo = contínuo.** A expressão troca de uma vez (sem tween de traços); posição, escala, rotação
   e braços se movem em todos os frames, com overshoot de mola.
2. **Ritmo de troca**: ~12 expressões em 38 f no choque (uma a cada ~3 f nas reações, hold de 6-7 f nos trechos calmos).
   Nada fica igual por mais de ~8 f enquanto o personagem fala ou reage.
3. **Blink de cobertura**: a troca grande (cético → esbugalhado; boca fechada → grito) passa por 2 f de olhos fechados em
   traço. Esconde o corte de desenho e vira ritmo.
4. **Pop**: olhos vão de fenda para círculo com aro (esbugalhado) em 1-2 f, sem frame intermediário.
5. **Acessório de emoção 2D** liga e desliga por camada própria: gota de suor (aparece ~3 f depois da expressão de
   preocupação e balança), linhas de velocidade radiais (3 padrões alternando, 11 f), blush (rosa, 2 f depois do arco de
   riso), lágrimas, "Z Z", sparkle, impact lines no susto.
6. **Gesto de braço segue o objeto da frase**: a mão acompanha a bola caindo, depois o braço sobe com overshoot até apontar.
   Braços são traço fino curvo, nunca rígido.
7. **Câmera e personagem juntos**: punch-in de câmera de ~6 f com a cabeça subindo de 1,0 para ~1,25 (mola) na palavra de susto.
8. **Cascata de grupo**: cada guarda/figurante reage 3-6 f depois do anterior, cada um com a sua pose (um dobra, outro
   aponta, outro chora). Nunca todos idênticos no mesmo frame.
9. **Reação antes da fala**: a expressão chega ~2 f antes da palavra (já no perfil: `ADIANTA = 2`).

### 2. Sequências lidas (frames a 30 fps, relativos ao início do gesto)
**Choque (B)** `SUSTO` em `atuacao.ts`: 0-2 boca aberta, mão segue a bola · 3-8 cético (pálpebra baixa, sobrancelha em V) ·
9-10 olhos fechados (blink) · 11-12 esbugalhado (pop) · 14-19 preocupado, suor a partir de 17 · 20-22 grito com o braço
subindo + blink em 21 · 23-37 susto: suor grande, olhos redondos, boca "o", mão apontando, linhas de velocidade (23-34),
cabeça com mola até 1,25, balanço ±2° · 38 whip (câmera) leva para o plano seguinte.

**Riso (B)** `RISADA`: 0-3 sério (boca em arco para baixo) · 4-5 olhos viram arcos · 6 blush + boca tremendo · 8-9 boca
abre com dentes (pose "dentes") · 10-13 cabeça rola 10-15° para trás, corpo inclina · 14+ lágrimas · loop de 4-6 f com
cabeça ±3-4° e corpo ±2 % (`loopRiso`), seguro por ~1,5 s; os dois guardas entram em cascata 3-5 f depois.

**Caminhada de pânico (A, cozinha)** `caminhada()`: ciclo completo de **12 f** (2 passos, 5 passos/s), pernas em traço fino
com joelho dobrado e meias listradas, braço pequeno balançando em contrafase, corpo com bob e inclinação para frente na
passagem. O personagem **fica no lugar** e o piso quadriculado reflexivo corre/empurra com a câmera; a expressão é fixa
(preocupado, boca "o" em 3 tamanhos) durante o ciclo. Funciona porque o piso e a câmera vendem o deslocamento.

**Riso na janela (A, 25 s)**: cabeça balança ±3° com a escala pulsando 4-6 % no ritmo das sílabas, boca grande aberta com
língua, chapéu com atraso de 2 f (follow-through), carvão e vagão trepidando ao fundo.

### 3. Expressões a ter no elenco (além das 14 do `toon.ts`)
`toon.ts` já tem neutral, stern, grin, laugh, nervous, shock, relief, pained, etc. As referências usam também, e o
`FACE` deve ganhar (cada uma com variante de piscada):
| Nova | Desenho | Quando |
|---|---|---|
| `cetico` | pálpebra meia (traço reto), sobrancelha em V baixo, boca reta | dúvida, "será?" |
| `olhos_fechados` | dois traços finos | blink de cobertura, dor, cansaço |
| `esbugalhado` | círculo com aro duplo, pupila pequena, sobrancelhas no alto | ideia/susto instantâneo |
| `preocupado` | sobrancelha inclinada, boca pequena ondulada, + gota de suor | tensão |
| `grito` | boca grande aberta, olhos apertados | ordem/alarme |
| `arco_feliz` | olhos em arco ∩ | início do riso |
| `risada_dentes` | boca com dentes/presas, olhos em arco, blush | riso |
| `risada_chorando` | idem + lágrimas em arco | riso máximo |
Cada nova é uma entrada em `FACE`/`mouth()` do `toon.ts` + sprite/estado no pack; o `elenco-lock` registra o novo estado
**do mesmo pack** (sem trocar o personagem).

### 4. Regras para superar as referências
1. Toda fala de ≥ 2 s tem ≥ 3 expressões distintas e ≥ 1 gesto de braço com overshoot (mola `mola()`), e nenhum hold de
   rosto acima de 8 f durante a fala.
2. Toda emoção forte tem: antecipação (1-3 f de movimento contrário ou blink), pico (pop/mola) e assentamento
   (balanço decaindo em ~7 f). Sem pico seco.
3. Figurantes em cascata (`cascata(n, base, passo)`), 3-6 f entre cada, pose própria; nunca simultâneos.
4. FX 2D de emoção em camada própria, sincronizados à troca (suor 3 f depois, linhas na palavra de impacto).
5. Gesto sempre aponta/segue algo que existe no mundo 3D (objeto, personagem), não o vazio; a câmera confirma com
   punch-in ou whip.
6. Caminhada de pânico/corrida: ciclo de 9-12 f, personagem no lugar com piso e câmera vendendo o deslocamento, pés
   apoiados estáveis (confira em sequência densa, não em still).
7. Medido de novo: antes de aceitar, `vf faixa` de 40 f consecutivos em cada gesto forte, contando trocas de expressão e
   conferindo o pop, o blink e a cascata contra esta lista.

### 5. O que não copiar
Desenhos, rostos, figurinos e piadas de A e B. Copiamos timing, estrutura de acessórios e princípios; cada vídeo tem
elenco próprio (identidade do canal).

## Cards 2D em mundo 3D (Remotion + three.js)

Leia com [cartoon 2D](#desenho-e-atuação-cartoon-2d). Template local completo em `templates/remotion-three/`, com origem/licença em `ORIGEM.md`. Motor `remotion-three`, renderer `remotion`; mygo desenha sprites sobre plates, não geometria, sombras nem pós-processamento 3D ao vivo.

### Timeline e contratos

`story.ts` é a fonte da imagem: `FPS`, `TOTAL`, `SHOTS` (id, a/b em frames, luz, multidão, `tau` = tempo da ação), `XFADE`, `FLASH_AT`, `CAMS`, `KICKS`, `dofAt` e `FOREGROUND`. Derive os frames de `beats.json` alinhado e `data/words.json`, sem reutilizar os tempos da ponte. Separe tempo do vídeo e tempo físico: um corte pode mostrar a mesma ação de outro ângulo sem reiniciar indevidamente sua fase.

`lights.ts` define `LIGHTS`/`LOOK`; `shade.ts` faz two-tone/`untone`; `paint.ts` gera texturas; `build.ts` constrói cenário e props; `world.ts` posiciona tudo por frame; `toon.ts` desenha, `cast.ts` monta o elenco e `cardshade.ts` ilumina cards. `ink.ts` exporta a layer `NOINK`; preserve o contrato com o cast. Mudou uma constante compartilhada: confira todos os leitores antes de integrar.

### Cenário, luz e material

- Mundo com frente/meio/fundo, fachadas pintadas em Canvas2D HD e detalhes que sobrevivam ao enquadramento: rodapé, cornija, peitoril, soleira, chaminé, telhado. Não cubra cada superfície com ruído fino.
- Madeira ocre com juntas escuras, pedra cinza quente/bege e ferro escuro pouco saturado. O exemplo usa casas de 7/8,4/9,8 m; são escala de referência, não dimensões obrigatórias.
- Recolora materiais dos kits CC0 pelo nome: o kit Kenney pode chegar verde-azulado. Preserve origem/licença. O template não inclui os GLBs e funciona sem eles; `kenney: true` habilita os arquivos opcionais.
- Sol relativo à câmera e congelado durante cada plano; não deixe o giro da câmera fazer a sombra saltar entre frames. Faça culling pela linha de visão para evitar lente dentro de casa ou prop bloqueando o assunto.
- Dia do exemplo: azimute 75°, elevação 48°, lit `[1.58,1.5,1.33]`, shade `[.30,.29,.36]`, lift `[.05,.06,.11]`; céu `#3e7fd2` → `#b8d0ec`, fog da cor do horizonte em 25–300 m e névoa azul distante. Frio sobretudo nas sombras.
- Golden: azimute 6°, elevação 7°, luz `#FFB36B` ×1,5, sombras violeta-azuis (~`#444380`), céu `#ffc47c` → `#8a6f8a`, fog pêssego além de 50 m e disco solar `#ffcf9e`. Evite tingir tudo de marrom/laranja.
- Cards orientados para a câmera, recebendo luz/sombra do cenário, sem emissão que os faça parecer adesivos. Sombra curta de contato sob os pés e cauda na direção do sol; rim golden somente interno na cabeça/torso, nunca cópia externa deslocada.

### Câmera e profundidade

> Gramática de câmera atualizada: [Câmera 3D, transições e detalhamento (reverso de duas referências)](#câmera-3d-transições-e-detalhamento-reverso-de-duas-referências) (orbit, crane, track, macro push, whip com corte no pico, glide 24-36 f a ≤ 20 px/f). As regras abaixo valem para holds, roll e DOF; "grandes saltos pedem corte" agora se resolve com whip, não com corte seco.

- Grandes saltos de posição pedem corte. Para reenquadrar dentro de um plano, smootherstep de 18–40 frames; referência de pico ≤25 px/frame em 720p. Não faça fly-through enorme sem tempo/blur adequados.
- Holds com push sutil: referência 0,15–0,35%/frame, até 0,6% na palavra de impacto. São valores do estilo, sujeitos a enquadramento/QA, não zoom obrigatório para qualquer vídeo.
- Roll de 4–5° com motivo; impacto alterna sinal a cada frame e decai em ~7 frames. Sem oscilação de câmera de mão contínua.
- Foreground em aproximadamente um terço dos planos, sempre reconhecível e sem obstruir. Dissolve de 6–8 frames para tempo/lugar; flash de quatro frames apenas no momento planejado após o gancho.
- Foco nos olhos da primeira fila. Lens blur em cerca de um terço do tempo (CU/MS/inserts), não em toda a timeline; abertos e aéreos nítidos. `cInf` do exemplo a 1080 de largura: CU 12–16 px, MS 10–12, parque 7, golden 5, abertos 0. Valores de fog/DOF do estudo e do exemplo são presets diferentes, não requisitos simultâneos.

### Ink e pós

Ordem: **ink em pass próprio → lens pre → lens main → bloom → NEUTRAL tone mapping → grade**, MSAA 4. Ink junto no pass do DOF pode desaparecer. Use silhueta, salto de profundidade e dobra de normal, evitando traço no horizonte ou junção coplanar parede/chão.

Ink do exemplo `#030303`: 5,1 px perto (6 m) → 3,3 px longe (90 m), crease ×0,8 acima de 35°, salto de depth a partir de 1%, fog tint 0,3 só longe. A medição da referência sugere ~3 px a 1080 de largura: calibre por still, não misture os dois alvos. Cards vão em `NOINK`.

Bloom apenas em emissivos HDR: threshold 1, intensidade 0,5, seis níveis, raio 0,6. Escale parâmetros em pixels por altura de saída/1920 e compare still reduzido com final 2K; o clamp de DPR do R3F pode manter buffer interno em 1080 mesmo com `--scale 0.5`. Grão desligado neste look: aumentou muito o arquivo e não estava na referência. O perfil `estatico` conserva seu acabamento próprio.

### Integração e entrega

1. `novo.sh ... --motor remotion-three --formato yt-short --install` copia a demonstração técnica local. Reescreva história, layout e elenco; registre a composição em `src/Root.tsx` e confira `TOTAL`.
2. Rode `bun run --bun typecheck`, faça stills com `scripts/cartoon-stills.mjs` e siga a revisão em `skills/edicao/SKILL.md#revisão-visual-e-entrega-cartoon`.
3. Renderize cada trecho ou o vídeo 3D completo para `public/clips/`. Referencie os arquivos reais como `video` no EDL (tempos/trim coerentes), preservando beats, som e legendas. Não registre caminho fictício para apenas fazer a trava passar.
4. `edl-check` avalia a cobertura do EDL; não inspeciona o movimento interno do vídeo. Stills, sequência densa e `vf qa` precisam confirmar a animação. Use `vf export` para mux/loudnorm e QA estrito por formato.

Se a câmera 3D não precisar variar depois, use `nocast` para exportar plates e aproveite os mesmos desenhos em sprites no mygo. Isso preserva o look de fundo, mas sombras/oclusões/parallax dos atores precisam ser reconstruídos no cutout.

### Contato e referencial em cenas compostas

Use o [QA visual em cinco etapas](../edicao/SKILL.md#qa-visual-em-cinco-etapas--luz-e-fx) ao integrar
modelos e billboards. Exporte âncoras semânticas de móveis (assento, encosto, apoio dos pés)
e derive a posição do quadril da pose, não do centro da textura. Valide limites durante
a ação e a rotação para a câmera. Para transições de superfície como oceanos e continentes,
prefira uma máscara/estado contínuo no mesmo globo a cascas opacas concorrentes.

## Desenho e atuação cartoon 2D

Aplicável ao cutout sobre plates e aos cards num mundo 3D. Implementação reutilizável: `templates/remotion-three/src/videos/cartoon/toon.ts` (Canvas2D sem dependência de three.js). Licença e origem: `templates/remotion-three/ORIGEM.md`.

### Construção do elenco

- Espaço de desenho 600×1000; solas em y=975, âncora `[0.5, 0.975]`. Preserve espaço para chapéus, gestos e FX sem cortar o alpha.
- Cabeça de feijão/superelipse, coroa mais pontuda, queixo estreito, assimetria determinística por personagem. Razão altura/largura perto de 0,93–0,94; adulto com cerca de 3,5 cabeças, pernas com 1,4 cabeça. Essas proporções são ponto de partida para uma identidade própria.
- Membros simples com espessura próxima de 0,055 da largura da cabeça; mãos em pontos de tinta. Evite cabeças perfeitamente circulares, membros de espessura variável por acidente e blush/brilhos de olhos quando estiver seguindo este look.
- Contorno ameixa `#241726` (faixa `#201628`–`#2f1d28`), mais espesso no lado inferior/sombra. Não aplique o contorno do mundo sobre esse desenho novamente.
- `Pen` oferece polígonos, elipses, linhas e strokes; `Outfit`, `bodyFront`, `bodySide` e a biblioteca de faces separam roupa, pose e expressão. Há 14 expressões no exemplo; escolha as necessárias ao roteiro.
- Sombra pintada suave: pele clara, roupa com sombra mais fria. Evite preencher roupas inteiras com preto absoluto; use marinho, berinjela ou vinho escuros. A iluminação 3D complementa a pintura; não substitua toda a luz por emissão.

### Atuação e ciclos

> Timings e expressões extras medidos em referências de 2,5 M e 35 M views: [Atuação dos personagens: gesto, fluidez e expressão (reverso de duas referências)](#atuação-dos-personagens-gesto-fluidez-e-expressão-reverso-de-duas-referências). Onde divergir (ex.: troca de expressão a cada ~3 f nas reações, blink de cobertura de 2 f, caminhada de pânico de 12 f), vale o reverso.

- Anime em função do frame, com sementes fixas; render fora de ordem deve produzir o mesmo resultado. Movimento em cada frame quando a ação estiver acontecendo; sem quantizar passeio em poses longas por acidente.
- Troque expressão/gesto 0–3 frames antes da palavra. Piscada de quatro frames: meio fechado → fechado → fechado → meio fechado; intervalo variável de 0,5–2,3 s. Piscadas escondem trocas de expressão.
- Caminhada: passo de 9–12 frames a 30 fps como referência, bob de 3–7% da altura, lean de 1–7°. A passada do exemplo é 0,8 m; compatibilize velocidade de deslocamento, comprimento das pernas e frequência do ciclo para plantar o pé de apoio.
- Não deixe figurantes acenando ou pulando continuamente sem motivo. No perfil cartoon medido, prefira atuação pontual e câmera em movimento a um `breathe` automático em todos. O idle padrão do cutout continua disponível para outros estilos.
- Multidão usa variação de roupa, rosto, fase e reação com seed fixa, mantendo a formação legível. FX (notas, burst, estrelas, splash, fumaça, poeira) também são desenhos em cards/sprites.

### Exportação para o cutout da fábrica

Importe funções de `toon.ts` no registro de sprites, adaptando a chamada ao `draw(g)` do tipo `Pack`; use `templates/sprites/packs.ts` para expressões, piscadas e ciclos. Exporte PNGs com `bun sprites/export-sprites.mjs sprites/index.ts public/sprites`. Preserve a âncora dos pés no `sprite.json`. Remova dependências do mundo/câmera do desenho exportável; poses devem receber parâmetros explícitos.

Confira uma folha com todas as expressões, extremos do ciclo e props; depois examine uma sequência densa para detectar pés deslizando, recortes e trocas fora da palavra. Para cards no mundo 3D, continue em [2D em mundo 3D](#cards-2d-em-mundo-3d-remotion--threejs).

## Luz de cenário, FX e shaders

Leia ao montar cenários, iluminar planos ou criar qualquer FX. Vale para todos os motores animados
(`cutout-2d`/mygo, `remotion-2d`, `remotion-three`). O revisor confere pela [etapa 6 do QA visual](../edicao/SKILL.md#qa-visual-em-cinco-etapas--luz-e-fx).

### 1. Luz é direção, não só exposição

A luz tem três funções ao mesmo tempo:

1. **Harmonia do cenário.** Uma luz-chave por cenário com direção, cor e dureza fixas (`rig` no cartão do
   cenário). Todo asset posto no cenário recebe a mesma luz: lado iluminado, sombra de contato e cor da
   sombra coerentes com o rig. Asset que parece "colado" (luz própria, sombra no lado errado, sem contato)
   quebra a harmonia e reprova, igual a um asset mal posicionado.
2. **Leitura.** O assunto do plano é a área de maior contraste e mais quente; o fundo fica um degrau abaixo.
   O olho vai para onde a luz manda: nunca deixe um prop de fundo mais claro do que quem fala.
3. **Emoção e ênfase (dinâmica).** A luz muda com a história: destacar um personagem, abrir a cena numa
   revelação, fechar na tensão. É uma ação do plano, cai numa palavra como qualquer ação.

#### Medido nas referências (3 shorts de 19-35M; evidências em `skills/analise/SKILL.md#evidências-canal-de-shorts-história-absurda--mecanismo`)

| Receita | Como aparece | Na fábrica |
|---|---|---|
| Arco de temperatura por ato | quente → pôr do sol (+87) → noite (−83) → manhã quente | `temp` por ato nos cues; plates dia/golden/noite no 2D |
| Ênfase quente em ambiente frio | só o chefe e o "colega feliz" ficam quentes | `spot` + `temp` positivo no assunto; resto frio |
| Gobo de janela no assunto | retângulo de sol na parede cai sempre sobre quem importa | `beam` curto ou mancha emissiva na parede, fixa no mundo |
| Poça quente na noite fria | arandela ilumina só a cabeça do chefe | prático emissivo > 1 + `spot` r 0,2 |
| Contraluz na emoção | personagem contra o sol, god rays, borda acesa | `rays` na fonte + rim interno do card |
| Noite legível | luma ≥ 0,26, azul claro | `exposure` ≥ −0,3; preenchimento azul forte |
| Luz contínua entre ângulos | a mancha de sol não muda de lugar | luz presa ao mundo, nunca à câmera, dentro do cenário |

#### Rig por cenário (interno e global)

| Camada | Externo (global) | Interno |
|---|---|---|
| Chave | sol: direção fixa por plano, relativa à câmera, congelada no plano | fonte motivada visível ou implícita: janela, luminária, tela, fogo |
| Preenchimento | céu (hemisférica fria) | rebatida da parede/chão na cor do ambiente, 25-40 % da chave |
| Recorte (rim) | contraluz quente no golden | prático atrás do assunto; só por dentro da silhueta |
| Práticos | postes, letreiros, janelas acesas | luminárias, abajur, monitor: emissivos > 1 (florescem no bloom) |
| Ar | névoa de distância, raios de sol | poeira no feixe, god rays da janela, volume em fumaça |

Regras: uma única chave dominante; cor da sombra complementar à chave (chave quente → sombra azulada);
práticos sempre justificam a luz que projetam; interno nunca é "luz de estúdio" chapada sem fonte.

#### Cues de luz (ênfase dinâmica)

Registre no cartão do plano (`luz:`), em palavras do roteiro:

| Cue | Quando usar | Receita |
|---|---|---|
| `spot` | destacar quem fala/reage, o prop-chave, a revelação | periferia −30-45 % e menos saturada, assunto +10 % e mais quente; entra em 6-10 frames |
| `rays` | revelação, "a resposta", janela/sol entrando | god rays da fonte HDR do cenário, só dela; 0,5-0,9 |
| `exposure` | abrir (+0,2-0,3) na solução; fechar (−0,3-0,5) na ameaça | sempre gradual, nunca pisca |
| `temp` | troca de clima/ato sem trocar o rig | +0,3-0,5 quente (alívio, nostalgia), −0,3-0,5 frio (perigo, noite) |
| `flash` | impacto | 2-4 frames, decai; só com FX de impacto junto |

Proibido: ênfase que tapa o rosto, cue que muda a direção da chave no meio do plano, piscar a exposição
sem motivo, spot em quem não é o assunto daquela fala.

#### Implementação por motor

- **`remotion-three`**: `src/fx/lightcue.ts` (`LightCueEffect` + `cueAt` + `applyCues`). Coloque o efeito
  depois do DOF e **antes** do bloom e do tone mapping no `EffectComposer` do `Bridge.tsx`. O alvo pode ser
  posição no mundo (o spot segue o personagem com a câmera) ou um ponto de tela. Rig do mundo em `lights.ts`.
- **`cutout-2d`/mygo**: a luz é pintada no plate (chave, sombras, práticos) e reforçada por camadas de
  ator: um pack `luz-spot` (PNG grande com vinheta radial escura e centro transparente, `opacity` em keys
  na palavra), `luz-raios` (feixe em PNG com alpha, render da `FxSheet` tipo `beam`) e sombras de contato
  sob cada ator. Mudança de clima = segundo plate do mesmo cenário (dia/golden/noite) cruzado em 8-12 frames.
- **`estatico`** (yt-long): a luz já vem na imagem gerada (style bible fixa a luz por cenário); no
  HyperFrames use os overlays (light leak, graduação) só para ênfase pontual.

### 2. FX: régua de qualidade

Um FX bom tem **antecipação → pico → dissipação**, forma legível em silhueta, núcleo quente que vai ao
branco, borda na cor do efeito, partículas secundárias e luz que afeta o cenário (o brilho ilumina o chão e
o personagem por perto). FX ruim: elipse borrada, cor chapada, aparece e some sem curva, não toca o mundo.

Checklist por FX (o agente de FX entrega com evidência; o revisor confere na folha densa):
- anima em pelo menos 3 fases e cai na palavra/batida certa (0-3 frames antes);
- tem núcleo + borda + secundário (faísca, fumaça, anel, poeira);
- ilumina o entorno (cue de luz, emissivo > 1 no 3D, ou camada de luz no 2D);
- casa com o estilo: contorno, paleta e resolução do resto do quadro (pixel art só em vídeo pixel art
  ou como piada deliberada);
- some antes da borda do card (nenhum quadrado visível) e não esconde rosto, legenda ou safe zone.

### 3. Motor de shaders (GLSL)

`remotion-three` traz o motor em `src/fx/`:

| Arquivo | O quê |
|---|---|
| `shaderfx.ts` | `ShaderFx(kind, opts)`: card voltado para a câmera, aditivo, HDR (floresce no bloom). Tipos: `glow`, `energy` (chama/plasma fbm), `ring` (onda de choque), `sparkle`, `beam` (feixe/god ray com poeira), `dust` (poeira/fumaça iluminada que cobre o fundo + destroços; serve de cortina de transição; `uLight` = direção da chave) |
| `lightcue.ts` | luz dinâmica de pós: `spot`, `rays`, `exposure`, `temp` por keyframe |
| `heat.ts` | calor no material do asset: `heatOn(material, cueHeat(f, de, até))`, rampa roxo → magenta → laranja → amarelo-branco com emissivo > 1 no pico |
| `FxSheet.tsx` | composições `FxSheet` (um FX em fundo transparente → sprites) e `FxLab` (folha de conferência) |

- `intensity` 1,2-2 para FX perto de personagem; 2,5-4 só para fontes (lâmpada, explosão). Acima disso o
  núcleo vira branco chapado.
- FX novo = nova função no `FX_GLSL` com o mesmo contrato (`vec4` pré-multiplicado, envelope pelo `env`),
  determinístico em `(uTime, uSeed)`. Confira no `FxLab` com stills em 3 frames antes de usar.
- **Para o mygo/cutout**: renderize a `FxSheet` em PNG com alpha e converta:
  ```
  bunx remotion render src/index.ts FxSheet out/fx/ring --sequence --image-format=png \
    --props '{"kind":"ring","color":"#ffd27a","duration":0.9}'
  bun ${PLUGIN}/skills/animacao/scripts/fx-pack.mjs out/fx/ring public/sprites/fx-ring
  ```
  O modo sheet converte luz em cobertura (nunca escurece o fundo) e grava em sRGB.

### 4. Bibliotecas de referência (`vf init` liga em `ref/fx/`)

- **pixelfx** (MIT, patch-gg/pixelfx): 244 FX em código (fogo, explosões, gelo, raio, magia, impactos,
  transições, críticos) com atuação do personagem (antecipação, congelamento no contato, recuperação).
  Use como **catálogo de timing e composição** de FX e, em vídeo pixel art, direto:
  ```
  node ref/fx/pixelfx/tools/list.mjs explosão impacto          # procurar
  bun ${PLUGIN}/skills/animacao/scripts/fx-pack.mjs explosions/cartoon-pow public/sprites/fx-pow --scale 6 \
    --opts '{"palette":["#102","#215","#43a","#8cf","#fff"]}'  # recolorir para a paleta do vídeo
  ```
  A skill do pixelfx (`ref/fx/pixelfx/skills/pixelfx/SKILL.md`) ensina o laço "rascunho, render, olhar,
  refinar": siga o mesmo laço nos shaders.
- **pixel-splats** (Apache-2.0, patch-gg/pixel-splats): dioramas de splats gaussianos em WebGL2 com luz por
  splat (chave com shadow map, céu/chão, até 4 pontuais, rim, especular) e passe de pixel. Use como
  referência de **rig de luz em miniatura** e de luz que conta a cena (fogueira iluminando a raposa, farol
  varrendo o mar); `tools/film.mjs` filma uma cena em MP4 para estudo.
- Registre todo FX importado em `assets/manifest.yaml` com fonte e licença (`ORIGEM.json` do pack).
