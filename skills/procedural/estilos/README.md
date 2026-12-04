# Estilos do perfil `procedural`

O perfil `procedural` (base: skill `animate` de cth9191, MIT) ainda **não foi importado** (Fase 1 do plano em `docs/cartoon-3d-v2-plano-bases.md`). Esta pasta já fixa o formato de registro de estilo, vindo do reelmimic:

- Um estilo é um arquivo `.md` (copie `_MODELO.md`): frontmatter com `engine`, `medium`, `priority` + traços de reconhecimento, padrões de produção, armadilhas e "provado em".
- **Roteador de estilo:** ao receber uma referência, (1) escreva o **meio** dela (papel, vetor, pixel, linha, tinta); (2) considere só estilos do mesmo meio; (3) pontue a referência contra os traços de reconhecimento de cada um; (4) empate → `priority`; (5) estilo cujo `engine` não está instalado é pulado; (6) o usuário pode impor um estilo; (7) nada serve → use o mais próximo e **crie o arquivo do estilo novo** no fim, para a próxima referência similar casar direto. Diga ao usuário qual estilo foi escolhido e por quê.
- Estilos do `animate` (papel recortado, hachura, riso, caderno, math, pixel, isométrico) viram arquivos aqui na importação.
