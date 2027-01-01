# F5 aberta · pausa dos 31 casos e transferência para contexto novo

**Atualização após o [lote 1 de P24](F5-DIAGNOSTICO-P24.md)** em `aabb2c4316a3ebfa745b8d658ec7d0114276df65`.
Das 33 divergências, nove recusas já têm diagnóstico comprovado nos dois alvos
e duas hélices foram validadas somente no editor. Restam dez pares de círculos
sem percurso Rust e doze desbastes pausados. A revisão automática permitiu a
ação restrita ao diagnóstico após recusa. B22 e a revisão 5 para o lote 2
continuam pendentes. Exportação bloqueada. O texto abaixo preserva o histórico.

**Decisão de Alex em 01/01/2027.** Pausar os 19 pares de círculos P24 e os 12
desbastes P31. Preservar as duas hélices comprovadas no editor e o bloqueio de
exportação. A [matriz de entrada](F5-TRANSFERENCIA.md#matriz-de-divergências-na-entrada)
mantém os 33 IDs e as respostas históricas. O quadro abaixo registra a situação atual.

| Grupo | Resultado comprovado | Situação |
|---|---|---|
| 2 hélices P31 | Operação integral no editor experimental em Windows e WASM | Preservar a solução restrita. Sem saída. |
| 9 recusas P24 | O JS identifica invasão. O Rust recusa antes de verificar a vizinha. Há explicação adicional em três casos. | Pausadas. Falta comprovar causa e diagnóstico. |
| 10 aceites P24 | O JS gera percursos. O Rust devolve `unsupported planar context`. | Pausados. Falta a decisão B22 e a revisão 5. |
| 12 desbastes P31 | A reabertura em Rust devolve `UNSUPPORTED_OPERATION`. | Pausados. Falta a revisão 1. |

**Condição de retomada.** Somente com nova orientação de Alex ou decisão técnica
legítima acompanhada de evidência material nova. Uma retomada não revoga as
[cinco negativas](F5-REVISAO.md#cinco-decisões-de-revisão-pendentes). Não repetir
sondas, consultas ao Claude ou edições negadas para tentar superar a pausa. Não
delegar nem reproduzir por outra via as mudanças recusadas. Manter B20 bloqueado,
as escolhas de mergulho vinculadas à sessão, operação e ferramenta e o cálculo
protegido síncrono. Nenhum resultado desta transferência habilita simulação, NC,
uso de máquina ou liberação de produto.

## Evidências e pareceres preservados

Referência congelada `fe9df17bdc9875d3366f924650b79fb10d4da0c5`. Entrada limpa
`2d45cd01ac82bcc8d710d38d4954ad4a827b62ab`. As fontes abaixo contêm os
comandos, hashes e limites das provas. O [plano do Claude Máx](F5-ENTRADAS-GEOMETRICAS.md#revisão-do-plano-recebido-do-claude-máx)
foi confrontado com a referência. O [complemento e a avaliação das hipóteses](F5-HELICES-EDITOR.md#complemento-do-claude-máx-e-limites-dos-demais-pedidos)
distinguem os componentes demonstrados das decisões de segurança pendentes.

### Hélices preservadas

O plano separou projeção, composição da operação e vínculo com o pedido exato.
Em `741f7c522777ae0943133eae2f20e720ab5a1050`, a solução específica para
`stock-edit-adaptive3d-2` e `stock-edit-adaptive3d-5` comprovou as três paredes por
nível e a seleção, inclusive no piso, sem expor a API recusada na revisão 2.
Foram oito trajetórias e 2.412 pontos com metadados, cancelamento, resposta tardia,
recálculo e reabertura. Os [testes do editor](F5-HELICES-EDITOR.md) e a
[regressão dos 53 cenários por alvo](F5-AVISO-CIRCULOS.md#testes-e-reprodução)
não qualificam uma família inteira de operações.

### P24 · pares de círculos

- A [especificação de entrada](F5-VALIDACAO-CIRCULOS.md) separa desenho e seleção,
  geometria efetiva por passagem e segurança integral. As [consultas da referência](F5-CONSULTAS.md)
  coincidiram em 6.086 medições. O Claude retirou a hipótese de distância entre
  cordas inferior a 1 mm nas nove recusas. A prova exata de 426.158 pares em
  `a9a09b77af98b7c75ab83ee6fb737ec67582c156` só a confirmou em cinco.
- Nos três casos de inclusão, o [painel](F5-AVISO-CIRCULOS.md) explica o primeiro
  ponto em dez idiomas, preservando a recusa bruta. Nos outros seis, a primeira falha
  é de distância positiva. Exigir origem, vizinha, primeira corda, causa e mensagem
  corretas nos nove. A igualdade do desfecho isolado não fecha a divergência.
- Só nesses 19 pedidos vale o [critério de produto](F5-TRANSFERENCIA.md#critério-de-produto-para-os-19-pares-p24)
  que dispensa igualdade ponto a ponto. Nos dez aceites, os 72 percursos e 12.152
  pontos são referência para confrontar peça, material preservado e removido, guias,
  condições de usinagem e segurança completa, incluindo ligações e arredondamento.
- A manutenção CAM decide em [B22](BACKLOG.md) a geometria protegida, etapa, igualdade
  e margem aplicável, sem reduzir a proteção. Entre os dez aceites, nove distâncias
  nominais e três distâncias das linhas finais à vizinha ideal ficaram abaixo de
  1,0015 mm. As [medições](F5-ALTERNATIVAS.md#dois-círculos-ideais-completos) não
  provam colisão nem segurança. A revisão 5 continua necessária para qualquer mudança
  na verificação dos vizinhos. A negativa sobre `segment_gap`, `vertical.rs` e
  `circle.rs` permanece vigente.

### Última consulta ao Claude Máx e alcance do teste

A consulta conceitual sobre as três etapas foi enviada uma vez e respondida às
15h35. O parecer sugeriu cruzar cada aceite com cada recusa, verificar se as
diferenças de parâmetros e de geometria sobrevivem às etapas e usar só desenho e
seleção como controle negativo. Não usar ID, nome, fuso ou a ausência de resultado
após falha para distinguir respostas. O ID serviu apenas para vincular os registros.

Na conferência em memória, `profile.pending` de [preparação](F5-PREPARACAO-DADOS.json)
e `observations` de [pares](F5-PARES-DADOS.json) coincidiram por ID, SHA-256 e classe
da referência. Os dez aceites e nove erros formaram 90 cruzamentos. A [classificação
anterior](F5-VALIDACAO-CIRCULOS.md#evidência-que-separa-as-etapas) já havia comprovado
o único grupo misto de modelo e seleção, com seis aceites e três recusas.

| Campos iguais exigidos cumulativamente nos registros | Cruzamentos ainda indistinguíveis |
|---|---:|
| `separation` e `degrees`, que nesta amostra isolam o mesmo grupo de nove | 18 de 90 |
| Mais `sourceEdges`, contagens de arestas dos alvos | 12 de 90 |
| Mais `sampledEdges`, contagens da primeira passagem compensada | 0 de 90 |

O offset separa seis cruzamentos. Nos doze restantes, os seis aceites têm 158
arestas por anel e as variantes de largura e sobremetal têm 159. A contagem
distingue esses registros sem explicar o veredito. A sugestão de confrontar
**todas** as passagens e campos não foi executada integralmente. Um campo constante
pode desaparecer sem ser detectado. Não usar essas contagens como critério de
segurança, regra de cálculo ou prova de equivalência.

### P31 · desbastes reabertos

Os [12 pedidos](F5-PAINEIS-DADOS.json) combinam quatro orientações e três ferramentas.
As [entradas verificadas](F5-ENTRADAS-GEOMETRICAS.md) incluem 222 faixas e a prova
das [666 sementes](F5-GEOMETRIA-DA-SELECAO.md). O controle simétrico deu cinco
candidatos e quatro intervalos. O Claude retirou a hipótese de partição contígua
e propôs confrontar domínio, termo e origem, incluindo sobreposições e extremos
ilimitados. A deduplicação perde a identidade de origem. Remover ou encurtar um
termo deve invalidar a comparação.

O [leitor de varredura](F5-ALTERNATIVAS.md#p31--doze-reaberturas) reproduziu 14.504
valores para as fresas plana e esférica com consultas recebidas da referência.
Não representa a cônica esférica, com outras 6.604 varreduras. Ausência de violação
não certifica a faixa. A revisão 1 mantém recusados os adaptadores em `parallel.rs`
e `parallel/grid.rs`. Falta contrato autorizado para altura, contato, testemunha,
cobertura entre amostras e verificação após arredondamento nas três ferramentas.

Após retomada autorizada e revisão aplicável, exigir escolha autônoma de amostras,
[5.582 contatos, 1.130 intervalos e 21.108 varreduras](F5-CONSULTAS.md#desbaste-reaberto)
e comparação completa de 888 percursos e 7.026 pontos. Nos dois grupos pendentes,
usar os pedidos intactos no editor Windows e WASM, controles válidos e inválidos,
cancelamento, resposta tardia, recálculo, reabertura e bloqueio de gravação após falha.
A documentação desta pausa não repetiu os ensaios.

## Próximo bloco independente em contexto novo

A Dot deve verificar o checkpoint comunicado, a árvore limpa e o encerramento
desta sessão antes de iniciar outra na mesma pasta e branch. Ler [AGENTS](../../../../AGENTS.md),
[FASES](FASES.md), [EXECUCAO](EXECUCAO.md) e este registro. Manter um único escritor
em `C:\Users\Alex\Documents\Codex\oficina-cam-131`, branch `experiment/131-rust-paridade`.
F5 aberta. Não iniciar fases dependentes sem os respectivos pré-requisitos.

Sugestão para a nova sessão, ainda sem implementação neste lote, é o porte direto de
`asm-pick-parts`, seleção dos alvos da operação por clique na vista da montagem fixa.
A [lista de peças](F5-FUROS-STEP.md#lista-de-peças-a-usinar-na-montagem-fixa) foi validada
em `7ecea66892ee9c2a5c5c918f2b3a68216a898025`. Conferir o comportamento da referência
e a sincronização da vista com a lista, inclusive duplicação, remoção e descarte de
prévia. Reaproveitar os controles de montagem em Windows e Edge, preservando as provas
e os binários existentes. Não habilitar cálculo de montagem. Sem mudança no legado,
na main ou no OficinaCAD, sem publicação, push, PR, merge ou edição externa da issue.
