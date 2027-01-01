# F5 · P31 · Duas entradas helicoidais no editor

**2 dos 33 pedidos foram comprovados de ponta a ponta no editor experimental.**
A F5 continua aberta. Restam 12 desbastes reabertos e 19 perfis de pares circulares.
O cálculo em memória permanece inelegível para saída. Não houve validação de máquina,
simulação, programa NC, produção ou autorização de uma família inteira de peças.

| Marco de 01/01/2027 | Revisão local |
|---|---|
| Referência JS | `fe9df17bdc9875d3366f924650b79fb10d4da0c5` |
| Entrada limpa em `experiment/131-rust-paridade` | `28a766e59278899ef6e9c0a9a5703645bfe0d3de` |
| Folgas por nível, seleção e controles | `b0878e0e70c5324cd686aec0526a40840c90c6e9` |
| Cálculo autônomo e comparação isolada | `eb1c7bffd09a403385871331db985e8314222c6b` |
| Editor normal, testes e recompilação da bancada | `741f7c522777ae0943133eae2f20e720ab5a1050` |
| Contraprova dos nove perfis recusados | `a9a09b77af98b7c75ab83ee6fb737ec67582c156` |

## Resultado das duas edições

A [matriz de entrada](F5-TRANSFERENCIA.md) e os [hashes originais](F5-PAINEIS-DADOS.json)
identificam os dois pedidos. O teste reconstrói a operação 362 e as edições em
[stock-edit](../../../../tests/parity/f5/stock-edit.mjs). Compara o SHA-256 de
`{id,input,expected}` antes de testar. Nenhum resultado esperado ou lista de consultas
acompanha o trabalho enviado ao editor.

| ID | Edição | Campos do resultado | Caminhos | Pontos | Pontos consultados | Segmentos consultados | Seleção | Primitivas examinadas |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| `stock-edit-adaptive3d-2` | Origem personalizada (0,2512 / −0,6472 / 0,1265) | 17 | 4 | 1.206 | 1.730 | 2.826 | 2.796 | 7.313 |
| `stock-edit-adaptive3d-5` | Margens 0,127 e 0,419 mm | 16 | 4 | 1.206 | 1.730 | 2.824 | 2.794 | 7.312 |

Cada pedido passa por duas camadas, cada qual com uma entrada e um corte.
A primeira edição contém também `stockEnvelope`. As máscaras e células de vetores
tipados são comparadas como listas ordenadas. Conferência numérica exata dos valores
JSON e das chaves, inclusive parâmetros, origem, limites, área, avanços por segmento,
alturas, continuações, rampas, arcos, microelevações, estoque e estatísticas de malha.
Na reabertura, o editor materializa o padrão `pathControl=continuous`. O JS com esse
mesmo parâmetro conserva todos os outros campos. As 1.704 coordenadas XY das isolinhas
brutas são uma etapa da [grade](F5-GRADE-HELICES.md), fora da contagem de pontos finais.

## Escopo e implementação

O porte direto exigia acesso a `ProjectedRegion` recusado na revisão 2.
A alternativa passou pela revisão automática para escrita e integração local. A negativa
original permanece em vigor. O núcleo, a API planar, as escolhas protegidas e o
legado não sofreram mudança. Nenhuma implementação recusada foi reaproveitada.

- [Admissão](../../../../native/project/src/machining/surface/floor_scope.rs).
  A seleção ocorre depois das validações comuns de superfície e de desbaste, antes do
  despacho do rasgo aberto. Não existe segunda tentativa depois de uma recusa.
  A requisição só admite modelo e parâmetros, as 36 chaves conferidas, as faces
  ordenadas 10 e 11, uma das duas configurações e o padrão explícito na reabertura.
  O resumo SHA-256 de tamanho e 50 triângulos ordenados em binary64 little-endian
  identifica a malha de entrada. Os zeros com sinais distintos representam o mesmo
  valor geométrico. O resumo é calculado localmente. Não guarda respostas, não atesta
  segurança e não concede permissões. Outros pedidos seguem pela rota anterior.
