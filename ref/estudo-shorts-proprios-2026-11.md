# Estudo dos Shorts próprios (`principal` e `history-in-minutes`), nov/2026

Insumo para o prompt de rework da factory. Escopo: só os canais `principal` e `history-in-minutes` (o `gta` está fora).
Coleta: 24-26/11/2026 (Studio via extensão `vf studio`, página pública via yt-dlp, Analytics oficial quando o token valia).
Cada afirmação traz um nível: **FATO** (medido, conferível), **HIPÓTESE** (padrão em n pequeno) ou **EXTERNO** (fonte de fora, não verificada na nossa conta).

## 1. A meta e a aritmética (FATO + conta)

### 1.1 Regras oficiais de monetização (EXTERNO, páginas de ajuda do YouTube, lidas em 26/11/2026)
- **Participação nos anúncios (YPP completo):** 1.000 inscritos **e** 4.000 horas públicas em 12 meses **ou 10 milhões de views públicas de Shorts em 90 dias**.
- **Faixa expandida (500 inscritos):** 500 inscritos, 3 uploads públicos em 90 dias e 3.000 horas de vídeo longo em 365 dias **ou 3 milhões de views de Shorts em 90 dias**. O Brasil consta na lista de países. Essa faixa libera recursos como apoio de fãs e afiliados; **a divisão de receita dos anúncios exige a faixa de 1.000**.
- Cumprir o limite não inscreve sozinho (é preciso solicitar), e exige conta sem strikes e verificação em 2 etapas.
- A página de ajuda avisa que **a partir de 1/2/2027 há atualização dos termos do YPP** (aceitar até 31/1/2027). Reconfira os limites antes de planejar em cima deles.
- Fontes: https://support.google.com/youtube/answer/72851 · https://support.google.com/youtube/answer/13429240

### 1.2 A meta do usuário
"10 milhões de views a cada 90 dias" é o limite do YPP completo para Shorts. "10x isso" foi lido como **100 milhões em 90 dias** (a confirmar: por canal ou somando os dois). As contas abaixo cobrem os três patamares.

| Patamar | Views em 90 dias | Por dia |
|---|---|---|
| Faixa expandida (500 inscritos) | 3 M | 33.333 |
| YPP completo | 10 M | 111.111 |
| Meta "10x" | 100 M | 1.111.111 |

### 1.3 Onde estamos (FATO, 6 vídeos, Studio em 26/11)
Views por vídeo: Terra 1.300 · Brasil **6.000** · Peste 1.100 · Festa 1.000 · Maria Antonieta 1 1.700 · Maria Antonieta 2 1.200.
**Mediana 1.250; média 2.050 (1.260 sem o Brasil).** Inscritos: `principal` 18, `history-in-minutes` 10. Vídeos publicados: 2 e 4.

Vídeos necessários **por canal** em 90 dias, só pela aritmética (não é previsão):

| Views por vídeo | 3 M | 10 M | 100 M |
|---|---|---|---|
| 1.250 (mediana atual) | 2.400 (27/dia) | 8.000 (89/dia) | 80.000 |
| 2.050 (média atual) | 1.463 (16/dia) | 4.878 (54/dia) | 48.780 |
| 6.000 (nível do Brasil) | 500 (5,6/dia) | 1.667 (18,5/dia) | 16.667 |
| 1 vídeo por dia (90 vídeos) | 33 mil por vídeo | **111 mil por vídeo** | **1,1 M por vídeo** |

Leitura: com a meta de volume da factory (20+ vídeos/dia no total), o limite de 10 M só fecha se a **média por vídeo** subir para dezenas de milhares. Escala sozinha, sem subir a média, exigiria dezenas de vídeos por dia por canal. O trabalho é **mover a média**, e a média de Shorts é puxada por poucos vídeos que expandem.

