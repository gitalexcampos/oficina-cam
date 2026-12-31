# F0 · UI-2BAE7209DCAD · Grupo 3+1 após recusa

Complemento à [conferência dos 43 campos](CONFERENCIA-43-F0.md) em 2731d6f. Referência [fe9df17bdc9875d3366f924650b79fb10d4da0c5](https://github.com/gitalexcampos/oficina-cam/tree/fe9df17bdc9875d3366f924650b79fb10d4da0c5). Verificação de exibição pendente até aquele lote, agora comprovada para `rotary-group` em recusa. **31 IDs com caixa e centro nos três tamanhos, 1 entrada interna oculta e 11 sem prova de exibição.** A contagem dos seis lotes anteriores continua reproduzível separadamente. Não constitui aceite de ações ou de resultados.

## Entrada observada no app

1. Com o ambiente de [EXIBICAO-F0](EXIBICAO-F0.md), executar [group-pending.cjs](../../../../tests/parity/group-pending.cjs) em modo `--probe` sem gravação ou sem argumentos com diretório de referência inédito. Edge 159.0.4402.78 offline, pt-BR, DPR 1. Clássico 1440 × 900 com mouse, 1024 × 768 e 768 × 1024 com toque emulado.
2. Continuar no início, quatro eixos, indexado, aplicar, Faceamento (menu de operações no tablet). Sem cálculo, nome F0, salvar a operação na árvore. Única linha selecionada, sem resultado. Grupo oculto antes e depois de salvar.
3. Abrir Simulação, pelo menu de simulação no tablet. [O painel](../../../../src/app/app.js#L2629) tenta preparar a simulação e [a seleção ainda sem resultado](../../../../src/app/app.js#L858) impede o avanço. Mensagem exata “Recalcule as operações selecionadas antes de simular ou exportar.” O painel permanece aberto, sem simulação, reprodução ou trabalhador de cálculo. Nada foi enviado a máquinas, gravado em perfis de uso ou confirmado.
4. [O seletor](../../../../src/cam/rotary/rotary.js#L657) está visível e com centro alcançável. Contém somente A 0°, valor 0. Continua desabilitado. Não disparar eventos no seletor. Encerrar o contexto descartável.

## Evidência e continuidade

- [x] Três contextos passaram, nove PNG conferidos por hash e tamanho. Em `artifacts/131/group-pending/reference/`, arquivos group-{classic,landscape,portrait}-{initial,pending,blocked}.png. SHA-256 de report.json `258e591dc6442f2d23990ab419c3bf1680eee3e96515c676992e1d6e222c57fc`. O relatório contém ações, eventos, campos, seleção, SHA do pacote e hashes individuais.
- [ ] F3 e F11 · repetir a mesma recusa em egui Windows e WASM, incluindo estados e imagens. Este teste adicional não cobre o original RUN-59311AF263B7 [rotary-playback-browser.cjs](../../../../tests/browser/rotary-playback-browser.cjs), que deve permanecer como referência para múltiplas posições, seleção, ordem, animação, inspeção e pausa.
- [ ] Ainda sem prova de caixa nos lotes auditados · asm-new-auto, asm-auto, finish-view, finish-preview, finish-lines, wrap-show, wrap-view, sim-region, post-retract-measure, post-retract-zero e post-retract-confirmed. Manter a recusa e a operação positiva separadas. Diante de divergência, isolar este lote e manter a interface anterior.
