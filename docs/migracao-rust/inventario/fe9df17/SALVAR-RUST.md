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

## Primeiro lote · egui + transporte

`inspector-save` estende [Tempo](TEMPO-RUST.md) só para o primeiro Salvar do Faceamento calculado 6,5 no portátil sem vínculo. `native/ui/src/project_save.rs` desenha botões com papel acessível. `examples/command_support/save.rs` recebe o documento confirmado, emite o pedido e valida o recibo. Os identificadores locais de sessão e revisão são sentinelas da bancada de uma sessão imutável após inclusão. Não reproduzem a numeração interna do JS. `examples/command_web.rs` transporta o pedido para `tests/parity/save-host.js`. Ele usa o prompt e o download do navegador, reaproveita temporariamente o gravador e o adaptador IndexedDB de origem. Nenhum seletor de produção, permissão persistente ou arquivo externo. Mesmas dependências já fixadas, Segoe UI Semibold do sistema sem redistribuição.

- [x] SAVE-01 a 03, parcialmente. Clique de mouse no egui Windows sem janela e toque emulado no Edge. O perfil clássico usa mouse nas duas plataformas. O botão Salvar atua depois de calcular e adicionar. A abertura de Projeto nas duas dimensões de tablet conclui por clique ou toque. Pendente a matriz completa de teclado, foco, leitores e toque real.
- [x] SAVE-04. Cancelar e conservar o foco, o conteúdo e a indicação de alteração. O navegador iniciou sem recuperação do exemplo e não recebeu download no cancelamento. Não houve inspeção visual do diálogo do sistema nem sequência Shift+Tab até Abrir.
- [x] SAVE-05 a 06, parcialmente. Windows verificou 3 sequências com adaptador de teste em memória. No Edge 159.0.4402.78, 6 sequências com WebGPU e WebGL2 sem API WebGPU nos mesmos três formatos. O documento ativo, o fluxo de download do navegador e a recuperação de 114182 bytes coincidiram com o SHA-256 `09bb77e1db5e9f105d70400233dad1e91a6ee7d1ec097e0e4c354d9d2d317dee`. Uma nova aba na mesma origem, aberta depois de fechar a anterior, leu o índice e o slot. Uma nova instância Rust só admitiu a operação 1 em estado pendente de recálculo. Esse controle não exercitou a tela de reabertura. A prova termina no primeiro recibo, sem ativar autosave ou anunciar sua disponibilidade. Botão após sucesso, título visível e barra final continuam pendentes.
- [ ] 24 de 24 comparações de tela e de botão falharam no RGBA estrito. No instantâneo antes do clique, 662–666 pixels divergentes em 3186 no botão clássico, 724–728 em 6336 nos tablets. Depois de cancelar no tablet, os 6336 pixels diferiram. O primeiro lote revelou **regressão do porte** no enquadramento ao abrir Projeto. A cena continuou sob o painel lateral. Deve ser reprojetada no espaço restante de 696 × 638 ou 440 × 894. Não aceitar como mudança de desenho.

Lote histórico do commit local `7b877e1` em `artifacts/131/save`. Relatório funcional `b03a2ba3922cd346c7f8c4088d5d29d637b10aa887e742ae642a2c1b9929e0cd`, visual `284ad3561d287647d67f3a019061df65d497fb9ab9117be1b37231dab067fd99`, WASM `987dc18eecbae6256a2aef19b622256cd8001ad089d3b3892a5509f05f353902`. Pares sem máscara [Windows](evidencia/Oficina-CAM-131-Salvar-classic.png), [WebGPU](evidencia/Oficina-CAM-131-Salvar-landscape.png), [WebGL2](evidencia/Oficina-CAM-131-Salvar-portrait.png). A esquerda é a main em execução. À direita, áreas vazias identificam trabalho de interface que ainda falta.

Com o ambiente de [Tempo](TEMPO-RUST.md) e entradas da F0, usar uma cópia experimental limpa por lote. A opção `--measure` registra deslocamentos. A última execução deve reprovar enquanto restarem diferenças.

```powershell
node tests/parity/command.cjs --scene --status --save --prepare
cargo test --offline --locked --manifest-path native/ui/Cargo.toml --features inspector-save --test command --jobs 2 -- --nocapture
cargo build --offline --locked --manifest-path native/ui/Cargo.toml --features inspector-save --example command_web --target wasm32-unknown-unknown --jobs 2
wasm-bindgen --target web --out-dir artifacts/131/save-fit --no-typescript native/ui/target/wasm32-unknown-unknown/debug/examples/command_web.wasm
node tests/parity/command.cjs --scene --status --save --measure
node tests/parity/save-diff.cjs --measure --compare
node tests/parity/save-diff.cjs
```

Retorno local pelo recurso anterior `inspector-time`. O portátil, a PWA e o desktop distribuídos não foram tocados.

## Segundo lote · coluna do painel e aviso sem arquivo

Corrigida a regressão do enquadramento da bancada. A árvore em `src/ui/tablet.css` ocupa `min(328px,46vw)`. A cena agora ajusta o retângulo e reprojeta modelo, linhas e trajetórias quando a árvore aparece. O aviso inicial de recuperação usa o estado sem arquivo de `#project-autosave-status` e o texto da mesma edição da main. Não há confirmação de gravação indevida. Ensaios com o roteiro acima no diretório `artifacts/131/save-fit`.

| Tela a 1× | Retângulo raster, x y largura altura, antes de salvar e após cancelar | Par sem redimensionamento |
| --- | --- | --- |
| Clássico 1440 × 900 | 260 188 1180 683 | [Windows](evidencia/Oficina-CAM-131-Painel-classic.png) |
| Paisagem 1024 × 768 | 328 100 696 638 | [Edge WebGPU](evidencia/Oficina-CAM-131-Painel-landscape.png) |
| Retrato 768 × 1024 | 328 100 440 894 | [Edge WebGL2](evidencia/Oficina-CAM-131-Painel-portrait.png) |

O retângulo esperado vem de `#view` em `ref-*/07-committed.json`, arredondado para rasterização. Mantêm-se os valores CSS fracionários originais no clássico. As 18 verificações dessas dimensões passaram, além das três sequências Windows em memória e das seis no navegador com nova aba e hash idêntico ao primeiro lote. Os dois testes Rust dirigidos de comando passaram. Resultado estrito do comparador sem `--measure` continua 1, falha visual em 24 de 24 telas e botões. Na cena em si antes do clique, há 210434 a 455478 pixels diferentes conforme o alvo, incluindo ferramentas e legendas ausentes. Na caixa do texto sem arquivo há 1998 a 2095. A correção da largura não fecha fidelidade. Sem tolerância adicionada.

SHA-256 do segundo relatório funcional `d171f50e05b845addddf5108c08aadf43a49e3657c3a2e46d534bdcf122b0fe8`, visual `b0ef1b17e928b38fb7bf04692a7066a9291e6051f125ca2ba8135ddff58d898a`, WASM `dac543a4bef9c361cdfea6e4ec985d52147e88eebd38fb131786fcd0bf53110a`. Para reproduzir o primeiro lote na revisão anterior, o diretório de saída era `artifacts/131/save`.
