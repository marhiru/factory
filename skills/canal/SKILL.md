---
name: canal
description: "Preparo e operação de um canal da fábrica de vídeo (YouTube/TikTok): entrevista do canal (posto 0 da esteira, 5-6 sugestões por etapa) que grava o perfil e define nicho, promessa, formato fixo, voz, elenco, estilo visual e regras de originalidade num canal.yaml; monta o banco de pautas com nota; checklist de criação do canal (nome, @, avatar, banner, sobre, playlists, padrões de upload); cadência de produção na esteira; e revisão semanal de métricas (viewed vs swiped, APV, retenção). Use quando o usuário quiser criar ou planejar um canal, escolher nicho, montar pauta de vídeos, ou revisar o desempenho de um canal."
argument-hint: "novo <nome> (entrevista) | pauta | revisar"
---

# Canal (antes do primeiro vídeo, e toda semana)

`VF=${CLAUDE_PLUGIN_ROOT}/bin/vf`

## Antes de qualquer passo: leituras e travas do perfil
`$VF perfil leitura etapa=canal` (o mesmo que `factory.yaml > leitura.canal`): leia **todos** os arquivos listados antes de
começar. Não são opcionais e não dependem de o usuário pedir: o perfil (`cartoon-3d` por padrão em short, `estatico` em
long) já decidiu. A etapa só vira `feito` com as travas de `$VF perfil travas etapa=canal` satisfeitas. Sem projeto
(fora de uma pasta com `factory.yaml`), use `$VF perfil leitura etapa=canal perfil=<perfil do canal ou padrão>`.


