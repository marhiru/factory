# Plano Mestre v5: rework da Video Factory (documento único)

Data: 26/11/2026. Substitui o Plano Mestre v3 (outro modelo), o v4 e o Lote 1 (arquivados em `ref/historico/`). Este é o plano em vigor.
Níveis de confiança em todo número: **FATO** (medido, conferível), **HIPÓTESE** (padrão em n pequeno), **EXTERNO** (fonte de fora, não verificada na nossa conta), **v3** (informado pela v3, não reverificado aqui).
Anexos que continuam fora deste arquivo: dados completos em `ref/estudo-shorts-proprios-2026-11.md`; agenda randomizada em `ref/lote1/agenda-principal.csv`.

---

## 0. Resumo executivo

**Objetivo de negócio:** monetizar os canais `principal` e `history-in-minutes` (YPP) e crescer até **100 milhões de views em 90 dias por canal**.
**Onde estamos (FATO, 6 Shorts):** mediana de 1.250 views por vídeo; 1 vídeo em 6 expandiu (Brasil, 6 mil views); inscritos 18 e 10.
**Dois problemas, duas trilhas:**
- **Trilha C, Crescimento e Copy (nova):** 5 de 6 vídeos morrem no teste inicial de ~1,2 mil views. Falta medir audiência por vídeo, testar copy com uma variável por vez e reagir ao vencedor.
- **Trilha Q, Qualidade de produção (v3, com escopo reduzido):** o vídeo `cartoon-3d` chega abaixo do nível e refinar custa muitas rodadas (no `a4`, p1 r3–r9 e p2 r10–r14; 4 renders descartados por defeito de câmera descoberto no export).
**Decisões de escopo do dono (26/11):** `cartoon-3d` continua nos canais; só o `principal` varia formato; perfil padrão da fábrica e voz estão fora do plano; lote de 5 vídeos/dia; publicação pelo `vf agenda`.
**Primeiras duas semanas:** ações do dono (cota da API, OAuth, capturas do Studio) → autópsia do Brasil e 3 vídeos vizinhos → **Lote 1** (48 vídeos no `principal`, 10 dias) → análise e decisão go/no-go.
**Honestidade sobre a meta:** 3 M por canal em 90 dias exige ~1,6× a média atual a 10 vídeos/dia (alcançável); 10 M exige 5,4×; **100 M exige 54×** e nenhum dado nosso mostra como chegar lá: é horizonte, não plano de 90 dias.

---

## 1. Meta e aritmética

### 1.1 Regras oficiais (EXTERNO, páginas de ajuda do YouTube, 26/11/2026; os termos mudam em 1/2/2027: reconferir)
- **YPP completo** (divisão de receita de anúncios): 1.000 inscritos + 4.000 horas em 12 meses **ou 10 M de views públicas de Shorts em 90 dias**. https://support.google.com/youtube/answer/72851
- **Faixa expandida** (Brasil elegível): 500 inscritos, 3 uploads em 90 dias e 3.000 horas em vídeo longo **ou 3 M de views de Shorts em 90 dias**; **não** dá divisão de receita de anúncios. https://support.google.com/youtube/answer/13429240
- Cumprir o limite não inscreve sozinho (é preciso solicitar); sem strikes e com verificação em 2 etapas.
- **Política de conteúdo inautêntico:** conteúdo feito de um molde com pouca variação entre vídeos, ou facilmente replicável em escala, pode ser inelegível. https://support.google.com/youtube/answer/1311392
- **Divulgação de conteúdo sintético:** exigida quando o conteúdo realista pode ser confundido com real; conteúdo claramente irreal/animado fica isento. https://support.google.com/youtube/answer/14328491

### 1.2 Meta do dono
**100 M em 90 dias por canal** = 1,11 M views/dia por canal. Marcos:

| Marco | Por canal em 90 dias | Condição |
|---|---|---|
| **M1** | 3 M de views de Shorts, 500 inscritos, ≥ 3 uploads | faixa expandida (sem divisão de anúncios) |
| **M2** | 10 M de views de Shorts, 1.000 inscritos | YPP completo |
| **M3** | 100 M | horizonte; só se M2 estabilizar com taxa de acertos medida |

### 1.3 Quanto cada vídeo precisa render (conta, não previsão)
Média atual = **2.050 views/vídeo** (mediana 1.250).

| Vídeos/dia por canal | 3 M | 10 M | 100 M |
|---|---|---|---|
| 1 | 33.333 (16×) | 111.111 (54×) | 1.111.111 (**542×**) |
| 5 | 6.667 (3,3×) | 22.222 (11×) | 222.222 (108×) |
| 10 | 3.333 (**1,6×**) | 11.111 (5,4×) | 111.111 (**54×**) |
| 20 | 1.667 (0,8×) | 5.556 (2,7×) | 55.556 (27×) |

- 100 M a 10 vídeos/dia: base de 900 × 1.250 = 1,1 M; os ~99 M restantes vêm de acertos: 99 de 1 M (11% dos vídeos), 20 de 5 M (2,2%) ou 10 de 10 M (1,1%). Um acerto de 1 M é **167× o nosso melhor vídeo**; de 10 M, 1.667×.
- Repetir a economia do Brasil (17% dos vídeos em ~6 mil) a 10/dia dá ~1,84 M por canal: falta ~1,6× para o M1.
- **Inscritos não são o gargalo** nessas escalas: a 0,21% das views, 500 inscritos pedem ~240 mil views e 1.000 pedem ~475 mil (conversão caiu com o alcance: Brasil 0,37% → 0,17%).
- **Volume é o motor de aprendizado** (§7): sem dezenas de vídeos por braço, nada se conclui.

---

## 2. Decisões do dono

| # | Decisão | Onde entra |
|---|---|---|
| D-1 | A referência `PL-Yro2meY4` (16,7 M views, outro canal) é o padrão de qualidade em **todos** os aspectos (câmera/movimento, animação, correspondência, feedback sensorial). **Escopo reduzido nesta v5** (§5, princípio 3): vale para a produção premium `cartoon-3d`; entra como experimento E9; não bloqueia a exploração. | Trilha Q; E9 |
| D-2 | Piloto da trilha Q: próximo short `cartoon-3d` do `principal`. **Mantida**; o Lote 1 corre em paralelo. | 0.2 |
| D-3 | Teto de revisão: bloqueantes sem teto; cosméticos até 2 rodadas (3ª só com motivo). | 2.7 |
| D-4 | Encerramento da trilha Q: ≤ 1 rodada por defeito por peça em 3 vídeos seguidos. **D-4b (nova):** critério de audiência (§9). | §9 |
| D-5 | Render automático depois do `preflight`; aceite só acima de 15 min estimados. | 2.2 |
| D-6 | Prioridade da semana: Ondas Q0 + Q1 **e** Trilha C (C1–C4) na semana 1; Q2.1 só depois, para `cartoon-3d` promovido. | §10 |
| D-7 (26/11) | Os canais seguem em `cartoon-3d`; só o `principal` tem foco em vídeos que variam (o Brasil foi `mapas-3d`). **Perfil padrão da fábrica e voz estão fora do plano.** | escopo |
| D-8 (26/11) | Volume do lote: **5 vídeos/dia por canal**, com guarda de redução para 3 (§7.5). | Lote 1 |
| D-9 (26/11) | Publicação do lote **por fora**, pelo `vf agenda` (watcher), em vez do `publishAt` nativo. Conta `principal` marcada com `vf agenda local principal`; executor já ligado. | C14 |
| D-10 (26/11) | Meta de 100 M **por canal**. | §1 |

