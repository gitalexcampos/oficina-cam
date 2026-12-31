# Grade e bloco no fluxo de Faceamento

**F3 em andamento.** [Referência](GRADE-F0.md) na main fe9df17. [Bancada precedente](INSPETOR-RUST.md). Câmera isométrica XYZ sem montagem, seleção de zero ou simulação. Sem autorização de saída.

- TST-740364FA016C · teste original filtrado com `node --test --test-name-pattern "grid, stock" tests/auto/ui/viewport-layers.test.mjs` e recorte `native/tests/guides.rs::grid_and_stock_coordinates`. Conferir geometria no tamanho original, região e extensão do bloco. Invalidação do cache e todas as variantes dos limites continuam abertas.
- GRP-42F7F29CD106 · `native/tests/guides.rs::right_cross_up_faces_the_camera` reproduz os 15 pares de ângulos e as duas direções da leitura de topo do teste de origem. Não cobre a parte de NC, origem, rotação da usinagem ou simulação. O teste Rust adicional recusa limites ausentes ou não finitos. Os três testes passaram no Windows.
- A primeira execução produziu 648 coordenadas exatas no Windows, porém 201 diferentes em Wasm por rota nos três formatos. Maior diferença de 2,2737367544323206 × 10⁻¹³ px. O comparador f64 reprovou, mesmo com zero divergência convertendo para f32. A alteração de uma unidade no último bit do cosseno de −0,65 reproduziu as diferenças do clássico.

## Segunda execução

A câmera usa seno e cosseno do host em cada orientação. Windows usa a biblioteca padrão e o adaptador do navegador chama Math.sin e Math.cos por wasm-bindgen já fixado. A projeção, a grade, o bloco e o cálculo continuam no Rust. Nenhuma dependência nova. Nenhum arredondamento adicionado ao teste. A captura inicial continua em artifacts/131/guides-first.

- Das três dimensões, o clássico é sensível à altura fracionária CSS de 682,703125 px. A textura mede 683 px. O bloco termina em Z −14,53082010059234 e o limite do plano fica em −14,53. O enquadramento considera o maior alcance em cada extremidade. O ângulo, a configuração fixa e os demais campos ainda vêm da referência. No modo guides, zerar explicitamente as linhas XY das matrizes recebidas e reconstruí-las a partir do tamanho, do diâmetro digitado, do avanço extra, dos limites e dos ângulos. Não ler escala, posições projetadas nem imagens esperadas no egui.
- Em cada combinação de tamanho e backend, a comparação de Ø6,5 confrontou 216 valores f64 contra chamadas Canvas2D observadas. Os 54 traços têm extremos, ordem interna de cada conjunto, RGBA e padrão de tracejado idênticos. Foram 3.240 coordenadas sem divergência em 15 comparações. Os pontos se movem em Ø6,35 e na entrada inválida, mas a comparação exata com Canvas2D limita-se a Ø6,5. Não inferir paridade de rasterização, interação ou câmera móvel.
- Nos nove casos Windows e 36 casos Edge o comando permaneceu idêntico à [prova do botão](CLIQUE-RUST.md), com duas transferências de 22.605 bytes aceitas por trio e uma recusa. Os 15 pares de telas em Ø6,5 e os 15 de Ø6,35 exibem reação à geração. Nenhum pixel residual na área da cena ao comparar os estados **imediatamente antes e após** o clique recusado. A medida agora compara cada clique com sua própria imagem inicial, pois o enquadramento muda com a digitação. A sequência contínua permanece restrita ao Edge.
- Reprovada a tela inteira. Diferenças em pixels na região do desenho do clássico, paisagem e retrato respectivamente. Windows 422.304 / 329.571 / 261.144. Edge WebGPU 426.903 / 333.553 / 263.457. Nos três casos WebGL2 426.903 / 333.553 / 263.456. As lacunas anteriores de composição, limites, eixos, textos, demais painéis, botões, projeto e qualificação física continuam bloqueando o aceite. Sem mudança nos limites de aprovação.
- [Imagem clássica](evidencia/Oficina-CAM-131-Grade-classic.png) · [Paisagem](evidencia/Oficina-CAM-131-Grade-landscape.png) · [Retrato](evidencia/Oficina-CAM-131-Grade-portrait.png). Nenhuma captura de manual. Trabalho local de bancada, sem lançamento, operação de máquina ou autorização de NC.

## Mapa e reprodução

O núcleo em native/src/render/guides.rs recebe limites e calcula pontos. O componente em native/ui/src/render/guides.rs pinta a grade antes do modelo e o bloco antes das trajetórias. O adaptador de testes command_support/framing.rs fornece a configuração limitada ao exemplo XYZ e exporta os traços para comparação. Mudar diâmetro invalida o desenho calculado. Voltar à prova sem grade removendo OFICINA_GUIDES e o argumento --guides e usando o diretório inspector da prova anterior. Nenhuma mudança de canal.

Usar a preparação da [bancada](INSPETOR-RUST.md) e [coleta de referência](GRADE-F0.md). A partir da raiz, com ferramentas isoladas e wasm-bindgen 0.2.131 no PATH.

```powershell
cargo test --offline --locked --manifest-path native/Cargo.toml --test guides
$env:OFICINA_GUIDES='1'
node tests/parity/command.cjs --scene --guides --prepare
cargo test --offline --locked --manifest-path native/ui/Cargo.toml --features inspector-scene --test command
cargo build --offline --locked --manifest-path native/ui/Cargo.toml --features inspector-scene --example command_web --target wasm32-unknown-unknown
wasm-bindgen --target web --out-dir artifacts/131/guides --no-typescript native/ui/target/wasm32-unknown-unknown/debug/examples/command_web.wasm
node tests/parity/command.cjs --scene --guides
node tests/parity/inspector.cjs --guides --measure
node tests/parity/guides.cjs
& ./tests/parity/comparison-inspector.ps1 -Guides
node tests/parity/command.cjs --scene --guides --recovery
node tests/parity/guides.cjs --recovery
node tests/parity/inspector.cjs --guides --recovery
```

O último comando falha por diferença visual. A medição sem aprovação usa --measure. SHA-256 de artifacts/131/guides/strokes-recovery.json `ef7ef1b3aafe1ce6f36714a959e4194f73c06ece4f1cc56322c159fba0ec11a0`, recovery-comparison.json `9b82b67d16e4720458103064b229c8795d1a04b988b46c59518baf35d43f10a9`. Reinspecionar os controles em novo host e em cada WebView, sem substituir o oráculo por capturas da candidata.
