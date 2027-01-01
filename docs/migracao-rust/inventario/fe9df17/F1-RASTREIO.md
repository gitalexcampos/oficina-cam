# #131 · F1 · Rastreio de requisitos e testes

[Plano](FASES.md) · [Matriz](MATRIZ.md) · [Rotas](ROTAS.md) · [Execução](EXECUCAO.md)

Base `fe9df17bdc9875d3366f924650b79fb10d4da0c5`. O [auditor](../../../../tests/parity/f1-inventory.mjs)
localiza sinais de dependência e provas relacionadas. O aceite de cada ocorrência permanece em aberto.
Uma linha pode reunir contratos de várias fases. A classificação indica onde consultar primeiro.

## Recorte e método

- Releitura dos 75.880 IDs únicos. A etiqueta F1 reúne 6.818 ocorrências em 17 catálogos e 226 fontes.
  São 1.578 P0 e 5.240 P1. A etiqueta original, a prioridade, a página e a linha permanecem no índice.
- [TESTES-F0](TESTES-F0.csv) contém 3.907 registros entre arquivos, grupos, testes e roteiros.
  Os 577 TST com etiqueta F1 coincidem por ID, arquivo e linha com o catálogo Testes.
  A leitura inclui os demais registros, em especial os 2.241 com fase `revisar`.
- A classificação começa pelo ID do caso quando há regra específica. No restante usa módulo, campo do HTML
  ou bloco de linhas de `app.js` no SHA fixo. Em testes sem exceção individual usa arquivo ou família de arquivos.
  Casos mistos preservam consumidores relacionados. Uma aproximação por bloco exige conferir o efeito no uso.
- `original` preserva a fase de origem. `group`, `consumer` e `phase` identificam o consumidor principal.
  `related` dá os outros grupos e `targets` aponta os testes de contrato F1 de qualquer um desses grupos.
  Uma lista vazia remete ao próprio oráculo de origem e à fase de qualificação indicada.
  As dependências de integração ficam em `groups[*].later` do relatório.
- Em 730 arquivos de teste, o ARQ de TESTES-F0 difere do ARQ da matriz para o mesmo caminho e blob Git.
  Usar `parent` no CSV de testes e `fileId` em Fontes ou Lacunas. Os 25 cenários CAM referenciam
  `benchmarks/reference/limits.json` com pai em `benchmarks/cam-compare.mjs`. O auditor verifica essa exceção.

## Atribuição principal por consumidor

As colunas são universos sobrepostos. A última é a interseção de IDs das duas anteriores.

| Fase | Consumidor da prova | Matriz F1 | TESTES-F0 inteiro | TST com etiqueta F1 |
|---|---|---:|---:|---:|
| F1 | Contratos de estado, comandos e recusas | 2.569 | 307 | 21 |
| F2 | Bancada e medições | 36 | 106 | 36 |
| F3 | Primeiro fluxo integrado | 183 | 1 | 0 |
| F4 | Projetos, configurações e gravação | 401 | 385 | 41 |
| F5 | Operação, geometria e cálculo por família | 2.631 | 1.586 | 466 |
| F6 | Sequência, colisão, estoque, simulação e NC | 324 | 573 | 2 |
| F7 | Cena e interação visual | 157 | 66 | 0 |
| F8 | Adaptadores e ciclo de vida | 67 | 146 | 4 |
| F9 | Composição integral das telas | 18 | 99 | 0 |
| F10 | Serviços, integrações, catálogo e SDK | 425 | 575 | 0 |
| F11 | Qualificação por edição e segurança | 7 | 59 | 7 |
| F12 | Canal e decisão de distribuição | 0 | 4 | 0 |
| Total | | 6.818 | 3.907 | 577 |

Incluindo contratos compartilhados, há 2.769 sinais da matriz ligados a F1 e 482 registros de TESTES-F0.
Destes, 391 estão fora dos 577 etiquetados. Nos 307 de consumidor principal F1 há 87 testes, 181 grupos,
18 módulos com declarações, 13 scripts sem `test()` e 8 arquivos. São unidades diferentes de contagem.
Os demais registros conservam seus oráculos. A revisão de cada caso e da direção inversa segue [FASES](FASES.md).

## Decisões comuns aos dois alvos

| Grupo ou rota | Referência verificável | Destino por contrato |
|---|---|---|
| P05 | ARQ-A3A091EE15A0, ARQ-E8F5B6C7A773, ARQ-8A3E00B029EE | [Preferências](F1-PREFERENCIAS.md) e `f1-preferences` |
| P18 | ARQ-3F0C08447FD6, ARQ-2A69AB72F33F, ARQ-51C52DF93001 | [Ferramentas](F1-FERRAMENTAS.md), `matrix` e `defaults` |
| P48 | ARQ-00026A49A711, TST-462DA0120091 | `f1-tools` em `fusion` e [entrada](../../../../tests/parity/f1-tools-entry.mjs) |
| P20 | ARQ-3257A30D8967, ARQ-789C6E7E37DF | [Programa](../../../../tests/parity/f1-program.mjs) em `family`, `dependency` e `batch` |
| Estacionar e retomar | ARQ-ACBA4A450FB5, RUN-CA45B9BBFB2E | [Rascunhos](F1-RASCUNHOS.md) e `add_park_resume_discard_update_identity` |
| Revisão do mergulho | ARQ-5B4BB63E5040 | `operator_choice_stays_in_its_live_setup_and_operation` em `drafts.rs` |
| FRT-09 | EVT-13E3E84CBFBF, EST-D57DB6C2C7F9, EST-FFAB0BE897C6 | `selection.rs` e `f1-selection-web` |
| ESTADO | ARQ-A5FCA1FC0A50, TST-D5B7F770AF7D de F3 | `editor.rs` e [programa](../../../../native/project/tests/program.rs) |
| Tarefas | ARQ-F99ACDB77532, ARQ-E937EFD23030 | [Propriedade, limites, progresso e ACK](F1-TAREFAS.md) e `f1-calculation` |
| Permissões | TST-B45F2D596BB1, TST-EB31F3264B86 | `access` e `no_implicit_access_no_late_publish` |
| Desfazer | ARQ-FD98693E10E6, TST-7897BFFE6ED1 | `undo` e `journal_bound_to_session_and_revision_without_cached_paths` |

