# F3 · Cliente integrado da amostra XYZ

[Execução](EXECUCAO.md) · [Critérios](FASES.md) · [Matriz de origem](FACE-ROTAS-F0.md) · [Dados e hashes](F3-DADOS.json) · [Verificador](../../../../tests/parity/f3-check.mjs)

**Marco técnico local de 01/01/2027.** O mesmo cliente egui abriu o exemplo sem operações e completou o fluxo
de Faceamento até o recálculo nos dois alvos e três layouts. O aceite cobre essa amostra integrada. Os programas atuais
continuam ativos. Não há aprovação de fabricação, de distribuição ou da matriz integral de produto.

- Referência `fe9df17bdc9875d3366f924650b79fb10d4da0c5`, árvore `b247fbc2412982829aac6b6c11b4ecfbd233cd3a`.
  Entrada limpa em `421d3c7613fb3ec059c7970e2b550d9ef6e1e2d0` na `experiment/131-rust-paridade`.
- Código testado `60e5a819665591bcb7e3d685b5831e7c5edeabf2`. Inclui o acesso opcional à malha
  em `3f23a67` e o controlador e as revisões de câmera em `3284c54`. Auditor e relatório em
  `2a5e9c5f55ae79eaf0d024bf6acc27464f91cb16`. SHA-256 do JSON em LF
  `1910e06a1de0284ddc7d54f5aa6bed86879158de142e7a86b5c4d9bfa9665699`.
- O produto, os testes de origem, os verificadores anteriores e as versões fixadas permaneceram intactos.
  A equipe de execução dividiu domínio, navegação e geometria. A revisão cruzada de rotas levou à conferência
  da revisão de câmera, do foco de Cancelar, das duas entradas na linha pendente e da troca de layout.
  A revisão independente de produto e o uso físico continuam em F11.

## Como o cliente trabalha

O [controlador](../../../../native/project/src/face_host/client.rs) usa o programa e o controle de edição da F1.
O [cliente](../../../../native/ui/examples/command_support/client.rs) recebe eventos, desenha a árvore, o inspetor,
o estado do cálculo e a cena. O arquivo inicial vem de `project-oracle/sample/<layout>-before.ofcam`,
validado por hash. A bancada `save-dock` fornece o enquadramento e os triângulos originais da vista.
A cena refaz a projeção, as guias e os segmentos a partir do estado do cliente. A seleção XY parte da malha do
exemplo. Os arquivos de resultado do portátil ficam com os comparadores.

O [exemplo de Windows](../../../../native/ui/examples/client_windows.rs) e a
[entrada web](../../../../native/ui/examples/command_web.rs) ligam o mesmo `CommandProbe::start_client` ao eframe.
No Windows o executável abre e grava somente nomes admitidos em `artifacts/131/client-copies`, sem substituição.
Confere principal e recuperação por releitura. A automação Windows usou eventos de egui_kittest e a porta de
arquivos em memória. O teste do adaptador gravou em disco, verificou recibo, colisão, nomes inválidos e recuperação
em sessão nova. O executável foi compilado. Não houve operação manual da janela ou de um seletor nativo.
Na web o driver serve recursos locais interceptados em `http://127.0.0.1:18447`, sem rede, em perfil descartável.
O prompt, o download, a nova página, a leitura de IndexedDB e o seletor de arquivo do Edge foram efetivos.
O host reutiliza as pontes de teste de abertura e gravação. Essa origem não instala nem atualiza uma PWA.

## Rastreio dos fluxos

As linhas abaixo herdam os IDs de botão, evento, campo, estado e teste da [matriz FRT](FACE-ROTAS-F0.md).
Os casos Windows estão em [client.rs](../../../../native/ui/tests/command/client.rs), [languages.rs](../../../../native/ui/tests/command/languages.rs)
e [navigation/tests.rs](../../../../native/ui/examples/command_support/navigation/tests.rs). No navegador estão em
[web.cjs](../../../../tests/parity/f3/web.cjs), [variants.cjs](../../../../tests/parity/f3/variants.cjs) e
[area.cjs](../../../../tests/parity/f3/area.cjs).

