# F0 · Primeiro Salvar projeto no portátil

[Referência fe9df17bdc9875d3366f924650b79fb10d4da0c5](https://github.com/gitalexcampos/oficina-cam/tree/fe9df17bdc9875d3366f924650b79fb10d4da0c5) · [Coletor](../../../../tests/parity/save-copy.cjs) · [Adicionar](ADICIONAR-F0.md) · [Documento v2](PROJETO-F0.md) · [Cópia em memória](PROJETO-RUST.md)

**3 de 3 perfis da referência passaram.** O ensaio cobre o primeiro clique em **Salvar projeto** sem seletor do sistema, cancelamento, retorno de foco e confirmação seguinte no exemplo integrado XYZ. A operação já estava calculada e adicionada. Não houve edição posterior. Trata-se do oráculo do portátil para #131. A interação Rust e a equivalência visual integral continuam pendentes.

## Reprodução e isolamento

Executar `node tests/parity/save-copy.cjs <rótulo-novo>` na raiz experimental, com `NODE_PATH` apontando ao diretório absoluto `artifacts/test-tools/node_modules` e `CAM_BROWSER` para o Edge. O coletor exige fontes do produto iguais à revisão, portátil já construído, referências `artifacts/131/ref-*/` e subdiretório de saída inexistente. Não executa outros testes.

- Edge 159.0.4402.78 headless, Node v24.21.0, Windows. Locale pt-BR, documento pt, DPR 1. Clássico 1440 × 900 com mouse. Paisagem 1024 × 768 e retrato 768 × 1024 com toque emulado.
- Um contexto temporário por tamanho, navegação local pelo portátil, offline, service workers bloqueados, interceptação para rejeitar HTTP(S), seletores de arquivo removidos no contexto antes do carregamento, como em `tests/parity/diameter.cjs:81–92`. Nenhuma tentativa HTTP(S) interceptada, erro de página ou seletor de arquivo observado. Sem abrir projeto externo, simular, exportar NC, acionar máquina ou usar perfil persistente.
- O navegador recebeu o download efêmero de cada confirmação. O teste lê o fluxo em memória, sem chamar `saveAs`, consultar caminho ou manter arquivo de projeto. A recuperação real do aplicativo foi relida exclusivamente no IndexedDB do próprio contexto descartável antes de fechá-lo. O ensaio não provocou edições depois de salvar, não avançou relógios nem disparou autosave.
- Saída local `artifacts/131/save-copy/reference/` com 20 observações JSON, 20 telas, 20 recortes e `report.json`. Cada registro inclui caixas CSS, textos, parâmetros de fonte e fontes efetivas via CDP, controles, marcação e SVG, eventos, amostragem de alvos, estado do projeto e impressões dos documentos. O relatório contém os hashes dos registros, telas e recortes, prompts, resultado do download e comparação com a PNG anterior. Não há cópias .ofcam na saída.

| Material | SHA-256 |
| --- | --- |
| Portátil | `39e525bd1a78416901a07609ec672aab43c4a3d38dc052c4bd66b210e4e03d49` |
| Coletor UTF-8 LF | `81e90101200000db4e89c3c7b841d0f4a90988730cf3a5e381d2772afcf0d84d` |
| report.json | `34cdea15873218f8af756c6177910855d7349ebfea93773d0264750e5354ae3b` |
| Documento confirmado antes e depois de cancelar | `6cfad79e2c04e04eb66695b41159829e3d8252dc93bd3675b7b42821d9d01a1d` |
| Documento nomeado, download e recuperação relida | `09bb77e1db5e9f105d70400233dad1e91a6ee7d1ec097e0e4c354d9d2d317dee` |

## Roteiro e verificações

1. **SAVE-01** · Continuar no exemplo, abrir Operações nos tablets, Faceamento, aba Ferramenta. Selecionar o diâmetro, digitar `6,5`, Tab para `flutes`. Valor canônico `6.5`. Calcular dá 73 passes e 146 pontos. Clicar em `#save-operation`. Uma operação `face` de ID 1 selecionada, linha `ready`, um caminho de 146 pontos. Esse estado persiste em todas as amostras. Este roteiro só digita o último valor do roteiro mais longo de `diameter.cjs`.
2. **SAVE-02** · No clássico a faixa já contém `#ribbon-project-save`. Nos tablets, `added` registra o painel fechado, com o botão de salvar fora do alcance mesmo quando o DOM devolve uma caixa. Usar `.touch-project` em `project-pressed` para abrir a árvore. Em `before`, `data-dock=tree` e o mesmo botão de salvar aparece em `.touch-files`. O cabeçalho do painel é “Projeto”. Todos os nove pontos a 10%, 50% e 90% em cada eixo alcançaram os botões acessíveis.
3. **SAVE-03** · Clicar ou tocar em “Salvar projeto”, botão com `aria-haspopup=dialog`. O evento confiável do usuário encaminha um clique programático ao botão oculto `#project-save`. O clássico tem registro adicional `hover`. O estágio `pressed` foi capturado entre início e fim da pressão. No mouse o CSS `:active` já é verdadeiro. No toque emulado o pointerdown ocorreu, mas `:active` ainda é falso nesse quadro. Não deduzir o estilo de pressão só pelo nome do arquivo.
4. **SAVE-04** · O navegador emitiu prompt “Nome do projeto”, valor inicial “Projeto CAM”. O campo `#project-name` estava vazio e o título serializado já era “Projeto CAM”. Cancelar em `cancelled` trouxe o foco de volta ao botão sem download ou recuperação. O objeto de estado do projeto permaneceu igual, inclusive revisão 5, dirty verdadeiro, destino nulo e proteção desativada. Shift+Tab leva a `#ribbon-project-open` e Tab volta para salvar, com contorno visível em `keyboard`. O mouse continuava sobre o botão no clássico.
5. **SAVE-05** · Repetir o clique ou toque e aceitar o mesmo prompt com “Controle131”. Cada contexto gerou um único download de nome sugerido `Controle131.ofcam`, documento `oficina-cam-project` v2, título interno “Controle131”. Os dois documentos da tabela têm 114182 bytes cada, mas hashes diferentes. O download coincide com `ref-*/demo.ofcam`. O registro `saved` confirma o mesmo hash no documento ativo, na recuperação da sessão e na releitura da recuperação do navegador, no slot da aba e sem vínculos de arquivo ou STL.
6. **SAVE-06** · A mutação de `#project-autosave-status` registrou “Salvando projeto…” durante a operação. O comando desabilitou, perdeu o foco e voltou a habilitar. Ao final, o foco ficou no corpo da página, revisão 5, dirty falso, `data-file-name=Controle131.ofcam`, título da árvore “Controle131”, proteção habilitada, fila automática ociosa sem pendência. A árvore permaneceu aberta nos tablets. O aviso visível na árvore é “Recuperação salva neste navegador · HH:MM:SS. O arquivo baixado só é atualizado ao clicar em Salvar projeto.” A barra de status informa “A recuperação automática está ativa neste navegador. O download .ofcam com o STL incorporado foi solicitado; leve somente esse arquivo para outro PC.” A área de configurações com a data da recuperação existia, mas estava oculta.

## Geometria e desenho

Caixas em pixels CSS na ordem x, y, largura, altura. O ícone usa `viewBox="0 0 32 34"` e `path d="M5 3h20l4 4v24H3V3z M9 3v9h14V3 M8 31V19h16v12 M19 5v5"`. Traço 1,65, pontas e junções arredondadas, fundo do SVG `rgba(107,185,242,0.17)`. A referência de fonte do rótulo é o elemento span.

| Componente | Clássico | Paisagem | Retrato |
| --- | --- | --- | --- |
| Projeto, antes de abrir | Ausente | 0, 387.09375, 44, 59.390625 | 0, 502.296875, 44, 59.390625 |
| Salvar projeto | 231.09375, 75, 53.5, 59.296875 | 114.328125, 148, 98.328125, 64 | Igual à paisagem |
| SVG | 245.84375, 78, 24, 26 | 152.484375, 154.84375, 22, 22 | Igual à paisagem |
| Range de texto | 240.171875, 104, 35.328125, 27.640625 | 128.875, 184.4375, 69.21875, 15 | Igual à paisagem |
| Aviso de recuperação após salvar | 10, 811.5, 239, 49.5 | 10, 695, 307, 33 | 10, 936, 307, 33 |
| Status após salvar | 14, 877, 1297.5, 18 | 10, 744.5, 889.5, 18 | 10, 984, 633.5, 36 |

- Clássico com Segoe UI 11 px, peso 400, entrelinha 12,65 px em duas linhas, texto #e1e5ea e traço #a4d9ff. Espaçamento 2 px, preenchimento interno 2 px, raio 3 px. Fundo e borda de 1 px transparentes. Hover e pressão observados com fundo #506078 e borda #89bce2.
- Tablets com Segoe UI Semibold 11 px, peso CSS 550, entrelinha 12,1 px em uma linha, texto #e4eff8, traço #a1d7ff, fundo #344d64, borda de 1 px #5f93bc, raio 5 px, espaçamento 3 px e preenchimento interno 4 px. “Projeto” lateral usa Segoe UI 13 px regular, modo vertical-rl e rotação de 180°, fundo #35475b, borda #718aaa e 8 px internos. Nos três tamanhos, o foco de teclado em salvar usa contorno de 2 px #9bd3ff afastado 1 px.
- Comparação RGBA complementar, sem máscara, de `*-before.png` com `ref-*/07-committed.png` via PNG do Playwright. Os recortes definidos por `crops.save.clip` tiveram zero pixels diferentes em todos os formatos. Na tela inteira houve 0, 21 e 26 pixels diferentes, respectivamente. Limites inclusivos dos deltas em paisagem (340,173)–(593,413) e retrato (329,403)–(474,540). A causa não foi determinada. Não aplicar esse número como tolerância. Os horários das telas após salvar dependem do relógio do navegador.

## Dependências e lacunas de aceite

- `src/ui/workspace.js:82,407–410,576`, `src/ui/tablet.js:125–132,192–199`, `src/ui/workspace.css:12,205–206` e `src/ui/tablet.css:37–49,155–162,190` definem o comando, seu deslocamento e o desenho. Não foi identificado atalho próprio Ctrl+S na ligação do comando. A verificação de teclado cobriu apenas o trajeto de foco descrito.
- `src/app/app.js:4523–4530,5368–5385,5394–5425,5520` e `src/projects/project-writer.js:21–73` distinguem o pedido de download da recuperação concluída. Não marcar sucesso apenas porque houve um Blob. Preservar os bloqueios por sessão, revisão e operação de arquivo em andamento. No recorte nativo, `native/project/src/lib.rs:232` fornece `named_copy` a partir da operação confirmada. A alteração do estado visível e a recuperação são responsabilidades adicionais.
- Pela leitura de `src/projects/project-persistence.js:13–22,32–55,58–126` e `src/projects/project.js:296,1006,1591–1594`, o título é distinto do nome sugerido. Prompt em branco recorre ao título anterior aparado ou “Projeto CAM”. O documento exige nome não vazio, até 120 unidades UTF-16, sem controles U+0000–0008, U+000B–000C e U+000E–001F, e tamanho até 64 MiB. A sugestão remove uma extensão .ofcam final sem distinguir caixa, substitui caracteres proibidos por hífen, remove pontos e espaços finais, corta a base em 154 unidades UTF-16, usa “Projeto CAM” se vazia e acrescenta .ofcam. Esses limites não foram exercitados neste ensaio.
- Continuam abertos a aparência e a digitação física no prompt nativo, atalhos de plataforma, segunda gravação já nomeada, `#project-save-as`, seletor e permissão de arquivo, conflitos, recuperação após reinício, falhas e concorrência, autosave temporizado, outras operações, PWA instalada, Tauri e dispositivos físicos. O Playwright observou o tipo, a mensagem e o padrão do diálogo e respondeu pela API. O teste não inspecionou o destino externo do download. Divergência de nome, hash, estado ou interação bloqueia o aceite desse recorte, mantendo o portátil vigente como referência.
