# F5 · Mapa do que falta em Rust · 02/01/2027

Três levantamentos só de leitura sobre a revisão `d8b0028a`, base do [plano](F5-PLANO.md). Nada foi executado. As
linhas de
código são aproximadas e devem ser conferidas na revisão atual. Tamanhos: P até uma sessão, M uma ou duas, G três ou
mais.

## 2D e furos

JS relativo a `src/cam`, Rust a `native/project/src/machining`. Casos aceitos/recusados de `F5-DADOS.json`. Comparador
`compare.mjs <módulo>`.

### Recusas transversais (`UNSUPPORTED_OPERATION`; `OUTSIDE` é o mesmo código)
- `machining.rs:185-207`, fora de furos: `machine`, `previousOperations`, `futureDrills`, `rotaryRange`,
  `parallelCAD`, fixações.
- `planar.rs:354-370`: fixações, máquina, montagem, `smoothPath`, sobra, rotativo e `leads` não nulo, inclusive
  `{enabled:false}`, que o JS apenas remove (`leads/lead-motion.js:4-18`).
- `pockets.rs:170-191`: o mesmo, mais `job`, porta-ferramenta, mergulho vertical e `adaptive2dFinish`.
- `machining.rs:88-93`: `needsAreaReview` diferente de `false` dá `GEOMETRY_REVIEW_REQUIRED`.

### Por operação
- **P22 faceamento** · `engine.js:326` `generateFace`, passes `:299-325`. Coberto `machining.rs:229-261`,
  `native/src/cam/face.rs`, `setup` 53/28. Recusa área selecionada e `faceZRef/faceZ/allowance` fora do padrão
  (`face_validation.rs:88-100`), DXF, montagem, foto. Falta `area.js` (`buildArea`, recorte, ~150) e seleção
  geométrica. Provar material remanescente. M.
- **P23 `contours2d`** · `2d/contours-2d.js:206`, camadas `:641`. Coberto um retângulo alinhado
  (`pockets/contour.rs:351`), `pockets` 15/24. Recusa `pockets.rs:192,314-322`, `contour.rs:203,357-368`.
  **`contourHeight` e `contourPreviousZ` não são lidos**, e o JS muda o Z inicial (`contours-2d.js:213,265`). Falta
  polígonos, ilhas, camadas, arcos, paredes, abertos, transferências, entrada lateral: ~1.600 (`pocket-walls`,
  `open-ends`, `planar-wall-clearance`, `contour-transfer-proof`, `face-side-entry`). G.
- **P23 `adaptive2d`** · `engine.js:1058-1319`, `adaptive/adaptive-2d*.js`. Coberto só círculo em que a hélice limpa
  tudo (`pockets/helix.rs:265`), 15/17. Recusa `pockets.rs:322`, `helix.rs:249-257,304-322`. Falta domínios, frente,
  onda, ligações, cantos, acabamento, abertos, `engagement`, `trochoidal`, `auto`: ~3.700. G.
- **P24 perfil 2D e abas** · `2d/profile-2d.js:450`, geometria `:313`. Coberto círculos DXF e abas
  (`planar/circle.rs`, `tabs.rs`), `planar` 30/44. Recusa `planar.rs:505-507`, `circle.rs:55-60,529,626,648-652`.
  Falta contornos fechados não circulares, compensação, silhuetas ~400, `profile-entry.js` (114). B22, revisões 2 e 5.
  G.
- **Entradas e saídas** · `leads/lead-motion.js:73`, `options.js:98`, `pocket-leads.js:219`, `adaptive-leads.js:75`,
  `lateral.js:15`. Nenhum `leads` ativo no Rust. Falta ~980. G.
- **P25 chanfro** · `2d/chamfer.js:257`, `chamfer-geometry.js:328`. Coberto DXF, lados, cadeia
  (`planar/chamfer.rs:568`), 12/17. Falta CAD, linhas do modelo, silhueta, faces, cavidade, montagem: ~900. G.
  **Entalhe em V** · `engine.js:1330`, `2d/vector-vcarve.js:224`. Coberto `planar/carve.rs:472`, 16/12. Nada
  identificado. P.
- **P26** · Rasgo `2d/dovetail-trace.js:127`, `dovetail-male.js:84`, coberto `planar/lateral.rs`, falta macho em duas
  ferramentas ~120 (`lateral.rs:349-354`), M. Gravação `engine.js:1366`, `profile-lines.js:95`, coberto topo,
  esférica, V, falta passes `profile-lines.js:113-187` ~75, P. Lateral de forma `2d/form-lateral.js:129`, nada
  coberto, ~170, M.
