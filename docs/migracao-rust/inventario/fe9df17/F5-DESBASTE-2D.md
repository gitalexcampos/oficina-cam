# F5 · Desbaste 2D geral · 02/01/2027

Primeira entrega (F1) da etapa F do [plano](F5-PLANO.md), código em `cb87b4e2`. Porte direto de `contours2d`, sem
mudar conta, margem, recusa ou ordem. Exportação, simulação da sequência, pós e G-code seguem bloqueados até a F6.

Cobre cavidades, faces, silhueta por dentro e por fora, fundo CAD e desenho, com polígonos, arcos, ilhas, malha fixa
e adaptativa, camadas, ordem por camada ou por cavidade e as [entradas e saídas](F5-ENTRADAS-SAIDAS.md). O planejador
geral substituiu o restrito ao bolsão retangular, que foi apagado depois de passar nos mesmos casos.

Código em `native/project/src/machining/pockets/`.

| Arquivo | Origem no JavaScript |
| --- | --- |
| `job.rs` | Pedido, resolução, `cadPocketParameters` e as recusas do que falta |
| `layers.rs` | `contourDepthPlan`, camadas, `distinctPocketContours` e a ordem por cavidade |
| `pass.rs` | `generateContours2D` em uma altura |
| `boundary.rs` | Distância à seleção e ao modelo, e `buildOutsideContourArea` |
| `regions.rs` | `contourPocketRegions`, quando um bolsão se divide ao descer |
| `walls.rs` | `pocket-walls.js` |
| `cover.rs` | Cobertura e passes residuais |
| `order.rs` | `adaptive-order.js` e a costura |
| `height.rs` e `transfer.rs` | Altura automática e retornos altos, agora também com malha e arcos |

## Limites

Respondem `UNSUPPORTED_OPERATION`, nunca um percurso diferente:

- Haste ou porta-ferramenta que alcança o bruto abaixo do corte útil (`planar-wall-clearance.js`). Fica na F2.
- Pontas abertas de rasgo (`open-ends.js`) e entrada lateral por faces (`face-side-entry.js`). Fica na F2. A recusa de
  faces é maior que o conjunto do JavaScript: basta a seleção tocar a borda do bloco com margem zero.
- Operações anteriores, furos futuros, fixadores, máquina, montagem, 3+1, suavização e fresas de forma.
- Um só fundo em `cadPockets` sem `cadPocket` ([B58](BACKLOG.md#achados-na-etapa-f)).
- `links` do resultado, já ausente antes desta etapa. O comparador não o lê.

## Recusas do JavaScript

Cada `throw` alcançável e o arquivo do Rust que responde com a mesma mensagem.

| Mensagem | Onde no Rust |
| --- | --- |
| Fresa incompatível. Selecione uma face, uma cavidade ou a silhueta | `pass.rs` |
| Contorno não certificado. Contorno aberto | `pass.rs` |
| A fresa não cabe na área nessa altura | `pass.rs` |
| A fresa não cabe nas alturas programadas. A fresa não alcançou o fundo CAD. Prefixo "Cavidade N" | `layers.rs` |
| Profundidade fixa além do limite. Nada a usinar. Além do corte útil. Quantidade de passadas | `layers.rs` |
| Referência de altura. Faces em alturas diferentes. Silhueta sem altura. Altura fora das linhas | `height.rs` |
| Selecione um fundo plano do STEP. Medidas da haste e do porta-ferramenta | `job.rs` |
| Cobertura acima de 1,5 milhão de células | `cover.rs`, `regions.rs` |
| Cobertura incompleta | `cover.rs` |
| Área externa além da malha de apoio. Sem espaço externo | `boundary.rs` |
| Fronteira da seleção muito complexa | `walls.rs`, `region.rs` |
| Área além do limite de cálculo. Dependência circular | `order.rs` |
| Seleção de face, cavidade, silhueta e fronteira CAD, e os limites de malha e de pontos | `area.rs` |
| Parede ativa: sem área para a haste, 750 mil células e limite de cálculo | F2, hoje `UNSUPPORTED_OPERATION` |
| Comprimento livre insuficiente com parede ativa | F2, hoje `UNSUPPORTED_OPERATION` |
| Extremidade aberta do rasgo sem cobertura verificada | F2, hoje `UNSUPPORTED_OPERATION` |

"Passo lateral deve ser positivo e no máximo 80% do diâmetro" não é alcançável: a validação geral responde antes.

## Como usar na F2

- `check_walls` e `check_edges`, em `job.rs`, são os dois pontos a trocar pelo cálculo. `clearance` devolve o resumo da
  parede inativa.
- A parede entra em `Field`, de `boundary.rs`, pelo menor valor entre seleção, modelo e parede. Falta `history`, com as
  camadas anteriores, em `PocketLeads`.
- Pontas abertas precisam de `contourOpenEnds`, `pairedEnds` e `clearContourEnds`. A entrada lateral precisa de
  `createFaceSideEntry`.
- Os casos `contours-later-*` afirmam a recusa de hoje. Passam a comparar o percurso quando a F2 entrar.

## Prova

- `contours`, grupo novo: 103 casos, 46 recusas. O extrator comum passou a comparar também `area`, `mesh`,
  `stockEnvelope` e `wallClearance` em `pockets` e `leads`, que antes não os liam.
- Windows e WASM com os mesmos resultados: `contours` 103, `pockets` 129, `leads` 2.295, `closed` 141, `surface` 225,
  `planar` 215, `area` 1.025 e `lines` 226.
- Pedidos de `contours2d` capturados ao rodar os testes originais, 249 distintos, no Windows com o código final:
  141 percursos e 32 recusas iguais. Os outros 76 dependem do que falta e respondem `UNSUPPORTED_OPERATION`.
- Varredura aleatória no Windows: 1.460 pedidos, sem diferença.
- 112 testes da biblioteca.
- Revisão independente em Opus 5.6, só de leitura, com cerca de 12.000 pedidos próprios. Achou um percurso onde o
  JavaScript quebra (B58) e uma recusa indevida por lista de cavidades alheia ao modo. Os dois foram corrigidos e ela
  aprovou os ajustes antes do commit. As mensagens trocadas estão em B57.

Não foram repetidos `setup`, `holes`, `rotary`, `indexed`, `assembly`, `step`, o editor, os painéis, `native/ui` nem
as provas longas dos 22 pedidos. Depois das correções da revisão, no Windows rodaram de novo `contours`, `pockets`, a
captura, uma varredura de 250 e os testes da biblioteca. Os oito grupos em WASM rodaram já com elas.