| IDs | Origem e ação | Resultado e limite |
|---|---|---|
| P02, V-TAB | `workspace.js`, `tablet.js`, `tablet-shortcuts.js`. Alternar o grupo, fixar e remover atalho, recolher e retomar a edição. | XYZ abre as operações da amostra. Indexado e contínuo mudam o grupo sem reinterpretar caminhos e ficam indisponíveis para cálculo. Extensões indisponíveis até F10. Preferência forçada e automática, largura 1440 → 880 → 1440 com campo em foco. O cliente web lê o ponteiro primário. Mudança física e teclado virtual ficam em F11. |
| P03, P04, V-MENU | Tab e Shift+Tab, corpo da operação, botão do tablet, clique secundário, Shift+F10, Menu, Home, End, setas e Escape. | Ancoragem na borda, guarda de edição, retorno de foco à linha, ao modelo ou a Cancelar. Perfil escuro do espaço de trabalho. Os dois temas do componente de menu foram testados separadamente. 114 chaves × dez idiomas contra o resolvedor original, glifos, 40 mensagens compostas, 70 rótulos e troca dos dez idiomas no Edge clássico. IME, leitor de tela, ampliação real, caneta e múltiplos monitores ficam em F11. |
| P49, V-XY | `RUN-165665D8B2E4`, oito estados em [xy-reference.cjs](../../../../tests/parity/f3/xy-reference.cjs). | Contorno 3D em Z, malha inclinada, dois cantos, Escape e retomada, painel restaurado sem clique atravessando, inclinação 20–90°, recusa sem confirmar desbaste, cálculo e retorno. Somente a amostra de seleção e percurso, sem adicionar Contorno ao documento. |
| FRT-01–04 | `diameter.cjs` e os controles de F0. Começar sem salvar → Operações → Faceamento → Ferramenta → Ø4 → `6,5` → Tab → Calcular. | Foco em Número de cortes, 6,5 mm, 73 passes, 146 pontos, 147 movimentos e 293 segmentos. Prévia transferida de 22.605 bytes idêntica à de origem em cada alvo. O buffer de desenho de F0 é uma representação distinta. |
| FRT-05–08 | Adicionar com e sem cálculo, editar e recusar `1/0` tanto ao adicionar como ao calcular. | Erro com foco no comando, contagem e caminho vazios, operação confirmada preservada. Adição calculada com 50 parâmetros e pendente com 53. A variante de duas linhas usa a pendente de ID 2. A inclusão isolada de ID 1 já tem controle em F0 e teste de domínio. |
| FRT-09–11 | Seleção de F1, ativação pelo corpo e por Editar, Descartar, mover e remover. | Ocultar e restaurar a prévia, `1/4 in` → 6,35 mm conferido contra `command/<layout>-edit.oracle`. Duas entradas no mesmo ID pendente, Atualizar indisponível sem mudança, troca da ordem e recálculo da linha restante. |
| FRT-12–15 | Cancelar o nome, voltar de Salvar a Abrir pelo teclado e salvar `Controle131.ofcam`. Reabrir o arquivo emitido em sessão nova. | Cancelar mantém revisão e sujeira. Recibo válido limpa a alteração. ID 1 pendente, sem caminho após abrir. A web recusou `result.paths` injetado sem trocar o conteúdo. Recalcular reproduziu os bytes da prévia, Fechar devolveu o foco ao modelo. |
| V-CALC e amostra de FRT-16 | `RUN-60D870E6C802`. Retenção da resposta, navegação, comandos e menu bloqueados, Escape e Enter, cancelar, entregar tarde, repetir e fechar. | O cliente invalidou a entrega cancelada, preservou o caminho válido anterior e aceitou novo cálculo. Navegar altera a revisão do documento e conserva o trabalho CAM. A segunda cópia web `Vista131.ofcam` restaurou a câmera e manteve modelo e operações. Cálculo síncrono em memória com publicação em quadro posterior. Não houve interrupção paralela do núcleo. Executor efetivo em F5 e chat em F10. |

## Resultados por alvo

DPR 1, tamanhos lógicos em pixels, mouse no clássico e toque emulado nos dois tablets.
Em Windows x64, DX12 usou Microsoft Basic Render Driver por software, versão 10.0.26100.10248.
O Edge 159.0.4402.78 não identificou nome e driver do adaptador WebGPU. Em retrato,
a bancada desativou a API WebGPU naquele perfil e selecionou WebGL2 sobre ANGLE, Intel UHD Graphics D3D11.
Todos os registros indicam limite 2D de 16.384 no adaptador e 8.192 no dispositivo.
O relatório `cargo tree -e features` contém as duas features web. Os caminhos e a peça foram desenhados.
Não se deduz aceleração por hardware dos testes automáticos.

| Layout | Edge | Estados Windows / Edge | Facetas XY | Passes | Pontos | Descartes |
|---|---|---:|---:|---:|---:|---:|
| 1440 × 900 | WebGPU | 21 / 57 | 229 | 116 | 1.198 | 474 |
| 1024 × 768 | WebGPU | 21 / 43 | 213 | 116 | 1.199 | 466 |
| 768 × 1024 | WebGL2 | 21 / 43 | 255 | 116 | 1.211 | 453 |

