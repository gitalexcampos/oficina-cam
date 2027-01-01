# F5 · P24 · Diagnóstico após a recusa

Em 01/01/2027, Alex pediu implementar os lotes permitidos do parecer independente.
Entrada limpa `258d036498b22f15b95d52eba8c74137b83282fe`, referência
`fe9df17bdc9875d3366f924650b79fb10d4da0c5`. Os [dois pareceres e quatro registros](p24-258d0364/README.md)
foram arquivados em `2fd918d14aa142bfb6cc12a7f319a12249c2c682`.
Código do lote 1 em `aabb2c4316a3ebfa745b8d658ec7d0114276df65`.

**No editor experimental**, das 33 divergências, nove diagnósticos P24
e duas hélices P31 foram comprovados. Restam dez aceites P24 e doze desbastes P31.
A contagem de 22 vale para a matriz original. Permanecem as outras integrações
da F5, B20 e a validação da fase. Nenhuma saída habilitada.

## Decisão do lote 1

O [pedido](p24-258d0364/P24-LOTE-1-PEDIDO-DE-REVISAO.md) chegou sem parecer
assinado. A revisão automática permitiu a ação concreta de adicionar o módulo
privado `neighbor_diagnosis.rs` e escolher o texto dentro de um retorno obrigatório
de erro de `planar/circle.rs`. A decisão se limita a essa edição. Não houve
aprovação técnica do certificado do lote 2 nem alteração da negativa anterior
sobre a exposição de `segment_gap` e a substituição da guarda.

A leitura dos consumidores identificou propagação da falha pelo worker e
`Editor::finish`, sem nova tentativa determinada pelo texto. O programa descarta
a prévia e o editor traduz a mensagem pelo catálogo comum. A interface retira
o aviso complementar dos três casos de inclusão. A mensagem principal explica
a falha sem duplicação. O teste de visibilidade usa o retângulo desse texto.

**Limite funcional.** A condição que recusa a vizinhança é a mesma. Os únicos
acréscimos em `circle.rs` são a declaração do módulo privado e o diagnóstico na
saída de erro. O comparador recompõe e confronta o arquivo com a revisão anterior.
O módulo trata pares de perfis circulares externos, a compensação da passagem
recusada e o raio da fresa. Reconstrói os anéis antes da inversão, na ordem de
seleção. Depois da dispensa por caixas do JS, procura a primeira ponta interna
ou a primeira distância estritamente inferior ao raio mais 0,0015 mm. O resultado
só escolhe a mensagem. Outros pares no mesmo domínio também podem receber a
explicação após uma recusa. Nenhum ID de teste determina o resultado.

As coordenadas binárias são admitidas quando representáveis exatamente na grade
de 2⁻⁷² mm e com magnitude escalada inferior a 2¹⁰⁰. A aritmética inteira de 448 bits
verifica estouro. O orçamento debita três vezes o produto das contagens de pontos
por direção examinada, com teto acumulado de 1.500.000. Entrada fora do domínio,
três ou mais perfis, falha aritmética, trabalho excessivo ou ausência de testemunha
conservam `unsupported planar context`. O cancelamento prevalece sobre a mensagem.
O diagnóstico descreve a regra de polígonos da referência. Não atesta colisão
física, folga nominal ou segurança de movimento.

## Resultados por entrada

| Prova | Resultado |
|---|---|
| Anéis Rust contra [primeira falha JS](F5-PARES-DADOS.json) | Em Windows, 9/9 origens, vizinhas, cordas e causas coincidentes. Três inclusões e seis distâncias. Os dez aceites não ganharam uma falha indevida. |
| Cálculo direto e adaptador do editor | 22 pedidos × 2 em Windows, WASM em Node e Edge. Nove erros iguais ao JS, dez recusas genéricas, controles `separate`, `interior` e `above` iguais à referência. |
| Painel egui nativo e no Edge | 100 cenários por alvo. Nove recusas em dez idiomas, interrupção, cálculo, edição de avanço, recálculo e reabertura. Dez controles ainda bloqueados. No Edge, 90 interrupções, 90 edições, 270 leituras visíveis, 280 recusas e nenhum resultado. |
| Cancelamento no Edge | As consultas adicionais ao sinal coincidiram com as contagens de cordas de cada primeira falha mais a consulta final. Interrupção na última corda nos nove casos, inclusive após as 234 anteriores de `nested`. |
| Estado | Em Windows, prévia válida de um só perfil descartada, resposta tardia rejeitada, operação salva preservada após recálculos recusados, gravação recusada e inelegibilidade. O adaptador WASM também descarta resposta tardia. |
| Diferencial de 6.000 pares e 25 fronteiras | 1.189 sucessos idênticos byte a byte antes e depois em cada alvo, 4.298 recusas explicadas e 538 genéricas, zero novo aceite. Das 25 fronteiras, 10 explicadas, 3 genéricas e 12 sucessos preservados. |
| Inconclusivos | Três perfis e orçamento excessivo mantiveram o erro genérico em Windows e Edge. Não representabilidade e estouro forçados em unidade Rust no Windows. |
| Regressão | 4 testes Rust do lote, 11 internos adicionais e 26 de integração. 53 cenários do painel por alvo, incluindo as hélices e B20. No Edge, 42 resultados integrais, 39 recusas e duas interrupções. |
| Entrada vertical | Testes nativos de escolha e avanço axial, e 30 casos de controles no Edge com 204 trajetórias e 16.702 pontos. Os controles também conferiram 17 famílias. |

