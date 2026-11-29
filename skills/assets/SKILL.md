---
name: assets
description: "Templates para fabricar os assets de um vídeo da fábrica: style bible, inventário com licença (manifest.yaml), imagens geradas no Google Flow (Nano Banana) via MCP em lotes de 24 com cota diária global e curadoria por folha de contato, narração local com Chatterbox (vf voz, pt-BR, sem custo) ou ElevenLabs, com timestamps por palavra (vf transcribe), SFX e trilha (ElevenLabs, procedural local ou CC0) e imagens/clipes de bancos CC0/stock. Use na etapa de assets/voz de um projeto video-factory ou quando precisar gerar voz, efeitos, música ou buscar imagens para um vídeo."
---

# Assets e voz (etapa 2 da fábrica)

## Antes de qualquer passo: leituras e travas do perfil
`$VF perfil leitura etapa=assets` (o mesmo que `factory.yaml > leitura.assets`): leia **todos** os arquivos listados antes de
começar. Não são opcionais e não dependem de o usuário pedir: o perfil (`cartoon-3d` por padrão em short, `estatico` em
long) já decidiu. A etapa só vira `feito` com as travas de `$VF perfil travas etapa=assets` satisfeitas. Sem projeto
(fora de uma pasta com `factory.yaml`), use `$VF perfil leitura etapa=assets perfil=<perfil do canal ou padrão>`.


