# REG-ZERO-42 · Preferências e entradas sem percurso

Referência `fe9df17bdc9875d3366f924650b79fb10d4da0c5`. Código do lote `b3d249e98d255976b80d99a843b1616ec9d97188`. F0 em curso. A validação está limitada à montagem XYZ de [41](SIMULACAO-VAZIA-RUST.md) e à interface pt-BR observada, sem hardware de tablet.

- [x] Preservar a pausa por haste até fechar, aplicar o novo G54 e reabrir sem resultado. Recusar reprodução, reinício, progresso, visualização, máquina e inspeção. Nos três layouts da referência houve 18 tentativas sobre alvos desabilitados, com eventos reais. Sem reativar percurso, simulação, estoque ou saída de máquina.
- [x] Reposicionar, Shift+Tab, velocidade 1× → 10×, Mostrar percursos, Tab, Madeira · Nogueira, Tab, Acabamento · mais detalhe. Conferir anel, alvo e perda de foco. Revisões 6 → 7 → 8 → 10 → 11. A troca de material dispara input e change. Versão de cálculo 8. Fechar, reabrir e Escape. Conservar velocidade, material e qualidade. Limpar a marca de percursos ao sair.
- [x] Tablet, recolher e restaurar. Preservar preferências e tamanho interno de rolagem. As caixas e comandos de 114/115 coincidiam, mas a aba de restauração e Projeto ficavam sob a cena. Desenhar após a prévia. Para a decisão usar 114/115 apenas no clássico, cujo caminho e ordem de desenho não dependem das abas. Tabletes reexecutados em 116/117. Revisão dos pares quality-next no clássico, speed-focus em paisagem e folded em retrato. Próprios do Rust, tipografia e traços. A faixa incompleta permanece pendente.
- [x] 114 estados, (17 + 20 + 20) × 2, cada um com 172 campos e cinco textos. Mesmos recortes e tolerâncias tipográficas de 41. 77 imagens da referência com os prefixos. Regressão da fita de 41 em clássico DX12 e retrato WebGL2 (16 estados em 114/115), mais 30 da Legenda em paisagem DX12 e retrato WebGL2 após a correção (116/117). Sem repetir a bateria global.
- [ ] Faltam demais estados, entradas em dispositivos reais, PWA, outros idiomas na tela e habilitação do recálculo. Retorno ao recorte 41 se houver divergência. Não recuperar um movimento descartado.

## Repetição e provas locais

Seguir [41](SIMULACAO-VAZIA-RUST.md) em diretório novo. Coletor `node tests/parity/region-editor-empty-input.cjs` somente para nova referência isolada. Após a preparação de 41, definir `OFICINA_LIVE_PICKER=editor-empty-input`, rodar `node tests/parity/region-editor-empty-input-check.cjs --prepare`. Mesmas entradas do executável live_assembly e de region-live-web.cjs. Verificador deste lote com `--probe` e `--measure`, mais `--web-samples` no Edge. DX12 nas três dimensões, WebGPU em clássico e paisagem e WebGL2 sem adaptador WebGPU em retrato.

| Artefato relativo a artifacts/131 | SHA-256 |
|---|---|
| region-editor-empty-input/reference/report.json | `bfd728ca8f3b7292f2ad2647fad50b00549985e26bfbee5891ca2dabe06c0dab` |
| region-live/run-114/classic-editor-empty-input.native.json | `9fa74d7436a0f14bf85dd143e37e2727317d537d74eb7403f3c2300b45577fa5` |
| region-live/run-115/classic-editor-empty-input.web.json | `e881a0b8a34417e1a45133a18427b1044bb1b52f4eac2ca66ff95732e9c8bc28` |
| region-live/run-116/landscape-editor-empty-input.native.json | `a972f729a9ee28061e6e78faf45191b6fad9d0efab3630996b256a2e693ae1cb` |
| region-live/run-116/portrait-editor-empty-input.native.json | `82ce22577292c3ed961e57aa37a86842e35d3842af9ade62bec07ce59e75341e` |
| region-live/run-117/landscape-editor-empty-input.web.json | `3e20e21d0b0aaed5068489e3d1712eac2d7440a042572c40f50589d8e5d2bc27` |
| region-live/run-117/portrait-editor-empty-input.absent.json | `152c160ed4eff5b1317db6a2847a02b957c9644659be506098103b8a520db099` |
| region-live/run-115/detail_web_bg.wasm | `7f0eecabf7690be2efd63c5aa856247a31fd21d90e44f2cadab2f1a083259cbc` |
| region-live/run-117/detail_web_bg.wasm | `362d1acd4ccc22e2be63e6c0fd7c280dda15ab3b6da2a121befc2124f1726685` |

01/01 UTC−3. Builds 4,54 e 6,54 s concorrentes. Replays iniciais de 00h16min53 a 00h17min38. Correção das abas, builds de 4,69 e 2,27 s concorrentes, replays tablet de 00h19min05 a 00h19min35. A inspeção e os testes de regressão se sobrepõem parcialmente ao registro de imagens. Esses intervalos não dão percentuais exclusivos do tempo do operador.

## Recálculo posterior ao G54 · apenas referência

Coletor isolado `tests/parity/region-editor-recalculate.cjs`, commit `abe85aa5d04984a0316e8650a14f530eaf1001f5`. Abrir o Paralelo 3D após empty-close e clicar em Calcular percurso. Conferidos três layouts, nove capturas e respectivos arquivos de percursos, metadados e movimentos. Relatório `artifacts/131/region-editor-recalculate/reference/report.json` SHA-256 `799fdb353cab5564497520b541b027d684434e324ab6a1b3bb10ba1c51dc13b6`.

- [x] Nas três execuções, 68 linhas, 10.470 vértices, 540 arcos certificados, 33 ligações diretas e 8.892 movimentos. SHA-256 dos percursos `22a8b40b1157844820d393e7f4185cfd3fba4200513c02bd6ac62271c4ed4279`, metadados `2f2a66565c7d0b214c128f24def793c1e657c43f3f2b4d42ef4784e516519eab`, movimentos `e7bd4892846aba2a65049797048c4400e0729278544262d5cad4608c27f04d44`.
- [x] Com a posição G54 [36,36,−14.53082010059234], o topo efetivo no modelo passa a −0,0008201005923407223 mm, assumesClearedAbove fica ativo e há stockEnvelope. Revisão 7, versão 9, nenhuma inclusão. Nova simulação parada em t=0, duração 288,0655967682171 s. A anterior fica intacta. As medidas clique até o status incluem a interface, não isolam o custo do cálculo.
- [ ] Não transladar o resultado antigo (10.474 vértices e 553 arcos). Exigir cálculo real pelos parâmetros da montagem, validação de origem, limites, envelope, varredura, refinamento, ligações, arcos, movimentos, recusa de resposta antiga e verificações de estoque, segurança e NC correspondentes antes de habilitar essa entrada. O próximo fluxo independente é a reabertura do Faceamento por P07/P22.