---

## 3. Ponto de partida (dados)

### 3.1 Produção (trilha Q) — **v3**, 26/11
| Métrica | Valor | Fonte |
|---|---|---|
| Rodadas no `a4` | p1: r3–r9; p2: r10–r14 (p2 publicada em 26/11) | `proj/a4/factory.yaml` |
| Renders descartados por defeito | 4 (p1 r6/r7 câmera; p2 r12/r13 câmera, caso 42) | idem |
| Rodadas por pedido do usuário | p1 r6 (coesão) e r9 (figurino) | idem |
| `factory.yaml` do `a4` | 18.991 B | `wc -c` |
| Leitura obrigatória do `cartoon-3d` | 197 KB (animação 72,9; análise 40,0; edição 33,2; assets 22,5; roteiro 18,8; canal 9,9) | `vf perfil leitura` |
| Caminhos de leitura quebrados | 20 de 63 em 4 dos 6 `factory.yaml` | varredura |
| `canal.yaml` | 0 de 3 canais | `grep` |
| Scripts | 99 próprios + 166 cópias instaladas (4 divergentes) | `find` + `cmp` |
| Render p1 / p2 | ~9,7 min / ~18 min | v3 |
| Tokens por vídeo | sem medição | — |

Causas (v3): (1) defeito descoberto depois do render caro; (2) medidores globais confundem câmera, atuação, legenda e FX (caso 42); (3) limite fixo contra artefato que mudou (raio de contato × saia nova); (4) estado e histórico misturados; (5) sem identidade de canal em arquivo. Não são causa: o modelo (Opus 5.5 e ainda r6→r14) nem a falta de texto nas skills.
`fluidez.py` v2 (câmera separada, legenda e cortes fora): `PL-Yro2meY4` 25,3% câmera parada, energia do ator 0,72; `a4` p1 r9 18,7% e 1,51; p2 r14 14,6% e 1,39. Leitura: o `a4` tem ~2× o movimento próprio; não há evidência de "articulação 6× pior".

### 3.2 Audiência (trilha C) — FATO, Studio e Analytics de 24–26/11

| Vídeo | Canal / perfil | Dur. | Views | Hook rate (Studio) | Tempo assistido (todas as views) | Inscritos |
|---|---|---|---|---|---|---|
| **Brasil** `xTA8sc7RC4Y` | principal / `mapas-3d` | 32 s | **6.000** | **68,5% → 77,2%** | **60%** | 10 |
| Terra | principal | 100 s | 1.300 | 56,8% | 28% | 7 |
| Peste Negra | history / cartoon | 67 s | 1.100 | 50,7% | 39% | 0 |
| Festa do império | history / cartoon | 111 s | 1.000 | 64,2% | 44% | 3 |
| Maria Antonieta 1 | history / cartoon | 55 s | 1.700 | 64,2% | 37% | 4 |
| Maria Antonieta 2 | history / cartoon | 64 s | 1.200 | 61,4% | 33% | 2 |

**Método (corrigido):** *tempo assistido = horas ÷ views ÷ duração (todas as views)*. O `averageViewPercentage` da API conta só as visualizações **engajadas** (43–55% das views). Comparar as duas bases já gerou uma conclusão errada neste projeto.

Padrões:
1. **Teste inicial de tamanho parecido (FATO):** cada vídeo recebeu ~1.000–1.430 views nas primeiras 4 h (~300–360/h) e depois caiu a quase zero. Só o Brasil teve **2ª onda**: pausa de ~9 h, retomada de manhã, 350–700 views/h, fim em ~6.000 em ~24 h (1.310 views no dia 1; 5.945 acumuladas no dia 2).
2. **O que expandiu (FATO + HIPÓTESE):** o Brasil tem o maior hook rate (68,5% quando começou), o maior tempo assistido e a menor duração. **HIPÓTESE:** existe um limite de "visto × deslizou" perto de 66–70% para passar do teste (n=1 expansão). **EXTERNO:** o YouTube não publica limite oficial; guias de terceiros citam 70–79% como aceitável e 80%+ como forte.
3. **Curva do Brasil (Analytics):** 129% no início (replays), 117% aos 3 s, 95% aos 8 s, 79% aos 15 s, 63% aos 28 s, 41% aos 31 s; 39% chegam ao fim. Maior queda em 3 s: **-17 pts em 5–8,5 s** (beat de contexto: "Hoje o país é o maior exportador…") e **-18 pts em 28–31 s** (pergunta final + "Comenta aí!"). Retenção relativa: mínimo 0,45 aos 5–10 s, 0,77 no fim: ponto fraco na costura; o meio (números em rajada) é forte.
4. **Costura (FATO nos 4 vídeos com curva):** a maior queda cai entre 2 e 11 s, quando a 1ª frase acaba e entra o contexto (Terra -27 pts aos 6–10 s; Peste -9/-9 aos 2 e 5 s; Festa -11 aos 6,7 s; Brasil -17). Os virais que a fábrica estudou também têm esse beat e escalaram, então a costura **não explica sozinha** a falha (causa é HIPÓTESE).
5. **Recompensa:** Brasil, um dado novo a cada ~4 s; Terra, 55 s de catástrofe antes da resposta (16% chegam ao fim); Peste e Festa seguram a atenção com lacunas e curas que falham. Maria 1 termina em cliffhanger de "parte 2"; Maria 2 termina sem entregar a resposta que o título promete (HIPÓTESE: promessa quebrada custa retenção).
6. **Interação:** comentários por view Festa 0,82% · Terra 0,30% · Peste 0,25% · Brasil 0,08% (o de mais alcance, o mais baixo). **Compartilhamentos ≈ 0** em todos (Brasil 0, Terra 1, Peste 1, Festa 0): a expansão veio do feed (97,7% Feed dos Shorts), não de share.
7. **Conversão:** 26 inscritos em ~12.300 views = 0,21%.
8. **Ritmo da fala:** Peste 214 wpm, Brasil 167, Terra 166, Festa ~148: o Brasil estourou a 167 wpm, então ritmo não explica sozinho.
9. **Mercado (FATO + HIPÓTESE):** 92–96% das views são do Brasil; os virais estudados (A–D e `PL-Yro2meY4`) são em inglês, com 6–35 M. Se o público pt-BR limita o teto é HIPÓTESE.

### 3.3 O que NÃO se confirmou (não virar regra)
Frame 0 sem assunto, 1ª frase sem número, ritmo em wpm, emoji + texto no 1º segundo e fecho de 0,5 s (o Brasil tinha tudo isso e chegou a 77%). "O `principal` ganha no deslize e o `history` no meio" (retirada: na base de todas as views o Brasil lidera nos dois). Leitura do cartão `trafego_48h` do Studio como origem de vida inteira (é a janela dos últimos 48 h).

---

## 4. Diagnóstico da v3 (auditoria) e lacunas

