# F5 · Montagem, 3+1, centros, ciclos e interrupção web

[Execução](EXECUCAO.md) · [Fases](FASES.md) · [Editor](F5-EDITOR.md) · [Cálculos](F5-OPERACOES.md) · [Provas](F5-PAINEIS-DADOS.json)

**F5 continua aberta.** Terceiro lote local em 01/01/2027 na branch `experiment/131-rust-paridade`.
A entrega afetada por [B20](BACKLOG.md) continua bloqueada. F6 não foi iniciada.

| Marco | Revisão |
|---|---|
| JavaScript congelado | `fe9df17bdc9875d3366f924650b79fb10d4da0c5` |
| F4 já validada | `38a4f65878c13841f2737078ef2873fe2d8e01f4` |
| Entrada limpa, após conferir o segundo lote | `7c9dda5233720e84eb91c582896ca1dc58420df8` |
| Rust, transporte, painéis e verificador | `b252ea15c42f5978caae3ae1432f1da6fa07a70d` |
| Roteiro complementar de montagem no Edge | `8c4e7a9afa6ee78b3b4bf04fac411f1f7588e2e0` |

## Cálculo e geometria

[Verificador](../../../../tests/parity/f5-placement-check.mjs). São 3.183 comparações por alvo,
incluindo 854 recusas. Repetiram-se os 2.985 casos anteriores com os mesmos hashes por grupo.
As 198 entradas novas usam a mesma comparação de números, ordem, campos e erros em JSON.
Uma marcação de revisão é parte do estado devolvido e não conta como erro de execução.

| Escopo | Casos | Recusas | Comportamento comparado com o JavaScript |
|---|---:|---:|---|
| P17, P30 · [assembly-actions](../../../../tests/parity/f5/assembly-actions.mjs) | 76 | 22 | Duplicar, redimensionar, adicionar modelo já importado, bloco fixo, margens, mudança de origem e recusa com dependências. |
| P16, P25, P30, V-IMP · [step-remap](../../../../tests/parity/f5/step-remap.mjs) | 62 | 5 | Linhas e arcos STEP de uma instância identificada, geometria atual, transformações, remoção e dados alterados. |
| P25, P30 · [assembly-cad](../../../../tests/parity/f5/assembly-cad.mjs) | 50 | 0 | Contornos CAD explícitos, círculos e arcos, perfis mistos, ambiguidades, substituição e perdas parciais. |
| P27–30 · [assembly-drill](../../../../tests/parity/f5/assembly-drill.mjs) | 10 | 0 | Duas instâncias, duas posições de furo e cinco famílias. A mudança da montagem descarta os centros e o resultado, mesmo ao mover só a outra instância. |

O adaptador [targets](../../../../native/project/src/machining/assembly/targets.rs) lê as entidades
Part 21 necessárias para contornos horizontais reconhecidos. Confere orientação, instância,
transformação dos vértices, extremidades e, quando presentes, raio, centro, varredura e amostragem.
O teste `step_transform_checks_count_and_every_vertex` cobre perda de triângulo e alteração do último
vértice. A prova usa `chamfer-plate.step` e `chamfer-rounded-pocket.step` com as opções originais
de importação. A referência é `assembly-cam.js` com `assembly-chamfer.js` e `assembly-cad.js`.
Apenas o chanfro explícito pode conservar correspondências comprováveis nos casos ensaiados.
A perda parcial marca a operação para revisão. Contornos derivados de áreas projetadas, combinações
com seleções adicionais de faces, cavidades ou furos STEP e o percurso geral do chanfro em montagem
continuam pendentes.

## Entrada pelo editor

O componente [egui](../../../../native/ui/src/placement.rs) recebe o estado inicial resolvido.
A operação, o rascunho e a geometria são confrontados com a referência após os comandos.
Os mesmos roteiros passaram com eventos nativos de teclado e ponteiro no
[egui_kittest](../../../../native/ui/tests/operation_editor.rs) do Windows e no
[canvas](../../../../native/ui/examples/operation_web.rs) do Edge 159.0.4402.78.
Foram 136 cenários nos dez idiomas por alvo. As colunas abaixo contam as ações dos roteiros,
sem somar às 3.183 comparações. As interrupções foram exercitadas à parte.

| Roteiro | Cenários | Cliques | Edições | Leituras | Recusas | Saídas |
|---|---:|---:|---:|---:|---:|---:|
| [Montagem](../../../../tests/parity/f5/assembly-panel.mjs) | 26 | 69 | 65 | 887 | 21 | 102 |
| [3+1](../../../../tests/parity/f5/rotary-panel.mjs) | 80 | 314 | 214 | 382 | 92 | 184 |
| [Centros](../../../../tests/parity/f5/centers-panel.mjs) | 11 | 107 | 22 | 118 | 25 | 24 |
| [Ciclos](../../../../tests/parity/f5/cycles-panel.mjs) | 19 | 168 | 71 | 181 | 24 | 72 |

