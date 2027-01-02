# F5 · Prévia de desbaste e limites dos pares de círculos

**01/01/2027, hora local. F5 aberta.** Das 33 diferenças, duas hélices e nove
diagnósticos foram comprovados no editor. Continuam pendentes dez pares de
círculos P24 e doze desbastes P31. A correção de estado abaixo não autoriza
um novo percurso. Preservar B20, [B22](BACKLOG.md), os testes, as recusas,
a revisão humana e a barreira de saída.

| Revisão | Alcance |
|---|---|
| `fe9df17bdc9875d3366f924650b79fb10d4da0c5` | JS de referência, árvore `src` conferida |
| `74df0df9b6fc292e679026d62be67bc29d5a4947` | Base do editor, extraída pelo SHA para excluir o trabalho inacabado |
| `6f1917bfe773ed618b4b6b0a8f0e61fe6eecde72` | Controles históricos, falha de reabertura e ensaios da referência |
| `0500d8a7e38c81dad1c1629a00966309f6a3be1f` | Invalidação em `program/edit.rs` e prova de estado |
| `8e72c9b22aecbf7fb28d636b82794a102ec15c23` | Desempate de posição, guia e inclinação isolada |

## Condição do checkout e dos pareceres

Os seis arquivos em `native/project/src/machining/planar` conferem, byte a byte,
com o manifesto `p24-v4.sha256` e a cópia `guarda-v4`. Preservar as três
alterações em `circle.rs`, `neighbor_diagnosis.rs` e `tabs.rs` e os arquivos
não rastreados `neighbor_proof.rs`, `neighbor_trim.rs` e `neighbor_proof_tests.rs`.
**Uma compilação a partir da pasta atual incluiria código vetado.** Usar os
SHAs acima para reproduzir o teste. Não houve alteração desses arquivos, do
núcleo CAM nem do JS. Sem nova execução de código recebido da bancada.

Os pareceres locais `parecer-p24-4.md` e `parecer-p31-2.md` concluem com veto.
O primeiro se refere à versão de seis arquivos. Há uma revisão posterior,
apenas na bancada, que inclui `neighbor_request.rs`. O último `ex.log` informa
compilação de desenvolvimento. Não demonstra aprovação ou passagem da bateria.
O log de P31 relata igualdade em teste paralelo dos doze. O teste de prévia
dessa bancada só verifica o predicado isolado. Esses logs não contam como
execução independente, autorização para integrar ou validação do editor.

A autorização para corrigir com segurança foi mantida. A revisão estática
independente da restauração se limitou ao estado do editor. Não houve parecer
favorável da manutenção CAM para os cálculos das [revisões 1](p24-p31-c64a2453/REVISAO-1.md)
e [5](p24-p31-c64a2453/REVISAO-5.md) nem canal habilitado para solicitar
aprovação externa. Não repetir as edições negadas, delegar a liberação
a uma bancada ou adotar os limites novos atribuídos ao mantenedor apenas
por textos da bancada. Registrar responsável, data, versão, arquivos e alcance
da decisão técnica antes de qualquer integração funcional dos percursos.

## P31 · Correção independente da reabertura

[Controle de estado](../../../../native/project/src/program/edit.rs) ·
[Testes](../../../../native/project/tests/rough_restore.rs) ·
[Entrada pública](../../../../tests/parity/f5-preview-observe.rs) ·
[Comparação por alvo](../../../../tests/parity/f5-preview-state.mjs)

A API `Editor` recebeu a operação 6 e a ferramenta 3 dos doze pedidos.
Com `change()`, fixamos a grade e mantivemos `pathControl=continuous`.
Calculamos, salvamos em memória, reabrimos e tentamos salvar antes de
recalcular. Só `meshMode` mudou na reabertura. Não há demonstração de um
seletor de grade nesse painel. A sequência não grava projeto ou programa NC.

| Observação | Base Windows | Estado corrigido Windows | Estado corrigido Edge/WASM |
|---|---:|---:|---:|
| Prévia fixa conservada sob parâmetros adaptativos | 12 | 0 | 0 |
| Gravação da prévia anterior na edição adaptativa | 12 | 0 | 0 |
| Recálculo adaptativo recusado | 12 | 12 | 12 |
| Resposta tardia descartada | 12 | 12 | 12 |

Na base, os 5.594 pontos fixos coincidiram com o JS fixo. Em 504 ocorrências,
o Z de programa reconvertido ao modelo fica abaixo da base da **proposta
adaptativa**. O mínimo foi −3,8983 mm para uma base de −3,896 mm.
A diferença de 2,3 µm mostra por que as grades não são intercambiáveis.
Não demonstra defeito no uso da grade fixa com seus próprios parâmetros.