As diferenças entre tamanhos já aparecem no portátil. O limite de 0,15 mm vale exclusivamente para apontar
18 e 54 mm. O comparador exige os cantos da referência por tamanho, todos os comprimentos e pontos do percurso
em f64 little-endian, as contagens e os descartes. As duas coletas originais coincidiram. O caso clássico
a 900 px complementa a entrada original a 860 px. A perda de 0,29 px em Y no evento de mouse inteiro alterou
o conjunto de facetas durante o desenvolvimento. O cliente lê a posição fracionária do PointerEvent real
apenas para o clique confirmado pelo egui. Os controles e as tolerâncias foram mantidos.
A inclinação usa fresa esférica Ø4, haste Ø4, porta-ferramenta Ø28 a 40 mm, passo de 0,4 mm e segurança de 0,008 mm.
A comparação desse caso não qualifica as demais variantes de Contorno.

A cópia de 114.182 bytes tem SHA-256 `09bb77e1db5e9f105d70400233dad1e91a6ee7d1ec097e0e4c354d9d2d317dee`
nos seis fluxos. Só o exemplo XYZ G54, Mach3, sem fixadores e com a operação T1 Ø6,5 calculada
é admitido para o intercâmbio nesta bancada. Há edição e prévia nos diâmetros qualificados de 4, 6,35 e 6,5 mm.
Na cópia com navegação, seis números da vista são validados à parte. O leitor estrito de F1 verifica todo o resto
e o cliente compara os bytes finais antes de trocar a sessão. O mesmo arrasto e a roda mudam a posição, o zoom
e a revisão. No controle original de nove operações, yaw terminou em −0,2599999999999999 e o primeiro registro
mostrou revisão 8. No cliente com uma operação, yaw foi −0,26 e revisão 6. Eventos são agregados por quadro,
com zoom igual a 1,0832870676749586. Não se reivindica identidade da sequência de eventos ou da renderização.
As trajetórias CAM permaneceram idênticas.

## Evidências locais e cobertura complementar

Todas as pastas abaixo estão sob `artifacts/131`. O [JSON](F3-DADOS.json) identifica entradas, arquivos,
versões, hashes por layout e o resumo SHA-256 dos pares ordenados de nome relativo e hash de arquivo.
Os binários, documentos de ensaio e capturas ficam locais. Só as execuções finais entram no relatório.

- `f3-08` contém 191 arquivos, inclusive 63 capturas Windows e 58 do Edge, estados, dados dos adaptadores,
  cópias, prévias, percursos, logs e o módulo WASM. Nove testes de integração Windows passaram.
  Repetição dirigida após formatar apenas o teste de navegação, quatro casos, e dez do exemplo desktop.
  Há sobreposição entre os testes de componente dos dois executáveis.
- `f3-xy-35189db51bd443e39073d9885518f3d4` e `f3-xy-ijbpxz` guardam as entradas do portátil.
  A primeira inclui ainda o log do roteiro de geometria. O verificador confere as duas séries.
- `f3-safety-sTahim` contém os logs de [checks.cjs](../../../../tests/parity/f3/checks.cjs).
  Passaram 44 testes do núcleo, 71 de edição, navegação e preferências, 56 do projeto, 32 da biblioteca de UI
  e dez do exemplo desktop. O lote crítico original de 205 testes passou sem falhas ou saltos, incluindo geometria,
  percurso, colisão, estoque, simulação, retração, pós, G-code e integridade. `RUN-CA45B9BBFB2E` passou nos
  três layouts originais com rascunhos v54. `RUN-60D870E6C802` também passou no legado.
- `f3-origin-f1ba4ad081b34ea6a0b6a701750c6a0a` guarda `RUN-75929F81137D`, dez cenários do original
  com 1 a 50 linhas, malha demo e 80k, uma repetição funcional. O cliente Rust foi conferido com uma e duas linhas.
  `RUN-3A57C8E1A8A8`, registro atribuído a F3 em [F1](F1-RASTREIO.md), passou no site e portátil originais
  nas oito combinações de exibição e saída em mm/in. Foram 111 movimentos em cada caso. No sucessor, confrontar
  [P05](F1-PREFERENCIAS.md), `native/tests/preferences.rs` e a edição em polegadas de F3. A troca de unidades
  do documento geral e a sequência completa de simulação e NC ainda dependem de F4–F6.

## Conferência e reprodução

Node 24.21.0, Playwright Core 1.66.1, Rust 1.101.0, wasm-bindgen 0.2.131, eframe e egui 0.38.1,
wgpu 30.0.2. As dependências e licenças continuam as dos manifestos e arquivos de bloqueio já inventariados.
Nenhuma biblioteca nova. Segoe UI, Arial, Segoe UI Symbol e Microsoft JhengHei são lidas da instalação Windows.
A primeira sequência só confere as provas existentes. O verificador F1 exige literalmente o código Rust anterior.
Passou na entrada, acusou a alteração esperada de `native` e `cam-core` sobre F3 e passou novamente
na cópia local esparsa de `421d3c7` com as provas históricas, sem mudar o verificador.