### 1.4 Inscritos (FATO + conta)
Inscritos por view nos 6 vídeos: Terra 0,52% · Festa 0,27% · Maria 1 0,24% · Brasil 0,17% · Maria 2 0,17% · Peste 0%. Total: 26 inscritos em ~12.300 views = **0,21%**.
A esse ritmo, 500 inscritos pedem ~240 mil views e 1.000 pedem ~475 mil. **Nas escalas de 3 M e 10 M o requisito de inscritos se cumpre sozinho**; o gargalo é views. Atenção: a conversão caiu quando o alcance subiu (Brasil: 0,37% com 1.600 views, 0,17% com 6.000).

## 2. Dados por vídeo (FATO, exceto onde indicado)

| Vídeo | Canal | Dur. | Publicado (BRT) | Views | Hook rate | Tempo assistido (todas as views) | Curtidas/view | Comentários/view | Inscritos |
|---|---|---|---|---|---|---|---|---|---|
| **Brasil** `xTA8sc7RC4Y` | principal | 32 s | 23/11 17:13 | **6.000** | **68,5% → 77,2%** | **19 s, 60%** | 1,4% | 0,08% | 10 |
| Terra `rGHJYQ4cTNs` | principal | 100 s | 17/11 16:13 | 1.300 | 56,8% | 28 s, 28% | 2,9% | 0,30% | 7 |
| Peste `hG2MVBZ6wmE` | history | 67 s | 18/11 | 1.100 | 50,7% | 26 s, 39% | 2,6% | 0,25% | 0 |
| Festa `wuXBs0A6-14` | history | 111 s | 16/11 | 1.000 | 64,2% | 49 s, 44% | 3,7% | 0,82% | 3 |
| Maria 1 `zeKjtq4HPSA` | history | 55 s | 25/11 ~15h | 1.700 | 64,2% | 20 s, 37% | ~2% | n/d | 4 |
| Maria 2 `-Tenub7AVbo` | history | 64 s | 26/11 ~14h | 1.200 | 61,4% | 21 s, 33% | ~2,8% | n/d | 2 |

**Tempo assistido** = horas do Studio ÷ views ÷ duração (e, nos três com Analytics, minutos assistidos ÷ views ÷ duração: Terra 28%, Peste 39%, Festa 44%).
**Correção importante:** o `averageViewPercentage` da API (Terra 43,9%, Peste 74,6%, Festa 75,9%) é calculado só sobre as **visualizações engajadas** (Terra 55% das views, Peste 43%, Festa 55%). Eu tinha comparado esse 75% com o Brasil medido sobre todas as views. Na mesma base, **o Brasil tem a melhor retenção dos seis** (60% contra 28–44%), além do melhor hook rate. A hipótese anterior de que "o principal ganha no deslize e o history ganha no meio" **não se sustenta**.

## 3. O que se repete em todos os vídeos

### 3.1 Teste inicial de tamanho parecido (FATO)
Cada vídeo recebeu **~1.000 a 1.430 views nas primeiras 4 horas**, quase sempre ~300–360 por hora, e depois caiu a quase zero:
Terra 936 em 3 h · Brasil 1.243 em 4 h · Maria 1 ~1.330 em 4 h · Maria 2 ~1.430 em 4 h · Peste 1.078 em 12 h. (A série por hora das Marias vem do gráfico do canal; nas horas citadas só havia um vídeo novo.)
**Só o Brasil teve segunda onda**: pausa de ~9 h (5ª–13ª hora), retomada às 07:00 BRT, 350–700 views/hora, até ~6.000 e fim na noite de 24/11 (67 views em 25/11, 8 em 26/11).

### 3.2 O que separa o vídeo que expandiu (FATO + HIPÓTESE)
Dos 6 vídeos, 1 expandiu. Ele é o único com hook rate acima de ~68% e o de maior tempo assistido sobre todas as views. Os outros ficaram entre 51% e 64% de hook rate.
**HIPÓTESE:** a expansão depende de passar um limite de "visto × deslizou" na amostra inicial, algo perto de 66–70%. Com n=1 expansão, isso não é regra.
**EXTERNO:** o YouTube não publica um limite oficial. Guias de terceiros citam 70–79% como aceitável e 80%+ como forte; são números de criadores e ferramentas, sem fonte oficial. Compare sempre com os próprios vídeos.

