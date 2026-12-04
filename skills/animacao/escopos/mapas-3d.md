# Escopo `mapas-3d` (animação)

Lido pela Animação e pela Produção em todo projeto do perfil `mapas-3d`, junto com a skill do kit `mapas-3d-videos-virais`. Quando as duas divergirem, valem as travas abaixo, porque vêm de falhas confirmadas no canal `principal`.

## Travas do perfil nesta etapa (`vf perfil travas etapa=animacao`)

| Trava | Passa quando | Evidência |
|---|---|---|
| `previa-qa-mapas` | `vf qa <prévia completa> -f yt-short -o out/qa_previa` (estrito é o padrão) sai sem FAIL em "planos longos", "gancho visual" e "ar morto" (loudness e taxa de amostragem ficam para a Edição) | `out/qa_previa/qa.md` |
| `folha-faixa-botoes` | folha da prévia com a faixa pintada (direita 120 px, topo 140, base 380) sem texto, selo ou pino nela; só traço fino de seta cruza | `out/qa_previa/folha_faixa.jpg` |
| `geometria-mapas` | todo país destacado com `poly` não vazio e centro finito; todo `na_palavra` existe na fala da cena; motor sem avisos | log da prévia |
| `capa-limpa` | capa sem legenda ativa: `capa_em: 0` (quadro 0) ou instante conferido fora de legenda | `capa.jpg` olhada |

Registre o resultado de cada trava em `factory.yaml > notas` da etapa antes de marcar `animacao: feito`.

## Cortes, faixa de botões e quadro 0 (ciclo 29/11)

Fonte: [estudo do ciclo](../../../ref/c10-brasil/ciclo-29-11-gasolina-cafe-itaipu.md), casos `planos-longos-mesmo-mapa-sem-corte` e `safe-zone-direita-120px-nao-checada-na-animacao`.
- **Cortes reais (D3):** o `roteiro.json` sai com troca de enquadramento detectável a cada ≤ 6 s: outro alvo ou outra escala (Brasil inteiro, região fechada, cidade de perto, costa, continente), com transição ≤ 0,3 s ou corte seco. Só mudar a margem no mesmo mapa não é detectado. Rode `vf qa` estrito na prévia e confirme que "planos longos" passa antes do render final. Exceção só pela Produção, quando o prazo não comportar os cortes. Caso gasolina: 11 cortes de 0,05 s; plano máximo de 5,4 s; 4 renders até acertar.
- **Faixa de botões (D4):** gere a folha da prévia com a safe zone pintada (direita 120 px, topo 140, base 380). Nenhum texto, selo ou pino nela; só traço fino de seta pode cruzar. Ressalvas como "rotas ilustrativas" e "pontos ilustrativos" têm prioridade.
- **Quadro 0 (H8, hipótese):** um elemento forte (número, objeto ou ação), não título, fala e setas ao mesmo tempo. Caso gasolina: 48 % em continuaram com o título sobre o mapa parado.
- **Clarão de impacto:** um por vídeo, intencional e registrado em `ANIMACAO.md`, para a Edição não tratá-lo como defeito.

## Geometria e contador (casos V1–V3)

No perfil `mapas-3d`, antes da prévia, confira se cada país destacado tem `poly` não vazio e centro finito no GeoJSON do kit, e se cada `na_palavra` existe na fala da cena. Geometria ausente reprova a preparação; restaure de uma fonte cartográfica rastreável, preserve o arquivo anterior e repita a prévia. Caso V1 minério: Austrália (`AU`) sem polígonos interrompia `criarRegiao`; contorno Natural Earth restaurado e prévia sem avisos.

Na prévia de `mapas-3d`, confira todo contador na resolução de entrega: texto com unidade integralmente dentro das bordas, `casas` explícito para valores fracionários e chegada ao número final ainda durante a fala correspondente. Reduza `tamanho` quando houver recorte e ajuste `duracao_contagem` quando o valor final chegar tarde. Caso V2/V3 vizinhos: unidade de 3 bilhões MWh cortada e 5,3 mi t arredondado; nova prévia deve mostrar ambos completos.
