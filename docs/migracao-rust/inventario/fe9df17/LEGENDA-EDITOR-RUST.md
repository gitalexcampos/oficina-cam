# REG-ZERO-40 · Legenda do editor e retorno à cena

Código testado `871c11929de133097b72649c11bb2ab5c16b535c` no recorte de [39](REABRIR-SIMULACAO-RUST.md). Controle da main `fe9df17bdc9875d3366f924650b79fb10d4da0c5`. Lote independente em F0, sem aceite da interface completa.

## Itens exercitados

- [x] A partir da primeira interrupção por haste, escolher Lateral com estoque idêntico, fechar X e conferir foco, malha, percurso, versão e revisão. Linha passiva da Legenda não marca alteração. No clássico, clicar em Mostrar limites, pressionar Enter sem alternar e depois Espaço para ativar. Repetir pelo rótulo de Mostrar percurso.
- [x] Nos tablets, medir a divulgação de Legenda (atributo inicialmente ausente), os quatro itens e duas caixas. Toque no rótulo e na caixa. Clicar fora e usar Escape deixa o painel aberto e o foco na cena. Fechar e reabrir mantém ambas as preferências. Cada alternância efetiva incrementa a revisão uma vez.
- [x] Definir zero esconde a Legenda clássica. No tablet some o gatilho e permanece o painel já aberto. Escolher o centro da base altera a revisão para 10 e a versão para 8. Mesma malha, percurso vazio sem proprietário da simulação. Abrir e fechar novamente por cima da confirmação sem alterar o projeto. Sobreposição constatada também na referência, ver B17 no [backlog](BACKLOG.md). `project.entries` deste coletor conta os nove filhos DOM da Legenda e não mede operações salvas.
- [x] Clássico, paisagem e retrato como em 39 (pt-BR, DPR 1). DX12 nos três, Edge WebGPU nos dois primeiros e WebGL2 sem adaptador WebGPU no terceiro. 10 + 15 + 15 estados por alvo, 80 × 98 campos sem diferenças. Imagens inspecionadas limits-enter clássico, paths-off paisagem e confirmed-legend-open retrato. As posições de pt-BR das linhas foram medidas em Segoe UI. Sem certificação de encaixe em todos os idiomas, fontes e larguras.
- [ ] Estados de rotação física de dispositivo, teclado e acessibilidade assistida, outros intervalos responsivos, layouts em idiomas longos, combinações com gaveta e novos alvos CAD. Não há aceite de PWA nem de NC. Em falha de captura de toque, bloquear a rota afetada e comparar o mesmo gesto na bancada anterior antes de integrar. Não afrouxar os oráculos.

## Validação e artefatos

1. Coleta isolada `tests/parity/region-editor-legend.cjs`. Preparar os mesmos arquivos e o prefixo de 39 em diretório novo. Definir `OFICINA_LIVE_PICKER=editor-legend` e executar `node tests/parity/region-editor-legend-check.cjs --prepare`. Compilar e repetir como em 39, usando este comparador com `--probe` e `--measure`, mais `--web-samples` no navegador.
2. `cargo test --offline --locked --manifest-path native/Cargo.toml --test touch_navigation` (7 passaram), `cargo test --offline --locked --manifest-path native/ui/Cargo.toml --features detail-scene --lib legend::tests::` (2 passaram no Windows com as fontes reais), `node tests/parity/region-editor-legend-languages.mjs` (10 traduções). Rustfmt, sintaxe JS, diff e proteção do legado conferidos.
3. Ensaios 102/103 perderam o foco da cena em Escape. 104/105 preservaram o foco além do gesto e roubaram o foco do controle seguinte. A versão final restringe a recuperação à sequência capturada pela cena. Regressão da navegação pausada em retrato DX12 (18 estados, 558 campos) e durante a seleção de zero em paisagem WebGPU (24 estados, 2.664 campos), sem divergência dos campos e alturas. `region-paused-touch-check.cjs` e `region-origin-touch-check.cjs` em modo de medição. Diferenças de pixels nas imagens históricas são diagnóstico separado, sem atestado de paridade visual integral.

| Artefato em artifacts/131 | SHA-256 |
|---|---|
| region-editor-legend/reference/report.json | `75d0018289b1dcce067323cfd49c1a53d542be5773651bd8ea973dc7f1f53d0f` |
| region-live/run-106/classic-editor-legend.native.json | `24340c6cf465e916aa4a3869677893db2afd3edde4037827cbeaa85c237079cc` |
| region-live/run-106/landscape-editor-legend.native.json | `e0a246f689931b707d550d536fa667d2947005a915e959421bc240a86bb6385f` |
| region-live/run-106/portrait-editor-legend.native.json | `e0ebfc30f2c2a1fa67d5fa9fc9a5733093e1c78f792b5306935b989fe1a2e8a5` |
| region-live/run-107/classic-editor-legend.web.json | `a22aa1bfc19143f4dddd4e1425e15a623970799968ef856c9b856bda9528cb7a` |
| region-live/run-107/landscape-editor-legend.web.json | `7b24222411f7fba08e39a23b1ebffa70a382a794c0fb19c2767109696129fac0` |
| region-live/run-107/portrait-editor-legend.absent.json | `6f1db51cee049e4ee1ede9d58356c927e0504ab686a041ce1be3a6862a386d6e` |
| region-live/run-107/detail_web_bg.wasm | `12c279f14fb9f87ae40c75c3149e34babfc7aa9419ea69e630617a817a2829d5` |

31/12 UTC−3. Builds finais paralelos de 4,65 s e 8,07 s. Execuções de 23h57min29 a 23h58min08. Medições e regressões até 23h58min47. Não somar o tempo simultâneo. Próximo lote, reentrada em Simular com resultado invalidado pelo novo G54.
