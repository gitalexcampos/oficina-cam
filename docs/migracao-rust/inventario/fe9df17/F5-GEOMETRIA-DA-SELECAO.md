# F5 · Geometria da seleção e consultas iniciais

**0 das 33 diferenças resolvidas na operação completa.** O lote implementa componentes
Rust que partem da seleção DXF ou da entrada do editor. Os resultados da referência ficam
no [comparador](../../../../tests/parity/f5-selection-geometry.mjs). A opção de compilação
`geometry-review` isola esses componentes. O editor normal não a usa. A bancada só devolve
metadados e resumos ordenados. Não produz trajetórias, mensagens de operação ou autorizações.

| Marco em 01/01/2027 | Revisão |
|---|---|
| JS congelado | `fe9df17bdc9875d3366f924650b79fb10d4da0c5` |
| Entrada limpa | `fbc1fe28128e1b2cf1dff388834e77e2fa04b251` |
| Implementação e teste | `5e7b35aee68c00fd47ff97b480c1c98288ea1855` |

## Proposta e revisão

Após o [primeiro parecer](F5-ALTERNATIVAS.md#parecer-do-claude-máx), Alex pediu uma
implementação concreta para os 33 casos. Na conversa isolada do Claude Code no Windows,
Opus 5.6 Máx propôs reconstruir os 38 círculos da seleção e conferir fase, sentido,
fechamento e flecha. Foi mantida a igualdade de bits, sem a tolerância sugerida de
quatro unidades do último lugar. Opus 5.6 Alto sugeriu conferir a orientação local e
contar as passagens pelo semieixo positivo. A resposta apontava risco de arredondamento
no determinante. O Codex adaptou essa parte a inteiros exatos, implementou os módulos
e executou os testes. Esforço restaurado a Máx. Nenhum arquivo ou código do projeto
enviado, nenhuma permissão concedida e nenhuma escrita concorrente. A pasta ficou vazia.

## P24 · Geometria independente da ferramenta

[Seleção de anéis](../../../../native/project/src/machining/planar/selection_rings.rs)
resolve dois identificadores distintos com `drawing_paths`, respeita a ordem e usa
o amostrador Rust de círculos já disponível. Retém o raio de origem e aplica o offset
explícito do perfil quando ativo. Não usa raio da ferramenta, sobremetal ou largura
para decidir vizinhança. Não chama o verificador vertical.

Os vértices começam em +X, retornam à cópia binária do início e avançam em uma volta
anti-horária. Na verificação de orientação, a multiplicação exata por 2⁵² deve produzir
inteiros de módulo inferior a 2⁶¹. Fora disso a bancada devolve nulo. As diferenças e o
determinante cabem em `i128`. A flecha medida no meio da corda deve ser no máximo
0,001 mm. O comparador confere os resumos SHA-256 dos pares XY em binário de 64 bits,
em ordem de bytes little-endian, com fechamento. Também confere o desvio radial máximo,
a flecha, o raio, o centro e a identidade.

- Em cada alvo passaram 19 pares, 38 círculos e a inversão dos 19 pares. Foram
  5.440 cordas de origem e 5.444 após aplicar o offset. Dois anéis mudaram.
- O teste Rust rejeitou voltas múltiplas, inversão, corda nula, ponto no centro,
  meia-volta, fechamento de bits diferentes e valores fora do domínio.
- Este ensaio observa a geometria anterior à compensação da ferramenta. A decisão
  sobre os dez aceites e as nove recusas depende da revisão 5. [B22](BACKLOG.md)
  continua pendente. Não foi introduzida uma segunda guarda.

## P31 · Consultas antes do refinamento

[Faixas de desbaste](../../../../native/project/src/machining/surface/rough_queries.rs)
abre a operação com `Editor::open` e usa os parâmetros restaurados, a validação de superfície,
G54 e os limites existentes. O Rust determina eixo, posição transversal e as três primeiras
consultas XY da faixa na ordem dos extremos e do ponto médio. Mantém a quantização de
`Math.round`, inclusive nos empates negativos. As camadas seguintes reutilizam as consultas
iniciais. O comparador observa as chamadas efetivas da referência, inclusive a ordem das
três primeiras consultas e os parâmetros geométricos de cada ferramenta.

- Nas 12 reaberturas coincidiram as 222 faixas e as 666 consultas iniciais por alvo,
  inclusive as quatro cônicas esféricas. O teste conferiu também o perfil na abertura
  do leitor. Esses pontos foram determinados sem importar respostas ou consultas do JS.
- Faltam as alturas e testemunhas, a seleção dos pontos seguintes, os certificados por
  faixa, as varreduras da cônica e a conferência após arredondar. Revisão 1 pendente.

[Níveis após edição](../../../../native/project/src/machining/surface/level_inputs.rs)
usa `Editor::update_setup`. Recompõe as alturas principais, calcula o plano de corte e
filtra as faces da malha inteira pela altura máxima, mantendo o índice original. O recorte
aceita fresa plana, região por faces e passo fino zero. A bancada limita o relatório a
1.024 níveis e um milhão de pares nível/face, sem interferir no limite do aplicativo.

- Coincidiram origem, limites, quatro níveis e 200 classificações de faces (50 por nível).
  Em cada nível ficaram 34 candidatas. A comparação usa o filtro JS sobre os triângulos
  de origem e confere a contagem com os registros preservados. O teste Rust inclui o piso,
  a igualdade no limite e os dois números binários adjacentes.
- Uma face candidata ainda exige recorte e projeção. Nenhuma consulta de folga de ponto
  ou segmento foi substituída. Revisão 2 pendente.

## Provas, limites e reprodução

Windows e WASM no Node recusaram 22 controles de domínio por alvo. Três testes unitários
passaram, inclusive cancelamento. O [roteiro de bloqueios](../../../../tests/parity/f5/inspect-blocks.mjs)
usou a compilação normal sem a opção da bancada. Confirmou os 24 pedidos com trajetória na
referência e recusa no Rust, as nove diferenças de diagnóstico, os controles de orçamento e
B20 nos dez idiomas. A verificação dos 35 cenários na interface passou em egui no Windows e
no canvas WASM do Edge. No Edge foram 44 cliques, dez edições, 39 recusas e três saídas de
controle. O painel web foi reutilizado do [lote STEP](F5-PAINEL-STEP.md) com o módulo de
cálculo recompilado. O executável instalado, tablet e máquina não foram testados.

As [cinco negativas](F5-REVISAO.md#cinco-decisões-de-revisão-pendentes) permanecem.
As revisões 3 e 4 são independentes das 33 diferenças. Antes de qualquer integração
é preciso revisar o escopo correspondente e comparar a operação inteira nos dois alvos.
Não houve mudança no legado, em `cam-core`, na autorização de descida ou nos módulos
`vertical.rs` e `circle.rs`. F5 aberta, sem início formal da F6.

Usar as variáveis, ferramentas e opções `@project`, `@ui` e `$bind` de
[F5-EDITOR](F5-EDITOR.md#reprodução). A pasta 01 preserva a cópia `machining-before.exe`
e a primeira versão da seleção. Os destinos abaixo descrevem o lote original. Para
reproduzir com os artefatos preservados, começar na linha do comparador Node.

```powershell
cargo build @project --example machining
cargo build @project --target wasm32-unknown-unknown --example machining_web
$ex='native/ui/target/wasm32-unknown-unknown/debug/examples'
& $bind "$ex/machining_web.wasm" --target web --out-dir artifacts/131/selection-geometry-01
$project=$project -replace 'timing,oficina-parity/region-playback','timing,oficina-parity/region-playback,geometry-review'
cargo test @project --lib -- selection_rings rough_queries
cargo build @project --example selection_geometry
cargo build @project --target wasm32-unknown-unknown --example selection_geometry_web
& $bind "$ex/selection_geometry_web.wasm" --target web --out-dir artifacts/131/selection-geometry-02
node tests/parity/f5-selection-geometry.mjs
$env:OFICINA_REGION_FIELDS=Join-Path $PWD 'artifacts/131/selection-geometry-01'
$env:OFICINA_F5_PANEL=Join-Path $PWD 'artifacts/131/step-canvas-02'
cargo test @ui --test operation_editor -- centers::review_blocked --test-threads=1
node tests/parity/f5/panels.mjs blocked
```

| Evidência | SHA-256 |
|---|---|
| Anéis e faixas dos 31 pedidos | `bc9545ab53bec7e61863c20ef6c4f6a8084d80913ef469def8d301b723494cac` |
| Níveis das duas edições | `8af3cd8e56eab9ed2ce903785afedb3bc2bafbac3a719189ddc8fb0e9d728d0e` |
| Grupo gráfico blocked | `d4be9547ae7fe0aad25db6990b47aa823e06bb34a875f6ab34f18e49e85eb0f8` |
| selection_geometry.exe | `9ead800bd07cae74234152ef9169de82082cebc70b5b7885a02e00955bd0c7b1` |
| selection-geometry-02/selection_geometry_web.js | `fc05b79fbe531dbfaf6b45ac7d2ad629da4c3efe1e7347b6d7ae2d0a2149379e` |
| selection-geometry-02/selection_geometry_web_bg.wasm | `cd1862c386ad757f3fad1c9e38f2e4d82ea5cdfd063f3605e75d05c50fa2521a` |
| machining.exe | `527da1279f2b5e8d9e11eec17e328a7501fd9ee4f7ec01fd67bf715d21300aaa` |
| selection-geometry-01/machining_web.js | `4d901db9d07d7c47c3fa637207642cc7e7c13c510535b91662d67c2ea6a92aa8` |
| selection-geometry-01/machining_web_bg.wasm | `62ad2e31f147336b9e16ffe38558b2589f3ac37e9faf7b05a85b97cbe4c5149e` |
