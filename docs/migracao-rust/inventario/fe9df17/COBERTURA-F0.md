# F0 · Cobertura acumulada de campos por ID

[Matriz CSV](COBERTURA-F0.csv) · [Mapa original](DOM-F0.md) · [Coletor local](../../../../tests/parity/coverage.mjs)

Referência fe9df17bdc9875d3366f924650b79fb10d4da0c5. Portátil SHA-256 39e525bd1a78416901a07609ec672aab43c4a3d38dc052c4bd66b210e4e03d49. Web de plugins separada. Nenhuma execução nova de navegador. Esta auditoria mede evidência observável de input, select e textarea por ID ou seletor contextual explícito. Não fecha F0 nem concede paridade nativa.

## Resultado sem dupla contagem

O mapa tinha 669 linhas, com 471 declarações, 178 filhos de moldes e 20 ocorrências adicionais. A expansão produz 604 chaves candidatas únicas. Quatro são nomes ou rótulos sem ID DOM, separados abaixo. Há 35 linhas sem ID pesquisável, incluindo três falsas marcações HTML já triadas. Além do mapa, 16 IDs observados foram acrescentados ao CSV, 13 do portátil e três da Web. Os 685 registros preservam a ordem do mapa e os adicionais ficam no fim. Não somar pais e filhos.

| Universo | Chaves | Montados | Caixa | Hit | Acionados | Indiretos | Ocultos deliberados |
|---|---:|---:|---:|---:|---:|---:|---:|
| Portátil com aliases | 617 | 617 | 555 | 443 | 87 | 1 | 19 |
| Apenas IDs portáteis | 613 | 613 | 551 | 439 | 83 | 1 | 19 |
| Dentre os 437 montados na origem | 437 | 437 | 391 | 304 | 52 | 1 | 17 |
| Web de plugins | 3 | 3 | 1 | 1 | 1 | 2 | 2 |
| Portátil C | 613 | 613 | 551 | 420 | 83 | 1 | 19 |
| Portátil H | 613 | 613 | 549 | 358 | 83 | 1 | 19 |
| Portátil V | 613 | 613 | 549 | 426 | 83 | 1 | 19 |

O portátil acrescentou 176 montagens e 401 caixas frente aos 489 estados originais. Dessas caixas, 241 pertencem aos 437 IDs que já estavam montados e 160 pertencem a novas montagens. A união tem 391 caixas dentre os 437 iniciais. Há 588 IDs portáteis vistos em mais de um lote. Foram detectadas 0 colisões de ID no mesmo estado entre os campos identificáveis capturados. Uma colisão exclui a ocorrência da qualificação. Repetições entre estados não criam novo ID.

C identifica o perfil clássico, H o perfil tablet horizontal e V o vertical. São famílias de execução, não uma inferência de layout pelo nome do campo. No lote de fronteiras C e H incluem redimensionamentos. Os JSON de cada captura conservam o tamanho correspondente. Os testes de toque são emulados. Nos três perfis em comum houve 549 IDs com caixa, 351 com hit e 83 acionados. As ações e os hits podem ocorrer em estados diferentes.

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
| EXTRA | 90 | 546 | 133 | 98 | 21 | 110 / 114 / 95 / 20 |
| SELETORES | 42 | 4 | 4 | 4 | 4 | 4 / 4 / 4 / 4 |
| RECUSA | 15 | 499 | 26 | 12 | 1 | 2 / 9 / 5 / 1 |
| CAMPOS | 117 | 464 | 206 | 153 | 18 | 0 / 115 / 136 / 18 |
| VARIANTES | 138 | 496 | 196 | 180 | 23 | 0 / 106 / 141 / 22 |

- [DOM](CAPTURAS-F0.md) recompõe todos os totais de montagem e caixa de cada linha do original. Os 489 estados incluem repetições e fronteiras. Não há teste de centro nesse lote. A seleção de roughing2dStrategy foi ancorada no valor observado, o clique no diâmetro no foco e o seletor de projeto ficou como indireto.
- [STARTUP](STARTUP-F0.md) documenta o seletor OBJ, as unidades, a importação GLB e a busca na máquina. Campos sem teste de centro permanecem sem hit mesmo quando foram operados.
- [IMPORTS](IMPORTS-F0.md) usa os controles identificados de diálogos e painéis DXF e foto. Ações foram creditadas quando a seleção ou o preenchimento nominal do roteiro tem valor correspondente na captura. A edição de photo-angle seguida de cancelamento não tem captura do valor 27. O seletor de arquivo do modelo não registra o ID do chooser nesse lote.
- [VALIDADE](VALIDADE-F0.md) contribui com eventos e centro do diâmetro. Valores laterais, colagem simulada e foco isolado não comprovam ação nos outros campos.
- [COMANDO](COMANDO-F0.md) inclui 15 estados. Apenas draft, invalid e edit leem o input de diâmetro em cada perfil. Os estágios de gravação e parâmetros internos não acrescentam campos. O clique confiável é no botão Calcular. A edição de diâmetro está no roteiro e não há medição de hit neste lote.
- [FERRAMENTAS](FERRAMENTAS-F0.md) traz os estados de presets e configurações, inclusive o seletor oculto. Os dois checkboxes sem ID no diálogo de importação não viraram campos com ID artificial.
- [VARIANTES](VARIANTES-F0.md) cobre 138 estados em 14 cenários e duas entradas sintéticas verificadas por hash. Manter alternativas não observadas como pendentes.
- [CAMPOS](CAMPOS-EXTRA-F0.md) cobre 117 estados de sete cenários. Atingir o centro não comprova que todos os efeitos e variantes foram testados.
- [RECUSA](RECUSA-ROTATIVA-F0.md) confirma duas caixas desmarcadas e cancelamento por Escape. Sem autorização de saída ou teste de aceite.
- [SELETORES](SELETORES-F0.md) cobre 42 estados pelo seletor e não cria IDs. Hit no centro do Rolamento apenas no clássico. O acionamento por teclado não fecha a prova de toque.
- [EXTRA](EXTRA-F0.md) traz 90 estados do aplicativo e três entradas sintéticas. As 12 entradas numéricas da máquina criadas dinamicamente integram a união. Eventos confiáveis e seleções injetadas estão discriminados na coluna metodos.
- [PLUGINS](PLUGINS-F0.md) vem de site/index.html servido localmente no teste. Há caixa e acionamento em plugin-safe. Os inputs de pacote e chave permanecem ocultos com fluxo indireto pelo botão. Não inferir suporte no portátil nem validação de catálogo em produção.

