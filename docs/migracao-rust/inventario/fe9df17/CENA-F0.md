# F0 · Cena XYZ, modelo transparente e caminhos do Faceamento

Referência `fe9df17bdc9875d3366f924650b79fb10d4da0c5` · [Capturas originais](CAPTURAS-F0.md) · [Comando](COMANDO-F0.md) · [Observador](../../../../tests/parity/scene-reference.cjs).

**Resultado do controle contra o controle.** Duas medições offline do portátil em contextos descartáveis. A tela inteira coincidiu byte a byte com cada PNG de ref-*/02-scene e ref-*/06-preview nas duas medições. Em cada par foram medidos zero pixels RGBA divergentes, inclusive no retângulo do viewport. Também coincidiram os 43 arquivos de cada lote, incluindo JSON, buffers de desenho e PNG transparentes. A comparação verifica a referência neste ambiente. A candidata nativa, outras GPUs, dispositivos físicos e demais operações continuam sem aceite por esta prova.

## Reprodução e isolamento

Edge headless 159.0.4402.78, Node v24.21.0, pt-BR, Windows, DPR 1, mouse no clássico e toque emulado nos perfis tablet. Portátil local SHA-256 `39e525bd1a78416901a07609ec672aab43c4a3d38dc052c4bd66b210e4e03d49`. Coletor SHA-256 `e649e316d42f9f223cbc6d7afc649b5e325fc9c7effa95790db4787a1818c40f`. O script verifica o hash do portátil e compara src, scripts/build, package.json e package-lock.json rastreados com o SHA congelado. Na raiz da worktree com as ferramentas de teste já disponíveis e um rótulo novo, usar PowerShell.

```powershell
$env:NODE_PATH = (Resolve-Path -LiteralPath 'artifacts/test-tools/node_modules').Path
$env:CAM_BROWSER = 'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe'
node tests/parity/scene-reference.cjs nova-captura
```

O diretório de referência é `artifacts/131/scene-reference/reference/`, com repetição em `sample/`. Ambos contêm o mesmo report.json, SHA-256 `8c986a818bf5da5e353805e45a04104713c6195f59ec0aca2c54a06d8ddf4fd4`. A entrada é Continuar no modelo de exemplo → Faceamento → aba Ferramenta → diâmetro. Como em `tests/parity/diameter.cjs` linhas 219–246, selecionar o valor e digitar 1/0, 1/4 in, 6.5 e 6,5 com Tab após cada entrada. Calcular com o último valor, 6,5 mm. A prévia indicou 73 passadas e 146 pontos em todos os modos. Nenhum arquivo do usuário, salvamento de projeto, NC ou comunicação com máquina.

O observador é instalado em memória antes de abrir o HTML, restrito à página de teste. Ele repassa as chamadas originais, registra os buffers Float32Array fornecidos a bufferData e consulta os valores de uniform e estado de WebGL em drawArrays ou drawArraysInstanced. Logo após o drawImage original no contexto 2D de #view, ainda na mesma chamada, codifica o canvas de origem em PNG com transparência. Isso evita perder o modelo quando preserveDrawingBuffer é falso. Não força um redesenho nem troca opções do contexto. A leitura síncrona e a codificação afetam o tempo de desenho. Este ensaio não mede FPS, CPU ou consumo de memória.

## Dimensões medidas

Cada prefixo identifica um JSON e os arquivos de camadas no mesmo diretório. A caixa CSS tem ordem x, y, largura, altura. As demais dimensões são em pixels do buffer ou da tela. A coluna alfa conta pixels com alfa maior que zero no PNG da respectiva camada, incluindo bordas parcialmente cobertas.

| Prefixo | Tela | Caixa CSS de #view | Buffer #view | Modelo | Alfa modelo | Caminhos | Alfa caminhos | Pixels divergentes na tela |
|---|---|---|---|---|---:|---|---:|---:|
| classic-scene | 1440×900 | 260, 188.296875, 1180, 682.703125 | 1180×683 | 1181×683 | 177961 | — | — | 0 |
| classic-preview | 1440×900 | 260, 188.296875, 820, 682.703125 | 820×683 | 820×683 | 142293 | 820×683 | 55581 | 0 |
| landscape-scene | 1024×768 | 0, 100, 1024, 638 | 1024×638 | 1024×638 | 152995 | — | — | 0 |
| landscape-preview | 1024×768 | 0, 100, 708, 638 | 708×638 | 708×638 | 110070 | 708×638 | 48813 | 0 |
| portrait-scene | 768×1024 | 0, 100, 768, 894 | 768×894 | 768×894 | 173398 | — | — | 0 |
| portrait-preview | 768×1024 | 0, 100, 452, 894 | 452×894 | 452×894 | 38757 | 452×894 | 28933 | 0 |

No clássico, a altura CSS é 682,703125 e a do canvas de destino é 683. Em scene, a razão máxima calculada com essa altura multiplica a largura lógica de 1180 antes do arredondamento, produzindo 1181 pixels do modelo. Em preview, o modelo mede 820×683 e drawImage usa destino 820×682,703125. A camada de caminhos usa destino 820×683. Comparar primeiro os buffers na resolução própria e depois a composição usando dest e transform. A largura da tela inteira não substitui a do viewport.

## Contrato para comparação

