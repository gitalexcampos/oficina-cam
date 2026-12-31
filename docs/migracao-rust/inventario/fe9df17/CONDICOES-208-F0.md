# F0 · Dez coletas de exibição e alcance

[Referência fe9df17](https://github.com/gitalexcampos/oficina-cam/tree/fe9df17bdc9875d3366f924650b79fb10d4da0c5) · Edge 159.0.4402.78, portátil offline, pt-BR, DPR 1. C 1440 × 900, H 1024 × 768, V 768 × 1024. Mouse em C, toque emulado nos botões em H e V. Valores preenchidos e seleções de teste não provam teclado virtual, caneta ou seletor do sistema.

[Executar o verificador](../../../../tests/parity/conditions-followup.cjs) por `node tests/parity/conditions-followup.cjs --rows` para obter ID de origem, controle e imagem de cada perfil. Requer os anexos locais. Ele reexecuta apenas a conferência dos hashes e relatórios, não o aplicativo. Usa o [lote histórico](CONFERENCIA-43-F0.md) sem alterá-lo, mais [Grupo 3+1](GRUPO-PENDENTE-F0.md), [Região](REGIAO-F0.md) e os dois lotes abaixo. Contagem de 129 + 9 + 18 + 34 + 18 = 208 imagens, 40 controles com caixa e centro comprovados nos três perfis, uma entrada interna oculta file e dois controles dependentes do desktop. O centro sozinho não comprova ação, nem o conjunto representa a cobertura global. Apenas os estados exercitados têm evidência.

## Prévia rotativa em projeto novo

[Coletor](../../../../tests/parity/preview-controls.cjs) · executar com `--probe classic trace`, `--probe classic rough` ou `--probe` em todos. Sem argumentos requer destino novo. Ambiente de [GRUPO-PENDENTE-F0](GRUPO-PENDENTE-F0.md). Não substituir os relatórios preservados. Em seis contextos separados, continuar, escolher quatro eixos e o modo contínuo. Preservar a máquina de exemplo, seus avisos, todas as declarações desmarcadas e a árvore vazia.

| ID | Ação em cada perfil | Resultado |
|---|---|---|
| UI-5AA858FD59DF / wrap-show | Traçado, texto CAM, altura 10, criar, bruto Ø38, continuar e calcular. Desmarcar e remarcar prévia | 4 passes, 104 pontos. Prévia originalmente ativa, oculta o seletor ao desligar e volta a exibi-lo |
| UI-8C515CB238D1 / wrap-view | No mesmo traçado, setas direita e esquerda | −360 a 360, passo 1. A amostra percorreu 0 → 1 → 0 |
| AUD-MAP-781F04CA2526 / finish-preview | Desbaste do modelo atual. Calcular, desligar e religar prévia | 106 passes, 3.783 pontos. Prévia ativa. Desligar oculta o ângulo e as passadas |
| UI-5A8164A57E9B / finish-view | No desbaste, setas direita e esquerda | −180 a 180, passo 1. A amostra percorreu 0 → 1 → 0 |
| AUD-MAP-781F04CA2526 / finish-lines | Desmarcar e remarcar passadas | Estado acompanha showpath. No clássico o centro não era alcançável até rolar. As imagens open e scroll-finish-lines conservam a diferença |

Os [controles compartilhados](../../../../src/cam/rotary/rotary-surface-ui.js#L248) foram observados no desbaste. Acabamento, reedição, arraste e limites da escala continuam abertos. [Traçado](../../../../src/cam/rotary/rotary-trace.js#L258). Casos relacionados RUN-BB3A4BD6E5D4, RUN-83C46DCC5E80, RUN-9AA86969C502, RUN-8554263D5E4B. Os roteiros antigos completos não foram executados nesta inspeção. Preservar suas demais asserções. Relatório `artifacts/131/preview-controls/reference/report.json`, SHA-256 e93e49695d2f6625ef08b7571ae39295352c63254f8c30be878464de3eea78b8.

## Retorno no pós-processador

[Coletor](../../../../tests/parity/retract-visibility.cjs) · executar com `--probe` ou sem argumentos em diretório novo. Usa a [fixture sintética de RUN-50896889D5CB](../../../../tests/browser/safe-retract-browser.cjs#L11-L16) em memória, sem handle, em contexto descartável. Não usar arquivos de usuários. Há possibilidade de recuperação automática temporária no próprio contexto. Entrada pela alternativa do navegador sem showOpenFilePicker. Abrir Position.ofcam, recalcular Face, fechar o diálogo após sucesso, abrir saída em Mach3. Conferir Z6.000 e método clearanceHeight. Escolher G53 somente com opção habilitada.

- [x] UI-25404167DCC0 / post-retract-measure. Verificação opcional inicialmente desligada. Registrar aviso de ausência de leitura, habilitar somente a apresentação do campo e desfazer.
- [x] UI-3122DB0C5D2F / post-retract-zero. Inicialmente oculto e desabilitado, visível e habilitado somente no estado opcional medido. Valor sempre vazio. Desativar a verificação oculta e desabilita novamente.
- [x] UI-87BD9A16397D / post-retract-confirmed. Apenas visibilidade e alcance. Declaração desmarcada em todos os estados. Não clicar. Voltar a clearanceHeight.
- [ ] Nenhuma validação de medição física ou aceitação de segurança. Não emitir, pré-visualizar, transferir ou usar código NC para esta prova. [Regras de exibição](../../../../src/postprocessors/retract-ui.js#L82-L100). As demais modalidades e recusas do pós continuam pendentes. Relatório `artifacts/131/retract-visibility/reference/report.json`, SHA-256 fcd0bcf9a5f8f58536b7c06bf7c925a929ad405a3175063eddaeb8f9e8832853.

## Próximas verificações

- [ ] UI-E3D4C8D7CF62 / asm-new-auto e UI-DC9446325B30 / asm-auto. [O portátil não comprova o vínculo de desktop](../../../../src/assembly/assembly-ui.js#L128). Separar a prova de contrato com dados sintéticos da entrada real do ambiente integrado. Não abrir projetos reais nem alterar SolidCraft ou OficinaCAD.
- [ ] Repetir as rotas no Windows e WASM do porte. Cobrir estados alternativos, traduções, seleção, teclado, gestos, efeitos e resultados. Não promover nem aceitar F0 com lacunas. Em divergência, preservar o lote já verificado e descartar a inferência indevida, sem ajustar os oráculos.
