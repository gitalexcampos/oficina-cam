# F5 · P24 · Proposta de validação dos 19 pares de círculos

**Especificação para decisão da manutenção CAM. A implementação permanece bloqueada.**
Em 01/01/2027, o escopo aprovado inclui examinar a geometria de entrada dos 19 pedidos
da [matriz](F5-TRANSFERENCIA.md#matriz-de-divergências-na-entrada). O [critério de produto](F5-TRANSFERENCIA.md#critério-de-produto-para-os-19-pares-p24)
admite percursos diferentes com peça e condições de usinagem equivalentes e segurança
comprovada. O aval de produto não aprova uma alteração da verificação de vizinhos.

## Três etapas de validação

| Etapa | O que conferir | Limite da conclusão |
|---|---|---|
| 1. Desenho e seleção | Mesmo DXF, unidades, origem, dois identificadores distintos na ordem selecionada, perfis fechados, centros e raios válidos. Conservar as entidades originais. | Identifica o que o operador selecionou. Um desenho válido pode dar origem a operações incompatíveis. |
| 2. Geometria efetiva | Distinguir o contorno original, o alvo com offset e o anel compensado em cada passagem. Associar ferramenta, lado, sobremetal, largura, passo e níveis ao pedido atual. Conferir os dois perfis. | Determina as geometrias que precisam de avaliação. A primeira passagem não comprova as demais. |
| 3. Segurança da operação | A manutenção define em B22 a geometria protegida, a etapa e a margem. A revisão de segurança deve avaliar a prova de separação e de inclusão, as entradas, rampas, cortes, ligações e retrações, inclusive entre amostras e após arredondamento. | Só uma validação completa vinculada ao pedido pode fundamentar um aceite. Dúvida, falha, edição ou cancelamento impedem usar o resultado. Exportação bloqueada. |

O [planejador atual](../../../../native/project/src/machining/planar/circle.rs#L552-L584)
recusa os 19 pedidos antes de montar o percurso. A recusa genérica não comprova invasão.
As três etapas são requisitos de evidência. Nenhuma delas cria uma segunda via de cálculo.

## Evidência que separa as etapas

Os 19 pedidos contêm **11 combinações de modelo e seleção, 12 conjuntos de contornos
alvo e 13 geometrias de primeira passagem**. Um único desenho com a mesma seleção
a 17° e separação nominal de 10,0054 mm dá seis aceitações e três recusas no JS.

| Pedidos desse desenho, sem o prefixo `profile-extra-` | Resultado observado na referência |
|---|---|
| `multiple`, `single`, `steep`, `directed`, `continuous`, `tabs` | Seis respostas distintas e cinco sequências de trajetórias. `multiple` e `directed` têm pontos idênticos e diferem no campo `profile2d.spindle`. |
| `width` e `allowance` | O alvo se mantém. A largura e o sobremetal produzem a mesma série de consultas na primeira passagem. Ambos são recusados. |
| `offset` | O alvo muda nos dois perfis. A série de consultas difere da anterior. Também há recusa. |

Conferência em memória em `50b26f1d81d923240f54e9a79166dc5afc29e1fb`, referência
`fe9df17bdc9875d3366f924650b79fb10d4da0c5`. Para reproduzir a classificação com Node 24.21.0,
usar [cases()](../../../../tests/parity/f5/profile-extra.mjs) e conferir o SHA-256 do JSON
dos 22 registros contra `profile.sha256` de [preparação](F5-PREPARACAO-DADOS.json),
`f4e4e3d99b3cff1ef7c4970c5a304d81cfea6102297e1d76a2be7f9bc50efe85`.

1. Filtrar pelos 19 IDs de `profile.pending`. Agrupar por `[input.model, input.p.dxfProfileIds]`
   e, separadamente, por `resolveProfileGeometry(input.model, input.p).loops`
   da [referência](../../../../src/cam/2d/profile-2d.js#L313-L355), preservando a ordem.
2. Consultar `profiles.shapes` em [consultas](F5-CONSULTAS-DADOS.json). O [verificador](../../../../tests/parity/f5-reference/pairs.mjs)
   conta geometrias por anéis compensados e contornos alvo. O campo `trace` identifica
   a série de distâncias medida em bancada, inclusive cordas dispensadas pela operação.
3. No único grupo com aceites e recusas, conferir o modelo e a seleção por igualdade
   estrutural. Comparar `expected.paths` e depois o objeto `expected` completo.
   A diferença de metadados não demonstra, por si só, uma inversão física da rotação.

## Decisões necessárias

**B22 · manutenção CAM.** Registrar qual representação recebe a garantia de distância
(contorno nominal, contorno alvo discretizado ou ambos), em que etapa se avalia a
inclusão e onde a margem deve ser comprovada. Explicitar o tratamento da igualdade,
da discretização e do arredondamento, sem reduzir a proteção. O JS compara as cordas
com o raio da ferramenta mais 0,0015 mm. Nos dez aceites, a [comparação com círculos ideais](F5-ALTERNATIVAS.md#dois-círculos-ideais-completos)
fica abaixo de 1,0015 mm em nove casos com dois círculos nominais e em três com os
segmentos finais contra a vizinha ideal. São medições diferentes. Em nenhum dos três
ficou demonstrada colisão. A divergência impede inferir segurança pelo aceite do JS.

**Revisão 5 · escopo e segurança.** A [negativa automática](F5-PREPARACAO.md#p24--divergências-e-aprovações-pendentes)
continua vigente sobre a exposição de `segment_gap` em `vertical.rs` junto à mudança da
verificação em `circle.rs`. A definição de B22 não revoga essa negativa. Uma proposta
concreta inédita precisa identificar os arquivos, o efeito sobre as recusas e a prova
de preservação da guarda vertical e das demais proteções, antes de qualquer integração.

Não há mudança funcional nova admissível para submeter nesta etapa. O processo local
de revisão automática avalia ações concretas. O [fluxo de revisão do repositório](../../../development/security-checks.md#reviewing-a-pull-request)
examina alterações de um PR e seu SHA. A inspeção estática de arquivos não certifica
a segurança CAM. Não houve reenvio da mudança negada nem abertura de PR.

## Critérios de aceitação após as decisões

- **Três inclusões.** Em `crossing`, `tangent` e `nested`, conferir a primeira falha
  na ordem da referência, origem, vizinha, corda, causa e mensagem. Em `nested`,
  preservar as 234 consultas anteriores como evidência de precedência. O [aviso do painel](F5-AVISO-CIRCULOS.md)
  não encerra o caso.
- **Seis recusas por distância.** Conferir os mesmos dados em `below`, `diagonal-below`,
  `oblique-below`, `width`, `offset` e `allowance`. Distinguir a [primeira falha do mínimo](F5-PARES.md).
  Nos nove erros, nenhuma trajetória utilizável, gravação de resultado ou saída.
- **Dez aceites.** Conferir os seis da tabela e `boundary`, `diagonal-above`,
  `oblique-above` e `y-axis`. Exigir prova da peça resultante, material removido e
  preservado, profundidades, guias, ferramenta, avanços, sentido, rotação e segurança
  integral. Verificar os dois lados do limite e a igualdade. Se a garantia de B22
  conflitar com a referência, manter a pendência e o bloqueio.
- **Regressão.** Usar os pedidos intactos no editor em Windows e WASM, os controles
  `separate`, `interior` e `above`, a guarda vertical, os dez idiomas, cancelamento,
  resposta tardia, edição, recálculo e reabertura. Preservar B20 e a inelegibilidade
  de exportação. O teste [anterior](F5-AVISO-CIRCULOS.md#testes-e-reprodução) registra
  o comportamento atual. Os critérios acima ainda aguardam comprovação integral.
