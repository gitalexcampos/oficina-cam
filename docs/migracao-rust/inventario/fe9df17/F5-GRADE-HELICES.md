# F5 · Grade das duas entradas helicoidais P31

[Decisões pendentes](F5-ENTRADAS-GEOMETRICAS.md#natureza-dos-três-bloqueios) ·
[Prova das consultas](F5-CONSULTAS.md) · [Verificador](../../../../tests/parity/f5-helix-grid.mjs)

**0 de 2 operações completas.** Em 01/01/2027, entrada limpa `d974de88eb170bcb2d60178af9382e4c1be0c78d`,
código testado `411aabcc380ff4dc36a79e0d6e09d0a48ca4f0cd`, referência `fe9df17bdc9875d3366f924650b79fb10d4da0c5`.
A versão normal do editor continua recusando os dois pedidos. O novo componente
funciona somente em `geometry-review` e não devolve percursos, comandos ou autorização.

## Escopo da alternativa

A seleção é um piso de dois triângulos com diagonal comum. A [grade](../../../../native/project/src/machining/surface/level_grid.rs)
reutiliza `scallop::rectangle`, as células de `raster::Grid`, os limites e as alturas
das duas camadas do editor. Com resolução que é potência de dois e arestas exatamente
alinhadas, as células que formam o retângulo correspondem aos intervalos inteiros
semiabertos de seus lados. A grade expandida acrescenta a borda e conserva os índices
originais do modelo. O cálculo não arredonda uma aresta para fazê-la coincidir.

Em cada nível a máscara de altura precisa formar outro retângulo, sem lacunas e
com uma borda excluída. Nesse subconjunto a célula excluída mais próxima está sobre
um dos eixos da amostra. A distância discreta decorre do menor número de passos até
os quatro lados externos. O conjunto acima do limiar é também retangular. O primeiro
máximo em busca por largura a partir do canto inferior coincide com o primeiro máximo
por linhas, pois o ponto mais próximo do platô minimiza os dois índices.

A [extração das isolinhas](../../../../native/project/src/machining/surface/level_front.rs)
preserva a ordem de varredura, as coincidências exatas com vértices e o sentido da
primeira aresta de `adaptiveFrontIsolines`. Exige um único ciclo por afastamento.
A bancada recusa bifurcações, lacunas, componentes separados, arestas desalinhadas e
cancelamento. O limite de trabalho da bancada não altera os limites do aplicativo.

## Provas

O verificador executa `generate` da referência sem alterar parâmetros ou retornos e
confere o SHA-256 anterior de cada pedido com seu resultado. Copia os dados da grade
do módulo da referência após as chamadas públicas. O Rust recebe apenas o pedido
original, a edição e o seletor de bancada. O comparador confronta ordem e conteúdo
binário das alturas iniciais, alturas do modelo, seleção, máscaras, campos discretos,
rótulos, componentes e coordenadas XY das isolinhas. Os valores do JS ficam no teste.

| Edição · operação 362 | Grade | Níveis em mm | Índice inicial do componente | Pontos por isolinha em cada nível |
|---|---|---|---|---|
| stock-edit-adaptive3d-2 · zero personalizado | 83 × 143 | −1,5005 e −2,6715 | 1369 | 203 e 223 |
| stock-edit-adaptive3d-5 · margens | 85 × 147 | −1,5 e −2,798 | 1572 | 203 e 223 |

- No primeiro ensaio, o zero fracionário deixou o topo efetivo em
  −0,0005000000000000004 mm. A bancada ainda recusava `assumesClearedAbove`.
  O porte passou a calcular também a altura inicial célula por célula a partir dos
  limites reais, inclusive quando o topo difere de zero. O teste compara as duas
  inicializações e preserva a distinção. O editor não recebeu permissão de remoção.
- Nas quatro camadas, 3.840 células de seleção, 3.720 de máscara e 1.326 no
  componente. A exclusão de uma coluna inteira pelo mapa de alturas impede substituir
  a máscara pela seleção. As oito isolinhas somaram 1.704 pontos XY idênticos em
  Windows e WASM no Node. São coordenadas anteriores ao refinamento e à escolha da entrada.
- Em cada edição, inverter as duas faces preservou os resultados. Compartilhar um
  lado em vez da diagonal, deslocar uma borda em ±10⁻¹⁰ mm ou introduzir um obstáculo
  interno impediu o resultado. Seis testes Rust aprovados, inclusive os dois números
  representáveis adjacentes a uma borda, uma lacuna interior e cancelamento.
- No painel normal, `centers::review_blocked` passou no egui nativo. O Edge usou o
  painel já compilado em `step-assembly-ui-05` e o cálculo de `selection-geometry-01`.
  Foram 35 cenários nos dez idiomas, 44 cliques, dez edições, 39 recusas e três
  saídas de controle. O teste de isolamento não atribui paridade às recusas.

## O que impede completar os dois casos

A distância em células não responde a uma consulta contínua de geometria.
Antes de prosseguir, [adaptive-3d.js](../../../../src/cam/adaptive/adaptive-3d.js#L378)
consulta a folga do centro e a projeção por nível. O refinamento também requer o ponto
mais próximo e as ligações precisam da verificação por segmento. A revisão 2 deve
avaliar o contrato autorizado para essas consultas, incluindo seleção planar, piso,
cancelamento e orçamento de trabalho. Não foi proposta outra exposição do núcleo.
Não há passagem da bancada para o editor.

O aceite exige os oito percursos com 2.412 pontos finais e respectivos metadados,
revalidação das consultas e testes completos no editor dos dois alvos. Não se subtraem
os 1.704 pontos das isolinhas desse total. Os conjuntos pertencem a etapas diferentes.
As 12 reaberturas de desbaste, os 19 pares, B20 e B22 continuam pendentes.

## Reprodução

Usar os parâmetros de [F5-EDITOR](F5-EDITOR.md#reprodução) e a revisão de código acima.
Para reproduzir os testes com os artefatos disponíveis, começar pelo verificador Node.
A compilação usa o destino Cargo compartilhado. Preservar os binários anteriores e usar
uma pasta nova de saída se recompilar. As pastas locais 05 e 06 de `selection-geometry`
guardam respectivamente os binários anteriores ao primeiro ensaio e à versão final
com o sufixo `.before`. Não houve nova dependência.

```powershell
$project=$project -replace 'timing,oficina-parity/region-playback','timing,oficina-parity/region-playback,geometry-review'
cargo test @project --lib -- level_grid rough_queries::levels
cargo build @project --example selection_geometry
cargo build @project --target wasm32-unknown-unknown --example selection_geometry_web
$ex='native/ui/target/wasm32-unknown-unknown/debug/examples'
& $bind "$ex/selection_geometry_web.wasm" --target web --out-dir artifacts/131/selection-geometry-06
node tests/parity/f5-helix-grid.mjs
$env:OFICINA_REGION_FIELDS=Join-Path $PWD 'artifacts/131/selection-geometry-01'
$env:OFICINA_F5_PANEL=Join-Path $PWD 'artifacts/131/step-assembly-ui-05'
cargo test @ui --test operation_editor -- centers::review_blocked --test-threads=1
node tests/parity/f5/panels.mjs blocked
```

| Evidência | SHA-256 |
|---|---|
| Zero personalizado | `328ddcf36ca2194a0f6a1ec74b7c8f635e9969f467be0f76310f40827899017c` |
| Margens | `ca2658cbabbe7c20898cf261adf53cf0f08eb99ed5e5a7cdae836c48d865236e` |
| Conjunto | `a4509937491ede9df69cd87d3e04f5926e0e067454fa101a14da6194588f95ab` |
| Painel normal | `d4be9547ae7fe0aad25db6990b47aa823e06bb34a875f6ab34f18e49e85eb0f8` |
| selection_geometry.exe | `def25fbac840ab3710401800231c621a550ad3e94b6509304a4dfbe472d5cbe7` |
| selection_geometry_web.wasm | `40f3aaf02898cf704e36859ef6089116c857e69187ecc0f0764cd8fb42c7815f` |
| 06/selection_geometry_web.js | `fc05b79fbe531dbfaf6b45ac7d2ad629da4c3efe1e7347b6d7ae2d0a2149379e` |
| 06/selection_geometry_web_bg.wasm | `5f69d5f784dea7ca25a6ce6c1b22d8b856d6de63d974454c1c35ad84dd2f837e` |
