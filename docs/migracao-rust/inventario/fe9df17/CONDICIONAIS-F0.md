# #131 · F0, campos dependentes do modelo e da máquina

**15 condições restantes no grupo de 43** após [EXIBICAO-F0](EXIBICAO-F0.md) e esta prova de mais quatro campos. Quadro de referência parcial, sem aceite de implementação, segurança, usinagem ou das demais variantes. A contagem exclui um seletor de arquivo propositalmente oculto já documentado. As ações dos campos localizados ainda exigem confirmação própria. A relação original não foi editada.

## Execução reproduzível

[Coletor](../../../../tests/parity/conditional-review.cjs) sobre [fe9df17](https://github.com/gitalexcampos/oficina-cam/tree/fe9df17bdc9875d3366f924650b79fb10d4da0c5), pacote portátil, Edge 159.0.4402.78, clássico 1440 × 900, tablet paisagem 1024 × 768 e retrato 768 × 1024, pt-BR e DPR 1. Toque emulado nos tablets. Rede bloqueada, contexto descartável por rota e modo. Como no original image-layout-portable.cjs L9, a bancada simula ausência de showOpenFilePicker e showSaveFilePicker para observar o seletor de arquivo HTML. Sem validar a outra API. Sem envio de formulário de máquina, declaração de medição, confirmação de ponta ou preparação, gravação de projeto, percurso ou exportação.

Com o ambiente de [DIMENSOES-F0](DIMENSOES-F0.md), usar `node tests/parity/conditional-review.cjs --probe portrait finish` para observar isoladamente sem gravar, ou `node tests/parity/conditional-review.cjs` com pasta de referência nova. Relatório em `artifacts/131/conditional-review/reference/report.json` SHA-256 8a67cd42078fc8f3ebf595e3ce5c137926d042af25be1f315d53d5512cffc9ab. **12/12** contextos, **27/27** hashes PNG verificados. Ações, entrada, nome, valores, validade, limites, foco e retângulos no relatório. Uma captura nominal por rota, modo e estágio. O caso “form” da máquina tem campo vazio intencionalmente inválido, não aprovado para salvar.

## Evidências por ID

| ID | Percurso real | Estado e limites exigidos na comparação |
|---|---|---|
| AUD-MAP-B7183DA46E78/machine-a-jaws-gripDiameter · F5 | machine · sample → form. Configuração no clássico, Mais e Biblioteca no tablet, aba Máquina → Nova → rotativo → mandril → castanhas | No exemplo, 36 mm automáticos em campo oculto e desabilitado. Na nova ficha, Ø de aperto em mm, number vazio e inválido, 0,001 a 10000, step any, habilitado e atingível. Nenhuma declaração medida e revisão do projeto inalterada. [rotary-machine.js L170–204](../../../../src/cam/rotary/rotary-machine.js#L170) e [machine-library-ui.js L217](../../../../src/machines/machine-library-ui.js#L217) |
| UI-00A0D62685F9/step-drill-tip · F5 | step · selected → review → cancel. Importar closed-profile-hole.step, Furação simples, Geometria, abrir detecção, aguardar botão único, selecionar, revisar alturas e cancelar | Furo passante Ø20, G54 de 0 a −8, sugestão de ponta −8 mm, number, step any sem min/max no DOM. Comparar revisão e os quatro valores antes e após cancelar (stock-top/0/model-bottom/0). Estado oculto posterior retém −8. Sem confirmar. [app.js L2155–2217](../../../../src/app/app.js#L2155) |
| AUD-MAP-9DEA2C66AFA5/finish-depth · F5 | finish · depth. 4º eixo → contínuo → relevo (no menu Operações dos tablets), abrir bars.png, largura 60 e altura 2,4 mm, aceitar só a imagem como modelo e continuar | Altura radial em mm, number 2,4 sem min/max DOM, step any. Preparação não marcada. Seis nós de restante e prévia observados ocultos. [rotary-surface-ui.js L221–232 e L261–279](../../../../src/cam/rotary/rotary-surface-ui.js#L221) |
| UI-887A27D20B65/relief-samples · F4 | legacy · before → samples → cancel. Cópia sintética serializada com vínculo antigo de imagem, sem editor novo. Reabrir no início, modelo → atualizar com PNG → cancelar | Seletor Amostras no lado maior com 65, 129 e 257 habilitados, valor 129. Cancelar conserva dimensão, amostragem e revisão. O editor moderno não comprova esta rota. [heightmap-ui.js L35](../../../../src/images/heightmap-ui.js#L35) e [app.js L5167](../../../../src/app/app.js#L5167) |

## Entradas e testes preservados

- STEP do repositório, SHA-256 26ac05cd5bd938cbd4745b093ceb0ab9d279661eba00497c5e8628431782c9da. ARQ-ED1C5AFC55FC, `node tests/auto/geometry/closed-profiles.test.mjs` passou. Usa a mesma peça e no trecho L39–42 outra origem e outro topo. Não transportar o Z esperado entre os dois contextos. O script original executa também seus casos internos de geometria, simulação e G-code em memória. Não são resultados do porte.
- ARQ-857C18760514, `node tests/auto/rotary/rotary-machine.test.mjs` passou. A entrada 42 mm da estrutura da L11 não é o valor inicial deste formulário.
- PNG sintético 96 × 64, SHA-256 9304d97b3d2d67fa9babd86196b606796542afe7fad204961be631338d02fb52. RUN-B0937269D9DF L40–60 e RUN-7B6E6C0C99A6 L68–81 orientam a prova sem executar os fluxos integrais nem encerrar os respectivos IDs. A forma de criar a cópia desvinculada segue o segundo script. A imagem é sintética e a malha inicial vem do exemplo integrado.
- Não reescrever as expectativas anteriores. Em caso de falha, manter a prova e descartar apenas o contexto do ensaio. Nenhum arquivo de usuário. As diferenças de rodada inicial foram sincronização de montagem da lista STEP e acesso pelo menu recolhido de operações no tablet. Ajustou-se apenas o roteiro novo.

## Ainda sem a condição visível

- [ ] asm-new-auto e asm-auto dependem da integração desktop.
- [ ] finish-restLimit, finish-useRest e finish-prepasses exigem contexto de desbaste ou restante elegível.
- [ ] finish-view, finish-preview, finish-lines, wrap-show, wrap-view e rotary-group dependem de contexto rotativo e resultado qualificado.
- [ ] sim-region requer montagem e simulação ativa. post-retract-measure, post-retract-zero e post-retract-confirmed têm pré-condições de programa e segurança próprias. Rastrear individualmente sem afirmar medições ou liberar a saída.
