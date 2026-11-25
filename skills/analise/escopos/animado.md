# Escopo `animado` da skill analise

> Carregado só quando se aplica: só ao reconstruir filme animado/pintado. O perfil ativo decide (`$VF perfil leitura etapa=<etapa>`); não leia escopos de outros perfis.

## Filmes animados e pintados

Adaptado do `animated.md` do `reverse-any-video` ([Origem: reverse-any-video (HyperFrames)](origem.md#origem-reverse-any-video-hyperframes)). Para medir o look (contorno, luz, grade,
DOF, atuação), use [Medir o look cartoon: 2D em 3D](cartoon.md#medir-o-look-cartoon-2d-em-3d); este arquivo trata de **reconstruir**.

Num filme pintado à mão ou animado em 3D, personagem, mundo e câmera são uma imagem só: as camadas não se separam.
Decida plano a plano: construa o que o código carrega e gere o resto. Avise antes de começar, na língua do usuário:

> Este filme é pintado, então vou reconstruir em código o que der e regerar o resto a partir dos próprios frames,
> plano a plano. As partes em código ficam editáveis; os planos gerados voltam como clipes que dá para trocar, não
> camadas que dá para mexer.

### O que é código e o que é gerado
- **Código:** texto e letreiro à mão, logos, cartela final, luz que fica sobre a imagem (flashes, glows, o anel de um
  portal), e câmera andando sobre um mundo parado: meça a câmera e reconstrua o mundo como camadas separadas a partir
  de plates limpos (o pipeline de plates/sprites do `cutout-2d` e o `remotion-three` da fábrica), nunca o quadro inteiro.
- **Gerado:** personagem atuando, imagem que se transforma, e detalhe fino que escorre (linhas de fluxo), que o código
  desenha no formato errado.
- **Os dois:** num plano misto, gere a atuação e ponha o código por cima.

### A receita de um plano gerado
Igual a [Regerar uma pessoa em cena](pessoas.md#regerar-uma-pessoa-em-cena), um plano gerado por plano do original, com estas mudanças:
1. **Leia os cortes a olho.** Luz repentina dentro de um plano pode ser listada como corte (pico de histograma pode ser
   flash). Olhe a faixa de cada um: a mesma imagem sob outra luz é um plano só. Junte os pedaços num guia só.
2. **O plate é o primeiro frame do plano** com texto e logos removidos por edição de imagem.
3. **Gere a partir do plate, com o plano como guia** (image-to-video; com guia de movimento quando o gerador aceita),
   no aspecto do original, prompt com o estilo da pintura, o que se move e a câmera. Mascare texto desenhado no guia.
   Apare o guia aos frames do próprio plano: deixe de fora os frames misturados de um dissolve nas pontas, senão
   volta como o plano vizinho.
4. **Enquadre** comparando uma forma estável no início e no fim do plano com
   `vf diff <original> <nosso> --at t,t,…`, e ajuste escala e posição à mão (medir rosto é para rosto real).
5. **Retime.** Geradores executam os movimentos de câmera atrasados, então um plano gerado raramente alinha como vem.
   Case os movimentos dele com os frames do original e ajuste início do clipe (`trim`/`data-media-start`) e velocidade
   (`playback-rate`) plano a plano.

O `REVERSO.md` lista quais planos são gerados e quais camadas são código.
