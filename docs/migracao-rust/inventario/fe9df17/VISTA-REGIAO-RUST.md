# F0 / F3 / F6 · Três regiões e retenção da vista inicial

[Referência congelada](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L2999-L3017) · [UI-7D2980227142, EVT-72C4176F258F e SIM-55417A44AF61](REGIAO-F0.md) · [Seletor](SELETOR-REGIAO-RUST.md) · [Estado Rust](../../../../native/src/editor/assembly_region.rs) · [Teste](../../../../native/tests/region_view.rs).

## Como conferir

1. Usar o mesmo portátil e ambiente de REGIAO-F0. [stock-region-parts.cjs](../../../../tests/parity/stock-region-parts.cjs) cria um arquivo sintético, com a disposição de [assembly-machining.test.mjs L12–23](../../../../tests/auto/assembly/assembly-machining.test.mjs#L12-L23). Conferir a volta por parseProject. Executar `node tests/parity/stock-region-parts.cjs --probe` para observar sem gravar. A captura sem a opção exige um destino novo. Manter a evidência anterior intacta.
2. Abrir pelo controle inicial com startup-file, sem showOpenFilePicker. No bloco de 96 × 88 × 12 mm, usar duas instâncias de uma fonte e uma terceira de outra. Faceamento com fresa de topo plana Ø4 mm sem multipasse. Calcular e abrir Simulação sem iniciar a reprodução. A interação usa clique no clássico e toque emulado nos tablets. As opções de select são aplicadas por Playwright. A modalidade nativa de abertura da lista não foi verificada por esse teste.
3. Escolher Modelo STL. Só no clássico aplicar roda −120. Selecionar i1, escolher Modelo STL de novo e aplicar roda +120 no clássico. Passar diretamente por i2, i3 e Bloco inteiro. Para cada perfil guardar 6 quadros, estado de exibição, limites, lista, valor, duração, relógio, caixa, centro, vista corrente e cópia da vista inicial.
4. Executar `cargo test --offline --locked --manifest-path native/Cargo.toml --test region_view --test assembly_region`. Confirmar os dois exemplos com cargo check offline e locked, compare para o host e web_compare para wasm32-unknown-unknown. Executar `node tests/parity/region-compare.mjs --web --parts`. O [suplemento](../../../../tests/parity/region-parts.mjs) valida identificação, coletor, hashes e dimensões antes de usar a evidência. Verifica a janela com assemblySimulationRegion e o seletor com syncAssemblySimulation. Usa as transições medidas no app para verificar a projeção atual e a guardada. A edição no meio da peça i1 é entrada para a próxima troca e não conta como troca.

## Resultado observado

Edge 159.0.4402.78 offline, pt-BR, escala 1. Clássico 1440 × 900 e tablets emulados 1024 × 768 e 768 × 1024. Em todos os casos, 89 passes e 178 pontos, relógio zero, duração 340,40411048408487 s. A região é uma janela. A operação de faceamento permanece a mesma.

| ID | X em mm | Y em mm | Vista ao entrar |
|---|---|---|---|
| i1 | 1 a 45 | 1 a 37 | Material, zoom 1, pan zero |
| i2 | 46 a 90 | 1 a 37 | Material, zoom 1, pan zero |
| i3 | 20 a 64 | 44 a 80 | Material, zoom 1, pan zero |
| Bloco inteiro | sem região | sem região | Modelo STL e projeção inicial, cópia descartada |

No clássico, zoom inicial 1,1274968515793757, edição intermediária 0,8869204367171575 e restauração exata do inicial. Nos tablets o zoom permanece 1 e a alternância de modo comprova a retenção. Os deslocamentos não nulos são casos de teste Rust. Não foram gerados por gesto no app neste lote.

- [x] Oito testes de limites XY e seis de transição no Windows. Mesmo ID mantém a edição mesmo com limites diferentes. Outra peça reinicia a vista mesmo com os mesmos limites. Testados também ausência de simulação, cópia ausente, retorno seguido por nova entrada e falha de resolução. O último teste verifica a composição com o resultado do núcleo, sem provocar falha do renderizador.
- [x] 137/137 comparações em cada alvo, Windows e WASM no Edge. São 90 entradas distintas por alvo. Os 89 casos anteriores conservam seu hash. Acrescentados 18 limites, 18 apresentações e 12 trocas reais de região. A expectativa combinada tem SHA-256 `7d46c7dcccf11972f2eac9aad89ab70d861c66e4e31e85b5785b60876af27abc`.
- [ ] A integração deve chamar after_switch somente após validar, criar a simulação e vincular o renderizador. Preservar yaw, pitch e roll fora da cópia. O componente recebe valores temporários e a simulação é dona da cópia. A limpeza geral da simulação tem caminho próprio. Não aplicar retorno automático em erro. Em discrepância manter o componente isolado, conservar as referências e reabrir apenas o recorte.
- [ ] Seletor egui, enquadramento 3D, qualidade numérica, reconstrução de grade, remoção, relógio em movimento, mensagens e cancelamentos do motor, atalhos, gestos físicos e saída NC seguem sem aceite. A comparação WASM deste lote cobre decisões de estado e limites, não a renderização da simulação.

Evidência local em `artifacts/131/region-parts/reference/report.json`, SHA-256 `3d76ce7f830706051b4f3fe664e5a8b43f52607c708ad518d3b9dc3a0bc99ded`. Fixture `584dcd5c1594337c364f7d780ce1c363a0c865be91b4ba98b569367a92237525`. Os 18 PNG são suplementares e não aumentam a contagem de controles de CONDICOES-208-F0. Nenhuma mudança de dependência.
