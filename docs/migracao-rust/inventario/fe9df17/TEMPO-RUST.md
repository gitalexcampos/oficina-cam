# F3 · Tempo de Faceamento e barra de status compartilhada

Base [fe9df17bdc9875d3366f924650b79fb10d4da0c5](https://github.com/gitalexcampos/oficina-cam/tree/fe9df17bdc9875d3366f924650b79fb10d4da0c5), perfil de máquina do exemplo da [inclusão](ADICIONAR-RUST.md). [Mapa de módulos](ENGENHARIA.md). A opção de bancada preserva a suíte e o comportamento atuais. Não há liberação de trajetória, simulação ou pós-processamento nativo.

## Medição do tempo de usinagem estimado

Tempo do programa segundo o modelo da main. Não mede a duração de execução do software nem promete o tempo físico no controlador. Não se aplica a outros programas. Uma operação de Faceamento contínuo XYZ, origem G54 sem rotação e perfil da amostra. Uma pausa de spindle de três segundos, mergulho, cortes axiais e retração, sem troca inicial. A estimativa consome os 147 movimentos arredondados antes do recorte e amostragem de tela. O teste impede usar os 293 segmentos da tela como entrada. O adaptador reutiliza o planejador de aceleração e antecipação de junções de cam-core. O estado desse planejador é local à thread. A chamada é síncrona, sem intercalar programas. Só os quatro símbolos Rust de inicialização, entrada, planejamento e execução são reexportados sob a opção rust-timing. Nenhuma função original foi editada.

| Diâmetro | Tempo do Worker e do adaptador em s | Início mm | Fim mm | Texto após arredondamento |
|---|---|---|---|---|
| 6,5 | 227.86602034847934 | −5,252 / 0 / 10 | 77,252 / 72 / 10 | 0 h 03 min 48 s |
| 6,35 | 227.50102034847936 | −5,177 / 0 / 10 | 77,177 / 72 / 10 | 0 h 03 min 48 s |

Os valores da tabela vieram de worker.reply.estimate dos seis lotes de Faceamento. Os segundos foram conferidos por bits nos dois diâmetros e nos três formatos no Windows. O teste do projeto lê os campos da máquina do documento. No primeiro ensaio, comparar o tipo de Number de serde_json distinguiu o inteiro 0 de 0.0. A leitura de start e end agora confere os bits de f64 de cada coordenada dos dois lados. As comparações dos arquivos serializados continuam byte a byte. Nenhuma alteração na referência.

## Aceites delimitados e lacunas

- [x] TST-6CA9406393F7, TST-DFF74BB5550E e TST-DF74ED48ED85 do [índice congelado](TESTES-F0.csv). Três testes de cam-core/src/timing.rs reutilizados sem alteração. Todos passaram. O aviso de compilação herdado está em [B12](BACKLOG.md).
- [x] ARQ-F7C74202DA54. Script original de paridade do núcleo de tempo passou. Três testes dirigidos novos em [facing_time.rs](../../../../native/tests/facing_time.rs) passaram no Windows. Cobrem perfil de parada, limites, recusas, ausência de reaproveitamento após falha e seis registros originais. [add_operation.rs](../../../../native/project/tests/add_operation.rs) passou nos três testes, inclusive extremos e tempo na opção timing.
- [x] ARQ-7DBFED4DA413. Script original time-estimate.test.mjs passou. [operation_status.rs](../../../../native/ui/src/operation_status.rs) preserva os cinco casos de formato de horas. Na interface a estimativa de operação atual passa a total ao adicionar uma operação calculada. Sem cálculo mostra a pendência existente, sem valor de duração. A recusa mantém a mensagem e o total oculto.
- [x] Prova adicional [status-check.cjs](../../../../tests/parity/status-check.cjs). O comparador usa o renderMachiningEstimate da main e o resultado da aplicação original. Nove interações Windows por egui_kittest e wgpu fora da tela, nove Edge WebGPU e nove Edge WebGL2 com API WebGPU ausente. Nos três tamanhos, Ø6,5 com e sem cálculo e 1/0 sem cálculo. Conferidos 54 estados de texto e duração antes/depois, incluindo ausência, e as comparações de documento e seleção anteriores. A prova de UI não exercitou Ø6,35 neste lote.
- [ ] A comparação de 54 barras teve de 1.276 a 3.123 pixels distintos por barra, incluindo rasterização de texto. A comparação de tela inteira reprovou todos os 27 casos. O comando estrito retornou 1. Não há máscara ou concessão visual. A tooltip, o estado inicial anterior à edição, os demais idiomas, textos longos, a leitura assistiva, a interação nos dispositivos reais e o teclado continuam a qualificar.
- [ ] Os vínculos JS com Rust são parciais. Faltam outras trajetórias, subconjuntos, edição de uma operação salva, múltiplas ferramentas, sequências, conexões e demais asserções dos arquivos. ARQ-4FC5297D2A33 é um benchmark adicional ainda fora do recorte. A reprodução de tempo não implica equivalência de material, colisão, simulação ou NC.

## Evidências

Em `artifacts/131/status/`, módulo WASM bdf95c2cf9ef25daa05ae745460cbc085362997761dd2b27bb940dc89f8cb0b5, relatório do navegador 196877e2b4213a444ca69b2d01daa8115d1ee748e88334c7d55cc86fb431b048, comparação 19e13a2bb59407a8317282ed559054425bce510bee681241dbfdb1ace320752b. Mesma referência [estabilizada](QUADROS-ADICIONAR-F0.md) da etapa anterior à esquerda e a bancada incompleta à direita. DPR 1, pt-BR, sem redimensionamento. As áreas ausentes estão vazias.

| Par de telas após inclusão com cálculo | Pixels diferentes na tela | Pixels diferentes na barra |
|---|---:|---:|
| [Clássico 1440×900 Windows](evidencia/Oficina-CAM-131-Tempo-classic.png) | 905775 | 1997 |
| [Tablet 1024×768 WebGPU](evidencia/Oficina-CAM-131-Tempo-landscape.png) | 424349 | 2008 |
| [Tablet 768×1024 WebGL2](evidencia/Oficina-CAM-131-Tempo-portrait.png) | 411147 | 2007 |

## Reprodução e retorno

Mesmas ferramentas e ambiente do [roteiro anterior](ADICIONAR-RUST.md). Para preservar os lotes, executar as construções em cópia de ensaio limpa com os insumos verificados. Para apenas conferir as provas locais, os dois últimos comandos de relatório podem ser usados sem --compare. Sem a opção inspector-time, a bancada anterior continua selecionável. A integração do temporizador é opcional em cada crate. Não retirar a PWA, portátil ou Tauri.

```powershell
cargo test --offline --locked --manifest-path cam-core/Cargo.toml --target-dir artifacts/131/clock-target --lib timing::tests --jobs 2
node tests/auto/core/time-estimate.test.mjs
node tests/auto/kernel/timing-kernel-parity.test.mjs
cargo test --offline --locked --manifest-path native/Cargo.toml --features facing-time --test facing_time --jobs 2
cargo test --offline --locked --manifest-path native/project/Cargo.toml --target-dir artifacts/131/project-target --features timing --test add_operation --jobs 2
cargo test --offline --locked --manifest-path native/ui/Cargo.toml --features inspector-time --lib operation_status --jobs 2
node tests/parity/command.cjs --scene --status --prepare
cargo test --offline --locked --manifest-path native/ui/Cargo.toml --features inspector-time --test command --jobs 2 -- --nocapture
cargo build --offline --locked --manifest-path native/ui/Cargo.toml --features inspector-time --example command_web --target wasm32-unknown-unknown --jobs 2
wasm-bindgen --target web --out-dir artifacts/131/status --no-typescript native/ui/target/wasm32-unknown-unknown/debug/examples/command_web.wasm
node tests/parity/command.cjs --scene --status --measure
node tests/parity/add-report.cjs --status --measure --compare
node tests/parity/add-report.cjs --status
```
