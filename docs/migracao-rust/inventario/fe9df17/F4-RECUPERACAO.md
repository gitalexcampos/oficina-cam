# F4 · P09, V-REC e contratos de gravação de P06, P07 e FRT-18

[Execução e revisão testada](EXECUCAO.md) · [Critérios](FASES.md) · [Controle de falha em F0](RECUSA-SALVAR-F0.md)

Referência `fe9df17bdc9875d3366f924650b79fb10d4da0c5`. Em 01/01/2027 o lote dirigido no Windows
passou em 12 testes originais do Node e 14 [casos Rust](../../../../native/project/tests/recovery.rs).
O Edge offline executou o mesmo contrato em WASM, com dois contextos de página concorrentes na mesma origem
e um reinício do processo. Essa prova de armazenamento complementa o fluxo de interface.

## Fronteiras

- [Índice e cópia](../../../../native/project/src/recovery.rs) preservam o documento como texto UTF-8 opaco
  até a validação de abertura. O índice v1 só contém metadados e o ponteiro de cópia mais recente.
  Ler a entrada anterior às abas não a migra. O limite de 10.000 admite substituição.
  Com 10.001 só é possível reduzir por remoção explícita de um ID existente. Identificador duplicado,
  ponteiro ausente, data negativa e excesso além desse caso impedem publicar o índice.
- [Salvamento automático](../../../../native/project/src/recovery/autosave.rs) recebe o relógio e a revisão.
  O hospedeiro agenda o prazo de 4 s após a última edição, limitado a 30 s após a primeira, e serializa a gravação.
  Falha não arma repetição contínua. Interromper ou abrir outra sessão invalida o recibo em trânsito.
- [Fila de escrita](../../../../native/project/src/recovery/writer.rs) separa a identidade do pedido
  dos vínculos locais. A abertura explícita pode pedir edição uma vez. Recusar mantém leitura disponível.
  Cada escrita vinculada consulta novamente a autorização. Só o comando explícito pode pedir permissão.
  O arquivo conta como salvo ao concluir o fechamento. Falha na escrita ou fechamento solicita aborto.
  Se Salvar como falha, a recuperação usa o nome, conteúdo e vínculo anteriores. A sessão precisa continuar
  atual para salvar a recuperação e para anunciar o resultado.
- [Desktop](../../../../native/project/src/recovery/desktop.rs) usa um perfil privado sob diretório confiável.
  A trava local cobre leitura, validação e publicação entre instâncias. Cada chave usa arquivo temporário
  sincronizado e substituição na mesma pasta. Como em `src/desktop/desktop.js`, a gravação publica primeiro
  a cópia e depois o índice. Ao remover, o índice vem primeiro. A falha do segundo passo pode deixar uma
  cópia independente fora do índice, recuperável por ID. Não há atomicidade conjunta desses dois arquivos.
  Vínculos locais não concedem acesso nem entram no documento. A bancada recusa troca de identidade por
  grafias de um mesmo arquivo no Windows.
- [WASM](../../../../native/project/examples/recovery_web.rs) determina as ações dentro da transação.
  O [adaptador](../../../../tests/parity/f4/recovery-store.mjs) executa a API de arquivos e o IndexedDB
  `oficina-cam-project-recovery`, versão 1, loja `projects`, chaves `latest`, `tab:<id>` e `recovery-index`.
  O navegador clona os vínculos válidos. A confirmação de gravação só ocorre ao concluir a transação.

## Teste de origem e sucessor

| Origem no [inventário](TESTES-F0.csv) | Controle nesta rodada |
|---|---|
| ARQ-D84FC9217104 e `tests/helpers/recovery-index-cases.mjs` | Limite de 64 MiB em UTF-8 na validação Rust, nomes e IDs, recuperação pré-abas, ponteiro nulo, registros inválidos, empate estável, fila, prazo, geração, falha e nova tentativa. Corrida pela última vaga no disco e no IndexedDB. |
| ARQ-DA47C0C0ECFF e ARQ-0A27E78769CF | Publicação e remoção por chave, reinício, bloqueio real de substituição no Windows, novo pedido após falha. Os testes de transporte IPC originais passaram. O cliente nativo usa escrita direta. O transporte legado de blocos Tauri continua no host original. |
| TST-DED881D64CEE, TST-8F54B3C9F4BC e TST-38FEEB905609 | Ordem da fila, falha de Salvar como, mudança de sessão antes da escrita, após fechar e durante recuperação. No Edge o pedido 7 aguardou fechamento, o 8 abortou e o 9 foi salvo. |
| TST-CC90A65E0D50 e TST-9396E2A3ADBD | A origem passou. O teste Rust de mensagens distingue arquivo, recuperação e falhas por destino. O [controle de idiomas](../../../../tests/parity/f4/recovery-status.mjs) conferiu seis chaves Rust e cinco mensagens compostas em dez idiomas contra o gravador e o resolvedor originais. A UI fornece o horário local. A comparação da malha e da impressão digital STL cabe ao consumidor de importação. |

