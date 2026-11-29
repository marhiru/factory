# cartoon3d-v2 (em construção)

Recriação do zero do perfil cartoon-3d (requisitos: `docs/cartoon-3d-v2-requisitos.md`; bases: `docs/cartoon-3d-v2-plano-bases.md`). **Ainda não é uma skill** (sem SKILL.md, fora do `perfis.yaml`); o antigo `cartoon-3d` segue intacto.

## Estado (28/11/2026): Fase 2, personagem
`template/src/videos/v2/` (host de teste: `proj/teste-skills-nov27`, composições `V2Poses` e `V2Rostos`):
- `esqueleto.ts`: esqueleto 3D por funções puras (bacia, tronco, cabeça, ombros, cotovelos, mãos, quadris, joelhos, tornozelos, pontas dos pés), IK de 2 ossos, **pés em apoio parados no mundo** no ciclo de passo, poses: parado, andar, correr, sentado, ajoelhado, agachado, susto, alcançar; `mixPose` para transições.
- `desenho.ts`: **o personagem inteiro é redesenhado em 2D a cada quadro** a partir das juntas: tronco com volume (silhueta da elipse girada), braços e pernas em traço, mãos em ponto de tinta, sapatos, roupa enrolada num cilindro (botões, bolsos e listras deslizam e comprimem ao girar), sombra de 2 tons e brilho de borda pela luz da cena, cabeça branca com meia-lua de sombra, chapéu redesenhado pelo giro, sombra de contato.
- `expressao.ts`: rosto como canais contínuos; mistura de emoções; troca em vários quadros (sobrancelha primeiro, boca depois, troca do olho escondida na piscada, pulo da cabeça).
- `amostras/`: folhas de conferência (poses × giros; rostos, misturas e troca).

## Limites conhecidos (ver as folhas)
Sem props (banco, objeto), sem mãos que agarram, sem molas/antecipação (vem do `rig.ts` do repositório 2), chapéu e corpo ainda simples, rosto de perfil sem nariz, ainda **não** é billboard dentro do mundo 3D (nem recebe sombra de cena), sem clipe em movimento. Nada disto foi aprovado pelo usuário.
