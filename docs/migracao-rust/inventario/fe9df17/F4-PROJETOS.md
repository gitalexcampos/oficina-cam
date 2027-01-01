# F4 · Projetos e recuperação

[Registro](EXECUCAO.md) · [Critérios](FASES.md) · [Dados](F4-DADOS.json) · [Verificador](../../../../tests/parity/f4-check.mjs)

Em 01/01/2027, na branch `experiment/131-rust-paridade`, partida limpa em
`c555d278e53dc0032aaf93638c903c33cddb04cd`. Referência local `fe9df17bdc9875d3366f924650b79fb10d4da0c5`.
Código testado `38a4f65878c13841f2737078ef2873fe2d8e01f4`, incluindo `9e9af48` e `e6ddb34`.
Auditor `4d8fcc16afb598c7d6a335b70eb13fcb908c88c0`. Sem mudança do formato `.ofcam`, das fontes JS
de produto, das expectativas originais ou dos arquivos de trava Cargo. A autorização de publicação permanece pendente.

## Entradas e provas

Os números abaixo descrevem contratos e amostras. As caixas de produto exigem as qualificações das fases seguintes.
O verificador confere 1.304 IDs classificados em F4 no índice congelado, 401 vínculos da matriz de F1
e 385 entradas em 57 arquivos no recorte de testes, com 41 IDs comuns aos dois últimos conjuntos.
`trace` mantém a soma de controle dos IDs ordenados por catálogo ou arquivo e o destino de prova por arquivo.
Os universos se sobrepõem. O leitor confere os blobs da origem. A presença de um ID no índice por si só
não comprova o comportamento de seu controle.

| Rota | Origem e sucessor | Resultado e limite |
|---|---|---|
| P01, FRT-12–14 | `project-tabs-session`, `project-tabs-ui`, `startup-project`, `project-session` → [abas egui](../../../../native/ui/examples/command_support/client/files.rs), [Windows](../../../../native/ui/tests/command/client.rs) e [Edge](../../../../tests/parity/f4/web.cjs) | Três abas, dois nomes com câmeras distintas e uma v54. Troca, fechar e manter, cancelar o nome, salvar a cópia, conferir o conteúdo, recuperar e recalcular. Ao descartar a configuração modificada, volta a cópia correta. Cada aba conserva a própria sessão. |
| P06, P07, FRT-17 | `project-files`, `project-access`, `project.js` → [entrada](../../../../native/project/src/document/open.rs), [documento](../../../../native/project/src/document.rs), `portable`, `client` | Recusa de substituição, tamanho antes da leitura, tamanho divergente, caminho, cancelamento e resposta fora da sessão ou revisão. Seletor real no Edge, evento de soltar com DataTransfer injetado, conteúdo truncado e extensão recusada com a aba anterior intacta. Windows restringe a escolha, a entrega por caminho e o argumento opcional a `artifacts/131/client-copies`. Transporte testado com arquivo real e sem sobrescrever a cópia existente. |
| P08, P50 | [Configurações](F4-CONFIGURACOES.md), `project-draft`, `operation-drafts`, `project-regions` e [F1](F1-RASCUNHOS.md) → `configurations`, `drafts`, `documents` | Cópia, reordenação, remoção, estoque transitivo, estado por configuração, revisão, limite de 20 e duplicatas. Retomar a edição de ID 1 em v54 mantém a operação salva e o novo rascunho B. Os dois hosts produziram os mesmos bytes após ativar a segunda configuração. |
| P09, V-REC, FRT-18 | [Recuperação](F4-RECUPERACAO.md), `project-persistence`, `project-writer`, `recovery-index-cases` → `recovery`, `client_flow`, `project_tabs` | Ação visível de recuperação, dados locais sem percurso ou autorização, cópia automática da aba ativa, gravação interrompida, disputa pela vaga 10.000 e índice antigo excedente. Prova final `proof-uYbPqm/result.json` em `artifacts/131/f4-doc-01`, SHA-256 `f06beec94e941c7a28e80db0f3d5b18df14ae09e06f4454c2b53adf70acd5b91`. |
| P10–12 | [Modelos e desenhos](F4-IMPORTS.md) → `imports`, `documents` | Malha, seleção, orientação e fontes. A conferência dos anéis utiliza `cam-core::drawing_topology` com o mesmo cálculo de contenção e ambiguidade de VCarve sem carregar ferramenta ou alterar sua sessão. O STL de 66 malhas distintas no WASM coincidiu byte a byte com o exportador original. |
| Configurações do aplicativo | `ui/app-settings` e integração → [settings](../../../../native/project/src/document/settings.rs), [testes](../../../../native/project/tests/settings.rs) | Limite UTF-8 de 24 MiB, lista de 24 chaves, bibliotecas de ferramentas e presets da F1, máquinas, unidades e idiomas. Arquivos vazio e populado, 4 ferramentas, 1 máquina, 22 presets e 1 órfão. Conferidos bytes de exportação e valores importados. Diário v1–8, 26 falhas de escrita, registro adulterado e confirmação vencida. No Windows reabriu o estado interrompido gravado em disco. No Edge a falha na quarta escrita foi injetada em localStorage real, a recarga restaurou o estado anterior e a nova tentativa coincidiu com o JS. |

