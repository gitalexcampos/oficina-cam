# #131 · F5 · Seletor de ferramentas e ciclos do editor

Em 01/01/2027, Alex autorizou retomar os blocos independentes. Entrada limpa
`8c446a3b140413eafd0eabbb1e4da30caa92e23d`, branch `experiment/131-rust-paridade`.
Referência JS `fe9df17bdc9875d3366f924650b79fb10d4da0c5`. O clique em peças da montagem
fixa já estava concluído. Este lote trata da escolha de ferramenta na operação aberta
e das variantes que não exigem gerar um cadastro ou reservar outro T automaticamente.

## Seletor da operação

Código `dc97871f4d96c663513cd727a586fb53fcb18aa4`. Em Passadas,
`src/tools/tool-library.js` monta a lista, conserva a escolha pendente e confere
o registro ao aplicar. `src/app/app.js` define o contexto de montagem, o preenchimento
e a invalidação. No porte, `native/project/src/tooling/operation.rs` separa a lista
da decisão de aplicar. O faceamento pode listar uma esférica e recusar sua aplicação.
A recusa conserva os parâmetros e a prévia. O cadastro de fábrica em polegadas usa
a tradução do tipo e a fração original. Nomes personalizados são literais.

- `native/project/src/machining/editor/tools.rs` associa cada opção ao editor e ao
  registro exibido. O comando usa `Program::use_tool`, a biblioteca vigente e o
  destino original. A seleção é restaurada por ID visível. O número T, por si só,
  não substitui o cadastro salvo. O teste nativo cobre outro editor, alteração e
  exclusão do registro, filtros e confirmação perdida. A foto usa editor próprio.
- `native/ui/src/operation_editor/tools.rs` contém o controle egui compartilhado.
  Apenas **Aplicar ferramenta** despacha o comando. A troca bem-sucedida descarta a
  prévia e a revisão STEP anterior. O host pode fornecer uma biblioteca validada
  por `with_library` e atualizá-la por `refresh_library`. O exemplo isolado usa
  o catálogo de um perfil novo. Não lê nem grava a biblioteca pessoal.
- Ao aplicar T14 ao faceamento, o primeiro ensaio encontrou comprimento livre ausente.
  O JS conserva esse campo vazio. O painel agora mostra as duas medidas de montagem
  e exige preencher a ausente. O ensaio informa 26 mm no exemplo sintético. Nenhuma
  medida padrão foi introduzida. Brocas sem avanço ou RPM também exigem preenchimento.
- A comparação da entrada real usa o mesmo T inicial do portátil em vez do número
  fixo da bancada. Detectou a falta da tradução dos nomes em polegadas, corrigida
  antes do checkpoint. V-carve foi verificado no contexto DXF exigido pelo editor.

## Furação e pré-furo

`e5c35e39313254d18b04611393f2153b1954ae4c` cobre a troca entre simples e profunda
com fresa plana em peça XYZ, retração, passo de furação, Z seguro e avanço axial.
`src/ui/drill-cycles-ui.js` e `src/app/app.js` mantêm a fresa entre esses dois
ciclos. O editor preserva o mergulho explícito, inclusive se ausente ou divergente.
A edição direta do avanço atualiza o mergulho. Trocar o ciclo não concede escolha.

O teste `flat-cycles` abre o portátil, escolhe T1 por clique real, adiciona um centro
manual e calcula três vezes pelos controles da aplicação. Guarda os parâmetros, o
tamanho do bloco, os caminhos, a origem e os limites. O painel Rust recebe uma peça
de mesmo tamanho sem triângulos para esse furo manual. Compara os três resultados
de 4, 1 e 5 passadas. Em cada idioma há duas recusas, primeiro ao restaurar apenas
o vínculo e depois com Z seguro abaixo da retração. O cálculo protegido continua
local e síncrono. O ensaio exige zero consultas ao worker externo.

`04dbaabdf5c6563579805df9c2934e0e89c9875b` cobre a aplicação do macho de corte e do macho de conformação.
`src/ui/tapping-ui.js::fillTapping` retém a altura de partida e limpa a profundidade
medida ao receber o novo cadastro. O controle interno que o cálculo consulta é
`blankConfirmed`. Limpar apenas `tapConfirmed` não removia essa confirmação.
O porte limpa a confirmação e a profundidade, exige a medição e deriva o avanço
sincronizado quando o operador informa o RPM. O ensaio usa o manipulador JS
com campos em memória e o cenário sintético `holes-tap-right`. A referência de
cálculo vem de `generate`. Na troca de alargador ou escareador de furação,
`fillDrillTool` conserva as medidas do pré-furo e desmarca a confirmação.
Dois registros de ensaio adicionais cobrem isso em Rust. A broca usa o avanço de
furação no mergulho conforme `readParameters`.

## Evidência

