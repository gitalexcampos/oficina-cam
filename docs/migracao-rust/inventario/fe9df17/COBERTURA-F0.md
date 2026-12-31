# F0 · Cobertura acumulada de campos por ID

[Matriz CSV](COBERTURA-F0.csv) · [Mapa original](DOM-F0.md) · [Coletor local](../../../../tests/parity/coverage.mjs)

Referência fe9df17bdc9875d3366f924650b79fb10d4da0c5. Portátil SHA-256 39e525bd1a78416901a07609ec672aab43c4a3d38dc052c4bd66b210e4e03d49. Web de plugins separada. Nenhuma execução nova de navegador. Esta auditoria mede evidência observável dos controles input, select e textarea com ID. Não fecha F0 nem concede paridade nativa.

## Resultado sem dupla contagem

O mapa tinha 669 linhas, com 471 declarações, 178 filhos de moldes e 20 ocorrências adicionais. A expansão produz 604 IDs concretos únicos. Há 35 linhas sem ID pesquisável, incluindo três falsas marcações HTML já triadas. Além do mapa, quatro IDs observados foram acrescentados ao CSV, um do portátil e três da Web. Os 673 registros preservam a ordem original e os quatro extras ficam no fim. Não somar pais e filhos.

| Universo | IDs | Montados | Caixa | Hit | Acionados | Indiretos | Ocultos deliberados |
|---|---:|---:|---:|---:|---:|---:|---:|
| Portátil | 605 | 501 | 207 | 62 | 22 | 1 | 17 |
| Dentre os 437 montados na origem | 437 | 437 | 172 | 35 | 15 | 1 | 17 |
| Web de plugins | 3 | 3 | 1 | 1 | 1 | 2 | 2 |
| Portátil C | 605 | 501 | 207 | 60 | 22 | 1 | 17 |
| Portátil H | 605 | 501 | 205 | 51 | 22 | 1 | 17 |
| Portátil V | 605 | 501 | 205 | 62 | 22 | 1 | 17 |

O portátil acrescentou 64 montagens e 57 caixas frente aos 489 estados originais. Dessas caixas, 22 pertencem aos 437 IDs que já estavam montados e 35 pertencem a novas montagens. A união tem 172 caixas dentre os 437 iniciais. Há 231 IDs portáteis vistos em mais de um lote. Foram detectadas 0 colisões de ID no mesmo estado entre os campos identificáveis capturados. Uma colisão exclui a ocorrência da qualificação. Repetições entre estados não criam novo ID.

C identifica o perfil clássico, H o perfil tablet horizontal e V o vertical. São famílias de execução, não uma inferência de layout pelo nome do campo. No lote de fronteiras C e H incluem redimensionamentos. Os JSON de cada captura conservam o tamanho correspondente. Os testes de toque são emulados. Nos três perfis em comum houve 205 IDs com caixa, 51 com hit e 22 acionados. As ações e os hits podem ocorrer em estados diferentes.

## Lotes e contribuição incremental

Cada coluna de contribuição indica IDs ainda não observados naquela dimensão nos lotes anteriores desta tabela. A Web tem escopo próprio. Uma caixa não prova hit e uma ação por seletor pode não ter caixa. Os indicadores não são classes mutuamente exclusivas.

| Lote | Estados | Montados | Caixa | Hit | Ação | Novos M / C / H / A |
|---|---:|---:|---:|---:|---:|---|
| DOM | 489 | 437 | 150 | 0 | 2 | 437 / 150 / 0 / 2 |
| STARTUP | 48 | 5 | 3 | 0 | 4 | 2 / 3 / 0 / 4 |
| IMPORTS | 57 | 272 | 58 | 45 | 5 | 62 / 37 / 45 / 5 |
| VALIDADE | 96 | 1 | 1 | 1 | 1 | 0 / 0 / 0 / 0 |
| COMANDO | 15 | 1 | 0 | 0 | 1 | 0 / 0 / 0 / 0 |
| FERRAMENTAS | 87 | 18 | 17 | 17 | 11 | 0 / 17 / 17 / 11 |
| PLUGINS | 30 | 3 | 1 | 1 | 1 | 3 / 1 / 1 / 1 |