- **Montagem.** Selecionar, renomear, mover, alinhar, girar, repetir em grade e remover instâncias.
  Inclui adição de peças locais já lidas. A troca de margens e bloco fixo foi provada em um STL
  sem operações, vínculos, fixações ou zero geométrico. O encaixe automático exige o teste completo
  de triângulos projetados de `assembly-packing.js` e `assembly-clearance.js`.
- **P33.** Eixos A/X e B/Y, dimensões, forma, inversão, posicionamento e avisos de raio e castanhas.
  A prévia de lote exige seleção resolvida de furação com broca e ausência de sólidos de fixação.
  Alterar pose ou bloco exige reabrir com a seleção atual. Repetir após uma prévia individual válida
  devolve parâmetros das cópias. A bancada não insere, recalcula ou encadeia essas cópias no programa.
- **P27–29.** Centro XY em G54 na peça XYZ, coordenadas armazenadas no modelo, remoção, duplicatas,
  edição das cinco famílias e seleção do mesmo diâmetro nos DXF reconhecidos. A lista e os campos
  usam a origem de cálculo. Os testes incluem mudança de piloto, reconfirmação, erros corrigidos,
  avanço sincronizado do macho e perda de prévia. A seleção por diâmetro usa os perfis do desenho
  atual. Não cobre SVG, lista de furos STEP, montagem ou 3+1. Os campos numéricos partem do ciclo
  e da ferramenta já resolvidos neste lote. O [lote do seletor](F5-FERRAMENTAS.md)
  cobre a escolha na operação e detalha as combinações que ainda dependem do programa.
- **Idiomas.** O teste Rust de catálogo confere 55 chaves contra `translateText` nos dez idiomas.
  No Edge, as 17 famílias do painel anterior e os 30 perfis verticais conservaram os resultados,
  incluindo as três recusas, 27 atualizações e recuperação após alterar a margem.
  A prova do componente não cobre instalação nativa, tablet físico, todas as entradas do aplicativo,
  arrasto 3D, abertura pelo seletor de arquivos ou persistência integral.

O [roteiro STEP complementar](../../../../tests/parity/f5-step-controls.mjs) usou os artefatos
identificados no JSON. Passaram 19 cenários em português no Edge, com o estado inicial e
38 alterações individuais de posição, seleção ou giro. Nove rascunhos terminaram em revisão.
O teste compara a resposta inteira após cada evento, inclusive triângulos e resultado anterior.
A primeira versão do ensaio clonava o objeto de malha no oráculo ao deslocar a instância.
Isso simulava a troca de fonte em `sameSource`. O roteiro preserva a identidade como o editor JS.
Ambos os lados usam a serialização JSON da bancada, incluindo zero com sinal. Sem tolerância nova.
O hash do oráculo está no próprio roteiro.

## P21, FRT-16 e cancelamento

[Despacho](../../../../native/ui/examples/operation_web/dispatch.rs) · [transporte](../../../../native/ui/examples/operation_worker.js) · [ensaio](../../../../tests/parity/f5/panels.mjs).

Um cálculo comum do painel web recebe um worker próprio. A sessão mantém a seleção, o trabalho e
o sinal de cancelamento. Ao cancelar, alterar os dados ou fechar, o host remove os ouvintes,
descarta o canal da resposta e termina o worker. Um resultado anterior não pode atender o próximo
pedido. A prévia de furação indexada tem canal próprio, restrito à broca comum em uma ou mais poses.

A bancada do Edge introduz uma espera apenas no transporte de teste na 80ª consulta ao sinal.
Isso torna observável a interrupção durante o cálculo. Em faceamento, houve cancelamento explícito
e edição do passo. Em 3+1, houve cancelamento durante um lote de 20 posições em cada eixo.
As quatro interrupções não deixaram prévia utilizável. As novas tentativas foram comparadas com
o JS. A prova separada de interrupção no worker das 18 famílias e as 217 verificações de limites
continuam passando. A prova gráfica não estende esses quatro casos a todas as variantes.

**Limite de autorização.** A revisão automática negou uma proposta envolvendo
`native/project/src/machining.rs`, `machining/{editor,holes,planar}.rs` e `drafts/plunge.rs`.
O caminho proposto para o worker WASM reconheceria furação plana ou descida vertical por parâmetros
serializados e poderia contornar `PlungeChoices` e a autorização da sessão. A proposta não foi
aplicada nem repetida. A integração efetiva aceita somente trabalhos comuns em `OrdinaryJob`.
Os trabalhos com escolha protegida conservam a validação existente e executam localmente,
de modo síncrono durante o cálculo. Isso impede interrompê-los pelo painel web em plena execução.
A entrada pública não recebe uma credencial. O teste de perfis exige zero consultas ao worker
externo para a escolha protegida. Não se alteraram os validadores de mergulho, furação ou perfil.

## Pendências que impedem o fechamento

