# #131 · Estlcam em polegadas e detalhes de repetição indexada

**F0 parcial**, [referência fe9df17](https://github.com/gitalexcampos/oficina-cam/tree/fe9df17bdc9875d3366f924650b79fb10d4da0c5). Continuação independente de [MESA-F0](MESA-F0.md). **19 das 43 condições iniciais continuam sem evidência de exibição neste recorte.** A redução 43 → 29 → 22 → 19 considera 13 exibições e um seletor oculto documentado, uma opção legada, seis medidas da mesa e os três controles abaixo. A série mede exibição de condições, sem inferir implementação, comportamento completo ou cobertura global. Índice de partida preservado.

Executar [exposure-xyz.cjs](../../../../tests/parity/exposure-xyz.cjs) com Node, Playwright e o portátil de [DIMENSOES-F0](DIMENSOES-F0.md). Primeiro usar --probe para observar sem gravar e depois usar diretório novo para a prova. Edge 159.0.4402.78, offline, perfis descartáveis e independentes, pt-BR, DPR 1, 1440 × 900 clássico com mouse e 1024 × 768 e 768 × 1024 tablet com toque emulado. Seis corridas, 21 PNGs em `artifacts/131/exposure-xyz/reference`, relatório SHA-256 edcb8ec333a193418d1720b112bb7cadc8b991d86841aa91924f95e05e72e8bd. Estados identificados por rota, modo e etapa. Cada registro inclui caixas, centro, foco, eventos, valor, tipo, validade, limites, rótulo e hash da tela.

| ID e fase | Rota e prova | Condição e limite |
|---|---|---|
| UI-633D39D03869 · F6 · estlcam-inch-confirm | units · metric → inch → restored. Projeto vazio em mm, painel de saída, trocar Mach3 por Estlcam, escolher saída in e retornar a project | Checkbox inicialmente oculto e desabilitado, visível e habilitado apenas em in, sempre desmarcado. O value HTML “on” não equivale a confirmação. O texto exige configuração externa de comprimento e avanço. [unit-controls.js L51–60](../../../../src/ui/unit-controls.js#L51). Prova complementar a TST-BE6AFB485175, sem repetir ou encerrar as asserções de emissão |
| AUD-MAP-9D048AE5DCAF/rotary-count · F5 | indexed · initial → pending → open → closed. Exemplo 3+1 individual, Faceamento, nome F0, Adicionar sem calcular, abrir Projeto no tablet, expandir e recolher os detalhes | Posições, number 4, mínimo 2, máximo 20, step any. Visível e centro alcançável só em open. [rotary.js L132 e L631](../../../../src/cam/rotary/rotary.js#L132). A regra de aplicação exige inteiro e limite total de operações, pendente |
| AUD-MAP-9D048AE5DCAF/rotary-pitch · F5 | Mesmo contexto de repetição. A única operação permanece selecionada e sem resultado | Incremento · °, number 90 sem min/max declarados, step any. Ao aplicar haveria verificação de valor finito não nulo e de ângulos repetidos, além de exatamente um resultado repetível. [rotary.js L505–518](../../../../src/cam/rotary/rotary.js#L505). Validação, mutação e equivalência ainda abertas |

Apenas o nome foi preenchido no cenário indexado. A operação pendente em memória é admitida em [app.js L1276–1286 e L1445](../../../../src/app/app.js#L1276). Nos checkpoints, nenhum resultado, worker de cálculo, simulação ou recálculo. Nenhum clique de confirmação, emissão de código de máquina, repetição de posição, download ou arquivo de usuário. Acesso externo, diálogo inesperado ou download reprovam o roteiro. Repetir com dados isolados se uma dependência mudar. Preservar bloqueios de segurança e [RECUSA-ROTATIVA-F0](RECUSA-ROTATIVA-F0.md).

## Pendências do grupo original

A origem e o requisito de cada uma continuam em [RESTANTES-F0](RESTANTES-F0.md). Manter também os demais comportamentos dos controles já localizados em aberto.

- [ ] Integração desktop · asm-new-auto, asm-auto.
- [ ] Rotativo e simulação · finish-view, wrap-show, wrap-view, rotary-group, sim-region.
- [ ] Relevo e acabamento · relief-samples, finish-depth, finish-restLimit, finish-useRest, finish-prepasses, finish-preview, finish-lines.
- [ ] Retração, revisão de profundidades e fixação · post-retract-measure, post-retract-zero, post-retract-confirmed, step-drill-tip, machine-a-jaws-gripDiameter.

Não promover nenhum item com base numa simples presença no DOM. Priorizar a referência e as recusas antes de implementar cada parte. Usar exercícios sintéticos e preservar qualquer falha preexistente no backlog separado.
