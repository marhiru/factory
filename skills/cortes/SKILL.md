---
name: cortes
description: "Perfil `cortes` da fábrica: transforma uma live (YouTube, Twitch, Kick), podcast ou vídeo longo em cortes verticais 1080x1920 prontos: baixa só o áudio, transcreve no computador, marca onde o streamer gritou e onde o chat disparou, escolhe os melhores momentos com nota dura, baixa só os trechos e monta cada corte com a câmera do streamer em cima, o jogo embaixo, título e legenda palavra por palavra, mais o texto do post. Funciona avulso ou no `vf lote` (vários canais de cortes por dia). Use quando pedirem \"corta essa live\", \"faz cortes dessa stream\", \"acha as maiores lives de X e corta\", cortes de podcast ou de vídeo longo, ou num projeto/canal com perfil cortes."
argument-hint: "<link da live> [n cortes] | achar \"<assunto>\" | preparar"
---

# Cortes de live (perfil `cortes`)

`VF=${CLAUDE_PLUGIN_ROOT}/bin/vf` (tudo é `$VF cortes ...`, em Rust; nenhum script à parte)

## Antes de qualquer passo: leituras e travas do perfil
`$VF perfil leitura perfil=cortes` (num projeto: `$VF perfil leitura`): leia **todos** os arquivos listados antes de
começar. A régua de escolha (seção «Como escolher os momentos», abaixo) não é opcional. Um corte só vira entregue com as travas de
`$VF perfil travas perfil=cortes` satisfeitas.

## Como entra na fábrica
- **Avulso** (pedido direto com um link): pasta de trabalho = a pasta atual (ou um projeto `vf init type=short perfil=cortes`).
  Sem link, pergunte numa mensagem só: o link (ou o assunto para achar as maiores lives) e quantos cortes (sem resposta: três).
- **Canal de cortes** (`canal.yaml > perfil: cortes`): a entrevista do canal grava streamers/temas, cortes por live e o
  visual (`estilo.json`). Na `pauta.md`, cada linha é uma live (link na coluna Ideia) ou `achar: <assunto>`.
- **Lote** (`vf lote dia`): cada vídeo da fila é uma live. O posto "roteiro" do lote é **ouvir + escolher** (até o
  `momentos-conferidos.json`); a página de aprovação mostra os momentos com fala, nota e motivo; "produção" é o `vf cortes cortar`.

## As regras
1. **A fala é a fonte.** Título e legenda saem do que é dito no trecho. Nada inventado.
2. **Seja duro na nota** (`skills/cortes/SKILL.md#como-escolher-os-momentos`). Zero candidatos numa janela é resposta normal.
3. **Abra as imagens você mesmo.** Cada `-conferir.jpg` é olhado antes de dizer que o corte está pronto.
4. **Diga os números.** Horas que entraram, momentos que apareceram, quantos ficaram, quanto levou (`tempos.json`).
5. **Publicar só com pedido.** O padrão é entregar arquivos. Subir é com `vf publish` (rascunho por padrão) e só com o
   OK explícito do usuário, como no resto da fábrica.
6. **Autorização é do usuário.** Ele cuida da permissão dos canais de origem; não pergunte de novo a cada live.
7. **Cada versão com um nome novo.** Não escreva por cima de um corte que o usuário já viu: mude o título ou a pasta.

## 1. Preparar (uma vez por máquina)
`$VF cortes preparar` confere ffmpeg, yt-dlp e whisper-cli (o que faltar: `brew install`) e baixa para
`~/.cache/vf/models` o modelo de rostos YuNet (230 KB), o VAD Silero (1 MB) e a fonte Anton; o whisper large-v3-turbo é
o mesmo do `vf transcribe`. Termina com `PRONTO`. Só conferir: `$VF cortes preparar --conferir`.

## 2. Achar as lives (se não veio link)
`$VF cortes achar "gta 6" --quando hoje` (ou `semana`, `mes`; `--lingua pt|en|es`). Mostra as maiores lives que
já terminaram e grava `lives-achadas.json`. Siga com as primeiras ou as que o usuário escolher.

