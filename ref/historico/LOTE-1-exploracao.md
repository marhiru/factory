# Lote 1 de exploração (principal + history-in-minutes)

Parte do Plano Mestre v4 (`ref/plano-mestre-v4-melhorado.md`, trilha C). Agenda randomizada: `agenda-principal.csv` (48 vídeos, 10 dias), semente 20261126. **O lote é só do `principal`** (o único canal com foco em vídeos que variam); o `history-in-minutes` segue em `cartoon-3d` (§8).
Níveis: **FATO** (medido), **HIPÓTESE**, **EXTERNO**.

## 1. Para que serve o lote (e para que não serve)
**Responde:** quais de três escolhas de copy mudam o hook rate, a queda de retenção em 2–11 s e o tempo assistido, no formato que já expandiu (`mapas-3d`, canal `principal`). A replicação no `history-in-minutes` vem depois (§8).
**Não responde:** o que causa viralidade em milhões (nenhum vídeo nosso passou de 6 mil); se o acabamento premium importa (E9, outro lote); duração, fecho, tema e horário (Lotes 2 e 3).
Cada vídeo continua sendo um vídeo publicável: o lote não aumenta o QA de entrega.

## 2. Desenho: fatorial 2³ em blocos
Três fatores com dois níveis cada, **cruzados** (8 combinações) e repetidos em blocos de tema. Todos os 48 vídeos informam os três efeitos ao mesmo tempo (24 vs 24 por fator), em vez de 3 experimentos separados de 48 vídeos.

| Fator | Nível A | Nível B | Hipótese (em teste) |
|---|---|---|---|
| **F1 Abertura** | `E_SE`: pergunta hipotética sobre algo próximo ("E se o Brasil parasse de vender comida?") | `AFIRMA`: afirmação com consequência concreta, sem pergunta ("Sem o Brasil, a China perderia 3 de cada 4 grãos de soja.") | `E_SE` com stake próximo segura mais (Brasil 77%) que cenas e datas (Peste 51%) |
| **F2 Beat 2** (3–10 s) | `DESCREVE`: contexto/situação ("Hoje o país é o maior exportador de soja, café, açúcar e carne.") | `APOSTA`: nova consequência + imagem/alvo novo, sem frase de definição | a costura descritiva derruba a retenção (4 de 4 vídeos com curva perderam 17–27 pts em 2–11 s) |
| **F3 Ritmo de recompensa** | `R4`: um dado novo (número, lugar, entidade) a cada ≤ 5 s | `R8`: um dado novo a cada ≥ 8 s, com frases explicativas entre eles | recompensa frequente eleva o tempo assistido (Brasil ~4 s; Terra esperou 55 s) |

Baseline = a célula do Brasil publicado: (`E_SE`, `DESCREVE`, `R4`).

### Verificações de manipulação (o revisor confere cada vídeo antes de publicar)
- **F1:** a 1ª frase termina em "?" e começa com "E se" (`E_SE`), ou é declarativa e contém número ou consequência concreta (`AFIRMA`).
- **F2:** `DESCREVE` = o beat de 3–10 s só situa (quem/onde/o quê é); `APOSTA` = o beat traz uma consequência nova **e** muda o alvo/câmera do mapa, e não contém frase de definição.
- **F3:** contar os dados novos no roteiro: `R4` ≥ 0,20 por segundo (≈ 7–8 em 35 s); `R8` ≤ 0,125 por segundo (≈ 4–5 em 35 s).
- Vídeo que não cumpre o braço atribuído é reescrito, não reclassificado.

### Constantes (para isolar os fatores)
- Perfil `mapas-3d`; duração **33–40 s** (≈ 80–95 palavras; o kit indica 70–80 palavras para 30 s e 145–160 para 1 min).
- Voz e música como já são (sem alterações no lote; fora do escopo).
- **Mesmo fecho** do Brasil ("Você acha que…? Comenta aí!"), para testar o fecho no Lote 2 (o -18 pts aos 28–31 s do Brasil pode ser o fecho ou o fim do vídeo; não dá para separar hoje).
- Descrição com fontes (como no Brasil), 5 hashtags, sem miniatura personalizada (Shorts).
- Tema com **stake nacional** em todos (E6, tema neutro, fica para o Lote 3); mantém o lote próximo do que já deu certo, ao custo de generalizar menos.

## 3. Poder estatístico (conta, não medição)
Variação entre vídeos observada: desvio-padrão do hook rate **8,9 pts** e do tempo assistido **11,1 pts** (6 vídeos de formatos e canais diferentes: provavelmente **superestima** o desvio de um lote controlado; reestimar com 16 vídeos).

| n por braço (vídeos) | Diferença mínima detectável, hook rate (80% de poder) | Diferença mínima, tempo assistido |
|---|---|---|
| 24 (lote `principal`: 48 vídeos, 24 por nível) | 7,2 pts | 9,0 pts |
| 48 (96 vídeos) | 5,1 pts | 6,4 pts |
| 96 (192 vídeos) | 3,6 pts | 4,5 pts |

