# Plano Mestre v4: rework da Video Factory orientado à meta de views

Base: Plano Mestre v3 (26/11/2026) + estudo dos Shorts próprios (`ref/estudo-shorts-proprios-2026-11.md`).
Escopo de audiência: canais `principal` e `history-in-minutes`. O `gta` está fora.
Níveis de confiança: **FATO** (medido), **HIPÓTESE** (n pequeno), **EXTERNO** (fonte de fora, não verificada na conta). Onde esta v4 e a v3 divergem, vale esta v4; o que não foi citado da v3 continua valendo.

---

## 1. Resumo (o que muda e por quê)

A v3 resolve bem o problema de **como produzir com menos retrabalho** (rodadas, renders descartados, tokens). Mas o objetivo do dono é outro: **monetizar e chegar a 100 milhões de views em 90 dias por canal**. Pelos nossos dados, o gargalo hoje não é acabamento nem retrabalho: é que **5 de 6 vídeos morrem no teste inicial de ~1,2 mil views**, e o único que passou (Brasil, 6 mil views) tem produção simples. A v3 não tem nenhuma meta, métrica, experimento ou dono para isso.

A v4 mantém a trilha de qualidade da v3 (com escopo reduzido e priorizada pelo custo de render) e **acrescenta uma trilha de Crescimento e Copy**, com:
1. **Meta de audiência** com aritmética por canal e marcos (3 M → 10 M → 100 M em 90 dias).
2. **Tabela de resultados por vídeo** (hook rate, tempo assistido sobre todas as views, expansão) com a base de cálculo definida.
3. **Escada de produção**: explorar em volume nos perfis baratos; só gastar acabamento caro no que já provou expansão.
4. **Experimentos de uma variável**, com tamanho de amostra e regra de decisão.
5. **Registro de regras** (hipótese → regra → descartada), para não afirmar o que não foi validado.
6. **Riscos de política do YouTube** que o plano ignorava e que pesam com 20+ vídeos por dia (conteúdo inautêntico/produzido em massa).

---

## 2. A meta, refeita (100 M por canal em 90 dias)

Regras oficiais (**EXTERNO**, páginas de ajuda do YouTube, lidas em 26/11/2026; reconferir porque os termos mudam em 1/2/2027):
- YPP completo (divisão de receita de anúncios): 1.000 inscritos e **10 M de views públicas de Shorts em 90 dias**. https://support.google.com/youtube/answer/72851
- Faixa expandida (Brasil elegível): 500 inscritos, 3 uploads em 90 dias e **3 M de views de Shorts em 90 dias**; não dá divisão de receita de anúncios. https://support.google.com/youtube/answer/13429240
- Meta do dono: **100 M em 90 dias por canal** = 1,11 M views/dia por canal.

**Ponto de partida (FATO, 6 vídeos):** mediana 1.250 views; média 2.050; expansão em 1 de 6 (17%, até 6 mil views); inscritos por view 0,21%.

Média de views por vídeo exigida (e quantas vezes a média atual de 2.050):

| Vídeos/dia por canal | 3 M | 10 M | 100 M |
|---|---|---|---|
| 1 (90 vídeos) | 33.333 (16×) | 111.111 (54×) | 1.111.111 (**542×**) |
| 5 (450) | 6.667 (3,3×) | 22.222 (11×) | 222.222 (108×) |
| 10 (900) | 3.333 (**1,6×**) | 11.111 (5,4×) | 111.111 (**54×**) |
| 20 (1.800) | 1.667 (0,8×) | 5.556 (2,7×) | 55.556 (27×) |

Como 100 M se forma a 10 vídeos/dia (900 vídeos): a base de 900 × 1.250 = 1,1 M; os ~99 M restantes precisam vir de "acertos". Opções: 99 vídeos de 1 M (11% dos vídeos), 20 de 5 M (2,2%) ou 10 de 10 M (1,1%). Um acerto de 1 M é **167× o nosso melhor vídeo**; de 10 M, 1.667×.

Leitura honesta:
- **3 M em 90 dias por canal é alcançável como primeiro marco**: exige 1,6× a média atual a 10 vídeos/dia (ou volume maior com a média atual). Repetir a economia do Brasil (17% dos vídeos em ~6 mil) a 10/dia dá ~1,84 M por canal: falta ~1,6×.
- **10 M exige 5,4×** a média a 10/dia. Plausível só se a taxa de expansão e o tamanho dos acertos subirem juntos.
- **100 M por canal é um horizonte, não um plano de 90 dias**: 54× a média atual a 10/dia, ou acertos de milhões em ~1–2% dos vídeos, sem nenhum caso hoje. Não há dado nosso que mostre como chegar lá; o que existe é o mecanismo (teste de ~1,2 mil views e expansão para quem passa) e um único vídeo que expandiu. Trate 100 M como direção de longo prazo e meça o caminho por marcos.
- **Volume é também o motor de aprendizado** (seção 7): sem dezenas de vídeos por braço de experimento, nada se conclui.
- **Inscritos não são o gargalo nessas escalas**: a 0,21% das views, 500 inscritos pedem ~240 mil views e 1.000 pedem ~475 mil.

### Marcos propostos (a validar pelo dono)
| Marco | Meta por canal em 90 dias | Condição de passagem |
|---|---|---|
| M1 | 3 M de views de Shorts, 500 inscritos, ≥ 3 uploads | faixa expandida (recursos de fãs/afiliados, **sem** divisão de anúncios) |
| M2 | 10 M de views de Shorts, 1.000 inscritos | YPP completo (reconferir regra após 1/2/2027) |
| M3 | 100 M de views em 90 dias | horizonte; só se M2 estabilizar com taxa de acertos mensurada |

---

## 3. Auditoria da v3 (suspeitas confirmadas e problemas novos)

