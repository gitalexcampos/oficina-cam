# Comparação independente de usinagem

## Para quem opera a CNC

Esta verificação compara dois programas para a mesma peça. Procura cortes dentro da peça, rápidos no material, sobras,
sobrecarga por camada e aumentos de tempo. Uma peça mais rápida não compensa uma perda em outra.

1. Abra o relatório em `artifacts/cam-quick.md` ou `artifacts/cam-complete.md`. Procure a peça e a operação.
2. Leia `Before` (antes), `After` (depois) e `XYZ` (posição no modelo). `failed` bloqueia. `worse` pede atenção.
   `same` e `better` indicam resultado equivalente ou melhor. Mesmo assim confira os defeitos conhecidos (`known defect`).
   O traço e `not measured` indicam falta de medição.
3. Em caso de falha, suspenda a liberação. Confira a posição no desenho, o bruto, a ferramenta, a camada e o trecho do NC.
   Na parede, leia a espessura da sobra na direção perpendicular. Uma película de 4 mm de altura pode ter só 0,04 mm
   de espessura. No fundo, leia a altura que ficou. Refaça a simulação e a comparação após a correção.

A aprovação automática não libera a usinagem. Ainda são necessários revisão humana, verificação da montagem e teste em máquina.

O [benchmark original](cam-reference.md) continua registrando hashes exatos. Os cinco casos originais e os vinte novos usam
o pós Mach3. O hash indica alteração. A decisão vem da geometria, dos movimentos e dos limites.
**NEW** identifica casos sem limites na base. Confira cada defeito indicado antes de aceitar a referência.

## Executar

Use Node 24, as dependências do lockfile e os bytes Wasm do repositório. Remova as variáveis
`OFICINA_CAM_CORE_JS` e `OFICINA_ROUGHING_JS`. Na raiz da proposta, passe a pasta de fontes da base.

```sh
npm run cam:quick -- ../base
npm run cam:complete -- ../base
node --test --test-concurrency=1 tests/auto/kernel/cam-comparison.test.mjs
```

O modo completo também executa os [ensaios de defeitos de desbaste](cam-roughing.md) antes da comparação.
O tempo total inclui esses ensaios. Os tempos por peça medem apenas o cálculo e a comparação dos dois programas.

Para preparar a base sem trocar de branch, crie uma pasta vazia e extraia nela um arquivo produzido por
`git archive -o base.tar main`. O segundo caminho opcional seleciona outra árvore para o motor da proposta.
Com dois caminhos iguais é possível conferir a repetibilidade. O código de medição, a importação do STEP, a montagem das
entradas e o ambiente Node são sempre os da árvore que executa o comando. Cada motor recebe uma cópia nova da mesma entrada.
A base precisa de `src/` e `package.json`. Inclua também as referências e regras quando existirem. No PR usamos o primeiro
pai do merge em teste, com o SHA da base do evento como alternativa se não houver merge. No push usamos o SHA anterior
do evento e falhamos se faltar ou vier zerado. Nightly e release comparam com o commit da captura publicada.

Leia `artifacts/cam-quick.md` ou `artifacts/cam-complete.md` e o JSON homônimo. Cada linha mostra antes, depois, diferença
(depois menos antes), limite, classificação e, quando disponível, a posição no modelo em mm. O JSON também preserva a
posição anterior. A duração inclui cálculo e medição. O relatório inicial marca uma interrupção até o término da decisão.
`failed` encerra com código 1. `worse` sinaliza perda, `better` ganho e `same` igualdade dentro da precisão.
`not measured` e valores nulos identificam verificações sem dados ou inaplicáveis. Verifique também as colunas de violações
absolutas. Mesmo com diferença zero uma linha pode trazer `known defect` nas duas versões. Não há nota média.

| Caso | Rápido | Completo | Operação e domínio exigido |
|---|---|---|---|
| face | sim | sim | Facear todo o bloco de 74 × 76, de +1,5 a 0, fresa plana Ø4 |
| p01 | sim | sim | Cavidade R6, fundo −4 com Ø6, depois quatro furos Ø5 na placa de 10 |
| 2d | sim | sim | Acabamento da coroa elíptica até Z0, ilha preservada, G54 personalizado X− |
| 3d | sim | sim | Paralelo a 37°, esfera Ø5, passo 0,7, sobremetal vertical 0,05 |
| heavy | não | sim | Mesmo modelo e família, esfera Ø2,6 e passo 0,2, 146.527 pontos |