A restauração agora descarta a prévia de `rough` quando `effective()` muda
os parâmetros. A linha salva continua disponível com os seus parâmetros até
a confirmação. Durante a edição, `Editor::result` consulta a prévia e
`Editor::commit` recusa com `CALCULATION_REQUIRED` se ela faltar.
A API inferior de programa ainda pode salvar metadados modificados sem
resultado. O teste falhou antes da correção com `Some(17)` em vez de
`None`. Passaram os quatro testes após a correção, inclusive descarte,
mudança de controle de movimento, metadados, cancelamento, resposta tardia,
nova resposta e preservação com parâmetros idênticos. A prévia não concede
elegibilidade de saída. Não recupera resultados já associados a parâmetros
incorretos e não atesta a resposta do trabalhador.

## P31 · Provas independentes antes da revisão 1

[Oráculo de ensaio](../../../../tests/parity/f5-preview-audit.mjs) ·
[Empates e rotação](../../../../tests/parity/f5-rounding-witnesses.mjs)

- Os 12 pedidos, 888 faixas e 7.026 pontos foram reconferidos contra o JS
  e a captura preservada. A posição transversal, os dois extremos, o sentido
  e o piso de cada camada vieram do pedido. A remoção de cada uma das
  888 faixas junto das duas alturas correspondentes ainda satisfaz a
  reconstrução do filtro estrutural `complete` da bancada. Em `x+flat`,
  remover a última deixa 87 faixas e 394 pontos. O filtro também deixa
  passar 96 alterações individuais de ponto, alturas, origem, limite,
  continuação, arco e faixa. A comparação externa com a referência distinguiu
  os 984 casos. A remoção isolada de uma altura foi detectada pelo filtro.
  Nenhuma das mutações foi enviada ao editor.
- O teste de nível comparou `generate()` e a expressão inteira da bancada.
  Com camada 1,00399999999 e origem 0,13 mm, o JS dá −1.133 µm e o predicado
  admite −1.134. Com camada 0,99999999999 e origem zero, o JS dá −1.000 µm e
  a expressão pede −999. Os quatro vizinhos binários imediatos coincidiram.
  Preservar a ordem das operações de `surface-resolution.js` ao reproduzir
  a decisão de grade, mantendo as provas exatas da geometria.
- Na largura de 0,001 mm, origem transversal 0,0005 mm, repetir a posição
  de programa 0 em vez de 1 µm preserva o sentido e passa no teste de
  proximidade isolado. Nos 12 casos do arquivo, entre 3.552 verificações de
  coordenadas XY dos dois extremos, ocorreram 96 empates. Em 48 observações,
  inverter o sinal antes de arredondar mudaria o resultado. Confirmados os
  quatro eixos com a origem 0,0625 mm e seus dois vizinhos binários. Em X− e
  Y−, no empate, o par esperado é +62 e −63 µm, em vez de +63 e −62.
  Comparar no referencial correto. Os 48 são controles da ordem das
  operações, sem evidência de que o planejador Rust gere esses erros.

Reaproveitáveis para análise da bancada de P31 são a separação entre proposta
e prova, a envoltória dos rápidos, a retração final, os limites de normal e
do cone e a verificação de sentido. Permanecem os requisitos de vincular a
resposta do trabalhador à prova e ao pedido, fechar o domínio, conferir faixa
e nível exatos e isolar os negativos. O negativo do fundo precisa omitir
`limitHeights`, e o de faixa ausente deve atingir essa guarda. A primeira
comparação de alturas Rust a submeter à manutenção é a de `x+flat` com
88 duplas e parada na primeira divergência. Não executada.

## P24 · Falha herdada da triagem e ensaios de rampa

[Controles de editor](../../../../tests/parity/f5-inherited-controls.mjs) ·
[Prova aritmética](../../../../tests/parity/f5-rounding-witnesses.mjs)

Com centros (20,0006, 20) e (30,0062, 20), raios 4 e fresa Ø2 mm, a distância
de 10,0056 mm supera a triagem anterior. O ponto em X 25,0046 passa para
25,005 mm na grade, a Y 20 e Z −3. A folga à vizinha cai de 1,6 para 1,2 µm.
A mesma ocorrência foi verificada com uma guia por círculo. Deslocar ambos os
centros em −0,0004 mm mantém a distância e dá 1,8 µm na posição de controle.
As três entradas coincidiram com o JS pelo adaptador do editor Windows e
pelo painel egui no Edge, com clique em Calcular. O Edge também manteve as
doze recusas de P31 sem prévia ou Salvar. Usados os artefatos aprovados de
`p24-diagnostic-01` com hashes conferidos. Não se clicou em Salvar no painel.

