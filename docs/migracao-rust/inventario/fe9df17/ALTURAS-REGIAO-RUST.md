# F6 · Alturas da região e remoção com duas ferramentas

[Grade](GRADE-REGIAO-RUST.md) · [Fonte congelada](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/simulation/simulation.js#L413-L445) · [Movimento e segurança](../../../../src/simulation/simulation.js#L645-L685) · [Comparador](../../../../tests/parity/detail-frames.mjs) · [Programa sintético](../../../../tests/parity/detail-oracle.mjs).

## Decisões e limites

O núcleo oficina-cam-core 0.1.0, MIT, já calcula a varredura em Rust. Na web original cada estoque tem sua instância WASM. A ABI de simulation_init guarda um único Grid por thread. Duas inicializações consecutivas no mesmo processo substituiriam o estoque anterior. A opção rust-playback expõe [HeightField](../../../../cam-core/src/simulation/playback.rs) com grade própria, sem ponteiro global, sem modificar o algoritmo Grid::sweep nem trocar a ABI existente. A opção region-playback do pacote experimental habilita essa via. Nenhuma biblioteca adicionada ou substituída.

1. [region_seed](../../../../native/src/cam/region_seed.rs) recebe a grade já validada, topo, fundo, sobremetal e fontes já resolvidas pelo host. Mantém separadas as regras de interseção do envelope e do estoque anterior. O estoque anterior substitui as alturas por célula, inclusive onde a margem está parcialmente descoberta. Não usar este resultado como preparação de furos ou rasgos.
2. [region_playback](../../../../native/src/cam/region_playback.rs) assume material de superfície única. A criação equivale ao primeiro reset da simulação. Cada instância guarda a semente original e as alturas vivas. O retorno restaura o conteúdo no mesmo buffer. O perfil limitado à plana e à esférica recebe o raio efetivo nas coordenadas originais. Conservar acumulação por linha e coluna, inclusive quando uma variação de altura não altera o volume arredondado.
3. A fonte externa resolve as operações, tempo e segurança. Aplicar somente segmentos elegíveis com duração positiva depois de limitar o movimento. Não reaplicar rápido, espera ou corte parcialmente consumido. O adaptador local de testes recebe apenas os trechos medidos. Não é um leitor de projetos, autorizador de programa, relógio ou monitor de colisão.

## Execução dirigida

Na raiz da experimental, com o ambiente local de REGIAO-F0 e NODE_PATH de Playwright Core, usar os comandos abaixo. Os executáveis de teste só recebem dados sintéticos em memória.

```powershell
cargo test --locked --offline --manifest-path cam-core/Cargo.toml --features rust-playback --target-dir native/target --lib simulation::tests
node tests/auto/kernel/simulation-kernel-parity.test.mjs
cargo test --offline --locked --manifest-path native/Cargo.toml --features region-playback --test region_playback --test region_seed --test region_grid
cargo check --offline --locked --manifest-path native/Cargo.toml --features region-playback --target wasm32-unknown-unknown --lib
cargo build --locked --offline --manifest-path native/Cargo.toml --features region-playback --example detail_frames
cargo build --locked --offline --manifest-path native/Cargo.toml --features region-playback --target wasm32-unknown-unknown --example detail_wasm
node tests/parity/detail-frames.mjs --web
```

- [x] Dois testes originais Rust de simulação e 108 pontos da prova JS original do núcleo. O teste de origem inclui perfis fora do recorte novo. Na candidata passaram cinco testes de preparação, quatro de grade e três de remoção, inclusive memória independente, reset, limites, entradas inválidas e sinal de zero. Permanecem avisos existentes de depreciação nas dependências locais.
- [x] ARQ-FAB521FA2229, GRP-76D51FC4F783 e GRP-6F3545276D17. Programa de duas ferramentas do teste de montagem, área second 24 × 24 mm, 900 × 900 células. Verificação analítica com o limite original de 1e-7 mm na referência. JS forçado e WASM incorporado foram distinguidos pelo buffer e conferidos em 19 passos. A região inclui passadas cuja ferramenta entra pela lateral mesmo quando o centro fica fora.
- [x] Conferência exata das alturas por SHA-256 dos bytes f64, volume, revisão e metadados em Windows e WASM no Edge 159.0.4402.78. Além dos 19 passos, cinco estados iniciais com envelope, estoque anterior, células não finitas no predecessor, margens e precedência da primeira operação. 24 estados por alvo, 17.581.700 amostras por alvo contando repetições. Relacionados também ARQ-9725EC1EEA17 e ARQ-DE3617722153. Hash das expectativas `ab622378c13035620fe66f917cfa347c10a84dc6086cfb69e46e68b96b3d4210`.
- [x] Fim, retorno ao início, avanço até 33% e novo fim. Revisões finais 5 e 10. Mesmo volume removido 247,73098518201186 mm³ e mesmas alturas `edc98a4d0a9d55763e95f73cd2948da17d04dfd3fcf18c6898cb8206e9620cd9`. Na referência, G-code antes e depois idêntico em memória `8557003277caa200eaa24ecd138ff5dae786b6331d6de641dfd169f604c50205`. Sem escrita ou envio a máquina.
- [ ] O relógio e os segmentos continuam vindo da referência. Esta prova não cobre geração nativa de NC, parada por contato, demais perfis, cavidades, displayStock refinado, preparação especial ou reprodução integrada. Não usar em produção. Se houver divergência, manter a opção desativada e preservar a entrada do primeiro ponto diferente. Nenhuma alteração na suíte original.
