# Desbaste e adaptativo na comparação CAM

Consulte primeiro o [guia do operador](cam-comparison.md). Um caso marcado como novo ainda depende da revisão do
mantenedor, inclusive quando as duas versões geram o mesmo programa. XYZ em mm no modelo, origem no canto inferior
esquerdo do topo do bruto, Mach3 e material inicial sólido. Cada linha abaixo usa dois programas independentes.

## Por que estas peças

A e B indicam diâmetro / passo lateral ou carga / sobremetal em mm. Os limites dimensionais propostos usam a tolerância
de malha da entrada como triagem, sem implicar tolerância de fabricação. Ela vale também para consumo de sobremetal.
O limite de invasão da peça acabada permanece zero, com guarda de cálculo de 10⁻⁷ mm.

| Peça | Operação | A | B | Risco que deve aparecer |
|---|---|---|---|---|
| step | contours2d | 4/1,6/0,5 | 6/1,2/0,3 | STEP #14, ilha circular, retorno e mergulho na segunda camada |
| islands | contours2d | 4/1,6/0,5 | 6/1,2/0,3 | Malha #14, duas ilhas retangulares e corredores entre quinas |
| irregular | contours2d | 4/1,6/0,5 | 6/1,2/0,3 | DXF #14 côncavo com diagonais, profundidade fixa e laços invertidos em B |
| slot | adaptive2d | 4/1,6/0,5 | 6/1,2/0,3 | Rasgo STEP #15 de 9 mm, hélice, volta de abertura, puro e automático |
| round | adaptive2d | 8/1/0,2 | 6/1,5/0,35 | R5 poligonal #42, fluxo legado e puro, camada final curta |
| through | adaptive2d | 4/1,2/0,2 | 5/1,5/0,3 | Canal #39 aberto dos dois lados, trocoidal e automático, boca sem parede fictícia |
| blind | adaptive3d | 4/1,2/0,2 | 7/1,5/0,3 | #39 aberto de um lado, puro e contornos, só 0,4 mm para deslocar o eixo em B |
| deep | adaptive3d | 4/0,8/0,2 | 5/1,2/0,35 | Duas cavidades de 6,5 mm e uma ponte intacta, automático e trocoidal |
| terrace | adaptive3d | 4/0,8/0,2 | 5/1,2/0,35 | Contornos convencionais, pisos a −2 e −5, ressalto, hélices e arcos |
| ridge | rough | 4/0,8/0,2 | 5/1,2/0,35 | Varreduras X e Y em plano inclinado e arco facetado, plana e esférica |

O rápido inclui `step-a`, `irregular-b`, `slot-a`, `through-a`, `blind-a`, `blind-b`, `deep-a`, `terrace-a` e
as duas regulagens de `ridge`. Mantemos tanto o modo de contornos como o controlado em 3D, um caminho trocoidal
e a mudança de tipo de fresa. O completo acrescenta os casos abaixo.

- `step-b`, `irregular-a`, `slot-b`, `through-b`, `deep-b` e `terrace-b` para o segundo ajuste das mesmas famílias.
  Em especial, a repetição trocoidal das cavidades profundas tem 31.697 pontos.
- Os dois `islands` para a interação de várias ilhas e os dois `round` para repetir o canto R5 em fluxo e puro.
  São testes de geometria adicional em famílias já representadas. Os quatro juntos levaram cerca de 29 s localmente.

A malha de `ridge` é uma superfície extrudada. `round` representa o recorte selecionado, com paredes definidas pela
abertura de #42. As demais superfícies superiores vêm dos desenhos ou das malhas das peças. Geometria, parâmetros,
contexto de cálculo e desenho de controle entram juntos no hash de entrada. Não se reutiliza o estoque do planejador.

## Contrato da medição

- `contours2d` usa `contourMultiLayer`, entrada vertical e ligações que podem cortar em avanço.
  A profundidade fixa do DXF já desconta a reserva. `leads.reverse` inverte o sentido dos laços.
  Os quatro modos não oferecem um seletor comum de concordante e discordante. O raster de `rough` alterna o sentido.
  As descidas são verticais ou acompanham a superfície. Nos adaptativos a rampa da hélice é publicada em cordas.
  O ângulo de cada descida que remove material é medido sobre a distância XY publicada.
