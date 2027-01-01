# #131 · F1 · Comandos, seleção e validade do programa

[Execução e revisões](EXECUCAO.md) · [Critérios](FASES.md) · [Rastreio por consumidor](F1-RASTREIO.md) · [Retorno](FACE-REABERTURA-RUST.md)

Conferência de 01/01/2027. Referência `fe9df17bdc9875d3366f924650b79fb10d4da0c5`, candidato
`9238876973d6061f2350a79666275ff09437c8fc`. O marco cobre os contratos de estado de P05, P18, P20, P48,
ESTADO-* e o controle FRT-09. O exemplo reaberto usa o mesmo núcleo e a mesma interface egui nos dois alvos.
As caixas históricas de [ROTAS](ROTAS.md) e a matriz [F0](FACE-ROTAS-F0.md) preservam a exigência de
qualificação integrada. O resultado por fase fica aqui e nas fichas dos blocos.

## Responsabilidades

- [Program](../../../../native/project/src/program.rs) pertence à configuração ativa da aba.
  A linha tem identidade, inclusão, parâmetros, resultado e motivos de recusa. O destaque e o editor ativo têm
  identidades separadas. O host passa apenas entradas validadas pelo domínio. Abrir descarta percursos transitórios.
  Identidade duplicada, autorização injetada e campos de resultado na entrada são recusados.
- [Edição](../../../../native/project/src/program/edit.rs) separa a prévia da lista. Gravar só altera o programa
  depois de validar a sequência. O controlador usa [DraftChanges](../../../../native/src/editor/draft.rs)
  para o retorno aos valores de abertura e preserva outras alterações do projeto. A mudança de T invalida a prévia
  de encaixe macho e pré-desbaste automático com ferramenta de forma, atualizando o número de acabamento.
  [Ferramentas](../../../../native/project/src/program/tools.rs) e presets exigem o editor que originou o diálogo.
  Duas operações iguais não compartilham esse identificador.
- [Dependências](../../../../native/project/src/program/dependencies.rs) verificam estoque anterior, acabamento
  e a intenção de furação posterior. Revisão de área, montagem, troca de geometria, alteração de fixadores
  e mudança de zero têm efeitos próprios. A montagem exige lista de peças qualificada pelo domínio.
  A seleção de fresa plana para furar e o perfil vertical verificam também o contexto vivo da montagem e do indexado.
- [Cálculo](../../../../native/project/src/program/jobs.rs) atribui identidade nova a cada despacho.
  O recálculo manual conserva as linhas concluídas se o usuário cancelar o restante. O assistido prepara uma cópia
  privada, verifica o contexto a cada resposta e publica o conjunto em uma revisão. Falha, revogação ou cancelamento
  descartam o lote. Os limites, a identidade do solicitante e a confirmação de recebimento estão em [Tarefas](F1-TAREFAS.md).
  Os parâmetros e o resultado verificado vêm do domínio. As decisões não substituem o gerador, a verificação da
  sequência, o cálculo de colisão ou o pós-processador.
- [Desfazer](../../../../native/project/src/program/undo.rs) agrupa as mutações autorizadas do turno.
  Até oito registros guardam entradas e escolhas locais da sessão. Restaurar exige a aba, a revisão e a ordem corretas.
  A restauração pausa a recuperação automática, marca o projeto e descarta os resultados de cálculo.
  Arquivo, livro de configurações, observadores e ciclo de vida do turno completo ficam com os hosts de F4/F8/F10.
  Não há serviço ou execução de plugin. A decisão WASM exclusiva vale na F10.
- [Preferências e medidas](F1-PREFERENCIAS.md), [biblioteca e Fusion](F1-FERRAMENTAS.md) e
  [rascunhos e revisão](F1-RASCUNHOS.md) especificam eventos, IDs, fórmulas, erros, idiomas e limites dos outros blocos.
  As dependências são as existentes nas [bancadas](DEPENDENCIAS.md). Os adaptadores de teste em JavaScript comparam
  a referência e conduzem os hosts. O controlador da candidata é Rust.

## Verificação de P20 e ESTADO-*

O [comparador](../../../../tests/parity/f1-program.mjs) usa as funções originais da árvore congelada e
[o mesmo transporte](../../../../tests/parity/f1-compare.mjs) em Windows e WASM no Edge offline.
Compara em ordem os identificadores, inclusão, disponibilidade e estados das linhas, ou a decisão específica do grupo.
As sequências controladas de recálculo substituem o trabalho assíncrono por respostas determinadas.
A [prova de contato](../../../../tests/parity/f1-contact.mjs) usa o worker original, peça de ensaio e fixador,
com a entrada da suíte `collision-inspection`. A candidata recebe a decisão do domínio.
A [prova após Adicionar](../../../../tests/parity/f1-tree.mjs) lê o portátil e os controles selados.

