# Escopo `cartoon` da skill canal

> Carregado só quando se aplica: perfis `cartoon-3d` e `cartoon-2d`. O perfil ativo decide (`$VF perfil leitura etapa=<etapa>`); não leia escopos de outros perfis.

## Canal cartoon
Nos perfis `cartoon-*`, [cartoon-identidade.md](../templates/cartoon-identidade.md) já está nas leituras: fontes dos desenhos, kit visual/sonoro, marcas próprias e decisões de idioma/legenda/mix. O exemplo da ponte é referência técnica, não identidade de canal.

## Operação: o que o canal de referência mostra
Dados públicos do canal estudado (`skills/analise/escopos/cartoon.md#evidências-canal-de-shorts-história-absurda--mecanismo`), para calibrar metas, não para copiar:
- **Pivô de formato:** os shorts antigos de meme solto (títulos com emoji, 50k-500k views) perderam para o formato
  história + mecanismo (5-35M). O que escala é o **formato repetível**, não o humor avulso.
- **Cadência:** ~24 shorts em 26 dias (quase 1/dia), 20 de 24 acima de 1M (números de terceiros, 2/11/2026). Na
  fábrica isso exige a esteira com 2-3 vídeos em estágios diferentes.
- **A voz é a marca:** a mesma voz masculina madura em todos os vídeos, ritmo de contador de história (~218 wpm).
  Fixe `voice_id` no `canal.yaml` e nunca troque.
- **Título faz o trabalho:** título = descrição, sem tags; tudo aposta no título + primeiro segundo
  (`edicao/templates/publicacao.md`).
- **Mundo visual fixo:** o mesmo estilo de bonecos 2D em mundo 3D em todo vídeo; muda o tema, nunca o mundo.