- Para paredes verticais, `outlines.mjs` calcula distância com sinal a arestas finitas e círculos.
  Examina extremos em linhas e arcos, cruzamentos, projeções dos vértices e limites de Z onde a seção muda.
  Lados abertos descritos no desenho deixam a fresa sair. A distância às extremidades das paredes continua valendo.
  O comparador conserva o maior excesso lateral e o maior vertical. `allowanceLoss` mede consumo da reserva em mm.
- `reachable.mjs` recua as paredes pelo raio mais a reserva. Intersecta retas adjacentes no canto convexo e
  varre as normais do canto reentrante e das ilhas. O domínio alcançável une o interior admissível e discos nesses
  centros com espaçamento de até 0,03125 mm. Um canal estreito demais perde seus centros. Contornos superpostos
  descrevem as seções sucessivas de uma cavidade. Cada coluna recebe a cota mais baixa permitida pela ferramenta
  e pelos planos horizontais do NC. O fundo obrigatório vem do desenho mais a reserva e, em `adaptive3d`,
  a guarda axial de 0,002 mm. Um plano válido redistribuído pode mudar o degrau no piso intermediário.
  Se faltar uma camada, usamos a sequência nominal para aferir os degraus e mantemos o fundo obrigatório.
  `unreachable` e `unreachableArea` incluem o volume e a projeção poupados pela geometria e pela discretização em Z.
  Na grade de 0,125 mm, `area`, `volume`, `coverage` e `height` avaliam apenas o excedente acessível.
- Medimos a película em normais do contorno alcançável, inclusive nos arcos dos cantos e nos vários pisos.
  A busca de interseção usa a varredura real até 0,00001 mm. Fora da faixa contígua volta a valer a altura.
  Comparamos as mesmas normais em XY no piso de cada plano. Uma nova película maior que a tolerância em
  uma normal limpa reprova mesmo se a máxima global baixar. Na grade distinguimos o fundo de uma película
  contígua à parede. `reachableArea` é a área avaliada. `filmShare` é 100 × `filmArea` / `reachableArea`,
  incluindo a película dentro da tolerância. `coverage` desconta apenas os pontos acima da tolerância,
  inclusive fora da película. Não se obtém uma dessas porcentagens subtraindo a outra de 100.
- Na seção extrudada calculamos a altura limite por faceta e tangência da esfera. Reaplicamos o perfil da ferramenta
  sobre os eixos admissíveis a cada 0,01 mm em X. A segurança usa também extremos da plana e contato contínuo da
  esfera com a malha. A esfera admite retas inclinadas e arcos G17 de Z constante. Hélice esférica e ponta toroidal
  são recusadas. A hélice plana usa o extremo da interseção entre o disco e a trajetória angular.
- `axialMax` e a tabela por camada usam a espessura nova retirada de cada coluna. `plunges` conta sequências
  verticais com remoção e `plungeMax` mede sua espessura. O excesso sobre a descida permitida no mergulho é
  segurança. `axialOverArea` soma a área das colunas que excederam a profundidade pelo menos uma vez.
  `missingLayers` ordena os Z distintos de corte horizontal, a partir do topo. Em um salto D maior que o
  pedido d, faltam ceil(D/d) − 1 planos. Se faltar o fundo, somam-se ceil(distância restante/d) planos.
  Uma hélice descendente, um rápido e um mergulho isolado não comprovam plano. As duas listas de Z aparecem
  lado a lado. A mediana axial ponderada é informativa entre planos distintos, pois até trocar a camada
  mais longa muda a mediana. Pico, carga por coluna, mergulhos e limites continuam independentes.
  `rough` segue o relevo e pode não ter nenhum trecho no Z nominal. A sobra e a carga são verificadas também ali.
- Rápidos consultam o bruto anterior ao bloco, sem crédito de remoção. Depois de conciliar XYZ, modo e avanço
  do NC, usamos as etiquetas de ligações, microelevações, retornos híbridos e transferências livres para
  reconhecer os movimentos. `linkCut` mede a maior mordida na ligação. `linkContact` bloqueia contato em
  transferência adaptativa que deve passar em vazio. Uma ligação de corte de `contours2d` continua sujeita à
  parede, reserva e carga. Um G1 sem etiqueta também atualiza o estoque e passa pelas medições geométricas.
  Não se deduz intenção de transferência só pelo avanço.

## Significância no desbaste

