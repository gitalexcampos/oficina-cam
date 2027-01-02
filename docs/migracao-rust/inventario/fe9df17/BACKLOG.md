# Backlog independente do porte

[Início](README.md) · [Critérios](REGISTRO.md)

Aplicar a regra literal do guia. O backlog a seguir documenta achados e hipóteses. Não há autorização para corrigir, alterar produto ou publicar ocorrências adicionais. Gravidades são propostas para triagem. Um risco crítico identificado impede a entrega afetada até revisão. Não omitir, liberar ou desviar o trabalho independente.

| ID | Gravidade inicial e evidência | Reprodução a qualificar e tratamento |
|---|---|---|
| B01 | Alta · Efeito de carga e rampa do MCP. [mcp-schema.js L33-34](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/desktop/mcp-schema.js#L33-L34) aceita `adaptiveLoad` e `adaptiveRampAngle`. [adaptive-2d-roughing.js L179-199](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/adaptive/adaptive-2d-roughing.js#L179-L199) define a carga pela variável step e a rampa por adaptive2dRampAngle ou 4. | Confirmado por leitura desse ramo. Variar um argumento de cada vez na cavidade com hélice. Registrar o que foi solicitado, efetivamente usado e calculado, incluindo recusas. A prova de execução anterior foi relatada por outra revisão, sem reprodução local neste inventário. |
| B02 | Alta · [#124](https://github.com/gitalexcampos/oficina-cam/issues/124) relata que mudar step para 0,3 deixa rotaryFinish.step em 0,7. | Relato na revisão anterior. Reproduzir uma edição rotativa em cópia e conferir os dois valores e o movimento efetivo. Não expandir suporte MCP. |
| B03 | Alta · [#124](https://github.com/gitalexcampos/oficina-cam/issues/124) também relata falha de cálculo com useRest. | Comparar sequência de quatro operações no editor e no canal autorizado. Registrar falha e última revisão válida sem correção nesta frente. |
| B04 | Média · [#129](https://github.com/gitalexcampos/oficina-cam/issues/129) descreve marcador após salvar. [app.js L4157-4165](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L4157-L4165) considera rascunhos. | Relato em Linux com passos reconstruídos. Verificar separadamente persistência, indicador e aviso de fechamento com e sem extras antes de classificar. |
| B05 | Avaliação de segurança individual · [#126](https://github.com/gitalexcampos/oficina-cam/pull/126) reportou 25 comparações idênticas com defeitos absolutos do controle. | Individualizar por caso, região e métrica no relatório. Reprodução de defeito conhecido não dá autorização para uso em máquina. Escalar caso crítico antes de qualquer liberação afetada. |
| B06 | Em investigação · validação do incremento de medida. [index.html L79](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html#L79) e [unit-fields.js L71-152](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/unit-fields.js#L71-L152). | Reproduzido no Edge nos três tamanhos em [VALIDADE-F0](VALIDADE-F0.md). Repetir nos demais hosts. |
| B07 | Risco de retorno · [#125](https://github.com/gitalexcampos/oficina-cam/pull/125) registra incompatibilidade do armazenamento anterior após atualização autenticada. | Guardar perfis isolados, comprovantes e cópia anterior. Nunca limpar dados como forma de retorno. |
| B08 | Evidência documental · [imagem da tela principal](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/docs/manual/screenshots/workspace-pt.jpg) mostra v0.92.0. | Preservar a imagem como amostra histórica. Obter controle visual da main sem substituir o manual. |

Novos registros recebem ID, data, revisão, host, versão, descrição, gravidade, roteiro, evidência reduzida, impacto, responsável e decisão. Registrar a divergência no candidato em separado do problema de origem. Quando a referência mudar por uma correção aprovada, revisar as fichas afetadas e manter ambas as revisões.

## F5-22

**Resolvidos no editor em 02/01/2027.** [Regras, provas e limites](F5-LIBERADOS.md). Alex havia adiado os
22 em 01/01/2027 às 23h52 BRT e os retomou em 02/01/2027 às 06h10. São lacunas do porte, e não da referência.
O Rust calcula cada pedido no editor Windows e no Edge/WASM, só depois da prova completa dele. Continuam sem
simulação da sequência, pós, exportação ou comando de máquina. Preservar testes, recusas, B20 e B22.

- P24, revisão 5. O [oráculo](F5-PARES-DADOS.json) aceita os dez pares de círculos. Cinco saem iguais ao
  JavaScript. `tabs` sobe a volta de corte sobre a guia vizinha e os quatro de 2B recortam a ponta, por decisão
  de Alex. A coluna de posição arredonda só para leitura. Parâmetros exatos no oráculo.
- P31, revisão 1. As doze [edições de desbaste](F5-PAINEIS-DADOS.json) restauram resolução adaptativa e
  movimento contínuo e saem iguais ao JavaScript, campo a campo.
- A [matriz](F5-TRANSFERENCIA.md) e os [ensaios](EXECUCAO.md) permanecem históricos.
  Na referência, 72 caminhos e 12.152 pontos em P24, 888 e 7.026 em P31.
  Os nove diagnósticos de recusa e as duas hélices no editor ficam fora desta lista.

| Grupo | Caso | Condição | Estado |
|---|---|---|---|
| P24-2A | `profile-extra-multiple` | 17°, centros a 10,0054 mm | resolvido |
| P24-2A | `profile-extra-single` | 17°, centros a 10,0054 mm | resolvido |
| P24-2A | `profile-extra-steep` | 17°, centros a 10,0054 mm | resolvido |
| P24-2A | `profile-extra-directed` | 17°, centros a 10,0054 mm | resolvido |
| P24-2A | `profile-extra-continuous` | 17°, centros a 10,0054 mm | resolvido |
| P24-2A | `profile-extra-tabs` | 17°, centros a 10,0054 mm | resolvido |
| P24-2B | `profile-extra-boundary` | 0°, 10,0055 mm | resolvido |
| P24-2B | `profile-extra-diagonal-above` | 45°, 10,005 mm | resolvido |
| P24-2B | `profile-extra-oblique-above` | 17°, 10,0045 mm | resolvido |
| P24-2B | `profile-extra-y-axis` | 90°, 10,0045 mm | resolvido |
| P31 | `surface-rough-x+flat` | reabrir X+, flat | resolvido |
| P31 | `surface-rough-x+ball` | reabrir X+, ball | resolvido |
| P31 | `surface-rough-x+tapered-ball` | reabrir X+, tapered-ball | resolvido |
| P31 | `surface-rough-y+flat` | reabrir Y+, flat | resolvido |
| P31 | `surface-rough-y+ball` | reabrir Y+, ball | resolvido |
| P31 | `surface-rough-y+tapered-ball` | reabrir Y+, tapered-ball | resolvido |
| P31 | `surface-rough-x-flat` | reabrir X-, flat | resolvido |
| P31 | `surface-rough-x-ball` | reabrir X-, ball | resolvido |
| P31 | `surface-rough-x-tapered-ball` | reabrir X-, tapered-ball | resolvido |
| P31 | `surface-rough-y-flat` | reabrir Y-, flat | resolvido |
| P31 | `surface-rough-y-ball` | reabrir Y-, ball | resolvido |
| P31 | `surface-rough-y-tapered-ball` | reabrir Y-, tapered-ball | resolvido |

## F5 · P32 · Reabertura do paralelo em malha adaptativa

- **B23 · Alta no porte.** Em 02/01/2027, Windows egui, a base
  `3a1826a8` com a prova local de P32 mostrava na edição adaptativa uma
  prévia calculada sobre malha fixa. Roteiro em [F5-PASSES](F5-PASSES.md).
  Em `de788893`, a reabertura invalida a prévia quando os parâmetros
  efetivos mudam. Exigir que o botão de salvar continue indisponível e
  que uma resposta sem cálculo suportado seja descartada.
- **Paridade em aberto.** Dez execuções de P32 em cada alvo, quatro
  referências geométricas distintas de JS. O Rust recusa calcular ao editar
  em resolução adaptativa. [IDs, contagens e hashes](F5-PASSES-DADOS.json).
  Não confundir as reaberturas com os 22 resolvidos e não somar os idiomas
  como dez defeitos diferentes. Engenharia CAM deve comprovar o paralelo
  adaptativo após a revisão técnica aplicável. Não forçar malha fixa ao editar.

## Achados ao resolver os 22

Nenhum altera os 22 resultados. Avaliar depois, sem mudar a lógica neste porte.

- **B24 · Fechado em `3e98343e`.** As cinco cópias do arredondamento usam o produto exato.
  [Prova nos empates](F5-GRADE-FIXA.md#empates-b24-3e98343e). Sobrou uma sexta cópia, em B41.
- **B25 · Fechado em `28304686`.** [Medição](F5-GRADE-FIXA.md#funções-b25-28304686) contra Node e Edge. Trocadas `tan`,
  `acos` e `atan2` nos nove módulos da lista e em `pockets/helix.rs`. O restante está em B40.
- **B26 · Fechado em `078bf150`.** A grade fixa devolve [alturas e ligações](F5-GRADE-FIXA.md) onde o JavaScript
  devolve, e a comparação confere também a ausência.
- **B27 · Melhoria, decisão de Alex.** O desbaste adaptativo recusa topos comuns, como 0,1, 0,2 e 0,4 mm com zero no
  topo do modelo. A entrada do JavaScript fica a 0,5 mm menos 2,8e-17 mm do topo, e a regra exige 0,5 mm inteiros.
  Aceitar pede uma tolerância de representação na folga, que hoje não existe.
- **B28 · Melhoria.** Pedidos adaptativos grandes passam do limite de trabalho e são recusados. Acelerar a prova do
  bruto antes de pensar em subir o limite, porque a web repete a conta na tela.
- **B29 · Baixa na referência.** Na camada de 1,17 mm, a espessura local removida chega a 1,1926 mm em
  (4,2234; 2,2855), igual no JavaScript e no Rust.
- **B30 · Baixa na referência.** Com centros a 10,0055 mm, o JavaScript pode recusar por ruído de ponto flutuante,
  1,0014999999999992 contra 1,0015. O Rust usa a conta exata e aceita com a folga provada.
- **B31 · Alta na referência.** No par `tabs` o JavaScript corta a guia da peça vizinha, porque cada perfil só
  conhece as próprias guias. O Rust sobe a volta ou recusa. Não corrigir o legado neste porte.

## Achados na grade fixa

- **B37 · Fechado em `d8b0028a`.** A malha da crista usava os limites da seleção em vez dos vértices recortados.
  Um bit de diferença movia pontos em 0,001 mm.
- **B38 · Fechado em `ff764cc1`.** Faltavam as alturas de entrada e recuo no faceamento e em `contours2d`.
  [Prova](F5-PONTE.md#alturas-do-faceamento-e-do-2d-b38). Em `adaptive2d` a altura de entrada já saía igual.
- **B39 · Baixa no porte.** O Rust não devolve as estatísticas `links` e `parallelOptimization` da grade fixa.
  Conferir em F7 se alguma tela as mostra.
- **B40 · Baixa no porte.** Ainda usam funções do sistema `surface/tones.rs` (`exp`, sem porte), `planar/pocket.rs`,
  `assembly/targets/step.rs`, `surface/level_front.rs` e o editor STEP (`view.rs`, `zero/mesh.rs`, `zero/mesh/rim.rs`).
  Sem efeito medido em percurso em `tones.rs`, `pocket.rs` e `level_front.rs`. Os demais não foram medidos.
- **B41 · Baixa no porte, casos raros.** A regra antiga de empate continua em `native/ui/src/placement/rotary/notice.rs`
  e só erra 0,0195 mm de aperto. `surface/rows.rs` junta -0 e 0 na chave da costura, que o JavaScript separa.
  `atan2` difere em 1 ulp com x negativo e razão logo acima de 2⁶⁰. A regra de B24 falha acima de 4.500 km.

## Achados na etapa A

- **B42 · Baixa no porte.** `drawing_topology` soma comprimentos com o arredondamento exato do WASM compilado pelo Rust
  1.101. Quando o JavaScript calcula por conta própria, usa o `Math.hypot` do navegador, que pode diferir no último bit.
  O resultado do WASM também depende da versão do compilador. O efeito em percurso não foi medido.
- **B43 · Fechado em `ff764cc1`.** O Rust não encurtava a troca de camada de `contours2d` como o JavaScript e devolvia
  outro percurso sem avisar. Em 420 retângulos, 36 saíam diferentes. Os 15 casos da bancada não mostravam.
- **B44 · Fechado em `ff764cc1`.** `contours2d` aceitava diâmetro de haste inválido, que o JavaScript recusa.
  Traçado, perfil, chanfro, entalhe em V e desbaste 2D aceitavam `leads` nulo. Agora recusam.
- **B45 · Lacuna do porte, antes de montagem e G-code.** O Rust não devolve `links`, `area`, `restStock` nem
  `stockEnvelope` no 2D. O JavaScript usa `links.transferProof` para bloquear percurso alterado ou Z seguro reduzido
  (`engine.js`, `assembly-machining.js`). Portar junto com quem consome. Completa B39. `area` já sai no faceamento
  e na grade fixa. Faltam `links` e `mesh` nesses caminhos e os campos do 2D.

## Achados nas etapas B e C

Diferenças do porte em pedidos que a tela não monta, salvo indicação. Nenhuma libera saída.

- **B46 · Baixa no porte.** `step` em texto, como `"2"`, é aceito em `planar/validate.rs`. O JavaScript responde
  que o passo lateral máximo é 80% do diâmetro.
- **B47 · Baixa no porte, anterior às etapas.** Com `meshTolerance` de tipo inválido, o entalhe em V dá outro
  resultado. Em `planar-circle-count` o texto `"2"` é recusado no Rust e aceito no JavaScript.
- **B48 · Baixa no porte.** Com dois erros no mesmo pedido, a mensagem pode ser outra: chanfro DXF com esférica
  cônica e `areaMode` nulo, chanfro em linhas do modelo com fresa cônica ou de forma, chanfro com margem em texto e
  entalhe em V com seleção inválida. Os dois recusam.
- **B49 · Lacuna do porte.** Recusas a mais: entrada ou saída ativa, `futureDrills` nulo e `previousOperations`
  vazio. Fecham na etapa E e nas seguintes. Contorno fechado com fresa especial e silhueta fecharam na D. O faceamento
  também recusa campos alheios à operação, que o aplicativo retira antes de calcular.
- **B50 · Baixa no porte.** Outras mensagens trocadas quando há dois erros. Faceamento por cavidade sem cavidade e
  com padrão inválido responde sobre o padrão. Paralelo e desbaste com montagem nula, `leads` inválido ou fresa
  especial recusam esse contexto mais tarde. Os dois lados recusam.
- **B51 · Lacuna do porte, para a tela.** O faceamento não devolve `mesh`, com método, tolerância e estatísticas da
  seleção. Já faltava no bloco inteiro e o comparador não lê esse campo.
- **B52 · Baixa no porte, tempo não medido.** `region.rs::order` não consulta o cancelamento durante a ordenação.
  Em malha muito grande, a interrupção só é vista no fim dela.

## Achados na etapa D

- **B53 · Alta potencial, no JavaScript e no porte.** A margem da B22 também vale entre perfil não circular e círculo.
  O vizinho é medido pelas cordas, com até 1 µm de flecha. Fresa de 2 mm, quadrado de (6, 10) a (20, 30) e círculo de
  raio 6 em (28,0539; 20): folga nominal de 0,602 µm além do raio, abaixo de 1,5 µm. A fresa não invade o círculo.
  Portado igual. Rever junto com a B22. No caminho geral, círculo com círculo continua recusado.
- **B54 · Baixa no porte.** Limites próprios de 3 milhões de pontos e 60 milhões de amostras no perfil fechado. O
  JavaScript não tem limite nas rampas por camadas.
- **B55 · Baixa, no JavaScript e no porte.** Na descida vertical, a falta de folga para uma ilha da cavidade responde
  com a mensagem de entrada ou saída, que essa operação não aceita.

## Achado na etapa E

- **B56 · Baixa no porte.** Na descida vertical autorizada, `leads` malformado recebe a recusa da descida. O JavaScript
  responde antes que as posições e medidas precisam ser conferidas. Os dois recusam. Falta igualar só a mensagem.

## Achados na etapa F

- **B57 · Baixa no porte.** No Desbaste 2D, outras mensagens trocadas quando o pedido já é inválido: ferramenta nula ou
  desconhecida, `adaptiveEngagement` com fresa especial, `restMachining` ou `smoothPath` junto de outro erro, lista de
  perfis vazia, e ordem ou direção inválida junto de origem inválida. Os dois lados recusam.
- **B58 · Baixa no JavaScript.** Um só fundo salvo em `cadPockets`, sem `cadPocket`, quebra com `TypeError`. A tela não
  grava esse projeto. O porte responde `UNSUPPORTED_OPERATION`.

## Achados na sequência 3+1

Encontrados no app antigo ao conferir [P33](F5-POSICOES.md). O Rust repete B32 e B33. Avaliar depois.
B34 e B36 são diferenças pequenas do porte, a igualar no encaixe com o cliente completo.

- **B32 · Média na referência.** Com várias posições marcadas, girar a peça pelo navegador não compara de novo os
  ângulos extras. A 90°, com 90° já marcado, o cálculo devolve duas operações iguais no mesmo ângulo.
- **B33 · Média na referência.** Calcular com ângulos de orientação digitados e não aplicados é recusado, mas abre o
  rascunho. Com isso, Aplicar e Restaurar orientação ficam desabilitados.
- **B34 · Baixa, pendência do porte.** No app antigo o motivo da linha desatualizada é gravado no idioma da hora e
  aparece meio traduzido depois da troca. O Rust ainda não tem o tradutor por trechos de `i18n.js` e mostra o texto
  inteiro no idioma atual.
- **B35 · Lacuna do porte, para F6.** Ao mostrar um lote ou salvar com todas as linhas calculadas, o JavaScript monta o
  programa 3+1 inteiro e pode recusar. O Rust ainda não tem esse programa. A exportação segue bloqueada.
- **B36 · Baixa, pendência do porte.** Com o bloco digitado e não aplicado, o app antigo deixa os botões de orientação
  acesos até a próxima atualização da tela e ignora o clique. O Rust os desabilita na hora.

## Observações do controle real em fe9df17

- B06 · Média, a investigar. Nas três execuções de referência, 1/4 in vira 6,35 mm e, após Tab, o campo numérico no Edge informa que os valores válidos mais próximos são 6,3 e 6,4. Ver ref-classic/05-tab-1.json, UI-609C20AA0ED1. Ensaio complementar medido nos três tamanhos confirma que o CAM aceita 6,35 apesar de stepMismatch e recusa o vazio, que o HTML considera válido. Conservar os dois resultados. Decisão de produto em separado.
- B09 · Baixa, a investigar. O erro de prova de plugin permanece ao cancelar nos testes web. Ver [revisão, recusa e cancelamento](PLUGINS-F0.md). Não corrigir neste porte.
- B10 · Média, a investigar. Na referência portátil Edge 1024 × 768 com toque emulado, a área .fm-tools de .fm-drawing interceptou o centro de Montagem no perfil personalizado. Tentativa normal sem force em selectors/reference/tablet-bearing-failure.png. [Ensaio de seletores](SELETORES-F0.md) distingue estado inicial, rolagem, teclado Tab e Espaço e não demonstra inacessibilidade total. Preservar comportamento. Decisão sobre o defeito em separado.
- B11 · Alta, a investigar na fronteira da leitura. Em [PROJETO-F0](PROJETO-F0.md), na referência fe9df17, parseProject e serializeProject conservaram isoladamente número da ferramenta divergente, ID arbitrário, ferramenta duplicada, diâmetro incompatível entre registro e retrato e operação com diâmetro zero. Reproduzir por `node tests/parity/project-oracle.cjs --verify`, nos vetores retained. Não houve cálculo, abertura na interface ou envio desses casos. Verificar recusas posteriores e escalar qualquer caminho de saída inseguro antes da liberação. Sem inferir defeito do gerador nem alterar o leitor original.
- B12 · Baixa, manutenção. Em fe9df17, cam-core/src/parallel.rs L11 e simulation.rs L5 importam constantes obsoletas do módulo std::f64. Rust 1.101.0 registrou 26 avisos na compilação da biblioteca e 28 no alvo de testes originais. Exemplo observado em simulation.rs L105. Reproduzir com `cargo test --offline --locked --manifest-path cam-core/Cargo.toml --lib timing::tests`. Os três testes do temporizador passaram. Sem correção do código preexistente neste porte.
- B13 · Média, a investigar. No portátil da main fe9df17, o aborto induzido da primeira transação de recuperação após o pedido de download deixou “Salvando projeto…” visível por pelo menos 4,25 s. A edição ficou pendente, Salvar habilitado e a recuperação automática desativada. O único download coincidiu com o controle de sucesso. Não houve evidência de perda de dados. Reproduzir pelo [ensaio de aborto](RECUSA-SALVAR-F0.md). Escopo restrito ao primeiro download sem vínculo, no clássico. A correção do comportamento original fica fora da migração.
- B14 · Média, a investigar. No portátil fe9df17, montagem fixa em Paralelo na primeira colisão, clássico 1440×900 a 1×, o centro da alça stock-bottom:2 visível em Definir zero recebe o elemento simulation-timeline-heading no teste de apontamento do DOM. Dezessete dos dezoito centros atingiram a própria alça. Nos perfis tablet foram dezoito. Evidência em [ORIGEM-REGIAO-RUST](ORIGEM-REGIAO-RUST.md), REG-ZERO-01. Não houve clique nesse ponto. Não se concluiu se a alça é inacessível por inteiro nem se há risco de mudança involuntária de origem. Preservar a sobreposição na comparação e tratar eventual correção fora do porte.
- B15 · Média, legibilidade a investigar. 31/12/2026, portátil fe9df17, Edge emulado 768×1024, 1×.
  No exemplo Paralelo 3D, End a 1×, pausa por haste, Definir zero, Lateral, Bloco. A caixa de dimensões
  [9,160,394.703125,32.5] fica em parte atrás do aviso [204.3828125,155,359.234375,31.390625].
  Captura portrait-enter-open.png e estado enter-open de region-origin-panel. A sobreposição dificulta ler
  as dimensões sem recolher o painel. Nenhum indício de alteração do cálculo. Avaliar fora do porte.
  Evidência em [REG-ZERO-20](SUPERFICIE-ORIGEM-RUST.md).
- B16 · Baixa, a investigar na referência. Portátil fe9df17, pausa por haste em Paralelo 3D,
  dois tablets emulados. Recolher e restaurar o painel alterou o hash RGBA do canvas
  com os mesmos parâmetros de luz, câmera observada, estoque e relógio. Ver `effects`
  de region-tablet-light/reference/report.json e [REG-ZERO-27](ILUMINACAO-PAUSA-RUST.md).
  Não se demonstrou erro de usinagem nem causa. Preservar a referência e avaliar separadamente.
- B17 · Baixa, legibilidade na referência fe9df17. Em retrato 768 × 1024, DPR 1, pt-BR,
  sair da simulação, Topo, Definir zero e centro da base. O botão Legenda cobre o começo
  da confirmação de XY. Evidência em region-editor-origin/reference/portrait-applied.png,
  estado applied de [REG-ZERO-38](ZERO-EDITOR-RUST.md). Avaliar fora da migração. A partir de
  [REG-ZERO-40](LEGENDA-EDITOR-RUST.md) o botão permanece acessível como na referência.
- B18 · Média, possível interpretação incorreta na referência fe9df17. Abrir Simular após
  invalidar o rascunho pelo centro da base. Mesmo sem percurso e com o transporte desabilitado,
  a nota conserva “Topo inicial: G54 Z0.000 mm.” da simulação anterior. O plano superior
  atual está em Z14.530. Não usar a nota como validação de estoque ou de coordenadas. Ver
  `src/app/app.js` em clearSimulation, estado empty de region-editor-empty/reference/report.json
  e [REG-ZERO-41](SIMULACAO-VAZIA-RUST.md). Não se observou cálculo, avanço ou saída de NC.
  Avaliar a comunicação da referência separadamente. Não alterar o comportamento no porte.
- B19 · Baixa, reprodutibilidade da bancada de unidades de `fe9df17bdc9875d3366f924650b79fb10d4da0c5`.
  Em Windows com Edge 159.0.4402.78, `node tests/browser/project-units.cjs portable-output` procura Face Milling
  em inglês. No perfil local padrão faltou esse seletor. Com en-US, a ativação imediata de Adicionar enquanto
  a grade STL ainda estava em preparo deixou a primeira configuração com zero operações e um rascunho.
  A espera da linha 117 expirou ao retornar à configuração. O roteiro original ficou inconclusivo.
  A [prova complementar](F1-PREFERENCIAS.md) usa o mesmo portátil e as mesmas asserções, en-US e a condição de F0
  de resultado ou erro antes de Adicionar. Passou. Não foi constatada perda de dados do produto.
  Manter o roteiro de origem e tratar sua sincronização fora do porte.
- B20 · Alta, cálculo rotativo bloqueado até revisão. Em 01/01/2027, Windows, Node 24.21.0,
  `fe9df17bdc9875d3366f924650b79fb10d4da0c5`, a chamada isolada de `limitRotaryTrace`
  com diâmetro de peça 20,0008 mm, profundidade 0,0002 mm, fresa esférica de 4 mm e
  reservas laterais de 1 mm devolveu dois pontos com seis coordenadas não finitas.
  O arredondamento para cima leva 10,0002 a 10,001 mm, acima do raio 10,0004 mm.
  A profundidade efetiva negativa entra na raiz de `toolRadius` e contamina o recorte.
  [Reprodução](../../../../tests/parity/f5/boundaries.mjs) com medidas exatas e caminho mínimo.
  Atingibilidade pelo editor, etapas subsequentes e impacto físico desconhecidos.
  Manutenção CAM deve avaliar o caso. Nenhuma saída foi autorizada, gerada para máquina ou enviada.
  O JS ficou intacto. O [candidato Rust](F5-OPERACOES.md) recusa essa saída com a mensagem de
  profundidade, divergência conservadora registrada fora da contagem de paridade.

- B21 · Alta potencial, leitura de STEP inválido. Em 01/01/2027, Windows, Node 24.21.0,
  `fe9df17bdc9875d3366f924650b79fb10d4da0c5`. Em memória, em `closed-profile-hole.step`,
  substituir o raio cilíndrico de #253 por `$` mantendo a malha original. A chamada de
  `stepHolesForModel` ainda devolve um passante de 0 a −8 mm. O JS compara o erro de raio
  com uma tolerância após uma conversão que resulta em NaN. A importação integral desse
  arquivo malformado e seu alcance a partir da interface não foram demonstrados.
  [Prova B21 e controle com duas paredes](F5-FUROS-STEP.md). Manutenção CAD deve avaliar
  a entrada inválida. Legado intacto. A sonda Rust não fornece candidato em B21, diferença
  conservadora excluída da contagem de paridade e independente dos 33 casos.

- B22 · Alta potencial, interpretação da margem em pares DXF. Em 01/01/2027, Windows,
  Node 24.21.0, `fe9df17bdc9875d3366f924650b79fb10d4da0c5`. Nos casos `diagonal-above`,
  `oblique-above` e `y-axis` o JS aceita os contornos discretizados. A distância mínima
  das linhas de saída ao círculo ideal fica abaixo de 1,0015 mm e acima do raio de 1 mm
  da fresa. [Medição exata de 12.080 segmentos](F5-ALTERNATIVAS.md). Não foi demonstrada
  colisão. Manutenção CAM deve avaliar a margem e a geometria às quais ela se aplica.
  São três dos 33 casos já bloqueados. Legado e guardas inalterados.
  Em 01/01/2027 Alex definiu a [geometria nominal como referência obrigatória](F5-TRANSFERENCIA.md#geometria-nominal-e-movimento-completo)
  para os 19 pares. Proteger o movimento completo, inclusive após arredondamento.
  B22 continua aberta. A decisão de produto não aprova a revisão 5.
  Em 02/01/2027 os [dez pares do editor](F5-LIBERADOS.md) passaram a exigir 1,500 µm da
  vizinha nominal em todo o movimento. Os pares que o porte já aceitava não mudaram.
  O [parecer de bancada](p24-258d0364/P24-CORREDOR-NOMINAL.md) relatou 189 de
  3.000 pares sintéticos com folga abaixo de 1,5 µm após arredondamento métrico
  em casos que passariam pela guarda inicial. A menor folga relatada foi 1,028 µm.
  É um alerta a conferir separadamente. Não foi reproduzido no editor Rust.
  Preservar o bloqueio de saída e a exigência de verificar o movimento completo.
  A [revisão local de 2A](p24-p31-9d1e9125/REVISAO-5-2A.md) documenta a perda
  de informação de continuidade e o limite da estimativa de 707 nm.
  O piso de 2,293 µm não se deduz desse arredondamento aproximado. Nenhuma
  margem foi alterada. A proposta 2B de reduzir a folga própria de cálculo
  permanece fora do escopo admitido.
  A [segunda resposta de P24](p24-p31-c64a2453/REVISAO-5.md) inclui Z,
  continuidade e a correção da estimativa de arredondamento. A tabela de
  2A e o teto bruto aplicado diferem em 1 pm. Nas seis variantes do JS,
  2.327 de 7.064 posições excedem o teto literal por menos de 10⁻¹⁴ mm.
  A manutenção precisa decidir a representação e o limite exato. Nenhuma
  tolerância foi adotada. O novo 2B mantém as duas margens propostas.
  `oblique-above` não dispõe da soma das duas folgas no pedido armazenado.
  [Ensaio de arestas em 2B](F5-RESPOSTA-1be555f5.md). Em `oblique-above`
  e `y-axis` há oito ocorrências na grade em que as pontas passam e o
  interior fica abaixo da margem nominal. Em `diagonal-above` a grade
  oculta 16 ocorrências brutas. Conferir as duas representações.

  [Adendo de 01/01/2027](F5-CONTROLES-74df0df9.md). Reproduzido um par
  fora dos 19, a 10,0056 mm entre centros. O JS e o editor Rust aprovado
  em Windows e Edge permitem a posição com 1,6 µm antes e 1,2 µm depois
  do arredondamento. A variante com guia atinge a faixa de suporte abaixo
  do teto. Manter o bloqueio até revisão da triagem, dos movimentos e das guias.
