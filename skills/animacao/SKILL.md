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


Ferramental JS/TS: siga [Bun e tsgo/tsrs](../factory/escopos/ferramental.md#ferramental-javascript-e-typescript) ao executar ou alterar scripts e templates.

Entrada: `roteiro/beats.json` com tempos (`vf align`), `data/words.json`, `assets/style-bible.md`. Saída: `data/edl.json` com **cenas animadas**, aprovado pelo `edl-check`, e stills de checagem conferidos.

`VF=${CLAUDE_PLUGIN_ROOT}/bin/vf` · `VFM=${CLAUDE_PLUGIN_ROOT}/bin/vf-mygo` · `B2E=${CLAUDE_PLUGIN_ROOT}/skills/animacao/scripts/beats2edl.mjs` · `CHK=${CLAUDE_PLUGIN_ROOT}/skills/animacao/scripts/edl-check.mjs`

## Escopos desta skill (carregue só o que o perfil ativo manda)

O núcleo acima vale para todo perfil. O resto fica em `escopos/` e só entra quando o perfil (ou o passo) precisa; `$VF perfil leitura etapa=<etapa>` lista exatamente o que ler.

| Escopo (`escopos/<nome>.md`) | Quando |
|---|---|
| [cartoon](escopos/cartoon.md) | perfis `cartoon-3d` e `cartoon-2d` |
| [cartoon-2d](escopos/cartoon-2d.md) | perfil `cartoon-2d` (cutout mygo) |
| [cartoon-3d](escopos/cartoon-3d.md) | perfil `cartoon-3d` (mundo 3D three.js) |
| [estatico](escopos/estatico.md) | perfil `estatico` (yt-long com imagens) |
| [fotos](escopos/fotos.md) | perfil `fotos` |
| [ia-video](escopos/ia-video.md) | perfil `ia-video` |
| [motion](escopos/motion.md) | perfil `motion` |

## Regra número 1: animar é obrigatório
Stills com zoom e pan (Ken Burns) e cartelas de texto **não são animação**. Num vídeo animado, alguém ou algo **faz** alguma coisa em cada plano: entra, anda, marcha, acena, muda de expressão na palavra certa, um prop cai, um balão aparece.

- Ken Burns é só respiro: no máximo 30% do tempo, e nunca mais de 6 s seguidos.
- **Trava:** `bun $CHK data/edl.json` precisa sair com código 0 (pelo menos 70% do tempo com animação real, e nenhum trecho sem animação acima de 6 s) antes de marcar `etapas.animacao: feito`. Se reprovar, a etapa continua `em_andamento`, sem exceção.
- Erro registrado: num projeto anterior (short de história), a fábrica entregou só stills com Ken Burns e marcou `animacao: feito`. Foi por isso que essa trava foi criada.

## Contrato: `data/edl.json`
Uma timeline em segundos com clipes `scene | image | video | text | color`, faixas de áudio e legendas. A especificação completa, incluindo `scene` e o `sprite.json`, está em `templates/edl.schema.md`. Quem renderiza é o `renderer` do `factory.yaml`.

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
- **`mapas-3d`:** delegue à skill **`mapas-3d-videos-virais`**.
- Cada motor tem o seu escopo em `escopos/` (carregado só pelo perfil dele): `remotion-three` → `cartoon-3d`, `ia-video`, `motion`, `kenburns` → `fotos`.

## Checagem visual (sempre, antes da edição)
1. Um still por cena, no momento da ação principal (`$VFM ... -still N`, ~3 s por still com sprites), juntado numa folha. Confira posição dos pés no chão do plate, escala coerente com a perspectiva, quem fica atrás de quê (`clip_y`), legibilidade no celular e safe zone.
2. Render completo com o mygo e `$VF qa`. A folha densa (`out/qa_*/sheets`) mostra a animação quadro a quadro: confirme que as ações acontecem nas palavras certas.
3. Congelamento no QA = cena sem vida suficiente. Aumente a câmera ou dê uma ação a alguém, não esconda o aviso.
4. **Contatos e física em todos os quadros (perfis com mundo 3D):** `bun <skill>/scripts/contatos-check.mjs src/<entry>.ts <Composicao> <rotulo>` precisa sair com código 0 (nenhum corpo dentro de mesa/balcão/pilha, nenhum ator atravessando outro, pé sem afundar > 5 cm). Depois, previews curtos de cada ação com contato (mesa, prop na mão, porta/portão, caminhada que para) lidos em sequência densa, antes/depois. **Still isolado não aprova física nem contato.** Regras e teste representativo: escopo `cartoon-3d`, «Contato, física e roupas».
4b. **Trilha, giro e rosto (perfis com mundo 3D; trava `trilha-atuacao`):** `bun <skill>/scripts/trilha-check.mjs src/<entry>.ts <Composicao> <rotulo> [--rosto-dispensa "motivo"]` precisa sair com código 0: sem `VIRA_SECO` (troca de vista sem giro = o "180° ao parar"), sem `SALTO`/`SURGE`/`SOME`, e com **close de rosto** (≥ 35 % da largura nos 6 primeiros segundos e ≥ 45 % em algum ponto; short de objeto-herói dispensa com motivo). Detalhes e causas medidas: `escopos/cartoon-3d.md#atuação-v2-...`.
5. **Câmera medida (perfis com trava `camera-medida`):** antes do render final, prévia completa ampliada a 1080 passa `camera.py --confere` (código 0); se reprovar, `scripts/camera-picos.py` diz qual plano e qual transição causam cada número (escopo `cartoon-3d`, §6). Erro registrado (a4, caso 16): o r7 foi renderizado em 1080 sem medir a câmera e reprovou depois, por holds parados, whips de 6 f e um salto de crane em 4 f.
6. **Preflight (perfis com trava `preflight`):** nenhum render final sem `$VF preflight previa=<prévia integral> dir=<projeto> [edl=data/<parte>/edl.json] [aprovado=<camera.json da última versão aprovada>] [legendado=<prévia legendada>]` com código 0. Ele roda `camera-limpo` (e `camera-legendado`), `edl-check`, `contatos` e `trilha` (comandos do projeto em `factory.yaml > preflight: {contatos: "...", trilha: "..."}`), grava `out/preflight/<rotulo>/preflight.json` com comandos, limites e hashes da prévia e do código. Checagem sem comando fica `pendente` e reprova; exceção só com `pular=nome:motivo`. **Caso 42:** se a câmera reprovar com `aprovado=`, o preflight roda `camera-vs-ator.py`; veredito ATOR = o fundo não mudou, só a atuação: corrija a velocidade/parada do ator na trilha, não a câmera, e não afrouxe limites.
6. Só então marque `etapas.animacao: feito`, com o resultado do `edl-check`, do `contatos-check` e do `camera.py --confere` em `notas`.
- Erro registrado (a4, revisão r6): aprovei a p1 por stills e folhas de 2 q/s; a dama ficava no plano da borda da mesa (z igual ao tampo: o card cortava a toalha e "picotava") e a Maria 10 cm atrás dela, por 175 quadros. Nenhum still escolhido mostrava o defeito com clareza. Por isso a checagem 4 roda em todos os quadros.

## Regras de movimento (padrão da fábrica)
- Nenhum hold estático de 12 frames ou mais (o `vf qa` acusa).
- Cutout/mygo: corte seco é o padrão; fade (0,25-0,3 s) só em mudança de tempo ou lugar; flash branco só logo depois do gancho. **No perfil `cartoon-3d`** vale a gramática medida do escopo `cartoon-3d` («Câmera 3D, transições…»: ≥ 75-80 % das transições suaves (whip, vapor→creme, oclusor, dissolve 4-8 f com a câmera andando), corte seco ≤ 20-25 %.
- O visual reage 0-3 frames **antes** da palavra.
- Plano médio nos shorts: 1,5-3 s. No longo: 3-6 s, até 8 s com movimento forte.
- Texto na tela: no máximo 5 palavras, por no mínimo 1 s, e dentro da safe zone.

## Gancho e consequência no quadro

Em cenários “e se”, confira o quadro inicial em tamanho de celular. Nos mapas, o país e o contexto da hipótese precisam aparecer cedo. Registre os quadros e tempos antes, durante e depois da virada. Troque o destaque junto com a fala que muda quem é afetado. No V1 minério, a virada passa do comprador à perda de receita no Brasil. Use contadores, setas e efeitos para tornar essa relação legível.

Quando o briefing pedir loop, alinhe câmera, destaques e texto do fim à abertura. Compare o primeiro e o último quadro, confira a primeira mudança visual no render e preserve a capa separada quando o briefing assim indicar. No V3 café, a aproximação revisada antecipou a primeira mudança forte para 0,17 s. Use o caso como prova do ajuste daquele render.

### Perfil `mapas-3d`

Checagens de prévia, faixa de botões, geometria, contador e capa: [escopo mapas-3d](escopos/mapas-3d.md) (lido via `vf perfil leitura etapa=animacao`).
