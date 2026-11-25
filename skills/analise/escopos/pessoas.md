# Escopo `pessoas` da skill analise

> Carregado só quando se aplica: só ao regerar pessoas (reverso, perfil ia-video). O perfil ativo decide (`$VF perfil leitura etapa=<etapa>`); não leia escopos de outros perfis.

## Regerar uma pessoa em cena

`VF=${CLAUDE_PLUGIN_ROOT}/bin/vf`

Adaptado do `people.md` do `reverse-any-video` ([Origem: reverse-any-video (HyperFrames)](origem.md#origem-reverse-any-video-hyperframes)). Lá a regeração é com HeyGen; aqui é com o
gerador de vídeo IA que o projeto usa (`animacao/templates/ia-video.md`: Veo pelo Google Flow, Kling, Runway…) ou
HeyGen se o usuário tiver conta. O método é o mesmo.

Toda pessoa em cena, falando ou não, é regerada, para que o rosto do original e o texto gravado sobre ele nunca saiam
no nosso. O que faz a pessoa regerada casar é **o próprio clipe do original guiando o movimento** e **um plano gerado
por plano do original**. Se o usuário disser para não regerar, recorte a pessoa na própria caixa e avise que o texto
gravado veio junto (isso só serve para estudo, nunca para publicar).

### A receita
1. **Um plano por plano do original.** Pelo `cortes.json`: um plano gerado nunca atravessa um corte, jump cuts e
   punch-ins inclusos. Uma tomada atravessando um jump cut apaga o corte; um guia de movimento que cruza um corte faz o
   gerador cortar onde quiser. Geradores fazem 5-15 s (Veo ~8 s): plano menor é pedido no mínimo e aparado; plano maior
   é dividido onde o original reenquadra, senão encadeado: a referência da parte seguinte é o último frame da anterior.
2. **Um plate por plano:** um frame real do plano, no aspecto do original, com todo o desenhado e todo **outro** rosto
   (foto na parede, sticker) apagado, porque o gerador pode animar o rosto errado. Marca pequena: inpaint; onde a pessoa
   se mexe: mediana temporal; texto grande ou cruzando a pessoa: edição de imagem (Nano Banana no Flow, pedindo para
   remover o texto e manter todo o resto). Confira que o cenário continuou nítido.
3. **Gere todos os planos de uma vez,** em segundo plano, e construa os gráficos enquanto renderizam. Por plano:
   plate como referência/primeiro frame, o plano original como guia de movimento quando o gerador aceita (HeyGen
   `--motion`; Veo/Kling: image-to-video + prompt descrevendo o movimento e a câmera medidos), a voz do original naquele
   trecho para sincronia labial quando o gerador aceita, aspecto do original, duração do plano, prompt "quem, onde, o
   que faz, a câmera". Guia com texto gravado: mascare a caixa do texto, nunca uma faixa inteira (gesto embaixo de
   máscara se perde). Pessoa que não fala não recebe áudio. Limite de cota/crédito que o usuário deu: orce antes e
   pergunte antes de cortar uma pessoa para caber.
4. **Confira cada plano quando chegar:** sem corte dentro (`$VF frames <plano>` não pode listar corte; flash ou chicote
   lidos na faixa são exceção), nenhum texto do original, rosto com caixa a até 5% da do original (meça as duas caixas
   em frames do início e do fim). Plano que falha: regere uma vez; depois apare para a parte boa. Plano recusado ou que
   falhou ganha mais uma tentativa nesta sessão ou na retomada; depois pare e pergunte se fica o original por enquanto
   (só estudo) ou se o plano cai. Registre provedor, modelo, seed e prompt no manifest.
5. **Enquadre:** escale e mova cada plano para a caixa do rosto cair sobre a do original no início e no fim do plano,
   animando entre elas só onde a câmera do original se move. O enquadramento salta nos cortes e em nenhum outro lugar.
6. **Texto atrás da pessoa:** onde o texto do original passa atrás dela, recorte-a do plano (remoção de fundo para
   `.webm` com alfa) e empilhe plano, texto, recorte.

Mantenha a voz do original como trilha **só enquanto casa** e os planos mudos. Não clone voz nem faça avatar de quem
está no original: num vídeo nosso, a voz é a nossa (`vf voz`) e a pessoa é personagem nosso do elenco travado
(`animacao/scripts/elenco-lock.mjs`). Pessoas dentro de uma foto, colagem ou print são sub-assets, recortadas junto.