- **P27 a P29 furos** · `2d/drilling.js:137`, `hole-milling.js:244`, `screw-seat.js:150`, `tapping.js:36`. Cálculo
  completo em peça única (`holes/*`, 34/63, 5/14, 27/12, 7/31, 77/78). Falta só montagem (`holes.rs:224`) e fixações
  (`:322`). Provar integração, pós e controladores.

### Incertezas
1. `cam-core` já tem `pocket.rs`, `planar.rs`, `geometry.rs`, `conventional.rs`, usados pelo JS via WASM. Falta
   conferir se o porte nativo pode chamá-los com o mesmo resultado. Muda muito o tamanho das etapas 9 a 22.
2. Nada foi executado. `contourHeight` indica que pode haver outras opções ignoradas.
3. Telas: não achados em `operation_editor*` os controles de abas, direção, lado do perfil, cavidade, entalhe e rasgo.

## Desbaste e acabamento 3D

S/ = `native/project/src/machining/surface/`, 3d/ = `src/cam/3d/`, ad/ = `src/cam/adaptive/`.

### Recusas comuns
- `surface.rs` até a linha 128: `smoothPath`, `leads` (mesmo desligado), fixações, `cadFaces`, `parallelCAD`,
  montagem, `jobContext`, `machine` e rotativo.
- `machining.rs`: linha 195 máquina e `previousOperations`; linha 206 fixações; linha 93 `GEOMETRY_REVIEW_REQUIRED` se
  `needsAreaReview` não for `false`.
- Comparador principal `tests/parity/f5/surface.mjs`, 117 percursos aceitos: paralelo 46, desbaste fixo 13, rasgo 12,
  engajamento 15, Z 3, crista 4, foto 24.

### Mapa por operação
| Operação e entrada JS | Coberto | Recusado | Falta portar | Falta provar | Risco / tamanho |
|---|---|---|---|---|---|
| Desbaste de grade fixa, `engine.js:338` (~25 linhas densas) | `S/raster.rs:348`, `S/links.rs`, 13 casos | `raster.rs:359-361`: fresa fora de plana, esférica e cônica esférica; área diferente do bloco | `2d/area.js` (147), `cavity.js` (248), fresas `bull` e `tapered-flat` | malhas maiores | médio / M |
| Desbaste `meshMode` adaptativo, `3d/surface-resolution.js:274` | `S/rough_plan.rs`, prova em `rough_proof.rs`, 12 reaberturas e 60 recusas | `rough_request.rs:111-131`: 32 campos, mais de 8 faces, lado 0,01 a 250 mm, alturas; `rough.rs:59` 5 milhões de passos | regiões e malha geral. O cálculo cardinal já existe, quem limita é a prova | topos 0,1/0,2/0,4 (B27) e peças grandes (B28) são decisões | alto / M |
| Desbaste convencional por malha, `ad/adaptive-3d.js:72` (`plan3D`, ~460) | só rasgo retangular aberto, `S/slot.rs`, 12 casos | `slot.rs:16-24, 42-58, 76-116, 361-366`; `adaptive.rs:66` | `plan3D`, `adaptive-geometry` (192), `fronts` (89), `corners` (79), `order` (43), `contour-refinement` (35), `links` (19), `pocket-order` (188), `open-ends` (122), `face-side-entry` (109) | — | alto / G |
| Hélices convencionais, `pilotAt` em `adaptive-3d.js` | dois pedidos exatos, `S/floor_scope.rs:10-97`, `floor_plan.rs` | qualquer outro pedido cai em `slot.rs` | `pilotAt`, `emitContour`, projeção geral por nível. Há trechos em `floor_*.rs` | — | alto / incluído acima |
| Engajamento com espirais, `ad/adaptive-3d-load.js:131` | só faixas abertas com seção vazia, `S/engagement.rs`, 15 casos | `engagement.rs:106-112, 128-141, 155` | resto de `load` (476), `3d-spiral` (211), `trochoidal` (133), `hybrid` (283), `hybrid-links` (124), `open-slot` (76), `open-coverage` (52), `2d-wave` (323), ~400 de `adaptive-2d.js` | mais blocos vazios | alto / G |
| Resíduo, `3d/rest-stock.js:15` (102), `rest-kernel.js` (31) | só validação | `slot.rs:18`, `machining.rs:195` | validação da sequência, reconstrução do bruto, `restFragments`, `restNeedsCut`. Núcleo em `cam-core/src/rest.rs` (227), só `extern "C"` | — | alto / M |
| Paralelo fixo, `engine.js:338` | `raster.rs`, `order.rs`, `links.rs`, `loops.rs`, 46 casos | `raster.rs:359-361` | áreas e `path-smoothing.js` (77) | malhas reais, orçamento das voltas | baixo / P |
| Paralelo adaptativo e multicamada, `surface-resolution.js:274` | nada | `raster.rs:356`; `editor.rs:93-97` devolve `INVALID_PATH` | plano oblíquo, tolerância de 80%, camadas, `surface-arcs.js` (72), metadados `mesh`; `cad-surface-contact.js` (115) só STEP | — | alto / M |
| Crista constante, `3d/scallop.js:151` (304) | retângulo plano de dois triângulos, `S/scallop.rs`, 4 casos | `scallop.rs:22-54, 249, 253`; `finish.rs:297-311` | `projectedGrid` e `scallopDistance` gerais (~95), `checkedSpan` e subdivisão (~60), `scallopResidual` (29), `scallop-refinement.js` (146) | — | alto / M |
| Curvas de nível em Z, `3d/z-contour.js:318` (440) | STL geral em retângulo XY com esférica, haste e porta-ferramenta, `S/finish.rs`, `rows.rs`, 3 casos | `finish.rs:297-311`: barril, perfil, malha com faces STEP, cavidade e faces | `zContourArea` (24), `cadContourPatches` e `cadContourSections` (~70), `profileShift` | malhas inclinadas, curvas, com ilhas | médio / M |
| Foto, `engine.js:1320`, `src/images/photo-*.js` | V legada, P1 e P2, 24 casos | nenhuma além das do JS | nada | grades até 512 | baixo / P |
| Suavização | validação em `validate.rs` | `surface.rs` | `path-smoothing.js` (77) | — | baixo / P |

