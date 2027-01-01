# #131 · F1 · P18 e P48 · Biblioteca, materiais e importação Fusion

[Critérios da fase](FASES.md) · [Histórico da interface](FERRAMENTAS-F0.md) · [Execução e revisão testada](EXECUCAO.md)

## Responsabilidade do núcleo

O módulo [tooling](../../../../native/project/src/tooling.rs) compartilha estado e comandos em Rust nos dois alvos.
Os dados nominais das 29 ferramentas, nomes de operações e vocabulário Fusion vêm da referência `fe9df17`.
`tests/parity/f1-tools-data.mjs` exige a mesma origem e confere o catálogo sem regravá-lo.
O aplicativo Rust só lê o catálogo incorporado. As propostas, validações e conversões são calculadas em Rust.

- `Library::open` lê cópias de ferramentas v1, presets v1 a v4 e controle de migração T3.
  `seed_defaults` e `migrate_cutting` recebem as marcas de instalação. O host deve gravar primeiro os dados válidos
  e só depois as respectivas marcas. Usar `factory` apenas para perfil novo. A seleção padrão serve a uma operação nova.
- Ao editar, passar o cadastro exibido em `save_tool`, `delete_tool` ou `copy_tool`. O host fornece um ID novo ao criar.
  A cópia preserva o vínculo por ID. O número T pertence à entrada da operação e deve ser separado dos parâmetros ao
  entregar a alteração a `Program`. Os dados de uma operação salva não acompanham mudanças da biblioteca.
  Os fatos da montagem e família vêm do editor e do host. A escolha consciente de mergulho é independente.
- `sync` sincroniza os materiais e avalia a revisão pela geometria. `save_preset` exige identidade e par ferramenta/material
  estáveis. Perfis personalizados continuam existindo se o operador excluir a ferramenta.
  `preview` não altera a operação. `PresetPreview::apply` confere novamente os campos e a proposta antes de devolver
  a edição da operação ativa. O editor invalida o resultado e controla a revisão. A aprovação de usinagem permanece separada.
- `import_file` confere tipo, tamanho, geometria, unidades por linha, GUID, duplicatas e conflitos. Preserva os números
  T reservados e os presets de ferramentas excluídas. Monta os dados em cópia privada, valida e relê antes de publicar.
  A função de gravação do host informa sucesso, `storage` depois de reversão ou `restore` se a reversão falhou.
  A memória da biblioteca não é trocada depois de falha. O formato do projeto não foi alterado.

## Entrada e comparação

Em 01/01/2027, Edge 159.0.4402.78, ambiente descartável offline, pt-BR, clássico 1440 × 900, DPR 1.
O [ensaio de entrada](../../../../tests/parity/f1-tools-entry.mjs) verifica o SHA-256 do portátil preservado,
`39e525bd1a78416901a07609ec672aab43c4a3d38dc052c4bd66b210e4e03d49`.
Abriu o exemplo pelo comando Continuar, entrou em Faceamento e em Passadas, abriu Gerenciar biblioteca e escolheu
Importar. O seletor recebeu o JSON Fusion sintético de ¼ de polegada. A T1 ocupada permaneceu intacta.
O cadastro entrou como T30, Ø6,35 mm, três cortes, corte útil 12,7 mm, comprimento livre 25,4 mm e haste 6,35 mm.

O teste salvou avanço 733 no perfil de Faceamento. Paralelo continuou com 635.
Usar na operação copiou 635. Selecionar o material manteve os valores. Aplicar nesta operação produziu 733,
mergulho 127, 12.000 RPM e passo lateral 1,587 mm. Editar Ø7 impediu a reaplicação. A página foi recarregada
no mesmo contexto e os dois cadastros foram relidos e comparados integralmente.

O [comparador](../../../../tests/parity/f1-tools.mjs) combina essa entrada com os módulos de origem.
O [transporte de teste](../../../../tests/parity/f1-tools/lib.rs) entrega a mesma sequência ao executável Windows e
ao módulo WASM no Edge. Compara objetos JSON, listas em ordem, mensagens e números sem tolerância.
O UUID criado pela cópia sintética recebe uma identidade fixa antes da comparação.
A ausência de ID de ferramenta temporária corresponde ao campo JavaScript `undefined` omitido pelo JSON.
O teste também confere que recusas não mutam a biblioteca Rust.

| Verificação | Resultado |
|---|---|
| Sequência de comandos em cada alvo | 688 respostas iguais à origem, incluindo 272 recusas e 90 mensagens Fusion em dez idiomas |
| Primeiro perfil | 29 ferramentas e 116 presets, valores por material e por operação, incluindo revisões |
| Rust com `host` | 7/7, incluindo troca na operação ativa e descarte, limites agregados, falha de gravação e perfis inválidos |
| JavaScript da referência | Passaram os 24 arquivos originais indicados abaixo |
| Relatório sanitizado local | `artifacts/131/f1-tools/run-1.json` · SHA-256 `f104225ad6c675e93feab576071f4bdf7ea496a38e5c24e1b5c2438ea2ee039c` |
| Comandos e respostas esperadas | SHA-256 `25e65bf1ab6b2f2ebe105f09dfb324e4be94214277d34f9d339561231593c809` e `b79d741ebd6f8911d14597acd273519c9127b43bde2933bd0aaf1dc2c419c33a` |