| # | Achado | Veredito |
|---|---|---|
| A1 | As metas da v3 medem produção; nenhuma mede audiência ou chegada ao YPP. | Confirmada |
| A2 | Contradição: a v3 trata regra de outro canal como hipótese (princípio 5) mas torna `PL-Yro2meY4` padrão obrigatório com 44 requisitos (D-1). O único vídeo que expandiu foi `mapas-3d`, sem trava de acabamento. | Confirmada (sem prova causal em nenhum sentido) |
| A3 | Copy (gancho, beat 2, payoff, fecho, promessa do título) não tem dono, gate nem experimento. | Confirmada |
| A4 | Vazão: o piloto da v3 é `cartoon-3d` (`render_s_por_s` 6,0; render real 10–18 min) num canal com 2 vídeos. | Confirmada |
| A5 | "≤ 1 rodada por defeito em 3 vídeos" mede eficiência, não ensina o que causa expansão. | Confirmada |
| A6 | A v3 não define a tabela de audiência, a base de cálculo nem as capturas 1 h/3 h/24 h. | Confirmada |
| A7 | 44 requisitos de um único vídeo e ~35 itens em 5 ondas, sem teste de que o acabamento mova retenção. | Parcial: pode importar, não foi testado |
| N1 | **Risco de política:** conteúdo produzido em massa/repetitivo; a v3 padroniza (biblioteca, catálogo, playbooks) para 20+ vídeos/dia. | Novo, alto |
| N2 | **Divulgação de conteúdo sintético:** strike bloqueia o YPP; decisão de rotular é do dono, o plano registra o risco. | Novo |
| N3 | Só 1 vídeo expandiu; piloto caro num canal sem sinal gasta a única tentativa. | Novo |
| N4 | Hook rate depende do Studio capturado pelo usuário: não escala a 10–20 vídeos/dia. | Novo |
| N5 | Parte I e Parte II da v3 divergiam; a Onda 2 depende de 2.0 (só `cartoon-3d`). | Resolvido nesta v5 |
| N6 | Compartilhamentos ≈ 0 (inclusive no que expandiu): share não é alavanca nestes dados. | Novo |
| G1 | Sem protocolo para vencedor: o Brasil expandiu em 24/11 e o `principal` não publicou depois. | Novo |
| G4 | Estimativa de render inconsistente: `perfis.yaml` 4,0 s/s (`mapas-3d`) × kit 6–8 s/s. | Novo |
| G5 | O fecho que o kit prescreve ("Comenta aí! / Siga @canal") coincide com -18 pts aos 28–31 s; não dá para separar de deslize de fim de vídeo. | Novo |
| G7 | A pauta usa julgamento (nota 0–10) e não aprende com o resultado. | Novo |
| G8 | A gramática visual do `mapas-3d` é fixa: risco de conteúdo repetitivo. | Novo |
| G9 | Cadência desconhecida: não sabemos se vários vídeos no mesmo dia dividem o teste inicial. | Novo |
| G10 | Poder estatístico baixo para o que importa (§7.3). | Novo |
| H1 | **O login do YouTube expira e pode derrubar o lote** (§8, C15). | Novo, alto |
| H2 | Sem modelo de custo por vídeo nem de retorno. | Novo |
| H3 | Oferta de temas limitada: 450 temas em 90 dias por canal contra ~35 ideias no banco do kit. | Novo |
| H4 | Teto de mercado pt-BR (HIPÓTESE). | Novo |
| H5 | Sem critério de pivô. | Novo |

---

## 5. Princípios e precedência

Precedência em conflito: **decisões do dono > evidência de audiência medida > requisitos de qualidade > este plano > documentos arquivados**.
1. **A meta manda:** todo item declara a métrica de audiência ou de custo-por-tentativa que move. Item sem isso é adiado ou justificado.
2. Reduzir retrabalho antes de cortar contexto; nenhum item reduz o QA de entrega (estrito mantido).
3. **Acabamento é hipótese até medido.** D-1 vale para a produção premium `cartoon-3d`; não bloqueia a exploração e é testado (E9).
4. **Uma variável por vez**, com regra de decisão escrita antes de publicar.
5. **Mesma base de cálculo sempre:** tempo assistido sobre todas as views; nunca misturar com `averageViewPercentage` da API.
6. **Nenhuma regra vira trava sem validação.** Avisos de copy não reprovam; só estrutura mínima reprova (lição do Brasil: a trava de roteiro que reprovaria o vídeo vencedor).
7. Checagem nova só entra com self-test e prova contra um caso real do `a4`; medidor global não decide sozinho (separar câmera, ator, legenda e FX).
8. **Variação é requisito**, não acidente (N1).
9. Nada substitui ver e ouvir no tamanho do celular.

---

## 6. Trilha C: Crescimento e Copy (nova)

Dono geral: **Diretor de canal**. Execução: roteirista, métricas e revisor independente. Corre desde a semana 1, em paralelo à trilha Q.

