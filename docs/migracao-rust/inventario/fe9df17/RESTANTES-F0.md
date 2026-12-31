# F0 · Triagem dos 43 campos restantes

[Coletor](../../../../tests/parity/fields-tail.cjs) · [Índice acumulado](COBERTURA-F0.csv) · [Referência](https://github.com/gitalexcampos/oficina-cam/tree/fe9df17bdc9875d3366f924650b79fb10d4da0c5)

A amostra contém todos os 43 IDs do portátil em `montado sem caixa` na matriz anterior ao lote, SHA-256 `26854c8c7f23104845a50eaf35e59ea3cd5913b2c04c80de48982b0bd73efd3b`. **13 ganharam caixa e centro nos três perfis.** Os 30 restantes incluem um seletor de arquivo com ocultação documentada e 29 condições ainda abertas. O lote não demonstrou ação direta em nenhum dos 43 campos.

| Perfil | Montados neste lote | Caixa | Centro | Ação direta |
|---|---:|---:|---:|---:|
| C · clássico 1440 × 900 | 31 | 13 | 13 | 0 |
| H · tablet 1024 × 768 | 31 | 13 | 13 | 0 |
| V · tablet 768 × 1024 | 31 | 13 | 13 | 0 |

## O que foi verificado

- Foram 27 contextos descartáveis, nove cenários por perfil e 36 estados do portátil no Edge 159.0.4402.78, pt-BR, DPR 1, com mouse no clássico e toque emulado nos tablets. Não houve solicitações HTTP(S) interceptadas, erros de página, downloads ou diálogos inesperados. O comando de cálculo, a simulação e as saídas de máquina ficaram fora da execução.
- No painel de pós-processamento com programa vazio, observar Mach3 e selecionar Estlcam e Masso mantendo unidade do projeto em mm. Conferir opções desligadas e caixas de risco desmarcadas. Nenhum comando de código, exportação ou gravação. A ação nos menus e no seletor de pós não é atribuída aos campos dependentes.
- O DXF de teste da referência [Letra-O](../../../../tests/fixtures/vcarve/Letra-O.dxf) foi importado pela interface em mm com unidade travada e espessura 3 mm, sem alterações. O roteiro abriu desbaste, traçado e chanfro em perfis independentes. O caminho de silhueta usou o exemplo incorporado, sem escolher aresta ou lado. A prévia de seleção é a que a interface exibe ao trocar a área.
- O painel Modelo, a abertura e cancelamento da imagem sintética, a inspeção da máquina de exemplo e a troca temporária para bloco fixo após importar um tetraedro verificam condições adicionais de ocultação. Na importação, o contexto usa a alternativa portátil de seletor de arquivo sem a API `showOpenFilePicker`, como em [imports.cjs](../../../../tests/parity/imports.cjs#L80). Nada foi salvo em perfil existente.
- As caixas têm dimensão positiva e visibilidade CSS. O centro exige que `elementFromPoint` alcance o campo ou seu descendente. Um centro atingível não demonstra ação, paridade, operação física, validação de parâmetros ou segurança de usinagem.

## Matriz de triagem

As três posições da coluna M / Cx / Ct representam montagem, caixa e centro. As letras C, H e V são perfis. Um travessão indica que este lote não obteve aquela evidência. Não apaga registros de lotes anteriores. A pista identifica um estado observável. Em casos condicionais ela mostra o motivo local de ocultação e não a exibição do campo.

- **V (13)** exibição comprovada. **H (1)** ocultação intencional da entrada de arquivo da interface antiga.
- **D (2)** integração de desktop. **C (9)** depende de projeto, modelo ou modo específico. **R (12)** depende de histórico, prévia, operações ou simulação. **A (6)** exige procedimento separado de avaliação de risco.
- Na coluna de risco, B, M e A indicam risco baixo, médio e alto de avançar para o comportamento funcional. São prioridades de revisão desta auditoria. Não identificam defeitos do produto.

| Referência | ID | Classe | M / Cx / Ct | Condição e estado | Risco e próxima prova | Fonte congelada | Pista |
|---|---|---|---|---|---|---|---|
| UI-E3D4C8D7CF62 | `asm-new-auto` | D | CHV / — / — | Navegador de corpos SolidCraft aberto. Sem botão CAD no portátil. | M · Desktop integrado. Não vincular dados reais. | [assembly-ui.js L27, 260, 277](../../../../src/assembly/assembly-ui.js#L27) | assembly-fixed |
| UI-DC9446325B30 | `asm-auto` | D | CHV / — / — | Peça com vínculo CAD já existente e integração desktop. | M · Desktop e vínculo sintético controlado. | [assembly-ui.js L38, 128](../../../../src/assembly/assembly-ui.js#L38) | assembly-fixed |
| UI-5A8164A57E9B | `finish-view` | R | — / — / — | Controle angular apenas com prévia de superfície disponível e ligada. | M · Prévia contínua validada em outra prova. | [rotary-surface-ui.js L152, 278, 332](../../../../src/cam/rotary/rotary-surface-ui.js#L152) | — |
| UI-5AA858FD59DF | `wrap-show` | R | — / — / — | Traçado envolvido com prévia criada de uma sequência verificada. | M · Desenho em cilindro e percurso qualificado. | [rotary-trace.js L167, 208, 258](../../../../src/cam/rotary/rotary-trace.js#L167) | — |
| UI-8C515CB238D1 | `wrap-view` | R | — / — / — | Vista de traçado com prévia existente e exibição ativada. | M · Mesmo percurso, verificar o ângulo sem gerar saída. | [rotary-trace.js L214, 261](../../../../src/cam/rotary/rotary-trace.js#L214) | — |
| UI-2BAE7209DCAD | `rotary-group` | R | — / — / — | Simulação indexada ou contínua. Menos de duas opções desabilita a troca. | A · Cenário rotativo isolado com grupos verificados. | [rotary.js L127, 602, 614](../../../../src/cam/rotary/rotary.js#L127) · [rotary-trace.js L386, 389](../../../../src/cam/rotary/rotary-trace.js#L386) | — |
| UI-887A27D20B65 | `relief-samples` | C | CHV / — / — | Ao criar relevo o editor esconde o corpo original. As amostras ficam nele. | B · Verificar edição ou atualização de relevo anterior compatível. | [heightmap-ui.js L17, 35, 113](../../../../src/images/heightmap-ui.js#L17) · [relief-editor.js L93, 256](../../../../src/images/relief-editor.js#L93) | image-relief |
| UI-A29AF5853B1D | `file` | H | CHV / — / — | O rótulo de upload é ocultado explicitamente. Importar cria outro seletor temporário. | B · Portátil. Não atribuir o seletor sem ID a este elemento. | [workspace.js L104, 106, 111](../../../../src/ui/workspace.js#L104) · [app.js L5034](../../../../src/app/app.js#L5034) · [style.css L4](../../../../src/ui/style.css#L4) | model-source |
| UI-BE4E13817AB5 | `optimizeAdaptiveLinks` | C | CHV / — / — | Operação adaptive2d legada sem adaptive2dStrategy. O projeto novo não satisfaz a condição. | M · Projeto legado controlado aberto sem conversão. | [app.js L548, 1370](../../../../src/app/app.js#L548) · [adaptive-finish-ui.js L17](../../../../src/ui/adaptive-finish-ui.js#L17) | pocket-depth |
| UI-7F6F3351D9D9 | `contourDepthMode` | V | CHV / CHV / CHV | Desbaste 2D no DXF. Modo observado fixed. | M · Testar os demais modos e persistência. | [app.js L1628, 1631](../../../../src/app/app.js#L1628) | pocket-depth |
| UI-DD6126978D72 | `contourDepth` | V | CHV / CHV / CHV | Desbaste no DXF em profundidade fixa. Valor inicial 1 mm. | A · Limites e validação de profundidade à parte. | [app.js L1632, 371](../../../../src/app/app.js#L1632) | pocket-depth |
| UI-0FD3D691442E | `trace-segments` | V | CHV / CHV / CHV | Traçado em DXF com segmentos desmarcados. Chanfro oculta este campo. | M · Alternância e seleção de arestas pendentes. | [app.js L1653, 1920](../../../../src/app/app.js#L1653) | trace-segments |
| UI-3DD3B318CA90 | `chamferLineSide` | V | CHV / CHV / CHV | Chanfro em DXF com lado automático desabilitado. Esquerda selecionada. | M · Alternância e geometria pendentes. | [chamfer-ui.js L53, 56](../../../../src/ui/chamfer-ui.js#L53) | bevel-side |
| UI-24F66B4736A5 | `chamfer-edge` | V | CHV / CHV / CHV | Revisão do chanfro por silhueta. Uma seleção disponível. | M · Testar múltiplas arestas separadamente. | [chamfer-selection.js L85, 150, 247](../../../../src/ui/chamfer-selection.js#L85) | silhouette-review |
| UI-A17808F8BEF4 | `chamfer-side` | V | CHV / CHV / CHV | A mesma seleção expõe três opções de lado. | M · Sem inverter nem substituir o lado. | [chamfer-selection.js L85, 151, 209](../../../../src/ui/chamfer-selection.js#L85) | silhouette-review |
| UI-7D2980227142 | `sim-region` | R | CHV / — / — | Exige simulação ativa e modelo com peças de montagem. | M · Outra prova com resultado validado. A montagem sozinha não basta. | [assembly-simulation.js L20, 22](../../../../src/assembly/assembly-simulation.js#L20) | — |
| UI-633D39D03869 | `estlcam-inch-confirm` | A | CHV / — / — | Estlcam com saída em polegadas disponível e selecionada. O lote mantém mm. | A · Não alternar unidade ou confirmar precisão. | [unit-controls.js L51, 55, 57](../../../../src/ui/unit-controls.js#L51) | posts-estlcam |
| UI-25404167DCC0 | `post-retract-measure` | A | CHV / — / — | Método G53 ou G28 e posição Z de referência finita correspondente. | A · Sem inventar medidas ou mudar retorno. | [retract-ui.js L82, 86, 87](../../../../src/postprocessors/retract-ui.js#L82) | posts-mach3 |
| UI-3122DB0C5D2F | `post-retract-zero` | A | CHV / — / — | Medição disponível e marcada. O lote mantém a medição desmarcada. | A · Não preencher zero físico. | [retract-ui.js L88, 89, 113](../../../../src/postprocessors/retract-ui.js#L88) | posts-mach3 |
| UI-87BD9A16397D | `post-retract-confirmed` | A | CHV / — / — | Método avançado em pós sem CPS. Método observado clearanceHeight. | A · Não confirmar retração. | [retract-ui.js L82, 84, 114](../../../../src/postprocessors/retract-ui.js#L82) | posts-mach3 |
| UI-AE3703B9B8C5 | `post-estlcam-change` | V | CHV / CHV / CHV | Estlcam, troca inativa, valor off. | A · Sem ativar mudança de ferramenta. | [post-processor-ui.js L87, 91, 96](../../../../src/postprocessors/post-processor-ui.js#L87) | posts-estlcam |
| UI-F05A3632584F | `post-estlcam-output` | V | CHV / CHV / CHV | Estlcam, saídas auxiliares off. | A · Nenhuma saída comandada. | [post-processor-ui.js L89, 91, 96](../../../../src/postprocessors/post-processor-ui.js#L89) | posts-estlcam |
| UI-BADC63B37877 | `post-estlcam-rpm` | V | CHV / CHV / CHV | Estlcam, pausa de ajuste desmarcada. | A · Sem habilitar pausa. | [post-processor-ui.js L102, 103](../../../../src/postprocessors/post-processor-ui.js#L102) | posts-estlcam |
| UI-8E5D1BC36882 | `post-separate-tools` | V | CHV / CHV / CHV | Mach3 ou Mach4 no ambiente XYZ. Mach3 observado desmarcado. | A · Não gerar nem separar arquivos. | [tool-files.js L99, 102](../../../../src/postprocessors/tool-files.js#L99) · [app.js L3893](../../../../src/app/app.js#L3893) | posts-mach3 |
| UI-DD10E142E6AD | `post-controller-tools` | V | CHV / CHV / CHV | Pós com controllerTools. Masso observado desmarcado. | A · Não delegar troca ao controlador. | [post-processor-ui.js L128, 130, 140](../../../../src/postprocessors/post-processor-ui.js#L128) | posts-masso |
| UI-BFD7EDE2A038 | `post-coolant` | V | CHV / CHV / CHV | Pós com suporte a refrigerante. Masso observado off. | A · Nenhum acionamento. | [post-processor-ui.js L119, 122](../../../../src/postprocessors/post-processor-ui.js#L119) | posts-masso |
| UI-127602714229 | `post-masso-cycles` | V | CHV / CHV / CHV | Masso. Ciclos desmarcados. | A · Não habilitar ciclos. | [post-processor-ui.js L113, 115](../../../../src/postprocessors/post-processor-ui.js#L113) | posts-masso |
| UI-00A0D62685F9 | `step-drill-tip` | A | CHV / — / — | Revisão de alturas com furos STEP de profundidade identificável em operação compatível. | A · Seleção STEP qualificada e revisão separada. Não confirmar. | [app.js L2181, 2184, 2199, 2217](../../../../src/app/app.js#L2181) | — |
| AUD-MAP-B7183DA46E78 | `machine-a-jaws-gripDiameter` | A | CHV / — / — | Exige castanhas e mandril, sem diâmetro automático. No exemplo a medição fica desmarcada e o diâmetro desabilitado. | A · Não declarar medição real. | [rotary-machine.js L172, 173, 179](../../../../src/cam/rotary/rotary-machine.js#L172) | machine-sample |
| AUD-MAP-9DEA2C66AFA5 | `finish-depth` | C | — / — / — | Acabamento em relevo rotativo com fonte de imagem compatível. | M · Rota de relevo contínuo. Não carregar nem aceitar preparação rotativa. | [rotary-surface-ui.js L169, 178, 256](../../../../src/cam/rotary/rotary-surface-ui.js#L169) | — |
| AUD-MAP-9DEA2C66AFA5 | `finish-restLimit` | R | — / — / — | Acabamento com uso de material restante ativo. | M · Outra prova com desbaste anterior controlado. | [rotary-surface-ui.js L263, 268](../../../../src/cam/rotary/rotary-surface-ui.js#L263) | — |
| AUD-MAP-781F04CA2526 | `finish-useRest` | R | — / — / — | Fora de relevo, com desbaste anterior ou uso de restante já ativo. | M · Verificar também o bloqueio quando imposto pelo histórico. | [rotary-surface-ui.js L263, 266, 267](../../../../src/cam/rotary/rotary-surface-ui.js#L263) | — |
| AUD-MAP-781F04CA2526 | `finish-prepasses` | R | — / — / — | Somente em acabamento com uso de restante ativo. | M · Sequência anterior de desbaste qualificada. | [rotary-surface-ui.js L264, 269](../../../../src/cam/rotary/rotary-surface-ui.js#L264) | — |
| AUD-MAP-781F04CA2526 | `finish-preview` | R | — / — / — | Grupo de prévia exposto apenas com prévia disponível. | M · Outra prova de superfície rotativa. | [rotary-surface-ui.js L152, 278](../../../../src/cam/rotary/rotary-surface-ui.js#L152) · [rotary-trace.js L261](../../../../src/cam/rotary/rotary-trace.js#L261) | — |
| AUD-MAP-781F04CA2526 | `finish-lines` | R | — / — / — | Prévia ligada. Reflete showpath também pelo outro comando. | M · Verificar a sincronização após cálculo qualificado. | [rotary-surface-ui.js L278, 322, 332](../../../../src/cam/rotary/rotary-surface-ui.js#L278) | — |
| AUD-MAP-9D048AE5DCAF | `rotary-count` | R | — / — / — | Sessão indexada com operação na árvore e detalhes de repetição abertos. | A · Só observar. Não criar posições nem replicar cortes. | [rotary.js L132, 510, 631](../../../../src/cam/rotary/rotary.js#L132) | — |
| AUD-MAP-9D048AE5DCAF | `rotary-pitch` | R | — / — / — | Mesmo grupo de repetição com incremento angular. | A · Não aplicar incremento ou iniciar sequência. | [rotary.js L132, 509, 631](../../../../src/cam/rotary/rotary.js#L132) | — |
| AUD-MAP-508AF78C7C7A | `table-left` | C | CHV / — / — | Modelo GLB local mapeado, mesa válida e seção aberta. Verificar distância esquerda. | A · Necessita montagem local de referência. Não gravar calibração. | [table-ui.js L21, 113, 207, 229](../../../../src/simulation/table-ui.js#L21) | assembly-stock |
| AUD-MAP-508AF78C7C7A | `table-right` | C | CHV / — / — | Modelo GLB local mapeado, mesa válida e seção aberta. Verificar distância direita. | A · Necessita montagem local de referência. Não gravar calibração. | [table-ui.js L21, 113, 207, 229](../../../../src/simulation/table-ui.js#L21) | assembly-stock |
| AUD-MAP-508AF78C7C7A | `table-front` | C | CHV / — / — | Modelo GLB local mapeado, mesa válida e seção aberta. Verificar distância frontal. | A · Necessita montagem local de referência. Não gravar calibração. | [table-ui.js L21, 113, 207, 229](../../../../src/simulation/table-ui.js#L21) | assembly-stock |
| AUD-MAP-508AF78C7C7A | `table-back` | C | CHV / — / — | Modelo GLB local mapeado, mesa válida e seção aberta. Verificar distância traseira. | A · Necessita montagem local de referência. Não gravar calibração. | [table-ui.js L21, 113, 207, 229](../../../../src/simulation/table-ui.js#L21) | assembly-stock |
| AUD-MAP-508AF78C7C7A | `table-board` | C | CHV / — / — | Modelo GLB local mapeado, mesa válida e seção aberta. Verificar espessura da base de sacrifício. | A · Necessita montagem local de referência. Não gravar calibração. | [table-ui.js L21, 113, 207, 229](../../../../src/simulation/table-ui.js#L21) | assembly-stock |
| AUD-MAP-508AF78C7C7A | `table-support` | C | CHV / — / — | Modelo GLB local mapeado, mesa válida e seção aberta. Verificar altura do suporte. | A · Necessita montagem local de referência. Não gravar calibração. | [table-ui.js L21, 113, 207, 229](../../../../src/simulation/table-ui.js#L21) | assembly-stock |

## Critério de reconciliação

Somente `file` recebe aqui justificativa de ocultação intencional na interface atual. Em cada `model-source` o próprio ancestral `label.upload` tem `hidden=true` e `display=none`. A criação do painel e a regra CSS sustentam a observação. A importação usa outro input sem ID. Nenhum clique ou arquivo foi atribuído ao antigo elemento. A ausência de caixa em outros casos não basta para fechá-los. Por exemplo, o painel da mesa ficou oculto sem modelo local mapeado e o navegador de vínculos não foi aberto no portátil. Ambos podem ser exibidos quando as condições forem atendidas.

A próxima verificação deve separar projetos legados e modelos locais de provas que exijam medições, confirmação STEP ou dados de simulação. Não usar máquina real, conexão CAD externa ou aceite automático para preencher a matriz. Testes em hardware, teclado virtual, caneta, WebViews e comparação com Rust seguem pendentes.

## Evidências locais e reprodução

O relatório `artifacts/131/fields-tail/reference/report.json` discrimina ações, nomes de arquivos e hashes. Antepor `classic-`, `tablet-` ou `portrait-` à pista e acrescentar `.json`, `.png` ou `.aria.txt`. O JSON inclui o caminho dos ancestrais DOM dos alvos, visibilidade, limites declarados, opções, foco e eventos. Conferidos os hashes dos 108 anexos de estado, dos três arquivos de entrada e do coletor, as dimensões das imagens, a unicidade dos IDs e a ausência de ações nos 43 controles.

| Peça | SHA-256 |
|---|---|
| Portátil | `39e525bd1a78416901a07609ec672aab43c4a3d38dc052c4bd66b210e4e03d49` |
| Coletor | `97cd6cc26465a96a775173cfdae625b1a43c53d650421fd6d8b604b102e1684d` |
| Relatório | `2ddfab84b1c921c142a6b097ee9ebfc5123dc9f886d17e9f97532d8dbf574d95` |
| tetra.stl | `c0435457ddd9746a3df9109a781f6097667f48a8b9bc33d7ef8cd0942ea3a0b2` |
| bars.png | `9304d97b3d2d67fa9babd86196b606796542afe7fad204961be631338d02fb52` |
| Letra-O.dxf | `1b5bd9ed265530465d870cc89f53ab5650be77e061bac03595f5eafc32c013b1` |

O coletor requer o portátil congelado em `portable-output/Oficina-CAM.html`, Playwright Core em NODE_PATH e Edge em CAM_BROWSER. A execução `node tests/parity/fields-tail.cjs` exige diretório de referência inédito. Para verificar sem gravar anexos, por exemplo, usar `node tests/parity/fields-tail.cjs --probe portrait silhouette`.