Cada grupo abaixo percorreu os dez idiomas. Os números de comparações incluem
releituras de prévia e não contam peças distintas. O hash é do JSON dos cenários
produzido pelo roteiro. Não somar execuções repetidas de um mesmo grupo.

| Grupo | Casos | Comparações de resultado | SHA-256 |
|---|---:|---:|---|
| tools | 20 | 70 | `6be92d742468acc46c54596570df3dee07cbd95ceda780fb0ae9e90d44f49730` |
| tool-entry | 10 | 495 campos do portátil no Edge | `6eb0f933b970f5c4f3d507eebf8f599e6bc35b8176e672240e159447e30c46b8` |
| flat-cycles | 10 | 30 | `f44ca9d10407a982a9e785e22f1ac578e5ecd0ac199f32939b20bdd17f3aa008` |
| tool-pilot | 10 | 10 | `7121effa7e93f8ee04abb0da7f6ec9432abbf2be45b28622847f2a1e2b30d3bc` |
| cycles | 19 | 72 | `66d1b2dcce84812e9204f7105437437e29729bd27ba499fa7b8997db833ec419` |
| choices | 32 | 105 | `35cb576000faf8f8ffe1030da01c119dbc7a7e6a8de02b4e6d69e10b9e4bbeb6` |
| threads | 31 | 101 | `00a9fe9a145ec1e03c0e33e66d557b63ac93cdf3a959c6a51a76fc0dfe372606` |
| compact | 10 | 20 | `bc91763c01b6e0088666833c039323f65d338c7b7671cd1cd50e8029595af2cc` |
| step-holes | 10 | 0 | `be80cc53cbee899cfaa3403da9b0ac089bf34df21c0ef669ac1dedfab456a15b` |
| step-matching | 10 | 0 | `406d0f8e71fa6cdbec0abd6d2a2e48ba0088fa29d85465a4d11fcf0e87a55809` |
| step-canvas | 10 | 0 | `fc83fd081a568381fb11854cc573a96dd933f1e715f2d2ed95a7a47003767698` |

Na revisão final do código, o componente egui do Windows percorreu os dez grupos
compartilhados, com 162 cenários. O Edge executou os mesmos grupos em WASM
e mais dez casos de `tool-entry`, total de 172. Esse último roteiro compara
o painel com a interface real do portátil offline. Os 495 campos incluem
legendas, escolha, vínculo, T, valores, avisos e erros. Os grupos `tools`,
`flat-cycles` e `tool-pilot` são novos em ambos os alvos. Os grupos STEP verificam
a interação com a lista, a revisão de altura e o canvas da peça única, sem cálculo.

Passaram 15 testes nativos dirigidos em `operation_editor` (dez roteiros e cinco
testes específicos), a comparação de 192 chaves de catálogo nos dez idiomas e
os sete testes de `tooling`. No JS, passou `tool-library-ui` e passaram os
5 testes de furação plana, 9 de ciclos e 11 de rosqueamento. O compilador ainda
avisa sobre `std::f64::INFINITY` em `cam-core`, fora dos arquivos alterados.
A suíte completa de integração e o fechamento da F5 ficam pendentes.

| Artefato em `artifacts/131` | SHA-256 |
|---|---|
| tool-picker-ui-02/operation_web_bg.wasm | `b7fe978a84fad58b6d4b9d08fa01f97bd0989acabe1a2cecf9677aa91a8329d9` |
| flat-cycle-ui-01/operation_web_bg.wasm | `a9e15c3ebf36e8f3ef2684a4ab9e3150e985c2ed6c918a812a88f43ea700ac03` |
| tool-pilot-ui-01/operation_web_bg.wasm | `ba8b83b3d6abe20de1dc0bfae4adb737d945691a89add320f6509075be4cfaf5` |
| operation_web.js nas três pastas | `70668bfd2284564bd4b6fc2914e806951810b670d393ffc4afc20d3027170dac` |
| selection-geometry-01/machining_web_bg.wasm | `62ad2e31f147336b9e16ffe38558b2589f3ac37e9faf7b05a85b97cbe4c5149e` |
| selection-geometry-01/machining_web.js | `4d901db9d07d7c47c3fa637207642cc7e7c13c510535b91662d67c2ea6a92aa8` |
| default-face/reference/classic-draft.json | `fb7e37e1687792ce72e3b91b68edc2bcafc4410bf7786535f392a348200f3c7b` |

Portátil `portable-output/Oficina-CAM.html` conferido pelo teste com SHA-256
`39e525bd1a78416901a07609ec672aab43c4a3d38dc052c4bd66b210e4e03d49`.

## Reprodução no Windows

