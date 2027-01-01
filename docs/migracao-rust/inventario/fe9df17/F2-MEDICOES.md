# #131 · F2 · Controles de cálculo e quadro

[Execução](EXECUCAO.md) · [Fases](FASES.md) · [T2](REGISTRO.md) · [Dados e vínculos](F2-DADOS.json) · [Bancada](../../../../tests/parity/f2/run.mjs)

Em 01/01/2027 a branch experimental estabeleceu a referência de regressão para F3, F5 e F7.
Código ensaiado `fac42b116bb78958af5509dd3d02f36821b331bf`. Auditor e bateria `060c1038c3564539557f8e3517de00d8e236b03f`.
O produto JavaScript e os oráculos vêm de `fe9df17bdc9875d3366f924650b79fb10d4da0c5`.
O núcleo e a interface Rust são os de F1 em `9238876`. Nenhuma alteração de produto ou de tolerância.

## T2 e P21 · Uma cavidade, três estratégias

A [entrada](../../../../tests/parity/f2/inputs.mjs) usa `buildBlank` para uma peça de 42 × 18 × 6 mm, 68 triângulos,
cavidade de 35 × 9 mm centrada em 21, 9 e fundo a −2 mm. Fresa plana Ø4, hélice Ø3 quando explícita,
passo de 1,5 mm, profundidade de 2 mm, malha adaptativa, resolução e tolerância de 0,2 mm.
O despachante local `createMCPApplication` recusa escrita sem permissão. Com permissão de teste,
`add_operation` resolve a ferramenta e a cavidade e fornece os padrões auto e híbrido.
Os outros dois controles partem desses mesmos dados. A operação histórica omite os três campos de estratégia,
movimento e hélice. No [editor](../../../../tests/parity/f2/editor.mjs), o portátil offline abre Desbaste 2D,
seleciona engagement e restaura os parâmetros de cada caso via `applyParameterInputs`. O clique real em Calcular
envia o trabalho. O ensaio verifica parâmetros, seleção, resultado e assinatura da saída. A instalação da peça e
dos valores é assistida. Não há servidor MCP externo nem medição de latência do transporte MCP.

| Pedido e efeito | Caminhos | Pontos | Segmentos exibidos | Bytes Mach3 |
|---|---:|---:|---:|---:|
| Legado → flow, 700 cortes | 8 | 942 | 957 | 22.946 |
| Editor → engagement | 4 | 836 | 835 | 22.279 |
| MCP → auto, 52 ciclos trocoidais | 6 | 1.623 | 1.620 | 39.276 |

Conferir [assinaturas por caso](../../../../tests/parity/f2/controls.json). Cada executor foi comparado com
`generate` da origem para o seu pedido. A prova cobre trajetórias, ligações, todos os movimentos simulados,
Mach3 em memória e segmentos visíveis. Uma mutação de +0,01 mm no X do segundo ponto em cópias em memória
foi detectada nos três casos. [B01](BACKLOG.md) permanece aberto. Os campos herdados `adaptiveLoad=1` e
`adaptiveRampAngle=2` não definem a carga e rampa efetivas desse ramo. O planejador em
`src/cam/adaptive/adaptive-2d-roughing.js` L179–199 usa `step=1.5` e `adaptive2dRampAngle=4`.
Não estender a constatação a uma qualificação dos comandos do serviço em F10.

Quatro rodadas, ordem direta e inversa. Por estratégia e host, quatro workers novos e 24 repetições no mesmo
worker da respectiva rodada. Mediana e P95 em ms de `timing.finished - timing.received`. O intervalo
`elapsed` arquivado inclui criação na primeira chamada, transporte e resposta. Node carrega também o suporte do ensaio.
O clique tem quatro amostras por caso no portátil, fora desse laço.