## 3. Ouvir
`$VF cortes ouvir "<link ou arquivo>"` (link sempre entre aspas; um arquivo no disco também serve, sem chat). Cria `lives/<id>/` com `resumo.md`, `janelas/`,
`transcricao.json`, `sinais.json`, `tempos.json`. Retomável: cada bloco de 10 min transcrito fica guardado até o fim. Live longa: mostre o andamento (`ouvido até ...`).
`--cookies chrome` para login/idade; `--lingua pt` para forçar a língua; sem replay do chat, segue com voz e volume.
Uma live por vez (o Whisper usa a máquina toda); enquanto a próxima é ouvida, escolha os momentos da anterior.

## 4. Escolher
1. Leia `lives/<id>/resumo.md` e, na ordem, cada `lives/<id>/janelas/janela-NN.md`. Anote os candidatos de cada janela
   antes de abrir a próxima.
2. Escreva `lives/<id>/momentos.json` com todos os candidatos de nota ≥ 60 (formato na seção «Como escolher os momentos»).
3. `$VF cortes conferir lives/<id> --manter <n>` acerta começo/fim nas frases e mostra a fala exata.
4. Leia a fala de cada mantido. Aviso, ou fala que não se sustenta sozinha: arrume `momentos.json` e rode de novo.
   No lote: `vf lote marca <id> aprovacao` quando o `momentos-conferidos.json` estiver sem avisos.

## 5. Cortar
`$VF cortes cortar lives/<id>` → em `lives/<id>/cortes/`: `NN-titulo.mp4` (1080x1920, -14 LUFS), `NN-titulo.txt`
(título, legenda do post, hashtags, link no segundo certo, o que é dito), `NN-titulo-conferir.jpg` (seis quadros).
O trecho já baixado é reaproveitado ao montar de novo.

Abra cada `-conferir.jpg` e confira: câmera do streamer inteira em cima, jogo embaixo, título legível, legenda na palavra certa.
- Câmera errada: abra `lives/<id>/trechos/NN-quadro.jpg`, meça a caixa (`$VF tinta` ou à mão) e rode
  `$VF cortes cortar lives/<id> --so NN --camera x,y,largura,altura`.
- Sem câmera: sai com o vídeo no meio e fundo desfocado (`--modo sem`). Tela cheia: segue o rosto (`--modo cheia`).
- Troca de tela no meio do momento: o corte troca junto, sozinho.

## 6. Travas e entrega
- `$VF qa lives/<id>/cortes/NN-*.mp4 -f corte` em cada corte (trava `vf-qa-corte`, estrito): o formato `corte` tem a
  faixa de duração da régua (15-65 s), o teto de bitrate do TikTok (12 Mb/s) e aceita o plano contínuo da live.
- A folha `-conferir.jpg` olhada por você (trava `folha-cortes`).
- Diga numa mensagem: os números (duração da live, momentos que apareceram, quantos ficaram, quanto levou), cada corte
  (título, duração, nota, motivo), os bons que ficaram de fora e onde estão os arquivos. No lote: `vf lote marca <id> entregue`.

## Modo comentário (a voz do usuário no corte)
Depois de mostrar os cortes, pergunte se ele quer comentar algum. Ele grava e salva em `lives/<id>/comentarios/`:
`NN-abre.m4a` (antes do corte) e/ou `NN-fecha.m4a` (depois); serve m4a, mp3, wav ou vídeo do celular. Então
`$VF cortes cortar lives/<id> --so NN` gera `NN-titulo-comentado.mp4`: a voz dele sobre o primeiro/último quadro parados e
escurecidos, legendada em verde. Se pedir ajuda com o que falar, sugira 2-3 frases curtas a partir do trecho; quem
fala é ele (nada de voz clonada).

