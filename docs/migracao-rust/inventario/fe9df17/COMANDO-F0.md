# F0 · Calcular e atualizar Faceamento pelo editor

**Escopo** · UI-609C20AA0ED1 · MAP-7E2328E60391 · CAM-COMUM-diameter. Referência do portátil da main `fe9df17bdc9875d3366f924650b79fb10d4da0c5`. O [coletor](../../../../tests/parity/face-command.mjs) reproduziu **6 cálculos válidos, 3 recusas e 6 gravações em memória**. Esta prova complementa [a validação de campos](VALIDADE-F0.md). Permanece pendente comparar o comando nativo.

## Sequência observada

Mesma peça de exemplo em três contextos de Edge 159.0.4402.78, pt-BR, DPR 1. Clássico 1440 × 900 com mouse e tablet 1024 × 768 e 768 × 1024 com toque emulado. Teclado automatizado nos três. Em cada contexto, continuar na abertura, abrir Operações → Faceamento → Ferramenta e selecionar o diâmetro. Substituir o conteúdo com Ctrl+A e digitação, pressionar Tab e acionar Calcular. Tab levou a `#flutes` nos nove casos. O resultado anterior estava limpo e Calcular habilitado antes dos nove cliques.

| Etapa | Entrada e estado observado | Condição de equivalência |
|---|---|---|
| draft | `6,5` → `6.5`, sem operação na árvore | Sucesso, 73 passadas e 146 pontos. Código e exportação habilitados. |
| saved | Acionar `#save-operation` | Uma linha pronta e selecionada, ID 1, Ø6,5, sem edição pendente. Resultado idêntico ao calculado. |
| invalid | Na árvore, Editar Faceamento → Ferramenta → `1/0` | Nenhum pedido de Faceamento ao Worker. Resultado nulo, indicadores em traços, foco em `#generate`, linha `dirty`, código e exportação bloqueados. |
| edit | Corrigir para `1/4 in` → `6.35` | O HTML sinaliza `stepMismatch` e o aplicativo calcula. Linha 1 continua `dirty`, diâmetro salvo ainda 6,5 antes de calcular, código e exportação seguem bloqueados após calcular. |
| updated | Acionar `#save-operation` novamente | Atualiza a mesma linha pronta e selecionada, ID 1 e Ø6,35, sem duplicação. Resultado igual ao segundo cálculo. Edição encerrada. |

Mensagem conferida literalmente nas três recusas e confrontada com a exceção do resolvedor da main.

> Não foi possível calcular: Faceamento · Parâmetros devem ser números positivos até 1000000.

## Fronteiras do cálculo

1. O observador lê parâmetros no clique confiável sobre `#generate`, incluindo a seleção de máquina, pós, operação em edição, sequência e sinalizadores. No contexto descartável, copia as mensagens com `structuredClone`, delega a chamada original do Worker sem trocar os argumentos e copia a resposta antes do tratamento pelo aplicativo. Veja `src/app/app.js:353,747–844,1276–1305,1411–1433`.
2. Em Node v24.21.0, o teste aplica `withPreviousPlanarHeight` e `resolveNativeOperation('face', 1, …)` com canal editor, modo xyz e as condições observadas. Compara todas as 48 chaves de `request.p` com o resultado dessa resolução. Ver `src/application/operation-resolution.js:30–57`. Os valores completos estão em cada JSON de cálculo, incluindo os parâmetros condicionais.
3. Verifica máquina selecionada, contexto de usinagem e fixações vazias. Reproduz `generate` com a malha e o contexto reais (`machine`, `adaptiveCAD`, `parallelCAD`), sem repetição rotativa. A máquina **CNC XYZ + A** fornece `holderDiameter=28` e `holderLength=35` ao resultado. São as únicas diferenças entre o pedido e `result.p`. O ensaio usa ferramenta plana, área do bloco, direção X, zigue-zague, passo de 1 mm, extensão 2 mm e topo do bloco. O pedido retém `faceExtraPasses=1` com `faceMultiPass=false` e o resultado registra zero passadas extras.
4. Compara por igualdade exata os 13 campos de `reply.result` e do resultado aceito pelo editor. Confere ainda `generateFace` contra percurso e metadados, a prévia contra `preparePathPreview` e o pacote de estimativa contra `simulationTimingSummary` com pós `mach3` e perfil de máquina. Ver `src/workers/worker.js:11–25,74–80,106–108` e `src/cam/engine.js:326–338,1438–1615`. Em cada gravação compara o resultado guardado na sequência com o cálculo imediatamente anterior.

O modelo coincide exatamente com os 1.152 triângulos lidos em binary64 little-endian de cada `ref-*/demo.ofcam`. O primeiro cálculo também coincide com `before-params.json`, `before-path.json` e a máquina arquivada. Regenerar a peça com `demo()` de `src/cam/engine.js:109` no Node mudou 78 coordenadas Z das 10.368 coordenadas, com diferença máxima de 3.552713678800501e-15 mm. **Usar a malha arquivada no diferencial nativo**, sem introduzir tolerância para mascarar a diferença da geração do exemplo.

| Diâmetro | Primeiro ponto (mm) | Último ponto (mm) | Estimativa de usinagem (s) |
|---|---|---|---|
| 6,5 | `[-5.252, 0, 0]` | `[77.252, 72, 0]` | 227.86602034847934 |
| 6,35 | `[-5.177, 0, 0]` | `[77.17699999999999, 72, 0]` | 227.50102034847936 |

As durações são estimativas do aplicativo. Não houve medição de desempenho. O percurso tem uma cadeia de 146 pontos nos dois casos. Verificar todos os pontos e a ordem, mesmo quando as contagens coincidem.

