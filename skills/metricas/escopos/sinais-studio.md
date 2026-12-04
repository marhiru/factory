# Escopo `sinais-studio` da skill metricas

> Carregado só quando se aplica: só no fluxo de diagnóstico de métricas. O perfil ativo decide (`$VF perfil leitura etapa=<etapa>`); não leia escopos de outros perfis.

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

### Hook rate de Short (análise do gancho)

"Continuaram assistindo" **é** o hook rate (o complemento é "ignorado"/deslizou). Como ler:
1. Compare com a mediana do canal (`medianas.short.continuaram`) e diga o **n**; com n < 5 é hipótese. Cuidado: a mediana do canal inclui o próprio vídeo analisado (com n=2, ela é a média dos dois); compare com o vídeo individual anterior (`videos[].studio.metricas.continuaram`), não só com `medianas`. `principal`: Terra 56,7 %, Brasil 68,5 %.
2. Cruze com a **curva de retenção** (`retencao.curva`, 1 s por ponto): a queda dos 0-10 s é o gancho "real". No "Terra" a audiência foi de 116 % (replays) a 81 % em 10 s; as maiores quedas (6-10 s) ficam logo depois do gancho, é a transição para o contexto que perde gente.
3. Cruze com o **primeiro frame/1ª frase** do arquivo (extraia frames em 0, 0,5, 1, 2, 3 s e transcreva com `vf`/whisper-cli): frame vazio, aposta tardia e estímulos competindo são as causas mais prováveis.
4. **Leia a retenção relativa junto da absoluta** (`retencao.curva[].relativa`: 0,5 = mediana de vídeos de duração parecida): o Brasil tinha 95-117 % de retenção absoluta no começo, mas relativa de 0,45 aos 5-10 s e 0,77 no fim; a absoluta sozinha escondia onde estava o ponto fraco.
5. **Use sempre a mesma base de tempo assistido.** `averageViewPercentage`/`averageViewDuration` da Analytics contam só as visualizações **engajadas** (Terra 55 %, Peste 43 %, Festa 55 % das views); o Studio dá horas sobre todas as views. Para comparar vídeos use `horas × 3600 ÷ views ÷ duração` (ou `estimatedMinutesWatched × 60 ÷ views ÷ duração`). Comparar 75 % (engajadas) com 60 % (todas) induziu uma conclusão errada neste acervo.
5. Separe: hook rate (feed) → retenção (curva) → interação (curtida/comentário/inscrito). Um gancho melhor não compensa fecho sem ação.

Limites que sempre vão no relatório:
- Vídeo sem captura do Studio não tem hook rate: peça ao usuário para abrir as análises no Studio com a extensão (nunca capture por conta própria) antes de comparar canais.
- Vídeo com < 3 dias: **sem curva** (a Analytics atrasa); o hook rate do Studio vem antes, mas a causa dentro do vídeo só depois.
- Views do Studio podem passar as da Data API nas primeiras horas (ex.: 2.000 × 1.609): cite a fonte de cada número.
- **Hook rate muda enquanto o vídeo se expande** (Brasil: 68,5 % com 2.000 views → 76,4 % com 4.900): capture de novo em 24-48 h e compare no mesmo ponto. A página pública atrasa horas atrás do Studio (3.724 × 4.900): cite a fonte e o horário.
- **2ª onda:** o vídeo pode parecer morto entre a 5ª e a 13ª hora e voltar na manhã seguinte (Brasil: 1.243 views em 4 h, ~80 em 8 h, depois 350-700/h). Não conclua "plateau" antes de ~24 h.
- **Platô de ~1.000-1.600 views no 1º-3º dia** (curva idade d1≈d3) = o teste inicial não passou: o gargalo é hook rate (visto × deslizou), não SEO nem título. Procure a maior queda da curva entre 2 e 11 s e cruze com a transcrição desse trecho.
- **`trafego_48h` do Studio é a janela dos ÚLTIMOS 48 h da captura, não a origem das views da vida do vídeo.** Vídeos antigos e parados mostram "Páginas do canal ~75 %" (Terra, Peste e Festa, capturados dias depois); isso é o resto de views de um vídeo morto, não prova de que o feed nunca o distribuiu. Para a origem de vida inteira use `videos[].trafego` da Analytics (precisa de token válido).
- `tipo = short?` (só pela duração) não entra nas medianas de Short: um Short de 32 s pode ficar de fora da comparação até a Analytics classificar.
- Curva em duas ondas (pico nas primeiras 4 h, vale, e retomada após ~15 h) é distribuição do feed testando de novo; só chame de viral depois de 24-48 h.

### Confiabilidade (diga sempre ao usuário)
- Dado do Studio é **não oficial** (lido da tela do Studio); os nomes podem mudar e um cartão pode sumir.
- `processando` = o Studio mostra 0 porque ainda não calculou (comum nas primeiras horas): não é zero.
- O período de cada cartão está em `periodo` ("Desde a publicação", "48 horas"...): não misture com a janela
  d7/d28 da API.
- Amostra pequena (< 5 Shorts com captura) → hipótese, não conclusão. A mediana com n=0 não compara nada.
- "Continuaram assistindo" é de Shorts; vídeo longo usa impressões/CTR.
