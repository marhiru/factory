# Escopo `cartoon` da skill factory

> Carregado só quando se aplica: perfis `cartoon-3d` e `cartoon-2d`. O perfil ativo decide (`$VF perfil leitura etapa=<etapa>`); não leia escopos de outros perfis.

## Conceitos cartoon distribuídos por etapa
O conteúdo de `cartoon-3d-short` foi integrado às skills da fábrica: análise de look (`analise`), história de causa/efeito (`roteiro`), desenho e som procedural (`assets`), cartoon 2D e cards em mundo 3D (`animacao`), revisão/render/QA (`edicao`) e identidade de canal (`canal`). Cada skill aponta para a referência de sua etapa; não depende de uma skill externa instalada.

O template local é uma demonstração técnica da ponte: reutilize o motor e crie história, layout, elenco e tempos próprios. As preferências daquele exemplo (inglês, ausência de legendas, ganho de música e modelo de revisão) não substituem o `factory.yaml` nem pedidos do usuário. Origem e licença: `skills/animacao/templates/remotion-three/ORIGEM.md`.

## Revisão da medição de câmera

O fluxo óptico global inclui atuação e texto; reprovação isolada não demonstra defeito da câmera. Antes de alterar uma atuação contínua, compare código/traçado da câmera e evidência pareada do fundo, conforme `animacao/escopos/cartoon-3d.md`. Mudanças na segmentação do verificador exigem testes de eventos longos, picos duplos, cortes e saltos reais, mapa visual dos eventos e regressão com casos aprovados e reprovados. Preserve sinal bruto, resultados antigos, hashes e limites; não aceite aprovação apenas pela mediana nem whips duplicados no corte. O resultado numérico complementa a revisão visual, sem aprovação automática. Execute os testes no ambiente Python com dependências da fábrica (`tests/skills/.venv/bin/python -I`), e confira o diretório-base dos manifestos de hashes. Caso a4/42: segmentação corrigida preserva quatro whips reais e a caminhada natural; a referência A continua reprovando no pico de glide 22,34 > 22, sem ampliar o limite.
