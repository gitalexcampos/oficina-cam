# P24 · Lote 1 · Pedido de revisão: diagnóstico das nove recusas

Para a revisão 5 (escopo e segurança de `circle.rs`). Redigido em 01/01/2027 sobre `258d0364`,
branch `experiment/131-rust-paridade`, referência JS `fe9df17b`.
**Nada foi implementado no projeto.** Este pedido vale sozinho e não pede a aprovação do lote 2.

## Decisão solicitada

Autorizar que, **depois** de a guarda atual recusar um par de círculos, o Rust informe o motivo que o JS
informaria. O pedido continua recusado em todos os casos.

| Casos | Hoje | Depois do lote 1 |
|---|---|---|
| 9 recusas do JS | `unsupported planar context` | Mensagem do JS, no idioma do operador |
| 10 aceites do JS | `unsupported planar context` | Sem mudança |
| 3 controles | Percurso igual ao do JS | Sem mudança |

Mensagem: "O percurso externo invade outro contorno selecionado. Ajuste o offset, a largura ou a fresa."

## O que muda

O ponto de entrada é a guarda de vizinhos em `native/project/src/machining/planar/circle.rs`, linhas 563 a 569.
A condição da guarda fica como está. Muda só o texto do erro que ela devolve.

1. A guarda recusa, com a mesma comparação de hoje.
2. Com exatamente dois perfis, o diagnóstico examina a passagem lateral que a guarda recusou.
   Percorre os contornos na ordem da seleção e as cordas na ordem do anel, como `checkProfileNeighbors`.
3. Dispensa a vizinha quando as caixas estão separadas por mais que o limite, como no JS.
4. Na primeira corda com ponta dentro da vizinha, ou a menos de raio da fresa mais 0,0015 mm do polígono,
   devolve a mensagem do JS. A igualdade não conta como falha.
5. Em qualquer outro resultado devolve `unsupported planar context`: nada encontrado, três ou mais perfis,
   número fora da faixa, estouro ou limite de trabalho. Um cancelamento segue como cancelamento.

O anel, os alvos e a tolerância são os que `circle.rs` já calcula. A comparação usa inteiros exatos, sem
tolerância nova.

### Garantia estrutural

O diagnóstico só é chamado dentro do ramo que já retorna erro, e seu resultado só escolhe o texto. Ele não
devolve distância, não recebe percurso e não tem como dizer "aprovado". **Mesmo com defeito, não consegue
liberar um percurso. O pior efeito é uma mensagem errada.**

## Diferença para a proposta negada

| | Negada | Lote 1 |
|---|---|---|
| Guarda de vizinhos | Substituída pelo teste de cordas | Mantida, sempre primeiro |
| Efeito possível | Aceitar pedidos antes recusados | Nenhum aceite novo |
| `vertical.rs` e `segment_gap` | Alterado e exposto | Não tocados nem chamados |
| Validação | Ausente | Abaixo, com critérios de aceite |

O motivo de escopo da negativa permanece em parte: `circle.rs` precisa mudar. É essa a autorização pedida.

## Evidência em bancada isolada

Protótipo Rust fora do repositório, compilado para Windows e WASM, comparado com as funções originais do JS.

| Ensaio | Resultado |
|---|---|
| 9 recusas: contorno, corda e causa contra `F5-PARES-DADOS.json` | 9 iguais |
| 10 aceites e 2 controles externos | Nenhuma falha apontada, como no JS |
| 6.000 pares aleatórios, com raios de 2 a 11 mm, sobreposição, inclusão, sobremetal e largura | 6.000 iguais ao JS |
| 25 separações vizinhas do limite, de −12 a +12 passos de 2⁻⁴⁹ mm | 25 iguais: 10 recusas e 15 aceites |
| Windows contra WASM, em todos os ensaios | Nenhuma diferença |

Um primeiro ensaio com 100 pares ficou inconclusivo em 25, por representar mal coordenadas abaixo de 1 mm.
A grade inteira passou de 2⁻⁵² para 2⁻⁷² mm, e a tabela traz os resultados posteriores.

| Caso | Contorno | Corda | Causa | Folga no JS, mm |
|---|---:|---:|---|---:|
| `below` | 1 | 78 | distância | 1,0014999990 |
| `crossing` | 0 | 0 | inclusão | — |
| `tangent` | 0 | 0 | inclusão | — |
| `nested` | 1 | 0 | inclusão | — |
| `diagonal-below` | 0 | 19 | distância | 1,0010329525 |
| `oblique-below` | 0 | 7 | distância | 1,0011251695 |
| `width` | 0 | 3 | distância | 1,0012267241 |
| `offset` | 0 | 2 | distância | 0,9644885222 |
| `allowance` | 0 | 3 | distância | 1,0012267241 |

**Não testado:** integração em `circle.rs`, editor, Edge, cancelamento e limite de trabalho. Os anéis da
bancada vieram do JS. A igualdade deles com o Rust já consta em `F5-ENTRADAS-GEOMETRICAS.md` (38 anéis).
O WASM rodou em Node.

## Arquivos

| Arquivo | Mudança |
|---|---|
| `planar/neighbor_diagnosis.rs` | Novo. Diagnóstico e inteiros exatos, privado de `circle.rs`, sem dependência nova |
| `planar/circle.rs` | Escolha do texto no ramo da guarda |
| `editor/profile_note.rs`, `editor.rs`, `operation_editor.rs`, `operation_editor/tools.rs` | Retirar o aviso provisório de três casos. Ele só aparece com a recusa genérica e fica inalcançável |
| Testes que fixam a recusa genérica | `f5-profile-note-check.mjs`, `f5-profile-note-panel.mjs`, `f5-floor-edge.mjs`, `f5/blocked-panel.mjs`, `f5-geometry-inputs.mjs`, `f5-variants-check.mjs`, `centers.rs` |

Não há texto novo: `Editor::finish` já traduz a recusa pelo catálogo. Os JSON de evidência congelados não
mudam. Os testes passam a esperar o erro do JS nos nove casos. Ficam intactos `src`, `cam-core`, `vertical.rs`,
tolerâncias, autorizações e exportação.

## Critérios de aceite

Todos em Windows e WASM no Edge, salvo indicação.

1. Nove recusas com a mensagem do JS, por chamada direta e pelo editor. Teste unitário de contorno, corda e causa.
2. Dez aceites ainda com `unsupported planar context`. Três controles idênticos ao JS.
3. **Nenhum pedido recusado antes passa a ter percurso**, nos 22 casos e em 6.000 pares aleatórios.
4. Nos nove casos, nada a salvar, prévia invalidada, resultado inelegível e exportação bloqueada.
5. Mensagem correta nos dez idiomas, após edição, recálculo, cancelamento, resposta tardia e reabertura.
6. Três perfis, número não representável, estouro e limite de trabalho mantêm a recusa genérica.
7. Guarda vertical, B20 e as duas hélices sem mudança. Aceites fora dos 19 idênticos bit a bit.

Se qualquer item falhar, não integrar. Para reverter, basta desfazer o lote: nenhum dado salvo depende dele.

## O que este pedido não resolve

- Os dez aceites e `B22` continuam abertos. Concluído o lote, P24 passa de 19 para 10 pendências.
- A recusa descreve o critério do JS. Não comprova contato físico nem segurança.
- O lote 2 (percurso e certificado nominal) terá pedido próprio.

## Parecer da revisão

- [ ] Aprovado como descrito
- [ ] Aprovado com condições:
- [ ] Recusado. Motivo e evidência que falta:

Revisor e data:
