# F3 · Anel de foco do Bloco nos tablets

Correção de regressão do porte, limitada a [dimensions.rs](../../../../native/ui/src/workspace/dimensions.rs#L91). [A referência](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/workspace.css#L12) usa contorno de 2 px afastado 1 px. O traço centralizado do egui estava a 5 px do botão. A distância correta até a linha central é 2 px e o raio nessa linha é 8 px, a partir do raio de 6 px. Nenhuma mudança em hover, eventos, fontes, gesto, tempos ou lógica de expansão. Mesmo componente em Windows e web.

## Resultado

Os IDs e os estados continuam em [DIMENSOES-RUST](DIMENSOES-RUST.md) e [TESTES-ENTRADA](TESTES-ENTRADA.md). Usamos as mesmas 14 imagens de [DIMENSOES-F0](DIMENSOES-F0.md), a mesma sequência e três alvos. A comparação integral com a main permanece obrigatória. Para diagnosticar o anel, [focus-ring.cjs](../../../../tests/parity/focus-ring.cjs) também compara o botão ampliado 6 px por lado, área 56 × 56 que inclui a posição antiga e a nova. Não é máscara nem tolerância.

| Hospedeiro | Espaço e Enter, paisagem 1024 × 768 | Espaço e Enter, retrato 768 × 1024 |
|---|---:|---:|
| Windows egui_kittest, fora de tela | 1099 → 355 | 1124 → 416 |
| WASM com WebGPU | 1105 → 361 | 1128 → 420 |
| WASM sem navigator.gpu, via WebGL2 | 1105 → 361 | 1128 → 420 |

Houve redução de divergências em 12 estados. Nenhum pixel mudou fora desse retângulo entre as duas candidatas. Nos outros 30 estados os PNG permaneceram idênticos por hash. O caso de toque transitório continua aberto. **42/42 quadros da candidata ainda divergem da main**, incluindo os 12 com foco. Os ensaios direcionados de estado passaram, 14 no Windows e 28 na web. Não há aceite de aparência ou de dispositivos físicos.

## Reproduzir sem substituir anexos

1. Preservar o lote original de DIMENSOES-RUST. A partir da raiz usar um diretório novo como `artifacts/131/focus-ring`. Abaixo dele criar `artifacts/131` e nele `size-egui` vazio. Copiar mantendo os nomes relativos apenas `typed-check/report.json`, os .request e .view de classic, landscape e portrait, os três `project-oracle/sample/*-before.ofcam` desses perfis e `size-xyz/reference` com manifesto e PNG congelados. O coletor valida os hashes.
2. Seguir os passos 2 a 4 de DIMENSOES-RUST, com scripts JS originais por caminho absoluto, diretório corrente do Node na pasta nova e OFICINA_UI_EVIDENCE apontando ao novo subdiretório artifacts/131. Executar Cargo na raiz, features inspector-save e --offline --locked. Direcionar wasm-bindgen 0.2.131 ao novo size-egui. Validar os quadros integrais com size-check.cjs --measure. O relatório de diferenças é deliberadamente reprovador no modo de aceite.
3. Da raiz, `node tests/parity/focus-ring.cjs` com as mesmas dependências. Não executar sobre evidências anteriores. O diagnóstico compara os dois relatórios, imagens e hashes por estágio, detecta qualquer diferença externa e grava os pares sem redução, à esquerda a referência. No lote atual, SHA-256 do novo size-visual.json b6527d2c5837cfcac7ee556d42681bfe2f130db99b7aa35e848cb9de38d6186f, outline.json e6c2ca803fbf4570db6611f788a1992ddbf8eb7c95e324c3cfb1b065b78966f1. Provas no diretório local focus-ring. Em nova divergência externa, isolar a alteração e revalidar. Não mudar a referência.
