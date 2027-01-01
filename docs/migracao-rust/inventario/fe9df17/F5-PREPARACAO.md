# F5 · Preparação de furos, alojamentos, roscas e machos

[Execução](EXECUCAO.md) · [Fases](FASES.md) · [Terceiro lote](F5-PAINEIS.md) ·
[Dados de preparação](F5-PREPARACAO-DADOS.json) · [Dados de passo](F5-PASSO-DADOS.json)

**F5 permanece aberta.** Quarto lote local em 01/01/2027, branch `experiment/131-rust-paridade`.
Foram testados apenas os grupos afetados. Os 3.183 casos do terceiro lote continuam documentados
na revisão de origem. As novas contagens abaixo não constituem uma execução integral da F5.

| Marco | Revisão |
|---|---|
| JavaScript congelado | `fe9df17bdc9875d3366f924650b79fb10d4da0c5` |
| F4 já validada | `38a4f65878c13841f2737078ef2873fe2d8e01f4` |
| Entrada limpa | `0a7a50a7085058d9a0f9c0350df77b557993c839` |
| Cálculos e editor de preparação | `9cf9ae710687e1eba2985d91baa9b5f8c4bd7977` |
| Painel de passo e perfil da fresa | `462cfafb8311160ce9ab77117167deeafa79b96e` |

## P21, P27–29 e FRT-16 · cálculo isolado

A referência de cada entrada é `generate()` em `src/cam/engine.js`. O processo Windows e o módulo
WASM recebem a requisição sem a resposta. A comparação confere cada chave, número, ponto,
ordem e mensagem da resposta em JSON. Nenhum limite de cálculo ou tolerância foi alterado.

| Grupo novo | Casos por alvo | Cálculos aceitos | Pontos | Recusas | Descartes tardios |
|---|---:|---:|---:|---:|---:|
| [Preparação](../../../../tests/parity/f5/preparation.mjs) | 166 | 62 | 28.381 | 101 | 3 |
| [Compatibilidade](../../../../tests/parity/f5/compatibility.mjs) | 183 | 66 | 30.082 | 115 | 2 |
| Total | 349 | 128 | 58.463 | 216 | 5 |

As 128 entradas com percurso também foram interrompidas no WASM por sondagem. Os cinco casos
de resposta tardia testam uma geração expirada e a vigente. A regressão do grupo
[holes](../../../../tests/parity/f5/holes.mjs) passou nos 370 casos por alvo, com 205 recusas
e o mesmo hash de [F5-DADOS](F5-DADOS.json). O verificador executa cada grupo em um processo
próprio para manter os identificadores dos descartes por família.

- **P27** · 33 cálculos de furação. Centro com piloto cilíndrico e cone, alargamento,
  escareamento, broca helicoidal, etapas, quebra de cavaco e pausa. Centros manuais e DXF,
  limites do pré-furo e arredondamento G54 nos dois sentidos.
- **P28** · 12 mandrilamentos e 17 alojamentos. Centros manuais, DXF e entradas STEP resolvidas,
  diâmetros desiguais, órbitas de entrada, correção, hélices, camadas e cone.
- **P29** · 20 cálculos de macho e 46 de fresa de rosca. Os dez identificadores de pós são
  `mach3`, `grbl`, `linuxcnc`, `mach4`, `fluidnc`, `ddcs31`, `ddcs41`, `ddcsexpert`, `estlcam`
  e `masso`. Conferidos perfil de máquina, sincronismo, reversão, sobrecurso, limites, mão,
  entradas, dentes, ressalto, pré-furo e passadas. O identificador só compõe o contexto da
  operação. Nenhum pós foi executado para emitir um programa.
- Em 12 casos de máquina inválida da primeira comparação, o Rust já recusava a entrada,
  mas divergia na mensagem. [tap.rs](../../../../native/project/src/machining/holes/tap.rs)
  passou a informar o primeiro problema na ordem da referência. A validação de
  `document::machine` continua obrigatória. Casos com mais de uma falha integram a prova.

## P27–29 · editor de uma operação resolvida

[Editor](../../../../native/project/src/machining/editor/variants.rs) e
[controles egui](../../../../native/ui/src/operation_editor/variants.rs). O painel mantém a
identidade da ferramenta. Com a mesma broca helicoidal, troca o ciclo e conserva os valores
inativos para a volta. Para brocas avulsas, edita ponta, ângulo e piloto. O piloto fica inativo
com diâmetro zero. Para mandrilamento oferece hélice, camadas e direção. Com fresa reta permite
rebaixo cilíndrico e faceamento localizado. O escareamento cônico usa a ferramenta já resolvida.

