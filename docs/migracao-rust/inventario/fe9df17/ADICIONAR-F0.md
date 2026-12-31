# F0 · Adicionar o Faceamento Ø6,5 após calcular

Referência `fe9df17bdc9875d3366f924650b79fb10d4da0c5`. [Coletor](../../../../tests/parity/add-reference.cjs) em `artifacts/131/add-reference/measured/`. Os três formatos passaram. As seis telas antes e depois de Calcular coincidiram byte a byte com [GERAR-F0](GERAR-F0.md). As três telas após adicionar coincidiram com o estado `saved` do ensaio [COMANDO-F0](COMANDO-F0.md). Os 13 registros desta prova incluem estados intermediários e foram conferidos pelos hashes de JSON, tela e recorte disponível.

## Rota e segurança

Windows, Node v24.21.0, Edge headless 159.0.4402.78, pt-BR, documento `pt`, DPR 1. Contexto descartável por formato, desconectado, service workers e downloads bloqueados. Portátil local com exemplo XYZ, Continuar, Faceamento, Ferramenta, selecionar diâmetro e digitar `6,5` + Tab, pressionar e soltar `#generate`, aguardar o resultado e pressionar e soltar `#save-operation` pelo centro. Mouse no clássico, toque emulado nos tablets. Os dois cliques por formato foram confiáveis (`isTrusted`). Nenhum diálogo, download, erro de página ou requisição HTTP(S). Acesso ao arquivo de projeto e salvamento automático permaneceram inativos. Adicionar alterou a sequência em memória. Não houve salvamento de projeto, simulação iniciada, exportação ou controle de máquina.

Com a árvore e as ferramentas preparadas, escolher um rótulo inédito.

```powershell
$env:NODE_PATH = (Resolve-Path -LiteralPath 'artifacts/test-tools/node_modules').Path
$env:CAM_BROWSER = 'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe'
node tests/parity/add-reference.cjs nova-captura
```

## Contrato visual

Cada `{modo}-{estado}.json` tem `button`, `labels` dentro do botão, `sibling` para Gerar, `footer`, `grid`, `footChildren`, `ancestors`, `inspector`, `active`, `events`, `controls`, `state`, `entry` e `tree`. As caixas estão em pixels CSS absolutos [x,y,largura,altura]. `before` é o estado após Tab, `after` o cálculo pronto, `hover` somente no clássico, `pressed` antes da soltura e `added` depois da inclusão. O recorte `-button.png` só existe com área positiva. A tela cheia é o controle para posição e recortes fracionários.

| Modo | Botão antes | Botão após calcular | Rodapé após calcular | Vista após adicionar |
|---|---|---|---|---|
| classic 1440×900 | [1263.5,757.40625,166.5,32] | [1263.5,683.21875,166.5,32] | [1081,555.21875,359,315.78125] | [260,188.296875,1180,682.703125] |
| landscape 1024×768 | [869.5,614.40625,146.5,44] | [869.5,608.90625,146.5,44] | [709,450.90625,315,287.09375] | [0,100,1024,638] |
| portrait 768×1024 | [613.5,870.40625,146.5,44] | [613.5,780.015625,146.5,44] | [453,622.015625,315,371.984375] | [0,100,768,894] |

O nome acessível e o texto visível são `+ Adicionar operação`. O sinal de adição é texto, sem SVG ou conteúdo em pseudoelementos. A fonte efetiva consultada por CDP é Segoe UI, PostScript SegoeUI, 20 glifos, 12 px, peso 400, linha 16 px. O Range de texto mede 114.375×16, centralizado com deslocamento [26.0625,8] no clássico e [16.0625,14] nos tablets. Fundo `#3d5970`, texto `#d4eeff`, borda sólida de 1 px `#75b2dc`, raio 3 px, preenchimento vertical 6 e horizontal 4 px. Prevalece `src/ui/workspace.css:24` sobre `src/ui/style.css:17`. A grade tem duas colunas iguais com intervalo de 6 px. Descartar edição ocupa a segunda linha à esquerda com altura 28.