Ficam no 2D (P23), embora em `ad/`: `wall-finish`, `helix-picks`, `slot-turns`. Não há estratégia própria de projeção
de curvas, cantos ou fundo plano 3D.

### Diferenças silenciosas
- A crista não devolve o bloco `scallop` (cobertura, resíduo, pontos perdidos) e `surface.mjs` não compara esse campo.
- Não vistos no Rust: `parallelOptimization`, `links`, `mesh`. O comparador não os lê.
- `contourOrder` é validado, mas nenhum cálculo o usa. `meshMode` e `meshTolerance` não influem no engajamento aberto.

### Dependências
- Revisão 1 (contatos e certificados de `cam-core/src/parallel.rs`) vale para o paralelo adaptativo.
  `SweepReader::for_cutter` é público, mas só devolve violação. `rough_plan.rs` já tem uma transcrição própria.
- Revisão 2 (`ProjectedRegion`) vale para convencional, hélices e engajamento sobre malha qualquer.
- Fixações dependem de P19. Entradas e saídas (`src/cam/leads`, ~1.800 linhas) e perfil em duas etapas (`form-*.js`,
  205) são frentes separadas.
- Transcrição sequencial simples: suavização, `surface-arcs`, multicamada, cantos, refinamento de contorno, resíduo da
  crista, `zContourArea`.
- Estrutura grande: convencional e resíduo (grade de material), engajamento (`sweptStock`, `coverageLedger`,
  `certifyTransferEngagement`), ondas e trocoidal (campo de frentes), ordem de bolsões (grafo), crista geral (campo de
  distância em malha).

### Incertezas
1. Nível de prova: o adaptativo só saiu com prova inteira independente, limitada a 8 faces. Se o resto precisar do
   mesmo, os tamanhos crescem muito.
2. `conventional.rs`, `rest.rs`, `stock.rs`, `planar.rs` e `passage.rs` de `cam-core` já têm boa parte do cálculo em
   Rust, mas internos ou `extern "C"`. Expor encurta as etapas 8 a 17.
3. Só trechos lidos de `adaptive-2d.js`, `2d-wave`, `hybrid`, `pocket-order`, `cavity.js` e `leads`.

## Rotativo, 3+1, montagem e seleções

J=`src/`, R=`native/project/src/machining/`, U=`native/ui/src/`, T=`tests/parity/f5/`. Linhas aproximadas. Reconferir
em HEAD.
**Não há cálculo de montagem no Rust, nem para furo.** `T/assembly-drill.mjs` só prova o descarte de centros e
resultado.

1. **Rotativo contínuo** · J/cam/rotary/rotary-surface.js:578 `rotarySurfacePaths`; app.js:388,822,3606. Coberto: só
   `air_link` (`R/rotary.rs`), 283 casos. Recusa: `rotaryFinish` (`machining.rs:174`). Falta: planejador (~880),
   `rotary-rest.js` (~300), contexto, validação e guarda (~125). Provar: costura, sincronismo, avanço inverso. B20
   bloqueado. F5, verificação F6. G.
