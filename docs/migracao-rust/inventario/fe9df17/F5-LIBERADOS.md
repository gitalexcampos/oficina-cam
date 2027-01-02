# F5 · Os 22 pedidos retomados, dez círculos e doze desbastes

[Lista original](BACKLOG.md#f5-22) · [Revisão 5, círculos](p24-p31-c64a2453/REVISAO-5.md) ·
[Revisão 1, desbastes](p24-p31-c64a2453/REVISAO-1.md) · [Dados dos pares](F5-LIBERADOS-DADOS.json)

O Rust calcula os 22 pedidos no editor Windows e no Edge/WASM. Nenhum percurso sai
sem a prova completa do próprio pedido, refeita sobre o programa arredondado.
Continuam bloqueados a exportação, B20 e tudo que já era recusado fora destes
contratos. O JavaScript de `src` não mudou.

## Decisões do mantenedor

Responsável: Alex. Referência `fe9df17`.

| Data | Decisão | Alcance |
|---|---|---|
| 01/01/2027 | Vizinha com 1,500 µm ou mais, antes e depois do arredondamento do programa. | Círculos externos de P24 que o porte recusava. |
| 01/01/2027 | Própria com 3,000 µm ou mais antes do arredondamento. Depois, 2,292893 µm. | Os mesmos pares. |
| 01/01/2027 | Sobra máxima de 4,000001 µm antes e 4,707108 µm depois. Limites inclusivos. | Os mesmos pares. |
| 01/01/2027 | Percurso diferente do JavaScript para todo par comprovado. | Somente P24, sem seleção por nome. |
| 01/01/2027 | Cessão de 1 pm da folga própria bruta, se faltar menos que isso para as duas margens. | Cobre o erro binário do desenho. Vale para `oblique-above`. |
| 01/01/2027 | Alturas de entrada e retração de `cam-core/src/link.rs`, com a grade como está. | Os desbastes de P31. |
| 02/01/2027 | Retomada dos 22 pedidos, sem mudar margens ou critérios. | Dez círculos e doze desbastes. |
| 02/01/2027 | Parecer do Codex dispensado. Responsabilidade do Claude Code. | P24 e P31. |
| 02/01/2027 | Aprovação da parte dos círculos sem esperar a segunda rodada da revisão independente. | P24. Alex julgou que já estavam muito bem testados. |

Nenhuma folga de segurança foi reduzida além da cessão de 1 pm acima. Ela não
alcança a peça vizinha.

## Círculos, P24

`planar/neighbor_request.rs` lê o pedido numa lista fechada de campos e valores, com
fresa de 0,1 mm ou mais. `planar/neighbor_proof.rs` decide em inteiros exatos, sobre a
geometria nominal do DXF. Confere em todo o movimento, antes e depois do
arredondamento, as três folgas acima, sentido, voltas, camadas, avanços, ligações,
rápidos, rampas e guias dos dois perfis. `planar/neighbor_trim.rs` só propõe uma ponta
alternativa quando o percurso da referência fere a margem da vizinha. A proposta
passa pela mesma prova.

| Casos | Percurso | Por quê |
|---|---|---|
| `multiple`, `single`, `steep`, `directed`, `continuous` | Igual ao JavaScript em todos os campos. | Cumpre as folgas. |
| `tabs` | Volta de corte mais alta sobre as guias da peça vizinha. | O JavaScript corta a guia do outro perfil. |
| `boundary`, `diagonal-above`, `oblique-above`, `y-axis` | Ponta recortada no canal comum. | O JavaScript passa a menos de 1,5 µm da vizinha. |

Regras das guias e das descidas:

- Cada guia conta com o setor nominal e com as faixas reais do contorno desenhado,
  nas duas peças.
- A rampa é sempre a da referência para o mesmo pedido. Se ela passar abaixo do teto
  sobre a guia da vizinha, ou terminar onde o corte precisa subir, o par é recusado.
- A volta de corte só desce depois de uma guia da própria peça, como na referência.
  Descida nova por causa da guia vizinha é recusada.
- Nenhuma descida do programa fica sem avanço em XY.
- O recorte da ponta só existe sem guias e sem limite de descida por volta. Cada passo
  novo obedece à inclinação pedida em micrômetros inteiros, sem tolerância.

## Desbastes, P31

`surface/rough_request.rs` admite 32 campos com tipo e faixa próprios, até oito faces
e lados de 0,01 a 250 mm, somente no bloco inteiro. `rough_plan.rs` repete o
planejamento adaptativo da referência. `rough_witness.rs` propõe razões e
`rough_proof.rs` decide em inteiros, sobre a ferramenta nominal. Confere faixas,
níveis, contatos, cobertura, base, haste, suporte, ligações, rápidos e material que
ainda existe. Os doze percursos saem iguais aos do JavaScript, campo a campo.

O bruto é medido pelas medidas exatas do pedido, porque a soma em ponto flutuante
pode ficar menor. A tangente do cone em `raster.rs` passou a ser a portada, que
coincide com a do navegador. A do Windows difere no último bit e movia dois passes
em 1 µm num pedido de 22,4°.

Na web, `editor.rs` calcula de novo o pedido guardado quando a resposta do
trabalhador chega, e só aceita o mesmo texto. O resultado publicado é o do próprio
editor. Resposta cortada, trocada, atrasada ou de outro pedido não vira prévia e não
pode ser gravada. O trabalho de um pedido é limitado a 5 milhões de passos, porque a
tela espera essa repetição. Os doze usam até 158 mil.

Limites mantidos como recusa:

- faixa de alturas, região por faces, fixações e material já retirado;
- mais de oito faces ou campo fora da lista, mesmo vazio;
- margens que obrigam a subir sem contato com a peça;
- trabalho acima do limite, comum em peças grandes com passo fino;
- folga de 0,5 mm que só exista depois de arredondar o topo do bloco. Com zero no
  topo do modelo, isso alcança topos comuns como 0,1, 0,2 e 0,4 mm;
- a prova não afirma a sobra de material entre duas faixas vizinhas.

`round3` em `surface.rs` agora decide o empate pelo produto exato, como
`Number(v.toFixed(3))`. O valor 0,0195 dava 0,020 e passa a dar 0,019.

## Revisão independente

Dois agentes sem participação na escrita avaliaram o código.

- **Desbastes.** Favorável com correções. A tangente do cone foi corrigida e os testes
  foram repetidos. Foram 5.196 pedidos aleatórios, 5.733 junto de limiares do
  JavaScript e 280.500 folgas exatas, sem percurso inseguro.
- **Círculos.** A primeira rodada vetou a versão de então por dois motivos. A rampa
  entrava até 88,3 µm na faixa da guia vizinha, e a volta de corte descia onde a
  referência seguia plana. Os dois foram corrigidos por recusa, e os oito pedidos que
  os mostravam agora são recusados. A segunda rodada foi interrompida por decisão de
  Alex. O que já estava medido não repetiu os dois problemas nem achou outro: a mesma
  grade de 10.080 pedidos tinha 326 descidas novas e 14 guias cortadas, e ficou sem
  nenhuma das duas. O revisor declarou a revisão parcial, sem base para manter o veto
  nem para dar parecer favorável.

Ficaram sem medir na segunda rodada: outros raios e fresas, guias das duas peças
sobrepostas no canal, guia no início da volta, os dois sentidos, polegadas e a leitura
dos testes novos. O revisor perguntou pela passagem da volta para a rampa seguinte.
`links` exige ali a mesma posição, bit a bit, e a rampa precisa partir da altura da
camada anterior. Não há movimento entre as duas linhas.

## Provas

Base de comparação: o executável do commit `37bf25fa`, que recusa os 22.

| Prova | Resultado |
|---|---|
| Os 22 pedidos contra a base | 22 aceitos, antes nenhum. |
| 12.000 pares de círculos sorteados, versão integrada | 3.828 aceitos antes, iguais byte a byte. 517 novos. Nenhum mergulho, guia cortada, descida nova ou ponto abaixo do JavaScript. |
| Menores folgas nesses pares | Própria 3,000006 µm. Vizinha 1,5057 µm. No programa, 2,337 e 1,5056 µm. |
| 1.100 desbastes sorteados, versão anterior à troca da tangente | 289 aceitos, todos iguais ao JavaScript. |
| Limite de trabalho | Pior tempo medido abaixo do limite, 0,72 s no Windows. |

Proteções desligadas uma a uma para ver se algum teste acusa: 72 das 89 dos círculos
foram exercitadas antes da interrupção, e a distância exata em que uma guia conta como
própria não tem teste que a delimite. Nas 11 do bruto restaram um atalho sem efeito no
resultado e a descida vertical, que ganhou teste. As 17 restantes não foram repetidas.

## Conferência integrada

Código `72cd8ec296a1ae59a88b4b35a1927fd9abfde149`, com os desbastes em `02fa4c29` e os círculos em
`71f973a8`. Uma rodada só, dirigida ao que mudou, por decisão de Alex.

| Conferência | Resultado |
|---|---|
| Testes da biblioteca de `native/project` | 104 de 104. |
| Contorno, superfície e perfil contra o JavaScript | 215, 218 e 15 pedidos iguais no Windows e no WASM. |
| Editor Windows, os 22 | Interrupção, resultado, edição descartada, novo cálculo, gravação e reabertura. |
| Editor Windows, bloqueios que continuam | Mantidos. |
| Painel no Edge 159.0.4402.78, os 22 | 198 cliques, 44 edições, 88 resultados e 22 interrupções, nos dez idiomas. |
| Respostas do trabalhador no Edge | 12 certas aceitas, 22 adulteradas recusadas, 36 painéis. |

Na raiz do checkout, em PowerShell. Os comandos do Windows compilam. Os do Edge usam os módulos
`machining_web`, `operation_web` e `f5_released_web` já preparados em `artifacts/131/f5-liberados`:

```powershell
cargo test --manifest-path native/project/Cargo.toml --target-dir native/ui/target --features timing,oficina-parity/region-playback --offline --locked --lib
cargo test --manifest-path native/ui/Cargo.toml --target-dir native/ui/target --features client --offline --locked --test operation_editor released
cargo test --manifest-path native/ui/Cargo.toml --target-dir native/ui/target --features client --offline --locked --test operation_editor review_blocked
$env:NODE_PATH=Join-Path $PWD 'artifacts/test-tools/node_modules'
$env:CAM_BROWSER='C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe'
$env:OFICINA_F5_WASM='artifacts/131/f5-liberados/machining_web.js'
node tests/parity/f5/compare.mjs planar surface profile
node tests/parity/f5-floor-edge.mjs --released --build=artifacts/131/f5-liberados
node tests/parity/f5-released-reply.mjs --build=artifacts/131/f5-liberados
```

Os dois primeiros módulos são os exemplos do projeto, compilados como em
[F5-OPERACOES](F5-OPERACOES.md#conferência-e-continuidade). O terceiro é
[f5-released-observe.rs](../../../../tests/parity/f5-released-observe.rs) copiado para
`native/project/examples/f5_released_web.rs` numa cópia da árvore, com um bloco `[[example]]` de
`crate-type = ["cdylib"]` e `required-features = ["host"]`. Ele não entra no produto. Registros,
roteiros de sorteio e relatórios dos revisores ficam na mesma pasta local.

Não foram repetidos nesta versão: o sorteio de desbastes, a segunda rodada da revisão dos círculos,
as 17 proteções restantes, a bateria geral do produto e as telas que não mudaram.