- [Corredor](../../../../native/project/src/machining/surface/corridor.rs).
  Cada camada recorta a malha inteira e refaz o índice ordenado de caixas.
  Cada primitiva ativa precisa caber inteira em um dos três semiplanos externos do
  retângulo. Uma aresta projetada tem de cobrir cada uma das três paredes por inteiro.
  Para um ponto interno, a menor distância às paredes limita a folga e é atingível.
  Cada afastamento é afim ao longo de uma corda. Basta o menor afastamento nas
  extremidades para essa verificação adicional. A busca nas primitivas conserva
  ponto mais próximo, empates e ordem das consultas. Máximo de 20.000 consultas
  de ponto e segmento por operação e 250 milhões de exames de primitivas.
- [Seleção](../../../../native/project/src/machining/surface/floor_selection.rs).
  A região selecionada é verificada separadamente, com o campo conservador da grade
  e as amostras dos segmentos. Uma máscara discreta sozinha não prova a folga.
- [Planejador](../../../../native/project/src/machining/surface/floor_plan.rs).
  Reconstrói níveis, estoque, isolinhas, piloto helicoidal, refinamento, suavização,
  ligações, avanços e arcos a partir da entrada. O piloto exige reserva sobre o disco
  inteiro. As cordas dos arcos incluem a reserva de flecha. Há verificações de
  orçamento e cancelamento. O editor conserva alcance, validade do resultado,
  sessão, revisão, ferramenta e bloqueio de saída. O modo `geometry-review` acrescenta
  coleta de consultas e comparação por campo fora do resultado normal.

## Provas executadas

- [Bancada Windows e WASM](../../../../tests/parity/f5-floor-distances.mjs).
  Comparação da ordem de consultas escolhida pelo Rust, de cada resposta e da saída
  autônoma por campo. O relatório da bancada tem um campo adicional de rastreamento.
  Foram recusadas obstruções na abertura, um triângulo cruzando a região, um ressalto
  visível só na segunda camada, deslocamentos de borda de ±10⁻¹⁰ mm, consulta externa
  e tentativa de fornecer consultas ao cálculo autônomo.
- [Editor Windows e WASM](../../../../tests/parity/f5-floor-editor.mjs).
  Resultado direto, gravação em memória, entrega tardia, reabertura e quatro
  interrupções por pedido no WASM. Os 272 controles de entrada conservaram a resposta
  do executável anterior. Houve 270 recusas. Remover `originZ` do primeiro pedido ou
  `marginY` do segundo manteve os dois caminhos da estratégia anterior de rasgo aberto.
  Incluem mudanças de um passo binário, chaves desconhecidas, fixações e contextos extras.
- [Testes nativos](../../../../native/project/tests/floor_editor.rs).
  Cancelamento em andamento, retorno após edição e após cancelar, gravação bloqueada
  depois de falha, restauração e recálculo. Passaram 26 testes de integração
  (9 de cliente, 13 de editor, 1 de hélices e 3 de cálculo) e 11 testes internos de usinagem.
- [Painéis](../../../../tests/parity/f5-floor-panel.mjs) em Windows com egui e
  [Edge 159.0.4402.78](../../../../tests/parity/f5-floor-edge.mjs) com canvas e worker.
  53 cenários por alvo, com cada hélice nos dez idiomas, os 31 casos ainda pendentes
  e os dois controles de B20. No Edge, 186 cliques, 59 edições, 39 recusas esperadas,
  63 resultados conferidos, incluindo 42 comparações integrais e duas interrupções
  no ponto 80 do worker seguidas de recálculo. SHA-256 dos cenários
  `cfdd0d986b43ea46232c63c0e11540872534afa46bb8b1971d5de657785fc396`.
  O roteiro histórico `blocked` descreve os dois erros anteriores. Foi conferido na
  entrada. O novo roteiro preserva os demais cenários e usa o oráculo JS nas duas edições.
- Comparadores originais em Windows e WASM, com 218/218 em `surface`, 134/134
  em `stock-edit` e 615/615 em `editor`, incluindo 131 recusas esperadas. O lote de
  estoque original exclui as duas hélices. Foram testadas à parte. Mais 217 controles de
  limites em 18 famílias e seis entregas de superfícies no Edge. B20 permaneceu bloqueado
  com seis números não finitos observados no recorte da referência.
