# Escopo `cartoon-2d` da skill animacao

> Carregado só quando se aplica: perfil `cartoon-2d` (cutout mygo). O perfil ativo decide (`$VF perfil leitura etapa=<etapa>`); não leia escopos de outros perfis.

## Pipeline cutout 2D (padrão dos motores `cutout-2d` e `remotion-2d`)
1. **Elenco (sprites).** Cada personagem e prop vira um *pack* em `public/sprites/<nome>/`: PNGs com transparência e um `sprite.json`. Os estados são as expressões (cada uma com o frame de piscada) e os ciclos (marcha, passeio, aceno, dança e efeitos de 8 frames).
   - Se o projeto desenha personagens em código (Canvas2D), use o exportador `templates/sprites/`. Registre os desenhos em `sprites/registry.ts` (tipo `Pack` de `types.ts`) e rode:
     `REMOTION_BROWSER=<chrome-headless-shell> bun sprites/export-sprites.mjs sprites/index.ts public/sprites`
     Referência de tempo: 371 PNGs em ~4 min.
   - Se os personagens vêm de imagem (ilustração, IA, banco), recorte em PNG com alpha, um arquivo por expressão e por frame de ciclo, e escreva o `sprite.json` à mão.
   - O mínimo por personagem principal: 3 expressões com piscada e 1 ciclo. Coadjuvante: neutro, reação e um ciclo de comemoração.
2. **Cenários (plates).** Um fundo por plano, **sem personagens**, em `public/img/plates/`.
   - Se existe um mundo 3D (Remotion + three.js), renderize o mesmo quadro sem o elenco: um interruptor `nocast` no `stage()` e um still por plano (~1,8 s cada, ver `templates/remotion-three.md`).
   - Se não existe, use ilustração, foto CC0 ou uma pintura gerada, no formato vertical ou horizontal certo.
3. **Cenas.** Um clipe `scene` por plano: plate, `camera` (push ou pan, com parallax pela `depth`) e `actors`.
   - Para cada ator: posição (`x`, `y` = ponto dos pés, em fração do quadro), altura `h`, `state` inicial, `keys` (movimento e troca de estado), `enter`/`exit` (`pop`, `slide-left/right`, `drop`, `rise`, `fade`), `idle` (`breathe`, `bob`, `sway`, `float`, `jitter`), `shadow` e `clip_y` (atrás de mesa ou muro).
   - **Toda ação cai numa palavra:** `at_word: N` (o motor adianta 2 frames) ou o tempo calculado de `data/words.json`.
   - Escreva as cenas como script com a biblioteca `vfscene.py` (o `novo.sh` copia para `roteiro/`, com o exemplo em `roteiro/cenas.py`: `init()`, `w(i)`, `find("palavra")`, `scene()`, `A()`, `fx()`, `st()`, `push()`, `pan()`, `save()`), não como JSON à mão: refazer depois de mudar a voz vira um comando.
   - O `beats2edl.mjs` gera só um **animatic** de stills, útil para cronometrar. Ele não substitui as cenas.
4. **Trava:** `bun $CHK data/edl.json` precisa sair com código 0.
5. **Checagem visual** (abaixo) e render.

### Reaproveitar um projeto 3D ou animado que já existe
Quando já existe um vídeo (Remotion + three.js, por exemplo) e a ideia é refazer ou derivar em cutout 2D:
1. **Planos do original:** `$VF frames <video_original.mp4> -o ref/orig` gera `shots.json` com os cortes. Uma cena por plano mantém o ritmo que já funcionava.
2. **Plates sem elenco:** adicione uma inputProp (`nocast`) que esconde o elenco no `stage()`/world do projeto e rode `templates/plates/plates.mjs --composition <Id> --frames <frame:nome,...> --scale 1.3333` (~1,8 s por plate).
3. **Sprites dos mesmos desenhos:** importe as funções de desenho do projeto no `sprites/registry.ts` e use os construtores de `templates/sprites/packs.ts` (`front`, `side`, `fx`, `marchFrames`, `strollFrames`, `cheerFrames`, `danceFrames`).
4. **Cenas:** `roteiro/cenas.py` com `vfscene.py`, posicionando os atores onde estavam no original (stills de `ref/orig` lado a lado com `-still`).

