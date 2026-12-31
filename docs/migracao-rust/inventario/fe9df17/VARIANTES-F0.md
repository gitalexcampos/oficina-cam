# F0 · Variantes de montagem, desenho e operações

[Coletor](../../../../tests/parity/fields-variants.cjs) · [Índice acumulado](COBERTURA-F0.csv) · [Referência congelada](https://github.com/gitalexcampos/oficina-cam/tree/fe9df17bdc9875d3366f924650b79fb10d4da0c5)

**106 dos 149 IDs de partida ganharam caixa**, 101 tiveram o centro atingido em algum estado e 12 tiveram ação identificada. Restam 43 sem caixa por esta prova. A base é o conjunto `montado sem caixa` do portátil na matriz anterior ao lote, SHA-256 `e41337248981ab10d532b4fb305085657b006234ffa54e120e5e664702ac56c4`. Os totais excluem os outros IDs do índice.

| Perfil | Montagem | Caixa | Centro | Ação |
|---|---:|---:|---:|---:|
| C | 136 | 106 | 100 | 12 |
| H | 136 | 106 | 90 | 12 |
| V | 136 | 106 | 101 | 12 |
| União | 136 | 106 | 101 | 12 |
| Em todos | 136 | 106 | 89 | 12 |

C é o clássico 1440 × 900 com mouse. H e V são tablets emulados 1024 × 768 e 768 × 1024. O exemplo incorporado foi aberto em contextos descartáveis separados, Edge 159.0.4402.78, pt-BR, DPR 1 e modo offline. Foram 42 contextos e 138 estados. Sem erros de página, solicitações HTTP(S) interceptadas, downloads ou diálogos inesperados. Não foi acionado cálculo de percurso, confirmação de preparo, gravação de projeto, exportação ou envio a equipamento.

## Caminhos e condicionais observadas

| Cenário | Estados por perfil | Base de comparação |
|---|---:|---|
| image | 9 | [Editor de relevo](../../../../src/images/relief-editor.js#L130) com pincel Inverter sem desenhar. [Vetorização](../../../../src/images/vector-controls.js#L3), bordas, linha central ajustada, inspeção, foto, hachura, tons, contraste local e traços leves. Janela 7,5 e diferença 7 no estado local. Cancelar sem adotar. |
| assembly | 7 | [Bloco e orientação](../../../../src/assembly/assembly-ui.js#L142). Importar tetraedro, mudar para bloco fixo e observar tamanho, posição e rotações. Padrão 2 × 2 com intervalos 5 e 5. Cancelar e abrir [distribuição](../../../../src/assembly/assembly-pack-ui.js#L53), intervalo 5, margem 2 e rotação 90. Cancelar sem aplicar. Ver [alvos](../../../../src/assembly/assembly-targets.js#L103) no Paralelo. A amostra inicial sem arquivo desabilita a distribuição. |
| drill | 5 | [Furação](../../../../src/ui/drill-cycles-ui.js#L53). Quebra de cavaco, pausa, alargamento, centro e ferramenta. No alargamento, diâmetro e profundidade piloto vazios com `drillPrepared` desmarcado. |
| profile | 4 | [Perfil 2D contínuo](../../../../src/app/app.js#L673) com passo de rampa 0,5, avanço 300 e uma volta final. [Offset](../../../../src/app/app.js#L1664), pontes por distância e depois por quantidade inicial 4. |
| trace | 3 | [Traçado com rabo de andorinha](../../../../src/ui/dovetail-joint-ui.js#L99). Ferramenta, estratégia e macho com desbaste limitado. |
| slot | 3 | [Keyhole](../../../../src/ui/slot-tool-ui.js#L38). Ferramenta, canal lateral com largura vazia e `slotPrepared` desmarcado. Mudar para rasgo de pendurar e expor o sentido. |
| tools | 4 | Paralelo com `barrel`, `bull`, `tapered-ball` e [suavização](../../../../src/app/app.js#L735) habilitada. |
| form | 1 | [Fresa de forma](../../../../src/ui/form-3d-ui.js#L34) no Paralelo. Habilitar pré-desbaste na aba de estratégia e observar a ferramenta, passo e sobremetal. |
| pocket | 4 | [Desbaste 2D por engajamento](../../../../src/ui/adaptive-finish-ui.js#L22), reserva ao ativar acabamento e [limite por cavidade](../../../../src/app/app.js#L1807) com altura automática e manual. |
| rough | 2 | [Desbaste 3D por engajamento](../../../../src/app/app.js#L559). Exibir movimento, depois limitar por faces para observar o ângulo. Nos tablets, reabrir o painel quando recolhido. |
| face | 1 | Faceamento com ferramenta `face-mill`. Ver ângulo de entrada e dimensões do corpo no formulário [de parâmetros](../../../../src/app/app.js#L353). |
| seat | 1 | [Assento de parafuso](../../../../src/ui/screw-seat-ui.js#L107) cônico, ângulo e deslocamento da ponta. |
| thread | 1 | [Rosca](../../../../src/ui/hole-milling-ui.js#L129) externa com diâmetro menor. |
| reach | 1 | [Analisar alcance](../../../../src/ui/workspace.js#L546). Abrir somente [opções](../../../../src/safety/tool-reach-ui.js#L6) de ferramenta e resolução. |

## Reprodução e evidência

- `artifacts/131/fields-variants/reference/report.json` lista ações e hashes por estado. O comando `node tests/parity/fields-variants.cjs` requer Playwright Core via NODE_PATH, Edge em CAM_BROWSER, o portátil congelado em `portable-output/Oficina-CAM.html` e pasta de saída inédita. O modo `--probe portrait image` permite inspecionar esse caminho sem gravar anexos.
- SHA-256 do portátil `39e525bd1a78416901a07609ec672aab43c4a3d38dc052c4bd66b210e4e03d49`, coletor `4501cc1a43baece6cbebaa0042f6425c3eae13a9d5e03f797683cf1f53014e65` e relatório `639dc0527a68b00688b8a1cc94334c2b9a485db4881d464da078bdd13f5f5ee0`. Verificados os hashes dos 414 anexos de estado, dimensões dos PNG, perfis e unicidade de IDs por captura.
- Os únicos arquivos de entrada foram gerados em memória. `bars.png` é uma imagem em tons de cinza de 96 × 64 pixels com SHA-256 `9304d97b3d2d67fa9babd86196b606796542afe7fad204961be631338d02fb52`. `tetra.stl` é uma malha de quatro faces com SHA-256 `c0435457ddd9746a3df9109a781f6097667f48a8b9bc33d7ef8cd0942ea3a0b2`. As duas cópias ao lado do relatório foram conferidas. Só nestes cenários, a API `showOpenFilePicker` ficou indisponível no contexto de teste para exercitar a alternativa portátil pela UI, como em [vector-studio-portable.cjs](../../../../tests/browser/vector-studio-portable.cjs#L14). Os seletores de arquivo temporários não tinham ID. Nenhum crédito por ação em `#file`.
- Antepor `classic-`, `tablet-` ou `portrait-` à pista antes de procurar `.json`, `.png` ou `.aria.txt`. O JSON contém valores, limites declarados, opções, foco, eventos, caixas e centros. O relatório discrimina a ordem das ações. Pistas repetidas de uma mesma dimensão foram agrupadas.
- Caixa exige dimensões positivas e visibilidade CSS. Pode ficar fora da área rolada. Centro exige que `elementFromPoint` alcance o elemento ou um descendente e inclui campos desabilitados. Ação por evento confiável requer clique, entrada ou alteração. A seleção automatizada via `selectOption` requer o alvo nominal e evento de entrada ou mudança. Não equivale a operar um seletor nativo em equipamento físico.
- Ação por evento confiável neste recorte em `form-auto-rough`. Seleções por roteiro em `assembly-mode`, `vector-mode`, `vector-output`, `vector-view`, `vector-center`, `vector-method`, `cavity-height-mode`, `profileTabPosition`, `jointType`, `jointRoughing`, `slotMode`.

## Pendências

- Caixa sem centro observado nos três perfis para `drillPilotDiameter`, `drillPilotDepth`, `drillPrepared`, `slotWidth`, `slotPrepared`. Foram conferidos estado desmarcado e ausência de clique ou alteração de `drillPrepared` e `slotPrepared`. Nenhuma dessas declarações foi usada para liberar uma operação.
- Permanecem sem prova de caixa neste recorte `asm-new-auto`, `asm-auto`, `finish-view`, `wrap-show`, `wrap-view`, `rotary-group`, `relief-samples`, `file`, `optimizeAdaptiveLinks`, `contourDepthMode`, `contourDepth`, `trace-segments`, `chamferLineSide`, `chamfer-edge`, `chamfer-side`, `sim-region`, `estlcam-inch-confirm`, `post-retract-measure`, `post-retract-zero`, `post-retract-confirmed`, `post-estlcam-change`, `post-estlcam-output`, `post-estlcam-rpm`, `post-separate-tools`, `post-controller-tools`, `post-coolant`, `post-masso-cycles`, `step-drill-tip`, `machine-a-jaws-gripDiameter`, `finish-depth`, `finish-restLimit`, `finish-useRest`, `finish-prepasses`, `finish-preview`, `finish-lines`, `rotary-count`, `rotary-pitch`, `table-left`, `table-right`, `table-front`, `table-back`, `table-board`, `table-support`. Não inferir obsolescência. Alguns dependem de rotas ou dados específicos, como [perfis vetoriais](../../../../src/app/app.js#L1653), [legado de desbaste](../../../../src/ui/adaptive-finish-ui.js#L17) e [mesa de máquina](../../../../src/simulation/table-ui.js#L207).
- Não há aceite de equivalência com Rust, teste físico, teclado virtual, leitor de tela, caneta, WebView de produção, validação de cálculo ou de saída.

## IDs de partida que ganharam caixa

O travessão indica ausência de evidência nessa dimensão. Os IDs de referência correspondem à matriz de partida.

| Referência | ID | Caixa | Centro | Ação | Pistas |
|---|---|---|---|---|---|
| UI-3432A60F527F | `asm-pack-gap` | CHV | CHV | — | assembly-packing |
| UI-6E9F371361D1 | `asm-pack-margin` | CHV | CHV | — | assembly-packing |
| UI-2F29A29F20E5 | `asm-pack-turn` | CHV | CHV | — | assembly-packing |
| UI-8870A318B6C9 | `assembly-mode` | CHV | CHV | CHV | assembly-initial · assembly-fixed (selectOption) |
| UI-CB6CA64D183E | `asm-name` | CHV | CHV | — | assembly-fixed |
| UI-C915C884D0B9 | `asm-center-pattern` | CHV | CHV | — | assembly-array |
| UI-FD6AD08A3E2B | `editor-detail` | CHV | CHV | — | image-relief |
| UI-BE958EEF95E4 | `vector-mode` | CHV | CHV | CHV | image-edges · image-photo (selectOption) |
| UI-D10AD1E98BBE | `vector-output` | CHV | CHV | CHV | image-edges · image-center (selectOption) |
| UI-7488AB8A714A | `vector-preparation` | CHV | CHV | — | image-edges |
| UI-E642F09E8AD8 | `vector-threshold` | CHV | CHV | — | image-edges |
| UI-838D1E13D4D9 | `vector-view` | CHV | CHV | CHV | image-edges · image-center (selectOption) |
| UI-80BF7C9C1277 | `vector-center` | CHV | CHV | CHV | image-center · image-center (selectOption) |
| UI-2E43CDEEA8E0 | `vector-spur` | CHV | CHV | — | image-center |
| UI-8FC3907F2539 | `vector-method` | CHV | CHV | CHV | image-photo · image-hatch (selectOption) |
| UI-FAF13432586E | `vector-cut` | CHV | CHV | — | image-photo |
| UI-51A371B9E5B6 | `vector-cleanup` | CHV | CHV | — | image-photo |
| UI-D560564C3FF4 | `vector-spacing` | CHV | CHV | — | image-hatch |
| UI-D4AC725A17EB | `vector-angle` | CHV | CHV | — | image-hatch |
| UI-5F74D68570D0 | `vector-smooth` | CHV | CHV | — | image-tones |
| UI-77E115B863DD | `vector-contrast` | CHV | CHV | — | image-tones |
| UI-1CAC422A2C7C | `vector-window` | CHV | CHV | — | image-local |
| UI-FA79F964D7FB | `vector-offset` | CHV | CHV | — | image-local |
| UI-7F91654A6E69 | `vector-pivot` | CHV | CHV | — | image-tones |
| UI-1E94537435E2 | `vector-levels` | CHV | CHV | — | image-tones |
| UI-1771B812E968 | `vector-band` | CHV | CHV | — | image-tones |
| UI-A5E25D430B96 | `vector-quality` | CHV | CHV | — | image-edges |
| UI-6EE103C53296 | `vector-tolerance` | CHV | CHV | — | image-edges |
| UI-DBAFE5DD6BAF | `vector-grid` | CHV | CHV | — | image-edges |
| UI-72C92A5E33EB | `vector-min-area` | CHV | CHV | — | image-edges |
| UI-2D587EA72D3D | `vector-stock` | CHV | CHV | — | image-edges · image-inspection |
| UI-5AA56CDFD7A4 | `vector-invert` | CHV | CHV | — | image-edges · image-inspection |
| UI-A05EEF714F1A | `vector-inspect-tool` | CHV | CHV | — | image-edges · image-inspection |
| UI-623CAAA8314D | `vector-overlay` | CHV | CHV | — | image-edges · image-inspection |
| UI-00D454C55F46 | `smoothingTolerance` | CHV | CHV | — | tools-smooth |
| UI-BF462CD06D86 | `adaptive2dReserve` | CHV | CHV | — | pocket-reserve |
| UI-1B9600A70862 | `profileRampStep` | CHV | CHV | — | profile-continuous |
| UI-540D1EA8E5C0 | `profileRampFeed` | CHV | CHV | — | profile-continuous |
| UI-365105816CC4 | `profileFinishTurns` | CHV | HV | — | profile-continuous |
| UI-D0317BB2C1E7 | `adaptiveMotion` | CHV | CHV | — | rough-engagement |
| UI-43A6FAF2CE2F | `drillPeck` | CHV | CHV | — | drill-chipBreak |
| UI-40CC73C5EFD8 | `drillChipLift` | CHV | CV | — | drill-chipBreak |
| UI-DEE116ED6098 | `drillDwell` | CHV | CHV | — | drill-dwell |
| UI-9C815035D8D0 | `drillDwellUnit` | CHV | CHV | — | drill-dwell |
| UI-736049DEF162 | `drillPilotDiameter` | CHV | — | — | drill-ream |
| UI-B1501E35CDB1 | `drillPilotDepth` | CHV | — | — | drill-ream |
| UI-8707555FCE67 | `drillPrepared` | CHV | — | — | drill-ream |
| UI-DB6D6260CD10 | `faceAngle` | CHV | CHV | — | rough-faces |
| UI-F67DDEF40537 | `cavity-height-mode` | CHV | CHV | CHV | pocket-cavity · pocket-manual (selectOption) |
| UI-18265FA6071D | `cavity-height` | CHV | CHV | — | pocket-manual |
| UI-7BAECAAA5CFD | `profileOffset` | CHV | CHV | — | profile-offset |
| UI-5E6BF5D2E1EA | `profileTabShape` | CHV | CV | — | profile-distance |
| UI-B98ED4E93A8A | `profileTabWidth` | CHV | CHV | — | profile-distance |
| UI-2FBFBAFF8420 | `profileTabHeight` | CHV | CHV | — | profile-distance |
| UI-DC8366005A07 | `profileTabPosition` | CHV | CHV | CHV | profile-distance · profile-count (selectOption) |
| UI-77B35ACE75BC | `profileTabSpacing` | CHV | CHV | — | profile-distance |
| UI-E08B4FA4FC36 | `profileTabCount` | CHV | CHV | — | profile-count |
| UI-7096C7BADC63 | `barrelRadius` | CHV | CHV | — | tools-barrel |
| UI-DFE285AA9D27 | `cornerRadius` | CHV | CHV | — | tools-barrel · tools-bull |
| UI-E6AF3C705FB9 | `leadAngle` | CHV | CHV | — | face-mill |
| UI-3300F47D9076 | `bodyDiameter` | CHV | CV | — | face-mill |
| UI-13C31EF88C87 | `bodyLength` | CHV | CV | — | face-mill |
| UI-31AEC44D9B7B | `dovetailAngle` | CHV | CHV | — | trace-tip |
| UI-412A04862D6A | `neckCutting` | CHV | CHV | — | slot-tip |
| UI-0A7CDBE0DC3C | `keyholePlunge` | CHV | CV | — | slot-tip |
| UI-A1BBF1D9521F | `taperAngle` | CHV | CHV | — | tools-tapered-ball |
| UI-9BADE74E3822 | `drillTipDiameter` | CHV | CHV | — | drill-tip |
| UI-3B0FE5520531 | `drillPilotLength` | CHV | CHV | — | drill-tip |
| UI-6B3E6707F83C | `drillPilotAngle` | CHV | CV | — | drill-tip |
| UI-96626A37A509 | `reach-tool` | CHV | CHV | — | reach-options |
| UI-A2962D76A1AB | `reach-resolution` | CHV | CHV | — | reach-options |
| UI-9888B2D76555 | `jointType` | CHV | CV | CHV | trace-strategy · trace-rough · trace-rough (selectOption) |
| UI-B2D0E10F889A | `jointClearance` | CHV | CV | — | trace-rough |
| UI-E1718293FF59 | `jointRoughing` | CHV | CV | CHV | trace-rough · trace-rough (selectOption) |
| UI-3C2EE4BF2F03 | `jointBand` | CHV | CV | — | trace-rough |
| UI-44FB6BE80C8B | `jointRoughTool` | CHV | CHV | — | trace-rough |
| UI-8C692D9673FF | `jointStepdown` | CHV | CHV | — | trace-rough |
| UI-A05CD287794E | `jointStepover` | CHV | CHV | — | trace-rough |
| UI-99CF25D6C012 | `form-auto-rough` | CHV | CV | CHV | form-rough · form-rough (evento) |
| UI-7CC050E10E55 | `formRoughTool` | CHV | CHV | — | form-rough |
| UI-03B036CA8ED6 | `formRoughStepdown` | CHV | CHV | — | form-rough |
| UI-228C685CD3EC | `formRoughAllowance` | CHV | CHV | — | form-rough |
| UI-325337C168BD | `seatAngle` | CHV | CHV | — | seat-cone |
| UI-6C0D5F75FC09 | `seatTipOffset` | CHV | CHV | — | seat-cone |
| UI-F1C3BEBE5065 | `slotMode` | CHV | CHV | CHV | slot-side · slot-hanger · slot-hanger (selectOption) |
| UI-157C39E4801D | `slotReverse` | CHV | CHV | — | slot-hanger |
| UI-6DE3A18DB297 | `slotWidth` | CHV | — | — | slot-side |
| UI-B6559F4FE17F | `slotPrepared` | CHV | — | — | slot-side |
| AUD-MAP-727F7ABE14EC | `asm-size-0` | CHV | CHV | — | assembly-fixed |
| AUD-MAP-727F7ABE14EC | `asm-size-1` | CHV | CHV | — | assembly-fixed |
| AUD-MAP-727F7ABE14EC | `asm-size-2` | CHV | CHV | — | assembly-fixed |
| AUD-MAP-727F7ABE14EC | `asm-min-0` | CHV | CHV | — | assembly-fixed · assembly-position |
| AUD-MAP-727F7ABE14EC | `asm-min-1` | CHV | CHV | — | assembly-fixed · assembly-position |
| AUD-MAP-727F7ABE14EC | `asm-min-2` | CHV | CHV | — | assembly-fixed · assembly-rotation · assembly-position |
| AUD-MAP-727F7ABE14EC | `asm-max-0` | CHV | CHV | — | assembly-fixed · assembly-position |
| AUD-MAP-727F7ABE14EC | `asm-max-1` | CHV | CHV | — | assembly-fixed · assembly-position |
| AUD-MAP-727F7ABE14EC | `asm-max-2` | CHV | CHV | — | assembly-fixed · assembly-rotation · assembly-position |
| AUD-MAP-727F7ABE14EC | `asm-rot-0` | CHV | CHV | — | assembly-fixed · assembly-rotation |
| AUD-MAP-727F7ABE14EC | `asm-rot-1` | CHV | CHV | — | assembly-fixed · assembly-rotation |
| AUD-MAP-727F7ABE14EC | `asm-rot-2` | CHV | CHV | — | assembly-fixed · assembly-rotation |
| AUD-MAP-727F7ABE14EC | `asm-columns` | CHV | CHV | — | assembly-array |
| AUD-MAP-727F7ABE14EC | `asm-rows` | CHV | CHV | — | assembly-array |
| AUD-MAP-727F7ABE14EC | `asm-gap-x` | CHV | CHV | — | assembly-array |
| AUD-MAP-727F7ABE14EC | `asm-gap-y` | CHV | CHV | — | assembly-array |
| AUD-MAP-AA4E66475A71 | `threadMinorDiameter` | CHV | CHV | — | thread-outside |
| DOM-c73f957d66f0 | `asm-target-all` | CHV | CHV | — | assembly-targets |