2. **Traçado no cilindro** · rotary-trace.js:44 `mountCylinderTrace`; rotary-text.js:72; rotary.js:233. Coberto:
   `limitRotaryTrace` só pela sonda `trim` (`machining.rs:273`). Recusa: `cylinderTrace` em `planar.rs:364-369`.
   Falta: ligar o recorte ao Trace (~10), texto (~115), ativar, ler, preencher, contexto (~150). M.
3. **3+1 com placa, castanhas, contraponto** · rotary-guards.js:245; rotary-collisions.js:184; rotary.js:222-255.
   Coberto: montagem, curso, aperto (192 casos), painel (80). Recusa: `indexed/batch.rs:111`,
   `U/placement/rotary/batch.rs:47`. Falta: colisões (~440), exclusão e nova tentativa (~160). **Fecha em F6/P19**. G.
4. **Demais operações em A e B** · rotary-geometry.js:143; engine.js:1408 `indexedEndObstacles`, 1481. Coberto:
   furação, limites (`setup.rs`). Recusa: lote diferente de `drill` (`batch.rs:132`); `rotaryAngle` em
   `planar.rs:364`, `pockets.rs:124,179`, `surface.rs:111`; `rotarySides` em `face_host.rs:178`; macho recusado no
   lote. Falta: limites laterais no faceamento e superfícies (~100-200), ligação ao lote. `photo`, `trace`, `vcarve`,
   sobra, `dxf-profile` e montagem o JS também recusa. G.
5. **Ordem e edição das linhas** · app.js:1411 `editOperation`, 1443 `moveOperation`. Coberto: marcar, remover,
   salvar, repetir, recalcular; `Program` já tem `move_row` (`program/dependencies.rs:137`) e `edit`
   (`program/edit.rs:112`). Falta: expor na sequência e na tela (~60). B34 e B36 no cliente. M.
6. **Zero por instância** · J/geometry/origin-geometry.js:57; J/ui/origin-picker.js. Coberto: peça única
   (`R/editor/step/zero.rs`). Recusa: `zero.rs:59, 76, 128`. Falta: candidatos por instância e desenho, escolha do
   ponto (~250). Persistência F8. M.
7. **Cálculo e edição da montagem** · J/assembly/assembly-machining.js:438 `generateAssemblyMachining`;
   engine.js:1464. Coberto: edição, alturas, revisão, chanfro explícito. Recusa: `machining.rs:233`, `holes.rs:216`,
   `planar.rs:364`, `pockets.rs:171`, `surface.rs:119`, `assembly/targets.rs:203,268`. Falta: adaptador (~440), folgas
   (~145), remapeamento (~80), encaixe automático e tela (~470). Fixadores P19, estoque F6. G.
8. **Faces STEP ao trocar de instância** · J/assembly/assembly-cad.js:44-170; app.js:4982. Coberto: `cadFaces` em peça
   única (`R/editor/mapped.rs`), 14 cenários. Falta: `pocketFloors`, `contourAt`, `parallelAt`, `parallel`, `adaptive`
   (~100), `step-profiles.js` (~200), `adaptive-2d-cad.js:112-200` (~90). G.
9. **Perfis CAD fechados** · app.js:2014 `pickCADProfileAt`; step-profiles.js:716. Coberto: extração de contornos
   (`R/assembly/targets/wires.rs:201`). Recusa: `planar.rs:495-508`, `step/edges.rs:25`. Falta: escolha e parâmetros
   (~80), cálculo de perfil CAD. M a G.
10. **Vistas oblíquas** · app.js:2143. Nada a portar. Provar cliques oblíquos, oclusão, ambiguidade. P.
11. **Cancelamento e troca de documento** · app.js:585 `invalidate`, 4345; J/application/calculation-jobs.js:172.
    Coberto: `Executor`, `program/jobs.rs`, sequência. Falta: troca de documento no cliente completo (F8/F9). Provar
    cancelamentos intercalados. M.

Arquivos de `rotary` de outras fases: `external-nc*`, `nc`, `simulation`, `trace-simulation`, `volume`, `collisions`
em F6; `renderer`, `hardware` em F7; `loader` em F8; telas `regions`, `surface-ui`, `machine` em F9.

### Incertezas
1. Fronteira F5/F6: no JS, Trace e rotativo só aceitam o resultado depois de montar o programa (`rotary-trace.js:258`,
   `createCylindricalProgram`). Portar só o cálculo pode aceitar o que o JS recusa.
2. Rotativo contínuo sem comparador do planejador. Pode exigir mais que quatro sessões.
3. Combinações 2D em A/B e montagem dependem de famílias XYZ ainda bloqueadas, como a projeção XY geral.