A proposta para estes vinte casos é **0,01 mm** em altura, espessura e sobra local. A ordem de grandeza
de posicionamento sugerida pelo operador é dez incrementos do NC de 0,001 mm e um quinto da menor
tolerância da biblioteca de desbaste. É uma escolha de engenharia para comparar material destinado ao
acabamento. Não certifica precisão física da máquina. Os cinco casos originais conservam suas regras.

`significance.mjs` usa o perímetro L do desenho em planta, somando paredes e ilhas de cada seção, omitindo
extremidades abertas. Na superfície extrudada usa o retângulo em planta. Para uma faixa de 0,01 mm,
o termo de primeira ordem de área é A = 0,01 L. Admitir a faixa por toda a profundidade útil H até o
fundo dá V = A H. Para a área acessível S da referência, a variação de cobertura é 100 A/S pontos percentuais.
É uma estimativa conservadora de extensão em pisos aninhados. Os valores aparecem em `significance` por
linha, com precisão completa no JSON. Por exemplo, `through-a` tem L = 60 mm, H = 2,8 mm e S = 225 mm².
Resultam 0,6 mm², 1,68 mm³ e 0,267 ponto percentual. Em `ridge-a` são 0,8 mm², 3,04 mm³ e 0,222 ponto.

- Para caminhos na grade fixa, comparamos essas cinco diferenças com uma margem cada, sem somar a amplitude
  de mudar a fase da grade. O JSON mantém o ruído calibrado. Pode ser maior que a margem, especialmente
  em paredes paralelas à grade. Uma reprovação limítrofe pede conferência em malha fina.
- No fundo, a altura não pode crescer mais de 0,01 mm em relação ao máximo local anterior. Uma guarda de
  0,005 mm ainda é um piso praticamente limpo. Na parede, vale o maior entre a tolerância e a espessura
  anterior na mesma normal mais 0,01 mm.
  Em relevo extrudado, se já havia crista acima da tolerância a até meio passo, usamos também o maior
  valor em Y na mesma seção X. Assim uma crista que mudou de fase permanece comparável. Isso pode ocultar
  diferenças entre cristas já altas nessa seção. Altura global, volume e cobertura permanecem independentes.
- O limite absoluto de altura e película continua valendo. Um defeito registrado fica limitado ao valor
  conhecido mais 0,01 mm. As cinco diferenças devem caber também em uma margem sobre a captura publicada,
  inclusive em PRs sucessivos. `cam:release` recalcula a versão publicada para comparar também as normais e
  colunas locais que não são gravadas na captura. Só acompanhar a diferença para o PR anterior é insuficiente.
- Não há margem dimensional adicional para segurança, reserva consumida, planos ausentes ou condições de corte.
  Variações de eficiência menores que 1% continuam nas linhas e não decidem o resultado. A partir de 1% de
  piora há aviso. Acima de 5% de tempo há falha, salvo aprovação prévia conforme o guia geral.

## Engajamento

A entrada `step` fornece ae em `adaptive2d`. No modo 3D controlado, `adaptiveEngagement` usa `adaptiveLoad`.
O limite angular é acos(1 − ae/R) em graus. As estratégias `engagement`, `auto` e `trochoidal` em 2D e o
planejador controlado em 3D limitam também a projeção ocupada na normal. Em 3D puro a chave `adaptiveStrategy`
fica ausente. O fluxo 2D legado controla ângulo. Em 3D convencional o passo dos contornos não promete uma carga
máxima. Os modos de movimento são `exact`, `hybrid` e `continuous`. A amostra inclui paradas exatas e híbridas.
Ver `certifyTransferEngagement` em `src/cam/adaptive/adaptive-2d.js` e `adaptive-3d-load.js`. A prova do motor
usa setores de 1° e intervalos de até 0,027 mm, contando a faixa incerta como material. Curvas e reparos de
canto também devem respeitar a carga. Uma ligação declarada livre não pode usar essa margem para cortar.

