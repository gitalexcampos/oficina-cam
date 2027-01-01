# P24 · Relatórios independentes sobre 258d0364

Em 01/01/2027, Alex entregou o [pedido do lote 1](P24-LOTE-1-PEDIDO-DE-REVISAO.md)
e o [parecer sobre o corredor nominal](P24-CORREDOR-NOMINAL.md) do Claude Code.
Cópias integrais recebidas antes da revisão local. Repositório limpo em
`258d036498b22f15b95d52eba8c74137b83282fe`. Referência `fe9df17b`.
O campo de decisão do pedido chegou em branco. Os pareceres não constituem
aprovação, habilitação de saída nem evidência de integração no editor.

## Procedência

[ORIGEM.sha256](ORIGEM.sha256) identifica os dois documentos, os quatro registros
de execução arquivados ao lado e os fontes de bancada externos consultados para
identificar a versão. Os caminhos são relativos à bancada de origem. Protótipos,
executáveis e dados pessoais não são incorporados ao cliente.

Os registros [5](dc5.txt), [11](dc11.txt), [23](dc23.txt) e [47](dc47.txt) informam
1.546 comparações cada. Cada série contém 1.500 pares adicionais, 25 provas perto
do limite e 21 perfis externos comuns. O rótulo literal “22 casos externos” nos
logs inclui uma contagem incorreta. O roteiro `diag-cross.mjs` exclui `interior`.
Manter os 22 pedidos, incluindo esse controle, nas provas do editor. Não somar
novamente os casos comuns. O WASM original rodou em Node, com anéis vindos do JS.

## Encaminhamento para revisão

1. **Lote 1, somente diagnóstico.** Ação concreta sob revisão automática no ramo
   que já devolve erro de `native/project/src/machining/planar/circle.rs`, com
   módulo privado `neighbor_diagnosis.rs`. Conservar o predicado e o retorno
   incondicional de erro. Nenhuma mudança em `vertical.rs`, `segment_gap`, legado,
   cálculo de percursos aceitos, tolerâncias, decisões do operador ou exportação.
   Em caso inconclusivo, manter o erro anterior. Limitar trabalho e memória e preservar
   cancelamento. A leitura dos consumidores no checkpoint encontrou propagação de
   erro como falha de cálculo, sem segunda tentativa pelo texto. Conferir por teste
   a prévia, a gravação, a inelegibilidade e a resposta tardia. Conservar o histórico
   de comparação e comprovar a mensagem principal nos dez idiomas.
2. **Lote 2, sem implementação.** O protótipo parte de trajetórias JS. A direção
   de produto protege o nominal durante todo o movimento, antes e depois do
   arredondamento. O piso próprio proposto, a igualdade exata, a forma de comparar
   material e o tratamento de ligações dependem de decisão técnica. Não deduzir
   uma tolerância de produto da sobra máxima em vértices. Manter B22 e a revisão 5.
   Os números experimentais não representam saídas qualificadas do Rust.

Consultar o [registro da F5](../EXECUCAO.md) para a decisão de cada lote.
