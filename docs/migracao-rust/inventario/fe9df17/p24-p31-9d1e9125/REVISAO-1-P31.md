# P31 · Solicitação à revisão 1 dos 12 desbastes

**Sem aprovação funcional.** Entrada `9d1e9125`. O [parecer recebido](P31-DESBASTES-ESPECIFICACAO.md)
relata 12 casos iguais ao JS, com 888 percursos e 7.026 pontos, em bancada de
Windows e WASM em Node. Os perfis de ferramenta vieram do JS. O resultado não
foi reproduzido pelo cliente. O relatório identifica 95 malhas com degrau
recusadas entre as 235 com percurso. Preservar as recusas e a limitação
de domínio. A demonstração não qualifica desbaste geral.

## Decisão solicitada

A revisão 1 precisa estabelecer se a produção dos intervalos de contato,
mesmo sem autoridade de aprovação, está dentro do escopo permitido. Vale a
[restrição de P31](../F5-ENTRADAS-GEOMETRICAS.md#doze-desbastes--p31--revisão-1).
O pedido recebido menciona `surface/rough_path.rs`, `rough_proof.rs` e
`raster.rs`. Não foi criado outro módulo, leitor ou interface para suprir o
acesso negado a `parallel.rs` e `parallel/grid.rs`. Nenhum arquivo de cálculo
foi editado. Não há permissão implícita para copiar o protótipo.

## Verificação independente em leitura

O termo linear de cada triângulo atinge seu máximo em um vértice. O termo
linear do segmento atinge seu máximo em uma extremidade. Se a função de
suporte limita todo o perfil nominal e a normal tem componente vertical
positiva, o plano fornecido pode atestar a separação vertical no domínio
modelado. O teste exato precisa incluir também os seguintes pontos.

- **Tangência.** Em `p31/proto/src/proof.rs:37–45` a normal não nula pode ter
  `nz = 0` e a igualdade passa. Para uma fresa plana com projeção do centro
  em `x = 0`, face em `x = R`, normal `(1, 0, 0)` e raio R, a soma é
  `−R + 0 + R + 0 × margem = 0` para qualquer altura. O teste no limite
  horizontal não estabelece por si só a margem em Z no contato. É necessário
  demonstrar o tratamento conservador desse limite, inclusive quando o
  arredondamento da normal zera a componente vertical. O exemplo não afirma
  ocorrência de contato em uma das doze peças.
- **Independência.** O protótipo importa `gen` na linha 2, recebe perfil, eixos
  e margem do pedido e chama `j.tool.offset` na linha 106. Conferir a validação
  independente das entradas, a geometria da cônica, os arredondamentos e a
  separação de dependências. Um plano proposto por busca numérica só tem
  valor se a verificação exata o confirmar com dados confiáveis.
- **Estrutura e limites.** As linhas 83–108 exigem limites demonstráveis de
  conversão, produto e soma na escala inteira, em especial para as coordenadas
  de grade e a bisseção. Provar que nenhuma faixa vazia ou unitária é
  aceita sem conferir um trecho. Limitar memória, trabalho e profundidade.
  Testar cancelamento na busca, por faixa e na subdivisão. O próprio autor
  registra ausência desses controles na bancada.
- **Cobertura.** A mesma face e a convexidade podem justificar a interpolação
  entre testemunhas no trecho considerado. O teste usa `g + tol` junto à
  face e `max(nível, base) + tol` junto à camada. Conferir com outra
  implementação exata. A prova por faixa não demonstra o material residual
  entre faixas, a haste, o suporte ou os rápidos através do bruto. As 876
  ligações verificadas na referência ficaram fora da comparação Rust.
  Exigir entradas, ligações e retrações do movimento efetivo.

Após decisão técnica favorável, os critérios da especificação incluem
o controle simétrico de cinco candidatos e quatro intervalos, a prova
por faixa antes e após arredondar nas três ferramentas, os 5.582 contatos,
1.130 intervalos de 222 faixas e 21.108 varreduras. Comparar os 12 pedidos
intactos no editor Windows e no Edge, testar as recusas por termo omitido,
camada adulterada, saída incompleta, resposta tardia e recálculo. Confirmar
que falhas jamais resultam em prévia gravável ou exportação. Preservar
`rough_refusal` e a grade fixa. Aguardar parecer independente competente com
escopo, data, SHA e condições antes de iniciar implementação.
