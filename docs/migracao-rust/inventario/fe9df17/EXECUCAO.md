# #131 · Registro da execução experimental

[Arquitetura compartilhada desktop e web/PWA](ALVOS.md) · [Issue](https://github.com/gitalexcampos/oficina-cam/issues/131) · [Histórico da matriz](README.md) · [Arquivos](ARQUIVOS-F0.md) · [Controles](CONTROLES-F0.md) · [DOM](DOM-F0.md) · [Capturas do portátil](CAPTURAS-F0.md) · [Plugins na web](PLUGINS-F0.md) · [Backlog](BACKLOG.md)

## Tela · Etapa T2, tablet · 02/01/2027

`8f9f6cee` e `8a3caa33`, trazidos da frente da tela sem mudança. [Divergências](TELA-PLANO.md). Uma só montagem para os
dois sentidos, com o estado e os comandos do clássico: abas, faixa, menus, atalhos com arrasto, gaveta do projeto, cena,
painel e barra de estado. Nenhuma lógica de cálculo mudou. Feita em Sonnet 5.6, esforço médio.

Na cópia da frente passaram a F3 na web nos três formatos, os testes do cliente e dos idiomas, um por vez, e a
comparação do editor inteiro em paisagem. Em paralelo, os testes do cliente caíram duas vezes com `0xC0000005`. Na
junção, o cliente compila com a F1 da etapa F no Windows. Nada mais foi repetido.

O retrato tem prioridade baixa, a pedido do mantenedor. "Recalcular operações" continua visível com tudo calculado,
porque a F3 usa o botão nesse estado. Fica para a T3. Não houve teste em aparelho físico nem da F3 no Windows.

## Tela · Etapa T1, formato clássico · 02/01/2027

De `5099ec81` a `6d45a21a`, trazidos da frente da tela sem mudança. [Plano, áreas e divergências](TELA-PLANO.md).
Cabeçalho, abas, faixa, navegador, cena, painel do Faceamento com quatro abas, rodapé e barra de estado na organização
antiga. Nenhuma lógica de cálculo mudou. Feita em Opus 5.6, esforço alto.

Na cópia da frente passaram os testes do cliente no Windows, o roteiro F3 na web no clássico e nos dois sentidos do
tablet, e a comparação do editor inteiro em quatro resoluções. O clássico falhou na primeira rodada por perder o foco
na troca de formato. Corrigido, só ele foi repetido. Na junção, o cliente compila com a etapa D no Windows.

Não foram repetidos depois disso os tablets na web, os idiomas e os testes da biblioteca. A janela do Windows não foi
aberta à mão. `edit_tab_and_calculate` e `reopen_saved_face` não rodaram. No Faceamento só diâmetro e número de cortes
mudam. O resto aparece desabilitado até receber os comandos.

## Frentes em paralelo e levantamentos de F6, F7 e F10 · 02/01/2027

Cada frente tem a sua cópia do repositório e arquivos exclusivos. Compila uma por vez, com uma trava comum.

| Frente | Branch | Execução | Situação |
|---|---|---|---|
| F5, operações | `experiment/131-rust-paridade` | Claude Code, Opus 5.6, esforço alto | A a E e F1 concluídas |
| Tela igual à antiga | `experiment/131-tela`, só local | Claude Code, Sonnet 5.6, esforço médio | Clássico e tablet juntos |
| Começo da F6 | `experiment/131-f6`, só local | Codex, `gpt-6.3-astra`, esforço alto | Etapas 1 e 3 a 9 em bancada, as três últimas à espera de revisão |

Alex autorizou as duas frentes novas no mesmo dia. A coordenação confere cada entrega, pede a revisão independente,
faz os commits da F6 e junta tudo nesta branch.

Levantamentos só de leitura sobre `19ac43ac`, sem código e sem testes. Uma sessão leva de 1 a 2 h.

| Fase | Etapas | Sessões estimadas | Pode começar antes do fim da F5 |
|---|---:|---:|---|
| F6 | 22 | 34 | 1 a 15, com percursos gravados do aplicativo antigo |
| [F7](F7-LEVANTAMENTO.md) | 16 | 20 a 25 | 1 a 11 |
| [F10](F10-LEVANTAMENTO.md) | 13 | 20 ou mais | 1 a 8 |
| F8, F9 sem a tela e F11 | — | não medidas | — |

- **Saída de G-code.** O bloqueio geral é não existir emissor em Rust. `indexed/sequence.rs`, `face_host/client.rs` e
  `face_host/session.rs` informam `true` para porta-ferramenta e fixadores sem conferir. `eligible()` não serve como
  autorização. O escritor de NC fica restrito às provas até a matriz fechar.
- **CPS.** Os arquivos `.cps` são JavaScript, e o aplicativo antigo os executa em QuickJS. A regra de só WebAssembly vale
  para plugins. Para manter a paridade, a coordenação decidiu conservar um interpretador só para CPS, isolado como
  hoje. A escolha dele fica na etapa 20 da F6, com a licença conferida.
- **Falha gráfica.** Não foi encontrado no porte tratamento de perda do dispositivo ou da superfície. O aplicativo
  antigo restaura a cena ou desenha em 2D. Fica na F7.

## F5 · Etapa F, primeira entrega, Desbaste 2D geral · 02/01/2027

[Arquivos, limites, recusas, uso pela F2 e prova](F5-DESBASTE-2D.md).

Em `cb87b4e2`, `contours2d` com polígonos, arcos, ilhas, camadas, silhueta externa, fundo CAD e entradas e saídas. O
planejador restrito ao bolsão retangular foi apagado. O grupo novo `contours` tem 103 casos iguais no Windows e em
WASM, e os grupos ligados aos arquivos alterados também. Uma revisão independente aprovou, com dois ajustes conferidos
antes do commit.

Parede ativa, pontas abertas e entrada lateral seguem recusadas até a F2. Sem mudança em margens, `PlungeChoices`,
simulação de sequência, pós ou saída NC. Achados B57 e B58 no [backlog](BACKLOG.md#achados-na-etapa-f).

Próxima entrega F2 do [plano](F5-PLANO.md), em contexto novo. F5 aberta com as [pendências](F5-PENDENCIAS.md).

## F5 · Etapa E, entradas e saídas · 02/01/2027

[Arquivos, limites, uso pela etapa F e prova](F5-ENTRADAS-SAIDAS.md).

Em `30d1f9e9`, entradas e saídas ativas na gravação, nas linhas, nos encaixes, no perfil fechado, nos círculos e no
bolsão retangular. O grupo novo `leads` tem 2.295 casos iguais no Windows e em WASM. Uma revisão independente aprovou,
inclusive os dois ajustes que a etapa D deixou sem revisão, e conferiu as correções desta etapa antes do commit.

Superfícies, Adaptativo 3D e Adaptativo 2D com estratégia têm módulos próprios no JavaScript e seguem recusados com
entrada ativa, até as suas etapas. Sem mudança em margens, `PlungeChoices`, simulação de sequência, pós ou saída NC.
Achado B56 no [backlog](BACKLOG.md#achado-na-etapa-e).

Próxima etapa F do [plano](F5-PLANO.md), em contexto novo. F5 aberta com as [pendências](F5-PENDENCIAS.md).

## F5 · Etapa D, perfil fechado do Contorno 2D · 02/01/2027

[Arquivos, limites, uso pela etapa E e prova](F5-PERFIL-FECHADO.md).

Em `8bcc2fca`, silhueta, faces, cavidade, perfil CAD e desenho não circular, com compensação, guias, passes, rampa
contínua e as fresas especiais. Iguais no Windows e em WASM: `closed` 141, `planar` 215, `lines` 226, `holes` 370 e
`surface` 225. Passaram 13 testes do editor e 3.200 pedidos aleatórios no Windows. Uma revisão independente aprovou.
Os dois ajustes pequenos que ela sugeriu entraram depois e foram provados sem nova revisão.

Não foram repetidos os painéis, `native/ui`, os demais grupos nem as provas dos 22 pedidos. Achados B53 a B55 no
[backlog](BACKLOG.md#achados-na-etapa-d). Sem mudança em margens, simulação de sequência, pós ou saída NC.

Próxima etapa E do [plano](F5-PLANO.md), em contexto novo por decisão de Alex. F5 aberta com as
[pendências](F5-PENDENCIAS.md).

## F5 · Etapas B e C, 2D curtos e regiões de usinagem · 02/01/2027

[Arquivos, uso pelas próximas etapas e prova](F5-REGIOES.md).

Em `1d462b28`, gravação e contorno por linhas com fresa toroidal, cônica, boleadora e de forma, macho do rabo de
andorinha em dois programas e lateral de forma. Em `6bb0d04d`, área por faces, silhueta e cavidade no faceamento e na
grade fixa do desbaste e do paralelo, com o campo `area`.

Com o código final da C, `area` 1.025, `setup` 486, `surface` 225, `planar` 215, `lines` 226, `holes` 370 e `pockets`
129 saem iguais no Windows e em WASM. Os quatro últimos foram repetidos nos dois alvos pela coordenação, na
integração. Passaram 112 testes do módulo de usinagem, 30 de cliente, editor e faceamento e 11 de
`native/tests/face.rs`. Uma revisão independente por entrega, as duas aprovadas. A da C trocou campos em 14.500
pedidos, sem aceitação a mais nem percurso diferente.

Não foram repetidos os painéis, os grupos `selection`, `step`, `assembly`, `indexed`, `rotary` e `leads`, nem as
provas longas. Achados de B46 em diante no
[backlog](BACKLOG.md#achados-nas-etapas-b-e-c). Sem mudança em margens, simulação de sequência, pós ou saída NC.

## F5 · Etapa A, ponte para `cam-core` e alturas do 2D · 02/01/2027

Em `46fd29e6`, a [ponte](F5-PONTE.md) dá ao porte as funções do núcleo que o JavaScript chama por WASM. 1.404.700
chamadas gravadas do aplicativo antigo saem iguais no Windows e em WASM. O WASM do `cam-core` conserva os bytes.
Revisões 1, 2 e 3 encerradas quanto ao acesso.

Em `ff764cc1979721fcca7e3a887dbc894270c15036`, o faceamento e `contours2d` devolvem as
[alturas da referência](F5-PONTE.md#alturas-do-faceamento-e-do-2d-b38), e `leads` desligado é aceito. Foi corrigida uma
troca de camada que saía diferente sem aviso. Iguais nos dois alvos: `setup` 486, `pockets` 129, `planar` 215,
`surface` 225, `holes` 370 e 245 pedidos de `leads`. Passaram 42 testes dirigidos da biblioteca. Uma revisão
independente por entrega, com as condições atendidas.

Depois da recusa de haste inválida em `contours2d`, último ajuste, só `pockets` e `leads` foram repetidos. `setup` é
anterior também à recusa de `leads` nulo nos módulos 2D, que não atende o faceamento. Na integração a coordenação
rodou no Edge, com o código final, os painéis `interrupt`, `face-limits` e `stock-face`, e corrigiu em `panels.mjs` a
leitura de campos ausentes. Não foram repetidos os demais painéis, o roteiro do editor, os grupos `selection`, `step`,
`assembly`, `indexed` e `rotary`, nem as provas longas. Achados de B42 a B45 no [backlog](BACKLOG.md#achados-na-etapa-a).
Sem mudança em margens, simulação de sequência, pós ou saída NC.

Próximas etapas B e C do [plano](F5-PLANO.md). F5 aberta com as [pendências](F5-PENDENCIAS.md).

## F5 · B26, B24 e B25, grade fixa e números · 02/01/2027

Em `28304686b217e65fdc5cdd460bce3591980ed872`, [provas, medição e limites](F5-GRADE-FIXA.md). A grade fixa devolve
alturas e ligações como o JavaScript, os empates raros arredondam igual e `tan`, `acos` e `atan2` têm os mesmos bits
nos dois alvos. Uma varredura aleatória achou e fechou B37, na crista. Passaram 1.571 comparações por alvo, Windows
e WASM, com duas revisões independentes. Não foram repetidos os painéis, o editor completo nem as provas longas da
biblioteca após os últimos ajustes. Achados de B37 a B41 no [backlog](BACKLOG.md#achados-na-grade-fixa). Sem mudança
em margens, simulação de sequência, pós ou saída NC.

Próximo teste com as alturas do faceamento e do 2D (B38), necessárias antes de F7. F5 aberta com as
[pendências](F5-PENDENCIAS.md). A ordem das próximas etapas está no [plano](F5-PLANO.md), com 35 sessões previstas.

## F5 · P33, posições salvas no painel 3+1 · 02/01/2027

Em `26de22059521ca833fd3b85ae91eac786920b57c`, [provas e limites](F5-POSICOES.md) e [dados](F5-POSICOES-DADOS.json).
Mudança de máquina, fixação, bloco e orientação trata as posições A e B como no app antigo. Por alvo, 28 roteiros
novos com 148 estados e os 80 anteriores do painel. Quatro cancelamentos reais no Edge. A revisão independente
apontou quatro defeitos do porte, já corrigidos. Não foram repetidos os 80 anteriores após o último ajuste de
posição de um botão, a comparação do cálculo em WASM nem as demais baterias. Cinco achados no
[backlog](BACKLOG.md#achados-na-sequência-31), de B32 a B36. Sem mudança em margens, simulação ou saída NC.

Próximo teste de P31 com as alturas de entrada e retração da grade fixa (B26) e, depois, B25. F5 aberta com as
[pendências](F5-PENDENCIAS.md).

## F5 · P24 e P31, os 22 pedidos resolvidos no editor · 02/01/2027

Em `72cd8ec296a1ae59a88b4b35a1927fd9abfde149`, [decisões, regras, provas e limites](F5-LIBERADOS.md)
e [dados](F5-LIBERADOS-DADOS.json). Os [22 que Alex havia adiado](BACKLOG.md#f5-22) são calculados no
editor Windows e no Edge, dez pares de círculos e doze desbastes. Passaram os 104 testes da biblioteca,
os dois roteiros do editor Windows, 448 comparações com o JavaScript por alvo e os dois roteiros do Edge.
Alex aprovou os círculos sem esperar a segunda rodada da revisão independente, por julgar que já estavam
muito bem testados. Ela ficou parcial, sem defeito encontrado e sem parecer final. A dos desbastes foi
favorável, com as correções aplicadas. Simulação da sequência, pós, exportação, B20 e B22 sem mudança.

Oito achados novos no [backlog](BACKLOG.md#achados-ao-resolver-os-22), de B24 a B31. O Claude Code passou a
coordenar a migração, conforme o [AGENTS.md](../../../../AGENTS.md). Próximo teste de P33 com revalidação
das posições após edição no painel 3+1. F5 aberta com as [pendências](F5-PENDENCIAS.md).

## F5 · P25 e P30, lados explícitos na montagem · 02/01/2027

Em `9d2194bb452b6600573439fe8f3d3318c583386f`, [provas](F5-MONTAGEM-LADOS.md)
e [dados](F5-MONTAGEM-LADOS-DADOS.json). Dez roteiros novos e dez de
regressão por alvo. Em 36 estados, o painel conservou as escolhas
verificáveis e exigiu revisão nas perdas totais e parciais.
Sem habilitar percurso de chanfro STEP. Próximo teste de P33 com
revalidação das posições após edição no painel 3+1. F5 aberta com as
[pendências](F5-PENDENCIAS.md) e os [22 adiados](BACKLOG.md#f5-22).

## F5 · P30, cópias e furos na montagem · 02/01/2027

Em `f38deedba00794d0125a08ae7436416808d61920`, [provas](F5-MONTAGEM-COPIAS.md)
e [dados](F5-MONTAGEM-COPIAS-DADOS.json). Dez cenários novos e 20 de
regressão por alvo. Os 78 estados da bateria de cópias confirmaram
também o descarte na reutilização do identificador em posição idêntica.
Sem habilitar cálculo de montagem. Próximo teste de P30 com P25 em
seleções explícitas de chanfro. Permanecem as [pendências](F5-PENDENCIAS.md),
as cinco revisões e os [22 adiados](BACKLOG.md#f5-22). F5 aberta.

## F5 · P17, referências geométricas do zero STEP · 02/01/2027

Em `decdef09c44ab55ee37b2a7021cb408733cacd6b`, [cinco tipos de ponto](F5-ZERO-PONTOS.md)
e [dados](F5-ZERO-PONTOS-DADOS.json). Passaram os 11 testes nativos.
No Windows e no Edge, dez reaberturas com dois cálculos cada e dez
recusas adicionais. Com os 79 cenários anteriores são 99 por alvo,
45 válidos e 54 bloqueados como previsto. O Edge recusou também oito
respostas adulteradas. Próximo teste de montagem em P30 com mudança
de instância. Permanecem as [pendências da F5](F5-PENDENCIAS.md)
e os [22 adiados](BACKLOG.md#f5-22). Sem passagem a F6.

## F5 · P17, reabertura de furação após giro STEP · 02/01/2027

Em `0f335f5996c5097b51e4c736d139ab15b3569b98`, [provas do giro em Z](F5-ZERO-GIRO.md)
e [dados](F5-ZERO-GIRO-DADOS.json). Vinte cenários por alvo, dez
recusas e 20 resultados comparados nos demais. Passaram os nove
testes nativos e as regressões de zero no Edge. A peça importada e
a peça orientada continuam distintas. Próximo teste de P17 por tipo
de ponto geométrico no STEP. [Pendências](F5-PENDENCIAS.md) e
[22 adiados](BACKLOG.md#f5-22) preservados. F5 permanece aberta.

## F5 · P17, reabertura com zero em malha · 02/01/2027

Em `ca8cc0f8286fa13c3689ffeb0c798c35e7305bce`, [provas](F5-ZERO-MALHA.md)
e [dados](F5-ZERO-MALHA-DADOS.json). Windows e Edge confirmaram a
reabertura em 59 cenários por alvo, 50 respostas, 100 pontos e 34 recusas.
A divergência de malha de `6704cac1` foi resolvida no painel de furação.
Quatro respostas alteradas no Edge não geraram prévia. Mantidos os seis
arquivos locais e as [pendências da F5](F5-PENDENCIAS.md), inclusive os
22 adiados e as cinco revisões. Próximo teste de P17 em STEP transformado
com origem revista na peça atual. Sem passagem a F6.

## F5 · Regressão do painel final · 02/01/2027

Com o código de `6704cac1`, após as provas de `e0705090`, o executável de
`native34.log` passou nos cinco testes dirigidos de seleção em
`native35.out`. O painel `panel17` passou nos dez roteiros de seleção por
diâmetro de `edge-21.log`. Duas recusas de altura e nenhuma trajetória.
[Provas e reprodução](F5-LADOS-STEP.md#conferência-adicional-na-versão-final-do-painel).
Resultados de regressão sem novo aceite de operação. Não somar repetições
ao lote anterior. F5 segue aberta. Ver [próximos testes](F5-PENDENCIAS.md).

## F5 · P17 e P25, painel no Edge · 02/01/2027

Painel de `6704cac10de2fd4fcb802e5ea254f01ad48639ab`, cálculo já compilado de
`58056191d8c1c6b7ad2b6254a4a02d03666665e2`. [Registros](F5-ZERO-LADOS-DADOS.json)
e [reprodução](F5-LADOS-STEP.md). Em `artifacts/131/setup-9e2fa0a5`,
`panel17`, `edge-19.log` e `edge-20.log`. [P17](F5-ZERO-STEP.md) com 24 roteiros,
20 respostas, 14 recusas e dois controles de resposta indevida.
[P25](F5-LADOS-STEP.md) com dez roteiros, 185 cliques, 105 conferências
de seleção e nenhuma trajetória de chanfro STEP.
Mais 61 roteiros de regressão no Edge com 90 respostas e 45 recusas,
além de um controle de resposta indevida de chanfro. Conferidos os registros
históricos de XYZ e arestas com os dois verificadores locais.

O painel foi gerado na árvore isolada. Os 462 arquivos rastreados examinados
conferem com `6704cac1` em `native/ui/{src,tests,examples}`,
`native/project/src`, `cam-core/src`, nos três manifestos Cargo e nos
arquivos de bloqueio de dependências dos dois módulos nativos.
As três fontes avulsas de P24 estão ausentes da cópia. A compilação
de um processo em `operation17.log` usou o destino existente e terminou em 41,65 s.
O ensaio anterior interrompido em `operation16.log` permanece arquivado.

Continuam abertos o furo por malha sem fonte declarada, as 12 atribuições
de lado por inferência geométrica e o cálculo de chanfro STEP. Essas lacunas
são separadas dos [22 adiados](BACKLOG.md#f5-22) e de P32.
Próximas comparações em [F5-PENDENCIAS](F5-PENDENCIAS.md). Em P17,
usar as provas de malha do JS, incluindo os controles negativos e a
distinção de STEP inválido. Em P25, manter pendente a projeção da revisão 2.
Verificar os recursos compartilhados antes de qualquer nova compilação.
Sem passagem a F6, publicação ou usinagem.

## F5 · P25, escolha por aresta no Windows · 02/01/2027

[Escopo e registros](F5-LADOS-STEP.md) em `6704cac10de2fd4fcb802e5ea254f01ad48639ab`.
Passaram os nove testes do painel nativo em `native33.out`, incluindo as
regressões de G54 e de revogação por margem. Com o aviso de conferência
da seleção pendente passaram novamente os dois testes específicos em
`native34.out`. A prova JS de 12 lados nas duas peças fica registrada
separadamente. Nenhum deles foi computado automaticamente pelo Rust.
O próximo teste usa `step-zero` e `step-sides` no Edge. Evitar compilação
concorrente. F5 permanece aberta. Manter as revisões e os 22 adiados.

## F5 · P17, conferência nativa do zero STEP · 02/01/2027

[Prova parcial e comandos](F5-ZERO-STEP.md) em `7b98a195a76c64c0da16b689029f9b714cf0c608`.
Passaram os três testes nativos em `windows-32.log`. Em 24 roteiros de
reabertura, 20 respostas em dez roteiros, 13 recusas de referência inválida e
uma diferença aberta de P17 na identificação de furos da malha sem fonte STEP.
O código impede aceitar o zero antigo após troca de raio sem mudar o centro.

O disco compartilhado esgotou durante a primeira tentativa WASM.
Interrompida apenas a compilação isolada de P17. Sem limpeza.
O próximo teste é o painel no Edge com os dois controles negativos de
resposta. Falta a prova web até haver registro específico. F5 permanece
aberta com os [22 adiados](BACKLOG.md#f5-22) e as outras pendências.

## F5 · V-IMP, vínculo manual e alturas · 02/01/2027

Código `d7bb182ef0316aff16506d11d1128470c88cfcf1`. [Registro e comandos](F5-ARESTAS.md#vínculo-do-lado-e-conflito-de-altura),
[dados](F5-VINCULOS-DADOS.json) e `panel15` em `artifacts/131/setup-9e2fa0a5`.
Dez roteiros extras por alvo, 90 conferências de seleção, dez recusas de
altura com legenda visível nos dez idiomas e zero trajetórias. Preservada
a falha inicial na comparação entre mensagem interna e texto traduzido.
Passaram a causa interna e o texto do painel em Windows e Edge/WASM.

F5 aberta. [Próximas verificações](F5-PENDENCIAS.md) incluem P17 ao
reabrir um setup com origem geométrica diferente e P25 com o lado automático.
Continuam as cinco revisões e os [22 casos adiados](BACKLOG.md#f5-22).
Nenhuma autorização de saída ou passagem a F6.

## F5 · V-IMP, seleção de arestas em STEP · 02/01/2027

Código `58056191d8c1c6b7ad2b6254a4a02d03666665e2`. [Escopo e reprodução](F5-ARESTAS.md) e
[dados](F5-ARESTAS-DADOS.json). O painel de Chanfro 2D recebeu 21 cenários
por alvo no Windows e no Edge/WASM. Foram 151 conferências de estado, dez
recusas por ambiguidade e dez por falta de cálculo STEP. Sem trajetória.
O controle negativo do worker foi bloqueado. Regressões de 14 cenários de
faces e 12 de montagem nos dois alvos. Artefatos em
`artifacts/131/setup-9e2fa0a5`, módulos em `panel14`.

F5 permanece aberta no [recorte vigente](BACKLOG.md#f5-22).
[Próximas comparações](F5-PENDENCIAS.md) incluem a extensão de uma aresta
com lado manual para cadeia, o lado automático e a origem do setup P17.
Continuam sem aceite o cálculo desse chanfro, as reaberturas adaptativas
de P32 e as frentes com revisão pendente. Não iniciar F6.
O espaço livre em C chegou a 1,26 GiB durante a compilação e se recuperou
sem limpeza. Verificar espaço, cota e destino antes de outro lote de compilação.

## F5 · Ângulos de passe e prévia na reabertura · 02/01/2027

Código `de788893ea7f80cd6833031e7787db607a1c343f`. [Prova de P32](F5-PASSES.md)
e [dados de reabertura](F5-PASSES-DADOS.json). Passaram os 30 cálculos
em malha fixa com 6.075 pontos e dez recusas de ângulo em cada alvo.
Corrigido o reaproveitamento da prévia antiga na edição de paralelo.
No Windows, mais 12 testes do controlador de programa. O lançador da prova
conjunta no Edge ficou retido após gerar os registros. Usar as quatro
repetições independentes que terminaram com código zero em
`artifacts/131/setup-9e2fa0a5/edge-15-*.log`, com `panel13`.

[Pendências por rota e fase](F5-PENDENCIAS.md). Manter os 22 adiados e,
separadamente, dez reaberturas em adaptativo referentes a quatro resultados
distintos do paralelo. A guarda da prévia foi comprovada e o cálculo
adaptativo segue indisponível. F5 continua aberta. Não prosseguir a F6.
Preservar B20, B22, as cinco revisões e o bloqueio de saída.

```powershell
node tests/parity/f5-passes-check.mjs --local
node tests/parity/f5-faces-check.mjs --local
node tests/parity/f5-xyz-check.mjs --local
node tests/parity/f5-scope.mjs
```

A conferência estática dos 22 não dispara cálculos. As provas usam uma
extração do código aprovado, sem os seis arquivos locais de P24.
Manifesto em `artifacts/131/f5-recheck-74df0df9/evidence/p24-v4.sha256.txt`.
Restavam cerca de 5,8 GiB em C. Antes de nova compilação, verificar
destinos, cota compartilhada e espaço, sem limpeza automática.
Próxima frente independente em V-IMP e P25, seleção de cadeias e arestas
de chanfro STEP a partir da origem identificada. Verificar a extração da peça
única na comparação com `chamferPickTargets` antes de ligar o painel.
Não aceitar uma linha salva como fonte de uma curva.

## F5 · Seleção de faces em peça STEP · 02/01/2027

Em `28529be424d21cbb24fa6c17e413cdc342a9c4af`, [P16 parcial](F5-FACES.md).
Por alvo, 83 conferências de seleção e 83 de texto em 14 cenários. As nove
recusas de cálculo por faces continuam como limitação do Rust. No Edge,
a resposta positiva indevida também ficou sem prévia ou gravação.
Conferir `node tests/parity/f5-faces-check.mjs --local`, a prova XYZ anterior
e o registro estático `node tests/parity/f5-scope.mjs`. Evidências na
pasta `artifacts/131/setup-9e2fa0a5`, incluindo `panel12`. Restavam cerca de
6,7 GiB livres. Reavaliar espaço, destino e cota antes de recompilar.

Continuar em F5. Próximo lote independente em ângulos de passes sobre o
bloco inteiro, P32 com malha fixa. Preservar os 22 adiados, revisões e
limites documentados. Sem integração do cliente completo, F6 ou liberação.

## F5 · Painel XYZ de faceamento · 02/01/2027

Em `448d9ecd` e `18da7532`, [faceamento de bloco XYZ](F5-XYZ.md)
em dez idiomas. Windows egui e Edge/WASM compararam 102 resultados
e 11.040 pontos por alvo, mais 40 recusas. Houve recálculo, edição da
operação salva, cancelamento no Edge e regressão de altura STEP.
O [registro das cinco baterias](F5-XYZ-DADOS.json) inclui esses dois grupos
e três anteriores de furos. São 60 cenários, 231 resultados, 35.738 pontos e
79 recusas por alvo, por revisão, sem somar as repetições de regressão.

Conferir `node tests/parity/f5-xyz-check.mjs --local` e
`node tests/parity/f5-scope.mjs`. Os artefatos estão em `artifacts/131/setup-9e2fa0a5`.
Cerca de 7,1 GiB livres depois dos testes. Reavaliar antes de qualquer compilação.
Manter o manifesto dos seis arquivos de P24 e a árvore de testes isolada.

F5 aberta. Os [22 adiados](BACKLOG.md#f5-22) continuam sem aceite.
Não há nova autorização para as cinco revisões pendentes, B20 ou B22.
Ainda faltam a seleção geral de geometria e origem, variantes e integrações
de operação, montagem, 3+1 e rotativo, V-IMP e FRT-16. Próxima frente
independente, seleção inequívoca de geometria em P16 no domínio suportado.
Nenhuma sequência, saída NC ou etapa de F6 iniciada.

## F5 · Origem, margem e controlador de macho · 02/01/2027

[Provas de P17 e P27–29](F5-PROGRAMA-T.md#origem-g54-no-editor-de-furos) em
`0cc245b2`, `d4ae90a0` e `c4392152`. Por alvo, dez cenários novos de G54
com cinco linhas, vinte de controlador de macho e dez de confirmação de
desbaste nas operações vizinhas. Windows egui e Edge/WASM conferiram os
resultados e as recusas sem usar a saída de máquina. O seletor de controlador
se limita ao rascunho de macho em programas de furos XYZ. A integração com
o host, a biblioteca persistente e a seleção geral de pós ainda faltam.

Próximo lote independente de F5, controles de Faceamento P22 no painel XYZ.
Conservar a referência JS, o manifesto das seis fontes locais e a
[lista dos 22 adiamentos](BACKLOG.md#f5-22). Sem aceite desses casos ou mudança
das revisões técnicas. F5 aberta, F6 fechada para execução.

## F5 · T manual e biblioteca ativa do painel · 02/01/2027

Testados `58b110c3` e `5e4c23cf`. [Provas, comandos e limites](F5-PROGRAMA-T.md).
Em dez idiomas no Windows e Edge, 110 edições de T por alvo e dez cenários de
biblioteca por alvo. Passaram as regressões afetadas. Recusas e anulação da
autorização anterior verificadas. Sem troca de pós ao vivo no Rust ou gravação
de dados pessoais. Resta levar o programa ativo do host ao painel com a revisão
correta. Ainda faltam P16–17, variantes de P21–34, V-IMP e FRT-16 no conjunto.
A validação de F5 continua aberta. F6, saída de máquina e publicação seguem fechadas.
Os [22 casos adiados](BACKLOG.md#f5-22), B20, B22 e as cinco revisões permanecem.

## F5 · Programa e ferramentas · 02/01/2027

Após a decisão registrada em `9e2fa0a5`, testado `9df313ddb2afce2053bdd3811755d3adc2df0c1f`.
[Comandos, evidências e limites](F5-PROGRAMA-T.md). P27–29 e editor de programa.
Com cinco operações prévias, 110 trocas e 35 saídas novas de ensaio por alvo, uma recusa
de geometria da fresa e retorno a Editar em dez idiomas. Onze testes de estado, doze
do painel Windows e trinta cenários de regressão no Edge, além das duas interrupções.
As seis fontes locais foram comparadas com o manifesto e ficaram fora da compilação.
No fim das provas, cerca de 7,8 GiB livres em C. Reavaliar antes de compilar de novo.

Próximo passo independente em F5, conferir entrada de T manual e contexto do pós.
A conexão ao host completo, as variantes de geometria, as revisões 2, 3 e 4
e B20 seguem pendentes. As revisões 1 e 5 ligadas aos [22 adiados](BACKLOG.md#f5-22)
continuam sem integração. Não reabrir os cálculos adiados. B22 e a barreira de saída
permanecem. F6 ainda não começou.

## F5 retomada com escopo reduzido · 01/01/2027 às 23h52 BRT

A partir de `e387a258`, Alex autorizou continuar o restante do porte. A pausa anterior
permanece para os [22 casos individuais](BACKLOG.md#f5-22). Os dez pares P24 e os doze
desbastes P31 continuam recusados, sem integração das propostas. São 11 de 33 comprovados
no histórico, com [nove diagnósticos](F5-DIAGNOSTICO-P24.md) e [duas hélices](F5-HELICES-EDITOR.md)
no editor. Nenhum dos 22 ganhou aceite. A [triagem das dependências](FASES.md)
mantém F5 aberta. Próximo lote independente em programa, biblioteca e número de ferramenta.

Conferir com `node tests/parity/f5-scope.mjs`. O teste cruza a lista com as observações
congeladas, sem executar cálculos, selecionar testes de produto ou conceder autorização.
Preservar o JS `fe9df17`, os seis arquivos locais de P24 e todas as provas anteriores.

## F5 pausada por solicitação de Alex · 01/01/2027 · duas comparações experimentais

Alex, responsável pelo projeto, autorizou as duas comparações experimentais
mantendo as proteções. Seguimos a sequência condicional dos pedidos
[P31](p24-p31-c64a2453/recebido/P31.md) e [P24 2A](p24-p31-c64a2453/recebido/P24-2A.md)
depois da igualdade inicial. Três especialistas revisaram os métodos e os
limites. Sem autorização de integração. **Pausa para preservar a cota.**
Não retomar sem nova orientação. F5 aberta, 11/33 comprovados, 0/22 novos
aceites no editor. Restam 12 desbastes, seis pares 2A e quatro pares 2B.
B20, B22 e a barreira de exportação continuam em vigor.

- Base arquivada `49c98a0d`, JS `fe9df17`. Os seis arquivos de P24 do
  checkout foram preservados por hash e ficaram fora das compilações.
  Usar somente a base arquivada para reprodução.
- `6089ac29` confirmou em bancada os 176 componentes de altura de `x+flat`
  e os 5.596 números nos 12 campos de `multiple`. Em `63f74938`, ambas
  as sequências condicionais terminaram sem divergência na comparação.
- [P31](../../../../tests/parity/f5-link-first.mjs) usou o núcleo original
  `link.rs` em WASM no Node, com grade nova por pedido e faixas da referência.
  JS escalar com `OFICINA_LINK_JS=1`, sem reutilizar alturas no cálculo.
  As 888 duplas coincidiram por bits, com 12 inicializações e 876 ligações.
  Houve 2.985.184 consultas de grade. Falta provar geração das linhas,
  contatos, cobertura, movimentos e integridade de uma resposta adaptativa.
- [P24](../../../../tests/parity/f5-pair-first.rs) reconstruiu em teste
  privado no Windows as seis variantes com as primitivas Rust, mantendo a
  recusa pública antes e depois. As 7.064 visitas e os 31.891 números da
  [projeção](../../../../tests/parity/f5-pair-first.mjs) coincidiram,
  inclusive dois zeros negativos de `tabs`. Campos de geometria, níveis e
  guias foram reconstruídos. Tamanho e lado vieram do pedido. Metadados de
  malha usam o esquema do ramo de perfis externos. Sem aceitação do planejador.
- `a742eeab` preserva o [verificador de grade](../../../../tests/parity/f5-band-grid.rs)
  independente e os [controles JS](../../../../tests/parity/f5-band-grid.mjs).
  Passaram no Windows 888 faixas, 7.026 pontos, seis limiares de nível com
  vizinhos e 12 controles de rotação. Recusadas omissões, repetição, posição
  fora da grade, G54 divergente, nível inferior e colapso de faixas.
  É um teste de posição e nível, sem poder de aprovar percurso.
- A [medição dos seis pares](../../../../tests/parity/f5-pair-room.mjs)
  executada em memória com o import relativo à raiz conferiu 7.024 arestas
  internas às 40 linhas. **2.327 visitas excedem o teto bruto de 4 µm**.
  Maior excesso aproximado de 3,366 × 10⁻¹² µm. Distância mínima desses
  pontos à fronteira da célula decimal de 0,0056458 µm. Não foi adotada
  tolerância, movido um ponto ou testada a mudança de representação.
  Permanecem as questões de rampas, guias, transições e os quatro 2B.

Evidências locais em `artifacts/131/first-49c98a0d`. Usados Cargo offline
com destino `target` nessa pasta e ambiente de [F5](F5-HELICES-EDITOR.md#reprodução).
WASM `oficina_cam_core.wasm` SHA-256
`97f455ca8f87e6b518345fd557bf2d7de3b72c642966351af8b584d0499af9e1`.
Executado `node tests/parity/f5-link-first.mjs sequence`.
Na cópia extraída, o módulo `f5_pair_first` foi incluído apenas em
`cfg(all(test, not(target_arch = "wasm32")))` no fim de `circle.rs`,
com `#[path = "f5_pair_first.rs"]` e a sonda JS no mesmo caminho relativo
da árvore. Teste de biblioteca `conditional_pair_sequence`.
O teste separado `f5_band_grid.rs` foi copiado para `native/project/tests`,
com `F5_GRID_ROOT` apontando à raiz e `F5_GRID_REFERENCE` ao controle JS.
Sem nova validação no editor Windows ou no Edge, máquina física ou publicação.

| Registro | SHA-256 |
|---|---|
| `link-first.jsonl` | `12c1b6f54e2a1a22bc57950f0d0260aea845c9575c2524ac3e4f95924280894f` |
| `pair-01.log` | `bdd8b1b4cdb26b4e047723ae9be44d9c740757d7ef5ee4c2fe570d022cf50131` |
| `link-seq-01.jsonl` | `92abbc65630c73e1a06179ea7db1a8ce11f862435dc07d4b90910dca0586ec86` |
| `pair-seq-01.log` | `bfce51412935ca20d66231c37723b2b1772047eb68f07ee59bff0fafaa286122` |
| `grid-01.log` | `709e437daafd52c577139b80c1869e85e1ce325afc810aed270bd4ec2398da42` |

## F5 em andamento · 01/01/2027 · resposta de desbaste e folga entre pontos

Base `1be555f5`. [Pareceres especializados, reprodução e limites](F5-RESPOSTA-1be555f5.md).

- [x] `86cfa820` impede salvar como desbaste adaptativo uma resposta de
  sucesso incompatível com o pedido. Na API do Edge, 12 → 0 gravações
  indevidas com resposta fixa e 12 → 0 sem a última faixa. No painel,
  12 recusas normais e 12 respostas trocadas sem prévia ou Salvar.
  Os 12 controles fixos coincidiram com o JS em Windows e Edge.
- [x] `5f9f2562` conferiu 5.056 arestas por representação no JS de 2B.
  Oito ocorrências finais ficariam ocultas se fossem testadas só as pontas.
- [ ] Revisões 1 e 5 em aberto. A proteção de estado não habilita percursos.
  Faltam 12 desbastes e dez pares. Permanecem 11/33 casos comprovados.
  Preservar os seis arquivos pendentes e o bloqueio de exportação.

## F5 em andamento · 01/01/2027 · prévia restaurada e limites P24/P31

Entrada em `74df0df9b6fc292e679026d62be67bc29d5a4947` com seis arquivos de P24
fora do commit, preservados por hash. [Evidências e reprodução](F5-CONTROLES-74df0df9.md).

- [x] `6f1917bf` reproduziu em Windows as 12 prévias de grade fixa graváveis
  sob parâmetros adaptativos. Três controles de círculo no editor Windows e
  no painel Edge confirmaram a perda de folga de B22 e o caso com guia.
- [x] `0500d8a7` corrigiu a invalidação em `program/edit.rs`. Quatro testes de
  estado e 12/12 por alvo pela API do editor Windows e Edge/WASM. Nenhuma
  prévia antiga na reabertura, Salvar recusado até recálculo, grade fixa
  preservada. A falha de integridade do trabalhador continua separada.
- [x] `8e72c9b2` conferiu 3.552 coordenadas, 96 empates e o efeito da ordem
  em 48 observações. Em ensaio isolado, 984 alterações de resposta escapam
  à verificação de estrutura da bancada. Reproduzidos os dois limiares de Z.
- [ ] Ambos os pareceres recebidos vetam a integração. A versão posterior
  de P24 está apenas na bancada. Revisões 1 e 5 pendentes para os cálculos.
  Preservar os controles e a recusa quando faltar demonstração. A primeira
  comparação de cada grupo depende do escopo autorizado pela manutenção CAM.

F5 aberta, 11/33 comprovados. Permanecem dez círculos P24 e doze desbastes
P31. Nenhum novo aceite de percurso. Sem saída, publicação ou passagem de fase.
Após comprovação técnica dos 22 nos dois alvos, registrar o checkpoint e
encerrar o contexto antes de iniciar outro lote. A passagem para F6 exige
fechamento formal da F5.

## F5 em andamento · 01/01/2027 · conferência das novas evidências P31

Entrada limpa `74078b33f5dceb9fa9cda77f547a62c0d0d8f91e`.
[Teste e dados](p24-p31-c64a2453/P31-CONFERENCIA-74078b33.md) em
`b63a7934bee8c0e5b38ad0defea8660173f9fb7b`. Cópia local do pacote
em `artifacts/131/P31-EVIDENCIAS-74078b33`. Node 24.21.0 no Windows.

- [x] Conferidos os 38 hashes, os 12 pedidos e os seis conjuntos distintos.
  Reproduzidos os logs de separação, bruto e fatores. As 876 travessias
  e as 876 entradas atendem ao limite de 500 µm no bruto nominal JS.
  Os 468 negativos de separação e 6.816 do bruto foram recusados.
- [x] `node --check` e teste de leitura de `f5-p31-evidence-74078b33.mjs`.
  Nas 36 ligações que divergiam, limite inferior mínimo de 517 µm.
  Em outras 66, ponto sob a fresa a cerca de 500,7 µm do topo intacto.
  Preservar a reserva da grade em cada etapa.
- [ ] [Revisão 1](p24-p31-c64a2453/REVISAO-1.md) pendente na manutenção CAM.
  Aguardar decisão sobre a reextração, o contrato de contato e o escopo do
  primeiro teste de alturas. Sem canal de parecer habilitado ou aprovação.

Nenhuma mudança funcional ou novo caso resolvido. Editor Windows e Edge/WASM
não executados. Permanecem as 22 divergências, a F5 aberta e a saída bloqueada.

## F5 em andamento · 01/01/2027 · dados de contato e alturas de P31

Base limpa `9c4094859c0ebe6b0c843e5a3737468bd171dff3`. [Teste, índice
e evidências de referência](p24-p31-c64a2453/P31-TESTEMUNHAS-9c409485.md)
em `363d195778cf3186bb7ef1f7bad29cb8d2c886e6`. Node 24.21.0 no Windows.
Cópia de π e DELTA preservados.

- [x] `node --check tests/parity/f5-p31-reference-witnesses.mjs` e
  conferência de leitura com as assinaturas da referência. Recuperados
  4.194 pontos testemunha em 5.582 contatos. Os outros 1.388 contatos
  mantêm testemunha nula. Arquivo local de consultas sob
  `artifacts/131/p31-reference-9c409485`.
- [x] 888 duplas de alturas JS conferidas e 876 travessias vinculadas
  ao simulador. 810 travessias dependem do bruto restante. A verificação
  de transferência do JS pede mais altura em 36 ligações, até 11 µm.
  As grades diferem. Isso não comprova colisão nem constitui prova exata.
- [ ] A revisão 1 deve definir o contrato de contato e autorizar o escopo
  da primeira comparação Rust de alturas em `x+flat`. Solicitar à bancada
  as testemunhas originais por face e trecho. Falta a prova independente
  exata do bruto.
- [ ] A manutenção CAM precisa decidir D1 e D2 em B22 e a revisão 5
  precisa delimitar a primeira prova de `multiple`. O acréscimo de 4 µm
  no gerador original não define uma tolerância para a sobra binária.

Sem integração, ensaio de novo percurso Rust ou reexecução da bateria
do editor. Mantidas as 22 divergências da matriz, F5 aberta e exportação
bloqueada. Não houve parecer de aprovação ou pedido externo.

## F5 em andamento · 01/01/2027 · correção numérica isolada

Base limpa `af404f31d41c517c845fb214e8357366dcfba8ea`. [Medições, hashes,
limites e reprodução](p24-p31-c64a2453/DELTA-af404f31.md) em
`48b0614e5283ba8cf955ef796ac285597c58d497`. Node 24.21.0. Sem Claude ou
modificação do pacote original. Os 84 arquivos conferem com o manifesto.

- [x] `f5-cone-proof-check.mjs`. Cópia local de `p31/segundo.mjs` com
  uma única correção na linha de π. O intervalo do raio nominal passou de
  0 para 1.999 inclusões completas em 1.999 geometrias. Alterou o resultado
  do controle radial sintético nas quatro ferramentas cônicas. Oito perfis
  de ferramenta inalterados. A correção não valida o conjunto de percursos.
- [x] `f5-circle-cap-check.mjs`. Medidos os dois tetos brutos nos seis
  casos JS de 2A. A classificação muda em 179 combinações de perfil
  e posição XY, com 2.327 ocorrências no total. A maior sobra na grade final foi
  inferior a 4,664109 µm. Nenhum critério alterado.
- [ ] Manutenção CAM e revisão 5 devem definir D1 e D2 em B22 e o escopo de
  `multiple`. A revisão 1 deve estabelecer o contrato de contato e a primeira
  prova de alturas em `x+flat`. Faltam as testemunhas integrais para o
  verificador corrigido e a segunda prova exata do bruto.

Sem código de produto alterado, geração de candidatos Rust, habilitação
de prévia ou exportação. Não repetimos os testes anteriores do editor.
Permanecem 22 pendências da matriz, B20 e F5 aberta.

## F5 em andamento · 01/01/2027 · segunda resposta sobre os 22 casos

Entrada limpa `c64a245324870ebc534b739e995deed028da4f33`. Revisão da
[prova local e dos registros](p24-p31-c64a2453/README.md) em
`bf12d818ddfcfd0569cddaeb7ca28e6204f9704e`. Pacote de 19h31 preservado
em `artifacts/131/p24-p31-c64a2453`, 84 hashes conferidos na origem e na
cópia. Quatro documentos, manifesto e 39 registros versionados. Nenhum
programa recebido foi executado. Alex pediu implementar os recortes que
recebessem aprovação técnica.

- [x] `node --check tests/parity/f5-evidence-c64a2453.mjs` e
  `node tests/parity/f5-evidence-c64a2453.mjs --windows`. No adaptador do
  editor Windows, dez recusas P24 e doze P31. Conferidas as contagens de
  7.066 movimentos nos seis casos de 2A e 876 ligações de P31. O log de
  215 testes dirigidos contém seis originais e 209 negativos.
- [x] `node tests/parity/f5-floor-edge.mjs --profile-regression` no Edge
  159.0.4402.78. Mesma assinatura da regressão de 53 cenários do painel
  WASM nos dez idiomas. Não foi testada a janela gráfica nativa.
- [ ] [Revisão 5](p24-p31-c64a2453/REVISAO-5.md). Registrar D1 e D2 em B22
  e delimitar a prova isolada de `multiple`. A proposta de 2B retirou a
  redução de margem. Três pedidos satisfazem a condição necessária de
  espaço, um não. Não aplicar sem 2A, D5, D3 quando pertinente e revisão
  específica.
- [ ] [Revisão 1](p24-p31-c64a2453/REVISAO-1.md). Delimitar o contrato
  de contato e a prova de alturas em `x+flat`. Conferir o cone com uma
  segunda prova válida e o bruto com verificação exata independente.

Os pedidos ficaram registrados localmente. Não há decisão de manutenção
ou autorização técnica para gerar candidatos. Nenhuma integração funcional,
nenhuma nova recusa automática, zero divergências encerradas neste incremento.
Restam 22 na matriz de 33. F5 aberta, B20 e exportação bloqueada.

## F5 em andamento · 01/01/2027 · propostas para os 22 casos

Entrada limpa `9d1e9125d7ee4ef8eb0b088deb00d1122309611a`. Alex pediu avaliar os
relatórios do Claude Code e implementar os lotes com aprovação aplicável.
[Verificação, arquivos e reprodução](p24-p31-9d1e9125/README.md) em
`6db422164b4974c733dd041d939f9840e78e23ac`. ZIP preservado sob `artifacts/131`.
Trinta hashes conferidos. Nenhum programa recebido foi executado.

- [x] `node tests/parity/f5-proposal-invariants.mjs` passou em Node 24.21.0.
  Mesmos XY e alturas declaradas, decisões opostas de continuidade no JS
  conforme a marca e o Z. Conferidas a conta de arredondamento em dois eixos
  e nove tangências horizontais com 18 controles adjacentes.
- [ ] [P24 2A](p24-p31-9d1e9125/REVISAO-5-2A.md). Seis variantes sem ajuste
  proposto. Aguardar B22 e revisão 5 sobre os pisos, o movimento efetivo
  e a autorização da primeira comparação dos dez candidatos sem ajuste.
- [ ] P24 2B. Quatro variantes com deslocamento. A redução de folga proposta
  conflita com as proteções vigentes. D5 ampliaria o domínio além do permitido.
  Manter bloqueado, com decisão de produto e revisão própria pendentes.
- [ ] [P31](p24-p31-9d1e9125/REVISAO-1-P31.md). Os 12 resultados de bancada
  não incluem no Rust as 876 ligações. A revisão 1 precisa resolver escopo,
  cobertura independente, tangência, limites de trabalho e cancelamento.

Os pedidos estão registrados localmente, sem parecer de aprovação funcional.
A revisão automática das gravações documentais e do teste de premissas não
decide a segurança de um cálculo. Os critérios de revisão precedem os testes
de integração no editor Windows e Edge. Nenhum candidato foi gerado.
Zero novas divergências encerradas. Permanecem 22 de 33, nove diagnósticos
e duas hélices já comprovados no editor, B20, F5 aberta e saída bloqueada.

## F5 em andamento · 01/01/2027 · nove diagnósticos P24

Entrada limpa `258d036498b22f15b95d52eba8c74137b83282fe`. Alex pediu prosseguir
com o plano do Claude Code. [Relatórios e hashes](p24-258d0364/README.md) em
`2fd918d14aa142bfb6cc12a7f319a12249c2c682`. [Provas, comandos, decisões e limites](F5-DIAGNOSTICO-P24.md).

- [x] Lote 1 em `aabb2c4316a3ebfa745b8d658ec7d0114276df65`. A edição permitida
  pela revisão automática só escolhe a mensagem após a guarda recusar. Nove erros
  iguais ao JS em Windows e Edge. Dez recusas genéricas e três controles preservados.
  100 cenários do painel e 53 de regressão por alvo. Nos 6.025 pares adicionais,
  nenhum novo aceite, 1.189 resultados inalterados, 4.298 recusas explicadas e
  538 genéricas. Controle adicional de três perfis preservado.
- [ ] Lote 2 sem implementação. A manutenção CAM precisa decidir em B22 sobre
  margens, igualdade, comparação da peça e garantia antes e depois de arredondar.
  Revisão 5 própria obrigatória antes de qualquer mudança no percurso.

**Restam 22 divergências da matriz inicial**. Dez pares P24 e doze desbastes
P31 pausados. Duas hélices comprovadas só no editor. B20 e demais bloqueios
preservados. F5 aberta, sem F6, liberação de saída ou publicação.

## F5 em andamento · 01/01/2027 · consulta de T do programa

Entrada limpa `6fecc7357e9cc02277f5fbc9bedf52abaff616f8`. Código local
`48eb92ea9cd3e32d8a82f28feb6046f423609a6a`. [Provas, comandos e limites](F5-FERRAMENTAS.md#numeração-t-no-programa-completo).
Onze transições do portátil e três decisões da biblioteca conferidas em Windows
e WASM no Edge. Cinco testes Rust passaram. A consulta mantém as operações
desmarcadas na ocupação e distingue os exemplos temporários do cadastro.
Sem mudança de interface, cálculo ou autorização de saída. A integração das trocas
depende da sequência completa que falta ao editor isolado e do aviso de T repetido.

Alex priorizou voltar aos 19 pares P24 depois deste lote. Conferir os requisitos
de B22 e revisão 5 com a evidência admissível. Os 12 desbastes continuam pausados.
Preservar as duas hélices só no editor e a exportação bloqueada. F5 aberta.

## F5 em andamento · 01/01/2027 · direção de produto para B22

Entrada limpa `bde044876ee9aa5279602b05e0e177e871b666b4`. Alex definiu a proteção
da [geometria nominal e do movimento completo](F5-TRANSFERENCIA.md#geometria-nominal-e-movimento-completo),
inclusive após o arredondamento. O parecer relatado não demonstra a segurança dos
dez aceites nem oferece mudança funcional admissível. Apenas registro documental,
sem recálculo ou reabertura dos 31 casos. B22 e revisão 5 continuam pendentes.
Prosseguir somente nos recortes independentes, com a exportação bloqueada.

## F5 em andamento · 01/01/2027 · seletor da operação e controles de furação

Por decisão de Alex, retomados os recortes independentes a partir de
`8c446a3b140413eafd0eabbb1e4da30caa92e23d`. Ordem aplicada após a seleção de peças
já entregue, com [provas, comandos e limites](F5-FERRAMENTAS.md).

- [x] `dc97871f4d96c663513cd727a586fb53fcb18aa4` · seletor de ferramentas da operação.
  Escolha pendente, filtro por contexto, vínculo por ID, validação do registro e montagem de faceamento.
- [x] `e5c35e39313254d18b04611393f2153b1954ae4c` · furação simples e profunda com
  fresa plana, Z seguro, retração e avanço axial. Escolha protegida local.
- [x] `04dbaabdf5c6563579805df9c2934e0e89c9875b` · reconfirmação após trocar
  macho, alargador ou escareador. O macho requer nova profundidade medida.
  Conferidos 162 cenários do componente Windows e 172 no Edge, incluindo regressões,
  dez idiomas. A comparação direta com o seletor do portátil cobriu 495 leituras.
- [ ] Próximo bloco de variantes com troca automática de ferramenta. Verificar a
  numeração T de exemplos e conflitos com as demais operações antes de integrar
  os outros tipos de broca e o alojamento cônico. O gerenciador completo continua pendente.

A pausa dos 19 círculos e dos 12 desbastes substitui a prioridade histórica indicada
abaixo. Preservar as duas hélices somente no editor, B20, B22, revisão 5 e todas as
negativas. F5 segue aberta e a exportação bloqueada. Sem atualização externa da issue.

## F5 em andamento · 01/01/2027 · verificação independente do material em P24

Entrada limpa `3540878524c4c6a22c2f86295146d251d28815ba` em `experiment/131-rust-paridade`.
[Proposta de bancada e pré-requisitos de revisão](F5-VERIFICACAO-MATERIAL.md).
A conferência documental localizou a diferença na decisão de vizinhança já registrada.
Os dez aceites do JS não têm trajetórias Rust correspondentes. Nas nove recusas falta
a paridade do diagnóstico. Não foi encontrado limite dimensional de produto que permita
julgar diferenças na peça final. Não há proposta funcional inédita admissível.

Apenas documentação. Sem recálculo ou alteração de código. Os 19 pares continuam
pendentes de B22 e revisão 5, com exportação bloqueada. Aguardar orientação antes de
qualquer novo ensaio. F5 aberta, sem início de outra frente.

## F5 em andamento · 01/01/2027 · clique nas peças da montagem fixa

Entrada limpa `43276fb7719de2ed4adb5c2541c1d04d74f6e98f`, código testado
`c54b5448c461dba32e787168dd9a7a7fedf47eac`. Referência `fe9df17bdc9875d3366f924650b79fb10d4da0c5`.

- [x] [P16 e P27–29, comando asm-pick-parts](F5-FUROS-STEP.md#clique-nas-peças-da-montagem-fixa).
  Doze cenários em egui nativo e WASM, dez idiomas. Com regressões, 113 cenários no
  Edge. Confirmada a entrada do portátil e verificado o destaque no mesmo projeto
  no WASM. A falha ao remontar uma seleção vazia foi corrigida e retestada nos dois
  alvos. Comandos, hashes e limites no relatório. Sem cálculo de montagem.
- [ ] Alex priorizou em seguida os 19 pares P24, antes do seletor geral de ferramentas
  e das variantes e controles do editor. Esses blocos ficam em espera. Os 12 desbastes
  seguem pausados. Só estudar uma alternativa inédita admissível, sem repetir consultas
  nem alterações recusadas. Continuam obrigatórias B22 e a revisão 5. F5 aberta.
  Preservar as duas hélices restritas ao editor, as cinco negativas, B20 e o bloqueio de saída.

## F5 em andamento · 01/01/2027 · pausa de 31 casos e transferência

Entrada limpa `2d45cd01ac82bcc8d710d38d4954ad4a827b62ab` em `experiment/131-rust-paridade`.
Por decisão de Alex, [pausa dos 19 pares e 12 desbastes](F5-PAUSA-31.md).
Duas hélices comprovadas apenas no editor. A matriz histórica permanece intacta.
O registro consolida o parecer do Claude Máx das 15h35, os 90 cruzamentos já
conferidos, os limites da prova e os requisitos das revisões 1 e 5 e de B22.
Mantidas as cinco negativas, B20, inelegibilidade e exportação bloqueada.

Apenas documentação. Conferir vínculos, IDs da matriz e `git diff --check`.
Sem novos testes de usinagem, nova consulta externa, alteração funcional ou publicação.
Nenhum lote independente iniciado. Após verificação da parada pela Dot, retomar
em contexto novo. Próximo bloco sugerido em F5 é `asm-pick-parts` na montagem fixa.

## F5 em andamento · 01/01/2027 · especificação da validação de entrada P24

Entrada limpa `50b26f1d81d923240f54e9a79166dc5afc29e1fb`.
A [proposta técnica](F5-VALIDACAO-CIRCULOS.md) reúne as três etapas, a conferência
anterior em memória, as fontes e os critérios de aceite dos 19 pares. Nove pedidos
compartilham desenho e seleção, com seis aceites e três recusas no JS.

B22 aguarda definição da manutenção CAM. A revisão 5 continua vigente. Não há alteração
funcional inédita admissível para encaminhar. Lote documental, sem nova execução de
cálculos ou testes de usinagem. Para inspecionar este lote, usar
`node scripts/security/changes.mjs 50b26f1d81d923240f54e9a79166dc5afc29e1fb <SHA-documental>`.
A inspeção local não aprova a lógica de segurança. F5 aberta, 31 pendências e exportação bloqueada.

## F5 em andamento · 01/01/2027 · equivalência da peça nos 19 pares P24

Entrada limpa `509deafb77a22e190a3ee19524d155f7ab87d24c`. O [novo critério de produto](F5-TRANSFERENCIA.md#critério-de-produto-para-os-19-pares-p24)
dispensa a correspondência ponto a ponto só nos 19 pares da matriz. Para os dez
aceites, a recusa antecede a montagem do percurso. Nas nove recusas continua faltando
a causa correta. A [decisão de segurança](F5-TRANSFERENCIA.md#bloqueio-anterior-à-geração-do-percurso)
permanece pendente. Nenhuma alteração da verificação foi solicitada ou aplicada.

Com os [binários e hashes de `29cf1c85`](F5-AVISO-CIRCULOS.md#testes-e-reprodução),
Node 24.21.0 e `node tests/parity/f5-profile-note-check.mjs`, conferidas 44 respostas
por alvo em Windows e WASM, por chamada direta e pelo editor. Os 19 pedidos retornaram
`unsupported planar context` e os três controles coincidiram com o JS.
SHA-256 `9d9c2a26c1e37b0b7304c727deb37328eb516d28cfbd7f84fb45753a5eb12f4e`.
Sem candidato para testar a peça resultante ou a segurança do percurso. F5 aberta,
31 pendências, sem liberação ou alteração da matriz.

## F5 em andamento · 01/01/2027 · parecer sobre os 19 pares após os avisos

Entrada limpa `62adaecbff101e0c594831e7f0b1107ad4ba1bfc`. Uma consulta em texto ao
Claude Opus 5.6 Máx, com resposta às 15h14 (UTC−3). O parecer retirou a hipótese de
distância inferior a 1 mm nas nove recusas. A [prova exata](F5-HELICES-EDITOR.md)
encontrou cinco. O Rust ainda recusa os 19 pares antes da verificação de vizinhos.
Não foi identificada alternativa independente que resolva a divergência de causa
nas nove recusas ou de resultado nos dez aceites.

| Grupo P24 | O que falta para retomar |
|---|---|
| 3 recusas por inclusão | A manutenção CAM precisa definir em que etapa avaliar a inclusão. O [aviso no painel](F5-AVISO-CIRCULOS.md) explica o primeiro ponto. A recusa bruta ainda tem causa diferente. |
| 6 recusas por distância positiva | A manutenção CAM precisa definir geometria, etapa e margem. Nas cordas medidas, os mínimos de `width`, `offset` e `allowance` ficam abaixo de 1 mm. Os de `below`, `diagonal-below` e `oblique-below` ficam acima. |
| 10 aceites da referência | Além da definição da manutenção em [B22](BACKLOG.md), a revisão de segurança precisa confirmar cada aceite. Conflito com a referência mantém o caso bloqueado e o resultado esperado intacto. |

A decisão da manutenção não revoga a negativa da [revisão 5](F5-REVISAO.md#cinco-decisões-de-revisão-pendentes).
Continuam exigidos o primeiro segmento, a causa e a mensagem das nove recusas.
Só após as decisões aplicáveis cabe repetir a [comparação integral no editor](F5-TRANSFERENCIA.md)
em Windows e WASM. Nenhuma nova tentativa de alteração, execução de testes ou liberação.
Registro documental apenas. F5 aberta com 19 pares e 12 desbastes pendentes e exportação bloqueada.

## F5 em andamento · 01/01/2027 · diagnóstico independente dos círculos

Entrada limpa `52e4a6812079b80f614dc27ef89e4b9a237e8394` em `experiment/131-rust-paridade`.
Código testado `29cf1c8523a948de76b0908f64732e399d7caaa9`. Referência
`fe9df17bdc9875d3366f924650b79fb10d4da0c5`. [Prova e reprodução](F5-AVISO-CIRCULOS.md).

- [x] O painel acrescenta a mensagem da referência em `profile-extra-crossing`,
  `profile-extra-tangent` e `profile-extra-nested` depois de registrar a recusa original.
  Dez idiomas, 46 cenários específicos e 53 de regressão por alvo. Foram mantidas as
  44 respostas de cálculo por plataforma. Passaram 39 testes nativos além dos painéis.
- [ ] Nenhum par encerrado. A recusa do planejador ainda antecede a causa da referência.
  Nos seis outros erros o primeiro ponto não prova a distância da corda reprovada.
  Os dez aceites dependem também da definição de margem em B22. Próxima comparação
  de P24 condicionada à revisão 5 e, nos aceites, à manutenção CAM. Sem mudança nas
  cinco negativas, nas duas hélices comprovadas ou nos 12 desbastes. F5 aberta.

## F5 em andamento · 01/01/2027 · duas hélices no editor experimental

Entrada limpa `28a766e59278899ef6e9c0a9a5703645bfe0d3de` em `experiment/131-rust-paridade`.
Referência `fe9df17bdc9875d3366f924650b79fb10d4da0c5`. [Provas, plano complementar,
hashes e comandos](F5-HELICES-EDITOR.md).

- [x] `stock-edit-adaptive3d-2` e `stock-edit-adaptive3d-5` em
  `741f7c522777ae0943133eae2f20e720ab5a1050`. A solução restrita ao piso de três paredes
  reproduziu as duas edições no editor normal, com oito trajetórias e 2.412 pontos,
  metadados completos, cancelamento, entrega tardia, recálculo e reabertura. Windows e
  Edge com 53 cenários cada, dez idiomas. Comparadores originais com 967 casos em
  Windows e WASM, mais 217 controles de limites. Sem elegibilidade de saída.
- [x] `a9a09b77af98b7c75ab83ee6fb737ec67582c156`. A prova exata de 426.158 pares
  de segmentos encontrou distância abaixo do raio em cinco das nove recusas.
  As quatro restantes impedem adotar essa hipótese como explicação geral.
- [ ] **31 divergências no editor.** A revisão 1 permanece necessária para o contrato
  de contato e certificados das três ferramentas nos 12 desbastes. Para os 19 pares,
  a revisão 5 e B22 condicionam a comparação de segurança e a integração.
  Próximo teste após decisão aplicável, com as entradas e controles preservados, é
  verificar os certificados com sobreposições ou o primeiro segmento e o diagnóstico
  dos perfis. B20 e as cinco negativas permanecem em vigor. Sem passagem a F6,
  alteração de main, legado, núcleo, publicação ou edição externa da #131.

## F5 em andamento · 01/01/2027 · lista de peças da operação em montagem fixa

Entrada limpa `19bcebe80634e7c42a0dab05f643e2963d7eb74f` em `experiment/131-rust-paridade`.
Referência `fe9df17bdc9875d3366f924650b79fb10d4da0c5`. Código testado
`7ecea66892ee9c2a5c5c918f2b3a68216a898025`.

- [x] [Lista de alvos e cópias, comandos e provas](F5-FUROS-STEP.md#lista-de-peças-a-usinar-na-montagem-fixa).
  Cinco operações de furo em montagem fixa, com descarte dos centros e da prévia
  ao trocar os alvos. Sete testes nativos passaram. No Edge, 91 cenários com 263
  comparações de estado em dez idiomas. Sem cálculo de montagem ou alteração no legado.
- [ ] **0/33 operações completas.** As duas [hélices](F5-GRADE-HELICES.md) ainda
  exigem a revisão 2 para consultas contínuas por ponto e segmento. Preservadas
  as cinco negativas, B20 e B22. F5 aberta. A seleção pelo clique na vista
  (`asm-pick-parts`) não foi iniciada. Sem publicação, F6 ou execução física.
- [x] [Transferência excepcional dentro da F5](F5-TRANSFERENCIA.md) autorizada
  por Alex para retomar os 33 no mesmo checkout com um único escritor. Matriz
  por ID, evidências, plano recebido, revisões e condições de aceite preservados.
  A prioridade continua nas duas hélices. A troca de contexto não muda permissões.

## F5 em andamento · 01/01/2027 · grade das duas entradas helicoidais

Entrada limpa `d974de88eb170bcb2d60178af9382e4c1be0c78d` em `experiment/131-rust-paridade`.
Referência `fe9df17bdc9875d3366f924650b79fb10d4da0c5`. Código testado
`411aabcc380ff4dc36a79e0d6e09d0a48ca4f0cd`.

- [x] [Grade das duas edições P31](F5-GRADE-HELICES.md). Implementação isolada
  para piso retangular alinhado. Seis testes Rust e comparação direta em Windows
  e WASM no Node. Nas quatro camadas coincidiram alturas iniciais, máscaras, campos,
  componentes e os 1.704 pontos XY das oito isolinhas antes do refinamento.
- [x] Isolamento pelo painel nativo e em 35 cenários no Edge, com as 39 recusas e
  três resultados de controle preservados. Sem alteração do núcleo ou do legado.
- [ ] **0/2 hélices completas e 0/33 operações completas.** A validação contínua
  por ponto e segmento precisa do contrato da revisão 2. Não há resultado para
  gravar, simular ou exportar. Mantidas as cinco negativas, B20 e B22. Sem nova
  consulta repetida, publicação, F6 ou máquina. A edição dos alvos de montagem
  continua independente do contrato geométrico.

## F5 em andamento · 01/01/2027 · aros STEP no desenho de montagem fixa

Entrada limpa `db2323a816702db5a1aa5303213359c79237faa6` em `experiment/131-rust-paridade`.
Referência `fe9df17bdc9875d3366f924650b79fb10d4da0c5`. Código testado
`663838ddc1e4368c0d2ddab0f9417bccd15b9b00`.

- [x] [Distinção entre recusas e validações](F5-ENTRADAS-GEOMETRICAS.md#natureza-dos-três-bloqueios).
  A revisão automática recusou as três propostas de integração. Nos 12 desbastes
  houve também um contraexemplo à previsão por contagem. Nas duas hélices faltam
  consultas de folga qualificadas. Nos 19 pares a margem em B22 exige decisão da
  manutenção CAM. Nenhum resultado parcial vale como teste integral.
- [x] [Seleção pelo desenho](F5-FUROS-STEP.md#seleção-de-aros-no-desenho-da-montagem-fixa).
  Sete testes nativos e 91 cenários no Edge. Os 14 cenários novos verificaram
  64 estados por alvo. Confirmado o descarte da seleção ao deslocar uma instância.
- [ ] F5 aberta, **0/33 completos**. Preservadas as cinco negativas, B20 e B22.
  Sem nova consulta ao Claude ou repetição das provas dos 33. Próximo bloco
  independente é a edição dos alvos da operação na montagem fixa, com conferência
  de seleção após excluir ou duplicar instâncias. Sem alteração de núcleo, legado,
  permissões, issue ou main. Sem publicação, F6 ou equipamento.

## F5 em andamento · 01/01/2027 · plano dos 33 e alturas STEP de montagem

Entrada limpa `5f84ed9e35caca51556e174a8391178faa43bb97` em `experiment/131-rust-paridade`.
Referência `fe9df17bdc9875d3366f924650b79fb10d4da0c5`. Código testado
`95cb45264f1f3f8d2814632da9093f6b6fe1c179`.

- [x] [Plano do Claude Máx conferido no JS](F5-ENTRADAS-GEOMETRICAS.md#revisão-do-plano-recebido-do-claude-máx).
  A consulta por segmento das duas hélices já decide folga. Os intervalos dos 12
  desbastes dependem dos certificados de varredura. Para os 19 pares continua necessária
  a decisão sobre a margem e a representação da vizinha. Não houve nova tentativa de
  alterar as proteções ou atribuir aos testes geométricos o valor de uma aprovação.
- [x] [Revisão de alturas STEP no rascunho](F5-FUROS-STEP.md#revisão-de-alturas-no-rascunho-de-montagem).
  Sete testes de serviço, seis de painel nativo e 77 cenários no Edge. Vinte casos novos
  nos dez idiomas, com 37 comparações de estado por alvo e descarte de dados antigos.
- [ ] **0/33 cálculos completos.** Revisões 2, 1 e 5 pendentes, nessa ordem proposta.
  Permanecem as [cinco negativas](F5-REVISAO.md#cinco-decisões-de-revisão-pendentes),
  B20 e B22. Próximo bloco independente é a seleção dos aros pelo desenho na montagem
  fixa. Sem mudança do legado, núcleo ou permissões. Sem publicação, F6 ou máquina.

## F5 em andamento · 01/01/2027 · entradas geométricas dos 33 pedidos

Entrada limpa `a24fa3beea5ee76beb27c8740373155c83fd126d` em `experiment/131-rust-paridade`.
Referência `fe9df17bdc9875d3366f924650b79fb10d4da0c5`. Código testado
`9882bc9eb69a6fbb5aeb10d11aa0b14783fcf9d8`. [Implementação, provas e plano](F5-ENTRADAS-GEOMETRICAS.md).

- [x] P24 e P31 em `geometry-review`. Conferidos 38 anéis externos compensados com
  6.086 cordas, 222 faixas de desbaste, 136 recortes e a ordem de construção das caixas
  nos quatro planos das hélices. A contagem prevista coincidiu nas 222 faixas reais.
  Em duas arestas simétricas, cinco candidatos deram quatro intervalos no JS.
  O controle impede tomar a contagem por prova de cobertura.
- [x] Nove testes Rust, comparador no Windows e WASM em Node, painel egui nativo e
  35 cenários no Edge nos dez idiomas. O painel manteve 39 recusas e três resultados
  de controle. A nova consulta ao Claude Máx orientou os testes geométricos.
- [ ] **0/33 operações completas.** Mantidas as 24 recusas conservadoras e nove
  divergências de diagnóstico. A próxima decisão técnica é a revisão do contrato de
  consultas por camada para as duas edições de P31. Também continuam as revisões de
  contatos e cobertura para os 12 desbastes e de segurança entre contornos para os
  19 pares. Preservadas as [cinco negativas](F5-REVISAO.md#cinco-decisões-de-revisão-pendentes),
  B20 e B22. F5 aberta. Sem alteração de legado, núcleo ou autorizações. Registro local,
  sem atualização da issue, publicação, F6 ou máquina.

## F5 em andamento · 01/01/2027 · mesmo diâmetro e centros G54 em montagem

Entrada limpa `5e71e828243fcea1e78a01c52f00518580527498` em `experiment/131-rust-paridade`.
Referência `fe9df17bdc9875d3366f924650b79fb10d4da0c5`. Código testado
`7617655d8da0b34898f187a24334311e76941b4a` e `e3e026ae9141b194a60ec5bcfb84421871615afb`.

- [x] [Aros por instância, inclusão e remoção manual](F5-FUROS-STEP.md#aros-de-mesmo-diâmetro-e-centros-manuais-na-montagem).
  Corrigida a ordem da lista do painel após restaurar alvos em ordem inversa.
  O egui nativo e o Edge com WASM passaram em 47 cenários de montagem e 99 comparações
  de estado por alvo nos dez idiomas. Cobertos cancelamento de confirmações ao editar,
  recusa de duplicatas, limite sem edição parcial e preservação das operações salvas.
- [ ] **0/33 cálculos resolvidos por inteiro.** A revisão das evidências não encontrou
  uma nova forma de qualificar os resultados com as APIs disponíveis. Os 19 pares
  precisam da decisão entre vizinhos, os 12 desbastes da cobertura e verificação após
  arredondamento e as duas hélices da folga por nível. Mantidas as [cinco negativas](F5-REVISAO.md#cinco-decisões-de-revisão-pendentes)
  e B20. Sem nova consulta ao Claude ou repetição dos pedidos recusados.
- [ ] Próximo bloco independente é a revisão de alturas STEP de montagem com descarte
  por mudança de modelo ou seleção. Não houve teste do instalador, tablet ou equipamento.
  Sem publicação, habilitação de cálculo em montagem ou início formal da F6.

## F5 em andamento · 01/01/2027 · seleção STEP no painel de montagem

Entrada limpa `8fd18bd2bb887eea2a62ecd745d13b1226b5be1d`. Código testado
`caf718d0ada7fa39e0cf5fdd79941380d27895ce` na branch local `experiment/131-rust-paridade`.
Referência `fe9df17bdc9875d3366f924650b79fb10d4da0c5`.

- [x] [Lista e edição do rascunho](F5-FUROS-STEP.md#seleção-gráfica-no-rascunho-de-montagem)
  em 15 cenários no egui e no Edge com WASM. Dez idiomas, cinco operações, 37 estados
  completos por alvo. Descarte do clique antigo ao mover uma peça dentro ou fora dos
  alvos, limite de mil centros e desmarcação das confirmações. Controles de montagem
  no egui e seleção STEP de peça única nos dois alvos também passaram.
- [ ] Próxima frente independente é conferir a correspondência dos aros de mesmo
  diâmetro entre instâncias. O painel edita somente o rascunho. Não habilita cálculo
  ou revisão de alturas de montagem. F5 aberta, sem início formal da F6.
- [ ] [Componentes dos 33 casos](F5-GEOMETRIA-DA-SELECAO.md) validados em separado.
  **0/33 operações resolvidas por inteiro.** Mantidas as cinco negativas de revisão
  e B20. Nenhuma publicação na issue.

## F5 em andamento · 01/01/2027 · furos STEP por instância

Entrada limpa `6d5b17f37ac68240b5038f0af9f2731dae72e0c1` na branch local
`experiment/131-rust-paridade`. Código testado `71e971bea42a94e9b7c57e9874bdeb6287207be4`.
Referência `fe9df17bdc9875d3366f924650b79fb10d4da0c5`.

- [x] [Lista e identidade em montagem](F5-FUROS-STEP.md#lista-e-identidade-em-montagem).
  Por alvo, 18 listas, 1.056 linhas, 8 seleções atuais, 9 desatualizadas e 4 interrupções.
  Windows e WASM mantiveram 1.024 perfis para 1.000 linhas visíveis na chapa de 256 peças.
- [x] 35 controles de peça única e B21 em ambos os alvos. Passaram os três testes Rust
  dirigidos e os três fluxos de seleção STEP de peça única no editor egui.
- [ ] Próximo bloco independente é a identidade da sessão gráfica de montagem e o
  descarte de respostas após mudança de peça ou de seleção. Os 33 casos de P24 e P31
  continuam abertos, com [cinco decisões de revisão](F5-REVISAO.md#cinco-decisões-de-revisão-pendentes)
  e B20 preservados. Sem liberação de trajetórias e sem início formal da F6.

## F5 em andamento · 01/01/2027 · geometria dos 33 casos a partir da seleção

Entrada `fbc1fe28128e1b2cf1dff388834e77e2fa04b251`. Código testado
`5e7b35aee68c00fd47ff97b480c1c98288ea1855` na branch local `experiment/131-rust-paridade`.
Referência `fe9df17bdc9875d3366f924650b79fb10d4da0c5`.

- [x] [Implementação Rust isolada, parecer e provas](F5-GEOMETRIA-DA-SELECAO.md).
  Claude Opus 5.6 Máx no planejamento e Alto no teste de orientação. Windows e WASM
  coincidiram com a referência nos 38 círculos, 222 faixas, 666 primeiras consultas XY
  e quatro níveis das duas edições. Três testes Rust e 22 controles negativos por alvo.
- [x] A entrada normal, sem a opção da bancada, reproduziu as 33 pendências e B20.
  Grupo gráfico de 35 cenários em egui e Edge, dez idiomas. Nenhuma liberação de percurso.
- [ ] **0/33 operações em paridade nova.** Faltam as decisões de vizinhança, a cobertura
  adaptativa e a projeção por nível. Permanecem as revisões 5, 1 e 2, respectivamente,
  além das duas negativas independentes e B20. Próximo bloco independente previsto
  é a identidade das instâncias na seleção STEP de montagem.

## F5 em andamento · 01/01/2027 · segunda opinião sobre os 33 casos

Entrada limpa `31140146a68989b514acb2bdf0aa01c4ed2e8205` na branch local
`experiment/131-rust-paridade`. Referência `fe9df17bdc9875d3366f924650b79fb10d4da0c5`.
Verificador `95c6ed0fb09653fcbf66d9aa4fceaf4350e35ff3`, ampliado e testado em
`6fc732a5a79540c657d818a57d6aab9a9d390530`.

- [x] [Claude Opus 5.6 Máx](F5-ALTERNATIVAS.md#parecer-do-claude-máx) respondeu à consulta
  conceitual na sessão isolada do aplicativo após o login de Alex. Sem código ou arquivos enviados.
- [x] `node tests/parity/f5-evidence-coverage.mjs` passou no Node 24.21.0. Sete testemunhas
  incidem na primeira corda reprovada e duas em outra. As oito reaberturas comparáveis repetem
  quatro lotes de varredura. Nos dez aceites dos pares, nove folgas ficaram abaixo da margem
  entre círculos nominais completos e três entre segmentos finais e vizinha ideal. B22 permanece.
- [ ] **0/33 resolvidos.** Ensaio retrospectivo sem nova execução do editor nativo ou WASM,
  sem geração de trajetórias e sem mudança no cliente. Permanecem [as cinco negativas](F5-REVISAO.md#cinco-decisões-de-revisão-pendentes)
  e B20. A próxima prova dos 33 depende das revisões 1, 2 e 5. A frente independente prevista
  é a identidade das instâncias da lista de furos STEP. F5 aberta, sem início formal de F6.

## F5 em andamento · 01/01/2027 · clique no editor de operações

Entrada limpa `32d0ccdd5010e1c0b7951b8f31a18ba3004d1f54`. Código testado `633effa3944b5eb16fd753c4a279647314dfd14e`
na branch local `experiment/131-rust-paridade`. Referência `fe9df17bdc9875d3366f924650b79fb10d4da0c5`.

- [x] [Vista STEP de peça única](F5-PAINEL-STEP.md#clique-no-canvas-do-editor-f5). Malha, aros e clique
  no mesmo quadro. Em Windows com egui e wgpu e em WASM no Edge passaram os três grupos gráficos,
  30 cenários por alvo. Inclui troca da peça durante o clique, alteração de zoom, vista inclinada,
  edição da margem e descarte da confirmação ao mudar a seleção. Nenhuma geração ou gravação.
- [ ] O executável instalado e o fluxo de montagem por instância ficam fora deste teste. Próximo recorte
  independente é conferir a identidade das instâncias da lista de furos de montagem antes de ligá-la ao painel.
  Não habilitar cálculos por essa via.
- [ ] **0/33 resolvidos no editor.** Mantidas [as cinco negativas](F5-REVISAO.md#cinco-decisões-de-revisão-pendentes)
  e B20. A consulta Max depende da confirmação de login pessoal de Alex. A sessão não foi acessada neste lote.
  Sem edição pública, mudança do núcleo, publicação ou avanço formal a F6.

## F5 em andamento · 01/01/2027 · retorno às 33 divergências

Entrada limpa `0e5e32cd85e3174cfe3d257ce2bee5ff497c6761`. Código testado `e3aa17c358a1708fb562994193619cf67161f9fc`
na branch local `experiment/131-rust-paridade`. Referência `fe9df17bdc9875d3366f924650b79fb10d4da0c5`.

- [x] P31 · [Comparação das amostras de arco](F5-ALTERNATIVAS.md#p31--uma-consulta-de-segmento-a-mais-por-camada).
  Nas duas entradas, o último arco de cada contorno usa 11 ou 10 cordas conforme a edição.
  A prova isolada de raio e contagem em Windows e WASM conferiu os 32 arcos, 96 controles
  de fronteira e quatro entradas inválidas por alvo. Nenhuma trajetória foi entregue ao editor.
- [ ] **0/33 resolvidos no editor.** Dependem das revisões 1, 2 e 5 de [F5-REVISAO](F5-REVISAO.md).
  Ainda faltam as provas de projeção por nível, vizinhança e faixa completa. B20 segue bloqueado.
  As cinco negativas continuam vigentes. Sem alteração de código de produção neste recorte.
- [ ] Consulta conceitual ao Claude na pasta isolada. Confirmado Max no terminal, com login expirado.
  Aguardar autenticação pessoal antes da consulta. Só avaliar implementação em High após proposta
  genuinamente nova, escopo e revisões aplicáveis. Nenhum acesso adicional autorizado.
  Permanece independente a integração do clique do bloco anterior ao canvas do cliente.

## F5 em andamento · 01/01/2027 · painel de furos STEP e clique projetado

Branch local `experiment/131-rust-paridade`, entrada limpa `6c49895e3d2377c063c237c7f5e85d39ccafbaa1`.
Referência `fe9df17bdc9875d3366f924650b79fb10d4da0c5`. Ver [reprodução, hashes e limites](F5-PAINEL-STEP.md).

- [x] `214f64931710a32d8eba50160c1845b7c6ac09e2` integra a lista G54 e a revisão de altura em egui.
- [x] `9ab4a86af74ad39c01b1217d771d963cc8573613` compara diâmetros e preserva a recusa de altura incerta.
- [x] `2ac41fc9585ba0217e9e1696aa439e230173bb7b` integra o clique no serviço de edição e compartilha
  o descarte de seleções antigas. Prova de 101 eventos por alvo contra os três manipuladores JS,
  com 50 mudanças e 51 recusas em Windows e WASM no Node. Nessa revisão passaram também os dois
  grupos de painel juntos, 20 cenários por alvo no egui nativo e no Edge, 177 chaves em dez
  idiomas e seis testes de serviço. Nenhuma solicitação de cálculo ou gravação.
- [ ] Próximo recorte independente de V-IMP é vincular a seleção à projeção ao vivo do canvas
  do cliente. Testar troca da peça, câmera e origem antes de ligar o clique. Montagem por
  instância, 3+1 e B21 continuam fora desse lote.
- [ ] **0/33 resolvidos no editor.** [Parecer e limites dos dados](F5-ALTERNATIVAS.md#revisão-independente-do-alcance-das-provas).
  A nova consulta máxima ao Claude não foi enviada. Mantidas as [cinco negativas](F5-REVISAO.md#cinco-decisões-de-revisão-pendentes)
  e o bloqueio B20. Sem alteração de autorização, núcleo, fontes JS ou issue pública. F5 continua aberta.

## F5 em andamento · 01/01/2027 · alternativas para os 33 casos

Branch local `experiment/131-rust-paridade`, referência `fe9df17bdc9875d3366f924650b79fb10d4da0c5`.
Entrada de código `0aaae41ec33ca6760a078a2a080f5483628bceb3` após o lote independente STEP.
**Sondas testadas em `05b955e0348f9230a8df85f32efbf3a6bfd4894e`.** Ver
[conclusões, limites e reprodução](F5-ALTERNATIVAS.md).

- [x] P24 · [Evidências de recusa](F5-TESTEMUNHAS-DADOS.json). A sonda Rust encontrou
  nove testemunhas nos contornos amostrados, seis por distância e três por inclusão,
  em Windows e WASM. Os dez demais resultados são inconclusivos. O confronto independente
  de 12.080 segmentos com círculos ideais registrou [B22](BACKLOG.md).
- [x] P31 · [Varreduras](F5-VARREDURAS-DADOS.json). O leitor público coincidiu exatamente
  em 14.504 medições por alvo em oito reaberturas. Excluídas quatro cônicas esféricas.
- [ ] **0/33 resolvidos no editor.** As sondas são isoladas. Faltam as decisões 1, 2 e 5
  das [cinco revisões](F5-REVISAO.md#cinco-decisões-de-revisão-pendentes), inclusive avaliar
  o contrato de projeção por nível de `geometry.rs` nas duas hélices. Em P24, avaliar
  a vinculação da causa de recusa à entrada real e a diferença de margem antes de integrar.
  Manter B20, entalhe V e interrupção protegida pendentes. Não repetir propostas negadas.
  A autorização da estratégia nos 33 casos foi registrada em `AGENTS.md`. Para outros desvios
  do porte direto, apresentar motivo e impacto e esperar aprovação explícita de Alex.
  Nenhuma alteração pública da #131, do núcleo, da main ou de autorizações. Sem F6.

## F5 em andamento · 01/01/2027 · candidatos STEP em peça única

Entrada limpa `fcdcfca83071087163b847e24915a9396f1f2fc6`.
**Código testado em `0aaae41ec33ca6760a078a2a080f5483628bceb3`.**

- [x] [P27–29 · detecção e lista em G54](F5-FUROS-STEP.md) ·
  [dados](F5-FUROS-STEP-DADOS.json). 31 confrontos com o JS, quatro interrupções e
  50 controles de montagem por alvo. Passaram três testes Rust. A divergência conservadora
  de raio ausente [B21](BACKLOG.md) ficou fora da contagem. Corrigida no porte a
  classificação de uma parede com segundo proprietário sem raio válido.
- [ ] Frente pausada a pedido de Alex para priorizar P24 e P31. Permanecem o diálogo de
  revisão da altura com descarte tardio, instâncias de montagem e 3+1. Sem liberação de cálculo.

## F5 em andamento · 01/01/2027 · confronto das consultas de P24 e P31

Entrada limpa `52b11906808bb60448a2e6e4f4d87d6b2d118e20` na branch experimental.
**Verificador em `7be79511eb366d759400ef68748015eb2b5fcc5d`.** Referência
`fe9df17bdc9875d3366f924650b79fb10d4da0c5`, sondas de cálculo preservadas
de `6c4481cdb851be69969f6cecc4239dfc09dd212c`.

- [x] [Comparação das duas implementações da referência](F5-CONSULTAS.md) ·
  [dados](F5-CONSULTAS-DADOS.json). `node tests/parity/f5-reference-check.mjs`
  conferiu 6.086 folgas entre cordas, 222 faixas, 5.582 contatos e 21.108 varreduras.
  Nas hélices foram 3.460 pontos consultados e 5.650 segmentos, separados por nível.
  O parecer conceitual do Claude orientou a separação e o ensaio na altura do piso.
- [ ] Windows e WASM continuam com 33 divergências. O desbaste precisa das verificações
  por faixa. Nas hélices a referência consulta a projeção de `geometry.rs` por nível.
  Revisar a disponibilidade de uma interface segura separadamente do escopo planar.
  Nos pares a igualdade das consultas não autoriza trocar a guarda. Permanecem as
  [cinco negativas](F5-REVISAO.md#cinco-decisões-de-revisão-pendentes) e B20.
  Próxima frente independente de F5 em P27–29 com a identificação de furos STEP
  e a revisão das alturas pelo operador. Sem habilitar cálculo ou saída.

## F5 em andamento · 01/01/2027 · sessão e painel do SpaceMouse

Entrada limpa em `experiment/131-rust-paridade`, `d6f203627073e862ee705fd1a22f4f8a3638c2dd`.
Referência `fe9df17bdc9875d3366f924650b79fb10d4da0c5`.
**Código em `bd265f73b9c3950734f50c9af44f01fc04e40142`.**
**Prova ampliada em `895d9c576d305eb74ef8f3855864666b5dfe57d4`.**

- [x] [Preparação independente de P15](DISPOSITIVO.md) · [dados](DISPOSITIVO-PAINEL-DADOS.json).
  Sessão, preferência, validação das leituras, foco, retomada, câmera e painel egui.
  Windows e WASM no Edge coincidiram com JS em 39 cenários, 272 eventos e 311 estados
  por alvo. Quatro giros por alvo aplicaram 96 quadros e descartaram 24 mensagens.
  O painel recebeu 70 cliques e 40 eventos por alvo e exibiu 120 mensagens nos dez idiomas. Corrigida uma
  divergência de foco do porte. Verificar com `node tests/parity/device-check.mjs`.
- [x] A regra de continuidade no [AGENTS.md](../../../../AGENTS.md#delegação-por-complexidade)
  registra o Claude Code no Windows como segunda opinião independente se uma dificuldade
  complexa persistir. O Codex mantém as decisões, a implementação e os testes.
  Não houve nova consulta neste lote.
- [ ] Falta integrar o componente ao cliente e conferir permissões, SDK, driver,
  licença e hardware reais. Voltar à F5 com prioridade. P14 mantém uma frente independente
  de arrasto, zoom, redesenho e seleção. Sem mudança no legado, no núcleo ou nas autorizações.
  As 33 divergências, [cinco negativas](F5-REVISAO.md#cinco-decisões-de-revisão-pendentes)
  e [B20](BACKLOG.md) permanecem. F5 aberta, sem iniciar outra fase, publicação ou CNC.

## F5 em andamento · 01/01/2027 · prova de P24 e preparação independente da câmera

Entrada limpa em `experiment/131-rust-paridade`, `ae689797ada11347989d2beee5f5cfc15a2d5367`.
Referência `fe9df17bdc9875d3366f924650b79fb10d4da0c5`.
**Câmera e controles em `fc43c2dc68a5cf13d8224871d7693cf6a4eb45be`.**
**Leitura de P24 em `84d1769c11007f045b48bba961bcd58ec56c0a22`.**
**Giro complementar em `c2b614c9e3c6cf547b0a32181436c18a4a71940c`.**

- [x] [Preparação independente de P14, P15 e P51](VISTA.md) · [dados](VISTA-DADOS.json).
  Câmera, condições de foco, redesenho e controles compartilhados. Windows e WASM no Edge
  conferiram 232 cenários, 341 eventos e 21 recusas por alvo. No painel, 40 cliques e
  70 eventos por alvo nos dez idiomas. Quatro voltas de 24 quadros com os mesmos binários
  no Windows e no Node com WASM. Testes de origem e de componente passaram. Conferir com
  `node tests/parity/view-check.mjs` e `node tests/parity/view-motion.mjs`.
- [x] [Leitura dos 19 pares](F5-PARES.md) · [dados](F5-PARES-DADOS.json).
  `node tests/parity/profile-witness.mjs` confirmou 6.086 consultas em cada ordem.
  Três provas com aritmética inteira distinguem o efeito das cordas do arredondamento
  de distância. Os dois pareceres conceituais do Claude foram avaliados sem enviar código.
- [ ] Nenhuma diferença baixada. O JS aceita dez dos 19 pares e os dois lados recusam
  os outros nove com motivos diferentes. Permanecem os 14 casos de superfície, as cinco
  negativas, B20, o diagnóstico cilíndrico adicional e as demais lacunas da F5. O próximo
  confronto dessas entradas requer a revisão pertinente. Sem mudanças de trajetória,
  núcleo, autorização ou legado. A câmera ainda exige integração de host, dispositivo,
  SDK e foco reais. Provas em componente não iniciam outra fase. Sem ação pública ou CNC.

## F5 em andamento · 01/01/2027 · revisão dos bloqueios e acesso ao editor

Entrada limpa em `experiment/131-rust-paridade`, `8f7ee2558e593aac633af0b00bec465d121bfd99`.
Referência congelada `fe9df17bdc9875d3366f924650b79fb10d4da0c5`.
**Origem, rampas e recusas testadas em `6c4481cdb851be69969f6cecc4239dfc09dd212c`.**
**Acesso à rosca testado em `54882db8b1074860706170e5149e95f2123b5c1a`.**
[Análise, comandos e limites](F5-REVISAO.md) · [Dados da revisão](F5-REVISAO-DADOS.json) · [Acesso](F5-ACESSO-DADOS.json).

- [x] P17, P24, P26, P31 e FRT-16. Passaram 73 novas comparações por alvo, com oito
  cálculos, 544 pontos, 64 recusas, um descarte tardio e oito interrupções no WASM.
  O desbaste adaptativo ganhou dois diagnósticos prévios, sem liberar cálculo.
  O painel nativo e o canvas no Edge executaram 56 cenários de origem, rampas e bloqueios,
  nos dez idiomas. Conferidas 136 entradas de catálogo, incluindo chaves já existentes.
- [x] P29. Corrigido no porte o acesso a Salvar após a inclusão dos campos de passo em
  860 × 570. Passaram dez cenários novos e 31 de regressão nos dois painéis. No Edge,
  conferidos também os 30 casos protegidos e as 17 famílias da prova de controles.
  Usar `node tests/parity/f5-review-check.mjs` e `node tests/parity/f5-access-check.mjs`
  nas [revisões respectivas](F5-REVISAO.md#reprodução). Sem instalação ou tablet físico.
- [ ] **33 divergências reproduzidas fora dos totais.** O Rust recusou 24 entradas
  aceitas pela referência e devolveu outro diagnóstico em nove recusas. Permanecem as
  [cinco negativas de revisão](F5-REVISAO.md#cinco-decisões-de-revisão-pendentes).
  O próximo ensaio depende da revisão da frente correspondente e deve incluir os casos
  recusados. Não se alteraram núcleo, legado, critérios de trajetória ou autorizações.
- [ ] B20 permanece bloqueado. Correção da contagem anterior no recorte isolado do JS
  para dois pontos com seis coordenadas não finitas. O traço DXF de 0,0002 mm falha
  antes do recorte. O controle cilíndrico tem uma diferença adicional de diagnóstico.
  F5 segue aberta. Sem F6, atualização pública, publicação ou operação de máquina.

## F5 em andamento · 01/01/2027 · preparação de furos e roscas

Entrada limpa em `experiment/131-rust-paridade`, `0a7a50a7085058d9a0f9c0350df77b557993c839`.
**Preparação testada em `9cf9ae710687e1eba2985d91baa9b5f8c4bd7977`**.
**Passo e perfil da fresa testados em `462cfafb8311160ce9ab77117167deeafa79b96e`**.
Referência `fe9df17bdc9875d3366f924650b79fb10d4da0c5`.
[Escopo e reprodução](F5-PREPARACAO.md) · [Cálculo e editor](F5-PREPARACAO-DADOS.json) · [TPI](F5-PASSO-DADOS.json).

- [x] P21, P27–29 e FRT-16 em recortes dirigidos. 349 comparações novas por alvo, com 128 cálculos,
  58.463 pontos, 216 recusas e cinco descartes tardios. Interrupção dos 128 no WASM. A regressão
  de 370 casos de furos manteve o hash. Os dez controladores foram confrontados sem gerar NC.
  Corrigidos diagnósticos em 12 recusas de máquina. Passaram 65 testes JS de origem.
- [x] Mesma ferramenta, centros e ciclos, 65 medidas de rosca, 21 combinações de alojamento,
  avanço sincronizado e edição de passo em TPI. No Windows e no Edge, 32 cenários novos e
  30 anteriores na preparação. No complemento, 13 novos e os 18 afetados de rosca e macho.
  Comparados 107 textos nos dez idiomas. Prova em componente, sem instalação ou tablet físico.
- [ ] P24 · três controles coincidentes e 19 divergências fora dos totais. O Rust bloqueou dez
  resultados da origem e perdeu o diagnóstico específico de nove recusas. A revisão automática
  negou expor `segment_gap` em `vertical.rs` e mudar a verificação em `circle.rs` por restrição
  de arquivos e risco de alterar critérios de segurança sem validação final. Ambos intactos.
  Conferir [as cinco negativas](F5-PREPARACAO.md#p24--divergências-e-aprovações-pendentes)
  antes de retomar as frentes correspondentes. Permanecem as 14 diferenças do lote anterior,
  B20 e as demais lacunas por família. F6 não iniciada. Atualização pública ainda sem autorização.

## F5 em andamento · 01/01/2027 · painéis, centros e interrupção

Entrada limpa em `experiment/131-rust-paridade`, `7c9dda5233720e84eb91c582896ca1dc58420df8`.
**Código testado em `b252ea15c42f5978caae3ae1432f1da6fa07a70d`**.
Roteiro STEP do canvas e provas em `8c4e7a9afa6ee78b3b4bf04fac411f1f7588e2e0`.
Referência `fe9df17bdc9875d3366f924650b79fb10d4da0c5`.
[Escopo, comandos e revisões necessárias](F5-PAINEIS.md) · [Contagens e hashes](F5-PAINEIS-DADOS.json).

- [x] P16–17, P21, P25, P27–30, P33, V-IMP e FRT-16 em casos dirigidos.
  São 3.183 comparações por alvo, incluindo 854 recusas. Os 2.985 casos anteriores conservaram
  os hashes. O lote acrescentou 198 entradas, incluindo 27 recusas. Passaram também os 217
  controles de limites, 103 testes do JS e 35 testes Rust. Conferir os três lotes com
  `node tests/parity/f5-placement-check.mjs` antes de reutilizar os destinos de compilação.
- [x] Windows com egui e Edge com canvas WASM nos dez idiomas. Foram 136 cenários de montagem,
  posições A/B, centros e ciclos. Interrupção no painel web por cancelamento, mudança de passo
  e cancelamento de lotes de 20 posições. A prova complementar `node tests/parity/f5-step-controls.mjs`
  confere 19 cenários STEP e 38 eventos no Edge. A instalação e o tablet físico não foram testados.
- [ ] Permanecem 12 diferenças de reabertura de `rough` e duas de entrada helicoidal em `adaptive3d`,
  fora do total. Não se repetiram as negativas de projeção, paralelo e entalhe em V. A revisão
  automática também negou autorizar o cálculo web de furação plana ou perfil vertical por dados
  serializados. A autorização continua na sessão e a execução protegida continua síncrona.
  Revisar a exposição dos dados geométricos e a preservação de `PlungeChoices` antes de retomar
  as respectivas integrações. Faltam as demais variantes indicadas em [F5-PAINEIS](F5-PAINEIS.md).
  B20 bloqueado. F6 não iniciada. Atualização pública da #131 ainda sem autorização.

## F5 em andamento · 01/01/2027 · editor e posicionamento

Entrada limpa em `experiment/131-rust-paridade`, `b430ba3754aabdc21a6f2315c1fa07dfde0b16ec`.
**Código testado em `ace597dc351c534ea4bc148522bb6ef1d4c6ddd4`**.
Referência `fe9df17bdc9875d3366f924650b79fb10d4da0c5`.
[Escopo, reprodução e limitações](F5-EDITOR.md) · [Contagens e hashes](F5-EDITOR-DADOS.json).

- [x] P17, P21, P24, P30, P33 e FRT-16 em recortes dirigidos. Foram 1.026 novas
  comparações por alvo, com 179 recusas. Os 1.959 casos anteriores conservaram os hashes.
  O total conferido é de 2.985 por alvo, com 827 recusas. Também passaram 217 bloqueios,
  44 testes do JS de referência e 29 testes Rust. Verificar com `node tests/parity/f5-editor-check.mjs`.
- [x] Painel egui de uma operação em memória. Windows com eventos de edição, cancelamento e
  entrega antiga nos dez idiomas. Edge com 17 famílias e 30 casos de perfil, 27 atualizações
  e recusa seguida de recuperação após mudar a margem. Os comandos de montagem e posição A/B
  foram conferidos separadamente. O painel web ainda executa o cálculo síncrono no quadro seguinte.
- [ ] Fora do total, 12 reaberturas de `rough` e duas mudanças para entrada helicoidal em
  `adaptive3d` ainda devolvem `UNSUPPORTED_OPERATION`. As 14 diferenças estão reproduzidas
  em ambos os alvos. Nenhuma das três edições negadas no núcleo foi repetida. B20 segue bloqueado.
- [ ] Prosseguir na F5 com os comandos já validados de montagem e 3+1 no egui, remapeamento
  de arestas STEP e interrupção do cálculo do painel web. Permanecem os demais limites do
  [primeiro lote](F5-OPERACOES.md). Sem F6, envio de código ou máquina. A atualização pública
  da #131 continua pendente de autorização.

## F5 em andamento · 01/01/2027 · primeiro lote local

Entrada limpa em `experiment/131-rust-paridade`, `61b1a073c092cf55d909e82b036641686f6d7b19`.
Referência `fe9df17bdc9875d3366f924650b79fb10d4da0c5`. Reaproveitada a prova da F4 em
`38a4f65878c13841f2737078ef2873fe2d8e01f4`, sem repetir as fases anteriores.
Cliente e cancelamento em `faced43b47d00397fd2afadf918671bfd8a309bd`.
**Código de cálculo conferido em `0e1f8b7727443491a9824547927906100739745e`**.
[Escopo, testes, limitações e reprodução](F5-OPERACOES.md) · [dados e hashes](F5-DADOS.json).

- [x] As 18 famílias têm percursos isolados comprovados por exemplos. Das 1.959 entradas em
  cada alvo, 420 geraram percursos com 86.587 pontos. A comparação incluiu 648 recusas,
  18 reentregas após cancelamento e consultas de seleção, posicionamento e limites.
  Interrupção adicional nos 420 sucessos WASM. Em separado, 217 verificações de bloqueio.
  Passaram 139 testes da origem em 37 módulos, 205 controles críticos e 25 testes Rust dirigidos.
- [x] Cliente egui de Faceamento em clássico, paisagem e retrato, Windows DX12 por software e
  Edge offline. Cancelar deixa zero pontos, nova tentativa resulta em 146. Mesmos bytes na
  prévia e no recálculo entre hosts. O arquivo de controle também coincide. A prova da interface
  ocorreu na árvore de trabalho do lote. Os hashes de cliente e calculador constam separadamente.
  No navegador, o worker isolado recebeu o sinal da página durante as 18 operações.
- [ ] Não encerrar F5. As variantes em aberto constam de [F5-OPERACOES](F5-OPERACOES.md).
  A revisão automática negou as edições de `cam-core` relacionadas à projeção, ao paralelo e
  ao entalhe. Nenhuma foi aplicada. [B20](BACKLOG.md) registra valores não finitos no original,
  fora do total de paridade. Manter essa saída bloqueada para revisão.
- [ ] Próximo passo em F5. Resolver o escopo das interfaces de geometria, confrontar ilhas,
  frestas e limites compostos em P16/P23 e expandir as variantes pendentes. Não avançar à F6.
  Manter a #131 pública pendente de autorização. Sem publicação, PR, envio ou alteração da main.

## F4 encerrada tecnicamente · 01/01/2027 · próxima F5

Entrada limpa em `experiment/131-rust-paridade`, `c555d278e53dc0032aaf93638c903c33cddb04cd`.
Referência local `fe9df17bdc9875d3366f924650b79fb10d4da0c5`. Verificadores F0–3 reaproveitados, F1 no
diretório histórico. **Código testado `38a4f65878c13841f2737078ef2873fe2d8e01f4`** com núcleo dos contratos
em `9e9af48` e preferências em `e6ddb34`. Auditor `4d8fcc16afb598c7d6a335b70eb13fcb908c88c0`.
[Rastreio, comandos, limites e retorno](F4-PROJETOS.md) · [Dados](F4-DADOS.json).
Para conferir a prova selada usar `node tests/parity/f4-check.mjs` na raiz, sem nova compilação.

- [x] P01, P06–12, P50, V-REC, FRT-12–14 e 17–18. Leitura de 1.661 entradas em Windows e WASM
  contra o leitor integral original, 695 aceitas e 966 recusadas, com abertura das versões 1–54.
  Preservados 692 arquivos byte a byte. Três entradas saneadas conferidas com a serialização da origem.
  Dois erros em configurações inativas aparecem antes do modo gradual. Sem mudança de formato.
- [x] Configurações, cópia, remoção, estoque herdado e revisão transitiva. Retomada v54, três abas,
  preservação dos dois estados de câmera, cancelamento, seletor, cópia, descarte, recuperação e recálculo
  no cliente egui. Windows DX12 fora da tela e Edge offline nos três layouts, 19 estados web por layout.
  Prévia idêntica após recálculo. Exportador STL do WASM igual ao original em 66 malhas distintas.
- [x] Índices de 9.999, 10.000 e 10.001 entradas, disputa, interrupção e reinício. Diário de preferências
  v1–8, 26 posições de falha e recarga do navegador. 96 testes de projeto Rust e comparador explícito,
  transporte Windows, dois fluxos egui, 214 testes dirigidos da origem e 205 críticos. As 16 chaves
  adicionais do cliente foram conferidas nos dez idiomas. Usados os destinos Cargo existentes,
  sem limpeza dos caches. Nenhum teste ficou pendente por armazenamento.

F5 recebe P16–17, P21–34, V-IMP e FRT-16. Validar cada família de operação e suas recusas antes de
ampliar o cálculo. F6 permanece responsável pela sequência, colisões, estoque físico, simulação e NC.
F8/F10 exigem host autorizado para `asm-auto` e `asm-new-auto`. Permanecem em F8–11 a integração
de perfis, seletor e associação do sistema, revisão de pós, telas integrais e aparelhos físicos.
Permissão recusada e falhas de API injetadas em bancada. Nenhum ensaio em equipamento de usinagem.
Aprovação de publicação pendente. Nenhuma intervenção na issue pública, main ou distribuição.
F5 será aberta pelo Dot após a conferência.

## F3 encerrada tecnicamente · 01/01/2027 · próxima F4

Entrada em `experiment/131-rust-paridade` com árvore limpa em `421d3c7613fb3ec059c7970e2b550d9ef6e1e2d0`.
Main remota consultada em `fe9df17bdc9875d3366f924650b79fb10d4da0c5`, local em outro checkout em `2857d58`.
F0, F1 e F2 conferidas na entrada sem recompilação. **Código testado `60e5a819665591bcb7e3d685b5831e7c5edeabf2`.**
O acesso XY está em `3f23a67`, o domínio em `3284c54` e o auditor em `2a5e9c5f55ae79eaf0d024bf6acc27464f91cb16`.
[Comandos, rastreio, ambiente e limites](F3-CLIENTE.md) · [Provas](F3-DADOS.json).

- [x] P02–04, P49, V-XY/TAB/MENU/CALC, FRT-01–08 e 10–15. Nos três layouts, o cliente compartilhado
  Windows e WASM abriu o exemplo, editou, calculou e mostrou o percurso. Navegação, menu, teclado, cancelamento,
  resposta tardia, retomada, cópia, reabertura pendente e recálculo conferidos. 114 chaves nos dez idiomas.
  Cópia de 114.182 bytes e prévia de 22.605 bytes idênticas aos controles. Contorno em Z com 116 passes
  e todos os pontos iguais por tamanho. A conferência identificou e corrigiu perda de fração de pixel no ponteiro web.
- [x] `artifacts/131/f3-08`, 63 estados Windows e 143 no Edge, nove testes da integração. Em
  `f3-safety-sTahim`, 44 do núcleo, 71 do editor, 56 do projeto, 32 da UI, dez no exemplo Windows e
  205 críticos do legado. Cinco vínculos de origem no relatório. `node tests/parity/f3-check.mjs` relê
  as provas locais. O verificador original F1 compara o Rust atual com F1 e detecta o delta de F3. Reexecutado
  intacto em `artifacts/131/f3-historical` na revisão de entrada com zero divergências. F0 e F2 passaram na árvore F3.

**Limites e retorno.** Amostra XYZ e cópia v2 restritas. Entrega adiada em memória, sem interrupção paralela.
Entrada nativa automatizada fora da tela e transporte em disco testado à parte, toque emulado.
Sem qualificação física, da PWA instalada ou do programa completo. Simulação, NC, máquina e plugins inativos.
Para retornar, fechar a bancada e usar os canais existentes. Nenhum push, PR, merge, publicação ou release.
A atualização pública da #131 para F2 e F3 depende de autorização específica de Alex. Nenhuma tentativa neste turno.

**Próxima etapa.** F4 começa por P01, P06–12, P50, V-REC e FRT-12–14/17–18. Verificar versões, identidade,
sessões, configurações, estoque, rascunhos v54, permissões, falha e restauração sem mudar o formato.
Preservar os controles selados. Interrupção do núcleo em F5, segurança e NC em F6, cena e hospedeiros em F7–9,
chat e plugins executáveis só WASM em F10 e dispositivos físicos em F11.

## F2 encerrada · 01/01/2027 · passagem histórica para F3

Abertura em `experiment/131-rust-paridade`, árvore limpa em `407c8146c8b981e5b02bc0b48bfa594fb2f46c5a`.
Issue #131 aberta e GitHub main em `fe9df17bdc9875d3366f924650b79fb10d4da0c5`. A main local em outro
checkout continuou em `2857d58`. Os dois verificadores selados de F0/F1 passaram antes da bancada.
**Código testado `fac42b116bb78958af5509dd3d02f36821b331bf`**, auditor e bateria
`060c1038c3564539557f8e3517de00d8e236b03f`. Apenas checkpoints locais. Sem mudança no produto.

- [x] [T2 e P21](F2-MEDICOES.md). Quatro rodadas com ordem alternada. Entrada local do MCP e do editor,
  12 cliques reais e 168 cálculos em workers de Node e Edge. A mesma cavidade distingue flow, engagement e
  auto com 52 ciclos trocoidais. Trajetórias, movimentos, ligações, visualização e bytes Mach3 por estratégia.
  Pares JS e Rust no Faceamento Ø6,5 com a prévia de F0 preservada, 293 fragmentos e 147 movimentos.
- [x] P51 e P52. Quatro posições indexadas, 3450 × 1757 físicos a 150%, câmera SpaceMouse sintética,
  Canvas 2D para os percursos e NC inalterado. WebGL em controle separado de 40 mil segmentos.
  Duas camadas da sonda Rust em Vulkan, WebGPU e WebGL2. [Dados, hashes e vínculos](F2-DADOS.json),
  SHA-256 do JSON em LF `5f1712288f554e2b19a541ea9da57df06cd9fefeb95ce89eecbd68bca26fb93f`.
  Tempos frios e quentes, P95, maiores pausas, variação, CPU e memória por host. Nenhum ganho extrapolado.
- [x] Provas em `artifacts/131/f2-BEpI0q` e `artifacts/131/f2-safety-KgxY2R`. 82 testes dirigidos e 205
  da bateria crítica, zero falhas e saltos. Cancelamento e resposta tardia, volume WebGL2, quadrado 3D e
  cena em carga também passaram. Revisão independente de dados e limites. 106 registros originais com destino.

**Limites.** A bancada separa editor, workers, despacho local e sondas. CPU acumulada por lote, memória
residente nas extremidades. Um lote com troca de processo excluído da mediana de CPU. O perfil `scene`
isolado não resolve `operation_status`. Usado `inspector-reopen`, já validado em F1.
A integração do cliente fica em F3, cálculo das famílias em F5, segurança e NC em F6, cena completa em F7,
serviço MCP, B01 e plugins WASM em F10 e aparelhos físicos em F11. Sem certificação de fabricação ou distribuição.

**Pendência administrativa da #131.** O fechamento técnico de F2 está registrado localmente em
`96cfda1f808f959b52869573161f2d43b4429b42`. A revisão automática bloqueou a publicação do resumo técnico
por falta de autorização específica para divulgar dados locais. A tentativa de atualizar apenas o estado
não teve gravação confirmada. Na última leitura, a issue ainda indicava F1 encerrada e F2 como próxima etapa.
A atualização pública de F2 fica pendente para Alex. Não repetir a tentativa nem contornar a revisão.
A pendência não bloqueia a passagem técnica para F3 em sessão separada.

**Entrada de F3.** Conferir pasta, branch, HEAD, pendências, #131 e main. Revalidar estes controles antes
de alterar código. Para nova coleta consultar [reprodução](F2-MEDICOES.md#rastreio-e-reprodução).
Não recompilar por documentação.

```powershell
git branch --show-current
git rev-parse HEAD
git status --short
node tests/parity/f0-check.cjs
node tests/parity/f1-check.cjs
node tests/parity/f2-check.mjs
```

Primeiro teste no próprio cliente experimental, [FRT-01–08](FACE-ROTAS-F0.md) com P02–04.
Partir do exemplo limpo, acessar Operações → Faceamento → Ferramenta pela interface e editar Ø4 para
`6,5` com Tab. Conferir recusas, unidades, cálculo, prévia e Adicionar contra os controles selados.
Ligar a árvore e os comandos de F1, preservar o resultado ao cancelar. Completar FRT-10–15,
P49, V-XY/TAB/MENU/CALC, navegação, salvar cópia, reabrir e recalcular nos três layouts em Windows e WASM,
dez idiomas. Manter o bloqueio de simulação e NC da candidata e validar o fluxo antes de expandir.

## Histórico de F1 · encerrada em 01/01/2027

Abertura conferida em `experiment/131-rust-paridade`, árvore limpa, `1c6014c0b66898f3f8d10086293281aba11bf5b8`,
referência GitHub `fe9df17bdc9875d3366f924650b79fb10d4da0c5` inalterada e #131 aberta.
As provas anteriores do Faceamento e o auditor de F0 foram preservados.
**Código integrado testado `9238876973d6061f2350a79666275ff09437c8fc`**. Somente checkpoints locais.

- [x] P05 em `7f0adc6c206b8c582d6a6bc1e16662e5c8b900f8`. [Preferências](F1-PREFERENCIAS.md), 5.739 entradas
  em cada alvo, 4.190 chaves, dez idiomas, 233 campos dimensionais e dez reaberturas. A regressão de comprimento
  cobriu 10.550 casos. Quatro provas de localização egui. Idiomas de reabertura, 40 rótulos e 14 modelos por idioma.
- [x] [Tarefas e permissões](F1-TAREFAS.md) em `2587faa7c560e0df20c0f30870c283c1d794a282`.
  Foram 280 cenários por alvo com confirmação, geração, permissão, orçamento, progresso, tempo, recusa e cancelamento.
- [x] P18, P48, P20 e ESTADO-* em `91785ca64289ca70f2e9443ba6a0d723733ecc5d`.
  [Ferramentas e Fusion](F1-FERRAMENTAS.md), 688 eventos por alvo com 272 recusas.
  [Rascunhos](F1-RASCUNHOS.md), 307 casos por alvo. [Comandos](F1-ESTADO.md), 615 casos por alvo,
  incluindo 72 combinações de família, 40 sequências de desfazer e três decisões do worker com fixador.
  Os cinco relatórios acima conferem 7.629 entradas por alvo em conjuntos distintos. Não são contagem de recursos.
- [x] [FRT-09](F1-ESTADO.md) em `9238876`. A prova do portátil precedeu a admissão de `selected: false`.
  Após Adicionar, o destaque persiste ao desmarcar. Na reabertura o destaque começa vazio. O cálculo desmarcado
  conserva o resultado e não compõe a saída. Rodada 5, Windows DX12 e Edge WASM, três layouts por alvo,
  46 estados de reabertura e 48 de seleção sem divergências. Relatórios locais em `artifacts/131/face-reopen/run-5`.
  `measure.json` SHA-256 `222e1dba91e9da781eade9abf630d397df4487bc835116b5397c207d86a0a00c`.
  `selection.json` SHA-256 `50b514b565b1473b61b4d6327df49175907c0b3c37bfbef3a04ca29c98cd023f`.
- [x] Bateria integrada dirigida. 53 testes da biblioteca e do editor, 47 de projeto e 205 originais de riscos
  diretos. Os relatórios dos blocos incluem testes em comum. `native.mjs` passou em 3.782 entradas por alvo,
  com 2.048 decisões de estado. Navegação do recálculo com resposta tardia e rascunhos no portátil aprovados.
  A revisão do código levou a verificar montagem e contexto indexado, invalidar acabamento dependente de T
  e testar que um lote assistido cancelado mantém o programa anterior. Nenhum ajuste nos oráculos nem no legado.
- [x] [Rastreio](F1-RASTREIO.md) e auditor do marco `7a26bb938f87db0ece42a892306b1fa099da5bbe`.
  6.818 ocorrências com etiqueta F1, 3.907 registros de testes, 685 campos, nenhum destino indicado ausente.
  A reexecução `f1-inventory-8HqMcI` reproduziu o SHA-256 de `f1-inventory-QMYkLx`.
  As atribuições por consumidor conservam os IDs, inclusive P0. Não encerram os aceites individuais de F11.

**Limites e pendências.** [B19](BACKLOG.md) registra o roteiro original `project-units.cjs` inconclusivo.
As mesmas asserções passaram no portátil com en-US e espera explícita do cálculo. Clippy suplementar indisponível.
A prova gráfica da candidata cobre FRT-09 no exemplo reaberto. Entrada e saída integradas seguem em F3,
persistência geral e v54 em F4, 18 famílias e confirmação numérica, estoque, colisão e NC em F5/F6.
Adaptadores, recuperação real, cena e telas seguem em F7–F9. Serviços, SDK e plugins executáveis somente WASM em F10.
Uso real, reconciliação final, segurança e aparelhos físicos em F11. Sem aprovação de produto, envio a máquina ou distribuição.

**Passagem para F2.** Revalidar pasta, branch, HEAD, árvore limpa, issue e main. Com o ambiente de
[reprodução](F1-ESTADO.md#reprodução-e-retorno), executar os dois verificadores abaixo. A bateria de F1 e os demais
comandos estão nas fichas acima. Preservar as pastas locais. Em caso de divergência isolar o consumidor,
manter o cliente atual e retomar com uma cópia no último código verificado.

```powershell
git branch --show-current
git rev-parse HEAD
git status --short
node tests/parity/f0-check.cjs
node tests/parity/f1-check.cjs
```

O primeiro teste de F2 é estabelecer a entrada de T2/P21 com a peça e o detalhe fixos, registrar estratégia
efetiva e validar os dados antes de medir. Inspecionar `benchmarks/adaptive-3d-load-benchmark.mjs` e as referências
de P51/P52 em `benchmarks/path-renderer.md`. Separar legado, engagement do editor e auto do MCP.
Medir por host, com controle frio e quente, CPU, memória e tempos de cálculo e quadro. Sem otimização ou soma de PRs.

## Histórico de F0 · encerrada em 01/01/2027

**Ordem vigente do mantenedor às 00h40 BRT.** [Fases e critérios](FASES.md) prevalecem sobre a cobrança histórica de paridade integral na F0. Converter o JavaScript restante e reutilizar o Rust. Acabamento não essencial fica para depois. Marco de inventário, referência e viabilidade encerrado. Inventário semântico, implementação e homologação do produto continuam parciais. Aberturas antigas de F0 abaixo são fotografias históricas. Cada lacuna mantém ID e prova na [fase responsável](FASES.md). Os testes de segurança e de integridade continuam obrigatórios. Sem distribuição, merge ou alteração da main.

- [x] Reconfirmar `fe9df17bdc9875d3366f924650b79fb10d4da0c5` no GitHub, a árvore e os 1.898 blobs. 75.880 IDs únicos, 549 classificações de arquivos, 164 sinais de controle, 55 rotas, 8 estados e 12 variações. Duas revisões independentes, documental e de atribuição de fases. Permanecem pendentes os vínculos semânticos por consumidor, inclusive 1.349 associações iniciais, e os requisitos físicos e de produto.
- [x] [Faceamento encadeado](FACE-REABERTURA-RUST.md), núcleo `257bb8eed4871a43a74d53ceff96befc4da40c7c`, início da UI `da985752719d8a5b01f379b2e63f12d1ba46ad4e`, **código integrado testado `fc48115a6b577c16b512be69497e3226dec30a3c`**. 17 testes dirigidos de projeto. Na rodada 3 o Windows DX12 e o Edge WASM geraram e reabriram seis cópias iguais nos três layouts. Três releituras IndexedDB conferidas. 46 estados de reabertura sem divergências nas medições definidas, inclusive no WebGL2 em retrato. Abertura e cancelamento mediados, salvamento Windows em memória. Sem NC ou evidência física. Relatório local `artifacts/131/face-reopen/run-3/measure.json` · SHA-256 `b675f92781ac268dfa18d8ce1e1ea217f0be8e313a25523bd7095ae4cd65d1f4`.
- [x] Verificador de marco `3c4c94cb42d44e01ab03b75f7eca400534e6191e`. Os seis comandos abaixo passaram sem regravar controles. Índice de testes com 3.907 registros e zero órfãos na extração. Cobertura acumulada com 3.456 hashes e zero colisões. O seguimento dos 43 confirma 40 centros atingíveis, um seletor oculto e duas integrações ainda abertas. Dez idiomas, 40 rótulos e 14 modelos da reabertura. Esta bateria é a do marco F0 revisado. A suíte integral do aplicativo e a qualificação dos aparelhos são exigidas nos marcos de integração e em F11.
- [x] Tempos observados da rodada 3. Inícios das duas compilações entre 00h40m58 e 00h40m59. Cargo informou 4,21 e 6,77 s, em paralelo. A execução DX12 levou 20,56 s, terminou às 00h41m26. Edge iniciou às 00h41m31 e a comparação começou às 00h42m20. O intervalo inclui coordenação e verificações simultâneas, sem duração isolada de Edge ou tempo exclusivo de edição para inferir nova porcentagem.

```powershell
node tests/parity/f0-check.cjs
node tests/parity/test-inventory.mjs
node tests/parity/coverage.mjs
node tests/parity/reconcile-conditions.cjs
node tests/parity/conditions-followup.cjs
node tests/parity/face-reopen-languages.mjs
```

Usar o ambiente isolado descrito neste registro e os artefatos locais preservados. O coletor histórico `reconcile.mjs` exige cam-core idêntico ao da main. Manter essa exigência para a referência. Na experimental existem as interfaces condicionais rust-timing e rust-playback. Não regenerar DOM ou capturas nessa árvore para substituir os oráculos.

### Primeiro lote F1 · instruções cumpridas em P20, FRT-09 e ESTADO-*

- [x] Usar `src/app/app.js` em setOperationSelected, renderProgram e recalculateProgram, `src/ui/operation-state.js`, `src/ui/draft-tree.js`, [FRT-09](FACE-ROTAS-F0.md) e `tree-pending/reference`. A partir da operação pendente e pronta reaberta, registrar também os efeitos de desmarcar e remarcar no controle real. Comparar os comandos aplicáveis nos dois alvos.
- [x] Portar em bloco a autoridade de edição, inclusão, revisão, resultado e habilitação, em `native/src/editor/` e `native/project/`. Reaproveitar OperationFacts e separar identidade da linha ativa de inclusão. Não duplicar estado em egui. Hoje a amostra de recálculo em `native/project/src/face_host/reopened.rs` admite só a operação selecionada. Provar o caso desmarcado antes de ampliar a admissão, preservando as demais recusas. Conferir dirty, revisão, descarte de resposta obsoleta e seleção sem perda do resultado. Persistência geral em F4 e emissão só depois de F6.
- [x] Ao modificar o bloco executar `cargo test --locked --offline --manifest-path native/Cargo.toml --test editor`, os testes novos do contrato, `node tests/parity/native.mjs --captures --web` para as decisões afetadas e, se alterar a admissão ou projeção, os [testes dirigidos do projeto e da UI](FACE-REABERTURA-RUST.md#reprodução-dirigida) em pasta nova. Não repetir a rodada 3 nem recompilar por alteração só documental. Manter os testes originais, ligar ID → sucessor e registrar lacunas.

### Histórico até REG-ZERO-42

Os números de pixels e os estados de fase descritos a seguir não substituem os critérios atuais. Preservar as provas e o histórico de decisões.

> Durante desenvolvimento futuro, o objetivo é SOMENTE converter o código e interface atuais para Rust nativo mantendo a paridade; sem otimizações oportunistas, mudanças de design, novas funções nem correções de defeitos preexistentes. Registre tudo que encontrar no backlog, com evidência, e continue as demais tarefas. Corrija somente regressões causadas pelo porte. Proibido liberar risco crítico sem revisão; escale o ponto específico sem desviar o restante.

## Decisões de continuidade e plugins

- [x] **Retomada de REG-ZERO-28.** Código testado em `6d640092a48e3c26ae0e7ce6b6fc66c3b69e15e0`.
  [Resultados e comandos](MATERIAL-PAUSA-RUST.md). F0 global permanece aberto. A coleta de acabamento
  do portátil está salva. Próxima prova em REG-ZERO-29 com o botão real seguido de Shift+Tab e ArrowUp.
- [ ] **F10, somente planejamento por enquanto.** Adotar um executável de plugin WebAssembly comum,
  inspirado no SolidCraft, sem runtime JS próprio. Manter Rust/egui nativo e Rust/WASM no navegador,
  com apenas a ligação gerada de carregamento indispensável. Não iniciar a implementação antes desta fase.
  - [ ] Relacionar SDK 1 e relatórios do SDK 2, catálogo, instalação, atualização, recusa e remoção
    às permissões e restrições reais de cada edição. Definir versão, imports permitidos, formatos e erros,
    limites de tempo, memória e saída, interrupção, isolamento e interface declarativa renderizada pelo host.
  - [ ] Converter Setup Sheet de JS para WASM. Comparar dados, ordem, ficha, impressão, traduções, falhas
    e permissões. Provar carregamento e isolamento reais por alvo, inclusive web, tablet e modo offline
    quando disponível. Não declarar runtime de navegador viável sem evidência.
  - [ ] Mapear plugins legados, dependências JS, equivalentes, conversão, avisos, retorno e incompatibilidades.
    Não perder dados ou compatibilidade em silêncio. Bloquear substituição do fluxo afetado se faltar
    equivalência. Preservar o legado na transição e os demais contratos de integração da fase.
- [ ] **Passagem formal.** Concluir cada fase segundo a matriz e a bateria do marco. Consolidar aqui o ID,
  itens, versão de código testada, comandos, resultados e artefatos, decisões, limites e pendências,
  incluindo o primeiro teste da próxima fase. Um commit apenas de evidência aponta ao código testado
  e dispensa recompilação por si só. Conferir HEAD local, branch, estado seguro e registro na #131.
  Um lote parcial não encerra fase. Seguir trabalho independente durante bloqueios. Ao fechar, aplicar
  a passagem definida em [AGENTS.md](../../../../AGENTS.md#plugins-e-passagem-de-fase-da-131).
  O Dot valida a passagem e inicia somente uma sucessora na mesma worktree, sem concorrência.

- [x] **REG-ZERO-29, recorte de inspeção.** [Acabamento, foco e retorno](ACABAMENTO-PAUSA-RUST.md), `2e82d90db3a1a494ddf743fb5827ddd1740f4289`. Dezesseis estados do primeiro contato XYZ em tablets emulados e alturas verificadas em DX12, WebGPU e WebGL2. Pendente continuação integral, clássico e aparelhos. Próximo fluxo em REG-ZERO-30, Visualização de estoque e STL.

- [x] **REG-ZERO-30, recorte do seletor.** [Alternância de material e STL](VISUALIZACAO-PAUSA-RUST.md), `5109ff205365125ca5d41d05e571a887cb38758d`. 52 estados, malha, trajetória, câmera, estoque e desenho verificados nas duas orientações. Pendente Mostrar máquina e combinação com outros modos. Próximo teste REG-ZERO-31, Ver resultado final.

- [x] **REG-ZERO-31, busca final.** [Botão, nota, segurança e rolagem](RESULTADO-FINAL-PAUSA-RUST.md), `016e03c777e62b6caf9432547d4f6e0bd8b48016`. Quarenta estados, inclusive proximidade seguida de novo contato. Próximo teste REG-ZERO-32, retomada a 1× após inspeção de acabamento.

- [x] **REG-ZERO-32, retomada em 576².** [Segundo contato com o relógio registrado](RETOMADA-ACABAMENTO-RUST.md), `640036c6b55b2f761486f585414f1a67656fd516`. Retomada a 1× nos dois tablets emulados e regressão de volta a 288². Quatro coordenadas transitórias sem oráculo. Próximo grupo REG-ZERO-33 no layout clássico. [Registro de 29 a 31](https://github.com/gitalexcampos/oficina-cam/issues/131#issuecomment-8270229146).

- [x] **REG-ZERO-33** · [Inspetor clássico](INSPETOR-CLASSICO-RUST.md) em `1159741`. 38 estados em DX12/WebGPU, 20 de regressão do tablet em DX12/WebGL2. Recorte da cena e coluna direita. Seguem árvore clássica, máquina e fluxos externos. F0 aberto.

- [x] **REG-ZERO-34** · [Árvore clássica e unidades](ARVORE-CLASSICA-RUST.md) em `d58b55a`. 24 estados por alvo, 27 de regressão tablet, 11 testes dirigidos e 24 chaves × 10 idiomas. Foco, apresentação e revisão ao trocar mm/in/mm. Pendente qualificação externa, persistência e NC. Próximo recorte independente de F0, máquina ilustrativa.

- [x] **REG-ZERO-35** · [Máquina ilustrativa](MAQUINA-ILUSTRATIVA-RUST.md) em `e82a690`. DX12 e WASM, 44 estados e 29 regressões de painel dirigidas, 6 testes de malha e pose, 80 textos. Sem verificação de curso. Próximo ensaio independente, máquina ativa durante o acabamento e o novo contato.

- [x] **REG-ZERO-36** · [Acabamento com máquina ligada](MAQUINA-ACABAMENTO-RUST.md) em `65f5f54`. 58 estados, 352 chamadas de desenho e comparação das alturas em DX12 e WASM. 15 regressões dirigidas do lote 35. Saída da simulação e retorno ao editor seguem abertos.

- [x] **REG-ZERO-37** [Saída e retorno](SAIDA-EDITOR-RUST.md) · 17b37ee. X e Escape, modelo e percurso restaurados, Topo no editor. 62 estados DX12/WASM incluindo WebGL2 sem WebGPU. Foco em Simular do clássico fora do recorte. Próximo, Definir zero no editor. F0 aberta.

- [x] **REG-ZERO-38** [Definir zero no editor](ZERO-EDITOR-RUST.md) · 23d579f. 44 estados novos e 32 de regressão em DX12 e WASM. Cancelamentos, 18 caixas por escolha e invalidação após confirmar o centro da base. B17 separada. Próximo, Simular com resultado válido. F0 aberta.

- [x] **REG-ZERO-39** [Reabertura](REABRIR-SIMULACAO-RUST.md) pelo comando Simular com resultado XYZ válido, foco e primeira pausa por haste. 42 estados × 101 campos e 11 de regressão. Faixa e menu parciais.

- [x] **REG-ZERO-40** [Legenda do editor](LEGENDA-EDITOR-RUST.md), estados de percurso e limites, foco e toque com seleção G54. 80 estados × 98 campos, 42 estados de regressão de toque.

- [x] **REG-ZERO-41** [Simulação sem percurso](SIMULACAO-VAZIA-RUST.md) após novo zero, rodapé, controle desabilitado, retorno, sem proprietário. 50 estados × 128 campos e 5 textos, 13 de regressão. Ver B18.

- [x] **REG-ZERO-42** [Controles sem percurso](CONTROLES-SEM-PERCURSO-RUST.md), foco, recusas, preferências e abas. 114 estados × 172 campos e 5 textos. Recálculo pós-G54 de Paralelo 3D coletado só na referência. Próximo trabalho independente em P07/P22, abrir a cópia e recalcular Faceamento.

## F0.1 · Base e isolamento

- [x] GitHub e git ls-remote indicaram `fe9df17bdc9875d3366f924650b79fb10d4da0c5`. Nenhum delta desde a base de #131. Árvore `b247fbc2412982829aac6b6c11b4ecfbd233cd3a`. 1.898 blobs conferidos. A cópia de trabalho difere só por finais de linha nos textos normalizados. Versão visível v0.100.2 não identifica a revisão.
- [x] Worktree dedicada `experiment/131-rust-paridade` fundada no commit remoto. Os 438 documentos de origem foram copiados. A árvore original não recebe os novos relatórios. As 18 modificações da experiência anterior não foram trazidas.
- [x] Node 24.21.0, npm 11.19.0, Playwright Core 1.66.1 isolado. Dados gerados com npm ci pelo lock, sem scripts de instalação, npm run portable e npm run build. Windows x64, Edge headless 159.0.4402.78. Hash dos artefatos no manifesto. O hash do Wasm é dos 288.341 bytes decodificados de cam-bytes.js com WebAssembly.validate, sem alegar execução de cada export.
- [ ] Registrar binários de cada host, GPU, driver, fontes efetivamente rasterizadas e perfis físicos. A folha CSS foi lida no navegador. O teste não identifica qual fonte de fallback rasterizou cada glifo.

## F0.2 e F0.4 · Auditoria de origem

- [x] Revisar 114/114 sinais de arquivos e ligar 435/435 registros restantes a evidências ou ressalvas. Conferir separadamente fontes, ativos, documentação histórica, build e testes. [Relatório](ARQUIVOS-F0.md). Os 1.349 arquivos com associação na primeira coleta ainda exigem verificação de significado.
- [x] Revisar 164/164 sinais de campos. Há 129 referências, 32 moldes com 178 alvos e 3 expressões falsas. Outros 307 possuem marcação real. Preservar IDs e distinção entre controle, modelo e instância. [Expansões](CONTROLES-F0.md).
- [x] Associar entradas da simulação de usuário ao mapa técnico em ambos os sentidos. No lote portátil de 489 estados há 437 IDs distintos de campos montados, 150 com caixa visível em ao menos uma observação. Das 471 linhas históricas, 127 têm ao menos uma correspondência visível por ID, 11 delas na fila de 164. Não somar números de lotes diferentes. Nem visibilidade CSS nem a presença em um teste comprovam interação. [Dados completos](DOM-F0.md).
- [ ] Confirmar semanticamente por variante os campos e opções, revisar nomes sem ID e associações fracas. Permanecem por comprovar a operação efetiva, permissões, idiomas e valores nos outros contextos, inclusive recusa e recuperação. Conferir 18 tipos persistidos, saídas aplicáveis e recusadas dos 216 pares documentais e os contratos das 47 ferramentas MCP.

### Vinte IDs adicionais encontrados no DOM

| IDs ou família | Quantidade | Origem em src/ | Destino |
|---|---:|---|---|
| asm-target-all | 1 | assembly/assembly-targets.js:21 | Seleção em montagem |
| configuration-import-all, configuration-import-file, configuration-name | 3 | ui/configuration-tree.js:144–156 | Importação e criação de configuração |
| configuration-stock-from, configuration-work-offset | 2 | ui/configuration-machining.js:109 | Estoque e origem |
| fixture-device-{depth,height,opening,width} | 4 | safety/device-ui.js:29–35 | Fixador paramétrico |
| {tapPitch,threadPitch,threadPitchMin,threadPitchMax}-tpi e três variantes library-thread* | 7 | ui/thread-tool.js:16–35 | Edição derivada, sincronizar sem quantização extra |
| show-startup-project | 1 | i18n/language-ui.js:27 | Preferência da abertura |
| startup-settings-file | 1 | app/startup.js:84 | Mesmo gerador com prefixo distinto |
| workspace-layout | 1 | ui/tablet.js:24–42 | Preferência da interface |

Cada ID DOM tem entrada própria no relatório. Conservar os estados montado, visível, interagido e aprovado separados.

## F0.3 · Interface e retorno

**A única referência de aparência é a captura da main executada.** Material do manual, da versão pública, de protótipos e de PRs não incorporadas fica fora dos comparadores. As imagens locais não foram enviadas ao GitHub. Usar as pastas de cada execução sob `artifacts/131` em conjunto com os manifestos versionáveis.

| Lote | Prova de origem | Limite |
|---|---|---|
| ref e repeat | 53 estados em cada passagem, modelo de exemplo XYZ, Faceamento, pt-BR, escala 1, Windows, rede desligada | Mouse e teclado 1440×900, toque emulado e teclado 1024×768 e 768×1024. Download alternativo, seletores de arquivo automatizados |
| gallery | 88 + 85 + 85 estados | Configurações, atalhos, ferramentas, origem, troca de bancada, submenus e abas visíveis de 14 comandos nessa peça. V-carve indisponível no modelo inicial |
| adaptive | 3 × 31 estados | Desbaste comum, engagement, trocoidal e auto, retorno a comum. Mudança de estratégia e abas. Sem inferir equivalência de trajetórias das estratégias |
| boundary | 2 × 16 estados | Mesmas medidas com ponteiro fino e grosso. Fronteiras de largura 950, 940 e 600 e de altura 560 e 530, rotação e altura 370. Ver ui/tablet.js:6–10, 294–319 |
| plugins | 3 × 10 estados web | Origem local simulada, modo seguro e rejeições de arquivos sem instalar. [Provas](PLUGINS-F0.md) |

**UI-609C20AA0ED1 · MAP-7E2328E60391 · CAM-COMUM-diameter.** Controle de faceamento na entrada real da edição portátil. Abrir exemplo, Faceamento, Ferramenta, focar diâmetro. Ø4 mm, mínimo HTML 0,1 e passo 0,1. Digitar 1/0, 1/4 in, 6.5 e 6,5 com Tab entre as entradas. Observar NaN inválido, 6,35 e 6,5 mm. A vírgula é preservada durante a digitação. Tab passa para flutes. No último valor Vc 306,305283725, 15.000 RPM, avanço 1.800 e 0,06 por dente. Comparar controles e estado da edição ao mudar unidade, sem aplicar o limite do registro de comandos ao formulário.

| Modo | Caixa CSS x, y, largura e altura do diâmetro | Estilo computado |
|---|---|---|
| Clássico | 1096, 374.6875, 159.5, 35 | 13px Segoe UI, Arial, sans-serif |
| Tablet paisagem | 721, 335.1875, 140.5, 44 | 16px / 21.6px Segoe UI, Arial, sans-serif |
| Tablet retrato | 465, 335.1875, 140.5, 44 | 16px / 21.6px Segoe UI, Arial, sans-serif |

Calcular, visualizar, adicionar à sequência, baixar a cópia, fechar o perfil, abrir em outro e recalcular. Operação pronta, pendente ao reabrir e novamente pronta depois do recálculo. Conferir retorno e foco no relatório. Os seis ensaios deram 73 passes e 146 pontos. Os 50 parâmetros coincidem estruturalmente antes e depois. Ordem de chaves de objeto difere, ordem de listas preservada. Arquivo de exemplo no formato efetivo v2, sem forçar versão. Hash SHA-256 do projeto `09bb77e1db5e9f105d70400233dad1e91a6ee7d1ec097e0e4c354d9d2d317dee`, caminhos JSON `7748f386baa101259c97630705668802098f01db2aefb6e4ac22281605cb4cff`, NC de 4.934 bytes `43e95d2c54c608a262ee5e0bd3c445a82246d824adc02cb1ba9b145eb04644af`. Nenhum envio a equipamento. O ensaio captura o blob pelo verificador de saída. Não certifica a segurança física nem a entrega ao controlador.

**Repetibilidade.** 53/53 conjuntos de caixas, estilos capturados e foco iguais. 51/53 PNGs idênticos. Em 04-input-0 e 05-tab-0 do clássico a comparação ARGB integral indicou um único pixel diferente em (11,41) por imagem. Nenhuma tolerância global é inferida disso. Registrar diferença por região, verificar textos, ícones, recorte, limites e hit targets e repetir o controle. Desvios não explicados permanecem bloqueados. Sem regeneração automática de referência.

## Como reproduzir sem atualizar o controle

Usar worktree isolada no SHA, Node e Playwright nas versões acima. Definir CAM_BROWSER para o Edge e NODE_PATH para a pasta de módulos do driver de teste. Os scripts exigem perfis novos. Os nomes gravados existem apenas no ambiente local. Para repetir sem sobrescrever uma coleta, usar nova pasta de artefatos em outra worktree. `node tests/parity/reconcile.mjs` confere a coleta local contra os manifestos. A opção explícita `--write` é de autoria da referência, sem aprovação automática de nenhum desvio.

```powershell
npm.cmd ci --ignore-scripts --no-audit --no-fund
npm.cmd run portable
npm.cmd run build
foreach ($mode in 'classic','landscape','portrait') {
    node tests/parity/diameter.cjs "ref-$mode" $mode
    node tests/parity/diameter.cjs "repeat-$mode" $mode
    node tests/parity/diameter.cjs "gallery-$mode" $mode gallery
    node tests/parity/diameter.cjs "adaptive-$mode" $mode strategies
}
foreach ($mode in 'classic','landscape') {
    node tests/parity/diameter.cjs "boundary-$mode" $mode boundaries
}
node tests/parity/plugins.cjs
```

Passaram 11 testes em tests/auto/{ui/operation-state,ui/unit-fields,ui/project-units,projects/operation-drafts}.test.mjs e 14 em tests/auto/ui/{tablet-web,touch-gestures}.test.mjs. Ensaios tests/browser/{unit-fields,operation-drafts,tablet-offline}.cjs passaram. O último usa OFICINA_BROWSER, servidor loopback, cache real e atualização interrompida simulada. Asserções com injeção de estado no ensaio de rascunhos não comprovam um percurso interativo.

## F0.5–7 · Dependências e decisões

- [x] Liberar para trabalho experimental local apenas as decisões puras com comparador da origem disponível e casos verificados, começando por regras de layout, atalhos e estado da operação. Preservar a precedência dos bloqueios e a decisão de aprovação externa. Não derivar autorização de usinagem de um ícone.
- [ ] Medir separadamente todos os cenários ainda não exercitados. Incluir cálculos por família, geometria, seleção, movimento, colisão, simulação, pós, permissões, recuperação, integrações, idiomas e saídas. Usar as rotas P01–P55 e as tabelas originais como filas, sem supor exaustividade pela contagem.
- [ ] Validar Tauri e WebViews, PWA instalada em Android e iPad, IME, teclado virtual, toque e caneta reais, seleção nativa de arquivos, acessibilidade e retorno. Edge emulado não satisfaz estas condições.
- [ ] Fechar o denominador após conciliação integral nos dois sentidos e revisão independente. Não declarar paridade global, promover a candidata ou retirar o produto atual. Em qualquer regressão isolar a fatia, manter o cliente de referência e retestar a partir da cópia em perfil limpo.

## Lotes complementares da mesma revisão

- [x] [Importações e operações por DXF e JPEG](IMPORTS-F0.md). As 57 capturas documentam seleção, furo recusado, caminhos e cancelamento. Entalhe em V produziu 2 caminhos e 582 pontos. A operação de imagem produziu 75 caminhos e 17.318 pontos. Os hashes de caminhos coincidiram entre os três tamanhos. O tipo histórico rough permaneceu oculto nesta rota.
- [x] [Abertura, OBJ e busca de máquina](STARTUP-F0.md). Foram exercitados startup-model-file, obj-source-unit e mm-search. Nas 48 capturas, 5 grupos de verificação passaram em cada tamanho. No clássico usar Configuração → Máquina. No tablet usar Mais opções → Biblioteca → Máquina.
- [ ] Os resultados de importação não qualificam o NC, a simulação ou todas as combinações de geometria. Os lotes complementares não alteram retroativamente a contagem de DOM-F0.

Os cinco lotes principais do portátil totalizam 489 capturas que, com 30 de plugins, 57 de importação e 48 de inicialização e máquina, dão 624 arquivos de referência. A contagem inclui repetições e não representa percentual de cobertura. Exclui capturas intermediárias ou de diagnóstico.

- [x] [Validade e cálculo do diâmetro](VALIDADE-F0.md). O lote final medido acrescenta 96 pares PNG/ARIA em 21 contextos. O subtotal chega a 720 capturas com repetições. A primeira coleta de diagnóstico ficou excluída. Em 12 casos o CAM calculou e nos outros nove recusou. O editor e o comando têm critérios diferentes.
- [ ] [Testes por componente, edição e cálculo](NATIVO.md). Contar separadamente as entradas exercitadas em Windows e WebAssembly e os alvos ainda sem prova. Não somar casos de teste ao número de funções cobertas.
- [x] [Configuração e presets](FERRAMENTAS-F0.md). 87 estados, 17 IDs adicionais em relação ao primeiro lote e uma entrada de arquivo acionada indiretamente.
- [x] [Comando real de Faceamento](COMANDO-F0.md). 15 estados, seis cálculos, três recusas e seis gravações em memória no aplicativo de referência. Não regenerar o modelo do controle quando a malha F0 arquivada estiver disponível.
- [ ] Com esses lotes, 822 capturas de referência incluindo repetições. Não incluir diagnósticos nem screenshots da candidata. Deduplicar IDs por evidência e manter a F0 global em aberto.

## Organização, ensaios e consolidação

[Critérios obrigatórios de manutenção e porte de testes](ENGENHARIA.md) · [Dependências](DEPENDENCIAS.md) · [Cobertura cumulativa](COBERTURA-F0.md) · [Interrupção de download](OFFLINE-WASM.md) · [Segundo checkpoint](https://github.com/gitalexcampos/oficina-cam/issues/131#issuecomment-8241677047)

Correção do rótulo do subtotal divulgado. As 822 capturas são 792 do portátil mais 30 da web de plugins. O denominador de controles concretos deste recorte é 605 no portátil e três adicionais na web de plugins. Há 104 IDs sem montagem demonstrada no portátil e 277 montados sem evidência de caixa nem de ocultação deliberada. Não inferir cobertura das demais superfícies nem aprovação de uso pelos nomes encontrados.

## Bancada de cena e testes

- [x] [Referência instrumentada](CENA-F0.md) repetida nas duas orientações e no clássico. Seis estados de cena separados do denominador de controles.
- [x] [Catálogo inicial de testes](TESTES-F0.md) e [onze casos de Faceamento](TESTES-FACE.md). Cobertura parcial com oráculos conservados.
- [ ] [Camadas de cena](CENA-RUST.md). Comparador estrito bloqueia promoção. [Registro na #131](https://github.com/gitalexcampos/oficina-cam/issues/131#issuecomment-8241859252).

## Revisão posterior à bancada de cena

- [x] [90 novos estados](EXTRA-F0.md) na [união](COBERTURA-F0.md). Totais atuais substituem o subtotal de 822. 912 estados, 2.514 hashes, 611 de 613 IDs do portátil montados, 321 com caixa, 157 com hit e 42 acionados. Quatro outras chaves são seletores sem ID. Três IDs em lote web separado. Pendentes opções, visibilidade, ações, fluxos e dispositivos.
- [x] [Comando até os fragmentos](PREVIA-RUST.md) nos seis casos. Imagem ainda bloqueada. Não emitir NC.
- [x] [Transição WASM](TRANSICAO-WASM.md) apenas na bancada de cache.
- [ ] Entrada única pelo editor, cálculo, visualização, salvar, reabrir, desfazer e recalcular. Manter o produto atual até aceite.

## Clique real e seletores sem ID

- [x] [Quatro seletores](SELETORES-F0.md) observados nos três formatos. [Matriz acumulada](COBERTURA-F0.md) em 954 estados e 2.641 hashes de referência. Mantidos os 613 IDs de portátil com duas confirmações rotativas sem montagem comprovada. B10 no backlog. Lotes de GPU e de botão não integram o denominador dos campos.
- [x] [Controle do botão](GERAR-F0.md) medido duas vezes na referência. [27 casos](CLIQUE-RUST.md) de entrada e cálculo na bancada compartilhada, com teste de recusa.
- [ ] Igualdade visual e integração na mesma janela. [Último registro da issue antes da ligação do botão](https://github.com/gitalexcampos/oficina-cam/issues/131#issuecomment-8242301638).

## Primeira vista integrada

- [x] [Recusa de saída rotativa](RECUSA-ROTATIVA-F0.md) nas três dimensões. Total acumulado de 969 estados, incluindo repetições, e 2.687 artefatos verificados. 613 IDs portáteis montados, 330 com caixa, 162 com hit e 43 acionados. Mais quatro seletores sem ID e três IDs na web de plugins. Os indicadores anteriores permanecem históricos. A presença de um controle não fecha o seu comportamento.
- [x] [Entrada até a cena](INSPETOR-RUST.md) no subconjunto de Faceamento com 45 verificações em cinco rotas gráficas e três formatos. Teste visual bloqueado.
- [ ] Completar os fluxos e estados ausentes na referência e na candidata. Não promover ou emitir NC.

## Atualização da bancada após a primeira vista

- [x] [Grade](GRADE-RUST.md), [planos](PLANOS-RUST.md), [documento](PROJETO-RUST.md), [persistência em Wasm](PROJETO-WASM.md), [inclusão](ADICIONAR-RUST.md) e [tempo](TEMPO-RUST.md) verificados nos recortes descritos em cada anexo. Conservar a ligação aos testes e fixtures de origem. Nenhum aceite por família inteira.
- [x] [Referência real de Salvar projeto](SALVAR-F0.md) e [primeiro download sem vínculo](SALVAR-RUST.md) com cancelamento, título, recuperação relida após fechar a aba e admissão pendente pelo núcleo. Ajuste da área de desenho ao painel nos tablets verificado. Transporte Windows em memória.
- [ ] Bloqueios de fidelidade, acessibilidade, atalhos, segunda edição e salvamento, seletor do sistema, retomada após reinício, outras operações, PWA real, dispositivos físicos e produção permanecem. [Lote dos controles restantes](RESTANTES-F0.md) separado do índice. Não tratar cobertura estática como aceite.

## Progresso do inspetor XYZ

- [x] [Janela Windows](JANELA-RUST.md), [abertura em 125%](DPI-F0.md), [ciclo do painel](PAINEL-RUST.md) e [aborto da recuperação](RECUSA-SALVAR-RUST.md) nos limites de cada ensaio.
- [x] [Ø4 sem edição](DIAMETRO-INICIAL-F0.md) e [prova dirigida de cálculo e inclusão](DIAMETRO-INICIAL-RUST.md). Manter separados o cálculo intacto e a entrada explícita do mesmo número.
- [x] [Fundos, divisórias e identificação da cena](ESTRUTURA-RUST.md) medidos. Validar a vista em preparação e estável separadamente. Registrar os dois instantes.
- [ ] F0 e paridade visual abertas. Nenhum dos 27 quadros desta prova é idêntico. Continuar os comandos e estados reais da referência, sem aceitar uma função pela presença de um fundo, um título ou um controle montado.

## Continuidade após 1ebc01c · simulação e origem XYZ

- [x] [Linha do tempo e retomada](RETOMADA-REGIAO-RUST.md). Ver as provas de foco e arraste, contato,
  retomada, reinício e troca de qualidade e região na pausa. Em `e9e6c83`, 48/48 estados de REG-ACK-09b
  equivalentes nas medidas dirigidas, 0/48 imagens iguais. Não promover o ensaio com base no resultado numérico.
- [x] [Origem do bloco](ORIGEM-REGIAO-RUST.md). `624c08b` projeção, `744ae79` G54, `542c51b` escolha no rascunho,
  `ddd24f3` alças egui e saídas. Regressão da borda corrigida no componente. Faltam integração e qualificação visual.
- [x] [Regras da experimental](../../../../AGENTS.md) em `922c49c` e `fdf3c35`. A política anterior do legado permanece.
- [x] REG-ZERO-11 a 13. `89f88d9` integra a escolha de origem à pausa do bloco, `df4d89f` habilita
  o cancelamento pelo rodapé e evita medições com a barra incompleta. Em `076254d`, 9/9 testes de entrada e
  prova no Edge em retrato, dois dedos e cancelamento não confirmam a origem. [Evidência](ORIGEM-REGIAO-RUST.md).
- [x] [REG-ZERO-14](VISTAS-ORIGEM-RUST.md). `51912a5` mantém o mesmo rascunho, estoque e pausa nos quatro
  comandos de vista. DX12 nos três tamanhos e WebGL2 em retrato, 48 estados, 3.696 medidas iguais, 0/16 imagens iguais.
- [x] [REG-ZERO-15 e 16](VISTAS-ORIGEM-RUST.md). `614a6a9` valida cubo e Home com e sem cobertura.
  `fb94324` integra a linha do tempo, impede o toque através da barra sem bloquear o teclado e reproduz
  reinício e primeira pausa. 19 estados, 1.197 valores e 171 textos iguais, 0/8 imagens iguais.
- [x] [REG-ZERO-17](VISTAS-ORIGEM-RUST.md). `bcf1b74` compara 18 centros sobrepostos por perfil em Lateral,
  um clique ou toque real por ensaio. 496/496 valores, 0/4 imagens iguais. A prova termina ao invalidar.
- [x] [REG-ZERO-18](VISTAS-ORIGEM-RUST.md). `9051f54` liga Continuar ao mesmo estoque em seleção.
  Oito pausas estáveis iguais nas quatro rotas medidas, inclusive hash das 82.944 alturas por pausa.
  0/8 imagens idênticas. A bancada síncrona pode alcançar a segunda pausa um quadro antes.
- [x] [REG-ZERO-19a–c](VISTAS-ORIGEM-RUST.md). `e5ac818` preserva alvo, estoque e alerta durante a
  espera explícita. Cinco amostras DX12 e cinco WebGL2. O sinal da bancada foi injetado.
- [ ] 19d. Falta integrar reconstrução por orçamento, descarte por geração e reposicionamento transitório da faixa.
- [x] [REG-ZERO-20a–d](SUPERFICIE-ORIGEM-RUST.md). `49d82f2`, painel, câmera, foco e saída.
  76 estados, 7.793 valores exatos. Pedido de foco ao sair ainda não prova o editor integral.
- [x] [REG-ZERO-21a–c](TOQUE-ORIGEM-RUST.md). Pinça, rotação, deslocamento, cancelamento e
  guarda das alças em dois tablets emulados. 96 estados, 10.656 valores exatos em DX12 e Web.
- [x] [REG-ZERO-22a–c](TOQUE-PAUSA-RUST.md). Câmera da montagem sem máquina durante a pausa,
  72 estados e mais 48 de regressão no seletor. Alerta, relógio, ponta e alturas preservados.
- [ ] 20v, 21v, 22v. Respectivamente 0/31, 0/16, 0/16 recortes idênticos nos novos cenários.
  Conferir anel de foco, realce após toque e janela inteira.
- [x] [REG-ZERO-23a–d](GAVETAS-PAUSA-RUST.md). Transições de Projeto e Simulação, restauração,
  escolha e cancelamento nos dois tablets. 40 estados, 6.120 valores e 200 textos exatos.
- [ ] 23v. Nas capturas, abas em lados correspondentes. Faltam janela inteira, ações da árvore e volta ao editor.
- [x] [REG-ZERO-24a–c](ARVORE-PAUSA-RUST.md). Expansão, foco, roda e restauração da árvore
  nos dois tablets. 54 estados, 9.828 valores e 270 textos exatos no fluxo restrito.
- [ ] 24v. Seções nas áreas esperadas. Arquivos, menus, ações de modelo, configuração, unidades,
  rascunho e acesso físico ainda pendentes.
- [x] [REG-ZERO-25a–d](INSPETOR-PAUSA-RUST.md). Percursos e ferramenta no inspetor,
  42 estados e buffer de exibição completo. Regressão de sim-region no DX12.
- [x] [REG-ZERO-26a–d](PORTA-FERRAMENTAS-PAUSA-RUST.md). Transparência, bloqueio,
  restauração e percursos em 90 observações de tablet DX12 e Edge WASM.
- [x] [REG-ZERO-27a–e](ILUMINACAO-PAUSA-RUST.md). Modos de luz, direção e contraste na cena.
  152 estados, 35.264 campos, 912 textos. Sete chaves e 70 traduções verificadas.
- [x] [REG-ZERO-28a–e](MATERIAL-PAUSA-RUST.md). Onze materiais do bloco na pausa XYZ,
  116 estados, 80 mudanças de cor, 200 entradas de catálogos e 48 regressões de seletores.
- [ ] 28v. Inspecionar acabamento e retorno à qualidade Detalhada na pausa, com alvo
  de tempo, altura, revisão e alerta próprios. Persistem as lacunas de 27v fora de material.
- [ ] I18N-131. Preservar pt, en, es, de, it, fr, ru, tr, pl e zh-TW em uma camada Rust compartilhada.
  Reutilizar chaves de `src/i18n`, alertas de segurança e tabelas de montagem. Conferir fontes e glifos
  inclusive CJK offline, marcadores, formatos, unidades, idioma salvo e fallback de cada alvo.
  Validar por lote nos dois layouts, com lacunas registradas antes do aceite. Primeiro recorte em REG-ZERO-27.
  Permanecem REG-ZERO-10v, F0 global, dispositivos físicos, offline e paridade do programa completo.

### Cadência a partir de REG-ZERO-20

Seguir [AGENTS.md](../../../../AGENTS.md). Agrupar fluxos coesos de baixo risco, sem quota por controle.
Reusar a referência selada, compilar e comparar uma vez por alvo do lote. Retestar o recorte de uma divergência.
Validar risco crítico imediatamente e manter os marcos integrais. Registrar janelas pelos logs existentes,
descontando sobreposição. Não executar provas só para medir tempo.

Em 31/12, 16h05–17h05 (UTC−3), estimativa local pelos logs de Cargo, evidências e commits:
cerca de 28 min de análise/edição, 6 min de compilação, 16 min de testes/comparações e 10 min de
espera/registro. Compilar e comparar ocuparam juntos cerca de 37% da janela, sem contar duas vezes
aproximadamente dois minutos paralelos. Separação entre desenvolvimento e espera incerta em vários minutos.
Sem base para extrapolar à sessão toda.
