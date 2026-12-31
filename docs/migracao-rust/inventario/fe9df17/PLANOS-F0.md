# F0 · Planos, etiquetas, eixos e zero na prévia XYZ Ø6,5

Referência `fe9df17bdc9875d3366f924650b79fb10d4da0c5`. O [coletor](../../../../tests/parity/overlay-reference.cjs) observou 27 comandos de pintura por formato no Canvas2D de `#view`, após a composição das trajetórias. Os PNGs imediatamente após as trajetórias, do canvas final e da tela completa coincidiram byte a byte com [GRADE-F0](GRADE-F0.md) nos três formatos. A repetição em `overlay-reference/repeat/` produziu 13 de 13 arquivos idênticos byte a byte aos de `verified/`. É um controle da referência. A paridade Rust depende de comparação própria.

## Contrato para o comparador

Usar exclusivamente `artifacts/131/overlay-reference/verified/{classic,landscape,portrait}-preview.json` para o controle. `ops` contém a sequência de pintura indexada a partir de zero. `path` registra comandos e coordenadas locais em pixels CSS de `#view` na ordem original. A matriz é identidade, o alfa global 1 e a composição source-over. `style` é a serialização do navegador e `color` sua representação sRGB `#rrggbbaa` com alfa arredondado para oito bits. `view.box` inclui a translação para a página. O fundo CSS e o DOM aparecem apenas em `screen`.

| Índices | Pintura observada | Propriedades |
|---|---|---|
| 0–5 | Superior, Inferior, Segurança, cada um com fill e stroke do mesmo quadrilátero fechado | RGB `#7cd7ef`, `#f1b36c`, `#7deac1`, alfa de preenchimento `0a`, contorno opaco, padrão [7,4], fase 0. A fonte atribui 1.65 e o getter lê 1.649999976158142 |
| 6–8 | Três guias da âncora ao ponto mais próximo da caixa | Cor do plano com alfa `b0`, largura 1, linha contínua |
| 9–14 | Três pares fillRect e fillText | Retângulo `#102025ed`, altura 18, texto opaco na cor do plano em [x+6,y+13] |
| 15–23 | X, Y, Z, cada um com stroke, ponta triangular fill e fillText | Linhas de 2.5 em `#ef6969`, `#7dd37b`, `#83b4ff`, texto em [fim.x+5,fim.y−5] |
| 24–26 | Disco do zero, borda e texto | Raio 5, fundo `#101a1c`, borda 2 e texto `#f5db89` em [centro.x+9,centro.y+14] |

A ordem vem de `src/app/app.js:2755–2785,2817–2891`. Os planos percorrem os cantos [0,0], [72,0], [72,72], [0,72] nos Z 0, −14.53 e 10 mm, respectivamente. O inferior usa o limite de corte, distinto do fundo de bloco −14.53082010059234 mm. A origem G54 é [0,0,0]. Os eixos são a base canônica com comprimento 8.64 mm. Os três comprimentos projetados superaram o corte de 5 px para ponta e texto. As pontas recuam 8 px a ângulos ±0.4 rad da direção.

## Texto e linha de base

Os sete textos, avanços e métricas coincidiram entre formatos. O navegador usa `bold Npx sans-serif`, `textAlign=start`, `textBaseline=alphabetic`, direção herdada, kerning automático e sem maxWidth. Conservar os pontos decimais e o sinal ASCII medidos mesmo em pt-BR. `measurements` registra as três chamadas do aplicativo a `measureText` antes de `ops` 2, 4 e 6. O observador consulta a mesma API, sem redesenhar, na entrada dos sete `fillText`. As três medidas comuns coincidiram exatamente.

| Texto literal | px | Avanço | Fonte acima/abaixo | Glifos esquerda/direita | Glifos acima/abaixo | Caixa |
|---|---:|---:|---|---|---|---|
| Superior · G54 Z0.000 | 10 | 102.8173828125 | 9 / 2 | −1 / 103.255859375 | 7 / 2 | 115×18 |
| Inferior · G54 Z-14.530 | 10 | 105.0390625 | 9 / 2 | 0 / 105.4775390625 | 7 / 0 | 118×18 |
| Segurança · G54 Z10.000 | 10 | 118.3935546875 | 9 / 2 | −1 / 118.83203125 | 7 / 2 | 131×18 |
| X+ e Y+ | 12 | 15.01171875 | 11 / 3 | 1 / 15.00390625 | 9 / 0 | — |
| Z+ | 12 | 14.337890625 | 11 / 3 | 1 / 14.330078125 | 9 / 0 | — |
| G54 · ZERO | 11 | 61.123046875 | 10 / 2 | 0 / 61.56689453125 | 8 / 0 | — |

Em cada `fillText`, `x,y` é o ponto da linha de base. `inkBox` deriva das métricas `actualBoundingBox*` como [x−left, y−ascent, left+right, ascent+descent]. O avanço vem de `metrics.width`. A largura da etiqueta é `ceil(avanço)+12`. A caixa de métricas não certifica os pixels antialiasados nem identifica o arquivo de fonte efetivo. Comparar texto, baseline, métricas, posições e RGBA da composição final separadamente.

## Âncoras e exclusões

