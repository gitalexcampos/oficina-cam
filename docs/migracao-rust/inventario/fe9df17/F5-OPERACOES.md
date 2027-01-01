# F5 · Operações isoladas · primeiro lote de 01/01/2027

[Execução](EXECUCAO.md) · [Critérios](FASES.md) · [Dados](F5-DADOS.json) · [Rotas](ROTAS.md) · [FRT-16](FACE-ROTAS-F0.md)

**F5 continua aberta.** Os dois alvos reproduziram 420 cálculos aceitos nas 18 famílias,
com 86.587 pontos. Há 479 recusas de operações e 169 de consultas auxiliares.
Os 1.959 casos incluem ainda 873 consultas aceitas e 18 descartes tardios. Cada entrada
conta uma vez por alvo. A bateria separada de bloqueios tem 217 casos, incluindo [B20](BACKLOG.md).
Não há autorização de cálculo geral para o produto, simulação, programa NC ou máquina.

## Revisões e método

- Referência congelada `fe9df17bdc9875d3366f924650b79fb10d4da0c5`. Entrada limpa
  `61b1a073c092cf55d909e82b036641686f6d7b19` em `experiment/131-rust-paridade`.
  Código F4 já validado em `38a4f65878c13841f2737078ef2873fe2d8e01f4`.
- O cliente usa as alterações de `faced43b47d00397fd2afadf918671bfd8a309bd`.
  Os controles egui foram executados durante o desenvolvimento com outras alterações locais.
  O hash de `command_web_bg.wasm` identifica essa execução. Não se atribui a montagem da
  interface a uma recompilação isolada desse commit.
- Código e bancada de cálculo em `0e1f8b7727443491a9824547927906100739745e`.
  A comparação por lote passou antes do commit e foi repetida nessa revisão para gravar os dados.
  Não mudaram `src`, referências JS, fixtures, núcleo compartilhado ou arquivos de dependências travadas.
- [Executor](../../../../native/project/src/machining.rs) e [comparador](../../../../tests/parity/f5/compare.mjs).
  O JS congelado recebe as mesmas entradas do Rust. O processo Windows e a ligação wasm-bindgen
  recebem só a requisição em JSON. O comparador exige as mesmas chaves, tamanhos, ordem de pontos,
  valores numéricos e mensagens nos campos comparados. A representação JSON normaliza zero com sinal
  e omite propriedades indefinidas. As coordenadas esperadas devem ser finitas. Os hashes por lote
  cobrem IDs, entradas e expectativas. Os campos de saída conferidos são definidos em cada módulo.
  Em especial, superfícies, perfil e Faceamento têm projeções de resultado, sem equivalência
  declarada para campos ausentes. O código fica limitado à bancada Rust com o recurso `host`.

## Do teste original ao sucessor

As provas em [tests/parity/f5](../../../../tests/parity/f5) consultam diretamente as funções da
referência. [reference.mjs](../../../../tests/parity/f5/reference.mjs) relaciona os 37 módulos de
`tests/auto` executados à parte. Passaram os 139 testes e os 205 controles de `f1-safety.mjs`.
As linhas indicam os casos de cálculo aceitos e recusados. Consultas e entregas têm contagem própria.

