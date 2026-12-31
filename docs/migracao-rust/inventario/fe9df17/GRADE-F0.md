# F0 · Grade e arestas da prévia XYZ de Faceamento Ø6,5

A referência `fe9df17bdc9875d3366f924650b79fb10d4da0c5` produziu 42 linhas de grade e 12 arestas por formato. Os 162 traços e seus 324 extremos foram observados no Canvas2D do aplicativo. Nos três formatos, tanto o PNG final de `#view` quanto a tela inteira coincidiram byte a byte com [a referência anterior](CENA-F0.md). A repetição independente em `artifacts/131/grid-reference/sample/` produziu 22 de 22 arquivos idênticos byte a byte aos de `reference/`, inclusive os PNGs intermediários. Esse resultado qualifica o controle, sem aceitar uma implementação Rust.

## Reprodução

[Coletor](../../../../tests/parity/grid-reference.cjs) em Windows, Node v24.21.0, Edge headless 159.0.4402.78, DPR 1, pt-BR, mouse no clássico e toque emulado nos tablets. A partir da raiz com o portátil e as ferramentas já preparados, usar rótulo inédito. O coletor rejeita diretórios existentes.

```powershell
$env:NODE_PATH = (Resolve-Path -LiteralPath 'artifacts/test-tools/node_modules').Path
$env:CAM_BROWSER = 'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe'
node tests/parity/grid-reference.cjs nova-captura
```

Cada contexto descartável offline abre o portátil pelo arquivo local. Segue Continuar no exemplo, Faceamento, Ferramenta, diâmetro, seleção total e digitação de `1/0`, `1/4 in`, `6.5` e `6,5` com Tab após cada entrada. O clique em Gerar termina com 73 passadas e 146 pontos. Não há salvamento de projeto, NC ou acesso a máquina. O ensaio confere o hash do portátil, a diferença de `src`, `scripts/build` e manifestos npm rastreados contra o SHA, e o manifesto anterior de cena.

| Evidência em `artifacts/131/grid-reference/reference/` ou insumo | SHA-256 |
|---|---|
| Portátil HTML | `39e525bd1a78416901a07609ec672aab43c4a3d38dc052c4bd66b210e4e03d49` |
| Coletor UTF-8 LF | `9de437f014cd75132912a327dfc97b4b0a48100b28433ca95ae5499f28464aab` |
| `scene-reference/reference/report.json` da prova anterior | `8c986a818bf5da5e353805e45a04104713c6195f59ec0aca2c54a06d8ddf4fd4` |
| `report.json` desta prova | `2e5c7b0926a30e769590977e35937889a04d6cf55fd2b6e193d3877674ca9d1e` |
| `classic-preview.json` | `f2bf0aa4e2b78fb76a0b97aa9c398b1bc5e5d1c8a24589cd8d6926c96cdca832` |
| `landscape-preview.json` | `5ddc6bb2ce1c201bf84dc362b968ba53cbb484b04d677e943ce262bfc866ae5e` |
| `portrait-preview.json` | `e7ad097f2d7326a2123c329e7898cb4b234e8e5bd7fa07168473c02e2815af36` |

## Leituras e grandezas derivadas

No documento descartável, o observador intercepta as chamadas de `#view` desde `clearRect` até o segundo `drawImage`. Ele repassa os argumentos originais e lê os caminhos, estilos e transformações. Identifica as origens WebGL por `getUniformLocation` de `uX` e `rowX`. Os vetores `grid` e `stock` trazem os argumentos reais de `moveTo` e `lineTo` em `a` e `b`, em pixels CSS locais antes da transformação, sem recorte nem arredondamento. `style` é a serialização RGBA de Canvas2D. `color` recupera o alfa de oito bits por arredondamento e é conferido com a constante da fonte.