Ferramental JS/TS: siga [Bun e tsgo/tsrs](../factory/escopos/ferramental.md#ferramental-javascript-e-typescript) ao executar ou alterar scripts e templates.

Entrada: `roteiro/beats.json` aprovado e `factory.yaml`. Saída: todo arquivo em `public/`, registrado em `assets/manifest.yaml`, mais `data/words.json`.

`VF=${CLAUDE_PLUGIN_ROOT}/bin/vf`

## Escopos desta skill (carregue só o que o perfil ativo manda)

O núcleo acima vale para todo perfil. O resto fica em `escopos/` e só entra quando o perfil (ou o passo) precisa; `$VF perfil leitura etapa=<etapa>` lista exatamente o que ler.

| Escopo (`escopos/<nome>.md`) | Quando |
|---|---|
| [cartoon](escopos/cartoon.md) | perfis `cartoon-3d` e `cartoon-2d` |
| [estatico](escopos/estatico.md) | perfil `estatico` (yt-long com imagens) |
| [sfx-reais](escopos/sfx-reais.md) | qualquer perfil que use efeitos sonoros reais (busca com licença registrada: `scripts/sfx-fetch.mjs`) |

## Ordem
1. **Style bible** (`assets/style-bible.md`, template em `templates/style-bible.md`): paleta, tipografia, tratamento de imagem, personagens e o que nunca fazer. Escreva uma vez por canal e reaproveite entre vídeos.
2. **Lista de assets a partir dos beats**: para cada beat, o que o `visual` exige. Registre cada item no `manifest.yaml` com `status: pendente` **antes** de buscar ou gerar.
3. **Voz**: é a régua de tempo de todo o resto, então vem antes de animar. O provedor vem de `factory.yaml > voz.provedor`:
   - `chatterbox` (local, sem custo, pt-BR, voz do canal clonada de um WAV de referência): `$VF voz voice/texto.txt -o public/voice/voice.wav` → [templates/voz-chatterbox.md](templates/voz-chatterbox.md);
   - `elevenlabs` (API): [templates/voz-elevenlabs.md](templates/voz-elevenlabs.md).
   Clonagem só da própria voz ou com autorização por escrito do dono da voz.
4. **Timestamps**: `$VF transcribe public/voice/voice.wav -o data --lang pt` gera `data/words.json`, `transcript.srt` e `transcript.txt`. Para nomes próprios difíceis, passe `--prompt "<nomes próprios>, Ouro Preto, Ilha Fiscal"`. Para precisão máxima, use `--dtw`. Se você já tem o JSON do Speech-to-Text do ElevenLabs (Scribe), use `$VF transcribe alinhamento.json -o data --elevenlabs`.
5. **Amarrar o roteiro**: `$VF align roteiro/beats.json data/words.json`.
6. **SFX e música** (`templates/sfx-musica.md`), já sabendo os tempos de cada beat.
7. **Imagens e clipes** (`templates/fontes-cc0.md`): CC0 primeiro, stock depois, procedural quando não houver nada bom.
8. Marque `etapas.assets` e `etapas.voz` como `feito`.

## Regras
- **Nada entra no vídeo sem linha no manifest** com `origem`, `licenca`, `url` (se baixado) e `autor` (se a licença exigir atribuição). Atribuições obrigatórias vão para a descrição do vídeo.
- Nunca use material de outro canal, logos ou marcas, nem rostos reais de pessoas privadas. Figuras históricas só com imagem em domínio público.
- Nomes de arquivo: `public/img/b03-porto.jpg` (beat + descrição), `public/clips/b07-desfile.mp4`, `public/audio/sfx/whoosh-01.wav`.
- Imagens: pelo menos o tamanho do formato (1920 de largura no longo, 1080x1920 no vertical) e mais 20% de margem se tiverem Ken Burns. Converta para JPG q90 ou WebP; PNG só com alpha (camadas de parallax).
- Clipes: corte só o trecho usado (`ffmpeg -ss A -to B -c:v libx264 -crf 18 -an`). `public/` vai inteiro para cada render do Remotion.
- Áudio: WAV 48 kHz. A voz nunca é processada além de um corte de silêncio no começo e no fim.

## Qualidade dos modelos e assets visuais

Ao produzir elenco/props, aplique as etapas 1 e 4 do [QA visual em cinco etapas](../edicao/escopos/qa-visual.md#qa-visual-em-cinco-etapas--luz-e-fx).
Confira silhueta/volume isolados e detalhes funcionais no tamanho de exibição: ponteiros,
rótulos, transparência e frente/verso. Assets em 3D precisam de vistas úteis, não apenas
um hero frame com DOF. Registre a evidência; a integração de posicionamento é revista na animação.

### Cartões do elenco sem corte na borda (perfis `cartoon-*`)

Personagem desenhado em canvas (`elenco.ts`, espaço 600 x 1000) é cortado em linha reta onde a
tinta passa da borda: leque aberto, braço que aponta, dedo, plumas e chapéu. No render isso parece
asset "picotado", mas não é profundidade nem câmera. Antes de marcar elenco ou props como `feito`:

1. Rode `bun <skill assets>/scripts/cartao-limites.mjs --margem=<CARD_M>` na pasta do projeto. Ele
   varre ELENCO × POSES × vistas e mede a tinta fora do cartão. Com poses de cena, passe também
   `qa/<arquivo>.json`, com papel e pose exatos dos planos. O resultado precisa ter **0 CORTA**:
   o código de saída 1 bloqueia a etapa. A margem é a folga real do `cast.ts` (`CARD_M`, que o
   `Palco` usa via `cardGeo`/`cardPx`/`cardDraw`). Se um desenho passar da folga, aumente-a ou
   redesenhe o prop. Não encolha o gesto.
2. Junte `out/qa/cartao-limites.json` à evidência da etapa.
3. Com folga, as zonas do `cardShade` (cabeça, tronco e rim) precisam seguir no espaço 600 x 1000,
   via `uUvA` por material. Faça um still antes × depois no mesmo quadro para provar que o
   sombreamento do rosto não mudou.

### Trava `detalhe-trabalhado` (perfil `cartoon-3d`)

O gap medido não é "fazer bonito": é detalhe nomeado e conferível (requisitos 26–33 e 41–44 de `skills/analise/escopos/requisitos-analise.md`, padrão `ref/pl-yro2mey4/`). A etapa assets só vira `feito` com `bun skills/assets/scripts/detalhe-trabalhado.mjs assets/detalhe/detalhe.json` em código 0 (`--modelo` imprime o esqueleto). Exige, por personagem: folhas de cabelo, roupa, adereços, expressões e mão–objeto; cabelo com copa, mecha, raiz, brilho e penteado; roupa com peças, dobra, costura, textura e cores; adereços com função e beats; expressões (sobrancelha, olho, boca) em ≥ 3 beats; prova de contato mão–objeto para cada adereço. No projeto: 5 folhas lado a lado com a referência (gancho, mecanismo, virada, diagrama, desfecho), vida de cenário, correspondência (reação ancorada no evento, atraso em quadros) e feedback sensorial. Revisor diferente do autor e `aprovado: true`. "Bonito", "caprichado" e "bem feito" não contam como descrição. Self-test: `detalhe-trabalhado.selftest.mjs`.

### Figurino, cabelo e adereços do elenco (perfis `cartoon-*`)

"Silhueta legível" sozinho não garante acabamento. Uma Maria Antonieta já passou por r3–r8 com estes defeitos:
- peruca em cúpula lisa com folhas no topo, que parecia um nabo;
- cachos laterais em discos, que pareciam fones de ouvido;
- cabeça careca de costas;
- vestido-cone com bolinhas que liam como olhos;
- barra de "dentes", colar pesado e leque chapado.

Exemplo reprovado × aprovado: `exemplos/figurino-rainha-antes-reprovado-depois-aprovado.jpg` (isolado) e
`exemplos/figurino-rainha-celular-antes-depois.jpg` (quadros reais 1080 reduzidos ao celular). Antes de marcar
personagem principal como `feito`, cumpra todos os critérios abaixo, observáveis na prancha:

1. **Cabelo/peruca com construção.**
   - O volume se divide em massas organizadas e repetidas: rolos, cachos, tranças ou mechas com 2–3 níveis de tamanho.
     Não vale massa única lisa nem riscos soltos.
   - Os cachos têm volume (sombra e ponta enrolada) e caem em direção coerente: canudo lateral, cacho longo no ombro.
   - **Cobertura de cabelo conforme o desenho aprovado.** Para a peruca da rainha deste exemplo, a vista costas cobre a nuca. Rode `figurino-antes-depois.mjs --nuca`: pele branca acima do queixo ≤ 0,08. Esse teste é específico deste papel e paleta; não exige nuca coberta nem pele branca de outros personagens.
     A Maria r8 tinha 0,374 (reprovado); a r9 tem 0,021.
2. **Roupa com construção de época, não um cone colorido.**
   - Silhueta do corte certo (ex.: panier nos quadris).
   - Pelo menos 3 partes construtivas distintas e legíveis no celular (ex.: corpete com bico, sobressaia aberta,
     anágua com falbalas, manga até o cotovelo com renda).
   - Pregas em lâmina, com sombra que abre para a barra e fio de luz ao lado. Não vale risco reto de 1 px.
   - Barra e renda contínuas, em festões com ilhós. Não vale fileira de círculos soltos.
   - A vista costas tem detalhe próprio (ex.: pregas Watteau). Não vale repetir a frente.
3. **Ornamento ancorado e reconhecível.** Rosa precisa de espiral e folhas e fica em guirlanda numa borda ou galão.
   Não vale bolinha com ponto espalhada ao acaso: isso lê como olho.
4. **Adereços com forma e espessura próprias.**
   - Pluma: contorno ondulado macio, ponta redonda e queda. Pluma com ponta fina e nervura vira folha.
   - Colar: corrente fina, pedras graduadas com brilho e pingente com aro.
   - Leque: gomos plissados alternando luz e sombra, borda em festões, varetas e rebite.
   - Cada detalhe mede ≥ 2 px na altura de celular (prancha, faixa CELULAR).
5. **Sem ruído e sem trocar a identidade.**
   - Mesmas cores da paleta, tom de pele definido na identidade do projeto e mesmas poses (neste exemplo, o `custom` exige pele branca uniforme).
   - Detalhe novo explica construção (costura, dobra, camada, fixação). Textura aleatória e pontinhos não contam.
6. **O elenco inteiro, não só o protagonista.** Os critérios 2 a 5 valem para todos os papéis do `ELENCO` e para as
   variantes de multidão (`mulher(v)`, `povo(v)`). Exemplo reprovado × aprovado:
   `exemplos/figurino-elenco-antes-reprovado-depois-aprovado.jpg`. Defeitos reais que reprovam:
   - **Tronco sem roupa:** o tronco é só um feijão com botões. Cada figurante precisa de pelo menos 1 peça sobre a
     camisa (colete com borda e bolso, lenço com nó, fichu cruzado, corpete laçado ou avental de cintura). A multidão
     varia a peça, não só a cor.
   - **Peça que lê como outra:** casaca desenhada como saia curta lê como kilt. Casaca tem abas que abrem e deixam as
     pernas à mostra no meio, forro dobrado, bolso com botões e racha nas costas.
   - **Babado ou touca de contas soltas:** lê como dentes. Use franzido contínuo em festões.
   - **Peça declarada que nunca aparece:** por exemplo `avental: v % 3 === 1 ? undefined : undefined`. Confira na folha
     que cada campo do `deco` gera tinta visível.
   - **Barba fantasma:** o torso continua por baixo da cabeça. Recortar o torso (`clip`) ou repintar o contorno dele
     sem limitar ao que fica abaixo do queixo desenha uma barba no rosto. Toda repintura do torso fica abaixo do queixo.
   - **Variante que herda cor fixa do original:** uma anágua turquesa numa dama amarela, por exemplo. Derive as cores
     secundárias da cor da variante.

Como provar:
1. Guarde a versão anterior do `elenco.ts` (`out/<parte>/assets-<rev>/elenco.ts.<rev>`). O código novo entra por
   opção no papel (ex.: `pouf`, `corte: "francesa"`, `engajantes`), para não mudar os outros papéis.
2. Monte a prancha isolada:
   `bun <skill assets>/scripts/figurino-antes-depois.mjs <elenco antigo> <papel> --nuca -o out/<parte>/assets-<rev>/prancha-isolada.png`.
   Ela mostra frente, frente com prop, lado e costas, mais a faixa CELULAR. O código de saída 1 reprova.
3. Renderize os mesmos quadros reais em 1080: antes em cópia isolada com o elenco antigo, depois na árvore atual, com
   `renderStill` ou o script de stills do projeto, só os quadros escolhidos. Monte o par lado a lado e a grade de
   celular (360 x 640).
4. Rode `cartao-limites.mjs` com a folga real: o resultado precisa ser 0 CORTA.
5. Avise o impacto nas outras partes que usam o mesmo papel.
6. No elenco inteiro, gere a folha do projeto (frente, lado e costas, por exemplo `scripts/elenco-folha.mjs`) antes e
   depois. Rode a prancha de cada papel principal e quadros reais com multidão em todas as partes que usam o elenco.

### Móveis e volumes que recebem atores

- Volume sólido chega ao chão ou mostra pernas e fundo. Toalha curta sem pernas deixa a mesa
  "flutuando" e mostra por baixo a barra de quem está atrás dela ou dentro dela. Mesa de banquete
  usa toalha até o chão nos quatro lados (`cenarios.ts`, `mesa(..., banquete)`).
- Prega, friso e detalhe fino ficam na textura pintada, e não em geometria de milímetros, porque
  o passe de nanquim transforma a geometria fina em tracejado.
- Cada âncora de ator no `meta` do cenário fica fora do volume sólido dos móveis e cadeiras,
  com o raio do figurino livre: 0,36 m × escala para saia longa e 0,2 m para os demais. A `nota`
  registra o volume (x/z) do móvel principal. Âncora que cai dentro de cadeira ou mesa reprova.
- Nenhum prop alto fica entre a câmera neutra do cenário e o rosto de uma âncora (candelabro
  na frente da dama). Confira no still da câmera `neutra` com atores nas âncoras.
- A regressão de contatos da animação (`P1.tsx` modo `contatos`) confirma posições por quadro.
  A âncora e o volume corretos são responsabilidade dos assets.

## Posicionamento e identidade estável

- Todo asset é posto com coesão no cenário construído: apoiado no suporte certo, em escala e
  perspectiva do plate, sem quebrar a harmonia (luz, paleta, estilo) e sem tapar o assunto,
  a ação, a legenda ou a safe zone. Mal posicionado reprova ([etapa 3](../edicao/escopos/qa-visual.md#qa-visual-em-cinco-etapas--luz-e-fx)).
- Pedido de correção (ex.: "o personagem está dentro do sofá") muda só a posição/pose do
  **mesmo** asset, mesmo pack e mesmo id no manifest. Nunca substitua por um asset parecido
  ou regenerado do zero; se faltar uma pose, gere-a da mesma referência fixa e confira antes ×
  depois lado a lado ([etapa 3b](../edicao/escopos/qa-visual.md#qa-visual-em-cinco-etapas--luz-e-fx)).
- Personagem "dentro" de móvel: confira primeiro os números. Compare os pés do ator (x, z), com
  o raio do figurino, com o volume do móvel. Pés no plano da face do móvel (ex.: `z = cz + d/2`)
  fazem o cartão atravessar a face: parte dele fica na frente e parte dentro, e o resultado parece
  picotado. A correção é mover os pés para fora do volume, sem trocar o asset.
- Antes × depois de asset ou rig sem concorrer com a animação: copie o projeto para uma pasta
  temporária (`node_modules` e `public` por link), aplique só a mudança testada e renderize os
  mesmos quadros com `renderStill` (scale 1). Grave em `out/<parte>/assets-<rev>/` (A antes,
  B assets, C assets + posição proposta).

---

## Imagem e voz em cenários “e se”

Prepare o sujeito e a premissa para leitura no primeiro quadro em tamanho de celular. Em mapas, separe os recursos que identificam os atores e mostram a consequência quando muda quem é afetado. Ouça no áudio real o gancho, números, nomes e virada. Meça duração e palavras por minuto após sincronizar. Preserve voz e estilo quando o teste for sobre outra variável. Use ritmo e duração observados como referência para testes. O V1 minério teve 85 palavras em 27,17 s, ou 187,7 palavras/min pela medição de produção. A análise visual estimou cerca de 182. Brasil/comida teve 79 palavras em 32 s, ou cerca de 148 palavras/min pela conta sobre o export inteiro. Para comparar com os 167 registrados na pesquisa, identifique o trecho de fala usado no denominador.

Ciclo 29/11 ([estudo](../../ref/c10-brasil/ciclo-29-11-gasolina-cafe-itaipu.md)): voz enviada pelo dono (ElevenLabs) entra no inventário com plano e licença comercial como `pendente`, sem bloquear envio (D7). Meça as palavras/min do áudio real: a gasolina ficou em ~200 ppm contra a meta de 155. Avise a Edição para conferir a inteligibilidade dos números.
