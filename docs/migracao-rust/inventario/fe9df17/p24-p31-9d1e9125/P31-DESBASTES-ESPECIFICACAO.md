# P31 · Doze desbastes adaptativos 3D · Especificação para a revisão 1

Parecer técnico independente, 01/01/2027. Checkpoint `9d1e9125`, branch `experiment/131-rust-paridade`.
Referência JS `fe9df17b`. O repositório não foi alterado. Os percursos da bancada ficaram só em memória.

## Conclusão

**Há uma alternativa viável, comprovada em bancada, que não toca em `cam-core`.** Ela separa quem calcula de quem prova:

1. Um **gerador** em Rust, sem nenhuma autoridade, porta o cálculo do JS.
2. Um **certificado novo**, com outro método matemático, confere o percurso final já arredondado. Só ele pode liberar.

| Exigência registrada em F5-TRANSFERENCIA | Exigido | Bancada em Rust |
|---|---:|---:|
| Consultas de contato | 5.582 | 5.582 |
| Intervalos, em 222 faixas | 1.130 | 1.130 |
| Varreduras, inclusive após arredondar | 21.108 | 21.108 |
| Percursos | 888 | 888 |
| Pontos | 7.026 | 7.026 |
| Casos idênticos ao JS, bit a bit | 12 | 12 |
| Casos com certificado completo | 12 | 12 |

Windows e WASM deram respostas idênticas. O Rust recebeu só a entrada e escolheu sozinho os pontos. Os perfis de
ferramenta vieram calculados do JS. O porte deles em `raster::profile` já foi comprovado pelo projeto.

Como os percursos são idênticos, esta proposta **não pede nenhuma flexibilização de paridade** nem de margem.

## O que isto tem de novo e o que o revisor precisa julgar

A revisão 1 negou adaptadores em `parallel.rs` e `parallel/grid.rs`. O registro também diz que reproduzir os
certificados do JS à parte "duplicaria a proteção sujeita à revisão 1". Os dois pontos merecem resposta direta.

- **Nenhum acesso a `cam-core`.** A bancada não usa `parallel.rs`, `SweepReader` nem a interface C exportada. Chamar essa
  interface pelo Rust seria outra via para o mesmo acesso negado. Foi descartada.
- **O gerador reproduz, sim, os intervalos do JS.** Eles servem para escolher os mesmos pontos. Um erro ali produz
  recusa, não liberação, porque o certificado não os recebe.
- **A proteção não é uma cópia.** O certificado não usa contato, testemunha, intervalo ou contagem do gerador.

Se a revisão entender que um gerador sem autoridade ainda está coberto pela negativa, é essa a decisão a registrar.
A parte matemática continua válida com qualquer outro gerador.

## O certificado

Recebe a malha, a ferramenta nominal, os parâmetros e as coordenadas inteiras do programa (grade de 0,001 mm). Recalcula
sozinho os níveis, a quantidade e a posição das faixas.

### Segurança: uma inclinação testemunha por face e por trecho

Para cada face e cada trecho reto, basta exibir **um plano** que fique entre a ferramenta em movimento e a face.
Seja `n = (m, nz)`, com `nz ≥ 0`, a direção desse plano. `A` e `B` são as pontas do trecho, `V1..V3` os vértices da face e
`g` a margem total (sobremetal + 0,004 mm). A prova é esta desigualdade:

```text
max sobre Vk de (nz·z − m·xy)  +  max sobre A,B de (m·xy − nz·z)  +  F(m, nz)  +  nz·g  ≤  0
```

`F` mede o quanto a ferramenta avança na direção do plano:

| Ferramenta | `F(m, nz)` |
|---|---|
| Plana, raio `R` | `R·‖m‖` |
| Esférica, raio `R` | `R·(‖n‖ − nz)` |
| Cônica esférica, ponta `R`, raio externo `Re`, corte útil `H` | o maior entre `R·(‖n‖ − nz)` e `Re·‖m‖ − H·nz` |

