# F0 · Controles dinâmicos adicionais do portátil

[Coletor](../../../../tests/parity/extra-controls.cjs) · [Matriz acumulada](COBERTURA-F0.csv) · [main congelada](https://github.com/gitalexcampos/oficina-cam/tree/fe9df17bdc9875d3366f924650b79fb10d4da0c5)

**98 dos 104 registros anteriormente sem montagem** apareceram nos três formatos. Em 83 houve caixa, em 77 o centro atingiu o controle em algum formato e em 19 há evidência de ação. Destes, 10 tiveram evento confiável de clique, entrada ou alteração e 9 tiveram seleção automatizada com evento observado. O ensaio também encontrou 12 IDs de coordenadas do editor de máquina fora da lista original. Os quatro níveis de evidência são independentes. Não há aceite de paridade nativa.

O recorte inicial é o conjunto de linhas com estado `sem montagem` em COBERTURA-F0.csv de SHA-256 `27e8f39b342ad6c8ba088b9aeb3b4e60776bccc4aeda016ab70ad991776cda2c` antes da incorporação deste lote. As 104 chaves e respectivas referências estão abaixo para manter rastreabilidade após a atualização da matriz.

| Perfil | Montagem | Caixa | Centro atingiu | Ação |
|---|---:|---:|---:|---:|
| C | 98 | 83 | 73 | 19 |
| H | 98 | 83 | 61 | 19 |
| V | 98 | 83 | 77 | 19 |
| União | 98 | 83 | 77 | 19 |
| Em todos | 98 | 83 | 61 | 19 |

C corresponde ao clássico 1440 × 900 com mouse. H e V correspondem ao tablet 1024 × 768 e 768 × 1024 com toque emulado. Todos usaram pt-BR, DPR 1, teclado automatizado e Edge 159.0.4402.78 com Node v24.21.0. A presença de uma caixa mede dimensões positivas e visibilidade CSS. O centro pode estar coberto ou fora da área disponível. Um controle desabilitado pode receber o hit geométrico. Os valores de um perfil são a união dos estados nesse perfil.

## Reprodução e evidências

Na raiz experimental, apontar `NODE_PATH` para o caminho absoluto de `artifacts/test-tools/node_modules` e `CAM_BROWSER` para o Edge instalado. Com o HTML congelado em `portable-output/Oficina-CAM.html`, executar `node tests/parity/extra-controls.cjs repeticao01`. Usar um rótulo novo para cada execução. O coletor verifica o hash do HTML e a ausência de diferenças nos fontes, build, manifestos e gerador GLB em relação à referência.

- HTML SHA-256 `39e525bd1a78416901a07609ec672aab43c4a3d38dc052c4bd66b210e4e03d49`
- Coletor SHA-256 `406d839a4c53eec551b4829b65cb1ac0d132e476c1ef85e50b5d68802cfa3290`
- Relatório local `artifacts/131/extra-controls/reference/report.json`, SHA-256 `6419d179271c3f876ad2288432e8923bb282d1b07ac23ad0585bf9e36a10508a`
- 24 contextos descartáveis em 8 roteiros por formato. Cada formato produziu 30 estados. Os 270 arquivos de evidência dos 90 estados e as 3 entradas sintéticas tiveram os hashes conferidos. Não houve IDs repetidos entre os controles registrados no mesmo estado.
- Página local offline, service workers bloqueados e downloads desabilitados. Nenhuma requisição HTTP(S) capturada pelo interceptador, erro de página, download ou diálogo de navegador inesperado. O seletor nativo de arquivos foi desabilitado no contexto descartável para observar a rota de seleção por input. Sem perfil de produção, arquivos de usuário, imagens do manual, conexão com máquina ou exportação de NC.

O ensaio exploratório mostrou que tocar o centro do controle deslizante no tablet pode deixar o foco em `mm-fit`. A prova definitiva usa Tab até observar foco em `mm-slide`, Home e seta direita para −99 e depois o botão de retorno a zero. Ela não encerra o teste de arraste físico do controle. Somente a pasta `reference` compõe a contagem.

### Roteiros, na ordem do coletor

| Roteiro | Estados por perfil | Entrada real e verificações |
|---|---:|---|
| machine | 7 | Abrir Máquina, rolar até o quarto eixo e aguardar a montagem tardia do hardware. Alternar orientação e letra de saída no formulário e restaurar os valores de exemplo. Abrir o editor com GLB sintético, escolher mesa XY e eixo da cabeça, verificar cursor −99 e 0, cancelar. Sem salvar a máquina ou declarar medições. |
| units | 2 | Abrir preferências, habilitar a pergunta de unidade no perfil temporário e escolher tetraedro STL sintético de 4 × 3 × 2. Prévia em polegadas converte para 101,6 × 76,2 × 50,8 mm. Cancelar. |
| batch | 4 | Ativar 3+1 no exemplo, abrir Faceamento → Área, observar posição única, ativar múltiplas posições, digitar 90, adicionar e conferir limpeza do campo. Observar margens laterais em Alturas. |
| rough | 2 | Abrir contínuo → desbaste com o modelo atual. Conferir montagem de passo vertical e folga em Alturas. |
| wrap | 4 | Texto CAM na gravação cilíndrica, criar prévia de desenho, continuar da definição do bloco, inverter e observar Alturas. |
| indexed | 4 | Trocar bloco retangular por cilindro e voltar, inverter, restaurar e cancelar a configuração. |
| continuous | 5 | Abrir texto CAM com altura 8 e cancelar. Acabamento com modelo atual, estratégia espiral, regiões em setor e retorno à peça inteira com editor de regiões oculto. |
| vector | 2 | SVG sem dimensão física, ajustar maior dimensão para 60 e espessura para 4. Importação permanece bloqueada antes da confirmação de tamanho. Marcar, verificar 60 × 30 mm e botão habilitado, cancelar. |

### Integração dos dados

O lote pode ser lido no mesmo formato de FERRAMENTAS do [agregador](../../../../tests/parity/coverage.mjs). Usar `runs[].mode` para escolher C/H/V, validar `status=observed`, `errors=[]`, `blocked=0`, SHA e `app`. Cada `steps[].name` identifica os arquivos `.json`, `.png`, `.aria.txt` ao lado de report.json. Conferir `hashes.json`, `hashes.png`, `hashes.aria`. Os dados de cada passo têm `observed[]` com `id`, `tag`, `type`, `box` booleano, `rect` em x/y/largura/altura, `hit`, `disabled`, `hidden`, valores e opções quando aplicáveis. Para a função frame, mapear visible para box e box para rect.

Atribuir ação por ID com `events[]` de tipo click/input/change confiável, ou `steps[].actions` de selectOption com input/change observado no mesmo ID. O arquivo sintético só comprova o seletor se o ID do input do chooser estiver presente no estado. Um comando de rolagem, um evento de foco ou um nome de botão não é evidência de acionamento do campo. Manter o lote inteiro na união, incluindo IDs já conhecidos. Os totais desta página só abrangem as 104 pendências iniciais, com os 12 extras em separado.

## Chaves de referência

Cada coluna contém os perfis com pelo menos uma observação. A pista é um exemplo da evidência mais forte, com o prefixo do primeiro perfil dessa coluna. Por exemplo, juntar `classic-`, `tablet-` ou `portrait-` ao nome do estado antes de procurar o arquivo. A anotação entre parênteses é o método, fora do nome do arquivo. Uma ação pode ocorrer em estado diferente do hit ou da primeira montagem.

| Referência | Chave da matriz | Montagem | Caixa | Hit | Ação | Pista |
|---|---|---|---|---|---|---|
| UI-9C2F12754420 | `reverse` | — | — | — | — | — |
| UI-624D3365A818 | `seek` | — | — | — | — | — |
| UI-1B5D22A21A43 | `paths` | — | — | — | — | — |
| UI-3017B32DEDB8 | `rotary-output-ddcs-ack` | — | — | — | — | — |
| UI-573DC32B583B | `rotary-output-ack` | — | — | — | — | — |
| UI-78E8E21DBCEF | `machine-a-ddcs-letter` | CHV | CHV | — | — | machine-hardware |
| UI-EAE1DE71C87D | `machine-a-orientation` | CHV | CHV | CHV | CHV | machine-axis (selectOption) |
| UI-34641B108DA6 | `machine-a-outputAxis` | CHV | CHV | CHV | CHV | machine-axis (selectOption) |
| UI-EFFC2BC9AFC0 | `machine-a-continuous` | CHV | CHV | CHV | — | machine-side |
| UI-153F0BC600C6 | `machine-a-side` | CHV | CHV | CHV | — | machine-side |
| UI-D98699299218 | `machine-a-measured` | CHV | CHV | CHV | — | machine-side |
| UI-67713BFA4766 | `machine-a-safetyMargin` | CHV | CHV | CHV | — | machine-guard |
| UI-B8F3110444C3 | `machine-a-autoAvoid` | CHV | CHV | CHV | — | machine-guard |
| UI-8EB37C7D4C02 | `rr-mode` | CHV | CHV | CHV | CHV | continuous-sector (selectOption) |
| UI-884BB0925B8F | `rr-list` | CHV | CHV | CHV | — | continuous-sector |
| UI-D4EE05B24EE9 | `rr-shape` | CHV | CHV | CHV | CHV | continuous-sector (selectOption) |
| UI-1C9545DC55E1 | `finish-strategy` | CHV | CHV | CHV | CHV | continuous-spiral (selectOption) |
| UI-5A8164A57E9B | `finish-view` | CHV | — | — | — | batch-single |
| UI-7F27B878DA77 | `finish-file` | CHV | — | — | — | batch-single |
| UI-390E1CE28FFE | `wrap-file` | CHV | — | — | — | batch-single |
| UI-905EAF3EBAA2 | `wrap-string` | CHV | CHV | CHV | CHV | wrap-stock (evento) |
| UI-0210F51F8AD2 | `wrap-on` | CHV | CHV | CHV | — | wrap-fields |
| UI-3BF24A97F72E | `wrap-reverse` | CHV | CHV | CHV | CHV | wrap-reverse (evento) |
| UI-5AA858FD59DF | `wrap-show` | CHV | — | — | — | batch-single |
| UI-8C515CB238D1 | `wrap-view` | CHV | — | — | — | batch-single |
| UI-44ABF51DD26C | `rotary-shape` | CHV | CHV | CHV | CHV | indexed-cylinder (selectOption) |
| UI-D1E8B3E2545E | `rotary-reverse` | CHV | CHV | CHV | CHV | indexed-reverse (evento) |
| UI-8DA1A3D6E68D | `rotary-multiple` | CHV | CHV | CHV | CHV | batch-extra (evento) |
| UI-2BAE7209DCAD | `rotary-group` | CHV | — | — | — | batch-single |
| UI-5F008D4D4DCA | `svg-length` | CHV | CHV | CHV | CHV | vector-dimensions (evento) |
| UI-68898CC5BB93 | `svg-confirm` | CHV | CHV | CHV | CHV | vector-dimensions (evento) |
| UI-B2EBD3DAB387 | `svg-thickness` | CHV | CHV | CHV | CHV | vector-dimensions (evento) |
| UI-45799A227134 | `mm-axis` | CHV | CHV | CHV | CHV | machine-travel (selectOption) |
| UI-F2EF3D98061F | `mm-slide` | CHV | CHV | CHV | CHV | machine-travel (evento) |
| UI-A5155E268496 | `mm-y` | CHV | CHV | CHV | CHV | machine-travel (selectOption) |
| UI-261C5386881D | `Rolamento` | — | — | — | — | — |
| UI-98ACB84B1FB7 | `stl-source-unit` | CHV | CHV | CHV | CHV | units-inches (selectOption) |
| AUD-MAP-B10F8E9AA67D | `machine-a-ddcs-stopMs` | CHV | CHV | — | — | machine-hardware |
| AUD-MAP-B10F8E9AA67D | `machine-a-ddcs-settleMs` | CHV | CHV | — | — | machine-hardware |
| AUD-MAP-B7183DA46E78 | `machine-a-maxFeed` | CHV | CHV | CHV | — | machine-side |
| AUD-MAP-B7183DA46E78 | `machine-a-acceleration` | CHV | CHV | CHV | — | machine-side |
| AUD-MAP-B7183DA46E78 | `machine-a-minAngle` | CHV | CHV | CHV | — | machine-side |
| AUD-MAP-B7183DA46E78 | `machine-a-maxAngle` | CHV | CHV | CHV | — | machine-side |
| AUD-MAP-B7183DA46E78 | `machine-a-chuck-diameter` | CHV | CHV | CV | — | machine-side |
| AUD-MAP-B7183DA46E78 | `machine-a-chuck-length` | CHV | CHV | CV | — | machine-side |
| AUD-MAP-B7183DA46E78 | `machine-a-jaws-count` | CHV | CHV | V | — | machine-side |
| AUD-MAP-B7183DA46E78 | `machine-a-jaws-gripDiameter` | CHV | — | — | — | machine-hardware |
| AUD-MAP-B7183DA46E78 | `machine-a-jaws-depth` | CHV | CHV | V | — | machine-side |
| AUD-MAP-B7183DA46E78 | `machine-a-jaws-phase` | CHV | CHV | — | — | machine-hardware |
| AUD-MAP-B7183DA46E78 | `machine-a-jaws-width` | CHV | CHV | — | — | machine-hardware |
| AUD-MAP-B7183DA46E78 | `machine-a-jaws-height` | CHV | CHV | — | — | machine-hardware |
| AUD-MAP-B7183DA46E78 | `machine-a-tailstock-diameter` | CHV | CHV | CHV | — | machine-guard |
| AUD-MAP-B7183DA46E78 | `machine-a-tailstock-length` | CHV | CHV | CHV | — | machine-guard |
| AUD-MAP-B7183DA46E78 | `machine-a-tailstock-tipDiameter` | CHV | CHV | CHV | — | machine-guard |
| AUD-MAP-B7183DA46E78 | `machine-a-tailstock-tipLength` | CHV | CHV | CHV | — | machine-guard |
| AUD-MAP-68E62E74F3F1 | `machine-a-chuck` | CHV | CHV | CHV | — | machine-side |
| AUD-MAP-68E62E74F3F1 | `machine-a-jaws` | CHV | CHV | CV | — | machine-side |
| AUD-MAP-68E62E74F3F1 | `machine-a-tailstock` | CHV | CHV | CV | — | machine-guard |
| AUD-MAP-B5CEB2F4B6D8 | `rr-x0` | CHV | CHV | CHV | — | continuous-sector |
| AUD-MAP-B5CEB2F4B6D8 | `rr-x1` | CHV | CHV | CHV | — | continuous-sector |
| AUD-MAP-B5CEB2F4B6D8 | `rr-a0` | CHV | CHV | CV | — | continuous-sector |
| AUD-MAP-B5CEB2F4B6D8 | `rr-span` | CHV | CHV | CV | — | continuous-sector |
| AUD-MAP-9DEA2C66AFA5 | `finish-step` | CHV | CHV | CHV | — | rough-strategy |
| AUD-MAP-9DEA2C66AFA5 | `finish-scallop` | CHV | CHV | CHV | — | continuous-spiral |
| AUD-MAP-9DEA2C66AFA5 | `finish-tolerance` | CHV | CHV | CHV | — | rough-strategy |
| AUD-MAP-9DEA2C66AFA5 | `finish-depth` | CHV | — | — | — | batch-single |
| AUD-MAP-9DEA2C66AFA5 | `finish-stepDown` | CHV | CHV | CHV | — | rough-strategy |
| AUD-MAP-9DEA2C66AFA5 | `finish-allowance` | CHV | CHV | CHV | — | rough-strategy |
| AUD-MAP-9DEA2C66AFA5 | `finish-restLimit` | CHV | — | — | — | batch-single |
| AUD-MAP-9DEA2C66AFA5 | `finish-diameter` | CHV | CHV | CV | — | continuous-whole |
| AUD-MAP-9DEA2C66AFA5 | `finish-length` | CHV | CHV | CV | — | continuous-whole |
| AUD-MAP-9DEA2C66AFA5 | `finish-offsetX` | CHV | CHV | CV | — | continuous-whole |
| AUD-MAP-9DEA2C66AFA5 | `finish-angle` | CHV | CHV | CV | — | continuous-whole |
| AUD-MAP-9DEA2C66AFA5 | `finish-offsetY` | CHV | CHV | CV | — | continuous-whole |
| AUD-MAP-9DEA2C66AFA5 | `finish-offsetZ` | CHV | CHV | CV | — | continuous-whole |
| AUD-MAP-9DEA2C66AFA5 | `finish-clearance` | CHV | CHV | CHV | — | rough-heights |
| AUD-MAP-781F04CA2526 | `finish-useRest` | CHV | — | — | — | batch-single |
| AUD-MAP-781F04CA2526 | `finish-prepasses` | CHV | — | — | — | batch-single |
| AUD-MAP-781F04CA2526 | `finish-preview` | CHV | — | — | — | batch-single |
| AUD-MAP-781F04CA2526 | `finish-lines` | CHV | — | — | — | batch-single |
| AUD-MAP-781F04CA2526 | `finish-reverse` | CHV | CHV | V | — | continuous-whole |
| AUD-MAP-781F04CA2526 | `finish-prepared` | CHV | CHV | V | — | continuous-spiral |
| AUD-MAP-FD00E61A3DED | `finish-stock-diameter` | CHV | CHV | CHV | — | wrap-stock |
| AUD-MAP-FD00E61A3DED | `finish-stock-length` | CHV | CHV | CHV | — | wrap-stock |
| AUD-MAP-54EC1055D949 | `wrap-height` | CHV | CHV | CHV | CHV | continuous-trace (evento) |
| AUD-MAP-54EC1055D949 | `wrap-diameter` | CHV | CHV | CHV | — | wrap-fields |
| AUD-MAP-54EC1055D949 | `wrap-length` | CHV | CHV | CHV | — | wrap-fields |
| AUD-MAP-54EC1055D949 | `wrap-offsetX` | CHV | CHV | CHV | — | wrap-fields |
| AUD-MAP-54EC1055D949 | `wrap-angle` | CHV | CHV | CHV | — | wrap-fields |
| AUD-MAP-54EC1055D949 | `wrap-clearance` | CHV | CHV | CHV | — | wrap-heights |
| AUD-MAP-9D048AE5DCAF | `rotary-length` | CHV | CHV | CHV | — | indexed-box |
| AUD-MAP-9D048AE5DCAF | `rotary-width` | CHV | CHV | CHV | — | indexed-box |
| AUD-MAP-9D048AE5DCAF | `rotary-height` | CHV | CHV | CHV | — | indexed-box |
| AUD-MAP-9D048AE5DCAF | `rotary-offsetY` | CHV | CHV | CHV | — | indexed-box |
| AUD-MAP-9D048AE5DCAF | `rotary-offsetZ` | CHV | CHV | CHV | — | indexed-box |
| AUD-MAP-9D048AE5DCAF | `rotary-fixtureRadius` | CHV | CHV | CHV | — | indexed-box |
| AUD-MAP-9D048AE5DCAF | `rotary-clearance` | CHV | CHV | CHV | — | indexed-box |
| AUD-MAP-9D048AE5DCAF | `rotary-degreesPerMinute` | CHV | CHV | CHV | — | indexed-box |
| AUD-MAP-9D048AE5DCAF | `rotary-angle` | CHV | CHV | CHV | — | batch-single |
| AUD-MAP-9D048AE5DCAF | `rotary-extra-angle` | CHV | CHV | CHV | CHV | batch-extra (evento) |
| AUD-MAP-9D048AE5DCAF | `rotary-side-left` | CHV | CHV | CHV | — | batch-heights |
| AUD-MAP-9D048AE5DCAF | `rotary-side-right` | CHV | CHV | CHV | — | batch-heights |
| AUD-MAP-9D048AE5DCAF | `rotary-count` | CHV | — | — | — | batch-single |
| AUD-MAP-9D048AE5DCAF | `rotary-pitch` | CHV | — | — | — | batch-single |

## Campos encontrados fora do conjunto inicial

As 12 coordenadas vêm de [machine-editor.js L85–95](../../../../src/machines/machine-editor.js#L85). Permanecem sem hit e sem ação nesta prova. Reconciliar com os moldes e não somar o pai aos filhos.

| Origem | ID | Montagem | Caixa | Hit | Ação | Pista |
|---|---|---|---|---|---|---|
| extra | `mm-low-X` | CHV | CHV | — | — | machine-gantry |
| extra | `mm-low-Y` | CHV | CHV | — | — | machine-gantry |
| extra | `mm-low-Z` | CHV | CHV | — | — | machine-gantry |
| extra | `mm-high-X` | CHV | CHV | — | — | machine-gantry |
| extra | `mm-high-Y` | CHV | CHV | — | — | machine-gantry |
| extra | `mm-high-Z` | CHV | CHV | — | — | machine-gantry |
| extra | `mm-pivot-X` | CHV | CHV | — | — | machine-gantry |
| extra | `mm-pivot-Y` | CHV | CHV | — | — | machine-gantry |
| extra | `mm-pivot-Z` | CHV | CHV | — | — | machine-gantry |
| extra | `mm-zero-X` | CHV | CHV | — | — | machine-gantry |
| extra | `mm-zero-Y` | CHV | CHV | — | — | machine-gantry |
| extra | `mm-zero-Z` | CHV | CHV | — | — | machine-gantry |

## Pendências

- `reverse`, `seek` e `paths` são atributos **name** em [rotary-external-nc-view.js L101–107](../../../../src/cam/rotary/rotary-external-nc-view.js#L101). `Rolamento` é o **aria-label** de `select[data-f="bearing"]` em [form-assembly.js L20](../../../../src/ui/form-assembly.js#L20). Não são IDs literais nessas declarações. Preservar as quatro linhas até verificação dinâmica por seletor contextual nas rotas corretas.
- `rotary-output-ddcs-ack` e `rotary-output-ack` são condicionais a DDCS e aviso no [diálogo de saída](../../../../src/cam/rotary/rotary-guards.js#L157). Nenhum aceite foi marcado. Exigem prova separada de abertura e cancelamento sem liberar saída.
- Ainda há 15 IDs montados sem caixa entre os 104, incluindo entradas de arquivo ocultas, controles condicionados a cálculo, operações anteriores ou geometria medida. Os demais sem hit ou sem ação permanecem abertos nas respectivas colunas. Não houve teste físico, teclado virtual, caneta, PWA instalada, WebView de produção ou comparação de pixels com Rust.
