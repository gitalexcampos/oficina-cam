# F5 · Recepção do desbaste no Edge e folga no interior dos segmentos

**01/01/2027, branch local `experiment/131-rust-paridade`.** Das 33 diferenças,
duas hélices e nove diagnósticos têm prova no editor. Dos 22 percursos restantes,
nenhum foi integrado. As dez operações de P24 e as doze de P31 continuam pendentes.
Manter B20, B22, as revisões e o bloqueio de exportação.

| Referência | Uso |
|---|---|
| `fe9df17bdc9875d3366f924650b79fb10d4da0c5` | Árvore JS `src` conferida |
| `1be555f529bd819b131bb93ec13397c482b75256` | Base aprovada de reprodução, já descarta a prévia antiga ao reabrir |
| `86cfa82048434e1fc5d873485ecaf07e1d7642f4` | Proteção de recepção e testes |
| `5f9f2562ef76fbb1d3af0e97b067a4210e720e5e` | Ensaio independente das arestas de 2B |

As compilações usaram arquivos extraídos do Git em destino novo. Os seis
arquivos de P24 fora do commit continuam idênticos ao manifesto preservado.
**Não compilar o checkout com a versão vetada.** Nenhum binário ou script
recebido da bancada foi executado.

## Pareceres de escopo

Três agentes especializados do Codex fizeram análise independente, sem
escrita ou acesso ao computador. O responsável principal examinou o código
e executou os testes. Os pareceres desta rodada têm o alcance abaixo.

- **Precisão P31.** Favorável a recusar sucesso incompatível com o domínio
  do núcleo atual, antes da desserialização, pelo pedido efetivo imutável.
  Uma contagem de faixas não demonstra a validade dos pontos internos.
- **Verificação independente.** Favorável à mudança em
  [`OrdinaryJob::complete`](../../../../native/project/src/machining/editor.rs)
  para `rough` com `meshMode=adaptive`. Preservar cancelamento, erros originais,
  resultados legítimos e a revisão da resposta completa antes de qualquer
  expansão desse domínio. A normalização de reabertura em
  [`effective`](../../../../native/project/src/program.rs) atribui o modo
  explicitamente. No cálculo, a condição de recusa também é explícita.
- **Geometria P24.** Favorável ao diagnóstico por segmento inteiro. Confirmou
  a comparação por projeção e o isolamento do radical. Exigiu distinguir as
  representações, os casos de limite e as visitas repetidas.

Os agentes podem revisar propostas e fundamentar correções. As negativas
anteriores se referem a mudanças específicas. Não há decisão favorável da
manutenção CAM sobre os escopos reservados das [revisões 1](p24-p31-c64a2453/REVISAO-1.md)
e [5](p24-p31-c64a2453/REVISAO-5.md). Não se identificou canal habilitado para
essa decisão nesta sessão. A revisão humana prévia à liberação de usinagem
permanece separada. Sem nova tentativa das alterações negadas.

## P31 · Nova falha reproduzida e corrigida

[Teste Rust](../../../../tests/parity/f5-reply-observe.rs) ·
[Controle no Edge](../../../../tests/parity/f5-reply-state.mjs) ·
[Botão Calcular](../../../../tests/parity/f5-reply-panel.mjs)

Uma tarefa válida podia receber o conteúdo de outra tarefa. No ensaio,
o cálculo de grade fixa veio de `machining::compare` e passou primeiro no
pedido fixo. Em outra instância, entregamos a mesma resposta ao identificador
atual da edição adaptativa. Repetimos sem a última faixa. A resposta fixa
não possuía listas de alturas. Esta injeção controlada mede a reação da API
a dados trocados. Não houve demonstração de troca espontânea no trabalhador.

| API WASM no Edge 159.0.4402.78, gravação só em memória | Antes | Depois |
|---|---:|---:|
| Resposta fixa salva indevidamente como adaptativa | 12 | 0 |
| Resposta fixa sem a última faixa salva como adaptativa | 12 | 0 |
| Resposta legítima fixa de desbaste idêntica ao JS | 12 | 12 |
| Operação paralela fixa idêntica ao JS | 1 | 1 |
| Erro original do cálculo adaptativo preservado | 12 | 12 |
| Falha de comunicação preservada | 12 | 12 |
| Resposta cancelada descartada sem consumir a nova | 12 | 12 |

