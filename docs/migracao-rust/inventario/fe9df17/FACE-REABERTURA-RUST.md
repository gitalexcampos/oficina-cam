# #131 · Faceamento em duas sessões

[Rotas FRT-01 a 18](FACE-ROTAS-F0.md) · [Fases](FASES.md) · [Prova anterior de salvar](SALVAR-RUST.md)

## O que foi demonstrado

- Código de recálculo `257bb8eed4871a43a74d53ceff96befc4da40c7c`. O projeto v2 sintético aceito tem uma operação XYZ, T1 plana Ø6,5, máquina e malha conhecidas. O leitor restringe a admissão. O comando extrai os 50 campos gravados, confere os dois do porta-ferramenta e usa os 48 restantes para recalcular. Os 17 testes dirigidos passaram, incluindo mudança de malha, porta-ferramenta, máquina, parâmetros e resultado injetado. Conferência do caminho do worker em f64. Não autoriza NC.
- Interface `da985752719d8a5b01f379b2e63f12d1ba46ad4e`. A rodada 2 exercitou Abrir, rolagem e recálculo com cópia arquivada. O primeiro ensaio identificou a falta de glifo. Foi usada Segoe UI Symbol do host, sem redistribuir fontes. A composição do cabeçalho do tablet foi corrigida na rodada 3.
- Código encadeado testado `fc48115a6b577c16b512be69497e3226dec30a3c`. Partida na aba Ferramenta com Ø4, entrada `6,5`, Tab, Calcular, Adicionar, cancelar o nome, Salvar como Controle131, terminar a primeira sessão. A segunda abre, cancela o seletor, abre de novo com a cópia emitida pelo primeiro processo de salvamento, mostra a operação sem resultado, rola até Recalcular operações, recalcula, fecha e devolve o foco ao modelo. As cópias da referência só servem ao comparador. Ausência de download ou de recibo bloqueia a prova.
- Perfis pt-BR, DPR 1. Clássico 1440×900, tablet paisagem 1024×768 e retrato 768×1024. Windows egui_kittest com renderização DX12 e transporte de arquivo em memória, mais Edge 159.0.4402.78 offline descartável com egui/WASM, WebGPU nos dois primeiros e WebGL2 sem API WebGPU no retrato. Eventos de toque emulados, rolagem por roda. No Edge, fluxo de download e releitura IndexedDB real em outra página da origem de teste pelo serviço legado. Abertura pelo input de arquivo e cancelamento mediado em teste quando o Edge não emitiu cancelamento DOM.
- Seis cópias de 114.182 bytes iguais, SHA-256 `09bb77e1db5e9f105d70400233dad1e91a6ee7d1ec097e0e4c354d9d2d317dee`. As três recuperações web após salvar coincidiram. Na segunda sessão, 7 + 8 + 8 estados por alvo, 46 no total, sem divergência nas 72 medidas e 12 textos por estado. Um caminho, 146 pontos, 73 passes, 3 min 48 s na tela. Prévia recalculada idêntica ao controle binário antes de fechar e após o retorno. Verificados 40 rótulos e 14 modelos em dez idiomas. A prova de tela usou pt-BR.
- Referência real `fe9df17`, relatório `artifacts/131/face-reopen/reference/report.json` com SHA-256 `988de4032fbc54babbff4a4b68ec4eee085859b38b03df4c627d29e6d9d7616a`. Evidências locais na mesma raiz em `run-3/measure.json` com SHA-256 `b675f92781ac268dfa18d8ce1e1ea217f0be8e313a25523bd7095ae4cd65d1f4`, `web.json`, `save-web/<modo>/report.json`, `save-native/<modo>/` e `Oficina-CAM-131-FaceReopen-*.png`. Cada par põe a referência à esquerda. As telas são parciais.

## Limites e responsabilidades

O [núcleo de projeto](../../../../native/project/src/face_host/reopened.rs) não depende do host. O [controlador](../../../../native/ui/examples/command_support/reopen.rs) mantém a sessão e coordena [árvore e diálogo egui](../../../../native/ui/src/project_reopen.rs). O [teste Windows](../../../../native/ui/tests/command/reopen.rs) recebe bytes do callback. Na web o [produtor](../../../../tests/parity/face-save-web.cjs) entrega o download ao [seletor](../../../../tests/parity/face-open-host.js). O host aceita só o primeiro Abrir. A cópia mantida após o recálculo é volátil. A mensagem do controle sobre salvamento automático não comprova recuperação durável dessa sessão.

Faltam entrada pelo menu, resolução geral dos campos, seleção independente, cancelamento em andamento, descarte por geração, ações da árvore, outras combinações, múltiplas abas, reedição e salvamento posterior. A cadeia usa um subconjunto isolado, sem qualificar janela de produção, seletor do SO, acessibilidade, toque físico, Android, iPad, instalação, origem de produção ou NC. Retornar ao produto existente se houver divergência. Invalidar somente as provas afetadas e conservar as cópias e oráculos.

## Reprodução dirigida

Na raiz experimental, ambiente isolado conforme [execução](EXECUCAO.md), com Cargo e Rustup locais, Node 24, Playwright resolvido por NODE_PATH, CAM_BROWSER apontando ao Edge e wasm-bindgen 0.2.131. Usar os insumos preservados de project-oracle, save-copy, save-dock, ref-* e face-reopen/reference. Escolher número de rodada inexistente. Os coletores recusam sobrescrita.

```powershell
cargo test --offline --locked --manifest-path native/project/Cargo.toml --target-dir artifacts/131/project-target --features timing -j 2 --lib --test reopen_face --test facing_project --test initial_face --test add_operation
node tests/parity/face-reopen-languages.mjs
$env:OFICINA_UI_EVIDENCE = Join-Path $PWD 'artifacts/131'
$env:OFICINA_REOPEN_RUN = '4'
$env:OFICINA_REGION_FIELDS = Join-Path $env:OFICINA_UI_EVIDENCE ('face-reopen/run-'+$env:OFICINA_REOPEN_RUN)
$env:OFICINA_OVERLAYS = '1'
$env:WGPU_BACKEND = 'dx12'
node tests/parity/face-reopen-check.cjs --prepare
cargo test --offline --locked --manifest-path native/ui/Cargo.toml --features inspector-reopen --test command reopen_saved_face -j 2 -- --nocapture
cargo build --locked --offline --manifest-path native/ui/Cargo.toml --features inspector-reopen --target wasm32-unknown-unknown --example command_web
& 'artifacts/test-tools/wasm-bindgen-0.2.131-x86_64-pc-windows-msvc/wasm-bindgen.exe' --target web --no-typescript --out-dir "$env:OFICINA_REGION_FIELDS" native/ui/target/wasm32-unknown-unknown/debug/examples/command_web.wasm
node tests/parity/face-reopen-check.cjs --web
node tests/parity/face-reopen-check.cjs --measure
```

Interromper a sequência no primeiro erro. Para reconferir só a rodada 3 selada, executar `node tests/parity/f0-check.cjs` sem repetir a compilação.