A inclusão na lista e o destaque da linha têm efeitos distintos. Conferir FRT-09 na [matriz Faceamento](FACE-ROTAS-F0.md)
e na [árvore](../../../../native/ui/tests/command/selection.rs) com a operação pendente, pronta e reaberta.
Para os oito ESTADO, seguir as transições em conjunto.

- `calculating`, cancelamento e resposta tardia passam por `generation_cancel_detach_and_independent_preview`.
  TST-50B6D8D0D04B acrescenta o bloqueio por detecção de cavidade. TST-E663A99960AA cobre substituição antes do ACK.
- `dirty` e `review` exigem preservar a edição e recusar confirmação sem seleção suficiente.
  O controle vem de `app.js` L5519 e `confirm_region`. `pending` e `ready` distinguem entrada salva de resultado atual.
- `collision`, `stale` e `error` passam por `review_collision_stale_fixture_error_and_retry`.
  As decisões usam a condição recebida. Produzir a geometria, colisão real e prova de saída pertence a F5/F6.
- Autorização vale por escopo e revisão. A troca de sessão, revogação, edição concorrente, cancelamento
  ou expiração deve impedir uma publicação tardia. O histórico deve preservar a ordem inversa e invalidar resultados.
  Vincular o chamador real, o turno, o arquivo e os serviços exige F8/F10. Plugins executáveis seguem WASM em F10.

## Campos e limites de interpretação

As 685 linhas de [COBERTURA-F0](COBERTURA-F0.csv) incluem 471 controles, 178 vínculos por AUD-MAP e 36 linhas
adicionais DOM. Foram ligadas 2.370 ocorrências ao próprio controle ou a uma referência UI explícita.
O caso de um mesmo nome em contextos diferentes ainda exige conferir o seletor pelo consumidor.

- Dos 164 controles sem correspondência literal nos testes de origem, 33 têm consumidor principal F1.
  Dez ficam em `preset-library-ui.js` L21 e 23 em `tool-library.js` L523–540. A referência indica quatro acionados,
  28 com hit sem ação e um com caixa sem hit. Consultar também o contexto de busca, notas e campos condicionais em F9.
  O vínculo a `f1-tools` cobre o contrato relacionado. Esses números não demonstram acionamento individual.
- As 35 linhas sem ID pesquisável permanecem localizáveis por linha e consumidor.
  Em particular, UI-595C8B0162FF, AUD-MAP-F522497CC981, linha CSV 335, vem de `src/tools/cutter.js` L26.
  O extrator leu `pair[0]<input[i-1][0]` como um campo. O trecho compara coordenadas de um perfil de revolução.
  Conservar a validação em F5 com vínculo a P18, sem inventar um controle.
- A triagem não executa os testes apontados. A disponibilidade dos arquivos e os hashes medem integridade do índice.
  Usar as fichas dos lotes para resultados, recusas e limitações. A leitura abrange 1.045 arquivos de origem,
  337 com aplicabilidade em [ARQUIVOS-F0](ARQUIVOS-F0.md), inclusive 28 destes com ligação a contratos de F1.
  Ainda são necessárias as provas integradas, os hosts reais, a qualificação física e a revisão de todos os sinais.

## Reprodução e integridade

Na raiz da cópia experimental, com Git e Node 24, executar `node tests/parity/f1-inventory.mjs`.
Cada execução cria `artifacts/131/f1-inventory-<sufixo>` em pasta inédita. O relatório registra hashes SHA-256
dos insumos textuais em UTF-8 sem BOM e sem CR, do auditor e de cada índice JSONL. Também lista testes de destino ausentes.
O registro não inclui textos dos testes, trechos de código da matriz, caminhos absolutos nem arquivos do operador.
Consultar `testes.jsonl` pelo ID ou pai. Usar `csv` para voltar à função, às asserções e às evidências originais.
Em `matriz.jsonl`, `testRow` e `coverageRows` levam às linhas exatas dos dois CSV.
Os demais índices são `campos.jsonl` e `arquivos.jsonl`.

Execução íntegra em `artifacts/131/f1-inventory-QMYkLx/report.json`, sem caminho de teste de destino ausente.
SHA-256 `2b25590547fde7d8ffbe769eb8cf2faeb7177083ca77db81fef2932f612d9f6e`.
A leitura separada conferiu vínculos por linha, ARQ, conteúdo, hashes e existência dos testes relacionados.
O ensaio anterior `f1-inventory-Rs4nWT` parou ao ler a URL do próprio script no Windows, depois dos quatro índices.
A nova execução converte a URL antes de escrever. Os índices coincidem byte a byte. Só a segunda pasta contém o relatório.
