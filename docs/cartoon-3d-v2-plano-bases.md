# Plano: cartoon-3d v2 do zero + perfil novo baseado no `animate`

Status: rascunho de 27/11/2026. Complementa `docs/cartoon-3d-v2-requisitos.md` (R1 recomendador, R2 Semantic ID, exigências do vídeo 1).
Os 4 repositórios são MIT (licenças conferidas no `LICENSE` de cada um). Foram lidos README e SKILL.md de todos e, no repositório 2, também `lessons-summary.md` e `bible/characters.md`. **Não li o código-fonte** (engines, `toon.ts`, `human.js`) nem executei nada deles; o que está abaixo sobre código vem das descrições.

## O que cada base oferece e o que levamos

| # | Repositório | O que é | Levamos | Deixamos |
|---|---|---|---|---|
| 1 | `artemnovitckii/claude-animation-skills` | 11 skills. As duas que importam: `zach-d-films` (cartoon 3D em three.js, pessoas procedurais com 17 juntas, `ikArm`, slow-motion, ripple) e `stick-figure` (canvas, whip, SFX/música sintetizados, **warp de timing**: troca de voz sem refazer os planos). Kit comum: `words.py` (tempos por palavra, Parakeet local), voz Kokoro local sem chave. | Pipeline de voz local grátis + alinhamento por palavra; warp de timing; `ikArm`; ideia de `update(t)` puro; "plano a cada 2-4 s cortando em batida de legenda". | As 9 skills de gráfico rápido (graph, map-route...), fora do escopo. Legenda queimada no vídeo (nosso caso decide por vídeo). |
| 2 | `fahniazz/claude-shorts-skills` | `cartoon-3d-short` (mesma linhagem da skill que já tínhamos) + `captions` (legenda em clipe separado, fora da zona de UI do Shorts), `minecraft-*`. Pasta `bible/` (personagem, câmera, ambiente), `presets/` (atuação, câmera, expressões), `gold/` (aprendizado por desempenho), `references/lessons-summary.md` (falhas silenciosas). | **`rig.ts`: molas amortecidas por parte, antecipação, pés plantados por IK, camada de vida (peso, respiração, piscada), mãos em molas de mundo, olhos 3 quadros antes** (é exatamente o "esqueleto 3D, desenho 2D por quadro" do vídeo 1). Presets de atuação/câmera. Aprendizado `gold/`: só vira regra com prova de desempenho. Lições de dependência/render. | Os templates `rail/bridge/palace/court/diorama` e o look "painted" (é o vício do perfil atual). O look PBR/diorama só como opção futura. |
| 3 | `kaomei/stickman-video-director` | Uma skill grande (`directing-stickman-videos`, ~20 KB + dezenas de referências): 16 estilos A (motor de vídeo por IA) e B (motor de código), **portões de aceitação** por estilo, contratos de áudio/legenda, kit de miniatura/publicação. | Os **portões** (aceite por saída real, nunca por promessa), contrato de som por história, dual-format 16:9 e 9:16 nativos, kit de miniatura/publicação. | Modo A (gera vídeo por IA), fora da nossa regra de render local. Os 16 estilos. Muita coisa em chinês/específica de estilo. |
| N | `cth9191/animate` (**perfil novo**) | Skill procedural em **canvas único** (`index.html`), determinística quadro a quadro, 7 estilos plugáveis (papel recortado, hachura, riso, caderno, math, pixel, isométrico) + estilo novo a partir de referências. Gramática de história (8 formatos, "um processo verdadeiro", pausa antes do clímax, fim = começo mudado), **3 checagens humanas baratas antes de animar** (história, look, storyboard), `review.mjs` com checagens medidas (corte na batida, texto cortado, loudness, âncora do herói), todos os formatos de uma peça (9:16, 1:1, 4:5, 16:9), batida de música do usuário. | Tudo: vira o perfil `procedural` (nome proposto). | Nada relevante. Limite: sem 3D (o estilo WebGL está "coming"). |

## Arquitetura proposta

