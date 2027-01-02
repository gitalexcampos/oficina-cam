# F5 · Programa ativo, número T e trocas automáticas

Windows e Edge, 02/01/2027 BRT. Base `9e2fa0a5`, referência JS `fe9df17`.
Continuação de [F5-FERRAMENTAS](F5-FERRAMENTAS.md). Os [22 adiados](BACKLOG.md#f5-22)
continuam sem aceite no Rust. A bateria deste lote não os executa.

## O que o editor recebe

`Editor::open` aceita em `editorSetup` o retrato do programa inteiro do setup ativo.
O host fornece separadamente um `Target` com projeto, setup e revisão. Os três precisam
coincidir. As linhas nomeadas em `rows` passam por `Program::open`. A entrada de edição
precisa coincidir em ID, parâmetros, número T e revisão de área. O adaptador rejeita
dependência externa ou de estoque sem resolução. Não importa prévia, resultado ou
autorização. Sem esse contexto o editor isolado conserva as opções anteriores.

O retrato sai da requisição antes de criar o trabalho de cálculo. A cópia é local
à sessão. Ao trocar de projeto, setup ou versão o host precisa abrir outra sessão.
O salvamento em memória passa pela validação de `Program::save`, exige prévia,
mantém a ordem e troca uma linha ou acrescenta o próximo ID livre após o maior.
O editor e o programa conferem as identidades. A escrita de arquivo do cliente
completo e o controle de concorrência entre hosts não foram exercitados.

`setup_tools.rs` compara os campos de `toolSignature` de
`src/postprocessors/program.js`. Inclui os defaults de alcance, cortes e perfil,
sem usar a assinatura para autorizar movimento. O aviso lista, na ordem,
todas as outras linhas com T igual, mesmo desmarcadas. O pós em `post` e
`manualPause` determinam o complemento em caso de geometria diferente.

`switch.rs` aplica a troca de `src/ui/drill-cycles-ui.js`, `selectSeatTool` e
`exampleToolNumber` de `src/app/app.js`. A biblioteca do seletor é consultada
a cada troca. O número temporário evita os T da biblioteca e de toda a lista,
inclusive a linha editada. Trocas limpam medições incompatíveis e confirmação
do pré-furo. A sede consulta o mesmo validador geométrico já usado no cálculo
para mostrar o exemplo de 90°. A ferramenta temporária de Ø16 mm permanece
sem vínculo. Nenhuma sugestão dispara o evento Aplicar. As escolhas de mergulho
continuam privadas e o bloqueio de exportação permanece.

## Provas

- `tests/parity/f5/setup-tools-panel.mjs` abre no portátil um projeto sintético de cinco linhas,
  com T30, T31 desmarcada, T33, T10 e T4. Nos dez idiomas, T32 nos exemplos,
  T4 na volta à broca e T10 na fresa V cadastrada. O gerador compara as entradas,
  campos e textos capturados com `native/project/tests/editor/setup_tools.json`.
- Windows egui, 110 trocas em 20 cenários. Todos os parâmetros, inclusive números por bits,
  as linhas anteriores, os avisos, os vínculos, a visibilidade do exemplo e a ausência
  de prévia coincidiram com a captura.
- Edge 159.0.4402.78, egui/WASM com o trabalhador real. As mesmas 110 trocas,
  210 cliques e 590 campos conferidos. Foram verificados os textos nos dez idiomas.
- `setup-paths-panel.mjs` acrescenta centros manuais e medições sintéticas aos dados da
  captura. Os dois painéis calcularam 35 resultados com 19.655 pontos, confrontados
  com `generate` do JS. Uma recusa antes de usar o exemplo de 90° confirmou o limite
  geométrico da fresa menor. O teste inclui gravar na lista e voltar ao botão Editar.
  Edge fez 151 cliques e 60 edições. A primeira execução nativa dos percursos detectou que faltava
  clicar em Adicionar no roteiro. Incluímos o clique e verificamos a pós-condição.
- Projeto nativo, seis testes em `setup_tools` e cinco em `tool_numbers`.
  Incluem 198 comparações com a função JS de assinatura, pós Mach3 com e sem pausa,
  outro pós, edição e criação, ID fora da faixa, dados alheios, cancelamento,
  resposta vencida, aprovação perdida e recusa de metadados indevidos.

- Regressão dirigida no Windows, 12 testes de painel aprovados no conjunto, incluindo as duas
  provas anteriores, ferramenta removida, escolha alheia, ciclos, pré-furo e fresa plana.
  No Edge, 30 cenários anteriores, 40 saídas e 30 recusas esperadas. Duas interrupções
  na consulta 80 com recálculo bem-sucedido. Logs `windows-5.log`, `project-4.log`,
  `edge-4.log` e `edge-5.log`.

## Alcance da evidência

As entradas são o componente compartilhado `OperationPanel` em egui no Windows
e `BrowserOperation` no Edge. O portátil de referência foi aberto por arquivo.
O painel Rust recebeu o retrato de um projeto sintético, sem abrir o cliente
completo do operador. Não há prova de instalação, edição manual de T no painel
deste lote, troca de pós pela interface, dados pessoais, tablet físico, comunicação
com máquina, estoque em sequência ou saída NC. A biblioteca de fábrica foi usada
nas duas provas visuais. Os demais cadastros e a biblioteca vinculada ao host
exigem prova própria.

## Edição manual e catálogo do painel · 02/01/2027

**T manual em `58b110c3dc088681df4c0cae30d8cea0d689c315`.** Com programa do setup,
o campo Ferramenta nº passa a atualizar os metadados e o aviso. O nome da operação
e a refrigeração são preservados. No portátil foram exercitados três cenários de pós
pela faixa Pós-processar, sem saída de máquina. São Mach3 automático, Mach3 com
pausa manual e Mach4. A [captura sintética](../../../../native/project/tests/editor/setup_numbers.json)
inclui 60 entradas válidas, com a linha T31 desmarcada, uma geometria idêntica
e ferramentas distintas. Os pós foram lidos na abertura da operação no Rust.

Em dez idiomas, cada painel recebeu 110 edições. Às 60 da referência somam-se
quarenta controles negativos do editor e dez retornos a T31. Vazio, zero,
fracionário e acima de 999 não deixam salvar ou calcular com o número anterior.
Ao invalidar o campo o Rust descarta a prévia e a escolha de mergulho, mesmo
se for redigitado o T anterior. Esta última é prova de segurança do editor.
O número incompleto não entra no programa. Sete testes do estado, cinco da
numeração, três de painel Windows e 40 sessões no Edge, incluindo nova execução
dos percursos afetados. Evidências em `project-6.log`, `windows-6.log`,
`edge-6.log`, `panel6` e `numbers.json`.

**Biblioteca em `5e4c23cf2bb89d32810182485a6501e73989c7eb`.** O ponto de entrada
compartilhado `OperationPanel::open` separa o catálogo `editorLibrary` da requisição.
Se fornecido, o retrato precisa das três partes de `Library::backup` e do contexto
do programa. A validação é a mesma de `Library::open`. A ausência de catálogo
na bancada usa o perfil de fábrica anterior. Uma biblioteca vazia válida permanece
vazia. O catálogo não segue para o trabalhador e não substitui a escolha explícita.
Dez testes Windows, incluindo danos nas três partes e tentativa de fornecer
autorização. Dez casos de seleção no painel por alvo cobrem a ordem de cadastro,
os T dos exemplos, o maior corte útil e o desempate de V. A referência desses dez
casos foi `defaultToolForOperation` no Node, com dados sintéticos. Quando T32 está
na biblioteca e T33 na lista, a broca temporária recebe T34. Os três grupos do
Edge somaram 30 cenários, com 35 saídas e uma recusa já contadas nos percursos
do primeiro lote. Nenhum total foi somado outra vez à paridade.

| Prova | SHA-256 |
|---|---|
| numbers.json | `cce602a18533146b74c4a9eb1b98e88a1279e0b94f3ffd3d6dcde5aee6600c9b` |
| panel6/operation_web_bg.wasm | `9e8f77adfdb91efcd0c8013b2f864e196046fdd27b5bfbe615596b84f473e3e9` |
| panel6/machining_web_bg.wasm | `e1d12102b0801bc85434f762299ba2e2457530feb91387c565cb51780705aade` |
| panel7/operation_web_bg.wasm | `ac6d674457846207944d1d3980bd138f16fe6ad699861647697ab2e45850c63e` |
| panel7/machining_web_bg.wasm | `1848060aa76f6bb718fecc82c3f0f01c721474d3521330c751e2829418771389` |

Para repetir a partir do último código, usar a mesma preparação abaixo.
Gerar os dois módulos na pasta nova antes de executar os painéis. Reaproveitar
a captura `setup.json` ou gerar outra pelo portátil. Comparar a captura adicional
de números sem substituir o arquivo do repositório.

```powershell
$env:OFICINA_SETUP_NUMBERS=Join-Path $dir 'numbers.json'
node tests/parity/f5/setup-number-panel.mjs
if($LASTEXITCODE){throw 'Captura'}
node --input-type=module -e "import fs from 'node:fs';import assert from 'node:assert/strict'; `
 const read=f=>JSON.parse(fs.readFileSync(f));assert.deepEqual(read(process.env.OFICINA_SETUP_NUMBERS), `
 read('native/project/tests/editor/setup_numbers.json'))"
if($LASTEXITCODE){throw 'Conferir a captura'}
cargo test @ui --test operation_editor -- active_library_owns_defaults_and_example_numbers `
    damaged_catalog_cannot_silently_change_the_default manual_number_and_post_warning calculate_after_automatic_changes tools:: --test-threads=1
node tests/parity/f5/panels.mjs setup-library setup-number setup-paths
```

Persistência real, troca de pós com editor aberto, entrada pelo cliente completo e
biblioteca pessoal seguem fora das provas acima. A validação não abre caminhos
de usinagem para pedidos pendentes.

## Origem G54 no editor de furos

`0cc245b20bea9a6231dcc94f349a9363d8fc2a58` liga o seletor existente de P17 a P27–29
em peça XYZ com programa ativo. Continuam separados a origem geométrica, a montagem,
a indexação e o rotativo. Nenhuma mudança no planejador.

Em `setup-centers-panel.mjs` o editor abre uma linha salva entre outras quatro.
O roteiro confere os centros no modelo e as coordenadas em G54 da lista nos
dez idiomas. Muda o ponto, o eixo, a margem X e a referência Z. Cada alteração
descarta a prévia e desativa Salvar. O JS de referência calcula cada linha do
programa com `updateSetupParameters`, inclusive a desmarcada. A leitura das
linhas pelo exemplo de teste não inclui resultados ou autorização. Os dez
cenários cobrem broca, mandrilamento com fresa, sede, macho e fresa de roscar.

Em cada alvo, 50 resultados e 24.240 pontos conferidos com `generate`,
`resolveOrigin` e `toWork`. Na base do bloco, duas recusas pela ponta da broca
e oito pelo limite inferior. A volta ao topo do modelo permite recalcular,
salvar na lista em memória e editar novamente. No Edge foram 160 cliques,
dez edições e 190 verificações de campos e programa. Passaram os 35 resultados
e uma recusa da regressão `setup-paths`. Não somar as repetições.

No Windows, `windows-8.log` confirma os novos casos, `windows-9.log` registra seis
regressões válidas e uma falha de preparação em `review_origins`. Faltava
`tests/helpers/open39-cases.mjs` na extração. A cópia do auxiliar conferida
com `fe9df17` resolveu o problema em `windows-10.log`. Edge em `edge-8.log`.

## Controlador da operação com macho

Em `d4ae90a021e163ed5f5c891993d8ea7f459c11b0` o editor de P29 usa o controlador do programa
como `src/app/app.js` ao montar o pedido. A operação isolada sem `editorSetup`
conserva o contrato anterior. Com programa, um pós omitido passa a vir do setup.
O editor compara cada pós explícito da raiz, de `job` e de `jobContext` com
o pós do setup antes de aceitar a entrada. Remove os duplicados concordantes
do pedido privado. O cálculo recebe a escolha atual e conserva as demais
verificações de máquina e geometria. Um campo divergente, vazio, nulo ou com
tipo incorreto interrompe a abertura. O programa de origem continua intacto.

O seletor reproduz os dez controladores de fábrica no rascunho de macho
quando todo o programa contém apenas furos em peça XYZ. O rascunho e o aviso de
T consultam o mesmo pós. Uma troca revoga a prévia, os resultados de macho e
o cálculo em voo. Voltar ao controlador inicial exige novo cálculo. O seletor
fica ausente para pós personalizados, programas mistos com outras famílias,
montagens e rotativos. A escolha permanece na sessão. O host ainda precisa
levá-la ao projeto e tratar outras configurações dependentes de controlador
como a refrigeração, as unidades e a retração. Sem uso para exportação.

- Origem em `src/app/app.js` (`setProjectPostProcessor`, `operationParameters` e
  contexto de geração), `src/cam/2d/tapping.js`, `tests/auto/2d/tapping.test.mjs`
  e `tests/parity/f5/holes.mjs`. Sucessores em `setup-post-panel.mjs`,
  `native/project/tests/setup_tools.rs` e `native/ui/tests/operation_editor/centers.rs`.
- `state-post-1.log`, nove testes de programa e cinco de número T. Inclui 24
  entradas conflitantes ou malformadas, troca durante um cálculo, retorno ao pós
  de origem, entrega atrasada durante nova tentativa e aviso de T conforme o pós.
- O primeiro ensaio do Windows parou na pós-condição por deixar o formulário
  aberto. Ao recalcular e salvar de novo, o teste detectou a ausência dos dois
  campos da reabertura na expectativa. `operationParameters(entry)` do JS força
  `pathControl=continuous` e `meshMode=adaptive`. Corrigido o roteiro para
  comparar o objeto completo antes e depois da reabertura. Preservados os
  registros `windows-11.log` e `windows-12.log`. Passou em `windows-13.log`.
- No Windows e no Edge, 20 cenários por alvo nos dez idiomas. São 13 cenários
  com os dez controladores de fábrica e três formatos de contexto explícito,
  seis conflitos recusados antes da criação do painel e uma máquina sem habilitação.
  Cada alvo comparou 39 resultados de 234 pontos ao todo, 22 recusas por pós
  incompatível, uma por máquina e as seis da abertura. Edge, 171 cliques e 74
  leituras. `edge-9.log` também confirma os grupos anteriores de T e G54.

## Autorizações de acabamento e margem

`c43921524b106224d904d5cac54013661e2dbb00` testa `updateSetupParameters`
e `revokeFinishingClearance` por edição no painel. Mudar somente o eixo preserva
o estado de desbaste prévio. Alterar X, Y, topo ou fundo remove `leads.precleared`
do paralelo e revoga `zPrecleared` no contorno Z desmarcado e no acabamento
equidistante. Mesmo retornando à margem original, o operador precisa confirmar de
novo. O seletor de controlador restrito aos furos não apareceu no programa misto.
Apenas a operação de furo ativa foi calculada. Os dados de superfície são entradas
de estado sintéticas sem trajetórias. Dez cenários, 40 resultados e 224 pontos por alvo,
40 leituras de programa, 70 cliques e 20 edições no Edge. `windows-14.log` e
`edge-10.log` com os módulos de `panel9`.

| Revisão local | SHA-256 |
|---|---|
| panel8/operation_web_bg.wasm | `a8cd4b244897abbf201841a5109e683d523c6bc63993c5a5b28f26dca821aa7f` |
| panel8/machining_web_bg.wasm | `3d44b5c0b19eb038b0f6b377341dde95304e139fae0527211cdf0cb112c42e9c` |
| panel9/operation_web_bg.wasm | `b2a326ea8452d64f1409c907132c98b402e8ffa09fc3df56f86213e004e8b266` |
| panel9/machining_web_bg.wasm | `c5e44c2d7b8f845b672695e2229399149c1c0024b599f1759c8c27c8a0bcfe21` |
| cenários setup-centers | `8ab3f6c54ab92e255ccb5ffed52adfae8d00e143df7abaa5fafc0f9caff11ccb` |
| cenários setup-post | `a7cdf7fb40d68da5ab8c88f218131428cde163eea3975661cf8c09136a25158d` |
| cenários setup-clearance | `d623820dd4b4847e32e1d937d62a80ee967e6f2dbecbda523408c8bffd68ec52` |

Para reproduzir os três grupos a partir de `c4392152`, incluir também
`tests/helpers/open39-cases.mjs` na extração abaixo e usar uma pasta nova para os
dois módulos. As contagens são de cenários sintéticos com o componente egui em
Windows e no Edge local por Playwright. Faltam o host completo, arquivos reais
e a qualificação da sequência. B20, B22, as cinco revisões e os 22 adiados
permanecem. Nenhum ensaio de máquina, de pós de saída ou de simulação.

```powershell
cargo test @pr --test setup_tools --test tool_numbers
cargo test @ui --test operation_editor -- g54_holes_change_the_whole_setup_without_moving_a_center `
  tapping_controller_tracks_the_active_setup stock_edit_revokes_finishing_clearance_in_the_other_rows `
  manual_number_and_post_warning calculate_after_automatic_changes active_library_owns_defaults_and_example_numbers `
  setup_tools:: review_origins xyz_centers --test-threads=1
node tests/parity/f5/panels.mjs setup-centers setup-paths setup-post setup-number setup-clearance
node tests/parity/f5-scope.mjs
```

## Reprodução

Usar uma árvore extraída do commit indicado em [EXECUCAO](EXECUCAO.md) para
`cam-core`, `native`, `src`, `package.json` e `tests/parity`. Não compilar os seis arquivos
locais de P24. Incluir o portátil congelado em `portable-output/Oficina-CAM.html`
e a referência `artifacts/131/default-face/reference/classic-draft.json`.
Usar o ambiente Cargo e Playwright de [F5-FERRAMENTAS](F5-FERRAMENTAS.md),
com as fontes Segoe e Microsoft JhengHei. Rust 1.101.0, Node 24.21.0,
wasm-bindgen 0.2.131. Sem novas dependências ou licenças.

Na raiz da extração, escolher uma pasta nova em `$dir`, conferir espaço livre
e destino de `cargo metadata` para ambos os manifestos antes de compilar.

```powershell
$out=Join-Path $dir 'target'
$common=@('--offline','--locked','-j','2','--target-dir',$out)
$pr=@('--manifest-path','native/project/Cargo.toml','--features','timing,oficina-parity/region-playback',
    '--config','profile.dev.debug=0','--config','profile.dev.incremental=false')+$common
$ui=@('--manifest-path','native/ui/Cargo.toml','--features','client')+$common
$env:OFICINA_SETUP_CAPTURE=Join-Path $dir 'setup.json'
$env:OFICINA_REGION_FIELDS=Join-Path $dir 'panel4'
$env:OFICINA_F5_PANEL=$env:OFICINA_REGION_FIELDS
node tests/parity/f5/setup-tools-panel.mjs
cargo test @pr --test setup_tools --test tool_numbers -- --test-threads=1
cargo test @ui --test operation_editor -- setup_tools:: calculate_after_automatic_changes tools:: `
  centers::xyz_tools centers::xyz_cycles centers::same_cutter_variants centers::pilot_after_tool_change centers::flat_cycles --test-threads=1
cargo build @pr --example machining_web --target wasm32-unknown-unknown
cargo build @ui --example operation_web --target wasm32-unknown-unknown
foreach($name in 'operation_web','machining_web'){
  & $bind "$out/wasm32-unknown-unknown/debug/examples/$name.wasm" --target web --out-dir $env:OFICINA_F5_PANEL --no-typescript
  if($LASTEXITCODE){throw 'wasm-bindgen'}
}
node tests/parity/f5/panels.mjs setup-tools setup-paths
node tests/parity/f5/panels.mjs interrupt flat-cycles tool-pilot tool-entry
```

Exigir código zero em cada etapa. Evidências locais em `artifacts/131/setup-9e2fa0a5`.
Os binários em `panel4` contêm a revisão de ambos os módulos.
Os hashes dos artefatos dependem do ambiente de compilação.

| Arquivo | SHA-256 |
|---|---|
| setup.json | `4792540e8e502149e080b984d4fe49bfa5e1f72b4873eaa1703944472cbad648` |
| operation_web_bg.wasm | `b8364ceb6dede70bbff06c62312cacc7413b226dd84b383fcf74cdfb01ca8ad5` |
| machining_web_bg.wasm | `7062d6f88239fb5f53e08287b137427fed4b387da890e9917eae23ad1b7e40d6` |