| Caso | Origem e sucessor | Verificação |
|---|---|---|
| P20 | `startNewOperation` → `family` | 72 combinações de 18 famílias com peça, DXF, montagem e indexado. Photo usa seu importador próprio. Rough histórico não oferece Nova. |
| calculando | ESTADO-calculating → `batch`, `generation_cancel_detach_and_independent_preview` | 25 lotes de 1, 3 ou 9 itens, incluindo cancelamento no início e no fim. Outra aba, edição, retirada da tarefa e resposta antiga não substituem o resultado ativo. |
| colisão, erro | ESTADO-collision e ESTADO-error → `contact`, `review_collision_stale_fixture_error_and_retry` | Três decisões com fixador sobre o furo, afastado ou diâmetro inválido. A colisão bloqueia o resultado executável. Recuperação exige nova verificação. |
| revisão, edição | ESTADO-review e ESTADO-dirty → `drafts`, `add_park_resume_discard_update_identity` | Troca de referência, revisão geométrica, edição de Ø, estacionar, retomar e descartar. Salvar uma prévia só após validar a sequência. |
| desatualizada | ESTADO-stale → `dependency` e `rotary` | 64 mutações de sequência e 32 combinações de fonte rotativa, suporte, fixadores e seleção. Recalcular, reordenar, excluir, desmarcar e alterar nome têm efeitos distintos. |
| pendente, pronta | ESTADO-pending e ESTADO-ready → `tree`, `selection` | Seis sequências após Adicionar, três sem e três com cálculo. Cada uma verifica a inclusão inicial, desmarcar e remarcar. A reabertura começa sem percurso. |
| permissão | `restrictedMode`, `externalDependency` → `access` e `external` | 343 combinações de limites e 30 cadeias de dependência externa. `no_implicit_access_no_late_publish` e `assisted_batch_publishes_once_and_never_partially` verificam negação, repetição, validade e publicação. |
| desfazer | `createChatUndo` → `undo` | 40 sequências com uma ou três edições por turno, inversão, expiração, turno ocupado, projeto trocado ou alterado. |

Os 615 casos por alvo produziram o mesmo SHA-256 de respostas nos três executores,
`726c1c0a7a7f3647a214d41ed17f00f3e524ee3f551d865b8a1fd1f8127f1cda`.
Relatório `artifacts/131/f1-program-3x57xx/report.json`, SHA-256
`9311e038f964e5eb2e0723f4bd1771f57ab1ba18d7591dd94ad0e93cc5554a30`.
Os [testes Rust](../../../../native/project/tests/program.rs) cobrem também recusas de entrada, troca da peça
entre despacho e conclusão, projeto sujo e troca de número de acabamento.
O teste de arquivo local é específico do Windows. O Edge recebe os bytes pelo fluxo de abertura.

## FRT-09 · EVT-13E3E84CBFBF · EST-D57DB6C2C7F9 · EST-FFAB0BE897C6 · TST-D5B7F770AF7D

1. No portátil, Continuar, Faceamento, Ferramenta, `6,5`, Tab. Adicionar sem percurso usa os registros
   `tree-pending/reference`. Com cálculo, aguardar o resultado, Adicionar e usar o checkbox real.
   Nas duas variantes o ID 1 continua destacado, mesmo sem inclusão. A decisão após Adicionar foi
   comparada com Program em ambos os alvos. A passagem direta de toda a árvore de edição ao salvamento
   dentro do cliente integrado é F3.
2. Antes de ampliar a leitura, o [coletor](../../../../tests/parity/f1-selection.cjs) abriu a cópia do portátil
   por Projeto → Abrir, rolou a árvore, alternou a inclusão, recalculou ainda desmarcada e repetiu a seleção.
   O ID destacado e o de edição permanecem vazios. As revisões avançam de 0 a 7. A operação desmarcada recebe
   o resultado e mantém o tempo. Mostrar o percurso depende de inclusão. A condição para simular ou exportar exige
   a operação marcada e pronta. O resumo da saída distingue nenhuma operação, pendência e sequência disponível.
3. [FaceSession](../../../../native/project/src/face_host/session.rs) reutiliza o leitor, o recálculo CAM e
   o controlador comum. A única ampliação da cópia é `selected: false` no caso exato dos 50 parâmetros
   do Faceamento XYZ Ø6,5, T1, G54, peça única, sem fixador. As cópias diferem só nesse booleano.
   O teste rejeita alteração de tipo, ferramenta, ID, resultado, revisão ou autorização.
4. A [árvore egui](../../../../native/ui/src/project_reopen/tree.rs) emite a ação e projeta os dados do programa.
   [Windows](../../../../native/ui/tests/command/selection.rs) e [Edge](../../../../tests/parity/f1-selection-web.cjs)
   passaram pelo fluxo de salvar cópia, reabrir em sessão nova, usar o checkbox e recalcular.
   A [verificação](../../../../tests/parity/f1-selection-check.cjs) compara o registro funcional, o texto dos tempos,
   a prévia binária e os bytes da cópia. O resumo e a habilitação de saída são leituras do controlador.
   O painel de saída integral e as ações de NC permanecem bloqueados na candidata.
