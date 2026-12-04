# Escopo `ia-video` da skill animacao

> Carregado só quando se aplica: perfil `ia-video`. O perfil ativo decide (`$VF perfil leitura etapa=<etapa>`); não leia escopos de outros perfis.

## Motor `ia-video`
- **`ia-video`:** gere `data/shots.yaml` com `templates/ia-video.md`, produza os clipes (image-to-video a partir do plate e do elenco, para manter consistência) e use clipes `video`. Clipe com defeito (mãos, texto, morph) é cortado, nunca entregue. Clipes de IA contam como animação no `edl-check`.
