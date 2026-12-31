# F6 · Limites XY do detalhe por peça

**Recorte independente, sem aceite da simulação.** Fonte [fe9df17, assembly-simulation.js L6–15](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/assembly/assembly-simulation.js#L6-L15). [Entrada real da referência](REGIAO-F0.md). [Módulo Rust](../../../../native/src/cam/assembly_region.rs) e [casos Rust](../../../../native/tests/assembly_region.rs). O módulo só depende do modelo e de raios de corte resolvidos. Não inicia tarefas, não envia instruções e não abre arquivos.

O ID vazio conserva o bloco inteiro. Peça ausente ou divergência exata em X, Y ou Z produzem InvalidLayout antes da avaliação dos perfis. Ao integrar, manter a chave assembly.invalidLayout da referência. A primeira peça com o ID solicitado determina a janela. Incluir na expansão todos os raios, mesmo de operações que cortam outras peças. Margem mínima 0,5 mm. Um resultado avulso fornece um raio, um programa vazio fornece zero raios. A saída [x0, x1, y0, y1] pode orientar a grade e o visor, nunca a exclusão de operações. Os limites respeitam o modelo sem margem adicional. A validação de grade permanece separada.

## Testes e rastreio

[Origem](../../../../tests/auto/assembly/assembly-simulation.test.mjs#L32), ARQ-FAB521FA2229, e [CSV estático](TESTES-F0.csv). Manter o teste JS integral.

| Origem | Caso Rust | Contrato |
|---|---|---|
| AST-D39223DDAF0E | second_includes_the_larger_tool | Plana Ø4 e esférica Ø2, peça second, limites 249, 273, 79, 103 |
| AST-D6AF56E65464 | first_clips_to_the_model | Peça first, início zero |
| AST-568098169376 | whole_stock_needs_no_profile | ID vazio |
| AST-02A55B294FA3 | missing_part | Recusar ID inexistente |
| AST-FEFE92D6897A | invalid_dimensions_precede_profile_resolution | Recusar alteração de 400 para 401 antes dos perfis |
| Complementares | empty_program_radius_floor_and_first_matching_part | Programa vazio, raio inferior ao piso e primeira ocorrência |
| Complementares | standalone_result_and_viewport_ignore_extra_margins | Resultado simples e integração com Stock::corners em caso sintético |
| Complementares | profile_errors_and_non_finite_values_are_not_silenced | Propagar erro e NaN para validação posterior |

- [x] `node tests/auto/assembly/assembly-simulation.test.mjs` passou em JS. A prova de F0 confirmou o fluxo da referência e mediu a região 0–72 em X e Y. A prova Rust do visor usa uma entrada sintética com esses limites e margens adicionais para distinguir o uso da janela.
- [x] `cargo test --offline --locked --manifest-path native/Cargo.toml --test assembly_region` aprovou 8/8 no Windows. `cargo check --offline --locked --manifest-path native/Cargo.toml --lib --target wasm32-unknown-unknown` passou. A compilação não comprova execução no navegador.
- [ ] O contrato parte dos raios finais de [cutterProfile](../../../../src/tools/cutter.js#L336). Não substituir todas as ferramentas por diâmetro/2. Faltam o adaptador completo, validação da grade, remoção, deslocamentos, retorno de câmera integrado, tradução, segurança, NC e a entrada Rust pelos dois hosts. As demais asserções de ARQ-FAB521FA2229 e seus grupos continuam abertas. Nenhum aceite de F6. Recuo limitado a deixar o módulo isolado, sem conectar a saída.
