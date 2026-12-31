# REG-ZERO-26 · Porta-ferramentas translúcido na pausa

Referência real `fe9df17bdc9875d3366f924650b79fb10d4da0c5`. Mesmo Paralelo 3D,
pt-BR, DPR 1, 1024 × 768 e 768 × 1024, emulação com toque, origem Y do recorte
100. Segue [25](INSPETOR-PAUSA-RUST.md), em bancada isolada.

- [x] 26a. Na primeira pausa por haste, caixa e rótulo Ø28 × 35 mm alteram a
  transparência do corpo e da tampa. Haste vermelha e alerta continuam presentes.
  Enter não comuta, Espaço comuta. A apresentação não libera a colisão.
- [x] 26b. Ocultar a ferramenta desabilita a caixa e o rótulo, sem apagar a opção.
  Pressioná-los não altera a revisão. Recolher e restaurar a gaveta preserva o
  bloqueio. Reexibir recupera a opção. Exercitada também com percursos visíveis.
- [x] 26c. 43 entradas e 45 estados por conjunto, revisão 4 → 12 por orientação.
  90 observações × 210 campos e 6 textos, incluindo foco, scroll, caixas,
  pausa, câmera e estado de desenho. 18.900 campos e 540 textos coincidentes.
  Mantida a verificação dos 82.944 valores de estoque e do buffer de percursos.
- [x] 26d. 20 pares PNG reais. Ao alternar entre `holder-box-on` e
  `holder-space-off`, os pixels modificados dentro da cena em paisagem foram
  13.502 / 13.170 / 13.169 (referência / DX12 / WebGPU), no retrato
  8.285 / 8.264 / 8.263 (referência / DX12 / WebGL2). A diferença inferior em
  paisagem coincide com a sobreposição da linha do tempo. Métrica de diagnóstico.
- [ ] 26v. O par em paisagem mostra a lacuna de “Inspecionar acabamento” no
  painel integrado. Também faltam ações da barra superior, outras opções,
  idiomas além de pt-BR, persistência no produto e dispositivos físicos.
  Sem aceite do inspetor inteiro, do clássico ou do cálculo completo.

## Reprodução

Partir do procedimento de [25](INSPETOR-PAUSA-RUST.md), usando
`tests/parity/region-tablet-holder.cjs` na coleta, `region-tablet-holder-check.cjs`
na preparação e validação e `OFICINA_LIVE_PICKER=holder`. Guardar cada execução
em pasta própria de `artifacts/131/region-live`. DX12 em run-65, Edge com
`--web-samples` em run-66, WebGPU em paisagem e adaptador indisponível em retrato
(WebGL2). Após `--probe`, rodar `--measure` uma vez para montar os pares.
Recuo local ao conjunto anterior `7075d09`, sem alteração no legado ou na main.

| Artefato | SHA-256 |
|---|---|
| region-tablet-holder/reference/report.json | `6904a7c2ad6410ce0cf9d43279817ec6b77a7eac9f0cf5066978bf35516a07e5` |
| holder-all-native.json | `b74c1303b3b89fd07cc7691f11dd5a16648e601fafd53345b46604aded17e6ea` |
| holder-landscape-web.json | `4adcefa1b43df3ced839c624b31be6f0704a917bb0b95d2913d47968746c6f86` |
| holder-portrait-absent.json | `fd9652987eee2ea9928f97330f8c829dd0d7f65bbcd468664a3506ca1429b338` |
| detail_web_bg.wasm | `6276a9d24bd3b9d13c90bfe02f34847990c08722203f01219683b2539db4ecf3` |

31/12 UTC−3. Na janela 18h35min12–18h39min43 até obter os pares, cerca de 43 s
na rodada de compilação e testes sobrepostos mais aproximadamente 4 s de
comparação, perto de 17% da janela. Não inclui a coleta paralela da referência,
revisão visual posterior ou tempo total da sessão.
