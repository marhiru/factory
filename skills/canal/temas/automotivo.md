# Tema: automotivo (perfil `long`)

Primeiro tema do perfil `long`. O formato (`yt-long-lista-tese.md`) não muda de tema para tema; este arquivo muda. Para outro assunto, copie `_modelo.md`.

Como ativar:
```bash
vf init type=long platform=yt perfil=long tema=automotivo
vf perfil set long tema=automotivo     # num projeto existente
```
```yaml
# canal.yaml
perfil: long
idioma: en            # idioma da narração (en, pt…)
contexto: UK          # UK · CA-ON · AU-NSW · BR · US-CA … (leis, moeda e fontes mudam por região)
custom: {tema: automotivo}
```

## Promessa do tema
**"Você dirige, compra e mantém carro sem ser pego de surpresa."** O espectador sai sabendo o que a lei exige, o que o custo real é e o que verificar antes de pagar. Valor educacional alto = o *porquê* da regra e uma ação concreta no final.

## Quem assiste (inferido dos títulos e do que performou)
Donos de carro de meia-idade e mais velhos, preocupados com multa, custo de manutenção e golpe. "Older drivers" e "seniors" aparecem nos títulos de maior desempenho (Gary 166k, Jack 141k, Luke 94k). Tom: calmo, respeitoso, direto; sem humilhar quem errou ("a maioria não são erros seus, são coisas que mudaram").

## Pilares (os assuntos que as referências cobrem)
| Pilar | Formato | Exemplos de título (medidos) |
|---|---|---|
| **Leis e multas** | lista | "16 Common Things Older Drivers Don't Know Are ILLEGAL in [região]", "13 Things ILLEGAL to Carry in Your Boot", "12 Towing Mistakes That Are ILLEGAL" |
| **Regras novas / mudanças** | tese ou lista | "Massive New Laws for Old Cars Just Dropped in [região]", "The New Law That Effectively Makes It Illegal to Drive Your Old Car" |
| **O que comprar / evitar** | lista | "5 Diesel Cars That Last Forever (and the 3 That'll Bankrupt You)", "11 WORST Car Brands You'll REGRET Buying", "5 Dirt-Cheap BMWs Nobody Buys" |
| **Custo oculto e golpes** | lista ou investigação | "13 Fake Car Repairs You're Paying For Every Day", "I Investigated 3 Tyre Retailers (Only One Isn't Overcharging You)" |
| **Segurança** | lista | "10 Most Stolen Cars in Britain and How They're Taken" |
| **Notícia de indústria e preço** | tese | "BYD Just Got CAUGHT in [região]", "China's $19,990 EV Has Hit Aussie Roads", "[Concessionárias] Are COLLAPSING" |
| **Curiosidade de bastidor** | lista | "What Happens to British Police Cars After They Retire?", "What Happens to Brand-New Cars Nobody Buys?" |

**Dentro do tema, o que se varia por vídeo** (e é por onde se escala): região × pilar × público (idosos, motoristas novos, donos de clássico, de EV, de caminhonete). A mesma lista funcionou em UK, Canadá e Austrália trocando só as leis e a moeda.

## Fontes por região (para o `SCRIPT.md`)
Preencher com a fonte **oficial** e a data de consulta. Nunca copiar número de outro vídeo.
| Região | Leis e regras | Dados de carro |
|---|---|---|
| UK | legislation.gov.uk, Highway Code, gov.uk (DVLA, DVSA) | DVLA, DVSA (MOT), SMMT, Which? |
| CA | leis provinciais (Highway Traffic Act), ministérios de transporte, Transport Canada | Transport Canada recalls, CarFax |
| AU | leis estaduais, VicRoads / Service NSW, ANCAP | ANCAP, FCAI |
| BR | CTB e resoluções do Contran, Detran do estado, Senatran | Senatran (frota), INMETRO, Procon, Fenabrave |
| US | DMV do estado, NHTSA | NHTSA recalls, IIHS, Consumer Reports |

## Vocabulário e tom do narrador
- `narrador`: mecânico independente em 1ª pessoa, com nome próprio (como as referências: "I've spent my working life in independent workshops…"). Nome e voz definidos por canal.
- Marca de ênfase: "o que importa aqui", "a parte que ninguém conta", "em todo caso" (ressalva).
- `assinatura`: frase final fixa, uma por canal (as referências fazem isso). **Não copiar a de nenhum dos 7 canais**; criar a do nosso.
- Aviso de fontes obrigatório no fim e na descrição (ver `yt-long-lista-tese.md`).

## Imagens do tema (para o style bible)
- **Look:** realismo fotográfico, tom frio e dessaturado, vinheta, luz difusa de dia nublado (referências são escuras e sóbrias). Sem texto na imagem (texto vai em HTML).
- **Cenários base:** garagem, rua residencial, pátio de concessionária, estrada rural, posto de combustível, oficina, delegacia (silhueta), interior do carro. 3 enquadramentos por cenário (aberto, médio, detalhe).
- **Objetos de prova** (planos de detalhe): placa, painel, documento, extintor, trailer, chave, nota de multa. Rosto só quando necessário, de costas ou em silhueta.
- **Cards:** grade N…1, cartão de papel com a lei, checklist, selo de dado, comparação 2 colunas.

## Riscos do tema (olhar antes de publicar)
- **Informação legal que muda.** Multas e valores mudam; todo valor tem fonte e data. Se não achou fonte oficial, o item sai.
- **Segurança.** Vídeos sobre como carros são roubados dizem o que o ladrão faz; o foco é **como se proteger**, sem passo a passo do ataque.
- **Saturação.** O nicho tem várias redes com o mesmo molde. A diferença que podemos ter é rigor (fonte checável, ressalva, ação concreta) e uma voz própria.

## Outros temas com o mesmo formato
O formato vale para qualquer assunto em que o público **teme perder dinheiro, tempo ou segurança por não saber**. Candidatos derivados dos mesmos dados, a validar antes de abrir canal (cada um vira um arquivo em `skills/canal/temas/`): casa e condomínio, dinheiro do dia a dia (conta, cartão, golpes, impostos), viagem (alfândega, o que pode levar), saúde de consumo, direitos no trabalho, tecnologia doméstica e privacidade.