- [DOM](CAPTURAS-F0.md) recompõe todos os totais de montagem e caixa de cada linha do original. Os 489 estados incluem repetições e fronteiras. Não há teste de centro nesse lote. A seleção de roughing2dStrategy foi ancorada no valor observado, o clique no diâmetro no foco e o seletor de projeto ficou como indireto.
- [STARTUP](STARTUP-F0.md) documenta o seletor OBJ, as unidades, a importação GLB e a busca na máquina. Campos sem teste de centro permanecem sem hit mesmo quando foram operados.
- [IMPORTS](IMPORTS-F0.md) usa os controles identificados de diálogos e painéis DXF e foto. Ações foram creditadas quando a seleção ou o preenchimento nominal do roteiro tem valor correspondente na captura. A edição de photo-angle seguida de cancelamento não tem captura do valor 27. O seletor de arquivo do modelo não registra o ID do chooser nesse lote.
- [VALIDADE](VALIDADE-F0.md) contribui com eventos e centro do diâmetro. Valores laterais, colagem simulada e foco isolado não comprovam ação nos outros campos.
- [COMANDO](COMANDO-F0.md) inclui 15 estados. Apenas draft, invalid e edit leem o input de diâmetro em cada perfil. Os estágios de gravação e parâmetros internos não acrescentam campos. O clique confiável é no botão Calcular. A edição de diâmetro está no roteiro e não há medição de hit neste lote.
- [FERRAMENTAS](FERRAMENTAS-F0.md) traz os estados de presets e configurações, inclusive o seletor oculto. Os dois checkboxes sem ID no diálogo de importação não viraram campos com ID artificial.
- [PLUGINS](PLUGINS-F0.md) vem de site/index.html servido localmente no teste. Há caixa e acionamento em plugin-safe. Os inputs de pacote e chave permanecem ocultos com fluxo indireto pelo botão. Não inferir suporte no portátil nem validação de catálogo em produção.

## Regras para auditoria

- Montagem exige registro do elemento identificado. A caixa requer largura e altura positivas com visibilidade CSS ou teste direto do centro. A caixa pode ficar fora da área rolada. Hit requer elemento no centro ou descendente conforme o coletor. Desabilitado e somente leitura não são sinônimos de inacessível ao teste geométrico.
- Acionado exige evento confiável associado ao ID, chooser identificado ou ação nominal do roteiro acompanhada de evidência do campo. O CSV individualiza os métodos. A categoria inclui selectOption e fill automatizados e não implica gesto físico, validação de limites nem sucesso do comando. Ações intermediadas sem prova do ID do seletor ficam em indireto. Campo vazio na coluna de modos significa falta de prova, não uma conclusão de ausência.
- Oculto deliberado exige type=hidden, input de arquivo com hidden em todas as observações ou regra explícita de criação e CSS. Há 3 ocultos acionados no portátil. O seletor de projeto usa src/ui/workspace.js:82 e src/ui/workspace.css:31. Um campo condicional que nunca abriu não foi classificado como oculto por exclusão.
- O CSV indica a primeira evidência por indicador, não necessariamente no mesmo estado. As pistas são prefixos relativos a artifacts/131/. Procurar .png e .json ou o campo shots do manifest.json em imports e plugins. Em validity/measured, o JSON tem o nome do caso sem o último sufixo e os estágios estão em steps. O arquivo local coverage/ledger.json discrimina lote, modo, variantes e ações. O ID corresponde ao atributo, não à equivalência semântica.

## Lacunas e variantes

Ainda sem montagem no portátil há 104 IDs. Entre os montados, 277 não têm caixa nem ocultação deliberada demonstrada, 145 têm caixa sem hit registrado e 46 têm hit sem ação registrada. Essas lacunas devem orientar nova coleta por rota e estado. A ausência de evidência não caracteriza defeito.

