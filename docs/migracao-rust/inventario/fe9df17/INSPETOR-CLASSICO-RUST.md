# REG-ZERO-33 · Inspetor clássico na cena de montagem

Código testado `1159741e211fdc8ef2b7f41d156e0d8f8fb99be8`. Referência `fe9df17bdc9875d3366f924650b79fb10d4da0c5`, aplicativo portátil isolado no Edge, pt-BR, DPR 1, 1440 × 900. Parciais de F0, na mesma montagem de [32](RETOMADA-ACABAMENTO-RUST.md).

- [x] `native/ui/src/simulation_inspector` compartilha controles, ordem, estados e comandos. O perfil clássico usa o espaço de rolagem da coluna fixa de 360 px e o tablet mantém gavetas. Em `detail_support/timeline`, a montagem conserva câmera, relógio e estoque. A primeira apresentação substitui o posicionamento da bancada de campos somente ao desenhar a coluna. Não substituir o último alerta válido por caixa indefinida entre a carga e o primeiro quadro.
- [x] `tests/parity/region-classic-inspector.cjs` e `region-classic-inspector-check.cjs`. Em cada alvo 19 estados, 18 ações, 170 medidas e 13 textos por estado. Mouse, Tab, Shift+Tab, setas, Espaço, roda. Percursos, material/STL, transparência, iluminação aberta/fechada, ocultar/exibir ferramenta, acabamento, volta à Detalhada e resultado final. Alturas integrais 288² em 17 estados e 576² em dois, malha orientada, normais e buffer de percurso. Estados de pausa, reconhecimento, projeção, foco, áreas e revisões conferidos. Verificadas também nove transições de RGB da cena por alvo. Comparar acesso e legibilidade nos pares, sem exigir igualdade de rasterização.
- [x] DX12 nativo e WASM WebGPU passaram sem divergência do conjunto medido. A primeira tentativa lia a caixa de reinício como progresso e o navegador lia o aviso ainda sem quadro. Corrigido no porte e conferido novamente sem mudar o oráculo. Resultado final após proximidade volta à pausa em 7,489671661338473 s, sem reconhecimento. Rolagem 317 → 222 no retorno ao alerta. O fluxo compartilhado de [31](RESULTADO-FINAL-PAUSA-RUST.md) também passou no tablet paisagem DX12 e retrato WebGL2 com WebGPU ausente, dez estados cada.
- [ ] Pares de 1180 × 683 a partir de (260,188), viewport efetivo 820 × 682,703125. Não incluem árvore, cabeçalho, fechamento e demais áreas externas. Mostrar máquina exige sua cena real, distinta da verificação de curso/estrutura. Não há botão de fachada. Permanecem pendentes outros idiomas neste fluxo, máquinas e perfis, dispositivos reais e distribuição. Não extrapolar a prova local para a PWA instalada, persistência e modo offline.

## Repetição dirigida

1. Em saídas novas, ambiente de [29](ACABAMENTO-PAUSA-RUST.md) e [30](VISUALIZACAO-PAUSA-RUST.md), preparar entradas de region-live, region-origin-resume, motion e region-tablet-view, depois `node tests/parity/region-classic-inspector-check.cjs --prepare`. A referência exige os hashes de coleta, os 28 avanços e a identidade das malhas. Fita SHA-256 `fc8d69b196666383a1273abf2590550b9d7805a23cd3bd4f7bf1fa2392b09486`.
2. Definir OFICINA_LIVE_PICKER=classic-inspector e OFICINA_ONLY=classic. Executar `cargo test --locked --offline --manifest-path native/ui/Cargo.toml --features detail-scene --test live_assembly -- --nocapture` ou o exemplo detail_web gerado por wasm-bindgen 0.2.131 com `node tests/parity/region-live-web.cjs`, OFICINA_LIVE_BACKEND=web. Comparar com `node tests/parity/region-classic-inspector-check.cjs --measure`, acrescentando `--web-samples` no Edge. Não sobrescrever os pares na repetição.
3. Se houver divergência, isolar o perfil clássico contra `a86daf7`, revalidar alerta e campos nos perfis afetados. Nenhuma modificação da main ou do perfil de produção.

| Artefato em artifacts/131 | SHA-256 |
|---|---|
| region-classic-inspector/reference/report.json | `55ceff72124de06ccdb3a57ca5f48762fcddfcb736e74fae358335010c5b52ca` |
| region-live/run-84/classic-inspector.native.json | `106fbbb27efb9e2581d12cf91d1a7cedd97915b3c9ea390711b926782af9cb13` |
| region-live/run-85/classic-inspector.web.json | `4fdc0b709e6c50f6a3e9277f62da0b33cb180d6462abf882dce46cc0294e7ce7` |
| region-live/run-85/detail_web_bg.wasm | `440ca3a0eb8bad916f610da56a00a444807f0166fff05265dc98e447d9a59593` |
| region-live/run-84/end-landscape-native.json | `3d7f908c32eda116e596c414500a4f5c0a95f45885528540fa488ed3648a3221` |
| region-live/run-85/end-portrait-absent.json | `620c484eac7a8e8db982d8fa005dd869e808031223f2fa4fbdf833fde707119f` |

31/12 UTC−3. Na rodada corrigida, Cargo 2,29 s nativo e 3,97 s WASM. As janelas sobrepostas de replay e comparação principais mais a regressão ocuparam aproximadamente um minuto entre 22h48 e 22h49min17. A primeira tentativa e a coleta ocorreram antes. Não somar tempos de processos paralelos nem deduzir edição por subtração.
