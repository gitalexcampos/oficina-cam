# #131 · Reconstrução das alturas no mergulho

F3 e F6. UI-7D2980227142, EVT-72C4176F258F e SIM-55417A44AF61. [Main fe9df17](https://github.com/gitalexcampos/oficina-cam/tree/fe9df17bdc9875d3366f924650b79fb10d4da0c5). Amplia a prova dos [campos de região](CAMPOS-REGIAO-RUST.md). A referência de trabalho continua sendo o portátil original offline em Edge 159.0.4402.78, português, DPR 1, clássico 1440 × 900 e tablet emulado 1024 × 768 e 768 × 1024.

- [x] REG-Z-01. Montagem fixa, exemplo de superfície, Paralelo Ø4 esférica, passo 1, G54. Gerar, abrir Simulação, Home e 18 vezes → pelo controle de progresso. Depois alternar para i1 e voltar ao bloco, percorrer Rápida, Acabamento e Detalhada. Capturas reais de cada estado. A primeira remoção foi observada com a ponta em [69,5 / 3 / −0,863233716409054] mm a 5,189313409948477 s. Movimento 1, revisão 2, sem aproximação, contato ou retomada. Em cada troca comparar o estoque novo com a main nessa mesma resolução.

| Área ativa | Grade | Removido em mm³ |
| --- | --- | ---: |
| Bloco em Detalhada, inclusive na volta | 288 × 288 | 3,9932508293602544 |
| i1 ou bloco em Acabamento | 576 × 576 | 4,011042297608588 |
| Bloco em Rápida | 100 × 100 | 4,040347596616221 |

- [x] REG-Z-02. `native/src/editor/region_inspector/plunge.rs` e `region_inspector.rs` preservam o alvo em segundos e fazem a busca novamente sobre a grade adequada antes de publicar a nova seleção. A bancada usa `native/ui/examples/fixture/ball_prefix.rs` em comum com a cena. Só entram geometria, perfis dos dois movimentos completos de `simulationMotionSegments`, montagem, duração e passo solicitado na barra. O percurso original é insumo desta prova. A ponta atingida, o volume, a revisão, as alturas e o contato não são entradas. O editor recusa prefixo insuficiente, alvo externo ao mergulho ou alerta. Regras da bancada de teste, sem modificação do produto.
- [x] REG-Z-03. 72/72 comparações exatas dos campos, posição, índice, tempo, remoção, revisão, grade e SHA-256 das alturas, com 18 em DX12 e 54 no Edge WASM (WebGPU, API ausente, adaptador nulo). Em todos os pares há diferenças de pixels nos seletores. Com a leitura comum de movimentos, as seis cenas DX12 de `detail-gpu/run-1` conservaram os 24 arquivos de comparação (PNG, métricas, traçado e alturas) em `detail-regress/prefix-regiao-1` sob `artifacts/131`.
- [ ] A referência percorreu os 18 passos. A candidata dos seletores inicia com o alvo calculado para o passo 18 e recebe as demais teclas. A barra tem prova separada. Sem aceite do enquadramento, cena junto ao seletor, mensagens de inspeção, câmeras modificadas, duas grades simultâneas, monitor completo, outros percursos, NC ou dispositivos físicos. O teste de alerta interrompe a seleção local. Não autoriza a máquina. Retorno a `823e0e0`.

## Repetição dirigida

1. `node tests/parity/region-plunge.cjs` em destino novo. A leitura verifica o relatório `artifacts/131/region-plunge/reference/report.json` SHA-256 `bae7c7685ff95b970443134133812cfbc6ad3f54f2b3d2092d96ea2248bb4570`, a origem e os dois scripts de referência.
2. `cargo test --offline --locked --manifest-path native/Cargo.toml --features region-playback --lib region_inspector::` (5/5). Usar a sequência de campos fechados, com OFICINA_REGION_PLUNGE=1 e sem OFICINA_REGION_POINTER. Destino `artifacts/131/region-fields/run-4/comparison.json`, SHA-256 `33975fed25c05b007a1202c0346a96c2be887a3802dd882d734520b84e5aa75d`.
3. Para verificar o leitor da cena anterior, copiar apenas as seis entradas .input de `detail-gpu/run-1` para um destino OFICINA_DETAIL_SCENE novo. `cargo test --offline --locked --manifest-path native/ui/Cargo.toml --features detail-scene --test detail_scene`. Comparar os 24 SHA-256 dos arquivos windows-* com a rodada de origem.
