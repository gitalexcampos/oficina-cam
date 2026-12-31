# #131 · Orientação do detalhe XYZ

F3 e F6 em andamento. Referência `fe9df17bdc9875d3366f924650b79fb10d4da0c5`. Em `src/app/app.js:2613,3168`, 3D, Topo e Lateral aplicam o ângulo do eixo X da origem, zeram o giro em tela e mantêm pan e zoom. Ajustar chama o gerenciador de fixações e restaura somente a projeção.

- [x] `native/src/editor/view_preset.rs` recebe o ângulo de trabalho já resolvido e usa a projeção da cena. `cargo test --offline --locked --manifest-path native/Cargo.toml --test view_preset --test region_view --test guides` aprovou 3 + 6 + 3 casos de orientação, troca de região e projeção. A verificação de produto vetorial e sentido da tela vem das linhas 26–27 de `tests/auto/core/zero-axes.test.mjs`. O restante desse teste abrange geração de operações e exportação e ficou fora deste recorte. `node --test --test-name-pattern "grid, stock, regional bounds" tests/auto/ui/viewport-layers.test.mjs` aprovou o caso de limites e guias da referência.
- [ ] Ligar botões e comprovar por interação na bancada nos três layouts. Não estender o resultado a ajuste de fixações, eixos rotativos, cena da máquina, perspectivas distintas ou restauração de projeto.