- O verificador histórico `f5-helix-grid.mjs` parou na checagem da árvore anterior
  por diferenças preexistentes de montagem STEP desde `d974de88`. Não foi contado
  como aprovado. A nova bancada reproduziu os dois hashes publicados da grade, sem
  editar o verificador histórico, as fontes de referência ou os dados congelados.

## Complemento do Claude Máx e limites dos demais pedidos

Houve uma única consulta complementar na conversa isolada autorizada, com as lacunas
do [plano anterior](F5-ENTRADAS-GEOMETRICAS.md#plano-de-implementação-e-revisão).
O pedido explicitou a liberdade de propor algoritmo diferente exclusivamente nos 33
casos, mantendo equivalência integral, proteções, revisões obrigatórias e negativas.
A resposta ficou disponível às 14h35 no aplicativo. Não foram enviados arquivos ou
código nem concedidas permissões. O parecer orientou o trabalho e não substitui revisão.

1. **Hélices.** O Codex implementou o escopo restrito, a prova por nível e a
   comparação integral após reabrir. Os dois pedidos satisfizeram esses critérios
   no editor experimental. Ampliar o domínio ou liberar uso operacional exige avaliação própria.
2. **Nove recusas P24.** O Claude propôs encontrar em cada par uma distância inferior
   ao raio de 1 mm. O [teste exato](../../../../tests/parity/f5-radius-witness.mjs)
   conferiu os hashes, as cordas compensadas e as originais nos dois sentidos.
   Foram 426.158 pares, com interseções e projeções comparadas por inteiros em unidades
   de 2⁻⁵² mm. As fronteiras se tocam ou cruzam em `crossing` e `tangent`.
   Em `width`, `offset` e `allowance` há distância abaixo de 1 mm.
   Os mínimos em `below`, `diagonal-below` e `oblique-below` excedem 1 mm.
   Em `nested` há inclusão sem contato, com distância entre as fronteiras acima do raio.
   O indicador −1 do JS não mede distância. **Só cinco das nove têm a testemunha proposta.**
   O teste inclui igualdade, limites vizinhos, degeneração, sobreposição e inclusão.
   SHA-256 `e6ca3c40bdf6c684556738dc6c68b3a9b5b98c8d7d59eadd4d86823fb7d09c48`.
   Nenhuma prova isolada substitui o primeiro segmento, a causa e a mensagem do JS.
   As nove continuam com a recusa genérica no editor. A revisão 5 continua necessária.
3. **Doze desbastes P31.** O Claude retirou a hipótese de partição contígua e propôs
   inventariar domínio, termo e origem de cada certificado, incluindo sobreposições e
   extremos ilimitados. Os dois oráculos da referência já coincidiram em
   [1.130 intervalos de 222 faixas](F5-CONSULTAS.md). Os termos públicos da referência
   têm limites, inclinação e intercepto. A deduplicação de arestas descarta a identidade
   de origem. O [controle simétrico](F5-ENTRADAS-GEOMETRICAS.md) produz cinco candidatos
   e quatro intervalos. O leitor Rust acessível não fornece essa origem, contatos ou
   certificados completos e só cobre duas ferramentas. Não há fonte independente
   permitida para esse inventário. Não se duplicou o certificador nem se pediu de novo
   o acesso negado. A revisão 1 precisa definir um contrato admissível. Só então comparar
   termos e origens em cada trecho e nos extremos, remover ou encurtar um termo como
   controle negativo e testar as 5.582 consultas de contato, 21.108 varreduras antes e
   depois do arredondamento, 888 caminhos e 7.026 pontos.
4. **Dez aceites P24.** A manutenção CAM precisa definir geometria, etapa e margem em
   [B22](BACKLOG.md). A [comparação das três medidas](F5-ALTERNATIVAS.md) já distingue
   nove afastamentos nominais e três distâncias de segmentos finais à vizinha ideal
   abaixo de 1,0015 mm. Isso não comprova colisão. Manter as recusas até a decisão e
   a revisão 5. O resultado esperado continua o JS, inclusive em `boundary`.

Nenhuma das cinco negativas foi revogada. As revisões 3 e 4 permanecem independentes.
A fase só pode fechar após os [demais critérios da F5](F5-OPERACOES.md).

## Reprodução

Mesmo ambiente e licenças de [F5-EDITOR](F5-EDITOR.md#reprodução), sem dependência
nova. Node 24.21.0, Cargo 1.101.0 e wasm-bindgen 0.2.131. Na raiz, usar os
diretórios preservados em `artifacts/131`. O teste diferencial requer o executável
anterior `floor-editor-01/machining.before.exe`. Preservar os artefatos antes de
recompilar. Os hashes identificam os arquivos locais utilizados.

| Artefato | SHA-256 |
|---|---|
| `floor-editor-01/machining.before.exe` | `527da1279f2b5e8d9e11eec17e328a7501fd9ee4f7ec01fd67bf715d21300aaa` |
| `machining.exe` | `272d34adf036c7f539d262041d41a514af453be6be88dd38260a9724646ac1bd` |
| `floor-editor-01/machining_web_bg.wasm` | `6b78e42ea2569ae4d2b0a68802e0a46cecc4b98089d1fae944b7fcf3e556fc96` |
| `floor-editor-01/operation_web_bg.wasm` | `83d4d41aa7c890b3314b5b9126e1136569dc8dc6af27a0e8720a20ab4b5aa6ba` |
| `selection_geometry.exe` | `d86d5cc9e5cb02f8be4a79b3dd57d0a478f9d95153222d79861922fde6474663` |
| `selection-geometry-09/selection_geometry_web_bg.wasm` | `5a88f7afec304917eb622416a06248d52b557afe97fda0eed192a4c79b58c686` |

Ambiente PowerShell para compilar e testar na raiz do checkout.

```powershell
$env:CARGO_HOME=Join-Path $PWD 'artifacts/cargo'
$env:RUSTUP_HOME=Join-Path $PWD 'artifacts/rustup'
$env:Path=(Join-Path $env:CARGO_HOME 'bin')+';'+$env:Path
$project=@('--manifest-path','native/project/Cargo.toml','--target-dir','native/ui/target',
 '--features','timing,oficina-parity/region-playback','--config','profile.dev.debug=0',
 '--config','profile.dev.incremental=false','--offline','--locked','-j','1')
$ui=@('--manifest-path','native/ui/Cargo.toml','--features','client','--offline','--locked','-j','1')
$bind='artifacts/test-tools/wasm-bindgen-0.2.131-x86_64-pc-windows-msvc/wasm-bindgen.exe'
$ex='native/ui/target/wasm32-unknown-unknown/debug/examples'
$env:NODE_PATH=Join-Path $PWD 'artifacts/test-tools/node_modules'
$env:CAM_BROWSER='C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe'
$destination='artifacts/131/floor-editor-01'
$probe='artifacts/131/selection-geometry-09'
$review=$project -replace 'region-playback','region-playback,geometry-review'
```

Compilação usada para gerar os dois pares de módulos, em destinos de saída novos.
Com os binários preservados, passar diretamente aos testes.

```powershell
cargo build @project --example machining
cargo build @project --example machining_web --target wasm32-unknown-unknown
& $bind "$ex/machining_web.wasm" --target web --out-dir $destination
cargo build @ui --example operation_web --target wasm32-unknown-unknown
& $bind "$ex/operation_web.wasm" --target web --out-dir $destination
cargo build @review --example selection_geometry
cargo build @review --example selection_geometry_web --target wasm32-unknown-unknown
& $bind "$ex/selection_geometry_web.wasm" --target web --out-dir $probe
```

Comparações dirigidas, painéis e regressões do bloco afetado.

```powershell
node tests/parity/f5-floor-distances.mjs
node tests/parity/f5-floor-editor.mjs
cargo test @project --test floor_editor --test editor --test machining --test client -- --test-threads=1
cargo test @project --lib -- machining:: --test-threads=1
cargo test @ui --test operation_editor -- centers::review_blocked --test-threads=1
node tests/parity/f5-floor-edge.mjs
node tests/parity/f5-radius-witness.mjs
$env:OFICINA_REGION_FIELDS=(Resolve-Path $destination).Path
$env:OFICINA_F5_WASM=Join-Path $env:OFICINA_REGION_FIELDS 'machining_web.js'
$env:OFICINA_F5_REPORT=''
node tests/parity/f5/compare.mjs surface stock-edit editor
node tests/parity/f5/boundaries.mjs
node tests/parity/f5/browser.mjs surface
```
