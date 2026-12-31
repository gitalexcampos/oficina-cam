# #131 · UI-7D2980227142 · primeiro quadro 3D com interrupção calculada

F0/F3/F6 sobre `fe9df17bdc9875d3366f924650b79fb10d4da0c5`. Continua [malha](MALHA-REGIAO-RUST.md), [contato](CONTATO-REGIAO-RUST.md) e [Canvas](CENA-DETALHE-RUST.md). Sem alteração no app distribuído. Só bancada de uma região XYZ, estúdio 315°, contraste 60%, material padrão sem texturas, vazios, máquina ou fixações.

## Referência e equivalência

- [x] `tests/parity/detail-scene.cjs --gpu` abre o mesmo portátil e usa as mesmas entradas do teste de compatibilidade, agora com WebGL ligado. Seis casos offline no Edge 159.0.4402.78, pt-BR, escala 1, clássico 1440 × 900 e tablet emulado 1024 × 768 e 768 × 1024. Confere crescimento de draws, ausência de erro, câmera, aparência, geometria e interrupção real. Registra tela inteira, viewport e camada separada via novo renderer do próprio app, sem substituir a tela integral. SHA-256 do relatório `artifacts/131/detail-gpu/reference/report.json` igual a `358ec5ca8e3f6463edb92403dab5bf903d20223ca9f19ce6ca0b92dd2f7428fb`.
- [x] Em Faceamento usa o estado inicial da grade 450². Para Paralelo Ø4, recebe as dimensões resolvidas da montagem, espera inicial estacionária a Z10, mergulho até [69,5 | 3 | −12,253], movimento completo até [69 | 3 | −12,248] e perfis de tempo. A referência não fornece o ponto de parada como entrada. `native/ui/examples/detail_support/pause.rs` usa o estoque antes do corte e o relógio do segmento. Primeiro contato da haste, fração 0,03646207521665357, distância 0, tempo 7,4767566064376565 s, posição [69,48176896239167 | 3 | −12,252817689623917], remoção 147,29899529558963 mm³ e revisão 3. SHA-256 das alturas f64 `77ff69ebfa2fb535eaaf60c204210ce86521764a4321a87d9df2a204487497b4`.
- [x] `src/simulation/stock-renderer.js:267–308,350–383` → `native/ui/src/render/stock_gpu.rs`, `stock_gpu/view.rs`, `stock.wgsl` e `detail/texture.rs`. Projeção, malha indexada, profundidade, iluminação, textura na ordem da grade e das arestas, MSAA4. Sem compute. Os mesmos componentes Rust em DX12 fora de tela e WASM no Edge. WebGPU normal e dois ensaios de indisponibilidade simulada (API ausente e requestAdapter retornando null) com backend Gl observado.
- [x] `artifacts/131/detail-gpu/run-1/comparison.json`, 24/24 em alturas, volume, revisão e contagens de geometria. 12/12 de Paralelo também em fração, distância, tempo e posição com os bytes f64 exatos. Faceamento com 16 blocos, 415.820 vértices, 813.602 triângulos e 14.861.292 bytes. Paralelo com 25 blocos, 679.197 vértices, 1.331.970 triângulos e 24.292.548 bytes. Bytes de buffers geométricos, não memória total. Regressão Canvas em `detail-scene/run-4` com os 18 hashes de PNG candidatos idênticos aos de `run-3`.
- [ ] **Sem paridade visual**. Os pares sem máscara comparam viewport real e camada candidata. Em Paralelo DX12 ainda diferem 406.908 / 560.060, 327.624 / 451.704 e 311.523 / 404.088 pixels, respectivamente. Faltam ferramenta, limites, avisos e controles, além de diferenças de rasterização. Não confundir coincidência de contagens com pixels.
- [ ] Só o contato específico da haste foi calculado. Não há monitor completo, retomada, proteção para outros movimentos, geração de trajetória, cache incremental, autorização para NC, integração de produto, garantia de aparelhos reais ou offline da PWA. Manter a bancada isolada e o produto original. Em diferença, preservar o caso e desativar a rota experimental.

## Repetição

Gerar o relatório em diretório novo. Para uma instalação que já tem os artefatos, `node tests/parity/detail-scene.cjs --probe --gpu` reconfere a navegação sem gravar outra referência. A comparação usa o relatório selado. Seguir as ferramentas de [Canvas](CENA-DETALHE-RUST.md). Usar um novo número de rodada.

```powershell
$env:OFICINA_DETAIL_SCENE=Join-Path $PWD 'artifacts/131/detail-gpu/run-2'
node tests/parity/detail-check.cjs --prepare
cargo test --offline --locked --manifest-path native/ui/Cargo.toml --features detail-scene --test detail_scene -- --nocapture
cargo build --offline --locked --manifest-path native/ui/Cargo.toml --features detail-scene --target wasm32-unknown-unknown --example detail_web
wasm-bindgen --target web --no-typescript --out-dir "$env:OFICINA_DETAIL_SCENE" native/ui/target/wasm32-unknown-unknown/debug/examples/detail_web.wasm
node tests/parity/detail-check.cjs --web
node tests/parity/detail-check.cjs --measure
```

A omissão de `--measure` exige igualdade total de pixels. Não aceitar um novo hash sem reconciliação da captura. Não foram atualizados testes ou expectativas do produto.
