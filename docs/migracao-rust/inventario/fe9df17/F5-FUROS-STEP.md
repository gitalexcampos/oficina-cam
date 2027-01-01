# F5 · Detecção de furos STEP em peça única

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
