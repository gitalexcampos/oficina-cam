# F5 · Painel XYZ e faceamento do bloco inteiro

02/01/2027 BRT. Base JS `fe9df17bdc9875d3366f924650b79fb10d4da0c5`.
[Plano](FASES.md) · [dados e hashes](F5-XYZ-DADOS.json) · [programa e furos](F5-PROGRAMA-T.md)
· [22 casos adiados](BACKLOG.md#f5-22).

## Faceamento

Em `448d9ecd9a270e739587ce2f6262fa79f332eba8`, o painel egui do editor de operação
aceita direção X/Y, zigue-zague, sentido único com retração, margens externas X e Y,
extensão, altura de segurança, múltiplas passagens, quantidade de passagens extras
e descida máxima por camada. A lista de campos muda entre passagem no topo e
passagens extras. O resumo mostra o plano final em G54, a remoção axial prevista
e o ajuste para cima quando aplicável. Usa `validate_stock_mill` e `resolve_face_passes`.
A mudança invalida a prévia. O resumo não atesta o alcance, o contato ou a ausência
de colisão. O trabalho de cálculo continua separado e com as mesmas recusas.

O teste de `stock-face` cobre bloco retangular, margens assimétricas, mudança
de padrão e direção, fresa plana, de facear com pastilhas, toroidal e cônica de
topo plano. Inclui a digitação de uma margem incompleta antes de trocar de modo.
A margem do bruto permanece intacta. Há um caso com descida digitada de 0,4379 mm,
descida efetiva de 0,437 mm, topo nominal de 2,5002 mm e base do modelo a −8 mm.
O JS aceitou 23 e 24 passagens extras. Com 25, recusou por ultrapassar a base.
O Rust reproduziu os três resultados. As outras recusas verificam contagem
fracionária, máximo de passagens, extensão, margens, descida, passo e altura segura.

Em `18da7532d71802dbbfbfbfb004d4777e5c9ba8bb`, os controles de limite superior e inferior
seguem `updateLimitsPreview` e `resolveMachiningLimits`. Os dois campos usam
referência no topo do bloco, topo ou base do modelo e Z personalizado em G54.
A base do bloco reservada a desenhos e a penetração de contorno no sacrifício
ficam fora do seletor. O painel reutiliza o cálculo de limites e origem de
`native/project/src/machining/setup.rs` e não duplica a malha no resumo.

O teste `face-limits` alterna origem e sentido entre peças. Por idioma,
cinco cálculos completos e três recusas. São o topo do bloco acima do limite
superior, o limite inferior abaixo da base do modelo apesar da margem de fundo
e o Z seguro insuficiente. Cada recusa exige nova edição e novo cálculo.
O painel também compara a leitura dos limites em G54, inclusive com Z personalizado.

Origens de P17, P21, P22 e FRT-16 em `tests/auto/2d/face.test.mjs`,
`src/index.html`, `src/app/app.js` e `src/cam/engine.js`. Sucessores em
`tests/parity/f5/stock-face-panel.mjs`, `tests/parity/f5/face-limits-panel.mjs`,
`native/ui/tests/operation_editor/centers.rs` e `tests/parity/f5/panels.mjs`.
A comparação confere os pontos em ordem, origem, limites, dimensões, níveis,
remoção nominal e metadados de faceamento de cada resposta.

## Evidências por alvo

Windows com eventos egui e Edge 159.0.4402.78 com o componente egui compilado
em WASM e o trabalhador separado. Cada linha usa os dez idiomas. As linhas
contam execuções de cálculo dentro dos cenários. Incluem recálculos deliberados.

| Grupo | Cenários | Resultados | Pontos | Recusas |
|---|---:|---:|---:|---:|
| setup-centers | 10 | 50 | 24.240 | 10 |
| setup-post | 20 | 39 | 234 | 29 |
| setup-clearance | 10 | 40 | 224 | 0 |
| stock-face | 10 | 52 | 7.600 | 10 |
| face-limits | 10 | 50 | 3.440 | 30 |
| Total | 60 | 231 | 35.738 | 79 |

As 79 recusas incluem seis pedidos rejeitados na abertura. O total é idêntico
por alvo e não conta as regressões repetidas, as provas anteriores de ferramentas
ou qualquer caso adiado. As três primeiras linhas têm [detalhamento próprio](F5-PROGRAMA-T.md).
Os cinco grupos são a soma de provas por revisão. Não houve bateria integral no HEAD final.

- Windows em `windows-15.log` e `windows-16.log`, faceamento e nove regressões
  de origem, ferramentas e centros. `windows-17.log` revalida as duas baterias
  de faceamento com origem e revisão de alturas STEP.
- Edge em `edge-11.log`, 147 cliques e 92 edições em faceamento. Mais 70
  respostas de origem e duas interrupções do trabalhador na consulta 80.
  Tanto Cancelar quanto editar o passo descartaram a prévia. Nova tentativa válida.
- Edge em `edge-12.log`, 150 cliques e 60 edições de limites. Mais as repetições
  dos 52 cálculos de faceamento e das duas interrupções. Em dez revisões de
  alturas STEP, cinco recusas previstas e nenhum cálculo solicitado.

## Conferência e reprodução

`node tests/parity/f5-xyz-check.mjs` confere os registros com os roteiros e os
resultados esperados do JS por revisão. Com `--local`, confere os hashes de cada
log e dos arquivos gerados nos diretórios `panel8` a `panel11` da prova em
`artifacts/131/setup-9e2fa0a5`. O verificador não substitui rodar os dois painéis.

Para nova execução do faceamento usar a [preparação da árvore limpa](F5-PROGRAMA-T.md#reprodução)
e os comandos de geração dos módulos, com diretório novo. Incluir o auxiliar de
`tests/helpers/open39-cases.mjs`, as amostras de `tests/fixtures/closed-profile-hole*.step`
e `tests/fixtures/p01.step`. Usar a dependência local existente `occt-import-js`.
Não incluir as seis fontes pendentes de P24. Verificar espaço, cota e destino de
ambos os manifestos antes da compilação. Não há dependência ou licença nova.

```powershell
cargo test @ui --test operation_editor -- stock_face_passes_and_recovery stock_face_limits_and_refusals `
  review_origins xyz_step_holes xyz_centers tools:: --test-threads=1
node tests/parity/f5/panels.mjs stock-face face-limits origins interrupt step-holes
node tests/parity/f5-scope.mjs
```

Exigir saída zero de cada comando. O escopo é o editor de operação com entradas
resolvidas. Falta ligar o fluxo geral do cliente a projetos, seleção e persistência.
A comparação de percurso e níveis não comprova o estoque remanescente de uma
sequência, a cinemática, G-code ou a máquina física. Faceamento de regiões,
montagens e indexado exige prova específica. F5 continua em andamento.