As 14 diferenças do [segundo lote](F5-EDITOR.md) são conferidas uma a uma, fora do total,
com 9.438 pontos finitos da referência e `UNSUPPORTED_OPERATION` nos dois alvos.
Os hashes foram preservados. As três negativas anteriores, com arquivos e motivos em
[F5-OPERACOES](F5-OPERACOES.md#conferência-e-continuidade), permanecem intactas.

1. **Paralelo.** As 12 reaberturas de `rough` pedem resolução adaptativa. Em `src/cam/engine.js`
   e `src/cam/3d/surface-resolution.js` a geração usa contatos e certificados por faixa.
   `SweepReader::violation` só expõe uma violação. Revisar o escopo de leitura dos dados em
   `cam-core/src/parallel.rs` e `cam-core/src/parallel/grid.rs` antes de portar a continuação.
2. **Projeção.** As duas mudanças em `adaptive3d` passam para entrada helicoidal. O JS de
   `adaptive-3d.js` consulta a geometria por nível e a folga de segmentos sobre a projeção dos
   triângulos recortados em `adaptive-geometry.js`. A API geral continua bloqueada. Revisar o
   escopo de `ProjectedRegion`, dependências e módulo completo em `cam-core/src/planar.rs`,
   `cam-core/src/planar/intersections.rs`, `cam-core/src/lib.rs` e `native/src/lib.rs`.
   A mesma limitação impede tratar como gerais os testes de cavidades, frestas, ilhas, perfis
   e áreas compostas. O encaixe não pode ser validado só por caixas envolventes.
3. **Entalhe em V.** Revisar compartilhamento em `cam-core/src/vcarve.rs` sem modificar o
   comportamento existente. Os testes do algoritmo vetorial alternativo não qualificam esse núcleo.
4. **Trabalhos protegidos.** Para interrupção assíncrona nesses dois modos, revisar o desenho
   de um vínculo do cálculo à sessão e à ferramenta que preserve a validação de `PlungeChoices`.
   Não habilitar autorização por parâmetros, arquivo, mensagem do worker ou credencial reusável.
5. **B20.** Os seis pontos não finitos da referência no recorte cilíndrico submicrométrico
   continuam bloqueados. O legado não foi alterado. A saída afetada exige revisão própria.

Após a revisão de escopo aplicável, o próximo teste da F5 é comparar integralmente os 12 casos de
reabertura ou os dois helicoidais e repetir a invalidação do editor. Permanecem os demais
limites por família de [F5-OPERACOES](F5-OPERACOES.md), incluindo os modos não cobertos de
perfis, entradas, cavidades, superfícies e rotativo contínuo. Nenhum resultado autoriza sequência,
simulação, pós, NC ou uso em máquina. A atualização pública da #131 segue sem autorização.

## Reprodução

Na raiz, com as dependências locais e o diretório de evidências intacto, usar Node 24.21.0,
Cargo 1.101.0, wasm-bindgen 0.2.131 e o mesmo Edge. Os dois comandos abaixo são de leitura.
O verificador anterior só se aplica à árvore e aos artefatos do segundo lote.

```powershell
$env:NODE_PATH=Join-Path $PWD 'artifacts/test-tools/node_modules'
$env:CAM_BROWSER='C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe'
node tests/parity/f5-placement-check.mjs
node tests/parity/f5-step-controls.mjs
```

O [JSON](F5-PAINEIS-DADOS.json) foi gerado uma vez com `--record` e criação exclusiva.
Guarda os hashes do executável, dois módulos WASM, suas ligações JS e o transporte do worker.
O verificador confere também os arquivos preservados de `artifacts/131/f5-worker-01` e
`f5-worker-02`, incluindo o executável 02 arquivado antes de reaproveitar o destino Cargo.
As ligações e módulos desta execução ficam em `artifacts/131/f5-worker-03` e o binário Windows
em `native/ui/target/debug/examples/machining.exe`. Preservar os hashes antes de reutilizá-los.
Não houve limpeza de dados ou caches. Restavam cerca de 0,49 GiB em C. Nenhuma dependência nova.

Para compilar em destino autorizado com espaço, seguir as opções de
[F5-EDITOR](F5-EDITOR.md#reprodução) com uma pasta de saída nova. Os testes Rust foram 35,
com 9 de cliente, 5 de editor, 3 de cálculo, 3 internos de `machining`, 14 do painel incluindo
auxiliares e o teste abaixo, usando a variável `$ui` do mesmo roteiro.

```powershell
cargo test @ui --lib -- grid_and_hole_controls_use_the_shared_catalog
```

Passaram 103 testes do JS com `node --test --test-concurrency=2` nos dez arquivos indicados
no segundo lote e nestes dez módulos adicionais de `tests/auto`, com sufixo `.test.mjs`.

- `2d/chamfer-assembly-layout`, `2d/chamfer-picking`, `2d/drilling`, `2d/drilling-cycles`
- `2d/hole-milling`, `2d/screw-seat`, `2d/tapping`, `geometry/origin-holes`
- `assembly/assembly-packing`, `rotary/rotary-geometry`

`rustfmt --check`, análise de sintaxe dos scripts e `git diff --check` complementam a prova.
Continuam os avisos preexistentes de `std::f64::INFINITY` no núcleo. A branch, os artefatos
e os commits são locais. Não houve publicação, edição da issue, mudança de main ou PR.
