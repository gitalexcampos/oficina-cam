# REG-ZERO-27 · Luz e visualização na pausa

Referência `fe9df17bdc9875d3366f924650b79fb10d4da0c5`, `src/index.html:119`,
`src/app/app.js` e `src/simulation/stock-renderer.js`. Mesmo Paralelo 3D e primeira
pausa automática por haste de [26](PORTA-FERRAMENTAS-PAUSA-RUST.md). Portátil Edge
em pt-BR a 1×, tablets emulados 1024 × 768 e 768 × 1024. A cena e a gaveta
começam 100 px abaixo do topo da tela da referência.

- [x] 27a. Alternar Estúdio/Luz rasante por teclado, percorrer resumo, modo,
  direção e contraste com Tab e Shift+Tab. Direção 0–360°, contraste 0–100%,
  passos de 5, extremos, setas, PageDown, toque no contraste e arraste em
  quatro pontos. Recolher, restaurar e retornar a 315° e 60%. Revisão 4 → 24
  em cada orientação. 74 entradas em 76 estados da referência.
- [x] 27b. `simulation_inspector/lighting.rs` trata controles, foco, gestos,
  acessibilidade e valores. O gesto iniciado no intervalo não rola o painel.
  O host entrega posições fracionárias do PointerEvent sem duplicar o toque
  de compatibilidade. Cada alteração real alimenta a revisão de apresentação.
- [x] 27c. `stock_gpu/view.rs` produz os cinco valores f32 de luz, contraste e
  modo. A expectativa usa as fórmulas do portátil, sem leitura de uniformes da
  GPU original. Na candidata são observados os valores enviados ao shader.
  `StockPass` mantém buffers, pipeline, textura e anexos durante a vida da camada.
  Alterar a luz atualiza 80 bytes de uniforme e redesenha sem reconstruir o
  estoque. Custo de retenção na GPU ainda não medido. Sem wgpu a operação é recusada.
- [x] 27d. 152 observações × 232 campos e seis textos da pausa, sem divergência.
  Preservados estoque de 82.944 alturas, trajetórias de apresentação, relógio,
  câmera observada e aviso. A primeira rodada 67/68 perdeu o primeiro input
  no arraste e truncou o toque no navegador. Corrigido no porte. A sequência
  de referência 355/300/235/155° termina em 155° com quatro revisões nos quatro
  perfis verificados. 20 pares PNG. Diferenças de estilo do foco são aceitáveis.
- [x] 27e. `native/ui/src/localization.rs` é compartilhado. Gerar somente com
  `node tests/parity/region-light-languages.mjs --write`, verificar sem a opção.
  Sete chaves × dez idiomas conferidas com `translateText` e o catálogo do SHA.
  O idioma pt é o padrão da bancada. Verificação textual não comprova fontes.
- [ ] 27v. Verificar no produto menu aberto, ganho de foco por toque a partir de
  outro campo, acessibilidade assistiva, caneta física, teclado virtual, clássico,
  renderização multilíngue, seleção persistente e retorno offline. As imagens
  mostram ainda as lacunas de material e inspeção do acabamento.
  B16 no [backlog](BACKLOG.md) separa o redesenho observado no portátil.

## Medição e repetição

Mesmo procedimento de [25](INSPETOR-PAUSA-RUST.md) com
`region-tablet-light.cjs`, `region-tablet-light-check.cjs` e
`OFICINA_LIVE_PICKER=light`. Em pastas novas, preparar, executar o perfil,
verificar com `--probe` e comparar com `--measure` uma vez. Usar `--web-samples`
no Edge. O teste original `node tests/auto/simulation/stock-renderer.test.mjs`
passou sem modificações. Recuo local à bancada em `2b63e43`.

Pixels que mudaram **dentro da cena candidata** ao variar um ajuste por vez.
O recorte central exclui controles. Não se exige igualdade de rasterização.

| Ambiente | Modo | Direção | Contraste |
|---|---:|---:|---:|
| 69 DX12 paisagem | 19110 | 257 | 18937 |
| 69 DX12 retrato | 18307 | 2825 | 18141 |
| 70 Edge WebGPU paisagem | 19104 | 257 | 18944 |
| 70 Edge WebGL2 retrato, adaptador WebGPU indisponível | 18322 | 2830 | 18178 |

| Artefato | SHA-256 |
|---|---|
| region-tablet-light/reference/report.json | `5e3fcce96bc1572a4358a9147687b0f3a4ea838f624ce614297164879914e9b1` |
| light-all-native.json | `49c0849b65053869d5db51c61dd2188c40e6ef3e5c36d3edf66110a3b3ed24e2` |
| light-landscape-web.json | `cf27814e9b48c4cb5108025271c67d93c38465b5178527f05cef781d8ee9e335` |
| light-portrait-absent.json | `96159494264cf037b067e844a0bedf9ff28d6410748cd5db770269f579152324` |
| detail_web_bg.wasm | `5f115c1e787b665d60ffd33907dff164aa953542aa783736a51ef16c9b850b9e` |

31/12 UTC−3, janela do trabalho principal de integração 18h43min51–18h49min35.
Cerca de 105 s em compilação, teste e comparação sobrepostos (aproximadamente
30% da janela). Duas rodadas, a primeira com divergências. Contabilizadas uma
só vez as execuções simultâneas. Sem estimar o custo da coleta paralela anterior.
