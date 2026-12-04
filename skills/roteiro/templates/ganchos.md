# Biblioteca de ganchos

> **Status das regras:** o status de cada regra de Short (hipótese, candidata, regra, descartada) fica em `skills/roteiro/regras-copy.yaml`. Só o que está como `regra` ali é regra; o resto é aviso ou teste (Plano Mestre v4, C4). Todo roteiro de Short registra as variáveis de copy no bloco `copy` do `beats.json` (C2; `roteiro-check-short --gravar-copy` preenche os campos derivados).

Primeira frase, sem preparação. Teste: a frase sozinha, lida por um estranho, faz querer a segunda?

| Padrão | Estrutura | Exemplo |
|---|---|---|
| Fato absurdo | [sujeito comum] + [resultado desproporcional] | "Setenta e quatro soldados derrubaram uma ponte de ferro só andando nela." |
| Resultado primeiro | [o fim] + "e tudo começou com" [detalhe banal] | "Um país inteiro mudou de regime por causa de um boato de café." |
| Contradição | "[crença comum] está errado(a), e [prova curta]" | "Seu cérebro não usa 10%: ele usa tudo, só não ao mesmo tempo." |
| Número concreto | [número específico] + [consequência] | "Trinta e sete segundos: foi o tempo que o foguete durou." |
| Segunda pessoa | "Imagine que você…" + [situação com aposta] | "Imagine que você acorda e seu país não existe mais." |
| Pergunta com aposta | pergunta cuja resposta é surpreendente | "Por que os pilotos não podem ter barba?" |
| Ação estranha afirmada | "[alguém] fez [coisa absurda]" ou "se você [ação comum], [consequência absurda]" | "Ele serrou buracos num trilho a cada doze metros." |
| Instrução sinistra | [objeto] + "e disse: se [sinal], [ordem urgente]" | "Ele pôs uma bola na boca de um dragão e disse ao imperador: se isso cair, corra." |
| Proibido/segredo | "[lugar/coisa] onde [regra estranha]" | "Existe uma ilha onde é proibido morrer." |

## Anti-padrões (nunca)
- "Neste vídeo eu vou…", "Você sabia que…?" sem dado, "Olá pessoal".
- Gancho que o vídeo não cumpre (clickbait vazio derruba a retenção no meio).
- Gancho que depende de contexto que ainda não foi dado.

## Atualização 24/11 à noite: o Brasil estourou, e contradiz parte das regras abaixo

`xTA8sc7RC4Y` (32 s, publicado 23/11 17:13 BRT), Studio capturado 24/11 19:46 BRT, 26 h depois:

| | Terra | Peste | Festa | **Brasil (23/11 → 24/11)** |
|---|---|---|---|---|
| Views | 1.358 | 1.188 | 1.087 | **1.609 → 4.900 → 6.000** (Studio; 26/11 17:59 BRT) |
| Hook rate | 56,7 % | 50,8 % | 64,2 % | **68,5 % → 76,4 % → 77,2 %** (meta 75-90 %: batida e estável) |
| Tempo médio assistido (horas ÷ views, estimativa) | 43 s | 49 s | 84 s | **15 s → 19 s de 32 s (48 % → 60 %)**, 32,1 h no total |
| Curtidas por view | 2,9 % | 2,6 % | 3,7 % | 3,1 % → 1,4 % (82 em 6.000) |
| Inscritos / views | 0,52 % | 0 % | 0,28 % | 0,37 % → 0,17 % (10 inscritos) |
| Comentários | 4 | 3 | 9 | 0 → 5 |

