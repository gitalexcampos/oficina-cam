# #131 · Progresso na simulação regional

F0, F3, F6 e F7 · UI-7D2980227142 · `fe9df17bdc9875d3366f924650b79fb10d4da0c5`. Continuação do [painel](PAINEL-REGIAO-RUST.md). Caso qualificado para os testes, uma peça fixa i1 sem fixações, Paralelo esférico Ø4, mm, G54 com origem padrão, grade de acabamento 576×576, pt-BR. O cursor cobre a espera, o mergulho vertical e o primeiro avanço linear até o contato da haste. Não há reconhecimento ou autorização de retomada.

## Evidência de origem

- [x] `node tests/parity/detail-scene.cjs --seek` abre a versão portátil em perfil descartável offline, executa a rota pelo exemplo real, gera a operação, seleciona a região, pede o resultado final e para no contato. `tests/parity/detail-seek.cjs` acompanha os pedidos de entrada e o valor confirmado. Edge 159.0.4402.78 em DPR 1. Clássico 1440×900, tablets emulados 1024×768 e 768×1024. Relatório `artifacts/131/detail-range/reference/report.json` com SHA-256 `d4ba20ef97f9e6a262eed088ce490834c21648ac7e0fe010378c275fd0513022`.
- [x] Um ensaio anterior em `detail-seek/reference` (SHA-256 `ca94e6674a2efc21cc241708fd06e423969684949329b17a233fb26297bf5263`) mostrou que o toque na barra manteve foco em sim-end na main. Sem clique posterior, as teclas não operaram a barra nos tablets. O segundo ensaio separa toque de clique. O adaptador nativo Windows usa mouse em ambos os acionamentos. Para o primeiro clique nativo em layout de tablet o foco é comparado com a observação de mouse da mesma sequência. Prova de toque somente no navegador, emulada. O controle externo sim-end ainda não é renderizado pela bancada, que confere se a barra tomou o foco.
- [x] `src/app/app.js:3021–3061,3082–3088`, `src/simulation/simulation.js:605–612,645–685`, `src/ui/path-display.js:12–34` e `src/index.html:89` → `native/src/cam/detail_seek.rs`, `native/src/editor/detail_readout.rs`, `native/ui/src/timeline/progress.rs` e `native/ui/examples/detail_support`. Os movimentos íntegros vêm da referência. Ponto de contato, relógio, posição, remoção e textos são calculados pela candidata. Hora da interrupção recuperada pela mesma bisseção, com verificação da haste antes do corte. Fora do prefixo sem contato, recusar extrapolação. A aproximação sem colisão tem teste de núcleo e não tem aceite de apresentação.
- [x] `cargo test --offline --locked --manifest-path native/Cargo.toml --features region-playback --test detail_seek --test detail_readout`, quatro testes de cursor e cinco de leitura. Dois testes de layout em `cargo test --offline --locked --manifest-path native/ui/Cargo.toml --features detail-scene --lib timeline::`.

| Evento | Pedido / 1000 | Confirmado / 1000 | Revisão |
|---|---:|---:|---:|
| Pausa inicial | — | 26 | 3 |
| Centro, por toque no tablet ou mouse no clássico | 500 | 26 | 3 |
| Centro, por mouse | 500 | 26 | 3 |
| End | 1000 | 26 | 3 |
| Seta para a esquerda | 25 | 25 | 5 |
| Seta para a direita | 26 | 26 | 7 |
| Home | 0 | 0 | 8 |
| Seta para a direita | 1 | 1 | 8 |
| Page Up | 101 | 26 | 10 |
| Page Down | 0 | 0 | 11 |
| End | 1000 | 26 | 13 |

Na referência, voltar ao passo 25 repõe o material antes de avançar até 7,207379736039552 s e retirar 130,3858547982587 mm³. O passo 26 vindo de 25 é uma fração local do segmento. A pausa ocorre em 7,476756606484664 s com remoção de 147,29899529559364 mm³. Ao pedir o fim desde zero, os valores são 7,4767566064376565 s e 147,29899529558963 mm³. A posição final coincide. Preservar a diferença numérica entre os dois caminhos. Não reutilizar o valor da primeira parada.

## Reprodução e pendências

Seguir [Painel](PAINEL-REGIAO-RUST.md), diretório novo `artifacts/131/detail-range/run-N`. No Windows, `--test timeline` seleciona a rota de progresso pelo nome do diretório pai. `detail-check.cjs --web --touch-probe` permite validar somente toque e clique em WebGPU paisagem. `--web` exercita todos os modos previstos na bancada e `--measure` retém as diferenças de pixels. A conferência sem essa última opção exige igualdade visual.

- [x] Em run-1, 60 grades iguais por hash e seis divergências de foco no toque emulado. O adaptador enviou o primeiro pressionamento antes de informar o toque. O ensaio isolado confirmou a correção na liberação do ponteiro. Retirada a instrumentação temporária de diagnóstico.

- [x] Em `run-6/comparison.json`, SHA-256 `5ebcd8c5e61d4140c1d693099213b98e69a2a2ee4aa04101540947b3ef130903`, 132 estados nos três tamanhos em Windows DX12 fora de tela, Edge WASM WebGPU, Gl sem API e Gl com adaptador nulo simulados. Comparação exata do pedido, tempo confirmado, posição, índice, remoção, revisão, alerta, leituras, legenda da ponta, caixas de layout e foco local após as ações. 60 grades idênticas por hash. O indicador de tempo da espera e a legenda da ponta foram mantidos como aparecem no aplicativo de referência.
- [ ] A paridade visual permanece aberta. Em DX12 clássico no passo 25 diferem 325.968 de 560.060 pixels. São 259.877 de 451.704 durante a espera em paisagem WebGPU e 243.391 de 404.088 ao voltar ao contato no Gl sem adaptador em retrato. Conferir arraste contínuo, início do foco na pressão do mouse, leitor de tela, gestos verticais, dispositivos físicos, outros programas, unidades e tradução. Não há aceite da reprodução completa, transporte assíncrono, outros alertas, integração da aplicação, PWA ou uso em máquina. Manter a distribuição anterior e retirar o recorte experimental de qualquer fluxo que extrapole a referência.