Na medição independente, cada plano mantém as varreduras anteriores, inclusive a parte de uma rampa que já
atingiu o plano. O índice de 0,25 mm só acelera consultas. Na fronteira consultamos distâncias a segmentos e
arcos. A cada 0,02 mm ou menos e nos extremos do trecho avaliamos 360 direções no semicírculo dianteiro.
`contactMax` e `contactTypical` são ângulos em graus. `radialMax` e `radialTypical` são a soma das projeções
dos setores em contato, em mm. As medianas ponderam o comprimento ativo. `engaged` e `fullWidth` medem o
comprimento ativo e em cheio. A descida da hélice é analisada por ângulo e profundidade. O comprimento em cheio na descida e na
volta de abertura que repete as cordas XY fica em `entryFullWidth`. O restante inclui as ligações.

`above` soma o comprimento acima do pedido. `overload` conta a parcela além da resolução e tem limite zero.
Para um arco de contato, os dois extremos arredondados contribuem até 0,5° no total, ou Rπ/360 mm projetados.
Essa é a proposta de ruído dos picos. Não se aumenta a margem para contatos fragmentados. Um pico além dela
falha mesmo entre centros dos intervalos. Os comprimentos usam pontos médios. Este ensaio não mede força,
espessura de cavaco ou aceleração do controlador.

## Verificar a medição

```sh
node --test --test-concurrency=1 tests/auto/kernel/roughing-*.test.mjs
node benchmarks/reference/cross-check.mjs --walls
node benchmarks/reference/sampling.mjs slot-a blind-a
```

Sem argumentos, a calibração inclui todos os casos. As cinco fases deslocam os centros em 0 ou ±0,046875 mm.
As amplitudes observadas são arredondadas para cima em seis casas, com os pisos de precisão da fase 1.
O arquivo [limits.json](reference/limits.json) registra os valores por caso. Não há calibração de colisão.
Os testes fechados usam Ø4 e passo de 1 mm em quatro rumos (60°, 1 mm), rasgo cheio (180°, 4 mm),
canto interno (150°, 2 + √3 mm), dois arcos separados (120°, 2 mm), hélice e plano a 45°.
O ensaio separado reproduz os programas de #14, #15 e #42 na resolução e no domínio de cada replay.

Os ensaios recalculam com novos parâmetros e exigem mudança dos hashes de percurso e de NC, mantendo a peça,
o contrato e os limites originais. Os defeitos injetados só existem em memória. Valores em mm.

| Operação | Equivalente | Melhor | Reprovação |
|---|---|---|---|
| contours2d | irregular-b passo 1,195 | irregular-a tolerância 0,09, menos película | irregular-a passo 1,3, tempo |
| adaptive2d | through-a tolerância 0,099 | through-a profundidade 1,4, menor pico axial | through-a passo 1,17, sobra local |
| adaptive3d | blind-b carga 1,495 | blind-b carga 1,4, menor contato | blind-a carga 1,17, película |
| rough | ridge-a tolerância 0,05 | ridge-a tolerância 0,02, menor altura | ridge-a rumo Y, volume |

Os ensaios da tabela rodam no `npm test`. Para conter o tempo da suíte, `cam:complete` executa ainda
os recálculos de `slot-a` (passo 1,599 equivalente e 1,7 reprovado por sobrecarga) e as quatro séries de
defeitos injetados em programas reais de parede, ilha e rasgo em 2D e 3D. Uma falha interrompe a comparação.
Para rodar apenas esses cinco testes, use `node --test --test-concurrency=1 tests/benchmarks/roughing-defects.test.mjs`.

Em `step-a`, a descida uniforme de 2,25 chega a −4,5 sem aumentar o salto nem mudar a sobra.
Em `through-a`, passo 1,17, a mudança de pico de 0,114 para 0,117 é insignificante, mas em
(1,84375, 6,2, −2,8) a normal passa de 0,006 para 0,117. A nova sobra local reprova.

## Evidência em v0.100.2

A [captura publicada](reference/baseline.json) conserva todas as posições, métricas e hashes.
Os defeitos abaixo são **propostas para revisão**, sem autorização para aumentá-los. Valores em mm exceto ângulos.
A película é a espessura além da região inalcançável. O axial é a espessura recém-retirada de uma coluna
e pode atingir a altura de várias camadas em uma franja deixada pela passada anterior.