## Visual
`lives/<id>/estilo.json` só com o que muda (num canal de cortes, o padrão vem da entrevista e é copiado para cada live):
```json
{"cor_destaque": "#FFD60A", "tamanho_legenda": 92, "palavras_por_legenda": 3,
 "altura_legenda": 0.68, "titulo": true, "barra": true, "maiusculas": true}
```
Chaves completas (`vf cortes cortar`, `Estilo`): `cor_destaque`, `cor_comentario`, `cor_legenda`, `cor_contorno`, `cor_titulo_texto`, `tamanho_legenda`, `tamanho_titulo`, `palavras_por_legenda`, `letras_por_legenda`, `altura_legenda`, `titulo`, `barra`, `maiusculas`, `volume`. Rode o `cortar` de novo para aplicar.

## Podcast e vídeo longo
Igual. Sem chat, as marcas são só de volume. Com as pessoas em tela cheia, o corte segue o rosto que mais aparece.

## Origem
Método e régua de escolha vieram do pacote `cortes-de-live`, portado para Rust no `vf cortes` (ver [ORIGEM.md](ORIGEM.md)).

---

# Referências incorporadas (base permanente desta skill)

Estas seções eram arquivos soltos em `references/`; agora fazem parte da base e valem **sempre**, sem o usuário precisar pedir.
Em conflito com o texto acima, vale a seção mais específica e mais recente (reversos medidos > regra genérica).

## Como escolher os momentos

O `ouvir.py` entrega a live inteira em texto, em janelas de 12 minutos, com duas marcas nas frases:

- `ALTO+9dB`: o streamer ficou 9 dB acima do volume normal daqueles minutos. Grito, risada, susto.
- `CHAT x3.1`: o chat andou 3,1 vezes mais rápido que o normal. Alguma coisa aconteceu uns segundos antes.

As marcas mostram onde olhar. Quem decide é a leitura: um grito sem contexto não vira corte, e uma opinião forte dita em voz baixa vira.

### A ordem

1. Leia `resumo.md`: o tamanho da live e os maiores picos.
2. Leia as janelas uma por uma, na ordem (`janelas/janela-01.md`, `janela-02.md`...). Em cada uma, anote de zero a três candidatos. Zero é uma resposta normal.
3. Escreva `momentos.json` com todos os candidatos de nota 60 ou mais.
4. Rode o `conferir.py`, leia a fala exata de cada um e arrume o que ele avisar.

### O que vira corte

- **Primeira reação:** a primeira vez que ele vê uma coisa. O espanto é de verdade.
- **Descoberta:** achou um detalhe, um segredo, um bug, um jeito de fazer.
- **Surto:** perdeu a linha de raiva, de medo ou de rir.
- **Falha engraçada:** deu errado na frente de todo mundo.
- **Opinião forte:** uma frase que metade vai concordar e metade vai brigar nos comentários.
- **História curta:** começo, meio e final em menos de um minuto.
- **Com o chat:** uma doação, uma pergunta ou uma provocação que rende resposta boa.

### As quatro perguntas

Um momento só entra se as quatro respostas forem sim.

1. **Quem nunca viu a live entende em três segundos?** Se precisa de "como eu falei antes", fica fora.
2. **Começa na frase que arma a cena?** Não em "então", "aí", "tipo", nem no meio de um raciocínio. Volte até a frase que apresenta o assunto.
3. **Termina no ponto alto?** A risada, o grito, a frase de efeito. O corte acaba ali, sem a explicação que vem depois.
4. **É uma ideia só?** Dois assuntos são dois cortes, ou nenhum.

### O tamanho

Entre 20 e 45 segundos é o melhor. Menos de 15 não dá tempo de entender. Mais de 60 só quando é uma história que não dá para cortar.

### A nota, de 0 a 100

| Vale | O quê |
|---|---|
| 30 | Os três primeiros segundos prendem |
| 25 | Se sustenta sozinho |
| 25 | Tem um ponto alto claro |
| 10 | Tem marca de volume ou de chat |
| 10 | Dá vontade de comentar ou mandar para alguém |

Seja duro. Numa live de quatro horas, a maioria das janelas não tem nada acima de 70. Nota alta para tudo estraga a escolha.

### O título, a legenda e as hashtags