No Windows, duas instâncias disputaram a vaga 10.000. Uma gravou, a outra recebeu `RECOVERY_INDEX_FULL`
antes de escrever o corpo. O teste de interrupção bloqueou separadamente a substituição da cópia e do índice.
A releitura do último projeto válido passou pelo leitor estrito de F3, retornou pendente e, com `host`,
recalculou os 147 movimentos e reproduziu os 293 segmentos.

O [ensaio Edge](../../../../tests/parity/f4/recovery.cjs) leu com Rust a cópia original, abortou uma substituição
após a primeira gravação IndexedDB, encerrou e reiniciou o navegador no mesmo perfil temporário.
O leitor JavaScript confirmou a nova cópia de Rust e o vínculo pelo próprio navegador. O ensaio escreveu
também em arquivo real no sistema privado da origem (OPFS). A recusa de permissão e a falha do fechamento
foram injetadas na API do arquivo. A disputa entre abas teve duas escritas pelo vencedor e zero pelo outro.
A remoção interrompida de um índice com 10.001 preservou a cópia. A repetição explícita recuperou 10.000 entradas.

Prova local em `artifacts/131/f4-recovery/proof-wbmxR4/result.json`,
SHA-256 `c3aef0cc7a8366f10b55bd112d293f41126eb56cba1573a5394e0f97c867c062`.
Módulo WASM `6982d5b90e100f8f0ffa8ab12ce858971c860c47bc4fe143e37773a4a36c11c2`.
A cópia de 114.182 bytes manteve SHA-256 `09bb77e1db5e9f105d70400233dad1e91a6ee7d1ec097e0e4c354d9d2d317dee`.
O módulo isolado foi medido antes da adição do formatador de mensagens, conferido no Windows e no controle de idiomas.
Perfil descartado após fechar o navegador. Nenhuma permissão do operador foi usada.

A execução integrada final está em [F4-PROJETOS](F4-PROJETOS.md). Repetiu a prova de reinício,
disputa e falhas no SHA testado, com o módulo final e o formatador. O relatório anterior
fica identificado acima para distinguir as duas medições.

## Reprodução

Node 24.21.0, Rust 1.101.0, wasm-bindgen 0.2.131 e Playwright Core do cache da F3, Edge 159.
Sem biblioteca adicional. Usar a cópia local selada em `artifacts/131/f3-08/native-classic/Controle131.ofcam`
e a entrada `project-oracle/sample/classic-before.ofcam`. Partir da raiz experimental, com pasta nova para o WASM.
Verificar o código de saída de cada comando antes de continuar.

```powershell
$env:CARGO_HOME = Join-Path $PWD 'artifacts/cargo'
$env:RUSTUP_HOME = Join-Path $PWD 'artifacts/rustup'
$env:Path = (Join-Path $env:CARGO_HOME 'bin') + [IO.Path]::PathSeparator + $env:Path
$env:NODE_PATH = Join-Path $PWD 'artifacts/test-tools/node_modules'
$env:CAM_BROWSER = 'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe'
$env:OFICINA_RECOVERY_FIELDS = Join-Path $PWD ('artifacts/131/f4-recovery-' + [guid]::NewGuid())
node --test tests/auto/desktop/desktop.test.mjs tests/auto/desktop/recovery-transport.test.mjs `
  tests/auto/projects/project-persistence.test.mjs tests/auto/projects/project-writer.test.mjs
cargo test --locked --offline -j 1 --manifest-path native/project/Cargo.toml --features host --test recovery -- --test-threads=1
cargo build --locked --offline -j 1 --manifest-path native/project/Cargo.toml --target wasm32-unknown-unknown --example recovery_web
& 'artifacts/test-tools/wasm-bindgen-0.2.131-x86_64-pc-windows-msvc/wasm-bindgen.exe' --target web --no-typescript `
  --out-dir $env:OFICINA_RECOVERY_FIELDS native/project/target/wasm32-unknown-unknown/debug/examples/recovery_web.wasm
node tests/parity/f4/recovery.cjs
node tests/parity/f4/recovery-status.mjs
node node_modules/typescript/bin/tsc --noEmit --allowJs --checkJs --target esnext --module esnext --moduleResolution bundler `
  --noImplicitAny false --strict --skipLibCheck tests/parity/f4/recovery-store.mjs
rustfmt --edition 2021 --check native/project/src/recovery.rs native/project/tests/recovery.rs native/project/examples/recovery_web.rs
```

Os testes não simulam queda de energia, migração de um perfil real, diálogos do sistema, revogação física,
PWA instalada ou tablet físico. Os perfis de produto, vínculos do host e qualificação física seguem em F8/F11.
O limite de nomes usa unidades UTF-16 sem criar substituto isolado na última posição.
O acervo, os controles JS e os arquivos `.ofcam` do operador permaneceram intactos.
Para retornar, encerrar a bancada, conservar as provas locais e continuar com a instalação atual.
