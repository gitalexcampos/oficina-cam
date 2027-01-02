# F5 · Modo e escolhas de lado em várias arestas STEP

P25 parcial, código `6704cac10de2fd4fcb802e5ea254f01ad48639ab`. [Registros Windows e Edge/WASM](F5-ZERO-LADOS-DADOS.json).
Complementa [arestas e cadeias](F5-ARESTAS.md). Não habilita percurso
de chanfro STEP, exportação ou simulação da sequência.

## Comportamento

O painel usa os controles do aplicativo de referência para registrar o
modo, o lado das linhas abertas e a escolha manual por aresta. A escolha
segue o identificador orientado da curva. A seleção do item no menu não
altera o modelo. O painel permite escolher esquerda e direita, retirar
uma atribuição individual ou repor todas. A inversão direta continua
limitada à aresta avulsa. Mudar o modo conserva os vínculos explícitos,
retira a confirmação anterior e invalida a indicação de liberação prévia.

Em modo automático, o lado geral das linhas fica oculto. Uma aresta sem
lado explícito precisa da avaliação geométrica. Enquanto não houver essa
prova, o painel indica a necessidade de conferir as arestas. O aviso usa
a tradução já existente do aplicativo. É uma diferença do porte em relação
aos casos em que o JS consegue indicar o lado. Nenhum lado deduzido por JS
entra no painel Rust. A pergunta sobre ligar a projeção geral continua
na [revisão de região](F5-REVISAO.md).

O cenário JS usa `fillChamfer`, `initChamferUI`, `readChamfer`,
`updateChamferUI` e `createChamferEditor` com os elementos mínimos em memória.
O painel recebe a geometria, os parâmetros do rascunho restaurado e os
eventos. O roteiro de ponteiro parte de uma cadeia de quatro arestas da
placa ou de oito arestas retas e curvas do bolso. A referência é `fe9df17`.

## Resultados por alvo

- Dez roteiros nos dez idiomas, 185 cliques, 105 conferências das listas,
  do lado e da confirmação do bruto. Foram 265 verificações de
  campos incluindo as 105. O teste compara também o acesso aos controles,
  a ocultação do lado geral, a presença do aviso e a ausência de prévia.
  Sem solicitação de cálculo ou gravação nesta bateria de P25.
- O teste nativo adicional rejeitou outra sessão, ID de aresta fora da
  seleção, opção inválida, revisão anterior e mudança do lado geral
  durante o modo automático. A reposição parcial conserva os outros IDs.
- A referência geométrica `chamferResolvedSelections` fornece **12 lados
  ainda não determinados pelo Rust** nas duas peças. Os testes guardam
  o resultado JS à parte. A comparação dos parâmetros não qualifica o
  contorno, a orientação após unir arestas ou a determinação do lado livre.
  O DXF, onde o controle automático fica desativado, não mudou.

| Peça | Esquerda no JS | Direita no JS |
|---|---|---|
| Placa | step-47, step-102 | step-70, step-94 |
| Bolso | step-172, step-110, step-163, step-155 | step-121, step-129, step-146, step-138 |

## Reprodução