Os pontos `worldA` e `worldB` em mm são anotações reconstruídas pela ordem de `src/ui/viewport-layers.js:5–24,51–56`. A projeção dos dois extremos por `faceProjection` coincidiu exatamente com cada comando 2D. A câmera e o formulário foram lidos no estado da prévia. `limits`, `origin.position` e `safeZ` vêm de uma nova consulta a `limitView()` nesse estado, em `src/app/app.js:2788–2816`. As linhas afins `rowX` e `rowY` derivam da projeção da origem e dos vetores unitários, com igualdade exata aos argumentos JavaScript de `paths.draws[0].args` da cena F0 anterior. A diferença máxima abaixo é o erro absoluto por componente ao reconstruir a posição por produto escalar com [x,y,z,1]. Não é uma tolerância de aceite visual.

| Modo e tela | Caixa CSS de #view [x,y,w,h] | Buffer | Escala px/mm | Erro afim máximo px |
|---|---|---|---:|---:|
| classic 1440×900 | [260,188.296875,820,682.703125] | 820×683 | 6.174518670561258 | 4.150e-12 |
| landscape 1024×768 | [0,100,708,638] | 708×638 | 5.4309841694935574 | 3.980e-12 |
| portrait 768×1024 | [0,100,452,894] | 452×894 | 3.217079794668158 | 6.196e-12 |

Nos três casos o modelo mede [72,72,14.53082010059234]. Em `form`, mx, my, top e bottomMargin valem zero, diameter 6.5, faceExtension 2, safe 10 e showlimits true. Origem [0,0,0], safeZ 10, limites ativos superior 0 e inferior −14.53. **A base do bloco e a grade estão em −14.53082010059234**, sem o arredondamento do limite inferior. A câmera tem yaw −0.65, pitch 0.8, roll 0, panX e panY 0, zoom 1, centro [36,36,0], anchorY 0, midX 7.105427357601002e-15 e midY 1.5783263814638389. A altura CSS fracionária participa da projeção clássica em `src/app/app.js:2693–2714`.

## Comparação dirigida

1. Validar hashes do relatório, JSON e PNGs referenciados. Comparar `form`, `modelSize`, limites, origem, câmera, `view.box` e `view.size`. Usar a caixa local e somar sua origem apenas para comparar a tela.
2. Comparar `order`, dimensões e destinos em `draws` e índices a partir do clear 0. A grade ocupa 1–42, o modelo 43, as arestas 44–55 e as trajetórias 56, como em `src/app/app.js:2712–2748`. No clássico o modelo tem destino 820×682.703125 e as trajetórias 820×683.
3. Comparar cada extremo orientado e as propriedades do traço. A grade alterna linhas paralelas a Y e X para k de −10 a 10, passo 6.48 mm, de −28.8 a 100.8 em cada direção, cor `#34454a55` contínua. Para cada lado do bloco, em ordem [0,0], [72,0], [72,72], [0,72], desenham-se superior e inferior até o canto seguinte em `#a3b8ac65`, depois a vertical no canto inicial de baixo para cima em `#a3b8ac45`. Cada aresta reinicia o tracejado [4,5], fase zero. Todos têm largura 1, cap butt, join miter, alfa global 1, source-over e transformação identidade. Preservar os extremos externos ao viewport e recortar na rasterização.
4. Comparar os PNGs transparentes **cumulativos** de `frames` por etapa. `grid` precede o modelo, `model` já inclui a grade, `stock` inclui os dois anteriores e as arestas, `paths` inclui as trajetórias. `final` contém também as guias e anotações posteriores. `screen` inclui fundo CSS e DOM. Não recompor somando PNGs cumulativos. Registrar separadamente erros de coordenadas, propriedades e diferenças RGBA por estágio, sem descartar pixels de borda ou aceitar desvio implícito.

O observador lê o canvas durante o desenho e pode alterar o custo de cada quadro. O ensaio não avalia tempo, hardware físico, WebView, outras câmeras, operações ou simulação. As guias e anotações após as trajetórias só têm evidência raster nesta captura.
