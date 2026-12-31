# #131 · Setas do campo numérico após Tab

**Etapas F0 e F3, aceite parcial.** Base fe9df17bdc9875d3366f924650b79fb10d4da0c5, Faceamento no exemplo XYZ, sistema métrico, pt-BR, zoom e DPR 1. [Clássico 1440 × 900](evidencia/Oficina-CAM-131-Setas-classic.png), [tablet paisagem 1024 × 768](evidencia/Oficina-CAM-131-Setas-landscape.png) e [tablet retrato 768 × 1024](evidencia/Oficina-CAM-131-Setas-portrait.png). Pares sem redimensionamento com portátil da main à esquerda. À direita estão egui Windows fora de tela, egui/WASM WebGPU e egui/WASM WebGL2, respectivamente. Tablets emulados no Edge 159.0.4402.78. Não são capturas do manual.

## Acompanhamento

| ID | Ação observada | Valor e estado na referência | Comparação dirigida |
|---|---|---|---|
| D4-S0 | Abrir Ferramenta | Ø4, revisão 0, Adicionar desabilitado | Campos presentes. Falta a aba inicialmente focada no egui |
| D4-S1 | Tocar ou clicar em Diâmetro, pressionar Tab | Foco em Número de cortes, setas em ambos os campos | Conferidos foco, duas regiões e ausência de alteração |
| D4-S2 | Acionar centro da metade superior no diâmetro | 4,1 mm, revisão 1, projeto alterado, Adicionar habilitado | Foco volta ao diâmetro. Sem percurso ou inclusão |
| D4-S3 | Acionar centro da metade inferior | 4 mm, revisão 2, projeto limpo, Adicionar desabilitado | Foco permanece no diâmetro |
| D4-S4 | Clicar ou tocar em Número de cortes | 2 selecionado na referência, revisão 2 | Conferidos foco e manutenção dos valores. Só o segundo campo exibe setas |

As transições do estado de rascunho complementam [RETORNO-DIAMETRO](RETORNO-DIAMETRO.md). O ID **ARQ-3257A30D8967** de TESTES-F0 corresponde ao original operation-editing.test.mjs. O roteiro de ponteiro é evidência adicional. Não encerrar o ID inteiro, seus grupos ou os testes de classificação de unidades ARQ-8A3E00B029EE com este lote.

## Regressão do porte e correção

A candidata anterior perdia o indicador no tablet ao terminar o toque. A primeira tentativa de correção em arrow-check perdeu ainda o clique sobre a seta do clássico, com valor 4 e sem foco após a ação superior. A referência registrou 4,1 e foco em diameter. A montagem condicionava as setas ao hover do próprio editor, que deixa de receber hover quando a seta é o alvo.

[spinner.rs](../../../../native/ui/src/spinner.rs) preserva a indicação do último toque curto através do Tab e usa as medidas da referência, 15 × 16 px no clássico e 15 × 20 px no tablet. [tool_row.rs](../../../../native/ui/src/tool_row.rs) mantém a área da seta durante o deslocamento do ponteiro. A indicação não cria outro ponto de Tab. A mudança não altera a main, os limites CAM ou a política de armazenamento.

## Como verificar

1. Em área inédita executar `node tests/parity/numeric-arrows.cjs` com o portátil e ferramentas da [prova anterior](RETORNO-DIAMETRO.md). Três perfis, 15 estados de origem, eventos confiáveis da página, pontos de clique, foco, retângulos, revisão e capturas. Manifesto de numeric-arrows/reference com SHA-256 `1ad5c96e6ae26cdd9a1f2cc1be0f1b1ab7753c865789858702b8dbf3a54d88b4`.
2. Usar as entradas de typed-check, compilar somente command_web com inspector-save e gerar o par wasm-bindgen 0.2.131 em artifacts/131/arrow-touch. Executar `node tests/parity/arrows-web.cjs`. Seis casos, cinco estados cada. BrowserWebGpu e Gl sem navigator.gpu, clique no clássico e toque nos dois tablets. Relatório `bc26fb19ecebad2069d48ba0ae34543506c8ca0523ccf595eebc5d0f426e9f2c`.
3. Com OFICINA_UI_EVIDENCE apontando para artifacts/131 e OFICINA_OVERLAYS=1, executar `cargo test --offline --locked --manifest-path native/ui/Cargo.toml --features inspector-save --test arrows`. Quatro testes passaram, dos quais um reproduz o roteiro em três tamanhos com ponteiro no Windows. Rodar também `cargo test --offline --locked --manifest-path native/ui/Cargo.toml --test tool` sem a variável de evidências. edit_and_tab passou com teclado, expressão e recusa.
4. Executar `node tests/parity/arrow-check.cjs --measure` e `node tests/parity/arrows-pairs.cjs`. Relatório visual `0643168ff05192b60ee08159c4f027549b6ef3546fc7fe8be53033303599acdf`. O comparador também exige igualdade integral sem --measure em pasta nova. Das 90 regiões, 45 continham o fundo das setas e 45 estavam sem ele. Presença e limites externos coincidiram em 90/90. Os 90 campos completos e os 45 quadros completos divergem. No estado após Tab o retângulo do diâmetro ainda difere em 118 a 137 pixels e o de cortes em 211 a 283.

**Pendências** · As regiões das setas não medem a igualdade dos triângulos internos. Comparar antisserrilhamento, fonte, seleção, cursor, foco inicial, acessibilidade e demais escalas. Testar arrasto para fora, cancelamento, pressão longa, multitoque, caneta e aparelhos físicos. O ensaio não produz G-code nem autoriza máquina. Reverter somente o incremento do campo compartilhado na experimental em caso de regressão. Preservar imagens, falha e nova prova.
