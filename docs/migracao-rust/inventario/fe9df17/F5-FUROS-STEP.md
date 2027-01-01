# F5 · Detecção de furos STEP em peça única e em montagem

[Provas](F5-FUROS-STEP-DADOS.json) · [Casos](../../../../tests/parity/f5/step-holes.mjs) ·
[Comparador](../../../../tests/parity/f5-step-holes-check.mjs) · [Backlog](BACKLOG.md)

Em 01/01/2027, no Windows, o lote partiu de `fcdcfca83071087163b847e24915a9396f1f2fc6`.
O código testado foi `0aaae41ec33ca6760a078a2a080f5483628bceb3` na branch experimental.
A origem é `fe9df17bdc9875d3366f924650b79fb10d4da0c5`. A frente foi interrompida
aqui para priorizar os 33 casos de [P24 e P31](F5-ALTERNATIVAS.md).

## Contrato portado

- `step_holes_for_model` reutiliza a leitura Part 21 da montagem, a escala, a transformação verificada em cada
  vértice e a amostragem de arcos. Retém os círculos por `EDGE_LOOP` antes da deduplicação de perfis.
  Não usa proximidade entre extremidades para unir paredes. Cada aresta da entrada deve ter um único dono.
  Conserva a ordem das faces da boca, das paredes e da saída ou do fundo.
- A saída plana descendente identifica o passante. O disco plano voltado para cima identifica o cego.
  Com parede comprovada e saída ambígua, tipo e fundo ficam nulos e não há lista de faces comprovadas.
  A lista conserva a chave original, os pontos, o centro, o raio e o Z. B21 permanece separado.
- `step_drill_list` reproduz o cálculo de candidatos de `updateSTEPDrillingUI` e `stepDrillCandidate`.
  Converte para G54, mostra até mil entradas e reconhece a seleção a menos de 0,0005 mm em XY.
  O cancelamento descarta a resposta. O teste usa o cálculo de sugestão de alturas já existente.
  Nenhuma profundidade é gravada, confirmada ou encaminhada como autorização.

## Prova dirigida

Windows e WASM em Node 24.21.0 coincidiram com as estruturas JSON completas, sem arredondar
os números ou desconsiderar mensagens. As sondas recebem STEP, modelos, parâmetros e seleção.
O caminho de referência começa na importação OCCT, passa por `stepHolesForModel`,
`stepHoleFaces`, coordenadas de trabalho e `suggestDrillingHeights`.

- 35 casos por alvo, dos quais 31 confrontos com a referência e quatro interrupções da sonda.
  Foram 26 perfis e 4.477 pontos, com 20 ocorrências passantes, uma cega e cinco de profundidade incerta.
  Houve sete sugestões, dez recusas de altura, doze listas vazias e dois erros de entrada.
- `tests/auto/geometry/closed-profiles.test.mjs` forneceu o passante de 8 mm, o cego de 4 mm,
  as trocas de fonte e rotações. Incluídos ainda costura inválida, parede dividida, ordem de faces,
  duas paredes sobre a mesma aresta, saídas coincidentes e os dois lados da tolerância de raio.
- `tests/auto/projects/native-selections.test.mjs` forneceu o caso P01 com saída incerta.
  A análise usa as quatro entradas manuais. A prova não concede seleção automática.
- 50 controles de `tests/parity/f5/assembly-cad.mjs` por alvo conservaram os resultados completos
  da montagem que compartilha o leitor. Passaram três testes Rust de transformação e proteções de furação.
- [B21](BACKLOG.md) fica fora dos 35. O JS atribui profundidade a uma parede sem raio válido.
  O Rust exclui a entrada. Uma segunda parede sem raio na mesma borda tampouco pode converter uma
  ambiguidade em parede única. Esta regressão do porte foi corrigida e coberta por `wall-unresolved`.

## Reprodução e limite

