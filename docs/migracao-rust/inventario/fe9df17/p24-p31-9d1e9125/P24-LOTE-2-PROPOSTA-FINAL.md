# P24 · Lote 2 · Proposta final para os dez aceites de círculos

Parecer técnico independente, 01/01/2027. Checkpoint `9d1e9125`, branch `experiment/131-rust-paridade`.
Referência JS `fe9df17b`. Complementa o parecer arquivado em `p24-258d0364/P24-CORREDOR-NOMINAL.md`
e substitui a parte dele sobre o lote 2. O repositório não foi alterado. Nenhum percurso ou G-code foi gravado.

## Conclusão

O lote 2 deve ser dividido. Seis dos dez casos não precisam de nenhuma mudança no percurso.

| Parte | Casos | O que acontece | Exige percurso diferente do JS? |
|---|---|---|---|
| **2A** | `multiple`, `single`, `steep`, `directed`, `continuous`, `tabs` | O percurso atual é provado como está | Não |
| **2B** | `boundary`, `diagonal-above`, `oblique-above`, `y-axis` | Uma ou duas posições XY do programa mudam, no máximo 1,414 µm, e o resultado é provado | Sim |

Nos dois casos vale a mesma regra: sem prova completa, continua `unsupported planar context`.

**Recomendação.** Aprovar 2A primeiro. Ela mantém a paridade estrita e dispensa decidir sobre igualdade
e equivalência de peça. 2B depende de uma autorização de produto descrita em D5.

## Resultado por caso

Folgas em µm, pela distância ao círculo nominal. "Antes" usa as coordenadas de cálculo e "depois" usa a grade
de 0,001 mm do programa. Os valores são do percurso proposto. Os pontos contados são os do percurso inteiro.

| Caso | Parte | Pontos de cálculo trocados | Posições alteradas no programa | Vizinha antes / depois | Própria antes / depois | Sobra máxima depois |
|---|---|---:|---:|---:|---:|---:|
| seis variantes a 17° | 2A | 0 | 0 | 2,386 / 2,282 | 3,011 / 2,514 | 4,664 |
| `boundary` | 2B | 12 de 1.272 | 1 | 2,000 / 2,000 | 2,448 / 2,432 | 4,482 |
| `diagonal-above` | 2B | 8 de 1.272 | 2 | 2,278 / 2,223 | 2,464 / 2,310 | 4,661 |
| `oblique-above` | 2B | 12 de 1.272 | 2 | 1,684 / 1,670 | 2,709 / 2,498 | 4,503 |
| `y-axis` | 2B | 16 de 1.272 | 2 | 1,500 / 1,500 | 2,500 / 2,500 | 4,482 |

As folgas da tabela vêm de amostragem. O veredito vem da prova exata.

O motivo dos quatro ajustes é objetivo. Em `diagonal-above`, `oblique-above` e `y-axis`, o percurso do JS já fica
abaixo de 1,5 µm da vizinha nominal antes de arredondar. Em `boundary`, isso acontece só depois, por um bit.

## Decisões pedidas à manutenção CAM em B22

| | Decisão | Recomendação | Por quê |
|---|---|---|---|
| D1 | Geometria e etapa em que vale 1,5 µm | Círculo nominal, **antes e depois** de arredondar | É a diretriz de Alex. Hoje o JS mede contra um polígono e antes de arredondar. |
| D2 | Piso da própria peça | 2A: 3,000 µm antes e 2,293 µm depois. 2B: 2,293 µm nas duas etapas | 3,000 é a compensação de 4 µm menos a flecha de 1 µm. 2,293 desconta também o arredondamento (0,707 µm). É o que o percurso atual já garante no programa. |
| D3 | Igualdade exata ao limite | Aceitar "maior ou igual", com aritmética exata | O JS só recusa quando a distância é estritamente menor. Só `y-axis` depende disso. Sem a igualdade, ele permanece bloqueado. |
| D4 | Equivalência da peça | Mesma faixa de parede que o percurso atual garante: 2,293 a 4,708 µm além do nominal mais raio e sobremetal, e Z idêntico | Evita inventar tolerância. O teto 4,708 é 4 µm mais 0,707 µm de arredondamento, arredondado para cima. |
| D5 | Alcance de 2B | Ver abaixo | A autorização atual não cobre a regra geral. |