| Caso | Medição fora do pedido | XYZ do máximo | Outra ocorrência |
|---|---|---|---|
| step-a | Película 0,167257 | 61,291 44,390 −4,5 | Axial 4,5 em 25,6875 37,1875 −4,5 |
| step-b | Película 0,167263 | 61,383 9,958 −4,7 | Axial 4,7 em 25,5625 36,9375 −4,7 |
| islands-a | Película 0,167257 | 61,291 44,390 −4,5 | Axial 4,5 em 27,4375 23,6875 −4,5 |
| islands-b | Faixa 0,769 nas retas, 1,180162 no canto | 9,179 9,179 −4,7 | 174,766 mm², 9,836% na grade |
| irregular-a | Película 0,167201 | 61,291 30,390 −4,5 | |
| irregular-b | Película 0,167263 | 8,617 9,958 −4,7 | |
| round-a | Película 0,055266 | 38,403 1,618 −6,8 | Limite 0,05 |
| through-a | Película 0,114129 | 27,6875 6,2 −2,8 | |
| blind-a | Película 0,209760 | 29,457 12,920 −2,798 | |
| deep-a | Película 0,330836 | 66,457 6,080 −6,298 | |
| deep-b | Película 0,275609 | 66,150 23,650 −6,148 | |
| terrace-a | Película 0,160433 | 25,100 3,680 −4,798 | Axial 4 em 3,4375 21,4375 −4 |
| terrace-b | Película 0,172629 | 25,380 21,280 −4,648 | Axial 4 em 3,5625 5,1875 −4 |
| terrace-b | Rampa 3,213462° | 7,755 6,969 −4,088 | Pedido 3° |
| ridge-a | Altura 0,205567 | 15,9375 1,1875 −2,897 | Ombro da região curva |
| ridge-b | Altura 0,273883 | 6,3125 0,0625 −3,136 | Esfera no pé da rampa |

Para reproduzir, rode o completo com a mesma árvore nas duas posições e localize o caso no relatório.
O limite proposto para película e altura é 0,1, exceto nos dois `round` (0,05). O limite axial é 2,5
nas três peças de #14 e 2 em `terrace`. Uma mordida excessiva já presente só é reconhecida na mesma coluna,
até o valor anterior. A margem de área ou volume não altera essa decisão. Não há autorização de segurança.
Nas duas peças `ridge`, a fase da grade afeta fortemente a altura. O valor de 0,205567 sobe a 0,439732 em uma
das grades deslocadas. Use a localização e o volume junto com o máximo.

### Cobertura com duas ilhas (#86)

Em `islands-b`, a primeira passada agora separa o perímetro e as duas ilhas em cada camada.
O NC chega a Y 11,304. A película máxima é 0,005659 mm, dentro dos 0,1 mm pedidos. Na grade de
0,125 mm restam 0,125 mm² e 0,5875 mm³, com 100% dos pontos dentro da tolerância. Os máximos
axial e radial continuam em 2,5 e 6 mm. O tempo nominal passa de 106,156 para 108,730 s.
Na grade de 0,005 mm de `auditWalls`, restam 1,3021 mm² em 1.764,8702 mm² alcançáveis (0,0738%).
A 0,01 mm restam 0,116 mm². Uma faixa de 0,004 mm nas retas muda de fileira entre as grades.
Nenhuma das duas encontra coluna tocada apenas no segundo nível.
A exceção de película foi retirada dos limites. O comparador sinaliza `worse` em tempo, comprimento
de corte, mergulhos (3 para 4), mediana radial (1,875 para 2 mm) e comprimento em cheio
(360,337 para 360,720 mm). A tabela acima e a descrição da falha abaixo documentam a versão publicada.

Em cavidades com malha adaptativa, [a verificação de paredes](../src/cam/2d/pocket-walls.js)
constrói o deslocamento das cadeias com raio, sobremetal, guarda de 0,003 mm e 0,001 mm para
arredondamento. Usa tangentes nas quinas das ilhas. Se o primeiro passe não cobrir esse deslocamento,
o cálculo recorta os trechos bloqueados pela geometria na altura atual e, se necessário, reconstrói
os laços antes da ordenação. As cordas reconstruídas se repetem nas camadas de geometria idêntica,
independentemente da emenda. A abertura exige as duas guardas mesmo no limite nominal do diâmetro.

O certificado soma `wallSegments` às verificações do núcleo. Para cada segmento alcançável,
compara o deslocamento do eixo com a varredura, descontando arredondamento e desvio máximo dos arcos.
Deslocar o eixo em até uma tolerância desloca todo o disco plano em até essa distância, inclusive
na fresa toroidal. Nas junções, cada aresta pode contribuir com uma tolerância, apenas numa extensão
de até duas tolerâncias de cada extremo. Isso preserva as quinas de 0,167 mm de `step-b` e `islands-a`.
O comparador continua medindo a película física com limite independente de 0,1 mm.
Veja [o teste pelo NC](../tests/auto/2d/contour-neck.test.mjs).