### 6.1 Itens
| # | Ação | Dono | Esf. | Aceite | Depende |
|---|---|---|---|---|---|
| **C1** | **Tabela `factory_resultados`** (uma linha por vídeo): canal, perfil, duração, data/hora, hook rate em 1 h/3 h/24 h/72 h (Studio), views em 4 h/24 h/72 h, tempo assistido (todas as views), `engagedViews ÷ views`, queda máxima da curva (s e pts) em 2–11 s e nos 3 s finais, retenção relativa, expansão (definição abaixo), curtidas/comentários/inscritos por view, **variáveis de copy (C4)**, custo (tokens, minutos de máquina e do dono: junto com 0.1). **Expansão:** ≥ 2× as views das 4 primeiras horas, depois da 6ª hora. | Métricas | M | 6 vídeos históricos preenchidos; toda publicação nova gera uma linha | — |
| C2 | **Destravar a coleta:** reautenticação do `principal` feita em 26/11 (curva do Brasil obtida). Restam: capturas do Studio em 1 h/3 h/24 h (feitas **pelo usuário**) e curvas das Marias 1 e 2 depois de 72 h. | Métricas + usuário | P | hook rate por coorte e curvas no C1 | usuário |
| C3 | **Indicador via API:** testar se `engagedViews ÷ views` acompanha o hook rate do Studio (4 pontos: Brasil 61% × 77,2%, Festa 55% × 64,2%, Terra 55% × 56,8%, Peste 43% × 50,7%): a ordem se mantém, a diferença absoluta varia de 2 a 16 pts. Serve como **indicador de ordem**, não substituto; confirmar em ≥ 10 vídeos. | Métricas | P | correlação medida; decisão registrada | C1 |
| C4 | **Variáveis de copy** em `copy.json` junto do projeto (`roteiro.json` no `mapas-3d`; `beats.json` nos demais): `abertura`, `stake_nacional`, `numero_na_1a_frase`, `beat2`, `ritmo_recompensa_s`, `posicao_da_resposta_pct`, `fecho`, `promessa_titulo_entregue`, `duracao_s`, `wpm`, `serie`. Preenchidas pelo roteirista, conferidas pelo revisor. | Roteirista | P | 100% dos roteiros; `roteiro-check-short` valida | C1 |
| C5 | **Backlog e agenda de experimentos** (§6.2) com randomização de qual tema recebe qual braço. | Diretor | M | Lote 1 publicado | C1, C4 |
| C6 | **Registro de regras** (`regras-copy.yaml`): cada regra com status (`hipotese`/`candidata`/`regra`/`descartada`), evidência (ids), efeito, n, data, critério de revisão. As skills (`ganchos.md`, `short.md`, `roteiro-check-short`) só tratam como **regra** o que está `regra`; o resto vira aviso. Revisão a cada 20 vídeos. | Diretor + Métricas | M | Regras de gancho atuais classificadas como hipótese | C1 |
| C7 | **Pauta calibrada por dados:** os 5 critérios de `pauta.md` são julgamento; acrescentar `stake_nacional`, `numero_concreto` e `resposta_entregavel_em_≤40s` como **hipóteses medidas** (só reordenam a fila). Registrar nota prevista × resultado. | Pauta | M | correlação a partir de 30 vídeos | C1 |
| C8 | **Promessa do título entregue**, checagem do revisor independente (caso Maria 2). Aviso, não bloqueio. | Revisor | P | item no checklist | C4 |
| C9 | **Anti-padronização** (N1): índice de diversidade nos últimos 30 vídeos por canal (estruturas, aberturas, esquemas visuais, formas de fecho); teto de ~40% de repetição do mesmo molde (fora dos fatores controlados); cada vídeo com elemento de valor próprio (fato novo, ângulo, análise) no briefing; revisar a política oficial a cada 90 dias. | Diretor | M | índice no painel; relatório mensal | C1 |
| C10 | **Risco de divulgação de conteúdo sintético:** por perfil, anotar se o conteúdo é "claramente irreal/animado" ou "realista"; conferir a página oficial antes de cada pedido de YPP. A decisão de rotular é do dono. | Diretor + dono | P | tabela perfil × risco | — |
| C11 | **Séries:** "parte 2" é experimento (E4), nunca padrão (Maria 2: 1.200 views < Maria 1: 1.700, n=1). | Diretor | P | ≥ 5 séries comparadas | C1 |
| **C12** | **Protocolo de vencedor.** Gatilho: expansão (definição do C1). Em 24 h: autópsia (curva, comentários, termos de busca, horário, variáveis de copy) e produção de **3 vídeos vizinhos** com a mesma estrutura e fatos novos; medir se a estrutura replica. Primeiro caso: **o Brasil** (já passou do prazo). | Diretor + Métricas | P | 3 vizinhos publicados e medidos | C1 |
| C13 | **Rotina de medição diária:** sessão única do usuário às 24 h (captura do Studio dos vídeos do dia anterior), Analytics às 72 h e 7 d, tudo no C1. | Métricas + usuário | P | linha completa por vídeo do lote | C1, C2 |
| **C14** | **Publicação por agenda local (D-9):** conta `principal` marcada com `vf agenda local principal`; `vf publish <mp4> platform=yt account=principal at=…` entra na fila e o executor (a cada 5 min, **já ligado**) sobe o vídeo como público na hora. O vídeo e a pasta do projeto não podem ser movidos até lá; o Mac precisa estar ligado. `local=0` força o `publishAt` nativo; `vf agenda local principal off` desliga. Implementado em 26/11 (`tools/vf/src/agenda.rs`, `platform.rs`), testado enfileirando e cancelando; 61 testes passam. **Ressalvas:** agendar por fora muda como o vídeo sobe, **não o que o YouTube avalia** (política de conteúdo repetitivo, C9); vale para qualquer post agendado do `principal`; **cota da API (EXTERNO):** padrão de 10.000 unidades/dia por projeto e o custo de um upload aparece como 100 ou 1.600 unidades conforme a página oficial; a 1.600 seriam ~6 uploads/dia por projeto e o lote faz 5 por canal: **conferir a página de Cotas do Google Console antes do dia 1**. | Produção | P | 5 posts/dia sem falha; `vf agenda list` sem "falhou" | cota verificada |
| **C15** | **Saúde da autenticação e dos posts:** (i) conferir no Google Console o status do app OAuth e a validade do refresh token; (ii) se for 7 dias, **reautenticar as contas do lote a cada 6 dias**; (iii) rotina diária `vf auth status` + `vf agenda list` com alerta para qualquer "falhou" ou token perto de vencer; (iv) reprocessar com `vf agenda retry`. **Evidência:** o token do `principal` falhou (`invalid_grant`) entre 24 e 26/11, ~7–9 dias depois da 1ª autorização (17/11), e foi renovado em 26/11 20:56. **EXTERNO (fóruns):** apps OAuth em "Testing" têm refresh token de 7 dias; "In production" evita, mas para escopos sensíveis exige verificação. **Não verificado:** o status do seu app. Se for 7 dias, o token atual vence por volta de **3/12**, no meio do Lote 1. | Produção + dono | P | nenhum post falha por token; alerta em < 24 h | — |
| C16 | **Economia por vídeo:** custo por vídeo (tokens, máquina, minutos do dono), custo por 1.000 views e por expansão; teto de custo por vídeo exploratório; receita por mil views só medida depois do YPP (não estimar antes: **não verificado**). | Métricas | M | planilha por lote com custo ao lado do resultado | 0.1 |
| C17 | **Critérios go/no-go e pivô** (dias 10, 30 e 90): (i) dia 10: passar ao Lote 2 só se o desvio medido e a produção permitirem concluir algo; (ii) dia 30: se mediana de views, hook rate e taxa de expansão não saírem da base (mediana 1.250, hook ~63%, 17%), rever a premissa de formato/tema/idioma antes de gastar mais; (iii) dia 90: M1 atingido ou plano revisto. Números exatos pelo dono. | Diretor + dono | P | três reuniões de decisão com os dados do C1 | C1 |
| C18 | **Pipeline de temas e pesquisa:** fila de pauta com ≥ 2 semanas de temas aprovados; geração de temas além do banco do kit; dedup contra todos os vídeos publicados; minutos de pesquisa/fontes por vídeo medidos como gargalo. | Pauta + Pesquisa | M | 48 temas do Lote 1 aprovados antes do dia 1; zero repetidos | C7 |

### 6.2 Experimentos (uma variável, regra de decisão antes de publicar)
Limites de medição (conta): cada vídeo recebe ~1,0–1,4 mil views no teste inicial; com hook rate ~65% o erro padrão é ~1,3–1,5 pts por vídeo e a diferença mínima detectável entre **dois vídeos** (80% de poder) é ~5–6 pts. O Studio não dá o hook rate como proporção simples (definição não oficial; a coorte muda com a hora).

| # | Experimento | Hipótese | Métrica primária | Guarda | Braços |
|---|---|---|---|---|---|
| E1 | **Beat 2** (3–10 s): descrição × aposta nova | a costura descritiva derruba a retenção (4 de 4 com curva perderam 17–27 pts em 2–11 s) | queda máxima em 2–11 s (Analytics, 72 h) | hook rate, duração | Lote 1 (F2) |
| E2 | **Abertura:** pergunta hipotética "nossa" × afirmação absurda (× data-e-cena, depois) | pergunta com stake próximo (Brasil 77%) > data-e-cena (Peste 51%) | hook rate 24 h | tempo assistido | Lote 1 (F1) |
| E3 | **Duração:** 30–40 s × 55–65 s | o curto sustenta mais tempo assistido | tempo assistido | views em 24 h | Lote 2 |
| E4 | **Resposta:** entregue × cliffhanger de parte 2 (`history-in-minutes`) | promessa não entregue custa retenção e views da parte seguinte | tempo assistido; views parte N+1 ÷ N | comentários | Lote 2 |
| E5 | **Ritmo de recompensa:** dado novo a cada ≤ 5 s × ≥ 8 s | recompensa frequente eleva o tempo assistido | tempo assistido | hook rate | Lote 1 (F3) |
| E6 | **Tema:** stake nacional/identidade × neutro (`principal`) | orgulho/identidade explica parte da expansão | hook rate e expansão | inscritos/view | Lote 3 |
| E7 | **Horário de publicação** (2 faixas fixas) | a 2ª onda do Brasil veio de manhã (07:00 BRT) | ocorrência de 2ª onda; views em 72 h | tamanho da 1ª onda | Lote 3 |
| E8 | **Fecho:** pergunta de dois lados com ≥ 2 s em tela × "comenta aí" curto | o pedido de ação tem pouco efeito (Brasil 0,08% de comentários) | comentários por view | tempo assistido | Lote 2 |
| E9 | **Acabamento (teste de D-1):** mesmo roteiro em perfil barato × `cartoon-3d` premium | o acabamento premium eleva retenção/expansão | tempo assistido e expansão | custo por vídeo | ≥ 10 pares |
| E10 | **Cadência:** 1 × 3 × 5 vídeos/dia no mesmo canal | vários vídeos no dia dividem o teste inicial | views em 4 h por vídeo; 2ª onda | — | Lote 3 |
| E11 | **Idioma/mercado** (opcional, depois do Lote 1, decisão do dono): vencedor em outro idioma | o público pt-BR limita o teto | views, tamanho dos acertos | custo | 5 pares; como publicar **não verificado** |

