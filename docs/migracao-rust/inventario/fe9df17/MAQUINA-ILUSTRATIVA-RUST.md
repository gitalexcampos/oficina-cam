# REG-ZERO-35 · Mostrar máquina na pausa XYZ

Código testado `e82a690effc4dd74f0b1d96a859410832b330766`. Referência `fe9df17bdc9875d3366f924650b79fb10d4da0c5` executada em isolamento. F0 continua aberto.

- [x] Exemplo Paralelo 3D, G54 fixo, bloco inteiro, fresa esférica e haste na primeira pausa por possível colisão. Marcar Mostrar máquina por clique ou toque, Shift+Tab, trocar para Modelo STL e voltar a Material simulado com setas, Tab, desligar com Espaço. Em paisagem incluir rolagem ao topo antes de marcar. O aviso informa que exibir a máquina não inicia a verificação.
- [x] `native/src/render/machine_{pose,shape}.rs` cria apenas geometria visual. `native/ui/src/render/machine.rs` usa o passe de profundidade de estoque ou modelo, sem computação por shader. O controlador em `examples/detail_support/timeline/machine.rs` guarda a câmera e usa a posição e o contato do cursor. A interface em `simulation_inspector/machine.rs` mantém foco, aviso e deslocamento. O desenho não alimenta o cálculo de colisão, curso, remoção ou NC.
- [x] 6 testes de malha/postura em `cargo test --locked --offline --manifest-path native/Cargo.toml --lib render::machine_` e 8 chaves × 10 línguas comparadas por `node tests/parity/region-machine-languages.mjs`. Não atesta legibilidade das traduções em todos os alvos.
- [x] 7 clássico, 8 paisagem, 7 retrato, duas execuções por estado. DX12 nos três, Edge WASM WebGPU clássico e paisagem, Edge WASM WebGL2 sem WebGPU em retrato. Sem desvio em 214 observações e 15 textos por estado, malhas f32 do pórtico (1.204 triângulos), conjunto da fresa (1.680), STL orientado, movimentos compactados e 82.944 alturas f64 por estado. Sem reconhecimento do contato. A grade nesta prova é inferida pelo enquadramento. Os parâmetros efetivos de cada desenho, as mudanças de grade e o próximo contato com a máquina ativa serão testados separadamente.
- [x] Regressões sem máquina nos mesmos binários. Inspetor clássico DX12 19 estados e resultado final retrato WebGL2 10 estados. O código original e os testes de legado permanecem intactos.
- [ ] Bancada parcial. Ações de importar/adicionar, menus de contexto da árvore, fechamento e volta ao editor, outras montagens, GLB, rotativo, curso, colisão estrutural, navegação durante troca de qualidade e validação em hardware Android/iPad continuam fora deste aceite. Não é uma qualificação para usinagem.

## Comparação e reprodução

DPR 1, pt-BR. Áreas (x,y,l,a) em captura real do portátil, clássico (0,153,1440,718), paisagem (0,100,1024,638) e retrato (0,100,768,894). Pares locais `Oficina-CAM-131-Machine-*.png` nos diretórios abaixo, esquerda main, direita egui. Inspeção de máquina ligada no clássico e paisagem e de modelo STL no retrato. Enquadramento, pórtico, avisos e controles desta sequência preservados. Há variação de fonte e suavização. Ao desligar, câmera e caixas voltam aos valores do oráculo. Na área acima da linha do tempo a própria main muda 16.717, 12.845 e 16.715 pixels RGB em relação à pausa inicial, respectivamente. O Rust volta à cena inicial nessa região. Manter a observação para revisão, sem tratar contagem RGB como aceite de comportamento.

1. `region-machine-display.cjs` em tests/parity coleta a referência. Reusar os arquivos selados com o mesmo navegador e fixture. Usar as entradas da [árvore clássica](ARVORE-CLASSICA-RUST.md) e do [modelo](VISUALIZACAO-PAUSA-RUST.md) em diretório novo. Preparar com `node tests/parity/region-machine-display-check.cjs --prepare` para os três modos.
2. `OFICINA_LIVE_PICKER=machine`, `OFICINA_ONLY=classic|landscape|portrait` individualmente. Compilar uma vez `cargo test --offline --locked --manifest-path native/ui/Cargo.toml --features detail-scene --test live_assembly --no-run`, executar o binário com `--nocapture`. Para web, compilar o exemplo detail_web para wasm32-unknown-unknown, gerar glue web com wasm-bindgen 0.2.131 e rodar `node tests/parity/region-live-web.cjs` com `OFICINA_LIVE_BACKEND=web|absent`. Comparar via `node tests/parity/region-machine-display-check.cjs --measure`, adicionar `--web-samples` para web. A opção `--probe` verifica os dados antes dos pares.
3. Desvio funcional bloqueia o recorte. Conservar a pausa, comparar com `9e2e34f` em isolamento, retirar a camada ilustrativa se necessário, sem alterar a tolerância ou o oráculo.

| Artefato em artifacts/131 | SHA-256 |
|---|---|
| region-machine-display/reference/report.json | `5dca656a777dd17dab973c783e0f3e6a51937f75a8bb706f05d9c6e9f97f8b22` |
| region-live/run-90/classic-machine.native.json | `ade6b65f8cc25ad091c533e305b5938109628986db0cae1da8ad75d035755a8e` |
| region-live/run-90/landscape-machine.native.json | `b27d00000b9de9b5f13ec328985b6697a861265187d7f9328fdce70fef9cd591` |
| region-live/run-90/portrait-machine.native.json | `7e0f6a5ffb3a803ebcea6ec9c235945e5097c5fc252525cb20fa22f8f1175b62` |
| region-live/run-91/classic-machine.web.json | `41e08d76e5d5abae9b93e004721fa3009f27c079a2f0dec736bfb5456cb02146` |
| region-live/run-91/landscape-machine.web.json | `53cccad4e4e9d11fa77e00136e3f588d497f6bdb75f4caa66155bd111394264b` |
| region-live/run-91/portrait-machine.absent.json | `213270fe6fc5ad95e426a1b107dfc7537ef53d58d0831fcce0ea37888db55f7e` |
| region-live/run-91/detail_web_bg.wasm | `64ac95c873231247651a482a8652fc13f80914f3882e5afd61f0fea346ebec54` |

31/12 UTC−3. Preparo e compilação em paralelo das 23h08min42 às 23h08min53. Cargo 9,20 s nativo e 4,21 s WASM. Execuções, medições e regressões de 23h09min09 a 23h10min33 com sobreposição. São janelas observadas, incluem intervalos de revisão e não permitem inferir uma porcentagem exclusiva da sessão.