As dez peças adicionais estão na [tabela de desbaste e adaptativo](cam-roughing.md), com as duas regulagens,
limites, ruído, defeitos e comandos de reprodução. As seções abaixo descrevem a medição original e as regras comuns.
O rápido cobre todas as famílias. A segunda parametrização do paralelo fica no completo pelo custo de repetir a família.
O alvo do rápido é cinco minutos no CI. O completo também roda em PRs que mudam fontes, núcleo, scripts, testes, referências,
workflows ou dependências. Antes de integrar uma alteração de cálculo, confira o completo.

## O que é medido

1. O leitor em `tests/helpers/nc-test-parser.mjs` interpreta G0–G3, XY G17, IJ incremental ou absoluto, XYZ absoluto,
   avanço modal, pausas G4 e a troca da P01. Reconstitui G54 pelas entradas. O início é a primeira posição XYZ completa.
   A posição física anterior é desconhecida. Há conferência de início, fim, avanço, rápido, arco e operação de cada movimento
   contra o fluxo do motor. A subdivisão de flecha 0,001 mm serve só para essa conferência. A varredura e o tempo usam o arco
   nativo. Um desacordo invalida a execução. Os testes de defeitos podem alterar somente o NC e medir sem essa conferência.
2. O bloco é uma matriz de colunas de passo 0,125 mm. Só as colunas na caixa de cada percurso ampliada pelo raio são
   candidatas. Em cada centro calculamos o mínimo contínuo da altura da ferramenta. A plana usa o intervalo de interseção
   da trajetória com o disco, a esfera usa a tangência na seção ao longo do avanço, a broca usa o cone de 118°.
   Na hélice plana o último ou primeiro ângulo dentro do disco fornece a menor cota. Rápidos consultam o material anterior
   ao movimento, sem removê-lo. O segundo estágio da P01 herda o bloco da cavidade. A saída da broca a −11,7 é autorizada
   pelo caso. A placa termina em −10. O suporte sacrificial hipotético não tem geometria.
3. A P01 usa as dimensões STEP descritas na referência, com distância ao retângulo interno de 32 × 12 e aos eixos dos furos.
   A coroa usa arestas externas e internas dos triângulos superiores. Conferimos extremos de distância nas retas e arcos.
   A malha 3D fornece o Z pela interpolação baricêntrica. Para segurança também calculamos a distância do segmento percorrido
   pelo centro esférico às faces, arestas e vértices em blocos espaciais de 3 mm. Isso detecta contato entre sondas.
   No arco G17 de Z constante, a altura da esfera vem da menor distância ao arco em XY. Para o contato com a malha
   subdividimos o arco, ampliando a busca pela flecha de cada corda. Confirmamos a distância ao arco real e refinamos
   até que o erro do mínimo seja inferior a 10⁻⁷/32 mm. Conferimos ainda o extremo publicado com IJ arredondado.
   Não se usam o estoque, a ferramenta ou as estatísticas de cobertura do algoritmo para decidir.
4. No 2D consideramos o bloco informado com topo +1. No paralelo consideramos removido o material acima do limite Z0,
   preservando os picos com sobremetal. Os acabamentos pressupõem desbaste anterior e não trazem seu estoque real.
   As cargas e as entradas são condicionais a esses estados de ensaio. Um mergulho geometricamente possível ainda exige
   confirmar a capacidade de corte de centro da ferramenta e o preparo. Não há autorização implícita.

### Grandezas, resolução e limites

Os [limites numéricos](reference/limits.json) valem por caso e operação. Distâncias em mm, áreas em mm², volumes em mm³,
ângulos em graus. O NC publica XYZ a 0,001 mm e IJ a 0,000001 mm. Usamos 10⁻⁷ como guarda de cálculo nas comparações,
sem folga de segurança por passo da grade. A medição descreve as coordenadas publicadas. A tolerância de consistência entre
os raios dos extremos de um arco é 0,00001 mm. O controlador real pode tratar esse arredondamento de outra maneira.

- **Segurança**. `gouge` é a maior invasão vertical amostrada, `sphere` a penetração normal da esfera, `wall` a invasão
  lateral encontrada. `depth` verifica o fundo e `upper` o limite superior em movimento de corte lateral quando definido.
  `rapidContact` mede a interferência com material ainda presente. `vertical` mede o excesso de remoção no mergulho sobre
  o menor entre corte útil e camada aplicável ou penetração do furo. O paralelo simples não pede camadas.
  `shank` e `holder` verificam cilindros a partir do corte útil e do comprimento livre quando há dimensões.
  `fixtures` e `plungeApproval` ficam sem medição. Qualquer violação geométrica acima da guarda falha. Uma alteração de
  0,001 mm é detectável no fundo, na parede e na esfera. A posição mostrada pode ser o centro da ferramenta ou o ponto de contato.