| ID e família | Aceitos / recusados | Origem e escopo observado | Ainda em F5 |
|---|---:|---|---|
| P22 · face | 53 / 28 | face, face-passes, face-resolution, special-mills → setup. Bloco inteiro, reta, raio de canto, cônica reta e pastilhas. Eixos, sentidos, extensão, margens, múltiplas passagens e alcance. | Outras regiões, contextos de fixação e parâmetros fora do esquema resolvido. |
| P23 · contours2d, adaptive2d | 30 / 41 | pocket-selection43, adaptive-2d-integration → planar e pockets. Preparação de regiões vetoriais. Percurso em retângulo DXF de malha fixa ou cavidade circular coberta pela hélice de entrada. | Ilhas, aberturas, limites compostos, arcos ajustados, cortes após a hélice, acabamento e demais estratégias. |
| P24 · profile2d | 30 / 44 | profile-2d, model-lines → planar. Linhas e círculos DXF/SVG, compensação, sentidos, guias, passagens, rampas e hélices. | Perfis fechados não circulares, entradas e saídas especiais. Descida vertical não autorizada por uma chave serializada. |
| P25 · vcarve, chamfer | 28 / 29 | vector-vcarve, chamfer, chamfer-picking → planar, selection, step. Entalhe vetorial pelo algoritmo alternativo JS portado. Chanfro em V em DXF/SVG. | Comparar o outro núcleo de entalhe, ferramentas de forma e cálculo completo do chanfro STEP e em montagem. |
| P26 · trace | 19 / 37 | trace, slot-tools → planar. Linhas, vetores abertos ou fechados, canal T, keyhole e rabo de andorinha nos casos cobertos. | Encaixe com desbaste por segunda ferramenta, demais entradas, formas e interferências. |
| P27 · drill | 34 / 63 | drilling, drilling-cycles → holes. Simples, etapas, quebra de cavaco, espera, centro, alargador e escareador. Casos indexados e escolha de fresa plana por operação. | Integrar a escolha efetiva de cada ferramenta no cliente, centros e contextos de fixação não exercitados. |
| P28 · bore, screwSeat | 32 / 26 | hole-milling, screw-seat → holes. Hélices, entrada, limites e alojamentos. | Demais combinações de preparação, montagem e vínculos ao editor. |
| P29 · thread, tap | 84 / 109 | tapping, thread-mill → holes. Mãos, passadas, entradas, limites, perfis de máquina e recusa dos pós incompatíveis para o macho. | Completar a matriz de controladores e vínculos de operação. Sem saída de pós. |
| P31 · rough, adaptive3d | 35 / 31 | adaptive-3d → surface. Desbaste no bloco, rasgo retangular verificado e engagement com seção protegida vazia em todos os níveis. | Obstáculos, resíduos, hélice, auto, trocoidal, híbrido, passo fino geral, entradas e outras regiões. |
| P32 · parallel, zContour, scallop, photo | 75 / 71 | parallel-angle, z-contour, scallop, photo-finish → surface. Malha fixa e ângulo, região XY previamente desbastada, crista em retângulo plano de dois triângulos, foto V legada e P1/P2 com grade pronta. | Tolerância adaptativa, multicamada, reforço, curvatura geral, suavização, ferramentas especiais, STEP, ilhas e sobra. |

- **P16 e V-IMP.** `edge-chains`, `chamfer-picking`, `chamfer-step-arcs`,
  `chamfer-persistence-update` e `selection-geometry` → `selection.mjs`, `step.mjs`, `sides.mjs`.
  As duas peças STEP de `tests/browser/chamfer-step-browser.cjs` usam o OCCT da referência.
  O Rust recebe candidatos atuais, triângulos e projeção do host. Foram 219 consultas de
  aresta, cadeia e laço e 480 verificações de reabertura por ID, extremos e arco, agrupadas
  em seis entradas. Duas entradas conferem faces completas e duas exercitam a troca de lado
  após a resolução original com um adaptador de campos de `createChamferEditor`.
  O gesto gráfico, a inferência geral de lado, a união projetada de triângulos com furos
  e a reabertura integral do projeto STEP no novo editor ainda exigem prova.
- **P17.** `origin-geometry` → `setup.mjs`. Modelo, bloco e personalizado, nove pontos quando
  aplicáveis, quatro direções, cinco referências Z, margens, altura e placa de sacrifício.
  Falta ligar a troca de bruto às invalidações completas de cada família.
- **P30.** `assembly` e `assembly-cam` → `assembly.mjs`. 49 entradas de transformação,
  identificação por instância, intervalos CAD e referência local de altura.
  Falta planejar todas as combinações de montagem e verificar sobreposições.
  Acima de um milhão de triângulos, a bancada recusa a expansão. A referência pode reter
  uma montagem limitada sem a malha expandida.
- **P33 e P34.** `rotary-geometry`, `rotary-indexed-limits`, `rotary-guards` e
  `rotary-surface` → `indexed.mjs`, `rotary.mjs` e `holes.mjs`. 192 entradas de pose e fixação
  e 283 de recorte cilíndrico e decisão de ligação, incluindo passagem da costura, A/B e
  quantização de tempo inverso. Faltam planejamento geral indexado e simultâneo, varredura
  cilíndrica completa e os casos bloqueados por fixação. B20 impede liberar o recorte afetado.
  A sequência, colisões, estoque acumulado, simulação, pós e NC pertencem a F6.

## P21, FRT-16 e cliente

O executor vincula sessão, projeto, configuração, revisão, operação, versão do rascunho, ferramenta
e tentativa. Rejeita resposta antiga mesmo se a próxima tiver parâmetros idênticos. Uma falha tardia
não consome o trabalho atual. O teste [machining.rs](../../../../native/project/tests/machining.rs)
intercala dois projetos, retém o cálculo pesado na 80ª consulta e cancela ainda em execução.
A bateria [delivery.mjs](../../../../tests/parity/f5/delivery.mjs) toma a regra de descarte de
`createCalculationJobs`. Os 420 sucessos também recebem interrupção por contador no WASM.
O [teste do Edge](../../../../tests/parity/f5/browser.mjs) envia um sinal da página ao worker com
memória compartilhada após a 80ª consulta no Faceamento e a segunda nas outras famílias.
O worker cancela, descarta a resposta vencida no ensaio de reentrega e aceita a nova tentativa.
O teste usa origem local interceptada, cabeçalhos de isolamento e Edge 159.0.4402.78.

