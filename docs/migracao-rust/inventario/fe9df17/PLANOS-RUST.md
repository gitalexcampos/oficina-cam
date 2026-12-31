# Sobreposições XYZ no inspetor experimental

[Coleta real](PLANOS-F0.md) · [Enquadramento](GRADE-RUST.md) · [Prova de entrada](INSPETOR-RUST.md) · [Ensaios](../../../../tests/parity/annotations.cjs)

F3 permanece aberta e o comparador estrito de tela reprova. Base fe9df17bdc9875d3366f924650b79fb10d4da0c5. O recorte é o exemplo XYZ com Faceamento em G54, X+, unidade mm, teclado pt-BR e os ângulos da referência. Prévia sem autoridade de usinagem. A nova camada de desenho não altera limites CAM, projeto ou código de máquina.

## Comparação de Ø6,5 após Calcular

Em cada uma das 15 combinações há 68 números de coordenadas comparados diretamente com os comandos do Canvas2D, incluindo planos, chamadas, caixas, eixos, pontas das setas e zero. Conferidos também sete textos, seis cores RGB e três avanços de legenda. Zero diferença nesses campos, inclusive em f64. O coletor de referência inclui informações adicionais que ainda não são comparadas por esse teste, como a rasterização dos traços, contornos de glifos, alinhamento de cada pixel, cores com alfa e o texto efetivamente pintado. A grade e o bloco reproduziram o relatório estrito de coordenadas anterior. Os extremos dos planos e suas posições não foram fornecidos à bancada.

No Edge a primeira tentativa com WebGPU clássico excedeu os 5,5 s antes de registrar o primeiro Tab. O último estado era 4, dois cortes e foco no diâmetro. Nenhum erro de página registrado. Em artifacts/131/overlays-first ficou a evidência da falha. A repetição sem trocar código, tolerância ou tempo completou 18 entradas com WebGPU ou API ausente e outras 18 com adaptador nulo ou dispositivo recusado. A falha intermitente de entrada continua por esclarecer. Nos três cenários de falha a bancada usou WebGL2. Falhas induzidas antes da edição, sem provar recuperação durante o uso. No Windows foram nove entradas independentes por egui_kittest e wgpu fora da tela. Ø6,5 e a fração 1/4 in chegaram a resultados comparados e a divisão por zero foi recusada sem transferência. Nas 15 comparações o clique recusado manteve a cena sem resíduo.

As capturas mostram a referência executada à esquerda e o mesmo enquadramento na bancada à direita. Escala 1, desenho sem redução. As regiões sem implementação ficam vazias.

| Comparação | Windows · pixels diferentes janela / vista | WebGPU | WebGL2 em cada retorno |
|---|---:|---:|---:|
| [Clássico 1440 × 900](evidencia/Oficina-CAM-131-Planos-classic.png) | 1.014.841 / 307.819 | 979.665 / 272.630 | 979.650 / 272.615 |
| [Tablet 1024 × 768](evidencia/Oficina-CAM-131-Planos-landscape.png) | 549.669 / 244.647 | 518.808 / 213.774 | 518.801 / 213.767 |
| [Tablet 768 × 1024](evidencia/Oficina-CAM-131-Planos-portrait.png) | 590.860 / 238.222 | 574.041 / 221.392 | 574.039 / 221.390 |

A composição e a rasterização continuam divergentes. Os três tamanhos não cobrem outros pontos de quebra. Faltam o cubo, as ações de câmera, os demais componentes do painel, legendas DOM e estados alternativos. As nove etiquetas usaram a primeira posição permitida. Não há prova da procura por espaços livres em caso de colisão.

## Módulos e fontes

A busca de posição sem colisão no caso XYZ fica em native/ui/src/render/planes.rs. A preparação e a pintura das etiquetas, planos e eixos ficam em annotations.rs. Os dados de medição saem de command_support/framing.rs para o comparador, junto da grade. A bancada fornece a tradução pt-BR, a unidade e o G54 medidos, sem generalizar para origens deslocadas, eixos montados, polegadas, outras línguas ou configuração rotativa. As inclinações, o modelo e os dados básicos dos passes continuam controlados pela captura.

Canvas2D usa bold sans-serif. O arquivo local Arial Bold 7.07 do Windows coincidiu com os sete avanços observados. SHA-256 `4d59199834e7439c67ea4949407639961060b21b173833f566eb60ac6fd8f5af`. O ensaio usa a fonte somente no host de referência por meio de uma família egui própria. Nenhuma cópia versionada ou distribuída. Sem nova biblioteca. A fonte e o desenho em Android, iPad e outros hosts continuam pendentes. Os tablets aqui são emulações.

## Repetir e reverter

Mesma preparação de GRADE-RUST. Usar a referência em overlay-reference/verified e conferir o manifesto. As tentativas de coleta reference e measured foram descartadas como controle por alteração do canvas. A repetição do coletor correto produziu 13 arquivos idênticos. Usar pasta isolada e preservar primeiro os resultados anteriores.

```powershell
$env:OFICINA_GUIDES='1'
$env:OFICINA_OVERLAYS='1'
node tests/parity/command.cjs --scene --overlays --prepare
cargo test --offline --locked --manifest-path native/ui/Cargo.toml --features inspector-scene --test command
cargo build --offline --locked --manifest-path native/ui/Cargo.toml --features inspector-scene --example command_web --target wasm32-unknown-unknown
wasm-bindgen --target web --out-dir artifacts/131/overlays --no-typescript native/ui/target/wasm32-unknown-unknown/debug/examples/command_web.wasm
node tests/parity/command.cjs --scene --overlays
node tests/parity/command.cjs --scene --overlays --recovery
node tests/parity/guides.cjs --overlays --recovery
node tests/parity/annotations.cjs --recovery
node tests/parity/inspector.cjs --overlays --measure
& ./tests/parity/comparison-inspector.ps1 -Overlays
node tests/parity/inspector.cjs --overlays --recovery
```

O último teste falha e bloqueia o aceite. Em artifacts/131/overlays, SHA-256 do relatório planes-recovery.json `914d9c78b82b16046468be56ae74f44c622982f72a24351ff920412058a71841` e de recovery-comparison.json `21429249e0836e966af0a96e223aff64561e5522bfcad7bcc5bed0a8c37bfc09`. Retorno local pelo modo --guides em outro processo sem OFICINA_OVERLAYS. Os canais de distribuição não participam desta bancada.