Os nove pontos amostrados acertaram o botão antes e após o cálculo nos três formatos. No clássico, o recorte do botão coincidiu em `before`, `after`, `hover` e `pressed`. O mouse dá foco durante a pressão, com `:active` e `:hover`, sem `:focus-visible`. O toque emulado registra pointerdown com foco no body, sem `:active` na captura sustentada. Após pointerup há foco, clique e blur. Não extrapolar para hardware físico ou para foco por Tab.

## Transição a reproduzir

1. Após Tab, `#flutes` tem foco. O diâmetro canônico é 6.5 e `draftPending=true`. O botão já está habilitado, enquanto `result=null`, os indicadores mostram travessões e código e exportação estão bloqueados. A inclusão anterior ao cálculo tem [prova separada](ADICIONAR-PENDENTE-F0.md).
2. Após Calcular, o foco está em body, a aba continua `operation/tool`, o rascunho permanece pendente e o percurso disponível tem 73 passadas, 146 pontos e uma linha em `result.paths`. `#code` e `#export` estão habilitados, mas `#simulate-program` e `#export-program` seguem desabilitados. Até a soltura de Adicionar, a sequência tem zero entradas.
3. O clique cria uma entrada `ready` selecionada, ID 1, Faceamento, T1, diâmetro 6.5. `selectedOperationId=1`, `nextOperationId=2`, `result=null` no editor, `editingId=null`, `editingDirty=false` e `draftPending=false`. A entrada mantém a trajetória com o mesmo SHA-256 do cálculo e os indicadores 73/146. A mensagem de sucesso é “Operação salva. Use Simular selecionadas para conferir.” Os comandos de simular e exportar selecionadas passam a habilitados, ainda que os elementos do inspetor estejam ocultos.
4. O inspetor fecha, painel e aba passam a null. Rodapé, grade e botão agora desabilitado têm caixa [0,0,0,0]. A vista cresce de 820 para 1180, de 708 para 1024 ou de 452 para 768 px. No clássico, foco em `button.ribbon-command` e linha de árvore visível, com “Calculada” e estimativa 0 h 03 min 48 s. Nos tablets, foco em body e árvore recolhida. A linha existe no DOM. Evitar inferir visibilidade pela existência ou somente pelo retângulo.

As regras da revisão ficam em `src/app/app.js:1050–1060,1155–1168,1249–1258,1276–1306,1445`. O fechamento depende do sucesso com mensagem de operação salva em `src/ui/workspace.js:303,570`. O tablet verifica o fechamento no próximo quadro em `src/ui/tablet.js:304`. A prova não exercita atualização de entrada, limite de vinte operações, rotação, bloqueios de colisão, recalcular ou salvamento de projeto. A candidata Rust exige confronto visual e funcional independente.

## SHA-256

| Objeto | Hash |
|---|---|
| Portátil | `39e525bd1a78416901a07609ec672aab43c4a3d38dc052c4bd66b210e4e03d49` |
| Coletor UTF-8 LF | `bb5e05cef393aa88bc0987a10239f3b11d9f43ce15803ca7c0fdef260e800894` |
| `generate-control/measured/report.json` | `3ff18c737c367c15a7e223038bbac6cc323fb7f9783fa6bcbc54e0632e2879a8` |
| `face-command/reference/report.json` | `7bf91abad927dfb781974f51c9483502e71063c3cc22f3a34e02ead5f5948859` |
| `add-reference/measured/report.json` | `e26d16d179f22c9349ed0d82a40d803e2a4ec11cccbc3c67031a36be6db43b89` |
| `JSON.stringify(paths)` antes e depois de adicionar | `7748f386baa101259c97630705668802098f01db2aefb6e4ac22281605cb4cff` |