O [observador de testes](../../../../tests/parity/f4/observe.mjs) coleta chamadas reais com texto UTF-8 de até 1 MiB
e deduplica por SHA-256, modalidade externa ou local e resultado original. A comparação repete o leitor integral
da referência em cada entrada. Os 1.661 casos incluíram pelo menos uma abertura de cada versão de 1 a 54.
Windows e Edge concordaram com 695 aceitações e 966 recusas. Dos aceitos, 692 conservaram todos os bytes.
Em três houve remoção de dados locais ou transitórios e confronto estrutural com `serializeProject`.
Dois casos aceitos no modo gradual de origem foram recusados nos três leitores integrais por ferramenta inválida
ou bloco corrompido em configuração inativa. Não se presume equivalência no momento do aviso.
O conjunto de decisões tem SHA-256 `01068598c65a4ebae7e3d5df5397856048afe69eafc602ecbbc1e2af320d6f83`.
Os arquivos de entrada gerados por testes com UUIDs podem mudar em outra execução. O relatório fixa a execução observada.

O teste do cliente acionou comandos egui nos três layouts em DX12 fora da tela. No Edge offline usou
WebGPU em 1440 × 900 e 1024 × 768 e GL em 768 × 1024, com toque emulado nos dois últimos tamanhos.
Foram 19 estados por layout na prova web. O recálculo na peça admitida de F3 voltou aos 73 passes, 146 pontos
e 293 segmentos da prévia original. O auditor confere 16 chaves de abas e arquivo nos dez idiomas.
Os módulos conferem mais 60 textos de configuração e 50 mensagens compostas de recuperação.
A bateria dirigida da origem passou em 214 testes e a de segurança em 205.
O projeto Rust passou em 96 testes com `timing`. O comparador marcado para execução explícita
também passou com `--include-ignored`. O teste de transporte nativo e os dois cenários de interface passaram.

## Limites e retorno

- O arquivo geral admite inspeção, cópia, ativação de configuração e retomada de rascunho. Somente a peça
  aprovada pela barreira de F3 chega ao cálculo no cliente. A amostra não comprova todas as combinações de parâmetros,
  geometrias ou revisões. Revisão da origem geométrica no modelo atual, CAD, corte e seleções finais exigem F5.
  Estoque físico, precisão, colisões, sequência, simulação e G-code seguem em F6. Não houve comando à máquina.
- F8 integra seletor e associação do sistema, arquivos vinculados, perfis reais, revogação, trabalhadores,
  normalização de nomes, leitura gradual, persistência das abas inativas, fechamento do processo e PWA.
  A prova manual de desktop não foi feita em janela de operador. A interface de bancada oferece a cópia mais
  recente. A política de filas e escrita vinculada foi exercitada separadamente. Sem garantia de conclusão ao
  fechar uma página ou cortar energia. O adaptador das preferências deve serializar as transações entre abas.
- As revisões personalizadas são dados de arquivo. O leitor verifica a estrutura e a identidade.
  Não instala nem executa pós. A aplicação de uma biblioteca de pós não vazia exige revisão independente
  pelo consumidor. O adaptador de teste a recusa. Qualificação dos pós e CPS em F6/F10.
  `asm-auto` e `asm-new-auto` exigem host autorizado em F8/F10. Apenas plugins WASM na F10.
- F9 cobre telas integrais, avisos específicos, campos, gestos e atalhos. F11 cobre aparelhos físicos,
  perfis, integração completa e revisão de cada ID. O inventário permanece congelado. Não houve atualização pública.
- Para retornar, fechar a bancada isolada e usar a instalação existente com uma cópia do projeto original.
  Conservar histórico, perfis, arquivos e provas. Nenhuma migração de perfil ou associação do operador foi realizada.

## Reprodução