### 3.3 Costura depois da 1ª frase (FATO nos 4 com curva; HIPÓTESE na causa)
Maiores quedas da curva de retenção: Terra 6–10 s (-27 pts), Peste 2 s e 5 s (-9 pts cada), Festa 6,7–11 s (-11, -6, -6). Em todos, é quando a 1ª frase acaba e entra o beat de contexto:
- Terra 5,8 s: "É a Terra girando. E ela leva você, o sofá e o gato junto."
- Peste 5,9 s: "E o porto deixou descarregado." / "É que ninguém ali sabia o que era um germe."
- Festa 7,4 s: "É 1889, Rio de Janeiro, e o Brasil é a última monarquia que sobrou nas Américas."
- Maria 1 5,0 s: "**Veja,** em 1789, a França passava fome." · Maria 2 5,9 s: "**Veja,** o filósofo Rousseau conta nas confissões…"
- Brasil 3,0 s: "Hoje o país é o maior exportador de soja, café, açúcar e carne." (confirmado: -17 pts em 5–8,5 s)
Os 6 vídeos têm um beat de contexto entre 3 e 8 s. Os virais medidos antes pela factory também têm "Veja," aos 3–7 s e escalaram, então **a costura sozinha não explica a falha**; o que falta saber é o que o contexto deles carrega a mais.

### 3.3b Curva de retenção do Brasil (FATO, Analytics em 26/11 com token renovado)
- Perfil de produção: **`mapas-3d`** (confirmado pelo dono; roteiro `short`; travas: aprovação em lote e `vf-qa-estrito`). 5.945 views no período, 61% engajadas (3.647), tempo assistido 19,2 s = 60,5% de todas as views (a API e o Studio batem).
- Curva: 129% aos 0,3 s (replays) · 117% aos 3 s · 95% aos 8 s · 79% aos 15 s · 73% aos 20 s · 63% aos 28 s · 41% aos 31 s. Marcos: 10%→116%, 25%→95%, 50%→77%, fim→39%.
- Maiores quedas em janelas de 3 s: **-18 pts em 28–31 s** (pergunta final + "Comenta aí!") e **-17 pts em 5,0–8,5 s** (beat de contexto: "Hoje o país é o maior exportador…").
- Retenção relativa (benchmark do YouTube para vídeos de duração parecida): 0,61 no início, **mínimo de 0,45 aos 5–10 s**, 0,59 aos 20 s, 0,77 no fim. Na primeira metade o vídeo está abaixo da mediana de mesma duração; só depois dos números em rajada passa dela.
- Tráfego: Feed dos Shorts 97,7% (5.810 views), pesquisa 2,0% (121). Compartilhamentos 0 (os outros vídeos: 1, 1, 0). Comentários no período 1 (5 no total). Inscritos 10 (0,17%).
- Idade: 1.310 views no dia 1 e 5.945 acumuladas no dia 2: a expansão inteira aconteceu no 2º dia.
- **Leitura:** a costura aos 5–8 s é a queda comprovada (4 de 4 vídeos com curva). Mesmo assim o vídeo expandiu, então a costura não impede a expansão; o que o separa dos outros é o hook rate maior e o meio forte. A expansão veio **sem compartilhamentos**: nada aponta o share como alavanca neste conjunto.

### 3.4 Estrutura de recompensa (FATO descritivo; HIPÓTESE no efeito)
- **Brasil:** um número novo a cada ~4 s (79 palavras em 32 s), virada em 17 s ("Mas o maior prejuízo seria nosso"), "Porque…" aos 23 s, pergunta final.
- **Terra:** 55 s de catástrofe antes do "Mas peraí", analogia do ônibus em 60 s; 16% chegam ao fim.
- **Peste:** curas que falham (ar, planetas, flores, flagelantes), prévia aos 38 s ("uma pulga mimúscula acompanhava tudo"), revelação em 47–50 s; 58% chegam ao fim (curva).
- **Maria 1:** mito desmontado, "Por sorte… Por azar…", **termina em cliffhanger** ("Isso fica para a parte 2. Por quê?").
- **Maria 2:** termina com "E então, quem escreveu?" **sem entregar a resposta** que o título promete. HIPÓTESE: promessa quebrada pode custar retenção e confiança; precisa de teste.
- Alternância "Por sorte… Por azar/Infelizmente…" aparece em Terra, Festa, Peste e Maria 1.