Ferramental JS/TS: siga [Bun e tsgo/tsrs](../factory/escopos/ferramental.md#ferramental-javascript-e-typescript) ao executar ou alterar scripts e templates.

Um canal da fábrica é um **formato repetível**: o mesmo tipo de história, a mesma voz, o mesmo mundo visual e a mesma estrutura de roteiro, com temas sempre novos. O vídeo é feito pela `factory`; esta skill decide **o quê** e **para quem**, e mede o resultado.

Pasta do canal: `~/Projects/canais/<canal>/` com `canal.yaml`, `pauta.md`, `style-bible.md`, `metricas.md` e `kit/` (sprites do elenco fixo, plates/sets recorrentes, voz, logo). Os projetos de vídeo apontam para ela (`novo.sh --canal <pasta>`).

## Escopos desta skill (carregue só o que o perfil ativo manda)

O núcleo acima vale para todo perfil. O resto fica em `escopos/` e só entra quando o perfil (ou o passo) precisa; `$VF perfil leitura etapa=<etapa>` lista exatamente o que ler.

| Escopo (`escopos/<nome>.md`) | Quando |
|---|---|
| [cartoon](escopos/cartoon.md) | perfis `cartoon-3d` e `cartoon-2d` |

## `novo <nome>`: entrevista (posto 0 da esteira, uma vez por canal)
A entrevista é uma **etapa de alto nível da esteira**: dono é o agente **produtor** (você), estado em
`canal.yaml > etapas.entrevista`, e nada do canal é produzido com ela `pendente` (`vf lote` recusa). Ela troca dezenas
de especificações por vídeo por 7 respostas uma vez só.

1. Copie `templates/canal.yaml` e `templates/pauta.md` para `~/Projects/canais/<nome>/`.
2. **Entrevista** pelas etapas de `${CLAUDE_PLUGIN_ROOT}/entrevista.yaml`, na `ordem` dele:
   - Mostre cada etapa como **lista numerada 1-6** no texto (a ferramenta de pergunta só aceita 4 opções): rótulo em
     negrito + uma linha de "como fica". A **1 é sempre a recomendada** para o que o usuário já disse.
   - Mande **3-4 etapas por mensagem** (duas mensagens no total) e peça só os números: "responda `1, 3, 2, 1`" ou texto
     livre. Etapa com `gerar: true`: escreva as 5-6 opções na hora, seguindo o `como:`. `multipla: true` aceita `1+5`.
   - Opções do perfil e do roteiro mostram o custo quando importa (render lento do `cartoon-3d`, cota do Flow no `estatico`).
   - Resposta vazia ou "tanto faz" = opção 1. Não faça perguntas fora da entrevista.
   - Depois da etapa `perfil`, pule as etapas cujo `pula_se` tem o perfil escolhido e inclua as de `so_se` (ex.: canal
     de `cortes` não tem roteiro, visual, voz nem som; tem a etapa `cortes`: fontes, visual do corte, cortes por live).
3. Grave as respostas pelo `grava:` de cada opção: `perfil` e campos do canal; no `custom:` só o que **diverge** do
   perfil-base (`$VF perfil campo <perfil> roteiro` etc.). Confira com `$VF perfil leitura perfil=<perfil>`.
4. **Teste de originalidade** (obrigatório, ver abaixo).
5. **Kit** (`etapas.kit`, condição para volume): style bible (`assets`), elenco fixo (sprites ou personagens do
   perfil), voz fixa (ref do Chatterbox ou voice_id), 3-5 cenários recorrentes, logo. Use as leituras do perfil.
6. Pauta inicial: 30+ ideias com nota no `pauta.md`.
7. Marque `etapas.entrevista: feito` e `etapas.kit: feito`, e mostre o resumo do canal numa tabela (perfil, roteiro,
   visual, voz, som, cadência). Depois: `templates/setup.md` (criação na plataforma; o usuário faz os cliques) e 3
   pilotos pela `factory` antes do primeiro post.

Mudar o canal depois: rode só a etapa da entrevista que muda (mesma lista 1-6) e regrave o campo.
Use referências estudadas (`ref/<canal>/ESTUDO.md` do projeto e o escopo `cartoon` de `skills/analise/escopos/cartoon.md`) **pela gramática**, nunca pelo tema.

## `pauta`
Mantenha `pauta.md` com 30+ ideias com nota (critérios no template). Produza sempre a de maior nota que ainda não foi feita, alternando subtemas. Ideia com nota < 7 não entra na fila.

## `revisar` (semanal)
Use a skill `metricas` (fluxo `auditoria`) para puxar e ler as métricas dos últimos vídeos com `vf analytics platform=yt|tiktok` (depois de `vf auth`; retenção por vídeo com `video=ID`, ver `skills/edicao/escopos/plataformas.md#plataformas-autorização-publicação-agenda-e-analíticos`), ou o usuário exporta do Studio/cola os números, para `metricas.md` e tire **uma** decisão por semana:
| Sinal | Leitura | Ação |
|---|---|---|
| Viewed vs. swiped < 70% | alerta para investigar escolha de assistir no contexto do canal | comparar mesma idade e formato; conferir quadro inicial e testar uma hipótese |
| APV < 80% num short | consumo agregado merece investigação | conferir definição e denominador; localizar queda somente com curva e testar o trecho |
| Um tema explode (10x a média) | sinal exploratório, sujeito à base e idade | propor derivados originais com hipótese registrada; validar por repetição antes de adotar |
| Views caem em série | fadiga do formato ou cópia | trocar o tipo de mecanismo/cenário, nunca a voz ou o elenco |

## Regras de originalidade (anti-"conteúdo inautêntico")
O YouTube agrupa vídeos parecidos (*semantic IDs*) e desmonetiza conteúdo repetitivo/inautêntico. Por isso:
- Copie **gramática** (ritmo, estrutura, tipos de FX), nunca tema, título, personagens, voz, paleta ou mundo de outro canal.
- Cada vídeo tem pesquisa própria com fonte e um ângulo que o canal de referência não fez.
- Imitadores diretos desse canal não decolaram (o YouTube agrupa vídeos parecidos por *semantic IDs* e tem política contra conteúdo inautêntico/repetitivo desde jul/2025).
- O canal tem **pelo menos 3 marcas próprias**: elenco, voz, paleta/mundo, bordão de abertura, ou um elemento visual recorrente.
- Nada de reenviar o mesmo vídeo com mudanças mínimas; recortes de um longo viram shorts com edição própria (`recorte`).

## Pauta e revisão de cenários “e se”

Para o `principal`, escreva na pauta o que muda para o público brasileiro, o interesse em jogo e uma posição ou alternativa que se possa discutir com fatos. A direção editorial confirmada em 28/11/2026 é oferecer base para o espectador defender uma ideia de interesse nacional. Se a consequência recair no exterior, demonstre a conexão com o Brasil ou registre a exceção editorial. Use curiosidade, rankings e comentários como insumos para investigar a pauta, preservando fontes e incerteza.

Na revisão semanal, compare Shorts de mesma idade pública no próprio canal. Registre o sinal que motiva a pauta, a variável a testar e a regra de decisão. Um pico isolado gera uma hipótese de pauta. Use os limiares existentes como alertas e a curva temporizada para investigar abandono, quando houver. Antes de replicar uma estrutura, documente as diferenças de duração, voz, tema e horário.

Ciclo 29/11 ([estudo](../../ref/c10-brasil/ciclo-29-11-gasolina-cafe-itaipu.md)): na pauta do `principal`, prefira recortes em que o Brasil é protagonista ou peça de que o mundo precisa. Tema binacional ou com protagonista estrangeiro exige ponte explícita com o público brasileiro (H7; Itaipu teve 45,9 % de views do Brasil, contra 94 % do minério). Promessa de benefício sem perda ou tensão ("café mais barato") é pauta fraca para o formato "e se". Cadência de partida: no máximo 1 Short a cada 24 h, sem publicar durante as primeiras 12 h do anterior (H9). Hipóteses, não regras fixas: revise com a métrica de cada uma.
