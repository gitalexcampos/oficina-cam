# F5 · Consultas de P24 e P31 nas duas implementações da referência

[Dados](F5-CONSULTAS-DADOS.json) · [Verificador](../../../../tests/parity/f5-reference-check.mjs) ·
[Revisões pendentes](F5-REVISAO.md#cinco-decisões-de-revisão-pendentes) · [Pares](F5-PARES.md)

**As 33 divergências continuam abertas.** Em 01/01/2027, foi testada uma hipótese nova.
O JavaScript congelado pode fazer as consultas de geometria com suas funções locais ou com
o núcleo WASM embarcado. Uma diferença nessas consultas poderia mudar o comportamento de
referência a portar. Nos casos medidos, as duas implementações deram respostas iguais.
As sondas Rust de Windows e WASM continuam a recusar os mesmos 33 pedidos sem percurso.

| Marco | SHA |
|---|---|
| Referência original | `fe9df17bdc9875d3366f924650b79fb10d4da0c5` |
| Sondas Rust preservadas de [F5-REVISAO](F5-REVISAO-DADOS.json) | `6c4481cdb851be69969f6cecc4239dfc09dd212c` |
| Entrada limpa após o lote independente de P15 | `52b11906808bb60448a2e6e4f4d87d6b2d118e20` |
| Prova de consultas | `7be79511eb366d759400ef68748015eb2b5fcc5d` |

## O que foi comparado

Na raiz, com Node 24.21.0 e os artefatos da revisão preservados, executar
`node tests/parity/f5-reference-check.mjs`. O modo `--record` foi usado uma só vez com
criação exclusiva. O verificador exige as fontes congeladas, as entradas anteriores,
seus hashes e os binários de cálculo originais. O executável está em
`native/ui/target/debug/examples/machining.exe` e as ligações em `artifacts/131/f5-review`.
Não há compilação, acesso a máquina, simulação, pós-processador ou emissão NC.

- [Observação](../../../../tests/parity/f5-reference/capture.mjs) conta chamadas concluídas de
  exportações específicas do WASM da origem, como na suíte de paridade do núcleo planar.
  No mesmo processo temporário usa as opções de teste da origem para alternar a implementação
  de consultas convencionais, de projeção ou planares. As demais etapas do motor podem
  continuar usando WASM. O processo restaura as opções e o construtor ao fim de cada medida.
- [Superfícies](../../../../tests/parity/f5-reference/surfaces.mjs) usa `generate()` após
  reabertura ou edição do bruto, incluindo a operação 362 da bancada original. Confere
  integralmente XYZ, limites, origem, fim de rampa e altura de entrada. Repete os operandos
  observados no WASM embarcado contra ambas as implementações públicas da referência.
  A comparação direta de números e estruturas precede a gravação dos resumos.
- [Círculos](../../../../tests/parity/f5-reference/pairs.mjs) confere a resposta dos 22
  exemplos JS, incluindo os três controles. Nos 19 pendentes, lê as duas séries completas
  da primeira passagem radial, inclusive cordas dispensadas pelas caixas ou após falha.
- As sondas Rust recebem apenas a requisição original. O verificador exige exatamente
  `UNSUPPORTED_OPERATION` nos 14 pedidos de superfície e `unsupported planar context` nos
  19 pares. A conferência desses bloqueios não entra nos totais de paridade.

## Desbaste reaberto

O motor embarcado consultou 222 faixas com 1.130 intervalos, 5.582 contatos e 21.108
varreduras. Dos contatos, 4.194 tinham uma testemunha geométrica. Ao repetir cada
consulta, coincidiram as alturas, as testemunhas, as violações e os intervalos completos.

Nas quatro orientações, as ferramentas esférica e cônica esférica deram as mesmas
coordenadas nesta amostra, mas sequências de verificação diferentes. Para X+ e X−,
cada uma consultou 22 faixas. A esférica usou 84 intervalos por orientação e a cônica
94. Para Y+ e Y− foram 15 faixas, com 99 e 105 intervalos, respectivamente.
O leitor de varredura disponível não representa o terceiro perfil e tampouco entrega
os contatos e certificados exigidos em `surface-resolution.js`.

**Decisão pendente.** Revisão 1 para o acesso seguro aos contatos, certificados por
faixa, formas de ferramenta e conferência após arredondar. A grade fixa não demonstra
a paridade da operação reaberta. As 12 recusas foram preservadas.

## Hélices após a edição

O Claude Code foi consultado de forma conceitual, na sessão sem pasta, sobre a diferença
de duas consultas entre os casos. Sugeriu separar nível, tipo de medida e fase do
algoritmo, além de conferir o empate no piso. Não recebeu arquivos, comandos ou código.
O confronto abaixo separa os níveis e as medidas. Não identifica a fase de cada chamada
nem prova a ordem interna do caminho alternativo em JS.

| Caso | Z da camada em mm | Plano de corte em mm | Primitivas | Pontos consultados | Segmentos consultados |
|---|---:|---:|---:|---:|---:|
| Zero personalizado | −1,5005 | −1,7025 | 34 | 865 | 1.413 |
| Zero personalizado | −2,6715 | −2,8735 | 34 | 865 | 1.413 |
| Margens | −1,5 | −1,702 | 34 | 865 | 1.412 |
| Margens | −2,798 | −3 | 34 | 865 | 1.412 |

A diferença de duas consultas é entre os casos, uma por nível na execução observada.
O total de chamadas a segmentos de cada caso coincide com o caminho JS. Os dois casos
têm 1.206 pontos de percurso cada, mas hashes XYZ distintos. Nas 3.460 leituras de ponto
e 5.650 de segmento os resultados coincidiram, inclusive o vizinho mais próximo da
consulta pontual. O piloto e os contornos ainda exigem verificações distintas.

Um ensaio independente de leitura usou o centroide da primeira face escolhida. No piso
a −3 mm, com o plano exatamente na face, a projeção reteve 34 primitivas e deu distância
de 2,666666666666666 mm. A −0,5 × 10⁻⁹ mm em relação ao piso a resposta se manteve.
A −2 × 10⁻⁹ mm houve 38 primitivas e distância zero nas duas implementações.
O teste usou apenas consultas à geometria. Nenhum parâmetro de operação foi alterado.

**Decisão pendente.** A prova identifica `geometry_start`, `geometry_point` e
`geometry_segment` em `cam-core/src/geometry.rs` como a interface usada em
`adaptive-geometry.js`. Convém distinguir essa dependência da região planar avaliada
na revisão 2. Esta continua negada. Avaliar separadamente a existência de uma interface
Rust segura com índice independente por nível e limite de consultas. O módulo atual é
privado e os símbolos da fronteira WASM não são uma API segura para o cliente nativo.
É necessário também portar e conferir o ramo convencional de seleção, piloto, contornos
e ligações. Nenhuma chamada alternativa foi conectada ao cliente. As duas recusas persistem.

## Pares de círculos

Os 19 pares têm 13 geometrias distintas na primeira passagem. Todas as 6.086 respostas
de folga coincidiram exatamente entre JS e `planar_query`, após a mesma mudança de origem
local. Em `boundary` duas consultas deram exatamente 1,0015 mm e nenhuma ficou abaixo.
A referência recusa nove entradas e produz caminhos em dez. A guarda do Rust antecede
a consulta. Uma recusa de contexto não identifica por si só uma invasão de contorno.

**Decisão pendente.** Revisão 5 do escopo e do critério de vizinhança e descida.
A concordância das duas implementações sobre cordas não certifica o movimento em
arcos ideais ou o volume varrido. Não foi alterada nenhuma mensagem ou aceitação.

## Limites da F5

As cinco negativas anteriores continuam vigentes e não foram reapresentadas. As revisões
3 e 4 tratam do entalhe em V e da interrupção do cálculo web com autorização local de
mergulho. Não participam destes 33 casos. [B20](BACKLOG.md), o diagnóstico adicional de
traço cilíndrico e as lacunas por família seguem em aberto. Nenhuma permissão pode ser
deduzida de dados salvos ou do worker. Sem mudança do núcleo ou da referência, sem F6
e sem ação pública.
