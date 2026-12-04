# Prompt para o outro modelo: auditar e melhorar o Plano Mestre de rework da Video Factory

Cole tudo abaixo da linha. No fim, substitua `[COLE AQUI O PLANO MESTRE v3]` pelo texto do plano.

---

## Seu papel
Você é um estrategista sênior de produção de vídeo em escala e de crescimento de canais de Shorts no YouTube, com rigor de engenharia. Vai **auditar e melhorar** o Plano Mestre de rework de uma "video factory" (esteira de produção de vídeos com IA, operada por agentes). Não reescreva o plano do zero: encontre o que está errado, o que falta e o que deve mudar de prioridade, e devolva um plano melhorado que o dono possa executar.

## Objetivo de negócio (é contra isso que o plano deve ser julgado)
Dois canais de Shorts em pt-BR são o foco: **`principal`** (explicações "E se…", conteúdo geral) e **`history-in-minutes`** (história). Hoje ambos ficam em torno de 1–1,5 mil views por vídeo. A meta é **monetizar os dois canais** e depois escalar:
- Participação nos anúncios do YouTube (YPP completo): **1.000 inscritos e 10 milhões de views públicas de Shorts em 90 dias**. A faixa expandida (Brasil elegível): 500 inscritos, 3 uploads em 90 dias e **3 milhões** de views de Shorts em 90 dias, mas ela **não dá divisão de receita dos anúncios**. Fontes oficiais: https://support.google.com/youtube/answer/72851 e https://support.google.com/youtube/answer/13429240. A página avisa que os termos mudam em 1/2/2027: trate os limites como "reconferir".
- O dono quer chegar a **10x o limite** (interpretação: ~100 milhões de views em 90 dias; ainda não confirmado se por canal ou somando os dois).
- Também quer **hook rate (Studio: "continuaram assistindo") de 75–90%** e **vídeos virais (milhões de views)**.
- Meta operacional anterior do dono: 20+ vídeos por dia somando os canais.

Aritmética (não é previsão): 10 M em 90 dias = 111 mil views/dia por canal. Com 1 vídeo por dia por canal, cada vídeo precisaria de ~111 mil views em média; com a média atual (2.050) seriam ~54 vídeos/dia por canal. Para 3 M: 33 mil por vídeo (1 por dia). A conta mostra que o trabalho é **subir a média de views por vídeo**, e a média é puxada por poucos vídeos que "expandem".

## Evidência real dos canais (coletada em 24–26/11/2026)
Níveis: **FATO** = medido; **HIPÓTESE** = padrão em n pequeno; **EXTERNO** = fonte de fora, não verificada na conta deles.

### Os 6 Shorts publicados
| Vídeo | Canal | Dur. | Views | Hook rate (Studio) | Tempo assistido (todas as views) | Inscritos |
|---|---|---|---|---|---|---|
| Brasil ("E se o Brasil parasse de vender comida?") | principal | 32 s | **6.000** | **68,5% → 77,2%** | **60%** | 10 |
| Terra ("Se a Terra parasse de girar...") | principal | 100 s | 1.300 | 56,8% | 28% | 7 |
| Peste Negra | history | 67 s | 1.100 | 50,7% | 39% | 0 |
| Festa do império | history | 111 s | 1.000 | 64,2% | 44% | 3 |
| Maria Antonieta 1 | history | 55 s | 1.700 | 64,2% | 37% | 4 |
| Maria Antonieta 2 | history | 64 s | 1.200 | 61,4% | 33% | 2 |

Mediana 1.250 views; média 2.050 (1.260 sem o Brasil). Inscritos: principal 18, history 10. Conversão em inscritos: 0,21% das views no conjunto.
**Atenção de método (corrigido):** o `averageViewPercentage` da API de Analytics conta só as visualizações *engajadas* (43–55% das views); o tempo assistido acima é horas ÷ views ÷ duração (todas as views). Comparar as duas bases já gerou uma conclusão errada.