### Testes de origem e sucessores

Usar os pais e filhos do [índice](TESTES-F0.csv). O vínculo indica a responsabilidade pelo caso.
A equivalência integral das bancadas de edição e dos algoritmos de contato continua sujeita às fases de produto.

| Origem em `tests/auto` | Prova F1 |
|---|---|
| `tools/fusion-library` ARQ-00026A49A711, TST-462DA0120091, 6F61FD1B3990, 6F706532CD89, 660D049A39B1 | `fusion` e `entry` com unidades por linha, sete perfis, identidade, colisões de T e registros malformados |
| Mesmo pai, TST-48FD4A501A56, DF37D0A1B196, B56F8F5DAC6F, 770BE0800015 | `fusion`, `import_bounds_are_aggregate_and_never_partially_written` e `import_is_atomic_even_on_failed_flush_or_rollback` |
| `tools/operation-presets` ARQ-51C52DF93001, TST-3480D4599D38, 10D9B64C8C02, 563B078DFF93, B360E9B065A8 | `matrix`, `defaults` e `exact_mount_and_setup_constraints_remain_mandatory` |
| `tools/tool-defaults`, `tool-library` e `tool-number-reuse` ARQ-36AA069EC1E3, 3F0C08447FD6, 750BEA7BCDEB | `migration`, `defaults`, `matrix`, `only_the_active_program_entry_receives_the_library_copy` |
| `core/preset-library`, `simulation/material-presets` e `material-presets-operation` ARQ-2A69AB72F33F, 1D4EA79B4D2F, 9BBD772F808F | `matrix`, `fusion` e `adaptive_limits_and_unreviewed_taps_are_not_silently_clamped` |
| `tools/tool-library-ui`, `ui/preset-library-ui`, `simulation/material-presets-ui` ARQ-86BDA6E0B52B, 67C3852931DE, 33BDB7F48467 | `entry`, `preview_is_scoped_and_refuses_busy_changed_or_orphaned_inputs`, acesso visual integral em F9 |
| Demais perfis de `tools/` | `no_profile_or_motion_capability_is_inferred_from_an_invalid_shape`, qualificações de geometria, percurso, contato e NC em F5/F6 |

## Reprodução local

Node 24.21.0 e Playwright Core 1.66.1 do ambiente isolado. Cargo 1.101.0. Sem dependência de produção nova.
O transporte de teste utiliza as mesmas versões de serde_json 1.0.158 e wasm-bindgen 0.2.131, MIT ou Apache-2.0,
com lock próprio. O comando de relatório recusa sobrescrever um arquivo. Usar um rótulo livre.
Parar no primeiro erro. Clippy adicional não estava instalado no toolchain isolado.

```powershell
$env:CARGO_HOME = Join-Path $PWD 'artifacts/cargo'
$env:RUSTUP_HOME = Join-Path $PWD 'artifacts/rustup'
$env:PATH = "$env:CARGO_HOME/bin;$env:PATH"
$env:CARGO_TARGET_DIR = Join-Path $PWD 'artifacts/131/f1-tools-target'
$env:NODE_PATH = (Resolve-Path 'artifacts/test-tools/node_modules').Path
$env:CAM_BROWSER = 'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe'
node --test --test-reporter=dot --test-concurrency=1 "tests/auto/tools/*.test.mjs" `
    tests/auto/core/preset-library.test.mjs tests/auto/ui/preset-library-ui.test.mjs "tests/auto/simulation/material-presets*.test.mjs"
cargo test --offline --locked --manifest-path native/project/Cargo.toml --features host --test tooling -j 2
$manifest = 'tests/parity/f1-tools/Cargo.toml'
cargo build --offline --locked -j 2 --manifest-path $manifest
cargo build --offline --locked -j 2 --lib --target wasm32-unknown-unknown --manifest-path $manifest
& 'artifacts/test-tools/wasm-bindgen-0.2.131-x86_64-pc-windows-msvc/wasm-bindgen.exe' --target web --no-typescript `
    --out-dir "$env:CARGO_TARGET_DIR/web" "$env:CARGO_TARGET_DIR/wasm32-unknown-unknown/debug/f1_tools.wasm"
node tests/parity/f1-tools.mjs run-2
```

## Limites e retorno

A entrada gráfica percorrida é a da referência. Na candidata foram executados os comandos compartilhados,
incluindo releitura de cópias em memória. O teste de `Program` cobre o estado ativo em Windows.
A simulação de falha cobre a resposta do host, sem provocar uma perda real de armazenamento.
F4/F8 devem conferir gravação durável, restauração, múltiplas abas e hosts. F9 deve conferir a bancada egui,
incluindo os formulários de perfis, traduções dos demais avisos e leitura dos glifos. Permanecem em F11
os aparelhos reais e a qualificação integral de entradas, Unicode e acessibilidade.
Para retornar, preservar os backups, descartar apenas o perfil de ensaio e abrir uma cópia no produto compatível.
Nenhuma saída NC, ativação de plugin ou permissão de usinagem decorre deste lote.