Usar a [extração isolada e arquivos STEP](F5-ARESTAS.md#reprodução),
na revisão acima. Manter as seis fontes pendentes de P24 fora da extração.
Conferir espaço e memória e evitar compilação simultânea. Usar um único
processo de compilação. Não houve mudança de licença ou dependência.

```powershell
cargo test @ui --test operation_editor -- manual_sides_stay_with_the_marked_step_ids `
  explicit_sides_when_changing_step_mode chamfer_edges_and_chains_from_single_step_source `
  chamfer_edge_links_and_height_conflicts chamfer_side_is_bound_to_the_selected_edge_and_frame `
  step_zero_ g54_holes_change_the_whole_setup_without_moving_a_center `
  stock_edit_revokes_finishing_clearance_in_the_other_rows --test-threads=1
node tests/parity/f5/panels.mjs step-zero step-sides
node tests/parity/f5/panels.mjs step-holes setup-centers setup-clearance step-edges step-edge-links
node tests/parity/f5/panels.mjs step-matching
node --test --test-reporter=tap --test-name-pattern="^(one exact top entrance|mesh fitting needs)" tests/auto/geometry/origin-holes.test.mjs
node tests/parity/f5-zero-lados-check.mjs
node tests/parity/f5-arestas-check.mjs
node tests/parity/f5-xyz-check.mjs
```

Exigir código zero. Registros em `artifacts/131/setup-9e2fa0a5`.
O primeiro grupo nativo de nove testes
está em `native33.out`. O aviso de revisão foi verificado na repetição
dirigida dos dois testes de P25 em `native34.out`. O painel web usou `panel17` e
o mesmo módulo de cálculo de `panel14`, com os hashes conferidos.
Os dois alvos executaram os controles do componente de edição.

## Regressões no Edge

No Edge 159.0.4402.78 com canvas de 1180 × 820, o painel passou
pelos cinco grupos de regressão abaixo. `edge-20.log` preserva os
resultados em separado dos 34 roteiros em `edge-19.log`.

| Grupo | Roteiros | Respostas | Recusas |
| --- | ---: | ---: | ---: |
| step-holes | 10 | 0 | 5 |
| setup-centers | 10 | 50 | 10 |
| setup-clearance | 10 | 40 | 0 |
| step-edges | 21 | 0 | 20 |
| step-edge-links | 10 | 0 | 10 |

Os 61 roteiros conservaram os hashes de referência. A prova adicional de
resposta indevida de chanfro retornou `INVALID_PATH` e manteve a prévia vazia.
O verificador lê os dados versionados. Com `--local`, ele confere também
os arquivos originais de teste, módulos e registros de execução.
Persistência pelo cliente completo, tablet físico e homologação continuam
pendentes. Preservar o bloqueio do chanfro STEP e os [22 adiados](BACKLOG.md#f5-22).

## Conferência adicional na versão final do painel

Após o aviso de revisão do lado, foram repetidos no Windows os dois
grupos de arestas, o teste do vínculo à sessão e o grupo de
furos STEP. O quinto teste do executável confere a seleção por diâmetro.
Os cinco passaram em `native35.out`. Usar o mesmo `operation_editor` de
`native34.log` com o filtro abaixo. O SHA-256 do binário conferido antes da
execução foi `e4b4e1c6bcf0c53ce2990e0b4a9b818fe1a326f6aa794eb315eac117b29a9889`.

```powershell
& $exe --exact centers::chamfer_edges_and_chains_from_single_step_source `
  centers::chamfer_edge_links_and_height_conflicts centers::chamfer_side_is_bound_to_the_selected_edge_and_frame `
  centers::xyz_step_holes centers::xyz_step_matching --test-threads=1
```

Em `step-matching`, dez cenários por alvo compararam quatro centros de
mesmo diâmetro em peça original ou girada 90°. Em dois faltava prova
de profundidade e o painel recusou aplicar a altura. O registro do Edge
em `edge-21.log` contém 38 cliques, 78 verificações de campo e duas
recusas. Nenhum cálculo ou gravação. O grupo é uma regressão de seleção,
sem prova de reabertura do zero após rotação.

### SHA-256 dos registros nativos

```text
ACD281F675740AAFD635D49273FAA3E9D02EAEA6B9831DA912AB3065778BD424  native33.log
6F94164240F903F0D4F5B1AD0674B9E05779144B7DE2999D2357BB6346E84585  native33.out
6EBDAD6C2289A62252801EE39B754E4607F49158D052E5A8EE3CF1BFA53C6C89  native34.log
FC4F31FD572FEF5EB9FF343C795FE912245B2C10048F005A7F6295D0A8BD4695  native34.out
```
