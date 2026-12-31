# #131 · UI-7D2980227142 · malha XYZ do detalhe

F3/F6, referência `fe9df17bdc9875d3366f924650b79fb10d4da0c5`. Complemento de [CENA-DETALHE-RUST](CENA-DETALHE-RUST.md). O caminho anterior do Canvas continua disponível para comparação.

- [x] `src/simulation/stock-renderer.js:5–29,113–185` → `native/src/render/stock_mesh.rs`, `stock_mesh/fields.rs` e `stock_mesh/walls.rs`. Amostras de altura XYZ simples, normais, vértices de canto, paredes, fundo e índices locais. Nenhum acesso à interface ou à máquina.
- [x] `tests/auto/simulation/stock-renderer.test.mjs` original preservado e aprovado na base. Sete testes dirigidos em `native/tests/stock_mesh.rs`. A prova JS também cobre materiais e cache que ainda não foram portados.
- [x] `tests/parity/stock-tiles.mjs` compara diretamente com `stockRendererChunks`. Windows e WASM local em Node, 19 casos por alvo, 254 blocos e 65.885.700 bytes por alvo sem divergência, incluindo cabeçalhos, vértices f32, normais, índices u16 e u32. Mínimo de uma célula, fronteiras 127/128, desníveis, sela, picos, poços, plano inclinado, malha densa e cortes. SHA-256 dos registros da base `b4cbc96b853d675487f64f891117368fc4471bebfd6661642863ff220dda4343`.
- [x] A altura pausada 576² da prova de compatibilidade foi conferida contra a referência antes de obter a malha. Com blocos de 128, 25 blocos, 679.197 vértices, 1.331.970 triângulos, 4.864 de parede, bytes com cabeçalhos `250d4e6ea4d1f13620bd983560504f5f275ced6a278fc8d4abef282d309bbfde`. Também validada com blocos de 48.
- [ ] A prova de bytes não exercita a GPU. Não atesta o desenho, o cache incremental, materiais, vazios, hardware, segurança ou a integração de produto. Não ligar a rota ao produto em caso de diferença. Preservar o primeiro bloco e byte divergentes.

## Repetição

Requer as alturas e o relatório de referência de [CENA-DETALHE-RUST](CENA-DETALHE-RUST.md). O adaptador só lê os insumos sintéticos locais.

```powershell
node tests/auto/simulation/stock-renderer.test.mjs
cargo test --offline --locked --manifest-path native/Cargo.toml --test stock_mesh
cargo build --offline --locked --manifest-path native/Cargo.toml --example stock_tiles
cargo build --offline --locked --manifest-path native/Cargo.toml --target wasm32-unknown-unknown --example stock_tiles_web
node tests/parity/stock-tiles.mjs
```
