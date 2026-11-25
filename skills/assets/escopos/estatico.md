# Escopo `estatico` da skill assets

> Carregado só quando se aplica: perfil `estatico` (yt-long com imagens). O perfil ativo decide (`$VF perfil leitura etapa=<etapa>`); não leia escopos de outros perfis.

## Imagens do Google Flow (motor `estatico`, e qualquer projeto que precise de ilustração)
`FL=${CLAUDE_PLUGIN_ROOT}/skills/assets/scripts/flow-lotes.mjs` · instalação/login do MCP: `templates/mcp-google-flow.md`
1. **Style bible do tema** (`templates/style-bible-tema.md`) → `assets/flow/estilo.json` (`sufixo`, `negativos`, `cenarios`, `referencias`). Prompts: `templates/prompt-nano-banana.md`.
2. **Lote de estilo:** 1 prompt do cenário principal, sem referências. Escolha 3-6 imagens que definem o look → `assets/ref/estilo-NN.jpg` → `estilo.json > referencias`.
3. `bun $FL plan` → `assets/flow/lotes.json`. **1 lote = 1 prompt = 1 cenário = 24 imagens**, com até 8 planos (divididos por igual) e o resto como reserva.
4. Loop: `bun $FL proximo` → chamar `flow_generate_image` do MCP com os `args` exatos (`count` é sempre o máximo) → `bun $FL registrar <lote> <output_dir>` → `$VF sheet assets/flow/<lote>`. Repita até `fim`. Com `cota_esgotada` (código 3), marque `etapas.assets: aguardando_cota` e pare.
5. **Curadoria** (olhe as folhas, não pule): para cada plano, a imagem que melhor mostra o `visual` do beat. Rejeite texto, mãos/rostos deformados, anacronismo e estilo fora da bíblia. Imagem nenhuma serve para dois planos a menos de 2 min de distância. Grave `assets/flow/curadoria.json` (`{"b3-2": "assets/flow/<lote>/<arquivo>", "_rejeitadas": {...}}`). Se faltar plano bom, ele vai para um lote novo com o prompt ajustado.
6. `bun ${CLAUDE_PLUGIN_ROOT}/skills/assets/scripts/curadoria.mjs aplicar` → `public/img/planos/<plano>.jpg` (upscale automático abaixo de 2150 px) + manifest. `curadoria.mjs faltando` precisa sair 0.
7. Marque `lotes_flow` e `curadoria` como `feito`.