O [núcleo](../../../../native/project/src/machining/surface/raster.rs)
sempre retorna erro para o desbaste adaptativo desta versão. O editor usa
o pedido efetivo para recusar um sucesso contraditório com `INVALID_PATH`.
Erros, inclusive os diagnósticos de orçamento e intervalo, passam pelo
mesmo caminho anterior. Não se alterou o cálculo, o trabalho assíncrono,
a autorização de mergulho, a malha solicitada ou a interface.

No painel egui em Edge, foram 12 cliques em Calcular com o trabalhador
original e 12 com um trabalhador de ensaio em memória que devolve o cálculo
fixo do mesmo pedido. Obtivemos, respectivamente, `UNSUPPORTED_OPERATION`
e `INVALID_PATH`, sem saída de prévia e sem ação Salvar nos 24 casos.
Dez idiomas distribuídos por grupo, sem revisão visual de traduções.
A falha truncada foi exercitada na API. Nenhum clique em Salvar.
O teste nativo no Windows repetiu os 12 controles de reabertura pela API
com a [sonda existente](../../../../tests/parity/f5-preview-observe.rs).
Todos os percursos fixos coincidiram com o JS. Nenhuma prévia fixa sobreviveu
à reabertura ou pôde ser salva como adaptativa. Passaram os quatro testes
`rough_restore`. O código alterado só compila no alvo WASM.

**Limite.** Esta proteção fecha o sucesso incompatível para o domínio
recusado. Não valida uma resposta arbitrária nos modos suportados. Antes de
admitir sucesso adaptativo, vincular a prova completa ao pedido, com cobertura,
origem, orientação, faixas, camadas, pontos, níveis, alturas, transições e bruto.
Os 984 negativos do [ensaio anterior](F5-CONTROLES-74df0df9.md) continuam
sendo testes de um filtro isolado. Falta decisão sobre a primeira comparação
de 88 duplas de alturas de `x+flat`, com parada na primeira diferença.

## P24 · Por que conferir as arestas antes e depois da grade

[Ensaio](../../../../tests/parity/f5-chord-witnesses.mjs) somente no JS congelado.
As 32 linhas têm 158 arestas cada. Foram 5.056 visitas por representação.
Há duas sequências XY distintas por pedido e cinco no conjunto, pois a volta
do primeiro círculo se repete. Conferimos identidade de G54, nominal do DXF,
arcos vazios, fechamento XY, orientação e um giro em torno do centro próprio
e zero em torno do vizinho. A tabela conta ocorrências com repetições.

| Pedido | Arestas abaixo de 1,5 µm no bruto | Na grade decimal | Na simulação binária | Dessas, com duas pontas aprovadas na grade |
|---|---:|---:|---:|---:|
| `boundary` | 0 | 8 | 8 | 0 |
| `diagonal-above` | 16 | 0 | 0 | 0 |
| `oblique-above` | 8 | 4 | 4 | 4 |
| `y-axis` | 8 | 4 | 4 | 4 |

Em `boundary`, a decisão de limite depende da representação. A posição
decimal 25,004 mm diante do centro binário armazenado deixa um déficit de
aproximadamente 2,16 × 10⁻¹² µm. Convertendo o valor decimal para binário como
no simulador, a diferença fica em 3,50 × 10⁻¹² µm. Sem inferir dano físico ou
adotar tolerância. Em `diagonal-above`, conferir só a grade ocultaria as 16
ocorrências brutas. Em `oblique-above` e `y-axis`, as 16 violações brutas e
oito finais têm extremos aprovados. Em `y-axis`, linha 4, pontos 118 e 119
(índices iniciados em zero), a folga decimal mínima interna é **1,0 µm**.

