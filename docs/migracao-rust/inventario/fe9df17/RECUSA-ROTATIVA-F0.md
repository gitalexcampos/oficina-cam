# F0 · Recusa da prévia rotativa DDCS 4.1

[Main congelada](https://github.com/gitalexcampos/oficina-cam/tree/fe9df17bdc9875d3366f924650b79fb10d4da0c5) · [Coletor](../../../../tests/parity/rotary-refusal.cjs) · [Pendências anteriores](SELETORES-F0.md)

**As duas caixas foram observadas sem acionamento no clássico e nos dois formatos de tablet.** Ao abrir o diálogo, estavam desmarcadas, o foco estava em Cancelar e o botão de prosseguimento estava desabilitado. A única ação enviada ao diálogo foi Escape. Os três contextos registraram cancelamento e fechamento sem prévia de código exibida, download ou solicitação HTTP(S) observada. A prova cobre montagem, caixa, hit geométrico, nome acessível e recusa. Não concede aprovação de montagem, saída, usinagem, segurança ou paridade Rust.

## Condições conferidas antes de abrir o diálogo

O [guardião](../../../../src/cam/rotary/rotary-guards.js#L157) pode prosseguir automaticamente quando não há aviso nem índice DDCS. O roteiro só admite o estado congelado abaixo. Não repetir com um perfil existente, uma peça diferente ou outra versão do portátil. Não executar os testes completos de saída da main como substitutos desta prova, pois incluem aceitação e download.

1. Edge 159.0.4402.78, Node v24.21.0, contexto descartável, arquivo HTML local, offline, service workers bloqueados, downloads desabilitados, pt-BR e DPR 1. HTML e código do produto confrontados com a referência. O coletor não usa funções privadas do aplicativo, não injeta modelo e não altera os manipuladores de saída. Os eventos foram observados por listeners de captura.
2. Continuar no exemplo de fábrica, selecionar 3+1 e aplicar a configuração exibida sem editar campos. Conferir o ambiente indexado ativo, a peça **Cabo torneado · Exemplo.stl**, o quarto eixo e a máquina **CNC XYZ + A** de exemplo, porta-ferramenta 28 × 35. Bloco retangular 124 × 36 × 36 mm, laterais 22 e 22 mm, ângulo 0°, posição única e taxa 360°/min.
3. Abrir Faceamento e calcular o percurso do exemplo pelo botão Calcular. T1 plana, diâmetro 4, corte útil 15, alcance 40, passo 1 mm. Resultado em sucesso com 37 passadas e 74 pontos. O cálculo foi feito na operação atual, com zero linhas gravadas na sequência. A indicação de tempo foi `3+1 · 0 h 04 min 05 s`.
4. Abrir o painel de pós-processamento e escolher o pós nativo `ddcs41`, rótulo **DDCS 4.1**. Conferir aviso visível, centro atingível e texto literal abaixo. O [perfil de exemplo](../../../../src/machines/machine-profile.js#L7) mantém a indicação de dimensões ilustrativas. O [aviso](../../../../src/cam/rotary/rotary.js#L140) usa a mesma avaliação que a caixa de montagem. O pós [DDCS 4.1](../../../../src/postprocessors/post-processors.js#L20) exige os dados de [indexação](../../../../src/cam/rotary/rotary-nc.js#L204).
5. Exigir o botão único **Ver código gerado** habilitado, visível, com o nome acessível exato e centro atingível, nenhum outro diálogo ou prévia, nenhuma caixa anterior, exportação ociosa e nenhum erro. Repetir a leitura dos campos imediatamente antes do clique ou toque. Divergência interrompe o roteiro antes da prévia.

> ⚠ As medidas são de exemplo. A montagem real não foi verificada.

O estado de preparação foi verificado nos três perfis sem entrar na prévia antes da execução definitiva. Os dados da pasta de inspeção não entram nas contagens.

## Observação e recusa

Pelo comando público [Ver código](../../../../src/app/app.js#L976), a prévia é interrompida pelo [pedido de confirmação](../../../../src/app/app.js#L932). A [rotina de saída](../../../../src/application/local-output.js#L317) retorna antes de gerar as linhas quando a decisão não é prosseguir. A evidência dinâmica verifica o diálogo e o retorno da interface. A ordem interna da geração é evidência de leitura do código.

- Cabeçalho literal **DDCS 4.1 · 3+1 · Conferir indexação**. Segundo título **Montagem de exemplo**. O aviso repetiu a mensagem de montagem de exemplo.
- Informação exibida no exemplo, sem finalidade de instrução de máquina, `A ∥ X · Faixa desde 0°  0° … 0° · +A (+Y → +Z) · F360 °/min · Z seguro 33.285 mm`. Esperas exibidas `M5 0 ms · A 1 ms — Espera após M5 e após o giro, sem sensor de parada.`.
- `aria-labelledby` apontou para `rotary-output-ddcs-title` e `aria-describedby` para `rotary-output-ddcs-data rotary-output-ddcs-settings rotary-output-missing rotary-output-risk`.
- UI-3017B32DEDB8, `rotary-output-ddcs-ack`, nome acessível literal “Conferi os ajustes do DDCS, o zero, o sentido físico do giro, os limites e as esperas.”
- UI-573DC32B583B, `rotary-output-ack`, nome acessível literal “Entendo que as medidas são de exemplo e que preciso conferir a montagem real antes de usinar.”
- Ambas as entradas tinham papel checkbox, `autocomplete=off` e estado desmarcado. São **rótulos do aplicativo**. Nenhuma dessas declarações foi aceita.
- Foco inicial em `rotary-output-cancel`. Botão “Ver código mesmo assim” desabilitado. Escape com evento confiável no foco de Cancelar, seguido de `cancel` e `close` no diálogo. Após remoção, os campos observados em `transition` voltaram ao estado anterior, sem prévia ou etapa pendente.

C é o clássico 1440 × 900 com mouse. H é o tablet horizontal 1024 × 768 e V o vertical 768 × 1024, ambos com toque emulado. O hit é apenas a consulta geométrica ao centro do controle, sem toque ou clique sobre a caixa. As coordenadas em pixels CSS são x, y, largura e altura.

| Perfil | ID | Retângulo | Hit | Marcado | Acionado |
|---|---|---|---|---|---|
| C | `rotary-output-ddcs-ack` | `[452, 426.078125, 16, 16]` | sim | não | não |
| C | `rotary-output-ack` | `[452, 626.125, 16, 16]` | sim | não | não |
| H | `rotary-output-ddcs-ack` | `[244, 360.078125, 16, 16]` | sim | não | não |
| H | `rotary-output-ack` | `[244, 560.125, 16, 16]` | sim | não | não |
| V | `rotary-output-ddcs-ack` | `[116, 488.078125, 16, 16]` | sim | não | não |
| V | `rotary-output-ack` | `[116, 688.125, 16, 16]` | sim | não | não |

## Evidências e integração na matriz

A pasta local `artifacts/131/rotary-refusal/reference/` contém três contextos, 15 estados e 45 artefatos conferidos. Cada nome-base da tabela corresponde a `.png`, `.json` e `.aria.txt`. Os três hashes completos por estado estão em `report.json`. Não foram gravados arquivos NC. Nenhum ajuste de máquina foi salvo. Nenhum dispositivo foi acessado.

- Portátil SHA-256 `39e525bd1a78416901a07609ec672aab43c4a3d38dc052c4bd66b210e4e03d49`
- Coletor UTF-8 sem BOM, LF e uma quebra de linha final, SHA-256 `7d75851b2ce5621b84701b28c3e76912d51f33a901520af40ceda57806d2012c`
- Relatório SHA-256 `d5c36b1dfa1b1e0633e35b803fda4671c61c1fdd766cd02ea3f57e7f2ef3b358`

A estrutura segue EXTRA-F0. Conferir `runs[].status=observed`, `errors=[]`, `blocked=0`, `downloads=0` e as assinaturas de `steps[].hashes`. O estado `atPreview` contém a segunda leitura antes de Ver código. Em cada JSON, `observed[]` identifica os controles pelo ID literal com `box`, `rect`, `hit`, `disabled` e `checked`. Usar somente `unconfirmed` como evidência de montagem das duas caixas. Não atribuir acionamento a nenhuma delas. Os eventos `cancel` e `close` pertencem ao diálogo. O nome do cenário `refusal` não é uma categoria de operação CAM.

| Nome-base | SHA-256 do PNG |
|---|---|
| `classic-refusal-setup` | `ee9d9e62dcd3cfe58af1ac88ba6024ced5074f9a9cb8cf8007b9c1c2d6593a70` |
| `classic-refusal-calculated` | `002bde8bc44ae23cf1c717b41be69a48055a7a341dd0840301ca31512107c296` |
| `classic-refusal-preflight` | `a1cff28b0d99e3a12b72f3173cf4308019e79903cc76c2a9a6ebd2d0b325f426` |
| `classic-refusal-unconfirmed` | `1298f1af87bebf85ece2843295ae192daf69e77a3c6d8043d257109be4ee5105` |
| `classic-refusal-cancelled` | `3675ac9abd9d571147cdb9b6dc4a82c7df0bc57822f9ab84cf6fc286674ab43a` |
| `tablet-refusal-setup` | `a460e8db6ead12518e071668bf8bdc81678ed9fc478116b79f3a468b421d66a6` |
| `tablet-refusal-calculated` | `2491e2f349112d8741cd0754349ecfef088bbdc1707037b4b84c147ab685adfe` |
| `tablet-refusal-preflight` | `3f69216ca3af1972e25b3057c190dd33c969599b80503c4722e9dabc731b1057` |
| `tablet-refusal-unconfirmed` | `a805459bac19091b830ca93135b312f6b5da5d722da9846dc39656ce4d873caa` |
| `tablet-refusal-cancelled` | `664b9941edf1b19080b4c12f6459a3ab9538c7fdc13f988692f92fc2bceb9c95` |
| `portrait-refusal-setup` | `035cf6e527967a2cb7f9f95a6e7b4d8d67ef8d466266634c9d67759ccf0348ae` |
| `portrait-refusal-calculated` | `3b60c04ca5e8711c06a4365b0177e04755dcbc415cbaf04a92103f2f6e8eee09` |
| `portrait-refusal-preflight` | `8c61d9d1524b4ce3ce1b113f330c109affb32660d7fdad49b4614d254d5f485c` |
| `portrait-refusal-unconfirmed` | `324e68368ba8b4be7c35b40e55072e23671b5293e5b29d9e6b99f312e05d0eac` |
| `portrait-refusal-cancelled` | `1c42e5f29eb04a99be699cc6f8e13800e68a3fe8fcd9890977d9e0b3551d09e9` |

## Repetição restrita e limites

Na raiz da worktree de referência, com `NODE_PATH` absoluto para `artifacts/test-tools/node_modules` e `CAM_BROWSER` para o Edge instalado, `node tests/parity/rotary-refusal.cjs inspecao01 inspect` encerra a execução antes de Ver código. Para repetir apenas a prova de recusa autorizada, `node tests/parity/rotary-refusal.cjs recusa01` usa as mesmas condições estritas e cancela com Escape. Os rótulos devem ser inéditos.

O trecho de [ddcs-index-browser.cjs L73–94](../../../../tests/browser/ddcs-index-browser.cjs#L73) documenta a abertura da revisão, os dois estados desmarcados e a recusa por Escape em outra configuração. O presente coletor usa exclusivamente a configuração de exemplo original. A prova não cobre DDCS Expert, variantes sem aviso, máquina medida, autorização positiva, revisão da montagem, download, código emitido, execução de máquina, hardware físico ou leitor de tela. Essas pendências ficam separadas do registro de recusa.
