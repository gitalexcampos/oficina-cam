# F5 · Entradas dos cálculos P24 e P31

[Execução](EXECUCAO.md) · [Geometria anterior](F5-GEOMETRIA-DA-SELECAO.md) ·
[Verificador](../../../../tests/parity/f5-geometry-inputs.mjs) ·
[Revisões pendentes](F5-REVISAO.md#cinco-decisões-de-revisão-pendentes)

**0 de 33 operações completas.** Os componentes abaixo são executados apenas com
`geometry-review`. O editor normal mantém 24 recusas onde o JS produz caminhos e nove
recusas com diagnóstico diferente. Nenhum resultado desta bancada habilita uma operação.

| Marco local · 01/01/2027 | Revisão |
|---|---|
| Referência | `fe9df17bdc9875d3366f924650b79fb10d4da0c5` |
| Entrada limpa em `experiment/131-rust-paridade` | `a24fa3beea5ee76beb27c8740373155c83fd126d` |
| Código e verificador testados | `9882bc9eb69a6fbb5aeb10d11aa0b14783fcf9d8` |

## Parecer aplicado e limites da prova

Na sessão isolada do Claude Code para Windows, Opus 5.6 Máx sugeriu variar o alcance
lateral, separar os dois eixos e superar a inclinação de tangência no controle.
Também sugeriu comparar as formas de cada camada, com um controle inclinado, e a
compensação individual dos círculos. A consulta usou apenas fatos geométricos.
Sem envio de código ou arquivos, uso de ferramentas pelo Claude ou concessão de acesso.
O Codex implementou o porte e os testes. Um revisor Codex Ultra apontou o risco de
confundir uma aresta de origem com um intervalo após a eliminação de duplicatas.
A prova abaixo inclui um contraexemplo com duas arestas simétricas.

### 12 desbastes reabertos

[Faixas](../../../../native/project/src/machining/surface/rough_queries.rs) abre o
rascunho real. [Faces](../../../../native/project/src/machining/surface/facet_inputs.rs)
calcula determinante, gradiente, termo constante, erro de arredondamento e apoio da
ferramenta no plano. Compara os bits dos números em ordem e identifica faces e arestas
candidatas na direção transversal. Limite da prova de faixas de oito triângulos por
malha. Todos os casos reais têm seis. As entradas Rust independem das observações JS.

As pontas esféricas de raio 1 mm com e sem cone tiveram apoio idêntico no piso e nas
rampas de inclinação absoluta 1,75. O alcance lateral passou de 1 para
1,6604273458145544 mm. Trocar os alcances apenas no comparador reproduziu a seleção de
arestas da outra ferramenta. Na inclinação 16, o apoio das pontas se separou nos dois
eixos e nas duas orientações dos triângulos. Com 7° na ferramenta cônica e a inclinação
original, o apoio se conservou e as faixas mudaram.

| Eixo G54, por sentido | Arestas distintas, esfera → cônica | Intervalos JS, esfera → cônica |
|---|---|---|
| X+ e X− | 14 → 24 | 84 → 94 |
| Y+ e Y− | 18 → 24 | 99 → 105 |

Nas 222 faixas originais, inclusive com fresa plana, a soma de um termo de base, faces
com projeção transversal no apoio e arestas 3D distintas previu a contagem por faixa
dos 1.130 intervalos. Houve 924 ocorrências de faces candidatas.
**A previsão falhou no controle negativo.** Duas arestas distintas simétricas deram
cinco candidatos e quatro intervalos JS. As contagens não determinam extremos, inclinação,
altura ou cobertura. Nenhuma foi usada para aceitar segmentos ou pular a nova conferência
após arredondar. A revisão 1 continua obrigatória.

### Duas edições com entrada helicoidal

[Níveis](../../../../native/project/src/machining/surface/level_inputs.rs) conserva os
quatro planos obtidos após as edições de origem e margens. O [recorte por face](../../../../native/project/src/machining/surface/layer_shapes.rs)
porta `clipAbove`, a sequência de vértices e a área dupla de `primitive`, e a ordem
de construção de `buildIndex` de `adaptive-geometry.js`. Em cada nível, o resumo inclui
a identidade original na folha, a ordem dos ramos e os limites XY. Nenhum índice de
consulta é entregue ao editor. A verificação não calcula distância, piloto ou ligação.

| Plano de recorte em mm | Excluídas | Dois vértices por forma | Três vértices por forma | Nós / folhas |
|---|---:|---:|---:|---:|
| −1,7025 | 16 | 12 | 22 | 11 / 6 |
| −2,8735 | 16 | 12 | 22 | 11 / 6 |
| −1,702 | 16 | 12 | 22 | 11 / 6 |
| −3 | 16 | 15 | 19 | 11 / 6 |

Das 200 verificações de faces nos quatro níveis, 136 produziram recortes e todos coincidiram. No controle com uma
face horizontal extra no piso de −3 mm, deslocamentos de 0, 0,5 × 10⁻⁹ e 1 × 10⁻⁹ mm
mantiveram 34 formas ativas. A 2 × 10⁻⁹ mm foram 35. Os testes Rust conferiram
crescimento de uma face inclinada, orientação, coincidência XY, quadrilátero, ordem
estável de caixas empatadas, camada vazia e cancelamento. A revisão 2 continua pendente.

### 19 pares de círculos

[Anéis](../../../../native/project/src/machining/planar/selection_rings.rs) mantém os dois
IDs do DXF e calcula cada raio externo da primeira passagem com a fresa plana, offset,
sobremetal e largura. A comparação inclui o fechamento, a ordem dos vértices em binário
de 64 bits e a inversão da seleção. Os 38 anéis compensados totalizam 6.086 cordas.
A contagem inclui cordas que o JS não chega a consultar. Não se mediu folga entre
anéis nem se alteraram a guarda vertical ou a decisão entre vizinhos. A revisão 5 e
[B22](BACKLOG.md) permanecem abertas.

## Natureza dos três bloqueios

Em 01/01/2027, **as três propostas de integração receberam negativa da revisão
automática obrigatória**. As edições recusadas não foram aplicadas. Não há teste
integral de uma integração nova que tenha falhado. Existe uma diferença funcional
medida no editor atual em todos os 33 casos. Os resultados técnicos parciais e
as decisões ainda necessárias são distintos para cada grupo.

### Duas hélices · P31 · revisão 2

- **Recusa de integração.** A exposição de `ProjectedRegion` ampliava a API pública
  fora do escopo e referia um módulo ausente. A negativa diz respeito àquela proposta.
- **Prova técnica.** Os 136 recortes e a ordem das caixas coincidiram nos quatro níveis.
  A [grade retangular](F5-GRADE-HELICES.md) reproduziu também a seleção discreta,
  a inicialização, as máscaras, os componentes e os 1.704 pontos das isolinhas brutas.
  Os dois pedidos produzem percurso no JS e param no Rust. Não há reprovação de um
  cálculo de folga já portado. Falta comprovar a própria consulta por ponto e segmento.
- **Decisão.** A revisão precisa estabelecer um contrato admissível para consultar
  a seleção planar e a projeção adaptativa por nível. São geometrias distintas.

### Doze desbastes · P31 · revisão 1

- **Recusa de integração.** Os adaptadores de contato e certificados em `parallel.rs`
  e `parallel/grid.rs` extrapolavam os arquivos atribuídos ao agente de superfícies.
- **Prova técnica.** Coincidiram as contagens nas 222 faixas reais e os 12 pedidos
  continuam recusados no Rust. **Falhou a hipótese de que contar candidatos basta.**
  O controle simétrico deu cinco candidatos e quatro intervalos. As 14.504 medições
  em oito reaberturas usaram consultas da referência e não demonstram a escolha das
  amostras pelo editor Rust.
- **Decisão.** Identificar quem fornece contato, cobertura entre amostras e a nova
  conferência após arredondamento nas três ferramentas. A contagem não pode substituir
  nenhuma dessas condições.

### Dezenove pares de círculos · P24 · revisão 5

- **Recusa de integração.** A proposta com `segment_gap` incluía `vertical.rs` fora
  da atribuição do agente e mudava a verificação de vizinhos em `circle.rs` sem
  validação final de segurança.
- **Prova técnica.** Coincidiram as 6.086 cordas dos 38 anéis. Em nove pedidos os dois
  lados recusam, mas o Rust para antes de avaliar a vizinha. Em dez o JS aceita e
  o Rust recusa. Três desses dez ficam abaixo da margem se medida contra o círculo
  ideal nas linhas finais. A medição não demonstrou colisão.
- **Decisão.** A manutenção CAM precisa definir a representação, a etapa e a margem
  aplicáveis em B22. Qualquer integração requer avaliação do escopo e validação do
  critério antes de alterar uma recusa ou seu motivo.

Fontes das negativas em [F5-OPERACOES](F5-OPERACOES.md) e [F5-PREPARACAO](F5-PREPARACAO.md).
A numeração segue [F5-REVISAO](F5-REVISAO.md#cinco-decisões-de-revisão-pendentes).
Classificação feita a partir das provas preservadas, sem nova consulta externa ou
reexecução dos 33. Nenhuma das alterações anteriores foi reapresentada.

## Revisão do plano recebido do Claude Máx

Após Alex restaurar a sessão isolada, o pedido de implementação foi enviado uma vez
e a resposta foi recebida em 01/01/2027. A consulta incluiu os totais, dependências
e limites conhecidos. Não foram enviados arquivos nem código. O Claude propôs
começar pelas duas hélices, separar a projeção por nível da composição da operação e
vincular a validação à entrada exata do editor. Para os desbastes, propôs identificar
os intervalos e suas origens antes de montar o resultado. O Codex confrontou os
pré-requisitos dessas duas propostas com o JS de `fe9df17`.

- **Hélices.** O primeiro componente proposto seria independente se retornasse
  somente uma altura de apoio. Em [adaptive-geometry.js](../../../../src/cam/adaptive/adaptive-geometry.js#L113),
  a consulta é de distância. Em [adaptive-3d.js](../../../../src/cam/adaptive/adaptive-3d.js#L278),
  `blocked` e `safeModel` usam essa consulta para decidir folga. A seleção inicial
  por faces também depende de `cellClearance` ou do campo planar em
  [area.js](../../../../src/cam/2d/area.js#L90). Sem esses contratos, não há entradas
  qualificadas para o piloto ou para compor a operação. A revisão 2 precede essa integração.
- **Desbastes.** A referência não entrega uma partição contígua com um dono único.
  [surface-resolution.js](../../../../src/cam/3d/surface-resolution.js#L201) forma
  certificados de planos e arestas. Para uma aresta usa `surfaceSweep`, deslocamento,
  inclinação e intercepto antes de deduplicar. O índice admite sobreposição e termos
  sem limite finito. Impor uma partição alteraria o contrato. Reproduzir os certificados
  à parte duplicaria a proteção sujeita à revisão 1.
- **Círculos.** O parecer separou a recusa antecipada do critério geométrico de
  vizinhança. A decisão continua com a revisão 5. Para a margem das linhas finais
  contra o círculo ideal valem os três casos medidos em [B22](BACKLOG.md). Não se
  extrapolou o número de casos afetados a partir da estimativa do parecer.

Não foi identificada uma implementação independente capaz de fechar qualquer grupo.
Sem código solicitado ao Claude, novos pedidos de acesso, repetição de negativas ou
alteração das recusas. Os critérios a seguir permanecem obrigatórios. Depois da
integração autorizada, conferir também a preservação do estado ao salvar e reabrir
os casos aprovados. A ausência de violação no leitor público não constitui aprovação.

## Plano de implementação e revisão

Sequência proposta pelo Codex em 01/01/2027. As etapas de bancada acima estão
implementadas. O próximo compromisso de paridade é uma operação completa no editor
normal. O código de teste nunca fornece um veredito ao aplicativo.

1. **Começar pelas duas edições P31.** A geometria de cada nível já está delimitada
   e há quatro comparações exatas. A revisão 2 precisa decidir se existe um contrato
   autorizado de consulta por ponto e por segmento para a geometria adaptativa de cada
   nível, com isolamento entre níveis, cancelamento e orçamento de trabalho. O código
   disponível em `cam-core/src/geometry.rs` é privado, distinto de `ProjectedRegion`.
   Não foi solicitada exposição de nenhum dos dois. Os símbolos da interface WASM
   não fornecem um contrato seguro para o cliente nativo. Sem esse contrato, parar
   antes do cálculo da folga. Depois de uma revisão favorável, o porte do ramo
   convencional precisa preservar a seleção, a ordem do piloto, os contornos e as
   ligações. Exigir por nível a mesma sequência de consultas e respostas, inclusive
   no piso, e nas duas edições os oito caminhos com 2.412 pontos, alturas, avanços,
   extremos de rampa, origem, limites e invalidação da prévia.
2. **Desbaste P31.** A revisão 1 precisa identificar um contrato permitido capaz de
   determinar altura e testemunha, fornecer a cobertura por faixa e conferir a varredura
   das três ferramentas, inclusive depois de arredondar. `SweepReader` sozinho não o
   satisfaz. Só após essa decisão cabe ligar as consultas do próprio Rust ao refinamento,
   recorte e ordenação de `generateToleranceSurface`. Comparar em ordem as 5.582 consultas
   de contato, os 1.130 intervalos completos e 21.108 varreduras, além dos 888 caminhos
   e 7.026 pontos. Incluir o controle de arestas simétricas que invalida a aproximação
   por contagem.
3. **Perfis P24.** A revisão 5 deve estabelecer o critério autorizado de segurança para
   as duas representações geométricas em [B22](BACKLOG.md). Decidir formalmente como
   tratar os três aceites em que os segmentos finais ficam aquém da margem contra a
   vizinha ideal. A seleção e os anéis não bastam para justificar nem uma recusa por
   invasão nem a sua remoção. Se a revisão permitir a integração, comparar o diagnóstico
   exato e o primeiro segmento das nove recusas, e a geometria, direção, rampas, guias e
   metadados dos dez aceites, com 72 caminhos e 12.152 pontos. A autorização de descida
   vertical e os bloqueios não podem depender de dados do arquivo ou do worker.

Para cada grupo comparar entradas intactas, resultados completos e mensagens na
referência, no Windows e no WASM. Verificar cancelamento, resposta tardia, recálculo
e impedimento de salvar após falha na interface. Usar os controles válidos e inválidos
já preservados. Divergência de segurança mantém a recusa e a pendência. As revisões
3 e 4, B20 e demais lacunas do [inventário F5](F5-OPERACOES.md) são independentes
dos 33 casos e continuam obrigatórias.

## Reprodução

Mesmas ferramentas e variáveis de [F5-EDITOR](F5-EDITOR.md#reprodução). Sem dependência
nova. Para usar os binários locais preservados, começar na linha do verificador Node.
As saídas 01 e 04 têm funções diferentes. A primeira contém o cálculo normal, a segunda
a bancada. O executável anterior da seleção e o módulo anterior ao wasm-bindgen foram
preservados em `artifacts/131/selection-geometry-03`, com sufixo `-before`. O programa
normal e o painel do [lote anterior](F5-FUROS-STEP.md) foram reutilizados.

```powershell
$project=$project -replace 'timing,oficina-parity/region-playback','timing,oficina-parity/region-playback,geometry-review'
cargo test @project --lib -- rough_queries selection_rings
cargo build @project --example selection_geometry
cargo build @project --target wasm32-unknown-unknown --example selection_geometry_web
$ex='native/ui/target/wasm32-unknown-unknown/debug/examples'
& $bind "$ex/selection_geometry_web.wasm" --target web --out-dir artifacts/131/selection-geometry-04
node tests/parity/f5-geometry-inputs.mjs
$env:OFICINA_REGION_FIELDS=Join-Path $PWD 'artifacts/131/selection-geometry-01'
$env:OFICINA_F5_PANEL=Join-Path $PWD 'artifacts/131/step-assembly-ui-03'
cargo test @ui --test operation_editor -- centers::review_blocked --test-threads=1
node tests/parity/f5/panels.mjs blocked
```

Nove testes unitários dirigidos passaram. O comparador passou no Windows e no WASM
em Node, inclusive nos 33 bloqueios do editor sem a opção de prova. O teste do painel
egui nativo passou. No Edge com WASM, 35 cenários nos dez idiomas, 44 cliques, dez
edições, 39 recusas e três resultados de controle. Nenhuma execução instalada, tablet,
simulação, NC ou máquina. B20 e as revisões 3 e 4 continuam bloqueados.

| Evidência | SHA-256 |
|---|---|
| Anéis externos | `a4f4416170323538fa9365059789a338b583d072809f66016d343494a45ef435` |
| Desbastes | `8d074707524dfbd833b325c31133376bbb8151546c3fb1e21e6f401c9106877e` |
| Controles de desbaste | `6bc83a0a256129b68e3e46239ef52c95baaa7f23daa271bddc976dc919b0b03a` |
| Recortes e ordem por nível | `6d36a6fd1532b44ff8112542bfc5dddb1727397fc954b244f87131fd8444ef9a` |
| Painel blocked no Edge | `d4be9547ae7fe0aad25db6990b47aa823e06bb34a875f6ab34f18e49e85eb0f8` |
| selection_geometry.exe | `b218f7ee61af1918b7aa90cd1ab05210841324b7c4309c297e31092ae22f6b5e` |
| selection-geometry-04/selection_geometry_web.js | `fc05b79fbe531dbfaf6b45ac7d2ad629da4c3efe1e7347b6d7ae2d0a2149379e` |
| selection-geometry-04/selection_geometry_web_bg.wasm | `a85805bdca0660002c47a0666aeb91c4ca3823c54070ec0ae83882325f8090af` |