**Regra geral de decisão:** vira `regra` quando (i) o efeito na métrica primária supera o mínimo detectável do desenho, (ii) o sentido se repete em um 2º lote de 48 ou no `history-in-minutes`, (iii) há ≥ 20 vídeos por braço (≥ 93 para taxa de expansão) e (iv) a métrica de guarda não piorou. Direção certa mas abaixo do limiar: continua `hipotese`. Efeito invertido em dois lotes: `descartada`.

---

## 7. Lote 1 (detalhe)

### 7.1 Escopo
Lote **só do `principal`**, perfil `mapas-3d`, **48 vídeos em 10 dias** (5/dia). O `history-in-minutes` segue em `cartoon-3d` (§7.9). O lote responde quais de três escolhas de copy mudam hook rate, queda de retenção em 2–11 s e tempo assistido no formato que já expandiu. **Não** responde sobre viralidade em milhões, acabamento (E9), duração/fecho/tema/horário (Lotes 2 e 3). Cada vídeo continua sendo um vídeo publicável; não aumenta o QA de entrega.

### 7.2 Desenho: fatorial 2³ em blocos
Três fatores cruzados (8 combinações), 6 repetições por combinação. Todos os 48 vídeos informam os três efeitos (24 × 24 por fator).

| Fator | Nível A | Nível B | Métrica primária |
|---|---|---|---|
| **F1 Abertura** | `E_SE`: pergunta hipotética sobre algo próximo ("E se o Brasil parasse de vender comida?") | `AFIRMA`: afirmação com consequência concreta, sem pergunta ("Sem o Brasil, a China perderia 3 de cada 4 grãos de soja.") | hook rate em 24 h |
| **F2 Beat 2** (3–10 s) | `DESCREVE`: contexto/situação ("Hoje o país é o maior exportador de soja, café, açúcar e carne.") | `APOSTA`: nova consequência + alvo/imagem novos, sem frase de definição | queda máxima da curva em 2–11 s |
| **F3 Ritmo de recompensa** | `R4`: dado novo (número, lugar, entidade) a cada ≤ 5 s | `R8`: dado novo a cada ≥ 8 s, com frases explicativas entre eles | tempo assistido (todas as views) |

Baseline = a célula do Brasil publicado: (`E_SE`, `DESCREVE`, `R4`).
**Verificação de manipulação** (revisor, antes de publicar): F1: 1ª frase termina em "?" e começa com "E se" (`E_SE`), ou é declarativa com número/consequência concreta (`AFIRMA`). F2: `DESCREVE` = o beat de 3–10 s só situa; `APOSTA` = traz consequência nova **e** muda o alvo/câmera do mapa e não tem frase de definição. F3: contar os dados novos no roteiro: `R4` ≥ 0,20/s (≈ 7–8 em 35 s); `R8` ≤ 0,125/s (≈ 4–5). Vídeo fora do braço é reescrito, não reclassificado.
**Constantes:** `mapas-3d`; duração 33–40 s (≈ 80–95 palavras); voz e música como já são (fora do escopo); **mesmo fecho do Brasil** ("Você acha que…? Comenta aí!"), para testar fecho no Lote 2; descrição com fontes e 5 hashtags; tema com **stake nacional** em todos (E6 fica para o Lote 3).

### 7.3 Poder estatístico (conta)
Desvio entre vídeos observado: hook rate **8,9 pts**, tempo assistido **11,1 pts** (6 vídeos heterogêneos: provavelmente **superestima** o desvio de um lote controlado; reestimar aos 16 vídeos usando a variação *dentro* das células, que mede o ruído real sem teste A/A à parte).

| Vídeos por nível | Diferença mínima detectável (80% de poder): hook rate | tempo assistido |
|---|---|---|
| 24 (este lote) | 7,2 pts | 9,0 pts |
| 48 (96 vídeos) | 5,1 pts | 6,4 pts |
| 96 (192 vídeos) | 3,6 pts | 4,5 pts |

Se o desvio real for ~5 pts, os 48 vídeos detectam ~4 pts. **Expansão** (hoje 17%): 24 por braço só detectam 17% → 56%; 48, → 43%; 96, → 35%. O Lote 1 **não conclui sobre expansão**; registra-a como resultado exploratório. Seis testes (3 fatores × 2 métricas) elevam o risco de falso positivo: por isso **uma métrica primária por fator**.

### 7.4 Blocos de tema
Cada bloco tem 8 temas comparáveis em apelo, e cada tema recebe uma das 8 combinações por sorteio (semente 20261126, em `agenda-principal.csv`). Blocos: economia/comércio · território/fronteiras · comparação/ranking · "e se" hipotético · geografia física/recursos · curiosidade histórica com mapa. Critérios para entrar: nota da pauta ≥ 7; 2 fontes confiáveis; ligação a território/lugar (o formato exige mapa); sem repetir tema; `stake_nacional = sim`.

### 7.5 Agenda, cadência e guardas
- 5 vídeos/dia em 5 horários (08:00, 11:00, 14:00, 17:00, 20:00 BRT), com rodízio; o horário entra na análise como covariável.
- **Guarda de canibalização (dias 1–2):** FATO: cada vídeo isolado recebeu ~1,0–1,4 mil views em 4 h. Se com 5 por dia o teste inicial médio cair abaixo de ~600 views em 4 h, **reduzir para 3/dia** e estender o lote para ~16 dias.
- **Pausa de segurança:** parar e rever se o hook rate de 24 h ficar < 50% em 8 vídeos seguidos, ou se houver strike/aviso de política.
- **Publicação (D-9):** via `vf agenda` (C14).

### 7.6 Medição por vídeo
| Quando | O quê | Quem |
|---|---|---|
| Publicação | id, hora, célula (F1/F2/F3), bloco, tema, contagem de dados, palavras, duração | fábrica (`copy.json`) |
| T+4 h | views em 4 h | fábrica |
| **T+24 h** | **hook rate (Studio, acumulado) e views** | **usuário**, sessão diária única (`vf studio resumo`) |
| **T+72 h** | `engagedViews ÷ views`, tempo assistido (todas as views), curva (queda 2–11 s e 3 s finais, retenção relativa) | fábrica (`vf analytics video=… curva=1`) |
| T+7 d | views, inscritos, curtidas e comentários por view, expansão | fábrica |

