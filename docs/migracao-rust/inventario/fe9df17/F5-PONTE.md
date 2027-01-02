# F5 · Ponte para o núcleo `cam-core` · 02/01/2027

Etapa A do [plano](F5-PLANO.md). O porte chama as mesmas funções do WASM do aplicativo antigo, sem passar pelo JavaScript.
Nenhuma conta, margem, recusa ou ordem de operação mudou.

## Como usar

Em `native/project`, importar de `oficina_parity::kernels` (recurso `kernels`, já ligado). O código está em
`cam-core/src/kernels.rs` e nos arquivos `bridge.rs` de cada módulo, atrás do recurso `rust-kernels`.

| Tipo | Uso no JavaScript |
| --- | --- |
| `Projection` | `adaptive-geometry.js`, folga contra a projeção da peça em um nível |
| `PlanarIndex` | `planar-kernel.js`, índices de contorno, amostras, isolinhas, corte de arestas, folga de paredes |
| `AssemblyShapes`, `AssemblyMesh` | `assembly-kernel.js`, conflitos entre peças e contato de malha |
| `PocketField` | `pocket-kernel.js`, campo de distância, cobertura e candidatos de ligação |
| `ConventionalGrid`, `TransferGrid` | `conventional-kernel.js`, desbaste convencional e estoque das transferências |
| `RestStock` | `rest-kernel.js`, resíduo |
| `CutStock` | `adaptive-2d*.js` e `adaptive-hybrid.js`, estoque, ondas, sondas de passagem, âncoras e curvas híbridas |
| `SurfaceIndex`, `SupportGrid` | `parallel-kernel.js` e `parallel-grid.js`, contatos, certificados e grade |
| `ReachIndex` | `reach-kernel.js`, alcance da ferramenta |
| `ContourSections` | `z-contour-kernel.js`, seções por nível |
| `VCarve` | `vcarve-kernel.js`, tangentes, conferência e mapa do material restante |
| `LinkMotion` | `link-kernel.js`, só a duração. A grade de ligações segue em `cam::local_links::Replay` |

- **Um valor por cálculo.** Cada valor guarda o próprio estado, como uma instância do WASM. O estado só entra no
  `thread_local!` durante uma função e volta ao dono em seguida, mesmo após pânico.
- **`None` ou `false` na criação é recusa do núcleo.** Ali o JavaScript calcula por conta própria ou para com mensagem.
  A etapa de cada operação porta esse desvio. A ponte não o substitui.
- **`order` vem pronto.** É o `orderSurfaceIds` do JavaScript. `surface/finish.rs` já tem o porte,
  só para triângulos e folhas de 8. Generalizar antes de usar nos demais casos. Folhas de 8, exceto
  `load_edges` com `split` e as facetas de `ReachIndex::new`, com 12. Nos contatos de `ReachIndex::query`, 8.
- **Inteiros.** O JavaScript descarta a fração ao chamar o WASM, como no `limit` de `check_cut`. Truncar antes de chamar.
- **Ordem errada interrompe com pânico**, no ponto em que o WASM pararia com erro. Exemplo: `level` depois de `cover`.
- **Coordenada não finita** em `Projection` e `PlanarIndex` é recusada antes do núcleo. O WASM não conferia.

Ficam para a F6 `fixture`, `simulation`, `nc` e `timing`.

## Comprimento de aresta

`drawing_topology` era o único ponto do núcleo com função do sistema. O `hypot` do WASM compilado pelo Rust 1.101
devolve sempre o valor mais próximo. Fora do WASM, `vcarve/length.rs` faz a mesma conta com inteiros exatos.
Em 4 milhões de pares os dois alvos coincidem. A função do Windows difere em 443.545 deles.

## Prova

`tests/parity/f5/kernels/compare.mjs` grava as chamadas feitas pelo JavaScript ao WASM real de `cam-bytes.js`, em
21 testes originais e em um roteiro com recusas, limites e cálculos intercalados. `cam-core/examples/replay.rs`
repete tudo pela ponte, na mesma ordem, e confere retorno e memória em bits. Buffers acima de 64 bytes são
comparados por resumo de 64 bits. De cada instância entram até as primeiras 40 mil chamadas.