#### Falha em v0.100.2

Reprodução mínima na versão publicada com a malha sintética de #14, sem STEP de produção. O bloco mede 70 × 54 × 12.
A cavidade vai de (8, 8) a (62, 46), com fundo −5 e ilhas de (17, 24) a (27, 34) e de (41, 15) a (51, 25).
Use `contours2d` multicamada, fresa plana Ø6, passo 1,2, profundidade 2,5, reserva 0,3, malha adaptativa
de tolerância 0,1 e apoio 0,4. A partir da raiz, este comando exibe o certificado e o percurso bruto no fundo.

```sh
node --input-type=module -e "
import {referenceCase,calculateReference} from './tests/helpers/cam-reference.mjs';
const input=await referenceCase('islands-b');
const result=calculateReference(input);
const {coverage,residualPathIndices,sequence}=result.contours;
console.log(coverage,result.mesh.emittedFallbackContours,residualPathIndices.map(i=>result.paths[i]));
const wall=result.paths[sequence.at(-1).firstPath];
console.log(Math.min(...wall.map(point=>point[1])));
"
```

1. O vão inferior da segunda ilha mede 7 mm. O eixo precisa de 3,3 mm de cada lado. Sobram 0,4 mm.
   Com a margem do refinamento, 3,354 mm por lado, ainda sobram 0,292 mm. Há passagem geométrica.
2. Em [contours-2d.js](../src/cam/2d/contours-2d.js), `generateContours2D` começa a isolinha a
   R + reserva + √2 h + 0,003 = 3,868685 mm. Duas dessas margens não cabem no vão. A descoberta grosseira
   une a segunda ilha ao exterior. No primeiro passe há um laço com 477 pontos abrangendo ambos e outro
   com 39 para a primeira ilha. O apoio desloca a primeira reta a Y 12,068685.
3. [refineAdaptiveContour](../src/cam/adaptive/adaptive-contour-refinement.js) tenta projetar o laço unido
   em dois contornos separados. Reaplicado ao primeiro laço, devolve `null` depois de 36 subdivisões.
   As projeções finais alternam entre a quina (51, 15) e a parede Y 8, perto de X 52,46. O gerador conserva
   a isolinha inteira por ser segura. A estatística de cinco retornos ao contorno original é da primeira
   camada. `generateLayeredContours2D` agrega a cobertura das camadas e conserva a malha da primeira.
4. `contourResidual` exige distância ≥ 3,303 mm **no centro da célula**. Não procura todas as posições
   atingíveis pela borda do disco. Os dois `residualPaths` são segmentos de X 41 a 51 em Y 11,4, um por
   camada. O agrupamento de residuais em `contourInsertResidual` não causou a perda. `remainingCells: 0`
   só certifica o domínio restrito. Não garante a cobertura da periferia.

O NC deixa 12,069 − 3 − 8,3 = **0,769 mm extras** nas quatro retas externas afastadas das transições.
A distância à parede acabada é 1,069 mm. Na segunda ilha, as sondas (40,7, 20), (51,3, 20) e (45, 25,3)
medem 0,569 mm extras. Em (45, 14,7) medem 0,300 mm e na primeira ilha, em (16,7, 28), 0,050 mm.
O pior canto tem 1,180162 mm além do arredondamento inevitável. O efeito é físico no desbaste nominal,
com até 4,7 mm de altura. Pode sobrecarregar a passada seguinte. O resultado depois do acabamento
depende dessa operação e das condições reais.