### Padrões medidos
1. **FATO:** todo vídeo recebeu um teste inicial de **~1.000–1.430 views nas primeiras 4 h** (~300–360/h) e depois caiu a quase zero. Só o Brasil teve **segunda onda** (pausa de ~9 h, retomada de manhã, 350–700 views/h, fim em ~6.000 views em ~24 h).
2. **FATO + HIPÓTESE:** o único que expandiu tinha o maior hook rate (68,5% quando começou a expandir) e o maior tempo assistido, e é o mais curto. **HIPÓTESE:** há um limite de "visto × deslizou" por volta de 66–70% para passar do teste. É n=1 expansão. **EXTERNO:** o YouTube não publica limite oficial; guias de terceiros citam 70–79% como aceitável e 80%+ como forte, sem fonte oficial.
3. **FATO (3 vídeos com curva de retenção):** a maior queda cai logo depois da 1ª frase, no beat de contexto (2–11 s: Terra -27 pts aos 6–10 s; Peste -9 e -9 aos 2 e 5 s; Festa -11 aos 6,7 s). **Mas** os virais que a fábrica estudou antes também têm esse beat, então ele sozinho não explica a falha (a causa é HIPÓTESE).
4. **FATO descritivo:** o Brasil entrega "um número novo a cada ~4 s" (79 palavras em 32 s); o Terra gasta 55 s de catástrofe antes da resposta (16% chegam ao fim). Dois vídeos de história terminam em cliffhanger de "parte 2", e o Maria 2 termina sem entregar a resposta que o título promete (**HIPÓTESE**: promessa quebrada custa retenção).
5. **HIPÓTESE:** comentários por view foram maiores na história irônica e debatível (Festa 0,82%) do que no vídeo de maior alcance (Brasil 0,08%); o "pedido de ação" parece ter pouco efeito.
6. **FATO:** a curva de retenção e a origem do tráfego de vida inteira do Brasil **não existem** (token do YouTube do `principal` expirado). O hook rate por coorte (1 h, 3 h, 24 h) nunca foi capturado.

### O que NÃO se confirmou (não use como regra)
Frame 0 sem assunto, 1ª frase sem número, ritmo (wpm), emoji + texto no 1º segundo e fecho de 0,5 s: o Brasil tinha tudo isso e chegou a 77%. A hipótese "o `principal` ganha no deslize e o `history` no meio" foi retirada. O Brasil parece visualmente um mapa de satélite com overlays (**confirmar qual perfil da fábrica o produziu**), não cartoon-3d.

## Como a fábrica funciona hoje (resumo para você não inventar)
Esteira em postos com dono único: entrevista do canal → briefing → pesquisa → roteiro (trava `roteiro-check` + aprovação humana em lote) → voz/alinhamento → cartões de plano → elenco, cenários, cenas, câmera, luz, FX, som por sub-agentes → revisor independente → `vf qa` estrito → publicação (rascunho por padrão) e métricas. Perfis (`cartoon-3d`, `cartoon-2d`, `motion`, `ia-video`, `mapas-3d`, `fotos`, `estatico`, `cortes`) decidem motor, leituras e travas. CLI `vf` em Rust (analyze, qa, analytics, relatorio, studio, publish…). Ferramentas de métrica: `vf analytics` (API oficial), `vf studio` (captura não oficial feita só pelo usuário no Chrome), `vf relatorio`. Já existe uma trava de roteiro de Short (`roteiro-check-short.mjs`) cujos avisos são hipóteses e **não reprovam** (o Brasil dispararia 8 e estourou). Restrições do dono: nada implícito para o usuário, publicação em rascunho por padrão, nunca marcar conteúdo como sintético por conta própria, captura do Studio só pelo usuário, meta de volume multi-canal.

## Suspeitas do autor desta auditoria (testar contra o plano, não aceitar)
Estas são **hipóteses minhas** sobre o plano, para você confirmar, refutar ou refinar com argumento:
1. **Desalinhamento de objetivo.** O plano mede e otimiza *eficiência de produção* (rodadas por defeito, renders descartados, tokens, bytes de estado). Nenhuma meta da seção 7 nem o critério D-4 mede **views, hook rate, retenção, inscritos ou chegada ao limite do YPP**. O loop métrica→regra só aparece na Onda 4 (e depende de reautenticar o YouTube).
2. **Contradição interna sobre a referência.** O princípio 5 diz que regra de outro canal é hipótese até a métrica do próprio canal confirmar; mas D-1 e a precedência tornam `PL-Yro2meY4` (16,7 M views, outro canal) padrão obrigatório "em todos os aspectos", com 44 requisitos. Nos nossos dados, o único vídeo que expandiu é visualmente simples, e 5 de 6 vídeos ficaram em ~1,2 mil views com produções variadas. **Não há evidência de que o acabamento seja o que limita as views.**
3. **Copywriting ausente do plano.** Gancho, beat 2, escalada, payoff, fecho, título e a promessa do título não têm dono, gate nem experimento no plano, embora sejam onde os dados apontam (quedas de retenção nos primeiros segundos, promessa quebrada, recompensa tardia).
4. **Vazão × meta de monetização.** O plano não liga o rework à aritmética de views/dia. O piloto proposto é um short `cartoon-3d` (render de 10–18 min no `a4`; `render_s_por_s` ~6) num canal com 2 vídeos e 18 inscritos, enquanto a evidência de expansão veio de um formato barato. O custo por vídeo e o número de "tentativas de expansão" por dia não entram.
5. **Poder estatístico.** "≤ 1 rodada por defeito em 3 vídeos seguidos" levaria semanas e não produz amostra para aprender o que causa expansão. Para virar viral é preciso muitas tentativas baratas com uma variável por vez.
6. **Medição.** A Onda 0 mede custo (tokens/rodadas) mas não define a tabela de resultados de audiência por vídeo, nem as bases de cálculo (engajadas × todas as views), nem as capturas em 1 h / 3 h / 24 h.
7. **Escopo e risco.** 44 requisitos tirados de um único vídeo, 5 ondas, dezenas de itens; risco de gastar semanas em polimento antes de saber se ele move views.

