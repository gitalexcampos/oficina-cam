# F0 · Abrir, recolher e reabrir Projeto em tablet

[Main fe9df17bdc9875d3366f924650b79fb10d4da0c5](https://github.com/gitalexcampos/oficina-cam/tree/fe9df17bdc9875d3366f924650b79fb10d4da0c5) · [Coletor](../../../../tests/parity/dock-cycle.cjs) · [Adicionar](ADICIONAR-F0.md) · [Primeiro salvamento](SALVAR-F0.md)

**Dois formatos, duas coletas independentes.** No portátil de referência, a reabertura reproduziu a primeira tela aberta pixel por pixel. A seleção e o percurso permaneceram iguais nas 30 observações. A tela recolhida apresentou diferenças transitórias e um pequeno resíduo em relação à tela inicial. Este levantamento fornece referências para a bancada experimental, sem aceitar a candidata.

## Protocolo e evidências

- Rodar na raiz da worktree com o portátil existente, `NODE_PATH` absoluto para `artifacts/test-tools/node_modules` e `CAM_BROWSER` para Edge. `node tests/parity/dock-cycle.cjs` exige saída inédita em `artifacts/131/dock-cycle/reference/`. A opção `--repeat` usa a subpasta inédita `reference/repeat/`. Preservar as duas coletas existentes. O comparador RGBA é `compare` de `tests/parity/add-check.cjs`.
- Windows, Edge 159.0.4402.78 headless, Node v24.21.0, pt-BR, documento pt, DPR 1. Toque emulado, perfis descartáveis, offline, service workers bloqueados, URLs HTTP(S) interceptadas para rejeição e seletores de arquivo removidos no contexto. Nenhum pedido HTTP(S) interceptado, erro de página, diálogo, seletor ou download observado.
- Continuar no exemplo XYZ integrado, abrir Operações, Faceamento, Ferramenta. No diâmetro selecionar tudo, digitar `6,5`, Tab para dentes, conferir valor canônico `6.5`. Calcular, verificar 73 passes e 146 pontos, adicionar por `#save-operation` e aguardar a linha `ready`. Não salvar projeto, simular, exportar ou acessar máquina.
- **PAINEL-01** · `added` com a aba lateral disponível. Iniciar toque no centro de `.touch-project`, medir `project-pressed`, terminar o toque e aguardar `data-dock="tree"` para `opened`.
- **PAINEL-02** · Iniciar toque em `.touch-collapse` no ponto (301, 122), medir `collapse-pressed`, soltar e aguardar `data-dock=""` para `collapsed`. Na repetição, esperar 400 ms antes de iniciar a captura `settled`, sem entrada intermediária.
- **PAINEL-03** · Tocar de novo na aba lateral, com observação `reopen-pressed` antes de soltar e `reopened` após abrir. Aguardar fontes e dois quadros antes de cada leitura. Os PNGs completos, recortes e registros JSON compartilham o prefixo de modo e etapa. O relatório vincula hashes, estado, geometria e comparações.
- **PAINEL-04** · Conferir após cada ação seleção, identificação e dados calculados. A entrada 1 de Faceamento Ø6,5 permaneceu selecionada, checkbox marcado, `selectedOperationId=1`, `nextOperationId=2`, `showPath=true`, linha `ready`, um caminho com 146 pontos. A revisão permaneceu 5, dirty verdadeiro, sem edição, autosave, vínculo de arquivo ou simulação ativos. SHA-256 de `JSON.stringify(entries[0].result.paths)` igual a `7748f386baa101259c97630705668802098f01db2aefb6e4ac22281605cb4cff`.

## Geometria

Caixas em x, y, largura e altura em pixels CSS. O buffer do canvas acompanha a área de `#view` em DPR 1. O painel aberto ocupa a grade ao lado da cena. O painel recolhido conserva uma caixa de layout invisível, sem alvo de interação.

| Elemento | Paisagem 1024 × 768 | Retrato 768 × 1024 |
| --- | --- | --- |
| `.viewport` e `#view` com árvore recolhida | 0, 100, 1024, 638 | 0, 100, 768, 894 |
| `.viewport` e `#view` com árvore aberta | 328, 100, 696, 638 | 328, 100, 440, 894 |
| Árvore aberta | 0, 100, 328, 638 | 0, 100, 328, 894 |
| Árvore recolhida e invisível | 708, 100, 316, 638 | 452, 100, 316, 894 |
| Cabeçalho `.touch-files` | 0, 100, 327, 121 | 0, 100, 327, 121 |
| Área de rolagem aberta | 0, 221, 327, 453 | 0, 221, 327, 709 |
| Aba lateral Projeto | 0, 387.09375, 44, 59.390625 | 0, 502.296875, 44, 59.390625 |
| Texto vertical Projeto | 13.5, 396.09375, 17, 41.390625 | 13.5, 511.296875, 17, 41.390625 |
| Botão Recolher painel visível | 279, 100, 44, 44 | 279, 100, 44, 44 |
| Rodapé da árvore aberta | 0, 674, 327, 64 | 0, 930, 327, 64 |
| `#project-autosave-status` | 10, 695, 307, 33 | 10, 951, 307, 33 |
| Barra de status geral | 0, 738, 1024, 30 | 0, 994, 768, 30 |

## Aparência, foco e toque

- A aba `.touch-project` usa a palavra “Projeto”, sem SVG, Segoe UI regular 13 px, texto #e1e5ea, fundo #35475b, borda de 1 px #718aaa, raios CSS 8 0 0 8 px antes da rotação, 8 px internos, escrita vertical-rl e rotação 180°. O nome acessível é “Projeto”. Com árvore recolhida a aba mostra `aria-expanded=false`. Com árvore aberta o atributo passa a true, a aba recebe hidden e sua caixa zera.
- O comando `.touch-collapse` tem nome acessível “Recolher painel” e contém apenas o caractere **‹** U+2039. Sem SVG ou conteúdo gerado. O Range do texto é (297.359375, 106.5, 7.28125, 31) nos dois formatos. Segoe UI regular 23 px, entrelinha 23 px, cor #b9def8, raio 6 px, fundo transparente, sem borda ou preenchimento interno. O cabeçalho sob ele é #273341, borda inferior de 1 px #495865. A árvore é #303640 com borda direita de 1 px #515966.
- Cada comando acessível respondeu nos nove pontos a 10%, 50% e 90% dos dois eixos. O comando oculto não recebeu o centro. A fotografia entre touchStart e touchEnd registrou pointerdown confiável, foco no corpo e `:active` falso. Após pointerup, os eventos mostram foco temporário no botão, clique touch confiável com `:active` verdadeiro e blur ao ocultar o alvo. Depois de cada transição o corpo retomou o foco. Nenhum foco visível de teclado foi exercitado.
- O rodapé usa #2c323b, borda superior de 1 px #505966 e 10 px internos. O parágrafo tem margem superior de 10 px, Segoe UI regular 11 px, entrelinha 16,5 px, cor #9eaebe, `overflow-wrap:anywhere`, `role=status`, `aria-live=polite` e `data-kind=info`. Os retângulos abaixo são de Range do DOM, sem inferir linha de base tipográfica. A barra geral conserva “Operação salva. Use Simular selecionadas para conferir.”

| Linha visível do aviso | Paisagem | Retrato |
| --- | --- | --- |
| Projeto sem arquivo. Use Salvar projeto quando quiser guardar | 10, 695, 305.09375, 15 | 10, 951, 305.09375, 15 |
| este trabalho. | 10, 711.5, 65.859375, 15 | 10, 967.5, 65.859375, 15 |

## Comparações e limites

Comparação RGBA da tela inteira, 786432 pixels em cada formato, sem máscara. As 14 telas comuns às duas execuções foram idênticas por SHA-256. A primeira coleta preserva a leitura auxiliar incorreta de `nodes.project.lines[0].text` como “o”, pois o agrupamento original das letras usava o eixo horizontal de escrita. O texto completo, a caixa, a marcação, o nome acessível e a captura já estavam corretos. **Usar a repetição como referência principal**. O coletor final agrupa no eixo correspondente ao modo de escrita, conferiu “Projeto” e acrescentou o estado estabilizado.

| Telas comparadas | Pixels diferentes em paisagem | Pixels diferentes em retrato |
| --- | ---: | ---: |
| Adicionada contra `save-copy/reference/*-added` | 0 | 0 |
| Aberta contra `save-copy/reference/*-before` | 0 | 0 |
| Primeira abertura contra reabertura | 0 | 0 |
| Adicionada contra recolhida imediatamente | 1966 | 1956 |
| Recolhida imediatamente contra estabilizada | 1936 | 1936 |
| Adicionada contra recolhida estabilizada | 30 | 20 |

Os 1936 pixels transitórios ocupam exatamente a caixa 44 × 44 do botão já invisível em (975, 100) ou (719, 100). Não houve diferença na aba lateral entre a tela adicionada e a recolhida. O comparador separa essa caixa do total. A causa do escurecimento, a duração exata e a origem dos 30 ou 20 pixels remanescentes não foram determinadas. Não adotar os deltas como tolerância ou desenhar um botão oculto. Usar a etapa correspondente ao instante observado e manter as diferenças explícitas.

Fontes na referência em `src/ui/tablet.js:125–132,192–199,244`, `src/ui/tablet.css:151–162`, `src/ui/workspace.js:179,264` e `src/ui/workspace.css:22,82`. Continuam fora desta coleta a rotação do dispositivo durante a edição, teclado, caneta, hardware físico, PWA instalada, outros idiomas, salvamento e comparação com Rust.

| Material | SHA-256 |
| --- | --- |
| Portátil | `39e525bd1a78416901a07609ec672aab43c4a3d38dc052c4bd66b210e4e03d49` |
| Coletor final em UTF-8 LF | `22c987468939db897c5b628d29579294334ebef3548b0bfd7a3c084f4381dbb4` |
| `reference/repeat/report.json`, 55 arquivos incluindo relatório | `91aac1a3055ed52ad1380091f99a19f69f98abaaa1feb4f1a957c2493bc1a999` |
| `reference/report.json`, primeira execução com 49 arquivos | `599c0bbf8087eda6c8c867aeb51e950248946a8efeedad29848a485b8ee4c2d8` |
| Coletor inicial, identificado pelo primeiro relatório | `293f001e787a509ab61c39e05878401d5ac6abde24844ae9df0b34fce3999dcf` |
