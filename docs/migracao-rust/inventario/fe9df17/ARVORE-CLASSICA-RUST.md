# REG-ZERO-34 · Projeto, seções e unidades no espaço clássico

Código testado `d58b55a928aa654ccdaf30f1c184147cdd65aed8`. Main remota conferida às 22h57 UTC−3 em `fe9df17bdc9875d3366f924650b79fb10d4da0c5`. Mesma montagem de [33](INSPETOR-CLASSICO-RUST.md) em pausa automática. F0 permanece aberto.

## Caminhos e limites

- [x] Portátil isolado real 1440 × 900, Edge Windows, pt-BR, DPR 1. Comparar o workspace em (0,153) com 1440 × 718, árvore de 260 px, cabeçalhos, cena e inspetor fixo. A coluna exibe o exemplo ativo, G54, Mach3 e o rascunho T2. Compartilha estado de expansão, foco e eventos de `native/ui/src/tablet_tree.rs`. A montagem permanece com o mesmo cursor.
- [x] `tests/parity/region-classic-tree.cjs` e `region-classic-tree-check.cjs`. Em cada alvo, 19 estados da árvore mais 5 do anexo de unidades. Clique, Tab, Shift+Tab, Espaço, Enter, setas, ocultação aninhada, reabertura do projeto, configuração ativa, modelos e operações. Conferidos 199 números e 13 textos por estado, três indicadores de unidade, 24 pares de PNG, câmera, revisões 4 → 5 → 6, instante 7,489671661366022 s, colisão sem reconhecimento, alturas 288², malha e percursos. Na primeira tentativa a seta levava o foco para a configuração. O seletor corrigido retém as setas e preserva Tab. Repetição completa da fita da árvore passou em DX12 e WASM WebGPU.
- [x] `native/src/editor/detail_readout/display_unit.rs` reproduz `src/ui/units.js` e `unit-display.js` para as leituras exercitadas. Em polegadas, a posição instantânea usa a origem numérica (X 2.733206), a mensagem converte os milímetros previamente formatados (X2.733071). Preservar essa diferença e o volume ≈ 0.0092685 in³. A quebra do aviso desloca os controles seguintes em 16,796875 px. De volta a mm, regenerar a leitura da fonte. Nenhuma escrita em parâmetros, resultado, arquivo ou pós-processador.
- [x] `tests/parity/region-workspace-languages.mjs` verifica 24 chaves × 10 idiomas, inclusive textos que a main mantém em tabelas locais. Catálogo único em `native/ui/src/localization.rs`. A bancada ainda usa português. Regressão da árvore tablet em retrato DX12 com 13 estados e paisagem sem adaptador WebGPU, WebGL2 em Edge, com 14. Mesmos binários. Sem reexecutar a suíte geral.
- [ ] Sem barra superior, fita de comandos ou status geral. Não cobertos os demais comandos da árvore, importação, gerenciamento de configurações, contexto, edição do rascunho, saída da simulação e cena de máquina. O seletor de unidade tem escopo de apresentação do projeto da bancada. Falta qualificar seleção pelo menu, persistência, mudança durante execução, edição, importação STL, unidades de saída e NC, acessibilidade por plataforma, fontes e textos fora de pt-BR. Não inferir rolagem em janela clássica menor, pois o conteúdo cabe inteiro nesta referência. A interação em hardware tablet continua pendente.

## Repetição e retorno

1. No ambiente de [33](INSPETOR-CLASSICO-RUST.md), executar `cargo test --locked --offline --manifest-path native/Cargo.toml --lib editor::detail_readout::` (7 aprovados) e `cargo test --locked --offline --manifest-path native/ui/Cargo.toml --features detail-scene --lib -- localization:: safety_message::` (4 aprovados). Depois `node tests/parity/region-workspace-languages.mjs`. Rustfmt, sintaxe JS e conferência da base de src e tests/auto passaram.
2. Em diretórios novos, preparar a mesma entrada region-live, region-origin-resume, motion e region-tablet-view, então `node tests/parity/region-classic-tree-check.cjs --prepare`. Fita SHA-256 `d0351dba0e0ef54b7d1962cc0ccbcc65ccacc3d893e95b25bdec99a5c35cb7d8`. OFICINA_LIVE_PICKER=classic-tree, OFICINA_ONLY=classic. Usar os mesmos drivers live_assembly/detail_web de 33. Comparar com `node tests/parity/region-classic-tree-check.cjs --measure`, acrescentando `--web-samples` no Edge. Usar region-tablet-tree-check e OFICINA_LIVE_PICKER=tree para o controle tablet.
3. Em divergência, separar a seleção da conversão, confrontar o estado em mm com `a179e61` e bloquear a unidade afetada. Não alterar oráculos nem transportar números arredondados de volta ao CAM.

| Artefato em artifacts/131 | SHA-256 |
|---|---|
| region-classic-tree/reference/report.json | `816081e5ce13b0b785d0a354ee3437e19a195bac6b9fb43a939b7732fc03e260` |
| region-classic-tree/reference/units.json | `b31a54510cd353185cb07ea11caeb6323f7966c9a56769101db9db3672579527` |
| region-live/run-88/classic-tree.native.json | `5e9182bb1ce390d1b4f6fb6c3480ec6b7ac3b89f7aaadc8bd10b67d475d1288c` |
| region-live/run-89/classic-tree.web.json | `29c72dca5e1317cce9a5863e4b67b96b06bdc2165babfeb92f6d6f5234e9957e` |
| region-live/run-89/detail_web_bg.wasm | `c4b097c8bbb2a01d550837bd23e59a4144d1d1378173c2bf0ff707d5c7e080f1` |
| region-live/run-88/tree-portrait-native.json | `12b18c80905a0ff5c19ce78ee295e1b902eb9eca28cf55341237327c6f3bc9e9` |
| region-live/run-89/tree-landscape-absent.json | `d222d368d6cef17947cafdb5fd1899e21a067a6ce8159b9b57839582103e3bbe` |

31/12 UTC−3. Cargo das correções 3,75 s nativo e 7,08 s WASM em paralelo. Replays e comparações finais entre 22h57min30 e 22h58min16 (~46 s de janela conjunta). Este intervalo exclui a primeira tentativa, os unitários, a coleta da referência e a revisão. Próxima frente independente, Mostrar máquina ilustrativa com câmera, grade e aviso, sem inferir uma verificação física.
