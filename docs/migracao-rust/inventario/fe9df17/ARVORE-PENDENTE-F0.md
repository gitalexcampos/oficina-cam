# F0 · Árvore pendente, seleção e retorno à edição

Referência `fe9df17bdc9875d3366f924650b79fb10d4da0c5`. [Coletor](../../../../tests/parity/tree-pending.cjs) em `artifacts/131/tree-pending/reference/`. A árvore da operação pendente e o rodapé foram observados em 40 estados. **9/9 rotas passaram nas verificações de interação. A comparação integral anterior falhou em 3/9 rotas, todas no clássico.** A execução retornou código 1. Nenhum aceite global da tela ou de Rust.

## Reprodução e rastreabilidade

Node v24.21.0, Edge headless 159.0.4402.78 em Windows, pt-BR, documento pt, DPR 1. Contexto descartável e offline a cada rota, layout clássico 1440×900 com mouse ou tablet 1024×768 e 768×1024 com toque emulado. Sem geração de percurso, simulação, gravação de projeto, download, diálogo ou tráfego HTTP(S). A edição ocorreu apenas no exemplo em memória. Usar um rótulo novo a partir da raiz com as ferramentas existentes.

```powershell
$env:NODE_PATH = (Resolve-Path -LiteralPath 'artifacts/test-tools/node_modules').Path
$env:CAM_BROWSER = 'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe'
node tests/parity/tree-pending.cjs nova-captura
```

Cada arquivo `{classic|landscape|portrait}-{primary|secondary|invalid}-{etapa}.json` acompanha um PNG integral. `nodes` guarda caixas CSS [x,y,w,h] absolutas, estilos, texto e retângulos Range, pseudoelementos, scroll, atributos e alvos em nove pontos. `visible` informa a visibilidade CSS. Para distinguir recorte e interatividade, usar também `hitCenter`, `hitGrid` e a caixa de `nodes.scroll`. `active`, `tabOrder`, `events`, `aria`, `fonts` do CDP e `state` registram foco, acessibilidade, gestos e resultado. Os hashes dos 40 JSON e 40 PNG foram conferidos com `report.json`.

| Objeto | SHA-256 |
|---|---|
| Coletor UTF-8 LF | `868a3a8617931e72e9783f2e853f0de667d38186a9f71af9dde68f1111139e2c` |
| [Ensaio anterior](ADICIONAR-PENDENTE-F0.md), `add-pending-reference/measured/report.json` | `2f6b2c8f2caf7eac438dd792d10aa87e13f4c58570d16f673c40ddfc9a108ecb` |
| `tree-pending/reference/report.json` | `f17697269089aa36e9c177396a1d0a7ede24b114bacb5ca5c463a159810a65dc` |
| `tree-pending/reference/comparison.json` da conferência posterior | `797b69c12379e64b6c1d911c02d93506be89c688f1e008bbb1f11ba53e5c55f9` |

## Rotas

- `primary`. Continuar no exemplo XYZ → Faceamento → Ferramenta → digitar 6,5 e Tab (`before`) → + Adicionar operação (`added`). No tablet, tocar Projeto (`opened`). Rolar até o fim por roda ou arraste real emulado na margem da árvore (`scrolled`). Desmarcar (`unchecked`) e remarcar (`rechecked`). Clicar no corpo da operação `.operation-node` e observar `editing`.
- `secondary`. Repetir em contexto novo até `scrolled`. Clicar no botão separado `.program-actions button[data-cam-help="operation-edit"]` e observar `editing`. Ambos os controles têm o nome acessível “Editar Faceamento”. Identificá-los pelo seletor e pela caixa.
- `invalid`. Usar 1/0 e Tab. Após Adicionar, o foco permanece no botão Adicionar, a aba Ferramenta continua aberta, sem linha de operação. `#draft-list` conserva o rascunho. `diameter.raw` é 1/0, `canonical` é NaN em texto e `customError` é verdadeiro. A mensagem do campo é “Medida inválida”.

## Geometria da árvore pendente

Após a inclusão, o clássico já mostra a linha em [45,620.484375,207,134.453125]. Nos tablets só o botão Projeto abre a árvore. A linha aberta antes de rolar está em [40,795,277,156.453125] nos dois formatos, fora da área rolável visível em paisagem e parcialmente recortada no retrato. Os retângulos de uma árvore escondida por `visibility:hidden` não são alvos de toque.

| Caixa em `scrolled` | Clássico | Tablet deitado | Tablet retrato |
|---|---|---|---|
| Área rolável | [0,190.296875,259,616.703125] | [0,221,327,453] | [0,221,327,709] |
| scrollTop | 28 | 361 | 105 |
| Linha | [45,592.484375,207,134.453125] | [40,434,277,156.453125] | [40,690,277,156.453125] |
| Checkbox | [51,603.484375,15,15] | [46,445,22,22] | [46,701,22,22] |
| Corpo clicável | [71,593.484375,180,105.453125] | [66,435,206,105.453125] | [66,691,206,105.453125] |
| Mais opções | — | [272,465.734375,44,44] | [272,721.734375,44,44] |
| Editar | [180.828125,698.9375,41.328125,22] | [222,540.453125,44,44] | [222,796.453125,44,44] |
| Recalcular operações | [31,753.9375,221,36] | [26,617.453125,291,44] | [26,873.453125,291,44] |