| Estratégia | Node frio | Node quente | Edge frio | Edge quente | Medianas do clique no Edge, despacho / worker / entrega |
|---|---:|---:|---:|---:|---:|
| Legado | 184,63 / 187,98 | 160,25 / 172,32 | 137,30 / 144,80 | 116,10 / 128,70 | 14,90 / 232,85 / 24,00 |
| Engagement | 123,27 / 125,48 | 90,49 / 115,75 | 114,05 / 120,60 | 86,00 / 98,30 | 12,05 / 194,05 / 15,20 |
| Auto | 257,59 / 298,50 | 220,97 / 253,93 | 234,00 / 237,90 | 198,85 / 216,60 | 13,20 / 318,85 / 14,45 |

Despacho vai do clique ao envio. Worker vai do envio ao recebimento. Entrega inclui tratamento, espera do
Playwright, callback de animação e leitura do canvas. O porte destas famílias de cálculo pertence a F5.
Os ensaios originais de trabalhos, navegação e cancelamento conferem ações bloqueadas, descarte de resposta tardia,
conclusão e retorno à reprodução. Manter as [decisões de F1](F1-TAREFAS.md).

## Pares de Faceamento e quadro Rust

Usar o pedido `classic-draft` do [controle real](COMANDO-F0.md), Ø6,5, 1.152 triângulos, 73 passes,
146 pontos, 147 movimentos e 293 fragmentos. Comparar JS → Rust e Rust → JS alternadamente no Windows
e no Edge. Cada rodada tem uma primeira chamada e 200 repetições por braço. `generate` e `preparePathPreview`
no controle. A sonda usa a entrada reduzida já qualificada da F0, o cálculo Rust, a prévia e a transferência
binária. Todos os fragmentos e índices foram conferidos contra o worker, inclusive os buffers f32.
As implementações fazem trabalhos diferentes de preparação e transporte. Os números caracterizam cada
rota da bancada em perfil dev, sem inferir aceleração do aplicativo.

A medição gráfica usa `classic-preview-model` e `classic-preview-paths` com a câmera fixa, 820 × 683,
DPR 1. A execução cronometrada de cada par de camadas inclui gerar novamente o percurso da sonda,
renderizar e ler os dois buffers completos. Validação de tamanho e conteúdo não vazio fora do cronômetro.
O primeiro par de cada rodada é separado dos 24 seguintes. O modo GL solicita WebGL2 na sonda.
Tempo em ms, mediana / P95.

| Host | JS frio | JS quente | Rust frio | Rust quente | Primeiro par gráfico | Pares quentes |
|---|---:|---:|---:|---:|---:|---:|
| Windows x64, Node e Vulkan | 12,831 / 13,168 | 2,701 / 3,485 | 0,647 / 0,703 | 0,502 / 0,575 | 60,99 / 63,67 | 53,25 / 55,62 |
| Edge, JS e WASM WebGPU | 12,75 / 13,80 | 2,30 / 2,90 | 7,25 / 10,60 | 0,40 / 0,70 | 149,15 / 159,80 | 81,45 / 112,80 |
| Edge, WASM WebGL2 | — | — | 6,25 / 6,40 | 0,40 / 0,70 | 271,85 / 275,80 | 111,95 / 130,40 |

## P51 e P52 · Aplicativo de referência

O [ensaio indexado](../../../../tests/parity/f2/rotary.mjs) parte de `rotary-multiple-browser.cjs`.
Usa um bloco 50 × 30 × 20 mm, configuração 34 × 24 e Faceamento nas quatro posições 0°, 90°, 180° e 270°.
O comando calculou 36, 28, 36 e 28 caminhos. A prévia, a gravação na árvore e a leitura após mover a câmera
mantiveram os mesmos bytes de NC em memória. A referência exibe apenas a pose ativa, 0° e 161 segmentos.
Em 3450 × 1757 físicos a 150%, 6.061.650 pixels, o limite de 6 milhões em `path-renderer.js` levou
os percursos a Canvas 2D. Detalhe temporário desligado, sem simulação ativa. P51 exercita
`spaceMouseCamera.setViewMatrix` com matrizes sintéticas de uma volta e confere a matriz lida a cada quadro.