| Medida | Windows | WASM |
| --- | ---: | ---: |
| Chamadas iguais | 1.404.700 | 1.404.700 |
| Instâncias | 556 | 556 |
| Trocas de instância | 108.290 | 108.290 |
| Operações conferidas | 107 | 107 |
| Diferenças | 0 | 0 |

O teste falha se uma função do escopo for chamada sem registro. Passaram também 45 testes do `cam-core`
e os 215 casos do grupo `planar` no Windows.

O WASM do `cam-core`, compilado com as opções de `build-cam-core.mjs` antes e depois da mudança, tem os mesmos bytes
(SHA-256 `d98ee3b50771a55a46ba5d829f646a84bb401b294635082232a14e18e6811053`). Ele já não era igual ao
`cam-bytes.js`, feito com Rust 1.94.0. Por isso `cam-bytes.js` não foi regravado e é ele que serve de referência.

## Revisão independente

Outro agente, só de leitura, conferiu chamadas, posse do estado, recusas, `length.rs` e a prova. Não achou bloqueio.
Pediu uma proteção em `PocketField::level` depois de `cover` e repetir a prova no código final. As duas coisas foram
feitas. Também foram atendidas as falhas de cobertura que apontou no comparador.

- Revisão 1 aprovada quanto ao acesso a contatos e certificados do paralelo.
- Revisão 2 aprovada quanto à exposição da região projetada.
- Revisão 3 aprovada quanto ao compartilhamento de `vcarve.rs`.

A aprovação cobre o acesso. Não libera percurso, margem, recusa, exportação nem G-code. Cada operação ainda precisa da
própria comparação com a referência. As revisões 4 e 5 não mudaram.

## Alturas do faceamento e do 2D (B38)

Em `ff764cc1`. `surface/links.rs::planar` repete `local-links.js` para o faceamento com fresa reta e `contours2d`.
Fresas especiais continuam sem alturas, como no JavaScript. `pockets/transfer.rs` é o porte de
`contour-transfer-proof.js`, que baixa alturas e encurta a troca de camada quando isso reduz o tempo estimado.

- `contourHeight` e `contourPreviousZ`: a regra está em `pockets/height.rs`. O desenho DXF traz a própria altura
  e não a lê, como no JavaScript. Hoje só a sonda `height` da comparação usa a função.
- `leads` com `enabled: false` sai dos parâmetros em `Work::run`. Ativo, nulo ou malformado é recusado.
- Com escolha de mergulho, os parâmetros não mudam. `PlungeChoices` ficou como estava.

`setup.mjs` e `pockets.mjs` comparam `pathEntryHeights`, `pathRetractHeights`, `pathDirectLinks` e `pathSmoothLinks`,
inclusive a ausência. `planar.mjs` já comparava. `leads.mjs` confere 35 combinações de operação, ferramenta e área.
Três varreduras aleatórias de 700 casos no Windows não mostraram diferença, e a revisão independente fez outras
sem achar percurso diferente. Ela apontou a aceitação de haste inválida, já corrigida. Cerca de 15% dos casos
aleatórios de 2D são recusados pelo Rust por falta do cálculo geral.

```bash
OFICINA_F5_WASM=<machining_web.js> node tests/parity/f5/compare.mjs setup planar pockets surface holes
OFICINA_F5_WASM=<machining_web.js> node tests/parity/f5/leads.mjs
```

## Reprodução

Na raiz, com o ambiente de [F5-EDITOR](F5-EDITOR.md#reprodução). `T` é uma pasta local para compilação e gravações.

```bash
B="--manifest-path cam-core/Cargo.toml --release --locked --offline --target-dir $T/core --features rust-kernels,rust-xy"
cargo build $B --example replay
cargo build $B --example replay_web --target wasm32-unknown-unknown
node tests/parity/f5/kernels/compare.mjs $T/trace $T/core/release/examples/replay.exe \
  $T/core/wasm32-unknown-unknown/release/examples/replay_web.wasm
```
