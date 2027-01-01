# REG-ZERO-31 · Ver resultado final no primeiro contato XYZ

Código testado `016e03c777e62b6caf9432547d4f6e0bd8b48016`. Mesma referência `fe9df17bdc9875d3366f924650b79fb10d4da0c5`, prévia, recorte e alvos de [29](ACABAMENTO-PAUSA-RUST.md). Ensaios independentes de F0, sem aprovação de fase.

- [x] Em `src/app/app.js` 2914–2916, 3044–3049 e 3060, **Ver resultado final** pede a duração. O botão não reconhece uma colisão e não emite input de progresso. A segurança pode parar a reprodução imediatamente. A área rolável deve mostrar o aviso de novo.
- [x] Em `native/ui/src/simulation_inspector/end.rs` há acionamento por toque e teclado, indicação de foco e nota do escopo. **Simular selecionadas** está desabilitado na prévia sem operações salvas. Este recorte não habilita a simulação de um programa salvo. Em `examples/detail_support/timeline/assembly.rs` o comando usa a mesma busca verificada da linha do tempo, com recusa fora do prefixo. A posição do alerta é resolvida na gaveta.
- [x] Em ambas as orientações, rolar até o fim, tocar, rolar de novo, Enter, Inspecionar acabamento, Shift+Tab, ArrowUp, rolar e tocar novamente. Primeiro toque e Enter preservaram estado, tempo, estoque e alerta inicial. O foco visível de teclado diferenciou Enter de toque. A gaveta passou de 577 px (paisagem) ou 321 px (retrato) a 250 px após cada parada.
- [x] Desde Proximidade (7,4767566064376565 s), o último toque para em 7,489671661338473 s com fração local 0,12107930740329298. Revisão do estoque 3→4. As alturas finais voltam a coincidir com a pausa inicial. Nenhum reconhecimento implícito, câmera e cálculo intactos. Revisão do projeto 6, uma edição de câmera.
- [x] Quarenta estados, 88 campos e 11 textos com oráculo por estado, mapas completos de alturas verificados e 40 pares de imagens. O texto extra do overlay G1 não foi coletado. Pares conferidos incluem o rodapé em paisagem WebGPU e o último alerta em retrato DX12. Botões, aviso e nota legíveis. Há pequenas diferenças de fonte e de posição do resumo de luz. Continuar ainda ausente após reconstrução da grade. Preservar a recusa até validar a extensão dos movimentos reais.
- [ ] A nota cobre o topo relativo G54 em mm, uma prévia simples CNC XYZ + A, Mach3. Falta cobrir demais controladores, unidades, programas, simulação acumulada, máquina visível, demais perfis e aparelhos físicos. Os botões dependentes de operações salvas não foram acionados.

## Testes e reprodução

1. Seguir [29](ACABAMENTO-PAUSA-RUST.md) com a coleta isolada `region-tablet-end.cjs` e o verificador `region-tablet-end-check.cjs`. O verificador depende da coleta anterior de acabamento. Preservar diretórios, usar `--prepare` e OFICINA_LIVE_PICKER=end, mesmo `live_assembly` e `detail_web`, concluir com `--measure` e `--web-samples` no navegador.
2. `node tests/parity/region-light-languages.mjs` verificou 360 entradas e a nota nos dez idiomas. `cargo test --offline --locked --manifest-path native/ui/Cargo.toml --features detail-scene --lib -- localization::tests` passou nos três casos. Nenhuma alteração em CAM, formatos ou G-code.
3. Run-77 interrompido. O driver nativo esperava 576² na segunda linha, que na fita nova é rolagem em 288². Corrigida a identificação pelo estado, sem alterar dimensões, tolerâncias nem referência. Repetido só o nativo em run-79. O WebRunner já observava o estado e passou em run-78.
4. Em caso de regressão isolar por comparação com `24653f4`. Não promover a bancada. Próximo ensaio, continuação explícita após inspeção com perfil real de avanço a 1×, relógio registrado e proteção contra extrapolação.

| Artefato em artifacts/131 | SHA-256 |
|---|---|
| region-tablet-end/reference/report.json | `3f8e31b7dc9f6bd328c686cef8529de9df075192acb44d3c9193fbdb6c37568e` |
| region-live/run-79/end-all-native.json | `930880c54e639b73915f49bcc528e5f618134e28a9ba9e87b054ddf9f7df5f9b` |
| region-live/run-78/end-landscape-web.json | `a1177671985ca494dc5008d4cf52e15dc566399ddcb74b1b2aa1107e6f139851` |
| region-live/run-78/end-portrait-absent.json | `c02ce79f89c344aab3ac0770565e5ca6b4613267d079114ea5288dbfbac84430` |
| region-live/run-78/detail_web_bg.wasm | `29a8e367c4b97a0d363943fb1e40e25dd64af27be38f2c3dd3b1b0dd12b892ae` |

31/12 UTC−3. Primeira rodada de 22h31min22 a 22h31min43 com sobreposição dos alvos. Ajuste nativo de 22h32min03 a 22h32min45 incluindo 2,25 s de compilação e cerca de 33 s de execução. Geração de imagens e comparação visual à parte.