- **Título:** o que aparece no corte. Até 45 letras. Diz quem e o que acontece, sem entregar o final. Só com o que é dito no trecho: nada inventado.
- **Legenda:** uma ou duas frases para o post, no jeito que a pessoa fala, com uma pergunta no final quando couber.
- **Hashtags:** de quatro a seis: o jogo, o streamer, o assunto do momento.
- **Os nomes:** o nome do streamer e o do jogo vêm do `info.json` e do `resumo.md`, escritos como estão lá. A transcrição erra nomes.

### O arquivo

`momentos.json`, na pasta da live:

```json
{"momentos": [
  {"inicio": "1:23:45", "fim": "1:24:20", "nota": 87, "tipo": "primeira reação",
   "titulo": "Fulano vê o mapa pela primeira vez",
   "motivo": "espanto de verdade, fecha numa frase que todo mundo vai repetir",
   "legenda": "A cara dele quando o mapa abriu. Você também ficou assim?",
   "hashtags": ["#jogo", "#fulano", "#cortes", "#live"]}
]}
```

`inicio` e `fim` são os tempos que aparecem entre colchetes nas janelas. O `conferir.py` acerta os dois nas frases.

## Cortes de live: a live inteira vira cortes prontos, feitos pelo Claude

Você manda o link de uma live e o Claude te devolve os melhores momentos já cortados na vertical, com a câmera do streamer em cima, o jogo embaixo, o título e a legenda palavra por palavra:

1. **Baixa só o áudio.** Uma live de quatro horas vira umas centenas de MB.
2. **Ouve a live inteira no seu computador:** transcreve tudo, marca onde o streamer ficou bem mais alto que o normal e onde o chat disparou.
3. **Escolhe os momentos:** o Claude lê a transcrição em janelas de 12 minutos, dá nota para cada momento e joga fora o que precisa de contexto.
4. **Corta:** baixa só os trechos escolhidos, acha a câmera do streamer sozinho e monta o corte, com o texto do post e as hashtags.

### O que você precisa

- **O Claude com acesso às pastas do seu computador:** o Claude Code, ou a aba Code do app do Claude.
- **Um Mac ou um PC com Windows.**
- **Espaço:** cerca de 3 GB para as ferramentas e o modelo que transcreve.

O skill instala o resto sozinho, numa pasta só dele (`.cortes-de-live`, na sua pasta de usuário).

### Como instalar

**No Claude Code:** copie a pasta `cortes-de-live` para a pasta `.claude/skills` da sua pasta de usuário (no Windows, `C:\Users\<seu nome>\.claude\skills`). Abra uma sessão numa pasta vazia, só para os cortes, e peça:

> Prepara o cortes de live.

**No app do Claude:** em Configurações, Capacidades, envie o arquivo `.zip`. Use a aba Code, com a pasta dos cortes aberta.

### Como usar

Com o link:

> Corta esta live: <link>

Sem o link:

> Acha as maiores lives de GTA 6 de hoje e corta as três primeiras.

Funciona com lives do YouTube, da Twitch e do Kick, e com podcast e vídeo longo.

### Pôr a sua voz no corte

Grave a sua fala no celular e peça:

> Põe esse áudio abrindo o corte 1.

O corte sai com a sua voz antes (ou depois) e a sua fala legendada em outra cor.

### O que sai

Para cada corte, na pasta `lives/<id da live>/cortes/`:

- `01-titulo.mp4`: o corte, 1080 por 1920.
- `01-titulo.txt`: o título, a legenda do post, as hashtags e o link da live no segundo certo.
- `01-titulo-conferir.jpg`: seis quadros do corte.

### O que vem na pasta

- `SKILL.md`: o passo a passo que o Claude segue.
- `ferramentas/`: `preparar.py` (instala tudo), `achar.py` (acha as maiores lives de um assunto), `ouvir.py` (o áudio, a transcrição, o volume e o chat), `conferir.py` (acerta e confere os momentos), `cortar.py` (monta os cortes).
- Seção «Como escolher os momentos»: como o Claude dá nota para um momento.

### Mudar o visual

Peça ao Claude: "muda a cor do destaque para verde e a legenda para duas palavras por vez". Ele escreve um `estilo.json` na pasta da live e monta de novo.
