# F5 · Alternativas avaliadas para as 33 divergências

[Comparação de consultas](F5-CONSULTAS.md) · [Testemunhas de P24](F5-TESTEMUNHAS-DADOS.json) ·
[Varreduras de P31](F5-VARREDURAS-DADOS.json) · [Revisões](F5-REVISAO.md#cinco-decisões-de-revisão-pendentes)

**0 das 33 diferenças resolvidas na entrada do editor.** Foram demonstradas duas partes independentes
da análise. As sondas não entram no cliente. Não mudam aceitações, erros ou trajetórias do planejador.
Os 24 pedidos com percurso no JS e as nove diferenças de diagnóstico continuam fora da paridade.

| Marco em 01/01/2027 | Revisão |
|---|---|
| Referência | `fe9df17bdc9875d3366f924650b79fb10d4da0c5` |
| Última prova das 33 recusas nos dois alvos | `7be79511eb366d759400ef68748015eb2b5fcc5d` |
| Entrada após o bloco STEP | `0aaae41ec33ca6760a078a2a080f5483628bceb3` |
| Sondas independentes Windows e WASM | `05b955e0348f9230a8df85f32efbf3a6bfd4894e` |

Alex autorizou estudar e implementar uma alternativa idiomática para **esses 33 casos** quando o porte
direto for inviável. Continuam valendo as cinco negativas da revisão automática. As sondas abaixo só
fazem medições. Nenhum arquivo do núcleo, das decisões de percurso ou do legado foi alterado neste lote.
A regra para os demais algoritmos consta no [AGENTS.md](../../../../AGENTS.md).

## P24 · Motivo das nove recusas

**Proposta avaliada.** Separar a demonstração de uma invasão da necessidade de provar uma folga
em todos os segmentos. Um único contraexemplo pode justificar a recusa. A ausência de um contraexemplo
não justifica liberar o cálculo. Nenhum acesso a `segment_gap` foi solicitado ou introduzido.

A [sonda Rust](../../../../native/project/examples/pair_evidence.rs) recebe somente as amostras XY
fechadas do primeiro passe e dos dois perfis da referência. Desconhece a classificação, o ID do caso
e a mensagem esperada. Com coordenadas de 1 a 64 mm a escala 2⁵² transforma os números binários em
inteiros exatos. Dobrar a escala permite testar também o meio de uma corda, sem arredondamento.
O limite de dimensão deixa os produtos e diferenças dentro de `i128`. O [comparador](../../../../tests/parity/f5-pair-evidence.mjs)
confere cada testemunha com inteiros de precisão arbitrária e valida os hashes de origem.

| Evidência reproduzida em Windows e WASM | Casos sem o prefixo `profile-extra-` |
|---|---|
| Vértice estritamente no interior do vizinho convexo | `crossing`, `tangent`, `nested` |
| Dois vértices a menos de 1,0015 mm | `below`, `diagonal-below`, `width`, `offset`, `allowance` |
| Meio da corda 7 contra vértice 77 do vizinho | `oblique-below` |
| Sem testemunha, resultado inconclusivo | Os dez casos restantes |

A comparação estrita de distância foi verificada contra o limite binário e contra 2003/2000 mm.
A sonda não generaliza para outros perfis, ferramentas ou passes. A entrada atual são amostras
do JS, sem transferência para a decisão de Rust. Atribuir a mesma mensagem a toda recusa genérica
daria motivo errado para dez casos. O próximo teste depende da revisão 5. É preciso avaliar se
a explicação de uma recusa já ocorrida pode ser vinculada às amostras reconstruídas da seleção real,
com precedência, escopo e mensagens corretos. A guarda vertical e a recusa conservadora permanecem.

## P24 · Dez percursos da referência

**Alternativa examinada.** Comparar o centro da ferramenta com o círculo ideal do outro perfil
pode produzir uma exigência diferente de comparar com o polígono amostrado. Para medir isso,
foram usados os 12.080 segmentos consecutivos dos 72 percursos que o JS já produzia. Os 12.152 pontos
foram considerados na ordem original. Não havia metadados de arco nessas linhas. O proprietário
foi identificado pelo único anel de raio entre 5,003 e 5,005 mm que contém todos os pontos da linha.
O primeiro ponto sozinho seria ambíguo no limite.

O ensaio independente calcula no XY a distância do centro vizinho ao segmento finito. Usa o extremo
mais próximo quando a projeção sai do trecho. No interior, compara o quadrado do produto vetorial
dividido pelo comprimento ao quadrado, preservando numerador e denominador inteiros. O teste
compara com o raio de 4 mm acrescido da margem de 1,0015 mm. Somente a apresentação converte para mm.

| Caso | Menor distância à circunferência ideal em mm | Relação com o limite binário |
|---|---:|---|
| `diagonal-above` | 1,0014947069507834 | inferior |
| `oblique-above` | 1,0014771782290781 | inferior |
| `y-axis` | 1,001489141830593 | inferior |
| `boundary` | 1,0015 | igual |
| Seis variantes da mesma separação a 17° | 1,00237717715284 | superior |

Os três casos abaixo do limite também ficaram abaixo do racional decimal. Em `boundary` o limite
binário está ligeiramente acima do decimal. Nos dez casos a distância é maior que o raio de 1 mm
da ferramenta. **O resultado não demonstra colisão nem segurança física.** Não se pode trocar a guarda
por uma consulta de círculo ideal e alegar o mesmo comportamento. [B22](BACKLOG.md) requer avaliação
de qual margem o produto garante e da geometria representada. As medições excluem ligações entre
trajetórias, arredondamentos posteriores e execução. A aprovação da estratégia não resolve a revisão 5.

## P31 · Doze reaberturas

**Proposta avaliada.** Reaproveitar `SweepReader::violation` para a parte de varredura com estado
local. A [sonda Rust](../../../../native/project/examples/sweep_evidence.rs) recebe as seis facetas
em ordem de origem, os parâmetros do leitor e segmentos de consulta, sem resultado esperado.
O [comparador](../../../../tests/parity/f5-sweep-evidence.mjs) reconstrói as entradas do editor,
confere os hashes e mede as consultas do WASM congelado. Compara cada resposta com
`createSurfaceOracle` do JS puro, sem tolerância. A ordenação permanece a de uma única folha.

Nas quatro orientações da fresa plana e nas quatro da esférica foram **14.504 valores iguais por alvo**.
Foram 5.426 valores positivos em consultas intermediárias. Esses valores participam do refinamento
da referência e não são uma contagem de colisões finais. A sonda recusou os quatro perfis cônicos
esféricos, para os quais a API não representa a forma completa. Restam 6.604 varreduras desse perfil.
O leitor também não devolve contato, testemunha ou certificado por faixa. Uma grade fixa e a igualdade
dos pontos de saída de duas ferramentas não demonstram cobertura. Falta a revisão 1 para acesso seguro
às informações da faixa e para a verificação após arredondar, antes de integrar o cálculo das 12 entradas.

## P31 · Duas hélices

O [teste por nível](F5-CONSULTAS.md) mostra por que trocar a projeção da área por seções da malha
pode perder a condição no piso. `MeshSections::plane` representa uma interseção, `drawing_topology`
classifica anéis e `SweepReader` mede uma varredura previamente definida. Nenhum fornece a projeção,
o vizinho e as duas consultas de distância usadas na seleção, no piloto, nos contornos e nas ligações.
Uma API por nível precisaria de estado próprio e limites de consultas. A viabilidade desse contrato
para `geometry.rs` requer revisão separada. A revisão 2 permanece negada. Nenhum símbolo privado
foi chamado por outra via, nenhum caminho substituto foi ligado e não houve nova execução dessas entradas.

## Revisão independente do alcance das provas

Em 01/01, o revisor Codex `gpt-6.3-astra` com raciocínio `ultra` examinou as conclusões
em leitura conceitual. Os pontos abaixo delimitam o que já foi medido. Não houve nova
execução dos 33 casos, alteração de guarda ou pedido repetido de aprovação.

- Nos nove pares, ambos recusam e há testemunhas geométricas nas amostras. A causa da recusa
  do Rust continua diferente. O editor para antes do teste de vizinhança. Para o JS,
  [F5-PARES](F5-PARES.md) já mediu o valor retornado por `segmentClearance` e o comparador
  estrito antes de gerar o percurso, inclusive a igualdade de `boundary`.
- Para B22 é necessário definir se a margem de 1,0015 mm também se aplica às linhas finais,
  à circunferência ideal e ao intervalo de Z medido. Os três resultados abaixo da margem
  nessa comparação não estabelecem violação física nem autorizam liberar as linhas.
- Nas oito reaberturas, os pontos das 14.504 consultas vieram da referência. A seleção
  independente dos pontos, os contatos entre eles e os certificados de faixa ainda não
  estão comprovados. Continuam pendentes as quatro cônicas e as duas hélices.

Os pareceres anteriores do Claude estão em [F5-PARES](F5-PARES.md) e [F5-CONSULTAS](F5-CONSULTAS.md).
Na nova tentativa, o Claude Code 2.1.358 indicou `--effort max` na ajuda local. A disponibilidade
desse nível na sessão não foi confirmada. O controle de janelas falhou ao iniciar com erro 3,
inclusive após a abertura de uma sessão isolada. O terminal anterior pediu confiança na pasta
pessoal inteira. A permissão foi recusada e nenhuma consulta nova foi enviada. Falta identificar
a pasta vazia previamente autorizada para a consulta conceitual. Nenhuma permissão foi concedida.

**Atualização do teste de acesso.** A pasta isolada indicada depois foi confirmada como diretório
vazio. O terminal abriu ali sem pedir confiança, com ferramentas desativadas, modo de planejamento,
Opus 5.6 e esforço máximo. O próprio Claude informou `Login expired` e `Not logged in`.
A consulta conceitual depende do login pessoal do titular. Nenhum arquivo, código ou pergunta
foi transmitido. O processo de diagnóstico foi encerrado sem alterar a janela do titular.

## P31 · Uma consulta de segmento a mais por camada

**Revisão `e3aa17c358a1708fb562994193619cf67161f9fc`**, após `0e5e32cd85e3174cfe3d257ce2bee5ff497c6761`.
O [comparador](../../../../tests/parity/f5-arc-evidence.mjs) identifica a parcela que variou
nas duas entradas helicoidais de [F5-CONSULTAS](F5-CONSULTAS.md). A hipótese inicial era
uma diferença de verificação do acesso ao contorno. A observação dos chamadores apontou
a conferência do ajuste de arcos de `adaptive-3d.js`, linhas 467 a 470. O teste reproduzível
confere os operandos em ordem, sem depender de nomes de funções da pilha.

Com a mesma origem ou margem de cada caso, `generate()` reproduziu os hashes XYZ da prova
anterior. A referência contém quatro linhas por operação, com 193, 426, 161 e 426 pontos.
As linhas de 426 pontos têm oito arcos cada. Para cada arco retornado, `mach3ArcSamples`
recompõe as cordas em XY. No próprio nível, os quatro operandos de cada corda aparecem
em sequência contínua, na ordem original e em posição única no registro de consultas.
Os intervalos de arcos sucessivos não se sobrepõem.

| Edição | Z das camadas em mm | Consultas por nível | Das quais nos oito arcos | Quociente no último arco | Cordas finais |
|---|---|---:|---:|---:|---:|
| Zero personalizado | −1,5005 e −2,6715 | 1.413 | 94 | 10,02922900348222 | 11 |
| Margens do bruto | −1,5 e −2,798 | 1.412 | 93 | 9,982188637155467 | 10 |

Os primeiros sete arcos têm 16, 14, 6, 14, 10, 9 e 14 cordas, respectivamente. O último
vai dos índices 325 a 331 do contorno e começa na consulta de índice 1.402, contando do zero.
A referência divide a varredura angular pelo passo determinado pelo raio e a flecha de
0,001 mm e arredonda a quantidade para cima. A diferença de uma corda por camada explica
o saldo de duas chamadas. Restam 1.319 consultas por nível fora desses oito arcos. A mesma
contagem não demonstra que seus operandos ou suas causas sejam idênticos.

A [sonda Rust](../../../../native/project/examples/arc_evidence.rs) recebe só dois componentes
radiais relativos e a varredura angular. Reutiliza `indexed_hypot` e porta o cálculo da
quantidade de cordas da referência para esses arcos planos. Em Windows e WASM no Node, por alvo,
coincidiram os raios binários e as contagens inteiras dos 32 arcos e de 96 controles adicionais.
Para cada arco, esses três controles usam dez vezes o passo angular e os dois vizinhos binários
imediatos. Quatro entradas de controle inválidas retornam nulo na sonda. A prova não compara
cada valor intermediário de `acos` nem reconstrói os arcos em Rust. Não contém aprovação
de contorno, piloto ou ligação. As duas operações permanecem recusadas no editor.

Usar as opções de [F5-EDITOR](F5-EDITOR.md#reprodução) no código indicado, sem sobrescrever
artefatos preservados. Para repetir a prova com os binários existentes basta a última linha.

```powershell
cargo build @project --example arc_evidence
cargo build @project --target wasm32-unknown-unknown --example arc_evidence_web
$ex='native/ui/target/wasm32-unknown-unknown/debug/examples'
& $bind "$ex/arc_evidence_web.wasm" --target web --out-dir artifacts/131/arc-evidence-01
node tests/parity/f5-arc-evidence.mjs
```

| Evidência | SHA-256 |
|---|---|
| Entradas, respostas e resumos dos quatro níveis | `443f3f1224dbb25b130a68acee385df69ab3d196f127e472732f6a620d2af98e` |
| native/ui/target/debug/examples/arc_evidence.exe | `6d2fe7a42ae174fc108ac66dde870ea5ca394d1e896a2c15c0da499eefbb8901` |
| artifacts/131/arc-evidence-01/arc_evidence_web.js | `c643e063189316488dcc59478fa822ee44ea6b797308c617551ac9e68031aaa3` |
| artifacts/131/arc-evidence-01/arc_evidence_web_bg.wasm | `281d962a6e1a4bb78f946c1da982fdd42ab2857ae5c21ebd3554dec257f3af39` |

## Parecer do Claude Máx

Em 01/01/2027, após o login pessoal, o aplicativo Claude no Windows mostrou **Opus 5.6 Máx**
na sessão existente da pasta isolada. O terminal continuava sem autenticação. Uma única
pergunta em modo de conversa resumiu os 19 pares, os 12 desbastes e as duas hélices,
incluindo a medição do oitavo arco. Não foram enviados arquivos ou código. Não foram
concedidas permissões. A resposta chegou no aplicativo e a pasta continuou vazia.

**Conclusão revista pelo Codex.** O parecer separa a contagem extra no JS da falha de
paridade entre linguagens. O oitavo arco explica a primeira. Nenhum dos 33 casos tem prova
nova de equivalência no editor. As sugestões são hipóteses para teste.

- **P24.** O controle distante `separate` e o controle `above` já constam em
  [F5-PREPARACAO](F5-PREPARACAO-DADOS.json). A mera presença de dois círculos externos
  não explica as recusas. A comparação ideal dos dois lados foi verificada abaixo.
  Alinhar um vértice à posição de menor distância seria outro ensaio sintético.
  Uma falha de folga nesse ensaio, sozinha, não determina o resultado do JS. Em
  `y-axis` o predicado de segmentos sequer foi chamado.
- **P31, desbaste.** Foram sugeridos uma célula com contatos analíticos independentes,
  duas superfícies com as mesmas amostras e uma crista estreita entre elas, um contato
  que muda após arredondamento e três regiões de contato da cônica esférica (esfera,
  tangência e cone). É preciso observar consultas escolhidas pelo Rust, certificados de
  faixa e nova conferência após arredondar. A revisão 1 continua pendente. Repetir
  segmentos do JS não permite medir essas decisões.
- **P31, hélices.** Uma saliência restrita ao piso e edições isoladas e combinadas de
  zero e margens distinguiriam os efeitos de nível e de translação. A sonda existente
  já mede o salto de 34 para 38 primitivas junto ao piso na referência. Faltam projeção
  e registros autônomos no editor Rust para comparar origem, extremos e nível das
  1.319 consultas restantes por camada. A revisão 2 segue pendente.

### Dois círculos ideais completos

A sugestão do Claude foi testada na revisão `6fc732a5a79540c657d818a57d6aab9a9d390530`.
O [verificador](../../../../tests/parity/f5-evidence-coverage.mjs) confere a identidade do
[arquivo de entradas](../../../../tests/parity/f5/profile-extra.mjs) e as separações medidas
no registro original. Para a comparação teórica usa as distâncias nominais anteriores à
construção e à normalização dos centros. Subtrai os raios de 5,004 e 4 mm da distância
entre centros, com inteiros em unidades de 0,0001 mm. A hipótese considera duas
circunferências completas, independentemente do trecho efetivamente percorrido.

| Aceites JS | Centros nominais (mm) | Duas circunferências ideais (mm) | Segmentos finais contra a vizinha ideal (mm) |
|---|---:|---:|---:|
| `boundary` | 10,0055 | 1,0015 | 1,0015 |
| `diagonal-above` | 10,005 | 1,001 | 1,0014947069507834 |
| `oblique-above` | 10,0045 | 1,0005 | 1,0014771782290781 |
| `y-axis` | 10,0045 | 1,0005 | 1,001489141830593 |
| Seis variantes a 17° com a mesma separação | 10,0054 | 1,0014 | 1,00237717715284 |

Em nove dos dez aceites a folga nominal é inferior a 1,0015 mm. Com segmentos finais
e uma vizinha ideal são três. A diferença de seis casos vem de uma única separação
nominal repetida. Em `boundary` a igualdade decimal é nominal. A separação calculada
dos centros normalizados é 10,005499999999998 mm. A prova binária do predicado continua
em [F5-PARES](F5-PARES.md). As três comparações respondem a perguntas geométricas
diferentes. Nenhuma demonstra colisão física nem autoriza mudar uma recusa. B22 e
a revisão 5 seguem pendentes.

## Cobertura das observações preservadas

Em 01/01/2027, o [verificador de cobertura](../../../../tests/parity/f5-evidence-coverage.mjs)
da revisão `95c6ed0fb09653fcbf66d9aa4fceaf4350e35ff3`, ampliado na revisão acima, cruzou os quatro arquivos de
[pares](F5-PARES-DADOS.json), [testemunhas](F5-TESTEMUNHAS-DADOS.json),
[consultas](F5-CONSULTAS-DADOS.json) e [varreduras](F5-VARREDURAS-DADOS.json).
Reprodução com Node 24.21.0 na raiz, sem compilar nem executar o planejador.

```powershell
node tests/parity/f5-evidence-coverage.mjs
```

**P24.** Os dois ensaios usam a mesma ordem dos círculos e a mesma amostragem do
primeiro passe. A testemunha pode ser o início, o fim ou o meio de uma corda.
Um vértice pertence às duas cordas adjacentes. Em sete das nove recusas o índice
observado coloca a testemunha na primeira corda reprovada pelo JS. Em `width` e
`allowance`, a testemunha é o vértice 5 do contorno 0 e a primeira falha é na corda
3, entre os vértices 3 e 4. Nesses dois casos e em `offset`, o mínimo da varredura
completa também ocorre em outra corda. Uma testemunha de invasão isolada não
reproduz a ordem dos testes do editor.

Nos três aceites com distância final inferior a 1,0015 mm em relação ao círculo ideal,
houve 316 consultas efetivas por caso em `diagonal-above` e `oblique-above`, e zero em
`y-axis`. Neste último o teste das caixas já dispensa o predicado. As 316 medições
independentes nesse par servem para contraste e não foram chamadas pela operação.

**P31.** A inversão do sinal de `originAxis` no mesmo eixo e ferramenta preservou todos
os campos comparados, exceto o identificador do caso. As doze reaberturas têm seis
hashes de histórico e quatro hashes de coordenadas. Nos oito casos cobertos pelo leitor,
as 14.504 consultas por alvo representam quatro lotes distintos de segmentos, cada um
repetido duas vezes. Tomando uma cópia por lote, são 7.252 consultas. Pode haver mais
repetições dentro dos lotes. O resultado não reduz o número de casos obrigatórios
nem comprova cobertura de uma superfície ou igualdade em outras geometrias.

## Reprodução

Usar Node 24.21.0, Cargo 1.101.0 e wasm-bindgen 0.2.131, no ambiente de [F5-EDITOR](F5-EDITOR.md#reprodução).
Sem dependência nova. O WASM foi executado em Node. Não houve nova prova de interface, tablet ou hardware.
Amostras de origem verificadas por hash. Os relatórios foram gravados uma vez com `--record`.
Os comandos sem essa opção confrontam o resultado com o arquivo preservado.

```powershell
foreach ($name in 'pair','sweep') {
    $example = $name + '_evidence'
    $web = $example + '_web'
    cargo build @project --example $example
    cargo build @project --target wasm32-unknown-unknown --example $web
    $module = "native/ui/target/wasm32-unknown-unknown/debug/examples/$web.wasm"
    & $bind $module --target web --out-dir "artifacts/131/$name-evidence-01"
}
node tests/parity/f5-pair-evidence.mjs
node tests/parity/f5-sweep-evidence.mjs
```

Continuam as revisões independentes 3 e 4 do entalhe em V e da interrupção web protegida.
`PlungeChoices` permanece local. [B20](BACKLOG.md) e os requisitos ainda não qualificados continuam
bloqueados. Nada foi publicado. A F5 fica aberta.
