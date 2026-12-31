# #131 · Referência de Calcular percurso em Faceamento

[Comando F0](COMANDO-F0.md) · [Entrada do diâmetro](VALIDADE-F0.md) · [Coletor](../../../../tests/parity/generate-control.cjs) · [Main congelada](https://github.com/gitalexcampos/oficina-cam/tree/fe9df17bdc9875d3366f924650b79fb10d4da0c5)

**Escopo.** Exemplo XYZ, Faceamento, Ferramenta, diâmetro selecionado por Ctrl+A, digitação de `6,5`, Tab para `flutes` e acionamento de `#generate`. Três tamanhos em pt-BR, idioma do documento `pt`, DPR 1. Edge 159.0.4402.78 headless no Windows, Node v24.21.0, mouse no clássico e toque emulado por CDP nos dois tablets. O cálculo gerou uma prévia com 73 passes e 146 pontos. Nenhuma operação adicionada à sequência, nenhum salvamento, exportação ou comando de máquina.

## Como repetir e conferir

Na raiz da experimental, usar o portátil local já verificado, Playwright Core no NODE_PATH e Edge de ensaio em CAM_BROWSER. Requer os registros ref-*/05-tab-3.png e face-command/reference/report.json de F0. Executar `node tests/parity/generate-control.cjs novo-lote` com um nome livre. A rotina cria uma pasta nova em `artifacts/131/generate-control`. Sem rede, sem worker de instalação, contextos descartáveis e downloads desativados. A página real calcula por seu próprio Worker. O observador lê a interface e registra eventos sem alterar o comando ou os parâmetros.

- SHA de origem `fe9df17bdc9875d3366f924650b79fb10d4da0c5`. SHA-256 do portátil `39e525bd1a78416901a07609ec672aab43c4a3d38dc052c4bd66b210e4e03d49`.
- SHA-256 do coletor UTF-8 sem BOM, LF e terminador único `4147768c66b4bc140dae00630ce3f1c85064e0ef251a1a6d436bd5efc46f02e4`. O hash dos bytes locais foi conferido também sem normalização.
- SHA-256 de `measured/report.json` `3ff18c737c367c15a7e223038bbac6cc323fb7f9783fa6bcbc54e0632e2879a8`. SHA-256 de `repeat/report.json` `320396efc90052e8279f2a4e4dc87189162ba56773027c3a113915eeab0949b1`. Ambos completaram os seis contextos com zero erros de página ou requisições HTTP(S) interceptadas. O primeiro ensaio de instrumentação em `control` foi excluído quando a sessão de inspeção não confirmou o estado offline. O coletor válido exige a condição antes e durante as leituras.
- Para cada `classic`, `landscape` e `portrait`, existem JSON, PNG inteiro e PNG de recorte por etapa. `before` segue o Tab de diâmetro, `reachable` segue scrollIntoViewIfNeeded, `pressed` fica entre pressionar e soltar, `after` segue o resultado e `keyboard` mede foco em contexto separado. Há ainda `classic-hover`. Os 16 registros de cada lote informam caixas, estilos, textos, fontes efetivas, acessibilidade, eventos, painel, rolagem e resultado. O recorte com sufixo `-button.png` é outra captura, com 5 px extras e arredondamento externo, logo após a captura da tela inteira. Usar o campo `clip` para posicioná-lo.

## Geometria medida

Coordenadas lógicas absolutas no viewport, na ordem x, y, largura e altura. A caixa de `#generate` é a primeira célula da grade de duas colunas iguais com gap de 6 px. O centro e os nove pontos na malha de 10%, 50% e 90% atingiram o botão em todos os estados de measured. O botão já estava acessível nos três modos. Chamar scrollIntoViewIfNeeded não alterou a posição nem a rolagem do rodapé. A subida após a prévia acompanha o crescimento do rodapé e não é rolagem.

| Modo | Antes, acessível e foco por Tab | Depois da prévia | Grade, largura × altura |
|---|---|---|---|
| Clássico 1440 × 900 | 1091, 757.40625, 166.5, 32 | 1091, 683.21875, 166.5, 32 | 339 × 66 |
| Tablet deitado 1024 × 768 | 717, 614.40625, 146.5, 44 | 717, 608.90625, 146.5, 44 | 299 × 78 |
| Tablet retrato 768 × 1024 | 461, 870.40625, 146.5, 44 | 461, 780.015625, 146.5, 44 | 299 × 78 |

| Modo | Painel .app-inspector | Rodapé .operation-footer antes | Rodapé depois |
|---|---|---|---|
| Clássico | 1080, 153.296875, 360, 717.703125 | 1081, 629.40625, 359, 241.59375 | 1081, 555.21875, 359, 315.78125 |
| Deitado | 708, 100, 316, 638 | 709, 456.40625, 315, 281.59375 | 709, 450.90625, 315, 287.09375 |
| Retrato | 452, 100, 316, 894 | 453, 712.40625, 315, 281.59375 | 453, 622.015625, 315, 371.984375 |

O rodapé tem fundo #2c3440 e padding vertical/horizontal de 8/10 px no clássico e 6/8 px nos tablets. O botão começa em x + 10 e y + 128 em relação ao rodapé clássico. Nos tablets começa em x + 8 e y + 158. A origem da grade é a origem do botão. O controle vizinho `#save-operation` permanece na coluna seguinte e não foi acionado.

## Texto, cor e foco

- No DOM carregado, o texto acessível é **Calcular percurso →**. Um único nó textual, sem SVG, span, imagem de fundo ou conteúdo gerado em ::before e ::after. A presença de span em `src/index.html` não persistiu nesta interface localizada. A seta U+2192 segue um espaço normal. O botão HTML é `type=submit`, classe primary, aria-describedby `operation-needs` e sem aria-label explícito.
- CSS de `src/ui/workspace.css` e `src/ui/tablet.css`. Segoe UI, Arial, sans-serif, peso 700, 12 px, entrelinha 16 px, alinhamento central. O CDP CSS.getPlatformFontsForNode encontrou uma única fonte local **SegoeUI-Bold** com 19 glifos. Não houve cópia de fonte. A caixa DOM Range mede 111.140625 × 16, deslocada em x + 27.671875 e y + 8 no clássico, x + 17.671875 e y + 14 nos tablets. Essa medida é do intervalo de texto e não do contorno de tinta.
- Fundo #80c5f4, texto #142d40, opacidade 1, sem borda ou sombra, raio 3 px, margem 0, padding 6 px vertical e 4 px horizontal. Altura mínima 32 px no clássico, 44 px nos tablets. `:focus-visible` acrescenta outline de 2 px sólido #9bd3ff com offset de 1 px.
- Sequência real de Tab após o diâmetro nos três modos foi `flutes → flute → reach → shankDiameter → feed → feedPerTooth → plunge → rpm → cuttingSpeed → operation-name → tool-number → operation-coolant → generate`. A navegação desloca o conteúdo do painel de ferramenta enquanto a grade permanece fixa. O y do diâmetro varia de 374.6875 para 128.6875 no clássico, de 335.1875 para −52.8125 em paisagem e de 335.1875 para 307.1875 em retrato.
- No clássico o mouse ativou hover, depois :active e foco sem outline de teclado. O recorte manteve os pixels normais do botão. Nos tablets, `pressed` tem pointerdown de toque confiável, com :active falso e foco ainda em flutes. O foco chegou ao botão depois de pointerup. A captura não prova uma aparência pressionada distinta nem hover físico por caneta. O evento click foi confiável e único em cada execução de cálculo, em (1174,773), (790,636) e (534,892). Houve blur com o botão temporariamente desabilitado. Após o cálculo, estava habilitado, com o foco ativo sem ID. Não foi capturado um quadro estável de cálculo em andamento.

## Resultado e controle de variação

O diâmetro canônico permaneceu 6.5. A UI saiu de “Parâmetros alterados. Calcule novamente o percurso.” para “Percurso calculado: 73 passes e 146 pontos. Use Simular para conferir e adicione à sequência.” O SHA-256 de JSON.stringify(result.paths) foi `7748f386baa101259c97630705668802098f01db2aefb6e4ac22281605cb4cff`, igual ao draft de face-command/reference nas três dimensões. O cálculo ocorreu pelo comando real, sem adição à sequência. A geometria da interface acima não autoriza saídas de usinagem.

As 16 capturas de recorte coincidiram byte a byte entre measured e repeat. No primeiro lote as telas before coincidiram com ref-*/05-tab-3 e as telas after com ref-*/06-preview. Comparação RGBA adicional dos PNG com o decodificador do Playwright detectou três diferenças no próprio controle.

1. Antes e depois de solicitar visibilidade no clássico, um pixel mudou em (11,41), fora do botão. Nenhum pixel do recorte mudou.
2. A tela after de retrato do primeiro lote divergiu da captura portrait-draft de face-command/reference em 6.205 pixels do botão. A diferença nos canais afetados foi de um nível. O controle ref-portrait/06-preview coincide com measured.
3. Na repetição, 15 das 16 telas inteiras tiveram zero pixels diferentes. A tela after de retrato variou em 6.468 pixels dentro de x 461–607 e y 780–823, até dois níveis por canal em relação ao primeiro lote. O recorte seguinte voltou a coincidir integralmente. A causa não foi isolada. Registrar a variação como evidência do ambiente, sem convertê-la em tolerância geral ou aprovação da candidata.

Este ensaio cobre apenas o botão do rascunho XYZ descrito. Não qualificou ativação por Enter ou Espaço, hover de caneta, leitor de tela, toque físico, painéis menores com rolagem necessária, outros temas ou idiomas, nem paridade visual e funcional no novo host.
