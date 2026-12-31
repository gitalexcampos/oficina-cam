# #131 · Calcular sem editar o diâmetro

[F0 e oráculos](DIAMETRO-INICIAL-F0.md) · [Contrato](../../../../native/project/tests/initial_face.rs) · [Bancada Windows](../../../../native/ui/tests/command.rs) · [Comparador web](../../../../tests/parity/default-check.cjs) · [Comparador de quadros](../../../../tests/parity/default-diff.cjs)

**Paridade restrita à inclusão em memória do exemplo congelado. Quadros divergentes.** Portátil fe9df17bdc9875d3366f924650b79fb10d4da0c5. Exemplo XYZ, Faceamento, Ferramenta, Ø4 intacto. As medidas usam os três tamanhos da F0, pt-BR, escala 1. Nenhum teste usa imagens do manual.

| ID | Entrada de origem e verificação dirigida | Evidência |
|---|---|---|
| D4-02 | Ferramenta sem edição. Não confundir com o usuário digitando 4 ou voltando a 4. Rejeitar edição explícita, inclusão direta, cópia nominal e reabertura de Ø4 no inspetor | initial_diameter_never_authorizes_edit_pending_add_copy_or_reopen, initial_failed_preview_and_a_subsequent_edit_do_not_enable_the_initial_command |
| D4-03 | Clique em Calcular da posição inicial. Documento, estado pendente, 48 parâmetros, 146 pontos, 147 movimentos, 293 segmentos, coordenadas e categorias, 221,7826870151464 segundos | initial_calculation_and_add_match_the_three_offline_references e teste interno de face_host. Rascunho e movimentos verificados no adaptador de projeto. Na interface, saída binária da prévia, mensagens e tempo |
| D4-03-P | Medir a projeção de novo. O raio altera o enquadramento. Usar câmera e estoque, com os coeficientes XY zerados na entrada | default-projection.cjs, initial_projection_matches_both_path_passes_and_model. Nos três formatos, modelo e dois lotes 220/73 com estêncil 1/2 conferidos contra os coeficientes da main. As seis telas repetidas na própria F0 coincidiram |
| D4-04 | Adicionar após o cálculo, verificar OP1 pronta selecionada, próxima 2, inclusão, percurso retido, aviso, total e documento v2 com 114174 bytes | Windows egui_kittest com GPU fora da tela nos três tamanhos e seis casos Edge 159.0.4402.78 com WebGPU ou WebGL2. Ação no centro de cada botão. Em tablets Edge o toque foi emulado |
| D4-V | Sem máscaras. Contar diferenças RGBA em Ferramenta, prévia, operação incluída | 27 de 27 comparações reprovadas no lote default-check. As regiões sem controles portados permanecem incompletas. O foco na aba Ferramenta ainda não existe na bancada |

## Reproduzir

Manter o arquivo da F0 e resultados anteriores. Usar nova área de ensaio para repetir medições. Sem dependências novas. Parâmetros da bancada em EXECUCAO e JANELA-RUST.

1. Reusar `default-face/reference` e `default-projection/reference`. Manifestos SHA-256 `9ce2afb77b64a6a6b2aab7ad08d2686b43f2dd8497267f58271745e6a08153ca` e `2293df26abcaed987c0eb83f7759721dc1cf375007fb1897c3e7632ad617678a`.
2. Testar native/project com timing, alvos lib e initial_face filtrados por initial. Repetir com host. Reexecutar add_operation e facing_project com timing. Três testes novos em cada configuração e sete de controle passaram.
3. Compilar command_web com inspector-save e wasm-bindgen 0.2.131 em artifacts/131/default-check. Executar `node tests/parity/command.cjs --scene --status --default-face --measure`. O teste prepara também as entradas de Windows, sem fornecer respostas à interface. O arquivo report.json tem SHA-256 e401790b3537b9cca7a65b4b80c2e6ba9fb1d0fa5ba1a7f36f73036fbbf2f3fc.
4. Definir OFICINA_DEFAULT_FACE, OFICINA_GUIDES e OFICINA_OVERLAYS como 1, com OFICINA_UI_EVIDENCE apontando a artifacts/131. Executar `cargo test --offline --locked --manifest-path native/ui/Cargo.toml --features inspector-save --test command`. Quatro testes passaram. O teste histórico edit_tab_and_calculate desvia para verify_default_face antes do campo quando OFICINA_DEFAULT_FACE está definido.
5. Executar `node tests/parity/default-diff.cjs --measure` para medir. Sem --measure, o critério é igualdade total. visual.json tem SHA-256 c7c276c9018eaaa507f19953696b9b8228dec1bf3be2901cd13ee6be11b879bf. Pares sem redimensionamento, main à esquerda, no mesmo diretório.

Ainda faltam abertura completa em egui, janela com interação real, equipamentos físicos, salvar para esse diâmetro, NC, simulação e os demais valores. Não há autorização de máquina. Para retornar, retirar a entrada de cálculo inicial da bancada local junto com o incremento de projeto. Nenhuma mudança de arquivo existente, distribuição ou dados permanentes.