- Se o desvio real do lote for ~5 pts, os 48 vídeos detectam ~4 pts.
- **Taxa de expansão** (hoje 17%): 24 vídeos por braço só detectam 17% → 56%; 48 por braço, → 43%; 96, → 35%. O lote 1 **não conclui sobre expansão**; registra-a como resultado exploratório.
- Seis testes (3 fatores × 2 métricas) elevam o risco de falso positivo; por isso cada fator tem **uma métrica primária** (§6) e as demais são secundárias.
- Uma replicação de 16–24 vídeos no `history-in-minutes` (§8) tem diferença mínima detectável de ~10 pts no hook rate: dá **direção**, não significância.

## 4. Blocos de tema e pauta
Cada bloco tem 8 temas comparáveis em apelo, e cada tema recebe uma das 8 combinações por sorteio (semente 20261126, já na agenda). Isso evita que "o tema bom" caia num braço só.

**`principal` (6 blocos × 8):** economia/comércio · território/fronteiras · comparação/ranking · "e se" hipotético · geografia física/recursos · curiosidade histórica com mapa.

Critérios para entrar na agenda: nota da pauta ≥ 7; 2 fontes confiáveis; tema com ligação a território/lugar (o formato exige mapa); não repetir o tema de outro vídeo do canal; para o `principal`, `stake_nacional = sim`. O kit do `mapas-3d` traz um banco de ideias (território e fronteiras, regiões e biomas, comparações, "e se", mundo) que cobre os blocos.

## 5. Agenda, cadência e guardas
- **5 vídeos/dia por canal**, em 5 horários (08:00, 11:00, 14:00, 17:00, 20:00 BRT), rodízio para que cada horário receba combinações balanceadas. Horário entra na análise como covariável (E7 fica para o Lote 3).
- **Guarda de canibalização (a verificar nos dias 1–2):** FATO: cada vídeo isolado recebeu ~1,0–1,4 mil views nas 4 primeiras horas. Se com 5 por dia o teste inicial médio cair abaixo de ~600 views em 4 h, **reduzir para 3 por dia** e estender o lote para ~16 dias.
- **Publicação (decisão do dono, 26/11):** agendada **por fora**: a conta `principal` está marcada com `vf agenda local principal`, então `vf publish <mp4> platform=yt account=principal at=…` entra na fila do `vf agenda`; o executor (já ligado) sobe o vídeo como público na hora marcada. O vídeo e a pasta do projeto não podem ser movidos até lá e o Mac precisa estar ligado. Verificar a **cota da API** antes do dia 1 (item C14 do plano).
- **Pausa de segurança:** interromper e rever se o hook rate de 24 h ficar < 50% em 8 vídeos seguidos, ou se houver strike/aviso de política.

## 6. Medição por vídeo (todos alimentam `factory_resultados`, item C0)
| Quando | O quê | Quem | Como |
|---|---|---|---|
| Na publicação | id, canal, perfil, hora, célula (F1/F2/F3), bloco, tema, contagem de dados, palavras, duração | fábrica | `copy.json` junto do projeto (o `mapas-3d` usa `roteiro.json`; o campo de copy vai à parte) |
| T+4 h | views em 4 h (tamanho do teste inicial) | fábrica | `vf analytics` / público |
| **T+24 h** | **hook rate (Studio, acumulado desde a publicação)** e views | **você**, numa sessão diária (abrir as análises dos vídeos do dia anterior com a extensão) | `vf studio resumo` |
| **T+72 h** | `engagedViews ÷ views`, tempo assistido sobre todas as views, curva de retenção (queda máxima em 2–11 s e nos 3 s finais, retenção relativa) | fábrica | `vf analytics video=… curva=1` |
| T+7 d | views, inscritos, curtidas e comentários por view, expansão (≥ 2× depois da 6ª hora) | fábrica | idem |

- Hook rate sempre no mesmo ponto (24 h): o valor muda enquanto o vídeo expande (Brasil: 68,5% → 77,2%).
- Tempo assistido = horas ÷ views ÷ duração (todas as views). Nunca comparar com `averageViewPercentage` da API.
- **Métrica primária por fator:** F1 → hook rate em 24 h; F2 → queda máxima da curva em 2–11 s (pts); F3 → tempo assistido sobre todas as views.
- Esforço seu: ~10 abas por dia na sessão de 24 h. Se isso não for sustentável, amostrar (ex.: metade dos vídeos) e usar `engagedViews ÷ views` como indicador de ordem para os demais (C1b; a validar: hoje só 4 pontos).

## 7. Análise e regras de decisão (escritas antes de publicar)
- Modelo por métrica primária: `resultado ~ F1 + F2 + F3 + bloco + horário`, efeito de cada fator com intervalo de 95%.
- **Revisão de amostra com 16 vídeos:** medir o desvio real; se for menor, o lote pode parar mais cedo; se maior, estender (96 vídeos).
- **`candidata`** quando o efeito do fator for maior que a diferença mínima detectável e o intervalo de 95% não incluir zero.
- **`regra`** quando for `candidata` **e** o sentido se repetir no `history-in-minutes` (ou num 2º lote de 48) **e** a métrica de guarda não piorar.
- Efeito na direção esperada mas abaixo do limiar: continua `hipotese`. Efeito invertido em dois lotes: `descartada`.
- Resultados vão para `regras-copy.yaml` (C4); as skills só tratam como regra o que tiver status `regra`.

