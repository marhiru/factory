---
name: cortes
description: "Perfil `cortes` da fábrica: transforma uma live (YouTube, Twitch, Kick), podcast ou vídeo longo em cortes verticais 1080x1920 prontos: baixa só o áudio, transcreve no computador, marca onde o streamer gritou e onde o chat disparou, escolhe os melhores momentos com nota dura, baixa só os trechos e monta cada corte com a câmera do streamer em cima, o jogo embaixo, título e legenda palavra por palavra, mais o texto do post. Funciona avulso ou no `vf lote` (vários canais de cortes por dia). Use quando pedirem \"corta essa live\", \"faz cortes dessa stream\", \"acha as maiores lives de X e corta\", cortes de podcast ou de vídeo longo, ou num projeto/canal com perfil cortes."
argument-hint: "<link da live> [n cortes] | achar \"<assunto>\" | preparar"
---

# Cortes de live (perfil `cortes`)

`VF=${CLAUDE_PLUGIN_ROOT}/bin/vf` (tudo é `$VF cortes ...`, em Rust; nenhum script à parte)

## Antes de qualquer passo: leituras e travas do perfil
`$VF perfil leitura perfil=cortes` (num projeto: `$VF perfil leitura`): leia **todos** os arquivos listados antes de
começar. A régua de escolha (escopo `como-escolher`, lido na etapa Escolher) não é opcional. Um corte só vira entregue com as travas de
`$VF perfil travas perfil=cortes` satisfeitas.

## Escopos desta skill (carregue só o que o perfil ativo manda)

O núcleo acima vale para todo perfil. O resto fica em `escopos/` e só entra quando o perfil (ou o passo) precisa; `$VF perfil leitura etapa=<etapa>` lista exatamente o que ler.

| Escopo (`escopos/<nome>.md`) | Quando |
|---|---|
| [como-escolher](escopos/como-escolher.md) | etapa "Escolher" do perfil `cortes` |
| [leia-me-original](escopos/leia-me-original.md) | só para consulta do pacote original (nunca automático) |

## Como entra na fábrica
- **Avulso** (pedido direto com um link): pasta de trabalho = a pasta atual (ou um projeto `vf init type=short perfil=cortes`).
  Sem link, pergunte numa mensagem só: o link (ou o assunto para achar as maiores lives) e quantos cortes (sem resposta: três).
- **Canal de cortes** (`canal.yaml > perfil: cortes`): a entrevista do canal grava streamers/temas, cortes por live e o
  visual (`estilo.json`). Na `pauta.md`, cada linha é uma live (link na coluna Ideia) ou `achar: <assunto>`.
- **Lote** (`vf lote dia`): cada vídeo da fila é uma live. O posto "roteiro" do lote é **ouvir + escolher** (até o
  `momentos-conferidos.json`); a página de aprovação mostra os momentos com fala, nota e motivo; "produção" é o `vf cortes cortar`.

## As regras
1. **A fala é a fonte.** Título e legenda saem do que é dito no trecho. Nada inventado.
2. **Seja duro na nota** (`skills/cortes/escopos/como-escolher.md#como-escolher-os-momentos`). Zero candidatos numa janela é resposta normal.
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

## Verificação editorial de recortes

Selecione trechos que já entreguem contexto, consequência e algum desfecho na fala original. Revise se o gancho e a última frase mantêm o sentido fora da gravação completa. No `principal`, procure uma consequência compreensível para o público e preserve a posição de quem fala. Parâmetros de duração, ritmo de voz e quantidade de números medidos em mapas narrados pertencem aos respectivos experimentos.
