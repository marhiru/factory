# Escopo `cartoon-3d` da skill animacao

> Carregado só quando se aplica: perfil `cartoon-3d` (mundo 3D three.js). O perfil ativo decide (`$VF perfil leitura etapa=<etapa>`); não leia escopos de outros perfis.

## Motor `remotion-three`
- **`remotion-three`:** use o template local `templates/remotion-three/` e [2D em mundo 3D](#cards-2d-em-mundo-3d-remotion--threejs). O `beats.json` alinhado fornece planos e reações; confira a animação no clipe renderizado antes de registrá-lo como `video` no EDL.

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
   **Diagnóstico antes de ajustar (origem a4, caso 16):** a mediana do vídeo esconde a causa. Rode
   `python3 -I <skill>/scripts/camera-picos.py out/camera.json planos.json --parado-ok=<gancho/loop>` (planos = f0/f1 de cada
   plano exportados do shots/story) e corrija o que ele aponta, nunca só o número:
   - **HOLD PARADO** (plano < 3,5 px/f): dê movimento com motivo: órbita lenta com push em volta do objeto do plano, track que
     acompanha quem anda, deriva lateral até a dupla. Velocidade quase constante (`vivo(u) = 0,7u + 0,3·ease`), câmera nunca
     para no corte. Gancho/loop com quadro final = quadro 0 podem ficar abaixo (declare com `--parado-ok`).
   - **SALTO** (pico de whip longe de corte): chaves de trilho coladas (< 0,6 s com muita distância) ou recuo curto. Espalhe a
     curva (≥ 0,9 s para um crane até close); é defeito visível, não só métrica. Tremor de impacto curto é aceito.
   - **WHIP FORA**: whip de 5+5 f com deslocamento 0,9 dá 6 f e > 100 px/f; o padrão medido é 7+7 f com deslocamento 0,6
     (`tout/tin: { k: "whip", n: 7, amp: 0,6 }`). Confira o resultado, não a fórmula.
   - **CORTE**: corte seco e dip de 3 f viram pico de 6 f que o verificador conta como glide curto. Não esconda; se pesar na
     mediana do glide, prefira transição suave com a câmera andando (gramática do perfil), e leve qualquer dúvida sobre o
     verificador ao Diretor com evidência.
   **Troca de cena no verificador (a4 p2, caso 24):** entre duas cenas o fluxo óptico não tem correspondência e inventa
   velocidade (corte seco com câmera parada media 56,5 px/f). `camera.py` agora marca só o quadro ISOLADO em que o histograma
   muda (< 0,6) e o fluxo não explica a imagem (resíduo ≥ 0,9) e troca esse valor pela média dos vizinhos (bruto em `mag_bruto`).
   Salto de câmera dentro da mesma cena mantém o histograma e continua medido; `analise/scripts/camera_selftest.py` prova os 4 casos
   (corte, whip no plano, salto real, whip com corte). Não use isso para esconder whip forte: o pico dos dois lados continua contando.
   **Segmentação de eventos (a4 caso 42, `analise/scripts/camera_eventos.py`):** a janela de um glide/whip não atravessa um vale
   verdadeiro (fora de corte e abaixo de 50 % do pico menor); o vale num corte não separa (transição pelo corte = 1 evento); janelas que
   coincidem (IoU > 0,7) contam uma vez. Mesmo sinal, limiares e alvos. O `--confere` imprime também a segmentação ANTIGA para
   rastreio e grava `eventos` no JSON: confira a lista de whips contra os cortes planejados (whip só em transição; marcha/ator nunca).
   Limite: o sinal continua sendo o fluxo global; para separar ator de câmera use `animacao/scripts/camera-vs-ator.py`.
   Testes: `camera_eventos_selftest.py` (10 casos) + `camera_selftest.py` (4 casos).
   Prova antes do render final: prévia completa em 540 px ampliada para 1080 (`ffmpeg -vf scale=1080:1920`) mede igual ao final
   (a4: 0,55 vs 0,57 px/f na balança) e passa `camera.py --confere` com código 0; `camera-picos.py --selftest` cobre os três defeitos.

### 7. O que não copiar
Personagens, cenas, roteiro, marca d'água, voz e planos de A e B. Só gramática de câmera, tempos, receitas de transição
e estrutura de overlays.

## Atuação v2: motor do elenco, braço, giro, expressão, rosto e torso 3D (rework de 27/11/2026)

Origem: auditoria dos defeitos de animação do cartoon-3d (braço que dobra, giro de 180° ao parar, objeto desencaixado, troca seca de expressão, personagem sem close, câmera girando em volta de um adesivo). Cada item abaixo tem a **causa medida**, a **correção no template** e o **comando que prova**. Não reescreva nada disto no projeto: copie o template e use.

**0. O motor do a4 foi promovido ao template** (antes só vivia em `proj/a4`, e todo vídeo novo partia do motor antigo): `elenco.ts` (motor: `desenhar`, props, `POSES`), `papeis-exemplo.ts` (papéis de exemplo; troque), `palco.ts` (`Palco`: atores, FX, registro por quadro), `contatos3d.ts` (adaptador de contatos e trilha), `fisica.ts` (`virar`, `vistaAoParar`), `cast.ts`/`cardshade.ts` com o **cartão com folga** (`CARD_M`: braço, leque e peruca não são mais cortados na borda da canvas). Regressão: os quadros da ponte saem **idênticos (0 pixels diferentes)**. Fixtures renderizáveis: composições `Atuacao` e `Torso3D` (`src/videos/atuacao/`).

**1. Braço (`braco.ts`).** Causa: o `ik` antigo escolhia o lado do cotovelo por um score discreto e saltava 93-166 % do osso num quadro quando a mão cruzava o corpo, e com o alvo fora do alcance o braço esticava até 1,32× e a mão deixava o objeto. Correção: lado contínuo (blend `tanh`) e `alcancar` prende a mão ao alcance dos ossos; **o objeto na mão segue a mão, nunca o alvo**. Prova: `node --experimental-strip-types braco.selftest.ts` (salto ≤ 3,2 % do osso; braço nunca passa do nominal).

**2. Giro de 180° ao parar (`vistaAoParar`, trava `VIRA_SECO`).** Causa: quem anda usa `vista: "lado"` e a pose parada não dizia a vista, caía em `frente`: toda parada virava uma troca lado → frente **sem giro** (o a4 remendava cena a cena com `virar`). Regra: use `vistaAoParar(t, tParou, { andando: "lado", depois: "lado" | "frente" })` nos **dois** ramos (andando e parado); `depois: "lado"` para de perfil sem girar. Prova: `bun <skill>/scripts/trilha-check.mjs src/index.ts Atuacao demo --props '{"giro":"bug"}'` reprova com `VIRA_SECO lado->frente`; com `"giro":"frente"` ou `"perfil"` aprova.

**3. Expressão com transição (`estadoTween` em `atuacao.ts`, `exprDe`/`exprK` na `Pose`).** Causa: `estadoEm` segurava a última tecla e trocava de uma vez. Correção: nos `dur` (4) quadros **antes** da palavra a sobrancelha interpola, a pálpebra fecha no meio (esconde a troca de olho/boca, como o blink de cobertura das referências), a boca passa por uma forma intermediária e há um `pop` de escala (`1 + 0,04·pop`). A tecla marca o quadro em que a expressão está **inteira** (sincronia com a palavra mantida). Prova: `node --experimental-strip-types atuacao.selftest.ts`; ver `Atuacao` com `{"tween":false}` × padrão.

**4. Rosto no gancho (`camrig.rostoPush`, `rosto-analise.mjs`, parte do `trilha-check`).** Medido: na ref B a cabeça ocupa 37-46 % da largura aos 0,7 s e 4,3-5,8 s (o gancho) e chega a ~45-49 % com chapéu; a ref A (objeto-herói) não tem; o a4 tinha ~26 % nos 6 primeiros segundos. Alvo: **close de rosto ≥ 35 % da largura nos 6 primeiros segundos e ≥ 45 % em algum ponto**. `rostoPush({ rosto, cabecaM, frac0, frac1 }, u)` entra no rosto com a geometria certa (`distParaRosto`); o `logTrilha` grava `cw` (largura da cabeça ÷ largura do quadro, **geométrica**, sem detecção de imagem). Short de objeto-herói declara `--rosto-dispensa "motivo"` (fica registrado). "49 %" = largura da cabeça (com chapéu/adorno) sobre a largura do quadro; o piso de 35 % é o menor valor medido na ref B no gancho.

**5. Armadilha `NOINK`.** Os cards do elenco vivem na camada `NOINK`; sem `InkPass` a câmera precisa de `cam.layers.enable(NOINK)`, senão os atores não aparecem.

**6. Torso 3D (fatia vertical: `rig3d.ts`, `torso3d.ts`, `Palco.cabeca`, composição `Torso3D`).** Causa raiz de 1, 2 e do "adesivo": o corpo é um **card 2D** com só duas vistas discretas. Aqui o corpo é 3D (tronco, braços e pernas em 2 ossos, mãos, botas; `rig3d.ts` é puro e tem selftest: ossos constantes, rotação rígida, pé no chão, vista da cabeça sem pop numa volta completa) e **só a cabeça** continua um card 2D, ancorado no pescoço, trocando frente/lado/costas pelo ângulo da câmera (`vistaCabeca`, com achatamento no ponto de troca). Prova visual: `bun x remotion still src/index.ts Torso3D out/t.png --frame=24 --props='{"corpo":"3d","az":90}'` × `"corpo":"card"`: o card é idêntico em qualquer ângulo, o torso 3D gira. Prova de trava: `trilha-check.mjs src/index.ts Torso3D orbita --props '{"corpo":"3d"}' --rosto-dispensa "..."` → 0 `VIRA_SECO` numa órbita de 180°. **Limites (fatia, não padrão):** saia/casaca são um cone simples que não acompanha a passada; sem capa, avental, colete nem bolsa; escala fixa 1 (adulto); props-card do `elenco.ts` (leque, tocha, ...) ainda sem versão 3D (qualquer `THREE.Object3D` pode ser preso à mão via `torso.segura`). A aparência do corpo 3D é mais crua que a do card desenhado: antes de usar em produção, desenhe o figurino 3D do papel. Use onde a câmera orbita ou faz dolly no personagem; o template `Bridge` continua em cards.

Selftests do motor (rode ao mexer em qualquer um): `braco`, `atuacao`, `camrig`, `rig3d` em `templates/remotion-three/src/videos/cartoon/` com `node --experimental-strip-types <nome>.selftest.ts`; `bun skills/animacao/scripts/rosto-analise.selftest.mjs`.

## Cards 2D em mundo 3D (Remotion + three.js)

Leia com [cartoon 2D](cartoon.md#desenho-e-atuação-cartoon-2d). Template local completo em `templates/remotion-three/`, com origem/licença em `ORIGEM.md`. Motor `remotion-three`, renderer `remotion`; mygo desenha sprites sobre plates, não geometria, sombras nem pós-processamento 3D ao vivo.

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
2. Rode `bun run --bun typecheck`, faça stills com `scripts/cartoon-stills.mjs` e siga a revisão em `skills/edicao/escopos/cartoon.md#revisão-visual-e-entrega-cartoon`.
3. Renderize cada trecho ou o vídeo 3D completo para `public/clips/`. Referencie os arquivos reais como `video` no EDL (tempos/trim coerentes), preservando beats, som e legendas. Não registre caminho fictício para apenas fazer a trava passar.
4. `edl-check` avalia a cobertura do EDL; não inspeciona o movimento interno do vídeo. Stills, sequência densa e `vf qa` precisam confirmar a animação. Use `vf export` para mux/loudnorm e QA estrito por formato.

Se a câmera 3D não precisar variar depois, use `nocast` para exportar plates e aproveite os mesmos desenhos em sprites no mygo. Isso preserva o look de fundo, mas sombras/oclusões/parallax dos atores precisam ser reconstruídos no cutout.

### Contato e referencial em cenas compostas

Use o [QA visual em cinco etapas](../../edicao/escopos/qa-visual.md#qa-visual-em-cinco-etapas--luz-e-fx) ao integrar
modelos e billboards. Exporte âncoras semânticas de móveis (assento, encosto, apoio dos pés)
e derive a posição do quadril da pose, não do centro da textura. Valide limites durante
a ação e a rotação para a câmera. Para transições de superfície como oceanos e continentes,
prefira uma máscara/estado contínuo no mesmo globo a cascas opacas concorrentes.

### Contato, física e roupas (regressão obrigatória; origem a4 r7)

Card virado para a câmera não tem espessura, mas o corpo que ele representa tem: trate cada ator como uma **coluna**
(raio ~0,2 m; saia longa de sino ~0,36 m, vezes a escala) e o móvel pela caixa real. Implementação de referência:
`templates/remotion-three/src/videos/cartoon/contatos.ts` (checagem pura), `fisica.ts` (mola, atraso, peso, pano), `pano.ts` (card subdividido que deforma abaixo da cintura) e
`contatos.selftest.ts` + `contatos-malha.ts`/`contatos-malha.selftest.ts` (`node --experimental-strip-types contatos.selftest.ts`: casos reais da mesa, da pilha, do pulo e da
mola pura). Runner: `scripts/contatos-check.mjs` (a composição loga `CONTATO\t{json}` no modo `inputProps.contatos`).

1. **Layout antes de atuar.** Ninguém fica com o pé dentro da pegada de um móvel nem no mesmo z de uma face dele (z-fighting
   "picota" o card). Folga mínima = raio do corpo + 5 cm. Quem fica atrás da mesa, fica atrás inteiro; senão, vai para a
   cabeceira ou para a frente. Reveja ao mudar câmera ou escala.
2. **Trajetórias, não teleporte.** Caminho contorna props (pilhas, cestas, postes de tocha), para antes da parede mesmo fora do
   quadro e não usa `%` para reciclar passantes (some numa ponta e brota na outra). Fileiras paradas ficam fora do giro de
   portas/portões e da linha de grades.
3. **Pé no chão.** A fase do passo vem da distância percorrida (`fase = distância / passada`), nunca de `t * k`: o pé apoiado não
   patina e o passo para quando o corpo para. Em terreno irregular, `y` = raio de chão sob o ator.
4. **Peso.** Arranque e parada com `curso()` (antecipação contrária curta, overshoot e assentamento) e inclinação por
   transferência de peso (`peso()`: −aceleração lateral com atraso). Susto/risada/impacto com `reacao()` (antecipa, pico, assenta).
5. **Follow-through.** Cabeça, chapéu e saia chegam depois do tronco (`atraso()`); saia/casaca deformam o card abaixo da cintura
   (`pano: { sway, flare }` no palco): balançam atrasadas na caminhada, fecham na subida do pulo e abrem no pouso.
6. **Sem tremulação gratuita.** `sin(t·k)` contínuo só para ação real (dança, abanar, marchar, vaiar); figurante reage a um
   gatilho e assenta. A mola é função pura do tempo (integra o histórico): o Remotion renderiza fora de ordem.
7. **Caixa só nomeia o candidato (origem a4 r10).** Cenário com malhas mescladas (mesa + escrivaninha num mesh) tem caixa que cobre o
   vão entre os móveis: confirme a colisão com a geometria real (raio de paridade a partir do centro da coluna + 8 raios de
   comprimento r a 2 alturas). No a4 o golpista "dentro da mesa" da p2 era falso positivo; a dama no plano da mesa da p1 continua
   detectada (teste com os dois casos). Não feche falso positivo mexendo na cena: corrija o verificador e prove com o teste.
8. **Um palco para todas as partes.** Pano, folga do cartão e registro de contatos vivem num só `stage.ts` reexportado pelas
   outras partes; correção feita só na parte 1 deixou a p2 com roupa rígida e sem regressão. Quem anda ganha pano automático pela
   fase do passo (`mode` march/stroll + `phase`), só quando a cena não passa pano explícito (sem dobrar).
9. **Raio de contato = roupa desenhada (origem a4 r10).** Figurino mais largo muda o volume do corpo: a coluna de contato usa a
   meia-largura da barra da saia longa (`larg × cabeça`, rainha ≈ 0,57 m), 0,26 m para saia curta/abas de casaca e 0,2 m para o resto.
   Mudou a largura no assets? Rode o contatos-check das partes afetadas antes de liberar.
10. **Borrão de transição ∝ intensidade²** (whip, zoom, dip): borrão linear liga ~30 px num único quadro no começo e no fim do
   whip (pop). `camera.py` marca esse quadro como fluxo sem correspondência e `camera-picos.py` o acusa como **POP** quando não
   cai num corte planejado: corrija a transição, nunca aceite.
   **Efeito que lê `inputBuffer` (borrão de transição, DOF caseiro) precisa de passo próprio** (a4 p2 r10, caso 31): marque
   `attributes: EffectAttribute.CONVOLUTION`. Sem isso o `EffectComposer` o funde com tone/grade e o buffer chega sem graduação:
   toda transição fica leitosa/dessaturada e a cor volta num salto no último quadro (pop que já estava no final antigo). Prova:
   saturação média por quadro contínua dentro da transição (sem degrau no último quadro).
11. **Espaço entre filas com a escala real (a4 r11c).** Ao mover figurantes para uma faixa estreita, separe as filas acima de
   0,7 × (r1 + r2) com o raio já multiplicado pela escala do ator (passante de longe a 1,9× tem raio ~0,38 m; com saia longa 0,7 m).
   Corrigir um defeito (sebe) estreitando a faixa criou outro (ultrapassagem sobreposta); rode contatos no plano inteiro após mover gente.
12. **Prova longa em lotes.** Contatos/trilha de um vídeo inteiro numa corrida só acumulam memória e caem por timeout quando a máquina
   aperta. Use `contatos-lotes.mjs` (lotes em processos novos + consolidação que reprova lacuna, repetição, exit != 0, violação ou código
   alterado). Ao interromper uma prévia, encerre também os navegadores dela antes de começar a prova.
13. **Reprovou a câmera depois de mexer na atuação? Primeiro separe ator de câmera (a4 p2, caso 42).** O `mag` do camera.py é o
   fluxo médio da imagem inteira: um ator grande andando rápido sobe a métrica com a câmera intacta. Rode
   `scripts/camera-vs-ator.py <aprovado.json> <novo.json> [f0 f1]`: se o fundo (tx/ty/zoom do RANSAC) é igual e só o mag muda,
   o veredito é ATOR (provas no a4: r11×r12 ATOR; r12×r13 IGUAL; whips r10b×r11 CAMERA). Não altere limites nem a câmera.
   Depois leia a trilha: `PASSO_RAPIDO` (stroll/march > 1,6 m/s × escala) aponta o ator. Causa típica: consertar um teleporte com
   `curso()` de ponta a ponta partindo do repouso, cujo pico é ~1,9× a média (Rousseau a 2,64 m/s). Conserto certo: caminhada
   na velocidade normal desde a entrada e frenagem linear só no fim, chegando ao ponto de parada no tempo exato.
14. **Prova temporal.** `contatos-check` com código 0 em **todos** os quadros + preview antes/depois de cada ação com contato.
   Still isolado e folha de 2 q/s não aprovam (foi assim que o defeito da mesa do a4 passou por três revisões).
