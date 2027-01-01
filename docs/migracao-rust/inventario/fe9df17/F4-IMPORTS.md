# F4 · Entrada e identidade de modelos e desenhos

[Rotas P10–12](ROTAS.md) · [Módulo Rust](../../../../native/project/src/imports.rs) ·
[Testes](../../../../native/project/tests/imports.rs) · [Oráculo](../../../../tests/parity/f4/imports.mjs)

Referência local `fe9df17bdc9875d3366f924650b79fb10d4da0c5`, Windows x64, Node 24.21.0 e Rust 1.101.0.
O teste confere com Git os diretórios de código e entradas e o lock de origem.
O oráculo executa as funções originais, inclusive `serializeProject`, `parseProject` e a biblioteca OCCT real.
A saída é transitória. O código Rust recebe bytes e respostas de adaptador, compara a carga com o arquivo
gerado pela origem e reabre o arquivo original por `Document::read`. Nenhum caminho ou permissão é produzido pelo leitor.

## Contrato e cobertura

| Rota | Fontes e testes de referência | Prova local do sucessor |
|---|---|---|
| P10 | `stl-import.js`, `obj-import.js`, `model-limits.js`, `engine.js`, `stl-{import,capacity,expanded}` e `model-import` | STL ASCII e binário, maiúsculas e expoentes, cabeçalho solid, sobras, faceta oculta, vértice não finito, recusa de 500.001, dimensão em polegadas, chapa 2440 mm. OBJ côncavo em cinco unidades, índices negativos, peso, materiais e normais ignorados como na origem. Recusa de face cruzada, repetição e índice fora da lista. |
| P11 | `model-import.js`, `cad-worker.js`, `model-identity.js`, `step-profiles.js`, `model-import` e `cad-face-selection` | OCCT 0.0.23 em mm, deflexão absoluta 0,05 mm e angular 0,25. IGES de 10 mm, STEP métrico e imperial, p01, chamfer-plate e três versões de closed-profile-hole. 59 intervalos de face, remapeamento após descarte de degenerados, sobreposição e restauração de STEP antigo apenas com tolerância, posição, dimensões e todas as coordenadas conferidas. 36 pares de fontes, inclusive comentário com referência falsa, e correspondência única ou recusada de perfis auxiliares. |
| P12 | `dxf.js`, `dxf-curves.js`, `svg-{xml,import,curves}.js`, `dxf-{import,curves}` e `vector-import` | trace, Letra-O, Logo, Cunha, Duas-regioes, dois SVG e quatro desenhos construídos com polilinha antiga, elipse em polegadas, bloco girado e spline cúbica. Vínculos por cadeia e segmento, círculo de furação, grupo, regra de preenchimento, espessura, planos, rejeição de lacuna, seleção repetida e elo ausente. A origem ignora o grupo DXF 8 na serialização. O SHA cobre também os bytes dessas camadas. |

A prova diferencial de 26 documentos conferiu 470.369 bytes de arquivos de projeto reabertos intactos,
2.066 triângulos, 30 rotações absolutas de malhas em duas poses e 20 caminhos vetoriais com 1.708 pontos.
As comparações exigem igualdade numérica dos campos, IDs e pontos e igualdade de todos os bytes de malha
f64 LE em base64. A serialização JSON da origem normaliza o zero negativo em metadados.
Uma diferença inicial de arredondamento de um arco em `trace.dxf` foi isolada no seno da biblioteca Windows.
`drawing/angles.rs` usa os coeficientes de fdlibm e a ordem das operações para preservar os valores de V8.
Aviso e licença Sun no arquivo, coeficientes também disponíveis em `libm 0.2.16` no cache Rust.
Nenhuma dependência nova. A prova não cobre todos os ângulos, em especial a redução acima de 800.000 radianos.

- SHA-256 dos 26 campos `raw` concatenados em UTF-8, na ordem do oráculo, `b8d4831a57c418599923c4948286c01dad9730c2d7108ccb97c2b473fdbdc977`.
- SHA-256 da saída padrão do oráculo, `4ef970d423e89b85c4cd83eac49641cdc83f5266ba0e8bbf7cdc4fa769095241`.
- SHA-256 das 26 assinaturas de entrada hexadecimais concatenadas, `0079d4ba99ceb5a293bb62f7ed6b9fdb4f63430b6a5f37b5d2607bcdf67c4cc7`.

## Saída do modelo incorporado

O [exportador Rust](../../../../native/project/src/imports/export.rs) escreve o STL binário original
em milímetros, antes da orientação CAM. Calcula as normais pelos vértices arredondados para 32 bits,
mantém a ordem e zera a normal de face degenerada. Recusa coordenadas não representáveis.
O ensaio nativo comparou as 15 malhas do conjunto de importação com o exportador da origem.
O [controle integrado](F4-PROJETOS.md) comparou os bytes do WASM em 66 malhas distintas.
O teste original adicional é `node --test tests/auto/importers/stl-export.test.mjs`.
O seletor de destino real segue em F8. O vínculo da leitura à revisão e a recusa de substituição
estão em [open.rs](../../../../native/project/src/document/open.rs).

## Repetição e limites

Na raiz, com os caches e PATH de [F3](F3-CLIENTE.md) e as dependências Node do lock local,
passaram oito testes Rust e 26 do legado sem salto. O ensaio de 500 mil triângulos com 3+1, simulação
e NC é do legado. O diagnóstico de erro do OCCT é esperado na leitura de CAD inválido.

```powershell
cargo test --locked --offline --manifest-path native/project/Cargo.toml --test imports -j 1 -- --nocapture
node --test --test-concurrency=1 tests/auto/importers/stl-import.test.mjs tests/auto/importers/stl-expanded.test.mjs `
  tests/auto/importers/stl-capacity.test.mjs tests/auto/importers/model-import.test.mjs tests/auto/importers/dxf-import.test.mjs `
  tests/auto/importers/dxf-curves.test.mjs tests/auto/importers/cad-face-selection.test.mjs tests/auto/core/vector-import.test.mjs
```

A abertura de desenhos em documentos chama `drawing_paths` e `validate_drawing_selection`.
A importação bruta em Rust foi exercitada pela API, sem gestos ou seletor do sistema.
O adaptador deve ligar a resposta à solicitação vigente, descartar cancelamentos ou revisões antigas,
confirmar unidade e espessura e fornecer chave e data locais. O STEP e o IGES exigem a malha do OCCT.
SVG exige a árvore inerte validada pelo SAX original, inclusive recusa de conteúdo ativo em grupos ocultos.
A árvore de teste provém de `parseSvgGeometry`. O adaptador, o encerramento de worker, a reimportação entre
sistemas físicos e os alertas de importação nos dez idiomas ainda precisam de qualificação em F8, F9 e F11.
Sem rótulos de interface novos neste módulo. A reconstrução analítica de perfis e operações, ilhas de Entalhe em V,
edição de imagens e geração de percursos e NC da candidata não foram qualificadas aqui. A validação de grupos
vetoriais já persistidos inclui bitmap. Não há conversão de pixels nesta prova. As rotas P16 e P25–26
continuam dependentes das qualificações de operação. Nenhum vínculo recarregado autoriza usinagem ou acesso ao arquivo.
