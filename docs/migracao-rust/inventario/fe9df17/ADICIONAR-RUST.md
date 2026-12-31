# F3 · Incluir a primeira operação na bancada egui compartilhada

Referência [fe9df17bdc9875d3366f924650b79fb10d4da0c5](https://github.com/gitalexcampos/oficina-cam/tree/fe9df17bdc9875d3366f924650b79fb10d4da0c5). Readmissão limitada ao exemplo de superfície em mm, máquina do exemplo, XYZ, G54, face plana, nenhuma fixação ou sequência anterior. O parâmetro é digitado. As saídas da main ficam do lado do comparador. Somente a amostra inicial com identidade verificada pode alimentar esse adaptador. Nenhum arquivo do usuário, simulação, emissão de NC, troca de formato ou capacidade de máquina.

## Escopo conferido

- [x] Ação combinada na bancada. Mouse ou toque emulado no campo Diâmetro, Ctrl+A, digitação, Tab para cortes, opcionalmente Calcular percurso, clique ou toque no centro de Adicionar operação medido na main. Saída da prévia proveniente da operação submetida. A bancada começa diretamente na aba Ferramenta. A navegação até ela continua pendente.
- [x] Para cada um dos três tamanhos, em Windows com egui_kittest e wgpu fora da tela e em Edge 159.0.4402.78 executando egui/WASM em WebGPU e WebGL2 com API WebGPU ausente. Foram nove casos nativos e dezoito no navegador. Comparações de SHA-256 e comprimento dos documentos, mensagem exata, seleção para o programa, ID selecionado, próximo ID e presença do desenho retido. A inclusão com cálculo também compara todos os bytes de transferência da prévia antes e depois de confirmar. Não equivale ao contrato completo do objeto de resultado da main.
- [x] Falha de apresentação induzida não confirma um resultado invisível. A recusa da ampliação preserva o cálculo para repetir a inclusão. Teste em memória do estado, sem afirmar recuperação real do dispositivo gráfico.
- [x] Seis testes de domínio no Windows, quatro de persistência e dois específicos. Incluem reabrir cópia nos dois conjuntos de parâmetros, rejeitar campos alterados e trajetórias injetadas. A reconstrução permite somente as duas serializações exatas do exemplo. Zero é recusado pelo validador, sem alegar prova completa do editor para zero.
- [ ] Tela inteira e controle Adicionar falharam no critério estrito em todos os 27 casos. As comparações contam todos os pixels, com 586 a 587 pixels distintos dentro do botão antes da ação. Sem tolerância concedida. Restam composição de painéis, mensagens na tela, foco visível e teclado completos, estados do ponteiro e recusa, árvore, demais estados do editor, ação para salvar a cópia pelo usuário, reabrir e recalcular na interface egui, demais parâmetros, alvos e dispositivos. Ver [árvore](ARVORE-PENDENTE-F0.md).
- [ ] O primeiro lote em `artifacts/131/add` teve timeout de 5500 ms no foco de Diâmetro no clássico WebGL2, estado Gl|4|2|None|idle. Hash do relatório cc78358827dbe8edd7ca82144a6b3de26ab9c91b098c230e3a93edda34f0e272. No lote seguinte aguardaram-se mais dois quadros após inicialização antes do primeiro clique, sem ampliar o timeout ou repetir cliques. Também mudou a retenção do resultado entre lotes. A causa da intermitência e a primeira entrada muito precoce seguem abertas.

| Caminho | Estado e documento observado | SHA-256 | Estado em memória |
|---|---|---|---|
| 6,5 → calcular → adicionar | ready, 114182 bytes, 50 parâmetros | 6cfad79e2c04e04eb66695b41159829e3d8252dc93bd3675b7b42821d9d01a1d | ID 1 incluído e destacado, próximo 2, desenho retido com 293 segmentos |
| 6,5 → adicionar | pending, 114261 bytes, 53 parâmetros | 9d187af76e91f78e7203599c04a0335df586d2580d0ec866cc22b24e24a289d3 | ID 1 incluído e destacado, próximo 2, sem desenho |
| 1/0 → adicionar | invalid, 113036 bytes, nenhuma inclusão | ff28ba9e2f0c36d19aa23c048bd76c5fa04926edb55c3b5c142ad79c33591f0b | editor aberto, sem ID selecionado, próximo 1 |

## Rastreabilidade e manutenção

O [adaptador de projeto](../../../../native/project/src/face_host.rs) consome o documento admitido, gera o pedido e usa o validador e a prévia do núcleo. A opção host reutiliza oficina-parity. O [controle egui](../../../../native/ui/src/add_operation.rs) sinaliza intenção. O [estado do ensaio](../../../../native/ui/examples/command_support/operation.rs) guarda o cálculo durante a edição e conserva o desenho após confirmar. O [adaptador WASM](../../../../native/ui/examples/command_web.rs) expõe o estado somente ao comparador. A opção inspector-project reaproveita as dependências bloqueadas de projeto. Nenhuma troca de biblioteca ou nova versão de dependência de produto. Desativar a opção retira a integração do ensaio. Os canais antigos permanecem isolados.

Vínculos parciais com [TESTES-F0](TESTES-F0.csv), sem baixa integral de nenhum arquivo original.

| Origem ou prova adicional | Destino | Falta para equivalência |
|---|---|---|
| RUN-CA45B9BBFB2E, tests/browser/operation-drafts.cjs L46–62 | [command.rs](../../../../native/ui/tests/command.rs) e [command.cjs](../../../../tests/parity/command.cjs) | Este recorte exerce a inclusão, faltam estacionamento, restauração, nome editado, exportação, múltiplos estados e restante do roteiro |
| ARQ-EBEB0D233A69, inclusive GRP-7D5E9C9DEE0F e GRP-CE098AF3B001 | [add_operation.rs](../../../../native/project/tests/add_operation.rs), [facing_project.rs](../../../../native/project/tests/facing_project.rs) | Contrato limitado a um exemplo. Repetir todos os dados originais, legados, campos inválidos e casos de passes múltiplos |
| ARQ-A6C4FD14A38A | [comando](../../../../tests/parity/command.cjs) | Relação com o editor de Faceamento. Nenhuma alegação de conversão completa do teste de UI |
| F0-ADD-01, 02 e 03 | [após calcular](ADICIONAR-F0.md), [sem cálculo e recusa](ADICIONAR-PENDENTE-F0.md), [comparador](../../../../tests/parity/add-check.cjs) | Interação e artefatos novos, independentes das asserções dos testes antigos |

## Como conferir

Com o ambiente do ensaio [anterior](PLANOS-RUST.md), Rust 1.101.0, ferramentas locais, fontes do sistema e artefatos F0 presentes, executar em diretório de saída novo para não apagar a evidência. Os nomes abaixo referem-se à primeira construção desse lote. Nenhuma fonte é distribuída.

```powershell
cargo test --offline --locked --manifest-path native/project/Cargo.toml --target-dir artifacts/131/project-target --features host --test facing_project --test add_operation --jobs 2
$env:OFICINA_OVERLAYS='1'
$env:OFICINA_GUIDES='1'
$env:OFICINA_UI_EVIDENCE=Join-Path $PWD 'artifacts/131'
node tests/parity/command.cjs --scene --add --prepare
cargo test --offline --locked --manifest-path native/ui/Cargo.toml --features inspector-project --test command --jobs 2 -- --nocapture
cargo build --offline --locked --manifest-path native/ui/Cargo.toml --features inspector-project --example command_web --target wasm32-unknown-unknown --jobs 2
wasm-bindgen --target web --out-dir artifacts/131/add-checkpoint --no-typescript native/ui/target/wasm32-unknown-unknown/debug/examples/command_web.wasm
node tests/parity/command.cjs --scene --add --measure
node tests/parity/add-report.cjs --measure --compare
node tests/parity/add-report.cjs
```

O último comando sem --measure terminou com código 1, como exigido pelo critério de paridade visual. Relatório do Edge `284406e63dd8c92ec748c6d5faccc5acfb63a5f60a33cdb1dc47b53f6a1bba02`. Relatório comparativo `e4290fb69b07c21ab4385cd1a1849f4c4533495950d6ec3bcf0d98efefd6a5e4`. Módulo WASM `562d302b4aef51ce91f07e4c32321aaca7ff292c96f3b61648817dabec6c8e68`. Os hashes históricos fixam as evidências locais. Execução nova deve gerar novos hashes e ser verificada sem substituir o lote.

À esquerda a main em funcionamento [após estabilização](QUADROS-ADICIONAR-F0.md), à direita a bancada parcial. Cada lado na resolução indicada, escala 1, pt-BR. Áreas sem implementação vazias. No quadro estabilizado após a inclusão com cálculo diferem 945538, 453061 e 432180 pixels respectivamente nas imagens abaixo.

- [1440×900 · Windows fora de tela](evidencia/Oficina-CAM-131-Adicionar-classic.png)
- [1024×768 · WebGPU](evidencia/Oficina-CAM-131-Adicionar-landscape.png)
- [768×1024 · WebGL2](evidencia/Oficina-CAM-131-Adicionar-portrait.png)