- **Curva por hora:** 1ª onda ~300 views/h nas 4 primeiras horas (1.243), quase parada das 5 h às 13 h (~80 no total), 2ª onda a partir da 13ª hora (07:00 BRT), subindo 54 → 168 → 323 → ~350/h e **702 views na hora das 18:00**. Os outros três pararam na 1ª onda. O hook rate subiu enquanto o vídeo se expandia (68,5 → 76,4 %): quem recebeu depois não deslizou mais.
- **Fim da expansão (26/11):** a distribuição acabou na noite de 24/11 em ~6.000 views (67 views em 25/11, 8 em 26/11 até as 14 h). Estourou em relação ao canal (4,4× o Terra), mas é um alcance de milhares, não de milhões; a meta de milhões ainda não foi tocada.
- **Essa versão tinha os "defeitos" que apontei** (frame 0 sem assunto, 1ª frase sem número, ~167 wpm, emoji + BRASIL gigante + legenda juntos, fecho de 0,5 s) e ainda assim bateu 76,4 %. As regras "Frame 0 nunca vazio", "A aposta vai na 1ª frase" e "Um só estímulo no 1º segundo" **não se confirmam como causa de hook rate baixo**: ficam como hipóteses. O que o Brasil tem de diferente e **os dados sustentam**: 32 s (os outros 67-111 s), tema nacional com número recorde ("Nº 1 do mundo", bandeira) e Feed dos Shorts em 96 %.
- **Curva de retenção do Brasil (Analytics, 26/11, token renovado):** começa em 129 % (replays), 117 % aos 3 s, 95 % aos 8 s, 79 % aos 15 s, 63 % aos 28 s, 41 % no fim (39 % chegam ao fim). A maior queda em 3 s fica em **5-8,5 s (-17 pts)**, exatamente no beat de contexto previsto; a segunda, em **28-31 s (-18 pts)**, na pergunta final + "Comenta aí!" (pode ser só o deslize de fim de vídeo). Retenção relativa (contra vídeos de duração parecida): mínimo de 0,45 aos 5-10 s e sobe até 0,77 no fim: o ponto fraco é a costura; o meio (os números em rajada) é forte. Tráfego: 97,7 % Feed dos Shorts, 2 % pesquisa. Compartilhamentos: 0.
- **Perfil que produziu o Brasil: `mapas-3d`** (confirmado pelo dono em 26/11; roteiro `short`; travas só aprovação em lote e `vf-qa-estrito`). O vídeo que expandiu **não** passou pelo `cartoon-3d` nem pela trava de acabamento.
- Conversão caiu por view (0,37 → 0,16 %) mesmo subindo em absoluto (6 → 8): alcance amplo traz público menos fiel; não é falha do gancho.

## Gancho de Short (0-3 s): lições medidas no canal `principal` (leia a atualização acima antes de aplicar)

Fonte: Shorts do canal `principal` (nov/2026, n=2, são hipóteses; reverifique quando houver mais vídeos). "Continuaram assistindo" (Studio) é o **hook rate** do Short: 56,7 % no "Se a Terra parasse de girar..." e 68,5 % no "E se o Brasil parasse de vender comida?" (31,5 % deslizaram).

- **[hipótese, NÃO confirmada: o Brasil estourou assim] Frame 0 nunca vazio.** O 0,0 s do Short do Brasil era o mapa-múndi sem texto nem sujeito; o assunto só apareceu em 0,5 s. Quem decide em 1 s viu um mapa genérico. Regra: o primeiro frame já tem o sujeito (forma/objeto), a primeira palavra legendada e movimento.
- **[hipótese, NÃO confirmada] A aposta vai na primeira frase, não no 8º-17º segundo.** "E se o Brasil parasse de vender comida?" é um "E se" genérico; os números que seguram (3 de cada 4 grãos de soja da China, US$ 169 bi) só chegaram aos 8-22 s. Teste: a primeira frase tem número ou consequência concreta? Se não, mova o dado mais forte para ela ("Se o Brasil parasse de vender comida, a China perderia 3 de cada 4 grãos de soja.").
- **[contrariada pelo Brasil: 76,4 % com emoji + BRASIL + legenda] Um só estímulo no 1º segundo.** Emoji de susto + "BRASIL" gigante + legenda juntos competem; escolha um ponto de foco.
- **Fecho que gera ação.** "Comenta aí!" ficou 0,5 s na tela e depois de uma pergunta aberta: 0 comentários (o Short anterior teve 4). Pergunta binária com lado ("O mundo aguentaria? Sim ou não?") falada e escrita por pelo menos 2 s antes do loop.
- **Mesmo hook rate bom não garante o resto.** O gancho melhorou (+11,7 pts) e as curtidas subiram (50 × 39), mas comentários caíram e a conversão em inscritos ficou igual ou menor (0,37 % × 0,52 %): meça o funil inteiro antes de dar o gancho como resolvido.

## Hook rate e tempo assistido nos 6 Shorts próprios (corrigido em 26/11; base única: todas as views)

Fonte e contas completas: `ref/estudo-shorts-proprios-2026-11.md`. **Tempo assistido = horas ÷ views ÷ duração** (todas as views). O `averageViewPercentage` da API conta só as views *engajadas* (43-55 % das views): Terra 43,9 %, Peste 74,6 % e Festa 75,9 % **não são comparáveis** com o Brasil.

| Short | Dur. | Hook rate | Tempo assistido (todas as views) | Views |
|---|---|---|---|---|
| `principal` Brasil | 32 s | **77,2 %** | **60 %** | **6.000** |
| `history` Festa do império | 111 s | 64,2 % | 44 % | 1.000 |
| `history` Maria Antonieta 1 | 55 s | 64,2 % | 37 % | 1.700 |
| `history` Peste Negra | 67 s | 50,7 % | 39 % | 1.100 |
| `history` Maria Antonieta 2 | 64 s | 61,4 % | 33 % | 1.200 |
| `principal` Terra | 100 s | 56,8 % | 28 % | 1.300 |

