# F0 · Faceamento com o diâmetro inicial de 4 mm

[Main fe9df17bdc9875d3366f924650b79fb10d4da0c5](https://github.com/gitalexcampos/oficina-cam/tree/fe9df17bdc9875d3366f924650b79fb10d4da0c5) · [Coletor](../../../../tests/parity/default-face.cjs) · [Fronteira do Worker](../../../../tests/parity/face-command.mjs) · [Controle inicial](DPI-F0.md)

**Resultado da referência** em `artifacts/131/default-face/reference/`. Três execuções passaram nos formatos clássico 1440 × 900 com mouse, paisagem 1024 × 768 e retrato 768 × 1024 com toque emulado. O Faceamento permite calcular diretamente com Ø4. O próprio cálculo torna o rascunho pendente. Os resultados do Worker e os documentos de cada etapa são idênticos entre os três formatos. A prévia transporta um identificador próprio de cada sessão.

## Roteiro e estados observados

1. **D4-01** · Em ambiente experimental com a versão portátil congelada, `NODE_PATH` para o diretório absoluto `artifacts/test-tools/node_modules` e `CAM_BROWSER` para o Edge, `node tests/parity/default-face.cjs` requer saída inédita. Não sobrescrever a coleta arquivada. Edge 159.0.4402.78 headless, Windows, Node v24.21.0, pt-BR, DPR 1. Contexto offline descartável por formato, serviço de cache bloqueado, HTTP(S) interceptado para rejeição, seletor de arquivo e download desativados. Nenhuma tentativa de rede interceptada, erro de página, diálogo ou download observado.
2. **D4-02** · Continuar no exemplo integrado XYZ. Nos tablets abrir Operações. Selecionar Faceamento por `[data-cam-help="face"]`. A etapa `face` abre Estratégia. Clicar em `#tab-tool` para `tool`. O foco está nessa aba. O diâmetro permanece 4, com dois cortes, avanço 1800, avanço por dente 0,06 e rotação 15000. Nenhum campo recebeu foco ou edição no trecho observado. A tela clássica coincide byte a byte com `classic-dpi/reference/control-100.png`.
3. **D4-03** · Clicar diretamente em `#generate` e aguardar resultado. Em `draft`, uma chamada ao Worker, uma trajetória de 146 pontos, 73 passes. A prévia contém 147 movimentos, 293 segmentos, sem simplificação. O Worker retorna 1758 coordenadas Float64, categorias Uint8 e índices de movimento Uint32. O cálculo de tempo Mach3 com antecipação da aceleração informa 221,7826870151464 s. A tela mostra “Operação atual: 0 h 03 min 42 s”. O resultado aceito coincide com `worker.reply.result`.
4. **D4-04** · Clicar em `#save-operation` após o cálculo. Em `saved`, uma linha `ready`, OP1 selecionada, ferramenta T1 “Plana Ø4” com haste Ø4, título “Projeto CAM”. O editor fecha e a operação mantém exatamente o resultado aceito, embora o resultado avulso do editor seja limpo. A árvore permanece recolhida nos tablets. A barra informa “Total: 0 h 03 min 42 s”. A mensagem “Operação salva. Use Simular selecionadas para conferir.” refere-se à inclusão na sequência. Não houve salvamento em arquivo, simulação, execução de máquina ou exportação de NC.

| Etapa | Revisão | dirty | draftPending | Calcular | Adicionar | Operações |
| --- | ---: | --- | --- | --- | --- | ---: |
| face e tool | 0 | falso | falso | habilitado | desabilitado | 0 |
| draft | 1 | verdadeiro | verdadeiro | habilitado | habilitado | 0 |
| saved | 2 | verdadeiro | falso | editor fechado | desabilitado | 1 |

A mudança de `tool` para `draft` altera somente `draft.pending` no documento serializado. De `draft` para `saved` mudam `draft` e `operations`. Portanto, o porte precisa aceitar o cálculo no estado original sem exigir uma digitação ou um Tab no campo. Ver `src/app/app.js:770–790,1276–1296,1445,4501–4521`. O documento v2 incorpora 1152 triângulos e 50 parâmetros de operação. O resultado e a trajetória ficam fora da operação persistida.

| Perfil | Caixa de Calcular em tool, x y largura altura | Caixa de Adicionar em draft |
| --- | --- | --- |
| Clássico | 1091, 791.40625, 166.5, 32 | 1263.5, 683.21875, 166.5, 32 |
| Paisagem | 717, 648.40625, 146.5, 44 | 869.5, 608.90625, 146.5, 44 |
| Retrato | 461, 904.40625, 146.5, 44 | 613.5, 780.015625, 146.5, 44 |

## Diferenças da família Ø6,5

- Dos 48 parâmetros resolvidos, só `diameter` mudou. Os extremos da trajetória passaram de (−5,252, 0, 0) e (77,252, 72, 0) para (−4,002, 0, 0) e (76,002, 72, 0). O tempo anterior era 227,86602034847934 s. A estimativa também mudou os extremos à altura segura 10.
- No resultado mudaram `p`, `paths` e `links`. Neste último, `gridCells` passou de 31684 para 62001, `gridResolution` de 0,40625 para 0,2894674154639596 e `testedCells` de 213600 para 262197. Os documentos confirmados diferem nos diâmetros do rascunho e da operação, além do nome e diâmetro da ferramenta.
- Entre os três perfis Ø4, o pedido integral e a prévia integral variam pelo campo `owner` do ticket de sessão. Cada resposta reproduziu seu ticket de entrada. Os hashes integrais estão em `report.json`. Na verificação complementar, sem o ticket, os demais valores da prévia coincidiram e produziram SHA-256 `e2cf3b28292f6570adf38e51c90d9e51bcc87f90c4ca304dbe702648dd876abd`. Verificar o vínculo de sessão separadamente, sem exigir a reutilização de identificadores entre aberturas.

## Uso das evidências

Cada modo tem PNG e JSON de `face`, `tool`, `draft` e `saved`. Em `<modo>-draft.json`, comparar `click.editor`, `worker.request`, `worker.reply.result`, `worker.reply.preview`, `worker.reply.estimate` e `appResult`. O observador delega a chamada sem mudar argumentos. A representação de escalares especiais e vetores tipados segue `face-command.mjs`. Para as últimas três etapas, `document.raw` guarda a string do exemplo serializado em memória. Comparar os bytes UTF-8 da string extraída, sem reformatar JSON. O coletor não produz arquivo .ofcam.

| Objeto | SHA-256 |
| --- | --- |
| Portátil | `39e525bd1a78416901a07609ec672aab43c4a3d38dc052c4bd66b210e4e03d49` |
| Coletor UTF-8 LF | `35145376618d03db92218b8fffae98a826083179536e6f42a4a050b0e5ba7192` |
| report.json, 25 arquivos incluindo relatório | `9ce2afb77b64a6a6b2aab7ad08d2686b43f2dd8497267f58271745e6a08153ca` |
| Parâmetros resolvidos | `f75d098880f7420b2caa610047815250b0137ce280e1c7fb894037717e70c891` |
| Resultado | `c632dae7dcc0c8d74b2b41c77e900ec0433215b1448b3df2207e63efa9b51ca6` |
| Trajetória | `16ee805f4143d943bc1b26a0ab1833482ae68025748b0c331c0c4dd95af3ca28` |
| Estimativa | `c3f59107270e3c77a51f268151fb7897508204e637e80b4e9927200b8770bb83` |
| tool, 113217 bytes | `8019e9e329b7cd9b9e2f812f5446b579f692a78296b86984c749b10a4e469c08` |
| draft, 113216 bytes | `8d71002f9278648d0eb6660be23b8fc616e7b1bdc68ee082a603623054f15809` |
| saved, 114174 bytes | `236f0cfcde5a7972b3ccd33c3d4fbad5ce7a45356efdc346c2766d486a52311b` |

O ensaio qualifica o comportamento do portátil para este único exemplo. A comparação nativa, o uso em hardware físico, outros diâmetros e a persistência durável ficam fora do aceite.
