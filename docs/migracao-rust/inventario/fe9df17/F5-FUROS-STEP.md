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
