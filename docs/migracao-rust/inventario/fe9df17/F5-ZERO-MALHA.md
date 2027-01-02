# F5 · P17 · Reabertura com zero em um furo de malha

Em `ca8cc0f8286fa13c3689ffeb0c798c35e7305bce`, a operação salva de furação
XYZ em peça única voltou a reconhecer o furo de uma malha sem fonte STEP.
[Dados por alvo](F5-ZERO-MALHA-DADOS.json) e
[verificador](../../../../tests/parity/f5-zero-malha-check.mjs).
Referência `fe9df17bdc9875d3366f924650b79fb10d4da0c5`.

## Efeito no editor

O [caso de malha](F5-ZERO-STEP.md) de `6704cac1` tinha resposta do JS
e recusa do Rust. O pedido `step-zero-mesh-pt` é idêntico ao anterior.
O painel agora exige a mesma resposta completa do JS ao calcular, salvar
na sessão, editar e recalcular. A referência histórica foi mantida em
`step-zero-6704cac1.mjs` e conferida pelo ID de conteúdo do Git.
Os outros 23 roteiros permaneceram iguais.

A rotina em `native/project/src/machining/editor/step/zero/mesh.rs` e nos
módulos `index` e `rim` porta `meshHoles` de `src/geometry/origin-holes.js`
e a verificação de origem de `verifiedMeshBores` de
`src/cam/2d/future-drill-caps.js`. Um STEP declarado segue a verificação
de CAD, inclusive quando faltar a fonte ou o corpo estiver inválido.
A montagem e o desenho continuam fora deste caminho.

1. Identificar componentes no plano Z zero por vértices coincidentes.
   Conservar a ordem de visita e unir apenas chaves iguais, incluindo
   os dois sinais do zero. Ajustar o círculo em torno do centroide.
2. Conferir todos os triângulos próximos. Exigir material externo às
   cordas, convexidade, volta completa, pelo menos 16 setores, pares em
   sentidos opostos e dois triângulos verticais em cada trecho da parede.
3. Classificar a base de cada painel e exigir a mesma profundidade e tipo.
   Rejeitar intrusões mesmo sem vértices dentro do aro. No fundo cego,
   conferir pareamento das arestas, orientação, preenchimento e área.
4. Exigir uma única abertura compatível em centro, Z e raio com a referência
   salva, a até 0,000001 mm conforme `reviewOrigin`. Manter XY salvo em todas
   as linhas do setup, inclusive nas desmarcadas. A tolerância radial de
   0,00001 mm da análise da malha não autoriza unir vértices ou mudar folgas.

Mantidos 100 mil nós, 10 mil faces por candidato, 25 milhões de visitas,
250 mil associações de face e 25 milhões de testes de aresta e face.
Esgotar o orçamento descarta até uma correspondência anterior.
Sem autorização de corte por outra operação, criação de tampas ou mudança
de geometria nominal. Mantidas a recusa de resposta tardia e a verificação
de XY e parâmetros na entrega do resultado.

## Provas do componente

Windows com egui e Edge 159.0.4402.78 com WASM, dez idiomas, 1180 × 820.
As contagens abaixo são por alvo. As repetições não somam casos.

| Grupo | Roteiros | Cálculos comparados | Pontos | Revisões exigidas |
| --- | ---: | ---: | ---: | ---: |
| step-zero | 24 | 22 | 44 | 13 |
| step-mesh | 35 | 28 | 56 | 21 |

O segundo grupo inclui conversão STL, rotação de 27°, furo passante e
cego, ordem de triângulos, troca de raio e limites adjacentes de precisão
em X, Y, Z e raio. As negativas incluem costura aberta, parede retirada
ou duplicada, interior ocupado, aleta transversal, elipse, malha inclinada,
orientação invertida, fundo incompleto ou elevado, 15 setores, referência
anterior ao giro e STEP declarado sem dados. Duas aberturas conferem a
seleção única e o descarte geral ao exceder o limite no segundo candidato.
A prova de identidade da malha não qualifica o sólido inteiro para usinagem.

No Windows também se conferiram troca de parede, entrega tardia, edição
de XY, G54 e escolha de furos STEP. No Edge, quatro alterações de 0,001 mm
em posição ou parâmetro da resposta real do worker produziram `INVALID_PATH`
sem saída nem opção de salvar. Não houve simulação, exportação ou uso físico.

## Reprodução

Usar a [árvore isolada](F5-ARESTAS.md#reprodução) no commit indicado acima.
A cópia de compilação usa as versões do Git para P24 e exclui os três
arquivos locais avulsos. Conferir os destinos e o espaço antes de compilar,
com `-j 1`, Cargo e rustc 1.101.0 e wasm-bindgen 0.2.131.
A versão do painel fica em `panel18`. O módulo de cálculo de `panel14`
tem os mesmos hashes de `panel17`. Usar os dois caminhos de ambiente
`OFICINA_F5_PANEL` e `OFICINA_REGION_FIELDS` para a pasta do painel.
Não houve alteração em licenças ou dependências.

```powershell
cargo test @ui --test operation_editor -- mesh_origin_ step_zero_ xyz_step_holes `
  g54_holes_change_the_whole_setup_without_moving_a_center --test-threads=1
node tests/parity/f5/panels.mjs step-zero step-mesh
node tests/parity/f5-zero-lados-check.mjs
node tests/parity/f5-zero-malha-check.mjs
```

No diretório de evidências `artifacts/131/setup-9e2fa0a5`, `native36` contém
seis testes aprovados, com a bateria inicial de malha de 24 casos preservada
em `native36-step-mesh.mjs`. `native37.out` confirma os dois testes de malha
com a bateria de 35 no mesmo executável (SHA-256
`08dd4b84cfca3b0e84c7ac240daa58a02e9c45d2d4ced6b24d096f175b9495cb`).
`operation18` contém a compilação do painel e `edge-22.log` os dois grupos
completos. Menores espaços medidos em bytes nos dois processos monitorados
foram 8.725.745.664 e 8.762.077.184. Acrescentar `--local` aos verificadores
para conferir arquivos e hashes. Exigir código zero.

A prova abrange o componente de edição. Continuam abertas as demais
referências, o STEP transformado, a montagem, a seleção e a persistência no
cliente completo. F5 permanece aberta com as [outras pendências](F5-PENDENCIAS.md)
e os [22 adiados](BACKLOG.md#f5-22).