- **Qualidade**. Comparamos a superfície com o alvo acrescido do sobremetal. Como triagem propomos zero no plano da face e,
  na falta de tolerâncias dimensionais, os valores de malha de 0,05 na P01, 0,03 no 2D e 0,09 nos paralelos.
  `height` mede altura positiva no fundo ou superfície. `deviation` é o máximo absoluto no paralelo.
  `area` conta centros com excesso acima do piso de arredondamento. `volume` integra **todo** o excesso positivo
  para preservar a quantidade física amostrada. `coverage` é o percentual de centros que atendem à tolerância,
  considerando a distância à parede na faixa lateral e o erro em Z no restante.
- **Parede**. Medimos a menor distância à borda R6 ou às arestas finitas de ambos os laços da coroa, incluindo os vértices.
  Repetimos a medição com sondas independentes da grade a cada 0,03125 mm ou menos ao longo da parede, inclusive no leque
  de normais dos vértices da ilha. Para cada sonda procuramos a primeira interseção com o corte no fundo por bisseção
  até 0,00001 mm dentro de um raio da fresa. Essa busca assume a faixa contínua junto à parede nestas geometrias.
  Um centro precisa estar nesse raio e junto à faixa medida (até um intervalo de sonda) para contar como película.
  O restante conserva a regra de altura. `filmThickness` é o máximo entre as sondas e os centros da faixa.
  `filmHeight` e `filmArea` mostram altura e área projetada separadamente.
- **Resolução**. Uma coluna representa 0,015625 mm². Um disco de raio acima de 0,088389 mm dentro do domínio contém
  ao menos um centro. Subir uma coluna em 0,001 mm acrescenta 0,000015625 mm³ e pode mudar a cobertura em 100/N
  pontos percentuais entre N centros. Rápidos, resíduos, haste, porta-ferramenta e cargas podem perder contatos
  entre centros. Nenhum erro de grade é descontado de uma colisão.
- **Condições de corte**. A carga axial é a espessura nova removida numa coluna por comando, limitada à placa na furação.
  Para a radial, projetamos os centros recém-cortados na normal ao avanço ou no raio do arco, em faixas de até 0,5 mm
  de percurso XY. A largura é a extensão entre extremos mais um passo, limitada ao diâmetro. `fullWidth` soma os comprimentos
  3D dessas faixas saturadas. Máximo e mediana ponderada pelo comprimento descrevem os trechos ativos. Uma coluna pode
  alterar a largura em 0,125 mm numa passada alinhada. O valor é uma estimativa da faixa engajada, sensível à orientação,
  à divisão em comandos e a vazios entre os extremos. Não mede força nem espessura de cavaco. `angle` é a maior inclinação
  descendente na entrada com remoção, calculada por atan2(queda, avanço XY), inclusive em hélice. Uma queda de 0,001 em
  1 mm equivale a 0,0573°. A camada solicitada limita o axial a 0,5 no faceamento e 2 na cavidade. O passo entre trajetórias
  não estabelece o máximo de engajamento de uma abertura em cheio. Sem pedido específico de largura, extensão ou ângulo,
  mostramos o valor e a diferença sem inventar um máximo.
- **Eficiência**. `cut` soma os movimentos em avanço, incluindo entradas, ligações e ar. `rapid` soma G0.
  `retracts` conta sequências ascendentes de G0, em unidades inteiras. `seconds` soma 60 × distância / avanço e as pausas
  G4 em segundos. Arcos usam raio × ângulo e hélices incluem a queda por Pitágoras. Propomos rápido fixo de 3.000 mm/min,
  como no leitor de testes. Um G0 de 0,001 mm leva 0,00002 s. Não se modelam aceleração, lookahead, troca manual ou
  reversão de spindle. Propomos aviso a partir de 1% para separar perda relevante de pequenas diferenças de arredondamento.
  Mais de 5% de tempo, conforme a proposta da issue, falha por operação ou programa.
- **Custo**. Pontos inteiros e tempo de `generate()` em ms por operação são informativos. Tempo de parede, memória livre
  e ordem de aquecimento não entram na decisão nem nas métricas publicadas.

## Como separar variação da medição e perda

