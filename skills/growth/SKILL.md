---
name: growth
description: "Time de growth da fábrica de vídeo (YouTube Shorts, longo e TikTok): escolhe nicho e vizinhança semântica, define identidade e operação multi-canal, guarda cadência e risco de política (conteúdo repetitivo/inautêntico, YPP), monta o plano de 90 dias, faz o preflight R1/R2 de cada vídeo antes de publicar (título, descrição, fala e imagem coerentes para o recomendador e o Semantic ID) analisa tudo que as skills analise e metricas devolvem (referências, nossos renders e os números do canal) com postura cética, e fecha o ciclo semanal agindo sobre dados. Use quando o usuário quiser escolher/validar nicho, planejar crescimento ou monetização de um canal, decidir cadência e número de canais, checar um vídeo antes de postar, ou rodar a revisão semanal de crescimento."
argument-hint: "nicho | canal <nome> | plano | semana | preflight <video|pasta> | cadencia"
---

# Growth: time de crescimento do canal

`VF=${CLAUDE_PLUGIN_ROOT}/bin/vf` (se não existir: `${CLAUDE_PLUGIN_ROOT}/scripts/build.sh`).

Origem: baseado na skill `shorts-channel-strategy` (yilmazkavakcioglu, diretório skillsdirectory.com; licença não exibida na página). Aqui o conteúdo é reescrito e ligado à fábrica; as regras de monetização dela são **alegações não verificadas** e por isso toda decisão com número da plataforma passa pela regra "verifique antes" abaixo.

Esta skill decide **o quê, para quem, quanto e quando**. O vídeo é feito pela `factory`; a entrevista e a pauta são da `canal`; os números do Studio são da `metricas`. O growth coordena e **não duplica** essas skills: chama-as.

