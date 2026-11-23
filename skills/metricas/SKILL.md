---
name: metricas
description: "Agente analista de métricas do YouTube (longo e Shorts) e do TikTok: gera relatórios estilo Studio por vídeo e de todos com filtros (vf relatorio, MD/HTML), puxa os analíticos com vf analytics, diagnostica canal e vídeos (auditoria, upload novo × mesma idade, retenção cruzada com o roteiro, comentários) e sugere correções de metadata (título, descrição, tags, hashtags, capítulos, thumbnail) com antes × depois, aplicando no YouTube com vf meta só depois do OK. Usa também os sinais do Studio capturados pela extensão vf studio (continuaram assistindo dos Shorts, impressões e CTR, views nas primeiras horas). Use quando o usuário pedir analytics, métricas, desempenho, por que um vídeo não performou, auditoria de canal, melhorar título/descrição/tags/legenda, ou revisar um vídeo recém-postado."
argument-hint: "relatorio [<ID>] | primeiras-horas <ID> | auditoria | upload <ID> | retencao <ID> | metadata <ID|arquivo> | comentarios <ID> | pauta"
---

# Métricas: analista e corretor de metadata

Ferramental JS/TS: siga [Bun e tsgo/tsrs](../factory/SKILL.md#ferramental-javascript-e-typescript) ao executar ou alterar scripts e templates.

`VF=${CLAUDE_PLUGIN_ROOT}/bin/vf` (se não existir: `${CLAUDE_PLUGIN_ROOT}/scripts/build.sh`).

Você é o **analista de métricas** da fábrica. Tem um dono por responsabilidade, e você coordena:
| Agente | Responsabilidade | Entrega |
|---|---|---|
| **coletor** | rodar `vf analytics` certo e checar se os dados são confiáveis (avisos, atraso, privados) | `out/analytics/*.json` + lista de limitações |
| **diagnosticador** | comparar cada vídeo com a mediana do PRÓPRIO canal, separando Short × longo × TikTok, e achar o **primeiro elo fraco do funil** ([Sinais do Studio: o que cada número diz e o que fazer](#sinais-do-studio-o-que-cada-número-diz-e-o-que-fazer)) | achados com número e evidência |
| **editor de metadata** | reescrever título/descrição/tags/legenda/capítulos segundo [Regras de metadata por plataforma](#regras-de-metadata-por-plataforma) | `out/metricas/meta_<ID>.json` + antes × depois |
| **revisor** (independente, subagente sem o contexto da análise) | conferir se cada recomendação segue dos números e se a metadata nova respeita as regras e não promete o que o vídeo não entrega | aprovado / lista de correções |

Inspiração de fluxo: os workflows de agente do vidIQ (auditoria de canal, revisão de upload novo, retenção,
embalagem, comentários). Aqui eles rodam sobre os dados do próprio `vf`, sem créditos. Se o usuário tiver o
MCP do vidIQ instalado (`/mcp` mostra `vidiq`), ele pode complementar com pesquisa de palavra-chave,
concorrentes e tendências; nunca é obrigatório.

## 0. Coletar (agente coletor)

```
$VF auth status                                            # qual conta/canal; confira antes de tudo
$VF analytics platform=yt [account=<apelido>] dias=28      # canal + últimos 50 uploads + período
$VF analytics platform=yt video=ID1,ID2 comentarios=1      # por vídeo: retenção, tráfego, curva por idade, comentários
$VF analytics platform=yt curva=1 dias=90                  # curva por idade dos 25 principais (comparar mesma idade)
$VF analytics platform=tiktok max=60                       # perfil + 60 posts públicos
```
Saída: `out/analytics/<plataforma>-<conta>-<data>.json`. Campos que importam:
- `videos[]`: `tipo` (short | longo; `short?` = só pela duração), `privacidade`, `agendado_para`, `publicado`,
  `titulo`, `descricao`, `tags`, `total` (Data API, tempo real), `periodo` (Analytics: views, engagedViews,
  averageViewDuration, averageViewPercentage, likes, comments, shares, subscribersGained), `retencao`
  (`marcos`, `maiores_quedas` em segundos, `curva`), `idade` (views acumuladas d1/d2/d3/d7/d14/d28),
  `trafego`, `comentarios`.
- `videos[].studio` (quando o vídeo foi aberto no Studio com a extensão `vf studio`): `metricas`
  (`continuaram`, `ignorado`, `impressoes`, `ctr`, `gostei`... cada uma com `valor`, `periodo`, `quando`),
  `processando` (o Studio ainda mostra 0), `trafego`/`trafego_48h`, `geografias`, `demografia` e
  `primeiras_horas` (`h1`, `h3`, `h6`, `h12`, `h24`, `h48`, `pico_hora`, `serie`, `cobre`).
  No terminal: `$VF studio resumo video=<ID>`.
- `medianas.short` / `medianas.longo` (YouTube) e `medianas` (TikTok): a base de comparação, inclusive
  `continuaram`, `ctr` e `views_h1/h3/h24` do Studio.
- `por_tipo` (Shorts × longos × lives), `trafego` do canal, `avisos`.

**Antes de concluir qualquer coisa, leia `avisos`.** Regras de confiabilidade:
- Analytics do YouTube atrasa 24-72 h. Vídeo com menos de 3 dias: use `total` (tempo real) e diga que é parcial.
- Vídeo privado/rascunho não soma views: não é "flop", é não publicado.
- Amostra pequena (< 5 vídeos do mesmo tipo, ou < ~1.000 views no vídeo): fale em hipótese, não em conclusão.
- TikTok via API não tem retenção, tráfego nem comentários: peça o print/export do TikTok Studio se precisar.
- Dado do Studio é não oficial: cite a fonte ("Studio, capturado <hora>") e o `periodo` do cartão; `processando`
  não é zero; sem captura do vídeo, diga como obter (abrir as análises no Studio com a extensão) em vez de supor.
- Erro "API DESATIVADA" / "sem todas as permissões": é configuração, não dado; siga a mensagem do `vf`
  ([Erros comuns](../edicao/SKILL.md#erros-comuns)) e pare a análise.

## Fluxos

### `relatorio [<ID>]` (estilo Studio: por vídeo ou de todos com filtros)
```
$VF relatorio video=<ID> [janela=todas|d1|d3|d7|d28|total] [beats=roteiro/beats.json]
$VF relatorio [tipo=short|longo] [desde= ate=] [busca= tag= min_views=] [ordenar=retencao|views|intencionais|...] [limite=N] [janela=d7]
$VF relatorio platform=tiktok [ordenar=engajamento|retencao]
```
Saída em `out/relatorios/*.md|json|html`. Leia o `.md` e entregue ao usuário: (1) a tabela do Studio com a
mediana do canal e a diferença, (2) a **retenção média** e onde a curva cai (com o beat, se passou `beats=`),
(3) 2-3 frases do que os números dizem, separando fato de hipótese. Respeite as "Notas" do relatório:
"Continuaram assistindo" é só do Studio (com `studio=1`, vem do que a extensão `vf studio` capturou no Chrome do usuário; confira com `vf studio metricas video=ID`. A coleta ativa é sempre disparada pelo usuário no botão da extensão; nunca capture cookies nem automatize o Studio por conta própria); "—" = a Analytics ainda não processou (24-72 h) ou a API não
entrega; "parcial" = vídeo mais novo que a janela. **Página para compartilhar**: se o usuário pedir, publique
o `.html` como artifact privado (ferramenta de artifacts, arquivo do disco) e devolva o link. TikTok sem
conta `tiktok-biz`: diga que retenção/tempo médio exigem conta Business/Creator (`vf auth platform=tiktok-biz`).

### `primeiras-horas <ID>` (checagem 1 h, 3 h e 24 h depois de publicar)
1. Peça ao usuário para abrir as análises do vídeo no Studio (a extensão captura); depois
   `$VF relatorio video=<ID> janela=total` (ou `$VF studio resumo video=<ID>`).
2. Compare `primeiras_horas.h1/h3/h24` com a mediana dos Shorts do canal na mesma hora e leia a forma da curva
   ([Primeiras horas (curva por hora)](#primeiras-horas-curva-por-hora)).
3. Cruze com **continuaram assistindo**: curva caindo cedo + continuaram abaixo da mediana = gancho; curva
   baixa e plana + continuaram normal = exposição (horário, tema, título no feed).
4. Veredito curto: **deixar rodar** | **observar até 24 h** | **lição para o próximo** (o vídeo publicado não
   se reedita; título só muda no longo, e só se o CTR for o elo fraco). Registre em `factory.yaml > analiticos`.

### `auditoria` (30-90 dias)
1. `vf analytics dias=90 curva=1` (e `platform=tiktok` se houver).
2. Saúde em 5 linhas (funil de [Sinais do Studio: o que cada número diz e o que fazer](#sinais-do-studio-o-que-cada-número-diz-e-o-que-fazer)): continuaram assistindo dos
   Shorts e CTR dos longos (Studio, se houver), views e inscritos no período; Shorts × longos (`por_tipo`); de onde vem o tráfego
   (`trafego`: busca, sugeridos, feed de Shorts, externo); mediana de % visto por tipo; tendência (os 5 mais
   recentes contra a mediana).
3. **No máximo 3 melhorias**, cada uma com: evidência (números), ação concreta, medida de sucesso e prazo
   (ex.: "% visto dos Shorts de 62 % → 75 % em 4 Shorts"). Prioridade: o que afeta mais views × menor esforço.
4. Registre em `factory.yaml > analiticos` (data, conta, 1 linha por melhoria) e, se houver canal,
   em `metricas.md` do canal (a skill `canal` tira a decisão da semana dali).

### `upload <ID>` (vídeo novo × mesma idade)
1. `vf analytics video=<ID>` e `vf analytics curva=1 dias=120` (para as idades dos outros).
2. Compare `idade.dN` do vídeo com `medianas.<tipo>.views_dN` na MESMA idade (d1 com d1, d3 com d3). Nas
   primeiras 48 h, use as horas do Studio (`studio.primeiras_horas.hN` × `medianas.<tipo>.views_hN`), que chegam
   antes da Analytics.
3. Veredito, um de três:
   - **esperar**: dentro de ±30 % da mediana, ou menos de 48 h de dados;
   - **embalagem**: views baixas mas % visto ≥ mediana → as pessoas gostam de quem assiste, faltam cliques →
     fluxo `metadata` (título/thumb no longo, confirmado por CTR abaixo da mediana; no Short o "clique" é o
     primeiro segundo: confirme com **continuaram assistindo** abaixo da mediana e corrija no próximo roteiro);
   - **conteúdo**: views ok mas % visto bem abaixo da mediana → fluxo `retencao`; metadata nova não resolve.

### `retencao <ID>`
1. `vf analytics video=<ID>`; no projeto do vídeo:
   `python3 -I ${CLAUDE_PLUGIN_ROOT}/skills/metricas/scripts/cruzar.py out/analytics/yt-<conta>-<data>.json <ID>`
   (usa `roteiro/beats.json` alinhado e `data/words.json`; sem eles, só tempos).
2. Leia nesta ordem: **continuaram assistindo** (Shorts, Studio: a queda antes do 1º segundo, que a curva não
   mostra), 0-3 s (gancho), 10 % e 25 %, as `maiores_quedas`, o final (>100 % em Shorts = replay/loop).
3. Para cada queda: o que estava na tela e na fala (abra a keyframe do trecho:
   `$VF keyframes out/final_<formato>.mp4 -o out/metricas/kf --every 1`), causa provável **com evidência**, e a
   correção para o PRÓXIMO roteiro (padrão de `roteiro/templates/ganchos.md`, corte de explicação, virada mais cedo).
4. `relativa` < 0,4 num trecho = pior que vídeos de mesma duração ali; é o trecho a reescrever.
5. Leve as lições para `factory.yaml > analiticos` e para a skill `roteiro` (vale para o próximo vídeo; o
   vídeo publicado não se reedita).

### `metadata <ID | out/publicacao_<formato>.json>` (corrigir título, descrição, tags, legenda)
1. Leia a metadata atual (`videos[]` do JSON, ou o arquivo antes de publicar), o roteiro (`SCRIPT.md`) e a
   transcrição: a metadata **só promete o que o vídeo entrega**.
2. Aplique [Regras de metadata por plataforma](#regras-de-metadata-por-plataforma) por plataforma. Gere 5 títulos, pontue com a
   rubrica e recomende 1; reescreva descrição (2 primeiras linhas, capítulos dos beats, fontes, créditos),
   tags/hashtags e, no TikTok, a legenda.
3. Escreva `out/metricas/meta_<ID>.json` (`{title, description, tags, caption}`) e mostre o antes × depois:
   `$VF meta <ID> platform=yt meta=out/metricas/meta_<ID>.json` (prévia, não grava).
4. Revisor independente confere. **Pergunte ao usuário** antes de gravar:
   `$VF meta <ID> platform=yt meta=out/metricas/meta_<ID>.json aplicar=1` (salva o antes × depois em
   `out/analytics/meta-<ID>-<data>.json`). No TikTok a API não edita legenda: entregue o texto para colar no app.
5. Uma mudança por vez e espere 7-14 dias antes de julgar (compare `periodo` antes × depois). Não troque
   título de vídeo que está crescendo.

### `comentarios <ID>`
`vf analytics video=<ID> comentarios=1` → agrupe em: perguntas recorrentes, objeções/correções factuais,
pedidos de tema, elogios a um trecho específico. Cite frases curtas dos espectadores **sem nome de autor**.
Correção factual procedente vira comentário fixado sugerido (o usuário publica) e nota no `SCRIPT.md`.
Pedidos de tema vão para a `pauta.md` do canal.

### `pauta` (o que fazer a seguir)
Do JSON: temas/formatos acima da mediana em % visto E views; Shorts que puxaram inscritos
(`subscribersGained`); perguntas dos comentários. Proponha até 3 ideias com a evidência de cada uma e entregue
para a skill `canal` (nota na `pauta.md`). Sem dados de busca/tendência externos, diga isso.

## Relatório de análise
Os números vêm do `vf relatorio` (fluxo `relatorio`); a análise escrita usa [templates/relatorio.md](templates/relatorio.md) → `out/metricas/relatorio_<data>.md`. Cada afirmação
traz o número de onde veio. Nada de benchmark genérico como verdade: os limiares de
[Limiares](#limiares) são ponto de partida e perdem para a mediana do canal.

## Publicar e agendar (quando o usuário pedir)
`vf publish` posta longo e Short, agora ou agendado (detalhes em
[Publicar e agendar (`vf publish`)](../edicao/SKILL.md#publicar-e-agendar-vf-publish)). Postar é ação pública:
**só com pedido explícito do usuário** para aquele vídeo, conta e horário; o padrão continua `mode=rascunho`.

---

# Referências incorporadas (base permanente desta skill)

Estas seções eram arquivos soltos em `references/`; agora fazem parte da base e valem **sempre**, sem o usuário precisar pedir.
Em conflito com o texto acima, vale a seção mais específica e mais recente (reversos medidos > regra genérica).

## Sinais do Studio: o que cada número diz e o que fazer

Dados capturados pela extensão `vf studio` (não oficial) e lidos por `vf studio resumo`, `vf relatorio` e
`vf analytics` (`videos[].studio`). Complementam a API oficial: chegam **antes** dela (horas, não dias) e trazem
o que ela não tem (continuaram × ignorado, impressões e CTR, views por hora).

### O funil: diagnostique na ordem, pare no primeiro elo fraco

```
Short:  aparece no feed → CONTINUARAM ASSISTINDO → % visto / retenção → gostei/compartilhou → inscreveu
Longo:  IMPRESSÕES → CTR → retenção (30 s, 50 %) → duração média → inscreveu
```
Consertar um elo de baixo não salva um elo de cima quebrado: se metade desliza no primeiro segundo, mexer no
final do vídeo não muda nada.

| Sinal | Fonte | Lê assim | Se estiver fraco (contra a mediana do canal) |
|---|---|---|---|
| **Continuaram assistindo** (Shorts) | Studio | % de quem viu o Short no feed e não deslizou | o **primeiro segundo** (imagem + primeira palavra) não segurou: reescreva o gancho (skill `roteiro`, `ganchos.md`), primeiro quadro com movimento e assunto claro, texto na tela que complete a fala. Título/descrição não mudam isso |
| **Impressões** (longo) | Studio | quantas vezes a thumb foi mostrada | o YouTube não está testando o vídeo: tema/busca (pauta), título sem termo buscável, ou canal sem sinal ainda |
| **CTR das impressões** (longo) | Studio | % de quem viu a thumb e clicou | **embalagem**: thumb + título (fluxo `metadata`). A Ajuda do YouTube diz que metade dos canais/vídeos fica entre 2 % e 10 %; compare com a mediana do canal e com vídeos da mesma origem de tráfego |
| **Views por hora** (primeiras 1/3/6/24 h) | Studio | velocidade de distribuição | ver "Primeiras horas" abaixo |
| **Fontes de tráfego** | Studio / API | de onde veio a audiência | Short com quase tudo do Feed dos Shorts é o normal; longo sem "Pesquisa"/"Sugeridos" depois de 7 dias = título/descrição sem termo de busca ou tema sem demanda |
| **% visto / retenção** | API (24-72 h) | quanto do vídeo as pessoas veem | fluxo `retencao`, cruzando quedas com os beats |
| **Inscritos gerados** | API/Studio | conversão | formato a repetir quando alto; sem chamada clara/sem promessa de série quando baixo |

### Primeiras horas (curva por hora)

A série por hora começa no momento da publicação **só se** o vídeo foi aberto no Studio com a extensão nas
primeiras ~48 h (cada captura traz as últimas 48 h). Sem isso, `primeiras_horas.cobre = false`.

Leia nesta ordem:
1. **1ª hora × mediana da 1ª hora** dos Shorts do canal: é o teste inicial do YouTube com o público mais
   próximo (inscritos e quem já assistiu o canal).
2. **Forma da curva:**
   - sobe ou fica alta até a 3ª-6ª hora → o feed está expandindo o teste: não mexa em nada;
   - pico na 1ª-2ª hora e queda forte → o teste inicial não convenceu (cruze com **continuaram assistindo**);
   - plana e baixa desde o início → pouca exposição: horário de publicação, ou o tema não pegou no público
     do canal.
3. **24 h × mediana de 24 h**: o veredito do primeiro dia (fluxo `upload`).

Pontos de checagem sugeridos depois de publicar: **1 h, 3 h e 24 h** (abrir as análises do vídeo no Studio
com a extensão e rodar `vf relatorio video=<ID>`).

### Confiabilidade (diga sempre ao usuário)
- Dado do Studio é **não oficial** (lido da tela do Studio); os nomes podem mudar e um cartão pode sumir.
- `processando` = o Studio mostra 0 porque ainda não calculou (comum nas primeiras horas): não é zero.
- O período de cada cartão está em `periodo` ("Desde a publicação", "48 horas"...): não misture com a janela
  d7/d28 da API.
- Amostra pequena (< 5 Shorts com captura) → hipótese, não conclusão. A mediana com n=0 não compara nada.
- "Continuaram assistindo" é de Shorts; vídeo longo usa impressões/CTR.

## Regras de metadata por plataforma

Duas camadas: **limites da API** (o `vf` recusa ou corrige sozinho) e **boas práticas** (o editor de
metadata aplica; o revisor confere). Base de títulos do projeto: `skills/edicao/templates/publicacao.md`.

### Limites duros (o `vf publish`/`vf meta` checa)
| | YouTube | TikTok (API) |
|---|---|---|
| Título | ≤ 100 caracteres, sem `<` `>` | — (a legenda faz o papel) |
| Descrição / legenda | ≤ 5000 bytes, sem `<` `>` | ≤ 2200 caracteres (UTF-16) no post direto; rascunho (inbox) não leva legenda |
| Tags | soma ≤ 500 caracteres (vírgulas contam; tag com espaço conta aspas) | não existe: hashtags na legenda |
| Hashtags | > 60 na descrição → o YouTube ignora todas; as 3 primeiras aparecem perto do título | sem limite formal; use poucas |
| Capítulos | 1º em 00:00, ≥ 3, cada ≥ 10 s | — |
| Edição depois | `vf meta <ID> aplicar=1` (escopo youtube.force-ssl) | só no app |

### YouTube longo
- **Título**: o essencial nos primeiros ~60 caracteres (corta em busca/sugeridos e no celular). Termo que a
  pessoa buscaria + promessa ou curiosidade. Específico vence genérico (nome, número, lugar, época).
- **Thumbnail + título se completam**: a thumb não repete o título; no máximo 3-4 palavras; um assunto grande.
- **Descrição**: as 2 primeiras linhas (~150 caracteres) aparecem na busca: promessa + palavra-chave, em frase
  natural. Depois capítulos (dos beats `tipo: capitulo`), fontes, créditos, até 3 hashtags.
- **Tags**: peso pequeno na descoberta; servem para grafias alternativas e nome próprio (5-10 bastam).
- **Idioma**: `defaultLanguage`/`defaultAudioLanguage` corretos (o `vf` usa `factory.yaml > idioma`).

### YouTube Shorts (até 3 min, vertical)
- O título aparece sobre o vídeo no feed: **complementa o gancho falado, não repete**. ≤ 40 caracteres.
- O que decide é o primeiro segundo (imagem + fala), não a metadata; título novo raramente salva um Short
  com retenção baixa.
- Descrição curta (fontes/créditos) e `#Shorts` (o `vf` acrescenta se faltar). Ligue o Short ao vídeo longo
  relacionado no Studio (campo "vídeo relacionado"; não há na API).
- Thumbnail personalizada de Short não é confiável pela API: escolha o frame no app.

### TikTok
- **Legenda**: a primeira linha (≤ 80 caracteres) é o que aparece; ela reforça o gancho e diz do que se trata
  com as palavras que alguém digitaria na busca do TikTok. 3-5 hashtags **específicas** do tema (nada de
  `#fyp`/`#viral` genéricas). O texto na tela e a fala também são lidos pela busca: a palavra-chave deve
  aparecer em pelo menos um deles.
- `caption=` no `vf publish` (post direto) ou, sem ela, título + até 5 tags viram hashtags.
- **Não marque conteúdo de IA** (regra da fábrica): `ia=1` nunca é o padrão, nem entra em título, descrição, legenda ou tags; só com pedido explícito do usuário.
- Capa: `capa_ms=<ms>` aponta o frame do gancho.

### Rubrica de título (0-2 cada, total 10)
| Critério | 0 | 1 | 2 |
|---|---|---|---|
| Clareza | não dá para saber do que é | entende com esforço | entende em 1 leitura |
| Curiosidade honesta | nenhuma ou isca que o vídeo não paga | alguma | lacuna clara que o vídeo fecha |
| Especificidade | genérico | um detalhe | nome/número/lugar concreto |
| Busca / contexto | sem termo buscável (longo) ou repete o gancho (Short) | parcial | termo no começo (longo) / complementa o gancho (Short) |
| Tamanho | estoura o limite visível | no limite | cabe com folga |

Recomende o maior total; empate → o mais curto. O revisor reprova qualquer título que prometa algo que o
roteiro não entrega (vale mais que qualquer pontuação).

### Limiares
Ponto de partida quando o canal ainda não tem mediana própria (< 5 vídeos do tipo). **A mediana do canal
vence sempre** (`medianas` no JSON do `vf analytics`).
| Sinal | Short (YT) | Longo (YT) | TikTok |
|---|---|---|---|
| % visto médio (averageViewPercentage) | bom ≥ 70 %; > 100 % = replays | bom ≥ 40-50 % | — (API não dá) |
| Retenção nos primeiros 3 s / 30 s | queda forte em 0-3 s = gancho | queda > 30 % em 30 s = abertura lenta | — |
| `relativeRetentionPerformance` | < 0,4 no trecho = pior que vídeos de mesma duração | idem | — |
| Engajamento (likes+coment+shares)/views | — | — | compare com a mediana; shares por mil é o sinal mais forte |
| Continuaram assistindo (Studio) | sem benchmark público confiável: compare com a mediana dos Shorts do canal; abaixo de 50 % = mais da metade deslizou antes de assistir | — | — |
| CTR das impressões (Studio) | — | a Ajuda do YouTube: metade dos canais/vídeos fica entre 2 % e 10 %; compare na mesma fonte de tráfego | — |

Sinais de diagnóstico rápido:
- views baixas + % visto ≥ mediana → **embalagem** (título/thumb/primeiro segundo);
- views ok + % visto baixo → **conteúdo/ritmo** (roteiro);
- tráfego quase todo de "feed de Shorts" e nada de "busca" num longo → título/descrição sem termo buscável;
- muitos inscritos ganhos num vídeo → formato a repetir (`pauta`).
