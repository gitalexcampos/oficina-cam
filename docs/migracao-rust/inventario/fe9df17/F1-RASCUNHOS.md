# F1 · Rascunhos, revisão e escolha da ferramenta

[Execução e revisão testada](EXECUCAO.md) · [Critérios por fase](FASES.md) · [P20](ROTAS.md) · [FRT-09 a 11](FACE-ROTAS-F0.md)

Referência `fe9df17bdc9875d3366f924650b79fb10d4da0c5`. Abrange as transições de P20,
ESTADO-dirty e ESTADO-review, o efeito de edições estacionadas na seleção e o vínculo da escolha manual por operação.
O estado de comandos reside em [Program](../../../../native/project/src/program.rs).
Cada configuração de cada aba tem seu próprio editor, sua [Shelf](../../../../native/project/src/drafts.rs)
e suas [PlungeChoices](../../../../native/project/src/drafts/plunge.rs). O host fornece o contexto e os eventos.
O código usa as dependências existentes do projeto e a camada comum de idiomas. A bancada usa Node, Cargo e Edge.

## Fontes e limites do contrato

- ARQ-040B48D243DB e ARQ-0726ED6082EE. A árvore mostra os rascunhos novos, com contagem separada da linha em edição.
  Uma edição salva estacionada bloqueia reordenação e recálculo. Para avaliar a sequência selecionada contam as edições
  estacionadas das linhas escolhidas. A edição ativa alterada bloqueia a saída da sequência. A restauração verifica ID,
  família, duplicata, rotação, estados e limite de 20. As cópias retêm entradas e descartam o resultado e a autorização.
  O contrato recebe campos já decodificados. A leitura integral do formato, a barreira v54, a geometria e a recuperação cabem a F4.
- ARQ-938F74B6D810 e app.js, startNewOperation e editOperation. Restaurar os padrões de passes,
  distinguir os furos ao preparar DXF, retomar Adaptativo 2D por Contornos e separar as variantes de Paralelo.
  A revisão da edição ativa reaproveita DraftChanges. Um rascunho retomado perde a prévia e continua pendente.
- [Revisão](../../../../native/project/src/drafts/region.rs) usa updateSetupParameters, reviewParkedRegion
  e o comando project-area-confirm. Uma mudança de zero mantém a confirmação do estoque. Material alterado revoga
  a autorização prévia. Geometria substituída exige revisão de todo rascunho estacionado, inclusive Chanfro.
  O domínio fornece o remapeamento e o aviso da entrada ou saída. Confirmar a região ainda exige novo cálculo.
- ARQ-9F707D60A262. Em Furação com fresa plana e Contorno 2D vertical, o host humano informa a seleção direta,
  o uso da biblioteca, o modo ou o ângulo de 90°. Use Selection::Other em eventos sintéticos e None para mudanças
  programáticas. A escolha é privativa da sessão, separa o rascunho de cada ID salvo e acompanha o cortador efetivo.
  Editar uma dimensão invalida a escolha, exceto ao completar manualmente uma ferramenta incompleta antes do primeiro uso.
  Revalidar a intenção para cada pedido. Apenas o host prepara o contexto do executor. F5/F6 verificam a geometria real,
  o percurso, o estoque, a colisão e a saída. A prova de estado não libera cálculo assistido de mergulho nem emissão NC.

## Provas

- [Casos](../../../../tests/parity/f1-drafts-cases.mjs), [funções originais](../../../../tests/parity/f1-drafts-oracle.mjs),
  [ensaios Rust](../../../../native/project/tests/drafts.rs) e [comparador](../../../../tests/parity/f1-drafts.mjs).
  O ensaio verifica a origem Git dos fontes, chama as funções de referência e executa os mesmos dados no Windows nativo
  e no Edge 159.0.4402.78 offline com WebAssembly. Foram 307 casos por alvo sem divergência. Uma sequência de dez estados,
  17 admissões ou recusas, 29 mudanças de configuração, 40 mensagens de rascunhos, 18 preparações, 64 retomadas,
  38 revisões e 100 sequências de mergulho. Nas 198 tentativas de mergulho ocorreram 153 recusas. Conferidas 15 mensagens
  distintas de recusa em dez idiomas, além da propagação de um aviso simulado de entrada pendente. O texto do aviso específico
  vem do domínio. Glifos e leiaute de cada aba ficam para a integração da interface.
- Evidências locais em `artifacts/131/f1-drafts-Q8PF1c/` e repetição com o comparador comum em `f1-drafts-wGujVX/`.
  SHA-256 de report.json `f4064c9becaf8c00a2ba481bb662768358613eb22b00639968a04546da744d2d`.
  Mesma saída de reference.json, native.json e web.json, SHA-256 `eec9b6d1b102d4a4acf4f36d4457df007ce0c2a28000afe8f1175b8c15ba8c62`.
  Cinco testes Rust locais cobrem também cópia, limite, descarte, isolamento e retirada da escolha.
- ARQ-ACBA4A450FB5. TST-DF32F4F13311 → setup_stock_and_geometry_are_different_transitions.
  TST-B0E376196804 → copies_are_inputs_and_never_carry_consent_or_results.
  TST-222975148A1F → the_twentieth_slot_allows_saved_edits_but_not_a_new_operation.
  TST-AA3EA559F52E mantém a prova de configurações empacotadas em F4.
- ARQ-5B4BB63E5040. TST-C85180B7850D, TST-3A2CEAD5C2B6, TST-D5119D854F88 e TST-66AA86628B61
  → operator_choice_stays_in_its_live_setup_and_operation, manual_entry_may_complete_one_trusted_field_until_first_use
  e grupo plunge. O restante da suíte e os efeitos de geração e NC permanecem em F6. Os 15 testes JS dos dois arquivos passaram.
- RUN-CA45B9BBFB2E passou no portátil de referência nos três layouts. Abrir a operação, estacionar, retomar, calcular,
  adicionar, editar, descartar e recuperar o programa original produziu a mesma saída antes e depois. O teste usa também
  chamadas internas, estados injetados e troca de aba e configuração. Os eventos de toque são emulados.
  No Rust a comparação deste lote cobre as decisões, sem atribuir os cliques desse teste ao egui ou a um dispositivo físico.

Com o ambiente isolado de [EXECUCAO](EXECUCAO.md), execute na raiz e interrompa ao primeiro erro.
A comparação usa uma pasta nova. Em divergência, preserve os dados e volte à última revisão verificada, sem substituir a referência.

```powershell
node --test tests/auto/projects/operation-drafts.test.mjs tests/auto/safety/flat-drill-consent.test.mjs
node tests/browser/operation-drafts.cjs
cargo test --locked --offline --manifest-path native/project/Cargo.toml --target-dir artifacts/131/project-target --test drafts -j 2
node tests/parity/f1-drafts.mjs
```
