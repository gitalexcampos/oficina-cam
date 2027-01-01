# REG-ZERO-30 · Material simulado e Modelo STL

Código testado `5109ff205365125ca5d41d05e571a887cb38758d`. Main `fe9df17bdc9875d3366f924650b79fb10d4da0c5`. Mesmo recorte e perfis de [29](ACABAMENTO-PAUSA-RUST.md), sem fechamento de fase.

- [x] `src/index.html` 105, `src/app/app.js` 2723–2760, 2999–3017, 3062, 3066 e gestão de revisão. Na pausa, mostrar percursos, Tab, ArrowDown para Modelo STL, recolher e restaurar, desligar por toque, ligar por Espaço, voltar ao seletor, ArrowUp para o material, Shift+Tab e desligar os percursos. Paisagem inclui rolagem nas duas direções.
- [x] A malha de entrada é da montagem orientada i1 real. Os 1.152 triângulos alimentam o conversor de exibição. Os 3.456 vértices com normais em f32 coincidem byte a byte com `src/ui/model-renderer.js`. A posição da câmera, os 19 valores enviados ao shader, o estado de foco, a rolagem e os alvos permanecem iguais à referência. O observador lê qual camada foi apresentada, além do valor do campo.
- [x] `native/ui/src/simulation_inspector/view.rs` compartilha seletor e localização. `native/ui/examples/detail_support/timeline/assembly.rs` guarda o modo no mesmo objeto da projeção do bloco inteiro. A volta da região usa o estado salvo. A inspeção força estoque. `inspection.rs` usa uma só câmera para fundo, grade, superfície, bordas, percurso, ferramenta e planos. `native/ui/src/render/simulation_model.rs` liga a malha ao renderizador existente e libera a textura. Requer RGBA8, profundidade e MSAA 4×, sem compute. Falta de suporte recusa o caminho. O fallback de desenho por CPU do portátil não está coberto.
- [x] Quatro execuções (DX12 retrato e paisagem, WASM WebGPU paisagem e WebGL2 sem adaptador WebGPU em retrato). 52 estados, cada um com 97 campos e dez textos com oráculo (G1 do overlay continua sem transcrição na coleta). Trajetória empacotada e 82.944 alturas invariantes em cada execução. Relógio 7,489671661366022 s, alerta de haste não reconhecido, revisão 4→10 por quatro mudanças de percursos e duas de visualização. Sem edição de câmera nem mudança de versão de cálculo. Vinte pares de imagens em `artifacts/131/region-live`.
- [x] Transição com câmera fixa alterou de 18.042 a 18.928 pixels RGB na região central em cada direção. Verificação de que a peça mudou efetivamente na tela. Nas imagens inspecionadas de paisagem DX12 com percursos e retrato WebGL2 sem eles, seletor, planos, alerta e sobreposições ocupam os locais familiares. Diferenças de tipografia e opacidade. Mostrar máquina permanece ausente. Recolher preserva a escolha de STL.
- [ ] Clássico, toque e caneta físicos, demais densidades e dispositivos, edição de faces, seleção, outros modelos, máquina e combinação com comandos de qualidade/região na mesma sequência real. Não confundir a vista STL com usinagem de malha. Sem novos cálculos CAM, alterações de NC ou dependências.

## Reproduzir

1. Usar a mesma preparação de [29](ACABAMENTO-PAUSA-RUST.md) com `region-tablet-view.cjs` para coleta isolada e `region-tablet-view-check.cjs --prepare` para cada diretório de replay. Não sobrescrever a referência existente. A preparação verifica SHA, scripts, malha e movimento e entrega somente triângulos, ações e entradas da cena.
2. Em `native`, `cargo test --offline --locked --features region-playback --test region_view` passou. Em `native/ui`, `cargo test --offline --locked --features detail-scene --lib -- localization::tests::resolves_each_generated_key_at_its_language_index` passou. `node tests/parity/region-light-languages.mjs` confirmou 340 textos incluindo as 30 combinações novas. Validação de texto não certifica todas as fontes e quebras.
3. Reproduzir `live_assembly` e `detail_web` conforme [29](ACABAMENTO-PAUSA-RUST.md) com OFICINA_LIVE_PICKER=view. Comparar com `node tests/parity/region-tablet-view-check.cjs --measure`, adicionando `--web-samples` para Edge nas duas combinações. `--probe` confere os dados sem gerar os pares. Para isolar regressão comparar com `486738f`, sem alterar a base.

| Artefato em artifacts/131 | SHA-256 |
|---|---|
| region-tablet-view/reference/report.json | `14eb312e387692f95219fb640755f6439564adb448f5d8adfb8324636d421760` |
| Malha XYZ f64 | `3f3ca05f75a18b743f983ad99a3c4abc49dd3e9edc2bbd26f44ae732a954e5b5` |
| Vértices e normais GPU | `39368e2b53fee6cef089b8eb5d58dadd50a8be043d4a0ae68e4195784ab88ae6` |
| region-live/run-75/view-all-native.json | `2978b2f9951d734c8d0a5b0082a4f75bc28ea535dd83696eac28d81abc0994c0` |
| region-live/run-76/view-landscape-web.json | `46364cf552b884d47acfd670d7662d3519bb878762a1a3bcf323da36754a7426` |
| region-live/run-76/view-portrait-absent.json | `93130c13dcb3cb3ceab822ddd9ed3f829fd815b1ce76c77a207e01dae716e7bf` |
| region-live/run-76/detail_web_bg.wasm | `0e9797d01ce3148330c341be2533dde097d57fa97d01afaae0252f5c908117bd` |

31/12, UTC−3. Builds Cargo de 3,57 s nativo e 3,48 s WASM. De 22h26min08 a 22h26min29 os replays dirigidos ocuparam cerca de 21 s de relógio com sobreposição. Geração de pares e coleta do portátil separadas. Próxima prova em Ver resultado final, inclusive o caminho desde Proximidade.
