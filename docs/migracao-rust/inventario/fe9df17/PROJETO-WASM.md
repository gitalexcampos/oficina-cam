# F3 experimental · Persistência sintética em WebAssembly

[Referência fe9df17bdc9875d3366f924650b79fb10d4da0c5](https://github.com/gitalexcampos/oficina-cam/tree/fe9df17bdc9875d3366f924650b79fb10d4da0c5) · [Origem JS](PROJETO-F0.md) · [Windows](PROJETO-RUST.md) · [Comparador](../../../../tests/parity/project-wasm.cjs)

**Resultado limitado ao exemplo XYZ v2 com Faceamento Ø6,5 mm.** Passaram a compilação offline com o lockfile travado, a verificação de formatação, os quatro testes Rust dirigidos no Windows e três execuções no Edge 159.0.4402.78. Nenhum arquivo de projeto foi gerado ou sobrescrito nesta prova. A leitura dos três arquivos da candidata Windows, gerados anteriormente, serviu exclusivamente à comparação.

## Caminho verificado

- [Adaptador comum](../../../../native/project/tests/support/mod.rs) chamado pelo [teste Windows](../../../../native/project/tests/facing_project.rs) e pelo [exemplo wasm32](../../../../native/project/examples/project_web.rs). A biblioteca de persistência e o cálculo permanecem os mesmos. O adaptador usa a API Example e executa flat_face_preview de oficina-parity. Ao reabrir cria um host novo da amostra admitida. Confere as duas dimensões de porta-ferramenta contra a máquina e recalcula com os 48 campos restantes de operations[0].parameters. A trajetória anterior não serve como entrada.
- A página descartável recebe o módulo, a ligação gerada pelo wasm-bindgen e o documento sintético before. O chamador fornece o diâmetro 6,5. Os destinos esperados ficam no processo Node. Os dados passam pela memória de uma página vazia com módulo Blob, offline, sem servidor, sem perfil persistente e com serviço de cache do aplicativo bloqueado. O verificador exige ausência de pedidos de rede, downloads e erros de página.
- Cada um dos seis documentos retornados corresponde byte a byte ao respectivo estado F0. O Node usa parseProject e serializeProject de src/projects/project.js da revisão congelada com lazyConfigurations ativado e desativado. Para committed, opened e recalculated, confere também os bytes de project-oracle/candidate/classic-*.ofcam. O mesmo nome Controle131 aparece nos dois últimos documentos. A operação reaberta permanece sem trajetória persistida.
- O comparador usa [preview-fixture.cjs](../../../../tests/parity/preview-fixture.cjs) e o artefato command/*-draft.oracle como controles independentes do cálculo Rust. Para cada prévia e recálculo verifica 147 movimentos, 293 segmentos, ordinais, categorias, 1.758 coordenadas f64 por representação binária e 7.064 bytes do buffer de desenho f32. A referência é a projeção do Worker da edição original, também aplicada à reabertura da mesma operação. O teste não executa um segundo Worker da main.
- Sete recusas foram verificadas por perfil. Versão diferente → WrongVersion. Amostra inicial alterada → OutsideFixture. Diâmetro 7 → UnsupportedDiameter. Porta-ferramenta alterado → IncompatibleMachine. Fixação adicionada → IncompatibleFixtures. Número de ferramenta alterado → InconsistentCopy. Trajetória anexada → UnexpectedTrajectory. São limites da bancada. Não fazem afirmações sobre validação genérica da main.

| Perfil do contexto | Tela, DPR 1 | Documentos idênticos | Projeções idênticas | Recusas esperadas |
|---|---|---:|---:|---:|
| Clássico | 1440 × 900 | 6/6 | 2/2 | 7/7 |
| Tablet paisagem | 1024 × 768 | 6/6 | 2/2 | 7/7 |
| Tablet retrato | 768 × 1024 | 6/6 | 2/2 | 7/7 |

Os perfis reutilizam os mesmos bytes de origem e o mesmo modelo. A repetição verifica os contextos emulados e o transporte. Não representa três projetos distintos, provas visuais ou aparelhos físicos.

## Identidade dos artefatos

O relatório local é `artifacts/131/project-wasm/report-d9e9f1cf142980550fb25330fe7933499e0e7cee962cea76b325efd0bb7ab749.json`. O identificador é o SHA-256 do próprio relatório. Ele inclui hashes por estado, rejeições, dimensões e dados do navegador. O teste reutiliza um relatório idêntico e grava um novo somente quando o conteúdo muda.

| Artefato verificado | SHA-256 |
|---|---|
| project-oracle/sample/report.json | `2470cfc4e5e839dc21f517d41e8f405cc49d389e4b70eee648bd349da525cb08` |
| face-command/reference/report.json | `7bf91abad927dfb781974f51c9483502e71063c3cc22f3a34e02ead5f5948859` |
| Worker Ø6,5, projeção e buffer juntos | `92d4d6b314a9f4b1bbce4a537bcc9d334a4235fa8d05013f754628ad8b382418` |
| project_web.js | `6d815545da31c100f9abb9198cdda6d0e41fbb27381996cb1455df7b8fb291a2` |
| project_web_bg.wasm | `996f9032d7d1722faa47f3f79ccfdb19f1e63ad2cb8671ea621de51bf008a525` |

## Lockfile e dependências

O [Cargo.lock](../../../../native/project/Cargo.lock) passou de `5ce5e9649bc39ad8ad5e41389ffb2c01949b9115231ef9fe5a7c41f313093b1c` na primeira prova Windows para `97ab760f94c52dd739df93d34cf3cf5b9321bc06e642fc6325e5f8d459acfcad` nesta execução. As 25 entradas anteriores do registro permanecem idênticas. As seis adicionais abaixo totalizam 31 entradas de registro no lockfile. Todas declaram MIT OR Apache-2.0 no manifesto local. A dependência direta é de desenvolvimento e condicionada ao alvo wasm32. O CLI wasm-bindgen 0.2.131 já estava disponível no ambiente isolado.

| Adição | Versão | Uso |
|---|---|---|
| wasm-bindgen | 0.2.131 | Ligação do exemplo ao JavaScript |
| wasm-bindgen-macro | 0.2.131 | Expansão dos atributos |
| wasm-bindgen-macro-support | 0.2.131 | Suporte à geração das ligações |
| wasm-bindgen-shared | 0.2.131 | Contratos comuns das ligações |
| bumpalo | 3.20.4 | Dependência transitiva das macros |
| rustversion | 1.0.23 | Seleção condicional por versão do compilador |

## Reprodução dirigida

Usar a raiz da worktree e os insumos locais já verificados de project-oracle/sample, project-oracle/candidate, face-command/reference e command em artifacts/131. Executar em sessão PowerShell descartável. O teste Windows roda com a exportação desligada. A prova requer o alvo wasm32-unknown-unknown e o ambiente existente. Não instala dependências nem inicia o aplicativo.

```powershell
$ErrorActionPreference='Stop'
$env:CARGO_HOME=(Resolve-Path -LiteralPath 'artifacts/cargo').Path
$env:RUSTUP_HOME=(Resolve-Path -LiteralPath 'artifacts/rustup').Path
$env:PATH=(Join-Path $env:CARGO_HOME 'bin')+';'+$env:PATH
$env:RUSTUP_TOOLCHAIN='stable-x86_64-pc-windows-msvc'
$env:CARGO_TARGET_DIR=(Join-Path (Get-Location) 'artifacts/131/project-target')
$env:CARGO_BUILD_JOBS='2'
$env:OFICINA_EXPORT_SYNTHETIC_131='0'
$bindgen='artifacts/test-tools/wasm-bindgen-0.2.131-x86_64-pc-windows-msvc/wasm-bindgen.exe'
cargo test --offline --locked --manifest-path native/project/Cargo.toml --target-dir artifacts/131/project-target --test facing_project -j 2
if ($LASTEXITCODE -ne 0) { throw 'Falha nos testes Windows' }
cargo build --offline --locked -j 2 --manifest-path native/project/Cargo.toml --target-dir artifacts/131/project-target --target wasm32-unknown-unknown --example project_web
if ($LASTEXITCODE -ne 0) { throw 'Falha ao compilar wasm32' }
& $bindgen --target web --no-typescript --out-dir artifacts/131/project-wasm artifacts/131/project-target/wasm32-unknown-unknown/debug/examples/project_web.wasm
if ($LASTEXITCODE -ne 0) { throw 'Falha nas ligações wasm-bindgen' }
$env:NODE_PATH=(Resolve-Path -LiteralPath 'artifacts/test-tools/node_modules').Path
$env:CAM_BROWSER='C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe'
node tests/parity/project-wasm.cjs
```

## Limites e retorno

Permanecem pendentes a integração ao egui, a interação com o seletor de arquivos, a persistência durável, a recuperação, a validação de outras operações e versões, o uso em PWA instalada, o cache offline real e os dispositivos Android e iPad. O ensaio não autoriza pós-processamento, execução de máquina, mudança no formato ou aceite global de F3. Se um hash, segmento ou recusa divergir, preservar os relatórios anteriores, interromper o aceite deste recorte e continuar com o fluxo vigente do produto.