No exemplo com guia de largura 1 mm, altura 0,8 mm, a reta AB atravessa
a faixa de suporte da guia esquerda de B entre X 23,9862 e 26,0062 mm.
Para uma volta separando os centros, o cruzamento de AB com as duas margens
brutas só pode ocorrer em X de 25,0036 a 25,0047 mm, dentro da faixa.
Um ajuste exclusivamente XY a Z −3 não preserva o teto −2,2 nessa volta.
Exigir prova da elevação e da saída ou manter a recusa. Esses três controles
adicionais não integram a contagem dos 33.

Nos dez pares pendentes, o JS original de `steep` tem 19 trechos de rampa
acima da inclinação pedida após a quantização. Dois excedem a descida em
mais de 1,1 µm, com máximo de 1,301 µm e 34,258° para 34°. Em `tabs` há
quatro descidas de saída de guia, uma chegando a 81,245°. Avaliar em separado.
O ensaio de 0,2° em `profile-continuous.test.mjs` não determina uma tolerância
universal.

O parecer sobre a versão de seis arquivos aponta a perda da reserva com
`reach=""` e uma descida de 2 µm em 1 µm de avanço, 63,435° para 40°.
A versão posterior isolada lê a medida vazia pelo corte útil, soma as visitas
dos dois perfis, introduz soma compensada, verifica uma volta e retira a
tolerância crescente na linha de saída. São mudanças de fonte sem aprovação.
O predicado `gentle` isolado reprova o exemplo de 40°, mas permite 1 µm de
descida em 1 µm de avanço para 5°. O exemplo sintético passa de Z −1,00048
para −1,00052 mm em X de 0 a 0,001 mm, uma rampa bruta de 2,291° e quantizada
de 45°. Não demonstramos geração espontânea. Não adotar o acréscimo de 1°
ou 1 µm. A prova radial por projeção e o teste dos setores merecem conferência
separada. A suíte de bancada ainda substitui arcos por listas vazias.

No lote 2B, `oblique-above` fica abaixo de 10,0045 mm nos valores binários
originais. A diferença é inferior a 10⁻¹⁵ mm. A comparação exata dos quadrados
não permite afirmar que caibam ambas as margens integrais. Não assumir a
cessão de 1 pm presente na bancada. Separar essa decisão de representação
da revisão da inclinação e das guias. Começar por `multiple` de 2A somente
após a autorização de escopo da revisão 5. Conservar as nove recusas explicadas.

## Reprodução e preservação

Windows, Node 24.21.0, Cargo e rustc 1.101.0, wasm-bindgen 0.2.131,
Edge 159.0.4402.78. Nenhuma dependência nova. Em `artifacts/131/f5-recheck-74df0df9`,
48 arquivos recebidos foram preservados como texto. O manifesto tem nomes
relativos à pasta `evidence`. Os arquivos de sessão e os executáveis da bancada
não foram incluídos. Conferir as assinaturas antes de reaproveitar os artefatos.

| Arquivo local | SHA-256 |
|---|---|
| `evidence.sha256` | `e1e3b827a5ead349446d11c71af1aed9cfaea418d3a5ebc310f95e81e46db5a0` |
| `evidence/parecer-p24-4.md.txt` | `4183f3334e582a39711feffba104ee017fbf0baaf38820943a0fdc3b2a3027a8` |
| `evidence/parecer-p31-2.md.txt` | `327cd4408ec8602a02b9ddb2229a62ed47b68b86dccc1a10802352cdd7b9e627` |
| `controls-edge-01.jsonl` | `e9d2bf0c86003005bf262ac78ff34da96dcd9bd8b744cee901b3136b9294676d` |
| `p31-observations.jsonl` | `91e760648ab9b1b83022e60868c0dff61c5748df31e7c184e73c511180e993df` |
| `state-check.jsonl` | `e1851b4d614d67b0ac37ecfd16e4314c1994ad7815a032d6f072dba2c23dfa6a` |
| `rounding.jsonl` | `d19718c84116cfe7b1841742fcc01045ca94c400cc253618bc7784a289e4fc51` |
| Sonda anterior Windows | `6f481b786a43e8c9a120d1e576b796b656a0292ba51f9ff8a867e6787bc75b54` |
| Sonda corrigida Windows | `2388bf61fcb5d03b06f01ec618d6057edb786a11e6e503ed4313f8a5a58bb1f2` |
| Sonda corrigida WASM | `2029f41e1dca6213b7ca264dedd65003155d457ee3f180e9d32f5fb6fc58cbe8` |

