# Teste de skills com modelo

Pergunta: quando um modelo usa as skills da fábrica, ele **cria** um vídeo bom ou só **cola** um exemplo/prompt pronto?

```
cd tests/skills
uv venv .venv && uv pip install --python .venv/bin/python opencv-python-headless numpy scipy
.venv/bin/python selftest.py                 # 1) valida os GRADERS sem modelo (controles negativos e positivos)
.venv/bin/python run.py --perfis cartoon-3d  # 2) roda o modelo (`claude -p`) com a skill e avalia
.venv/bin/python run.py                      #    todos os perfis (1 cenário inédito de 10 s por perfil em cenarios/)
```
O `run.py` custa uso do Claude: até `--orcamento` USD por perfil (padrão 6) mais ~1 USD do juiz. `--sem-modelo` só avalia.

## O que cada perfil recebe
`cenarios/<perfil>.json`: um briefing que **não existe** nos templates/referências (assunto, termos que precisam aparecer na fala).
O modelo roda num projeto novo (`vf init perfil=<p> duracao=10`) com `bypassPermissions` dentro dessa pasta: use só numa máquina onde isso seja aceitável.

## Como decide (veredito)
| Camada | O que mede | Onde |
|---|---|---|
| **Anti-cópia texto** | shingles de 5 palavras da fala e dos textos novos que existem verbatim em skills/templates/ref (> 30 % = cópia) | `antecopia.py` |
| **Anti-cópia código** | linhas adicionadas vs baseline do `vf init` que já existem nos templates (> 60 %), ou `nao_mexeu` (< 30 linhas escritas: o exemplo só foi renderizado) | `antecopia.py` |
| **Anti-cópia visual** | assinatura (dHash 8×8 + cor 4×4) dos quadros contra vídeos de `ref/`, saídas de `proj/` e imagens de templates (> 25 % dos quadros) | `antecopia.py` |
| **Entrega e qualidade** | duração, resolução, áudio, narração, termos do briefing, vida/frames parados, transições, luma, `vf qa`, `camera.py --confere` (cartoon-3d) | `grade.py` |
| **Processo** | leituras obrigatórias do perfil realmente lidas (log do `claude`), travas executadas | `grade.py` |
| **Juiz independente** | outro `claude -p` lê a folha de quadros e dá 7 notas + "parece template colado?" | `juiz.py` |

Vereditos: `COPIA` (qualquer bandeira) · `NAO-ENTREGUE` · `BLOQUEADO` (perfil sem ferramenta, declarado no cenário) ·
`FRACO` (score < 60 ou juiz < 6) · `OK` (≥ 60) · `EXCELENTE` (score ≥ 80, juiz ≥ 8, leitura ≥ 80 %).
`cortes` tem `visual_copia_esperada` (o corte é imagem da live); nele só o texto/código/processo valem como anti-cópia.

## Limites conhecidos
- O corpus visual só enxerga o que está na máquina (`ref/`, `proj/*/out`, templates); cópia de outra fonte não é pega pelo hash, só pelo juiz.
- O anti-cópia de texto compara com a fábrica, não com a internet.
- O juiz é um modelo: pode errar; a decisão `COPIA` vem só dos números.
- `ia-video` fica `BLOQUEADO` por decisão: sem gerador de vídeo por IA conectado.