Na grade usual há 174,766 mm² de película em 1.776,813 mm² acessíveis (9,836%) e 819,602 mm³ de sobra.
A cobertura dentro da tolerância é 91,962%. A grade alinha fileiras inteiras com as paredes. Para aferir a
extensão, `cross-check.mjs --walls` usa as linhas e arcos publicados e um domínio retangular com ilhas,
arredondando só as quinas externas pelo raio da fresa. A 0,01 e 0,005 mm, respectivamente, sobram
154,073 e 154,078 mm² alcançáveis no fundo. A grade fina dá 1.772,595 mm² nominais após a reserva,
7,725 mm² inacessíveis, 1.764,870 mm² acessíveis e **8,730%** de sobra evitável. A medida bruta inclui
as quinas e chega a 161,803 mm². Em `step-b`, a mesma grade fina dá 13,406 de 1.822,019 mm² (0,736%).
A contagem independente de 150,5 sobre 1.752 a cada 0,25 mm amostra
os caminhos antes do pós, usa outra fase e não separa as quinas. A grade fina também encontrou três
centros, 0,000075 mm², tocados só na segunda camada de `islands-b`. É indício de uma franja axial de
4,7 mm abaixo da resolução do comparador. A 0,01 mm há dois centros (0,0002 mm²). A área é incerta.
Em (40,3375, 25,5575) as distâncias à linha 353 e à linha 1362 menos R3 são +0,000362 e −0,000223 mm.
Esse achado não foi incorporado como exceção de carga.

Em ensaios isolados, mantendo o restante de B, Ø4 reduziu a mediana para 0,054 e o pico para 0,169.
Com Ø4 e tolerância 0,05 o pico foi 0,0884 mm. Ø5 com apoio 0,2 deu 0,172. Com Ø6, reduzir só o
apoio para 0,2 deixou 0,673 e introduziu mordidas axiais de 4,7 mm. Com apoio 0,16 ainda houve 0,476.
Reduzir só o passo a 0,8 ou só a tolerância a 0,05 manteve 1,180. São diagnósticos, sem aprovação
para usinagem. `step-b` não tem esse estrangulamento e conserva a mediana de 0,054.

### Conferências independentes dos programas

- Em `islands-b` de v0.100.2, o centro admissível (11,3, 11,3) alcança a quina arredondada em (9,17868, 9,17868).
  A linha 1444 passa de (12,2, 12,069) a (12,069, 12,2). A distância ao segmento menos R3 dá 1,180161.
- Em `step-a`, a primeira remoção na coluna indicada é a linha 1218, já a −4,5. O replay #14 confirma
  a mordida de 4,5. Na grade dele, 0,05 mm, ambos encontram 15,7325 mm² de sobra bruta com quinas.
  O total de 34,523438 mm³ na grade de 0,125 está entre os limites de 16,92 e 165,00125 mm³ do replay.
  A grade fina dá 70,79625 mm³. A mudança de fase desloca colunas inteiras ao longo das paredes.
- Em `slot-a`, o replay #15 e a medição do arco dianteiro dão 77° de pico e zero comprimento acima do limite.
  As duas grades de 0,05 mm dão 0,12 mm² de sobra por camada. A grade de 0,125 dá 0,125 mm² no fundo.
- Em `round-a`, o replay #42 e a medição dão 40° e nenhuma amostra fora da tolerância no domínio de #42
  a cada 0,025 mm. A sonda na parede mede uma falha localizada. A distância à linha mais próxima do NC
  (7578), menos R4, é 0,055262. O excesso de 0,005262 é menor que meia célula de #42. O contorno de
  referência é o polígono selecionado, enquanto #42 amostra o interior do canto circular nominal.
  O fluxo legado limita o ângulo a 41,409622°. A projeção de 1,61016 mm é informativa.
- Em `terrace-b`, a corda desde (7,950, 6,950, −4,077) desce 0,011 em 0,195923 de avanço XY.
  O excesso local depois do arredondamento do NC permanece registrado, mesmo com inclinação média menor.

### Interpretação das demais ocorrências

- **Contornos de #14** (`step` A/B, `islands-a` e `irregular` A/B). O alvo da isolinha refinada
  contém metade da tolerância mais 0,004 mm. Isso explica a mediana de 0,054. A espessura extra de
  0,167 é local nas quinas acessíveis, depois de descontar a reserva e o raio. Com reserva de 0,5 é
  um acréscimo de 33,4% sobre a reserva local, sem consumo da peça acabada. A tolerância de malha
  regula projeção, simplificação e cordas do eixo. Usá-la como garantia de espessura final é exigente.
  Em `step-a`, apoio 0,2 sozinho ainda deixa 0,150, mas tolerância 0,05 deixa 0,087.
  Também em `terrace` A/B, os picos de 0,160 e 0,173 ocorrem no contorno adaptativo convencional,
  que reutiliza o refinamento. Com tolerância 0,06 caem a 0,0964 e 0,0985 mm.
  Classificamos essas sete películas como efeitos de aproximação,
  registrados por ultrapassarem o critério de qualidade proposto.
