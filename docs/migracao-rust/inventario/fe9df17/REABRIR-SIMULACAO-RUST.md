# REG-ZERO-39 · Reabrir a simulação XYZ com resultado vigente

Código testado `15451e03ef0b7ac66f3fff9c339f6c0e197e668e`, main `fe9df17bdc9875d3366f924650b79fb10d4da0c5`. F0 em andamento, extensão de [37](SAIDA-EDITOR-RUST.md) e [38](ZERO-EDITOR-RUST.md). Esta rota usa o rascunho isolado Paralelo 3D, bloco inteiro, qualidade Detalhada, sem troca de zero.

## Aceite local por comportamento

- [x] Partir da pausa por haste, passar por Lateral e fechar pelo X. Devolver o foco a Simular no clássico e ao corpo no tablet. No tablet abrir, cancelar por Escape e reabrir o menu. Conferir alvo, foco e anel de teclado. Reativar pelo comando real. O restante da faixa e do menu continua sem comandos nesta bancada.
- [x] Transferir malha e percursos entre editor e simulação sem substituir o projeto. Em `timeline/reopen.rs`, preparar a sessão antes de consumir o editor. Posição [69.5, 3, 10] mm, instante e progresso zero, velocidade 1×, revisão 5, cursor 0, revisão de material 1, sem reconhecimento herdado.
- [x] Tab até Progresso e End. O primeiro contato de haste com material restante interrompe o avanço em 7.489671661366022 s, cursor 2, remoção 151.88275602121587 mm³, revisão de material 3, projeto 6 e versão de cálculo 7. Pausa ativa, alerta vermelho e nenhum reconhecimento automático. Comparação de bytes das 82.944 alturas f64 em 3 estados de cada uma das 6 execuções, 1.492.992 valores ao todo. Conferência de malha e percursos por estado.
- [x] 42 estados × 101 campos (5 + 8 + 8 por alvo), conferidos em DX12 e Edge 159.0.4402.78 WASM, WebGPU em clássico e paisagem e WebGL2 com pedido de adaptador WebGPU retornando null em retrato. pt-BR, DPR 1. Recortes x,y,l,a em px a partir de 1440×900, 1024×768 e 768×1024 respectivamente [0,71,1440,800], [0,44,1024,694] e [0,44,768,950]. A mesma peça e detalhe em ambos os lados. Vistos os pares new-stop clássico nativo, reopened paisagem web e menu-reopen retrato sem adaptador.
- [x] Ensaios 98/99 rejeitados na revisão visual. Corrigir origem da faixa deslocada 8 px no DX12, rolagem e espaço excedente no alerta que obstruía Mostrar máquina no tablet. Aferir essas áreas nos 101 campos finais. Regressão dirigida da máquina com acabamento em paisagem nativa, 11 estados. Sem mudança do legado.
- [ ] Outros comandos e seletores da faixa, resultado invalidado por novo G54, demais operações, regiões, reprodução contínua, armazenamento, instalação offline e aparelhos físicos permanecem em aberto. Se houver diferença no estado de contato ou estoque, bloquear a rota afetada, retornar à bancada de saída de 37 sem habilitar o comando e reproduzir com entrada nova. Nunca reutilizar o estoque após invalidar o resultado.

## Como repetir e conferir

1. Coleta isolada da main com `tests/parity/region-editor-reopen.cjs`. Em diretórios novos de `OFICINA_REGION_FIELDS`, preparar as mesmas entradas da bancada da árvore clássica, inclusive movimento e malha de view. Usar `OFICINA_LIVE_PICKER=reopen` e `node tests/parity/region-editor-reopen-check.cjs --prepare`.
2. Compilar `live_assembly` e `detail_web` como em 37. Executar por `OFICINA_ONLY` classic, landscape e portrait, com `OFICINA_LIVE_BACKEND` native, web ou absent. Para navegador, `node tests/parity/region-live-web.cjs`. Rodar o comparador com `--probe` e `--measure`, acrescentar `--web-samples` na web. Os pares Oficina-CAM-131-Reopen ficam nos diretórios abaixo.
3. `cargo test --locked --offline --manifest-path native/ui/Cargo.toml --features detail-scene --lib safety_message::` (1 passou), `node tests/parity/region-editor-reopen-languages.mjs` (10 traduções). Rustfmt, sintaxe JS, diff e proteção do legado conferidos.

| Artefato em artifacts/131 | SHA-256 |
|---|---|
| region-editor-reopen/reference/report.json | `c38b0efccfc14ea24acd59ae36ef7ae0ff631b6e81f890eeba81fe0cfe31b8d5` |
| region-live/run-100/classic-reopen.native.json | `3fb44e78751f5b8c8846f296e26f1c8b6b0c11698924233366a97f0200059191` |
| region-live/run-100/landscape-reopen.native.json | `d84c66b83c0af9455efdfb7efc7e33864b16e693b19e609bcff40346f1da3ba6` |
| region-live/run-100/portrait-reopen.native.json | `b27315a5ebb363b0fc7cf916fb970cb22504ced3c4d5a127c3c54aafdf7c88cd` |
| region-live/run-101/classic-reopen.web.json | `4ca1a7f0e3ec5abd581b1d9f947282e598deafc16c65946a653ec6efc84faa4e` |
| region-live/run-101/landscape-reopen.web.json | `57cad8428c639f8882c6913dcf02ad2bbc336ebf59b50a10e3f2d632f98fc81e` |
| region-live/run-101/portrait-reopen.absent.json | `a0f0d4278e61497e89814b45ec15629997660323f490ef19439c1e86bd203577` |
| region-live/run-101/detail_web_bg.wasm | `4e553b72e16178ea1540bf4b7d353d05104a9245739301cb0b32533de2fc6dde` |

31/12 UTC−3. Compilações paralelas de 7,78 e 3,49 s, depois 7,27 e 3,79 s. Janela final de execução e comparações das 23h47min07 às 23h48min13 com regressão sobreposta. Build do componente em 2,29 s. Próximo lote, Legenda e interação com o novo zero no editor.