Usar as variáveis e opções `@project` de [F5-EDITOR](F5-EDITOR.md#reprodução), no código testado,
com os binários preservados em `native/ui/target` e `artifacts/131/step-holes-01`. O comparador
confere a árvore de `native/project` daquela revisão, antes dos exemplos de P24 e P31.

```powershell
cargo build @project --example step_holes
cargo build @project --target wasm32-unknown-unknown --example step_holes_web
& $bind native/ui/target/wasm32-unknown-unknown/debug/examples/step_holes_web.wasm --target web --out-dir artifacts/131/step-holes-01
cargo test @project --lib -- machining::assembly machining::holes
node tests/parity/f5-step-holes-check.mjs
```

O registro foi criado com `--record` após `--inspect`. Não foram validados o corte da lista
com mais de mil entradas, a integração gráfica de revisão de altura, a lista por instância
de montagem ou 3+1, acesso a hardware ou o cliente instalado. Próximo passo desse recorte,
quando retomado, é conferir a identidade do modelo, da fonte e da seleção no diálogo de altura,
inclusive cancelamento e edição tardia. A F5 continua aberta.

## Lista e identidade em montagem

O lote de 01/01/2027 partiu de `6d5b17f37ac68240b5038f0af9f2731dae72e0c1`.
Código testado `71e971bea42a94e9b7c57e9874bdeb6287207be4`, com o mesmo JS congelado.
O executável da prova anterior foi preservado em `artifacts/131/step-assembly-01/step_holes-before.exe`.

- A lista usa as instâncias na ordem pedida, em coordenadas do material. A geometria
  é recomposta a partir da montagem. Cada vista mantém o vínculo entre a fonte STEP,
  a transformação e as faces. A chave local recebe o prefixo da instância, como em
  `assemblyCAD(...).profiles(ids,true)`. Apenas as primeiras mil entradas viram linhas.
  A indicação de seleção compara a distância XY com 0,0005 mm, como no painel JS.
- A conferência de centros STEP usa todos os perfis da instância, inclusive os aros
  selecionáveis manualmente. Exige instância selecionada, chave local única e diferenças
  estritamente inferiores a 0,000001 mm em cada coordenada, altura e raio. Mudança da
  geometria ou perda da instância causa `assembly.cadUnavailable`. Centros manuais não
  entram na contagem. Essa consulta não aprova a operação ou suas alturas.
- [Comparador](../../../../tests/parity/f5-assembly-step-list.mjs) em Windows e WASM
  no Node. Por alvo, 18 listas, 1.056 linhas, oito seleções atuais, nove desatualizadas
  e quatro interrupções de montagem. Cobertos cópias, deslocamento, giro, inclinação,
  origens de trabalho, fontes distintas, malha sem STEP e ambos os lados da tolerância.
  A chapa com 256 cópias de P01 manteve os 1.024 perfis e exibiu 1.000 linhas.
  O ensaio inicial com a primeira peça centralizada deixou cópias fora da chapa e
  identificou apenas 361 perfis no JS. A prova do limite usa posição inicial explícita
  `[20,30,2]` para manter todas as peças dentro da chapa.
- Os 35 controles de peça única e a exclusão conservadora de B21 passaram em ambos os
  alvos. Passaram três testes Rust de proteção e três do editor egui de peça única,
  incluindo o clique no desenho. Para a montagem foi testado o serviço em ambos os alvos.
  A integração gráfica ainda depende de preservar a montagem, o modelo e os alvos
  selecionados na sessão e invalidar respostas antigas quando algum deles mudar.
  Nenhuma permissão de cálculo foi ampliada. Sem execução física ou teste do instalador.

Com as opções `@project`, `@ui` e `$bind` de [F5-EDITOR](F5-EDITOR.md#reprodução),
sem `geometry-review`. Para consultar os artefatos preservados, usar a linha Node.

```powershell
cargo test @project --lib -- machining::assembly machining::holes
cargo build @project --example step_holes
cargo build @project --target wasm32-unknown-unknown --example step_holes_web
& $bind native/ui/target/wasm32-unknown-unknown/debug/examples/step_holes_web.wasm --target web --out-dir artifacts/131/step-assembly-02
node tests/parity/f5-assembly-step-list.mjs
cargo test @ui --test operation_editor -- centers::xyz_step --test-threads=1
```

| Evidência | SHA-256 |
|---|---|
| Entradas e saídas de referência conferidas nos dois alvos | `0d616142d49f14c5bfc5b1e7a6cc4a630fc6ce1730380348148af2638fb4f9fd` |
| step_holes.exe | `89f266f84d7da26ba78ce371b681c3801a83325902b6d37c6df66cfc63a209b1` |
| step-assembly-02/step_holes_web.js | `db3be157e44fe0ce9246bc5df243878eb6c8ceebdf0f8f4762ff15b9aeb01962` |
| step-assembly-02/step_holes_web_bg.wasm | `052224e1e25f19a5246277ad94104e07923847808700745d96502a55067e6b54` |

## Seleção gráfica no rascunho de montagem

Entrada `8fd18bd2bb887eea2a62ecd745d13b1226b5be1d`, código testado
`caf718d0ada7fa39e0cf5fdd79941380d27895ce`. O [painel Rust](../../../../native/ui/src/placement/assembly/step.rs)
porta o controle de detecção de furos de `app.js` para o rascunho no painel de montagem.
Usa os alvos da operação, independentemente da linha destacada na árvore. Reutiliza
a apresentação das coordenadas, do diâmetro e da profundidade da peça única.

O clique inclui ou remove o primeiro centro coincidente em XY e desmarca a confirmação
da preparação, do macho ou do material, conforme a operação. O resultado anterior do
rascunho é descartado. A seleção local mantém as referências de altura da montagem e
preserva a exigência de revisão. As operações salvas não recebem a seleção do rascunho.
Quando a cena muda, o módulo de montagem existente continua a revisar as operações.
A lista anterior perde a validade. Cada nova lista recebe um identificador
local para separar os eventos do ponteiro, inclusive na reabertura do painel.

O [teste de interface](../../../../tests/parity/f5/assembly-step-panel.mjs) usa a importação
OCCT e calcula as expectativas no JS congelado. O cliente recebe a montagem, as operações
e o rascunho iniciais. A lista é gerada no Rust em resposta ao clique.

- Windows egui e Edge com WASM passaram em 15 cenários de montagem nos dez idiomas.
  Foram 36 cliques, duas edições, 49 verificações de texto e 37 comparações do estado
  completo por alvo. Exercitados furação, mandrilamento, rosca fresada, alojamento e macho.
- Em duas edições, o clique na linha antiga confirmou o novo X da instância. A lista
  reconstruída permaneceu sem seleção até o próximo clique. Cobertos o movimento de um
  alvo e o de uma peça fora dos alvos. Em ambos, o resultado salvo perdeu a validade.
- Sem alvos, com alvo inexistente, em faceamento ou com ângulo rotativo, o controle de
  montagem não apareceu. A tentativa de incluir o 1.001º centro preservou o estado inteiro.
- Passaram também os controles de montagem no egui e os dez casos de detecção de peça
  única no egui e no Edge. Neste último grupo foram 45 cliques, quatro edições e cinco
  recusas esperadas. Não houve execução de cálculo pelas novas ações do painel.

Usar o ambiente de [F5-EDITOR](F5-EDITOR.md#reprodução). O destino do painel é novo
e o worker é o preservado sem `geometry-review`. O Edge usou o canvas da bancada local.

```powershell
$env:OFICINA_REGION_FIELDS=Join-Path $PWD 'artifacts/131/selection-geometry-01'
$env:OFICINA_F5_PANEL=Join-Path $PWD 'artifacts/131/step-assembly-ui-01'
cargo build @ui --example operation_web --target wasm32-unknown-unknown
& $bind native/ui/target/wasm32-unknown-unknown/debug/examples/operation_web.wasm --target web --no-typescript --out-dir $env:OFICINA_F5_PANEL
cargo test @ui --test operation_editor -- placement::assembly centers::xyz_step_holes --test-threads=1
node tests/parity/f5/panels.mjs assembly-step step-holes
```

| Evidência | SHA-256 |
|---|---|
| assembly-step | `b3c5069071f980c52a345514c6debfa8a06dc114f068055beeebca40c9c59b38` |
| step-holes | `be80cc53cbee899cfaa3403da9b0ac089bf34df21c0ef669ac1dedfab456a15b` |
| operation_web.js | `4af4fac520f16b0fbec666de704d6f0ef28681651786965ee8060bab9cf1454f` |
| operation_web_bg.wasm | `ab5c2bea26b383b9ae0460cb013db00fb92244d38662ff2f90e190e88894a7d0` |

Este bloco não cobre a revisão de alturas de montagem, a escolha de aros pelo desenho
na montagem, a montagem rotativa ou o executável instalado. O painel de montagem não
recebeu comandos de cálculo, autorização de descida ou liberação de revisão.

## Aros de mesmo diâmetro e centros manuais na montagem

| Etapa em 01/01/2027 | Revisão |
|---|---|
| Referência JS | `fe9df17bdc9875d3366f924650b79fb10d4da0c5` |
| Entrada limpa | `5e71e828243fcea1e78a01c52f00518580527498` |
| Correspondência entre instâncias | `7617655d8da0b34898f187a24334311e76941b4a` |
| Edição manual e integração | `e3e026ae9141b194a60ec5bcfb84421871615afb` |

### Escopo e correção do porte

O teste anterior do painel passava o vetor salvo diretamente a `assemblyCAD.profiles`.
Isso confere o serviço, mas omite a restauração da seleção da interface. O controle
`createAssemblyTargets` reconstrói um conjunto de IDs e o lê na ordem da montagem.
O [teste corrigido](../../../../tests/parity/f5/assembly-step-panel.mjs) usa o próprio
`restore` e `read` do JS. Com `[i2,i1]`, o painel deve mostrar primeiro o furo de
`i1`, mesmo que a peça destacada seja outra. O Rust corrigiu essa ordem na leitura
do painel. O serviço continua respeitando a ordem recebida. Não se altera o arquivo.

O [controle de diâmetro](../../../../native/ui/src/placement/assembly/step.rs) usa
`assemblyCAD.profiles(ids)` como referência. Lê os aros de todas as instâncias STEP
escolhidas e chama a correspondência Rust existente. A lista de detecção continua a
exigir os critérios específicos de `profiles(ids,true)`. Uma seleção por diâmetro
não confirma a profundidade nem a preparação.

- O botão pertence a mandrilamento, rosca fresada, alojamento e macho. Só fica ativo
  com um círculo STEP válido no fim da seleção. O raio é comparado com diferença
  estritamente menor que 0,000001 mm. A ordem de inclusão é por Z decrescente e,
  em empate, pela ordem dos aros. Preserva-se a seleção anterior, inclusive um aro
  inferior. Um centro a menos de 0,0005 mm em XY é repetido.
- Mesmo sem novos centros, uma correspondência bem-sucedida revoga a confirmação
  correspondente e descarta o resultado do rascunho. Se o limite de mil for excedido,
  inclusive na segunda inclusão da mesma ação, o rascunho permanece inteiro.
- A [edição manual](../../../../native/ui/src/placement/assembly/step/centers.rs)
  compartilha com a peça única a conversão entre G54 e o modelo, a validação de
  duplicatas e a apresentação da lista. O trabalho ficou restrito a rascunhos XYZ
  com alvos presentes. A remoção do último centro manual permite voltar à comparação
  pelo raio do círculo anterior. Sem importação de autorizações, aprovação de alturas
  ou comandos de cálculo na montagem.

### Prova pela interface

Os grupos de montagem abaixo foram exercitados no egui nativo e no canvas WASM do
Edge. São 47 cenários, 96 cliques, 24 edições e 99 comparações completas de estado
por alvo, nos dez idiomas. As recusas de entrada manual e de excesso de centros foram
conferidas pelo texto de erro e pelo estado preservado.

| Grupo de montagem | Casos | Estados | SHA-256 dos cenários |
|---|---:|---:|---|
| [assembly-matching](../../../../tests/parity/f5/assembly-matching-panel.mjs) | 22 | 23 | `478e3a7c635d3861c1eaa734537e58f907d84bba6f6b0148b6b70517ea429253` |
| [assembly-step](../../../../tests/parity/f5/assembly-step-panel.mjs) | 15 | 37 | `5901854b2ff14b9a6bbf14ba36476a1fe4c5bd61263b769a98dd6eba2baa07f6` |
| [assembly-centers](../../../../tests/parity/f5/assembly-centers-panel.mjs) | 10 | 39 | `f9ee9f8a79fb8231ac6ecd398a3fa4a7cfe595b2ca725a79b95b691b0132a755` |

Incluídos alvos em ordem inversa, rotação de uma cópia, alturas distintas, exclusão
de uma terceira cópia e de malha sem STEP, dois lados da tolerância XY, seleção com
mil centros e nova tentativa sem repetição parcial. Os testes de edição incluem as
quatro direções, os nove pontos de origem, fresa plana, broca e montagem só de malha.
Passaram ainda três testes Rust do leitor e proteções de furação. No código final,
passaram seis testes do painel nativo, inclusive os controles gerais de montagem.
No Edge, o controle de peça única `step-matching` passou em dez casos na primeira
revisão e `centers` em onze casos na segunda, com 25 recusas e 24 saídas de controle
no último grupo.

Com as opções e variáveis de [F5-EDITOR](F5-EDITOR.md#reprodução), usar as pastas
preservadas nos comandos de comparação. A compilação abaixo identifica a origem dos
artefatos e deve usar um destino de saída novo se repetida.

```powershell
$env:OFICINA_REGION_FIELDS=Join-Path $PWD 'artifacts/131/selection-geometry-01'
# Para recompilar, escolher uma pasta nova em $destino.
cargo build @ui --example operation_web --target wasm32-unknown-unknown
& $bind native/ui/target/wasm32-unknown-unknown/debug/examples/operation_web.wasm --target web --no-typescript --out-dir $destino
# Primeira revisão
$env:OFICINA_F5_PANEL=Join-Path $PWD 'artifacts/131/step-assembly-ui-02'
cargo test @project --lib -- machining::assembly machining::holes
cargo test @ui --test operation_editor -- placement::assembly centers::xyz_step_matching --test-threads=1
node tests/parity/f5/panels.mjs assembly-matching assembly-step step-matching
# Segunda revisão
$env:OFICINA_F5_PANEL=Join-Path $PWD 'artifacts/131/step-assembly-ui-03'
cargo test @ui --test operation_editor -- placement::assembly centers::xyz_centers centers::xyz_step_matching --test-threads=1
node tests/parity/f5/panels.mjs assembly-centers assembly-matching assembly-step centers
```

| Artefato sob `artifacts/131` | SHA-256 |
|---|---|
| step-assembly-ui-02/operation_web.js | `dedd9cc3c27fdf5fd4221ba9cfcb939ec9efdf671091adf91071ade54e6359db` |
| step-assembly-ui-02/operation_web_bg.wasm | `128fbb9f100bd124e20225ac08dc48858aefd9aac6adafa7df3275890a53e9c2` |
| step-assembly-ui-03/operation_web.js | `6b9786d30657566cf7458ed10fd2760147b78cf537a6d66c06ce9e73b71d0ad5` |
| step-assembly-ui-03/operation_web_bg.wasm | `f821770a1de17bdcfd5f52b07c5b7f0fb98a4b8e700f8d5239b6ac9347cf49c9` |

## Revisão de alturas no rascunho de montagem

Em 01/01/2027, entrada limpa `5f84ed9e35caca51556e174a8391178faa43bb97`, código testado
`95cb45264f1f3f8d2814632da9093f6b6fe1c179`, referência `fe9df17bdc9875d3366f924650b79fb10d4da0c5`.
O [painel egui](../../../../native/ui/src/placement/assembly/step/heights.rs) usa o mesmo
diálogo de peça única para `reviewSTEPDrillingHeights` em furação convencional,
mandrilamento e rosca por fresa. Relê os perfis das instâncias selecionadas e a origem
G54 ao abrir e ao aplicar. A revisão é local à sessão e não vai para o arquivo.
Alterações de cena ou seleção a descartam. A confirmação altera os quatro campos de
limites do rascunho, invalida o resultado e conserva as operações salvas. Mantém
`drillPrepared` na furação e limpa `blankConfirmed` nas outras duas operações.

O [comparador](../../../../tests/parity/f5/assembly-heights-panel.mjs) usa os perfis,
a sugestão e os limites da referência. O painel recebe a montagem original e os
eventos do usuário. A sugestão esperada nunca é uma entrada do Rust.

- Os 20 cenários novos nos dez idiomas passaram no egui nativo e no Edge com WASM.
  Por alvo foram 35 cliques, dez edições, 20 verificações de texto e 37 comparações
  completas de estado. Exercitados furos cegos e passantes, um ou dois alvos, zero
  fracionário ou na base, cancelamento, ponta editada, confirmação por Enter e clique
  durante deslocamento de instância. O rascunho ficou intacto nos erros.
- Sete mensagens verificadas pelo campo de erro da seleção abrangem limites
  incompatíveis, centro manual junto com STEP, identificação perdida, alturas
  diferentes e comprimento útil insuficiente. O contador geral de recusas do painel
  não inclui esse campo. Cinco combinações não exibem o botão de revisão.
- Sete testes de serviço e seis testes nativos de painel aprovados. O serviço
  descartou a revisão antiga ao trocar sessão, alvos, ordem dos centros ou Z de G54,
  inclusive com deslocamento de 0,0001 mm. Os cinco grupos no Edge somaram 77 casos.
  Os quatro grupos de montagem somaram 136 comparações de estado por alvo.

Com as opções de [F5-EDITOR](F5-EDITOR.md#reprodução), usar os artefatos locais
preservados. Para outra compilação do painel usar o comando do bloco anterior com
uma pasta nova de saída do wasm-bindgen.

```powershell
$env:OFICINA_REGION_FIELDS=Join-Path $PWD 'artifacts/131/selection-geometry-01'
$env:OFICINA_F5_PANEL=Join-Path $PWD 'artifacts/131/step-assembly-ui-04'
cargo test @project --test editor -- step:: --test-threads=1
cargo test @ui --test operation_editor -- placement::assembly centers::xyz_step_holes --test-threads=1
node tests/parity/f5/panels.mjs assembly-heights assembly-step assembly-matching assembly-centers step-holes
```

| Evidência | SHA-256 |
|---|---|
| assembly-heights | `b3574b9b898bdfdf5a7a604f4749dc84d33a35c924b903ac1d8cbf7e02c44b81` |
| assembly-step | `5901854b2ff14b9a6bbf14ba36476a1fe4c5bd61263b769a98dd6eba2baa07f6` |
| assembly-matching | `54dac32369e09c4561b7fc41ba5526507007bd6baaaa82e62f0e3d13e8e4b7c1` |
| assembly-centers | `5b6b0718167d12b80553d3582978973afebed97bf99b47cce3706827b6e730be` |
| step-holes | `be80cc53cbee899cfaa3403da9b0ac089bf34df21c0ef669ac1dedfab456a15b` |
| step-assembly-ui-04/operation_web.js | `352eae7e607ff1e2843b8ed73112cd896595ddd0124f86bfad1dcc8db75c6332` |
| step-assembly-ui-04/operation_web_bg.wasm | `191d0e64bab76fa10ddccca4408beab54a9553394efcf35bfdaf34494d17e9f0` |

Fora da prova ficaram a escolha de aros no desenho da montagem, montagem rotativa,
instalador e tablet. O painel não habilitou cálculo, simulação ou saída de máquina.

## Seleção de aros no desenho da montagem fixa

Em 01/01/2027, entrada limpa `db2323a816702db5a1aa5303213359c79237faa6`, código testado
`663838ddc1e4368c0d2ddab0f9417bccd15b9b00`, referência `fe9df17bdc9875d3366f924650b79fb10d4da0c5`.
O [painel da montagem](../../../../native/ui/src/placement/assembly/step/drawing.rs)
liga o comando de seleção ao [desenho XYZ compartilhado](../../../../native/ui/src/operation_editor/canvas.rs).
O botão inicia a seleção pela vista superior. A malha do bloco, os contornos e os
eventos usam a mesma projeção. O painel considera os alvos da operação na ordem da
montagem, independentemente da linha em destaque na árvore.

Os perfis vêm de `assembly_step_profiles` sem filtro de profundidade. A seleção usa
o [mesmo cálculo de distância](../../../../native/project/src/machining/editor/step/pick.rs)
da peça única e conserva os perfis não circulares na decisão. A identidade inclui a
instância. Selecionar ou remover um centro invalida a prévia e a confirmação adequada
do rascunho. Mudar a geometria descarta a câmera temporária, os perfis e o clique
em curso. Uma revisão modal impede cliques no desenho. Nenhum centro vem do adaptador
web. As operações salvas ficam intactas.

O [comparador](../../../../tests/parity/f5/assembly-canvas-panel.mjs) projeta os aros
do JS na área disponível e aciona o painel com eventos de ponteiro. Os 14 cenários
nos dez idiomas passaram no egui nativo e no Edge com WASM. Por alvo foram 67 cliques,
uma edição, 15 comparações de mensagens e 64 comparações do estado completo.

- Furação, mandrilamento, rosca por fresa, alojamento e macho. Cópias giradas a 90°
  e 180°, quatro direções de G54, alvos em ordem inversa e bordas coincidentes em Z
  distintos. A seleção escolheu a borda superior. Um clique também removeu o centro
  manual a 0,00049 mm. Após mover a instância, o novo clique usou a posição atual.
- Vista lateral, perfil não circular, peça fora dos alvos e zoom com o botão pressionado
  preservaram o rascunho. Sem alvos, com ID ausente, em faceamento ou com ângulo
  rotativo, o comando não apareceu.
- Os seis grupos no Edge somaram 91 cenários, 329 cliques, 45 edições e 200 comparações
  de estado da montagem. Os sete testes nativos incluíram ainda o grupo geral de
  montagem. Os quatro grupos anteriores mantiveram os hashes do lote de alturas.

Reprodução com as variáveis de [F5-EDITOR](F5-EDITOR.md#reprodução). Para recompilar,
usar o comando de `operation_web` e uma pasta nova de saída para wasm-bindgen.

```powershell
$env:OFICINA_REGION_FIELDS=Join-Path $PWD 'artifacts/131/selection-geometry-01'
$env:OFICINA_F5_PANEL=Join-Path $PWD 'artifacts/131/step-assembly-ui-05'
cargo test @ui --test operation_editor -- placement::assembly centers::xyz_step_canvas --test-threads=1
node tests/parity/f5/panels.mjs assembly-canvas step-canvas assembly-heights assembly-step assembly-centers assembly-matching
```

| Evidência | SHA-256 |
|---|---|
| assembly-canvas | `7d655e04c53d3caee3f7d64fe73a50cb7d0e3c30ac483f26d43ccca77e5da30f` |
| step-canvas | `fc83fd081a568381fb11854cc573a96dd933f1e715f2d2ed95a7a47003767698` |
| step-assembly-ui-05/operation_web.js | `206167524468ba278e2d5918ddc8f04581a4397abd4fb652409235a74932db8e` |
| step-assembly-ui-05/operation_web_bg.wasm | `8aeb82615aba275eda567d5481abec04b1e91ae7387c1c722e3f435bcf059b79` |

As provas usam o componente egui no Windows e a entrada `operation_web` no Edge.
Não cobrem aplicativo instalado, tablet, montagem rotativa ou edição da lista dos
alvos. Nenhuma operação de montagem foi calculada ou liberada por este lote.

## Lista de peças a usinar na montagem fixa

Em 01/01/2027, entrada `19bcebe80634e7c42a0dab05f643e2963d7eb74f`, código
`7ecea66892ee9c2a5c5c918f2b3a68216a898025`, referência `fe9df17bdc9875d3366f924650b79fb10d4da0c5`.
O controle existente no [legado](../../../../src/assembly/assembly-targets.js) permite
definir os alvos da operação independentemente da instância ativa. O [painel Rust](../../../../native/ui/src/placement/assembly/targets.rs)
porta essa lista para `drill`, `bore`, `thread`, `tap` e `screwSeat` na montagem fixa.

- Marcar uma instância, todas ou nenhuma, ou incluir todas as cópias de uma origem
  sem remover as outras. Preservar a ordem da montagem e distinguir STEP e STL
  homônimos. Duplicar não seleciona a cópia automaticamente. Remover exclui o ID.
- Ao trocar os alvos, descartar a prévia e os centros do rascunho, fechar a seleção
  STEP pendente e recalcular índices, geometria e alturas. A seleção vazia exige
  revisão da área. O callback original de troca de peças preserva `drillPrepared`,
  `tapConfirmed` e `blankConfirmed`. As operações salvas permanecem intactas.
- O [comparador](../../../../tests/parity/f5/assembly-targets-panel.mjs) aciona os eventos
  de `createAssemblyTargets` em um DOM de teste e compara o estado com o painel egui.
  Os dez cenários novos nos dez idiomas somam 77 cliques, 166 campos e 63 comparações
  de estado por alvo. O cálculo de montagem permanece desabilitado.

Reprodução com as variáveis e o comando de compilação de [F5-EDITOR](F5-EDITOR.md#reprodução).
As provas usaram o componente nativo em Windows e o painel WASM carregado no Edge.
Sete testes nativos passaram. Os seis grupos no Edge somaram 91 cenários e 263
comparações de estado, incluindo os dez cenários novos.

```powershell
$env:OFICINA_REGION_FIELDS=Join-Path $PWD 'artifacts/131/selection-geometry-01'
$env:OFICINA_F5_PANEL=Join-Path $PWD 'artifacts/131/step-assembly-ui-06'
cargo test @ui --test operation_editor -- placement::assembly --test-threads=1
node tests/parity/f5/panels.mjs assembly-targets assembly-canvas assembly-heights assembly-matching assembly-step assembly-centers
```

| Evidência | SHA-256 |
|---|---|
| assembly-targets | `d756a20a8301726bd885b389a5723cb36133d3674fcea6e5e49059860d75dfd7` |
| step-assembly-ui-06/operation_web.js | `665ed41d8f68274fbc9900189fd2bb14d60ee0f2de16c037912ff9bdaa65c92f` |
| step-assembly-ui-06/operation_web_bg.wasm | `aca54348939f5c016ab6e693a49adc9d297dac1c056f85a54ab4cf161a07b1fa` |

Ficam fora deste lote a seleção de peças pelo clique na vista, montagem rotativa,
aplicativo instalado e tablet. Sem cálculo de trajetória, simulação ou emissão de NC.

## Clique nas peças da montagem fixa

Em 01/01/2027, entrada limpa `43276fb7719de2ed4adb5c2541c1d04d74f6e98f`, código testado
`c54b5448c461dba32e787168dd9a7a7fedf47eac` na branch `experiment/131-rust-paridade`.
Referência `fe9df17bdc9875d3366f924650b79fb10d4da0c5`. P16 e P27–29, na edição
dos alvos de furação, mandrilamento, rosca por fresa, alojamento e macho.

Em **Peças a usinar**, **Escolher na vista 3D** inicia a seleção. O clique marca ou
desmarca a instância visível. A lista, o contador e o destaque das faces acompanham
a seleção. Concluir ou Esc sai do modo. Uma seleção vazia exige revisão da área.
A linha ativa da montagem é independente. A cópia só entra quando escolhida.

O [teste original](../../../../tests/auto/assembly/assembly-targets.test.mjs) e o
[comparador do painel](../../../../tests/parity/f5/assembly-pick-panel.mjs) usam
`createAssemblyTargets`. O comparador consulta também `visibleMeshHitAt` de
[app.js](../../../../src/app/app.js#L2382-L2388) e envia ao egui eventos de entrada.
O [porte](../../../../native/ui/src/placement/assembly/step/parts.rs) projeta os
triângulos originais em f64 no quadro do desenho, descarta determinantes com módulo
menor que 1e-8 e escolhe a maior profundidade interpolada, mantendo a primeira em
empate. O índice global identifica a instância pelo intervalo `[start, start + count)`.
A lista e o clique usam a mesma substituição de alvos. Trocar os alvos descarta
centros, prévia e revisão STEP. Uma mudança na cena substitui a malha e cancela o
clique pendente. A câmera permanece durante a escolha de peças.

### Provas do clique

- [Entrada pelo portátil](../../../../tests/parity/f5-assembly-pick-entry.mjs) em
  Edge 159.0.4402.78 offline, 1180 × 820, DPR 1, português. SHA-256 do HTML
  `39e525bd1a78416901a07609ec672aab43c4a3d38dc052c4bd66b210e4e03d49`.
  Abrir projeto sintético com dois blocos, iniciar Furação, Geometria, escolher na
  vista e usar Topo. A mesma montagem e rascunho abriram no WASM. Após cada clique
  nos dois alvos, os IDs foram `i1,i2`, `i1,i2` (espaço vazio), `i2` e nenhum.
  A instância ativa ficou em `i1` e Esc encerrou a escolha. No WASM, duas amostras
  de 5 × 5 pixels nas peças distinguiram o destaque inicial (25 e 0) e acompanharam
  a lista a cada clique. Não se exige igualdade de pixels entre os programas.
- Em Windows, dois testes unitários de profundidade e área projetada e oito regressões
  de painel passaram. No ensaio inicial, o novo teste de clique e o Edge detectaram
  perda do segundo clique ao desmarcar a última peça. O painel reiniciava a geração
  em todo quadro sem alvos. A correção preserva a geração entre os quadros vazios
  sem dispensar a invalidação por mudança da cena ou dos alvos. O teste nativo
  afetado passou após a correção. Os oito controles nativos anteriores não foram
  repetidos. No Edge foram executados novamente os controles do painel afetado.
- Os 12 cenários de `assembly-pick` passaram no egui nativo e no Edge, dez idiomas,
  102 cliques, 274 campos e 93 comparações do estado por alvo. Incluem vistas
  isométrica, superior e lateral com oclusão, quatro direções de G54, rotação de
  cópia, alternância com aros STEP, alteração do zoom entre pressão e soltura,
  cópia e remoção, edição pela lista, preservação de operações e ausência do
  comando em faceamento ou com ângulo rotativo. No Edge, oito grupos somaram
  113 cenários, 508 cliques, 45 edições, 701 campos, 356 comparações de estado
  e 20 recusas esperadas do grupo de aros em peça única.

### Reprodução do clique

Usar as [variáveis de ambiente](F5-HELICES-EDITOR.md#reprodução) da bancada.
Sem dependência nova. O diretório 07 conserva a tentativa inicial. O diretório
08 conserva também a cópia do WASM bruto anterior. Para recompilar, preservar
os artefatos e indicar uma pasta nova em `OFICINA_F5_PANEL` antes do wasm-bindgen.

```powershell
$env:OFICINA_REGION_FIELDS=Join-Path $PWD 'artifacts/131/selection-geometry-01'
$env:OFICINA_F5_PANEL=Join-Path $PWD 'artifacts/131/step-assembly-ui-08'
# Para recompilar, indicar acima um destino ainda inexistente
if (!(Test-Path -LiteralPath $env:OFICINA_F5_PANEL)) {
    New-Item -ItemType Directory -Path $env:OFICINA_F5_PANEL | Out-Null
    Copy-Item -LiteralPath "$ex/operation_web.wasm" -Destination "$env:OFICINA_F5_PANEL/operation_web.before.wasm"
    cargo build @ui --example operation_web --target wasm32-unknown-unknown
    if ($LASTEXITCODE -ne 0) { throw 'Falha na compilação' }
    & $bind "$ex/operation_web.wasm" --target web --no-typescript --out-dir $env:OFICINA_F5_PANEL
    if ($LASTEXITCODE -ne 0) { throw 'Falha ao criar o módulo' }
}
# Testes
node tests/auto/assembly/assembly-targets.test.mjs
cargo test @ui --lib -- placement::assembly::step::parts --test-threads=1
cargo test @ui --test operation_editor -- placement::assembly centers::xyz_step_canvas --test-threads=1
node tests/parity/f5-assembly-pick-entry.mjs
node tests/parity/f5/panels.mjs assembly-pick
node tests/parity/f5/panels.mjs assembly-targets assembly-canvas assembly-heights assembly-matching assembly-step assembly-centers step-canvas
```

| Evidência | SHA-256 |
|---|---|
| assembly-pick | `224e3fdcd8c90f97a605747818a2e9d8cad7f79750aff31bfe02c1b293828cee` |
| step-assembly-ui-08/operation_web.js | `efd1144060a1ab003194cbc84b2aa1cd1d789ac8a6408f4c2b4f535ca2995e3d` |
| step-assembly-ui-08/operation_web_bg.wasm | `8f741df04b671bf30832ae8ec4f04d34a2577017dbdc0c2bda8310670a6697d3` |

O destaque cobre as faces selecionadas. Ficam pendentes o contorno XY adicional
de `assemblyOutline`, a integração da cena completa, tablet, instalação e hardware.
O teste nativo é do componente egui. O navegador usa `operation_web`.
Não foram habilitados cálculo de montagem, simulação ou saída.