## Identificação e reprodução

SHA-256 iguais nas três configurações. Para objetos, o coletor ordena as chaves e marca valores especiais antes de serializar. Para os percursos usa `JSON.stringify(paths)` na ordem original. Para a malha usa os bytes decodificados.

| Registro | SHA-256 |
|---|---|
| Portátil HTML | `39e525bd1a78416901a07609ec672aab43c4a3d38dc052c4bd66b210e4e03d49` |
| Coletor executado | `ad81a21bdfa0f5f67f25a24398533e2941ac2464c95f8c10d251d6f27fd51986` |
| Malha | `3f3ca05f75a18b743f983ad99a3c4abc49dd3e9edc2bbd26f44ae732a954e5b5` |
| Máquina | `3522e1bccafc12c631b9a05d0d477ef7d6c12d9d1ecb8f6e52ff2e511cfa4282` |
| Pedido p Ø6,5 | `f0e45945d6995435a10f77402c281c84eec1912fe149c974c327a60f29465d17` |
| Resultado Ø6,5 | `aed566919631a83059765c6640e086375c2c1500b104888896c72ff052d4678c` |
| Percurso Ø6,5 | `7748f386baa101259c97630705668802098f01db2aefb6e4ac22281605cb4cff` |
| Pedido p Ø6,35 | `5b7145429bbe2f797699286e3e4169c900c507e2ca75da74dd4112f35f6f13eb` |
| Resultado Ø6,35 | `d2302b719b43c6af05d8ea21b367ec38fa5d0a325d3c926bae506540135d07f7` |
| Percurso Ø6,35 | `d220895e92cd0ac5007fea3f6408985f4b38fc2603f8539618d5cdc4e8c55fe8` |

Para repetir na raiz da worktree, usar o portátil congelado em `portable-output/Oficina-CAM.html`, as três pastas `artifacts/131/ref-{classic,landscape,portrait}`, `NODE_PATH` absoluto apontando para `artifacts/test-tools/node_modules` com playwright-core e `CAM_BROWSER` apontando para o executável do Edge. Executar `node tests/parity/face-command.mjs repeticao01` com um rótulo novo a cada vez. O coletor verifica o hash do portátil e diferenças em src, scripts/build e manifestos em relação ao SHA de referência antes de abrir a página.

A execução registrada é exclusivamente `artifacts/131/face-command/reference/`. O relatório é `report.json`. Cada base abaixo possui PNG, árvore `.aria.txt` e dados `.json` locais. Foram conferidos os 15 hashes das imagens, a presença dos instantâneos ARIA e os dados de cada etapa. Os hashes identificam os arquivos originais, sem estabelecer tolerância de comparação visual futura. O material exploratório de outras pastas não compõe a amostra.

| Base local | SHA-256 do PNG |
|---|---|
| `classic-draft` | `6bf5cfe328ce0e090bb3bb456ac7b7c4b1fba7c1afc2eb03ea54abc88b4314d9` |
| `classic-saved` | `310c3ddcf024767a0d78d7ac6ee5f87450f0ed90cade2324f30066b2f05786f8` |
| `classic-invalid` | `eb6bf2664711498d2e2c246608a09de99cf69318359ea9731c95ace6d026ffe7` |
| `classic-edit` | `53e9fb9fe4509a29b487237ce593c1d42685e7e314c385bc3157af92e35db965` |
| `classic-updated` | `63c6133fcd250ab5a421896e428d47c034eaacaf25fc22a1288aa2836680422d` |
| `landscape-draft` | `f152ec0722238627f3109967a78dc2f411951f52d4e08ce2274638dad215d4a3` |
| `landscape-saved` | `a7d805622f2bf0aff009ecbc77760eef6ebc040ab85e4ca0692f239dc4201c7c` |
| `landscape-invalid` | `e4e8b400d900fb5bc3558c6f1e9c0d475e7a254c47cfbd432e94065ff34b2c94` |
| `landscape-edit` | `3a57553dc1585dc8e006adfa3d67fe9e7e2c67f901fec249e7c827f99c797aab` |
| `landscape-updated` | `2cba543b6bee4afc62f7e5196331e24897d2cce621ca9b7da776bf02958420d1` |
| `portrait-draft` | `a87a27eb3e6bc6fdc827985b9cd3e0ebeff6f811e1b28f12400347d912d78ac4` |
| `portrait-saved` | `11ba8d655731e18643ee5efa945bddeaec4b7987066215bdfa4509dba6f56d46` |
| `portrait-invalid` | `ecf9f2233a85f28d4ea92a5d65f0eddc80778b3fb1438c62d9051613e8d53ac6` |
| `portrait-edit` | `980f93b782eab4b639b5e446921f4dc7e8e04832195da9c53e261d8c1c2bdc58` |
| `portrait-updated` | `000c9a97e0142162b8c56cd727347825237ab15877533ed9f29fe2c731517645` |

## Limites

Contextos temporários sem perfil de usuário, página local offline, service workers bloqueados e downloads desabilitados. Nenhuma tentativa HTTP(S) registrada pelo interceptador das páginas, nenhum erro de página, diálogo ou download inesperado. O instrumento existe só no ambiente de teste. A prova confronta a execução do portátil com os mesmos módulos JS da referência. Não certifica a correção física da usinagem nem a paridade Rust.

A gravação observada adiciona ou atualiza a operação em memória. Permanecem fora deste recorte salvar e reabrir o arquivo do projeto, reproduzir a simulação, gerar ou exportar NC, verificar segurança na máquina, testar outras ferramentas, áreas, fixações, cancelamento, concorrência, dispositivos físicos, teclado virtual, caneta e WebViews de produção. O aceite visual e funcional da candidata continua pendente.
