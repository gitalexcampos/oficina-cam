# F0 · Detalhe por região de montagem

[Main fe9df17](https://github.com/gitalexcampos/oficina-cam/tree/fe9df17bdc9875d3366f924650b79fb10d4da0c5) · UI-7D2980227142 · EVT-72C4176F258F · SIM-55417A44AF61. Conferir [assembly-simulation.js](../../../../src/assembly/assembly-simulation.js#L17), [troca e restauração da câmera](../../../../src/app/app.js#L2999) e [o evento](../../../../src/app/app.js#L3065).

## Prova pela entrada real

1. Usar o ambiente descartável de [GRUPO-PENDENTE-F0](GRUPO-PENDENTE-F0.md). Executar `node tests/auto/assembly/assembly-simulation.test.mjs` e depois [stock-region.cjs](../../../../tests/parity/stock-region.cjs) com `--probe classic` ou `--probe` nos três tamanhos. Para registrar, executar sem opções em diretório de evidência inédito. O coletor exige o mesmo SHA do portátil e fontes sem alteração. Sem acesso à rede ou perfil de uso.
2. No início, Continuar → configuração → Bloco → fixo. O exemplo vira montagem com uma instância. Faceamento sem multipasse → Calcular → Simular. Conferir que o seletor oculto no cálculo torna-se visível e alcançável no painel. Não iniciar reprodução. A operação ainda não foi adicionada à árvore.
3. Selecionar Modelo STL. Só no clássico, alterar o zoom com a roda sobre a cena. Selecionar “1 · Superfície de exemplo” e voltar para “Bloco inteiro”. Os dois tablets usam toque emulado para os botões. Os valores de select são definidos pela API de teste do navegador. A abertura do seletor nativo por gesto, o teclado virtual e os aparelhos físicos continuam em aberto.

| Estado | Exibição observada nos três perfis |
|---|---|
| fixed | Sem seleção de região ou simulação |
| calculated | 73 passes, 146 pontos, painel fechado |
| panel | Bloco inteiro e opção i1. Duração 221,7826870151464 s, instante zero |
| model | Modelo STL. Zoom 1,1274968515793757 no clássico e 1 nos tablets |
| detail | i1, XY de 0 a 72 mm em ambos os eixos. Vista de material, zoom 1, deslocamentos nulos, qualidade oculta, explicação de detalhe visível |
| whole | Bloco inteiro, sem região, qualidade visível, explicação oculta. Vista, zoom e deslocamentos anteriores restaurados. Mesma duração e instante |

## Evidência, aceite e limites

- [x] O [teste de origem](../../../../tests/auto/assembly/assembly-simulation.test.mjs) passou sem alterações, incluindo caso de duas peças e várias ferramentas. ARQ-FAB521FA2229 permanece aberto para o porte completo.
- [x] Edge 159.0.4402.78, pt-BR, DPR 1, 1440 × 900, 1024 × 768, 768 × 1024. Três contextos descartados e 18 imagens de referência verificadas por SHA-256, tamanho e estado. Arquivos `artifacts/131/stock-region/reference/region-{classic,landscape,portrait}-{estado}.png` e report.json de SHA-256 `164763911479b755041d6a937a919dc1e597b510c4dadd1755ab22f19623bd32`. A duração é do programa simulado, não tempo de CPU.
- [x] Suplemento ao [grupo de 43](CONFERENCIA-43-F0.md) após o seletor 3+1. São 32 IDs com caixa e centro nos três perfis, um seletor interno oculto e dez sem prova de exibição. Não altera o índice histórico.
- [ ] Replicar entrada, foco, câmera, operação, qualidade, grade, segurança e resultados no Windows e WASM. O exemplo de uma só peça ocupa todo o bloco. Não usar sua geometria para provar recorte menor, remoção de material, combinação de operações, gestos, exportação ou segurança física. O teste de origem cobre condições adicionais em JS. Qualquer divergência impede o aceite do recorte afetado. Preservar as referências e retornar à interface vigente.