Roteiros em [tests/parity/f5](../../../../tests/parity/f5). Rust 1.101.0, egui e
eframe 0.38.1, wasm-bindgen 0.2.131, Node 24.21.0, playwright-core 1.66.1 e
Edge 159.0.4402.78. Sem dependência ou licença nova. Os testes usam os arquivos de
referência já conferidos e as fontes Windows instaladas. Para uma nova compilação
usar uma pasta livre, preservando as três identificadas acima. O comando abaixo
aponta para o código do último lote e reaproveita o worker ordinário inalterado.

```powershell
$env:CARGO_HOME=Join-Path $PWD 'artifacts/cargo'
$env:RUSTUP_HOME=Join-Path $PWD 'artifacts/rustup'
$env:Path=(Join-Path $env:CARGO_HOME 'bin')+';'+$env:Path
$ui=@('--manifest-path','native/ui/Cargo.toml','--features','client','--offline','--locked','-j','1')
$bind='artifacts/test-tools/wasm-bindgen-0.2.131-x86_64-pc-windows-msvc/wasm-bindgen.exe'
$ex='native/ui/target/wasm32-unknown-unknown/debug/examples'
$env:NODE_PATH=Join-Path $PWD 'artifacts/test-tools/node_modules'
$env:CAM_BROWSER='C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe'
$env:OFICINA_REGION_FIELDS=Join-Path $PWD 'artifacts/131/selection-geometry-01'
$env:OFICINA_F5_PANEL=Join-Path $PWD 'artifacts/131/tool-pilot-repro'

$project=@('--manifest-path','native/project/Cargo.toml','--target-dir','native/ui/target',
 '--features','timing,oficina-parity/region-playback','--config','profile.dev.debug=0',
 '--config','profile.dev.incremental=false','--offline','--locked','-j','1')
$ErrorActionPreference='Stop'
if (Test-Path -LiteralPath $env:OFICINA_F5_PANEL) {throw 'Escolha uma pasta nova'}
New-Item -ItemType Directory -Path $env:OFICINA_F5_PANEL | Out-Null
if (Test-Path -LiteralPath "$ex/operation_web.wasm") {
  Copy-Item -LiteralPath "$ex/operation_web.wasm" -Destination "$env:OFICINA_F5_PANEL/operation_web.before.wasm"
}
cargo build @ui --example operation_web --target wasm32-unknown-unknown
if ($LASTEXITCODE -ne 0) {throw 'operation_web'}
& $bind "$ex/operation_web.wasm" --target web --no-typescript --out-dir $env:OFICINA_F5_PANEL
if ($LASTEXITCODE -ne 0) {throw 'wasm-bindgen'}
cargo test @ui --lib -- operation_editor::labels --test-threads=1
cargo test @ui --test operation_editor -- tools:: centers::pilot_after_tool_change centers::flat_cycles centers::xyz_tools centers::xyz_cycles centers::same_cutter_variants centers::thread_pitch_and_tool centers::compact_thread_actions --test-threads=1
cargo test @project --test tooling -- --test-threads=1
node tests/auto/tools/tool-library-ui.test.mjs
node tests/auto/2d/flat-drilling.test.mjs
node tests/auto/2d/drilling-cycles.test.mjs
node tests/auto/2d/tapping.test.mjs
node tests/parity/f5/panels.mjs tool-pilot tools flat-cycles cycles
node tests/parity/f5/panels.mjs tool-entry choices
node tests/parity/f5/panels.mjs compact
node tests/parity/f5/panels.mjs threads
cargo test @ui --test operation_editor -- centers::xyz_step --test-threads=1
node tests/parity/f5/panels.mjs step-holes step-matching step-canvas
```

## Numeração T no programa completo

Em 01/01/2027, `48eb92ea9cd3e32d8a82f28feb6046f423609a6a` acrescentou
`Program::preview_tool_number` em `native/project/src/program/tools/numbers.rs`.
A consulta usa o editor ativo do programa e a biblioteca atual. Não altera a
operação, não reserva T, não escolhe ferramenta, não calcula e não autoriza saída.

O teste `tests/parity/f5/tool-numbers-entry.mjs` abriu um .ofcam sintético pelo
comando de abertura do portátil congelado no Edge offline. Usou o catálogo novo
com 29 registros e cinco operações salvas, na ordem T30, T31 desmarcada, T33,
T10 e T4. A comparação em Windows e WASM recebeu estado e comando separados do
resultado esperado. Conferiu T, vínculo de cadastro, retenção, IDs das demais
operações com o mesmo T e preservação do programa.

- **11 transições pelos controles do portátil** em português. Segundo
  `drill-cycles-ui.js` e `app.js::exampleToolNumber`, as brocas de centro,
  escareamento e alargamento sem cadastro recebem T32 sem vínculo. O retorno
  à profunda usa T4 registrado, mantido entre quebra de cavaco, espera e simples.
  `screw-seat-ui.js` e `app.js::selectSeatTool` passam a T10 para o cone.
  O exemplo explícito de V 90° Ø16 recebe T32 temporário. O retorno ao plano usa T1.
  A comparação inclui os nomes indicados pelo portátil nas trocas para T4 e T10.
