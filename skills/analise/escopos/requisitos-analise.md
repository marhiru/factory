# Requisitos de análise e de controle de qualidade — extração obrigatória de detalhe em vídeos de referência

Este escopo é **obrigatório em toda análise de referência**, nos modos estudar e reverter. Ele complementa as regras quadro a quadro de `SKILL.md`: o `vf analyze` fornece a medida; aqui está o que o analista é obrigado a extrair antes de escrever `ref/<slug>/notas.md`. A tabela completa (1–44) está neste arquivo; não há outra fonte.

Regra de ouro: **"bem feito" não é descrição aceitável.** Todo requisito vira número, arquivo aberto ou receita com termo concreto. Se não foi medido nem visto numa imagem, escreva `não medido` — não invente. Se o vídeo não tem o item, escreva `ausente` e o impacto.

## Referência de nível: `ref/pl-yro2mey4/` — padrão de TODOS os aspectos (decisão do usuário, 2026-11-26)

`PL-Yro2meY4` (https://www.youtube.com/shorts/PL-Yro2meY4): 39,1 s, 1080x1920, 30 fps, cartoon 2D com câmera lenta e contínua.

- **Padroniza tudo:** gancho, ritmo, legenda, luz, assets, camada explicativa **e também** câmera/movimento, animação da personagem, animação de cenário, correspondência da personagem e feedback sensorial (requisitos 38–44).
- **Conflito medido com o `cartoon-3d`:** `camera.py --confere` na referência reprova 3 de 8 alvos atuais do perfil — mediana 2,5 px/q (alvo 3,5–6), parados 6,6 % (alvo ≤ 6 %), 0 whips (alvo ≥ 1 por 15 s); glides passam (29 f, pico 12,2, simetria 0,45). Até a reconciliação (plano mestre, item 2.0), a trava `camera-medida` continua com os limites atuais; nenhum limite é afrouxado sem teste contra os casos do `a4`.
- Os números são de outro canal: entram como **hipótese** até a métrica do próprio canal confirmar; não copiar identidade (personagens, roteiro, marca, voz).

## Como preencher

Para cada requisito, registre em `ref/<slug>/notas.md`: `requisito → evidência (arquivo/frame/número) → regra para a produção → onde a regra mora (skill/perfil)`.

## Tabela 1–44 (valores medidos na referência)

| # | Requisito | Valor na referência | Evidência | Regra para a produção |
|---|---|---|---|---|
| **A** | **Gancho e estrutura** | | | |
| 1 | Gancho em frase absurda e concreta | termina em 3,56 s ("If you fall asleep holding two steel balls…") | `analysis.json > pace.hook_end`, `words.json` | `roteiro`: gancho com imagem física até ~3,5 s |
| 2 | Objeto inusitado visível no quadro 0 | duas bolas de aço na mão | keyframe do plano 1 | beat 0 com prop na mão, não só fala |
| 3 | Promessa → mecanismo → devolução | planos 1 / 2–4 / 10 | `shots.json` + transcrição | `roteiro`: três movimentos marcados nos beats |
| 4 | Sinal verbal antes da virada | "Now, here's the weird part" (plano 3) | `words.json` | beat de virada com frase-sinal |
| 5 | Desfecho transforma a imagem do gancho | "…holding the idea instead of the balls" | plano 10 | objeto do beat 0 volta transformado no último beat |
| **B** | **Ritmo e edição** | | | |
| 6 | Cortes/min e plano mediano | 13,8/min; mediana 3,22 s; média 3,91 s | `analysis.json > pace` | faixa do perfil de explicação |
| 7 | Plano mínimo | 1,70 s | `shots.json` | evitar microplano que impede leitura |
| 8 | Plano longo após a virada | 8,3 s no plano 4 | `shots.json` | plano longo depois da virada, não na abertura |
| 9 | Secos × dissolves | 9 cortes: 3 secos, 6 dissolves | `cortes.json` | transição planejada no plano, não aleatória |
| 10 | Duração do dissolve | mediana 7 quadros (0,233 s) | `cortes.json` | limite de crossfade no perfil |
| 11 | Quadros parados | 0,26 % | `pontos.json` | vida ≤ 1 % em explicativo animado |
| 12 | Movimento médio × vida interna | motion médio 0,021 | `frames.jsonl` | separar câmera de vida do quadro no QA (`fluidez.py` v2) |
| **C** | **Narração e legenda** | | | |
| 13 | WPM e fração de fala | 223 WPM; fala em 96 % | `pace.wpm`, `pace.speech_ratio` | `wpm_alvo` do perfil |
| 14 | Maior pausa | 0,34 s (total 0,62 s) | `pace.longest_pause` | teto de pausa |
| 15 | Faixa vertical da legenda | 0,69–0,72 da altura | `legendas.json > faixa` | mesma faixa já adotada no `a4` |
| 16 | Palavras por grupo e trocas/min | 3,4 palavras; 182,8 trocas/min | `legendas.json` | alvo no gerador ASS |
| 17 | Lead da legenda sobre a voz | +0,455 s (14 quadros) | `legendas.json > lead_mediano_s` | lead positivo conferido no alinhamento |
| 18 | Densidade de grupos | 120 grupos em 39 s | `legendas.json > grupos` | contar grupos, não só "tem legenda" |
| **D** | **Câmera, luz e composição** | | | |
| 19 | Arco de luz por beat | `qqq·QFQ·qq` | `pontos.json` | arco de luz planejado por beat |
| 20 | Faixa de luma | 0,149–0,46; média 0,25; croma 0,16 | `pontos.json`, `frames.jsonl` | faixa de luma no `qa-visual` |
| 21 | Fonte de luz diegética visível | lâmpada no topo (keyframes 1, 2, 5, 10) | keyframes | cena interna com fonte justificada |
| 22 | Cone de luz e atmosfera | cone e poeira em 5,0 s | quadro 5,0 s | FX de atmosfera em cena de laboratório |
| 23 | Sombra projetada | cadeira e personagem com sombra | keyframes 1–2 | checar contato de sombra |
| 24 | Linhas que guiam ao objeto | piso circular concêntrico | keyframes 1–4 | composição convergente ao objeto do beat |
| 25 | Cenário muda com a informação | laboratório Edison em 21,5 s | quadro 21,5 s | virada de cenário acompanha virada de informação |
| **E** | **Assets (gap principal)** | | | |
| 26 | Cabelo estruturado | copa, mechas, laterais, linhas internas | quadro 37,5 s | `assets`: copa/mecha/raiz/brilho, folha por personagem |
| 27 | Penteado por personagem | rapaz: mecha curta; Edison: grisalho repartido | 5 s e 21,5 s | `elenco-lock` cobre cabelo por personagem |
| 28 | Roupa construída | camisa com dobra; colete com lapela no Edison | 5 s, 21,5 s, 37,5 s | `style-bible`: peça, dobra, costura, cor por personagem |
| 29 | Adereço de mão funcional | bolas de aço, pratos, cartaz "MAGNET CAR!" | planos 1, 2, 10 | beat com ação de mão exige prop nomeado |
| 30 | Prop com textura e texto legível | pratos com anéis; cartaz com espiral e texto | 5 s, 37,5 s | legibilidade no celular |
| 31 | Expressão por beat | sobrancelha, olhos fechados, olhar arregalado | quadros 1, 2, 5, 9 | folha de expressões por beat |
| 32 | Boca com fala e emoção | "o" na dúvida, sorriso com dentes no fim | 5 s × 37,5 s | boca sincronizada com `words.json` |
| 33 | Mão–objeto com braço articulado | mãos segurando os objetos | planos 1–4 | contato mão–objeto conferido |
| **F** | **Diagramas e camada explicativa** | | | |
| 34 | Diagrama integrado ao personagem | cérebro em bolha azul sobre o corpo, com seta | keyframe 4 | explicação dentro da cena |
| 35 | Eixo com rótulos legíveis | AWAKE / LIGHT SLEEP / DEEP SLEEP | 25,5 s | infográfico legível no celular |
| 36 | Gráfico muda com o dado | onda verde muda de frequência | 25,5 s | elemento muda de forma, não só pisca |
| 37 | Camada de ícones de ideia | "???", peixe, xícara, bota, caminhão, ímã | 25,5 s, keyframe 7 | biblioteca de ícones ligada ao conceito |
| **G** | **Movimento, câmera e atuação** | | | |
| 38 | Fluidez de articulação | energia do ator mediana 0,72 px/q; acel p95 0,72; câmera parada 25 % | `fluidez.json` (v2) | comparar só com referência do MESMO perfil; abrir cada pop na folha |
| 39 | Gesto com alvo | `não medido` automaticamente | folha densa nos beats de apontar/segurar/soltar | mão e olhar apontam para o alvo do beat; checagem `gesto-com-alvo` (a criar) |
| 40 | Coerência de objeto em cena | prop presente, inteiro, em contato | `trilha-analise.mjs` (SALTO, SURGE, SOME, VIRA_SECO), `contatos-check.mjs` | checagem `coerencia-beats` (a criar) |
| 41 | Câmera e movimento de câmera | câmera parada 25,3 % (fluidez v2); mediana 2,5 px/q; glide 29 f, pico 12,2; 0 whips (`camera.py`) | `fluidez.json > camera`, `camera.py --confere` | gramática de câmera lenta e contínua; reconciliar com `camera-medida` (plano 2.0) |
| 42 | Animação de cenário | `não medido` — extrair: o que se move no cenário sem a personagem (luz, poeira, objetos), em que planos | folha densa + `fluidez.json` com a personagem fora do quadro | todo plano tem vida de cenário nomeada, não só fundo estático |
| 43 | Correspondência da personagem | `não medido` — extrair: olhar e corpo respondem a fala, objeto e outra personagem, com atraso em quadros | `words.json` × folha densa nos beats de fala e ação | reação da personagem ancorada no evento, com atraso medido |
| 44 | Feedback sensorial da personagem | `não medido` — extrair: reação física a estímulo (luz, som, toque, impacto, sono): piscar, encolher, tremor, squash | folha densa nos estímulos + pops do `fluidez.json` | todo estímulo do beat tem reação visível da personagem |

### Como medir 38 (`fluidez.py` v2)

```
python3 -I skills/analise/scripts/fluidez.py ref/<slug>/source.mp4 -o ref/<slug>/fluidez.json \
  --cortes ref/<slug>/cortes.json --legendas ref/<slug>/legendas.json
```

Separa câmera (afim global por RANSAC) de movimento próprio (resíduo), exclui a faixa de legenda e ±3 quadros de cada corte e de cada transição não listada. Leia `pops_quadros` como **candidatos**: na conferência de 2026-11-26 os maiores pops vieram de luz piscando e de FX voando, não de articulação. Não existe ainda limite aprovado; o número só vale comparado com outra medida do mesmo perfil.

Medida de 2026-11-26, v2 (para histórico; não é alvo):

| Vídeo | Câmera parada | Energia do ator (mediana) | Acel p95 | Pops/min |
|---|---:|---:|---:|---:|
| Referência `PL-Yro2meY4` | 25,3 % | 0,72 | 0,72 | 34,7 |
| `a4` p1 r9 (sem legenda) | 18,7 % | 1,51 | 1,37 | 71,0 |
| `a4` p2 r14 (legenda excluída) | 14,6 % | 1,39 | 1,01 | 52,1 |

Leitura: o `a4` tem cerca de 2x mais movimento próprio e a aceleração acompanha essa proporção. A conclusão anterior ("picos ~6x maiores") vinha de faixas fixas de tela que pegavam cenário e legenda e de saltos de corte; foi descartada.

## Obrigações por grupo

- **Engenharia reversa dos JSONs (transversal):** leia e interprete `probe.json`, `shots.json`, `frames.jsonl`, `cortes.json`, `pontos.json`, `legendas.json`, `words.json`, `analysis.json` e `fluidez.json`. Cada arquivo vira pelo menos uma afirmação com número. No vídeo entregue, os mesmos campos vêm do `vf qa` e são cruzados campo a campo. `source.info.json` é metadado de download.
- **Quadro a quadro (transversal):** `vf analyze` já grava `frames.jsonl`, `shots.json`, `cortes.json`, `pontos.json` e `faixas/`. Leia `frames.jsonl`, abra as faixas e rode `fluidez.py` com `--cortes` e `--legendas`. Sem `frames.jsonl`, `cortes.json`, `faixas/` e `fluidez.json`, a análise não está `feito`.
- **1–18:** `analysis.md`, `words.json`, `legendas.json`, `cortes.json`, `pontos.json`, `frames.jsonl`.
- **19–25:** `sheets/shots_*.jpg`, pelo menos 3 keyframes e `$VF faixa` nos trechos de luz e troca de cenário.
- **26–33:** keyframes em resolução cheia dos planos com personagem; alimentam a trava planejada `detalhe-trabalhado` (ainda não existe em `perfis.yaml`).
- **34–37:** abrir o quadro do diagrama; transcrever rótulos e descrever a forma.
- **38–44:** `fluidez.json`, `camera.py` e folha densa dos pops, dos beats de gesto, de fala e de estímulo; 39, 40, 42, 43 e 44 dependem de conferência visual até as checagens existirem.

## Fórmula e não copiar

Termine `notas.md` com "Fórmula para copiar" (5–8 regras mensuráveis, pelo menos uma de cada grupo A–F) e "Não copiar" (roteiro, personagens, marca, planos específicos, voz). Comparação de capricho: 5 quadros — gancho, mecanismo, virada, diagrama, desfecho — contra `ref/pl-yro2mey4/keyframes/`. Mede detalhe, não identidade visual.
