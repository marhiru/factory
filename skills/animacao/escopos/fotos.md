# Escopo `fotos` da skill animacao

> Carregado só quando se aplica: perfil `fotos`. O perfil ativo decide (`$VF perfil leitura etapa=<etapa>`); não leia escopos de outros perfis.

## Motor `kenburns`
- **`kenburns`:** só para trechos de respiro dentro de um vídeo animado, ou quando o usuário pedir explicitamente um vídeo de fotos (documentário de arquivo). Nesse caso, registre o pedido em `factory.yaml > notas` e rode o `edl-check` com `--min 0`.