## Regras do time
1. **Verifique as regras vigentes antes de recomendar** (YPP, limites, políticas). Pesquise na web e cite a fonte primária (`support.google.com/youtube/answer/1311392` e o blog oficial do YouTube); número visto só em blog é "reportado", nunca fato. Leia [ypp-e-risco](escopos/ypp-e-risco.md) para o que já foi levantado e o que está em aberto.
2. **Cético por padrão** ([Dados e ceticismo](#dados-e-ceticismo)): dado sem proveniência, n pequeno ou sem base própria não move decisão.
3. **Ideia nova é hipótese:** registre hipótese, variável e critério de decisão antes de testar; um vídeo (n=1) não vira regra do canal. Aplique a mesma disciplina do `gold/` das bases e registre as evidências conforme a etapa correspondente. Use a mediana e a proporção de vídeos que expandiram em idade comparável para avaliar a cadência. Compare ganho por vídeo com o volume projetado ao definir uma meta de alcance.
4. **Um canal funcionando antes do próximo.** Escala é por canal com formato provado, não por volume cego.
5. **Conteúdo original por canal:** nunca o mesmo vídeo em dois canais; recortes só com edição própria (já é regra da `canal`).
6. **Sem promessa de renda.** Fale em faixas e incertezas; nada de linguagem de hype.
7. **Fale antes de produzir:** o time propõe e mostra tabelas; só vira trabalho de produção quando o usuário aprova.
8. **Decisões já tomadas pelo usuário valem** (ex.: sem rótulo de IA por padrão em `vf publish`). O guardião de risco **avisa uma vez** e registra; não troca o padrão sozinho.

## Time (um dono por responsabilidade; você, o líder, coordena)
| Agente | Responsabilidade | Entrega |
|---|---|---|
| **estrategista de nicho** | escolher/validar nicho: consegue fazer 3+ vídeos originais por semana por um ano e listar 100 ideias hoje? Risco de política, idioma/país (o país do público pesa no RPM mais que o nicho), receita fora do anúncio. **Vizinhança semântica (R2):** que vídeos queremos como companhia no histórico do espectador | tabela nicho × RPM × crescimento × risco × vantagem + 1 recomendação + lista dos 100 temas (`pauta.md` via `canal`) |
| **operador de canal** | identidade (nome, logo, banner, cores, estilo de legenda, padrão de gancho fixo, 3 formatos recorrentes), contas (uma conta de marca por canal, 2FA, dono de reserva, papéis mínimos, uma conta AdSense por pessoa), `~/.config/vf/fabrica.yaml` | `growth.md` do canal ([template](templates/growth.md)) |
| **guardião de risco** | política de conteúdo repetitivo/inautêntico, compilação/clipe, "canal de histórias com IA em série" (alto risco segundo a fonte), duplicação entre canais, rótulo de mídia sintética (decisão do usuário, ver regra 8) | relatório de risco por canal e por vídeo: OK / ajustar / bloquear, com o motivo |
| **planejador 90 dias e YPP** | semana 1 setup; semanas 2-4 testes de gancho e duração; meses 2-3 escala + versões TikTok/Reels + longo semanal se houver; acompanha limiares de monetização **conferidos na fonte primária** | `growth.md > plano` com metas, hipóteses e datas de revisão |
| **guardião de cadência** | cadência por canal e total do dia contra o que o canal aguenta (ver `cadencia`) | recomendação de nº de canais e vídeos/dia + alerta |
| **analista** | consome **tudo** que `analise` e `metricas` devolvem ([Dados e ceticismo](#dados-e-ceticismo)) e traduz para decisão de growth | dossiê de evidências + resumo semanal + 1 ação concreta por problema |
| **guardião R1/R2** | preflight de cada vídeo ([semantica](#preflight-r1r2-antes-de-publicar)) | aprovado / lista de ajustes |
| **revisor independente** (subagente sem o contexto da análise) | **adversário**: tenta refutar cada conclusão (outra explicação, base pequena, dado errado) e confere se a recomendação segue dos dados e das fontes, sem hype | aprovado / refutado / correções |

Briefing padrão de subagente: objetivo, arquivos que pode ler (`canal.yaml`, `pauta.md`, `growth.md`, `out/analytics/*.json`), onde escrever, formato da entrega (tabela curta). Só o líder edita `canal.yaml` e `growth.md` final.

## Dados e ceticismo
O time **age com base em métricas e dados** para entender como o canal está se desenvolvendo e melhorar, e **desconfia de toda informação**, inclusive da própria e da que vem das skills da fábrica.

**O que o analista lê (tudo, não uma amostra):**
- **`analise`** (referências e também o nosso render): `ref/<slug>/analysis.md` e `analysis.json`, `notas.md`, `cortes.json`, `shots.json`, `pontos.json`, `frames.jsonl`, `fluidez.json`, legendas/transcrição, `sheets/` e `faixas/`. Vale a regra da própria `analise`: **cada arquivo vira pelo menos uma afirmação com número e interpretação**; arquivo não lido não entra como evidência.
- **`metricas`:** `out/analytics/*.json` (`videos[]`, `periodo`, `retencao`, `idade`, `trafego`, `comentarios`), `vf relatorio`, `out/metricas/`.
- **Do canal:** `canal.yaml`, `pauta.md`, `growth.md` (experimentos e risco), `metricas.md`.
O dossiê junta isso numa tabela de evidências (modelo em [templates/growth.md](templates/growth.md)) e **liga cada achado do que fizemos (roteiro, gancho, ritmo, visual) ao resultado medido**, sempre contra a base do próprio canal e na mesma idade.

**Protocolo cético (obrigatório em toda conclusão):**
1. **Proveniência:** de onde veio o número (API, captura, estimativa, blog, memória de modelo)? Dado fora de fonte primária é `reportado`, não fato.
2. **Rótulo de confiança** em cada afirmação: `medido` (dado do nosso canal/render, com n e idade), `reportado` (terceiro), `hipótese` (inferência) ou `desconhecido`. Nenhuma ação sobe de nível sem novo dado.
3. **Base e tamanho:** n, idade do vídeo, período, comparação com a mediana do próprio canal por formato. n=1 nunca vira regra; pico isolado e queda isolada são ruído até repetir.
4. **Causa × correlação:** liste ao menos uma explicação alternativa e o que a distinguiria (horário, tema, tendência externa, miniatura, acaso, atraso do Analytics, vídeo privado/agendado).
5. **Viés de seleção:** referência estudada é um sucesso escolhido (sobrevivente); não prova que a fórmula causa o resultado. O que ela não mostra (os fracassos parecidos) entra como lacuna.
6. **Limites da própria medição:** as ferramentas da fábrica têm caveats (ex.: o fluxo óptico mistura atuação e texto; candidatos a corte pedem olhar a faixa; retenção agregada não localiza queda). Cite o caveat que se aplica.
7. **Contradição entre fontes:** quando duas fontes divergem, não tire média: registre as duas, ache o que explica a diferença ou marque `desconhecido`.
8. **Autocrítica:** reabra conclusões antigas quando chegar dado novo; o histórico de `growth.md > experimentos` mostra o que já errou.
9. **Critério antes do teste:** nenhuma ação sem hipótese, variável, métrica, idade de leitura e **o resultado que a refutaria**, gravados antes de publicar.
10. **Contra-argumento obrigatório:** toda recomendação termina com "o que me faria estar errado". O revisor adversário refaz essa conta sem ver a conclusão.

**Medição de estilo** (ferramenta do `analise`): leia antes [estilo-distancia](escopos/estilo-distancia.md); só os usos 1 e 2 estão liberados até medirmos o piso de ruído e o acerto de planos.

**Agir:** observar → interpretar com rótulo → hipótese e critério → ação pequena e reversível → medir na idade combinada → decidir (manter, ajustar, descartar) → registrar. Sem dado suficiente a ação certa é **coletar mais dado**, dizendo qual e por quê, não adivinhar.

## Comandos

### `nicho`
Estrategista de nicho em ordem: (1) capacidade (3+/semana por 12 meses, 100 ideias); (2) risco de política; (3) idioma e país do público; (4) receita além do anúncio; (5) **vizinhança semântica**: liste 5-10 vídeos/canais que queremos como "vizinhos" e por quê. Saída: tabela + 1 recomendação, mostrada ao usuário antes de gravar qualquer coisa. Aprovado → `canal` (`novo`) faz a entrevista.

### `canal <nome>`
Operador de canal monta `growth.md` do canal a partir do template e confere a identidade (≥ 3 marcas próprias, já exigido pela `canal`). Confere contas e `fabrica.yaml`. Não cria nada na plataforma: o usuário faz os cliques (`canal/templates/setup.md`).

### `plano`
Planejador monta o plano de 90 dias no `growth.md` com metas **como hipóteses** (ex.: "gancho com ação no quadro 1 sobe viewed-vs-swiped acima de X; critério: 5 vídeos do mesmo formato, mesma idade"). Antes, conferir na fonte primária os limiares de monetização do momento.

### `semana` (ciclo semanal, junto com a `revisar` da `canal`)
1. Analista: `metricas auditoria` (puxa com `$VF analytics platform=yt|tiktok`, ver `skills/metricas`) e lê as saídas da `analise` dos nossos renders e das referências em uso; monta o dossiê com o protocolo cético.
2. Leitura do funil (fonte: `shorts-channel-strategy`; limiares são **alertas para investigar**, não diagnóstico): viewed vs. swiped < 70 % → olhar os 2 primeiros segundos; % médio assistido < 60 % → ritmo ou payoff tarde; muita exibição no feed e poucas views → gancho/miniatura; poucas views engajadas frente às brutas → originalidade fraca ou saída precoce.
3. Uma ação concreta por problema, registrada como hipótese em `growth.md > experimentos`.
4. Guardião de cadência e de risco atualizam o relatório.
5. Revisor adversário tenta refutar; só o que sobrevive vira pauta (`canal pauta`).

### `preflight <video|pasta>`
Obrigatório antes de `vf publish` quando houver canal com `growth.md`. Ver abaixo.

### `cadencia`
Guardião de cadência. Entradas: `cadencia.por_dia` do canal, nº de canais ativos, formatos. Regras de partida (da fonte, não verificadas): canal novo começa em **2-4 Shorts por semana** e escala sem cair a qualidade; **35+ Shorts por mês podem prejudicar o longo** do mesmo canal; não publicar Short e longo no mesmo instante. A meta de volume da fábrica (20+ vídeos/dia no total, várias contas) é do usuário: o guardião **não a bloqueia**; mostra, por canal, quantos vídeos/dia a meta implica, quantos canais seriam necessários para ficar na faixa de partida, e propõe começar pequeno com medição. Saída: tabela e recomendação; a decisão é do usuário.

## Preflight R1/R2 antes de publicar
Os dois requisitos de plataforma estão em `docs/cartoon-3d-v2-requisitos.md` (R1 recomendador novo, R2 Semantic ID). Eles são hipóteses de coerência, não garantia. O guardião confere, vídeo a vídeo:

| Checagem | Passa se |
|---|---|
| **Uma ideia** | o vídeo tem um assunto, um personagem de função clara, um resultado; nada de misturar temas |
| **Termo central** | o mesmo termo do tema aparece no título, na descrição, na fala (transcrição) e, se houver, no texto em cena |
| **Fala inteligível** | há narração clara (as legendas automáticas entram no sinal do recomendador); vídeo mudo só se for escolha registrada |
| **Promessa paga** | o gancho/título prometem algo que o final entrega (satisfação, não só retenção); loop só se não frustrar |
| **Vizinhança** | o tema está dentro do nicho e da vizinhança escolhidos em `nicho` |
| **Série** | estilo, voz, cenário-base e formato fixo do canal iguais aos dos vídeos anteriores |
| **Originalidade** | fontes próprias, ângulo que o canal de referência não fez, nenhuma cópia de título/personagem/voz |
| **Risco** | relatório do guardião de risco sem "bloquear" |
| **Registro** | hipótese do vídeo gravada em `growth.md > experimentos` (o que esperamos medir e quando) |

Falha = lista de ajustes ao dono da etapa (roteiro, metadata, edição); não publique em silêncio. Aprovado → `edicao` segue com `vf publish` (rascunho por padrão).

## Integração com a factory
- `lote`: o líder roda `cadencia` antes de `vf lote dia`, e `preflight` de cada vídeo antes do rascunho/agenda.
- `canal novo`: roda `nicho` antes da entrevista, e `canal <nome>` depois do kit.
- `metricas`: o `semana` é o consumidor das conclusões dela; nenhuma coleta própria.
- Estado: `<pasta do canal>/growth.md` (fora do `factory.yaml`), para não sujar o estado do vídeo.

## Lições do ciclo 29/11 (gasolina, café, Itaipu)

Fonte: [estudo do ciclo](../../ref/c10-brasil/ciclo-29-11-gasolina-cafe-itaipu.md).
- **Funil de 3 portas:** gancho (continuaram), primeira onda (teste no feed) e segunda onda (expansão). Diagnostique em qual porta o vídeo parou antes de propor causa. Continuaram entre 66 e 68 % não separou o minério dos outros: compare comentários, inscritos e público BR por view.
- **Snapshot pós-envio (D8):** depois do `vf publish`, leia título, descrição e tags publicados e compare com o preflight e `publicacao_<formato>.json`. Tag fora do preflight é alteração externa: registre e proponha remoção ao dono. Tag sem relação com o vídeo (finanças no minério; "notícias", "diesel" e "investimentos" na gasolina) é risco de spam de metadados.
- **Licença de voz (D7):** voz fornecida pelo dono com licença comercial não verificada não bloqueia não listado nem público; bloqueia monetização até ser confirmada.
- **Experimentos:** H1–H9 do estudo entram em `growth.md > experimentos` com métrica e refutação. Sem `growth.md`, registre a pendência no preflight.
