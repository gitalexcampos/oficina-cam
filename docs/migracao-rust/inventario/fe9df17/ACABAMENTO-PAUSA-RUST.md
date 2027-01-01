# REG-ZERO-29 · Inspecionar acabamento e voltar à grade detalhada

**Código testado** `2e82d90db3a1a494ddf743fb5827ddd1740f4289`. Após a prova, o rustfmt apenas quebrou uma asserção em linhas. Base `fe9df17bdc9875d3366f924650b79fb10d4da0c5`. Recorte de F0 com desenvolvimento independente. Sem aceite de fase ou promoção.

## Caminho real

- [x] Abrir a simulação Paralelo 3D do exemplo, montagem inteira, fresa esférica de 4 mm, G54. Na primeira pausa de haste, tocar **Inspecionar acabamento**, voltar ao seletor com Shift+Tab e escolher **Detalhada** com ArrowUp. Portátil de referência isolado, pt-BR, DPR 1, toque emulado, 1024 × 768 e 768 × 1024. A comparação recorta a área de trabalho em y=100 (638 ou 894 px de altura). Nenhuma imagem de manual.
- [x] `src/app/app.js` 2999–3017, 3044–3049 e 3064–3066. A inspeção pede o fim do programa (288,29518944158207 s), usa estoque, luz rasante e oculta percursos, limites e ferramenta. Uma nova parada automática torna a ferramenta visível. Não reconhecer a colisão. A escolha ordinária usa o alvo atual. O verificador observa as publicações depois dos eventos, sem afirmar equivalência de todos os quadros intermediários.
- [x] `native/ui/src/simulation_inspector/finish.rs` emite a ação e descreve a grade efetiva. `examples/detail_support/timeline/assembly.rs` prepara nova grade antes de substituir a cena, conserva a câmera e comunica recusas de busca. `inspection.rs` aplica apresentação. Em `origin.rs` manter a revisão da prévia sem invalidar o cálculo. O módulo de observação em `origin/finish.rs` não fornece dados à simulação.

| Estado | Tempo (s) | Grade | Remoção (mm³) | Alerta | Revisão / câmera |
|---|---:|---:|---:|---|---|
| Pausa inicial | 7,489671661366022 | 288² | 151,88275602121587 | Colisão | 4 / 0 |
| Acabamento | 7,4767566064376565 | 576² | 147,29899529558963 | Colisão | 5 / 1 |
| Foco no seletor | igual | 576² | igual | Colisão | 5 / 1 |
| Detalhada | 7,4767566064376565 | 288² | 150,2909314003212 | Proximidade | 6 / 1 |

Em Detalhada a folga é 0,05261198949967305 mm. Relógio parado e nenhum reconhecimento da colisão nos quatro estados. DX12 nas duas orientações, Edge WebGPU em paisagem e Edge WebGL2 sem adaptador WebGPU em retrato. Dezesseis estados com 78 números e dez textos comparáveis por estado sem diferença. Conferidos os 3.317.760 valores de altura f64 por hashes de buffers completos e a trajetória empacotada. Doze pares de capturas. A referência não registra o texto próprio da sobreposição G1. O comparador não o conta.

**Revisão visual parcial.** O botão, os dois seletores, a descrição, o foco e a mudança de alerta ficam nas áreas esperadas nos pares inspecionados em paisagem e retrato. Fontes, bordas, contraste e transparência variam. Na bancada ainda faltam Visualização, Mostrar máquina e, nesta pausa, Continuar simulação (retomada restrita ao prefixo e velocidade já cobertos). As lacunas são funcionais. Não preencher com controles inertes. O texto lógico de reprodução não comprova a presença do botão. Próximo teste em Visualização, com alternância do material para a malha da montagem e retorno sem recalcular.

- [ ] Repetição do preset, região ativa, projeto salvo, outros perfis e materiais, variantes de unidades, continuação integral, clássico, Edge embarcado, PWA offline e dispositivos reais. Não extrapolar para outras operações, colisões, NC ou todas as telas nos dez idiomas.

## Reprodução dirigida

1. Partir das referências de [iluminação](ILUMINACAO-PAUSA-RUST.md) e [material](MATERIAL-PAUSA-RUST.md). `node tests/parity/region-tablet-finish.cjs` gera a coleta do portátil em diretório virgem. Reutilizar a coleta íntegra existente. `region-tablet-finish-check.cjs` valida origem, scripts e hashes.
2. `cargo test --offline --locked --manifest-path native/Cargo.toml --features region-playback --test detail_seek` (6). `cargo test --offline --locked --manifest-path native/ui/Cargo.toml --features detail-scene --lib -- localization::tests` (2). `node tests/parity/region-light-languages.mjs` conferiu 310 traduções e quatro variações da descrição em dez idiomas. A cobertura textual não testa fontes físicas.
3. Em cada pasta nova indicada por OFICINA_REGION_FIELDS, usar a preparação de movimentos de [27](ILUMINACAO-PAUSA-RUST.md) e `node tests/parity/region-tablet-finish-check.cjs --prepare`. Usar OFICINA_LIVE_PICKER=finish. Executar `live_assembly` com detail-scene, OFICINA_ONLY portrait e landscape. Limpar OFICINA_ONLY, rodar o comparador com `--measure` na pasta nativa.
4. Compilar `detail_web` e aplicar wasm-bindgen 0.2.131 conforme [27](ILUMINACAO-PAUSA-RUST.md). Para portrait/absent e landscape/web, rodar `node tests/parity/region-live-web.cjs` e o mesmo comparador com `--web-samples --measure`. Não reutilizar pastas de saída. Para isolar regressão, voltar à bancada anterior em `4aacf03` sem substituir a árvore em uso.

| Em artifacts/131 | SHA-256 |
|---|---|
| region-tablet-finish/reference/report.json | `376921e6275a56734a2a6191a33056905da78d054f0be3e6f292b2bf82ac34ed` |
| region-live/run-73/finish-all-native.json | `89f17ba5638a55424ded224c0a15ffacde877b101b035afc5bd39a98f92b1d6e` |
| region-live/run-74/finish-landscape-web.json | `7e34fbe281e303e5ec9adc0ac9171440b8fafbb73131890817d681734a11dcee` |
| region-live/run-74/finish-portrait-absent.json | `47642783c12315a6f3c80cc708140a46b17dbc5617592b4ebad40b6f3001f274` |
| region-live/run-74/detail_web_bg.wasm | `0e4f937aeefd445367d35d81194be647b554d2703fa1cb0f5b9f60489e2a66d3` |

31/12, UTC−3. Entre 22h18min52 e 22h19min59 decorreram cerca de 67 s incluindo preparação, compilações e execuções sobrepostas. Cargo registrou 11,1 s nativo e 9,2 s WASM, os dois replays nativos somaram cerca de 27 s. Os testes dirigidos adicionais couberam dentro da janela. Medição final de imagens e entrega separadas. O intervalo entre a interrupção anterior e a retomada fica fora do cálculo.