**Por que cobre tudo.** Os termos são lineares na face e no trecho, portanto os máximos estão nos três vértices e nas
duas pontas. `F` cobre todo o perfil convexo da fresa. Uma única conta vale para a face inteira, o trecho inteiro e a
ferramenta inteira. Crista estreita entre amostras, esfera, tangência e cone não precisam de tratamento separado.

**Por que não recusa à toa.** Dois conjuntos convexos separados sempre admitem um plano entre eles. Se o trecho respeita a
margem, a testemunha existe. Pode falhar a busca numérica, e isso só gera recusa.

**Como é conferido.** A busca do plano usa ponto flutuante e não decide nada. A desigualdade é conferida em inteiros de
448 bits, comparando quadrados. O raio externo da cônica é arredondado para fora. Estouro recusa.

### Cobertura: o que sobra acima da peça

Um intervalo está coberto quando a ferramenta, abaixada da tolerância, ainda alcança **a mesma face nas duas pontas**,
ou o nível da camada. Por convexidade, a folga no meio nunca supera a maior das duas pontas. Se falhar, o intervalo é
dividido ao meio. Se não fechar até 1/16.384 do trecho, recusa.

### Estrutura

| Código | Recusa quando |
|---|---|
| 1 | Alguma face não tem testemunha exata em algum trecho |
| 2 | Algum ponto fica abaixo da base mais a margem |
| 3 | Algum intervalo sobra acima da tolerância |
| 4 | Falta, repete-se, desloca-se ou não chega às bordas alguma faixa |
| 5 | Algum ponto corta abaixo do nível da sua camada |
| 9 | A conta é inconclusiva |

O código 4 inclui a conferência da quantidade total: faixas vezes níveis. O certificado nunca aceita a informação do gerador.
A primeira versão da bancada aceitava o nível informado, e um controle negativo mostrou um fundo 0,5 mm mais alto passando.
Esse foi o motivo dos códigos 4 e 5 na forma atual. O teste deve ser mantido.

## Resultados

Nos 12 casos foram 6.138 trechos, 36.828 pares face e trecho, e 6.668 intervalos de cobertura, todos provados.
A maior sobra encontrada na conferência em JS, para tolerância de 0,15 mm:

| Ferramenta | X+ e X− | Y+ e Y− |
|---|---:|---:|
| Esférica | 0,1068 mm | 0,1200 mm |
| Plana | 0,0734 mm | 0,1420 mm |
| Cônica esférica | 0,1068 mm | 0,1200 mm |

| Ensaio adverso | Resultado |
|---|---|
| 1.856 movimentos levados ao limite, com parede, agulha e crista (certificado em JS) | A 0,01 µm abaixo do limite do JS, nenhum aceito. A 0,01 µm acima, todos aceitos. |
| 1.320 percursos, quase todos adulterados, nos 12 casos | Nenhum aceito com violação no JS. Nenhum defeito estrutural aceito. |
| 240 malhas novas, de 3 a 8 faces | O JS gerou 235, e o Rust reproduziu as 235 bit a bit |
| Certificado nessas 235 | 140 provadas e 95 recusadas, todas as 95 com degrau vertical |
| Windows contra WASM | Zero divergência em todos os ensaios em Rust |

As cinco malhas sem percurso foram recusadas pelo JS por passo lateral acima de 80%. Essa validação já existe no
projeto e fica antes do cálculo.

O tempo de gerar e provar os 12 casos foi de 0,14 a 0,39 s em Windows e de 0,28 a 1,2 s em WASM no Node.

## Limite encontrado: paredes verticais

Quando a superfície tem um degrau real, o JS sobe, atravessa até 0,001 mm e desce. Nesse trecho curto a sobra passa da
tolerância por natureza, e a cobertura recusa com código 3. Foi o caso das 95 malhas. A segurança não é afetada.

**Recomendação.** Manter essa recusa na primeira entrega. Nenhum dos 12 casos tem degrau. Aceitá-lo exigiria definir uma
exceção de cobertura, que é uma decisão separada.

## Domínio da primeira entrega

- `rough` adaptativo no bruto inteiro, direções cardinais, limites de altura desativados, percurso contínuo.
- Fresas plana, esférica e cônica esférica.
- Até 8 faces. Acima disso a ordem de visita do JS muda e precisa de prova própria.
- Arestas quase paralelas ao movimento recusam no gerador. O ramo numérico do JS não foi portado.
- Qualquer outra entrada mantém `UNSUPPORTED_OPERATION`.

