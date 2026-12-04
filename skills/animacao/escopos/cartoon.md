# Escopo `cartoon` da skill animacao

> Carregado só quando se aplica: perfis `cartoon-3d` e `cartoon-2d`. O perfil ativo decide (`$VF perfil leitura etapa=<etapa>`); não leia escopos de outros perfis.

## Cartoon 2D e personagens 2D em mundo 3D
Nos perfis `cartoon-3d` (padrão de short) e `cartoon-2d`, tudo isto (e, no `cartoon-3d`, também o escopo `cartoon-3d.md`: câmera 3D e mundo three.js) é base do perfil: o `vf perfil leitura` já manda ler, não depende de o usuário pedir.
- Desenho Canvas2D, proporções, expressões, piscadas, atuação e exportação: [cartoon 2D](#desenho-e-atuação-cartoon-2d).
- **Câmera, transições e detalhamento (medidos em 2 referências de 2,5 M e 35 M views; leia primeiro):** [Câmera 3D, transições e detalhamento (reverso de duas referências)](cartoon-3d.md#câmera-3d-transições-e-detalhamento-reverso-de-duas-referências). Movimentos obrigatórios do perfil: track lateral baixo, macro push, orbit, crane, whip com borrão direcional que esconde o corte, vapor→creme e oclusor de primeiro plano. Código: `templates/remotion-three/src/videos/cartoon/camrig.ts` + `whipblur.ts`. Trava medida: `python3 -I skills/analise/scripts/camera.py out/video.mp4 --confere` (código 0).
- **Atuação (gesto, fluidez, expressões; lida quadro a quadro nas mesmas referências):** [Atuação dos personagens: gesto, fluidez e expressão (reverso de duas referências)](#atuação-dos-personagens-gesto-fluidez-e-expressão-reverso-de-duas-referências). Rosto em pose-to-pose com blink de cobertura, corpo contínuo com mola, cascata de grupo, FX 2D de emoção. Código: `atuacao.ts` (`SUSTO`, `RISADA`, `caminhada`, `mola`, `cascata`, `piscada`).
- Timeline, mundo, cards iluminados, câmera, ink, DOF e pós: [2D em mundo 3D](cartoon-3d.md#cards-2d-em-mundo-3d-remotion--threejs) (onde divergir da câmera, vale o camera-3d-reverso).
- Template executável local: `templates/remotion-three/`; origem MIT em `ORIGEM.md`. Use `toon.ts` para sprites mesmo quando o renderer final for mygo.
- **Luz de cenário, FX e shaders:** [Luz de cenário, FX e shaders](#luz-de-cenário-fx-e-shaders). Rig por cenário (interno e global) para harmonia, cues dinâmicos (`spot`, `rays`, exposição, temperatura) para destacar personagem e exaltar a cena, régua de qualidade de FX e o motor GLSL em `templates/remotion-three/src/fx/` (`ShaderFx`, `LightCueEffect`, composições `FxSheet`/`FxLab`).
- FX em sprites para o mygo: `bun scripts/fx-pack.mjs <efeito-pixelfx | sheet.json | pasta de PNGs> public/sprites/fx-<nome>` (pixelfx e pixel-splats ficam em `ref/fx/` depois do `vf init`).
- Neste perfil, atuação pontual e câmera podem sustentar o plano; não imponha idle em figurantes. O movimento precisa existir na imagem, e não só nas flags do EDL.

## Luz e FX (passes 3 e 4 da esteira)
- Iluminador e artista de FX são agentes próprios (esteira, seção 3b). Nenhum plano fica com luz chapada sem fonte, e nenhum FX entra sem antecipação → pico → dissipação e luz no entorno.
- Ordem no pós do `remotion-three`: ink → DOF → **LightCue** → bloom → tone mapping → grade. Os FX `ShaderFx` emitem acima de 1 para florescer.
- Confira no `FxLab` (stills em 3 frames) antes de usar um shader novo; no mygo, confira o pack de FX sobre o plate claro e o escuro do vídeo.

## Contato, coesão e câmera

Antes de aceitar cenas compostas, siga as etapas 2, 3 e 5 do [QA visual em cinco etapas](../../edicao/escopos/qa-visual.md#qa-visual-em-cinco-etapas--luz-e-fx).
Defina contatos de assento/colo/mãos/pés e suportes dos props; confira início, extremos e fim
em vídeo. Billboards sentados não podem girar para dentro do móvel. Efeitos usam o referencial
e a fase do objeto. Reveja margens e oclusões depois de qualquer mudança de pose ou câmera.
Asset mal posicionado, que quebre a harmonia do cenário ou tape a cena reprova. Rosto e ação principal ficam fora da faixa da legenda (0,66-0,76 da altura). Props e luz do cenário ficam no mesmo lugar em todos os ângulos.
Identidade: com o elenco aprovado, `bun scripts/elenco-lock.mjs snapshot`; toda correção roda `elenco-lock.mjs check --pedido <posicao|pose|novo-estado>` (código 0). Emoção e passagem de tempo são estados do mesmo pack. Correção pedida
pelo usuário mexe só no layout/pose do mesmo asset (mesmo pack), nunca o troca por outro
parecido (etapa 3b).
O `edl-check` mede cobertura de animação e não certifica essas propriedades.

---

## Atuação dos personagens: gesto, fluidez e expressão (reverso de duas referências)

Complemento de [Câmera 3D, transições e detalhamento (reverso de duas referências)](cartoon-3d.md#câmera-3d-transições-e-detalhamento-reverso-de-duas-referências) (mesmas referências A `t62JpTmUGNs` e B `VS1Z_Q-Klt8`) e de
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

Confira uma folha com todas as expressões, extremos do ciclo e props; depois examine uma sequência densa para detectar pés deslizando, recortes e trocas fora da palavra. Para cards no mundo 3D, continue em [2D em mundo 3D](cartoon-3d.md#cards-2d-em-mundo-3d-remotion--threejs).

## Luz de cenário, FX e shaders

Leia ao montar cenários, iluminar planos ou criar qualquer FX. Vale para todos os motores animados
(`cutout-2d`/mygo, `remotion-2d`, `remotion-three`). O revisor confere pela [etapa 6 do QA visual](../../edicao/escopos/qa-visual.md#qa-visual-em-cinco-etapas--luz-e-fx).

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

#### Medido nas referências (3 shorts de 19-35M; evidências em `skills/analise/escopos/cartoon.md#evidências-canal-de-shorts-história-absurda--mecanismo`)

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
