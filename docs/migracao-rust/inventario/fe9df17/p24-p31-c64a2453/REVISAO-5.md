# Revisão 5 · Segunda solicitação para P24

**Adendo em 02/01/2027.** Alex dispensou o parecer do Codex, passou a responsabilidade ao Claude Code e
aprovou a integração dos dez pares sem esperar a segunda rodada da revisão independente, por julgar que já
estavam muito bem testados. [Decisões, regras, provas e o que não foi repetido](../F5-LIBERADOS.md). Alcance
limitado aos pares externos provados pelo próprio pedido. Exportação bloqueada. O texto abaixo é histórico.

**Situação em 01/01/2027**. Pedido local sobre `c64a2453`, sem parecer de
autorização. [Arquivo, testes e limitações](README.md).
Preservar a [direção nominal de B22](../F5-TRANSFERENCIA.md#geometria-nominal-e-movimento-completo),
as mensagens do lote 1, as recusas inconclusivas e todas as proteções. A revisão
de 2A não decide 2B. Não houve nova tentativa da mudança recusada em `vertical.rs`
e `circle.rs`, exposição de `segment_gap` ou alteração em `PlungeChoices`.

## 2A · Seis pedidos sem ajuste

O [novo pedido](recebido/P24-2A.md) substitui a comparação inicial dos dez
candidatos por uma primeira prova em teste com `multiple`. A manutenção CAM
precisa decidir se autoriza essa prova isolada, sem interface nem saída. Se
autorizada, confrontar todos os campos com o JS, inclusive a representação
dos números, e parar na primeira divergência. Só em caso de igualdade e dentro
do escopo do parecer, avançar por `single`, `steep`, `directed`, `continuous`
e `tabs`. Nenhuma aprovação de teste implica autorização de integração.

### O que mudou

- Em `p24/prova/src/lib.rs:50–75,103–116`, a continuação agora depende da
  marca e da coincidência XYZ arredondada. Há retrações, posicionamento,
  aproximação e mergulho. Isso responde à perda dos Z identificada no
  [pedido anterior](../p24-p31-9d1e9125/REVISAO-5-2A.md).
- A comparação em `p24/seis.mjs:5–7` e `segundo.mjs:12–13` usa tipo e
  extremos arredondados. O avanço é conferido por linha no protótipo.
  O registro recebido não contém os extremos para reprodução ponto a ponto.
  Reconstituímos a sequência do [simulador congelado](../../../../../src/simulation/simulation.js#L63-L129).
  As contagens por tipo conferem nos 12 pedidos. Não há saída de planejador
  Rust para comparar.
- Em `lib.rs:93–161`, o protótipo exige quantidade de linhas, níveis, volta
  e sentido. A identidade nominal do pedido ainda precisa vir da seleção
  original. Em `p24/comum.mjs:15–21`, centros, raios, origem, limites e
  ativação das guias são lidos do resultado JS. O teste local vinculou
  centros e raios dos doze pares ao DXF de entrada.
- O log `p24-negativos.log` contém **209 negativos recusados** e seis
  originais com código zero, total 215. São 34 grupos de seis negativos
  e cinco individuais. `p24/negativos.mjs:9–10,47–48,63` inclui os originais
  na contagem dirigida. Corrigir a prestação de contas e fornecer os seis
  negativos faltantes para comprovar a meta declarada de 215. A retirada
  de NRAW aparece em `p24-nraw.log` separadamente.

### B22 · Decisões concretas

1. **D1.** Registrar a aplicação de 1,500 µm à vizinha nominal antes e depois
   do arredondamento, em todo o movimento. Explicitar a representação, os
   referenciais, a decisão nos limites e a verificação das transições. A
   projeção na linha dos centros pode demonstrar separação quando os dados
   são confiáveis. A ausência de testemunha de invasão não autoriza êxito.
2. **D2.** Registrar a folga própria bruta proposta de 3,000 µm além do
   raio e do sobremetal e o limite da sobra. Se cada extremidade se deslocar
   no máximo 0,5 µm por eixo, a interpolação linear limita o deslocamento
   pela maior norma dos extremos. A dedução de 2,292893 µm por baixo é
   compatível com `3 − √0,5`. Exigir prova do erro completo da transformação
   para o sistema de trabalho e da quantização. A dedução não cria um piso
   aprovado e não substitui a conferência final.
3. **Teto bruto.** A tabela recebida indica 4,000 µm e a ressalva, confirmada
   por `lib.rs:172–173` e pelo segundo verificador, admite 4,000001 µm.
   Há 1 pm de diferença. A manutenção precisa distinguir formalmente a
   definição geométrica ideal do valor binário armazenado e definir como
   provar o teto aplicável. Não adotar acréscimo ou tolerância por iniciativa
   do porte.

O teste local mediu cada posição bruta do JS, contando visitas repetidas.
Os dois raios DXF são de 4 mm, o raio da ferramenta de 1 mm e o sobremetal
é zero. Em inteiros exatos, com unidade de 2⁻⁷² mm, comparamos a distância
quadrática ao centro próprio com o quadrado de 5,004 mm decimais exatos.

| Variante | Pontos | Acima de 4 µm de sobra literal | Movimentos |
|---|---:|---:|---:|
| multiple | 1.272 | 416 | 1.271 |
| single | 952 | 312 | 955 |
| steep | 692 | 227 | 691 |
| directed | 1.272 | 416 | 1.271 |
| continuous | 1.584 | 540 | 1.587 |
| tabs | 1.292 | 416 | 1.291 |
| Total | 7.064 | 2.327 | 7.066 |

Em todas as posições contadas acima do teto, o excesso é menor que 10⁻¹⁴ mm.
Esse é um limite observado, sem valor de tolerância. Se o contrato exigir o
teto literal para os vértices binários, os seis pedidos não podem ao mesmo
tempo preservar todos os bits do JS e atender a esse teto. Não se deduz
colisão, falha física ou perda da margem mínima dessa observação.

### Condições para uma integração posterior

O pacote localiza o cálculo em `planar/circle.rs`, com prova e aritmética
privadas em `neighbor_proof.rs` e `exact.rs`. Isso mudaria a recusa atual.
A manutenção precisa revisar esse efeito especificamente. Conservar
`neighbor_diagnosis.rs` sem poder de aceite. Não importar chaves de desativação
de regras, estado global ou interfaces da bancada. Validar a origem dos
parâmetros, o trabalho por ponto e por guia e a interrupção. Uma resposta
tardia, erro de cálculo ou dado fora do domínio deve manter o bloqueio.

A rampa inteira deixa de ter a verificação de inclinação quando há guias
(`lib.rs:138–139`). O contrato também omite `profileRampStep` e
`profileFinishTurns`. Delimitar o domínio e cobrir esses controles e os
setores das guias. Conferir o movimento, as alturas, os avanços e a
geometria antes e depois do arredondamento. Preservar as 6.025 entradas,
os 1.189 sucessos, os nove diagnósticos do lote 1 e os quatro bloqueios
de 2B. Exigir os negativos, o editor nativo e o Edge nos dez idiomas,
interrupção, edição, recálculo, resposta tardia, reabertura, impedimento
de salvar em falha e ausência de qualquer prévia antes da prova completa.

## 2B · Quatro pedidos separados

A [alternativa nova](recebido/P24-2B.md) retira a redução da margem bruta.
A volta de um perfil externo que separa os dois centros precisa cruzar o
segmento entre eles. Para estes pedidos, os dois raios de 4 mm, o diâmetro
de 2 mm e as duas folgas propostas somam 10,0045 mm. A comparação exata
dos quadrados, com os centros do pedido, dá os seguintes resultados.

| Caso | Distância em relação a 10,0045 mm | Situação |
|---|---|---|
| boundary | maior | A condição necessária vale. |
| diagonal-above | maior | A condição necessária vale. |
| y-axis | maior por menos de uma unidade de representação da coordenada | A bancada indica uma única posição representável por perfil. D3 deve decidir a comparação no limite. |
| oblique-above | menor | Não há espaço para ambas as margens nesse domínio. Manter recusado. |

O teste de espaço não prova a existência do percurso completo, o movimento
quantizado ou a peça final. A bancada descreve novos pontos em três casos.
`recorte.mjs` trabalha sobre a saída JS, inclusive com deslocamento sobre
a aresta adjacente quando a ponta arredondada sai da região admitida.
Exigir a definição e a prova da região alterada e dos pontos preservados.

Só após a aceitação de 2A cabe decidir **D5**, se Alex admite a mudança de
percurso para a classe de pares externos sem guias que passe na prova,
inclusive fora dos 19 pedidos autorizados. Não selecionar por nome. Exigir
ainda equivalência de material, B22 e revisão 5 própria. Nenhuma modificação
de margem, entrada ou representação para liberar `oblique-above`.

Para cada decisão registrar revisor competente, data, SHA, escopo e condições.
