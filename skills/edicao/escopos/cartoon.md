# Escopo `cartoon` da skill edicao

> Carregado só quando se aplica: perfis `cartoon-3d` e `cartoon-2d`. O perfil ativo decide (`$VF perfil leitura etapa=<etapa>`); não leia escopos de outros perfis.

## Revisão cartoon 2D/3D
Nos perfis `cartoon-*`, [Revisão visual e entrega cartoon](#revisão-visual-e-entrega-cartoon) vale para todo perfil cartoon: comparação de look, integração de sandboxes, legibilidade, temporários, escala do pós e QA de clipes 3D. Helpers MIT em `templates/cartoon/`: stills Remotion com Bun e folha lado a lado em Python.

## Revisão visual e entrega cartoon

Aplica ao desenho 2D e aos cards no mundo 3D. Leia depois dos relatórios de referência e antes de aceitar animação ou render final.

### Comparação e iteração

1. Escolha frames de gancho, dia/golden, close, aberto, maior movimento e payoff. Faça 1–3 comparações por rodada na mesma escala. `templates/cartoon/cartoon-stills.mjs` gera stills com bundle único; `sbs_sheet.py` precisa de Pillow e monta a folha lado a lado.
2. Avalie cor dia/golden, luz, ink, textura, personagem, profundidade e composição; dê nota por área e correção com frame e arquivo responsável. Compare com o relatório medido, não só com adjetivos. Após integrar, rode tsgo/tsrs e volte aos mesmos frames.
3. Quando houver trabalho paralelo autorizado, use sandboxes por câmera (`story.ts`), mundo (`world.ts`, `lights.ts`, `shade.ts`, `grade.ts`), material (`paint.ts`, `build.ts`), elenco (`toon.ts`, `cast.ts`, `cardshade.ts`) e pós (`ink.ts`, `Bridge.tsx`, `lensblur.ts`). Um dono por arquivo; preserve snapshot antes de integrar; sincronize todas as cópias da base após o merge. Contratos alterados (`NOINK`, `LIGHTS`, `dofAt`, etc.) precisam chegar a todos os leitores.
4. Uma revisão independente pode usar agente disponível/autorizado, sem exigir modelo ou nível específico. Se não houver delegação, faça uma rodada separada olhando os artefatos e critérios. Não importe a obrigação histórica de “Opus max”.

### Câmera medida

Rode `python3 -I skills/analise/scripts/camera.py out/video.mp4 --confere` no render final (código 0 obrigatório) e confira visualmente, em `vf faixa`, cada whip (borrão direcional, corte no pico, mesma direção dos dois lados) e cada transição vapor→creme. Alvos e receitas: `skills/animacao/escopos/cartoon-3d.md#câmera-3d-transições-e-detalhamento-reverso-de-duas-referências`.

### Armadilhas de legibilidade

- Balanço: duas cordas, banco largo, criança entre elas e estrutura fora do arco; uma corda escondida pode sugerir enforcamento.
- Prop a menos de ~2 m da lente pode virar bloco cortado. Reconfira depois de cada mudança de câmera; bush de foreground precisa parecer arbusto, não bola verde.
- Bandeiras, uniformes e objetos precisam ser compatíveis com época/lugar; cores/símbolos podem comunicar outro país sem intenção.
- Placa pintada sob sol lateral pode ficar cinza/azul ilegível: material unlit apenas na face da placa, preservando a luz normal do elenco.
- Rim dourado externo deslocado vira moldura de chapéu; faça rim interno. Grades de varanda atravessando torsos pedem altura de câmera/layout diferente; ~2,5 m funcionou no exemplo.
- Pés no chão, sombra de contato, escala e oclusão coerentes. Piscada, passada e reação precisam ser conferidas em sequência, não só em still.
- Holds sem movimento parecem freeze; preserve atuação/câmera motivada, sem esconder o aviso com ruído ou grão.

### Look e som medidos (travas `look-medido` e `som-medido`)

**Look (cor e brilho).** Diagnóstico medido no a4 contra as refs A/B: meio-tom claro e achatado (luma p50 0,58-0,61 × 0,38-0,43), pouca separação realce/meio-tom (p95/p50 1,5-1,6 × 1,9-2,1), sem vinheta; a **saturação do a4 já era maior que a das refs**, então "mais saturação" não é o conserto. Escolha um look por vídeo (`looks.ts`: `ouro-glow`, `pop-vivo`, `noite-azul`; `padrao` = comportamento antigo) passando `--props='{"look":"ouro-glow"}'` no render (e `bloomX` para regular o brilho: `1,5` = 50 % mais). Confira na prévia integral: `python3 -I skills/edicao/scripts/look-check.py <previa.mp4>` precisa sair 0 (**luma p50 entre 0,30 e 0,50 e p95/p50 ≥ 1,65**; a vinheta ≤ 0,93 é só aviso porque mistura grade e conteúdo). As duas refs passam e o a4 reprova. Os looks foram ajustados em stills da ponte (n=1 conjunto de cenas): olhe o resultado nos seus planos, o número não substitui o olho.

**Som.** Medido no mix final: as refs têm 0,042 da energia acima de 6 kHz e 0,107-0,161 abaixo de 150 Hz; o a4 tinha 0,014 e 0,062-0,096 (SFX e música sem ar nem corpo; a voz sozinha respondia pelo agudo). Depois dos stems (voz, música, SFX **no ganho de mix**): `python3 -I skills/assets/scripts/som-acabamento.py --voz ... --musica ... --sfx ... --saida mix.wav` (modo auto: adiciona só o que falta até a meta, sem tocar na voz) e confira `python3 -I skills/assets/scripts/som-espectro.py out/final.mp4` com código 0 (**brilho ≥ 0,030, peso ≥ 0,085**). Medida é equilíbrio espectral do mix inteiro, não qualidade de construção do efeito (camadas, cauda: `assets/templates/sfx-musica.md`), e **eu não consegui ouvir**: ouça sibilância e fadiga antes de aprovar.

### Operação e export

Use `REMOTION_BROWSER` para Chrome e `REMOTION_TMP` para um diretório do projeto com espaço. O helper define TMPDIR/TEMP/TMP; cada bundle copia `public/`, então mantenha só assets usados. Limpe apenas temporários pertencentes ao projeto, com renders parados e observando autorização para exclusões; não varra a pasta temporária compartilhada.

No JS, use barras `/` ou escape `\\`: `\r` num caminho vira retorno de carro. Restrinja o tsconfig à fonte; arquivos TS de rascunho dentro de diretórios incluídos podem quebrar a checagem. Stills reduzidos não provam equivalência do post em 2K: confira escala dos parâmetros em pixels e o DPR do R3F.

Render de prévia pode usar 1080 ou escala menor; final vertical 2K opcional com `--scale 1.3333` (1440×2560). Tempos de render dependem da cena; não prometa os ~4 fps medidos no exemplo. O renderer pode escrever trilha silenciosa: ao muxar áudio externo, selecione explicitamente vídeo 0 e áudio 1 (o `vf export --audio` faz a integração da fábrica).

Gere o plano de transições a partir dos tempos atuais, em **frames inteiros** para `vf qa --plan`: `shots` tem `a/b`, `flash` é `[início,fim]`, `xfade`/`planned` são listas de intervalos. O helper `scripts/cartoon-plan.mjs` importa as constantes atuais de `story.ts` com Bun; o formato em frames também é aceito pelo QA da fábrica. Exceções cobrem só transições planejadas; não mascare defeitos reais. Use `vf qa` estrito, sua folha densa e escuta do mix. O `edl-check` sozinho não comprova animação interna dos clipes 3D.

### Revisão de construção e composição

Além de look, aplique o [QA visual em cinco etapas](qa-visual.md#qa-visual-em-cinco-etapas--luz-e-fx) para validar modelo,
contato/atuação, suporte e oclusão dos props, detalhes funcionais e margens de câmera.
Uma folha de stills confirma aparência; use clipes para contato, continuidade e extremos.