Em `labels`, `anchor` e `end` são os pontos observados da guia. Superior e Inferior partem do vértice mais à direita, Segurança do mais alto. Em seguida, `rect` traz a caixa pintada e `textIndex` aponta à baseline real. Coordenadas abaixo arredondadas a 3 casas só para leitura. Os JSON preservam a precisão original.

| Formato | Origem local | Superior, âncora → caixa | Inferior, âncora → caixa | Segurança, âncora → caixa |
|---|---|---|---|---|
| classic | 98.522,362.046 | 721.478,301.166 → 700,271.166 | 721.478,363.672 → 697,375.672 | 367.567,65.147 → 302.067,35.147 |
| landscape | 80.030,337.202 | 627.970,283.654 → 588,253.654 | 627.970,338.633 → 585,350.633 | 316.677,76.056 → 251.177,46.056 |
| portrait | 63.712,457.782 | 388.288,426.063 → 332,396.063 | 388.288,458.630 → 329,470.630 | 203.891,303.091 → 138.391,273.091 |

`search` e `exclusions` reconstroem a lógica de `app.js:2828–2863` usando a geometria observada. Os ramos rejeitados não aparecem na API Canvas. O x inicial é âncora + 8 nos dois limites e centralizado na Segurança. O y inicial é âncora − 30, exceto Inferior com +12. Ambos são limitados à margem de 5 px. Para uma caixa [x,y,w,18] no quadro CSS W×H desta prévia, a fonte aplica as seguintes exclusões.

- `y < 88` e `x < 222`, ou `y < 52` e `x+w > W−285`.
- `y > H−210` e uma destas condições, `x < 190` ou `x+w > W−155`.
- Outra etiqueta se `x < anterior.x+anterior.w+4`, `x+w+4 > anterior.x` e a distância vertical entre os topos for menor que 20.

| Quadro W×H | W−285 | W−155 | H−210 | Último y |
|---|---:|---:|---:|---:|
| 820×682.703125 | 535 | 665 | 472.703125 | 659.703125 |
| 708×638 | 423 | 553 | 428 | 615 |
| 452×894 | 167 | 297 | 684 | 871 |

As nove caixas observadas coincidiram exatamente com o primeiro candidato já limitado à margem. O algoritmo prevê até 23 posições verticais alternadas em passos de 21 px, com deslocamentos horizontais de 0, +w/2, −w/2, +w e −w. O ensaio não exercita rejeição, esgotamento, simulação, conjunto da ferramenta ou rotativo. `dom` registra as caixas dos irmãos de `#view` em coordenadas locais sem coletar conteúdo. As exclusões são constantes da fonte mesmo nos tablets com legenda e dimensões recolhidas. O cubo ocupa 176×176 no clássico e 112×112 nos tablets.

## Reprodução e rastreabilidade

Windows, Edge headless 159.0.4402.78, Node v24.21.0, pt-BR, DPR 1, contextos offline descartáveis, mouse no clássico e toque emulado nos tablets. Mesma entrada e validação de hash de [GRADE-F0](GRADE-F0.md) com exemplo XYZ, Faceamento, Ferramenta, diâmetros `1/0`, `1/4 in`, `6.5`, `6,5` com Tab a cada vez e clique em Gerar. As três prévias mostraram 73 passadas e 146 pontos. Sem acesso a dados pessoais, salvamento, NC ou acionamento de máquina. A partir da raiz com as ferramentas já presentes, escolher um rótulo novo.

```powershell
$env:NODE_PATH = (Resolve-Path -LiteralPath 'artifacts/test-tools/node_modules').Path
$env:CAM_BROWSER = 'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe'
node tests/parity/overlay-reference.cjs nova-captura
```

| Item | SHA-256 |
|---|---|
| Coletor UTF-8 LF | `2f4c566c400f9cb8dc2b0bcafe943be965da7f57d49970b1fd9585dd0f13d90b` |
| Relatório de grade anterior | `2e5c7b0926a30e769590977e35937889a04d6cf55fd2b6e193d3877674ca9d1e` |
| `verified/report.json` | `9dd4eccde9a5b5bd2d651099cbeb45cdd2145ffb94fcb287642142589783dff3` |
| `verified/classic-preview.json` | `a6493e8c6f3268be0b6ac5f86710882b67776ec470b24853cbbcdc447ad21e7a` |
| `verified/landscape-preview.json` | `aa9dcebd958da8e726ac9b251a4888f367e78695af032d2658695e48e17e0f0a` |
| `verified/portrait-preview.json` | `5b838cd1d5e0f515d61b28ccc13d884363df790796127e0f2ff0a4ace36d5426` |

**Tentativas rejeitadas.** Em `overlay-reference/reference/` a leitura parcial com `getImageData` falhou na verificação da faixa de texto. Em `overlay-reference/measured/`, PNGs antes e depois de cada texto e entre grupos mantiveram a imagem inicial de trajetórias, mas o canvas final divergiu do controle em 130, 63 e 24 pixels, respectivamente. Na tela foram 129, 63 e 24. A instrumentação final não lê pixels entre as operações posteriores às trajetórias. A causa exata dessas diferenças não foi isolada. Não usar esses dois diretórios como oráculo nem converter essa divergência em tolerância. O ensaio não mede desempenho ou hardware físico.
