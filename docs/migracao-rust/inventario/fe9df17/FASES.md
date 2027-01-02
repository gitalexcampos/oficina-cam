# #131 · Fases do porte funcional

**Decisão do mantenedor de 01/01/2027, 00h40 BRT.** Converter o JavaScript restante para Rust. Reaproveitar o núcleo e os testes Rust aplicáveis. Uma interface compartilhada em egui/wgpu, nativa e WebAssembly. Preservar comandos, traduções, contratos, resultado e organização familiar no clássico e nos dois sentidos do tablet. Reservar acabamento não essencial para depois do porte. Continuam obrigatórios acesso, legibilidade e interações funcionais. Sem redesign, otimizações, funções novas ou correções do legado. Só corrigir regressões introduzidas. Registrar demais achados em [BACKLOG](BACKLOG.md), escalar riscos críticos e bloquear sua entrega.

Este plano substitui a ordem de cobrança dos antigos G0.1–G0.7. As exigências de produto continuam no aceite das fases e em F11. Ver [execução e revisão testada](EXECUCAO.md), [autoridades de plataforma](ALVOS.md), [engenharia](ENGENHARIA.md) e [ficha de prova](REGISTRO.md). Não há autorização para alterar a main, enviar commits, abrir PR de integração, mesclar, publicar ou retirar produtos.

## Recorte de 02/01/2027