## Tarefa
Leia o plano abaixo e entregue:

1. **Veredito** (máx. 10 linhas): o plano, como está, aproxima o dono da meta de monetização? Por quê?
2. **Auditoria**: para cada suspeita 1–7, diga *confirmada / parcialmente / refutada*, citando seção do plano e evidência. Acrescente problemas que eu não vi (inconsistências, dependências quebradas, itens sem aceite mensurável, riscos subestimados).
3. **Plano melhorado**, em forma de *diff* sobre o original (mantenha a numeração das ondas e itens; marque `ADICIONAR`, `ALTERAR`, `REMOVER`, `ADIAR` com o motivo). Deve:
   - ligar o rework ao objetivo de negócio, com **metas de audiência** (hook rate, tempo assistido sobre todas as views, % de vídeos que passam do teste inicial, views medianas, inscritos por view) e marcos para 3 M e 10 M em 90 dias;
   - criar uma **trilha de crescimento e copy** (dono, gate, loop de aprendizado) em paralelo à trilha de qualidade de produção;
   - propor **perfil/formato de produção por objetivo** (o que testar barato e em volume × o que justifica acabamento caro), sem assumir que o padrão `PL-Yro2meY4` é causa de viralidade;
   - reordenar prioridades pela razão impacto/esforço **para a meta de views**.
4. **Desenho de experimentos** (mín. 5): cada um com variável única, hipótese, métrica primária e de guarda, base de cálculo, tamanho de amostra e **regra de decisão** (promover a regra, manter como hipótese ou descartar). Considere a limitação real: cada vídeo recebe ~1,0–1,4 mil views no teste inicial, e só um em seis expandiu. Diga honestamente quando a amostra não permitirá concluir nada e como acumular evidência (ex.: repetições, canais em paralelo, janelas de captura).
5. **Loop de aprendizado**: como um resultado publicado vira regra (hipótese → regra → descartada), com nível de confiança e critério explícito, para não repetir o erro de afirmar uma regra sem validação (aconteceu duas vezes neste projeto: uma trava de roteiro que reprovaria o vídeo vencedor; e a leitura errada de um cartão do Studio).
6. **O que cortar ou adiar** para liberar capacidade, e **o que preservar** na esteira (donos únicos, revisor independente, aprovação humana em lote, estado em `factory.yaml`, vídeo que nunca quebra entre passes, publicação em rascunho, sem rótulo de IA por conta própria, captura do Studio só pelo usuário).
7. **Perguntas em aberto** (máx. 5) que só o dono pode responder e que mudam o desenho, cada uma com a recomendação padrão se ele não responder.

## Regras de honestidade (obrigatórias)
- Separe sempre **FATO / HIPÓTESE / EXTERNO**. Não invente benchmarks, números de mercado nem resultados. Se citar algo de fora (táticas de copy, benchmarks de Shorts), marque **EXTERNO, não verificado** e diga como testar nos vídeos deles.
- Não afirme causalidade a partir de n=6 (uma única expansão). Diga o que seria preciso medir.
- Não proponha reduzir QA de entrega, nem rótulo/ocultação de IA, nem automatizar a captura de dados do Studio sem o usuário.
- Se discordar de uma decisão já tomada pelo dono (D-1 a D-6), discorde com evidência e proponha **um teste** que a confirme ou derrube, em vez de ignorá-la. Se o plano e esta evidência conflitarem, aponte o conflito em vez de resolvê-lo em silêncio.
- Seja específico: nomeie arquivos, métricas, bases de cálculo e critérios; evite conselhos genéricos de "melhorar o gancho".
- Termine com uma lista curta do que você **não conseguiu verificar** com os dados fornecidos.

## Formato da resposta
Markdown em português, com as 7 seções acima, nesta ordem, e tabelas onde ajudarem. Priorize clareza: o leitor é o dono do projeto, técnico, que vai decidir o que executar.

## O plano
[COLE AQUI O PLANO MESTRE v3]
