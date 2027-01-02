# F5 · P30 · Seleções de furos ao modificar a montagem

Código `f38deedba00794d0125a08ae7436416808d61920`, [dados](F5-MONTAGEM-COPIAS-DADOS.json).
A [bateria](../../../../tests/parity/f5/assembly-copies-panel.mjs) reproduz
a lista de peças de `fe9df17` no painel compartilhado em 1180 × 820.
Usa `assemblyCAD`, `assemblyCamModel` e `updateAssemblyParameters` do JS
original para formar as expectativas. O painel recebe a montagem inicial
e os cliques. A comparação inclui instâncias e ordem, origem parametrizada,
transformações, faces, triângulos, revisão e resultados de cada operação.

## Prova por alvo

Dez cenários, um por idioma, com furação, mandrilamento, rosca, macho
e assento de parafuso. Nove usam centros STEP por cópia e um usa centros
manuais na malha. Duas operações salvas com identificadores 17 e 42,
cada qual sobre uma cópia, e o rascunho nas duas em ordem inversa.
Os resultados iniciais são marcadores distintos de cache.

* Mudar a seleção na árvore preservou centros e resultados.
* Remover e duplicar reproduziu os mesmos identificador, nome, posição
  e orientação em cinco cenários. A operação órfã ficou sem alvo.
* Três rotações em Z, cinco duplicações antes da remoção e novas seleções
  cobriram também o outro sentido de remoção. Os IDs sobreviventes
  conservaram a ordem. Cada uma das 23 alterações geométricas exigiu
  revisão nas três entradas, sem recuperar centros ou resultados.

Foram 68 cliques, 78 comparações de estado, 78 leituras de seleção e 78
verificações de cálculo indisponível. Nos grupos de regressão, dez
cenários da lista e dez dos centros. As respostas de montagem representam
estados do painel. Não houve trajetória, simulação, NC ou autorização
para usinagem. Faltam a confirmação do zero por instância, a persistência
no cliente, a validação de cálculo e as demais operações.

## Reprodução

Usar a [extração do painel](F5-ZERO-PONTOS.md#reprodução) nessa revisão
com os arquivos locais P24 isolados. Os módulos de `panel20` são os mesmos
da prova anterior. Para os testes nativos, usar `@ui` com o manifesto
da cópia, destino já conferido, `--features client --offline --locked -j 1`.
Em `artifacts/131/setup-9e2fa0a5`, guardar `native40` e `edge-25.log`.

```powershell
cargo test @ui --test operation_editor -- placement::assembly_copies placement::assembly_targets placement::assembly_centers --test-threads=1
node tests/parity/f5/panels.mjs assembly-copies assembly-targets assembly-centers
node tests/parity/f5-montagem-copias-check.mjs
```

Passaram três testes no Windows e três grupos no Edge. O verificador com
`--local` também confere os registros e os hashes dos módulos usados.
Sem dependências novas ou alteração do legado, das margens ou das proteções.
