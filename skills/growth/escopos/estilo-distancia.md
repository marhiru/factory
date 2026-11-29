# Escopo `estilo-distancia` da skill growth

Como tornar **produtiva** a medição de estilo (`skills/analise/escopos/estilo-distancia.md`, código do reelmimic) sem cair no conflito que o usuário reconheceu: otimizar a semelhança com uma referência empurra o canal para a imitação (cluster do Semantic ID com o canal imitado, risco de conteúdo repetitivo/inautêntico, e imitadores diretos "não decolaram" segundo a `canal`). O usuário decidiu usar a ferramenta mesmo assim, **como ferramenta**. Este escopo define o uso.

Estado: proposta do time em 28/11/2026, com a revisão adversária registrada no fim. Tudo aqui é `hipótese` até haver dados do canal.

## Evidência de calibração (medida por nós, 28/11/2026)
Vídeo-base: `curto_teste.mp4` (15 s, sem áudio, 2 planos detectados). A saída da ferramenta é **similaridade 0-100 (100 = idêntico)**, não distância.
| Comparação | Geral | O que reagiu | Leitura |
|---|---|---|---|
| ele mesmo | 100 | tudo 100 | teste-reteste: ok |
| 1,5× mais rápido | 81,9 | ritmo 52,4; tensão 77,3 | detectou a mudança de ritmo |
| menos saturado e mais escuro | 65,1 | paleta 0,7; quadros 76,9 | detectou a mudança de cor |
| recompressão crf 35 (mesmo conteúdo) | 94,5 | **tensão 78,1; picos [7,3] → [2,9; 7,3]** | **ruído de medição:** só a compressão derrubou a tensão ~22 pontos e criou um pico novo |
Leitura (`medido`, n=1 vídeo, 3 perturbações, **sem réplica e sem piso de ruído por componente**): a ferramenta **detecta mudança grosseira** de ritmo e de cor. **Não** mostra que ritmo e paleta sejam robustos, nem que "ritmo" meça algo como "respiro antes do golpe". A queda de tensão com recompressão é observação de uma perturbação; atribuí-la à falta de áudio é inferência (o vídeo é mudo nos dois lados). O vídeo-base tem **3 planos e a ferramenta leu 2**: a detecção de cortes em render 3D está em dúvida e contamina a leitura de ritmo.

## Critério de entrada e de saída (antes de qualquer uso)
- **Entrada:** só os usos 1 e 2 estão liberados, e com o caveat acima. Os usos 3 a 6 ficam **suspensos** até medirmos, em ≥ 5 vídeos nossos: (a) o **piso de ruído por componente** (mesmo conteúdo, recompressões e re-renders diferentes, com e sem áudio) e (b) o **acerto de cortes/planos** nos renders 3D.
- **Saída:** se o piso de ruído de um componente for maior que a mudança que queremos detectar, ou se o acerto de planos ficar abaixo do aceitável para o experimento, o componente **sai de uso**. Se após 20 vídeos nenhuma verificação de manipulação ou defeito tiver mudado uma decisão, a ferramenta é **abandonada** (registrar em `growth.md`).

## Usos permitidos (em ordem de valor)
1. **Verificar a manipulação do experimento (principal).** Quando um experimento em `growth.md > experimentos` muda uma variável de gramática (ex.: "respiro antes do golpe", "câmera sempre em movimento", "corte na batida"), meça o vídeo antes de publicar para provar que a variável **mudou de fato** no render, no componente certo e acima do piso de ruído. Evita ler resultado de um teste que não aconteceu.
2. **Detectar defeitos:** `motion_check` (congelamento, preto, branco, cortes duros) em todo render. Já é imposto pelo hook de olhar-depois-de-renderizar para preto/congelado.
3. **Corredor só como DESCRIÇÃO (suspenso até a entrada acima).** Com ≥ 5 referências, registre a faixa de cada componente de gramática para **entender** o espaço, nunca como meta: "cair dentro do corredor" é a mesma otimização de semelhança com outro nome. Com n=5, p10 e p90 são quase o mínimo e o máximo; cite os valores brutos. Cada referência entra com **proveniência**: quem a escolheu, por quê, e quais foram **descartadas** e por quê. O corredor herda o gosto de quem escolhe; diga isso ao ler. **Fracasso = má qualidade (decisão do usuário, 28/11/2026)**, não poucas views: referência negativa é a que o usuário (ou o QA/revisor da fábrica) julga de má qualidade, com o motivo registrado. Isso descreve o espaço da **qualidade**, não do crescimento: a ferramenta pode mostrar como a má qualidade se parece em gramática, mas **não** prova que qualidade gera views.
4. **Teto de similaridade: 95 (decisão do usuário, 28/11/2026).** Similaridade de **estilo geral** (0-100) de um vídeo nosso com **qualquer referência única** que chegue a **≥ 95** = **bloquear** no guardião de risco: o vídeo volta para diferenciação (ritmo, câmera, composição) antes de publicar. Abaixo de 95, só registro, para ver saltos e tendência por referência. Aplica-se por referência (não pela média). Leitura honesta do número: na calibração, **o mesmo vídeo recomprimido deu 94,5**, então 95 pega **cópia quase idêntica**, não "estilo parecido"; imitação de estilo fica bem abaixo disso. Por isso o teto é **um mínimo de segurança, não prova de originalidade**: a originalidade continua sendo checada pela regra da `canal` e pelo `preflight`. Atenção: similaridade de estilo da ferramenta **não é** similaridade de Semantic ID; nenhum dado liga as duas. Revisar o 95 quando houver comparações reais (se vídeos claramente derivados ficarem em 80-90, o teto está alto demais).
5. **Consistência de série (R2):** meça a similaridade entre os nossos próprios vídeos do canal (identidade visual e ritmo do formato fixo). Série reconhecível é desejável; a faixa saudável também é desconhecida e se calibra com dados.
6. **Ranking interno (futuro):** com ≥ 20 vídeos do mesmo formato e idade, comparar a gramática dos de maior e de menor retenção **do próprio canal** para gerar hipóteses (nunca regra). Abaixo desse n, não fazer.