Para reproduzir a calibração, execute `node benchmarks/reference/sampling.mjs` na versão de referência. O script gera
um único programa por caso e mede o mesmo texto cinco vezes. Usa o centro da célula e as quatro combinações de
±3/8 do passo em X e Y (±0,046875 mm). Para cada operação registra máximo menos mínimo, arredondado para cima
a seis casas nas regras. Para a coluna 3D usa a maior amplitude entre os cinco valores de um mesmo índice.
As bordas podem mudar de célula mesmo sem alteração do NC. Na P01 a área passa de 1,09375 a 6,828125 mm².

| Operação | Altura mm | Área mm² | Volume mm³ | Cobertura p.p. | Desvio mm | Coluna 3D mm |
|---|---:|---:|---:|---:|---:|---:|
| Face e furos | 0,0005 | 0 | 0 | 0 | — | — |
| P01 cavidade | 0,0005 | 5,734375 | 22,9375 | 0 | — | — |
| 2D | 0,0005 | 1,34375 | 1,342875 | 0,018029 | — | — |
| 3D | 0,002040 | 0,03125 | 0,073724 | 0,030141 | 0,002040 | 0,034591 |
| Heavy | 0,000599 | 0,03125 | 0,086397 | 0,048527 | 0,000599 | 0,031223 |

- A altura e o desvio têm piso de meio incremento NC, 0,0005 mm. Antes de calcular altura e área usamos esse piso
  para filtrar o excesso vertical. No 2D a origem personalizada e o Z publicado permitem dois arredondamentos,
  totalizando 0,001 mm. No volume conservamos a parcela comum. As amplitudes são empíricas para estes NC,
  não garantias para toda fase da grade ou toda peça. Zero na tabela significa nenhuma variação observada.
- Para comparar larguras na mesma normal usamos √2 × 0,001 + 2 × 0,00001 = 0,001434214 mm.
  Há um incremento possível por eixo entre dois pontos arredondados e duas buscas. As normais não se deslocam com a grade.
- Comparamos cada perda com o ruído da sua métrica. Nas duas árvores verificamos também os limites absolutos.
  Para defeitos conhecidos, o valor registrado e o teto de volume admitem a variação de medição correspondente.
  O limite dimensional continua valendo sem essa margem para defeitos novos. Uma medição perdida na proposta falha.
- **Perda local**. Uma coluna nova acima do piso numa região limpa falha. Consultamos a vizinhança de um passo
  em cada eixo, sem atravessar bordas de linha. Crescimento para além dela aparece mesmo com redução dos totais.
  Em região já marcada pelo paralelo procuramos a crista mais próxima dentro de meio passo lateral da base, arredondado
  para cima em células (3 no Ø5 e 1 no Ø2,6). Uma crista pode mudar de lugar. Falha se ultrapassar tanto a tolerância
  quanto o máximo vizinho mais a amplitude local. No plano comparamos com o máximo adjacente mais o piso de Z.
  Na parede comparamos a largura por normal com a tolerância e a largura anterior mais o ruído.
  O relatório dá a coordenada, o valor de comparação e a pior perda. A resolução não permite separar todas as
  alterações dentro de uma célula ou da faixa de uma crista.
- **Axial**. Na P01 separamos os cortes acima da camada que só atingem a película dentro de 0,05 mm da parede.
  `filmAxial`, `filmWidth` e `filmLoadArea` registram profundidade, extensão normal amostrada e área desses cortes.
  A parcela até 2 mm continua na carga do corpo. Fora dessa faixa, qualquer coluna acima da camada falha,
  inclusive no teste local que mostra o máximo vizinho da base. O mergulho é sempre verificado pela remoção integral.
  Comparando grades deslocadas, condições de corte sem limite solicitado ficam informativas.

## O que ficou na versão publicada

A [captura de v0.100.2](reference/baseline.json) identifica o commit e registra as medições.
Nos cinco casos originais, os defeitos conhecidos são o excesso na silhueta e os dois desvios dos paralelos. Os limites de volume nessas operações
controlam também a extensão observada. A lista não concede permissão para aumentar um defeito.

- **P01 dentro da tolerância.** As 70 colunas de película somam 1,09375 mm² e 4,34375 mm³. O centro mais afastado
  fica a 0,038535 mm da parede. A busca em 4.032 normais mede até 0,043501 mm de espessura, abaixo dos 0,05 mm.
  A altura de 4 mm descreve a parede. Três centros (0,046875 mm²), todos a até 0,041157 mm da parede, registram
  remoção de 4 mm. No corpo da cavidade, o máximo por camada é 2 mm. Não há exceção para altura ou carga na P01.
