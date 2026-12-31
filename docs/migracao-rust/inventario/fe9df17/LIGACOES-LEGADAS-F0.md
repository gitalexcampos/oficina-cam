# F0 · Ligações em projetos de desbaste adaptativo

**UI-BE4E13817AB5** · referência portátil verificada parcialmente · porte F3 e teste diferencial em aberto. Base `fe9df17bdc9875d3366f924650b79fb10d4da0c5`. Complementa [RESTANTES-F0](RESTANTES-F0.md) sem alterar o levantamento inicial. Uma das 29 condições abertas naquele lote passou a ter caixa, alvo e interação demonstrados. Sobram 28 nesse grupo antes de outros anexos. Não extrapolar a outras plataformas ou controles.

## Rota e evidência

Executar `node tests/parity/legacy-links.cjs` na experimental com as ferramentas de teste locais, CAM_BROWSER apontando para Edge e destino de evidências novo. O coletor confere o HTML portátil pelo SHA-256 `39e525bd1a78416901a07609ec672aab43c4a3d38dc052c4bd66b210e4e03d49`. Para inspeção sem gravar há `--probe classic off`, com opções classic, landscape, portrait e off, on, current. O relatório inclui os hashes das entradas sintéticas, matriz de opções, estado, foco, caixa, centro e hash de cada imagem.

1. Contexto descartável offline pt-BR, Edge 159.0.4402.78, DPR 1. Clássico 1440 × 900 com mouse, tablet 1024 × 768 e 768 × 1024 com toque emulado. Desativar os seletores por handle somente no contexto de teste.
2. Abrir pelo botão da faixa, confirmar `project-file` e escolher Links.ofcam sintético com uma OP1 de canal Ø4. Acessar árvore, operação e aba de estratégia. Os dois legados omitem `adaptive2dStrategy`. Um omite também a otimização, o outro grava true. O terceiro traz engagement e hybrid.
3. Nos legados acionar o centro de `optimizeAdaptiveLinks` por clique/toque, depois escolher hybrid por `selectOption`. Observar o atual sem editá-lo. Não há prova de navegação no seletor nativo por teclado ou gesto.

| Estado | Estratégia exibida e movimento | Ligações e parâmetros lidos | Passo mínimo e máximo | Edição e foco por ID |
|---|---|---|---|---|
| Legado aberto | engagement, exact | visível, marcado só para true, chave omitida quando desligado, estratégia omitida | 0,01 e sem máximo | limpa, tab-strategy |
| Legado alternado | engagement, exact | valor invertido, chave true ou omitida | 0,01 e sem máximo | suja, optimizeAdaptiveLinks |
| Passagem para atual | engagement, hybrid | oculto, chave omitida, acabamento visível, estratégia e movimento explícitos | 0,044 e 2 | suja, ID vazio |
| Atual aberto | engagement, hybrid | igual à linha anterior | 0,044 e 2 | limpa, tab-strategy |

Resultados locais em `artifacts/131/legacy-links/reference/report.json`, SHA-256 `5e0aecd76ee01ee6eccd9f51acb441ad3f641c392113da43a0cc1bdc97a6ab95`. Nove casos passaram, 21 PNG distintos por nome com hashes reconferidos, sem requisição HTTP, diálogo, download, erro de página, worker ou resultado de percurso observado. O controle experimental tem o rótulo “Otimizar ligações em áreas já usinadas (experimental)”. ID vazio não permite concluir ausência de foco.

## Contratos que devem acompanhar o porte

- [Fixture channel](../../../../tests/helpers/adaptive-2d-link-fixtures.mjs#L35) e [adaptive-2d-links](../../../../tests/auto/adaptive/adaptive-2d-links.test.mjs#L58) → F3 projeto legado e conservação dos parâmetros. Falta repetir no Rust a geração e a comparação de NC do teste original.
- [roughing-2d-ui](../../../../tests/auto/3d/roughing-2d-ui.test.mjs#L127) → [prova pela entrada real](../../../../tests/parity/legacy-links.cjs) → F3 repetir as quatro linhas em egui Windows e WASM, com o mesmo fixture e sem normalizar a ausência de chaves para false.
- Origem em [app.js](../../../../src/app/app.js#L543), linhas 543–558, 718–733, 1370–1377 e 1411–1431, e [adaptive-finish-ui.js](../../../../src/ui/adaptive-finish-ui.js#L4), linhas 4–19. Comparar presença, seleção, dependências e foco além das imagens.

Em aberto salvar após mudança, reabrir, voltar à estratégia anterior, validar erros, teclado, leitor de tela, caneta, aparelhos físicos, janela nativa e demais edições. Estes casos não cronometram a estratégia e não validam geometria, simulação ou segurança de máquina. Preservar os oráculos originais e recusar a fatia se houver diferença sem decisão explícita.
