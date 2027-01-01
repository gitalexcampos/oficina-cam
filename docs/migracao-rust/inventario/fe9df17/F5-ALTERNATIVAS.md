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