## Usos proibidos
- **Minimizar a distância a uma referência** como objetivo de otimização (o `optimize/` com CMA-ES do reelmimic **não** foi trazido e não deve ser usado para isso).
- Copiar paleta, personagem, tema, título, voz ou mundo da referência (regra de originalidade da `canal`).
- Tratar a nota geral ou o pico de tensão como veredito de qualidade, ou decidir só por ela.
- Tratar corredor ou teto como alvo de otimização ("chegar perto sem passar" é Goodhart).
- Corrigir um vídeo só porque um achado em palavras (ex.: "sem respiro antes do golpe") apareceu: o achado manda **olhar**, não mudar.
- Concluir causa: "se parecer com a referência rende views" é hipótese, não achado.

## Riscos de uso (apontados pela revisão)
- **Múltiplas comparações:** dezenas de vídeos por dia contra várias referências fazem aparecer achado "major" por acaso. Não aja em achado isolado; exija repetição em vídeos diferentes.
- **Referência dominante:** quem escolhe as referências escolhe o nosso estilo; registre a escolha e varie as referências.
- **Ranking interno (uso 6):** sem controle de tema, série e múltiplas hipóteses, gera falsa correlação; só como hipótese, com n ≥ 20 e hold-out.

## Como o growth lê o resultado (protocolo cético)
Cada medição entra no dossiê com: **confiança** `medido` (nosso render, componente, versão da ferramenta, n=1) · **referência** `reportado` (a ferramenta mede uma amostra escolhida por sucesso) · **piso de ruído** do componente · **explicação alternativa** (compressão, falta de áudio, detecção de plano errada) · **o que refutaria** (ex.: o componente não muda quando mudamos a variável; ou muda sem que a retenção mude em ≥ N vídeos).
Guarde `fp.json` e `style_distance.json` em `out/analise/` do vídeo e registre o caminho em `growth.md`.

## Perguntas em aberto (o time pede estes dados)
1. ~~Teto de similaridade~~ **respondido: 95** (ver uso 4). Falta saber como o usuário reconhece "cópia" na prática, para calibrar o 95 com casos reais.
2. ~~O que é fracasso~~ **respondido: má qualidade.** **Em aberto: quem escolhe as referências** do corredor (≥ 5, canais diferentes, com negativas de má qualidade incluídas)?
3. A ferramenta acerta **cortes e planos** em nossos renders 3D? (o short de 15 s com 3 planos foi lido como 2.)
4. O piso de ruído de cada componente em mais vídeos, para fixar a **margem mínima** de um experimento.

## Revisão adversária (revisor independente)
Revisor independente (subagente sem o contexto), 28/11/2026: **APROVADO COM CORREÇÕES**. Refutou: "robustos" com n=1 sem réplica; piso de ruído só observado na tensão (nenhum para ritmo/paleta); atribuição da queda de tensão à falta de áudio como inferência; p10-p90 com n=5; "teto" sem valor não bloqueia nada; planos mal detectados invalidam a leitura de ritmo; corredor e teto viram alvo (Goodhart); comparações múltiplas; ausência de critério de saída. **Todas as correções de maior valor foram aplicadas acima** (calibração rebaixada, critério de entrada/saída, corredor e teto sem papel de meta). Não aplicado: nenhum dado novo foi medido ainda; o escopo continua `hipótese`.
