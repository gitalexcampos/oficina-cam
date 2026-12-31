# #131 · Retorno ao diâmetro de abertura antes de calcular

**F0 direcionada e F3 parcial.** Referência portátil `fe9df17bdc9875d3366f924650b79fb10d4da0c5`, XYZ de exemplo, Faceamento, Mach3, pt-BR em mm. Escala 1. Edge 159.0.4402.78, clássico 1440 × 900, paisagem 1024 × 768 e retrato 768 × 1024. Os tablets foram emulados. O ensaio Windows usa egui_kittest com wgpu fora de tela. Diferenças visuais bloqueiam o aceite.

[Windows](evidencia/Oficina-CAM-131-Tab-D4-classic.png) · [WASM WebGPU](evidencia/Oficina-CAM-131-Tab-D4-landscape.png) · [WASM WebGL2](evidencia/Oficina-CAM-131-Tab-D4-portrait.png)

Esses três pares mostram o retorno, após Tab, com o controle Número de cortes selecionado. A referência está à esquerda. A versão Rust parcial ainda omite a maior parte dos comandos, campos e árvore. Os pares preservam os pixels e dimensões sem preenchimento artificial.

## O que mudou desde DIAMETRO-INICIAL-RUST

O limite de rejeitar qualquer entrada que termine em 4 divergia da main no editor antes do primeiro cálculo. O [leitor de rascunho](../../../../src/ui/operation-draft-state.js#L10) compara os parâmetros atuais com os de abertura. A revisão própria pode restaurar o indicador de alteração anterior. Calcular estabelece a pendência. Ver também [app.js](../../../../src/app/app.js#L585) L585–594, 753, 1182–1187, 1302 e 5287–5294. A ferramenta do projeto serializada após o retorno é Plana Ø4. O nome da ferramenta da biblioteca é um dado separado.

| ID | Ação após entrar por Faceamento e Ferramenta | Revisão | Projeto alterado | Adicionar |
|---|---|---:|---|---|
| D4-E0 | Abrir Ø4 | 0 | não | desabilitado |
| D4-E1 | Selecionar todo o texto, digitar 4, Tab | 0 | não | desabilitado |
| D4-E2 | Em contexto novo, digitar 6,5 tecla a tecla, Tab | 3 | sim | habilitado |
| D4-E3 | Voltar ao diâmetro, selecionar tudo, digitar 4, Tab | 4 | não | desabilitado |
| D4-E4 | Calcular a partir de E1 ou E3 | 1 ou 5 | sim | habilitado |
| D4-E5 | Adicionar OP1 | 2 ou 6 | sim | painel fechado |

O foco de E1/E2/E3 fica em flutes. Antes do cálculo, E1 e E3 têm o documento de abertura byte a byte. Confirmada a equivalência entre os 48 parâmetros do Worker, resultado, prévia sem o identificador transitório e estimativa da referência redigitada e da inicial. A identificação de cada prévia foi verificada contra o pedido da própria execução. A previsão de corte é 221,7826870151464 s e a operação pronta tem 293 segmentos de prévia. O documento de 114174 bytes conservou o hash `236f0cfcde5a7972b3ccd33c3d4fbad5ce7a45356efdc346c2766d486a52311b`.

## Mapa de módulos e provas

- [native/src/editor/draft.rs](../../../../native/src/editor/draft.rs) cuida das revisões e restauração sem perder outra alteração do projeto. Provas unitárias de alteração externa e antes/depois do início do cálculo. Complementa [editor/operation.rs](../../../../native/src/editor/operation.rs), que só classifica o estado da operação.
- [face_host.rs](../../../../native/project/src/face_host.rs) confere os quatro parâmetros de corte relevantes no exemplo autenticado. Os demais controles de projeto, geometria, operação e ferramenta são fixos nesta bancada. Ao ampliar o editor, incluir os campos novos na comparação do snapshot antes de ativá-los. Um número isolado continua sem autoridade para importar um documento, confirmar operação pendente ou habilitar cópia de Ø4.
- [Adaptador do inspetor](../../../../native/ui/examples/command_support/operation.rs) recebe a edição e invalida a prévia. Os dois alvos compartilham estado, desenho e comando. A revisão do inspetor é local e ainda não integra o contador do serviço de recuperação. Os caminhos diretos protegidos de initial_face.rs foram preservados.
- [operation-editing.test.mjs](../../../../tests/auto/core/operation-editing.test.mjs#L53) → draft::tests e [typed.rs](../../../../native/ui/tests/command/typed.rs), apenas a parte referente a pendência, edição e inclusão do exemplo. O teste original passou. Cancelamento geral, múltiplas operações e outras estratégias seguem no original, sem crédito automático no porte.
- [typed-face.cjs](../../../../tests/parity/typed-face.cjs) → [typed-check.cjs](../../../../tests/parity/typed-check.cjs) → [typed-diff.cjs](../../../../tests/parity/typed-diff.cjs). Seis cenários originais, 27 observações. A prova central de Ø4 inicial e seus oráculos continuam intactos. Para Windows e web, comparar foco, revisão, indicador, permissão de adicionar, clique nas coordenadas reais, prévia binária, mensagem, tempo, seleção e documento. Não há prova de IME, ritmo de teclado arbitrário, janela interativa ou hardware de toque.

## Reprodução em área nova e evidências

1. Manter as fontes e artefatos locais conforme [ENGENHARIA](ENGENHARIA.md). Rodar `node tests/parity/typed-face.cjs` em diretório inédito com as dependências de default-face. Confirmados os hashes de 27 PNG, 27 documentos e seis registros do Worker. `typed-face/reference/report.json` tem SHA-256 `b2681f88e2cc8da30a26dc6bc13f6d71d0534a47ed291c6d5086f0a41134369b`.
2. Rodar `cargo test --offline --locked --manifest-path native/Cargo.toml --lib editor::draft` (2/2) e `node --test tests/auto/core/operation-editing.test.mjs` (1/1).
3. Compilar command_web com inspector-save e gerar a ponte wasm-bindgen 0.2.131 em artifacts/131/typed-check. Executar `node tests/parity/command.cjs --scene --status --default-face --typed --measure`. Doze casos funcionais passaram em WebGPU e GL sem navigator.gpu. `typed-check/report.json` SHA-256 `e247e52e0f60ed9f412b9ac395c598b05a9cf13483ae10df7772b662aeffa262`.
4. Ativar OFICINA_DEFAULT_FACE, OFICINA_GUIDES, OFICINA_OVERLAYS e usar OFICINA_TYPED_FACE com same e depois return. Repetir `cargo test --offline --locked --manifest-path native/ui/Cargo.toml --features inspector-save --test command`. Quatro testes passaram em cada invocação, com três tamanhos na prova de interface de cada uma. Os outros três testes são os mesmos controles nas duas invocações.
5. Rodar `node tests/parity/typed-diff.cjs --measure`. Sem --measure o aceite exige igualdade integral. `typed-check/visual.json` SHA-256 `72a128251c9fa1a511e7daf219319132e0d975fcd3c0eea248abe74796cb8374`. **81/81 quadros e 27/27 recortes de Número de cortes com foco divergentes.** No tablet web as setas do campo de diâmetro somem após Tab, em desacordo com a captura da main. As capturas de inclusão usam dois quadros e podem registrar um estado transitório da cena, conforme [ESTRUTURA-RUST](ESTRUTURA-RUST.md).

Ficam pendentes a reedição após cálculo, salvar/reabrir Ø4, interfaces de arquivo, cobertura física e demais modos. Não há validação de segurança de máquina ou NC nesta entrega. Se houver regressão retirar o incremento da bancada, manter a referência independente e continuar a usar os canais atuais.
