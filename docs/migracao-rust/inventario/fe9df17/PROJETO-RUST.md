# F3 experimental · Persistência em memória do exemplo XYZ

[Referência fe9df17bdc9875d3366f924650b79fb10d4da0c5](https://github.com/gitalexcampos/oficina-cam/tree/fe9df17bdc9875d3366f924650b79fb10d4da0c5) · [Oráculo JS](PROJETO-F0.md) · [Prévia](PREVIA-RUST.md) · [Crate](../../../../native/project/Cargo.toml) · [Testes](../../../../native/project/tests/facing_project.rs)

**Resultado do recorte.** Quatro testes dirigidos passaram no Windows. Nos três perfis, os seis estados comparados em memória para Ø6,5 mantiveram os bytes dos respectivos documentos de referência. A cópia nomeada também coincidiu com o download anterior do aplicativo. O fluxo de Ø6,35 foi conferido estruturalmente, sem um documento do produto que comprove os bytes dessa variante. Na execução normal, todas as transformações ocorrem em memória. Uma execução adicional autorizada do teste criou três arquivos sintéticos novos para comparação externa. Nenhum projeto anterior foi sobrescrito. A aceitação de F3 continua pendente.

## Entrada e fronteiras

A crate isolada oficina-project-probe exige a amostra sintética before do projeto de versão 2, com Faceamento já selecionado, Ø4, sem operações gravadas e sem fixações. O controle de entrada fica em [fixture.rs](../../../../native/project/src/fixture.rs). A referência de entrada é exclusivamente o SHA-256 `8019e9e329b7cd9b9e2f812f5446b579f692a78296b86984c749b10a4e469c08`. Os três perfis têm os mesmos bytes. O estado initial corresponde a outra operação e é recusado. O código da biblioteca não lê arquivos de oráculo, hashes de saída, dados pessoais, configurações do host ou perfis do produto.

A verificação de identidade delimita o ensaio. Ela não autentica projetos nem substitui um leitor geral. O controle de versão, o limite original de 64 MiB e a recusa de cópias incompatíveis atuam antes de devolver o estado. O exemplo aceita apenas os dois diâmetros de comando exercitados, 6,5 e 6,35 mm. O fluxo preserva a ordem, os nomes e os valores dos campos dessa amostra, com ordenação específica dos parâmetros ao confirmar. Uma mudança no arquivo de entrada, no host ou no contexto de operação exige nova qualificação.

## Contrato da biblioteca

1. `Example::from_before(bytes)` verifica a entrada e a estabilidade da ida e volta. `example.draft()` devolve uma cópia privada independente. O chamador conserva a origem imutável.
2. `draft.edit_diameter(valor)` altera o parâmetro, o sinalizador pending e o nome e diâmetro no retrato da ferramenta. O identificador de biblioteca default-flat-4-15, a haste Ø4 e o identificador project-tool-0 seguem distintos. Ver src/app/app.js L4501–4521.
3. `draft.preview(calculate)` chama a função do host para o recorte atual. FaceInput carrega o modelo, a máquina, a lista de fixações e os 48 parâmetros ativos. Dos 53 do rascunho, saem adaptiveFineStep, adaptiveHelixDiameter, adaptiveLoad, adaptiveRampAngle e contourHeight. O teste entrega os campos ao cálculo Rust existente flat_face_preview, exige 147 movimentos e 293 fragmentos e descarta o resultado gráfico. O sucesso do callback é uma responsabilidade do host. A biblioteca não certifica o percurso nem autoriza usinagem. Sem edição pendente ou com erro do cálculo não há objeto de prévia. O empréstimo do rascunho impede alterá-lo entre uma prévia e sua confirmação.
4. `preview.confirm()` cria a primeira operação selecionada em uma nova estrutura, copia o número da ferramenta e usa holderDiameter e holderLength da máquina. Os 50 parâmetros persistidos ficam na ordem da referência. O rascunho deixa de estar pendente. Ver src/app/app.js L1276–1296, src/machines/machine-tool.js L1–8 e src/projects/project.js L1010–1020.
5. `confirmed.named_copy(nome)` produz bytes UTF-8 da cópia sem alterar o documento confirmado. A validação do nome considera 120 unidades UTF-16, vazio e controles conforme projectText. O nome é um valor interno do documento, sem permissão de acesso ao sistema de arquivos.
6. Para reabrir, reconstruir um host a partir de before e chamar `host.reopen(&bytes)`. A máquina e a lista de fixações devem coincidir com o host de confiança. A cópia precisa reproduzir a estrutura permitida inteira, em ordem e bytes, inclusive modelo, T1, unidades, origem, pós, vista e parâmetros. Essa condição é mais estrita que a leitura JS e vale apenas para a bancada. O retorno PendingRecalculation expõe o ID da operação e os bytes, sem trajetória ativa. Não se assume recálculo pelo simples fato de abrir uma cópia válida.

## Evidência por estado

Os testes comparam bytes após cada transformação, sem obter parâmetros do documento esperado. O script de referência registrou `2470cfc4e5e839dc21f517d41e8f405cc49d389e4b70eee648bd349da525cb08` como SHA-256 de report.json. Em artifacts/131/project-oracle/sample, os arquivos têm prefixos classic-, landscape- e portrait-. São perfis da referência F0. A execução Rust aqui é sem UI.

| Etapa | O que foi verificado | SHA-256 |
|---|---|---|
| before | Admissão e ida e volta intactas | `8019e9e329b7cd9b9e2f812f5446b579f692a78296b86984c749b10a4e469c08` |
| typed | Ø6,5 e pendência da edição | `83dcc6769bb8f789c69847adec5b35ad7ae1fc18a9423d810bc0483fe09fc103` |
| preview | Cálculo bem-sucedido sem gravar operação | `83dcc6769bb8f789c69847adec5b35ad7ae1fc18a9423d810bc0483fe09fc103` |
| committed | Operação 1, 50 parâmetros, Projeto CAM | `6cfad79e2c04e04eb66695b41159829e3d8252dc93bd3675b7b42821d9d01a1d` |
| opened | Cópia Controle131 reaberta e pendente de recálculo | `09bb77e1db5e9f105d70400233dad1e91a6ee7d1ec097e0e4c354d9d2d317dee` |
| recalculated | Recálculo da prévia com os campos da operação reaberta, sem mudança dos bytes persistidos | `09bb77e1db5e9f105d70400233dad1e91a6ee7d1ec097e0e4c354d9d2d317dee` |

### Recálculo e prova cruzada

O teste recria a prévia em Rust após abrir a cópia em um host novo. A entrada vem dos bytes retornados por PendingRecalculation. A leitura usa operations[0].parameters, o modelo, as fixações e a máquina do documento reaberto. O teste exige 50 campos, verifica as duas dimensões do porta-ferramenta contra a máquina e encaminha os 48 campos restantes ao validador e ao cálculo de flat_face_preview. Nenhum resultado de referência alimenta o cálculo. Em cada perfil, os 147 movimentos deram 293 segmentos de exibição. Ordinais, categorias e coordenadas dos 293 segmentos coincidiram com a prévia Rust anterior à confirmação. O teste compara também o documento persistido após esse recálculo com a referência. A biblioteca continua devolvendo uma cópia pendente de recálculo, sem resultados ativos. A execução do cálculo após reabrir está no teste do host, fora do leitor.

O teste dirigido com exportação explícita passou em Windows, com três testes não selecionados. Em artifacts/131/project-oracle/candidate, classic-committed.ofcam, classic-opened.ofcam e classic-recalculated.ofcam têm respectivamente os hashes das três últimas linhas da tabela. Os três ensaios --candidate passaram. Cada ensaio conferiu os campos, a leitura e serialização pelo JavaScript da referência e o SHA-256 dos bytes de entrada. A igualdade entre os dois últimos arquivos é esperada porque a trajetória de exibição não é persistida. A cópia para o ensaio de abertura na UI é classic-opened.ofcam.

### Resultados e limitações

- draft_preview_commit_copy_and_reopen_match_separate_states passou. Comparou os 18 estados correspondentes e as três cópias anteriores de ref-*/demo.ofcam. Conferiu ainda a independência do rascunho original e do documento antes de renomear.
- another_command_diameter_and_copy_name_come_from_the_caller passou. Conferiu Ø6,35, nome alternativo, identidades, dimensões do porta-ferramenta e rejeição de nomes inválidos. Não equivale a editar uma operação gravada.
- reject_untrusted_input_or_failed_preview_without_mutating_the_draft passou. Conferiu documento inválido, operação de origem diferente, versão incompatível, ausência de edição, valores fora do recorte e erro do cálculo.
- reject_changed_host_mesh_tool_operation_and_cached_paths_on_reopen passou. Recusou divergências de formato, versão, máquina, fixação, malha, origem, pós, unidades, rascunho, operação, ferramenta ou dados de trajetória. As alterações foram feitas apenas nas cópias em memória.

A matriz de 237 mutações da referência JS continua independente. A recusa de um documento fora desta bancada não prova que o produto atual o rejeitaria. O vínculo ARQ-EBEB0D233A69 permanece aberto para sua fixture e seus casos próprios. Faltam a entrada pela interface egui, o ciclo completo de recálculo no aplicativo nativo, revisão de segurança, demais versões, rascunhos múltiplos, compatibilidade de importações, gravação atômica, recuperação, Tauri, PWA e dispositivos físicos. A experiência não altera .ofcam, #106 ou #109. Em caso de divergência, suspender apenas esta cópia e manter o fluxo original.

## Reprodução dirigida

Na raiz da worktree, com a referência local e o ambiente Rust isolado já preparados, conferir o manifesto F0 e apenas o alvo desta entrega.

```powershell
$env:CARGO_HOME = (Resolve-Path -LiteralPath 'artifacts/cargo').Path
$env:RUSTUP_HOME = (Resolve-Path -LiteralPath 'artifacts/rustup').Path
$env:PATH = (Join-Path $env:CARGO_HOME 'bin') + ';' + $env:PATH
$env:RUSTUP_TOOLCHAIN = 'stable-x86_64-pc-windows-msvc'
node tests/parity/project-oracle.cjs --verify
cargo test --offline --locked --manifest-path native/project/Cargo.toml --target-dir artifacts/131/project-target --test facing_project
```

Para conferir os artefatos já exportados, executar individualmente os comandos abaixo. O verificador requer acesso de leitura à worktree Git para checar o código de referência. O primeiro processo em ambiente restrito falhou antes de ler a candidata durante git diff. Os três comandos funcionaram na mesma worktree fora dessa restrição.

```powershell
node tests/parity/project-oracle.cjs --candidate sample classic-committed.ofcam
node tests/parity/project-oracle.cjs --candidate sample classic-opened.ofcam
node tests/parity/project-oracle.cjs --candidate sample classic-recalculated.ofcam
```

A exportação é opcional, exclusiva do teste e já foi realizada nesta worktree. O diretório candidate deve ser inexistente. O destino é fixo, os diretórios pais são conferidos por caminho canônico e cada arquivo exige create_new. Preservar a pasta atual mesmo em caso de falha parcial. Para reproduzir a criação em outra bancada com insumos já conferidos, usar uma sessão descartável com o mesmo ambiente Rust da prova anterior.

```powershell
$env:OFICINA_EXPORT_SYNTHETIC_131 = '1'
cargo test --offline --locked --manifest-path native/project/Cargo.toml --target-dir artifacts/131/project-target --test facing_project draft_preview_commit_copy_and_reopen_match_separate_states -- --exact
```

O lockfile e o workspace desta crate são próprios. O único vínculo local extra é oficina-parity 0.1.0, MIT, somente como dependência de teste para chamar o cálculo real. O alvo de compilação fica isolado. Não há dependência de UI nem instalação global.

## Dependências e licenças

serde_json 1.0.158, MIT OR Apache-2.0, fornece leitura e gravação estruturadas. preserve_order conserva a ordem dos objetos. float_roundtrip preserva a precisão dos valores admitidos. Essa configuração não garante igualdade universal entre JavaScript e Rust. sha2 0.10.9, MIT OR Apache-2.0, confere o SHA-256 conhecido apenas na fronteira da amostra. Não foi implementado algoritmo próprio.

Na prova nativa inicial, antes de incluir os adaptadores Wasm, o [Cargo.lock](../../../../native/project/Cargo.lock) tinha SHA-256 `5ce5e9649bc39ad8ad5e41389ffb2c01949b9115231ef9fe5a7c41f313093b1c`. A tabela reúne as 25 entradas do crates.io pelo campo license do manifesto local, inclusive dependências condicionais do lockfile.

| Licença declarada | Pacotes e versões |
|---|---|
| (MIT OR Apache-2.0) AND Unicode-3.0 | unicode-ident 1.0.27 |
| Apache-2.0 OR MIT | equivalent 1.0.3, indexmap 2.15.0 |
| MIT | generic-array 0.14.7, zmij 1.0.23 |
| MIT OR Apache-2.0 | block-buffer 0.10.4, cfg-if 1.0.5, cpufeatures 0.2.17, crypto-common 0.1.7, digest 0.10.7, hashbrown 0.17.2, itoa 1.0.19, libc 0.2.192, proc-macro2 1.0.113, quote 1.0.47, serde 1.0.230, serde_core 1.0.230, serde_derive 1.0.230, serde_json 1.0.158, sha2 0.10.9, syn 3.0.14, typenum 1.20.1 |
| MIT/Apache-2.0 | version_check 0.9.5 |
| Unlicense OR MIT | memchr 2.8.4 |
| Zlib | foldhash 0.2.0 |

## Reabertura pela interface original

O [teste de reabertura](../../../../tests/parity/reopen-rust.cjs) abriu a cópia sintética criada em Rust com o seletor project-file do aplicativo fe9df17 em três perfis novos. O nome de entrada foi Controle131.ofcam, com SHA-256 `09bb77e1db5e9f105d70400233dad1e91a6ee7d1ec097e0e4c354d9d2d317dee`. O teste rejeita qualquer outro conteúdo antes da abertura. Aplicativo portátil no Edge offline, DPR 1, pt-BR, mouse 1440 × 900, toque emulado 1024 × 768 e 768 × 1024.

- O documento reabriu com a operação 1 pendente e zero trajetórias vivas. Ao clicar em Recalcular e fechar o diálogo de conclusão, a linha ficou pronta e recuperou uma trajetória. A sequência, o foco e os indicadores coincidiram com o controle do projeto nos três formatos. A representação persistida continuou idêntica.
- O controle JavaScript da main produziu os mesmos hashes de coordenadas, parâmetros e NC que a referência anterior. Respectivamente `7748f386baa101259c97630705668802098f01db2aefb6e4ac22281605cb4cff`, `7f7dda2f17ee96260ee87dd83a6894c81bb174031e06556d6b1999c2168032e2` e `43e95d2c54c608a262ee5e0bd3c445a82246d824adc02cb1ba9b145eb04644af`. Os 4.934 bytes do pós foram inspecionados exclusivamente em memória no portátil. Não houve autorização de saída, download, conexão a máquina ou pós-processamento pelo Rust.
- Para repetir, preparar o arquivo em candidate uma só vez como acima. Com NODE_PATH, CAM_BROWSER e os artefatos de [PROJETO-F0](PROJETO-F0.md), executar `node tests/parity/reopen-rust.cjs novo-lote`. Usar um nome novo por execução. Em artifacts/131/rust-reopen/measured ficaram seis PNGs e o report.json de SHA-256 `d1146dc6400842679d106c8ae7149428d1f322f0931e72f9bae0d7e16528aaeb`. As capturas documentam a reabertura pela interface da main. Não equivalem a telas do editor egui nem comprovam o serviço de arquivos no produto final.