Quatro séries de 24 quadros por estado. Em movimento, submissão 17,6 / 22,0 ms, quadro com leitura
60,45 / 73,20 ms, intervalo entre conclusões 62,7 / 71,6 ms e maior intervalo 100,3 ms.
Em repouso com redesenho, 61,30 / 68,10 ms com leitura e intervalo 62,0 / 68,9 ms.
As séries de intervalos têm 92 observações cada. O primeiro quadro no buffer ampliado teve mediana de 85,85 ms.

O controle complementar [da referência](../../../../benchmarks/path-renderer.md) usa
`viewport-scenarios.mjs 24 '?motionDetail=0'` em WebGL a 1280 × 720. Nos 40 mil segmentos, rotação
12,7 / 16,3 ms, zoom 12,9 / 14,0 ms, reprodução 19,5 / 20,5 ms e entrega 181,1 / 192,8 ms.
O intervalo máximo da entrega após recebimento foi 19,7 ms. A abertura do estoque tomou 218,2 ms na amostra fria.
Os estados finais foram 40 mm³ no Faceamento e 23,073367729489277 mm³ no Paralelo 3D.
Conservar o número de passos. A publicação histórica usa outra duração. Nenhuma soma com #122 ou #123.
Sem medição de apresentação física, driver SpaceMouse real ou cena rotativa Rust integrada. Retomar em F7 e F11.

## Leitura dos dados e limites

O [relatório](F2-DADOS.json) guarda `timing` em ms por série na ordem N, mediana, P95 pelo posto superior,
máximo, menor e maior mediana entre rodadas. A faixa das medianas indica variação observada. Com quatro amostras
frias o P95 coincide com o máximo. `paired` conserva as quatro diferenças entre medianas quentes Rust menos JS.
Frio significa primeira operação de uma instância nova, com host preparado e caches do SO preservados.

`resources` informa número de lotes com processos estáveis, mediana de CPU acumulada em ms nesses lotes
e medianas da memória residente antes e depois em MiB em todos os lotes. A CPU cobre os lotes completos,
incluindo verificação local e transporte. Em Node inclui o executor e seus workers. No Edge considera a árvore
isolada observada por CDP, incluindo processos gráficos. Pode haver memória compartilhada contada duas vezes.
São amostras nas extremidades. Não estimam pico, VRAM ou vazamento. Um lote Edge auto teve troca de processo
e ficou fora da mediana de CPU. No cálculo frio nativo três leituras ficaram abaixo da resolução de 15,625 ms.
A mediana zero nesse caso não indica ausência de consumo de CPU.

| Lote | CPU ms | MiB antes → depois |
|---|---:|---:|
| Sete cálculos auto no Node | 2.429,50 | 260,72 → 317,15 |
| Sete cálculos auto no Edge, CPU em três rodadas | 1.984,38 | 1.092,07 → 1.029,47 |
| 24 pares Vulkan | 1.242,19 | 332,37 → 332,98 |
| 24 pares WebGPU | 1.929,69 | 867,04 → 1.557,35 |
| 24 pares WebGL2 | 2.570,31 | 879,54 → 805,68 |
| Rotativo completo com câmera e repouso | 4.070,31 | 1.279,02 → 2.169,86 |

A medição não substitui tolerâncias nem as recusas. O [ensaio 3D separado](../../../../benchmarks/adaptive-3d-load-benchmark.mjs)
conferiu contorno e engagement em `square`, com 1.555 e 2.296 segmentos, nenhum material removido em G0,
pico lateral de 52° no engagement e tempos de simulação e NC coerentes. O controle 3D não tem esse padrão auto do MCP.
Nenhum arquivo foi enviado a uma máquina.

## Rastreio e reprodução