- report.json traz o hash do JSON de cada estado em runs[].hash. Abrir `{modo}-{estado}.json`, com modo classic, landscape ou portrait e estado scene ou preview. viewport contém largura e altura da página. view.box indica o recorte CSS e view.size a resolução de #view. reference aponta ao controle anterior e screen.diff registra a comparação. O estado scene precede a escolha da operação e não tem camada paths.
- model.png, paths.png, view.png e screen.png são nomes relativos de arquivos com sufixos -model.png, -paths.png, -view.png e -screen.png. O modelo e os caminhos são camadas transparentes separadas. view é o canvas composto com guias, eixos e outras marcas de desenho. screen inclui a interface e as sobreposições do DOM. Não se deve reconstruir view apenas somando modelo e caminhos.
- Cada camada tem hash SHA-256 do PNG. pixels.rgba identifica os bytes RGBA decodificados em ordem de linha a partir do topo. alphaBoundsInclusive é [x mínimo, y mínimo, x máximo, y máximo]. O PNG tem alfa não associado. WebGL compõe com alfa pré-multiplicado. Converter de forma consistente ao comparar sem aplicar alfa duas vezes. A leitura PNG não é uma cópia bit a bit de amostras internas MSAA.
- model e paths expõem size, drawingBuffer, context, options, transform, dest, alpha, composite, buffers e draws. Em cada draw, args registra os números entregues pelo JavaScript e uniforms os valores consultados no programa de GPU. O atalho uniforms da camada refere-se somente ao primeiro draw. Para os caminhos, ler obrigatoriamente os dois registros de draws.
- O modelo tem uma chamada TRIANGLES com 3456 vértices, ou 1152 triângulos. model.buffers.vertices.file aponta a -vertices.f32 com 82944 bytes de float32 little endian. Cada vértice usa 24 bytes na ordem x, y, z, nx, ny, nz. model.buffers.selection.file aponta a -selection.f32 com 13824 bytes, um float32 por vértice. As marcações e uHighlightAll foram zero. Estes buffers são de exibição e não representam a malha de usinagem como contrato de projeto.
- model.uniforms.uX, uY e uZ são linhas de quatro coeficientes. Projetar por produto escalar de cada linha com [x,y,z,1]. O w final é 1. Para uma API com profundidade normalizada em [0,1], converter o z de clip do WebGL de [-1,1] antes do teste de profundidade. uLight e uView têm três componentes. A referência observada usou quatro amostras, 24 bits de profundidade, LEQUAL e culling e blending desligados no modelo. Ver `src/ui/model-renderer.js` linhas 18–56, 69–88 e 103–119.
- paths.buffers.segments.file aponta a -segments.f32. Os primeiros 32 bytes descrevem os quatro cantos da faixa [0,-1,0,1,1,-1,1,1]. Seguem 293 pares de extremos XYZ com 24 bytes por par. O primeiro draw usou 220 instâncias de deslocamento a partir do byte 32, o segundo 73 de corte a partir do byte 5312. Os deslocamentos em draws[].attributes.a e b são em bytes. Os 293 segmentos de exibição incluem ligações. Essa contagem não substitui os 146 pontos informados pela operação.
- Para cada draw de paths, rowX e rowY projetam a posição em coordenadas lógicas. O shader expande a faixa por width e aplica clipScale com deslocamento [-1,+1]. A largura nominal foi 0,85 e as cores registradas já incluem alfa, 0,8 nos deslocamentos e 0,94 no corte. Houve stencil de 8 bits, NOTEQUAL, quatro amostras e mistura ONE com ONE_MINUS_SRC_ALPHA. Ver `src/ui/path-renderer.js` linhas 4–26, 32–76, 98–136 e 338–369, e `src/app/app.js` linhas 2708–2753 para a ordem de desenho.

## Impressões digitais

As seis capturas usaram a mesma sequência de vértices e a mesma seleção. Os três estados preview compartilharam os mesmos segmentos. As matrizes dependem da câmera e das dimensões medidas. Verificar os hashes individuais em buffers e os arquivos locais antes de usar os valores.

- vertices · 82944 bytes · `39368e2b53fee6cef089b8eb5d58dadd50a8be043d4a0ae68e4195784ab88ae6`
- selection · 13824 bytes · `299407adb3f1bd645191cfecb3c33a47510b1dfba3c0a936d741bdd8513526c0`
- segments · 7064 bytes · `cf06ab05f41412cc4ade7e7789ff2048238b9173911072f78da596719b0824ec`

Os prefixos abaixo têm 16 dígitos hexadecimais. Os hashes completos ficam no JSON de cada estado e no report.json.

| Prefixo | JSON | Modelo PNG | Caminhos PNG | #view PNG | Tela PNG |
|---|---|---|---|---|---|
| classic-scene | 0538c4cf286b111f | e763caeed9feb70c | — | 7f4a1898af7a888e | 215702945b450c34 |
| classic-preview | 3efa4ea430740208 | 6792aef21575ff91 | fef6f76366554d3f | 13deb661f7525545 | 6bf5cfe328ce0e09 |
| landscape-scene | 941618794252b6c7 | ce2dcdfc59960b8e | — | 049263d7feb32680 | a890bd30d16c2f64 |
| landscape-preview | d2a9abf30d69437f | 97be3079f32741d6 | 74e3e33b4c9212ac | aa51991ce6ab628d | f152ec0722238627 |
| portrait-scene | cfa49c079afb2408 | 39ac947400603f7d | — | 70db194683e93ee4 | 5e434a138d5ff0cd |
| portrait-preview | a7d6f901e00e82da | 438af5b460b69254 | da29b0dbef4a06ab | bfe1d24dbef5836a | f43e4ea43735319a |