**Perfil `cartoon-3d` v2 (reescrito, pasta nova `skills/cartoon3d-v2/`; o atual fica intacto até o v2 passar nos portões):**
1. **Personagem = esqueleto 3D + desenho 2D por quadro.** Esqueleto (quadril, peito, cabeça, joelhos, cotovelos, mãos, pés) com IK e pés plantados; corpo, membros, roupa, rosto e chapéu redesenhados em 2D (`Pen`) a cada quadro a partir da pose. Sem pernas/pés 3D (decisão de 27/11). Base: `rig.ts` do repositório 2 + `ikArm` do repositório 1.
2. **Rosto branco com cell shading que segue a luz da cena; roupa "enrolada" num volume invisível** (listras e botões deslizam e comprimem na borda); chapéu/cabelo redesenhados por inclinação; objeto na mão é 3D real.
3. **Mundo 3D construído por código**, peças móveis, texturas, sol real e sombras, passagem de tempo, personagem sob o mesmo sol.
4. **Câmera** guiada pela fala (zoom suave no objeto citado e volta), lenta, sem saltos; ângulos criativos. **Os alvos numéricos de câmera atuais (A/B) saem**: re-medir só se algum vídeo de referência nosso for escolhido.
5. **Som:** efeitos em gravação real no quadro do evento (decisão de origem/licença pendente); música sob a voz com ducking.
6. **Processo:** roteiro cena a cena (câmera, ângulo, ação por personagem, o que acontece em cada linha de voz) → 3 checagens humanas (história, look, storyboard) → build → `review` medido → portão final.
7. **Camada R1/R2** em todo vídeo: checklist de coerência título, descrição, fala (ASR) e imagem; um tema por vídeo; consistência de série; registro por vídeo para medir com `vf analytics`.

**Perfil novo `procedural` (baseado em `animate`):** importar a skill como `skills/procedural/` mantendo estilos, kit, grammar, tools e checagens; ligar à fábrica (`perfis.yaml`, `factory.yaml`, travas `review` e `vf-qa-estrito`), à voz local (Kokoro/Parakeet ou chatterbox) e à camada R1/R2. Para animação explicativa em 2D (história de X, como funciona Y), complementar ao cartoon-3d.

## Fases

0. **Decisões abertas** (abaixo) e `ORIGEM.md` com atribuição MIT dos 4 repositórios.
1. **Perfil `procedural`**: mais rápido (a skill já roda sozinha). Importar, rodar a demo `history-of-ai` de ponta a ponta e as checagens, registrar em `perfis.yaml`. Critério: um short de 20-30 s sai com `review` passando.
2. **Personagem v2 (a parte difícil)**: esqueleto + `Pen` por quadro + IK + rig de molas; face branca com shading dirigido pela luz; troca de expressão em vários quadros. Critério: folha de poses (andar, parar, sentar, ajoelhar, pegar objeto, susto) sem escorregar e sem pop de vista, aprovada por você em stills **e** em clipe curto.
3. **Mundo e luz**: kit de peças procedurais móveis, sol/sombra/hora do dia, personagem sob a mesma luz.
4. **Câmera por fala + som** (efeito real, música com ducking).
5. **Short de verificação** com narração (R1: ASR) e metadados coerentes (R1/R2); publicar como rascunho e medir.
6. Só então aposentar o `cartoon-3d` antigo.

## Riscos e o que não sabemos
- Nenhuma das bases implementa **exatamente** o personagem do vídeo 1; a Fase 2 é desenvolvimento nosso, com bom ponto de partida (`rig.ts`) mas sem garantia de qualidade. Mostrar clipe curto cedo.
- O repositório 2 foi "testado em Windows"; macOS não confirmado pelo autor (issue #5). Já vimos falhas de Chrome headless neste Mac.
- Mantenedores de terceiros: as skills podem mudar; fixar o commit importado.
- R1/R2 não têm teste direto; só medição indireta.

## Decisões abertas
1. **Nome do perfil novo:** `procedural` (proposto) ou outro.
2. **SFX:** gravações reais (como o vídeo 1; precisa de fonte livre/licença) ou sintetizados (como as bases 1 e N).
3. **Narração padrão:** sim (ASR entra no sinal do YouTube) com Kokoro local grátis ou chatterbox, ou mudo só em teste.
4. **Ordem:** Fase 1 antes da 2 (recomendado: ganho rápido e valida o fluxo) ou Fase 2 primeiro.
