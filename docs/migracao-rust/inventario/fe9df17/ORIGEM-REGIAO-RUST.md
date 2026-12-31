# #131 · Origem do bloco na simulação XYZ

F1, F3 e F7, recorte após `2f92e92`. Referência [fe9df17](https://github.com/gitalexcampos/oficina-cam/tree/fe9df17bdc9875d3366f924650b79fb10d4da0c5). Ver [retomada](RETOMADA-REGIAO-RUST.md) e [backlog](BACKLOG.md). Este módulo de projeção não oferece uma ação pública nem modifica a usinagem.

## Estado e oráculos

- [x] REG-ZERO-01. `tests/parity/region-origin-handles.cjs` e `assembly-reference.cjs`. Aplicativo portátil real, pt-BR offline, escala 1, montagem XYZ fixa, Paralelo G54, D4, passo 1, primeira pausa a 1×. Acionar Definir zero e o mesmo botão para cancelar. Checar câmera, foco, estoque, identidade dos objetos, operação, alerta, textos e controles. A main conservou o mesmo contato e hash de alturas e devolveu o foco ao botão. Na seleção não existem alças de furos nem de geometria com simulação aberta. A legenda fica oculta. Em tablet a ação de cancelar também aparece no painel de toque. O teste de apontamento pelo centro na main obteve 17/18 no clássico e 18/18 em cada tablet. Ver B14. Visibilidade geométrica e capacidade de receber clique são medidas diferentes.
- [x] REG-ZERO-02. `src/app/app.js:2562–2574,2693–2713` e `src/ui/origin-picker.js:165–212` → `native/src/render/guides.rs` e `stock_handles.rs`. Mesmo enquadramento padrão ao sair. Enquanto seleciona, descontar 125 px da altura no ajuste e elevar em 10 px o desenho. Calcular as nove posições de cada face com as margens, manter o ponto projetado antes do deslocamento e afastar os centros em 19 px de cada lado apenas sob 34 px de distância. A borda de 16 px é inclusiva. O ponto de origem no topo do modelo não seleciona a opção de topo do bloco, mesmo se coincidem em Z.
- [x] REG-ZERO-03. Em `tests/parity/region-origin-check.cjs`, 18 estados entre Windows e WASM em Node, 108 alças e 1.566 valores exatos, incluindo cinco projeções de controle por estado. O oráculo JSON perde o sinal de zero, preservado no diagnóstico. A primeira sonda WASM com trigonometria própria produziu 226,5571063256306 em vez de 226,55710632563057 no primeiro X do clássico. A sonda final usa os mesmos imports de Math de `native/ui/examples/shared/rotation.rs`. Não foi aplicada tolerância numérica. Capturas da main e dados do DOM ficam separados da projeção matemática.
- [x] REG-ZERO-04. Três testes do módulo stock_handles para ordem, ponto ativo, margens e limites e três do módulo guides. Passou o script original `node tests/auto/core/setup-session.test.mjs` (ARQ-2A5D9CFB9F8B). O recorte de L181–206 permanece incompleto no destino, inclusive a transição entre seleção de geometria e simulação. A suíte original foi mantida.
- [ ] REG-ZERO-05. A qualificação da tela ainda precisa reproduzir o painel, atalhos, foco e navegação, desenho dos planos e conectores, ordem de sobreposição, acessibilidade, teclado, toque e caneta reais. CSS-2C0962208728 e CSS-DD58FCF5B776 continuam abertos. Reproduzir o efeito da confirmação, a invalidação e o recálculo antes de habilitar o botão. Impedir exportação de estado vencido. Não aproveitar o cálculo de alças do bloco para afirmar paridade com furos, vistas rotativas, fixações ou outros sistemas de coordenadas.

| Perfil em pixels | Vista antes e depois | Vista durante a seleção |
|---|---|---|
| Clássico 1440 × 900 | 820 × 682,703125 | 820 × 682,703125 |
| Paisagem 1024 × 768 | 708 × 638 | 1024 × 554 |
| Retrato 768 × 1024 | 452 × 894 | 768 × 810 |

A alocação de cada vista pela interface é entrada do ensaio. Não há aceite do cálculo responsivo, CSS, clique, aparência ou confirmação nativa. A mudança de câmera se restringe à nova opção de enquadramento. Em regressão, retirar o uso da opção na experimental e conservar a via padrão e os relatórios.

## Reprodução

1. Mesmas ferramentas de [Cena integrada](CENA-INTEGRADA-REGIAO-RUST.md). Validar o portátil e a captura com `node tests/parity/region-origin-handles.cjs --probe`. Sem --probe somente para registro em pasta inédita. Não substituir o relatório, que tem SHA-256 `261fca1d9099f9c8ecfdd6c92f1502279644bdf8323c685b26a6f52636ff6754`.
2. Executar `cargo test --locked --offline --manifest-path native/Cargo.toml --lib render::stock_handles` e, separadamente, `--test guides` no lugar do filtro anterior.
3. Compilar `cargo build --locked --offline --manifest-path native/Cargo.toml --example origin_handles` e `cargo build --locked --offline --manifest-path native/ui/Cargo.toml --features detail-scene --target wasm32-unknown-unknown --example origin_handles_web`.
4. Indicar uma nova pasta run-N de region-live em OFICINA_REGION_FIELDS. Usar wasm-bindgen 0.2.131 com `--target nodejs --no-typescript` sobre origin_handles_web.wasm nessa pasta. Copiar o .js gerado para origin_handles_web.cjs na própria pasta para carregar CommonJS. Rodar `node tests/parity/region-origin-check.cjs`. run-15 registrou SHA-256 de handles.json `3f5a37d20460fb4640a779eacf1632ecbdc26d0f85b42167cfa7c44955fc1293` e do WASM `70d6a69f447c8a2406f879beba9f7887964b908a3fa0e52d0efeef45a8d5222c`.