O primeiro ensaio sintético com diâmetro de 1 mm recebeu no binário anterior o
erro de passo lateral acima de 80%. O gerador do ensaio passou a usar o menor
entre 1 mm e o raio. As mesmas entradas foram enviadas aos dois binários.
As sementes são 5, 11, 23 e 47, com 1.500 pares por série. Nenhuma mudança nos
pedidos congelados, valores de aprovação, arquitetura do worker, cálculo vertical,
`cam-core`, legado ou JSON de evidência. Os verificadores históricos
`f5-geometry-inputs.mjs` e `f5-variants-check.mjs` continuam vinculados às
revisões e aos binários que registraram a recusa anterior. O novo comparador
conserva essa observação como linha de base e testa o candidato separadamente.

## Reprodução e artefatos

Ambiente da [prova de hélices](F5-HELICES-EDITOR.md#reprodução), sem bibliotecas
ou licenças adicionais. Edge 159.0.4402.78. Os testes usam o trabalhador WASM
e o painel via rotas locais em memória. Em Windows, egui com eventos simulados.
Não foi testado dispositivo físico, instalação, produção, simulação ou máquina.
O compilador manteve os avisos de `std::f64::INFINITY` no núcleo preexistente.

Em `artifacts/131/p24-diagnostic-01` foram preservados os binários anteriores
antes de compilar. Para recompilar, usar uma pasta de trabalho sem esses artefatos
novos, com o `machining.exe` de entrada conferido abaixo. Copiar esse executável
para `machining.before.exe` na pasta nova. Manter as evidências de
`profile-inclusion-01`, `profile-inclusion-02` e `floor-editor-01`. Com os binários
já preservados, começar nos testes. Só foi removido um comentário obsoleto do
painel após a compilação. A pasta preserva os artefatos efetivamente testados.

```powershell
$destination='artifacts/131/p24-diagnostic-01'
cargo build @project --example machining
Copy-Item -LiteralPath 'native/ui/target/debug/examples/machining.exe' -Destination "$destination/machining.exe"
cargo build @project --example machining_web --target wasm32-unknown-unknown
& $bind "$ex/machining_web.wasm" --target web --out-dir $destination --no-typescript
cargo build @ui --example operation_web --target wasm32-unknown-unknown
& $bind "$ex/operation_web.wasm" --target web --out-dir $destination --no-typescript
```

```powershell
cargo test @project --lib -- machining:: --test-threads=1
cargo test @project --test floor_editor --test editor --test machining --test client -- --test-threads=1
cargo test @ui --test operation_editor -- centers::profile_refusal_notes centers::review_blocked --test-threads=1
node tests/parity/f5-profile-note-check.mjs
node tests/parity/f5-floor-edge.mjs --profile-note
node tests/parity/f5-floor-edge.mjs --profile-regression
node tests/parity/f5-diagnostic-pairs.mjs
node tests/parity/f5-diagnostic-cancel.mjs
$env:OFICINA_REGION_FIELDS=Join-Path $PWD $destination
$env:OFICINA_F5_PANEL=$env:OFICINA_REGION_FIELDS
node tests/parity/f5/controls.mjs
```

| Conteúdo | SHA-256 |
|---|---|
| machining.before.exe | `8a23fadad05f9987316d2352b646b165258be938dc873ca407833dd54c02dd8e` |
| machining.exe | `55e4f0ebcea3ba545e1562fc7b0090e153539f5f443c336be3ced50f0d25aa89` |
| machining_web_bg.wasm | `5182507491dae92d0a280c163a7ead4101fa6e5669bad085752750dc290b2ac4` |
| operation_web_bg.wasm | `eb8ad11fc171d3f63a50fe1484b3bb4b7c52e67fb6b3455cb5bfb512960c2585` |
| Respostas dos 22 pedidos | `c5b91f0bf557f0e29b3838745cdd90fc2000ba363c5915f590ef1ede72e145b6` |
| Cenários do diagnóstico | `90d3c56684cf3dd6020628e6be1f9c83825bcab53794e80c640afe2e884f22bd` |
| Cenários de regressão | `2385e9daca74d01234420c6262e03beac0ca283a9b3a346e52d9fe8043c8a6b9` |
| Pares sintéticos e fronteiras, entradas e respostas Windows | `dea9f493009f60511bb8984aab4bc1c2025c46fea0423a95f76764b61ee2d54f` |

## Lote 2 · sem autorização funcional

Os dez pedidos continuam recusados. O [parecer](p24-258d0364/P24-CORREDOR-NOMINAL.md)
mediu percursos do JS em bancada. A revisão do lote 1 não autoriza calcular
candidatos Rust para esses pedidos. A manutenção CAM precisa decidir em B22
sobre o limite nominal de 1,5 µm após arredondamento, o piso próprio proposto de
2,293 µm e a igualdade exata, especialmente em `y-axis`. A equivalência de
material precisa de um critério de produto verificável. A sobra máxima em
vértices não comprova a equivalência de cada perfil, fundo e guia.

Preservar todas as verificações anteriores e a exigência de segurança no movimento
completo antes e depois do arredondamento. A [revisão 5](F5-REVISAO.md#cinco-decisões-de-revisão-pendentes)
específica do lote 2 continua necessária. A proposta de corredor não foi implementada,
e a exportação continua bloqueada. Os 12 desbastes P31 seguem pausados.