## Regras para auditoria

- Montagem exige registro do elemento identificado. A caixa requer largura e altura positivas com visibilidade CSS ou teste direto do centro. A caixa pode ficar fora da área rolada. Hit requer elemento no centro ou descendente conforme o coletor. Desabilitado e somente leitura não são sinônimos de inacessível ao teste geométrico.
- Acionado exige evento confiável associado ao ID, chooser identificado ou ação nominal do roteiro acompanhada de evidência do campo. O CSV individualiza os métodos. A categoria inclui selectOption e fill automatizados e não implica gesto físico, validação de limites nem sucesso do comando. Ações intermediadas sem prova do ID do seletor ficam em indireto. Campo vazio na coluna de modos significa falta de prova, não uma conclusão de ausência.
- Oculto deliberado exige type=hidden, input de arquivo com hidden em todas as observações ou regra explícita de criação e CSS. Há 3 ocultos acionados no portátil. O seletor de projeto usa src/ui/workspace.js:82 e src/ui/workspace.css:31. Um campo condicional que nunca abriu não foi classificado como oculto por exclusão.
- O CSV indica a primeira evidência por indicador, não necessariamente no mesmo estado. As pistas são prefixos relativos a artifacts/131/. Procurar .png e .json ou o campo shots do manifest.json em imports e plugins. Em validity/measured, o JSON tem o nome do caso sem o último sufixo e os estágios estão em steps. O arquivo local coverage/ledger.json discrimina lote, modo, variantes e ações. O ID corresponde ao atributo, não à equivalência semântica.

## Lacunas e variantes

Ainda sem montagem no portátil há 0 IDs. Entre os montados, 43 não têm caixa nem ocultação deliberada demonstrada, 112 têm caixa sem hit registrado e 364 têm hit sem ação registrada. Essas lacunas devem orientar nova coleta por rota e estado. A ausência de evidência não caracteriza defeito.

Das 164 entradas AUD-MAP da triagem original, 121 têm ao menos uma caixa. As associações são cruzadas com CONTROLES-F0 e Mapa-campos. Esses registros não constituem novos IDs. Os três falsos positivos de marcação continuam no CSV para rastreabilidade.

Somente 396 das 471 declarações têm ao menos uma caixa identificada. Moldes parcialmente visíveis incluem UI-F76601232B9C (15/16), UI-E2410026ED98 (12/14), UI-E2410026ED98-2 (2/6), UI-98A469D9E0D9 (12/14). Mesmo cobertura de todos os IDs de um molde não valida as variantes. O diâmetro alterna number e text durante a edição e foi contado uma vez. A ocorrência adicional photo-coolant é criada em src/images/heightmap-ui.js:49 e lida na linha 179. Os 12 campos mm-{low,high,pivot,zero}-{X,Y,Z} vêm de src/machines/machine-editor.js:85–91. Três extras vêm de src/plugins/plugin-settings.js:257–258 e 317–320.

[Quatro seletores sem ID](SELETORES-F0.md) foram comprovados por nome ou atributo. O campo ID_concreto fica vazio nesses registros. A referência usa name=reverse, seek e paths em src/cam/rotary/rotary-external-nc-view.js:101,106–107. Rolamento é aria-label de select[data-f=bearing] em src/ui/form-assembly.js:20. Os dois IDs de confirmação de saída rotativa foram observados desmarcados. Não foram acionados.


## Reprodução local

Executar node tests/parity/coverage.mjs na raiz da worktree com os lotes já presentes. O modo padrão confere o CSV, o Markdown e o registro local sem gravação. A opção --write gera os documentos e o registro em artifacts/131/coverage. Não são necessários navegador, rede, perfil ou dependências de terceiros.

A reconciliação lê 1224 estados em dez lotes. O registro local contém hashes de 3456 arquivos dos artefatos. As imagens foram comparadas aos digests dos respectivos relatórios. Para JSON e ARIA sem digest independente o hash é um registro local, sem atestação anterior. O site foi confrontado com os hashes do manifesto de plugins. Lotes exploratórios e provas da candidata Rust foram excluídos. Não usar essa contagem como aceite visual, funcional, de segurança ou de plataforma.
