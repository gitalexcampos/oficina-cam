# REG-ZERO-38 · Definir zero no editor XYZ após fechar a simulação

Código testado `23d579f78b00470bca2c3c91b1b43618f69e8b2a`. Referência da main `fe9df17bdc9875d3366f924650b79fb10d4da0c5`, conferida novamente. Continuação de [37](SAIDA-EDITOR-RUST.md) em F0.

## Aceites locais

- [x] Partir da primeira pausa do Paralelo 3D, escolher Lateral, fechar pelo X e usar Topo. A fita de 37 nos tablets também recolhe e restaura antes da vista lateral. Conferidos os estados de saída e câmera contra a nova coleta, com identidade dos dados preservada. O foco no comando Simular do clássico permanece fora desta bancada.
- [x] Definir zero ajusta a câmera de superior para isométrica sem editar o projeto. Cancelar pelo próprio botão, Escape e, em tablet, pelo rodapé. Em cada cancelamento manter a nova câmera, versão 7, revisão 6 e os bytes da malha e dos percursos. O rodapé libera o foco, o botão e Escape mantêm o foco no comando. Reabrir e confirmar o centro da base. Nenhum dono de simulação reaparece.
- [x] `editor/stock_origin.rs` verifica a malha f64 deste exemplo XYZ sem STEP/DXF. Das 1.152 faces, seis têm um vértice no topo, nenhuma tem os dois necessários para uma aresta de furo. Dados incompletos ou possível contorno exigem a busca completa. A coleta da main confirmou zero pontos, furos e aros. Não generalizar o resultado a importações.
- [x] G54 em [36, 36, −14.53082010059234] mm. A revisão passa a 7 e a versão a 8. Invalidar os 68 caminhos, manter STL e o estado do controle Mostrar percurso. Conferir que o buffer de percurso fica vazio. Arredondamento interno em G54 conforme engine.js, com Z superior 14.530, inferior 0.000 e segurança 24.531. O recorte não exporta NC. Em falha, bloquear a rota de confirmação, preservar a entrada e repetir a partir da cópia da referência. Nunca reaproveitar o resultado calculado no zero anterior.
- [x] Em `timeline/origin/returned.rs`, `editor_origin.rs` e `render/editor_preview.rs`, os 18 alvos são projetados na câmera ativa, com 84 px reservados no tablet. Os 140 campos por estado incluem dono, revisão, seleção, posição, câmera, seis projeções, foco, controles e caixas dos 18 alvos. Sem divergências nas 44 observações novas (6 + 8 + 8 por alvo) e 32 do prefixo de 37. Selecionado o centro da base neste fluxo. Os outros 17 alvos não tiveram todos os cliques exercitados aqui.
- [x] Perfis, idioma, recortes e escalas iguais a 37. DX12 e Edge WASM WebGPU em clássico e paisagem, DX12 e WebGL2 sem WebGPU em retrato. Inspeção de pares reais, incluindo o anel de teclado ao reabrir após Escape e a confirmação de G54 em retrato. Ver B17 no [backlog](BACKLOG.md). Resultados separados de dispositivos físicos.
- [ ] Faltam a abertura de Legenda por toque, demais ações da árvore, reentrada pelo ribbon, verificação visual dos textos longos em todos os idiomas, busca de geometrias elegíveis, projeto persistido, recálculo, exportação e dispositivos físicos.

## Repetição

1. Preparar as mesmas entradas de 37 em diretórios novos, com `OFICINA_EXIT=close-button` apenas no preparo do prefixo. Coleta real `tests/parity/region-editor-origin.cjs`. Definir `OFICINA_LIVE_PICKER=editor-zero`. Rodar `node tests/parity/region-editor-origin-check.cjs --prepare`. Manter comandos de build e backends de 37.
2. Rodar live_assembly ou `node tests/parity/region-live-web.cjs` por perfil, sem OFICINA_EXIT. Conferir `node tests/parity/region-editor-origin-check.cjs --probe`, depois `--measure` e o prefixo `node tests/parity/region-machine-exit-check.cjs --probe` com `OFICINA_EXIT=close-button`. Adicionar `--web-samples` nos comparadores do navegador. O preparo inicial recusou corretamente o perfil view. Corrigida só a variável de seleção antes do replay.
3. `cargo test --offline --locked --manifest-path native/Cargo.toml --test stock_origin` (10 testes e, após incluir a triagem, um novo teste filtrado por nome). `cargo test --locked --offline --manifest-path native/ui/Cargo.toml --features detail-scene --lib stock_picker::` (10). `node tests/parity/region-editor-origin-languages.mjs` verificou 180 traduções e 650 composições. Sintaxe, rustfmt e diff do legado conferidos.

| Artefato em artifacts/131 | SHA-256 |
|---|---|
| region-editor-origin/reference/report.json | `902f739aa7fef503bc63c87d9fa635a05bc11d6f0f47a502fc3d8a33177a7fea` |
| region-live/run-96/classic-editor-zero.native.json | `641f098c17189c98b7316bec407d7ee2ffd7db90ae1901c6484322c85f5b6bab` |
| region-live/run-96/landscape-editor-zero.native.json | `91b8437d31a027a5d6b568226fe9959bb3ed91ef64a63389b70fda485b986c2d` |
| region-live/run-96/portrait-editor-zero.native.json | `12dc2a44b766ef88dd611f29cfae157029114803374794bf95e6452e5f31fe0a` |
| region-live/run-97/classic-editor-zero.web.json | `d83e0e1186a19b4767c768e1c3e812fb5c5e29d03babe837b41b0958f50994e0` |
| region-live/run-97/landscape-editor-zero.web.json | `61694f23022ddd35aba7ff514ce9989caf94071f8b45849dc3391c61392ef6ed` |
| region-live/run-97/portrait-editor-zero.absent.json | `e4d1f1b599b8d5c5bf56984001bc71822eff1d4c9f14cd3cf223dcaadfbbc194` |
| region-live/run-97/detail_web_bg.wasm | `76ef3864ccc7ea115c6fe9f940c1e6df232a7f52ce0d6368589f6a626506ca58` |

31/12 UTC−3. Cargo 4,39 s e 8,28 s em paralelo. Replays e comparações das 23h35min40 às 23h36min35 aproximadamente, incluindo a montagem das imagens. Testes de componente com 3,02 s de build e 0,08 s de execução. Não somar janelas simultâneas à análise. Próximo, conferir reabertura da simulação com resultado válido e estoque novo.
