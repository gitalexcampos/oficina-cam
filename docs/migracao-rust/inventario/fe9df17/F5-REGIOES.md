# F5 · Operações 2D curtas e regiões de usinagem · 02/01/2027

Etapas B e C do [plano](F5-PLANO.md). Porte direto, sem mudar conta, margem, recusa ou ordem do JavaScript.
Exportação, simulação da sequência, pós e G-code continuam bloqueados até a F6.

## Etapa B · fresas especiais em linha, macho e lateral de forma

Código em `native/project/src/machining/`.

| Arquivo | Origem no JavaScript |
| --- | --- |
| `cutter.rs`, `form_profile.rs` | Raio por altura, validação e limites das fresas especiais e da fresa de forma |
| `planar/line_passes.rs` | Passes da gravação e do contorno por linhas em `2d/profile-lines.js` |
| `planar/joint.rs` | `2d/dovetail-male.js`, macho em um ou dois programas |
| `planar/form_lateral.rs` | `2d/form-lateral.js` |

O desbaste do macho é outro percurso com outra ferramenta. Ele sai no resultado e continua sem saída para máquina.

## Etapa C · área, silhueta, faces e cavidade

| Arquivo | Conteúdo |
| --- | --- |
| `region.rs` | União projetada, arestas do contorno e distância com sinal, pelo `PlanarIndex` da [ponte](F5-PONTE.md) |
| `cavity.rs` | `3d/cavity.js`: detectar, seções abertas, conferir a cadeia salva, agrupar aberturas |
| `area.rs` | `2d/area.js`, `selection-geometry.js` e `face-resolution.js` |
| `facing.rs` | `generateFace` com área. Sem área, o caminho continua em `cam::face` |
| `js_sort.rs` | `Array.prototype.sort` do V8 |

Quem usa: o faceamento, por tolerância e por malha fixa, e o desbaste e o paralelo de grade fixa. O campo `area` sai
como no JavaScript. Com malha adaptativa, desbaste e paralelo por área continuam recusados.

### Como usar nas próximas etapas

- **`area::select`** devolve `Boundary`, o contorno exato. `query` dá a distância com sinal e o ponto mais próximo.
  `clearance` dá a folga de um segmento. Serve ao perfil por silhueta e às curvas de nível e crista.
- **`area::clip`** corta linhas retas no contorno exato. O raio já inclui a folga de quem chama, como o `.004`
  do faceamento.
- **`area::build`** amostra o contorno em células. `raw: true` devolve só as células da seleção, com limite de 170 mil
  em vez de 80 mil, para `contours2d` e `adaptive2d`. Com `contourOrder: 'cavity'` a grade é recortada nas cavidades.
  `caps` fecha furos futuros e `regions` recebe os recortes CAD de `cadParallelFaces`. O chamador ainda precisa
  calcular os dois.
- **`Area::restrict`** corta as linhas nas células. **`Area::holds`** confere se a ligação fica inteira na área.
- **`cavity::closed_contour`** faz uma região a partir de um contorno fechado, por dentro ou por fora. É a base dos
  deslocamentos do perfil. **`cavity::groups`** separa as aberturas que se tocam.
- **`js_sort::sort`** deve ser usado onde o JavaScript ordena por uma diferença arredondada. Essa comparação pode não
  ser uma ordem total. Nesse caso só a mesma sequência de perguntas do V8 dá a mesma ordem.

## Prova

`tests/parity/f5/lines.mjs` e `tests/parity/f5/area.mjs`. O segundo compara também as perguntas diretas à área e à
cavidade, que o editor e as próximas etapas usam. Peças com ilhas, níveis, canais abertos, paredes inclinadas, fendas
e faces STEP, com todas as recusas encontradas nesses arquivos do JavaScript.

| Grupo | Casos | Windows | WASM |
| --- | ---: | --- | --- |
| `planar` | 215 | igual | igual |
| `lines` | 226 | igual | igual |
| `area` | 1.025 | igual | igual |
| `setup` | 486 | igual | igual |
| `surface` | 225 | igual | igual |
| `holes` | 370 | igual | não repetido |
| `pockets` | 129 | igual | não repetido |

No Windows, todos rodaram depois do código da C. Em WASM, `planar` e `lines` são da etapa B, antes dela.

A varredura aleatória da área achou duas diferenças no último dígito do ponto mais próximo, em contornos com
arestas à mesma distância. A causa era a ordenação. Com `js_sort.rs`, 15 mil pedidos aleatórios saíram iguais no
Windows.