O teste [standards](../../../../native/project/tests/editor/standards.rs) confere 65 medidas
de rosca ISO, fina, UNC e UNF e 21 combinações de parafuso e alojamento com as tabelas JS.
Preserva a expressão de diâmetro em polegadas usada na validação e a conversão fracionária
usada para preencher a tela. O operador precisa reconfirmar a preparação após mudanças.
No macho avulso, mudar o tipo limpa rotação, avanço, pré-furo e entrada. Alterar o passo exige
medir de novo pré-furo e entrada. O avanço sincronizado é calculado com o passo e a rotação.

O controle [TPI](../../../../native/ui/src/operation_editor/pitch.rs) acompanha o passo da
rosca, do macho e os dois extremos da faixa de passo da fresa. Usa `25.4 / TPI` como na
referência. A exibição após sair do campo conserva 12 algarismos significativos e nunca
substitui o passo no cálculo. Em 31,75 TPI o resultado é `0.7999999999999999` mm, recusado
na validação de seis casas do macho. Em `33.76106206452882` TPI, `0.752346` mm é aceito.
Os quatro ensaios de TPI zero limpam a medida e bloqueiam o cálculo até correção. A prova
nativa distingue o texto digitado antes de Tab e o valor formatado após Tab. Os campos de
ângulo, dentes e faixa de passo só são editados na fresa de rosca sem vínculo à biblioteca.

| Painel | Cenários | Cliques | Edições | Leituras | Recusas | Saídas |
|---|---:|---:|---:|---:|---:|---:|
| [Variantes](../../../../tests/parity/f5/choices-panel.mjs) | 32 | 323 | 37 | 303 | 15 | 105 |
| Centros e ciclos afetados, comparados com o lote anterior | 30 | 275 | 93 | 299 | 49 | 96 |
| [Passo e perfil](../../../../tests/parity/f5/pitch-panel.mjs) | 13 | 108 | 53 | 292 | 12 | 41 |
| [Passo com os 18 casos anteriores de rosca e macho](../../../../tests/parity/f5/threads-panel.mjs) | 31 | 309 | 100 | 569 | 35 | 101 |

A última linha inclui a linha imediatamente anterior. Somente 45 cenários são novos.
O Windows usou `egui_kittest`. O Edge 159.0.4402.78 usou teclado e ponteiro no canvas
`BrowserOperation`, 1180 × 820, conexões externas bloqueadas. A plataforma web reutilizou
o cálculo verificado no quarto lote. Todos os dez idiomas passaram no lote e 107 textos foram
comparados com `translateText`. Essa prova de componente não qualifica o cliente instalado,
a troca de ferramentas de uma biblioteca real, a cena de seleção ou o tablet físico.

## P24 · divergências e aprovações pendentes

[Perfis circulares](../../../../tests/parity/f5/profile-extra.mjs) usa pares de círculos DXF de
geometria conhecida. Em 22 comparações diretas, Windows e WASM concordaram entre si.
Só três controles coincidiram com a origem. Os outros 19 devolveram `unsupported planar context`.
Nenhum desses 22 integra os totais de furos e roscas.

- Dez entradas geram percursos no JS, com 72 trajetórias e 12.152 pontos. Por exemplo, dois
  círculos de raio 4 mm com centros a 10,0054 mm e direção de 17°, fresa reta de 2 mm e
  rampa em passagens múltiplas geram oito trajetórias com 1.272 pontos.
- Em nove entradas o JS recusa a invasão de outro contorno. A recusa genérica do Rust perde
  esse diagnóstico. A prova identifica cada entrada por nome e hash. A diferença inclui o
  limite de separação e o efeito da orientação sobre as cordas amostradas.
- A revisão automática negou a exposição de `segment_gap` em
  `native/project/src/machining/planar/vertical.rs` junto à verificação de vizinhos da rampa
  em `native/project/src/machining/planar/circle.rs`. Citou a restrição de arquivos da tarefa
  do agente, que excluía `vertical.rs`, e o risco de mudar critérios de segurança de trajetórias
  sem validação final. Os dois arquivos estão intactos. Não houve nova tentativa. Revisar
  explicitamente esse escopo e a validação de distância segmento a segmento antes de retomar P24.
  Preservar a recusa até essa revisão.

As [14 divergências anteriores](F5-PAINEIS.md) continuam pendentes, sem nova execução.
Permanecem as quatro negativas anteriores, sem reapresentação das mudanças.