Após a rolagem, 9/9 pontos atingiram cada um dos três alvos verificados, checkbox, corpo e botão Editar. A linha tem fundo `#364b61`, borda 1 px `#78bdf0` e recuo esquerdo 25 px. O título “≋ 1. Faceamento” usa texto `#e2ebf5` 12 px CSS 500 e símbolo `#8dd1ff`. O CDP identificou Segoe UI Semibold e Cambria Math. “Faceamento · T1 · Plana Ø6.5 · ⚠ Recalcular percurso” usa Segoe UI e Segoe UI Symbol, 11 px `#a7b8cb`. O selo “○ Falta calcular” usa Semibold 11 px `#ffce89` e símbolo 13 px. “Estimativa: aguardando recálculo” usa Segoe UI 11 px `#c4e4fa`. A linha tem ações ↑ e ↓ desabilitadas por ser única, Editar e ×. Recalcular tem fundo `#355269`, borda `#7badcd` e texto `#e2f3ff`. Não foram acionados remoção, menu, setas ou recálculo.

## Seleção e foco

Desmarcar altera `entry.selected` e `checked` para false. O foco permanece em `.operation-select`. O resumo passa a “Nenhuma operação selecionada. Marque as caixas na árvore para simular ou exportar.” A linha continua destacada, `selectedOperationId=1`, `aria-pressed=true`, `data-state=pending`, `showPath=true`. O total continua contando uma pendência e Recalcular fica habilitado. Remarcar restaura a inclusão e o resumo de uma operação selecionada. Simular, código e exportações continuam desabilitados em todas as etapas.

Ambos os caminhos de edição deixam `editingId=1`, `editingDirty=false`, `diameter.canonical=6.5`, classe `program-row editing selected` e pendência sem resultado. Passadas é a primeira aba, com `aria-selected=true` e tabIndex 0. Ferramenta, Geometria e Alturas têm tabIndex −1. “✓ Atualizar operação” fica desabilitado e “Descartar edição” habilitado. No clássico o foco retorna ao botão acionado no nó reconstruído. Nos tablets a árvore recolhe, `dock=edit` e o foco fica em body. Mensagem “Operação carregada. Altere, calcule e clique em Atualizar operação.”

As referências de código são `src/app/app.js:870,1059,1084–1122,1386–1388,1411–1441`, `src/ui/operation-state.js:1–36,72–86`, `src/ui/draft-tree.js:62–70`, `src/ui/workspace.js:160,170–182,304–305,355–365,570` e `src/ui/tablet.js:125,192–199,251–277,304`. Há um clique interno programático em `[data-op=face]` com `loadingStrategy=true` ao carregar os parâmetros, separado do clique confiável no controle Editar.

## Barra inferior

`footer.app-status` é flex com intervalo 12 px, fundo `#303744`, borda superior de 1 px `#566070` e preenchimento 5×14 px no clássico ou 4×10 px nos tablets. O texto à esquerda usa Segoe UI 12 px, peso 400, linha 18 px e `#c1d1e2` inclusive no erro. O total usa Segoe UI 11 px, peso 400, números tabulares, linha 16.5 px e `#d1e9fb`. Fontes em `src/ui/workspace.css:25`, `src/ui/style.css:26` e `src/ui/tablet.css:252–253`.

| Modo | Barra [x,y,w,h] | Início do texto Range [x,y] | Total pendente [x,y,w,h] |
|---|---|---|---|
| classic | [0,871,1440,29] | [14,878] | [1238.03125,877.75,187.96875,16.5] |
| landscape | [0,738,1024,30] | [10,745.5] | [826.03125,745.25,187.96875,16.5] |
| portrait | [0,994,768,30] | [10,1001.5] | [570.03125,1001.25,187.96875,16.5] |

No pendente, “Operação salva. Use Recalcular operações abaixo da árvore para gerar o percurso.” mede 431.796875×16. O Range de “Total: aguardando cálculo · 1 pendente” mede 187.96875×15. No inválido, “Parâmetros devem ser números positivos até 1000000.” mede 288.375×16 e o total fica oculto, sem texto e sem área. Essas caixas são métricas DOM, não baselines tipográficas.

## Diferenças e limites

`comparison.json` registra a conferência posterior de todos os pixels RGBA dos PNGs antes e após a tentativa, sem tolerância ou exclusão. As caixas adicionais de barra e árvore visível usam o centro de cada pixel. Das 18 comparações contra o ensaio anterior, 13 foram idênticas. Houve zero diferenças na barra em 18/18 e na árvore clássica visível em 6/6. Os 11 pares de telas comuns às rotas principal e secundária deste lote coincidiram byte a byte, inclusive após rolar.

- No clássico, antes de ambas as inclusões válidas e após a tentativa inválida, há um pixel diferente em [11,41], diferença máxima 7 por canal.
- No clássico, após cada inclusão válida, há 1.222 pixels diferentes em [1346,740]–[1378,806], máximo 2 por canal. A região coincide com o cubo sob o mouse após o fechamento do painel. O CSS prevê transição de preenchimento em `workspace.css:9`. A causa exata não foi demonstrada.
- O primeiro lote `measured/` é diagnóstico, com asserção que não distinguia o clique interno da estratégia. Usar `reference/` para as medições acima. A comparação integral continua estrita e a divergência não constitui autorização de tolerância para a candidata.
- A prova mede apenas o exemplo sem cálculo. Não certifica estados de operação pronta, projetos reais, hardware físico, outros idiomas, navegação integral por teclado ou implementação Rust.
