# F5 · Furos STEP no editor de peça única

Referência `fe9df17bdc9875d3366f924650b79fb10d4da0c5`, em 01/01/2027.
A entrada foi `6c49895e3d2377c063c237c7f5e85d39ccafbaa1`. O leitor e a identificação de paredes
estão em [F5-FUROS-STEP](F5-FUROS-STEP.md). Os ensaios usam as mesmas peças importadas pelo OCCT.

| Código testado na branch experimental | Escopo adicionado |
|---|---|
| `214f64931710a32d8eba50160c1845b7c6ac09e2` | Lista em G54, seleção e revisão de alturas em egui |
| `9ab4a86af74ad39c01b1217d771d963cc8573613` | Seleção de mesmo diâmetro e limites da lista |
| `2ac41fc9585ba0217e9e1696aa439e230173bb7b` | Clique projetado no serviço do editor e identidade comum à lista e às bordas |

## Contratos do porte

- O [editor](../../../../native/project/src/machining/editor/step.rs) separa `projectSource` e
  `originalModel` da operação ao abrir o modelo. Ambos ficam na sessão. A lista de até 1.000
  candidatos fica vinculada à sessão, revisão, operação e ferramenta. A seleção considera o
  limite XY estrito de 0,0005 mm. Tocar novamente remove o centro, mesmo com a lista cheia.
  Alterar centros invalida resultados e a confirmação de preparação.
- O [painel egui](../../../../native/ui/src/operation_editor/step.rs) mostra o tipo, o diâmetro,
  as coordenadas e a profundidade quando conhecida. A confirmação lê a seleção e recalcula a
  sugestão do modelo atual. Valida a ponta, os limites resolvidos e o comprimento útil da broca
  antes de alterar os quatro campos do rascunho. Cancelar ou recusar conserva os limites anteriores.
  A revisão é local, sem serialização ou autorização de mergulho.
- `select_same_diameter` lê os perfis de `stepProfilesForModel` na orientação atual. Reutiliza
  `matchingHoleCenters` do porte com prioridade para a borda superior. A altura depende
  de prova separada de parede e saída ou fundo por `stepHolesForModel`. A seleção não autoriza
  inferir profundidade. Permanece o caminho específico de DXF.
- O [clique STEP](../../../../native/project/src/machining/editor/step/pick.rs) usa a projeção de
  `Frame` enviada pelo anfitrião com a inclinação atual e as coordenadas locais da tela. Inclui o
  segmento de fechamento e os contornos não circulares, preserva o teste de vista superior,
  a distância de 10 pixels, o desempate de bordas coincidentes e a recusa de sobreposição.
  A lista e as bordas vencem juntas quando muda o rascunho. Somente o centro pode ser alterado.

## Provas dirigidas

A entrada gráfica foi o componente `OperationPanel` via egui em Windows e `BrowserOperation`
em Edge local com WASM a 1.180 × 820. Cada grupo inclui uma amostra em cada idioma
`pt en es de it fr ru tr pl zh-TW`. A tabela descreve as ações por alvo, sem somar repetições.

| Grupo | Cenários | Cliques | Edições | Leituras de campo | Recusas esperadas | Resultados de cálculo |
|---|---:|---:|---:|---:|---:|---:|
| [step-holes](../../../../tests/parity/f5/step-holes-panel.mjs) | 10 | 45 | 4 | 53 | 5 | 0 |
| [step-matching](../../../../tests/parity/f5/step-matching-panel.mjs) | 10 | 38 | 0 | 78 | 2 | 0 |

- A primeira série cobre furo cego e passante, alterações de raio, rotações, parede dividida,
  quatro saídas sem comprovação, cancelamento e correção de ponta após rejeição. A segunda
  confronta quatro centros na P01, mudanças de origem e orientação, repetição sem duplicar e duas
  recusas de altura. O teste nativo também compara as estruturas dos quatro centros com o JS.
- Passaram seis [testes de serviço](../../../../native/project/tests/editor/step.rs) de identidade,
  origem, seleção, ciclos, limites, arredondamento e capacidade. A amostra de 1.001 aberturas usa
  uma nova identidade de fonte para o cache do importador JS. A mesma fonte mutada em memória
  havia devolvido apenas uma abertura na primeira tentativa. A referência agora exige 1.001 e
  o editor exibe 1.000, rejeita o índice excedente e não sugere profundidade para a saída ambígua.
  Uma seleção cheia não recebe parte de um grupo adicional.
- O catálogo confrontou 177 chaves com `translateText` em dez idiomas. Também passaram os controles
  nativos de centros DXF e de ciclos e o teste JS `tests/auto/2d/profile-ui.test.mjs`.