Das 164 entradas AUD-MAP da triagem original, 33 têm ao menos uma caixa. As associações são cruzadas com CONTROLES-F0 e Mapa-campos. Esses registros não constituem novos IDs. Os três falsos positivos de marcação continuam no CSV para rastreabilidade.

Somente 179 das 471 declarações têm ao menos uma caixa identificada. Moldes parcialmente visíveis incluem UI-187E63F7531A (10/11), UI-0BDCCA4070A8 (4/8). Mesmo cobertura de todos os IDs de um molde não valida as variantes. O diâmetro alterna number e text durante a edição e foi contado uma vez. A ocorrência adicional photo-coolant é criada em src/images/heightmap-ui.js:49 e lida na linha 179. Os outros três extras vêm de src/plugins/plugin-settings.js:257–258 e 317–320.

IDs portáteis sem montagem neste corpus, inclusive estados dependentes de fluxo e recursos específicos de host. Ver a referência individual no CSV.

- Rolamento, finish-allowance, finish-angle, finish-clearance, finish-depth, finish-diameter, finish-file, finish-length
- finish-lines, finish-offsetX, finish-offsetY, finish-offsetZ, finish-prepared, finish-prepasses, finish-preview, finish-restLimit
- finish-reverse, finish-scallop, finish-step, finish-stepDown, finish-stock-diameter, finish-stock-length, finish-strategy, finish-tolerance
- finish-useRest, finish-view, machine-a-acceleration, machine-a-autoAvoid, machine-a-chuck, machine-a-chuck-diameter, machine-a-chuck-length, machine-a-continuous
- machine-a-ddcs-letter, machine-a-ddcs-settleMs, machine-a-ddcs-stopMs, machine-a-jaws, machine-a-jaws-count, machine-a-jaws-depth, machine-a-jaws-gripDiameter, machine-a-jaws-height
- machine-a-jaws-phase, machine-a-jaws-width, machine-a-maxAngle, machine-a-maxFeed, machine-a-measured, machine-a-minAngle, machine-a-orientation, machine-a-outputAxis
- machine-a-safetyMargin, machine-a-side, machine-a-tailstock, machine-a-tailstock-diameter, machine-a-tailstock-length, machine-a-tailstock-tipDiameter, machine-a-tailstock-tipLength, mm-axis
- mm-slide, mm-y, paths, reverse, rotary-angle, rotary-clearance, rotary-count, rotary-degreesPerMinute
- rotary-extra-angle, rotary-fixtureRadius, rotary-group, rotary-height, rotary-length, rotary-multiple, rotary-offsetY, rotary-offsetZ
- rotary-output-ack, rotary-output-ddcs-ack, rotary-pitch, rotary-reverse, rotary-shape, rotary-side-left, rotary-side-right, rotary-width
- rr-a0, rr-list, rr-mode, rr-shape, rr-span, rr-x0, rr-x1, seek
- stl-source-unit, svg-confirm, svg-length, svg-thickness, wrap-angle, wrap-clearance, wrap-diameter, wrap-file
- wrap-height, wrap-length, wrap-offsetX, wrap-on, wrap-reverse, wrap-show, wrap-string, wrap-view

## Reprodução local

Executar node tests/parity/coverage.mjs na raiz da worktree com os lotes já presentes. O modo padrão confere o CSV, o Markdown e o registro local sem gravação. A opção --write gera os documentos e o registro em artifacts/131/coverage. Não são necessários navegador, rede, perfil ou dependências de terceiros.

A reconciliação lê 822 estados em sete lotes. O registro local contém hashes de 2240 arquivos dos artefatos. As imagens foram comparadas aos digests dos respectivos relatórios. Para JSON e ARIA sem digest independente o hash é um registro local, sem atestação anterior. O site foi confrontado com os hashes do manifesto de plugins. Lotes exploratórios e provas da candidata Rust foram excluídos. Não usar essa contagem como aceite visual, funcional, de segurança ou de plataforma.