- **Só o Brasil expandiu**, e é o de maior hook rate (68,5 % quando começou a expandir) e de maior tempo assistido; também é o mais curto. O que separa expansão de teto ainda é hipótese (n=1 expansão).
- A hipótese anterior "o `principal` ganha no deslize e o `history` ganha no meio" **foi retirada**: na base correta, o Brasil lidera nos dois.
- Todos os vídeos recebem ~1.000-1.430 views nas primeiras 4 h; a expansão vem (ou não) depois.
- Conversão em inscritos: 0-0,5 % das views nos seis (0,21 % no total); o fecho sem ação continua suspeito, sem teste.

## Onde os Shorts próprios perdem gente (retenção por segundo + transcrição, nov/2026, n=4)

| Short | Maior queda | O que estava sendo dito | Leitura |
|---|---|---|---|
| Terra | 6-10 s (-27 pts; retenção relativa 0,31, faixa pior) | "É a Terra girando. E ela leva você, o sofá e o gato junto." | explica o que o gancho já deu; o "pisa no freio" só chega aos 10,8 s |
| Peste | 2 s e 5 s (-9 pts cada) | "Em 1347, 12 navios chegaram na Sicília…" → "E o porto deixou descarregado." | abre com data e cena, sem a aposta do título ("por que não parava") |
| Festa | 6,7-11 s (-11 pts, depois -6 e -6) | "É 1889, Rio de Janeiro, e o Brasil é a última monarquia das Américas." | gancho bom (6,7 s), mas o beat seguinte é contexto enciclopédico |
| Brasil | 5-8,5 s (-17 pts em 3 s; retenção relativa mínima 0,45) | "Hoje o país é o maior exportador de soja, café, açúcar e carne." | **confirmada:** mesma costura; 4 de 4 vídeos com curva |

- **Costura gancho→contexto:** nos 4 vídeos com curva (Terra, Peste, Festa, Brasil), a maior queda cai exatamente quando a 1ª frase acaba e começa o beat de contexto (2-11 s). O template manda "armar o cenário numa frase": é isso que perde 20-30 % da audiência. Regra: o 2º beat **sobe a aposta** (nova imagem + nova consequência ou pergunta), não descreve. Contexto só entra como parte da escalada.
- **Teto do teste inicial (o Brasil o rompeu na 13ª hora, com 2ª onda):** 3 dos 4 Shorts pararam em ~1.000-1.600 views (Terra 1.112 no 1º dia → 1.296 no 3º; Peste 1.024 → 1.187; Maria 1 e 2 ~1.300-1.430 em 4 h e parados). O feed testou, o sinal que decide a expansão (visto × deslizou) não passou, e a distribuição acabou. Retenção alta sozinha (Peste 58 % até o fim) não destrava.
- **Ritmo:** Peste (214 wpm, pausas curtas) está na faixa dos virais medidos (195-225 wpm); Terra e Brasil falam a ~166 wpm (o Brasil estourou assim: ritmo não explica sozinho) com 16 de 19 pausas > 0,3 s; Festa (111 s) e Terra (100 s) passam muito dos 60-65 s dos virais.
- **Compartilhamento:** 1, 1 e 0 compartilhamentos; sem gatilho de "mande para alguém" não há expansão por share.

## Gancho do vídeo longo (0-35 s), em 4 tempos
1. **Choque (0-5 s):** a afirmação mais improvável do vídeo + a imagem mais forte. "Em 1518, centenas de pessoas dançaram até morrer numa praça da França."
2. **Prova/aposta (5-20 s):** um dado ou documento que torna aquilo real e próximo. "Os registros da cidade anotaram os nomes, as horas, e até quem pagou os músicos."
3. **Promessa (20-35 s):** "Até o fim deste vídeo você vai entender o que fez uma cidade inteira não conseguir parar."
4. **Loop aberto (junto):** "E a explicação mais aceita hoje é mais assustadora que a lenda."

Teste do hook rate: lido em voz alta, os 30 s não têm nenhuma frase que alguém pularia. Se alguma frase só "prepara", corte.

## Frases-ponte (bucket brigades) para loops e re-hooks
"Mas tem um detalhe." · "E é aqui que tudo muda." · "Só que ninguém percebeu uma coisa." · "Isso ainda não é o mais estranho." · "Guarde esse nome: ele volta." · "E o pior ainda estava por vir." · "Para entender por quê, a gente precisa voltar [X] anos."
