# F5 · Entradas e saídas · 02/01/2027

Etapa E do [plano](F5-PLANO.md), código em `30d1f9e9`. Porte direto de `src/cam/leads/`, sem mudar conta, margem,
recusa ou ordem. Exportação, simulação da sequência, pós e G-code continuam bloqueados até a F6.

Cobre gravação, linhas, encaixes, pendurar, macho, lateral de forma, perfil fechado em todas as áreas, círculos e o
bolsão retangular do Contorno 2D. Inclui posição preferida, obrigatória e alternativa, sentido invertido, reta, arco,
subida vertical e saída diferente da entrada.

Código em `native/project/src/machining/`.

| Arquivo | Origem no JavaScript |
| --- | --- |
| `leads.rs` | `checkedLeadParameters`, chamado no despacho antes do planejador |
| `leads/options.rs` | `normalizeLeads` e as posições |
| `leads/selection.rs` | `selection.js`: vínculo, costura, saída, escolha e marcadores |
| `leads/motion.rs` | `leadTransition` |
| `leads/stamp.rs` | `leadFingerprint`, `leadGeometryKey` e `certifyLeadMotion` |
| `leads/pocket.rs` e `leads/pocket/strokes.rs` | `pocket-leads.js` |
| `planar/lead_chains.rs` | `planLeadChains`, na gravação e nas linhas |
| `planar/lateral_leads.rs` | `lateral.js`, nos cortes que entram pelo lado |
| `planar/closed/leads.rs` | `profileSeam`, `contourLeadCheck` e as pontas de `generateProfile2D` |

## Limites

- Continuam recusados com entrada ou saída ativa o paralelo, as curvas de nível, a crista, o Adaptativo 3D e o
  Adaptativo 2D com estratégia. Eles usam `finishing-leads.js`, `finishing-links.js`, `spatial-leads.js` e
  `adaptive-leads.js`. Portar cada um com a sua operação: I, G, H e L do [plano](F5-PLANO.md).
- O bolsão segue retangular e sem arco ajustado. Quando a nova costura faria o JavaScript ajustar um arco, o porte
  responde `UNSUPPORTED_OPERATION`.
- Posição malformada na descida vertical autorizada recebe a recusa da descida, não a de medidas. Os dois recusam.
  A conferência fica em `PlungeChoices`, que esta etapa não altera.
- Nenhuma tela escolhe entradas e saídas ainda.

## Como usar na etapa F

- `PocketLeads` já trata várias aberturas, ilhas, camadas que se dividem e várias ordens de bolsão. A sonda
  `pocket-leads` compara isso com o JavaScript sem o `contours2d` geral.
- Implementar `Boundary` com o menor valor entre a seleção, o modelo e a parede, como `boundary` no JavaScript. Hoje só
  a união de regiões o implementa.
- Com mais de uma cavidade, passar a união original em `PocketLeads::new`. Ela prende a aresta escolhida antes do corte
  em janelas.
- Ordem por camada: costura mais próxima e sentido, `prepare`, arcos, cobertura, `layer`, ligações. `finish` vem
  depois de todas as camadas.
- `layer` não conhece arcos. Quem ajustar arcos precisa somar aos índices os pontos acrescentados na frente da linha.
- `first` é a posição da primeira linha na lista final. Mudar a ordem das linhas depois disso perde `pathRampEnds`.
- Falta `history`, que só serve às camadas anteriores da proteção de parede.
- `pockets/contour.rs` recusa arco em `verify_linear`. `surface/arc.rs::fit` já ajusta arcos de uma linha.
- `contourTransferHeights` só encurta retrações com entradas e saídas automáticas. Está em `transfer::finish`.

## Prova

- `leads`: 2.295 casos por alvo, com 160 sondas de várias aberturas, iguais no Windows e em WASM.
- Grupos ligados aos arquivos alterados, nos dois alvos: `planar` 215, `lines` 226, `closed` 141, `pockets` 129 e
  `holes` 370. Só no Windows: `setup` 486, `surface` 225 e `area` 1.025.
- 112 testes da biblioteca e 13 do editor, com dois pedidos novos de descida vertical autorizada.
- Varredura aleatória no Windows, sem percurso diferente: 2.060 pedidos e 3.000 sondas antes da revisão, mais 500
  pedidos e 1.500 sondas depois dela.
- Revisão independente em Opus 5.6, só de leitura, aprovou. Ela rodou mais 39.900 pedidos próprios. Dos quatro achados
  baixos, três foram corrigidos e um está em Limites. Na volta, ela pediu para o bolsão recusar `assemblyIds` nulo, como
  o JavaScript, e conferiu tudo antes do commit.
- A mesma revisão conferiu os dois ajustes da [etapa D](F5-PERFIL-FECHADO.md) feitos depois da revisão anterior.

Não foram repetidos os painéis, os testes de `native/ui`, os demais grupos nem as provas longas dos 22 pedidos. Depois
das correções da revisão, `leads`, `closed`, `pockets`, o editor e varreduras curtas rodaram de novo. Depois do último
ajuste, em `pockets.rs`, só `pockets` e o editor.