No cliente compartilhado, a amostra de Faceamento calcula numa thread nativa. No egui web,
o cálculo fica adiado para outro quadro e ainda é síncrono depois de começar. A comunicação com o
worker isolado e a integração das demais operações ao cliente permanecem em F5. Os testes da interface
exercitaram cancelamento, reabertura e recálculo nos três layouts em Windows DX12 por software
e no Edge offline. Foram 57, 43 e 43 estados web. A mesma prévia de 146 pontos reapareceu
após o cancelamento e a nova tentativa. O arquivo `Controle131.ofcam` foi idêntico nos seis fluxos.
O catálogo Rust aproveita quatro diagnósticos rotativos em pt, en, es, de, it, fr, ru, tr, pl e zh-TW.
A cobertura de todas as outras mensagens, chaves e controles das operações permanece pendente.

## Conferência e continuidade

Na raiz do checkout usar `node tests/parity/f5-check.mjs` para conferir revisões, entradas,
expectativas, contagens e hashes dos artefatos locais. O verificador exige os arquivos originais
em `artifacts/131/default-face/reference`, `artifacts/131/f5-worker-01` e o executável testado em
`native/ui/target/debug/examples`. O diretório de resultados é local e não integra o commit.
A auditoria não compila nem sobrescreve provas. Usar o verificador antes de qualquer nova compilação.

Windows com Node 24.21.0, Rust e Cargo 1.101.0 e wasm-bindgen 0.2.131. Reutilizado
`native/ui/target`, sem limpeza. Cerca de 0,45 GiB livres ao registrar os dados. Para executar
os mesmos testes sobre os binários preparados, em PowerShell com o ambiente da bancada local:

```powershell
$env:NODE_PATH=Join-Path $PWD 'artifacts/test-tools/node_modules'
$env:CAM_BROWSER='C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe'
$env:OFICINA_REGION_FIELDS=Join-Path $PWD 'artifacts/131/f5-worker-01'
$env:OFICINA_F5_WASM=Join-Path $env:OFICINA_REGION_FIELDS 'machining_web.js'
node tests/parity/f5-check.mjs
node tests/parity/f5/compare.mjs
node tests/parity/f5/boundaries.mjs
node tests/parity/f5/browser.mjs setup holes planar surface pockets
node tests/parity/f5/reference.mjs
node tests/parity/f1-safety.mjs
```

Para compilar o exemplo Windows `machining` e o `machining_web` para `wasm32-unknown-unknown`,
o lote usou `native/project/Cargo.toml`, recursos `timing,oficina-parity/region-playback`,
`--offline --locked -j 1`, perfil dev sem debug nem incremental e wasm-bindgen com `--target web`.
No mesmo destino rodaram `cargo test` de `client`, `machining` e `--lib -- machining::` no projeto
e `--test face` em `native/Cargo.toml` com `rust-xy,region-playback,facing-time`. Foram 9 + 3 + 2 + 11
testes. A interface usou o recurso `client` de `native/ui/Cargo.toml` em `--test command -- client_flow`
e o exemplo `command_web` com `node tests/parity/f3/web.cjs classic landscape portrait`.
A execução desse roteiro grava provas. Preservar as anteriores. O núcleo ainda emite avisos
preexistentes de depreciação de `std::f64::INFINITY`.

A revisão automática **negou** três edições. Nenhuma foi aplicada ou repetida.

1. Expor `ProjectedRegion` por `cam-core/src/planar/intersections.rs`, `cam-core/src/planar.rs`,
   `cam-core/src/lib.rs` e `native/src/lib.rs`. A alteração ampliava a API pública fora do escopo
   anterior e referia um módulo ainda ausente. A projeção geral continua bloqueada.
2. Adaptadores em `cam-core/src/parallel.rs` e `cam-core/src/parallel/grid.rs`, fora dos arquivos
   atribuídos ao agente de superfícies. Ficaram em uso as APIs públicas disponíveis.
3. Compartilhamento em `cam-core/src/vcarve.rs`, fora do escopo de vetores e com possível mudança
   de comportamento existente. A prova vetorial cobre o algoritmo alternativo presente na origem.

A seguir, continuar P16/P23 em F5 com o escopo de geometria resolvido, exercitar frestas, ilhas
e limites compostos e completar as demais variantes antes de passar de fase. Manter o cliente
restrito à amostra. Em divergência, interromper o consumo da saída e consultar o ponto inicial
`61b1a07` sem sobrescrever o checkout, dados ou evidências. Não foi modificada a main ou a issue.
Nenhuma aprovação para publicar ou operar máquina decorre deste lote.
