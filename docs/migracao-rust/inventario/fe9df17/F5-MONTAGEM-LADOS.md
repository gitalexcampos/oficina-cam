# F5 · P25 e P30 · Escolhas explícitas de lado em montagem

Código `9d2194bb452b6600573439fe8f3d3318c583386f`, [dados](F5-MONTAGEM-LADOS-DADOS.json)
e [roteiros do painel](../../../../tests/parity/f5/assembly-links-panel.mjs).
Usamos os estados STEP de `assembly-cad.mjs` com a placa e o bolso arredondado.
Somente o pedido inicial entra no painel egui. Os 36 estados esperados foram
recalculados pelo JS original de `fe9df17`, incluindo as linhas orientadas,
os perfis, os pontos dos arcos e as coordenadas de toda a montagem.

## Comparação em cada alvo

Foram 10 cenários, um por idioma em 1180 × 820, com seis cliques, 20 edições,
36 campos e 36 verificações de cálculo indisponível. Cada edição acompanha
uma operação salva e o rascunho. Os resultados iniciais são marcadores.

* Em cinco cenários, três deslocamentos sucessivos em XY conservaram os
  lados e a identidade e deslocaram a geometria. `chamferCADId` usa a
  chave da entidade, Z e raio. Corrigimos antes da comparação a suposição
  da bancada de que o identificador mudaria no deslocamento horizontal.
* Em dois, girar a primeira cópia, desfazer o giro e mover a segunda
  manteve apenas a escolha da segunda. Uma prova cobre perfil e a outra
  linha. A revisão continuou obrigatória na operação inteira.
* Em três, chave de outra cópia, lado sem referência válida ou mudança
  de Z de 0,0001 mm eliminaram os vínculos e exigiram revisão.

As 24 mudanças geométricas anularam o resultado e retiraram a confirmação
do bruto. O avanço salvo permaneceu 183. Nos dez cenários de regressão
de [cópias](F5-MONTAGEM-COPIAS.md), os 78 estados continuaram idênticos.
Faltam inferência de lado em 12 atribuições, projeção geral, persistência
e integração com cálculo. O percurso de chanfro STEP continua bloqueado.
Sem alterações de margem, aprovação, simulação, saída NC ou publicação.

## Reprodução

Usar a [extração de montagem](F5-MONTAGEM-COPIAS.md#reprodução) nesta
revisão e os mesmos módulos `panel20`. Em `artifacts/131/setup-9e2fa0a5`,
os registros são `native41` e `edge-26.log`. Mesmas dependências e licenças.

```powershell
cargo test @ui --test operation_editor -- placement::assembly_links placement::assembly_copies --test-threads=1
node tests/parity/f5/panels.mjs assembly-links assembly-copies
node tests/parity/f5-montagem-lados-check.mjs
```

Dois testes Windows e dois grupos Edge passaram. A opção `--local`
confere também hashes dos artefatos e registros.