| # | Achado | Veredito | Evidência |
|---|---|---|---|
| A1 | As metas da v3 (seção 7) e o critério D-4 medem produção (rodadas, renders, tokens, bytes); **nenhuma mede audiência** ou chegada ao YPP. O loop métrica→regra só entra na Onda 4. | **Confirmada** | v3 §7, §6 Onda 4 |
| A2 | Contradição: o princípio 5 trata regra de outro canal como hipótese; D-1 e a precedência tornam `PL-Yro2meY4` (outro canal, 16,7 M views) padrão obrigatório com 44 requisitos. Nos nossos dados o acabamento não explica a expansão: o único que expandiu foi produzido com o perfil **`mapas-3d`** (confirmado pelo dono; roteiro `short`, só aprovação em lote e `vf-qa-estrito` como travas), sem trava de acabamento, e 5 de 6 vídeos de produções variadas ficaram em ~1,2 mil. | **Confirmada** (falta prova causal em qualquer sentido) | estudo §2–3; v3 §4 |
| A3 | Copy (gancho, beat 2, payoff, fecho, promessa do título) não tem dono, gate nem experimento. É onde os dados mostram perdas (quedas aos 2–11 s, recompensa tardia, promessa quebrada). | **Confirmada** | estudo §3.3–3.4 |
| A4 | Vazão: o piloto da v3 é um `cartoon-3d` (`render_s_por_s` 6,0 no `perfis.yaml`; render real do `a4` de 10–18 min) num canal com 2 vídeos e 18 inscritos. Para a meta a 10 vídeos/dia, o render de um perfil caro vira gargalo (ver §6). | **Confirmada** | `perfis.yaml`; v3 §2 |
| A5 | Poder estatístico: "≤ 1 rodada por defeito em 3 vídeos" mede eficiência, não ensina o que causa expansão (taxa de expansão exige ~93 vídeos por braço, §7). | **Confirmada** | cálculo §7 |
| A6 | A Onda 0 mede custo mas não define a tabela de audiência, a base de cálculo (engajadas × todas as views) nem as capturas em 1 h/3 h/24 h. O token do `principal` está expirado desde 24/11 e a v3 só o trata em 0.4 (precisa de ação do usuário). | **Confirmada** | v3 §6 Onda 0 |
| A7 | Escopo: 44 requisitos de um único vídeo e ~35 itens em 5 ondas, sem teste de que o acabamento mova retenção. | **Parcialmente confirmada**: o acabamento pode importar (não foi testado), mas o plano o assume. | v3 §6 |
| **N1** | **Risco de política não coberto:** o YouTube trata como **conteúdo inautêntico** o que é produzido em massa ou repetitivo (mesmo modelo com pouca variação entre vídeos, histórias narradas que só diferem na superfície). Isso pode tirar o canal do YPP. A v3 faz o oposto do que mitiga: biblioteca única, catálogo de cenas, playbooks e padrão `PL-Yro2meY4` aumentam a padronização, para 20+ vídeos/dia. (**EXTERNO**, política oficial https://support.google.com/youtube/answer/1311392 ; a linha de 15/7/2025 é um esclarecimento de regra antiga, e o YouTube não publica lista exaustiva.) | **Novo, alto impacto** | pesquisa 26/11 |
| **N2** | **Divulgação de conteúdo sintético:** exige rótulo quando o conteúdo realista pode ser confundido com real (**EXTERNO**: https://support.google.com/youtube/answer/14328491). Conteúdo claramente irreal/animado fica isento; o perfil `ia-video` ("realista") e voz sintética realista merecem verificação. O dono decidiu não rotular por conta própria; o plano precisa **registrar o risco**, pois strike bloqueia o YPP. | **Novo, a decidir pelo dono** | pesquisa 26/11 |
| N3 | A v3 define piloto único (D-2), mas a única evidência de expansão no `principal` veio de formato barato; um piloto caro num canal sem sinal gasta a única tentativa. | **Novo** | estudo §2 |
| N4 | A medição de hook rate depende do Studio capturado pelo usuário (limite do projeto). A 10–20 vídeos/dia isso não escala; falta um proxy via API. | **Novo** | memória do projeto; API |
| N6 | **Compartilhamentos ≈ 0** em todos os vídeos (Brasil 0, Terra 1, Peste 1, Festa 0), inclusive no que expandiu: a expansão veio do feed. Um gatilho de compartilhamento não é, com estes dados, alavanca; E8 deve medir comentários e curtidas, e o plano não deve prometer viralidade por share. | **Novo (FATO + HIPÓTESE)** | estudo §3.3b |
| N5 | A Parte I e a Parte II da v3 divergem em vários pontos (errata por seção), e a Onda 2 inteira depende de 2.0 (reconciliar trava de câmera), que só vale para `cartoon-3d`. | **Novo, menor** | v3 §10 |

---

## 4. Princípios da v4 (alterações sobre a v3)

1. **A meta manda:** todo item do plano declara qual métrica de audiência ou de custo-por-tentativa ele move. Item sem isso vira "adiar" ou "justificar".
2. **Acabamento é hipótese até medido.** D-1 (padrão `PL-Yro2meY4` em tudo) permanece para a produção premium, mas **não bloqueia a exploração** em volume e entra como experimento (E9). Precedência: decisões do usuário > evidência de audiência medida > requisitos de qualidade > v3 > documentos de origem.
3. **Uma variável por vez**, com regra de decisão escrita antes de publicar.
4. **Mesma base de cálculo sempre:** tempo assistido = horas ÷ views ÷ duração (todas as views). O `averageViewPercentage` da API conta só views engajadas (43–55% das views); não comparar as duas bases.
5. **Nenhuma regra nova vira trava sem validação.** Avisos de copy não reprovam (lição do Brasil: a trava de roteiro que reprovaria o vídeo vencedor). Só estrutura mínima reprova.
6. **Variação é requisito**, não acidente (risco N1).
7. **QA de entrega não diminui** (mantido da v3).

---

## 5. Trilha C: Crescimento e Copy (nova)

Dono geral: **Diretor de canal**. Execução: roteirista, métricas e revisor independente. Corre em paralelo à trilha de qualidade, desde a semana 1.

| # | Ação | Dono | Esf. | Aceite | Depende |
|---|---|---|---|---|---|
| C0 | **Tabela `factory_resultados`** (uma linha por vídeo): canal, perfil, duração, data/hora de publicação, hook rate em 1 h/3 h/24 h/72 h (Studio), views em 4 h/24 h/72 h, tempo assistido sobre todas as views, `engagedViews ÷ views`, queda máxima da curva (s e pts), expansão (sim/não, ver definição), curtidas/comentários/inscritos por view, **variáveis de copy** (C2). Definição operacional de **expansão**: ≥ 2× as views das 4 primeiras horas depois da 6ª hora. | Métricas | M | 6 vídeos históricos preenchidos; toda publicação nova gera uma linha | — |
| C1 | **Destravar a coleta**: ~~reautenticar `principal`~~ **feito em 26/11** (curva do Brasil obtida, ver estudo §3.3b). Resta agendar capturas no Studio (1 h, 3 h, 24 h) feitas **pelo usuário** e puxar a curva das Marias 1 e 2 depois de 72 h. | Métricas + usuário | P | Hook rate por coorte no `factory_resultados`; curvas das Marias | usuário |
| C1b | **Proxy via API para escalar:** testar se `engagedViews ÷ views` (API, sem Studio) acompanha o hook rate do Studio (nos 4 vídeos com os dois: Terra 55% × 56,8%, Peste 43% × 50,7%, Festa 55% × 64,2%). Com o Brasil (61% engajadas × 77,2% de hook rate) a ordem se mantém nos 4 vídeos (Brasil > Festa ≈ Terra > Peste), mas a diferença absoluta varia de 2 a 16 pts: serve como **indicador de ordem**, não como substituto do valor. Se a correlação se confirmar em ≥ 10 vídeos, vira o indicador diário a 10–20 vídeos/dia; senão, amostrar o Studio. | Métricas | P | Correlação medida; decisão registrada | C0, ≥ 10 vídeos |
| C2 | **Variáveis de copy no `beats.json`** (campo `copy:`), preenchidas pelo roteirista e conferidas pelo revisor: `abertura` (pergunta-hipotética / afirmação-absurda / data-e-cena / mito-desmontado / 2ª-pessoa), `stake_nacional` (sim/não), `numero_na_1a_frase`, `beat2` (descrição / aposta), `ritmo_recompensa_s` (segundos entre dados novos), `posicao_da_resposta_pct`, `fecho` (pergunta-2-lados / cliffhanger-parte-2 / callback / nenhum), `promessa_titulo_entregue` (sim/não), `duracao_s`, `wpm`, `serie` (parte N). Cada vídeo vira um ponto de dados. | Roteirista | P | Campo preenchido em 100% dos roteiros; `roteiro-check-short` o valida | C0 |
| C3 | **Backlog de experimentos** (seção 7) e agenda de lotes de teste por canal, com randomização de qual tema recebe qual braço. | Diretor | M | 1º lote de E1–E3 publicado | C0, C2 |
| C4 | **Registro de regras** (`regras-copy.yaml`): cada regra com status (`hipotese` / `candidata` / `regra` / `descartada`), evidência (ids dos vídeos), efeito medido, n, data e critério de revisão. As skills (`ganchos.md`, `short.md`, `roteiro-check-short`) só tratam como **regra** o que está `regra` no registro; o resto aparece como aviso ou "teste". | Diretor + Métricas | M | Todas as regras de gancho atuais classificadas como hipótese; revisão a cada 20 vídeos | C0 |
| C5 | **Pauta calibrada por dados:** os 5 critérios atuais da `pauta.md` (gancho, mecanismo, visual, universal, fonte) são julgamento; acrescentar critérios medidos (`stake_nacional`, `numero_concreto`, `resposta_entregavel_em_≤40s`) como **hipóteses a testar** (C5 só reordena a fila; não bloqueia tema). Registrar a nota prevista × resultado para calibrar. | Pauta | M | Correlação nota × resultado a partir de 30 vídeos | C0 |
| C6 | **Promessa do título entregue** como checagem do revisor independente: a pergunta do título (ou a do gancho) é respondida dentro do vídeo? (caso Maria Antonieta 2: título "Quem escreveu…", vídeo termina em "E então, quem escreveu?"). Aviso, não bloqueio. | Revisor | P | Item no checklist; contado em C0 | C2 |
| C7 | **Anti-padronização** (risco N1): métrica de diversidade nos últimos 30 vídeos por canal (estruturas de beats, aberturas, esquemas visuais, formas de fecho, vozes) e teto de repetição do mesmo molde (ex.: ≤ 40% dos vídeos com a mesma abertura e a mesma estrutura); cada vídeo precisa de um elemento de valor próprio (fato novo, ângulo, análise) registrado no briefing. Revisar a política oficial a cada 90 dias. | Diretor | M | Índice de diversidade no painel; relatório mensal | C0 |
| C8 | **Registro de risco de política** (N2): por perfil e voz, anotar se o conteúdo é "claramente irreal/animado" ou "realista"; conferir a página oficial de divulgação de conteúdo sintético antes de cada pedido de YPP. A decisão de rotular é do dono; o plano só garante que ela seja tomada com o fato. | Diretor + dono | P | Tabela perfil × risco; decisão do dono anotada | — |
| C9 | **Séries:** tratar "parte 2" como experimento (E7), nunca como padrão: a parte 2 da Maria teve menos views (1.200) que a 1 (1.700), n=1. | Diretor | P | Comparação em ≥ 5 séries | C0 |

---

## 6. Escada de produção por perfil (custo × exploração)

Estimativa de render pelo campo `render_s_por_s` de `perfis.yaml` (**inicial, a fila mede e atualiza; o `a4` real levou 10–18 min**), para um vídeo de 40 s:

| Perfil | render/segundo | 40 s | 10 vídeos/dia |
|---|---|---|---|
| cartoon-3d | 6,0 | 4,0 min | 40 min |
| mapas-3d | 4,0 | 2,7 min | 27 min |
| estatico / cortes | 0,65 / 0,6 | 0,4 min | ~4 min |
| motion | 0,5 | 0,3 min | ~3 min |
| cartoon-2d / ia-video | 0,3 | 0,2 min | ~2 min |
| fotos | 0,2 | 0,1 min | ~1 min |

O render é só parte do custo (agentes, tokens, assets, créditos do Flow no `ia-video`); a v3 já precisa medir isso em 0.1.

**Regra da escada (proposta):**
1. **Explorar** no `principal` em `mapas-3d` (único com prova de expansão) e em outros formatos que o canal queira variar, com a trava mínima, em volume, para testar copy, tema, duração e horário (experimentos da §7).
2. **Promover** para produção cara (`cartoon-3d`, preflight e QA completo da trilha de qualidade) só os formatos/temas que já tenham **expandido** (definição em C0) em ≥ 2 vídeos.
3. **Testar o acabamento** (E9) com o mesmo roteiro nos dois níveis, em vez de assumir.

**Escopo (decisão do dono, 26/11):** a variação de formato vale **só para o `principal`**, que tem foco em vídeos que variam (hoje `mapas-3d`). O `history-in-minutes` e os demais canais **continuam em `cartoon-3d`**. Mudar o perfil padrão da fábrica afeta a factory em geral e **está fora deste plano**; voz também está fora do plano.

**Confirmado (26/11): o Brasil foi produzido com `mapas-3d`.** É o único perfil com prova de expansão; o `render_s_por_s` estimado é 4,0 (2,7 min por vídeo de 40 s; o kit do `mapas-3d` fala em 6–8 s/s: medir). **Leve em travas e leituras, mas não o mais barato em render.** A exploração em volume é do `principal`; o `history-in-minutes` segue em `cartoon-3d`.

---

## 7. Experimentos (uma variável, regra de decisão antes de publicar)

**Limites reais de medição (FATO + conta):**
- Cada vídeo recebe ~1,0–1,4 mil views no teste inicial. Com hook rate ~65% e n≈1.000–1.300, o erro padrão é ~1,3–1,5 pts por vídeo; a diferença mínima detectável entre **dois vídeos** (80% de poder) é **~5–6 pontos**. Diferenças menores só aparecem na média de muitos vídeos.
- Taxa de expansão hoje 17% (1/6). Para detectar 17% → 35%: **~93 vídeos por braço**; 17% → 30%: ~167; 17% → 25%: ~406. A 10 vídeos/dia por canal isso é de ~1 a 6 semanas; a 1 vídeo/dia, meses. **O volume é o que permite aprender.**
- Caveats: o hook rate do Studio não é uma proporção simples (definição não oficial, coorte muda com a hora); vídeos de temas diferentes têm "apelo" diferente. Por isso: randomizar braços entre temas pareados, usar a **mesma duração** salvo no E3 e registrar o canal e o horário.

**Regra geral de decisão:** uma hipótese vira `regra` quando (i) o efeito na métrica primária é maior que o mínimo detectável do desenho, (ii) o sentido se repete nos **dois canais** ou em dois lotes seguidos, (iii) há ≥ 20 vídeos por braço (≥ 93 para a taxa de expansão) e (iv) a métrica de guarda não piorou. Efeito na direção certa mas abaixo do limiar: continua `hipotese`. Efeito invertido em dois lotes: `descartada`.

| # | Experimento (variável única) | Hipótese | Métrica primária | Guarda | Braços |
|---|---|---|---|---|---|
| E1 | **Beat 2** (3–8 s): descrição × aposta nova (consequência + imagem nova) | a costura descritiva derruba a retenção (3 de 3 com curva perderam 10–27 pts) | queda máxima da curva em 2–11 s (via Analytics) e tempo assistido (todas as views) | hook rate, duração | 2 × ≥ 20 vídeos |
| E2 | **Abertura**: pergunta hipotética de algo "nosso" × afirmação absurda × data-e-cena | pergunta hipotética com stake próximo (Brasil, 77%) > data-e-cena (Peste, 51%) | hook rate no 24 h | tempo assistido | 3 × ≥ 20 |
| E3 | **Duração**: 30–40 s × 55–65 s (mesmo formato e tema pareado) | o curto sustenta mais tempo assistido sobre todas as views | tempo assistido (todas as views) | views em 24 h | 2 × ≥ 20 |
| E4 | **Resposta**: entregue × cliffhanger de parte 2 (canal `history-in-minutes`) | promessa não entregue custa retenção e views da próxima parte | tempo assistido; views da parte seguinte ÷ da anterior | comentários por view | 2 × ≥ 10 séries |
| E5 | **Ritmo de recompensa**: novo dado a cada ≤ 5 s × ≥ 8 s | recompensa frequente eleva o tempo assistido (Brasil ~4 s; Terra com 55 s de espera) | tempo assistido | hook rate | 2 × ≥ 20 |
| E6 | **Tema**: stake nacional/identidade com número recorde × tema neutro (`principal`) | o Brasil expandiu em parte por orgulho/identidade | hook rate e expansão | inscritos por view | 2 × ≥ 20 |
| E7 | **Horário de publicação** (2 faixas fixas, por canal) | a 2ª onda do Brasil veio de manhã (07:00 BRT); horário afeta a 2ª onda | ocorrência de 2ª onda; views em 72 h | tamanho da 1ª onda | 2 × ≥ 20 |
| E8 | **Fecho**: pergunta de dois lados com ≥ 2 s em tela × "comenta aí" curto | pedido de ação tem pouco efeito (Brasil 0,08% de comentários) | comentários por view | tempo assistido | 2 × ≥ 20 |
| E9 | **Acabamento** (teste de D-1): mesmo roteiro em perfil barato × premium | o acabamento premium eleva retenção/expansão | tempo assistido e expansão | custo por vídeo | 2 × ≥ 10 pares |

Os experimentos são rodados em lotes dentro do volume normal (um vídeo continua sendo um vídeo), sem aumentar o QA de entrega.

---

## 8. Plano em ondas v4 (diff sobre a v3)

Legenda: **MANTER**, **ALTERAR**, **ADICIONAR**, **SUBIR** (prioridade), **ADIAR**, **REMOVER**.

### Metas (v3 §7) e decisões
| Item v3 | v4 | Motivo |
|---|---|---|
| Metas de produção (rodadas, renders, caminhos, estado, leitura, `canal.yaml`, tokens) | **MANTER** como metas de eficiência | seguem válidas |
| (nada de audiência) | **ADICIONAR** metas de audiência (§9) | A1 |
| D-1 (padrão em tudo) | **MANTER para produção premium; ALTERAR** o status para "hipótese a testar" no escopo exploratório; **ADICIONAR** E9 | A2 |
| D-2 (piloto `cartoon-3d` do `principal`) | **MANTER e ADICIONAR** um lote de exploração em volume (E1–E3) **no `principal`**, em paralelo; o `history-in-minutes` segue em `cartoon-3d` com copy registrado e replicação depois | N3, A4 |
| D-3, D-4, D-5 | **MANTER**; **ADICIONAR** D-4b: critério de audiência (§9) | A1 |
| D-6 (prioridade da semana: Ondas 0+1+2.1) | **ALTERAR**: Ondas 0+1 **e** C0–C2 (+C1 pelo usuário) na semana 1; 2.1 só depois, para `cartoon-3d` promovido | A1, A4 |

### Onda 0
| # | v4 | Nota |
|---|---|---|
| 0.1 | **ALTERAR**: unir com C0; a tabela passa a ter custo **e** audiência | A6 |
| 0.2 | **ALTERAR**: piloto duplo (premium + exploração) | N3 |
| 0.3 | **MANTER** | |
| 0.4 | **SUBIR** para primeiro item e ligar a C1 | token expirado; bloqueia a curva do Brasil |

### Onda 1
| # | v4 | Nota |
|---|---|---|
| 1.1 | **MANTER** | |
| 1.2 | **MANTER** (baixa prioridade) | |
| 1.3 | **ALTERAR**: `canal.yaml` ganha metas de audiência, ponteiro para `regras-copy.yaml`, política de variação (C7) e risco de divulgação (C8) | |
| 1.4 | **ALTERAR/ADIAR**: notas dos requisitos 1–25 (gancho, ritmo, legenda, luz) agora; requisitos 26–44 de acabamento só depois do E9 | A7 |

### Onda 2
| # | v4 | Nota |
|---|---|---|
| 2.0 | **ALTERAR**: aplicar só ao `cartoon-3d` premium; mudança de limite só com self-test e depois de E9 indicar valor | N5 |
| 2.0b | **ADIAR** | A7 |
| 2.1 | **MANTER** com escopo: perfis cujo render custa ≥ ~3 min (`cartoon-3d`, `mapas-3d`); nos baratos, aviso | custo do render |
| 2.2 | **ALTERAR**: bloqueio por preflight só nos perfis caros | idem |
| 2.3 | **MANTER** (só `cartoon-3d`) | |
| 2.4 | **ALTERAR**: manter `camera-limpo`, `camera-legendado`, `camera-pareado`, `contatos-raio-roupa`, `coerencia-beats`; **ADIAR** `gesto-com-alvo` | os que evitaram renders descartados |
| 2.5 | **ADIAR** (trava `detalhe-trabalhado`) | A7; depende do E9 |
| 2.6 | **ADIAR** | idem |
| 2.7 | **MANTER** (teto de revisão) | |
| 2.8 | **MANTER** (barato) | |
| 2.9 | **ADIAR** | |
| 2.10 | **MANTER** | |

### Onda 3
| # | v4 | Nota |
|---|---|---|
| 3.1 | **MANTER** (biblioteca de scripts: ferramenta, não conteúdo) | |
| 3.2 | **MANTER** | |
| 3.3 | **ALTERAR**: catálogo de cenas com **variantes obrigatórias** e limite de reuso (C7) | N1 |

### Onda 4
| # | v4 | Nota |
|---|---|---|
| 4.1 | **ALTERAR**: assinatura de ritmo inclui as variáveis de copy de C2 | |
| 4.2 | **SUBIR** para a Onda 0/1 (loop publicado → retenção → beat) | A1 |
| 4.3 | **MANTER**; limites só com ≥ 2 referências e ≥ 2 produções do mesmo perfil | |
| 4.4 | **ALTERAR**: cada diff de `vf diff` vira candidato no `regras-copy.yaml`, nunca regra direta | |
| 4.5–4.7 | **ADIAR** | A7 |

### Onda 5
| # | v4 | Nota |
|---|---|---|
| 5.1 | **MANTER** | |
| 5.2 | **ALTERAR**: playbooks só com regras de status `regra` | |
| 5.3 | **SUBIR** para a Onda 2 (fila, `vf lote dia`, paralelismo): é o que sustenta 10–20 vídeos/dia | meta de volume |
| 5.4 | **MANTER** | |

### ADICIONAR (trilha C): C0–C9 (seção 5), E1–E9 (seção 7).

---

## 9. Metas de audiência (propostas, a validar pelo dono)

Base: 6 vídeos, 1 expansão; todos os valores são **ponto de partida e alvo proposto**, não promessa.

| Métrica (por canal) | Hoje | 30 dias | 90 dias |
|---|---|---|---|
| Vídeos publicados | 2 e 4 | ≥ 150 a 5/dia (ou o ritmo definido pelo dono) | conforme volume do dono |
| Hook rate mediano | 50–77% (mediana ~63%) | ≥ 65% | ≥ 70% |
| Tempo assistido (todas as views) mediano | 28–60% (mediana ~38%) | ≥ 40% | ≥ 50% |
| Vídeos que expandem (≥ 2× depois da 6ª hora) | 17% | ≥ 20% | ≥ 30% |
| Views medianas | 1.250 | ≥ 2.000 | ≥ 3.500 |
| Views de Shorts em 90 dias | ~7,4 mil / ~5,0 mil | n/a | ≥ 3 M (M1) |
| Inscritos | 18 / 10 | ≥ 100 | ≥ 500 (M1) |
| Comentários por view | 0,08–0,82% | medir | medir |

**D-4b (critério de encerramento da fase de exploração):** (i) `factory_resultados` completo para todos os vídeos; (ii) ≥ 3 experimentos com decisão registrada (regra / hipótese / descartada); (iii) a taxa de expansão e a mediana de views medidas em ≥ 90 vídeos por canal. Só então decidir M2.

---

## 10. Riscos (novos e ajustados)

1. **Política de conteúdo inautêntico** (N1, alto): volume a partir de modelos repetidos pode tirar o canal do YPP. Mitigação: C7, variantes de cena, valor próprio por vídeo, revisão trimestral da política.
2. **Divulgação de conteúdo sintético** (N2): strike bloqueia o YPP. Mitigação: C8 e decisão do dono com o fato.
3. **Aprender com poucos dados:** hook rate com ±3 pts por vídeo e expansão com 17% de base exigem volume; conclusões antes disso são falsas confianças. Mitigação: regra de decisão da §7, status `hipotese` por padrão.
4. **Medir só o que cabe no Studio:** captura manual não escala. Mitigação: C1b (proxy via API) e amostragem.
5. **Efeito de coorte:** o hook rate subiu enquanto o vídeo expandia (Brasil 68→77%); comparar vídeos sempre no mesmo ponto (24 h e 72 h).
6. **Confundir expansão com viralidade:** o melhor vídeo teve 6 mil views, e 100 M por canal exige acertos 167× a 1.667× maiores. Não vender o plano como caminho garantido para 100 M.
7. **Premature polish:** gastar acabamento caro antes do E9 (mantido como risco da v3).
8. **Dependências do usuário:** reautenticação do YouTube, capturas no Studio, decisões C8/D-1: sem elas as curvas e as coortes não existem.
9. **Os riscos 1–7 da v3 continuam valendo.**

---

## 11. O que preservar da v3 e da esteira
Postos com dono único; revisor independente; aprovação humana em lote; estado em `factory.yaml`; vídeo que nunca quebra entre passes; QA estrito na entrega; publicação em rascunho por padrão; captura do Studio só pelo usuário; avisos de copy sem bloquear.

---

## 12. Perguntas abertas (máx. 5, com padrão)

1. **Volume por canal:** quantos vídeos/dia por canal nos próximos 30 dias? *Padrão proposto: 5/dia por canal (10 no total) até haver 90 vídeos, depois reavaliar.*
2. ~~Qual perfil produziu o Brasil?~~ **Resolvida: `mapas-3d`.** Perfil padrão da fábrica: **fora do plano** (decisão do dono).
3. **Marco do primeiro ano:** M1 (3 M, 500 inscritos) como alvo de 90 dias e M2 depois? *Padrão: sim.*
4. **Divulgação de conteúdo sintético:** manter a decisão atual, ciente do risco da C8? *Padrão: manter e revisar antes do pedido de YPP.*
5. **Limite de variação** (C7): aceita teto de ~40% de repetição do mesmo molde por canal? *Padrão: sim.*

---

## 13. Não verificado

- Causa da expansão do Brasil (n=1) e se o acabamento (D-1) move audiência.
- Curva de retenção das Marias 1 e 2 (< 3 dias) e hook rate por coorte (1 h/3 h/24 h) de todos os vídeos. (A curva do Brasil e o tráfego de vida inteira foram obtidos em 26/11.)
- Definição oficial de "viewed vs swiped" (o YouTube não publica limite; números de 70–80% são de terceiros).
- Se o proxy `engagedViews ÷ views` segue o hook rate do Studio (só 3 pontos).
- Como o YouTube aplica a política de conteúdo inautêntico a este tipo de canal (a política não tem lista exaustiva).
- Custo real por vídeo (tokens, agentes, créditos) e o tempo de render real por perfil (só estimativas do `perfis.yaml` e o `a4`).
- Se 100 M por canal em 90 dias é possível para este formato: nenhum dado nosso sustenta ou refuta.

Fontes: [YPP overview](https://support.google.com/youtube/answer/72851) · [YPP expandido](https://support.google.com/youtube/answer/13429240) · [Conteúdo inautêntico/monetização](https://support.google.com/youtube/answer/1311392) · [Divulgação de conteúdo sintético](https://support.google.com/youtube/answer/14328491) · [Viewed vs swiped away](https://support.google.com/youtube/answer/12220281)

---

## 14. Adendo v4.1: lacunas encontradas ao detalhar o Lote 1 e como a estratégia muda

Detalhe operacional: `ref/lote1/LOTE-1-exploracao.md` (agendas randomizadas em `ref/lote1/agenda-*.csv`).

### 14.1 Lacunas novas (FATO, exceto onde marcado)
| # | Lacuna | Onde aparece | Correção |
|---|---|---|---|
| G1 | **Não existe protocolo para vencedor.** O Brasil expandiu em 24/11 e o `principal` não publicou nada depois (2 vídeos no canal). A expansão é o evento mais raro e mais valioso, e nada manda a fábrica reagir. | v3 inteiro | **C10** (abaixo) |
| G4 | **Estimativa de render inconsistente:** `perfis.yaml` diz 4,0 s/s para `mapas-3d`; a skill do kit diz 6–8 s/s. A fila (`vf lote status`) existe, mas não há medição registrada. | `perfis.yaml`, kit | Medir no 1º dia do lote e atualizar `render_s_por_s` (item 0.1) |
| G5 | **O fecho prescrito pelo kit** ("Você sabia que…? Comenta aí! / Siga @canal") **coincide com uma queda de 18 pts aos 28–31 s no Brasil.** Não dá para separar fecho de deslize de fim de vídeo. A skill manda o fecho como regra. | kit; estudo §3.3b | E8 no Lote 2; até lá o fecho fica **constante** no Lote 1 |
| G6 | **Medição não escala:** o hook rate só vem do Studio capturado por você. A 10 vídeos/dia por canal são dezenas de capturas. | v3 0.4; restrição do projeto | **C13**: sessão diária única às 24 h + `engagedViews ÷ views` como indicador de ordem (C1b) + amostragem |
| G7 | **A pauta usa julgamento** (nota 0–10 em 5 critérios) e não aprende com o resultado. | `skills/canal/templates/pauta.md` | C5 + registro de nota prevista × resultado |
| G8 | **A gramática visual do `mapas-3d` é fixa** (bandeira, sigla, emoji, legenda). Em volume, o risco de conteúdo repetitivo (política) é real. | kit; N1 | C7 e a lista de eixos de variação do Lote 1 (§9 do lote) |
| G9 | **Cadência desconhecida:** não sabemos se vários vídeos no mesmo dia dividem o teste inicial (cada isolado recebeu ~1,0–1,4 mil views em 4 h). | todos os vídeos | Guarda nos dias 1–2 do lote e **E10** (cadência 1 × 3 × 5 por dia) |
| G10 | **Poder estatístico baixo para o que importa:** com 24 vídeos por braço só se detectam diferenças de ~7 pts no hook rate e de 17% para 56% na expansão. O desvio usado (8,9 pts) vem de 6 vídeos heterogêneos. | lote | Fatorial em blocos, métrica primária por fator, reestimativa com 16 vídeos e regra de promoção em duas etapas |

### 14.2 Itens novos da trilha C
| # | Ação | Dono | Esf. | Aceite | Depende |
|---|---|---|---|---|---|
| **C10** | **Protocolo de vencedor.** Gatilho: vídeo com ≥ 2× as views das 4 primeiras horas depois da 6ª hora. Em 24 h: autópsia (curva, comentários, termos de busca, horário, variáveis de copy), e produção de 3 vídeos vizinhos com a mesma estrutura e fatos novos; medir se a estrutura replica. Registrar em `regras-copy.yaml`. Primeiro caso: **o Brasil** (já passou do prazo: fazer agora). | Diretor + Métricas | P | 3 vídeos vizinhos publicados e medidos para o Brasil | C0 |
| **C14** | **Publicação por agenda local** (decisão do dono, 26/11): vídeos do lote agendados **por fora**: a conta `principal` foi marcada com `vf agenda local principal` (ajuste por conta, sem flag por comando), então `vf publish <mp4> platform=yt account=principal at=…` entra na fila do `vf agenda` e o executor (watcher, a cada 5 min; **já ligado**) sobe o vídeo como público na hora marcada, em vez do `publishAt` nativo do YouTube. O vídeo fica no disco até lá; o Mac precisa estar ligado. `local=0` num comando força o nativo; `vf agenda local principal off` desliga. Implementado em 26/11 e testado enfileirando e cancelando (nada enviado). **Ressalvas (EXTERNO/limites):** (i) isso muda *como* o vídeo sobe, não o que o YouTube avalia (política de conteúdo repetitivo, C7); (ii) cota da API: padrão de 10.000 unidades/dia por projeto, e o custo de upload aparece como 100 ou 1.600 unidades conforme a página oficial (a 1.600, só ~6 uploads/dia por projeto, e o lote faz 5 por canal): conferir a página de Cotas do Google Console antes do dia 1. | Produção | P | 5 posts/dia agendados sem falha; `vf agenda list` sem "falhou" | executor ligado |
| **C13** | **Rotina de medição diária:** sessão única às 24 h (captura Studio), puxada da Analytics às 72 h e 7 d, tudo em `factory_resultados`. | Métricas + você | P | Linha completa para todo vídeo do lote | C0, C1 |
| E10 | **Cadência**: 1 × 3 × 5 vídeos/dia no mesmo canal; métrica: views em 4 h por vídeo e ocorrência de 2ª onda | Diretor | — | Lote 3 | C3 |

### 14.3 Como cada estratégia tem que melhorar
| Estratégia | Hoje (FATO) | O que muda no plano |
|---|---|---|
| **Conteúdo e pauta** | Temas escolhidos por nota de julgamento; 6 vídeos, 1 expansão; o Brasil (tema nacional + número recorde) foi o único | Pauta por blocos de tema comparáveis; `stake_nacional` e `número concreto` entram como **hipóteses medidas**; nota prevista × resultado alimenta a calibragem (C5, G7); tema novo só com 2 fontes |
| **Copy** | Regras de gancho afirmadas e depois contrariadas; copy sem registro | Três fatores testados em fatorial (abertura, beat 2, ritmo de recompensa); variáveis em `copy.json`; regras só com status `regra` no `regras-copy.yaml` (C2, C4); avisos não bloqueiam |
| **Produção** | `cartoon-3d` como padrão de short (fora do plano); render estimado discrepante | No `principal`, explorar em `mapas-3d`; medir o render real (G4); premium só para o que expandiu |
| **Publicação e cadência** | 1 vídeo isolado por vez; horário sem teste; nada depois do Brasil | 5 horários rotativos no lote; guarda de canibalização; E7 e E10; agendamento local pelo `vf agenda` (C14) |
| **Medição** | Studio manual, curvas só para 4 vídeos, bases misturadas | Base única (todas as views); sessão diária às 24 h; Analytics às 72 h; indicador de ordem via API (C13, C1b) |
| **Aprendizado** | Conclusões a partir de n=1 | Regra de decisão antes de publicar; reestimativa de variância com 16 vídeos; `candidata` → `regra` só com replicação |
| **Escala (100 M)** | Nenhum vídeo passou de 6 mil; 1 de 6 expandiu | Protocolo de vencedor (C10) para criar acertos repetidos; marcos M1/M2/M3; 100 M tratado como horizonte |
| **Política e risco** | Não tratados na v3 | C7 (diversidade), C8 (divulgação de conteúdo sintético), revisão trimestral das regras do YPP (mudam em 1/2/2027) |

### 14.4 Ordem de execução revisada (primeiras duas semanas)
1. **Dia 0:** decisões do dono já tomadas: volume de 5/dia no `principal`; publicação por `vf agenda local=1` (C14); `history-in-minutes` segue em `cartoon-3d`. Pendente: a checagem de cota da API.
2. **Dia 0–1:** C10 para o Brasil (autópsia e 3 vizinhos); C0 com os 6 vídeos históricos; capturas do Studio das Marias.
3. **Dias 1–10:** Lote 1 do `principal` (48 vídeos) com a rotina C13; guarda de cadência nos dias 1–2; reestimativa aos 16 vídeos.
4. **`history-in-minutes` (`cartoon-3d`):** sem lote paralelo de volume (render de 10–18 min por vídeo). Registrar as variáveis de copy (C2) em todo vídeo novo e, depois do dia 10, **replicar só os fatores que forem `candidata`** no `principal`, em ~16–24 vídeos no ritmo do canal.
5. **Em paralelo, sem bloquear:** trilha de qualidade da v3 só para `cartoon-3d` promovido (2.1, 2.3, 2.4 reduzido).
6. **Dia 10:** análise, decisão sobre Lote 2, atualização de `regras-copy.yaml` e das skills (`ganchos.md`, `roteiro-check-short`).

---

## 15. Adendo v4.2: o que ainda faltava no plano

Revisão de 26/11 depois de decidir escopo (cartoon-3d fica, voz fora) e publicação (`vf agenda`). Níveis: **FATO**, **HIPÓTESE**, **EXTERNO**.

| # | Lacuna | Evidência | Item novo |
|---|---|---|---|
| H1 | **O login do YouTube expira e derruba o lote.** O token do `principal` falhou com `invalid_grant` ("expired or revoked") entre 24 e 26/11, ~7–9 dias depois da 1ª autorização (17/11), e foi renovado em 26/11 20:56. **EXTERNO (fóruns, não documentação oficial):** projetos OAuth em modo "Testing" emitem refresh token que expira em 7 dias; "In production" evita isso, mas para escopos sensíveis do YouTube exige verificação do Google. **Não verificado:** o status do seu app no Google Console. Se for 7 dias, o token atual vence por volta de **3/12**, no meio do Lote 1: o `vf agenda` falharia na hora de subir o vídeo, e a Analytics também. | datas dos arquivos de token; erro de 24–26/11 | **C15** |
| H2 | **Não há modelo de custo por vídeo nem de retorno.** O plano mede tokens (0.1) e audiência, mas não custo por 1.000 views nem o ponto de equilíbrio. Receita por mil views de Shorts no Brasil **não foi verificada** (só existe depois do YPP). | v3 §7; v4 §9 | **C16** |
| H3 | **Oferta de temas limitada.** 5 vídeos/dia = 450 temas por canal em 90 dias; o banco de ideias do kit `mapas-3d` tem ~35. Tema esgotável + molde fixo = risco de conteúdo repetitivo (N1) e queda de qualidade da pauta. | lote §4; kit | **C19** |
| H4 | **Teto de mercado.** 92–96% das views dos nossos vídeos vêm do Brasil (Studio) e os virais que a fábrica estudou (A–D e `PL-Yro2meY4`) são em inglês, com 6–35 M. **HIPÓTESE:** o público pt-BR limita o que 100 M por canal exige. Não testado. | estudo §2; `analise/escopos/cartoon.md` | **E12** (opcional, depois do Lote 1) |
| H5 | **Sem critério de pivô.** D-4b encerra a exploração, mas nada diz o que fazer se os números não subirem. | v4 §9 | **C18** |
| H6 | **Ruído medido de graça:** o fatorial tem 6 repetições por célula (48 vídeos ÷ 8 combinações); a variação *dentro* de cada célula dá o ruído real do lote, então **não é preciso** um teste A/A à parte. Usar isso na reestimativa aos 16 vídeos. | lote §2, §7 | (nota no lote) |
| H7 | **Falha de post sem alarme.** O `vf agenda` registra "falhou" em disco, mas ninguém olha. Um post perdido no horário vira buraco no desenho do lote. | `agenda.rs` | **C15** |

### Itens novos
| # | Ação | Dono | Esf. | Aceite | Depende |
|---|---|---|---|---|---|
| **C15** | **Saúde da autenticação e dos posts:** (i) conferir no Google Console o status do app OAuth e a data de expiração do refresh token; (ii) se for 7 dias, **reautenticar as contas do lote a cada 6 dias** (calendário) até haver alternativa, e nunca deixar post agendado depois do vencimento; (iii) rotina diária: `vf auth status` + `vf agenda list` com alerta para qualquer "falhou" ou token perto de vencer; (iv) reprocessar posts falhos com `vf agenda retry`. | Produção + dono | P | Nenhum post do lote falha por token; alerta em < 24 h | — |
| **C16** | **Economia por vídeo:** custo por vídeo (tokens, minutos de máquina, minutos do dono), custo por 1.000 views e por expansão; teto de custo por vídeo exploratório; receita por mil views só medida depois do YPP (não estimar antes). | Métricas | M | Planilha por lote; decisão de continuar/parar com custo ao lado | 0.1 |
| **C18** | **Critérios de go/no-go e pivô** nos dias 10, 30 e 90: (i) dia 10: passar ao Lote 2 só se o desvio medido e a produção permitirem concluir algo; (ii) dia 30: se a mediana de views, o hook rate e a taxa de expansão não tiverem saído da base (mediana 1.250 views, hook ~63%, 17%), rever a premissa de formato/tema/idioma antes de gastar mais; (iii) dia 90: M1 (3 M, 500 inscritos) atingido ou plano revisto. Números exatos a definir pelo dono. | Diretor + dono | P | Três reuniões de decisão com os números do `factory_resultados` | C0 |
| **C19** | **Pipeline de temas e pesquisa:** fila de pauta com ≥ 2 semanas de temas aprovados; geração de temas além do banco do kit (por bloco e por fato novo); dedup contra todos os vídeos já publicados; minutos de pesquisa/fontes por vídeo medidos como gargalo. | Pauta + Pesquisa | M | 48 temas do Lote 1 aprovados antes do dia 1; zero repetidos | C5 |
| **E12** | **Idioma/mercado** (opcional, só depois do Lote 1 e com decisão do dono): versão do vídeo vencedor em outro idioma (inglês) para medir se o público e o tamanho dos acertos mudam. Depende de como publicar (faixa de áudio extra ou canal separado: **não verificado**). | Diretor + dono | — | Decisão por escrito; 5 pares comparáveis | Lote 1 |

### Em aberto no plano (organização)
- O plano v4 é um **adendo** sobre a v3, e há três documentos de apoio (`estudo-shorts-proprios-2026-11.md`, `LOTE-1-exploracao.md`, `prompt-rework-factory.md`). Se for entregar a alguém, vale consolidar numa **v5 única** com uma página "o que fazer na segunda-feira".
- Varredura de consistência feita em 26/11: não restam referências a `Lote 1H`, perfil por canal ou voz nos documentos.
