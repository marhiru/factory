# Escopo `estilo-distancia` da skill analise

Impressão digital de estilo e distância entre um vídeo de referência e o nosso render. Código do reelmimic (MIT) em `skills/analise/scripts/estilo/` (ver `ORIGEM.md` lá). **Ferramenta de medição, não de imitação:** o uso produtivo (o que medir, o que nunca otimizar, como o growth lê o resultado) está em `skills/growth/escopos/estilo-distancia.md`. Leia esse escopo antes de usar o número para decidir qualquer coisa.

## Preparar (uma vez)
```
uv venv ~/.cache/vf/estilo-venv && uv pip install --python ~/.cache/vf/estilo-venv/bin/python -r skills/analise/scripts/estilo/requirements.txt
PYE=~/.cache/vf/estilo-venv/bin/python; EST=skills/analise/scripts/estilo
```
(É Python; a nossa regra de medição em Rust fica como dívida registrada no `ORIGEM.md`.)

## Comandos
```
$PYE $EST/fingerprint.py extract <video.mp4> --out fp.json [--shots shots.json] [--plot fp.png]   # sinais de um filme: câmera, movimento, cor, tensão, picos, fase corte×batida
$PYE $EST/fingerprint.py compare ref.json nosso.json --out style_distance.json                    # distância: estilo (parece e se move igual) + estrutura (segue o mesmo arco)
$PYE $EST/motion_check.py <video.mp4> --out out/check/motion                                      # congelamento, preto, branco, cortes duros; faixas em JPG
```
`shots.json` do `vf analyze`/`vf qa` pode ser passado em `--shots` para usar os mesmos cortes.

## O que sai e como ler
- `style_distance.json`: nota geral, **estilo** e **estrutura** separadas, por componente (câmera, paleta, ritmo, quadros, tensão, picos) e **achados em palavras** com gravidade (major/minor), por exemplo "sem respiro antes do golpe", "o golpe demora 47 quadros para chegar a 90 %".
- Cada achado é **sinal para investigar**, não defeito: abra os quadros do trecho (`$VF faixa`, `clip_strip`) antes de mudar qualquer coisa. Números sinalizam, olho decide.

## Limites conhecidos (cite ao usar)
- Vídeo **sem áudio** (nossos testes mudos) deixa a tensão e os picos sem o sinal de som: o resultado fica pobre e deve ser marcado como tal.
- Uma referência = um ponto. Distância pequena para um vídeo que deu certo não prova que a fórmula causa o resultado (viés de sobrevivente).
- A medição é de **gramática** (ritmo, câmera, tensão). Paleta e "frames" entram só como diagnóstico, nunca como alvo (ver o escopo do growth).
- `motion_check` não acha pops (troca de pose/expressão sem intermediário): olhe os trechos a 12 fps.
- Testado por nós em dois clipes curtos do cartoon-3d; não validado em referências reais.
