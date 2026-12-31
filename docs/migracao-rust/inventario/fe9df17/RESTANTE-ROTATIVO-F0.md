# #131 · F0, acabamento após desbaste pendente

**Restam 12 das 43 condições de exibição daquele conjunto.** Continuação de [CONDICIONAIS-F0](CONDICIONAIS-F0.md). Encontraram-se os três controles de material restante sem exigir uma trajetória pronta na referência [fe9df17](https://github.com/gitalexcampos/oficina-cam/tree/fe9df17bdc9875d3366f924650b79fb10d4da0c5). É uma dependência do histórico da operação. A presença dos controles não aprova o desbaste, o cálculo de restante, o acabamento ou a saída.

## Roteiro dirigido

1. No mesmo ambiente de DIMENSOES-F0, executar `node tests/parity/pending-rough.cjs --probe classic` para inspeção ou [o roteiro](../../../../tests/parity/pending-rough.cjs) sem argumentos para os três contextos novos. Portátil offline em Edge 159.0.4402.78, pt-BR, DPR 1. Mouse em 1440 × 900, toque emulado em 1024 × 768 e 768 × 1024.
2. Abrir o exemplo, 4º eixo contínuo → Desbaste → usar modelo atual. No tablet abrir Operações quando recolhido. Em start os três campos estão ocultos. Informar o nome R0 e adicionar sem calcular. Em pending, verificar uma única entrada selecionada, marcada como desbaste, sem resultado. Mensagem de que é necessário recalcular.
3. Abrir acabamento do modelo usando a mesma peça. Conferir os campos indicados, um estado por campo, inclusive o centro atingível por geometria. A operação R0 permanece selecionada e pendente. Não alterar campos, declarar preparo, calcular, simular, repetir posições ou gerar NC. Descartar o contexto ao final.
4. Conferir as cinco etapas por tamanho, limites, valores e registros de eventos. O relatório em `artifacts/131/pending-rough/reference/report.json` tem SHA-256 34edd52d427bf2073e418cf827786375d027024d49838c8f647dfa6bf207cf7b. Três execuções aprovadas e 15 hashes de PNG verificados. Os três estados de observação do acabamento não representam três operações diferentes.

| ID · F5 | Comportamento em acabamento do modelo após R0 | Lacunas |
|---|---|---|
| AUD-MAP-781F04CA2526/finish-useRest | Usar material restante acumulado, checkbox marcado e desabilitado por histórico | Não interpretar centro geométrico como permissão de clique. Conferir desbaste subsequente e mudança de ordem |
| AUD-MAP-9DEA2C66AFA5/finish-restLimit | Sobra máxima antes do acabamento · mm, number habilitado, 2,5, step any, sem min/max no DOM | A validação interna de 0,001 a 10000 é separada. Comparar recusas e material resultante |
| AUD-MAP-781F04CA2526/finish-prepasses | Retirar excesso antes de acabar, checkbox habilitado e desmarcado | Conferir transições, persistência e resultado em prova qualificada |

A condição de leitura e os padrões vêm de [rotary-surface-ui.js L191–233](../../../../src/cam/rotary/rotary-surface-ui.js#L191), visibilidade e bloqueio em [L261–269](../../../../src/cam/rotary/rotary-surface-ui.js#L261), validação em L301–312. A entrada sem resultado usa [app.js L1276–1286 e L1445](../../../../src/app/app.js#L1276). Prova adicional à navegação RUN-6928D6769EDD e ao caso de sequência RUN-9AA86969C502 L100–105. Não foram executadas as suítes originais completas de máquina ou programação para validar somente a visibilidade. Não encerrar esses IDs.

## Próximas dependências

- [ ] Integração desktop para asm-new-auto e asm-auto.
- [ ] Prévia e controles rotativos qualificados para finish-view, finish-preview, finish-lines, wrap-show, wrap-view e rotary-group.
- [ ] Montagem e simulação ativa para sim-region.
- [ ] Programa elegível e condições de referência para post-retract-measure, post-retract-zero e post-retract-confirmed. Nenhuma declaração de posição física ou aceite automático.

Este anexo não substitui o índice de partida. Registrar cada caso futuro com entrada, evidência e recusa. Se falhar, preservar o lote e refazer apenas a rota afetada com outra pasta descartável.
