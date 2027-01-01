# REG-ZERO-36 · Mudança de qualidade com a máquina ligada

Código testado `65f5f54c62a877667ec85287b437b5a9c76e2b79`. Referência remota novamente conferida em `fe9df17bdc9875d3366f924650b79fb10d4da0c5`. Continuação de [35](MAQUINA-ILUSTRATIVA-RUST.md) e [31](RESULTADO-FINAL-PAUSA-RUST.md) em F0, sem aceite global.

## Fluxo observado

- [x] Paralelo 3D, G54, fresa esférica, bloco inteiro. Partir da primeira pausa, mostrar máquina, rolar quando necessário, Inspecionar acabamento, Shift+Tab até Qualidade, ArrowUp para Detalhada, Ver resultado final, voltar ao topo e desligar a máquina por clique/toque. A fita só fornece eventos. Os testes de altura, imagem e parâmetros do passe leem arquivos independentes.
- [x] Em `timeline/assembly.rs` e `timeline/machine.rs` a troca de simulação do mesmo resultado reutiliza a orientação salva e reinicia o enquadramento da máquina. Em `inspection.rs` a retirada do passe é explícita até quando a camada já não o contém. A prova observa o estado real das guias e os valores dos parâmetros usados pelo desenho em `render/machine.rs`.
- [x] Pausa de acabamento em 7,4767566064376565 s, grade 576 × 576. Retorno à grade 288 × 288 no mesmo instante com proximidade âmbar. O pedido de resultado final para em 7,489671661338473 s com alerta vermelho e revisão de estoque 4. Nunca houve acionamento de Continuar simulação nem reconhecimento implícito. Conferidos foco, rolagem, câmera, revisão de projeto, alertas, limites, malha, caminhos e todas as alturas. O fluxo é ilustrativo e não substitui o teste de colisão estrutural.
- [x] 9 estados clássicos, 11 paisagem e 9 retrato em DX12, repetidos em Edge WASM WebGPU nos dois primeiros e WebGL2 sem WebGPU no último. 58 comparações sem diferença nos 214 valores e 15 textos por estado. 44 estados com máquina × 8 chamadas, incluindo intervalo vazio, × 34 valores por chamada (início, quantidade, matriz, cor, opacidade e 3 linhas de projeção). As chamadas do navegador de referência foram observadas no contexto de testes. O Rust registra os parâmetros enviados ao passe, sem leitura de volta da memória da GPU. O JSON não preserva −0. Para a matriz, o comparador recompõe os termos com a função original, confere os números contra os uniforms e valida os termos nulos da projeção centrada neste caso específico.
- [x] Regressão de [35](MAQUINA-ILUSTRATIVA-RUST.md) na alternância estoque/STL/estoque, 8 estados em paisagem DX12 e 7 no clássico WebGPU. Inspeção de pares reais na proximidade em paisagem e no recontato em retrato. Texto e bordas variam. O X do inspetor ainda não integra esta entrega.
- [ ] Sem validação de máquina física, iPad ou Android físicos, multieixo, troca de câmera manual durante o recálculo, outras montagens, arco ou exportação NC. A câmera anterior à abertura do inspetor e a volta ao editor exigem ensaio próprio.

## Repetição e evidências

1. Usar diretórios novos e a preparação de 35. Rodar `node tests/parity/region-machine-finish-check.cjs --prepare` com a coleta selada de `region-machine-finish.cjs`. Os comandos de build e alvos constam em [35](MAQUINA-ILUSTRATIVA-RUST.md). Nesta execução, as fitas foram extraídas do relatório em paralelo à elaboração do verificador, que reconstruiu e comparou cada fita antes do aceite.
2. Usar `OFICINA_LIVE_PICKER=machine-finish`, um `OFICINA_ONLY` por modo e `OFICINA_LIVE_BACKEND=web|absent` no navegador. Verificar com `node tests/parity/region-machine-finish-check.cjs --measure` e `--web-samples` em WASM. Reusar o mesmo executável para a regressão de 35 selecionando `machine`.
3. Em divergência isolar o primeiro estado divergente e bloquear o recorte correspondente. Usar a medição anterior de `e82a690` como controle. Não substituir expectativas por dados da candidata.

| Artefato em artifacts/131 | SHA-256 |
|---|---|
| region-machine-finish/reference/report.json | `ad12b8e37c529484d720921901ca8c25e1e3694f1d5c349f6dfb84c263e4b7d5` |
| region-live/run-92/classic-machine-finish.native.json | `08ff45ca4fd78b351e9efabfdb7d377f76bd6e485ed51c979a1d7a6762be414b` |
| region-live/run-92/landscape-machine-finish.native.json | `b6fa2fb7fb240bbba2ccc5f744fc926bb1f3423e73cbe487daa60dee8a6b35ac` |
| region-live/run-92/portrait-machine-finish.native.json | `cb566bcb37b8f711855521027332943c8701fca07c38dd76273d3727161a4ff1` |
| region-live/run-93/classic-machine-finish.web.json | `590720570173259c5072fb388b61e2dd982a4294cda4aa516fb1370b96e2cfcf` |
| region-live/run-93/landscape-machine-finish.web.json | `497ec9e9537e214ea203651489934760c6a4bd0d48b461ebdb89325c8e4f9934` |
| region-live/run-93/portrait-machine-finish.absent.json | `16f4fdd259f83baa73f48798b91a8dd9d3862a884a771321231337d1ee6d3e2a` |
| region-live/run-93/detail_web_bg.wasm | `6020b06293a23984629559e85cbd028c17b673736ca71c86e958e17f12326d1d` |

31/12 UTC−3. Cargo 7,06 s DX12 e 3,55 s WASM em paralelo. Replays do novo fluxo das 23h14min05 às 23h15min35, ~90 s de janela incluindo preparação e intervalos entre perfis. As leituras e verificações em paralelo não são somadas como tempo adicional. Regressões e revisão visual posteriores. Próximo fluxo independente, sair da simulação, restaurar a câmera e voltar a interagir com o resultado no editor.
