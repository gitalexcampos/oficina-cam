# #131 · UI-7D2980227142 · detalhe i1, material padrão em XYZ

Base de F0/F3/F6 `fe9df17bdc9875d3366f924650b79fb10d4da0c5`. Complementa [alturas](ALTURAS-REGIAO-RUST.md) e [vista](VISTA-REGIAO-RUST.md). Prova isolada e parcial. Nada instalado na interface distribuída.

## Entrada e dados de referência

- [x] `tests/parity/detail-scene.cjs` inicia o HTML portátil da base em contexto descartável offline no Edge 159.0.4402.78, pt-BR, escala 1, WebGL desligado. Continuar → configuração do bloco → montagem fixa → Faceamento sem múltiplas passadas ou Paralelo D4 → Gerar → Simular → seta para baixo no seletor de região. Só no segundo caso, ir ao fim. A referência interrompe o avanço por possível colisão Haste / Material restante no segmento 2. Nenhum reconhecimento da colisão.
- [x] Clássico 1440 × 900, tablet paisagem 1024 × 768 e retrato 768 × 1024 com toque emulado. Áreas da cena de 820 × 683, 708 × 638 e 452 × 894 px. Largura e altura CSS originais preservadas na câmera. Seis telas inteiras e seis recortes reais em `artifacts/131/detail-scene/reference`. Relatório SHA-256 `a4674268a54d91f64965bbe1722f9ce146055157623a424af566084605337e7f`. Sem imagens de manual.
- [x] `src/simulation/stock-renderer.js:389–399` → `native/src/render/stock_surface.rs`, `native/ui/src/render/detail.rs`. Fundo e grade compartilhados com a vista de dimensões. A bancada recebe parâmetros de câmera, dimensões e trechos já autorizados pelo relógio e pelo monitor da base. Recria grade, estoque, cortes, profundidade, ordem estável e cores sem entrada de pixels, alturas ou vértices de referência.

## Repetição dirigida na worktree experimental

Usar o portátil selado, ferramentas locais de [F0](REGIAO-F0.md), Playwright Core e o Edge fixado em CAM_BROWSER. Reservar uma pasta `run-N` inexistente. Gerar a referência uma única vez em pasta vazia com `node tests/parity/detail-scene.cjs` ou revalidar a navegação sem escrita com `--probe`.

```powershell
$env:OFICINA_DETAIL_SCENE=Join-Path $PWD 'artifacts/131/detail-scene/run-4'
node tests/parity/detail-check.cjs --prepare
cargo test --offline --locked --manifest-path native/Cargo.toml --test guides --test stock_surface
cargo test --offline --locked --manifest-path native/ui/Cargo.toml --features detail-scene --test detail_scene -- --nocapture
cargo build --offline --locked --manifest-path native/ui/Cargo.toml --features detail-scene --target wasm32-unknown-unknown --example detail_web
wasm-bindgen --target web --no-typescript --out-dir "$env:OFICINA_DETAIL_SCENE" native/ui/target/wasm32-unknown-unknown/debug/examples/detail_web.wasm
node tests/parity/detail-check.cjs --web
node tests/parity/detail-check.cjs --measure
```

Usar wasm-bindgen 0.2.131. A medição preserva as divergências. Sem `--measure` a comparação exige igualdade integral de pixels, usando uma nova pasta. Não trocar o hash por um resultado candidato.

- [x] Três testes de guias e quatro de projeção. Em `run-2`, divergência nos comandos WASM e artefato de aresta aguda. Corrigidos no porte com trigonometria do navegador compartilhada com a câmera anterior e triangulação dos ângulos agudos. Nova série `run-3`, 6 casos × DX12 fora de tela, WebGPU e GL no Edge. Coincidência exata em 18/18 nos hashes f64 dos comandos XY e cores, nas alturas, na revisão e no volume. Faceamento inicial 450² e 25.990 polígonos. Paralelo 576² e 27.376 polígonos em 7,4767566064376565 s, remoção 147,29899529558963 mm³. Sem equivalência demonstrada para o relógio ou a decisão de pausa.
- [x] Regressão dirigida das dependências compartilhadas. Teste `dimensions viewport_size_group_and_toggle` e conferência `size-web.cjs` e `size-check.cjs --measure`, 42 quadros em `artifacts/131/detail-regress`. Suíte original preservada.
- [ ] **Visual reprovado**. Exemplo do Paralelo em DX12, 407.227 / 560.060 pixels diferentes no clássico, 327.903 / 451.704 em paisagem e 311.831 / 404.088 em retrato. Inclui diferenças de rasterização, fundo, ferramenta e sobreposições ainda ausentes. Todos os pares e contagens em `run-3/comparison.json`. Sem máscaras e sem tolerância.
- [ ] WebGPU e GL apresentam a projeção de compatibilidade nesta prova. A malha da rota WebGL normal da referência, texturas, vazios, fixações, alertas, controles, ferramenta, interação, aparelhos físicos e uso real da PWA continuam independentes. Sem aceite de plataforma ou de segurança. Se houver divergência, isolar o primeiro caso e manter a interface vigente. Para retirar a bancada, desabilitar `detail-scene`. Sem alteração de projetos, de NC ou de configuração de produção.
