---
name: factory
description: "Skill principal da fábrica de vídeo com IA: cria e conduz vídeos para YouTube (longo ou Shorts) e TikTok, do tema à entrega, um a um ou em LOTE diário (20+ vídeos, vários canais, aprovação de roteiros numa página só). Tudo vem do PERFIL (perfis.yaml, `vf perfil`): short padrão = cartoon 2D em mundo 3D (remotion-three), longo padrão = estático com tema (Flow + HyperFrames), e há o perfil `cortes` (cortes de live/podcast pela skill cortes); o perfil decide motor, roteiro, leituras obrigatórias e travas de cada etapa, sem o usuário precisar especificar. Travas automáticas: roteiro-check, edl-check, QA visual e QA estrito. Use quando o usuário quiser começar um vídeo novo, produzir o lote do dia, continuar um projeto da fábrica (factory.yaml), ver o status, ou gerar shorts a partir de um vídeo longo."
argument-hint: "novo <nome> [--formato yt-short,...] [--perfil <perfil>] | lote [canais=a,b] | status | continuar"
---

# Video Factory — skill principal

Ferramental JS/TS: siga [Bun e tsgo/tsrs](escopos/ferramental.md#ferramental-javascript-e-typescript) ao executar ou alterar scripts e templates.

Você é o diretor de produção. Esta skill abre o projeto, decide qual skill de etapa usar e mantém `factory.yaml` em dia. As etapas vivem em skills irmãs do plugin, e você as carrega quando chegar a vez delas:

| Etapa | Skill | Saída principal |
|---|---|---|
| Canal (uma vez + semanal) | `video-factory:canal` | `canal.yaml`, pauta com nota, kit (voz, elenco, cenários), métricas |
| 0. Entrevista do canal (uma vez) | `video-factory:canal` | `canal.yaml` com `perfil` + `custom`, kit (posto 0 da esteira) |
| 0b. Briefing (por vídeo) | esta skill | `factory.yaml` com `perfil`, `leitura`, `travas` |
| 0c. Referência (opcional) | `video-factory:analise` | `ref/<slug>/analysis.md` + sheets |
| 1. Roteiro | `video-factory:roteiro` | `SCRIPT.md`, `roteiro/roteiro.txt`, `roteiro/beats.json` |
| 2. Assets + voz | `video-factory:assets` | `assets/manifest.yaml`, `public/…`, `data/words.json` |
| 2b. Imagens do Flow (motor `estatico`) | `video-factory:assets` | lotes de 24 imagens via MCP `google-flow` → curadoria → `public/img/planos/` |
| 3a. Elenco | `video-factory:animacao` | `public/sprites/<pack>/` (expressões + piscada + ciclos) |
| 3b. Cenários | `video-factory:animacao` | `public/img/plates/` (fundos sem personagens) |
| 3c. Animação | `video-factory:animacao` | `data/edl.json` com cenas `scene` (ou perfil `estatico`), aprovado pelo `edl-check` |
| 3d. Câmera, luz e FX | `video-factory:animacao` | câmera contínua, rig de luz + cues, FX de shader/pixelfx (agentes próprios) |
| 4. Edição, export e QA | `video-factory:edicao` | `out/final_<formato>.mp4`, `out/qa_<formato>/qa.md` |
| 5. Rascunho, postagem e agenda | `video-factory:edicao` | `vf publish` (rascunho; posta/agenda só se o usuário pedir) |
| 6. Métricas e metadata | `video-factory:metricas` | `vf analytics` → relatório, `meta_<ID>.json`, lições para o roteiro |
| Growth (por canal; antes do lote e do publish; semanal) | `video-factory:growth` | nicho e vizinhança, cadência e risco, plano de 90 dias, **preflight R1/R2** antes de publicar, `growth.md` do canal |

Caminhos do plugin: `${CLAUDE_PLUGIN_ROOT}` (no shell, use o valor absoluto). A CLI fica em `VF=${CLAUDE_PLUGIN_ROOT}/bin/vf`. Se ela não existir, compile com `${CLAUDE_PLUGIN_ROOT}/scripts/build.sh` (precisa de Rust/cargo). Para usar fora do plugin (terminal do usuário), `${CLAUDE_PLUGIN_ROOT}/scripts/install.sh` põe `vf`, `vf-mygo`, `vf-novo` e `vf-render-hf` no PATH (`~/.local/bin`). Rode `$VF doctor` uma vez por sessão para checar ffmpeg, whisper-cli, yt-dlp e Bun.

## Entrada pelo terminal: `vf init` (fluxo do usuário)

O usuário pode começar sem a sessão: dentro da pasta do projeto,
```
vf init type="short" platform="yt,tiktok"      # ou type=long, ou type="short,long" (longo + cortes)
vf auth platform="yt,tiktok"                   # opcional: rascunho na plataforma e analíticos
claude                                         # e pede o vídeo; esta skill assume daqui
```
- `type` × `platform` → `formatos`: long+yt = `yt-long`; short+yt = `yt-short`; short+tiktok = `tiktok`.
  Longo só no YouTube; com tiktok, o TikTok recebe cortes. Perfil padrão: `long` com longo (lista regressiva ou tese, 20-30 min, `tema=`; o `estatico` de 10-15 min continua disponível), `cartoon-3d` sem (`perfil=` troca; `vf perfil`).
  Opções: `perfil=`, `motor=`, `idioma=`, `duracao=`, `canal=`, `dir=`, `--install`, `--offline`.
- O `vf init` roda o `novo.sh --existente` (nunca sobrescreve arquivos do usuário), grava `plataformas` no
  `factory.yaml`, copia o som procedural para `audio/procedural/`, liga `ref/fx/pixelfx` e `ref/fx/pixel-splats`
  copia as skills da fábrica para `.claude/skills/` do projeto (com o caminho real no lugar de
  `${CLAUDE_PLUGIN_ROOT}`; `vf init skills` recopia depois de atualizar a fábrica; `--plugin` liga o plugin em vez
  de copiar) e cria um `CLAUDE.md` curto.
- Se o projeto já tem `factory.yaml`, siga direto para `continuar`. Plataforma sem `vf auth` não bloqueia
  nada: só o rascunho e os analíticos ficam indisponíveis (`vf auth status`).

## Escopos desta skill (carregue só o que o perfil ativo manda)

O núcleo acima vale para todo perfil. O resto fica em `escopos/` e só entra quando o perfil (ou o passo) precisa; `$VF perfil leitura etapa=<etapa>` lista exatamente o que ler.

| Escopo (`escopos/<nome>.md`) | Quando |
|---|---|
| [cartoon](escopos/cartoon.md) | perfis `cartoon-3d` e `cartoon-2d` |
| [ferramental](escopos/ferramental.md) | só ao executar/alterar scripts JS/TS (Bun, tsgo) |
| [harness](escopos/harness.md) | regras da fábrica e o que as impõe (hooks do plugin, `regras.yaml`, `regras-check.mjs`): ao criar/alterar uma regra, hook ou trava |

## Comandos

### `novo <nome>`: briefing (posto 0b, uma pergunta só)
0. **Canal:** com canal, leia o `canal.yaml`. Se `etapas.entrevista` não for `feito`, rode antes a entrevista
   (skill `canal`, `novo`): ela é o posto 0 da esteira. Sem canal (vídeo avulso), o perfil é o padrão do tipo
   (`$VF perfil padrao short|long`) ou o que o pedido disser (`$VF perfil resolve "<pedido>"`: "em 2D" → `cartoon-2d`).
1. **Uma pergunta**, como lista numerada no texto:
   - 1-6: os 6 temas de maior nota da `pauta.md` (ou 6 temas que você propõe para o nicho, se não houver pauta),
     cada um com a nota e o gancho em uma linha;
   - e no fim: "**igual ao perfil** (padrão)" ou "**customizar**: diga a etapa (roteiro, visual, voz, som)".
   Se o usuário já deu tema e não pediu mudança, **não pergunte nada**. Customizar reabre só aquela etapa da
   entrevista (lista 1-6 do `entrevista.yaml`) e grava no `custom:` do vídeo.
2. Crie o projeto (o perfil vem do canal ou do padrão; `--perfil` só se o usuário pediu):
   ```
   ${CLAUDE_PLUGIN_ROOT}/scripts/novo.sh ~/Projects/<nome> --formato <f1,f2> [--perfil <p>] --idioma pt [--canal <pasta>]
   ```
   O `novo.sh` grava no `factory.yaml` o bloco do perfil (`perfil`, `estilo`, `roteiro_template`, `leitura`,
   `travas`) e roda `bun install` quando o perfil pede.
3. Marque `etapas.briefing: feito` e siga para a etapa 0c ou 1. Diga numa linha: perfil, tema, formato.

### `status`
Leia `factory.yaml` e mostre numa linha por etapa o estado e o próximo passo concreto.

### `continuar`
Retome da primeira etapa `pendente` ou `em_andamento`, carregando a skill da etapa.

### `lote` (20+ vídeos por dia, vários canais)
Pré-condições: `~/.config/vf/fabrica.yaml` com os canais ativos; cada canal com `etapas.entrevista` e `etapas.kit` `feito`.
1. `$VF lote dia [canais=a,b] [n=]`: cria os projetos do dia (`<canal>/videos/<data>-<slug>/`) pelas ideias de maior
   nota de cada `pauta.md` (n = `cadencia.por_dia` do canal), com o perfil do canal, e grava a fila.
2. **Roteiros em paralelo:** um sub-agente por vídeo (skill `roteiro`, com as leituras do perfil no briefing), até
   `limites.subagentes`. `roteiro-check` obrigatório. Cada um marca `etapas.roteiro: feito`.
3. **Aprovação em lote:** `$VF lote pagina` gera `aprovacao.html` com todos os roteiros do dia (gancho, roteiro, beats,
   nota, perfil) e um campo aprovar/reprovar/comentário por vídeo; publique como artifact (ou abra o arquivo) e dê o
   link ao usuário. Ele responde de uma vez (na página ou em texto: `ok 1-7, 9; refaz 8: <comentário>`), e
   `$VF lote aprovar <data> ok=1-7,9 refaz=8 nota8="<comentário>"` grava. Reprovado volta ao roteiro uma vez.
4. **Produção:** `$VF lote proximo` diz o próximo passo da fila respeitando os limites (renders, vozes, sub-agentes,
   Flow); execute pela esteira e marque com `$VF lote marca <id> <estado>`. `$VF lote status` mostra a fila, os tempos
   medidos por perfil e a previsão do dia. Entrega: rascunho/agenda pelo `publicacao` do canal.

### `recorte` (longo → shorts)
Depois de entregue um `yt-long`, carregue `video-factory:edicao` e siga `templates/recorte.md`. Cada corte entra em `derivados` no `factory.yaml`.

## Modo esteira (sub-agentes)
Para shorts com 12+ planos, vídeos longos, ou vários vídeos na semana, produza pela esteira de `templates/esteira.md`:
1. Depois do `vf align`: `bun ${CLAUDE_PLUGIN_ROOT}/skills/factory/scripts/planos.mjs --lote 5` gera os **cartões de plano** (`roteiro/planos/sNN.json`: janela de tempo, palavras, visual, cenário, critérios, saída). `etapas.cartoes: feito`.
2. Passe 0 (animatic) para o vídeo inteiro já renderizar. Depois suba os cartões de passe: layout → animação → luz → fx → som → final.
3. Em paralelo: sub-agentes de **elenco**, **cenários** e **som**; depois um **animador por lote** de cartões contíguos, o **diretor de câmera** (vídeo inteiro), o **iluminador** e o **artista de FX**. Toda correção pedida passa pelo **continuísta** (esteira, seção 3b: um agente dono por responsabilidade de qualidade). Cada um escreve só em `roteiro/cenas/sNN.py` e nos arquivos do seu posto (`load_parts()` no `cenas.py` junta tudo). Use o briefing padrão do template.
4. Um **revisor** independente (sem acesso ao código) confere stills e folha densa contra os critérios de cada cartão.
5. Só o orquestrador mexe em `factory.yaml`, `edl.json` final, render e commits. `planos.mjs status` mostra o quadro.

Referências de vocabulário para os briefings: `skills/animacao/templates/glossario-fx.md` e `skills/roteiro/templates/glossario-roteiro.md`.

## Perfis (fonte: `${CLAUDE_PLUGIN_ROOT}/perfis.yaml`, ou `$VF perfil`)

**Escopos de contexto:** cada skill tem o núcleo no `SKILL.md` (vale para todo perfil) e o resto em `skills/<skill>/escopos/<escopo>.md` (`cartoon`, `cartoon-3d`, `cartoon-2d`, `estatico`, `motion`, `ia-video`, `fotos`, `qa-visual`, `plataformas`, `reverso`...). O perfil ativo decide quais escopos entram: leia **só** o que `$VF perfil leitura etapa=<etapa>` listar, nunca escopos de outros perfis (evita estourar o contexto). Escopos sob demanda (`plataformas`, `reverso`, `pessoas`, `animado`, `origem`, `sinais-studio`, `regras-metadata`, `ferramental`) são lidos só no passo que os pede.
O perfil decide motor, renderer, template de roteiro, **leituras obrigatórias por etapa** e **travas por etapa**.
Ninguém precisa pedir "faz em cartoon 2D com luz e QA visual": o perfil já carrega tudo. Trocar = uma palavra.

| Perfil | Padrão de | Motor | Quando |
|---|---|---|---|
| **`cartoon-3d`** | **short** | `remotion-three` | personagens 2D cartoon num mundo 3D com nanquim, luz e DOF |
| `cartoon-2d` | — | `cutout-2d` (mygo) | cartoon cutout; render em segundos, bom para volume |
| **`long`** | **long** | `estatico` (HyperFrames) | longo de 20-30 min em lista regressiva ou tese, qualquer assunto via `tema=` (`skills/canal/temas/`): imagens do Flow + cards, fontes e fecho acionável |
| **`estatico`** | **long** | `estatico` (HyperFrames) | longo de 10-15 min com tema: imagens do Flow, zoom leve, cards |
| `motion` | — | `remotion-2d` | motion graphics, texto cinético, infográficos |
| `ia-video` | — | `ia-video` | planos gerados (Veo/Kling) a partir do elenco e dos plates |
| `cortes` | — | `cortes` (skill **`cortes`**) | cortes verticais de live, podcast ou vídeo longo de outros canais; o maior volume por dia |
| `mapas-3d` | — | `mapas-3d` | **delegue à skill `mapas-3d-videos-virais`** |
| `fotos` | só se pedido | `kenburns` | vídeo de fotos (documentário de arquivo); não é animação |

- `$VF perfil resolve "<pedido>"` traduz o pedido ("em 2D", "infográfico", "fotos") em perfil.
- `$VF perfil set <perfil>` troca o perfil de um projeto; `custom:` (canal ou vídeo) muda só o que diverge.
- Em toda etapa: `$VF perfil leitura etapa=<etapa>` (leia tudo antes) e `$VF perfil travas etapa=<etapa>`.
- `blender-3d` segue planejado (`skills/animacao/templates/mundo-3d-blender.md`).

O renderer é plugável: roteiro, assets e edição só trocam arquivos neutros (`beats.json`, `words.json`, `edl.json`). Há três renderers prontos para o `edl.json`:
- **`mygo`** (`bin/vf-mygo`, Go + Metal): **padrão para `cutout-2d`, `remotion-2d` e `ia-video`**. Cerca de 5x mais rápido que o Remotion e ~40x menos CPU. Exemplo: um short animado (110 s, 33 cenas, 141 atores) renderiza em 30 s em 2K.
- **`hyperframes`** (HTML + GSAP, Chrome headless): **padrão para vídeo longo** (`estatico`, e `kenburns`/`ia-video` em `yt-long`). Cards tipográficos nítidos, transições, grão/vinheta/graduação. 60 s em 39 s no M4; paridade com o mygo SSIM ≥ 0,99. Não desenha clipes `scene` (cutout): esses ficam no mygo.
- **`remotion`**: quando o vídeo precisa de um componente React sob medida, de Remotion Studio, ou é 3D.
Comparação e limites na skill `animacao`. Um motor novo só precisa ler o `edl.json` e gerar um MP4. Para ajustar o look a uma referência, use a skill `look-match-loop`.

## Fluxo e regras

1. **Referência** (se o usuário mandou links ou citou um canal): rode `video-factory:analise` em 1-3 vídeos e anote em `factory.yaml > referencias` o que copiar de **fórmula** (ritmo, gancho, estrutura). Nunca copie roteiro, personagens, marca ou planos.
2. **Roteiro**: gere com `video-factory:roteiro`. No `yt-long`, o `roteiro-check.mjs` precisa sair 0 **antes** de mostrar ao usuário (esquemática de hook rate). A aprovação é o único gate humano obrigatório (`etapas.aprovacao_roteiro`): **em lote** (página única, `vf lote aprovar`) quando houver lote; vídeo avulso, pare e peça.
2a. **Travas do perfil:** nenhuma etapa vira `feito` sem todas as travas de `$VF perfil travas etapa=<etapa>`. Nomes: `roteiro-check`, `aprovacao_lote`, `edl-check`, `folha-stills` (folha de stills conferida), `camera-medida` (só cartoon-3d: `python3 -I skills/analise/scripts/camera.py out/<video>.mp4 --confere` com código 0), `trilha-atuacao` (só cartoon-3d, etapa animação: `bun skills/animacao/scripts/trilha-check.mjs src/<entry>.ts <Composicao> <rotulo>` com código 0: sem VIRA_SECO/SALTO e com close de rosto, ou `--rosto-dispensa "motivo"`), `look-medido` (só cartoon-3d, etapa edição: `python3 -I skills/edicao/scripts/look-check.py <prévia.mp4>` com código 0), `som-medido` (só cartoon-3d: `python3 -I skills/assets/scripts/som-espectro.py out/final_<formato>.mp4` com código 0), `preflight` (só cartoon-3d: `$VF preflight previa=<prévia integral> [aprovado=<camera.json da última versão aprovada>]` com código 0 **antes** do render final; contatos e trilha vêm de `factory.yaml > preflight.contatos/trilha`; reprovação com veredito ATOR é o caso 42: corrigir atuação, não câmera), `detalhe-trabalhado` (só cartoon-3d, etapa assets: `bun skills/assets/scripts/detalhe-trabalhado.mjs assets/detalhe/detalhe.json` com código 0), `qa-visual` (`out/qa_visual_<formato>.md` pelas cinco etapas), `vf-qa-estrito`; no perfil `mapas-3d` ([escopo](../animacao/escopos/mapas-3d.md)): `previa-qa-mapas` (`vf qa` na prévia sem FAIL em planos longos, gancho visual e ar morto), `folha-faixa-botoes` (faixa direita 120 px, topo 140, base 380 sem texto, selo ou pino), `geometria-mapas` (polígonos, centros e `na_palavra` válidos), `capa-limpa` (capa sem legenda ativa, padrão quadro 0) e `preflight-growth` (`out/growth/preflight.md` aprovado e check do MP4 final OK antes do upload); no perfil `cortes`: `momentos-conferidos` (sem avisos no `conferir.py`), `folha-cortes` (cada `-conferir.jpg` olhado), `vf-qa-corte` (`vf qa <corte> -f corte`, estrito).
2c. **Perfil `cortes`:** não passa por roteiro, assets nem animação: o fluxo inteiro é a skill `cortes` com `vf cortes` (ouvir → escolher → conferir → cortar).
2b. **Animação de verdade (trava obrigatória):** o vídeo precisa ser animado. Elenco em sprites, cenários e cenas `scene` com ações amarradas às palavras, pela skill `animacao`. `etapas.animacao` só vira `feito` quando:
   - `bun ${CLAUDE_PLUGIN_ROOT}/skills/animacao/scripts/edl-check.mjs data/edl.json` sai com código 0 (≥ 70% do tempo com animação real, nenhum trecho > 6 s sem);
   - a folha de stills de todas as cenas foi conferida.

   Stills com Ken Burns, cartelas e o animatic do `beats2edl` **não** são animação. Erro já cometido e que não pode se repetir: um short de história saiu só com Ken Burns e foi marcado `animacao: feito`.

   **Exceção única: motor `estatico`** (só `yt-long`, vídeo de 10-15 min com tema). Aqui o movimento é o zoom/pan leve, e a trava é o perfil estático do mesmo `edl-check` (lido do `edl.json`): todo still se mexe num ritmo perceptível, planos de 1,5-9 s, gancho com plano médio ≤ 3,2 s, interrupção de padrão a cada ≤ 40 s, nenhuma imagem repetida em 120 s, cards de capítulo e acabamento (grão + vinheta). O capricho fica nas imagens (style bible + referências fixas no Flow) e no roteiro (`roteiro-check.mjs`).
3. Depois do roteiro aprovado, **siga sem pedir confirmação** por assets, voz, animação, edição e QA. Só pare para algo que dependa do usuário: gerar a voz no ElevenLabs sem API key, login no Google Flow (MCP), credenciais, ou uma decisão criativa nova.
3b. **Cota do Google Flow** (motor `estatico`): 20 prompts/dia, **sempre 24 imagens por prompt** (480/dia). Controle global em `~/.cache/vf/flow-cota.json` pelo `flow-lotes.mjs`. Cota esgotada = `etapas.assets: aguardando_cota` + data de retomada em `notas`, e pare. O `continuar` retoma no outro dia.
4. **Ao fim de cada etapa**: atualize `etapas.<etapa>` em `factory.yaml`, salve tudo em disco, **faça um commit no repositório do projeto** (`git add -A && git commit -m "<etapa>: <o que ficou pronto>"`; o `.gitignore` do projeto já deixa de fora renders e node_modules) e diga numa linha o que ficou pronto.
5. **Multi-formato**: um roteiro só por formato principal. Shorts e TikTok podem dividir o mesmo vídeo vertical, mas exporte e rode o QA por formato (safe zones e durações diferem). Um yt-long nunca vira short por reenquadramento cego: use `recorte`.
6b. **Publicação/analíticos**: com `plataformas` e `vf auth` feitos, pergunte uma vez **como** subir: rascunho (padrão), postar agora ou agendar (data/hora), e em qual conta (`vf publish`, ver `skills/edicao/escopos/plataformas.md#plataformas-autorização-publicação-agenda-e-analíticos`). Postar ou agendar só com resposta explícita do usuário. **Nenhum vídeo é marcado como "conteúdo de IA"**: o `vf publish` manda `containsSyntheticMedia`/`is_aigc` = false, e título, descrição, legenda e tags não dizem "feito com IA"; marcar só se o usuário pedir explicitamente (`ia=1`). Antes de subir, a skill `metricas` (fluxo `metadata`) pode revisar título/descrição/tags. Depois de publicado, a skill `metricas` (fluxos `upload` e `retencao`) alimenta `analiticos`, o próximo roteiro e a pauta do canal.
6. **Entrega**: só com `edl-check` aprovado e `vf qa` (estrito, o padrão) saindo com código 0. WARN também reprova; a única saída é uma `qa_excecoes` com motivo concreto. Registre em `entregas` o arquivo e o resultado do QA, e entregue o caminho absoluto do MP4 junto do resumo do QA.

## Revisão de falhas e melhoria contínua

Para os canais `history-in-minutes` e `principal`, siga [a revisão de implementações](escopos/revisao-implementacoes.md) em qualquer etapa. Registre cada falha ou perda observada, confirme o impacto e envie para a revisão do Diretor principal. O Diretor mantém a prevenção verificável nesta skill e alinha a checagem na etapa que a executa.

## MCP
O plugin declara o servidor MCP `google-flow` (Google Flow / Nano Banana, `.mcp.json`). Instalação, login e loop de geração: `skills/assets/templates/mcp-google-flow.md`. Se as ferramentas `flow_*` não estiverem disponíveis, peça ao usuário para rodar o login (`! bunx --bun @park-sang-gwon/google-flow-mcp@0.3.1 doctor`) e recarregar a sessão. Não troque para outro gerador sem perguntar.

## Specs por formato (fonte: `${CLAUDE_PLUGIN_ROOT}/formats.yaml`, ou `$VF formats`)

| | yt-long | yt-short | tiktok |
|---|---|---|---|
| Tamanho | 1920x1080 (ou 4K) | 1080x1920 (ou 1440x2560) | 1080x1920 |
| Duração | 4-60 min (alvo 12; QA estrito 8-20 min) | até 3 min (alvo 60 s; QA estrito 30-75 s) | 7 s-10 min (alvo 35 s; QA estrito 21-60 s) |
| Fala | ~160 wpm | ~222 wpm (3,7 palavras/s) | ~222 wpm |
| Loudness | -14 LUFS, -1 dBTP | -14 LUFS, -1 dBTP | -14 LUFS, -1 dBTP |
| Safe zone | — | topo 140, base 380, dir. 120 px | topo 160, base 480, dir. 140 px |

## Performance (produção em escala)

- `vf` decodifica direto no tamanho de análise e calcula tudo numa passada. Num Apple M4, 110 s de vídeo 1440x2560 levam ~4,5 s de análise e ~7 s de transcrição (whisper.cpp com Metal). Os dois rodam em paralelo dentro de `vf analyze`.
- O decode por software já é o mais rápido no Apple Silicon. `--hw` (VideoToolbox) só compensa em codecs pesados.
- Render: `vf-mygo` faz 22 s de vertical 1080p em 3,4 s, contra 16,7 s do Remotion. No Remotion, use `--concurrency` conforme os núcleos e JPEG como intermediário (já é o padrão do template). Para iterar, renderize stills em vez do vídeo inteiro.
- Cada render do Remotion copia `public/` para a pasta temp: mantenha `public/` enxuto (só o que o vídeo usa) e aponte `TMPDIR` para um disco com espaço.

## QA visual por etapa

Antes de aprovar entrega/publicação de Short, confira legenda visível e sincronizada no MP4 exato a enviar, conforme `edicao/SKILL.md`, seção **Conferência da legenda no arquivo de entrega**. Configuração de captions e QA técnico não comprovam sua presença; ausência de legenda exigida reabre edição/entrega.

Em projetos com várias partes, mantenha a aprovação por arquivo/parte: a correção e o QA da p1 não aprovam a p2. Cruze cada erro já encontrado com os demais exports (figurino, bordas de cartões, contatos, atuação/coerência, câmera e legenda), registrando por parte `reprovado`, `aprovado`, `pendente` ou `não aplicável` com evidência. Assets compartilhados corrigidos no código não atualizam um MP4 antigo; reveja cada parte impactada após novo render. Não use o estado global `feito` para promover uma parte ainda não revisada.

Nos perfis cartoon, aprove separadamente o acabamento do personagem principal: roupa, cabelo e adereços. Antes do render completo, confira a prancha de frente/lado/costas e quadros reais reduzidos ao tamanho de celular conforme `assets/SKILL.md`, seção **Figurino, cabelo e adereços do elenco**. Registre o que passou em cada grupo, a comparação com a style bible e a evidência antes/depois; testes de recorte ou contato não aprovam qualidade de desenho. Mudança de silhueta exige revisar a largura usada nos contatos e a roupa em movimento no export. O teste numérico de cobertura da nuca é específico do papel/paleta do exemplo e não substitui a revisão estética. Rejeição do acabamento pelo usuário reabre assets e revisão visual; não promova o final com a aprovação anterior.

Para vídeos animados com personagens/props ou composição 3D, conduza as revisões de
[QA visual](../edicao/escopos/qa-visual.md#qa-visual-em-cinco-etapas--luz-e-fx): modelagem, animação/contato, posicionamento,
identidade estável após correções (3b), integridade dos assets, câmera e luz/FX (6). Inicie-as na produção e consolide a evidência antes da entrega.
Mantenha seus estados separados do QA técnico: ausência de preto/freeze não aprova contato,
modelo ou enquadramento. Retome defeitos concretos sem exigir nova aprovação do usuário.

Para personagens em mundo 3D, a revisão deve anexar o teste de limites dos cartões de assets, a regressão de contatos de todos os quadros e sequências antes/depois das ações com roupa, apoio e interação. Execute-os nas skills `assets` e `animacao`; os verificadores precisam reprovar um caso anterior conhecido e passar após a correção. Registre limites da geometria de colisão: zero violações numéricas não substitui a leitura do movimento. Reabra animação, edição e QA quando o usuário apontar atravessamento ou recorte no export aprovado. Antes de retomar, confira se os caminhos de `leitura` existem e alinhe leituras e travas do projeto com `vf perfil leitura` e `vf perfil travas`, preservando `custom`. Só conclua a entrega após repetir a revisão visual e técnica no novo export.

---

### Medição de câmera com legenda queimada

O texto animado interfere no fluxo óptico global. Preserve o render limpo exato usado na queima e exija nele `camera.py --confere` aprovado, com os limites do perfil intactos. No MP4 legendado exato, repita QA técnico e revisão visual da legenda, transições e enquadramentos. Se a câmera reprovar apenas após a queima, não descarte a falha automaticamente: compare limpo e legendado no mesmo ambiente, com a mesma faixa de legenda coberta em ambos, documentando coordenadas, comandos, hashes e resultados bruto e pareado. Os dois precisam passar sem mudar limites; a faixa não pode ser escolhida para esconder defeitos de câmera. A prova pareada complementa a aprovação do limpo completo, nunca a substitui. Mudança de cena/câmera ou base não rastreável invalida a prova. Caso a4/p2 r11: limpo completo 8/8, legendado bruto 7/8 (glide 38,5 f), faixa y1270–1570 coberta nos dois 8/8 (31,5 e 32 f); evidências em `out/p2/legenda/r11/teste_camera/`.

Promoção local não equivale a aprovação final: se faltar reprodução em movimento com som, registre entrega local e revisão pendente por parte; métricas de sincronismo e folhas não substituem essa conferência.

No perfil `mapas-3d`, antes da prévia, confira se cada país destacado tem `poly` não vazio e centro finito no GeoJSON do kit, e se cada `na_palavra` existe na fala da cena. Geometria ausente reprova a preparação; restaure de uma fonte cartográfica rastreável, preserve o arquivo anterior e repita a prévia. Caso V1 minério: Austrália (`AU`) sem polígonos interrompia `criarRegiao`; contorno Natural Earth restaurado e prévia sem avisos.

Na prévia de `mapas-3d`, confira todo contador na resolução de entrega: texto com unidade integralmente dentro das bordas, `casas` explícito para valores fracionários e chegada ao número final ainda durante a fala correspondente. Reduza `tamanho` quando houver recorte e ajuste `duracao_contagem` quando o valor final chegar tarde. Caso V2/V3 vizinhos: unidade de 3 bilhões MWh cortada e 5,3 mi t arredondado; nova prévia deve mostrar ambos completos.

Ao adaptar um export do YouTube para TikTok, repita `vf qa -f tiktok` no arquivo exato: a aprovação do YouTube não cobre o teto de bitrate do TikTok. Se `vf export` recodificar e ainda exceder o teto, não repita apenas o CRF: aplique VBV (`ffmpeg -c:v libx264 -crf 20 -maxrate 10M -bufsize 20M -c:a copy`) em novo arquivo para o teto de 12 Mb/s, preserve o anterior e rode QA novamente. Caso C10 vizinhos: CRF17 produziu 12,3–13,5 Mb/s apesar do preset TikTok; manter revisão aberta para corrigir o exportador.

No TikTok em `mode=rascunho`, diferencie upload aceito, `SEND_TO_USER_INBOX` e acesso do dono ao vídeo: esse status indica notificação pela API, não comprova que ela está visível na interface. Antes de concluir a entrega manual, confirme que o dono abriu o vídeo a partir da notificação; se não localizar, mantenha acesso pendente, confira a identidade da conta sem confundir display_name com @ e investigue a tela de navegação sem reenviar nem expor conversas. Caso C10: três retornos SEND_TO_USER_INBOX, mas dono sem notificação visível.

## Aplicar pesquisas ao fluxo de produção

Quando uma análise mudar o processo, incorpore a ação e a prova de aceitação na skill da etapa que a executa. Relatórios, coletas e renders servem de evidência nos projetos ou em `ref/`. Na revisão, verifique se cada etapa consegue aplicar a instrução diretamente.

Para um novo teste editorial, registre no projeto e na pauta a evidência, a hipótese e suas alternativas, a única variável principal, a comparação, a métrica e o critério definidos antes de publicar. Anote as condições mantidas e as diferenças inevitáveis. Em originais derivados do C10, três pares comparáveis são uma opção exploratória. Relate todos os pares, inclusive resultados negativos. Um caso isolado abre investigação. Um resultado repetido pode justificar adoção provisória no canal.

No briefing do canal `principal`, peça uma resposta concreta para “o que esse tema significa para nós, espectadores?”. Antes da aprovação, localize no roteiro a consequência que importa para o público brasileiro e a alternativa discutível com base em fatos. Confira a passagem pelo briefing, roteiro e export. Registre a adoção do procedimento e acompanhe separadamente a eficácia editorial.

Ciclo 29/11 gasolina ([estudo](../../ref/c10-brasil/ciclo-29-11-gasolina-cafe-itaipu.md)): exceção de "planos longos" no `mapas-3d` virou padrão em minério, Itaipu, frango e café. A partir deste ciclo, a prevenção é o corte real na prévia (skill `animacao`, D3), e exceção só com motivo concreto de prazo, aprovada pela Produção, dona única do `factory.yaml` (D10). Com prazo de publicação, informe logo uma previsão realista, avise antes de estourá-la e não pule travas por horário (D11). Não listado sobe com revisão com som pendente; tornar público exige essa revisão (D6).