No [rastreio de F1](F1-RASTREIO.md) o grupo MEDICAO tem 106 registros em 43 arquivos, 36 também com
etiqueta F1. [links.mjs](../../../../tests/parity/f2/links.mjs) verifica os blobs e preserva os IDs em `links`.
As 43 linhas de quatro arquivos da bateria direta incluem grupos e arquivos. As duas referências executadas
à parte são `square` e `viewport`. Para os demais, os dois roteiros de interface seguem em F3, nove fontes
de cálculo em F5, uma de tempo de máquina em F6, cinco de rotativo em F6/F7, uma do renderizador em F7 e
43 registros de comparação e limites em T1/F11, incluindo os 25 casos. A classificação não equivale a executar
cada item. As regressões de PR e integração permanecem condicionadas aos marcos de [AGENTS](../../../../AGENTS.md).

Windows 10.0.26300 x64, Core i7-13620H, 16 processadores lógicos, 16 GB, Edge 159.0.4402.78,
Node 24.21.0, PowerShell 7.6.9, Playwright Core 1.66.1, Rust 1.101.0 e wasm-bindgen 0.2.131.
Adaptadores relatados pelo Edge em `meta.gpu`. O host usa [as dependências existentes](DEPENDENCIAS.md).
Os 183 pares nome e versão do lock além da própria bancada já estão em `native/ui/Cargo.lock`.
Reutiliza wgpu 30.0.2 e pollster 1.0.3 para a leitura fora da tela. O perfil `scene` isolado não
compilou nesta revisão por falta de `operation_status` em `localization.rs` L180 e 197.
Usar `inspector-reopen` como em F1, com suporte de tempo. Conferir a combinação isolada ao retomar a cena.
As advertências de depreciação em cam-core permanecem.

O verificador sem argumentos apenas lê os controles locais preservados. Exige o portátil de F0, os
insumos de `face-command/reference`, `gpu-command`, o índice F1 e as pastas a seguir em `artifacts/131`.

- `f2-BEpI0q` contém entradas, metadados, quatro pares e os binários experimentais. `f2-probe-a9GXKS` é diagnóstico excluído.
- `f2-safety-KgxY2R` contém seis logs da [bateria](../../../../tests/parity/f2/safety.mjs).
  Foram 82 testes diretos e 205 reaproveitados de F1, zero falhas e zero saltos, além dos quatro ensaios separados.
  Os conjuntos não indicam percentual de cobertura.
- Os SHA-256 dos arquivos estão em `meta` e `seals`. Em divergência, manter a pasta original, reproduzir o caso
  em perfil novo na revisão experimental indicada e conservar o último cliente compatível. Nunca substituir o oráculo.

```powershell
node tests/parity/f0-check.cjs
node tests/parity/f1-check.cjs
node tests/parity/f2-check.mjs
```

Para uma nova medição, usar o mesmo checkout da bancada, com as revisões de código e auditor acima.
Executar da raiz com as ferramentas e insumos isolados de F1, sem builds ou outras medições simultâneas.
Parar em qualquer erro. Os scripts criam pastas inéditas. Passar ao verificador os dois novos nomes, sem o
prefixo `artifacts/131/`, na ordem medição e bateria. A saída é um relatório para revisão. Preservar o controle.

```powershell
$env:CARGO_HOME = Join-Path $PWD 'artifacts/cargo'
$env:RUSTUP_HOME = Join-Path $PWD 'artifacts/rustup'
$env:Path = (Join-Path $env:CARGO_HOME 'bin') + [IO.Path]::PathSeparator + $env:Path
$env:CAM_BROWSER = 'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe'
$env:OFICINA_BROWSER = $env:CAM_BROWSER
$env:NODE_PATH = Join-Path $PWD 'artifacts/test-tools/node_modules'
cargo build --locked --offline --manifest-path tests/parity/f2/Cargo.toml --target-dir native/ui/target -j 2
cargo build --locked --offline --manifest-path native/ui/Cargo.toml --features inspector-reopen --target wasm32-unknown-unknown --example scene_web -j 2
node tests/parity/f2/run.mjs
node tests/parity/f2/safety.mjs
node tests/parity/f2-check.mjs f2-BEpI0q f2-safety-KgxY2R
```