Hook rate sempre no mesmo ponto (24 h): o valor muda enquanto o vídeo expande (Brasil: 68,5% → 77,2%). Esforço do usuário: ~5 abas/dia por canal; se não for sustentável, amostrar e usar C3 como indicador de ordem.

### 7.7 Análise e decisão
Modelo por métrica primária: `resultado ~ F1 + F2 + F3 + bloco + horário`, efeito de cada fator com intervalo de 95%. **Aos 16 vídeos:** medir o desvio real; se menor, o lote pode parar mais cedo; se maior, estender para 96. `candidata` = efeito maior que o mínimo detectável e intervalo de 95% sem zero; `regra` = `candidata` + replicação (2º lote de 48 ou `history-in-minutes`) + guarda sem piora. Resultados vão para `regras-copy.yaml` (C6).

### 7.8 Produção por vídeo e variação
Etapas do kit `mapas-3d`: tema → `roteiro.json` (fatos checados) → áudio → sincronizar → **prévia obrigatória** → render → capa, título, legenda e 5 hashtags. Render: `perfis.yaml` estima 4,0 s/s; a skill do kit diz 6–8 s/s: para 35 s, **2,3 a 4,7 min por vídeo**, ~25–50 min de render por dia a 10 vídeos; **medir no dia 1** e atualizar `render_s_por_s`. QA: `vf qa` estrito + prévia do kit (sem preflight: render curto). Aprovação de roteiros em lote (`vf lote aprovar`) com a verificação de manipulação.
**Variação contra padronização (N1):** cada vídeo com fato novo, fontes e ângulo próprios; variar dentro do kit cores por significado, trajetória de câmera, tipo de dado (contador, seta, pino, rio, região), número de cenas e forma narrativa (perda/ganho, comparação, hipótese); calcular o índice de diversidade (C9) ao fim; lote curto (10 dias), seguido de variação, não de repetição.

### 7.9 `history-in-minutes` (segue em `cartoon-3d`, D-7)
Sem lote paralelo de volume (render de 10–18 min por vídeo no `a4`). (1) **Registro:** todo vídeo novo leva as variáveis de copy (C4) e entra no C1, sem manipulação (análise observacional, com cautela). (2) **Replicação dirigida:** depois do dia 10, só os fatores `candidata` do `principal` são testados no canal, em ~16–24 vídeos no ritmo da produção. (3) E4 (resposta entregue × cliffhanger) no ritmo do canal. (4) E9 continua à parte.

### 7.10 Depois do lote
**C12 (vencedor)** vale a qualquer momento. **Lote 2:** E3 (duração) e E8 (fecho) no `principal`; E4 no `history-in-minutes`. **Lote 3:** E6, E7, E10. **Dia 10:** estender para 96 vídeos (se o desvio for alto), seguir ao Lote 2, ou rever formato se hook rate e expansão ficarem abaixo da base (C17).

### 7.11 Checklist do dia de lote
1. Aprovar roteiros do dia (F1/F2/F3 + fatos com fonte) → `vf lote aprovar`. 2. Áudio → sincronizar → prévia → corrigir avisos do motor. 3. Render → `vf qa` estrito → capa, título, descrição com fontes, hashtags. 4. Agendar com `vf publish … platform=yt account=principal at=…` (conta já passa pela agenda local); registrar a linha no C1. 5. Sessão de 24 h: capturar o Studio dos vídeos do dia anterior. 6. T+72 h: puxar a Analytics.

---

## 8. Trilha Q: Qualidade de produção (v3, com o escopo da v5)

Esforço: P (até meio dia), M (1–2 dias), G (3+). Situação: **Agora** (semanas 0–2), **Depois** (semanas 3–8), **Adiado** (depende de E9).
Vale para os perfis `cartoon-3d` (e os perfis de render caro). Mudança do perfil padrão da fábrica está **fora do plano** (D-7).

**Definições.** *Revisão* = nova rodada sobre uma peça já entregue (`rN`), por peça, classificada por causa: `defeito`, `pedido` (mudança de escopo do usuário) ou `externo`. *Render descartado* = render final completo que não foi promovido por defeito. *Tokens por vídeo* = soma de entrada + saída de todos os agentes até a entrega, com o modelo registrado.

### Onda 0: medir e definir
| # | Ação | Dono | Esf. | Aceite | Quando |
|---|---|---|---|---|---|
| 0.1 | Tabela OpenBot `factory_custos` **unida ao C1**: projeto, peça, etapa, rodada, causa, modelo, tokens in/out, minutos de render **e** colunas de audiência | Diretor | P | toda etapa do piloto gera 1 linha | Agora |
| 0.2 | Piloto duplo: próximo short `cartoon-3d` do `principal` (D-2), abrindo com a linha de base do §3.1, **e** o Lote 1 | Diretor `principal` | P | projeto aberto com `canal: principal` | Agora |
| 0.3 | Classificar retroativamente as rodadas do `a4` por causa | Diretor | P | lista p1/p2 com causa e evidência | Agora |
| 0.4 | Autorização do YouTube e retenção dos publicados (**feito para o `principal` em 26/11**; manter C15) | Métricas | P | curva cruzada com beats | Feito/C15 |

### Onda 1: fundação
| # | Ação | Dono | Esf. | Aceite | Quando |
|---|---|---|---|---|---|
| 1.1 | Corrigir os 20 caminhos quebrados; estender `toda_leitura_existe` aos `proj/*/factory.yaml`; `vf perfil leitura` avisa em stderr | Produção | P | 0 caminhos quebrados; teste falha ao renomear | Agora |
| 1.2 | Resumo por padrão em `vf analyze`, `vf diff`, `vf cortes conferir` (`--completo` preserva) | Produção | M | stdout < 1/5 do relatório; 61+ testes passam | Depois |
| 1.3 | `canais/<apelido>/canal.yaml` para `gta`, `history-in-minutes`, `principal`, **com metas de audiência, ponteiro para `regras-copy.yaml`, política de variação (C9) e risco de divulgação (C10)**; o resto `pendente` | Diretor por canal | M | projeto novo resolve identidade sem conversa anterior | Agora |
| 1.4 | `ref/pl-yro2mey4/notas.md`: requisitos **1–25** (gancho, ritmo, legenda, luz) com evidência ou `ausente`; requisitos 26–44 de acabamento só depois do E9 | Análise | M | nenhum requisito sem evidência; "Fórmula para copiar" e "Não copiar" | Agora (1–25); Adiado (26–44) |

