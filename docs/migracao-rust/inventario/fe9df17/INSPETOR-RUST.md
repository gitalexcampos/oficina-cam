# Integração parcial de entrada, cálculo e desenho

**F0 e F3 abertas. Comparação visual reprovada.** O fluxo medido é editar diâmetro, Tab, clicar ou tocar em Calcular e observar a troca dos segmentos no mesmo contexto gráfico. A referência é a main fe9df17bdc9875d3366f924650b79fb10d4da0c5. Windows com egui_kittest fora da tela e navegador Edge 159 com eframe e Wasm. Tablet emulado, pt-BR, DPR 1. Manter desktop e PWA atuais.

## Capturas

Janelas integrais lado a lado, depois do cálculo de Ø 6,5. À esquerda a [referência de execução](GERAR-F0.md). À direita a bancada. As áreas vazias permanecem sem controles. Não há imagem da referência na renderização Rust.

- [Clássico 1440 × 900 · Windows](evidencia/Oficina-CAM-131-Fluxo-classic.png) · SHA-256 `820ab3b080fd83a1896621f336141438b2c0849a39b9ac9f293c2bd41d514ceb`
- [Paisagem 1024 × 768 · Wasm WebGPU](evidencia/Oficina-CAM-131-Fluxo-landscape.png) · SHA-256 `58cb768a49ae9de18a79e62d3bd934097d06021becdfe9d4ad33d004c30ae775`
- [Retrato 768 × 1024 · Wasm GL2](evidencia/Oficina-CAM-131-Fluxo-portrait.png) · SHA-256 `9d0ed0f13d8c96c297230dca9e7cdf4697598ebcb8433d469855c7a598834b04`

## Critérios e medições

- [Entrada e botão](CLIQUE-RUST.md), [projeção](PREVIA-RUST.md), [camadas](CENA-RUST.md). Para o cálculo de bancada os demais campos resolvidos vêm da captura do Worker com diâmetro recolocado em 4 mm. Apenas valores digitados fornecem Ø 6,5 e 6,35. O controle externo verifica estado, invalidade, comprimentos e conteúdo das transferências. A projeção e os estilos dos passes da referência são dados de entrada. Não entram PNGs ou segmentos de trajetória no adaptador.
- Os mesmos triângulos f64 do exemplo alimentam o modelo. O clique produz o cálculo de uma passada em Z com 73 faixas, 147 movimentos e 293 fragmentos neste recorte. A textura de trajetórias depende desse resultado e sai da composição quando a edição muda. Gradiente radial conforme workspace.css, sujeito a arredondamento. O movimento de câmera não está implementado.
- 9 casos Windows, 18 Edge com WebGPU normal ou API ausente e 18 adicionais com adaptador nulo ou recusa de requestDevice. Cada grupo repete as três entradas em cada perfil aplicável. Falhas injetadas antes da edição. Na recusa do dispositivo, recriar canvas antes da primeira interação e confirmar Gl. Em todos os alvos, as duas entradas aceitas coincidiram nos 22.605 bytes de comparação e 1/0 produziu recusa sem saída. A prova da mensagem vem do estado. Janela de erro pendente.
- Nos 15 conjuntos de capturas, a diferença em pixels dentro da vista entre o estado inicial e o cálculo foi de 28.931 a 55.581. Alterar o diâmetro mudou de 629 a 1.422 pixels entre os dois cálculos. O estado recusado coincidiu com o inicial dentro da vista, zero resíduos. Windows usa uma bancada nova por caso, logo a prova de transição seguida de invalidação na mesma instância vale apenas para Edge. Quantidade de pixels alterada mede reação ao comando, sem atestar a exatidão do desenho.
- O teste completo de telas falha como previsto. Comparação abaixo com a referência em pixels RGBA diferentes. Sem máscara ou tolerância. Há diferenças na própria composição da área gráfica. Não aprovar o canal.

| Tamanho | Windows, janela / vista | WebGPU, janela / vista | GL sem API, janela / vista |
|---|---:|---:|---:|
| Clássico | 1.133.940 / 426.918 | 1.138.863 / 431.828 | 1.138.863 / 431.828 |
| Paisagem | 639.047 / 334.025 | 643.425 / 338.391 | 643.425 / 338.391 |
| Retrato | 616.592 / 263.954 | 619.155 / 266.506 | 619.154 / 266.505 |

## Reprodução local

Usar as capturas, perfis e variáveis de [GERAR-F0](GERAR-F0.md) e [PREVIA-RUST](PREVIA-RUST.md), inclusive gpu-command e seu relatório. Na pasta da worktree, com as dependências já verificadas e wasm-bindgen 0.2.131 em PATH.

```powershell
node tests/parity/command.cjs --scene --prepare
cargo test --offline --locked --manifest-path native/ui/Cargo.toml --features inspector-scene --test command
cargo build --offline --locked --manifest-path native/ui/Cargo.toml --features inspector-scene --example command_web --target wasm32-unknown-unknown
wasm-bindgen --target web --out-dir artifacts/131/inspector --no-typescript native/ui/target/wasm32-unknown-unknown/debug/examples/command_web.wasm
node tests/parity/command.cjs --scene
node tests/parity/command.cjs --scene --recovery
node tests/parity/inspector.cjs --measure
node tests/parity/inspector.cjs --measure --recovery
& ./tests/parity/comparison-inspector.ps1
node tests/parity/inspector.cjs
```

O último comando deve impedir o aceite. O modo de medição registra a diferença sem dispensá-la. Hashes SHA-256 desta execução em artifacts/131/inspector.

- report.json · `6df4f69efa595618cf06abcb0372816014861707303b14a0d9e497ff5b3962ed`
- comparison.json · `0491909d4276b839a3da644ae73095054435a88e6914c173c143482b141f4419`
- recovery.json · `7345d8147fc7981ffaff16ffc014f24206acb1a32281bef140f1bf88d1b9b49e`
- recovery-comparison.json · `f1165b44ed3c212fa413f5b0884e188fac07a32163c0706ded3f138d2334077c`

## Limites e retorno

Ainda não foram reproduzidos a interface inteira, grade, arestas, guias de limite, legendas, estados de seleção, eixos, painel e demais menus, manipulação da câmera, teclado completo, outros idiomas ou adaptação contínua de tamanho. Faltam o estado de projeto, integração do planejador e da simulação, máquina, sequência, operações, permissões, salvamento e reabertura, NC, dispositivos físicos e queda de GPU durante a edição. Manter a experiência isolada. Desabilitar inspector-scene retorna à bancada de controles. Nenhuma integração pelo canal distribuído.
