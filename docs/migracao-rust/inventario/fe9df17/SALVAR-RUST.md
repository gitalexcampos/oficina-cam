# Salvar projeto · primeiro download sem vínculo

[Origem e percurso](SALVAR-F0.md) · [Projeto](PROJETO-RUST.md) · [Testes](TESTES-F0.csv) · Referência `fe9df17bdc9875d3366f924650b79fb10d4da0c5`.

## Contrato do projeto

A camada `native/project/src/portable.rs` recebe uma operação confirmada, sessão, revisão e resposta do prompt. A preparação não toca no documento. O cancelamento devolve ausência de pedido. A emissão consome o pedido e entrega uma cópia à fila de recuperação somente após o adaptador aceitar a solicitação de download. O término exige a mesma sessão e confirmação da gravação da recuperação. Se a revisão avançou, a sessão continua suja. O recibo se refere à cópia solicitada. Ele não autoriza substituir o título de uma edição posterior nem afirma a gravação de um arquivo no disco.

A sugestão de nome aplica o recorte UTF-16 e a extensão do portátil. A validação do título interno continua sendo a do projeto v2. O recorte só aceita o documento do exemplo XYZ na bancada. Diálogo de sistema, arquivo vinculado, Tauri, abas concorrentes, escolha de outro destino, salvamento posterior, autosave temporizado e retomada após reiniciar o navegador ficam em aberto.

| Origem preservada | Caso Rust em `native/project/tests/portable.rs` | Cobertura e limites |
| --- | --- | --- |
| ARQ-D84FC9217104 L16–21 · AST-3A588BCDC495, AST-CFC418F78D88, AST-E4C3DFE95FDB, AST-488F4E520811, AST-16B618919396 | original_filename_cases | Cinco expectativas de nome do arquivo no JS, incluindo corte. |
| GRP-AF9A6E2FFD06, GRP-2AE84D119ADB · SAVE-04 | no_save_on_cancel_or_invalid_name | Cancelar, branco, BOM, controles, limite do título em UTF-16. Pendente o caso com seletor. |
| GRP-DA5858984280 · SAVE-05/06 | preserve_title_and_request_bytes_before_recovery | Nome interno distinto do nome de arquivo, bytes do original, ordem e revisão. Não cobre a fila de autosave completa. |
| TST-DED881D64CEE, TST-38FEEB905609 · GRP-E3022AFA87CC, GRP-4A828AD88CBC | no_receipt_on_rejection_or_session_change | Rejeição do download ou da recuperação e troca de sessão. As provas de concorrência com arquivo permanecem nos testes de origem. |

No Windows, após as coletas F0 descritas em [Projeto](PROJETO-F0.md), execute os comandos na raiz experimental.

```powershell
cargo test --offline --locked --manifest-path native/project/Cargo.toml --target-dir artifacts/131/project-target --features host --test portable --jobs 2
node tests/auto/projects/project-persistence.test.mjs
node tests/auto/projects/project-writer.test.mjs
```

Resultado local de referência · 4 testes Rust aprovados, persistência JS aprovada, 5 casos do gravador JS aprovados. Mantidos os arquivos de teste JS de origem. A equivalência gráfica e o fluxo completo de arquivos continuam sem aceite. O módulo é experimental e não altera a inicialização, o armazenamento nem o formato da edição pública.