**D2 em 2B reduz uma folga.** Nos pontos movidos, a folga própria de cálculo cai de 3,0 para no mínimo 2,448 µm.
No programa, ela continua acima do piso de 2,293 µm. A revisão precisa aceitar isso de forma consciente.

**D5 precisa de Alex.** Ele liberou percurso diferente do JS somente para os 19 pedidos da matriz. O código decide
por geometria, nunca por nome de caso, então 2B alcançaria outros pares de círculos externos com folga parecida.
Há duas saídas: estender a autorização a essa classe, ou manter 2B fora. 2A não tem esse problema.

## O certificado

Recebe as coordenadas de cálculo, a origem, os círculos nominais e a fresa. Não conhece o gerador nem o caso.
`C` é o centro, `R` o raio do alvo, `ρ` o raio da fresa, `i` o contorno e `j` a vizinha.

| Prova | Condição | Por que cobre o movimento inteiro |
|---|---|---|
| Vizinha | Todo vértice `v`: `(Cj − v)·(Cj − Ci) ≥ (Rj + ρ + 0,0015)·‖Cj − Ci‖` | O semiplano é convexo. Com os vértices dentro, toda reta, rampa ou ligação entre eles também está. |
| Própria | Distância de `Ci` a cada segmento ≥ `Ri + ρ + sobremetal + piso` | Distância exata ao segmento inteiro |
| Sobra | Distância de `Ci` a cada vértice ≤ `Ri + ρ + sobremetal + 0,004708` | Num segmento, o ponto mais distante do centro é sempre um vértice |
| Volta | Cada passada de corte fecha e dá exatamente uma volta em `Ci`, sem recuo | Não deixa parte do perfil sem passar |
| Altura | Espessura total do bruto ≤ corte útil | Abaixo do topo só existe o cilindro cortante. Vale para todo Z, entradas e retrações. |
| Ligações | Se as pontas arredondadas diferem, o deslocamento fica acima do topo | Não há peça nessa altura |
| Domínio | Dois círculos externos, uma passada radial, sem arcos, milímetros, origem sem rotação | Fora disso, recusa |

As quatro primeiras são conferidas duas vezes, antes e depois do arredondamento. O arredondamento é o
`toFixed(3)` do programa, reproduzido por `drill::grid`. As contas usam inteiros de 448 bits na grade de
2⁻⁷² mm, a mesma do lote 1. Valor não representável ou estouro resulta em recusa.

## Equivalência da peça

Isto responde à objeção de que a sobra em vértices não prova cada perfil, fundo e guia.

- **2A.** O percurso é o da referência. A peça é a mesma, inclusive nas guias de `tabs`.
- **2B, perfil.** A prova "Sobra" mais a prova "Volta" limitam a sobra em **toda direção** de cada perfil, não só nos
  vértices. A sobra máxima de cada um dos dois perfis ficou igual à do JS nos quatro casos.
- **2B, material.** O número de pontos e o Z de cada um não mudam. Cada posição da fresa no programa se afasta no
  máximo 1,414 µm em XY, na mesma altura. Logo, o material removido por um percurso está contido no do outro
  ampliado em 1,414 µm, **nos dois sentidos** e em toda profundidade.
- **2B, fundos.** Os níveis −1,5 e −3 mm são idênticos, com uma volta completa por perfil em cada um.
- **2B, guias.** Nenhum dos quatro casos tem guia. O domínio de 2B deve excluir guias.

## Implementação para a revisão 5

| Arquivo | Mudança |
|---|---|
| `native/project/src/machining/planar/neighbor_proof.rs` | Novo, privado. Certificado e, só em 2B, o ajuste |
| `native/project/src/machining/planar/exact.rs` | Novo, privado. Recebe `Integer` de `neighbor_diagnosis.rs` sem mudar comportamento |
| `native/project/src/machining/planar/neighbor_diagnosis.rs` | Passa a importar `Integer` e a distinguir "nenhuma falha" de "inconclusivo" |
| `native/project/src/machining/planar/circle.rs` | Ramo da guarda e conferência final antes do retorno |

Não mudam `vertical.rs`, `segment_gap`, `cam-core`, o legado, a interface, B20, exportação ou `PlungeChoices`.
É essa a diferença para a proposta negada, que expunha `segment_gap` e trocava a guarda por ela.