## 8. `history-in-minutes`: segue em `cartoon-3d`
Decisão do dono (26/11): os canais seguem em `cartoon-3d`; só o `principal` varia o formato. Mudar o perfil padrão da fábrica está **fora do plano**.
FATO: no `a4`, o cartoon-3d custou 10–18 min de render por vídeo e muitas rodadas, então **não há lote de volume paralelo** neste canal.
Como o canal participa do aprendizado:
1. **Registro:** todo vídeo novo leva as variáveis de copy (C2) e entra no `factory_resultados` (C0), sem manipulação experimental. Serve para ver se os padrões do `principal` aparecem também aqui (análise observacional, com cautela).
2. **Replicação dirigida:** depois do dia 10, só os fatores que saírem como `candidata` no `principal` são testados no `history-in-minutes`, em ~16–24 vídeos no ritmo que a produção suportar. A decisão de `regra` exige essa replicação (§7).
3. **E9 (acabamento):** o mesmo roteiro em dois níveis de acabamento continua sendo um experimento à parte.

## 9. Variação contra padronização (risco de conteúdo inautêntico)
**EXTERNO:** a política oficial trata como inautêntico o conteúdo feito a partir de um molde com pouca variação entre vídeos (https://support.google.com/youtube/answer/1311392). O formato `mapas-3d` tem gramática visual fixa; num lote controlado, o roteiro também varia pouco. Controles:
- Cada vídeo tem um **fato novo e fontes** próprios e um ângulo registrado (por que este tema agora).
- Variar por vídeo, dentro do kit: cores por significado, trajetória de câmera, tipo de dado (contador, seta, pino, rio, região), número de cenas, forma narrativa (perda/ganho, comparação, hipótese).
- Métrica de diversidade (C7) calculada ao fim do lote: proporção de vídeos com a mesma abertura + mesma estrutura de cenas; teto sugerido de 40% no mesmo molde (fora dos fatores controlados).
- O lote **concentra** variação em 3 fatores por desenho; por isso ele deve ser curto (10 dias) e seguido de variação, não de repetição.

## 10. Produção por vídeo (`mapas-3d`) e gargalos
Etapas do kit: tema → roteiro.json (fatos checados) → texto para voz → **áudio** → sincronizar → **prévia obrigatória** → render → capa + título + legenda + 5 hashtags.
- **Voz e música:** como já são (fora do escopo do plano).
- **Gargalo: aprovação.** Roteiros aprovados em lote (`vf lote aprovar`), com a verificação de manipulação (§2) no checklist do revisor.
- **Render:** `perfis.yaml` estima 4,0 s por segundo; a skill do kit diz 6–8 min por minuto (6–8 s/s). Para 35 s: **2,3 a 4,7 min por vídeo**, ~25–50 min de render por dia a 10 vídeos. Medir no primeiro dia e atualizar `render_s_por_s`.
- **QA:** `vf qa` estrito + a prévia do kit; sem preflight (o render é curto).
- **Publicação:** `vf agenda` com `local=1` (§5).

## 11. Depois do lote
- **Protocolo de vencedor (C10):** se um vídeo expandir (≥ 2× depois da 6ª hora), em 24 h fazer a autópsia (curva, comentários, termos de busca, horário) e produzir 3 vídeos vizinhos com a mesma estrutura e fatos novos; medir se a estrutura replica. O Brasil não teve seguimento até agora: é a maior oportunidade imediata.
- **Lote 2:** E3 (duração 30–40 s × 55–65 s) e E8 (fecho) no `principal`; E4 (resposta entregue × cliffhanger) no `history-in-minutes`, em `cartoon-3d` e ao ritmo do canal.
- **Lote 3:** E6 (tema neutro × nacional), E7 (horário), cadência (E10).
- **Decisão no dia 10:** estender para 96 vídeos (se o desvio for alto), seguir ao Lote 2, ou rever o formato se a taxa de expansão e o hook rate ficarem abaixo da base (hook mediano ~63%).

## 12. O que o lote não resolve
Poder para expansão (precisa de ~100 vídeos por braço); causalidade entre canais (formatos e públicos diferentes); efeito do acabamento; viralidade em milhões; nada do que acontece depois de 7 dias.

## 13. Checklist do dia de lote
1. Aprovar roteiros do dia (verificação F1/F2/F3 + fatos com fonte) → `vf lote aprovar`.
2. Áudio → sincronizar → prévia → corrigir avisos do motor.
3. Render → `vf qa` estrito → capa, título, descrição com fontes, hashtags.
4. Agendar no horário da agenda com `vf publish … platform=yt account=principal at=…` (a conta já passa pela agenda local); registrar a linha de `factory_resultados`.
5. Sessão de 24 h: capturar Studio dos vídeos do dia anterior.
6. T+72 h: puxar a Analytics e preencher a curva.
