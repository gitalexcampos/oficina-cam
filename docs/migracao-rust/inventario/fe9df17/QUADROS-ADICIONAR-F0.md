# F0 · Quadros imediatamente após adicionar e após estabilização

Referência [fe9df17bdc9875d3366f924650b79fb10d4da0c5](https://github.com/gitalexcampos/oficina-cam/tree/fe9df17bdc9875d3366f924650b79fb10d4da0c5). Mesmo exemplo, navegador, resoluções, fontes, entradas, versões e bloqueios de [ADICIONAR-F0](ADICIONAR-F0.md). A variante original do coletor da medição inicial está preservada no commit local ba9c1d7. O acréscimo opcional `--frames` no [coletor](../../../../tests/parity/add-reference.cjs) SHA-256 `33dd11aaae3e360f1773d58ed536cc7e52e6a8b33149ec170d2fc149fa93bfe2` conserva o primeiro quadro e as asserções, depois acrescenta três janelas de observação sem novos comandos da interface.

Executar `node tests/parity/add-reference.cjs <rótulo-inédito> --frames` com as variáveis do ensaio original. Os lotes históricos abaixo ficam em `artifacts/131/add-reference/`. Não sobrescrever as referências nem usar um lote que falhou como aprovação integral.

| Lote | report.json SHA-256 | Captura imediata após calcular que falhou | Resultado do comando |
|---|---|---|---|
| frames | f5c0699aba9a6d29325c2aa677ed32dfd92aee2d845597ca817786fe739155b2 | paisagem | 1 |
| frames-repeat | 2fae47ab1442d9ebc5217873154852da5bca9fd2ea54a47c97f2324fc7e7d87a | retrato | 1 |

A primeira captura após incluir pode estar sem o percurso visível, ou com ele. Em ambos os lotes o estado retém a operação, a seleção, o hash de caminhos e a mensagem. Aguardar somente a existência da linha e dois requestAnimationFrame não garante o fim da atualização. O código em src/app/app.js L1302–1305, 2615–2623 e 2747–2748 seleciona o resultado para desenho e a caixa Mostrar percurso fica marcada. Não deduzir uma latência de apresentação a partir do temporizador do ensaio.

Nos três formatos, os PNGs completos de 300, 1200 e 3000 ms nominais desde a primeira captura de inclusão foram idênticos no mesmo formato, nas duas execuções. Os tempos observados ficam em records[].elapsed. Prefixos SHA-256 dos estados estabilizados, clássico c3eab1, paisagem 91006d e retrato cfe31a. Os 18 arquivos e estados foram novamente conferidos no [comparador](../../../../tests/parity/add-report.cjs). O comparador preserva os deltas do quadro inicial e do estabilizado contra o quadro da bancada. Isso ainda não testa sincronização temporal equivalente. Nenhum pixel ignorado, tolerância ou troca silenciosa de oráculo. A diferença entre instantes da própria referência permanece como lacuna do método de captura.

Ver também [árvore de operação sem cálculo](ARVORE-PENDENTE-F0.md) e [comparação de Adicionar](ADICIONAR-RUST.md).
