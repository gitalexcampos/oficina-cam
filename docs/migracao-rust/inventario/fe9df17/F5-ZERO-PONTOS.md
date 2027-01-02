# F5 · P17 · Zero em vértices e arestas de STEP

Código `decdef09c44ab55ee37b2a7021cb408733cacd6b`, [provas Windows e Edge](F5-ZERO-PONTOS-DADOS.json)
e [oráculo](../../../../tests/parity/f5/step-mark-panel.mjs) de `fe9df17`.
Complemento do [giro em Z](F5-ZERO-GIRO.md) para reabertura de furação XYZ
em uma peça. O editor não oferece um seletor novo.

## Comportamento

O leitor em `native/project/src/machining/assembly/targets/step/origin.rs`
identifica a referência do setup nas arestas que pertencem aos limites de
faces. Confere o tipo, a chave, a posição e os dados de apoio segundo
`stepOriginsForModel`, `originPoints` e `reviewOrigin`. Mantém a
verificação do sólido, dos vértices, da origem e da orientação atuais.
A seleção usa a entidade analítica. As amostras de um arco só determinam
se o centro externo atende ao critério de enquadramento do JS.

| Referência salva | Condição conferida |
| --- | --- |
| Vértice | Incide em aresta aberta de uma face e coincide em XYZ. |
| Meio de segmento | As duas extremidades conservam a ordem e as seis coordenadas. |
| Centro de círculo | A curva fecha no mesmo vértice e mantém centro e raio. |
| Centro de arco | A curva tem extremos distintos, orientação e apoio confirmados. |
| Meio de arco | O ponto é determinado pelo sentido e pela metade da amplitude angular. |

As costuras de uma face e os pontos arbitrários de fechamento da curva
não identificam um vértice físico. Em `closed-profile-hole.step`, a face
percorre a linha `#257` nos dois sentidos. O painel recusou a linha e
o vértice `#99` usados como se fossem referências independentes.
A seleção do centro não altera o cálculo de perfis nem a geometria de corte.

## Evidências por alvo

Dez reaberturas válidas e dez recusadas em dez idiomas, entre a placa com
furo e a peça de bolso arredondado. Cada tipo foi conferido na posição
original e após giro em Z. Foram 20 respostas completas, 40 pontos,
50 cliques e 80 campos em 1180 × 820. As negativas incluíram as duas
costuras acima, troca de tipo, raio, XY, chave, inversão de extremos,
instância indevida, STEP ausente e translação da fonte. A referência
inválida exige revisão na abertura e na tentativa de cálculo.

No Windows, uma resposta tardia vinculada ao centro do círculo foi recusada
em outra sessão que tinha o mesmo XY no furo. No Edge, duas respostas
indevidamente alteradas produziram `INVALID_PATH` sem prévia ou gravação.
Os outros 79 roteiros de origem permaneceram iguais nos dois alvos.
Os seis controles negativos anteriores do Edge continuaram a bloquear
a resposta. Não contar as regressões novamente.

## Reprodução

Usar a [extração de giro STEP](F5-ZERO-GIRO.md#reprodução) na nova revisão
e o novo painel em `panel20`. Um único processo de compilação com destino
conferido e sem as alterações locais de P24. O módulo de cálculo permanece
o de `panel14`. Mantidas as licenças e as dependências.

```powershell
cargo test @ui --test operation_editor -- step_origin_mark_ turned_step_origin_ mesh_origin_ step_zero_ `
  xyz_step_matching xyz_step_holes g54_holes_change_the_whole_setup_without_moving_a_center --test-threads=1
node tests/parity/f5/panels.mjs step-mark step-turn step-zero step-mesh
node tests/parity/f5-zero-pontos-check.mjs
```

Exigir código zero. Em `artifacts/131/setup-9e2fa0a5`, `native39` registra
11 testes nativos e `operation20` a compilação do painel. `edge-24.log`
contém as quatro baterias no Edge 159.0.4402.78. A opção `--local` confere
também os arquivos de execução.

Faltam a escolha direta do zero no cliente, montagens, referências
de desenhos, demais operações e persistência integrada. Sem simulação,
exportação, publicação ou uso físico. Preservadas as revisões pendentes,
B20, B22 e as 22 divergências adiadas.
