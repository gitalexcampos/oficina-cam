# F4 · P08 e dependências de P50

[Execução e revisão testada](EXECUCAO.md) · [Critérios de fase](FASES.md) · [Rascunhos de F1](F1-RASCUNHOS.md)

## Escopo e reprodução

O [módulo de configurações](../../../../native/project/src/configurations.rs) recebe estados de arquivo.
[Document](../../../../native/project/src/document.rs) verifica cada projeto individual após a expansão.
O documento atualizado só substitui o original depois de empacotar e validar novamente.
Os recursos de cálculo, a autorização e a sessão do host permanecem fora do arquivo.
O porte utiliza Rust 1.101.0 e as dependências do projeto, sem biblioteca adicional.
A referência JavaScript permanece em `fe9df17bdc9875d3366f924650b79fb10d4da0c5`.

Em 01/01/2027, Windows, Node 24.21.0, os oito arquivos originais abaixo passaram, 60 testes.
O [teste Rust](../../../../native/project/tests/configurations.rs) passou em 11 casos.
O [observador](../../../../tests/parity/f4/configurations.mjs) é executado uma vez pelo teste Rust.
Confere o diff das fontes de referência e chama diretamente o leitor, gravador e comandos originais.
Os arquivos de comparação são produzidos em memória, sem dados pessoais nem escrita em projetos existentes.

```powershell
$env:CARGO_HOME = Join-Path $PWD 'artifacts/cargo'
$env:RUSTUP_HOME = Join-Path $PWD 'artifacts/rustup'
$env:Path = (Join-Path $env:CARGO_HOME 'bin') + [IO.Path]::PathSeparator + $env:Path
node --test --test-reporter=dot --test-concurrency=1 `
  tests/auto/projects/project-configurations.test.mjs tests/auto/projects/project-compression.test.mjs `
  tests/auto/projects/configuration-offsets.test.mjs tests/auto/projects/configuration-session.test.mjs `
  tests/auto/projects/configuration-package.test.mjs tests/auto/projects/configuration-stock.test.mjs `
  tests/auto/projects/configuration-import.test.mjs tests/auto/projects/operation-drafts.test.mjs
cargo test --locked --offline --manifest-path native/project/Cargo.toml --test configurations -j 1
rustfmt --edition 2021 --check native/project/src/configurations.rs native/project/tests/configurations.rs
```

## Relação entre fontes e controles

| Fonte original em tests/auto/projects | Verificação no sucessor |
|---|---|
| project-configurations, project-compression, configuration-package | `writer_matches_original_bytes…` passa pelo leitor integral e confere os bytes após novo empacotamento. V34 comum, v35 compactada com dois modelos e três referências, v36 com grupo STEP, v37 com origem e estoque, v48 com receita inerte e v54 envolvendo v37 e v48. `malformed_reference…` recusa índice, conteúdo, tamanho, grupo, metadados externos e transferência com pós personalizado inválidos. |
| configuration-offsets, configuration-session | `commands_reindex_assets…` compara os bytes de mover, apagar, renomear, copiar, copiar vazio e atualizar G59.2. Uniformiza só o UUID da cópia antes do confronto. Seis tentativas de quebrar a cadeia são recusadas atomicamente. `document_configuration_commands…` verifica a entrada Document::configure em duas gravações e na exclusão recusada. |
| configuration-import | `import_rebinds…` e `assisted_restriction…` conferem ordem original, reatribuição de UUIDs, grupos, chaves de origem e nomes, dependência ausente, desvinculação e restrição assistida mesmo após apagar o item importado. |
| operation-drafts, configuration-stock | `copy_drops…`, `parked_edit…`, `transitive_stock…` e `stock_grid…` exercitam rascunho de edição entre 20 operações, cópia sem rascunhos, edição guardada, novo pendente, cadeia A → B → C e D independente. Verificam seleção e WCS sem alterar o corte, mudança de parâmetro, nova revisão de resultado, retorno tardio, bloco divergente, prefixo físico e dimensão da grade. |
| configuration-work.js | `configuration_errors_resolve…` confronta seis mensagens de recusa em dez idiomas com `configurationWorkMessage`, incluindo nome da configuração e da operação. A prova compara o texto. |

## Limites e continuidade

- [assets.rs](../../../../native/project/src/configurations/assets.rs) e [codec.rs](../../../../native/project/src/configurations/codec.rs)
  aplicam o contêiner existente, índices em ordem de uso, blocos LZ4 independentes e CRC32.
  A abertura desta entrada Rust é integral. Em `configuration-package.test.mjs`, o caso com CRC interno incorreto
  e checksum externo refeito é recusado imediatamente pelos dois leitores integrais.
  No modo gradual da referência o arquivo abre, conserva os bytes sem ativar o trabalho e falha ao ativá-lo.
  Esse modo continua pendente na integração do host. A representação atual com valores próprios contabiliza
  cada referência de malha compactada expandida no limite agregado de memória.
  A referência desconta repetições quando compartilha uma única malha imutável.
  Isso pode antecipar uma recusa em projetos grandes, a qualificar antes da adoção do host.
- [book.rs](../../../../native/project/src/configurations/book.rs) isola a edição e aceita o normalizador NFC
  de plataforma por `with_normalizer`. Sem esse adaptador os nomes são comparados em minúsculas,
  com limite UTF-16, sem cobrir toda equivalência entre caracteres compostos e decompostos.
  A integração de NFC, do gerador de UUIDs e da sessão com destinos de arquivo continua em F8.
  O ensaio dos controles visíveis de configuração, glifos e tablet fica em F9 e F11.
- [stock.rs](../../../../native/project/src/configurations/stock.rs) separa a revisão física das entradas editáveis.
  `request` registra a identidade antes do cálculo e `observe` recebe os IDs em ordem após verificação pelo executor.
  Essas observações têm validade apenas na instância aberta e são descartadas na reabertura.
  São verificações de identidade e dependência. A validade numérica do corte, a grade real,
  os carimbos de percurso locais, a colisão com fixadores e a saída conjunta ainda exigem F5 e F6.
  Os testes JavaScript com esses cálculos passaram na origem. Nenhuma liberação de simulação ou NC decorre disso.
- [external.rs](../../../../native/project/src/configurations/external.rs) trata a receita v48 apenas como dados
  com forma, dependências e comprimentos verificados. Nenhum executável foi carregado. Plugins permanecem em F10.