Na raiz, com a [captura de referência](p24-p31-c64a2453/P31-TESTEMUNHAS-9c409485.md),
os artefatos locais acima e o [ambiente do editor](F5-HELICES-EDITOR.md#reprodução).

```powershell
$env:NODE_PATH=Join-Path $PWD 'artifacts/test-tools/node_modules'
$env:CAM_BROWSER='C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe'
node tests/parity/f5-inherited-controls.mjs --edge
node tests/parity/f5-preview-audit.mjs --windows
node tests/parity/f5-preview-state.mjs --edge
node tests/parity/f5-rounding-witnesses.mjs
```

Para reconstruir em ambiente sem esses destinos, com `CARGO_HOME`,
`RUSTUP_HOME`, `Path` e `$bind` do ambiente citado, usar uma pasta nova.
A primeira tentativa de arquivar apenas os pacotes Rust omitiu `native/build.rs`
e os catálogos do JS. As fontes abaixo incluem as dependências. Não editar
o manifesto nem compilar o checkout com os arquivos de P24 pendentes.

```powershell
$base='artifacts/131/f5-recheck-74df0df9'
if(Test-Path $base){throw 'Preservar a pasta existente'}
New-Item -ItemType Directory -Path $base
Get-PSDrive C
foreach($name in 'baseline','state'){
 $rev=if($name -eq 'baseline'){'6f1917bf'}else{'0500d8a7'}
 $dest="$base/$name"
 $out=if($name -eq 'baseline'){"$base/target"}else{"$base/state-target"}
 git archive --format=zip --output="$dest.zip" $rev -- cam-core native/Cargo.toml native/build.rs native/src `
  native/examples native/project src package.json tests/parity/f5-preview-observe.rs
 Expand-Archive -LiteralPath "$dest.zip" -DestinationPath $dest
 $projectRoot="$dest/native/project"
 $probe="$dest/tests/parity/f5-preview-observe.rs"
 Copy-Item $probe "$projectRoot/examples/f5-preview-observe.rs"
 $opts=@('--manifest-path',"$projectRoot/Cargo.toml",'--target-dir',$out,'--features','timing,oficina-parity/region-playback',
  '--config','profile.dev.debug=0','--config','profile.dev.incremental=false','--offline','--locked','-j','1')
 cargo build @opts --example f5-preview-observe
 if($name -eq 'state'){
  cargo test @opts --test rough_restore
  Copy-Item $probe "$projectRoot/examples/f5_preview_web.rs"
  Add-Content "$projectRoot/Cargo.toml" -Value @('','[[example]]','name = "f5_preview_web"','crate-type = ["cdylib"]')
  cargo build @opts --example f5_preview_web --target wasm32-unknown-unknown
  & $bind "$out/wasm32-unknown-unknown/debug/examples/f5_preview_web.wasm" --target web --out-dir "$base/state-web-2" --no-typescript
 }
}
```

Os executáveis preservados foram construídos com a base `74df0df9`, acrescentando
só os arquivos de teste e, na segunda pasta, a correção de estado. O conteúdo
Git de `edit.rs` nas duas cópias corrigidas coincide após normalizar os fins de
linha. O compilador manteve os avisos existentes de `std::f64::INFINITY`.
Passaram `node --check`, `rustfmt --check` nos arquivos novos ou alterados
e `git diff --check` no incremento. Os comandos de reconstrução acima consolidam
os passos, sem nova reconstrução do zero só para documentação.

Também passaram os 11 testes originais de `program` junto com os quatro
de restauração em Windows na pasta `state`. Para repetir, copiar para a
mesma posição relativa dessa pasta as três entradas locais sob
`artifacts/131` usadas por `native/project/tests/program.rs` (o exemplo de
`project-oracle/sample`, `ref-classic/demo.ofcam` e `f1-selection/unchecked.ofcam`).
Usar `cargo test @opts --test program --test rough_restore -- --test-threads=1`
com as opções de `state`, sem variável `OFICINA_PROGRAM_CASES`. O teste
`differential::relay` exercitou só o caso interno de leitura.
Registro `program-regression-01.log`, SHA-256
`5d3cc069b13795d4adbebc49de26c02472bb1bd2e669c05e6383dfd873ba60a0`.

A prova nova do editor é pela API de Windows e WASM em Edge. O painel com
cliques é o da versão anterior aprovada, em português. Não houve teste da
janela gráfica Windows, dos dez idiomas, de produção ou de dispositivo
físico neste incremento. Sem avanço de fase, execução física, alteração
do legado, publicação ou liberação de NC.