Lições do primeiro projeto feito assim (short de 110 s, 33 cenas):
- O QA pegou duas cenas sem vida (personagem sozinho sobre fundo desfocado, cenário escuro). Fundo liso ou desfocado pede mais câmera e uma ação a mais.
- Um personagem sozinho num plano > 3 s precisa de pelo menos 2 ações (troca de expressão + gesto ou deslocamento).
- Gerar a cena num script (`vfscene.py`) permitiu reajustar 33 cenas em segundos quando os tempos da voz mudaram.

### FX de exagero (o que faz o short "explodir")
Catálogo com receitas no [glossário de FX, seção 7](../templates/glossario-fx.md) (4 shorts de 6,5-35M views no estilo bonecos 2D em mundo 3D):
- **Um FX de exagero por ato:**
  - impacto com *hold* no ar: `rot` sobe em 0,15 s, segura ~0,8 s e cai;
  - fúria/hipérbole no clímax: olhos vermelhos, chão rachando, onda de choque com flash;
  - **mudança de clima** na explicação: noite, chuva, POV.
- **Transição de assinatura** na passagem história → explicação: zoom-through no olho (clipe de 0,3 s com câmera `scale` 1,2 → 6 no olho), whip ou cortina de poeira (`ShaderFx("dust")`).
- **Props que contam o tempo:** calendário que avança, termômetro, relógio; estados de um mesmo prop trocados na palavra.
- **Props-piada que contam a história:** placa-contador que vira de 7 para 0 na batida, letreiro com lâmpadas piscando (ciclo de 2 frames).
- **Termo do fenômeno dentro do mundo:** placa de rodovia ou letreiro, e não cartela.
- **Plano longo só com câmera trabalhando:** vários enquadramentos do mesmo cenário costurados por dissolves de 0,2-0,3 s (`fade` 0,2-0,3) com a câmera seguindo no mesmo sentido através do dissolve (medido: 75-100 % das transições das referências).

### Direção de animação (o que faz parecer vivo)
Régua medida: vida mediana 0,12-0,15 no `vf frames` (nosso cutout: ~0,035) e 0,05 % de frames parados. Sete regras
do estilo (contadas por terceiros em 25 vídeos; as 4 primeiras confirmadas pelas nossas medições): câmera nunca
para; movimentos longos e lentos; quase sem cortes secos; cores suaves; o mundo "brilha" (partículas, glints);
personagem **entra na pose e congela** (pose-to-pose com hold que respira); **uma ideia por plano**.
- Personagem parado sempre respira (`idle: breathe`) e pisca sozinho (automático, 0,5-2,3 s). Na troca de expressão o motor fecha os olhos para esconder o corte.
- **Reação antes da fala:** a expressão muda 0-3 frames antes da palavra (o `at_word` já faz isso).
- Quem fala do lugar onde está: grupo reagindo em cascata, com 0,06-0,25 s entre cada um.
- Prop entra com física: `drop` com quique, `pop` com mola. Impacto ganha um efeito de 0,3 s (burst).
- Andar ou marchar = estado em ciclo + `keys` movendo `x`/`y`. Aproximar da câmera = `y` e `scale` crescendo juntos.
- Balões de pensamento e boato entram em `pop` na palavra e flutuam (`idle: float`).
- A câmera nunca para: push de 4-15% por plano, ou pan com `scale ≥ 1 + 2|x|`. Plano longo (> 5 s) ou fundo liso pede mais câmera e mais ação.
- **Trocar de assunto no mesmo lugar:** chicote (pan rápido de 4-6 frames com `scale` subindo), atravessar porta/janela (push até a moldura encher o quadro), rack focus no 3D, ou FX `dust` como cortina. Corte seco ≤ 25 % das transições.
- **Trechos contínuos com contexto semelhante:** mesmo cenário, sem corte. A câmera faz zoom-out do enquadramento atual e zoom-in no novo ponto de interesse numa `scene` só: `cam=junta(s_a, foco_a, s_b, foco_b)` do `vfscene.py` (câmera `from → via → to`, mygo e Remotion). O `edl-check` reprova corte seco entre clipes vizinhos com o mesmo plate. Corte ou transição só quando muda lugar, tempo ou assunto.