O teste usa inteiros com 2⁶⁴ unidades por µm e distância quadrática ao ponto
mais próximo da aresta. Com projeção interior, compara-se o determinante
ao quadrado dividido pelo comprimento ao quadrado. Nas pontas usa-se o
menor quadrado das distâncias. Não se arredonda para decidir. A grade usa
`toFixed(3)`, examinando o decimal exato e o valor devolvido por `Number`.
Conferido o deslocamento máximo de 0,5 µm por eixo nos pontos testados.
As comparações próprias de 3 e 4 µm no bruto e as deduções de ±√0,5 µm
na grade são condicionais. Os tetos literais brutos continuam excedidos em
652, 680, 688 e 620 arestas, respectivamente, quando ao menos uma ponta
os excede. Não alterar os limites para acomodar a referência.

Controle sintético do especialista, em µm, com A na origem e B em X=10005,5 e Y=0,
P=(5002, −55) e Q=(5003, 90). As pontas e o cruzamento de PQ com AB passam
no intervalo próprio deduzido. O raio interno mínimo 725345/√21026 fica
abaixo de 5003−√0,5. Há controle vertical positivo e comparações no limite.
Nenhuma prova de guia, rampa, movimento de ligação ou segurança integral.
Não houve candidato novo. Para 2A, a comparação de `multiple` ainda exige
decisão técnica. Em 2B, `oblique-above` continua sem espaço para ambas as
margens brutas nos centros armazenados.

## Reprodução local

Pasta de evidências `artifacts/131/f5-recheck-74df0df9/reply-1be555f5`.
Usar o [ambiente de F5](F5-HELICES-EDITOR.md#reprodução) para Cargo, Rust,
`$bind`, `NODE_PATH` e `CAM_BROWSER`. Os testes de painel usam interceptação
local das requisições. Nenhum servidor ou acesso externo é necessário.

```powershell
node tests/parity/f5-reply-state.mjs before
node tests/parity/f5-reply-state.mjs after
node tests/parity/f5-reply-panel.mjs
node tests/parity/f5-chord-witnesses.mjs
```

Para reconstruir em pasta nova, seguir o [procedimento de extração anterior](F5-CONTROLES-74df0df9.md#reprodução-e-preservação)
com os dois SHAs de editor acima, incluindo também `native/ui`. Copiar
`tests/parity/f5-reply-observe.rs` do commit corrigido nos dois projetos como
`native/project/examples/f5_reply_web.rs`. Registrar o exemplo `f5_reply_web`
como `cdylib` apenas no manifesto isolado. Usar `$opts` e o destino de
compilação verificado em cada árvore. Gerar os módulos WASM com
`cargo build @opts --example f5_reply_web --target wasm32-unknown-unknown`
e `wasm-bindgen --target web --no-typescript` nas subpastas `before` e `after`.
Somente na corrigida, gerar `machining_web` e `operation_web` como na reprodução de
F5, em `panel`. O exemplo nativo `f5-preview-observe` usa o procedimento
anterior e os mesmos 12 pedidos e asserções de `f5-preview-state.mjs`.
O ambiente desta rodada extraiu a base uma vez e transferiu apenas
`editor.rs` para a segunda compilação. SHA-256 desse arquivo conferido
nas duas cópias corrigidas, `62f12796349ab076b18f8e952fdb5082b043ef611ce90c87d849a3f834ae8a78`.

| Registro | SHA-256 |
|---|---|
| `before.jsonl` | `82a114e29337d7bf9159597f4ef75807567a1c208f25aeda9dbc4473fd5d26f5` |
| `after.jsonl` | `4e9af40d3f1efadc48d77dea9f185cdada559172e31f7c0b37809af598fee7d7` |
| `panel.jsonl` | `d79ef5591aefd85014afce4a3e25a243a23d1699b4ea092884c93c0ba4125759` |
| `windows.jsonl` | `6b3500e3b489949c8bcdef11cd4c0b32c0b5da85cc26da5835b9fd97be42db87` |
| `chords.jsonl` | `1dadbdaa1df294adb79aefcc83da00209dc2feeb5c7f5dc5c88ec787ceb1c2c4` |

Passaram as verificações de sintaxe Node, formatação Rust dirigida e
`git diff --check`. Mantidos os avisos anteriores de `std::f64::INFINITY`.
Sem ensaio da janela gráfica Windows, aplicação de produção, liberação NC,
execução física, publicação, alteração do legado ou encerramento de F5.
