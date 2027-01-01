# REG-ZERO-37 · Volta ao editor após a simulação XYZ

Código testado `17b37ee06647f741e1b4d3425fcbb6d184b0df2b`. Base executada `fe9df17bdc9875d3366f924650b79fb10d4da0c5`. Continua [35](MAQUINA-ILUSTRATIVA-RUST.md) e [36](MAQUINA-ACABAMENTO-RUST.md) na bancada isolada de F0.

## Percursos de teste

- [x] Na primeira pausa do bloco inteiro, ir para Lateral, fechar pelo X e acionar Topo no editor. Nos tablets, antes da vista lateral, recolher e restaurar o inspetor. Em separado, ir a Lateral, ligar a máquina, fechar com Escape e acionar Topo. Na paisagem, antes de ligar a máquina, reproduzir a rolagem interna 250 → 0 com a roda já registrada em 35.
- [x] 31 estados da referência real em pt-BR, DPR 1. Clássico 1440 × 900 (área comparada 0,153,1440,718), paisagem 1024 × 768 (0,100,1024,638), retrato 768 × 1024 (0,100,768,894). Pares obtidos da tela integral da main e da bancada, à mesma escala. Em cada alvo, 4 + 5 estados clássicos, 6 + 5 em paisagem, 6 + 5 em retrato. DX12 e WASM no Edge (WebGPU nos dois primeiros perfis, WebGL2 sem WebGPU no terceiro). Total de 62 observações sem divergência nos campos comparáveis.
- [x] `simulation_inspector/close.rs` e `timeline/origin/returned.rs` transferem o modelo e as trajetórias ao editor em `render/editor_preview.rs`, liberando a sessão, o inspetor, o relógio e a máquina. Verificados estado, câmera, seis projeções, limites, botões, revisão, visibilidade e retorno de interação em 69 posições por amostra. Os 68 caminhos e a malha conservam os bytes originais antes/depois. Alturas da pausa verificadas por SHA-256. Rejeitar a saída se ressurgir um dono de simulação ou o modelo perder seus dados. Em regressão, isolar esta rota e voltar ao hospedeiro anterior à transferência na branch experimental, mantendo os oráculos.
- [x] Cinco testes dirigidos de saída e câmera, validação de 100 textos nos dez catálogos, sintaxe Node, rustfmt e diff do legado. Inspeção de imagens reais de retorno e de Topo. Diferenças tipográficas e de borda visíveis.
- [ ] Foco em Simular do ribbon clássico após o fechamento fora do recorte (posição 68 marcada −1 somente nesse estado em quatro execuções). Faltam Definir zero no editor, comandos restantes da árvore e ribbon, retorno de outros fluxos, projeto persistido, NC, navegadores e dispositivos físicos. A bancada não salva e o teste do tablet é emulado.

## Reprodução

1. Usar entradas e compilação de [35](MAQUINA-ILUSTRATIVA-RUST.md) em diretórios novos. Coleta `tests/parity/region-machine-exit.cjs`. Preparar `node tests/parity/region-classic-tree-check.cjs --prepare` e `node tests/parity/region-machine-exit-check.cjs --prepare`. Conferir `node tests/parity/region-exit-languages.mjs` e `cargo test --offline --locked --manifest-path native/Cargo.toml --test simulation_exit --test view_preset`.
2. Definir `OFICINA_LIVE_PICKER=exit`, `OFICINA_ONLY=classic|landscape|portrait`, `OFICINA_EXIT=close-button|escape`, `OFICINA_LIVE_BACKEND=native|web|absent`, uma opção por variável. Rodar o executável live_assembly ou `node tests/parity/region-live-web.cjs`. Conferir `node tests/parity/region-machine-exit-check.cjs --probe` e depois `--measure` para pares e JSON. Incluir `--web-samples` em ambos no navegador.

| Artefato em artifacts/131 | SHA-256 |
|---|---|
| region-machine-exit/reference/report.json | `7e7feeb3b787e8836b468e448e6506cfaf819ceb53532923ca15408a07413e8e` |
| region-live/run-94/classic-exit-close-button.native.json | `2964c6e180b44e55bf6bab3a0a8ff60e6750783fe1f4f2dbc0d65daa83ae1b49` |
| region-live/run-94/classic-exit-escape.native.json | `fd6285016c35286b2d692977c35a44d2c09fb2a51f46ac4c8a38564286e1bc33` |
| region-live/run-94/landscape-exit-close-button.native.json | `09da9b5dc665363927400a75594e7c7ba4cbf4e963cd7022ca8da4a7767e7f11` |
| region-live/run-94/landscape-exit-escape.native.json | `d76362d243d49d37bee58b7bedf96c1cb502c4d00c66bc14b461be3ead7597cd` |
| region-live/run-94/portrait-exit-close-button.native.json | `4bb7ef19675f84e1baee9e07be58ccb7b61ccdd81b4be72f8d095c1f62597bdf` |
| region-live/run-94/portrait-exit-escape.native.json | `6b3022fe4899626934435723c4b1ade7524a81ee403cd1f326f9f680ad786c8f` |
| region-live/run-95/classic-exit-close-button.web.json | `7e06a81dd55830c66479ebdc7d472bfdb3ada4a3346ca741a0d7cec426928a02` |
| region-live/run-95/classic-exit-escape.web.json | `d27f3e0e2d121bb4320945007cc27066b74334da5c44e2f42f8d2151c2ae5701` |
| region-live/run-95/landscape-exit-close-button.web.json | `ebad2799b25e6a265bacc49a903a676b675e0d3fdf143f7bfb2633bcba1b56b7` |
| region-live/run-95/landscape-exit-escape.web.json | `5a5b2a1463ae92727f82a4b768927c741c0978096cacaefb1e19635d49e3617c` |
| region-live/run-95/portrait-exit-close-button.absent.json | `46915db90f63f664f5561524c0b3c9989ae7d642fa41ff2b2d86460c950272d5` |
| region-live/run-95/portrait-exit-escape.absent.json | `b12b565344d71a65cfdfe04ed22d212d8070f5f8e0325b23a536bb96814a2eee` |
| region-live/run-95/detail_web_bg.wasm | `5d3818b81f90ad16dfdf880e315ec2fb0bd25c7702345f026e98f87adb9bb603` |

31/12 UTC−3. Compilações DX12 8,38 s e WASM 3,91 s simultâneas. Replays de 23h24min03 a 23h25min35, término das comparações e gravação dos pares às 23h27. Janelas incluem espera e trabalho simultâneo. Sem duplicar os intervalos na contagem. Próxima verificação independente, editar o zero após o fechamento.
