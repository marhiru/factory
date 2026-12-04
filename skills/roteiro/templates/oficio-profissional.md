# Ofício do roteiro de Short (nível profissional)

> **Leia depois do template do perfil** (`short-historia-mecanismo.md`, `cartoon-causa-efeito.md`). Eles dão a estrutura (beats e tempos); este arquivo dá o **ofício**: o que faz a frase valer a pena ser ouvida. Status: as regras daqui são **hipóteses** de n pequeno (2 referências externas + 5 roteiros nossos); o status de cada uma fica em `skills/roteiro/regras-copy.yaml` e a trava só **avisa**, nunca reprova por ofício.

## 1. O que a régua mudou
O roteiro é de **cena**, não de resumo. Teste de cada frase: se eu tirar a imagem, ainda existe **alguém fazendo algo com algo em jogo**? Medido nas transcrições das duas referências (`ref/cam-*/transcript.txt`: A 2,5 M e B 35,5 M de views) contra os roteiros que produzimos (Peste, Terra, República, Maria Antonieta, Melaço):

| | Referências A e B | Nossos 5 roteiros |
|---|---|---|
| Falas citadas de personagem | 2-3 por vídeo (“se isso cair, corra”, “Isso é uma locomotiva ou uma caixa de areia de gato?”) | 0-1 |
| “Por sorte… / Por azar…” | 0 | **5 de 5** |
| “Veja,” abrindo explicação | 1 (“You see,”, ainda dentro da história) | 5 de 5 (1-2 vezes) |
| Beat 2 (3-8 s) | regra do jogo ou **contra-aposta** (“Mas o imperador tinha o maior exército do mundo”) | data/lugar/explicação (“É 1889, Rio…”, “É que ninguém sabia…”) |
| Onde mora o mecanismo | no **clímax**; a analogia entra e a história **continua** até a última cena | apêndice “Veja, …” depois da pergunta, perto do fim |
| Fecho | linha de cena com ironia (“Desculpa, a areia é para o gato.”) | aforismo ou repetição do gancho |

Parte do tique vem dos próprios templates antigos (“alternar sorte/azar é o motor da escalada”): eles viraram fórmula copiada. A regra nova é **princípio + variedade**, não fórmula.

## 2. Escolha o arco antes de escrever (`copy.arco`)
| Arco | Em jogo | Onde mora a explicação |
|---|---|---|
| `genio-ridicularizado` (A, B) | alguém faz algo “absurdo”, riem dele | o mecanismo é a **vingança**: prova que ele estava certo |
| `culatra` | a solução óbvia piora tudo | o mecanismo é a causa da piora |
| `boato` | um boato ou mito ganha vida própria; o boato é o protagonista | de onde ele veio de verdade |
| `voce-no-cenario` | 2ª pessoa em situação extrema | a analogia desfaz o susto |
| `misterio` | pistas falsas até a causa real | a causa real fecha todas as pistas |

Num lote, **não repita o mesmo arco em dois vídeos seguidos do mesmo canal**.

## 3. Os 8 primeiros segundos
- **0-3 s:** quem + ação específica + aposta. Prefira uma **fala ou ordem citada** (“se isso cair, corra”). Até 14 palavras na 1ª frase (a trava já exige).
- **3-8 s: contra-aposta.** Informação nova que deixa a aposta pior ou mais estranha: a regra do jogo (“os engenheiros ganham por tonelada, e essa areia é uma tonelada que ele leva de graça”), a zombaria (“a corte inteira caiu na gargalhada”), o objeto com detalhe específico. A imagem muda.
- **Não abra o beat 2 com:** data + local, estatística macro, definição, “Veja,” situando, “É que…”. Foi aí que os 4 vídeos com curva perderam 9-27 pts. A causa ainda é **hipótese** (o Brasil perdeu 17 pts nesse trecho e expandiu mesmo assim): quando o `agenda` do lote fixar o braço `copy.beat2`, siga o braço; sem braço fixado, use `aposta`.

## 4. Escalada em testes
Três provas, cada uma com **imagem nova** e consequência maior, em gradação pequena → média → total (A: colina seca, garoa, folha molhada; B: cai uma bola, outra, as oito de uma vez). Cada prova é um plano que a animação consegue encenar.

## 5. O personagem-piada que volta e paga
Aparece cedo, volta no meio, **paga no fim** (A: a “caixa de areia”, o gato; B: “o cara do brinquedo”). Dá trabalho à atuação do rosto, ao SFX e à legenda. Sem ele a escalada é só lista de fatos.

## 6. Falas citadas (2-4 por vídeo, até 12 palavras, entre “aspas”)
Funções: **gancho** (ordem/aposta), **escalada** (zombaria, ironia), **fecho** (a piada). Regras de integridade, sem exceção:
1. **Citação documentada**, com fonte no `SCRIPT.md`; ou
2. **Fala de figurante ou coletivo** (“um panfleteiro”, “a corte”, “o povo”), marcada `dramatização` no `SCRIPT.md`, que não afirma fato histórico; e
3. **Nunca** inventar fala de pessoa real como se fosse registro.

