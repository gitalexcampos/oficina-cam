# F5 · P31 · Testemunhas da referência e alturas de ligação

**Registro para a revisão 1, em 01/01/2027.** Entrada limpa `9c4094859c0ebe6b0c843e5a3737468bd171dff3`.
[Dados recuperados](P31-TESTEMUNHAS-9c409485.json) e
[teste de referência](../../../../../tests/parity/f5-p31-reference-witnesses.mjs).
Nenhuma mudança de resultado no produto. Permanecem as 22 pendências,
a [correção isolada de π](DELTA-af404f31.md), B20 e o bloqueio de saída.

## Quais dados foi possível recuperar

O [arquivo de consultas](../F5-CONSULTAS-DADOS.json) guardava hashes da
sequência de cada operação. A rotina de [captura da referência](../../../../../tests/parity/f5-reference/capture.mjs)
e os [doze pedidos originais](../F5-PAINEIS-DADOS.json) permitiram recuperar
os dados a partir do JS congelado em `fe9df17bdc9875d3366f924650b79fb10d4da0c5`.
Para cada reabertura reconstruímos a entrada de editor com operação 6 e
número 3, malha adaptativa e controle contínuo na referência. Conferimos
três assinaturas já existentes por caso, antes de usar os valores.

- Entrada original com caminhos, origem e limites, conforme
  [editor-gaps.mjs](../../../../../tests/parity/f5/editor-gaps.mjs#L17-L43).
- Posições XYZ completas em ordem, conforme o registro de consultas.
- Sequência integral de faixas, contatos e varreduras, com o formato de
  [surfaces.mjs](../../../../../tests/parity/f5-reference/surfaces.mjs#L27-L76).

Das **5.582 consultas de contato**, 4.194 trazem ponto testemunha XYZ.
Nos 1.388 contatos restantes, o campo de testemunha é nulo. Mantivemos as alturas.
O índice contém 1.135 triplas distintas. Todas as associações foram
reconferidas. As faixas e as varreduras também ficaram no arquivo local,
com seus operandos e respostas. A captura dá suporte à conferência da
referência. Não atribui ao editor Rust nenhum dos seus cálculos.

## Alturas e movimento observado

Usamos os mesmos percursos da referência para conferir `applyLocalLinks`
pela implementação JS, conforme o [teste de paridade de ligações](../../../../../tests/auto/kernel/link-kernel-parity.test.mjs#L22-L30).
As alturas existentes não entram nessa segunda chamada. As **888 duplas**
de entrada e retração coincidiram integralmente. São 12 primeiras
aproximações e **876 ligações**. Nenhuma altura declarada foi substituída
pelas regras de recuperação de [engine.js](../../../../../src/cam/engine.js#L364-L393).
Não identificamos individualmente o núcleo de cada chamada padrão. O SHA histórico dos caminhos não incluía as alturas. As novas assinaturas
das duplas identificam a medição atual.

A partir das linhas e metadados confirmados, o [simulador da referência](../../../../../src/simulation/simulation.js#L84-L96)
forneceu uma travessia horizontal por ligação, 84 descidas rápidas
intermediárias e 888 mergulhos. Conferimos os extremos na grade de trabalho
para cada travessia, a descida quando aplicável, o início e fim de cada
mergulho e a retração final até a altura segura. Estes pedidos não usam
continuações, arcos, ligações diretas ou microelevações. Não comparamos tempos, cargas ou todos os avanços. O procedimento
não emite código de máquina e não chama um candidato Rust.

## Até onde o bruto está demonstrado

A folga de 0,5 mm vem de [local-links.js](../../../../../src/cam/local-links.js#L16-L44).
Nas 12 entradas o topo é 0,5 mm, o zero Z da operação é 0,4567 mm e Z
aponta para cima. Comparamos a altura na grade de trabalho com o topo
menos a origem mais 0,5 mm. Usamos inteiros, preservando os valores binários
do topo e da origem e os micrômetros inteiros dos movimentos.

- **66 travessias** já passam 0,5 mm ou mais acima do bloco nominal inteiro.
  Para esse limite vertical da ponta, não dependem de retirada anterior.
- **810 travessias** precisam de evidência do material restante. São 678
  abaixo do topo e 132 entre o topo e a folga exigida. As 84 descidas
  rápidas também terminam abaixo de topo mais 0,5 mm. As descidas são partes
  das ligações, sem acréscimo à contagem de 876.
- Uma altura abaixo desse limite não significa contato. O bloco pode já
  ter sido usinado. Essa classificação não certifica suporte, fixação,
  matéria-prima diferente da declarada, trajetórias de corte ou a máquina.

### Conferência adicional com a grade de transferência do próprio JS

A rotina existente [de conferência de transferências](../../../../../src/cam/leads/finishing-links.js#L22-L37)
usa o modo `transferReplay` de [local-links.js](../../../../../src/cam/local-links.js#L90-L124).
Aplicamos isoladamente esse modo de verificação aos mesmos cortes,
sem mesclar nem substituir entradas ou retrações. A grade comum usa a
projeção no segmento. A segunda usa o retângulo XY dos extremos, outra
resolução de célula e verificações adicionais do conjunto. Ambas mantêm
a folga de 0,5 mm. Nenhuma esgotou o orçamento. Não se pode atribuir
uma diferença só à ordem de eixos ou só à resolução.

| Orientação e ferramenta | Travessias | Abaixo do topo | Exigem prova do bruto | Descem em rápido | Outra grade pede maior altura |
|---|---:|---:|---:|---:|---:|
| x± esférica | 174 | 134 | 174 | 24 | 10 |
| x± plana | 174 | 134 | 134 | 18 | 0 |
| x± cônica esférica | 174 | 134 | 174 | 24 | 4 |
| y± esférica | 118 | 92 | 118 | 6 | 18 |
| y± plana | 118 | 92 | 92 | 6 | 0 |
| y± cônica esférica | 118 | 92 | 118 | 6 | 4 |
| Total | 876 | 678 | 810 | 84 | 36 |

Das 584 duplas diferentes na grade, **36** exigiriam uma retração mais
alta e 30 dessas também uma entrada mais alta. O maior aumento em ambos
os campos é 11 µm. Um exemplo reproduzível é `surface-rough-x+ball`,
índice 18 a partir de zero. A referência usa 0,9667 mm, ou 510 µm em Z
de trabalho. A segunda grade retorna 521 µm. O registro recebido
`p31-bruto-x+ball.log` indica 0,5176 mm de folga por amostragem nesse
mesmo índice. A diferença entre duas verificações conservadoras não prova
colisão. Tampouco a amostra garante toda a região varrida.

Os [testes de estoque](../../../../../tests/auto/3d/rest-stock-audit.test.mjs)
e de [segurança de rápidos](../../../../../tests/auto/adaptive/adaptive-rapid-safety.test.mjs)
trazem controles úteis, mas amostrados. O [teste de kernel](../../../../../tests/auto/kernel/link-kernel-parity.test.mjs#L47-L73)
usa linhas sintéticas. A nova conferência reutiliza a lógica da referência,
com aritmética de ponto flutuante. Não é a segunda implementação exata do
bruto requerida no [relatório P31](recebido/P31.md).

## Material ainda necessário e autoridade

O ponto XYZ de uma consulta de altura não determina a normal de um plano
de separação nem a cobertura de um intervalo. Consultar os [pedidos da
revisão 1](REVISAO-1.md) e os formatos de `p31/comum.mjs:24–32` e
`p31/segundo.mjs:32–47` na cópia local conferida. Para a segunda prova
corrigida, o responsável pela bancada precisa fornecer, vinculados ao SHA
dos pedidos, dos caminhos e das alturas e à ordem das faces, os registros
originais seguintes ou uma nova captura tecnicamente autorizada.

| Campo | Conteúdo que falta na rodada do pacote |
|---|---|
| `cut` | 36.828 triplas de normal, seis faces para cada um dos 6.138 trechos de corte. |
| `link` | 5.256 triplas para as 876 travessias contra seis faces, nas alturas efetivas. |
| `cover` | 6.668 subintervalos ordenados por trecho, com fim, face ou indicação de nível e quatro coordenadas baricêntricas das pontas. |
| Bruto | Prova independente exata de remoção anterior e folga das regiões varridas, incluindo as descidas e ordens de eixo. O segundo verificador recebido não confere o bruto. |

A referência recuperada não fornece essas estruturas. Não inventamos
normais ou correspondências de face. A **manutenção CAM na revisão 1**
deve delimitar quem pode produzir e verificar os intervalos e se autoriza
a primeira prova de `link.rs` no Rust em `x+flat`. Estão registrados os
88 pares de alturas JS e as 87 travessias desse pedido. Não foi ligado
o núcleo à operação. Continuam pendentes a prova independente completa,
a integração, a validação no editor e os controles negativos.

## P24 · Distinção para a revisão 5 em B22

O [gerador JS congelado](../../../../../src/cam/2d/profile-2d.js#L508-L522)
acrescenta 0,004 mm ao raio compensado da linha de centro antes da
discretização. A [verificação de vizinhança](../../../../../src/cam/2d/profile-2d.js#L361-L374)
tem outra finalidade e usa raio da ferramenta mais 0,0015 mm contra o
contorno discretizado. Nenhum dos trechos autoriza acrescentar 1 pm a
um teto nominal no porte. [B22](../BACKLOG.md) exige preservar o nominal
e o movimento completo, inclusive depois do arredondamento.

A [medição anterior](DELTA-af404f31.md) já separou a soma construtiva,
o teto bruto declarado de 4 µm, o teto aplicado de 4,000001 µm e o teto
final proposto de 4,707108 µm. A condição final não decide a condição
bruta. A manutenção CAM deve definir a representação e a etapa de D1 e
D2 e o critério de prova do teto bruto sem redução de proteção. A
[revisão 5](REVISAO-5.md) deve decidir se autoriza o teste de `multiple`.
Se o teto bruto for literal sobre coordenadas binárias, os seis resultados
idênticos ao JS não podem satisfazê-lo. Não foi criada tolerância.

O [fluxo de segurança disponível](../../../../development/security-checks.md#reviewing-a-pull-request)
trata PR e SHA. Não há parecer CAM nesse mecanismo nem canal local para
obtê-lo automaticamente. As solicitações são locais. Nenhuma proposta
recusada foi reapresentada, nenhum PR foi aberto e nenhum dado foi enviado.

## Dados e reprodução

No JSON, `witnesses` indexa `points` por ordem de consulta, começando em
zero. `heightRows` contém entrada e retração declaradas em mm de modelo,
seguidas de entrada e retração efetivas em µm de trabalho. Os índices de
ligação são os da linha de destino a partir de zero. `replayHigher`
contém índice e duas diferenças em µm, segunda grade menos original, na
ordem entrada e retração. `lowCrossings`, `lowEntries` e `lowDescents`
localizam as situações que exigem prova do bruto. Os dois primeiros
campos podem descrever o mesmo movimento quando não há descida separada.

Node 24.21.0 no Windows. O arquivo local
`artifacts/131/p31-reference-9c409485/reference.json` contém todas as
consultas e os valores de referência. São 2.862.671 bytes, SHA-256
`36ed5bd71a47154824a27d4f35ec95f149e6b5ab8f3689e313cfd691001099e7`.
O JSON versionado tem SHA-256
`c7ff489c87485907e23996e1f937994ee4da5ebde98032644577005d5b1ac241`.
Não há compilação nem dependência nova. Na raiz do checkout, usar a
captura existente. A opção de captura é exclusiva para pasta sem o arquivo.

```powershell
git diff --quiet fe9df17b -- src tests/fixtures tests/helpers tests/auto
git diff --quiet 7be79511 -- tests/parity/f5-reference tests/parity/f5/surface.mjs
$target=Join-Path $PWD 'artifacts/131/p31-reference-9c409485'
$test='tests/parity/f5-p31-reference-witnesses.mjs'
node --check $test
if (!(Test-Path "$target/reference.json")) {
  if (!(Test-Path $target)) { New-Item -ItemType Directory -Path $target }
  node --permission "--allow-fs-read=$PWD" "--allow-fs-write=$target\reference.json" $test --capture
} else {
  node --permission "--allow-fs-read=$PWD" $test
}
```