### Onda 2: qualidade antes do render (só `cartoon-3d` e perfis caros)
| # | Ação | Dono | Esf. | Aceite | Quando |
|---|---|---|---|---|---|
| 2.0 | Reconciliar `camera-medida` do `cartoon-3d` com `PL-Yro2meY4` (a referência reprova 3 de 8 alvos: mediana 2,5 px/q contra 3,5–6; parados 6,6% contra ≤ 6%; 0 whips contra ≥ 1 por 15 s). Proposta: mediana 2–6, parados ≤ 8%, whips opcionais, glides mantidos (22–38 f, pico ≤ 22, simetria 0,4–0,6). Só com self-test e depois de E9 indicar valor; até lá a trava atual continua | Análise + Animação | M | referência passa; casos r6/r7 e caso 42 continuam detectados | Depois |
| 2.1 | **`vf preflight`** na prévia integral: `camera.py --confere` **com segmentação do caso 42**, `camera-vs-ator.py` quando reprovar, contatos, `edl-check`, `trilha-analise`. Escopo: perfis cujo render custa ≥ ~3 min; nos baratos, aviso | Produção + Animação | G | reproduz p2 r12: reprova por câmera só se o fundo mudou | Depois |
| 2.2 | Render final e `vf export` bloqueados sem `preflight` aprovado da mesma revisão (hash do código); D-5: render automático depois do preflight, aceite acima de 15 min estimados | Produção | M | export com prévia reprovada falha com motivo | Depois |
| 2.3 | Raio de contato derivado do figurino atual | Animação | M | caso r9: 0,36 m deixa a saia passar, raio novo pega sem falso positivo | Depois |
| 2.4 | Checagens nomeadas com JSON (comando, limite, resultado, hash): `camera-limpo`, `camera-legendado`, `camera-pareado`, `contatos-raio-roupa`, `coerencia-beats` (`gesto-com-alvo` adiado) | Produção + Animação | G | cada caso do `a4` (r6, r8, r9, r11, 33, 42) mapeia para uma checagem ou pendência | Depois |
| 2.7 | Teto de revisão (D-3): bloqueantes (coerência, câmera, contatos, legenda, áudio) sem teto; cosméticos até 2 rodadas, 3ª com motivo; depois viram nota | Diretor | P | classificação auditável | Agora |
| 2.8 | Sincronia de áudio como trava: correlação áudio export × mix e desvio de sync com limite explícito (no `a4` foi aceita 0,9997 sem limite escrito) | Edição | P | limite em `perfis.yaml > travas`; `vf qa` reprova fora | Depois |
| 2.10 | Exceções de QA com validade: motivo, evidência, data, reavaliação se a métrica cair | Diretor | P | `qa_excecoes` com data; exceção vencida reprova | Depois |
| 2.0b, 2.5, 2.6, 2.9 | Checagens 42–44 (vida de cenário, reação ancorada, reação a estímulo), trava `detalhe-trabalhado` (req. 26–33 + 41–44), vocabulário obrigatório de assets, identidade do elenco entre peças | Análise/Assets/Animação | G/M | — | **Adiado** até E9 provar que o acabamento move retenção |

### Onda 3: reuso e estado enxuto
| # | Ação | Dono | Esf. | Aceite | Quando |
|---|---|---|---|---|---|
| 3.1 | Promover para `skills/*/scripts/` os scripts do `a4` que são gerais; `override/` com motivo; `vf doctor` avisa divergência (ferramenta, não conteúdo) | Produção | G | self-tests passam; diff de cada cópia revisado (r9, r11, caso 33) | Depois |
| 3.2 | `factory.yaml` com estado < 4 KB + `historico.md`; `vf historico nota=`; nenhuma etapa lê o histórico por padrão | Produção | M | `a4` migrado sem perder referência | Depois |
| 3.3 | Catálogo de cenas `cartoon-3d` dos casos r6–r14 (plano, câmera, âncora de contato, gesto, armadilhas, figurino) **com variantes obrigatórias e limite de reuso (C9)** | Animação | M | um beat do `a4` refeito pela receita passa no preflight | Depois |

### Onda 4: extração e aprendizado
| # | Ação | Dono | Esf. | Aceite | Quando |
|---|---|---|---|---|---|
| 4.1 | Assinatura de ritmo por vídeo (cortes/min, ASL, WPM, lead, pausas, energia do ator) **mais as variáveis de copy do C4** | Análise | M | vetor para referência, p1 e p2 | Depois |
| 4.2 | `vf analyze` + `fluidez.py` no vídeo publicado, ao lado da retenção (loop publicado → retenção → beat → regra) | Análise + Métricas | P | **subido para Agora** | Agora |
| 4.3 | Calibrar limites de `fluidez.py` com ≥ 2 referências do mesmo perfil e ≥ 2 produções aprovadas; até lá, sem limite | Análise | M | taxa de falso positivo medida | Depois |
| 4.4 | `vf diff` aponta a regra violada; cada diff vira candidato em `regras-copy.yaml`, **nunca regra direta** | Produção | G | regra marcada como hipótese até a métrica confirmar | Depois |
| 4.5–4.7 | Camadas invisíveis de áudio por beat; continuidade entre peças; microextração seletiva | Edição/Análise | M/G | — | **Adiado** |

### Onda 5: modelo e escala
| # | Ação | Dono | Esf. | Aceite | Quando |
|---|---|---|---|---|---|
| 5.1 | Leitura em duas camadas: índice de 10–20 linhas por skill; `vf perfil leitura` separa `nucleo` e `consulta` | Diretor + Produção | G | leitura obrigatória < 150 KB sem perder regra dos casos r6–r14 | Depois |
| 5.2 | Playbooks por canal ("se X, faça Y" + evidência), **só com regras de status `regra`** | Diretor por canal | M | mesma decisão em 3 vídeos já produzidos | Depois |
| 5.3 | Paralelismo, fila com `render_s_por_s` medido e `vf lote dia` entre canais (sustenta 10–20 vídeos/dia) | Produção | M | tempo de parede por lote medido | **Subido para a Onda 2** |
| 5.4 | Reavaliar granularidade dos agentes, só com dados de 0.1 e aprovação do usuário | Diretor | P | decisão registrada | Depois |

---

## 9. Metas

### 9.1 Produção (v3, trilha Q)
| Métrica | Hoje (`a4`) | Meta | Mede em |
|---|---|---|---|
| Rodadas por defeito, por peça | estimativa a confirmar em 0.3: p1 ≈ 2; p2 ≈ 5 | ≤ 1 | 0.1 |
| Renders descartados por defeito | 4 | 0–1 | 0.1 |
| Caminhos quebrados | 20 | 0 | 1.1 |
| `factory.yaml` (estado) | 18,99 KB | < 4 KB | 3.2 |
| Leitura obrigatória `cartoon-3d` | 197 KB | < 150 KB sem perder regra | 5.1 |
| `canal.yaml` | 0 | 3 | 1.3 |
| Requisitos com evidência (1–25) | 0 | 25 de 25 | 1.4 |
| Tokens por vídeo | sem medição | medido; queda depois da Onda 2 | 0.1 |

Meta que encerra a trilha Q (D-4): ≤ 1 rodada por defeito por peça em 3 vídeos seguidos, a partir do piloto.

### 9.2 Audiência (trilha C; **propostas** a validar pelo dono, não promessas)
| Métrica (por canal) | Hoje | 30 dias | 90 dias |
|---|---|---|---|
| Hook rate mediano | 50–77% (~63%) | ≥ 65% | ≥ 70% |
| Tempo assistido mediano (todas as views) | 28–60% (~38%) | ≥ 40% | ≥ 50% |
| Vídeos que expandem | 17% | ≥ 20% | ≥ 30% |
| Views medianas | 1.250 | ≥ 2.000 | ≥ 3.500 |
| Views de Shorts em 90 dias | ~7,4 mil (`principal`) / ~5,0 mil (`history`) | — | ≥ 3 M (M1) |
| Inscritos | 18 / 10 | ≥ 100 | ≥ 500 (M1) |
| Comentários por view | 0,08–0,82% | medir | medir |

**D-4b (encerra a fase de exploração):** `factory_resultados` completo; ≥ 3 experimentos com decisão registrada; taxa de expansão e mediana de views medidas em ≥ 90 vídeos por canal. Só então decidir M2.

---

## 10. Cronograma das duas primeiras semanas

