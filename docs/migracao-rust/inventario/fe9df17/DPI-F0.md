# F0 · Ferramenta antes do foco, clássico a 125%

[Revisão fe9df17bdc9875d3366f924650b79fb10d4da0c5](https://github.com/gitalexcampos/oficina-cam/tree/fe9df17bdc9875d3366f924650b79fb10d4da0c5) · [Coletor](../../../../tests/parity/classic-dpi.cjs) · [Fluxo anterior](../../../../tests/parity/diameter.cjs)

**Referência para comparação com a janela recém-aberta** em `artifacts/131/classic-dpi/reference/tool-125.png` e `tool-125.json`. Duas aberturas independentes produziram a mesma tela de 1800 × 1125 pixels, sem diferença em nenhum dos 2.025.000 pixels RGBA. Foi medido o portátil da main em Edge com emulação de escala. A comparação com a janela nativa e a validação em monitor físico ficam pendentes.

## DPI-01 · Entrada real e isolamento

- Na raiz da worktree, com `NODE_PATH` absoluto para `artifacts/test-tools/node_modules` e `CAM_BROWSER` apontando ao Edge, o comando `node tests/parity/classic-dpi.cjs` requer uma pasta de saída inédita. Preservar os arquivos da coleta original. O teste verifica a revisão das fontes e os hashes do portátil e da referência anterior.
- Windows, Edge 159.0.4402.78 headless, Node v24.21.0, pt-BR, versão web portátil local. Contextos temporários independentes e offline, sem serviço de cache, seleção de arquivo ou downloads. Nenhum pedido HTTP(S) interceptado ou erro observado. As três aberturas usam 1440 × 900 CSS com zoom visual 1. A primeira e a repetição usam `deviceScaleFactor=1.25`, o controle usa 1. PNGs completos capturados em escala device, sem redimensionamento.
- Continuar no exemplo integrado XYZ, clicar no Faceamento da faixa e na aba Ferramenta. Aguardar a exibição de `#diameter`, fontes e dois quadros. Os registros de focusin desde a inicialização não incluem o diâmetro. A aba `#tab-tool` está focada e sob o ponteiro. Não houve edição, cálculo, inclusão de operação, salvamento, simulação ou emissão de NC.

## DPI-02 · Caixas e estado

Coordenadas em x, y, largura e altura. Em cada JSON, `nodes.*.box` contém o retângulo CSS e `deviceBox` o produto exato pelo DPR, antes de arredondar. As dimensões internas do canvas estão em `nodes.view.buffer`. As fontes foram conferidas no Edge via CDP, inclusive nos nós internos dos dois campos numéricos.

| Nó | Caixa CSS | Caixa a 125% | Estado |
| --- | --- | --- | --- |
| view | 260, 188.296875, 820, 682.703125 | 325, 235.37109375, 1025, 853.37890625 | Buffer 1025 × 853, controle 820 × 683 |
| tab | 1174.25, 196.296875, 86.25, 34.390625 | 1467.8125, 245.37109375, 107.8125, 42.98828125 | Ferramenta, Segoe UI 12 px regular |
| diameter | 1096, 374.6875, 159.5, 35 | 1370, 468.359375, 199.375, 43.75 | Valor inicial, bruto e canônico 4 mm, Segoe UI regular 13 px |
| flutes | 1265.5, 374.6875, 159.5, 35 | 1581.875, 468.359375, 199.375, 43.75 | Valor 2, Segoe UI regular 13 px |
| generate | 1091, 791.40625, 166.5, 32 | 1363.75, 989.2578125, 208.125, 40 | Calcular percurso habilitado, Segoe UI Bold 12 px |
| add | 1263.5, 791.40625, 166.5, 32 | 1579.375, 989.2578125, 208.125, 40 | + Adicionar operação desabilitado, Segoe UI regular 12 px |

A operação ativa é `face`, painel `operation`, aba `tool`, revisão 0, zero entradas, nenhuma seleção, nenhum resultado ou rascunho pendente. O status informa “Parâmetros alterados. Calcule novamente o percurso.” Passes e pontos exibem traço. O modelo mede 72 × 72 × 14.53082010059234. Limites e trajetória estão marcados para exibição.

## DPI-03 · Controle e diferenças

- Nas três instâncias novas, a câmera, o enquadramento e o estado interno observado coincidiram. Yaw −0,65, pitch 0,8, roll e deslocamentos 0, zoom 1. Centro (36, 36, 0), âncora Y 0 e escala de câmera 6.333619320141006. O enquadramento usa 820 × 682.703125 CSS.
- O roteiro anterior `tests/parity/diameter.cjs` clica em `#diameter` antes de registrar `ref-classic/03-tool`. Nos campos comparados em `oldVs125`, a única diferença foi o foco anterior em `diameter`, agora em `tab-tool`. A câmera não estava serializada no JSON anterior. Na comparação direta do PNG anterior com o novo controle a 100%, a vista coincidiu em todos os 560060 pixels contados por centro de pixel no retângulo de `#view`.
- A tela completa a 100% divergiu em 5973 pixels, entre (1091,356) e (1424,662), inclusive. A região abrange vários campos do painel. Não atribuir a totalidade desses pixels ao foco. Para a comparação nativa a 125%, usar `tool-125` sem reamostrar a captura antiga. Não há máscara ou tolerância aprovada.

## Evidência local

| Artefato | SHA-256 |
| --- | --- |
| Portátil | `39e525bd1a78416901a07609ec672aab43c4a3d38dc052c4bd66b210e4e03d49` |
| Coletor UTF-8 LF | `5ed53a8e958c950135c5163f6cb658e6ba918132aa0cd8a09f1da95ddbe1d7e2` |
| report.json | `a2c86b7cb9763008c07198b3fbbddef7d325b508167e101741acb2f34afce384` |
| tool-125.png e repeat-125.png | `682ecd6a0b657070d12b4a36f36d09abc42e637b60846beca35a01d3272dc420` |
| tool-125.json | `59b2145aa3cdc25f6d7f04c7d550f3214c186a65be90ca279bf3a54477986c06` |
| control-100.png | `ffd3ae970f6f635d3844bea8578e3c40809c3e1c970396b24d42f84fc4c7d890` |

O relatório registra as demais impressões, a ligação com `ref-classic/03-tool`, os deltas e os resultados das três aberturas. O campo genérico `buttonChanged` usa o diâmetro em `sameDpr` e a vista em `oldVsControl`.