5. Windows x64 DX12 fora da tela com egui_kittest. Edge 159.0.4402.78 com WebGPU no clássico 1440 × 900 e
   paisagem 1024 × 768. Em retrato 768 × 1024 o ensaio retira WebGPU e usa WebGL2. Escala 1, português, mouse
   ou toque emulado, perfil isolado e offline. Seletor e cancelamento mediados, gravação Windows em memória,
   três releituras IndexedDB no Edge. Sem ensaio de hardware, aparelho físico, PWA instalada ou corte real.

| Caminho local em `artifacts/131` | SHA-256 |
|---|---|
| `f1-selection/reference.json`, 24 estados originais | `4c6b9a66a845c1ed6daded686c4d5787bbb2d6ca3a8787c65253369315e26aec` |
| `f1-selection/unchecked.ofcam` | `65551680329d12cbc81a518c877a2b7748485cd983f7586593d155ca5e7ca84e` |
| Cópia marcada nos seis fluxos | `09bb77e1db5e9f105d70400233dad1e91a6ee7d1ec097e0e4c354d9d2d317dee` |
| `face-reopen/run-5/selection.json`, 48 estados | `50b514b565b1473b61b4d6327df49175907c0b3c37bfbef3a04ca29c98cd023f` |
| `face-reopen/run-5/measure.json`, 46 estados, zero divergências | `222e1dba91e9da781eade9abf630d397df4487bc835116b5397c207d86a0a00c` |

A rodada 4 produziu o mesmo resumo de seleção. A rodada 5 usa a revisão integrada.
A regressão de reabertura conservou as 72 medições e 12 textos por estado da bancada existente.
Nenhuma comparação pixel a pixel. Os conjuntos de estados têm interseção e não representam contagem de funções.

## Reprodução e retorno

Executar na raiz com o ambiente isolado de [F0](FACE-REABERTURA-RUST.md#reprodução-dirigida).
Rust 1.101.0, Node 24.21.0, Playwright Core 1.66.1 e wasm-bindgen 0.2.131.
O [verificador do marco](../../../../tests/parity/f1-check.cjs) exige as provas originais locais intactas.
As reexecuções dos comparadores devem criar seus próprios diretórios. Parar no primeiro erro.
Para reabrir o fluxo escolher um número livre, por exemplo 6. `--probe` apenas observa o portátil.

```powershell
node tests/parity/f0-check.cjs
node tests/parity/f1-check.cjs
node tests/parity/f1-inventory.mjs
cargo test --offline --locked --manifest-path native/Cargo.toml -j 2 --lib --test editor --test preferences --test calculation
cargo test --offline --locked --manifest-path native/project/Cargo.toml --target-dir artifacts/131/project-target --features timing -j 2 --lib --tests
node tests/parity/native.mjs --captures --web
node tests/parity/face-reopen-languages.mjs
node tests/parity/f1-program.mjs
node tests/parity/f1-safety.mjs
node tests/browser/operation-drafts.cjs
node tests/browser/recalculation-navigation.cjs
node tests/parity/f1-selection.cjs --probe
$env:WGPU_BACKEND = 'dx12'
$env:OFICINA_UI_EVIDENCE = Join-Path $PWD 'artifacts/131'
$env:OFICINA_REOPEN_RUN = '6'
$env:OFICINA_REGION_FIELDS = Join-Path $env:OFICINA_UI_EVIDENCE ('face-reopen/run-'+$env:OFICINA_REOPEN_RUN)
$env:OFICINA_OVERLAYS = '1'
$env:OFICINA_F1_SELECTION = '1'
node tests/parity/face-reopen-check.cjs --prepare
cargo test --offline --locked --manifest-path native/ui/Cargo.toml --features inspector-reopen --test command -j 2 reopen_saved_face -- --nocapture
cargo build --locked --offline --manifest-path native/ui/Cargo.toml --features inspector-reopen --target wasm32-unknown-unknown --example command_web -j 2
& 'artifacts/test-tools/wasm-bindgen-0.2.131-x86_64-pc-windows-msvc/wasm-bindgen.exe' --target web --no-typescript `
    --out-dir "$env:OFICINA_REGION_FIELDS" native/ui/target/wasm32-unknown-unknown/debug/examples/command_web.wasm
node tests/parity/face-reopen-check.cjs --web
node tests/parity/face-reopen-check.cjs --measure
node tests/parity/f1-selection-check.cjs
```

Os comandos dos demais contratos estão nas fichas de cada bloco. Usar um shell separado se definir
`CARGO_TARGET_DIR` para a prova de ferramentas. Eventos sintéticos controlam o momento da resposta e as falhas.
O teste de navegação do portátil reteve uma resposta até depois do cancelamento. Os 205 testes de origem da
[bateria crítica](../../../../tests/parity/f1-safety.mjs) passaram, incluindo seleção geométrica, origem, geometria
do suporte, fixadores, estoque restante, simulação, contato rotativo, configuração, recusa de saída parcial, retração
e G-code. A referência continua responsável pela emissão nessas provas. Nenhum arquivo foi enviado a máquina.
Se uma verificação falhar, conservar o original e a pasta da execução, descartar a sessão experimental
e reabrir uma cópia no último cliente compatível. Não migrar dados reais nem liberar simulação ou NC a partir deste marco.