### 3.5 Interação (FATO + HIPÓTESE)
Comentários por view: Festa **0,82%** · Terra 0,30% · Peste 0,25% · Brasil 0,08%. O vídeo com mais alcance tem a menor taxa. O pedido de ação do Brasil ("Comenta aí!") durou 0,5 s.
**HIPÓTESE:** história com ironia e tema debatível gera mais comentário que um pedido explícito. Diferença de poucas unidades.
Curtidas por view caem com o alcance (Brasil 3,1% com 1.600 views → 1,4% com 6.000); isso é esperado ao sair do público do canal, mas **não foi testado**.

### 3.6 Ritmo da fala (FATO)
Peste 214 wpm · Brasil 167 · Terra 166 · Festa ~148. O Brasil estourou a 167 wpm, então ritmo não explica sozinho.

## 4. O que NÃO se confirmou (não virar regra)
- Frame 0 sem assunto, 1ª frase sem número, emoji + texto + legenda juntos e fecho de 0,5 s: o Brasil tinha todos e chegou a 77,2%.
- "Hook rate e retenção são eixos independentes" por canal: refutada na mesma base de medição (§2).
- Leitura do cartão `trafego_48h` do Studio como origem de vida inteira: é só a janela dos últimos 48 h.
- Os avisos do `roteiro-check-short.mjs` como causa de falha: não reprovam e o Brasil dispararia 8.

## 5. Lacunas que bloqueiam conclusão
1. ~~Curva de retenção do Brasil~~: obtida em 26/11 (ver §3.3b). Continua faltando a curva das Marias 1 e 2 (< 3 dias).
2. **Hook rate por coorte**: o Studio entrega o acumulado; sem capturas em 1 h, 3 h e 24 h não se sabe com que hook rate cada vídeo passou no teste inicial (o Brasil estava em 68,5% quando começou a expandir).
3. **Amostra**: 6 vídeos, 1 que expandiu. Qualquer regra de copy é hipótese até haver mais casos, com controle de uma variável por vez.
4. **Origem do tráfego de vida inteira** (Analytics), CTR não existe em Shorts de feed.
5. **Maria 1 e 2** ainda não têm Analytics (menos de 3 dias).
6. O texto "10x" da meta (por canal ou somado) e a atualização de termos do YPP em 2027.

## 6. Insumos para o prompt de rework
- **Objetivo mensurável:** subir a **média de views por vídeo** (hoje mediana 1.250, média 2.050) e a taxa de vídeos que passam do teste inicial (hoje 1 em 6). Marcos: 3 M/90 dias (faixa expandida), depois 10 M/90 dias.
- **Métricas de gestão por vídeo** (já capturáveis): hook rate (Studio) em 1 h, 3 h e 24 h; tempo assistido sobre todas as views (horas × 3600 ÷ views ÷ duração); queda máxima da curva e o segundo em que ocorre; views em 4 h (teste) e em 24 h (expansão); inscritos, curtidas e comentários por view.
- **Experimentos de copy com uma variável:** beat 2 descritivo × beat 2 de aposta; primeira frase com pergunta hipotética de "nós" × afirmação absurda × data e cena; resposta entregue × cliffhanger de parte 2; recompensa a cada ~4 s × resposta tardia; duração 30–40 s × 60 s ou mais.
- **Cuidado de método:** nunca comparar `averageViewPercentage` da API (engajadas) com horas do Studio (todas as views); usar a mesma base. Cada regra nova nasce como hipótese com critério de promoção e de descarte.
- **Restrições da factory a preservar:** postos com dono único, revisor independente, aprovação humana em lote, estado em `factory.yaml`, vídeo que nunca quebra entre passes, publicação em rascunho por padrão, sem rótulo de IA, captura do Studio só pelo usuário.