- **Excesso axial**. Em `step-a`, `step-b` e `islands-a` há respectivamente 1, 3 e 1 colunas na grade
  de 0,125. São áreas de 0,015625, 0,046875 e 0,015625 mm². A 0,005 mm as áreas são
  0,0168, 0,043175 e 0,003225 mm². As colunas estão a menos de 0,055 mm da margem reservada junto à ilha. É entrada real
  em película de altura inteira onde as varreduras das camadas diferem. A espessura axial local
  excede o pedido, sem evidência de uma passada em cheio nessa profundidade. Em `terrace-a` são
  duas colunas (0,03125 mm²) a 4 mm. Em B, uma a 4 e duas a 2,648 (0,046875 mm² ao todo).
  As colunas ficam nas transições de canto. Preservamos o bloqueio de novas ocorrências por coluna.
- **Rampa**. Em `terrace-b` a linha 1893 tem 3,213462°. Antes do pós o mesmo segmento desce
  0,0101875 mm em 0,196034 mm e mede 2,974868°. A geração em
  [adaptive-3d.js](../src/cam/adaptive/adaptive-3d.js) escolhe voltas e cordas antes do arredondamento.
  O excesso é real por bloco publicado, devido à quantização de XYZ. Há 36 cordas descendentes
  acima de 3°. Baixar a tolerância da malha de 0,1 a 0,06 mantém a contagem e o pico. Cobrar 3° em toda corda é mais
  estrito que medir a hélice média. Não há dispensa desse limite.
- **Adaptativos controlados**. Em `round-a`, a diferença de 0,005266 para a triagem de 0,05
  indica sensibilidade à definição do canto e à amostragem, conforme o replay #42. Em `through-a`
  a película supera 0,1 em 7 das 1.920 normais. Em `blind-a` são 101 de 2.123 e em `deep` A/B
  241 de 4.904 e 367 de 4.832. A mediana não excede 0,0141 mm nesses quatro casos.
  [coverageLedger](../src/cam/adaptive/adaptive-2d.js) testa alvos discretos e dilata a varredura
  pela tolerância. [adaptive-3d-load.js](../src/cam/adaptive/adaptive-3d-load.js) seleciona alvos
  pelo mapa de alcance e complementa a prova de extremidades abertas. A verificação de margens retas
  termina antes da quina cega. O critério de distância até a varredura difere da espessura na normal.
  As sobras são geométricas. A prova de cobertura não assegura todas as normais da parede.
  A distância mínima à trajetória menos o raio dá 0,10817 mm em `through-a` (linha 5040), 0,20976 em
  `blind-a` (2890), 0,33083 em `deep-a` (14522) e 0,27560 em `deep-b` (34053). Mudar o apoio de `blind-a` de 0,25 a 0,15 não alterou
  o pico. Em `deep-a` o apoio efetivo de 0,25 a 0,20 baixou o pico a 0,20886 sem eliminar a sobra.
- **Relevo**. Os máximos em `ridge` A/B são cristas de varredura sensíveis ao passo, ao sentido e à
  amostragem. A malha não garante a altura das cristas entre passadas. Em A, apertar a tolerância de
  0,1 para 0,02 reduz a altura de 0,2056 para 0,1930. Em B, reduzir o passo para 1
  baixa a altura de 0,274 para 0,177 e o volume de 14,606 para 10,264, mas aumenta o tempo em 12,7%.
  O limite proposto é uma triagem conservadora para desbaste, sem demonstrar por si só erro no cálculo
  da superfície.

## Limitações

As seções planas aqui são polígonos simples orientados em sentido anti-horário, ilhas separadas e pisos aninhados
ou disjuntos. As saídas testadas são retas. A abertura por discos estima acessibilidade local, sem resolver a
conectividade de câmaras arbitrárias, obstáculos de fixação ou entradas fisicamente possíveis. Bordas menores
que a amostragem e contatos breves podem escapar. A sobremedida do raster é vertical. A biblioteca não cobre
todas as combinações entre ferramenta, direção, estratégia e modo. Permanecem as limitações gerais da fase 1.
