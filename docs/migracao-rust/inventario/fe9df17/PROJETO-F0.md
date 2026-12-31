# F0 → F3 · Cópia isolada do exemplo XYZ com Faceamento Ø6,5

[Referência fe9df17bdc9875d3366f924650b79fb10d4da0c5](https://github.com/gitalexcampos/oficina-cam/tree/fe9df17bdc9875d3366f924650b79fb10d4da0c5) · [Coletor](../../../../tests/parity/project-oracle.cjs) · [Comando](COMANDO-F0.md) · [Prévia](PREVIA-RUST.md) · [Índice de testes](TESTES-F0.md)

**Oráculo de um projeto sintético.** O recorte congela o estado da aplicação, a serialização e a reabertura do exemplo incorporado. Permite comparar uma cópia futura com o original por conteúdo, identidade e bytes. F3 e a paridade geral de projetos permanecem abertas. Não há implementação de formato Rust, mudança de versão, autorização de gravação no perfil do usuário ou decisão sobre rascunhos.

## O que foi conferido

- As seis execuções anteriores em artifacts/131/ref-* e repeat-* já cobrem o download real do projeto e a reabertura. O coletor verificou os seis demo.ofcam, os relatórios, os pares de parâmetros e trajetórias e os hashes de 42 capturas. Os arquivos originais ficaram intactos. Ver `tests/parity/diameter.cjs` linhas 99–115 e 219–279.
- Para preencher a lacuna documental antes da gravação, o coletor abriu o portátil offline em Edge headless 159.0.4402.78, pt-BR, DPR 1. Usou três pares de contextos descartáveis, clássico 1440×900 com mouse e tablets emulados 1024×768 e 768×1024. O primeiro contexto de cada modo fez Continuar → Faceamento → Ferramenta → selecionar o diâmetro → 6,5 → Tab → Calcular → salvar a operação. O segundo reabriu os bytes já capturados, pela faixa de comandos e o seletor project-file automatizado, e recalculou. Nenhum arquivo pessoal foi aberto.
- Cada estado novo usa `serializeProject(captureProjectState())` no instante observado. Esses instantâneos são representações em memória exportadas pelo coletor para uma pasta nova. Só o demo.ofcam anterior é o download da interface. Não presumir que a interface autoriza salvar em qualquer estado só porque o serializador aceita o conteúdo.
- Os 21 instantâneos foram analisados por parseProject normal e com lazyConfigurations, depois reserializados duas vezes. Cada estágio teve bytes idênticos entre os três perfis e na ida e volta. Uma mutação em memória da malha, operação, nome da ferramenta e passo do rascunho da primeira leitura manteve intacta a segunda leitura independente.
- Código da referência em `src/app/app.js` linhas 4515–4528, 4739–4758, 5382–5385 e 5454–5462. Regras em `src/projects/project.js` linhas 43–63, 347–386, 785, 932–940 e 1510–1618. Relacionar futuramente os testes ARQ-EBEB0D233A69 e ARQ-4644C198C4E5 do catálogo, sem afirmar execução ou equivalência integral nesta prova.

## Estados da cópia

Em `artifacts/131/project-oracle/sample/`, abrir `{modo}-{estado}.ofcam`, com modo classic, landscape ou portrait. O relatório contém os campos alterados em runs[].records[].changed, as diferenças diante do arquivo salvo em vsSaved, o foco, as linhas do programa, a quantidade de trajetórias e os indicadores do painel. A primeira comparação parte do objeto vazio. A passagem de committed para opened cruza dois contextos e o arquivo já salvo.

| Estado | Operação do rascunho | Ø mm | draft.pending | Linhas na UI | Trajetórias em memória | Indicadores | SHA-256 inicial |
|---|---|---:|---|---|---:|---|---|
| initial | parallel | 4 | false | — | 0 | — / — | 32546be90eb15f27 |
| before | face | 4 | false | — | 0 | — / — | 8019e9e329b7cd9b |
| typed | face | 6.5 | true | — | 0 | — / — | 83dcc6769bb8f789 |
| preview | face | 6.5 | true | — | 0 | 73 / 146 | 83dcc6769bb8f789 |
| committed | face | 6.5 | false | ready | 1 | 73 / 146 | 6cfad79e2c04e04e |
| opened | face | 6.5 | false | pending | 0 | — / — | 09bb77e1db5e9f10 |
| recalculated | face | 6.5 | false | ready | 1 | — / — | 09bb77e1db5e9f10 |

A edição do diâmetro de Ø4 para Ø6,5 após Tab altera o diâmetro no rascunho, pending e o nome e diâmetro no retrato da ferramenta. O cálculo muda os indicadores da UI para 73 passadas e 146 pontos sem modificar o documento. Salvar a operação desativa pending e inclui operations[0]. O documento salvo tem nome Controle131 no lugar de Projeto CAM. Na abertura, a linha está pending, o rascunho está com pending falso e ainda não há percurso calculado. Após recalcular, a linha volta a ready, sem nova alteração nos bytes. Esses estados têm origens diferentes e não podem ser inferidos apenas pelo nome do arquivo.

## Identidades a preservar

- Arquivo `oficina-cam-project`, versão 2 para este caso, 114182 bytes UTF-8. SHA-256 `09bb77e1db5e9f105d70400233dad1e91a6ee7d1ec097e0e4c354d9d2d317dee`. PROJECT_MAX_BYTES = 67108864. O limite é da API e não foi exercitado com um arquivo de tamanho máximo. A versão 2 deste exemplo não se estende automaticamente a projetos com acessórios, múltiplas configurações ou outros recursos.
- Superfície de exemplo, source nulo, rotação [0,0,0], tamanho [72,72,14.53082010059234], 1152 triângulos em triangles-f64le-base64. São 82944 bytes binários. SHA-256 `3f3ca05f75a18b743f983ad99a3c4abc49dd3e9edc2bbd26f44ae732a954e5b5`. Preservar ordem, precisão e posição. Esta amostra não testa identidade de uma origem de importação externa.
- Operação 1 Faceamento, selecionada, T1, 50 parâmetros persistidos. O rascunho tem 53 parâmetros, editingId nulo, editingDirty falso e rotação sem pendências. Os 48 campos resolvidos da prova de comando pertencem a outra fronteira. Evitar substituí-los pelos parâmetros do projeto. O vínculo libraryToolId é default-flat-4-15 com diâmetro editado 6,5. O retrato de projeto é project-tool-0, Plana Ø6.5, haste de 4 mm. Não fundir os dois identificadores nem restaurar Ø4 pelo nome de biblioteca.
- Unidades display mm e output project, pós mach3, máquina CNC XYZ + A, configuração e vista preservadas integralmente. Os parâmetros, a ordem e a seleção da operação são parte da comparação. A presença de um arquivo analisável não comprova autorização de usinagem.
- Antes de salvar e após recalcular os seis relatórios registraram a mesma trajetória, SHA-256 `7748f386baa101259c97630705668802098f01db2aefb6e4ac22281605cb4cff`, e os mesmos parâmetros com chaves ordenadas, SHA-256 `7f7dda2f17ee96260ee87dd83a6894c81bb174031e06556d6b1999c2168032e2`. O comparador anterior registrou a mesma saída NC em memória com 4934 bytes e SHA-256 `43e95d2c54c608a262ee5e0bd3c445a82246d824adc02cb1ba9b145eb04644af`. Este ensaio conferiu a igualdade dos hashes registrados de NC, sem produzir NC novamente. O projeto não contém a trajetória calculada nem o resultado da operação.

## Contrato de leitura e recusas

O ensaio alterou em memória uma cópia por caso e chamou parseProject com lazyConfigurations seguido de serializeProject. No total, 237 vetores, dos quais 61 foram rejeitados na leitura, 48 normalizados e 128 preservados quanto ao objeto recebido. Em report.json, cases[].id indica o caminho de omissão ou mutação. Os campos phase e error registram a recusa. altered lista diferenças de ida e volta do objeto recebido e vsReference as diferenças diante da referência completa. O hash identifica o texto reserializado. Uma omissão preservada significa que o campo continuou ausente. Não representa segurança, validade CAM ou permissão para perder o campo durante o porte.

Foram removidos isoladamente os 213 campos presentes, inclusive objetos e vetores inteiros e campos da única operação e ferramenta. As coordenadas de vetores numéricos não foram decompostas. Em 46 casos a ausência foi recusada, em 45 houve normalização e em 122 a ausência permaneceu. A exigência do campo é condicional aos demais valores deste documento. A tabela abaixo reúne os 46 caminhos recusados por objeto pai. A lista integral de 213 casos fica no relatório local.

| Objeto pai | Campos cuja omissão foi recusada |
|---|---|
| raiz | format, version, draft, operations, tools, model |
| draft | parameters, toolNumber |
| draft/parameters | operation |
| operations/0 | id, name, toolNumber, parameters |
| operations/0/parameters | operation |
| tools/0 | name, toolNumber, tool, diameter, flute, feed, plunge, rpm |
| machine/rotaryA | maxFeed, acceleration, minAngle, maxAngle, side, chuck |
| machine/rotaryA/chuck | diameter, length |
| machine/rotaryA/jaws | count, gripDiameter, depth, width, height, phase |
| machine/rotaryA/tailstock | diameter, length, tipDiameter, tipLength |
| model | encoding, triangleCount, size, data |
| units | display, output |

Apenas operation, entre os parâmetros de cada um dos dois objetos parameters, foi exigido pelo parser nesta prova de omissões isoladas. O recorte de paridade deve conservar todos os parâmetros presentes mesmo quando a leitura aceita sua ausência.

| Caso adicional | Resposta observada | Erro ou campos alterados na ida e volta |
|---|---|---|
| json/truncated | recusado | Arquivo de projeto não é um JSON válido. |
| json/bom | preservado | — |
| invalid/format | recusado | Formato ou versão de projeto não reconhecido. |
| invalid/future | recusado | Formato ou versão de projeto não reconhecido. |
| invalid/fixturesVersion | recusado | Projeto com fixadores inválido: os volumes de fixação são obrigatórios nesta versão. |
| invalid/encoding | recusado | Codificação do modelo não reconhecida. |
| invalid/truncatedMesh | recusado | Dados do modelo incorporado inválidos. |
| invalid/count | recusado | Dados do modelo incorporado inválidos. |
| invalid/size | recusado | Dimensões ou posição do modelo incorporado não conferem. |
| invalid/zeroId | recusado | Identificador de operação inválido. |
| invalid/duplicateId | recusado | Identificador de operação repetido. |
| invalid/unknownEdit | recusado | A operação em edição não existe no projeto. |
| invalid/post | recusado | Pós-processador inválido. Selecione um perfil da lista. |
| invalid/unit | recusado | Formato ou versão de projeto não reconhecido. |
| invalid/operation | recusado | Parâmetro operation inválido. |
| invalid/machine | recusado | Avanço máximo: informe um número maior que zero até 1000000. |
| normalize/version1 | normalizado | /version |
| normalize/unknownField | normalizado | /extra |
| normalize/unknownParameter | normalizado | /operations/0/parameters/extra |
| retained/toolNumber | preservado | — |
| retained/libraryId | preservado | — |
| retained/duplicateTool | preservado | — |
| retained/snapshotDiameter | preservado | — |
| retained/zeroDiameter | preservado | — |

### Pontos para triagem separada

A versão 1 foi ensaiada trocando apenas o número na amostra e voltou como 2. Não prova compatibilidade com todo projeto legado. A troca para 3 sem volumes de fixação foi recusada. O BOM inicial foi aceito e removido na gravação. Chaves desconhecidas adicionadas ao envelope e aos parâmetros foram descartadas.

A API preservou isoladamente número de ferramenta divergente, ID de biblioteca arbitrário, duplicação do retrato da ferramenta, diâmetro inconsistente no retrato e diâmetro zero na operação. Registrar como observações de validação na fronteira de arquivo, de prioridade alta para revisão antes de permitir saída de máquina. Nenhuma dessas cópias alteradas foi calculada, encaminhada à máquina ou aberta na UI. A aceitação na leitura não prova defeito no gerador nem dispensa validação posterior. Não corrigir a referência durante o porte.

## Reprodução e bloqueios

Na raiz da worktree com Git local e Node 24, `node tests/parity/project-oracle.cjs --verify` relê o lote sample, os vetores de mutação e as capturas anteriores. Não abre navegador, não regrava projetos nem cria saída. O SHA-256 do report.json é `2470cfc4e5e839dc21f517d41e8f405cc49d389e4b70eee648bd349da525cb08`. O portátil tem SHA-256 `39e525bd1a78416901a07609ec672aab43c4a3d38dc052c4bd66b210e4e03d49`.

Apenas para obter outro lote, usar o Playwright e o Edge já disponíveis, definir NODE_PATH como o caminho absoluto de artifacts/test-tools/node_modules, CAM_BROWSER como o executável do Edge e executar `node tests/parity/project-oracle.cjs --capture novo-lote`. O coletor recusa diretório existente. Para verificar esse lote, usar `--verify novo-lote`.

Para a fase F3, uma futura cópia produzida pela candidata deverá permanecer em `artifacts/131/project-oracle/candidate/` com o mesmo nome da etapa de origem. Exemplo de comparação local estrita para um único estado, `node tests/parity/project-oracle.cjs --candidate sample classic-committed.ofcam`. A comparação verifica todos os campos, a leitura seguida de regravação pela referência e a igualdade dos bytes recebidos. Não substitui o ensaio de abertura efetiva da cópia na interface. Este caminho de candidata ainda não foi executado contra um escritor Rust.

Qualquer divergência bloqueia o aceite da cópia nessa etapa. Isolar o arquivo divergente e conservar o original e o fluxo anterior. Provar separadamente abertura e recálculo pela candidata, reabertura no produto atual, gravação interrompida, recuperação e compatibilidade. Não extrapolar para edição de operação salva, rascunhos múltiplos, versões especiais, CAD, plugins, outras ferramentas, pós, unidades, dispositivos físicos ou persistência no host. Nenhuma alteração de formato ou decisão pendente da #106 é inferida.
