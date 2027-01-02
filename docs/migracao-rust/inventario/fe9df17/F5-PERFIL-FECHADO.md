# F5 · Perfil fechado do Contorno 2D · 02/01/2027

Etapa D do [plano](F5-PLANO.md), código em `8bcc2fca`. Porte direto de `2d/profile-2d.js`, sem mudar conta, margem,
recusa ou ordem. Exportação, simulação da sequência, pós e G-code continuam bloqueados até a F6.

Cobre silhueta, faces, cavidade, perfil CAD e desenho, por dentro e por fora, com fresa reta, toroidal, cônica de
ponta plana, boleadora e de forma. Inclui sobremetal, offset, largura adicional, guias, passagem única, múltiplas
passagens, rampa contínua com hélice, rampa parcial e descida vertical autorizada.

Código em `native/project/src/machining/`.

| Arquivo | Origem no JavaScript |
| --- | --- |
| `planar/closed.rs` | `generateProfile2D`: passes, vizinhos, camadas e resultado |
| `planar/closed/options.rs` | `validateProfile2D`, alturas e passes laterais |
| `planar/closed/outline.rs` | Silhueta, `resolveProfileGeometry` e interior preenchido |
| `planar/closed/offset.rs` | `profileSafeContours`, com um `Field` e contadores por contorno |
| `planar/closed/row.rs` | Posições no contorno, hélice e `partialContourLayer` de `profile-entry.js` |
| `planar/closed/tabs.rs` | Guias |
| `refine.rs` | `adaptive-contour-refinement.js`, para qualquer geometria que responda `Level` |
| `surface/arc.rs` | `fitMach3Arcs` de uma linha e `stepCircleArcs` |

## Limites

- Desenho só com círculos e fresa reta segue em `planar/circle.rs`. Esse arquivo e os `neighbor_*` não mudaram.
- No caminho geral, dois círculos próximos por fora são recusados, mesmo quando o JavaScript aceita pelas cordas
  (B22). Entre polígono e círculo o porte aceita como o JavaScript ([B53](BACKLOG.md#achados-na-etapa-d)).
- O JavaScript não limita a rampa por camadas. O porte recusa acima de 3 milhões de pontos em uma rampa ou no
  resultado, ou de 60 milhões de amostras na operação.
- Entradas e saídas ativas, montagem, rotativo, fixadores e máquina continuam recusados em `planar.rs::run`.
- A descida vertical continua a depender de `PlungeChoices`, nunca do pedido.

## Como usar na etapa E

- No JavaScript, `checkedLeadParameters` vem antes de `validate`. Um erro de entrada ou saída precede os demais.
- Perfil fechado, em `Planner::cut`. O vínculo usa `Profile::original`. `reverse` e a costura entram antes de
  `Metric::new`. Com mais de uma silhueta, o contorno de origem pode não ser o de mesmo índice.
- `bridges` confere as ilhas da cavidade só na descida vertical. Com entrada ou saída, o JavaScript também confere.
- Em `layers`, a aproximação muda a altura inicial e torna a primeira rampa uma continuação. A saída vem depois da
  última camada. A conferência de folga consulta o mesmo `Field` da compensação. Na silhueta, isso muda os contadores.
- `options::validate` ainda precisa recusar direção escolhida junto com `reverse`.
- Círculo com entrada ou saída precisa sair de `circles_only` e manter a recusa de `close_circles`.
- `holes::helix_from` e `row::circular` já aceitam qualquer ângulo de costura.
- Gravação e linhas usam `planLeadChains`. Encaixes, macho e lateral de forma usam `lateral.js` e não devolvem
  `leadSignature`. As demais devolvem.
- `leadSignature` resume o texto JSON do JavaScript, com unidades UTF-16 e a ordem das chaves. O `serde_json` escreve
  números de outro modo, como `1.0`. `surface/loops.rs::text` já escreve esse texto. Reutilizar.
- `contours2d` e `adaptive2d` recusam `leads` em `pockets.rs`. Superfícies recusam em `surface.rs`.
- `tests/parity/f5/leads.mjs` roda sozinho, fora de `compare.mjs`.

## Prova

- `closed`: 141 casos por alvo, 85 percursos e 56 recusas ou respostas tardias, iguais no Windows e em WASM. Um deles
  é a recusa própria do par de círculos.
- Grupos ligados aos arquivos alterados, nos dois alvos: `planar` 215, `lines` 226, `holes` 370 e `surface` 225.
- `tests/editor.rs`: 13 testes, com 17 pedidos novos de descida vertical autorizada.
- `leads.mjs`, 245 pedidos com entrada e saída desligadas ou recusadas.
- Varredura aleatória no Windows: 3.200 pedidos contra o JavaScript, 1.200 deles com o código final, sem diferença.
- Uma revisão independente, só de leitura, aprovou sem diferença de percurso. Sugeriu ampliar o limite de amostras e
  tratar `reach` vazio. Os dois ajustes vieram depois dela e não voltaram à revisão. Uma placa de 1 m com 504 linhas,
  antes recusada, sai igual à do JavaScript.

Não foram repetidos os painéis, os testes de `native/ui`, os demais grupos nem as provas longas dos 22 pedidos.