1. Para as 12 reaberturas de `rough`, revisar acesso aos contatos e certificados do paralelo
   em `cam-core/src/parallel.rs` e `cam-core/src/parallel/grid.rs`.
2. Para as duas entradas helicoidais de `adaptive3d` e regiões compostas, revisar a exposição
   de `ProjectedRegion`, escopo e módulo ausente em `cam-core/src/planar.rs`,
   `cam-core/src/planar/intersections.rs`, `cam-core/src/lib.rs` e `native/src/lib.rs`.
3. Para o entalhe em V, revisar o escopo de compartilhamento em `cam-core/src/vcarve.rs`
   e a preservação do comportamento atual.
4. Para a interrupção durante o cálculo web protegido de furação com fresa plana e perfil
   vertical, revisar o vínculo com sessão e ferramenta. `PlungeChoices` continua local.
   Parâmetros serializados não concedem autorização.

[B20](BACKLOG.md) permanece bloqueado por seis pontos não finitos da referência.
Não houve alteração do legado, do núcleo ou da política. Os centros STEP resolvidos desta prova
não validam a seleção interativa de cadeias e eixos. A montagem ainda carece do resolvedor de
furação para seleções mistas em `machining/assembly/targets.rs`. A troca real de ferramenta
envolve a identidade e as escolhas da sessão em `program/tools.rs`. Para os próximos blocos,
não inferir essas escolhas pelos parâmetros da operação. Continuam os limites de regiões,
perfis, superfícies e rotativo em [F5-OPERACOES](F5-OPERACOES.md).
O próximo passo em F5 é revisar a frente aplicável acima e comparar os casos antes recusados,
incluindo os resultados que devem continuar recusados. F6 não foi iniciada.

## Reprodução e isolamento

Ambiente de [F5-EDITOR](F5-EDITOR.md#reprodução) com Node 24.21.0, Cargo 1.101.0,
wasm-bindgen 0.2.131 e Edge local. Cada verificador exige as fontes da revisão indicada e
os dados de prova preservados. Os JSON foram gerados por criação exclusiva com `--record`.
Para conferir sem gravar, usar o primeiro comando Node na árvore de código de preparação
com o JSON correspondente disponível e o segundo na árvore de código de passo ou neste
fechamento documental. Não substituir os arquivos dos lotes anteriores.

```powershell
$env:NODE_PATH=Join-Path $PWD 'artifacts/test-tools/node_modules'
$env:CAM_BROWSER='C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe'
node tests/parity/f5-variants-check.mjs
node tests/parity/f5-pitch-check.mjs
```

O verificador de preparação confere o executável arquivado do terceiro lote, os módulos e
as ligações. Os artefatos web da preparação ficam em `artifacts/131/f5-worker-04` e o executável
em `native/ui/target/debug/examples/machining.exe`. Para o passo, foi recompilado somente
o painel web em `artifacts/131/f5-pitch`, preservando os dois cálculos e o painel anterior.
O destino Cargo foi reutilizado. Não houve remoção de dados, evidências ou caches.
O espaço livre em C oscilou entre cerca de 0,41 e 0,49 GiB durante as provas finais.

Testes dirigidos no Rust com as variáveis do roteiro de compilação citado acima.
Na preparação, os três roteiros de `centers` cobrem os 62 cenários. No complemento,
o filtro `centers::thread_pitch_and_tool` cobre apenas os 31 cenários pertinentes.

```powershell
cargo test @project --test editor -- standards:: --test-threads=1
cargo test @ui --test operation_editor -- centers:: --test-threads=1
cargo test @ui --lib -- operation_editor:: --test-threads=1
cargo test @ui --test operation_editor -- centers::thread_pitch_and_tool --test-threads=1
```

No JS, passaram 65 testes com `node --test --test-concurrency=2`, nos arquivos de
`tests/auto` com sufixo `.test.mjs` a seguir.

- `2d/drilling`, `2d/drilling-cycles`, `2d/hole-milling`, `2d/screw-seat`, `2d/screw-standards`, `2d/tapping`
- `machines/tapping-machine`, `tools/drill-profile`, `tools/tap-tool`, `tools/thread-mill`

Passaram também `rustfmt --check` nos módulos tocados, `node --check` nos scripts novos ou
modificados e `git diff --check`. Permanecem os avisos de `std::f64::INFINITY` do núcleo.
Nenhum envio a máquina, publicação, alteração de main ou atualização pública da #131.
