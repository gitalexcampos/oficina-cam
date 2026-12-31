# #131 · Rastreio complementar dos testes de entrada

Referência fe9df17bdc9875d3366f924650b79fb10d4da0c5. Este anexo é complementar a [TESTES-F0](TESTES-F0.md), [SETAS-DIAMETRO](SETAS-DIAMETRO.md) e [RETORNO-DIAMETRO](RETORNO-DIAMETRO.md). As linhas anteriores e a suíte original permanecem intactas. Não somar testes de ponteiro como conversão de um teste de teclado.

| ID original e trecho | Contraparte e alvos | Cobertura, lacuna e aceite |
|---|---|---|
| RUN-97445CDA9136 · tests/browser/unit-fields.cjs L45–50 e L68–78 | [edit_and_tab](../../../../native/ui/tests/tool.rs#L182), Windows. D4-S0…S4 adicionais em Windows e WASM | Parcial. Expressão 1/4 in, conversão para 6,35 mm, setas, divisão por zero e limite inferior. Não confundir ponteiro após Tab com teclas. Reproduzir cenário original em polegadas, max=6, recusa de 6,45 e ArrowDown até 6, precisão, troca de unidades e formulários dinâmicos |
| ARQ-3257A30D8967 / GRP-F0593DBC172A · tests/auto/core/operation-editing.test.mjs L456–472 | [draft.rs](../../../../native/src/editor/draft.rs#L58) e D4-E0…E5, D4-S0…S4. Windows, WASM WebGPU e WebGL2 | Parcial. Volta ao valor inicial, alteração externa e pendência após cálculo em níveis distintos. O roteiro das setas mede revisão, projeto alterado e disponibilidade de Adicionar. Não prova diretamente draftPending interno. Reproduzir feed=951 nas seis operações e diálogo de confirmação |
| ARQ-8A3E00B029EE / TST-D6B3CC45792C e TST-1EBE498DC51B · tests/auto/ui/unit-fields.test.mjs L7–42 | Nenhum substituto completo nos dois alvos | Em aberto. Conferir classificação de cada unidade e painel dinâmico antes de aceitar qualquer um dos IDs |

Ver [DIMENSOES-RUST](DIMENSOES-RUST.md) para os IDs específicos do visor. Manter órfãos e omissões em aberto mesmo se os testes dirigidos estiverem verdes.