## 7. O mecanismo no clímax
A revelação é o ponto mais forte emocionalmente (vingança, queda, virada), não um apêndice. **Uma** analogia cotidiana que se possa encenar (A: correr de meia no piso da cozinha). Depois dela a história **continua** até a cena final; não feche com “aula”.

## 8. O fecho
Uma frase, na última palavra útil: linha de cena com ironia ou imagem concreta que **retoma o gancho**. Evite o aforismo moral e o “comenta aí” solto (-18 pts em 28-31 s no Brasil; hipótese).

## 9. Anti-tiques (medidos)
| Tique | Limite |
|---|---|
| “Por sorte… / Por azar… / Infelizmente…” | no máximo **1 par** por vídeo e só se os fatos fizerem a piada; nunca como motor |
| “Veja,” | no máximo **1** por vídeo, e só se a explicação for encenável |
| “É [ano/lugar]…” abrindo o beat 2 | não |
| Analogia sempre “É como um/uma…” | varie: pergunta ao espectador (“Já correu de meia na cozinha?”), imagem direta, ação do personagem |
| Frase final em forma de moral | não |
Também não copie a abertura do vídeo anterior do mesmo canal.

## 10. Livro de laços abertos
Cada beat do `beats.json` declara `abre: ["L1"]` e/ou `fecha: ["L1"]` (um laço é uma pergunta ou aposta que o espectador quer ver resolvida). Regras: o gancho **abre** o primeiro laço; um laço novo **abre a cada ≤ 8 s**; nunca zero laços abertos antes do payoff; todo laço **fecha** até o fecho (ou entra em `copy.lacos_de_proposito`, para parte 2). É o ritmo de recompensa, escrito.

## 11. Especificidade e prova
Nome, objeto, ~1 número concreto a cada 8 s (2 fontes). Troque “muitos” por quantidade, “importante” por consequência. Toda frase com um substantivo que se **vê**. Piada factual tem fonte.

## 12. Voz para a narração (PT-BR)
Frase de até 16 palavras, alternando curta e longa; presente narrativo; números por extenso no `roteiro.txt`; sem sigla; leia em voz alta: se tropeçou, reescreva.

## 13. Rubrica de autoavaliação (uma passada, uma reescrita)
Dê **0 / 1 / 2** a cada item. Aprovado com **≥ 16** e nenhum 0 nos itens 1-3; senão reescreva **só os dois piores** e siga (sem laço de revisão: é o que mantém a produção rápida).

1. Gancho: quem + ação específica + aposta, ou fala citada.
2. Beat 2 com contra-aposta (não situa).
3. Laços: sempre ≥ 1 aberto; novo a cada ≤ 8 s.
4. Escalada em 3 testes com imagem nova.
5. Personagem-piada que volta e paga.
6. 2-4 falas citadas, dentro das regras de integridade (§6).
7. Mecanismo no clímax + 1 analogia encenável; a história continua.
8. Fecho: linha de cena que retoma o gancho.
9. Especificidade: nomes, objetos, números com fonte.
10. Voz: sem tiques (§9), ritmo falado, sem tropeço.

Grave no `copy`: `arco`, `nota_oficio` (0-20). Depois de ~20 vídeos publicados, cruze `nota_oficio` e `arco` com hook rate e curva em `factory_resultados`: é assim que estas hipóteses viram regra (ou caem).

## 14. Fluxo (3 passos, eficiente)
1. **Arco + promessa + laços** (≈ 10 linhas, antes de escrever).
2. **Escrever** os beats com `abre`/`fecha`.
3. **Rubrica + 1 reescrita** e `roteiro-check-short`.

## Exemplo antes/depois (Maria Antonieta; só fatos que já estavam no roteiro)
`tests/roteiro-short/maria-antes.json` é o roteiro real do a4; `maria-depois.json` é a reescrita no ofício novo (arco `boato`: o boato é o protagonista; falas dramatizadas do panfleteiro; mecanismo no clímax; fecho de cena).
- **Antes (gancho + beat 2):** “A frase mais famosa de Maria Antonieta foi escrita quando ela ainda era uma criança na Áustria. Veja, em 1789 a França passava fome.” (17 palavras, sem personagem, beat 2 situa.)
- **Depois:** “A rainha nunca disse “que comam brioche”. Mesmo assim, a frase grudou nela até a guilhotina.” → “Em Paris o pão chegou a custar mais da metade do salário, e todo mundo queria um culpado. Um panfleteiro gritava: “Olha a rainha dos brioches!”” (aposta + contra-aposta + fala de figurante).
