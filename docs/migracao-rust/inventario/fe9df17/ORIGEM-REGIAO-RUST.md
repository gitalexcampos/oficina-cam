# #131 · Origem do bloco na simulação XYZ

F1, F3 e F7, recorte após `2f92e92`. Referência [fe9df17](https://github.com/gitalexcampos/oficina-cam/tree/fe9df17bdc9875d3366f924650b79fb10d4da0c5). Ver [retomada](RETOMADA-REGIAO-RUST.md) e [backlog](BACKLOG.md). Este módulo de projeção não oferece uma ação pública nem modifica a usinagem.

## Estado e oráculos

- [x] REG-ZERO-01. `tests/parity/region-origin-handles.cjs` e `assembly-reference.cjs`. Aplicativo portátil real, pt-BR offline, escala 1, montagem XYZ fixa, Paralelo G54, D4, passo 1, primeira pausa a 1×. Acionar Definir zero e o mesmo botão para cancelar. Checar câmera, foco, estoque, identidade dos objetos, operação, alerta, textos e controles. A main conservou o mesmo contato e hash de alturas e devolveu o foco ao botão. Na seleção não existem alças de furos nem de geometria com simulação aberta. A legenda fica oculta. Em tablet a ação de cancelar também aparece no painel de toque. O teste de apontamento pelo centro na main obteve 17/18 no clássico e 18/18 em cada tablet. Ver B14. Visibilidade geométrica e capacidade de receber clique são medidas diferentes.
- [x] REG-ZERO-02. `src/app/app.js:2562–2574,2693–2713` e `src/ui/origin-picker.js:165–212` → `native/src/render/guides.rs` e `stock_handles.rs`. Mesmo enquadramento padrão ao sair. Enquanto seleciona, descontar 125 px da altura no ajuste e elevar em 10 px o desenho. Calcular as nove posições de cada face com as margens, manter o ponto projetado antes do deslocamento e afastar os centros em 19 px de cada lado apenas sob 34 px de distância. A borda de 16 px é inclusiva. O ponto de origem no topo do modelo não seleciona a opção de topo do bloco, mesmo se coincidem em Z.
- [x] REG-ZERO-03. Em `tests/parity/region-origin-check.cjs`, 18 estados entre Windows e WASM em Node, 108 alças e 1.566 valores exatos, incluindo cinco projeções de controle por estado. O oráculo JSON perde o sinal de zero, preservado no diagnóstico. A primeira sonda WASM com trigonometria própria produziu 226,5571063256306 em vez de 226,55710632563057 no primeiro X do clássico. A sonda final usa os mesmos imports de Math de `native/ui/examples/shared/rotation.rs`. Não foi aplicada tolerância numérica. Capturas da main e dados do DOM ficam separados da projeção matemática.
- [x] REG-ZERO-04. Três testes do módulo stock_handles para ordem, ponto ativo, margens e limites e três do módulo guides. Passou o script original `node tests/auto/core/setup-session.test.mjs` (ARQ-2A5D9CFB9F8B). O recorte de L181–206 permanece incompleto no destino, inclusive a transição entre seleção de geometria e simulação. A suíte original foi mantida.
- [ ] REG-ZERO-05. A qualificação da tela ainda precisa reproduzir o painel, atalhos, foco e navegação, desenho dos planos e conectores, ordem de sobreposição, acessibilidade, teclado, toque e caneta reais. CSS-2C0962208728 e CSS-DD58FCF5B776 continuam abertos. Reproduzir o efeito da confirmação, a invalidação e o recálculo antes de habilitar o botão. Impedir exportação de estado vencido. Não aproveitar o cálculo de alças do bloco para afirmar paridade com furos, vistas rotativas, fixações ou outros sistemas de coordenadas.

| Perfil em pixels | Vista antes e depois | Vista durante a seleção |
|---|---|---|
| Clássico 1440 × 900 | 820 × 682,703125 | 820 × 682,703125 |
| Paisagem 1024 × 768 | 708 × 638 | 1024 × 554 |
| Retrato 768 × 1024 | 452 × 894 | 768 × 810 |

A alocação de cada vista pela interface é entrada do ensaio. Não há aceite do cálculo responsivo, CSS, clique, aparência ou confirmação nativa. A mudança de câmera se restringe à nova opção de enquadramento. Em regressão, retirar o uso da opção na experimental e conservar a via padrão e os relatórios.

## Reprodução

1. Mesmas ferramentas de [Cena integrada](CENA-INTEGRADA-REGIAO-RUST.md). Validar o portátil e a captura com `node tests/parity/region-origin-handles.cjs --probe`. Sem --probe somente para registro em pasta inédita. Não substituir o relatório, que tem SHA-256 `261fca1d9099f9c8ecfdd6c92f1502279644bdf8323c685b26a6f52636ff6754`.
2. Executar `cargo test --locked --offline --manifest-path native/Cargo.toml --lib render::stock_handles` e, separadamente, `--test guides` no lugar do filtro anterior.
3. Compilar `cargo build --locked --offline --manifest-path native/Cargo.toml --example origin_handles` e `cargo build --locked --offline --manifest-path native/ui/Cargo.toml --features detail-scene --target wasm32-unknown-unknown --example origin_handles_web`.
4. Indicar uma nova pasta run-N de region-live em OFICINA_REGION_FIELDS. Usar wasm-bindgen 0.2.131 com `--target nodejs --no-typescript` sobre origin_handles_web.wasm nessa pasta. Copiar o .js gerado para origin_handles_web.cjs na própria pasta para carregar CommonJS. Rodar `node tests/parity/region-origin-check.cjs`. run-15 registrou SHA-256 de handles.json `3f5a37d20460fb4640a779eacf1632ecbdc26d0f85b42167cfa7c44955fc1293` e do WASM `70d6a69f447c8a2406f879beba9f7887964b908a3fa0e52d0efeef45a8d5222c`.

## Origem calculada e eixos G54

- [x] REG-ZERO-06. Em `624c08b`, recompilar a cena gráfica depois da nova opção de câmera. Repetir o teste de troca de qualidade REG-ACK-08b com OFICINA_ONLY=classic. run-16 e run-14 foram idênticas byte por byte em 60 arquivos. São 20 imagens, 20 medições e 20 grades ou hashes nos quatro caminhos. Esta regressão não requalifica os outros perfis.
- [x] REG-ZERO-07a. `src/cam/engine.js:225–239` e `src/geometry/stock.js:1–4` → `native/src/cam/work_origin.rs`. Compartilhar os pontos XY com o cálculo das alças. Verificar posição, base destrógira, textos de origem e conversão em ambos os sentidos. Não deslocar o modelo. Parâmetros numéricos tipados, após a leitura do formulário. A entrada textual ainda depende do editor.
- [x] REG-ZERO-07b. Cinco testes em `native/tests/work_origin.rs` e três de stock_handles. Casos portados de ARQ-B3FBAD286597 (`tests/auto/core/origin.test.mjs`, L6–9) e ARQ-44E2DA280A8E (`tests/auto/core/zero-axes.test.mjs`, L18–19 e L24). Incluem 72 combinações modelo/bloco, personalização, valores inválidos, limite inclusivo de ±100.000 mm e quatro sentidos. Os dois scripts JS originais também passaram em Node, inclusive seus testes de trajetória e NC. Os trechos que exigem o programa, o pós e o simulador completos continuam em aberto no destino.
- [x] REG-ZERO-07c. Em run-17, o comparador executou diretamente a função original na revisão congelada. 910 casos por alvo, incluindo 15 recusas, exatos em Windows e WASM no Node. Inclui as 18 posições da peça de demonstração. Comparar textos, motivos, eixos, posição, conversão e retorno, sem arredondar. A serialização JSON normaliza apenas o sinal de zero. Não há acesso a arquivo de projeto ou máquina. SHA-256 de work-origin.json `0efb54cea2c3da906d93824b550f684c947fe4737ce8e14d5c92bf5caec1c6d3`.

Para reproduzir, usar `cargo test --offline --locked --manifest-path native/Cargo.toml --test work_origin`. Executar `cargo build --offline --locked --manifest-path native/project/Cargo.toml --example work_origin` e a variante `--example work_origin_web --target wasm32-unknown-unknown`. O contrato isolado do exemplo usa a configuração float_roundtrip já existente. Aplicar o mesmo procedimento Node do item 4 em uma nova pasta com work_origin_web e executar `node tests/parity/work-origin-check.cjs`.

## Confirmação no rascunho sem operações gravadas

- [x] REG-ZERO-08a. `tests/parity/region-origin-apply.cjs` parte da mesma pausa, verifica o destino sob o ponteiro e clica no centro da base. Três perfis reais do app no Edge isolado, com tablet emulado. A origem passa de ponto 0 / topo do modelo para ponto 4 / base do bloco, posição [36, 36, −14.53082010059234] mm. O painel fica aberto, o rascunho pendente e o foco em Definir zero. O percurso e a simulação deixam de estar disponíveis juntos. Exportar e código ficam desativados. Passes e pontos mostram travessões. Revisão 4 → 5 e versão do cálculo 7 → 8. A observação no app distingue perda da publicação de alteração do estoque anterior. SHA-256 de `region-origin-apply/reference/report.json` em artifacts/131, `3ead9263c6e9d3429187700611085746a78d869154ff8b810c779335a354d075`.
- [x] REG-ZERO-08b. `native/src/editor/stock_origin.rs` recebe a identidade selecionada e invalida o par cálculo/simulação, inclusive em nova escolha do mesmo ponto. Os três testes de `stock_origin` cobrem 18 alças, bloqueios, repetição e origem inválida. Repetidos cinco de `work_origin` e três de `render::stock_handles`. O exemplo do contrato usa um identificador da publicação anterior para verificar descarte. Não simula execução do trabalhador nem escreve projeto.
- [x] REG-ZERO-08c. `tests/parity/region-origin-command.cjs` compara o comando usando apenas entradas anteriores e o alvo do clique nos três perfis. Os 11 parâmetros, origem, textos, revisão, versão e presença de geometria/prévia coincidem em 3/3 no Windows e 3/3 no WASM do Node. Repetidos os 910 casos por alvo do item 07c. SHA-256 em run-18, `origin-command.json` `9aeb1d0032aac98c9f950f706e2b30b693395b25e567ec96a6d15c035a587296`, `work-origin.json` `5cb515917638487230cee7cc75c4e84d7387226d8c5a8ef52b64c9d6a754d891`.
- [ ] REG-ZERO-09. Conferir entrada, saídas e prioridade dos alvos na interface Rust. Verificar trabalhos em curso, operações gravadas, edição estacionada, vínculos geométricos, recalcular e salvar/reabrir antes de aceitar a cadeia. O descarte no comando isolado não dá aceite ao fluxo, ao pós ou ao NC.

Para repetir, executar `node tests/parity/region-origin-apply.cjs` em área de referência livre. Com a referência selada e os binários do 07c recompilados na nova pasta, executar `node tests/parity/region-origin-command.cjs`. Usar `--probe` para conferir sem substituir o relatório. Não atualizar o hash de um oráculo em resposta a divergência.

## Entrada e saída da seleção sobre o bloco inteiro

- [x] REG-ZERO-09a. `region-origin-exit.cjs` parte da mesma montagem. Em `src/app/app.js:203–208,2566–2574,2610–2612,2624–2630,5526`,
  acionar Topo incrementa a revisão de 4 para 5. Abrir Definir zero quando |cos(pitch)| < 0,12 força a vista isométrica
  sem registrar outra edição. O giro preserva a projeção. A versão do cálculo, a operação e o hash das alturas permanecem.
  O botão em cada perfil recebeu foco sem contorno visível. No tablet a tela usa toda a largura e o canvas perde 84 px de altura.
- [x] REG-ZERO-09b. Em `src/ui/tablet.js:139–142`, Cancelar na barra de toque aciona o botão ativo. O painel continua aberto.
  O documento recebe o foco. O monitor, o alvo, o material e a pausa permanecem. Já Escape também alcança
  `src/ui/workspace.js:575`. No cenário observado, o inspetor fecha, a simulação é descartada e a câmera anterior é recuperada,
  com limites e trajetórias visíveis. O cálculo permanece disponível. O foco volta ao botão da faixa Simulação no clássico
  e a Definir zero nos dois tablets, com contorno visível. Foram 13 capturas em três perfis, mesma revisão, escala 1.
  SHA-256 de `region-origin-exit/reference/report.json` em artifacts/131
  `53576cec2ed1c3b750a55835ed0c103010a3436c912f54b8a749ca8ca32e5993`.
- [x] REG-ZERO-09c. Em `native/src/editor/stock_origin.rs` o anfitrião fornece o contexto de edição, trigonometria,
  ângulo dos eixos e a ação de pausar a publicação. A saída distingue botão, barra de toque e solicitação ao inspetor.
  Só o controlador do painel pode decidir se deve fechá-lo. Nenhum cancelamento do seletor apaga o cálculo.
  `cargo test --locked --offline --manifest-path native/Cargo.toml --test stock_origin --test view_preset` passou em 7 + 3 testes.
  `node tests/auto/core/setup-session.test.mjs` passou como referência. A prova ainda não usa um trabalhador Rust em curso.
- [ ] REG-ZERO-09d. Ligar o controlador ao painel, capturar a restauração efetiva da câmera, o foco final por layout e a
  saída recusada quando não for possível deixar o inspetor. A câmera anterior e a isométrica coincidem nesta peça.
  Conferir também um estado anterior distinto para distinguir restauração de simples cancelamento.

## Componente egui e entrada do operador

- [x] REG-ZERO-10a. `native/ui/src/stock_picker.rs` recebe a projeção, o bloco e as áreas cobertas pelas camadas superiores.
  O módulo `stock_picker/paint.rs` desenha planos, ligações e botões. Os alvos têm diâmetro 30 px e recorte circular.
  A projeção dos planos usa a região, as 18 alças usam o bloco inteiro. A paleta e os nomes são os do pt-BR da referência.
  A indicação de foco por teclado usa a mesma decisão do grupo de vistas. Os testes de geometria distinguem a parte exposta
  da alça 11 do seu centro encoberto pela linha do tempo no clássico, sem corrigir B14.
- [x] REG-ZERO-10b. Regressão do porte reproduzida e corrigida. Ao soltar, o egui já não fornecia a origem do pressionamento.
  O retângulo do botão aceitava um início a (11, 11) px do centro e soltura a (10, 10) px, alterando G54 indevidamente.
  `node tests/parity/region-origin-edge.cjs --probe classic` comprovou captura pelo canvas no primeiro sentido e ausência
  de clique do botão no sentido inverso. A referência manteve projeto e simulação em ambos. A bancada agora exige a mesma
  alça circular no início e no fim. Ver `stock_picker/tests/input.rs`. Esse caso falhou antes da correção e passou depois.
- [x] REG-ZERO-10c. `cargo test --locked --offline --manifest-path native/ui/Cargo.toml --features detail-scene --lib stock_picker`
  executou sete testes no Windows, incluindo os eventos egui de mouse, toque primário emulado, Tab e Enter.
  A confirmação no centro da base ocorre uma vez e usa o comando do rascunho. O cenário de entrada testa o componente isolado.
  `cargo build --locked --offline --manifest-path native/ui/Cargo.toml --features detail-scene --target wasm32-unknown-unknown --example detail_web`
  compilou o módulo compartilhado. Isso não verifica o uso das alças na tela WASM.
- [ ] REG-ZERO-10v. Faltam comparação de pixels com a peça na cena, teclado em navegador, leitor de tela, toque e caneta físicos,
  supressão após pinça e sobreposição de alças em outros ângulos. Não disponibilizar o botão geral no produto antes da cadeia de 05.
  Próximo teste dirigido, abrir após a pausa com enquadramento compartilhado por todas as camadas e conferir a ordem entre
  planos, eixos, alças, linha do tempo e painel de toque. Depois verificar cancelamento e confirmação no mesmo proprietário da cena.

Reversão local dos itens 09–10 a partir de `922c49c`, preservando os oráculos. Nenhum componente deste lote escreve no perfil do operador.

## Enquadramento e confirmação na cena durante a primeira pausa

- [x] REG-ZERO-11a. Em `native/ui/src/render/detail.rs` a vista padrão conserva o cálculo anterior.
  `stock_picker/scene.rs` passa um único Frame de seleção à camada de material, planos, alças e eixos.
  A ferramenta e a legenda ficam ocultas. A bancada `examples/detail_support/timeline/origin.rs` transfere o próprio Player
  para o rascunho na abertura, devolve o mesmo Player no cancelamento e o descarta na confirmação. Sem cópia das alturas.
  Somente a câmera oblíqua inicial, bloco inteiro, montagem fixa, pt-BR, G54 X+, primeira pausa em Detalhada a 1×.
- [x] REG-ZERO-11b. `tests/live_assembly/origin.rs` e `tests/parity/region-origin-scene-web.cjs` usam teclado para velocidade e
  avanço, depois clique ou toque no botão Definir zero, Cancelar, nova abertura e clique no centro da base. A pausa e o material
  são preservados no retorno. A escolha resulta em [36, 36, −14.53082010059234] mm sem a publicação anterior.
  A prova termina no descarte. A malha e a edição posteriores continuam pendentes.
- [x] REG-ZERO-11c. Em run-22, transportar a largura antiga do painel gerou [170, 735, 428, 147] px no retrato.
  A referência mede [169, 735, 430, 147]. Corrigido no porte com o mesmo reposicionamento da linha do tempo
  sobre a área externa, sem mudar tolerâncias. Em run-23 os três perfis passaram no Windows DX12.
  Em run-24 passaram amostras independentes no Edge, clássico WebGPU, paisagem WebGL2 sem API WebGPU e retrato WebGL2
  com adaptador indisponível. Por amostra, 87 medidas iguais (canvas, alça sob ponteiro, dois estados do botão,
  área reservada à linha do tempo e 18 caixas), além do hash das 82.944 alturas, total de 522 medidas e seis hashes conferidos.
  Os números de layout escritos por Rust voltam ao tipo original f32. Não há ajuste de tolerância.
- [ ] REG-ZERO-11v. Nos três pares nativos variam 338.166, 449.898 e 420.968 pixels.
  Nos três pares WASM variam 338.226, 443.540 e 421.116 pixels. Nenhum tem aceite visual.
  As imagens de seleção são recortes completos do canvas, sem máscaras. À direita ainda faltam controles da cena,
  cubo, pintura da linha do tempo e abas enquanto o seletor está ativo. A prova apenas reserva a área da linha do tempo
  para excluir toques, sem desenhar comandos inativos. A barra inferior do tablet fica fora deste recorte.
  Faltam saída por Escape integrada, escolha em outras vistas e dispositivos físicos.

Repetir em pasta livre de `region-live` com OFICINA_REGION_FIELDS e OFICINA_LIVE_PICKER=1, sem outros cenários ativos.
Usar a preparação e as compilações de [REG-ACK-05](RETOMADA-REGIAO-RUST.md).
Executar `node tests/parity/region-origin-scene.cjs --measure` para o nativo. Para a web rodar o controlador
`node tests/parity/region-live-web.cjs` com OFICINA_ONLY e OFICINA_LIVE_BACKEND em classic/web, landscape/gl e portrait/absent.
Limpar os filtros e comparar com `node tests/parity/region-origin-scene.cjs --web-samples --measure`.
`--probe` confere apenas os números sem substituir arquivos. Sem `--measure`, pixels divergentes reprovam a prova.
SHA-256 dos dois origin-scene.json em ordem nativo e web, e do módulo WASM da amostra web

- `f11c47ca94cc895d12a7be38f14678ace8894bdb72f2228e10af2cc43627d160`
- `2309ef209322b0852b5101086c7a74ca5a9bc988c3de0126c3790ad0765ffa6e`
- `1cef272678ab452f53501acb75abf2e9dfb01d5d18fc668dff6f32753959c06f`

Próxima prova, barra Cancelar do tablet e mensagem clássica. Ponto de retorno do recorte 11 em `4a338aa`.

## REG-ZERO-12 · Mensagem e saída pelo rodapé

- [x] 12a. O componente compartilhado `stock_picker/hint.rs` apresenta a mensagem pt-BR não interativa no clássico e
  o rodapé com Cancelar nos tablets. Dimensões limitadas aos três perfis desta bancada, não validadas para outros idiomas.
  Ação real de cancelar pela barra com saída do foco, mesma pausa e estoque, reabertura e escolha na base.
  Comparar agora o grupo inteiro da cena, incluindo os 84 px inferiores nos tablets. Para verificar só os números
  das provas 11 já gravadas, adicionar `--legacy-canvas --probe` ao comparador. Não comparar totais de recortes distintos.
- [x] 12b. Repetir 11 no DX12 e em uma amostra WASM, OFICINA_ONLY=portrait e OFICINA_LIVE_BACKEND=absent
  também na comparação web. Em run-25, 95 + 99 + 99 medidas iguais no Windows e 99 no WebGL2 sem adaptador
  WebGPU. Os quatro hashes das 82.944 alturas conferem com a pausa original. Totais de pixels divergentes
  333.999, 530.640, 480.718 e 480.863. Permanecem sem aceite visual a região ampliada e as demais camadas da cena.
- [x] 12c. A sonda de teste WASM expunha a camada um quadro antes de existir a barra. O módulo de run-25 em
  run-26 abortou ao ler o opcional ausente durante a abertura. Regressão do porte. Em run-27 a sonda só anuncia
  a seleção pronta após a primeira apresentação completa. O teste `region-origin-scene-web.cjs` agora lê todos
  os quadros desde antes do toque. Três aberturas com larguras 6,6,1,97, incluindo o estado transitório 0
  de comprimento 1. A prova retrato refeita manteve as 99 medidas, alturas e o mesmo relatório visual.
- [x] Sequência dirigida de multitoque e cancelamento verificada em 13, no limite da emulação.
  Para retornar ao recorte anterior usar `89f88d9` na bancada isolada.

SHA-256 dos relatórios nativo de run-25 e web de run-25/27, depois dos módulos WASM anterior e corrigido

- `a5bce5a34d6d4ab961ef8cf479f1985736252481d95de1a8fdcf4582afaa678f`
- `670ccc25154b781a71f515dc302c79d218c55a9d9af422d892e6808a0c3fd500`
- `53c18cceada1ac2228544571f13eb53415caa47b30067a522d37d38032a9ccd9`
- `6f61f06297b2d26f54936b65dce593bc9923f5f629b64b42d5527ee42eb7d620`

## REG-ZERO-13 · Multitoque na alça da base

- [x] 13a. `node tests/parity/region-origin-gesture.cjs --probe portrait` repete sem gravar. Sem `--probe`
  o teste cria uma única referência em region-origin-gesture/reference. Confirmado na aplicação real em
  retrato 768 × 1024, touch emulado, pt-BR, offline. Na pausa do bloco, primeiro dedo em stock-bottom:4
  (384,635), segundo em (448,635) sobre a cena. Soltar apenas o segundo, depois o primeiro. Em separado,
  cancelar o toque. Eventos confiáveis do navegador com IDs 1 e 2. Os três estados mantêm projeto, câmera,
  origem, cálculo, operação, segurança, pausa e estoque. Um toque simples posterior aplica [36,36,−14.53082010059234]
  e descarta a publicação anterior, com revisão de 4 para 5 e versão de cálculo de 7 para 8.
- [x] 13b. Dois testes novos falharam no componente anterior. `stock_picker/press.rs` acompanha dispositivo
  e contatos por quadro. O segundo dedo desarma a seleção até todos saírem. Cancelar desarma inclusive uma
  soltura primária tardia. Origem, bordas, sobreposição e teclado, 9/9 no Windows com
  `cargo test --locked --offline --manifest-path native/ui/Cargo.toml --features detail-scene --lib stock_picker`.
- [x] 13c. Repetir o fluxo web de 12 com OFICINA_LIVE_PICKER=gesture. Comparar em
  `region-origin-gesture-web.cjs` descontando apenas os 100 px do cabeçalho fora do recorte.
  Run-29 WebGL2 sem adaptador WebGPU, três recusas com tempo 7,489671661366022 s, pausa ativa,
  volume removido 151,88275602121587 mm³, posição, contato e hash das 82.944 alturas iguais.
  Novo toque aplica a origem esperada. Mesmas 99 medidas e mesmo relatório de imagem de 12c.
  Em caso de regressão, isolar o seletor. Não habilitar a versão de `df4d89f` com a recusa ausente.
- [ ] Pinça, arraste, saída por Escape na janela, ações da câmera e telas físicas não têm aceite por esta prova.

SHA-256 de referência, replay e WASM do ensaio, respectivamente

- `e29081e59d2a0074344446a511eef33121e7e21159861d46cbb4aa638dc45cb1`
- `2a0ef50674499bfab3008ac8ede89ad5cb3c6a974b77b2e62244ffa59177ac67`
- `dfa11e4ff54fc9ae8693466e768c118e780e793b529932cfe0d37298adaf09d3`
