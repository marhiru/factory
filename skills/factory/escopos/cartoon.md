# Escopo `cartoon` da skill factory

> Carregado só quando se aplica: perfis `cartoon-3d` e `cartoon-2d`. O perfil ativo decide (`$VF perfil leitura etapa=<etapa>`); não leia escopos de outros perfis.

## Conceitos cartoon distribuídos por etapa
O conteúdo de `cartoon-3d-short` foi integrado às skills da fábrica: análise de look (`analise`), história de causa/efeito (`roteiro`), desenho e som procedural (`assets`), cartoon 2D e cards em mundo 3D (`animacao`), revisão/render/QA (`edicao`) e identidade de canal (`canal`). Cada skill aponta para a referência de sua etapa; não depende de uma skill externa instalada.

O template local é uma demonstração técnica da ponte: reutilize o motor e crie história, layout, elenco e tempos próprios. As preferências daquele exemplo (inglês, ausência de legendas, ganho de música e modelo de revisão) não substituem o `factory.yaml` nem pedidos do usuário. Origem e licença: `skills/animacao/templates/remotion-three/ORIGEM.md`.