- **Silhueta 2D fora da tolerância.** As 9.064 sondas medem até 0,426939 mm na normal em (57,70264, 9,70322),
  acima de 0,03 mm. A faixa tem 1 mm de altura, 5.640 centros e 88,125 mm². Os 120.552 centros a +0,0007 mm
  do fundo devido à origem e ao NC ficam fora da área residual. A soma de volume bruto ainda os inclui.
  Com resolução de cálculo 0,1 a área cai para 83,6875 mm². Porém a faixa em (18,04846, 24,79661) cresce de
  0,235306 a 0,356827 mm, também nas sondas vizinhas. A perda local é real. Não alargue o percurso sem rever a proteção da ilha.
- **3D**. Acima do sobremetal, os máximos são 0,322644324 mm em (25,8125, 49,3125) e 0,288366260 mm em
  (25,4375, 48,8125) no pesado. São desvios verticais no modelo triangulado, não prova de invasão ou de erro dimensional
  numa peça física. A resolução fixa, a forma da ponta e a acessibilidade influem. As entradas sobre o bloco de ensaio
  removem material profundo. Conferir o desbaste real antes de considerar qualquer uso físico.

A biblioteca cobre peças XYZ individuais. Montagem, 3+1, rotativo, fixações, outras ferramentas, hélices com esfera, outros planos, outros
pós, ciclos fechados e estoques arbitrários ficam fora. O verificador recusa modos e movimentos não suportados.
Não substitui simulação de produção, revisão humana, qualificação do conjunto, controlador ou teste em máquina real.

## Manutenção

- Para adicionar uma peça autorizada, inclua geometria, origem, bloco, ferramentas e parâmetros em
  `tests/helpers/cam-reference.mjs` ou `tests/helpers/roughing-reference.mjs`, digest da entrada e referências exatas no fixture, domínio e alvo independentes,
  limites justificados e testes de defeitos. Registre cada parametrização como caso distinto. Atualize esta tabela.
- A comparação usa a união de casos e o menor limite entre as duas árvores. Retirar um caso falha. Alterar uma entrada
  existente exige preservar o caso anterior. Uma exceção conhecida só subsiste onde ambas a registram, pelo menor valor.
  Ao retirar uma exceção de película, a medição anterior continua identificada como histórica somente se
  os hashes do NC e do percurso e a espessura coincidirem com a captura publicada e a proposta cumprir o limite.
  A regra não concede margem à proposta nem altera a verificação de segurança, carga ou perda local.
  Se a base for anterior ao aferidor, aplicam-se as regras da proposta. A revisão deve conferir o próprio código de medição.
- Para atualizar a captura, use `npm run cam:baseline -- v0.100.2` com a tag publicada autorizada. O comando extrai
  as fontes em pasta temporária, imprime antes e depois e grava `reference/baseline.json`. Os comandos de comparação
  nunca a atualizam. Nightly e release leem o commit desse arquivo. Mantenha o histórico no Git e revise os hashes B0
  separadamente.

### Perda intencional

O mantenedor precisa aprovar expressamente um PR anterior, com justificativa e valores antes e depois por peça,
operação e métrica. A IA não aprova a mudança. No objeto da operação em `reference/limits.json`, registre
`approved` com os nomes exatos das métricas. Exemplo hipotético de sintaxe para uma operação, sem efeito neste repositório:

```json
{
  "approved": {
    "volume": { "bound": 0.25, "reason": "PR anterior aprovado pelo mantenedor para preservar a borda fina" }
  }
}
```

O valor é um teto absoluto na unidade da métrica ou um piso para `coverage`. Cada perda exige sua própria chave,
inclusive `local residual` em mm. O motivo precisa ser o mesmo nas duas árvores e vale a condição mais restritiva.
Sem registro na base, inclusive numa tag anterior ao aferidor, a autorização fica inativa. A presença na base é
verificável pelo código. A revisão do PR comprova a aprovação humana. Se a base for uma tag antiga, a autorização
precisa estar também na versão publicada usada para a comparação.
Nightly e release usam `npm run cam:release`. Ele roda o completo contra a última versão publicada com as regras já
integradas nesta árvore, porque a tag não pode conter aprovações posteriores a ela. Não use esse comando para julgar um PR.

A linha autorizada continua visível como `worse, approved loss`, com valor e motivo. O processo vale para qualidade e tempo,
dentro dos limites absolutos vigentes. Alterá-los também requer revisão anterior. Para uma correção que precise de mais
de 5% de tempo, registre `seconds` na operação, em segundos. Segurança, carga e medições ausentes não aceitam essa autorização. Nunca mude a referência, um limite, o ruído ou o hash apenas para passar.
