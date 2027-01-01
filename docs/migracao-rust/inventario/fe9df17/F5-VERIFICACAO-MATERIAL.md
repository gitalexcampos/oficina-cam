# F5 · P24 · Proposta de verificação independente do material final

**Situação em 01/01/2027.** Os 19 pares continuam pendentes. Há uma proposta de
verificação em bancada para avaliação técnica. **Não há proposta funcional inédita
admissível para alterar o planejador.** O bloqueio de exportação permanece.

O levantamento em leitura parte de `3540878524c4c6a22c2f86295146d251d28815ba` na
branch `experiment/131-rust-paridade`. A referência JS é
`fe9df17bdc9875d3366f924650b79fb10d4da0c5`. Os IDs e resultados de entrada estão na
[matriz P24](F5-TRANSFERENCIA.md#matriz-de-divergências-na-entrada).
Nenhum pedido foi recalculado. Nenhuma biblioteca foi incorporada.

## O que os registros permitem concluir

| Grupo | Evidência disponível | Limite da comparação |
|---|---|---|
| Dez aceites do JS | A referência produziu 72 trajetórias com 12.152 pontos. O Rust devolveu `unsupported planar context` nos dez pedidos. | Zero pares de trajetórias completas JS/Rust disponíveis. Sem a segunda saída, não há duas peças para comparar. |
| Nove recusas do JS | O JS identificou invasão. O Rust parou antes da consulta por segmento. | Conferir a primeira falha, a origem, a vizinha, a corda, a causa e a mensagem. Não há peça final a comparar. |

Em [preparação](F5-PREPARACAO-DADOS.json), `profile.pending` guarda contagens ou
erro de origem, resposta Rust e hash por pedido. Os [traços](F5-CONSULTAS-DADOS.json),
[pares](F5-PARES-DADOS.json), [testemunhas](F5-TESTEMUNHAS-DADOS.json) e artefatos
locais examinados não forneceram trajetórias Rust para os dez aceites. Uma recusa
não representa um percurso vazio. Os três controles fora da matriz não podem substituir
os pedidos pendentes.

A diferença de decisão já está documentada na [transferência](F5-TRANSFERENCIA.md#bloqueio-anterior-à-geração-do-percurso).
Nos perfis externos não verticais em questão, o [JS congelado](../../../../src/cam/2d/profile-2d.js#L359-L374)
usa as caixas delimitadoras para dispensar vizinhos separados. Quando precisa consultar
as cordas, para na primeira folga estritamente inferior ao raio da fresa mais 0,0015 mm.
O [Rust](../../../../native/project/src/machining/planar/circle.rs#L552-L569) já construiu
o anel XY quando compara a distância entre centros com a soma do raio compensado, do
raio vizinho, do raio da fresa e de 0,0015 mm. Se a distância for menor ou igual à soma,
recusa o contexto. Os dois comparadores atuam sobre grandezas diferentes.

As [6.086 consultas de bancada](F5-CONSULTAS.md#pares-de-círculos) coincidiram entre JS
e `planar_query`, inclusive em cordas que a operação dispensou ou que viriam após a
primeira falha. Isso comprova os valores das consultas isoladas. A sequência de decisões
do editor continua divergente. Não foi identificada outra divergência independente
da proteção abrangida pela revisão 5.

## Precisão e fontes públicas

O [critério de produto de P24](F5-TRANSFERENCIA.md#critério-de-produto-para-os-19-pares-p24)
exige preservar o material e as condições de usinagem. A documentação consultada não
define uma tolerância dimensional de produto para decidir se diferenças na peça final
são admissíveis nesses pedidos. O [manual de Contorno 2D](../../../manual/pt/operations.mjs#L194)
descreve a aproximação e a verificação do afastamento. A flecha de discretização,
a precisão numérica e a margem de segurança não fornecem esse limite dimensional.

| Questão | Alcance da documentação oficial do Autodesk Fusion |
|---|---|
| Trajetória e geometria | O [Contorno 2D](https://help.autodesk.com/cloudhelp/ENU/Fusion-CAM/files/GUID75B6821B-DE26-4E3B-AF10-4A54131CD9E4.htm) distingue erro de linearização, compensação da ferramenta e sobremetal radial e axial. A estratégia [Circular](https://help.autodesk.com/cloudhelp/ENU/Fusion-CAM/files/GUID331A9934-78C9-4890-8C71-2372FDBFEDF7.htm) parte de faces cilíndricas de parede reta. |
| Peça e dimensões | A [inspeção manual](https://help.autodesk.com/cloudhelp/ENU/Fusion-CAM/files/MFG-MANUAL-INSPECTION-OVERVIEW.htm) permite especificar tolerâncias para diâmetros, distância entre centros e separações mínima e máxima entre elementos circulares. |
| Material e segurança | A [distância local entre estoque e modelo](https://help.autodesk.com/cloudhelp/ENU/Fusion-CAM/files/MFG-SIMULATE-STOCK-TO-MODEL.htm) distingue excesso e falta de material. A [representação do estoque](https://help.autodesk.com/cloudhelp/ENU/Fusion-CAM/files/GUIDB27B568A-3BBF-48A6-B430-BBA619B906D0.htm) tem precisão ajustável. A [verificação de colisões](https://help.autodesk.com/cloudhelp/ENU/Fusion-CAM/files/GUID76F8D8EF-2725-4203-944B-B9345936DDDB.htm) é uma etapa própria da simulação. |

Essas fontes não especificam o algoritmo interno para decidir a vizinhança dos pares
DXF de P24, nem uma margem universal aplicável ao produto. O escopo público da
[ISO 1660](https://www.iso.org/standard/63218.html) trata de especificações de perfil
de linha e superfície. O [JCGM 106, itens 3.3.5 e 3.3.9](https://www.bipm.org/documents/20126/2071204/JCGM_106_2012_E.pdf/fe9537d2-e7d7-e146-5abb-2649c3450b25?download=true&t=1659083025736&version=1.7)
distingue a faixa de valores permitidos para a propriedade da faixa de valores medidos
aceita pela regra de decisão. Nenhuma dessas referências fixa um valor para P24.

## Proposta de bancada para revisão

[Abdel-Malek, Seaman e Yeh](https://user.engineering.uiowa.edu/~amalek/papers/NC-Verify2.pdf)
estudam a verificação pelo volume varrido pela ferramenta. O manual da CGAL descreve
a [expansão exata de um segmento por um disco de raio racional](https://doc.cgal.org/latest/Minkowski_sum_2/index.html)
com representação adequada de cônicas. Também explica que
[operações booleanas regularizadas](https://doc.cgal.org/latest/Boolean_set_operations_2/index.html)
podem eliminar contatos isolados. Essas referências fundamentam as operações geométricas.
A proposta abaixo ainda requer demonstração e validação próprias.

1. **Conferir as entradas.** Exigir saídas completas e independentes do mesmo pedido,
   com revisões, hashes, unidades, bruto, origem, seleção ordenada, ferramenta e parâmetros.
   Distinguir as coordenadas originais das arredondadas. Preservar os tipos de movimento,
   entradas, rampas, cortes, ligações e retrações. Registrar qualquer ausência como
   inconclusiva. A bancada não gera percursos nem devolve decisões ao planejador.
2. **Limitar a remoção por intervalo de Z.** Para cada saída, em cada faixa de altura,
   delimitar uma região XY certamente removida em toda a faixa e uma região que contenha
   toda remoção possível na faixa. Para fresa plana cilíndrica de eixo fixo em movimento
   linear, considerar as posições em que a parte cortante cobre toda a faixa para o limite
   interno e as que a interceptam para o externo. Incluir o movimento contínuo entre
   extremos. Unir as varreduras de ambos os perfis e de todas as passagens. Restringir
   os limites ao material inicial presente em toda a faixa e em algum nível dela,
   respectivamente. Um movimento sem representação comprovada deixa a prova incompleta.
3. **Comparar em ambos os sentidos.** Uma região de área positiva certamente removida
   pelo JS e fora de toda remoção possível do Rust, numa faixa de espessura positiva,
   demonstra material a mais no Rust. A diferença inversa demonstra material a menos.
   Registrar faixa, região testemunha e movimentos de origem. Se os limites ainda
   admitirem diferenças, a falta de testemunha é inconclusiva. Examinar contatos e
   igualdade separadamente, pois uma interseção de área nula pode conter uma tangência.
4. **Conferir a peça e o processo.** Cobrir ambos os perfis, fundos, sobremetal e guias.
   Registrar diâmetros, posições dos centros e separações extremas como medidas auxiliares.
   Conferir também profundidades, modos de passagem, sentido, avanços e rotação. Uma
   diferença geométrica só pode ser julgada pela especificação de produto aplicável.
   Mesmo a coincidência do material final não certifica a segurança dos movimentos.

## Pré-requisitos e limites da revisão

- **Produto.** Identificar a geometria nominal com seus referenciais, as características
  controladas, os limites dimensionais vigentes e a regra de decisão que considera a
  incerteza. Sem essas definições, não classificar uma diferença como aceitável.
- **Método.** Antes de qualquer ensaio novo, submeter o escopo isolado, a origem das
  entradas e a prova de que os limites contêm a remoção real do modelo em cada altura.
  Prever controles com sobreposição de passagens, contato tangente, diferença entre
  amostras, rampa, guia e arredondamento. Documentar a incerteza numérica e os casos
  inconclusivos. Este registro não executa nem aprova esses testes.
- **Manutenção CAM.** A [B22](BACKLOG.md) permanece aberta. Definir a geometria protegida
  (círculo nominal, alvo discretizado ou ambos), a etapa de verificação, o intervalo de
  Z, a margem, a igualdade e o tratamento da discretização e do arredondamento,
  preservando integralmente as proteções.
- **Segurança.** A [revisão 5](F5-REVISAO.md#cinco-decisões-de-revisão-pendentes)
  continua vigente. A alteração conjunta recusada em `vertical.rs` e `circle.rs`,
  incluindo a exposição de `segment_gap`, não foi reapresentada. Qualquer futura
  proposta funcional inédita precisa identificar arquivos e efeitos sobre as recusas,
  demonstrar a preservação da guarda vertical e das demais proteções e passar pela
  revisão aplicável antes de implementação. O aval condicional de produto não a substitui.
- **Paridade.** Somente após as decisões aplicáveis e com saídas legítimas, seguir os
  [critérios dos 19 pedidos e três controles](F5-VALIDACAO-CIRCULOS.md#critérios-de-aceitação-após-as-decisões)
  na entrada normal do editor em Windows e WASM. Manter a primeira falha nas nove recusas
  e exigir prova integral dos movimentos nos dez aceites, inclusive entre amostras e
  após arredondamento. Nenhuma evidência desta proposta confere elegibilidade ou libera saída.