1. A guarda de discos continua sendo o primeiro teste. Quem passa por ela segue o caminho atual, byte a byte.
2. Quando ela barra, roda o diagnóstico do lote 1. Falha encontrada, cancelamento ou resultado **inconclusivo** recusam.
   Hoje "inconclusivo" e "nenhuma falha" saem com o mesmo texto. Precisam ser separados aqui.
   Só "nenhuma falha", dentro do domínio, pode continuar.
3. O cálculo segue com uma marca interna "não provado". Nenhuma prévia ou resultado parcial sai nesse estado.
4. Com todas as passadas montadas, roda o certificado. Sucesso devolve o resultado. Qualquer outro desfecho recusa.
5. Só em 2B: se a única falha for "vizinha", roda o ajuste e o certificado decide de novo, do zero.

O ajuste troca apenas pontos que passam da reta separadora, na coordenada de cálculo ou na arredondada. Escolhe o
ponto de grade mais próximo entre o piso próprio e essa reta. Z, avanços, ordem e contagem não são tocados.

## Critérios de aceite

Parar e registrar na primeira falha. Nenhum limite pode ser ajustado para passar.

1. **Primeiro teste, ainda não executado.** O percurso do próprio Rust, antes de qualquer ajuste, deve ser idêntico ao JS
   nos dez pedidos. Se divergir, o lote para: a prova abaixo foi feita sobre o percurso do JS.
2. **2A.** Seis pedidos iguais à referência em todos os campos, com certificado aceito, em Windows e Edge.
3. **2B.** Quatro pedidos certificados, com os deslocamentos da tabela acima e todos os demais campos iguais.
4. **Recusas.** As nove mensagens do lote 1 e os três controles permanecem iguais.
5. **Regressão.** Nos 6.025 pares do lote 1, os 1.189 sucessos continuam byte a byte. Todo novo aceite deve ser aceito
   também pelo JS e pelo certificado. Com 2B desligado, todo novo aceite deve ser idêntico ao JS.
6. **Negativos.** Ligação baixa, corte útil curto, arco, passada aberta, volta dupla, sobra excessiva, NaN, infinito e
   coordenada enorme devem recusar. Remover qualquer linha da tabela do certificado deve fazer ao menos um teste falhar.
7. **Editor.** Cancelamento, resposta tardia, recálculo, reabertura e gravação bloqueada após falha.
8. A exportação continua bloqueada até a validação de F5.

## O que foi medido agora

| Ensaio | Resultado |
|---|---|
| Dez aceites e dois controles | 12 certificados. Seis dos dez aceites sem mover ponto. |
| JS, Windows e WASM (Node) | 3.120 pedidos, zero divergência, inclusive nos pontos ajustados |
| Nove tipos de entrada inválida | Nenhum aceite |
| 3.000 percursos deformados ao acaso | 320 aceitos, nenhum reprovado por amostragem independente |
| 360 pares ao acaso, em qualquer ângulo | O JS aceitou 202. Destes, 143 provados sem mudança, 34 com ajuste e 25 recusados. Nenhum aceite reprovado por amostragem. Zero divergência entre alvos. |

Os 25 recusados são casos que o JS aceita e o Rust continuaria bloqueando. Todos tinham folga total abaixo de 5,6 µm.

## Limites

- As provas usaram percursos do JS. Calcular candidatos Rust para esses pedidos não está autorizado, e não foi feito.
- WASM rodou em Node. Falta o Edge, o editor e a entrada normal do pedido.
- Não há simulação, máquina, polegadas, arcos, três ou mais perfis, contorno interno ou origem girada.
- A prova assume fresa cilíndrica nominal e máquina ideal. Batimento, desgaste e flexão não entram.
- O alerta dos 189 pares em 3.000 trata de pares que **passam** pela guarda atual. Este lote não os altera.

## Reprodução

Scripts em `lote2/` do pacote, com hashes em `HASHES.sha256`. Os caminhos do repositório são absolutos nos scripts.

```powershell
node lote2/dez.mjs      # paredes por perfil, JS e ajustado
node lote2/dez2.mjs     # dez casos, negativos, mutantes e três implementações
node lote2/desloc.mjs   # deslocamento no programa e sobra por perfil
node lote2/pares.mjs 11 120
```

Para compilar `lote2/proto`, usar `cargo build --offline --release` e repetir com
`--lib --target wasm32-unknown-unknown`, ambos com `--target-dir target`.
