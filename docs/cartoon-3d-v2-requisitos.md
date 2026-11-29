# Perfil cartoon-3d v2: requisitos (recriação do zero)

Status: rascunho de 27/11/2026. Fonte do que o vídeo pede: vídeo 1 (`87qq6Mzz2D8`, transcrito localmente). O vídeo 2 ainda não foi enviado.
Regra do usuário: **mesma ideia, não a mesma coisa nem o mesmo formato**. Tudo do cartoon-3d anterior (referências `ref/cam-*`, alvos de câmera A/B, números de look, template da ponte) fica de fora até ser re-justificado por estes requisitos.

## Requisitos de plataforma (nossos, ordem de prioridade)

### R1. Satisfazer o recomendador novo do YouTube
O que se sabe (paper PLUM, Google/YouTube, arXiv 2510.07784, WWW '26):
- É um recomendador generativo: um modelo de linguagem pré-treinado em histórico de exibição (`watch_ratio`, `watch_time`) e metadados do vídeo (**título, descrição, legendas ASR, nome do canal, tópicos**), ajustado para prever o próximo vídeo assistido, ponderado por engajamento e **satisfação**.
- Resultado online reportado (tabela 3, resumo): em Shorts, Panel CTR +4,96 %, Engaged Users +0,28 %, Views +0,39 %, Satisfaction +0,39 % contra o baseline anterior (LEM+).
- Fonte secundária (blogs de criadores, sem documentação oficial): o sistema pesa satisfação (pesquisa pós-vídeo, retorno, sentimento de comentário) acima de watch time bruto. Trate como hipótese.

Consequências de projeto (hipóteses a medir, não garantias):
1. **Satisfação, não só retenção:** o vídeo precisa entregar a promessa do gancho; final que paga o que o título prometeu; loop só se não frustrar.
2. **Coerência total de texto e conteúdo:** título, descrição, fala e imagem dizem a mesma coisa. Há ASR no treino: **narração clara e inteligível entra no sinal**. Short mudo (como o teste de hoje) não entrega ASR; isso é uma troca consciente por vídeo.
3. **Canal como unidade:** nome do canal e tópicos fazem parte do sinal. Um nicho por canal, série reconhecível.
4. **Formato próprio:** vídeo cópia de formato popular compete com a cópia; precisa de assinatura nossa (personagem recorrente, estrutura de história própria).

### R2. Semantic ID
O que se sabe (mesmo paper): cada vídeo vira uma sequência curta de tokens (RQ-VAE, "SID-v2", códigos multi-resolução). Entram embeddings de conteúdo (o paper cita texto, visual e áudio; **quais embeddings exatos não foram confirmados**) e um termo contrastivo de co-ocorrência: vídeos que aparecem juntos no histórico dos mesmos usuários ganham SIDs parecidos. Ganho medido offline: vocabulário efetivo de vídeos 13,24x em Shorts ("descoberta personalizada de nicho").

Consequências de projeto (hipóteses):
1. **Um vídeo = uma ideia semântica nítida:** um assunto, um personagem de função clara, um resultado. Mistura de temas dilui o ID.
2. **Vizinhança certa:** o SID aproxima o vídeo de quem é assistido junto. Escolher o nicho pelos vídeos vizinhos que queremos como companhia, e manter o canal dentro dele.
3. **Consistência visual e sonora em série:** mesmo estilo, mesma voz e cenário-base por canal, para o conteúdo cair sempre na mesma região do espaço.
4. **Metadados e fala alinhados ao mesmo vocabulário:** termo central do tema no título, na descrição, na fala e no texto em cena.
5. **Cold-start é incógnita:** o paper não trata vídeo novo. Medir com os primeiros Shorts do canal antes de afirmar qualquer regra.

Limite honesto: ninguém de fora enxerga o SID de um vídeo. R1 e R2 viram checklist de coerência e experimentos medidos com `vf analytics`, não garantia de distribuição.

## O que o vídeo 1 exige do novo perfil (transcrição, sem copiar o formato)

| Área | O que o vídeo diz |
|---|---|
| Personagem | Rosto branco com cell shading de um lado e brilho de borda que **segue a luz da cena**. Expressões desenhadas conforme o sentimento do momento (inclusive mistura, ex. surpresa + preocupação), não faces fixas. Troca em vários quadros: sobrancelha primeiro, boca depois, troca de forma dos olhos escondida em piscada, bounce de cabeça. |
| Roupa e acessórios | Roupa desenhada como se envolvesse um volume redondo invisível: listras, botões e bolsos deslizam para o lado e comprimem na borda ao girar. Mesma luz da cena (lado claro/escuro, brilho fino, dobras). Sombra de árvore/telhado cai na roupa. Chapéu e cabelo redesenhados a cada quadro conforme a inclinação da cabeça. Objeto na mão é objeto 3D real; a mão chega nele e agarra. |
| Movimento | **Esqueleto 3D por baixo** (quadril, peito, cabeça, joelhos, cotovelos, mãos, pés), pés plantados sem escorregar, joelho e cotovelo dobram como junta real. **O personagem é desenhado em 2D, do zero, em todo quadro** (corpo, braços, pernas, roupa, rosto, chapéu) a partir da pose. Pode ajoelhar, sentar, pular, cair, bater martelo. |
| Mundo | 3D de verdade, **construído por código, peça por peça** (nada baixado): estrada, guard-rail, carros, placas, serra, até a garrafa térmica. Cada peça se move (porta abre com interior, roda gira, guard-rail dobra, lâmina gira). Textura em tudo. O mundo reage à história (sulcos, faíscas, poeira, amassado, tremor de câmera). |
| Luz | Sol real, sombras reais, sombra de nuvem passando. Brilho especular em objetos. Passagem de tempo (dia, pôr do sol, noite com faróis). **Personagem iluminado pelo mesmo sol**; rosto continua branco e limpo à noite. |
| Câmera | Segue a história: zoom suave no objeto citado pela voz e volta. Movimentos lentos, sem saltos. Ângulos criativos (rente ao chão, alto, pela janela do carro, ponto de vista do motorista). |
| Som | Efeitos **gravações reais** no instante exato da ação (baixados, não sintetizados). Música sob a voz. |
| Processo | **Roteiro planejado cena a cena** antes de produzir: câmera, ângulo, ação de cada personagem, o que acontece a cada linha de voz. Ferramentas: editor de câmera e seletor de trilha sobre o vídeo renderizado. |

## Divergências entre o vídeo e o que já decidimos (para você arbitrar)
- **Rosto/corpo:** o vídeo desenha o personagem **inteiro em 2D** sobre esqueleto 3D. Isso confirma sua correção de hoje (pés/pernas 3D leem como plástico). O `Torso3D` atual (tronco 3D + traços) é um intermediário; a v2 deve ser 2D redesenhado por quadro sobre rig 3D.
- **SFX:** o vídeo usa gravações reais baixadas; nossa regra anterior era SFX sintetizado. Precisa de decisão de licença/origem.
- **Voz:** R1 sugere narração (ASR). Os testes sem voz servem só para visual.

## Fora do escopo desta etapa
Implementação, templates, mudança do `perfis.yaml` e remoção do cartoon-3d atual. Nada disso foi alterado.