Os [22 pedidos que Alex havia adiado](BACKLOG.md#f5-22) em 01/01/2027 foram retomados e
[resolvidos no editor](F5-LIBERADOS.md) em 02/01/2027. Preservar testes, limites, revisões, B20, B22
e bloqueio de saída. Alex autorizou seguir as fases planejadas até o final, só com a migração.

- F5 continua com o programa do setup, biblioteca e aviso de T, famílias de broca e sede,
  variantes de operação, seleção e verificação das integrações pendentes. Acompanhar as
  cinco [decisões técnicas](F5-REVISAO.md) por dependência. Não estender a dispensa a outros casos.
- F6 só para sequências inteiras com operações comprovadas após F5. Uma operação indisponível
  impede qualificar a sequência toda. F7 só consome resultados verificados. Em F8 manter
  leitura nos domínios incompletos, sem recuperação de prévias como cálculo.
- F9 e F10 dependem dos hosts e contratos definidos abaixo. Conservar as restrições nos
  controles e nas extensões. F11 integral segue pendente enquanto houver lacunas.
  F12 depende de F11 e decisão expressa. Sem distribuição ou alteração do legado.
- A [tela e o começo da F6](EXECUCAO.md) correm em paralelo com a F5, por decisão de Alex em 02/01/2027.
  Levantamentos de leitura de [F7](F7-LEVANTAMENTO.md) e [F10](F10-LEVANTAMENTO.md). Nenhuma dessas fases está qualificada.

## F0 · Marco de referência e viabilidade concluído

- [x] Identificar revisão e isolar trabalho. Remoto `fe9df17bdc9875d3366f924650b79fb10d4da0c5` reconferido em 01/01, árvore `b247fbc2412982829aac6b6c11b4ecfbd233cd3a`. Preservar árvore, locks, [dependências](DEPENDENCIAS.md), hashes de entradas, edições e controles. O portátil é derivado da main. A publicação e as PRs externas não a substituem.
- [x] Verificar 1.898 caminhos e blobs, 35 catálogos e 75.880 IDs únicos de ocorrências em [MATRIZ](MATRIZ.md). [Arquivos](ARQUIVOS-F0.md) cobre 114 + 435 das 549 pendências de classificação. Os 1.349 vínculos iniciais continuam sujeitos à revisão do consumidor. [Controles](CONTROLES-F0.md) cobre 164 sinais em 471 registros, sendo 129 referências, 32 moldes com 178 nomes e três comparações interpretadas como HTML. A exclusão dessas três vale só para UI.
- [x] Rastrear os universos de teste e de controles. [TESTES-F0](TESTES-F0.md) contém 3.907 registros de tipos diferentes, 3.602 classificados como lacuna na fotografia original, 147 funções Rust existentes, 42 em cam-core e 105 em src-tauri. [COBERTURA-F0](COBERTURA-F0.md) preserva 685 linhas. Os 613 IDs portáteis foram montados, 551 tinham caixa, 439 centro atingível e 83 ação direta na coleta cumulativa. Os quatro aliases e três IDs web são separados. [Seguimento dos 43](CONDICOES-208-F0.md) documenta mais provas, 40 com caixa e centro, um arquivo oculto e dois dependentes do desktop. Não somar conjuntos nem contar visibilidade como operação validada.
- [x] Provar arquitetura com o aplicativo de referência real e amostras independentes. [Capturas](CAPTURAS-F0.md), [edição e recálculo](FACE-REABERTURA-RUST.md), [região](REGIAO-F0.md), [interrupção offline](OFFLINE-WASM.md) e [alvos](ALVOS.md). O controle físico, os demais estados, o armazenamento real e a paridade global permanecem pendentes.
- [x] Duas revisões independentes de inventário e distribuição. Foram conferidos os vínculos de arquivos, grupos, amostra gravada e restrições de evidência. Trata-se de revisão documental, sem assinatura de operação de máquina. A autorização vigente do mantenedor permite a passagem a F1.

## F1 · Contratos de estado e seleção concluídos

- [x] [P20, FRT-09 e os oito ESTADO](F1-ESTADO.md), [rascunhos e revisão](F1-RASCUNHOS.md), [P05](F1-PREFERENCIAS.md), [P18 e P48](F1-FERRAMENTAS.md) e [permissões e tarefas](F1-TAREFAS.md).
- [x] [Provas e revisão testada](EXECUCAO.md) e [atribuição por consumidor](F1-RASTREIO.md). As caixas de produto ainda exigem integração e qualificação conforme a tabela.

## F2 · Controles de regressão concluídos

- [x] [T2, P21 e P51–52](F2-MEDICOES.md) e [dados por host](F2-DADOS.json). Entrada real do editor e
  despachante local, medições pareadas do Faceamento, controle indexado de quatro poses e bateria de segurança.
  A qualificação das operações e da cena permanece em F5–F7.

## F3 · Amostra integrada concluída

- [x] [Cliente Windows e WASM](F3-CLIENTE.md) e [dados](F3-DADOS.json). P02–04, P49,
  V-XY/TAB/MENU/CALC e FRT-01–08, 10–15. Percurso, navegação, cancelamento e gravação na amostra
  com reabertura e recálculo em cada layout. Os limites de produto seguem na tabela abaixo.

## F4 · Contratos de projetos e arquivos concluídos

- [x] [P01, P06–12, P50, V-REC, FRT-12–14 e 17–18](F4-PROJETOS.md) e [provas](F4-DADOS.json).
  Os leitores integrais da referência, Windows e WASM coincidiram em 1.661 casos, com versões 1 a 54.
  [Configurações e estoque](F4-CONFIGURACOES.md), [importação e STL](F4-IMPORTS.md),
  [recuperação](F4-RECUPERACAO.md) e preferências com diário v1–8. Três layouts por host.
  A validação de configurações inativas é antecipada. As pendências de domínio, host e qualificação física
  constam do relatório. O fechamento técnico não libera cálculo geral, simulação, NC ou publicação.
  A próxima fase é F5. A atualização pública de F2–4 continua pendente de autorização.

## F5 · Operações em andamento

- [x] [Resposta do desbaste e ensaio de arestas P24](F5-RESPOSTA-1be555f5.md).
  Em `86cfa820`, 24 verificações pelo botão Calcular no Edge. Abertas as
  22 diferenças e as decisões sobre os cálculos das revisões 1 e 5.

- [x] [Restauração de prévia e ensaios de limite](F5-CONTROLES-74df0df9.md).
  Em `0500d8a7`, 12/12 prévias antigas descartadas na API do editor por alvo.
  Continuam abertas as revisões 1 e 5 e as 22 diferenças de percurso.

- [x] [Segunda resposta e teste de 22 recusas](p24-p31-c64a2453/README.md)
  em `bf12d818`. Adaptador do editor Windows e regressão do painel Edge.
  Revisões 5 e 1 sem decisão funcional. Permanecem dez círculos e doze
  desbastes na matriz. Preservar os demais critérios de F5 e B20.

- [x] [Conferência do pacote e das premissas](p24-p31-9d1e9125/README.md)
  em `6db42216`. O lote 2A trata de seis casos, o 2B de quatro, P31 de doze.
  Mantidas as 22 divergências até decisão técnica e prova pelo editor.

- [x] [Seletor da operação e controles de furação](F5-FERRAMENTAS.md).
  Seletor em `dc97871f`, ciclos com fresa plana e Z seguro em `e5c35e39`, reconfirmação
  de pré-furo em `04dbaabd`. Conferência dirigida em Windows e Edge, dez idiomas.
- [x] [Numeração T no programa completo](F5-FERRAMENTAS.md#numeração-t-no-programa-completo)
  em `48eb92ea`. Passaram 14 comparações por alvo e cinco testes nativos.
- [x] [Programa do setup no editor](F5-PROGRAMA-T.md) em `9df313dd`. Aviso de T,
  trocas de família de broca e alojamento cônico com cinco linhas, em Windows e Edge.
- [x] [T manual e catálogo do painel](F5-PROGRAMA-T.md#edição-manual-e-catálogo-do-painel--02012027).
  Em `58b110c3` e `5e4c23cf`, dez idiomas no Windows e no Edge, com aviso conforme o pós.
- [x] [Origem de furos XYZ e controlador de macho](F5-PROGRAMA-T.md#origem-g54-no-editor-de-furos)
  em `0cc245b2` e `d4ae90a0`. [Revogação por margem](F5-PROGRAMA-T.md#autorizações-de-acabamento-e-margem)
  em `c4392152`, incluindo a linha desmarcada. Prova nos dois alvos com dez idiomas.

- [x] [Reabertura com zero geométrico em um furo STEP](F5-ZERO-STEP.md),
  `7b98a195`. Prova do painel em Windows e Edge.
- [x] [Zero de furação em malha, peça única](F5-ZERO-MALHA.md) em `ca8cc0f8`.
  Conferidos a abertura completa, os limites e o descarte nos dois alvos.
- [x] [Reabertura com giro em Z de peça STEP](F5-ZERO-GIRO.md)
  em `0f335f59`, furação XYZ nos dois alvos.
- [x] P17. Conferir a reabertura de furação XYZ com cinco tipos de
  [ponto geométrico STEP](F5-ZERO-PONTOS.md) na peça única.
- [ ] P17. Conferir desenhos, montagens, outras operações e o fluxo
  de alteração de origem no cliente.

- [x] [Faceamento de bloco XYZ](F5-XYZ.md) com direção, padrão, extensão, passagens,
  margens e referências de altura em `448d9ecd` e `18da7532`. Em cada alvo,
  102 respostas completas e 40 recusas em dois grupos de dez cenários.
- [ ] P22 continua com regiões selecionadas, integração ao host e conferência
  de material. A prova de bloco inteiro não qualifica essas dependências.

- [x] [Face CAD em STEP original](F5-FACES.md) em `28529be4`. Em P16, 14 cenários
  por alvo para seleção de faces inteiras. Sem prévia ou gravação por esse caminho.
- [ ] Faltam projeção XY geral, demais tipos de seleção, revisão, clientes e cálculo.

- [x] [Ângulo do paralelo e descarte da prévia antiga](F5-PASSES.md), `de788893`.
  Por alvo, 30 resultados em malha fixa e dez recusas de limite de entrada.
- [ ] B23 e P32. Dez reaberturas com quatro referências distintas ainda exigem
  cálculo adaptativo. Conferir as demais [pendências por rota e dependência](F5-PENDENCIAS.md).

- [x] [Aresta e cadeia em STEP original](F5-ARESTAS.md), `58056191`.
  V-IMP e P25 parciais. Seleção e lado manual de uma aresta em 21 cenários
  por alvo. Sem cálculo de chanfro STEP ou saída de usinagem.
- [x] [Lado de uma aresta e conflito de altura](F5-ARESTAS.md#vínculo-do-lado-e-conflito-de-altura)
  em `d7bb182e`. Nas vistas superior e lateral, dez roteiros nos dois alvos.

- [x] [Escolhas manuais por ID em cadeias STEP](F5-LADOS-STEP.md),
  `6704cac1`. Parâmetros e vínculos conferidos no Windows e no Edge.

- [ ] Conferir determinação do lado automático, uniões e contornos CAD fechados.
  Faltam cálculo e integração no cliente.

- [ ] Ligar o retrato do setup ativo ao cliente completo, com revisão, armazenamento da
  biblioteca e mudança de pós durante a edição. A prova do componente não habilita
  persistência ou homologação da sequência.

- [x] [Clique nas peças da montagem fixa](F5-FUROS-STEP.md#clique-nas-peças-da-montagem-fixa)
  em `c54b5448c461dba32e787168dd9a7a7fedf47eac`. Doze cenários nos dois alvos e dez idiomas.
  Entrada do portátil e destaque das faces no Edge. Sem cálculo de montagem.
  Após este lote, Alex autorizou prosseguir nos controles independentes da F5.

- [x] [Lote 1 de P24](F5-DIAGNOSTICO-P24.md) em `aabb2c4316a3ebfa745b8d658ec7d0114276df65`.
  Nove diagnósticos após recusa nos dez idiomas, Windows e WASM no Edge.
  100 cenários e 53 de regressão por alvo. Nenhum novo aceite em 6.025 pares.
- [x] Da [pausa original de 31 casos](F5-PAUSA-31.md), os 22 que restavam foram
  [resolvidos no editor](F5-LIBERADOS.md), dez pares P24 e doze desbastes P31.
  Preservar as duas hélices comprovadas no editor. F5 permanece aberta e a exportação bloqueada.

- [x] [Equivalência dos 19 pares P24](F5-TRANSFERENCIA.md#critério-de-produto-para-os-19-pares-p24).
  Alex autorizou percursos diferentes com peça e condições de usinagem equivalentes
  e segurança comprovada. As nove recusas coincidem e os [dez aceites](F5-LIBERADOS.md) saíram.

- [x] [Aviso adicional em três recusas P24](F5-AVISO-CIRCULOS.md) em `29cf1c8523a948de76b0908f64732e399d7caaa9`.
  Primeiro ponto dentro da vizinha em `crossing`, `tangent` e `nested`. O lote 1
  substituiu esse aviso provisório pela mensagem principal.

- [x] [Duas hélices no editor](F5-HELICES-EDITOR.md) em `741f7c522777ae0943133eae2f20e720ab5a1050`.
  Comprovados 2 dos 33 casos no editor experimental. Oito trajetórias e 2.412 pontos, com
  os demais campos, em Windows e WASM. Painel em dez idiomas. A saída continua bloqueada.
- [x] Prova geométrica das nove recusas em `a9a09b77af98b7c75ab83ee6fb737ec67582c156`.
  Cinco têm cordas a menos de 1 mm. A hipótese não cobre as nove nem qualifica o diagnóstico.

- [x] [Consultas nos arcos de P31](F5-ALTERNATIVAS.md#p31--uma-consulta-de-segmento-a-mais-por-camada)
  em `e3aa17c358a1708fb562994193619cf67161f9fc`. Conferidos 32 arcos e 96 controles escalares por alvo.
  A diferença de duas consultas ficou localizada antes da prova integral das hélices.
- [x] [Painel STEP em peça única e serviço de clique](F5-PAINEL-STEP.md) em `2ac41fc9585ba0217e9e1696aa439e230173bb7b`.
  Windows e WASM conferiram 20 cenários gráficos por alvo nos dez idiomas e, em separado,
  101 eventos no serviço de seleção. Inclui limites de mil centros e recusa de profundidade incerta.
- [x] [Clique no canvas do editor F5](F5-PAINEL-STEP.md#clique-no-canvas-do-editor-f5) em
  `633effa3944b5eb16fd753c4a279647314dfd14e`. Testados o enquadramento, a troca da peça e a perda de validade
  durante o clique no painel Windows e no Edge. O executável restrito de F3 permanece separado.
- [x] [Provas independentes P24 e P31](F5-ALTERNATIVAS.md) em `05b955e0348f9230a8df85f32efbf3a6bfd4894e`.
  Nove testemunhas de recusa em amostras do JS e 14.504 varreduras reproduzidas por alvo.
- [ ] Restam 22 divergências na matriz do editor. Avaliar as [revisões pendentes](F5-REVISAO.md#cinco-decisões-de-revisão-pendentes),
  o acesso a certificados de faixa e a margem de [B22](BACKLOG.md). A exceção de estratégia registrada em
  `AGENTS.md` não libera resultados. B20 segue bloqueado.
- [x] [Detecção STEP e lista em G54](F5-FUROS-STEP.md) em `0aaae41ec33ca6760a078a2a080f5483628bceb3`.
  35 casos e 50 controles de montagem por alvo. B21 excluído. Painel de peça única conferido no lote acima.
- [x] [Revisão das alturas STEP de montagem](F5-FUROS-STEP.md#revisão-de-alturas-no-rascunho-de-montagem)
  em `95cb45264f1f3f8d2814632da9093f6b6fe1c179`. Vinte cenários novos nos dez idiomas em egui nativo e WASM.
  Edição restrita ao rascunho. [Plano dos 33 revisto](F5-ENTRADAS-GEOMETRICAS.md#revisão-do-plano-recebido-do-claude-máx).
  As revisões 1, 2 e 5 continuam pendentes e F5 permanece aberta.
- [x] [Seleção de aros no desenho da montagem fixa](F5-FUROS-STEP.md#seleção-de-aros-no-desenho-da-montagem-fixa)
  em `663838ddc1e4368c0d2ddab0f9417bccd15b9b00`. Quatorze cenários novos nos dez idiomas, em egui e no Edge.
  [Motivos das negativas e limites técnicos](F5-ENTRADAS-GEOMETRICAS.md#natureza-dos-três-bloqueios).
- [x] [Grade das duas edições de P31](F5-GRADE-HELICES.md) em `411aabcc380ff4dc36a79e0d6e09d0a48ca4f0cd`.
  Quatro camadas e oito isolinhas comparadas por alvo. A solução posterior do editor
  preserva a negativa 2 sobre a exposição de `ProjectedRegion`.
- [x] P31. [Alturas e ligações da grade fixa](F5-GRADE-FIXA.md), com o arredondamento e as funções
  iguais à referência. 1.571 casos por alvo. Alturas do faceamento e do 2D fechadas em B38.
- [x] Etapa A do [plano](F5-PLANO.md). [Ponte para `cam-core`](F5-PONTE.md) em `46fd29e6` e alturas do faceamento
  e do 2D em `ff764cc1`. Revisões 1, 2 e 3 encerradas quanto ao acesso. Os cálculos gerais seguem nas demais etapas.
- [x] Etapas B e C do [plano](F5-PLANO.md). [2D curtos e regiões de usinagem](F5-REGIOES.md) em `1d462b28` e
  `6bb0d04d`. Faceamento, desbaste e paralelo de grade fixa por faces, silhueta e cavidade.
- [x] Etapa D do [plano](F5-PLANO.md). [Perfil fechado do Contorno 2D](F5-PERFIL-FECHADO.md) em `8bcc2fca`, com
  silhueta, faces, cavidade, perfil CAD e fresas especiais.
- [x] Etapa E do [plano](F5-PLANO.md). [Entradas e saídas](F5-ENTRADAS-SAIDAS.md) em `30d1f9e9`, na gravação, nas
  linhas, nos encaixes, no perfil fechado e no bolsão retangular. Superfícies e adaptativos seguem recusados.
- [ ] Etapa F do [plano](F5-PLANO.md). Primeira entrega concluída, [Desbaste 2D geral](F5-DESBASTE-2D.md) em `cb87b4e2`.
  Faltam parede ativa, pontas abertas e entrada lateral por faces.
- [x] P33. [Posições salvas no painel 3+1](F5-POSICOES.md) após mudança de máquina, fixação,
  bloco e orientação. 28 cenários por alvo, com furação manual. Demais operações e cliente pendentes.
- [x] P25 e P30. [Reposicionar linhas e perfis de chanfro](F5-MONTAGEM-LADOS.md)
  com escolhas explícitas. Dez cenários por alvo. Inferência automática pendente.
- [x] P30. [Troca, duplicação, giro e remoção de cópias](F5-MONTAGEM-COPIAS.md)
  no painel de montagem de cinco operações de furo. Dez cenários nos dois
  alvos. Cálculo e persistência do cliente continuam pendentes.
- [x] [Lista de peças e cópias em montagem fixa](F5-FUROS-STEP.md#lista-de-peças-a-usinar-na-montagem-fixa)
  em `7ecea66892ee9c2a5c5c918f2b3a68216a898025`. Sete testes nativos e 91 cenários
  em Edge, dez idiomas. Cobertura da lista das cinco operações de furo, sem cálculo
  ou liberação das pendências geométricas.
- [ ] [Transferência dentro da F5 e matriz de 33 casos](F5-TRANSFERENCIA.md).
  Duas hélices e nove diagnósticos comprovados. Mantidas as revisões e proteções.
- [x] [Comparação de consultas de P24 e P31](F5-CONSULTAS.md) · [dados](F5-CONSULTAS-DADOS.json).
  Prova `7be79511eb366d759400ef68748015eb2b5fcc5d` com as sondas de cálculo preservadas.
  As duas implementações da referência coincidem nas consultas observadas. Esse lote
  histórico exclui as 33 divergências. As duas hélices foram conferidas à parte.
- [x] [Componente independente de P15](DISPOSITIVO.md) · [dados](DISPOSITIVO-PAINEL-DADOS.json).
  Revisão testada `895d9c576d305eb74ef8f3855864666b5dfe57d4`. Windows e WASM no Edge
  conferiram 39 cenários, 311 estados e quatro giros com interrupção e retomada
  por alvo. Painel em dez idiomas com driver simulado. A integração real continua
  pendente. P14 mantém gestos e redesenho independentes.
- [x] [Prova de leitura de P24](F5-PARES.md) · [dados](F5-PARES-DADOS.json).
  Os 19 pares mantiveram suas decisões. As 6.086 consultas em cada ordem e os três
  limites exatos explicam as diferenças da amostragem nos casos angulares medidos.
- [x] [Preparação independente da câmera](VISTA.md) · [dados](VISTA-DADOS.json).
  P14, P15 e P51 apenas em componente isolado, sem abrir outra fase. Foram 341 eventos
  por alvo, barra de vista nos dez idiomas e 96 quadros adicionais de giro.
- [ ] Prosseguir em F5. As cinco negativas e B20 permanecem. A integração da câmera
  com o cliente, o driver, o foco real e os dispositivos físicos continua pendente.
- [x] [Revisão de origem, rampas e bloqueios](F5-REVISAO.md) · [dados](F5-REVISAO-DADOS.json).
  Código `6c4481cdb851be69969f6cecc4239dfc09dd212c`. Passaram 73 comparações novas
  por alvo. O painel executou 56 cenários nos dez idiomas, incluindo inspeção de recusas.
  [Acesso à rosca](F5-ACESSO-DADOS.json) em `54882db8b1074860706170e5149e95f2123b5c1a`,
  com dez cenários de 860 × 570 e 31 de regressão no Windows e Edge.
- [ ] Restam 22 diferenças fora dos totais, com 12 desbastes e 10
  pares de círculos. Preservar [as cinco negativas](F5-REVISAO.md#cinco-decisões-de-revisão-pendentes)
  e revisar cada frente antes de retomar o cálculo correspondente. B20 segue bloqueado.
  A divergência adicional de diagnóstico em traço cilíndrico está registrada separadamente.
- [x] [Preparação de furos e roscas](F5-PREPARACAO.md) · [dados](F5-PREPARACAO-DADOS.json)
  e [passo em TPI](F5-PASSO-DADOS.json). Código `9cf9ae710687e1eba2985d91baa9b5f8c4bd7977`,
  painel complementar `462cfafb8311160ce9ab77117167deeafa79b96e`. Passaram 349 comparações novas
  e 370 de regressão por alvo. O editor ganhou 45 cenários nos dez idiomas em Windows e Edge.
  Usar os verificadores de [cada revisão](F5-PREPARACAO.md#reprodução-e-isolamento).
- [x] P24 teve 19 divergências documentadas em pares de círculos, [todas resolvidas](F5-LIBERADOS.md). A revisão automática
  negou a alteração de verificação de vizinhança em `vertical.rs` e `circle.rs` por escopo e
  risco de segurança. A ação posterior permitida é apenas de diagnóstico, sem alterar a guarda.
  Preservar os bloqueios, inclusive B20, e continuar em F5 após a revisão aplicável.
- [x] [Montagem, 3+1, centros e ciclos](F5-PAINEIS.md) · [dados](F5-PAINEIS-DADOS.json).
  Código `b252ea15c42f5978caae3ae1432f1da6fa07a70d`, prova complementar
  `8c4e7a9afa6ee78b3b4bf04fac411f1f7588e2e0`. Passaram 3.183 casos por alvo,
  com 854 recusas e os hashes dos lotes anteriores. Em egui, 136 cenários nos dez idiomas.
  No Edge, mais 19 cenários de montagem STEP e quatro interrupções durante o cálculo.
  Revalidar com `node tests/parity/f5-placement-check.mjs` e `node tests/parity/f5-step-controls.mjs`.
- [x] Das 14 diferenças de P31, os 12 desbastes foram [resolvidos no editor](F5-LIBERADOS.md). A resolução adaptativa depende dos contatos do
  paralelo. As duas hélices foram comprovadas somente no editor. Revisar as negativas de escopo
  do núcleo e o transporte da autorização de mergulho antes de retomar os trabalhos bloqueados.
  Furação plana e perfil vertical continuam síncronos no painel web. Não transferir a escolha
  por parâmetros. Manter B20 bloqueado e prosseguir na F5 conforme [os limites](F5-PAINEIS.md).
- [x] [Editor e posicionamento](F5-EDITOR.md) · [dados](F5-EDITOR-DADOS.json).
  Código `ace597dc351c534ea4bc148522bb6ef1d4c6ddd4`. Windows e WASM conferidos em
  2.985 casos por alvo, incluindo os 1.959 do primeiro lote. O painel isolado cobre exemplos de
  17 famílias. Edição de bloco e zero, perfis verticais DXF/SVG, montagem e posições A/B.
  O verificador `node tests/parity/f5-editor-check.mjs` foi conferido na árvore deste segundo lote.
- [x] [Primeiro lote de cálculos isolados](F5-OPERACOES.md) e [provas locais](F5-DADOS.json).
  Em Windows e WASM, 1.959 casos dirigidos por alvo com 420 cálculos aceitos nas 18 famílias,
  86.587 pontos e 648 recusas. Um descarte tardio por família. Cancelamento pelo cliente de
  Faceamento e interrupção em execução em thread de teste e no worker separado do Edge. Conferência local
  com `node tests/parity/f5-check.mjs` na árvore da revisão de prova.
- [ ] P16–17, P21–34, V-IMP, FRT-16. Permanecem variantes e integrações do editor,
  projeção XY geral, perfis, cavidades, superfícies, montagem, indexado e rotativo contínuo.
  Três edições no núcleo foram negadas. [B20](BACKLOG.md) mantém a entrega afetada bloqueada.
  Prosseguir em F5. F6, liberação e atualização pública da issue continuam fechadas.

## Como manter a rastreabilidade

1. Usar [ROTAS](ROTAS.md) para as 55 rotas numeradas, 8 ESTADO e 12 V. Usar [CAM](CAM.md), [AUDITORIA](AUDITORIA.md), [PENDENCIAS](PENDENCIAS.md), [VISUAL](VISUAL.md) e a [matriz Faceamento](FACE-ROTAS-F0.md) como desdobramentos, sem criar outro conjunto de IDs. Em cada fase filtrar os IDs daquela fase e os consumidores das rotas abaixo. O índice técnico não tem linhas próprias de F2, F7 e F8. São qualificações transversais dos mesmos IDs.
2. Os 2.312 itens rotulados F0 no índice são 1.898 ARQ e 414 FIX. Manter sua identidade como entrada. Cada fase verifica no uso as fontes e fixtures que consome, incluindo os vínculos fracos e os P0 primeiro. Para os 549 usar a coluna de aplicabilidade de ARQUIVOS-F0. Para os 164 seguir AUD-MAP → UI → campo ou filho concreto. As 35 linhas sem ID pesquisável exigem seletor contextual ou justificativa na fase do consumidor. Pistas, tags e funções são auxiliares de busca.
3. Para testes, cruzar ID, pai, arquivo e função em [TESTES-F0.csv](TESTES-F0.csv) e campo, alvo e evidência em [COBERTURA-F0.csv](COBERTURA-F0.csv). Atribuir casos sem fase pelo consumidor funcional. Testes de medição vão para F2, de host para F8/F10, e de qualificação para F11. Se o consumidor ainda for incerto, registrar como pendência de F1 antes de conectar o comando. F11 audita órfãos também na direção inversa. Nunca substituir expectativas pelos resultados do porte.
4. Um lote recebe os IDs, entradas e recusas pertinentes, teste original → sucessor, diferença por alvo e comando de retorno. Entregar blocos completos de função. Não gastar uma rodada por botão, foco incidental ou pixel. Cobrir imediatamente riscos numéricos, estado persistido, autorização, estoque, colisões e NC. Ao fechar cada fase exigir saldo zero de requisitos aplicáveis **daquela fase** sem prova ou destino explícito de qualificação já previsto. Item funcional ausente, efeito incorreto ou recusa faltante não podem ser reclassificados como acabamento. Fazer a bateria do respectivo marco, com integração completa quando pertinente. Sem aprovação por ausência de equipamento.
5. Mudança da main exige comparar SHAs, registrar o delta por ID e invalidar somente as provas dependentes. Preservar cópias e ambientes. Em falha isolar a mudança, voltar ao último código verificado e manter os canais atuais. Nenhum desbloqueio de simulação, NC ou gravação em produção com base em capturas ou paridade parcial.

## Entregas e condição para encerrar cada fase

| Fase | Responsabilidade e pré-requisitos | Evidência obrigatória para encerrar |
|---|---|---|
| F1 | Após F0. P05, P18, P20, P48, ESTADO-*, FRT-09 e contratos de permissão de F10. Autoridade única de estado, comandos por família, seleção, edição, revisão, desfazer, cancelamento e recusas. | Mesmos eventos e valores efetivos nos dois alvos, transições, edição ativa, unidades, dez idiomas, ferramentas, presets e erros. Resultado tardio ou sem permissão não altera estado. |
| F2 | Com entradas qualificadas de F1. T2, P21, P51–52. | Bancada reproduzível separa legado, engagement e auto do MCP, peça, detalhe, quadro, memória e CPU por host. Não somar PRs, nem otimizar. |
| F3 | Com F1 e controles de F2. P02–04, P49, V-XY/TAB/MENU/CALC, FRT-01–08 e 10–15. | Pelo cliente, abrir exemplo, editar, calcular, visualizar, navegar, cancelar ou retomar, salvar cópia, reabrir e recalcular. Comandos acessíveis nos três layouts e dois alvos. Validar fluxo integrado antes de expandir. |
| F4 | Após contratos de F1 e amostra de F3. P01, P06–12, P50, V-REC, FRT-12–14 e 17–18. | Ler e reabrir versões, preservar identidade e arquivo, rascunhos v54, configurações, estoque, permissões, múltiplas abas, falha, interrupção e restauração. Verificar asm-auto e asm-new-auto com host autorizado em F8/F10. Sem alterar .ofcam. |
| F5 | Com F1/F4. P16–17, P21–34, V-IMP, FRT-16. | Cada uma das 18 operações e suas variantes com parâmetros, identidade, seleção, geometria, percurso, cancelamento e descarte tardio conferidos isoladamente contra a main. |
| F6 | Por família após F5 e para cada sequência completa. P19, P35–37, V-SIM/POS/EXTNC. | Igualdade em movimentos, limites, estoque, colisões, simulação, pós e G-code determinístico. Recusas e alertas intactos, inclusive retração. Sem envio a máquina. |
| F7 | Com as saídas verificadas. P14–15, P47 e P51–52. P53 só com novo SHA pertinente. | Cena, seleção, rotativo, gestos e perda da superfície por alvo. WebGPU e ausência ou falha do adaptador com backend qualificado. Preservar resultado e detalhe visível. |
| F8 | Com domínios qualificados. Adaptadores desktop e web, perfis isolados. | Cliente experimental inicia e recupera sessão, respeita limites de edição, leitura nos domínios incompletos. Simular apenas após recálculo e F6 de toda a sequência. |
| F9 | Após F8, por bancada. P13, P44 e telas das rotas anteriores. | Paridade de funções, campos, condições, atalhos, traduções, layouts, ações e erros sem controles fictícios. Refinamento visual não essencial fica separado. |
| F10 | Contratos de F1 e hosts de F8. P38–43, P54, V-IA/CAD/FICHA. | Serviços, SDK, plugins executáveis WASM, Setup Sheet, legado, permissões, catálogo, MCP, impressão, CPS e SolidCraft verificados por edição. Catálogo de produção inativo. Seguir [decisão](EXECUCAO.md#decisões-de-continuidade-e-plugins). |
| F11 | Integração de F1–10 e P45. Retomar G0.3–7 em todas as edições. | 100% das variantes aplicáveis conciliadas, zero órfãos, regressões ou recusas faltantes. Suítes completas, revisão independente, uso real, acessibilidade, teclados, IME, caneta, Android/iPad físicos, desktop, instalação, origem, atualização offline, reinício, recuperação e retorno. |
| F12 | Só após F11 e decisão expressa. P46. | Registrar decisão e reversão ensaiada por canal. Sem autorização de distribuição, manter Tauri, PWA e portátil existentes. |

P55, integração nova com OficinaCAD, fica fora da #131. A indicação histórica F13 é apenas reserva.