- O [comparador de clique](../../../../tests/parity/f5-step-rims.mjs) executa `profileNearestPoint`,
  `addDrillHole` e `pickDrillAt` do aplicativo original. Cada sonda recebe somente peça, fonte,
  parâmetros, limites de enquadramento e eventos. Compara os centros completos, o estado de
  confirmação e o motivo de erro por evento, sem tolerância adicional. Em Windows e WASM no Node,
  dez amostras deram 101 eventos por alvo. Houve 50 alterações, 20 recusas por vista ausente
  ou inclinada, 20 por distância, 10 por contorno não circular e uma por ambiguidade. Inclui
  9,999999 e 10,000001 pixels e as duas vizinhanças da tolerância angular. As sondas verificam
  descartes vencidos, ausência de trabalho em execução, de prévia e de operação gravada.

## Evidências e reprodução

SHA-256 dos cenários completos enviados ao painel e, para as bordas, das entradas e respostas
esperadas verificadas nas duas sondas. As duas séries do painel foram conferidas juntas
no último código após a mudança no controle de identidade.

| Grupo | SHA-256 |
|---|---|
| step-holes | `be80cc53cbee899cfaa3403da9b0ac089bf34df21c0ef669ac1dedfab456a15b` |
| step-matching | `406d0f8e71fa6cdbec0abd6d2a2e48ba0088fa29d85465a4d11fcf0e87a55809` |
| step-rims | `1cf854b9f5d5b63fe3a7818ef2b597aa48506c29ea4496767f37f561871d6f78` |

Os arquivos web ficam em `artifacts/131`. As pastas do painel 01, 02 e 03 correspondem
às revisões acima, na mesma ordem. O executável de comparação fica no destino Cargo compartilhado.

| Arquivo local | SHA-256 |
|---|---|
| step-panel-01/operation_web_bg.wasm | `b9590484cc13ac020e6355fa36b1b076b2aa054d4856edd98885b4291dc38a97` |
| step-panel-02/operation_web_bg.wasm | `ade17d5aef3c51a76ca393141828e1c4e7b594e19e0a0576d7b7b27208f1cec6` |
| step-panel-03/operation_web_bg.wasm | `40522a916d393b7588fbe8299fd6896aee41b91b2f6cf122db7f467d45434bd9` |
| operation_web.js nas três pastas | `26f4e8e2c890916b5ba58f23ad5e5fa4d21a50b24bba0f9240a35d6e99ca5dfa` |
| step-rims-01/step_rims_web.js | `0a09c698004ffdd7e933ae77e8b20f0060501cd5dcc02640a84ae9700d23fdd8` |
| step-rims-01/step_rims_web_bg.wasm | `b5cf77569f544770714f97e00fb06baf7f5f90e554c0651645730e5b756486a6` |
| native/ui/target/debug/examples/step_rims.exe | `b0fc73b7c939436d5b01dfe87e0681a08eb70fc176f2e8774920487e6d360f1a` |

Usar as variáveis, `@project`, `@ui`, `$bind` e as versões de [F5-EDITOR](F5-EDITOR.md#reprodução).
Sem nova dependência. Para usar os binários preservados no último código, a partir da raiz,

```powershell
$env:OFICINA_REGION_FIELDS=Join-Path $PWD 'artifacts/131/f5-review'
$env:OFICINA_F5_PANEL=Join-Path $PWD 'artifacts/131/step-panel-03'
node tests/parity/f5/panels.mjs step-holes step-matching
node tests/parity/f5-step-rims.mjs
```

Testes por recorte. As verificações de DXF e ciclos foram feitas nos lotes de integração dos respectivos controles.

```powershell
node --test --test-concurrency=1 tests/auto/2d/profile-ui.test.mjs
cargo test @project --test editor -- step:: --test-threads=1
cargo test @ui --lib -- grid_and_hole_controls_use_the_shared_catalog
cargo test @ui --test operation_editor -- centers::xyz_step_holes centers::xyz_step_matching --test-threads=1
cargo test @ui --test operation_editor -- centers::xyz_centers centers::xyz_cycles --test-threads=1
```

Para reconstruir com as mesmas opções em bancada sem os binários históricos, mantendo os originais preservados,

```powershell
cargo build @project --example step_rims
cargo build @project --target wasm32-unknown-unknown --example step_rims_web
cargo build @ui --target wasm32-unknown-unknown --example operation_web
$ex='native/ui/target/wasm32-unknown-unknown/debug/examples'
& $bind "$ex/step_rims_web.wasm" --target web --out-dir artifacts/131/step-rims-01
& $bind "$ex/operation_web.wasm" --target web --out-dir artifacts/131/step-panel-03
```

## Limites

O teste de clique mede o serviço com quadros de câmera conhecidos. Continua pendente ligar o
ponteiro do canvas do cliente ao mesmo quadro da peça exibida, inclusive após reenquadrar,
mudar a seleção ou trocar o modelo. A comparação de tela não cobre o aplicativo instalado,
tablet, toque ou caneta. A lista de montagem por instância, 3+1 e B21 permanecem separados.
O lote não gera percursos, simulação, NC ou comandos de máquina. Os avisos existentes de
depreciação de `cam-core` foram preservados. As [33 divergências](F5-REVISAO.md) e B20
continuam fora da contagem.