| Quando | O quê |
|---|---|
| **Dia 0 (dono)** | conferir cota de upload da API (Google Console); conferir status do app OAuth e validade do refresh token (C15); capturar no Studio as Marias 1 e 2; aprovar os 48 temas do Lote 1 (C18) |
| **Dias 0–1** | **C12 para o Brasil** (autópsia + 3 vizinhos); preencher o C1 com os 6 vídeos históricos; abrir 0.1–0.3; 1.1 (caminhos quebrados) |
| **Dias 1–10** | Lote 1 (48 vídeos, 5/dia); rotina C13/C15; **guarda de cadência nos dias 1–2**; reestimativa de variância aos 16 vídeos; medir o render real no dia 1 |
| **Em paralelo** | piloto `cartoon-3d` do `principal` (0.2) e Ondas 1 e 4.2 (Agora) |
| **Dia 10** | análise do Lote 1; decisão go/no-go (C17); atualizar `regras-copy.yaml` e as skills (`ganchos.md`, `roteiro-check-short`) |
| **Semanas 3–8** | Lote 2 (E3, E8; E4 no `history`), Onda 2 (2.1–2.4, 2.8, 2.10), Onda 3, replicação no `history-in-minutes` |
| **Dias 30 e 90** | reuniões de decisão (C17) |

---

## 11. Riscos

1. **Política de conteúdo repetitivo (N1, alto):** moldes fixos em volume podem tirar o canal do YPP. Mitigação: C9, variação por vídeo, revisão trimestral.
2. **Divulgação de conteúdo sintético (N2):** strike bloqueia o YPP. Mitigação: C10; decisão do dono com o fato.
3. **Login expirado e posts perdidos (H1):** o lote para no meio. Mitigação: C15.
4. **Cota de upload:** 5/dia/canal pode passar do limite do projeto. Mitigação: verificar antes do dia 1.
5. **Aprender com poucos dados:** hook rate com ±3 pts por vídeo e expansão com 17% de base exigem volume. Mitigação: regra de decisão do §6.2, `hipotese` por padrão.
6. **Efeito de coorte:** o hook rate subiu enquanto o Brasil expandia; comparar sempre no mesmo ponto (24 h e 72 h).
7. **Confundir expansão com viralidade:** o melhor vídeo teve 6 mil views; 100 M por canal exige acertos 167× a 1.667× maiores. Não vender como caminho garantido.
8. **Polimento prematuro:** gastar acabamento caro antes do E9.
9. **Dependências do usuário:** capturas do Studio, reautenticações, decisões C10/D-1.
10. **Trilha Q (v3):** `preflight` sem a lição do caso 42 reprova atuação como câmera; raio derivado do figurino pode esconder colisão (aceite exige reproduzir r9); limite de `fluidez.py` sem calibração gera falso positivo; separar histórico pode perder decisão vigente; índice de skill pode omitir regra (validar contra r6–r14); catálogo e playbooks podem endurecer o estilo; nada substitui ver e ouvir no celular.
11. **Oferta de temas (H3) e custo por vídeo (H2):** mitigação em C18 e C16.

## 12. O que preservar da esteira
Postos com dono único; revisor independente (quem faz não aprova); aprovação humana em lote; estado em `factory.yaml`; o vídeo nunca quebra entre passes; QA estrito na entrega; publicação em rascunho por padrão (exceção explícita do dono: o lote pelo `vf agenda`); captura do Studio só pelo usuário; avisos de copy sem bloquear.

## 13. Perguntas em aberto (com padrão)
1. **Limite de variação (C9):** aceita um teto de ~40% de repetição do mesmo molde por canal? *Padrão: sim.*
2. **Marco de 90 dias:** M1 (3 M, 500 inscritos) como alvo e M2 depois? *Padrão: sim.*
3. **Divulgação de conteúdo sintético:** manter a decisão atual, ciente do risco (C10)? *Padrão: manter e revisar antes do pedido de YPP.*
4. **Idioma (E11):** avaliar versão em outro idioma depois do Lote 1? *Padrão: decidir no dia 10.*
5. **Números de go/no-go (C17):** quais limiares mínimos aceita para o dia 30? *Padrão: os da base atual (mediana 1.250, hook ~63%, 17%).*

## 14. Não verificado
Causa da expansão do Brasil (n=1) e se o acabamento (D-1) move audiência; curva das Marias 1 e 2 e hook rate por coorte (1 h/3 h/24 h); definição oficial de "viewed vs swiped" (os 70–80% são de terceiros); se `engagedViews ÷ views` segue o hook rate (4 pontos); como o YouTube aplica a política de conteúdo inautêntico a este tipo de canal; cota de upload da API (100 × 1.600 unidades); status do app OAuth e validade do refresh token; custo real por vídeo e render real por perfil (só estimativas); receita por mil views de Shorts no Brasil; se 100 M por canal em 90 dias é possível para este formato; os números da trilha Q marcados **v3**.

## 15. Estado
**Executado e verificado em 26/11:** `vf agenda local <conta>` e `vf publish … local=1` (61 testes passam; executor ligado); `roteiro-check-short.mjs` com teste de regressão (`tests/roteiro-short/run.sh`); skills `ganchos.md`, `short.md`, `short-historia-mecanismo.md`, `sinais-studio.md` atualizadas; estudo, agenda do Lote 1 e memória do projeto.
**Não executado:** Ondas 0–5 da trilha Q; itens C1–C18; Lote 1.
**Próxima ação:** Dia 0 do §10.

---

## Anexo A. Rastreabilidade

### A.1 IDs da v4 → v5 (trilha C)
C0→C1 · C1→C2 · C1b→C3 · C2→C4 · C3→C5 · C4→C6 · C5→C7 · C6→C8 · C7→C9 · C8→C10 · C9→C11 · C10→C12 · C13→C13 · C14→C14 · C15→C15 · C16→C16 · C18→C17 · C19→C18 · E12→E11. Removidos por decisão do dono: perfil por canal (antigo C11), voz (antigo C12), E11 de perfil no `history-in-minutes`.

### A.2 Itens da v3 e destino
0.1 alterado (unido ao C1) · 0.2 alterado (piloto duplo) · 0.3 mantido · 0.4 subido/feito · 1.1 mantido · 1.2 mantido (Depois) · 1.3 alterado · 1.4 alterado/adiado · 2.0 alterado (após E9) · 2.0b, 2.5, 2.6, 2.9 adiados · 2.1–2.4 mantidos com escopo reduzido · 2.7, 2.8, 2.10 mantidos · 3.1, 3.2 mantidos · 3.3 alterado · 4.1 alterado · 4.2 subido · 4.3 mantido · 4.4 alterado · 4.5–4.7 adiados · 5.1 mantido · 5.2 alterado · 5.3 subido · 5.4 mantido.

### A.3 Documentos arquivados em `ref/historico/`
`plano-mestre-v4-melhorado.md`, `LOTE-1-exploracao.md`, `prompt-rework-factory.md` (prompt para o outro modelo: já usado). O estudo `estudo-shorts-proprios-2026-11.md` e `lote1/agenda-principal.csv` continuam no lugar como anexos de dados.

### A.4 Fontes
[YPP overview](https://support.google.com/youtube/answer/72851) · [YPP expandido](https://support.google.com/youtube/answer/13429240) · [Conteúdo inautêntico](https://support.google.com/youtube/answer/1311392) · [Divulgação de conteúdo sintético](https://support.google.com/youtube/answer/14328491) · [Viewed vs swiped away](https://support.google.com/youtube/answer/12220281)