Windows x64, Node 24.21.0, Rust 1.101.0, wasm-bindgen 0.2.131, Edge 159.0.4402.78.
Na raiz experimental, para conferir a prova existente sem compilar, executar
`node tests/parity/f4-check.mjs`. Os verificadores F0, F2 e F3 continuam em `tests/parity`.
Executar F1 no diretório histórico `artifacts/131/f3-historical`. A execução abaixo usa **pasta de provas nova**
e o mesmo destino Cargo com um processo, sem duplicar o ambiente nem alterar a prova selada.
Conferir espaço antes das compilações e interromper a sequência se um comando falhar.

```powershell
$env:CARGO_HOME=Join-Path $PWD 'artifacts/cargo'
$env:RUSTUP_HOME=Join-Path $PWD 'artifacts/rustup'
$env:Path=(Join-Path $env:CARGO_HOME 'bin')+';'+$env:Path
$env:NODE_PATH=Join-Path $PWD 'artifacts/test-tools/node_modules'
$env:CAM_BROWSER='C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe'
$env:OFICINA_BROWSER=$env:CAM_BROWSER
$env:WGPU_BACKEND='dx12'
$env:OFICINA_UI_EVIDENCE=Join-Path $PWD 'artifacts/131'
$env:OFICINA_OVERLAYS='1'
$f=Join-Path $env:OFICINA_UI_EVIDENCE ('f4-run-'+[guid]::NewGuid())
$env:OFICINA_REGION_FIELDS=$f
$env:OFICINA_RECOVERY_FIELDS=$f
New-Item -ItemType Directory "$f/corpus" -ErrorAction Stop
Get-PSDrive C
$all=(Get-Content artifacts/131/f1-inventory-QMYkLx/testes.jsonl | ConvertFrom-Json | Where-Object {$_.phase -eq 'F4' -and $_.file -like 'tests/auto/*'} | Select-Object -ExpandProperty file -Unique);
node --test --test-concurrency=2 $all
node tests/parity/f1-safety.mjs
node --test tests/auto/importers/stl-export.test.mjs
$extra=$all | Where-Object { $_ -notmatch '/(rotary|assembly|projects)/' }
$more=@('2d/trace','adaptive/adaptive-finish','core/vector-vcarve','images/image-relief','images/photo-finish','images/relief-recovery','images/relief-session','importers/dxf-import','geometry/closed-profiles','adaptive/pocket-selection43','adaptive/adaptive-2d-integration','2d/pocket-order','postprocessors/post-project')| ForEach-Object { "tests/auto/$_.test.mjs" };
$last=@('2d/joint-program','2d/model-lines','geometry/origin-geometry','geometry/origin-holes')| ForEach-Object { "tests/auto/$_.test.mjs" };
$watch=@('--import','./tests/parity/f4/observe.mjs','--test','--test-concurrency=2')
node @watch "tests/auto/projects/*.test.mjs" "tests/auto/rotary/*.test.mjs" "tests/auto/assembly/*.test.mjs"
node @watch $extra
node @watch $more
node @watch $last
node --import ./tests/parity/f4/observe.mjs tests/parity/f4/imports.mjs | Out-Null
$project=@('--manifest-path','native/project/Cargo.toml','--target-dir','native/ui/target',
 '--features','timing,oficina-parity/region-playback','--config','profile.dev.debug=0',
 '--config','profile.dev.incremental=false','--offline','--locked','-j','1')
$ui=@('--manifest-path','native/ui/Cargo.toml','--features','client','--offline','--locked','-j','1')
cargo test @project --lib --tests -- --test-threads=1
cargo test @project --test settings --test documents -- --include-ignored --test-threads=1
cargo build @ui --example client_windows
cargo test @ui --example client_windows -- client_windows_transport
$bind='artifacts/test-tools/wasm-bindgen-0.2.131-x86_64-pc-windows-msvc/wasm-bindgen.exe';
foreach($example in 'documents_web','recovery_web','command_web'){
 Get-PSDrive C
 if($example -eq 'command_web'){cargo build @ui --example $example --target wasm32-unknown-unknown}
 else{cargo build @project --example $example --target wasm32-unknown-unknown}
 if($LASTEXITCODE){throw $example}
 & $bind --target web --no-typescript --out-dir $f "native/ui/target/wasm32-unknown-unknown/debug/examples/$example.wasm"
 if($LASTEXITCODE){throw $example}
}
node tests/parity/f4/documents.mjs
node tests/parity/f4/recovery.cjs
node tests/parity/f4/recovery-status.mjs
node tests/parity/f4/web.cjs
cargo test @ui --test command -- client_flow project_tabs --nocapture --test-threads=1
```

Para abrir a bancada interativa usar `native/ui/target/debug/examples/client_windows.exe classic`
ou `node tests/parity/f4/web.cjs --interactive classic` após a preparação das entradas.
Os perfis `landscape` e `portrait` selecionam os layouts de tablet.