Os modelos reais costumam ter muito mais de 8 faces. Esta entrega fecha os 12 casos da matriz, não o desbaste em geral.

## Implementação

| Arquivo | Mudança |
|---|---|
| `native/project/src/machining/surface/rough_path.rs` | Novo, privado. Gerador |
| `native/project/src/machining/surface/rough_proof.rs` | Novo, privado. Certificado |
| `native/project/src/machining/surface/raster.rs` | No ramo `adaptive`, depois de `rough_refusal` e dentro do domínio, chama gerador e certificado |
| Aritmética exata | Reutilizar o módulo proposto no lote 2 de P24, se aprovado. Senão, um módulo privado próprio. |

Não mudam `cam-core`, o legado, `SweepReader`, a interface, B20, exportação ou `PlungeChoices`. O certificado não deve
importar nada do gerador. Um teste de arquitetura pode conferir isso. O cancelamento precisa ser consultado por faixa, na
divisão dos intervalos e na busca das testemunhas.

A bancada é prova de método, não código pronto. Ela não tem cancelamento, orçamento de trabalho nem estilo do projeto.

Ordem sugerida, com parada na primeira divergência:

1. Certificado sozinho, testado contra percursos do JS e os negativos. Nada ligado ao aplicativo.
2. Gerador sozinho, comparado ao JS. Ainda sem ligação.
3. Ligação em `raster.rs`, com a recusa atual como resultado de qualquer falha.

## Critérios de aceite

1. Os 12 pedidos intactos, pela entrada normal do editor, em Windows e Edge, com os totais da primeira tabela e
   percursos, origem e limites idênticos à referência.
2. Certificado aceito nos 12. Com o certificado forçado a recusar, nenhum percurso sai.
3. Controle simétrico de cinco candidatos e quatro intervalos, que derrubou a contagem como critério, com resultado igual ao JS.
4. Todos os negativos da bancada recusados, nos 12 casos, com os códigos esperados.
5. Retirar cada um dos termos da desigualdade, um por vez, deve fazer ao menos um teste falhar.
6. Entradas fora do domínio, inclusive parede vertical e 9 faces, mantêm a recusa.
7. Cancelamento, resposta tardia, recálculo, reabertura e gravação bloqueada após falha.
8. Recusas anteriores de `rough_refusal` e desbaste de grade fixa sem mudança de bytes.
9. Exportação bloqueada até a validação de F5.

## Evidência que ainda falta

| Falta | Situação |
|---|---|
| Edge e entrada do editor | WASM rodou em Node, com os dados já extraídos |
| Entradas e retrações | A altura das 876 ligações do JS foi conferida contra a peça nos 12 casos, sem falha. O gerador Rust não produz essas ligações, que estão fora da comparação registrada. |
| Cobertura exata de ponta a ponta | Implementada em Rust. Falta uma segunda implementação exata para comparar. |
| Material ainda não cortado | O certificado protege a peça. Não avalia carga, haste, suporte ou deslocamento rápido pelo bruto. |
| Revisão matemática | A prova da desigualdade deve ser conferida por alguém que não a escreveu |

## Reprodução

Scripts em `p31/` do pacote, com hashes em `HASHES.sha256`. Os caminhos do repositório são absolutos nos scripts.

```powershell
node p31/doze.mjs            # 12 casos em Rust contra o JS, com certificado
node p31/neg.mjs x+ball      # adulterações, um caso por vez
node p31/malhas.mjs 1 40     # malhas novas
node p31/adverso.mjs 5 700   # movimentos no limite, juiz em JS
node p31/cert.mjs x+         # inclui as ligações do JS
node p31/cob.mjs x+          # maior sobra por caso
```

Para compilar `p31/proto`, usar `cargo build --offline --release` e repetir com
`--lib --target wasm32-unknown-unknown`, ambos com `--target-dir target`. Resumo SHA-256 dos 12 percursos: `f0db4459d76eee53` (16 primeiros dígitos).
