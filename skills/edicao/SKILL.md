---
name: edicao
description: "Templates de edição, export e QA da fábrica de vídeo: mix de áudio com ducking (vf mix), render, export por formato com loudnorm e enquadramento (vf export: yt-long, yt-short, tiktok), QA frame a frame (vf qa: pretos, congelados, pops, loudness, specs), recorte de vídeo longo em shorts e pacote de publicação (título, descrição, capítulos, thumbnail). Use na etapa final de um projeto video-factory ou para exportar/checar/recortar um vídeo."
---

# Edição, export e QA (etapa 4 da fábrica)

## Antes de qualquer passo: leituras e travas do perfil
`$VF perfil leitura etapa=edicao` (o mesmo que `factory.yaml > leitura.edicao`): leia **todos** os arquivos listados antes de
começar. Não são opcionais e não dependem de o usuário pedir: o perfil (`cartoon-3d` por padrão em short, `estatico` em
long) já decidiu. A etapa só vira `feito` com as travas de `$VF perfil travas etapa=edicao` satisfeitas. Sem projeto
(fora de uma pasta com `factory.yaml`), use `$VF perfil leitura etapa=edicao perfil=<perfil do canal ou padrão>`.


Ferramental JS/TS: siga [Bun e tsgo/tsrs](../factory/SKILL.md#ferramental-javascript-e-typescript) ao executar ou alterar scripts e templates.

`VF=${CLAUDE_PLUGIN_ROOT}/bin/vf`

## Revisão cartoon 2D/3D
Nos perfis `cartoon-*`, [Revisão visual e entrega cartoon](#revisão-visual-e-entrega-cartoon) está incorporado a esta skill (apêndice): comparação de look, integração de sandboxes, legibilidade, temporários, escala do pós e QA de clipes 3D. Helpers MIT em `templates/cartoon/`: stills Remotion com Bun e folha lado a lado em Python.

## Pipeline por formato
Antes de tudo: `bun ${CLAUDE_PLUGIN_ROOT}/skills/animacao/scripts/edl-check.mjs data/edl.json` precisa sair com código 0 (o perfil, animado ou `estatico`, vem do próprio edl.json). Se reprovar, volte para a skill `animacao`: não se renderiza nem se entrega vídeo sem animação.

Para cada formato em `factory.yaml > formatos`:
1. **Mix**: `$VF mix data/edl.json -o public/audio/mix.wav` (voz 0 dB, música com ducking de ~10 dB, SFX conforme `gain_db`). Para `remotion-three` com áudio procedural, use o mix pronto ou os stems conforme `skills/assets/SKILL.md#assets-voz-e-som-para-cartoon-2d3d`, sem duplicar faixas.
2. **Render** (pelo `renderer` do `factory.yaml`):
   ```
   # mygo (padrão para remotion-2d / kenburns / ia-video): GPU nativa, ~5x mais rápido
   ${CLAUDE_PLUGIN_ROOT}/bin/vf-mygo -project . -formato <formato> -o out/video_<formato>.mp4
   # hyperframes (padrão do vídeo longo): compila o edl.json em HTML/GSAP, lint e render (captura segmentada > 2 min)
   ${CLAUDE_PLUGIN_ROOT}/skills/edicao/scripts/render-hf.sh <formato> out/video_<formato>.mp4
   # remotion
   bunx --bun remotion render src/index.ts <formato> out/video_<formato>.mp4 --codec h264 --crf 16 --muted
   ```
   Shorts em 2K: `-scale 1.3333` no mygo ou `--scale 1.3333` no Remotion (1440x2560). O formato aceita e o YouTube comprime melhor a partir de 2K.
3. **Export** (mux, loudnorm em duas passadas para -14 LUFS / -1 dBTP, AAC 48 kHz, faststart):
   ```
   $VF export out/video_<formato>.mp4 -f <formato> -o out/final_<formato>.mp4 --audio public/audio/mix.wav
   ```
   Se o vídeo já está no tamanho certo em h264 yuv420p, o vídeo é copiado sem recodificar. `--fit pad|crop|blur` controla o reenquadramento quando o aspecto difere. `--fast` usa o encoder de hardware (bom para prévias).
4. **QA (estrito por padrão)**:
   ```
   $VF qa out/final_<formato>.mp4 -f <formato> -o out/qa_<formato> --voice public/voice/voice.wav
   ```
   Rode dentro da pasta do projeto: ele lê `factory.yaml > qa_excecoes`. No modo estrito, **todo WARN vira FAIL** e o comando sai com código 1. A entrega só acontece com código 0. `--lenient` existe só para rascunho e nunca vale para entrega.
   Leia o `qa.md` e abra 2-3 sheets (`out/qa_<formato>/sheets/qa_*.jpg`) nos trechos de gancho, virada e final. Crossfades e cortes detectados já são ignorados; para transições planejadas extras, passe `--plan plan.json` (`{"flash":[a,b],"xfade":[[a,b]],"planned":[[a,b]]}`).
5. **Corrija e repita** até sair com código 0. Exceção só com um motivo concreto, que o usuário pediu ou que é inerente ao formato, registrada em `factory.yaml`:
   ```yaml
   qa_excecoes:
     - { check: "planos longos", motivo: "plano-sequência de 7 s da revelação, pedido pelo usuário" }
   ```
   O nome em `check` é o da tabela do QA. Exceção sem motivo é ignorada. "Ficou bom assim" não é motivo.
6. Registre em `entregas` e marque `edicao`, `qa` e `entrega` como `feito`.
7. **Subir na plataforma** (só se `factory.yaml > plataformas` tiver a plataforma, `vf auth status` mostrar autorizado e o usuário der o OK para subir): `$VF publish out/final_<formato>.mp4 platform=yt meta=out/publicacao_<formato>.json` (rascunho = YouTube privado) ou `platform=tiktok` (caixa de entrada do app). Vale para longo e Short. **Postar** (`mode=publico|nao-listado|privado`) ou **agendar** (`at="AAAA-MM-DD HH:MM"`; YouTube publishAt nativo, TikTok pela `vf agenda`) só quando o usuário pedir explicitamente, para aquele vídeo, conta e horário; registre em `publicacao.modo`/`agendado`. Nunca marque o vídeo como conteúdo de IA (sem `ia=1`, sem rótulo no Studio/app, sem "feito com IA" no texto); só com pedido explícito do usuário. A conta vem de `factory.yaml > contas` (ou `account=`); confira com `vf auth status` antes de subir, para não publicar no canal errado. Credenciais, modos, agenda e limites: [Plataformas: autorização, publicação, agenda e analíticos](#plataformas-autorização-publicação-agenda-e-analíticos). Anote em `publicacao.enviados`. Análise posterior e correção de metadata: skill `metricas`.

## Legendas (shorts verticais)
Medido em 3 shorts de 19-35M de views: **uma palavra por vez**, branca, bold, contorno preto, presa à fala, na
faixa de **0,69-0,72 da altura** (dentro da safe zone de `yt-short`/`tiktok`). No `edl.json`:
`"captions": {"enabled": true, "words_per_page": 1, "style": "pop"}`. A faixa de 0,66-0,76 é proibida para rosto e
ação principal (QA visual etapa 3). Vídeo longo: 2-3 palavras (`karaoke`) no terço inferior.

## Como ler o QA
| Item | FAIL quando | Correção típica |
|---|---|---|
Limites por formato no bloco `qa:` do `formats.yaml`.

| Item | FAIL quando | Correção típica |
|---|---|---|
| duração | fora da faixa da plataforma | cortar beats; Shorts > 180 s não vira Short |
| duração × alvo | fora de `qa.duration_strict` (TikTok 21-60 s, Shorts 30-75 s, longo 8-20 min) | roteiro do tamanho certo: o TikTok não é o Short de 110 s reaproveitado |
| bitrate | acima de `qa.max_bitrate_mbps` | `vf export` já reencoda sozinho acima do teto; `--reencode` força |
| resolução | aspecto errado | composição errada no render, ou `--fit` no export |
| áudio | sem trilha | o render sai mudo: faça o export com `--audio` |
| loudness / true peak | fora de -14 ±0,5 LUFS ou acima de -1 dBTP | rodar o export sem `--no-loudnorm` |
| clipping | amostra ≥ -0,1 dBFS | baixar SFX/música no EDL e refazer o mix |
| abertura do áudio | som começa depois de `qa.audio_start_s` | voz ou SFX no frame 0, sem respiro antes do gancho |
| ar morto | silêncio total > `qa.max_silence_s` no meio | música ou ambiente cobrindo pausas, ou cortar a pausa |
| buracos na voz (`--voice`) | pausa na narração > `qa.max_voice_gap_s` | cortar a pausa na voz (o ElevenLabs às vezes respira demais) |
| frames pretos | > 2 frames seguidos fora de transição | clipe com `end` antes do próximo `start` (buraco no EDL) |
| congelados | hold ≥ `qa.freeze_frames` sem mudar nada em 0,5 s | câmera/ação na cena, `motion` no still |
| planos sem vida | movimento acumulado médio < `qa.min_life` | mais câmera, mais ação; no motor estático, zoom mais rápido |
| planos longos | plano > `qa.max_shot_s` | dividir o plano em dois enquadramentos |
| gancho visual | nem corte nem movimento forte nos primeiros `qa.hook_s` | primeiro plano curto ou com ação imediata |
| imagem repetida (longo) | a mesma imagem volta antes de `qa.repeat_window_s` | imagem nova, ou outro recorte da mesma |
| barras pretas | faixa preta uniforme na borda | render no tamanho do formato, ou `--fit crop/blur` |
| pops de 1 frame | frame isolado diferente dos vizinhos | clipe de 1 frame no EDL, ou erro de arredondamento entre `end` e `start` |

## Outros templates
- `templates/recorte.md`: vídeo longo → shorts (seleção por transcrição, reenquadramento, legendas).
- `templates/publicacao.md`: título, descrição com capítulos e atribuições, tags, thumbnail e checklist por plataforma. Gere também `out/publicacao_<formato>.json` (`{title, description, tags}`) para o `vf publish meta=`.

## Cinco etapas de revisão visual

Sempre que o perfil tiver a trava `qa-visual` (todos os `cartoon-*`, `motion`, `ia-video`), execute o [QA visual](#qa-visual-em-cinco-etapas--luz-e-fx)
e grave `out/qa_visual_<formato>.md` antes da aprovação de entrega: modelagem, animação/contato, posicionamento (e identidade estável após
correções, 3b), integridade dos assets, câmera e luz/FX (6). Gere evidência de modelos e trechos em movimento; confira no celular.
Consolide os estados por etapa junto ao QA técnico. Aprovação técnica e visual são distintas;
uma não substitui a outra. Reabra apenas a etapa afetada e suas dependências após corrigir.

---

# Referências incorporadas (base permanente desta skill)

Estas seções eram arquivos soltos em `references/`; agora fazem parte da base e valem **sempre**, sem o usuário precisar pedir.
Em conflito com o texto acima, vale a seção mais específica e mais recente (reversos medidos > regra genérica).

## QA visual em cinco etapas (+ luz e FX)

Use para vídeos animados com personagens, props ou cenas 3D compostas. A revisão técnica
de codec, áudio, freezes e frames pretos continua necessária, mas não aprova modelagem,
contato físico, significado do efeito ou composição. Um asset pode se mover e continuar errado.

### 1. Modelagem

Confira o asset isolado sem DOF, glow ou motion blur que escondam a silhueta. Em 3D,
observe frente e vistas laterais úteis ao enquadramento; em 2D, examine os estados usados.
Depois confira o mesmo modelo sob a luz e no tamanho em que será exibido.

- Proporção, volume e partes funcionais devem comunicar o objeto. Uma ampulheta tem
  dois bojos e um gargalo central, não uma única elipse com cones sobrepostos.
- Transparência deve permitir ver o interior sem revelar faces indevidas ou esconder
  areia/ponteiros. Tampas, colunas, placas e bases não podem cortar o conteúdo principal.
- O detalhe depende da escala: um planeta em close pede costas, relevo, biomas e nuvens
  legíveis. Declare quando o relevo é ilustrativo; não apresente ruído como dado medido.
- Não aprove pela densidade da malha. Registre o defeito visual e compare a silhueta corrigida.

### 2. Animação e contato

Revise um clipe em movimento normal e uma sequência densa na ação crítica, incluindo
entrada, extremo e recuperação. Um still central não prova atuação nem colisão.

- Defina contatos nomeados: pés/chão, quadril/assento, gato/colo, mão/prop. Para rigs
  simples, limites/âncoras estáticos são suficientes se impedirem penetração em toda a ação;
  não é obrigatório instalar um motor de física. Não chame ancoragem de simulação dinâmica.
- Sentar exige pose sentada e quadril no assento: elevar um sprite em pé não resolve.
  Confira membros e coadjuvantes, não só o rosto. Billboards não podem girar para dentro do móvel.
- Cards que interagem precisam de uma ordem de profundidade coerente ao terminar o movimento.
  Gato/colo, mão/prop ou personagem/móvel não devem terminar coplanares: isso pode fazer partes
  sumirem ou virar faixas entre frames. Confira também depois do contato; use separação física
  ou composição explícita, sem desligar o depth test para esconder o problema.
- Efeitos devem permanecer no referencial do objeto e preservar fase entre cortes.
  Use uma máscara geográfica e um estado contínuo para oceano/terra; duas cascas ou máscaras
  independentes podem produzir costuras, degraus e faixas que nada explicam.
- Valide o significado: oceanos migrando, linhas de campo magnético e nuvens são fenômenos
  diferentes. Não acrescente grade, setas ou partículas que confundam essa leitura.
- Ruído, piscada e deslocamento de câmera não compensam uma ação incoerente.

### 3. Posicionamento e coesão dos assets

Observe a cena com o elenco e a câmera finais, não apenas o asset isolado.

- Cada prop deve ter suporte ou uma convenção visual deliberada: poste, parede, mesa,
  mão ou inserto explicativo. Instrumentos não aparecem flutuando por falta de layout.
- Objetos relacionados compartilham suporte, escala e orientação. Mostradores e placas
  voltam a face para o público sem perder a lógica de fixação no cenário.
- Confira silhueta, oclusão e tangências: fios não cruzam dados, vegetação não esconde
  informação e um segundo prop não parece uma peça solta do primeiro.
- Um prop posto em foreground deve ser reconhecível, não um recorte sem função narrativa.
- **Cenário persistente:** props, marcas e manchas de luz fixos no mundo ficam no mesmo lugar em todos os
  ângulos do mesmo cenário (calendário ao lado da porta, relógio sobre a mesa, sol na parede).
- **Faixa da legenda (0,66-0,76 da altura) é proibida** para rosto, olhos e ação principal; o assunto fica entre
  ~0,25 e 0,60. Medido em 3 referências de 19-35M de views: legenda em 0,69-0,72, rostos acima.
- **Primeiro plano emoldura sem tapar:** nuca, ombro, objeto desfocado só nas bordas; nunca sobre o rosto.
- O objeto da história aparece em todo plano do seu ato (é a âncora do olhar entre ângulos).
- Reprova sem exceção: asset mal posicionado (atravessando móvel, parede ou chão, flutuando,
  fora de escala/perspectiva), asset que quebra a harmonia do cenário (orientação, luz, paleta
  ou estilo destoando do conjunto) e asset que atrapalha a visibilidade da cena (cobrindo o
  assunto, o rosto, a ação principal, legenda ou safe zone). Reposicione dentro da lógica do
  cenário construído; não esconda com DOF, escala mínima ou corte de câmera.

### 3b. Identidade estável dos assets ao corrigir

Uma correção pedida (posição, pose, contato, escala) altera **só** o atributo pedido do
**mesmo** asset. O personagem que estava dentro do sofá continua sendo o mesmo personagem,
apenas reposicionado no assento.

- Corrija pelo layout: `x`/`y`/`scale`/`z`/âncora/pose do pack existente (mesmo arquivo,
  mesmo id em `assets/manifest.yaml`). Não regenere nem troque por outro asset "parecido".
- Se a correção exigir desenho novo (pose sentada inexistente), gere-o a partir da mesma
  referência fixa do elenco (style bible, seed/referência do Flow, mesmo pack) e registre-o
  como novo estado do mesmo personagem, não como personagem novo.
- Antes de aceitar, compare lado a lado antes × depois: rosto, cabelo, roupa, cores, proporção
  e acessórios idênticos. Qualquer divergência de identidade reprova a correção.
- **Emoção e tempo são estados do mesmo pack:** rosto roxo de raiva, suor, olhos vermelhos, calendário que
  avança, mesa esvaziada. Nunca um desenho novo do personagem para uma emoção.
- Trava objetiva: com o elenco aprovado, `bun ${PLUGIN}/skills/animacao/scripts/elenco-lock.mjs snapshot`;
  em toda correção, `elenco-lock.mjs check --pedido posicao|pose|novo-estado` precisa sair 0.
- Nada além do pedido muda na cena: demais atores, props, câmera e luz ficam como estavam,
  salvo dependência real (ver "Evidência e encerramento").

### 4. Integridade e legibilidade dos assets

Inspecione no enquadramento de entrega e em tamanho de celular, com o pós ativo.

- Ponteiros, agulhas, números, rótulos, expressões e partes necessárias devem existir e
  continuar legíveis. Um relógio com mostrador sem ponteiros reprova mesmo sem shader error.
- Não use z quase coplanar para detalhes finos sem checar z-fighting. Separe profundidades,
  dê espessura/contraste ou desenhe partes móveis no mesmo dial quando isso for mais confiável.
- Teste transparência, frente/verso, luz e redução de escala. Materiais unlit podem servir
  à face de instrumentos; não desligue o depth test para esconder oclusões reais.
- Confira as partes móveis em mais de uma posição, evitando aprovar ponteiros sobrepostos.

### 5. Câmera

Confira início, meio, fim e extremos da ação; para glides/pans, use o clipe inteiro.

- Escolha o assunto e a área que precisa permanecer visível. Reserve margem para cabeça,
  membros, props e reação antes de aplicar push-in, roll ou kick. Não imponha corpo inteiro
  a um close deliberado; registre a intenção quando o recorte for parte da narrativa.
- Um plano médio não vira close cortado no fim do push. Se necessário recue, altere FOV,
  reposicione o assunto ou reduza o movimento, conferindo novamente oclusões e perspectiva.
- Em 3D, teste a câmera contra paredes, grades e props ao longo do caminho. Uma câmera
  que evita um corrimão no meio do plano pode atravessá-lo no início ou no fim.
- Trechos contínuos com contexto semelhante (mesmo cenário/assunto, ideia que continua)
  não ganham corte seco nem cenário novo: a câmera faz zoom-out do enquadramento atual e
  zoom-in no novo ponto de interesse do mesmo cenário, num movimento único e suave.
  Corte só quando o contexto muda de fato (lugar, tempo ou assunto).
- Régua medida (3 referências): 75-100 % das transições são **dissolves de 0,2-0,3 s** (6-10 frames) e a
  câmera **continua andando no mesmo sentido** através do dissolve. Corte seco ≤ 25 % das transições.
- Trocar de assunto dentro do mesmo lugar: chicote com motion blur, atravessar porta/janela, foco que passa do
  primeiro plano para o fundo (rack focus) ou FX como cortina (poeira que enche o quadro). Nunca salto seco
  de ângulo no mesmo cenário.
- Nenhum quadro parado: até o plano de explicação gira ou avança devagar (referências: 0,05 % de frames parados).
- Verifique safe zones do formato. Uma versão 16:9 ou uma folha de miniaturas não prova
  enquadramento vertical nem legibilidade sob a interface da plataforma.

### 6. Luz e FX

Confira com o pós ativo, no tamanho do celular, em stills antes/durante/depois de cada cue e FX.
Receitas em [Luz de cenário, FX e shaders](../animacao/SKILL.md#luz-de-cenário-fx-e-shaders).

- **Arco de luz:** a temperatura acompanha a história (ex.: quente → pôr do sol → noite fria → manhã quente na
  resolução). Meça com `vf frames <render> -o out/qa_luz && vf pontos out/qa_luz --video <render>` e compare com o plano do iluminador.
- **Continuidade de luz:** manchas de sol, práticos e direção da chave iguais em todos os ângulos do cenário.
- **Noite legível:** luma do plano ≥ 0,26; noite é azul e clara, nunca preta.
- **Harmonia:** uma chave dominante por cenário; todo asset recebe a mesma direção e cor de luz, com
  sombra de contato. Asset com luz própria ou sombra do lado errado reprova.
- **Leitura:** o assunto do plano é a área mais contrastada; nenhum prop de fundo mais claro que quem fala.
- **Ênfase:** cada cue cai na palavra do cartão, entra/sai suave (6-10 frames), destaca o assunto certo e
  não tapa rosto, legenda ou safe zone. Interno tem fonte motivada (janela, luminária, tela, fogo).
- **FX no material** quando a história é sobre o objeto (calor, alerta, energia): o próprio asset muda de cor e
  emite (`fx/heat.ts`), em vez de um sprite por cima. Fumaça/poeira ocupa espaço e tem lado iluminado e sombra
  (`ShaderFx("dust")`), não é brilho aditivo.
- **FX:** antecipação → pico → dissipação; núcleo + borda + secundário; ilumina o entorno; casa com o
  estilo; nenhum quadrado/borda de card visível; nenhuma faixa ou costura. FX de "elipse borrada" reprova.

### Evidência e encerramento

Registre por etapa em `out/qa-visual/qa.md` ou JSON equivalente: estado
`aprovado | reprovado | pendente | nao_aplicavel`, critérios conferidos, defeitos com
plano/frame, caminhos de evidência e revisão do código/render. Justifique `nao_aplicavel`.
Evidência de animação inclui vídeo; modelagem 3D inclui vistas úteis; câmera inclui extremos.

Corrija e reveja a etapa afetada e suas dependências: mudou modelo/pose → reveja contatos,
oclusão e câmera; mudou câmera → reveja contatos aparentes, leitura e margens. Não repita
checks independentes que continuam válidos. Uma aprovação fica pendente se o render mudou
depois da evidência e a área afetada não foi revista.

Antes da entrega, todas as etapas aplicáveis (1-6, com a 3b quando houve correção) precisam estar aprovadas e o `vf qa` estrito
também precisa passar. Prévia sem voz pode servir como evidência visual, com áudio/exportação
pendentes e essa limitação explícita. Nunca troque FAIL de qualidade por uma exceção técnica,
nem use `--planned` para apagar defeitos visuais ou intervalos inteiros de ação.

## Revisão visual e entrega cartoon

Aplica ao desenho 2D e aos cards no mundo 3D. Leia depois dos relatórios de referência e antes de aceitar animação ou render final.

### Comparação e iteração

1. Escolha frames de gancho, dia/golden, close, aberto, maior movimento e payoff. Faça 1–3 comparações por rodada na mesma escala. `templates/cartoon/cartoon-stills.mjs` gera stills com bundle único; `sbs_sheet.py` precisa de Pillow e monta a folha lado a lado.
2. Avalie cor dia/golden, luz, ink, textura, personagem, profundidade e composição; dê nota por área e correção com frame e arquivo responsável. Compare com o relatório medido, não só com adjetivos. Após integrar, rode tsgo/tsrs e volte aos mesmos frames.
3. Quando houver trabalho paralelo autorizado, use sandboxes por câmera (`story.ts`), mundo (`world.ts`, `lights.ts`, `shade.ts`, `grade.ts`), material (`paint.ts`, `build.ts`), elenco (`toon.ts`, `cast.ts`, `cardshade.ts`) e pós (`ink.ts`, `Bridge.tsx`, `lensblur.ts`). Um dono por arquivo; preserve snapshot antes de integrar; sincronize todas as cópias da base após o merge. Contratos alterados (`NOINK`, `LIGHTS`, `dofAt`, etc.) precisam chegar a todos os leitores.
4. Uma revisão independente pode usar agente disponível/autorizado, sem exigir modelo ou nível específico. Se não houver delegação, faça uma rodada separada olhando os artefatos e critérios. Não importe a obrigação histórica de “Opus max”.

### Câmera medida

Rode `python3 -I skills/analise/scripts/camera.py out/video.mp4 --confere` no render final (código 0 obrigatório) e confira visualmente, em `vf faixa`, cada whip (borrão direcional, corte no pico, mesma direção dos dois lados) e cada transição vapor→creme. Alvos e receitas: `skills/animacao/SKILL.md#câmera-3d-transições-e-detalhamento-reverso-de-duas-referências`.

### Armadilhas de legibilidade

- Balanço: duas cordas, banco largo, criança entre elas e estrutura fora do arco; uma corda escondida pode sugerir enforcamento.
- Prop a menos de ~2 m da lente pode virar bloco cortado. Reconfira depois de cada mudança de câmera; bush de foreground precisa parecer arbusto, não bola verde.
- Bandeiras, uniformes e objetos precisam ser compatíveis com época/lugar; cores/símbolos podem comunicar outro país sem intenção.
- Placa pintada sob sol lateral pode ficar cinza/azul ilegível: material unlit apenas na face da placa, preservando a luz normal do elenco.
- Rim dourado externo deslocado vira moldura de chapéu; faça rim interno. Grades de varanda atravessando torsos pedem altura de câmera/layout diferente; ~2,5 m funcionou no exemplo.
- Pés no chão, sombra de contato, escala e oclusão coerentes. Piscada, passada e reação precisam ser conferidas em sequência, não só em still.
- Holds sem movimento parecem freeze; preserve atuação/câmera motivada, sem esconder o aviso com ruído ou grão.

### Operação e export

Use `REMOTION_BROWSER` para Chrome e `REMOTION_TMP` para um diretório do projeto com espaço. O helper define TMPDIR/TEMP/TMP; cada bundle copia `public/`, então mantenha só assets usados. Limpe apenas temporários pertencentes ao projeto, com renders parados e observando autorização para exclusões; não varra a pasta temporária compartilhada.

No JS, use barras `/` ou escape `\\`: `\r` num caminho vira retorno de carro. Restrinja o tsconfig à fonte; arquivos TS de rascunho dentro de diretórios incluídos podem quebrar a checagem. Stills reduzidos não provam equivalência do post em 2K: confira escala dos parâmetros em pixels e o DPR do R3F.

Render de prévia pode usar 1080 ou escala menor; final vertical 2K opcional com `--scale 1.3333` (1440×2560). Tempos de render dependem da cena; não prometa os ~4 fps medidos no exemplo. O renderer pode escrever trilha silenciosa: ao muxar áudio externo, selecione explicitamente vídeo 0 e áudio 1 (o `vf export --audio` faz a integração da fábrica).

Gere o plano de transições a partir dos tempos atuais, em **frames inteiros** para `vf qa --plan`: `shots` tem `a/b`, `flash` é `[início,fim]`, `xfade`/`planned` são listas de intervalos. O helper `scripts/cartoon-plan.mjs` importa as constantes atuais de `story.ts` com Bun; o formato em frames também é aceito pelo QA da fábrica. Exceções cobrem só transições planejadas; não mascare defeitos reais. Use `vf qa` estrito, sua folha densa e escuta do mix. O `edl-check` sozinho não comprova animação interna dos clipes 3D.

### Revisão de construção e composição

Além de look, aplique o [QA visual em cinco etapas](#qa-visual-em-cinco-etapas--luz-e-fx) para validar modelo,
contato/atuação, suporte e oclusão dos props, detalhes funcionais e margens de câmera.
Uma folha de stills confirma aparência; use clipes para contato, continuidade e extremos.

## Plataformas: autorização, publicação, agenda e analíticos

`vf auth`, `vf publish` e `vf analytics` falam direto com o YouTube e o TikTok com OAuth 2.0 (PKCE, retorno
em 127.0.0.1). Tokens ficam em `~/.config/vf/auth/<plataforma>.json` (modo 600), um por máquina, valendo
para todos os projetos. O padrão é **rascunho** (`mode=rascunho`); postar público, não listado ou agendado só
acontece quando o usuário pede explicitamente aquele vídeo, conta e horário.

### Credenciais do app (uma vez por máquina)

A API exige um app registrado em nome do usuário. O `vf` não traz credenciais embutidas.

**YouTube** (Google Cloud):
1. console.cloud.google.com → novo projeto → ative **YouTube Data API v3** e **YouTube Analytics API**.
2. Tela de consentimento OAuth: tipo Externo, adicione a própria conta como usuário de teste.
3. Credenciais → ID do cliente OAuth → tipo **App para computador** → baixe o JSON.
4. Salve como `~/.config/vf/yt-client.json` (ou exporte `VF_YT_CLIENT_ID` e `VF_YT_CLIENT_SECRET`).
5. `vf auth platform=yt`. O navegador abre, você autoriza, o terminal confirma.

Projetos de API não verificados pelo Google só conseguem enviar vídeos **privados**, e é isso que a fábrica
faz de qualquer jeito. Thumbnail personalizada exige canal verificado por telefone.

**TikTok** (developers.tiktok.com):
1. Crie um app → produtos **Login Kit** (Desktop) e **Content Posting API**.
2. Escopos: `user.info.basic`, `user.info.stats`, `video.list`, `video.upload`. Para postar direto (público,
   privado, agendado) adicione o **Direct Post** (escopo `video.publish`) e autorize com
   `vf auth platform=tiktok direct=1`. Sem o Direct Post aprovado o TikTok recusa o login com `direct=1`.
3. Redirect URI: `http://localhost:8723/callback/` (exatamente; para outro, defina `redirect_uri` no JSON).
4. `~/.config/vf/tiktok-client.json` com `{"client_key": "...", "client_secret": "..."}` (ou
   `VF_TIKTOK_CLIENT_KEY`/`VF_TIKTOK_CLIENT_SECRET`).
5. `vf auth platform=tiktok`.

Apps em modo sandbox/não auditados só funcionam para as contas de teste cadastradas no app, e o post direto
de app não auditado só sai como `SELF_ONLY` (privado): use `mode=privado` até a auditoria.

O JSON baixado pode ser passado direto: `vf auth platform=yt client=~/Downloads/client_secret_....json` (o `vf`
valida, guarda em `~/.config/vf/yt-client.json` com modo 600 e já abre o login). O token renova sozinho.

### TikTok Business: retenção (experimental)

A API normal do TikTok (Display API) não dá retenção, tempo médio nem alcance. Esses números saem da
**Accounts API do TikTok for Business** (`business-api.tiktok.com/open_api/v1.3`), que o `vf relatorio
platform=tiktok` usa quando existe uma conta `tiktok-biz`:
1. A conta TikTok precisa ser **Business ou Creator** (no app: Configurações → Conta).
2. business-api.tiktok.com → My Apps → crie um app com acesso às contas TikTok (perfil, lista de posts,
   insights de vídeo). Redirect URI: `http://localhost:8724/callback/`.
3. `~/.config/vf/tiktok-biz-client.json` com `{"client_key": "<app id>", "client_secret": "..."}`
   (opcional `"scopes"` e `"redirect_uri"`; ou `VF_TTB_CLIENT_KEY`/`VF_TTB_CLIENT_SECRET`).
4. `vf auth platform=tiktok-biz account=<mesmo apelido do tiktok>`.

Campos lidos de `/business/video/list/`: `video_views`, `likes`, `comments`, `shares`, `reach`,
`video_duration`, `average_time_watched`, `total_time_watched`, `full_video_watched_rate`,
`impression_sources`, `video_view_retention`. Retenção média = tempo médio ÷ duração. Os dados atrasam
24-48 h e 0 costuma significar "ainda sem dado". **Experimental**: a documentação oficial não pôde ser
conferida linha a linha; se o TikTok recusar algo, o `vf` mostra a resposta crua para ajustar (escopos em
`"scopes"` no JSON do app). `tiktok-biz` serve só para métricas; para subir vídeo use `platform=tiktok`.

### YouTube Studio: extensão do Chrome (`vf studio`, não oficial)

Métricas que a API pública não entrega (ex.: **"Continuaram assistindo"** dos Shorts, assistiram × deslizaram)
vêm dos dados que o próprio Studio carrega. A extensão `tools/vf-studio-ext` lê essas respostas **dentro do
seu Chrome logado**: os cookies nunca saem do navegador e ela não fabrica requisições.

**Instalar (uma vez):**
1. `vf studio instalar`: registra o `vf` como host de native messaging do Chrome/Brave/Edge/Arc
   (`~/Library/Application Support/<navegador>/NativeMessagingHosts/com.video_factory.studio.json`).
2. `chrome://extensions` → Modo do desenvolvedor → **Carregar sem compactação** → `tools/vf-studio-ext`
   (id `gepfeoocoahfmnnkpmlakpffedddabmm`). O ícone mostra se o `vf` está conectado.

**Coletar:**
- **Passivo**: abra Studio → Análises de um vídeo e navegue pelas abas; o que a página carregar é entregue ao
  `vf` em `~/.config/vf/studio/dados/<vídeo>/`.
- **Ativo gentil** (botão **Coletar** da extensão): pede ao `vf` os vídeos públicos mais recentes (ou use os
  IDs que você colar) e abre as páginas de análise **numa aba em segundo plano, uma página a cada 35-75 s**
  (intervalo aleatório), só "visão geral" por padrão (ou geral + alcance + engajamento). Limites: até 30 vídeos
  por rodada e por dia; pula o que foi capturado nas últimas 24 h; para sozinho se a sessão cair, se o Studio
  pedir verificação ou se você fechar a aba. Só roda quando você clica; botão **Parar** a qualquer momento.

**Usar:**
- `vf studio resumo video=<ID>` (ou `canal=UC...`): um valor atual por cartão do Studio (continuaram/ignorado,
  impressões, CTR, gostei, inscritos, tráfego, geografia, demografia), com período e hora da captura, e a série
  de views por hora. Zero que o Studio ainda não calculou sai em `processando`, não como 0.
- `vf relatorio` e `vf analytics` usam essas capturas sozinhos (`studio=0` desliga no relatório): linhas de
  impressões, CTR e continuaram, seção "Primeiras horas" (views em 1/3/6/12/24/48 h com a mediana dos Shorts
  do canal) e, no geral, colunas Continuaram / Views 1ª h / 24 h e a seção "Canal no Studio".
- A curva por hora só cobre a publicação se o vídeo for aberto no Studio nas primeiras ~48 h (cada captura
  traz as últimas 48 h): abra em 1 h, 3 h e 24 h depois de publicar.
- `vf studio metricas video=<ID>` lista tudo o que foi achado (depuração); `vf studio mapear <linha>=<NOME>`
  liga uma métrica extra a uma linha do relatório.
- `vf studio status` mostra host, capturas e mapa; `vf studio desinstalar` remove o host.

**Riscos (aceitos pelo usuário):** é coleta fora da API oficial (os termos do YouTube restringem acesso
automatizado); o modo ativo é lento de propósito para parecer navegação normal, mas continua sendo automação.
Os nomes das métricas internas podem mudar sem aviso: se a linha sumir, rode `vf studio metricas` e remapeie.

#### Legado: cURL com cookies (`vf studio login`)
Prefira a extensão. O caminho antigo guarda os cookies da sessão (acesso total à conta Google) no Keychain:

1. **Capturar** (uma vez por tipo de consulta): no Chrome, abra o Studio → Análises do vídeo (Short) → o
   cartão com a métrica. DevTools (⌥⌘I) → Network → filtre `youtubei` → ache a requisição cuja resposta tem o
   número (aba Response) → botão direito → Copy → **Copy as cURL (bash)**.
2. `pbpaste | vf studio login account=<apelido> nome=shorts`
   - cookie + `x-goog-authuser`/`x-goog-pageid` (qual conta/canal) vão para o **Keychain do macOS**
     (serviço `vf-studio`), pela API do sistema: nada em arquivo de texto nem na linha de comando;
   - o modelo da consulta (URL, corpo, cabeçalhos **sem** cookie/autorização) vai para
     `~/.config/vf/studio/<apelido>/<nome>.json`, com o id do vídeo capturado.
3. `vf studio buscar account=<apelido> nome=shorts video=<ID>`: repete a consulta trocando o vídeo, monta o
   `SAPISIDHASH` na hora, salva a resposta em `out/studio/` e lista as métricas achadas (nomes em MAIÚSCULAS).
4. `vf studio mapear continuaram=<NOME_DA_MÉTRICA>`: diz qual métrica é a linha do relatório (fração 0-1 vira %).
5. `vf relatorio video=<ID> studio=1`: preenche "Continuaram assistindo" (e o que mais for mapeado) na janela
   principal do relatório.
- `vf studio status` lista sessões e consultas; `vf studio logout account=<apelido>` apaga sessão e modelos.
- HTTP 401/403 = sessão expirou (ou você saiu da conta): capture de novo. Sair da conta no navegador
  invalida os cookies guardados.

### Várias contas

Um app (credenciais) por plataforma serve para **quantas contas/canais você quiser**; cada conta autoriza o
app uma vez e ganha um **apelido**.
```
vf auth platform=yt account=canal-historia     # o Google pergunta qual conta/canal (select_account)
vf auth platform=yt account=canal-ciencia
vf auth status                                 # lista: * = padrão, nome do canal, validade, "usada por este projeto"
vf auth use platform=yt account=canal-ciencia  # muda a conta padrão
vf auth logout platform=yt account=canal-historia
```
- Sem `account=` no login, o apelido vem do nome do canal/perfil. Logar de novo na mesma conta só atualiza o token
  (reaproveita o apelido; com outro `account=` ele renomeia).
- **Qual conta é usada** em `publish`/`analytics`: `account=` explícito → `factory.yaml > contas.<plataforma>` do
  projeto → conta padrão → a única existente. Com várias contas e nenhuma padrão, o comando pede para escolher.
- `vf publish ... account=a,b` sobe o rascunho em mais de uma conta; `vf analytics platform=yt account=all` puxa
  todas. Os arquivos saem como `out/<pasta>/<plataforma>-<conta>-<data>.json`.
- Tokens em `~/.config/vf/auth/<plataforma>/<apelido>.json` (modo 600); o token antigo de conta única é migrado
  sozinho para o apelido `principal`.
- Canal da fábrica (`canal.yaml`): registre os apelidos em `contas:`; o projeto copia para `factory.yaml > contas`.

### Erros comuns

| Mensagem do `vf` | Causa | Solução |
|---|---|---|
| "… API está DESATIVADA no projeto" | autorizar a conta (OAuth) não liga a API; é um interruptor do projeto no Cloud | abrir o link da mensagem → **Ativar**; esperar 2-5 min. Ative as duas: YouTube Data API v3 e YouTube Analytics API |
| "autorizada sem todas as permissões" | alguma caixa ficou desmarcada na tela do Google | `vf auth platform=yt account=<apelido>` de novo, marcando tudo |
| "essa conta Google não tem canal" | escolheu a conta pessoal em vez da conta do canal (brand account) | refazer o login escolhendo o canal |
| "cota da API do Google esgotada" | 10.000 unidades/dia; um upload custa ~1.600 | esperar o dia virar (horário do Pacífico) ou pedir aumento |
| "token recusado (HTTP 401)" | acesso revogado ou refresh expirado (apps em modo teste expiram em 7 dias) | refazer o login; para não expirar, publique o app (sai do modo teste) |

`vf analytics` sem `platform=` usa as plataformas do projeto (`factory.yaml > plataformas`) que têm conta
autorizada; uma conta com erro não interrompe as outras (o comando sai com código 1 no fim).

### Publicar e agendar (`vf publish`)

Só depois de `vf qa` estrito com código 0 **e** do OK do usuário. Longo e Short usam o mesmo comando; o formato
vem do arquivo (vertical e ≤ 3 min = Short) ou de `formato=`.
```
vf publish out/final_yt-long.mp4  platform=yt meta=out/publicacao_yt-long.json thumb=out/thumb.jpg   # rascunho (privado)
vf publish out/final_yt-long.mp4  platform=yt mode=publico meta=...                                  # posta agora
vf publish out/final_yt-short.mp4 platform=yt at="2026-11-20 18:00" meta=...                         # agenda (hora local)
vf publish out/final_yt-short.mp4 platform=yt mode=nao-listado
vf publish out/final_tiktok.mp4   platform=tiktok                                                    # rascunho na inbox do app
vf publish out/final_tiktok.mp4   platform=tiktok mode=publico caption="..." capa_ms=800             # post direto
vf publish out/final_tiktok.mp4   platform=tiktok at=+3h caption="..."                               # agenda local
```
| `mode=` | YouTube | TikTok |
|---|---|---|
| `rascunho` (padrão) | privado, você publica no Studio | caixa de entrada do app (legenda no app) |
| `privado` | privado | post direto `SELF_ONLY` |
| `nao-listado` | não listado | não existe (erro) |
| `amigos` | privado | post direto `MUTUAL_FOLLOW_FRIENDS` |
| `publico` | público | post direto `PUBLIC_TO_EVERYONE` (app auditado) |

- `at=` aceita `2026-11-20 18:00` (hora local), `2026-11-20T18:00-03:00`, `+30m`, `+2h`, `+1d`; mínimo 15 min à
  frente. `at=` sem `mode=` vale `publico`.
  - **YouTube**: agenda nativa (`publishAt`): sobe agora como privado e o YouTube publica sozinho na hora, com o
    computador desligado. Só agenda público.
  - **TikTok**: a API não agenda. O pedido vai para a **agenda local** (`~/.config/vf/agenda/`) e é postado por
    `vf agenda run`. Ligue uma vez: `vf agenda install` (LaunchAgent a cada 5 min no macOS; no Linux imprime a
    linha do crontab). O computador precisa estar ligado na hora; se não estiver, posta quando ligar. Não mova
    o arquivo de vídeo até lá. `vf agenda` lista, `vf agenda cancel id=...` cancela, `vf agenda retry id=...`
    repete um que falhou.
- Metadata: `meta=` (JSON `{title, description, tags, caption}` de `templates/publicacao.md` ou da skill
  `metricas`) ou `title=`/`description=`/`tags=`/`caption=`. O `vf` checa os limites do YouTube (título ≤ 100,
  descrição ≤ 5000 bytes, tags ≤ 500), põe `#Shorts` em Short e avisa vídeo longo sem capítulos.
  `idioma=` (ou `factory.yaml > idioma`) vira o idioma do vídeo e do áudio.
- **Nenhum conteúdo é marcado como "conteúdo de IA"** (regra da fábrica): `containsSyntheticMedia` (YouTube) e
  `is_aigc` (TikTok) saem sempre `false`. Não passe `ia=1`, não marque o rótulo no Studio nem no app, e não escreva
  "feito com IA" em título, descrição, legenda ou tags. Só o usuário, explicitamente, pode pedir `ia=1`.
- TikTok direto: `comentarios=0`, `duet=0`, `stitch=0` desligam interações; o `vf` consulta o
  `creator_info` e recusa privacidade que a conta não permite ou vídeo maior que o limite dela.
- **Projeto do Google Cloud não verificado**: o YouTube trava todo upload da API como privado, mesmo com
  `mode=publico` (o `vf` avisa). Para postar público pela API, peça a auditoria do projeto
  (https://support.google.com/youtube/contact/yt_api_form); até lá, publique no Studio.
- A resposta fica em `out/publicacao/<plataforma>-<conta>-<data>.json`; anote em `factory.yaml > publicacao.enviados`.

### Corrigir metadata depois (`vf meta`, YouTube)
```
vf meta <ID> platform=yt meta=out/metricas/meta_<ID>.json          # prévia: antes × depois
vf meta <ID> platform=yt meta=out/metricas/meta_<ID>.json aplicar=1 # grava (pede o escopo youtube.force-ssl)
```
Só muda os campos presentes no JSON. Contas autorizadas antes desta versão: rode `vf auth platform=yt
account=<apelido>` de novo para ganhar o escopo de edição. TikTok não edita legenda pela API.

### Analíticos (`vf analytics`)

```
vf analytics platform=yt                               # canal + últimos 50 uploads + top do período (28 dias)
vf analytics platform=yt video=ID1,ID2 comentarios=1   # retenção, tráfego, curva por idade, comentários
vf analytics platform=yt curva=1 dias=90 max=100       # curva d1/d3/d7/d28 dos 25 principais
vf analytics platform=tiktok max=60                    # perfil + posts públicos (views, likes, coment., shares, engajamento)
```
Saída em `out/analytics/<plataforma>-<conta>-<data>.json` (`account=<apelido>` ou `account=all`). Quem lê e
tira conclusões é a skill **`metricas`** (auditoria, upload novo × mesma idade, retenção × roteiro, metadata).
- O canal e os vídeos vêm da **YouTube Data API v3** (tempo real: views totais, privacidade, agendamento,
  metadata); o período, a retenção e o tráfego da **YouTube Analytics API** (atraso de 24-72 h). Se a Data API
  estiver desligada no projeto do Cloud, o comando para com o link para ativar.
- `avisos` no JSON explica resultado vazio: Analytics atrasado, vídeos ainda privados, canal sem views.
- Shorts × longos: `tipo` de cada vídeo (pelo `creatorContentType` da Analytics) e `por_tipo` do canal.
- TikTok: a Display API só lista posts públicos e não dá retenção/tráfego/comentários (TikTok Studio).
