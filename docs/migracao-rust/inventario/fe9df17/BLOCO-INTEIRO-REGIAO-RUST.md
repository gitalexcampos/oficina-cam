# #131 · Retorno de i1 ao bloco inteiro

F3 e F6. UI-7D2980227142, EVT-72C4176F258F e SIM-55417A44AF61. Continua [o seletor](SELETOR-REGIAO-RUST.md), [a vista](VISTA-REGIAO-RUST.md) e [a grade regional](GRADE-REGIAO-RUST.md). [Main fe9df17](https://github.com/gitalexcampos/oficina-cam/tree/fe9df17bdc9875d3366f924650b79fb10d4da0c5).

## Observação real

- [x] REG-RET-01 em `src/index.html:89`, `src/assembly/assembly-simulation.js:17–35` e `src/app/app.js:2999–3017`. Abrir o portátil em contexto descartável offline. Selecionar montagem fixa no exemplo. Gerar Faceamento plano Ø4 sem multipasse ou Paralelo esférico Ø4, passo 1. Simular, seta para a direita no progresso, seta para baixo em Detalhe por região, seta para cima no mesmo controle. Depois Home, End e seta para cima em Qualidade da remoção. `tests/parity/region-switch.cjs` usa teclado dirigido ao elemento, sem comprovar ordem de Tab, popup da plataforma ou leitor de tela.
- [x] 36 estados da referência em Edge 159.0.4402.78, pt-BR, escala 1. Clássico 1440 × 900, tablet emulado 1024 × 768 e 768 × 1024, duas operações e seis estados por combinação. Em i1 a qualidade some, a dica aparece e a qualidade efetiva é acabamento. Saindo de i1 reaparece Detalhada. O foco permanece no seletor acionado. Área 72 × 72 mm em ambos os domínios. Sem remoção nesse ponto inicial. Tempo do programa e ponta mantidos.

| Exemplo | Tempo em s | Detalhada antes e depois | i1 | Rápida | Acabamento |
| --- | ---: | ---: | ---: | ---: | ---: |
| Faceamento | 0,2217826870151464 | 216 × 216 | 450 × 450 | 100 × 100 | 450 × 450 |
| Paralelo | 0,28829518944158206 | 288 × 288 | 576 × 576 | 100 × 100 | 576 × 576 |

## Contrato calculado e verificações

- [x] REG-RET-02 em `src/simulation/simulation.js:280–342,391–415,595–603` e `native/src/cam/whole_grid.rs`. O bloco inteiro obedece à resolução em Rápida e à largura da seção e passo das operações em Detalhada e Acabamento. A grade para medir o volume e a segurança conserva a contagem original. Em peças alongadas, uma segunda grade de exibição pode exceder o comprimento da primeira no eixo maior, limitada a 4096 texels e ao orçamento de área. Não confundir refinamento de exibição com autorização de corte. Metadados somente. Não foram ampliadas as alocações da grade regional.
- [x] Executar `cargo test --offline --locked --manifest-path native/Cargo.toml --lib cam::whole_grid::` (4/4) e `node --test tests/auto/simulation/simulation-quality.test.mjs` (1/1). Este último preserva os controles originais de tempo, NC e simulação. Não qualifica saída NC da candidata.
- [x] `node tests/parity/region-switch.cjs` exige destino novo. Referência `artifacts/131/region-switch/reference/report.json` SHA-256 `136f5d52bbced7cbfd63336e411a358a013e4776fd15614c1debbdd85fc12f47`. Repetir o diferencial com `node tests/parity/region-compare.mjs --parts --grid --whole --web`. Em `whole-grid.mjs`, confrontar campos e alturas iniciais da captura com createStock e comparar com Rust somente os metadados. 257/257 por alvo (Windows e WASM sem imports no Edge), 179 entradas distintas. Aos 157 anteriores somam-se 61 casos de qualidade e amostragem, 36 estados da interface de referência e três recusas de escopo do adaptador. Houve 35 casos de exibição refinada. SHA-256 combinado `79a656ccce4cf6797f5d92a03e8788160fd2985ffe8b65ba66165a3540ab0daa`.
- [ ] Continuam sem aceite o componente gráfico do seletor na candidata, a ligação à janela, a alocação e o avanço simultâneo das duas grades, o recálculo de segurança após a troca e a fidelidade visual. Contrato limitado a XYZ sem bandas, ferramentas planas ou esféricas, sem indexação, cilindro ou rotativo. O chamador valida o perfil e a operação. As recusas explícitas do adaptador não definem regras novas para a main. Não desviar para outra qualidade em falha. Retorno local à bancada `aef14a0`.
