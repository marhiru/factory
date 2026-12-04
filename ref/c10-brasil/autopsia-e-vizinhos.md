# C10 — Protocolo de vencedor: Brasil (`xTA8sc7RC4Y`)

Plano Mestre v4, item C10. Gatilho: expansão (≥ 2× as views das 4 primeiras horas depois da 6ª hora). O Brasil passou em 24/11; o prazo de 24 h já venceu, então o protocolo roda agora.
Fonte dos números: `ref/estudo-shorts-proprios-2026-11.md` (26/11/2026) e a tabela `factory_resultados` do OpenBot. Níveis: **FATO**, **HIPÓTESE**.

## 1. Autópsia

| Item | O que se sabe | Nível |
|---|---|---|
| Perfil | `mapas-3d`, roteiro `short`, travas só aprovação em lote e `vf-qa-estrito` | FATO |
| Duração e ritmo | 32 s; 79 palavras; 167 wpm; um número novo a cada ~4 s | FATO |
| Abertura | "E se o Brasil parasse de vender comida para o mundo?" (pergunta hipotética, stake nacional, sem número) | FATO |
| Beat 2 | "Hoje o país é o maior exportador de soja, café, açúcar e carne." (descrição) → maior queda da curva: -17 pts em 5,0–8,5 s | FATO |
| Meio | rajada de números com recorde ("Nº 1 do mundo"); virada aos 17 s ("Mas o maior prejuízo seria nosso"); "Porque…" aos 23 s | FATO |
| Fecho | pergunta final + "Comenta aí!" (0,5 s na tela) → -18 pts em 28–31 s; 0,08% de comentários | FATO |
| Hook rate | 68,5% quando começou a expandir → 77,2% no fim | FATO |
| Tempo assistido (todas as views) | 60% (19 s de 32 s), o melhor dos 6 vídeos | FATO |
| Curva | 117% aos 3 s, 95% aos 8 s, 79% aos 15 s, 63% aos 28 s, 41% no fim; retenção relativa mínima 0,45 aos 5–10 s, 0,77 no fim | FATO |
| Distribuição | 1.243 views em 4 h; pausa da 5ª à 13ª hora; 2ª onda a partir das 07:00 BRT de 24/11, até ~6.000; fim na noite de 24/11 | FATO |
| Tráfego | feed dos Shorts 97,7%; pesquisa 2,0%; compartilhamentos 0 | FATO |
| Inscritos | 10 (0,17% das views) | FATO |
| Horário | publicado 23/11 17:13 BRT; a 2ª onda começou de manhã | FATO |
| Termos de busca | **não coletado** (só 121 views vieram de pesquisa) | — |
| Comentários (texto) | **não lido**: 5 no total | — |

**O que provavelmente explica a expansão (HIPÓTESE, n=1):** o tema de identidade nacional com número recorde, a duração curta (32 s) e a recompensa a cada ~4 s. **O que não explica:** acabamento (perfil leve), gatilho de compartilhamento (0 shares), a costura do beat 2 (perdeu 17 pts e expandiu mesmo assim).

## 2. Três vídeos vizinhos (replicar a estrutura com fatos novos)

Objetivo: medir se a **estrutura** do Brasil replica. Por isso fica tudo constante, inclusive os pontos fracos (beat 2 descritivo e fecho igual), e só o fato muda. Mudar o fecho ou o beat 2 agora misturaria variáveis (E1 e E8 são testados no lote).

Molde constante (copiar do Brasil):
- `mapas-3d`, 30–35 s, ~165–175 wpm, um número novo a cada ~4 s.
- `copy`: `abertura: pergunta-hipotetica`, `stake_nacional: true`, `beat2: descricao`, `fecho: pergunta-2-lados` (mesma forma do Brasil: pergunta + "Comenta aí!"), `promessa_titulo_entregue: true`, `serie: 0`.
- Virada aos ~17 s no padrão "Mas o maior prejuízo seria nosso"; "Porque…" aos ~23 s.
- Publicação: mesmo horário do Brasil (17:00–17:15 BRT), um vídeo por dia, em dias seguidos, para não dividir o teste inicial.

| # | Tema (pergunta do gancho) | Por que é vizinho | Fatos a levantar (2 fontes cada; **nenhum número escrito aqui**) |
|---|---|---|---|
| V1 | "E se o Brasil parasse de vender minério de ferro para o mundo?" | mesmo molde "parasse de vender", outra commodity com posição de recorde | posição do Brasil no ranking de exportação de minério; principais compradores; peso nas exportações; o que dependeria disso lá fora; o "prejuízo nosso" |
| V2 | "E se o Brasil desligasse Itaipu?" | stake nacional + número de energia; muda o verbo, mantém o "e se" sobre algo nosso | participação de Itaipu na energia do Brasil e do Paraguai; recordes de geração; o que apagaria; o "prejuízo nosso" |
| V3 | "E se o Brasil parasse de vender frango para o mundo?" (substituiu "rios voadores": os números não se confirmaram em 2 fontes) | mesmo molde "parasse de vender", commodity com recorde | ver fontes abaixo |

Critério de "replicou" (registrar em `regras-copy.yaml`, regra `stake-nacional-numero-recorde`): pelo menos 1 dos 3 vizinhos expande (mesma definição do C0) **ou** a mediana de hook rate dos 3 fica ≥ 68,5%. Nenhum dos dois resultados vira regra sozinho (n=3); só sobe a hipótese para `candidata`.

## 2b. Roteiros escritos (26/11) e fontes

Roteiros em `/Users/marcos/Projects/kit-mapas-3d/projetos/{v1-minerio,v2-itaipu,v3-frango}/` (`roteiro.json`, `beats.json` com bloco `copy`, `texto_elevenlabs.txt`). `roteiro-check-short`: aprovados com os mesmos avisos do Brasil (beat 2 descritivo, 1ª frase sem número), mantidos de propósito.

- **V1 minério:** 2º maior exportador, atrás da Austrália (clickpetroleoegas.com.br; moneytimes.com.br); ~389 milhões de t em 2024 e ~71% para a China (gmk.center; CEBC via monitormercantil: 242 de 380 Mt em 2023).
- **V2 Itaipu:** 6,7% da demanda do Brasil e 77,9% da do Paraguai em 2024 (relatório de sustentabilidade 2024 da Itaipu; imprensa: ~6% e ~80%); recorde Guinness de 3 bilhões de MWh acumulados em 10/03/2024, energia para o mundo por ~43 dias (radioculturafoz.com.br; istoe.com.br); 67 milhões de MWh em 2024 (monitormercantil.com.br; radioculturafoz.com.br).
- **V3 frango:** maior exportador mundial; 5,294 milhões de t em 2024, recorde (ABPA via forbes.com.br e band.com.br); China 562,2 mil t, Emirados 455,1 mil t (ABPA via forbes.com.br).

## 3. Pendente

1. Roteiro (`roteiro` + Pauta): pesquisar os fatos com 2 fontes e escrever os 3 roteiros no molde; rodar `roteiro-check-short --gravar-copy`.
2. Aprovação dos 3 roteiros pelo dono (aprovação em lote).
3. Produção no `mapas-3d` (`/Users/marcos/Projects/kit-mapas-3d`) e `vf qa` estrito.
4. Publicação pelo `vf agenda` (`account=principal`) **depois** da checagem de cota da API (C14).
5. Medição em `factory_resultados` (4 h, 24 h, 72 h) e captura do Studio às 24 h pelo dono (C13).
6. Coletar termos de busca e ler os 5 comentários do Brasil (Studio).
