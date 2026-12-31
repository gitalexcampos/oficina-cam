# F0 · Campos condicionais de máquina, operações e simulação

[Coletor](../../../../tests/parity/fields-extra.cjs) · [Índice acumulado](COBERTURA-F0.csv) · [Referência congelada](https://github.com/gitalexcampos/oficina-cam/tree/fe9df17bdc9875d3366f924650b79fb10d4da0c5)

**115 dos 264 IDs inicialmente montados sem caixa** passaram a ter área visível de layout nesta bancada. Em 108 o centro atingiu o campo, em 13 houve registro de ação. Restam 149 dos 264 sem caixa por esta prova. A amostra é o recorte da matriz de partida com SHA-256 `ac06e40a8b553d1195efd674c9058cdc08481a120fde63d7a924e6fa7ede170a`, anterior à integração deste lote. Os totais abaixo excluem contribuições para outras linhas do índice.

| Perfil | Montagem | Caixa | Centro | Ação |
|---|---:|---:|---:|---:|
| C | 223 | 115 | 108 | 13 |
| H | 223 | 115 | 101 | 13 |
| V | 223 | 115 | 103 | 13 |
| União | 223 | 115 | 108 | 13 |
| Em todos | 223 | 115 | 99 | 13 |

C é o clássico 1440 × 900 com mouse. H e V são tablets com toque emulado em 1024 × 768 e 768 × 1024. Todos usam Edge 159.0.4402.78, pt-BR e DPR 1. Cada cenário abriu o exemplo incorporado em contexto descartável offline, sem importar dados de usuário. Foram 21 contextos e 117 capturas, sem erros de página, solicitações HTTP(S) interceptadas, downloads ou diálogos inesperados. Nenhuma configuração foi salva ou enviada a equipamento. Os contextos são independentes. O cálculo de Faceamento usa o exemplo inicial sem alterações de máquina, origem ou fixadores dos demais cenários.

## Caminhos e verificações

| Cenário | Estados por perfil | Referência e comportamento observado nos três perfis |
|---|---:|---|
| machine | 5 | [Máquina](../../../../src/machines/machine-library-ui.js#L84) pelo painel de configuração no clássico e pela biblioteca em Mais no tablet. Mostrar retração Z, mostrar XY, fechar ambas e expandir rosqueamento. Controladora `linuxcnc`. Sincronismo, retorno de posição e reversão exibidos e desmarcados, sem ação sobre essas declarações. Fechar a seção oculta a controladora. |
| cutters | 12 | [Nova ferramenta](../../../../src/tools/tool-library.js#L619) com `tap`, `threadMill`, `barrel`, `face-mill`, `dovetail`, `keyhole`, `vbit`, `tapered-ball` e `drill`. [Broca de centro](../../../../src/tools/tool-library.js#L156) preenche piloto 2,5 mm e 118°. Inspecionar também `boring` e retorno a `flat`. |
| fixture | 5 | [Fixadores](../../../../src/safety/fixtures-ui.js#L46). [Dispositivo](../../../../src/safety/device-ui.js#L13) com abertura e depois `clamp` sem abertura. Caixa, posição e cilindro temporários sem cálculo. |
| setup | 3 | [Origem](../../../../src/ui/workspace.js#L177), referência e Z personalizados. Entradas X=3, Y=4 e Z=2 com seleção de texto e Tab por teclado automatizado. Abrir orientação. |
| parallel | 5 | [Ligações](../../../../src/ui/lead-ui.js#L270) com tipo `point` desabilitado para troca tanto na entrada quanto na saída. Escolher `preferred`, desvincular e rolar os parâmetros de saída e entrada. |
| profile | 6 | [Perfil 2D](../../../../src/ui/lead-ui.js#L108) com tipo `edge` habilitado nos dois lados, trocar para `point`, desvincular e observar também estratégia e área. |
| face | 3 | [Faceamento](../../../../src/app/app.js#L361) com uma passada extra no modo múltiplo. Desativá-lo oculta o campo. Calcular somente no modo simples, aguardar sucesso e abrir [Simulação](../../../../src/app/app.js#L2629). Velocidade `50`, progresso `0`, vista `stock`, qualidade `detail`. Sem iniciar reprodução ou saída. |

## Escopo e leitura das provas

- `artifacts/131/fields-extra/reference/report.json` (local) lista ações ordenadas, nomes e SHA-256 das três peças por estado. A entrada é `portable-output/Oficina-CAM.html` e o coletor recusa diretório de referência já existente. Para inspecionar sem gravação usar, por exemplo, `node tests/parity/fields-extra.cjs --probe classic machine` com Playwright Core em NODE_PATH e Edge em CAM_BROWSER.
- SHA-256 do portátil `39e525bd1a78416901a07609ec672aab43c4a3d38dc052c4bd66b210e4e03d49`, do coletor `e26f36c28a32119f1017a6f5fa2d3232a10c18f547c8713b42a9b89a7e330f28` e do relatório `9116f6401fdf83f93f44d4c95f6ef83bf3ca6e27b802d9d0946741abda65632a`. Foram verificados os hashes dos 351 anexos, os tamanhos de PNG, os perfis e a unicidade dos IDs em cada estado.
- Na coluna de pistas, antepor `classic-`, `tablet-` ou `portrait-` e acrescentar `.json`, `.png` ou `.aria.txt`. O JSON traz opções e seleção, valores, limites declarados, caixa, ponto central, foco e eventos. O relatório fornece a sequência exata e o JSON separa eventos confiáveis dos injetados.
- Caixa exige dimensões positivas e visibilidade CSS. Pode cair fora da área rolada. Centro usa `elementFromPoint` e inclui campos desabilitados. Ação por evento confiável exige `click`, `input` ou `change`. Ações `selectOption` requerem seleção identificada e evento de entrada ou mudança. São automatizadas e não comprovam a interação física com o seletor do sistema.
- Sem centro observado em nenhum perfil entre os que ganharam caixa nesta prova ficam `profileDirection`, `profileWidth`, `sim-lighting`, `sim-light-angle`, `sim-contrast`, `sim-show-tool`, `fixture-diameter`. Campos sem ação, ramos alternativos, validação numérica completa, leitores de tela, caneta, teclados virtuais, aparelhos físicos, WebViews e comparação com Rust continuam sem aceite nesta prova.

## IDs com caixa no recorte inicial

A lista mantém o ID de referência da matriz e o ID concreto do elemento. As pistas são a primeira ocorrência de cada dimensão em cada perfil, agrupadas quando idênticas. O travessão indica ausência de evidência nessa dimensão.

| Referência | ID | Caixa | Centro | Ação | Pistas |
|---|---|---|---|---|---|
| UI-AC1C0A607939 | `rotate-x` | CHV | CHV | — | setup-rotation |
| UI-C8B5034F41FF | `rotate-y` | CHV | CHV | — | setup-rotation |
| UI-D6288AFA25A4 | `rotate-z` | CHV | CHV | — | setup-rotation |
| UI-3432A989DEBC | `originRef` | CHV | CHV | CHV | setup-g54 · setup-custom (selectOption) |
| UI-DB6CB006F66E | `originX` | CHV | CHV | CHV | setup-custom · setup-custom (evento) |
| UI-5C396DE6B47B | `originY` | CHV | CHV | CHV | setup-custom · setup-custom (evento) |
| UI-60438E0D9512 | `originZ` | CHV | CHV | CHV | setup-g54 · setup-custom (selectOption) |
| UI-7DECF3F33EC2 | `originZValue` | CHV | CHV | CHV | setup-custom · setup-custom (evento) |
| UI-18EA67D52B4B | `originAxis` | CHV | CHV | — | setup-g54 · setup-custom |
| UI-85C4C38BD701 | `profileDirection` | CHV | — | — | profile-strategy |
| UI-EA28F44E452E | `profileWidth` | CHV | — | — | profile-strategy |
| UI-9C9C6A176126 | `faceExtraPasses` | CHV | CHV | — | face-multi |
| UI-31F692021018 | `profileOffsetEnabled` | CHV | CHV | — | profile-area |
| UI-7C8DE39C8C47 | `profileTabs` | CHV | CHV | — | profile-area |
| UI-0DCF0A08F7E7 | `sim-speed` | CHV | CHV | — | face-sim |
| UI-45B464E430F9 | `sim-progress` | CHV | CHV | — | face-sim |
| UI-E5547AD82B94 | `sim-show-paths` | CHV | CHV | — | face-sim |
| UI-E2048DBB4283 | `sim-view` | CHV | CHV | — | face-sim |
| UI-0E93205820AD | `sim-machine` | CHV | CHV | — | face-sim |
| UI-5558FEEDACCC | `sim-transparent` | CHV | CHV | — | face-sim |
| UI-33533CB40C25 | `sim-material` | CHV | CHV | — | face-sim |
| UI-39F681EA77B1 | `sim-quality` | CHV | CV | — | face-sim |
| UI-4E6497828434 | `sim-lighting` | CHV | — | — | face-sim |
| UI-CB95085087A0 | `sim-light-angle` | CHV | — | — | face-sim |
| UI-0220D45C99B2 | `sim-contrast` | CHV | — | — | face-sim |
| UI-50BB154F5346 | `sim-show-tool` | CHV | — | — | face-sim |
| UI-7B105C430B52 | `machine-tapping-controller` | CHV | CHV | — | machine-tapping |
| UI-A6991EB09DF7 | `fixture-device` | CHV | CHV | CHV | fixture-vise · fixture-clamp (selectOption) |
| UI-F8B5C0FB6071 | `fixture-scale` | CHV | CHV | — | fixture-vise |
| UI-0BA99A0F16B6 | `fixture-list` | CHV | CHV | — | fixture-box · fixture-cylinder |
| UI-FD18EAB672C8 | `fixture-name` | CHV | CHV | — | fixture-box |
| UI-B86FEDDBFA39 | `library-tapKind` | CHV | CHV | — | cutters-tap |
| UI-1EFAC013B075 | `library-threadHand` | CHV | CHV | — | cutters-tap |
| UI-09CFB2586F4F | `library-threadPitch` | CHV | CHV | — | cutters-tap |
| UI-DB201A36C8A5 | `library-pilotDiameter` | CHV | CHV | — | cutters-tap |
| UI-7179509DD7A4 | `library-tapLeadLength` | CHV | CHV | — | cutters-tap |
| UI-E5C4D01C9774 | `library-drillKind` | CHV | CHV | CHV | cutters-drill · cutters-pilot (selectOption) |
| UI-FB5B400B9348 | `library-drillAngle` | CHV | CHV | — | cutters-drill |
| UI-4C8C31FBF66C | `library-drillTipDiameter` | CHV | CHV | — | cutters-pilot |
| UI-0F924C692D3F | `library-drillPilotLength` | CHV | CHV | — | cutters-pilot |
| UI-A665EDB5A441 | `library-drillPilotAngle` | CHV | CHV | — | cutters-pilot |
| UI-4C9288ADAC63 | `library-cornerRadius` | CHV | CHV | — | cutters-barrel |
| UI-773FCA637D02 | `library-barrelRadius` | CHV | CHV | — | cutters-barrel |
| UI-D8D3223CDE31 | `library-leadAngle` | CHV | CHV | — | cutters-face-mill |
| UI-10157EDFAFDD | `library-bodyDiameter` | CHV | CHV | — | cutters-face-mill |
| UI-591F54FAE103 | `library-bodyLength` | CHV | CHV | — | cutters-face-mill |
| UI-5AB9924E0FB2 | `library-dovetailAngle` | CHV | CHV | — | cutters-dovetail |
| UI-9E1A4D6349B7 | `library-neckDiameter` | CHV | CHV | — | cutters-threadMill |
| UI-8A19AB242B78 | `library-neckLength` | CHV | CHV | — | cutters-threadMill |
| UI-6FEBF6AF0CAA | `library-neckCutting` | CHV | CHV | — | cutters-keyhole |
| UI-F202E289D7D5 | `library-keyholePlunge` | CHV | CHV | — | cutters-keyhole |
| UI-C6E8E6D0A40C | `library-vAngle` | CHV | CHV | — | cutters-vbit |
| UI-FD3410085404 | `library-tipDiameter` | CHV | CHV | — | cutters-barrel |
| UI-0F5CA3FCCB43 | `library-taperAngle` | CHV | CHV | — | cutters-tapered-ball |
| UI-A7EA5295521C | `lead-precleared` | CHV | CHV | — | parallel-enabled |
| UI-01CA385AFEC9 | `lead-follow-surface` | CHV | CV | — | parallel-enabled |
| UI-5CE46951316F | `lead-optimize-transfers` | CHV | CV | — | parallel-enabled |
| UI-4C0087FE1B3E | `lead-reduce-fragments` | CHV | CV | — | parallel-enabled |
| UI-BC7837F7CC01 | `lead-reverse` | CHV | CHV | — | profile-enabled |
| UI-3B6145237D48 | `lead-match` | CHV | CHV | CHV | parallel-enabled · parallel-separate · profile-approach · parallel-separate (evento) |
| AUD-MAP-07E326882AE0 | `machine-retract-xy` | CHV | CHV | CHV | machine-z · machine-xy · machine-xy (evento) |
| AUD-MAP-F50AC0606C01 | `machine-retract-minZ` | CHV | CHV | — | machine-z |
| AUD-MAP-F50AC0606C01 | `machine-retract-maxZ` | CHV | CHV | — | machine-z |
| AUD-MAP-F50AC0606C01 | `machine-retract-parkZ` | CHV | CHV | — | machine-z |
| AUD-MAP-F50AC0606C01 | `machine-retract-storedZ` | CHV | CHV | — | machine-z |
| AUD-MAP-F50AC0606C01 | `machine-retract-minX` | CHV | CHV | — | machine-xy |
| AUD-MAP-F50AC0606C01 | `machine-retract-maxX` | CHV | CHV | — | machine-xy |
| AUD-MAP-F50AC0606C01 | `machine-retract-minY` | CHV | CHV | — | machine-xy |
| AUD-MAP-F50AC0606C01 | `machine-retract-maxY` | CHV | CHV | — | machine-xy |
| AUD-MAP-F50AC0606C01 | `machine-retract-x` | CHV | CHV | — | machine-xy |
| AUD-MAP-F50AC0606C01 | `machine-retract-y` | CHV | CHV | — | machine-xy |
| AUD-MAP-840F2B75D4E7 | `machine-tapping-minRPM` | CHV | CHV | — | machine-tapping |
| AUD-MAP-840F2B75D4E7 | `machine-tapping-maxRPM` | CHV | CHV | — | machine-tapping |
| AUD-MAP-840F2B75D4E7 | `machine-tapping-overrun` | CHV | CHV | — | machine-tapping |
| AUD-MAP-E697E5F08280 | `machine-tapping-synchronized` | CHV | CHV | — | machine-tapping |
| AUD-MAP-E697E5F08280 | `machine-tapping-positionFeedback` | CHV | CHV | — | machine-tapping |
| AUD-MAP-E697E5F08280 | `machine-tapping-reversible` | CHV | CHV | — | machine-tapping |
| AUD-MAP-178703EBF75B | `fixture-width` | CHV | CHV | — | fixture-box |
| AUD-MAP-178703EBF75B | `fixture-depth` | CHV | CHV | — | fixture-box |
| AUD-MAP-178703EBF75B | `fixture-diameter` | CHV | — | — | fixture-cylinder |
| AUD-MAP-178703EBF75B | `fixture-height` | CHV | CHV | — | fixture-box |
| AUD-MAP-178703EBF75B | `fixture-rotation` | CHV | CHV | — | fixture-box |
| AUD-MAP-178703EBF75B | `fixture-clearance` | CHV | CHV | — | fixture-box |
| AUD-MAP-178703EBF75B | `fixture-x` | CHV | CHV | — | fixture-box |
| AUD-MAP-178703EBF75B | `fixture-y` | CHV | CHV | — | fixture-box |
| AUD-MAP-178703EBF75B | `fixture-z` | CHV | CHV | — | fixture-box |
| AUD-MAP-BBFBC75CDCA8 | `lead-entry-mode` | CHV | CHV | CHV | parallel-enabled · parallel-entry · parallel-entry (selectOption) |
| AUD-MAP-BBFBC75CDCA8 | `lead-exit-mode` | CHV | CHV | CHV | parallel-enabled · parallel-entry · parallel-exit · parallel-exit (selectOption) |
| AUD-MAP-A6B7EB328A56 | `lead-entry-kind` | CHV | CHV | CHV | parallel-enabled · parallel-entry · profile-coordinates (selectOption) |
| AUD-MAP-A6B7EB328A56 | `lead-exit-kind` | CHV | CHV | CHV | parallel-enabled · parallel-entry · parallel-exit · profile-coordinates (selectOption) |
| AUD-MAP-7629697F1FB7 | `lead-entry-x` | CHV | CHV | — | parallel-enabled · parallel-entry |
| AUD-MAP-7629697F1FB7 | `lead-exit-x` | CHV | CHV | — | parallel-enabled · parallel-exit |
| AUD-MAP-96A8EE4D1996 | `lead-entry-y` | CHV | CHV | — | parallel-enabled · parallel-entry |
| AUD-MAP-96A8EE4D1996 | `lead-exit-y` | CHV | CHV | — | parallel-enabled · parallel-exit |
| AUD-MAP-7E4B49FB642D | `lead-in-length` | CHV | CHV | — | parallel-enabled · parallel-exit · parallel-approach |
| AUD-MAP-7E4B49FB642D | `lead-out-length` | CHV | CHV | — | parallel-separate |
| AUD-MAP-CE71692BA74E | `lead-in-radius` | CHV | CHV | — | parallel-enabled · parallel-exit · parallel-approach |
| AUD-MAP-CE71692BA74E | `lead-out-radius` | CHV | CHV | — | parallel-separate |
| AUD-MAP-3E3691FD3931 | `lead-in-angle` | CHV | CHV | — | parallel-enabled · parallel-approach · parallel-exit |
| AUD-MAP-3E3691FD3931 | `lead-out-angle` | CHV | CHV | — | parallel-separate |
| AUD-MAP-051C9127E538 | `lead-in-vertical` | CHV | CHV | — | parallel-enabled · parallel-approach · parallel-exit |
| AUD-MAP-051C9127E538 | `lead-out-vertical` | CHV | CHV | — | parallel-separate |
| AUD-MAP-C9C05581CCE9 | `lead-in-side` | CHV | CHV | — | parallel-enabled · parallel-separate · parallel-approach |
| AUD-MAP-C9C05581CCE9 | `lead-out-side` | CHV | CHV | — | parallel-separate |
| AUD-MAP-1C06728E0361 | `library-threadAngle` | CHV | CHV | — | cutters-threadMill |
| AUD-MAP-1C06728E0361 | `library-threadTeeth` | CHV | CH | — | cutters-threadMill |
| AUD-MAP-1C06728E0361 | `library-threadPitchMin` | CHV | CH | — | cutters-threadMill |
| AUD-MAP-1C06728E0361 | `library-threadPitchMax` | CHV | C | — | cutters-threadMill |
| DOM-6be729743a1e | `fixture-device-depth` | CHV | CHV | — | fixture-vise |
| DOM-097a07c976c8 | `fixture-device-height` | CHV | CHV | — | fixture-vise |
| DOM-44d4787ee956 | `fixture-device-opening` | CHV | CHV | — | fixture-vise |
| DOM-2d59e2375cb2 | `fixture-device-width` | CHV | CHV | — | fixture-vise |
| DOM-d11bb8d973f1 | `library-threadPitch-tpi` | CHV | CHV | — | cutters-tap |
| DOM-6db105edead4 | `library-threadPitchMax-tpi` | CHV | C | — | cutters-threadMill |
| DOM-bc57bc75a6bb | `library-threadPitchMin-tpi` | CHV | C | — | cutters-threadMill |
