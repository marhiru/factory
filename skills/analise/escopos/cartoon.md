# Escopo `cartoon` da skill analise

> Carregado só quando se aplica: perfis `cartoon-3d` e `cartoon-2d`. O perfil ativo decide (`$VF perfil leitura etapa=<etapa>`); não leia escopos de outros perfis.

## Referência cartoon 2D/3D
Nos perfis `cartoon-*`, [Medir o look cartoon: 2D em 3D](#medir-o-look-cartoon-2d-em-3d) é o ponto de partida: meça desenho, atuação, câmera, luz, textura, contorno, grade e profundidade em toda referência. Registre resolução, FPS, máscara de legendas e método; use os relatórios corrigidos de movimento, não a hipótese inicial de câmera em bursts. Para reconstruir um filme desses, [Filmes animados e pintados](animado.md#filmes-animados-e-pintados).

## Estudar FX e transições (quadro a quadro)
As sheets por plano mostram composição, mas não os efeitos. Para FX, faça folhas densas nos momentos de ação (picos de `motion` em `frames.jsonl` ou palavras de impacto na transcrição):
```
ffmpeg -ss <início> -t <dur> -i ref/<slug>/source.mp4 -vf "fps=10,scale=240:-1,tile=8x4" -frames:v 1 ref/<slug>/fx_<momento>.jpg   # visão do trecho
$VF faixa ref/<slug>/source.mp4 --de <A> --ate <B>                                                                                    # todos os frames
```
10 fps pega holds de impacto e transições de zoom-through. Para dissolves e chicotes, use a faixa com **todos os frames** do trecho: os dissolves do estilo estudado duram 6-10 frames e a câmera continua andando através deles; estimativa a olho a 4-10 fps erra para menos (já erramos: "2-3 frames"). Anote cada FX com **momento do roteiro, por que funciona e a receita na fábrica** (receitas prontas em [Casar o que é desenhado](reverso.md#casar-o-que-é-desenhado)).

### Onde gravar o que se aprendeu
O estudo não fica numa nota solta: cada achado vira regra na skill da etapa (no `SKILL.md` dela, na seção certa), e o estudo do canal fica em `ref/<canal>/ESTUDO.md` do projeto com
só fontes, números, correções e o mapa de onde cada regra foi parar. Estudo que já virou base está na seção de evidências deste escopo.

| Achado | Vai para |
|---|---|
| fórmula de roteiro, ritmo de fala | `roteiro/templates/` |
| FX com receita, câmera, direção | `animacao/templates/glossario-fx.md`, `animacao/SKILL.md` |
| luz | `skills/animacao/escopos/cartoon.md#luz-de-cenário-fx-e-shaders` |
| posicionamento, identidade, câmera, luz/FX como critério de aceite | `skills/edicao/escopos/qa-visual.md#qa-visual-em-cinco-etapas--luz-e-fx` |
| legendas (tempo pelos pixels, tamanho pela tinta), títulos | `edicao/SKILL.md`, `edicao/templates/publicacao.md` |
| componente reconstruído no reverso (card, legenda, transição) | tipo de clipe no EDL / `src/components/`, citado em `animacao/SKILL.md` |
| operação do canal, originalidade | `canal/SKILL.md` |

## Medir o look cartoon: 2D em 3D

Derivado do estudo em [claude-animated-shorts](https://github.com/mromidev/claude-animated-shorts). Origem fixada em `skills/animacao/templates/remotion-three/ORIGEM.md`. Os números abaixo são alvos iniciais de um estilo estudado, não medições de todo vídeo cartoon.

### Protocolo de análise

Além de cortes/WPM, analise movimento, profundidade, texturas, personagens, luz, contorno e grade. Salve números, método, resolução/FPS, incerteza e frames usados em `ref/<slug>/reports/<tema>.md`. O relatório alimenta a style bible e os critérios por plano. Mascare legendas gravadas antes de medir cor/ink ou estimar movimento.

Uma folha por plano não mede câmera nem atuação. Extraia trechos densos e acompanhe fundo e personagem separadamente. Corrija o movimento da câmera antes de avaliar bob, passada, piscada e pé deslizando. Um pico de histograma pode ser flash, não corte. Movimento subpixel não pode ser tratado como ausência de movimento: o estudo inicial dizia “ease-out bursts/80% holds”; a análise posterior com ajuste subpixel corrigiu isso para glides simétricos e câmera quase sempre ativa. Prefira a medição corrigida.

| Dimensão | Ponto de partida medido / o que comparar |
|---|---|
| Formato/fala | vertical 30 fps, mediana ~60 s, 3,5–4,1 palavras/s; voz já no início |
| Movimento | glide ~23 frames, ~10 de ataque e 10 de saída; pico típico 14–16 px/frame a 720p, teto de trabalho ~25 |
| Câmera 3D (2 refs, 2,5 M e 35 M views) | glide 28 f a 14-20 px/f + whip 10-13 f a 48-54 px/f com corte no pico; mediana 4-5 px/f; ≤ 6 % parados: [Câmera 3D, transições e detalhamento (reverso de duas referências)](../../animacao/escopos/cartoon-3d.md#câmera-3d-transições-e-detalhamento-reverso-de-duas-referências), `scripts/camera.py` (eventos segmentados por vale/corte/IoU em `scripts/camera_eventos.py`, a4 caso 42; testes `camera_eventos_selftest.py` + `camera_selftest.py`; sinal = fluxo global, ator ≠ câmera só por `animacao/scripts/camera-vs-ator.py`) |
| Atuação (2 refs) | rosto em poses (~1 troca/3 f nas reações, hold ≤ 8 f), blink de cobertura 2 f, pop 1-2 f, mola 1,0→1,25 em ~8 f, cascata 3-6 f, caminhada de pânico 12 f: [Atuação dos personagens: gesto, fluidez e expressão (reverso de duas referências)](../../animacao/escopos/cartoon.md#atuação-dos-personagens-gesto-fluidez-e-expressão-reverso-de-duas-referências) |
| Holds/impactos | push ~0,14%/frame na mediana quieta; kick alterna sinal e acaba em 6–8 frames; sem float de câmera de mão |
| Desenho | cabeça não circular, adulto ~3,5 cabeças, contorno ameixa próprio, membros simples |
| Atuação | a cada frame durante ação; bob 3–7%, lean 1–7°, passo 9–12 frames, pé apoiado estável |
| Piscada | quatro frames, intervalo 0,5–2,3 s, cobre expressão |
| Ink do mundo | ~3 px a 1080 de largura, silhueta/depth/normal; não horizonte nem contorno duplo do card |
| Cor dia | luma mediana ~0,57, p5 sem ink ~0,23, chroma C* p90 iluminado ~55; manter pretos coloridos fora da tinta |
| Golden | horizonte pêssego, sombra violeta-azul, contraluz; não monocromia laranja |
| Profundidade | DOF em CU/MS/inserts em ~1/3 do tempo, 10–16 px a 1080, abertos nítidos, fog cor do horizonte |
| Textura | juntas, volumes e pinceladas visíveis em escala útil, sem ruído cobrindo o material |

Fórmula narrativa e som: gancho paradoxal, contexto breve, escalada, mistério, mecanismo com analogia e payoff irônico; música e SFX sob a voz. Legenda observada na referência não implica legenda obrigatória no projeto.

Compare cortes equivalentes (dia/golden, CU/aberto) e normalize resolução/recorte antes de concluir. Separe diferenças de albedo, luz e pós: uma curva global não conserta sombra sem cor ou card emissivo. Para convergir, siga `skills/edicao/escopos/cartoon.md#revisão-visual-e-entrega-cartoon`. Frames e vídeos de referência são material de estudo local, nunca entrega nem ingrediente do vídeo.

## Evidências: canal de shorts "história absurda → mecanismo"

Registro das medições que sustentam as regras da fábrica. **As regras moram nas skills de etapa** (mapa no
fim); este arquivo guarda só fontes, números e correções, para reestudar ou contestar uma regra com dados.
Serve pela **gramática**: nunca copie roteiro, personagens, marca, voz, cenários ou planos.

### Vídeos estudados

| Id | Título | Views (na coleta) | Coleta | Método |
|---|---|---|---|---|
| A | The Ancient Jar That Warned an Empire (`VS1Z_Q-Klt8`) | 35,0M | 16 e 17/11/2026 | `vf analyze` + `pontos` + folhas densas |
| B | Why Perfect Railroads Don't Work (`7xS87iActkU`) | 29,9M | 16 e 17/11/2026 | idem |
| C | The Job Nobody Wants in Japan (`0m6G8pDtzNs`) | 18,6M | 17/11/2026 | idem |
| D | short "árvore na estrada" (o de mais FX) | 6,5M | 16/11/2026 | `vf analyze` + folhas densas (id não registrado) |
| — | títulos e views de 152 shorts do canal | — | 16/11/2026 | lista pública |

### Números (medição de 17/11/2026; a de 16/11 entre parênteses quando diferente)

| | A | B | C | D |
|---|---|---|---|---|
| Duração | 64,8 s | 65,2 s | 60,5 s | 59,4 s |
| Palavras / WPM | 235 / 218 | 213 / 197 | 224 / 223 | — / 220 |
| Fala ocupa / maior pausa | 95 % / 0,24 s | 99 % / 0,07 s | 94 % / 0,42 s | 96 % / 0,22 s |
| Fala começa em | 0,02 s | 0,07 s | 0,03 s | 0,04 s |
| Fim do gancho | 5,0 s | ~3,4 s | 4,2 s | — |
| Planos detectados | 20 (18) | 13 (14) | 27 | 20 |
| Cortes/min · mediana | 17,6 · 2,8 s | 11,0 · 3,7 s | 25,8 · 2,0 s | 19 · 2,7 s |
| Transições suaves | 15 de 19 | 12 de 12 | 20 de 26 | — |
| Dissolve mediano | 7 f (0,23 s) | 9,5 f (0,32 s) | 7 f (0,23 s) | — |
| Frames parados · vida mediana | 0,05 % · 0,120 | 0,05 % · 0,149 | 0,06 % · 0,137 | 0 % · 0,125 |
| Luma (média · mín-máx por plano) | 0,43 · 0,30-0,61 | 0,44 · 0,26-0,68 | 0,51 · 0,27-0,70 | 0,43 |
| Arco de temperatura (Q quente, F frio) | `·Qqq··QQQQQFffFFFqQQ` | `QFq·QqQffQQqq` | `··FQF···Fff·fFFQqQFqFFFF·FF` | — |
| Faixa da legenda (altura) | 0,70-0,72 | 0,69-0,72 | 0,70-0,72 | — |

Nosso short cutout de referência, na mesma régua: vida mediana ~0,035 (4x menos movimento).

### Correções feitas em 17/11/2026 (o que o estudo de 16/11 dizia e estava errado)

| Antes | Medido | Onde foi corrigido |
|---|---|---|
| dissolves de 2-3 frames (estimativa visual) | 6-10 frames (0,2-0,3 s), conferido quadro a quadro em C 7,8 s | glossário, `animacao` SKILL, QA etapa 5 |
| 4 / 11 / 13 dissolves por vídeo | 15 de 19, 12 de 12, 20 de 26 transições suaves (`pontos.json`) | este registro |
| legenda a ~62 % da altura | 0,69-0,72 nos três vídeos | `edicao` SKILL (legendas), QA etapa 3 |
| a 2ª frase sempre abre com "Veja," | A e B: sim (3-7 s); C: "Veja" só abre o mecanismo (82 %) | `roteiro/templates/short-historia-mecanismo.md` |
| beat de pergunta antes do payoff | presente em D; A, B e C vão direto | idem (beat opcional) |
| golden hour é a luz padrão | a temperatura muda por ato; golden é um dos climas | glossário (seção 4), `mundo-3d-blender.md` |
| luma ~0,43 em todas as cenas | média 0,43-0,51; por plano 0,26-0,70; noite ≥ 0,26 | `mundo-3d-blender.md`, QA etapa 6 |
| A tinha 18 planos, B 14 | 20 e 13: o detector junta enquadramentos costurados por movimento | este registro (planos ≠ enquadramentos) |

### Mapa: onde cada parte do estudo virou regra

| Tema | Skill / arquivo |
|---|---|
| Fórmula do roteiro, ritmo de fala, variações A/B/C, visual por beat | `roteiro/templates/short-historia-mecanismo.md` |
| Catálogo de FX com receitas (D + A/B/C) e vocabulário | `animacao/templates/glossario-fx.md` (seção 7) |
| Luz: arco de temperatura, ênfase quente, gobo, poça, contraluz, noite legível | `skills/animacao/escopos/cartoon.md#luz-de-cenário-fx-e-shaders` |
| Câmera: junções, dissolve andando, chicote, porta, cortina de FX, rack focus | `animacao/SKILL.md` + QA etapa 5 |
| Direção: câmera nunca para, pose-to-pose com hold, uma ideia por plano | `animacao/SKILL.md` (direção de animação) |
| Como o mundo é feito (cards 2D em PBR, luz de cinema, fratura, ferramenta) | `animacao/templates/mundo-3d-blender.md` |
| Posicionamento, identidade, cenário persistente, faixa da legenda | `skills/edicao/escopos/qa-visual.md#qa-visual-em-cinco-etapas--luz-e-fx` (3, 3b) |
| Legendas e títulos | `edicao/SKILL.md` (legendas) e `edicao/templates/publicacao.md` |
| Operação do canal, voz como marca, pivô de formato, risco de cópia | `canal/SKILL.md` |
| Método de medição (`pontos.json`, faixas, quadro a quadro) | `analise/SKILL.md` |