- **3 consultas adicionais de catálogo** em `tool-library.js::defaultToolForOperation`.
  Entre brocas de centro T77 e T40 prevalece a primeira registrada. Para V de 90°
  prevalece o maior comprimento de corte e, no empate, a primeira, T65. Sem V
  adequada, a troca comum usa o primeiro T livre apenas no catálogo, aqui T10,
  já presente no programa. O aviso de repetição continua necessário.
- **14/14 por alvo** com `tool_numbers.exe` e `tool_numbers_web` no Edge.
  **5/5 testes Rust** cobrem a própria linha em edição, ordem e seleção das outras
  linhas, fresa plana, contexto, troca de editor, ocupação, exemplo de 90° e o
  primeiro T livre com 500 registros e 20 operações, T521. Ao procurar número
  livre conta-se a própria linha salva. Ao indicar as outras operações, ela sai.

| Arquivo local em `artifacts/131/tool-numbers-01` | SHA-256 |
|---|---|
| tool-numbers.json | `34a2faeb3046875d102401ae5cf3bec7883c76dcd98147a444122a6dc014e76e` |
| tool_numbers.exe | `6d8c91b3e7187f0458847ba8b950b442852993f6446d8911ad1c8d2ba12a0fe5` |
| tool_numbers_web.js | `a5e8cf4923a539ac44651486483dd97e649226b24076925b8c3accca817511a3` |
| tool_numbers_web_bg.wasm | `40a72d38ed295e926c382ef23b4bf0f92208b202d72452ead7444451a8f5f4b4` |

Reutilizar apenas as definições de ambiente, `$project`, `$ex` e `$bind` da seção
anterior. Mesmas versões, licenças e dependências. Não há compilação do painel.
Usar pasta inédita para capturar ou passar `--replay` ao Node para ler uma captura
já feita nessa pasta.

```powershell
$num=Join-Path $PWD 'artifacts/131/tool-numbers-repeat'
if (Test-Path -LiteralPath $num) {throw 'Escolha uma pasta nova'}
New-Item -ItemType Directory -Path $num | Out-Null
$env:OFICINA_NUMBERS=$num
cargo build @project --example tool_numbers
if ($LASTEXITCODE -ne 0) {throw 'Windows'}
cargo build @project --example tool_numbers_web --target wasm32-unknown-unknown
if ($LASTEXITCODE -ne 0) {throw 'WASM'}
& $bind "$ex/tool_numbers_web.wasm" --target web --no-typescript --out-dir $num
if ($LASTEXITCODE -ne 0) {throw 'wasm-bindgen'}
Copy-Item -LiteralPath 'native/ui/target/debug/examples/tool_numbers.exe' -Destination "$num/tool_numbers.exe"
node tests/parity/f5/tool-numbers-entry.mjs
if ($LASTEXITCODE -ne 0) {throw 'paridade de T'}
cargo test @project --test tool_numbers -- --test-threads=1
```

## Programa do setup no editor em 02/01/2027

O [lote seguinte](F5-PROGRAMA-T.md) comprovou o aviso e as trocas no componente
com as linhas do programa. O limite abaixo descreve a etapa anterior à integração
do retrato do setup. A conexão ao cliente completo continua pendente.

## Limites e continuação

A bancada usa um editor de operação isolada no Windows e `operation_web` no Edge.
O estoque do exemplo, os cadastros de fábrica e os casos sintéticos não comprovam
a integração de um projeto real. Não foram exercitados instalação, tablet, máquina,
armazenamento pessoal, gerenciamento completo da biblioteca, conversão de unidades
no seletor, aviso completo de T no painel Rust ou o cliente completo de F3.

O editor isolado em `native/project/src/machining/editor.rs` abre um programa
vazio ou só com a linha atual. Nessa condição perderia T30 e T31 do exemplo.
Antes da troca automática de família de broca e do alojamento cônico, integrar
o programa completo do setup ativo e sua biblioteca. Validar o aviso em dez idiomas
com a assinatura da ferramenta, o pós e a pausa manual. Testar também a geometria
do exemplo, a perda de confirmação e as recusas. Escolha automática não vale como
clique em Aplicar. Nenhum controle novo foi habilitado neste lote.

F5 aberta. [Pausa dos 31](F5-PAUSA-31.md) e
[verificação independente de material](F5-VERIFICACAO-MATERIAL.md) preservadas.
Sem reabrir os 19 círculos ou os 12 desbastes. As duas hélices seguem comprovadas
apenas no editor. B20, B22, revisão 5 e o bloqueio de exportação continuam em vigor.
Não houve alteração do planejador, publicação, mudança na main ou início de F6.