```powershell
node tests/parity/f0-check.cjs
Push-Location artifacts/131/f3-historical
try { node tests/parity/f1-check.cjs } finally { Pop-Location }
node tests/parity/f2-check.mjs
node tests/parity/f3-check.mjs
```

Para outra rodada, partir da raiz da revisão testada, conservar as provas de F0, o portátil, o site,
os controles XY e os caches locais. Reservar uma pasta nova. Interromper em erro e preservar os logs.
O verificador do marco continua vinculado à rodada selada.

```powershell
$env:CARGO_HOME = Join-Path $PWD 'artifacts/cargo'
$env:RUSTUP_HOME = Join-Path $PWD 'artifacts/rustup'
$env:Path = (Join-Path $env:CARGO_HOME 'bin') + [IO.Path]::PathSeparator + $env:Path
$env:NODE_PATH = Join-Path $PWD 'artifacts/test-tools/node_modules'
$env:CAM_BROWSER = 'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe'
$env:OFICINA_BROWSER = $env:CAM_BROWSER
$env:OFICINA_UI_EVIDENCE = Join-Path $PWD 'artifacts/131'
$env:OFICINA_OVERLAYS = '1'
$env:WGPU_BACKEND = 'dx12'
$env:OFICINA_REGION_FIELDS = (New-Item -ItemType Directory -Path (Join-Path $env:OFICINA_UI_EVIDENCE ('f3-' + [guid]::NewGuid()))).FullName
$evidence = $env:OFICINA_UI_EVIDENCE
$env:OFICINA_UI_EVIDENCE = (New-Item -ItemType Directory -Path (Join-Path $env:OFICINA_REGION_FIELDS 'geometry')).FullName
try { node tests/browser/operation-ui-benchmark-geometry.cjs } finally { $env:OFICINA_UI_EVIDENCE = $evidence }
node tests/parity/f3/xy-reference.cjs
node tests/browser/unit-equivalence.cjs
node tests/browser/operation-ui-benchmark.cjs 1
node tests/parity/f3/checks.cjs
cargo build --offline --locked --manifest-path native/ui/Cargo.toml --features client --example client_windows -j 2
cargo test --offline --locked --manifest-path native/ui/Cargo.toml --features client --test command -j 2 -- client_ navigation:: command_support::xy --nocapture --test-threads=1
cargo build --offline --locked --manifest-path native/ui/Cargo.toml --features client --target wasm32-unknown-unknown --example command_web -j 2
& 'artifacts/test-tools/wasm-bindgen-0.2.131-x86_64-pc-windows-msvc/wasm-bindgen.exe' --target web --no-typescript --out-dir $env:OFICINA_REGION_FIELDS native/ui/target/wasm32-unknown-unknown/debug/examples/command_web.wasm
node tests/parity/f3/web.cjs
```

Para uso manual posterior, `cargo run --offline --locked --manifest-path native/ui/Cargo.toml --features client --example client_windows -- classic`
ou `node tests/parity/f3/web.cjs --interactive classic` com as variáveis da rodada compilada.
Também aceitam `landscape` e `portrait`. As entradas manuais não foram ensaiadas. Para retornar,
fechar a janela ou o perfil, conservar as cópias isoladas e usar o aplicativo atual. Nenhuma associação ou
configuração do produto mudou. Há avisos de código de bancada sem uso e de API depreciada. O único desvio de
rustfmt no conjunto ampliado está na ordem preexistente dos símbolos de timing em `cam-core/src/lib.rs` linha 22.

## Próximo marco e restrições

F4 deve começar pela leitura de versões, identidade, rascunhos v54, estoque e recuperação sob falha, com
P01, P06–12, P50, V-REC e FRT-12–14/17–18. Preservar os bytes e a autoridade de sessão em arquivos e abas.
F5 trata as 18 operações e a interrupção efetiva do executor. F6 valida a sequência, simulação e NC da candidata.
Esses serviços continuam indisponíveis nesta interface, inclusive quando as mensagens preservadas do legado sugerem
Simular. Não houve conexão com máquina. F7–F9 tratam a cena geral, perda de dispositivo, hospedeiros,
PWA instalada, demais painéis e variantes. Serviços, chat e plugins executáveis apenas WASM ficam em F10.
Não se executou a suíte integral do produto nem a qualificação física de F11. A atualização pública de F2 e F3
continua pendente de autorização específica de Alex. Não houve tentativa de publicação neste turno.
