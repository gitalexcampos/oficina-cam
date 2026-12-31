# #131 · Comandos de vista durante a seleção do zero

Parte de F1, F3 e F7. [Origem e pausa](ORIGEM-REGIAO-RUST.md) em `076254d`,
[referência fe9df17](https://github.com/gitalexcampos/oficina-cam/tree/fe9df17bdc9875d3366f924650b79fb10d4da0c5).
Bancada de componente, montagem fixa XYZ, Paralelo, G54 X+, Ø4 mm, passo 1 mm, pausa automática no bloco a 1×.
A ação de câmera não troca o estoque, não sinaliza aceitação do contato e não recalcula.
Não transferir os resultados para outra operação, rotação ou região.

## REG-ZERO-14 · Comandos de vista

- [x] 14a. `src/app/app.js` 199–207, 2566–2574, 2613, 3168–3170 e 5526.
  `tests/parity/region-origin-view.cjs` usa a referência portátil offline e os oráculos handles e exit.
  Interações reais por mouse e toque emulado. Clássico 1440 × 900 e tablet 1024 × 768 e 768 × 1024,
  pt-BR e escala 1. Verificar a presença de aria-pressed separadamente antes de entrar e após a primeira entrada.
- [x] 14b. Pausa → Topo → Definir zero → Topo → Lateral → Ajustar → 3D → Cancelar → Topo →
  Definir zero → Topo → Cancelar → Definir zero. Sete cliques explícitos nos comandos, inclusive Ajustar com a
  projeção já centrada. Revisão 4 → 11. Versão de cálculo 7. Cancelar mantém a orientação.
  A entrada a partir do Topo escolhe a isométrica sem marcar outra edição. As alças são reprojetadas
  a cada mudança de vista. A Lateral agrupa os 18 botões em seis centros, uma medida de caixa não prova o clique.
- [x] 14c. `native/ui/examples/detail_support/timeline/camera.rs` reaproveita a mesma faixa de comandos
  e o reenquadramento da câmera. `origin.rs` guarda o rascunho entre aberturas e devolve o mesmo Player ao cancelar.
  O seletor dessa bancada só está disponível na pausa do bloco inteiro. `web_player.rs` expõe medidas para o teste.
  `native/ui/tests/live_assembly/origin/views.rs` e `tests/parity/region-origin-view-web.cjs` comparam estoque e contato
  a cada comando. As coordenadas dos comandos clicados provêm da interface em execução.
- [x] 14d. Run-30 Windows DX12, três perfis e run-31 Edge WebGL2 em retrato sem adaptador WebGPU.
  Por combinação, quatro estados fechados de 29 números e oito abertos de 101. Iguais 924/924 medidas em cada
  combinação, 3.696 no total. Caixas dos quatro comandos e das alças visíveis, orientação, foco, anel, revisões,
  seleção e hash das 82.944 alturas. Na comparação de números, 0 e −0 equivalem porque JSON não preserva o sinal.
  O cálculo usa os números originais. A versão do cálculo se mantém 7 e o estoque continua pausado nas doze etapas.
- [ ] 14v. Nenhuma das 16 imagens é idêntica. Comparação por RGBA de toda a área do grupo, sem máscaras.
  Diferenças persistem em tipografia, cores, abas, linha do tempo, cubo e composição de fundo. As provas medem
  exclusivamente o trecho da cena, sem certificar a janela, o restante do programa, acessibilidade ou dispositivos físicos.

| Pixels diferentes | Entrada | Topo | Lateral | 3D |
|---|---:|---:|---:|---:|
| DX12 clássico | 329842 | 267096 | 349606 | 329849 |
| DX12 paisagem | 515011 | 456445 | 529203 | 516569 |
| DX12 retrato | 471674 | 349207 | 497733 | 473471 |
| WebGL2 retrato | 471816 | 349118 | 497797 | 473617 |

### Reprodução

1. Usar `node tests/parity/region-origin-view.cjs --probe classic` para inspecionar sem gravar.
   Sem os argumentos é criada a referência em pasta nova. Não substituir arquivos.
2. Seguir a preparação, compilação e execução de [REG-ACK-05](RETOMADA-REGIAO-RUST.md) em diretórios livres
   de region-live, OFICINA_LIVE_PICKER=views e sem os outros cenários ativos. No Windows rodar live_assembly
   nos três perfis. No Edge com OFICINA_ONLY=portrait e OFICINA_LIVE_BACKEND=absent usar
   `node tests/parity/region-live-web.cjs`.
3. `node tests/parity/region-origin-view-check.cjs --probe` compara apenas os dados.
   Para o navegador acrescentar `--web-samples` com o mesmo filtro. Trocar `--probe` por `--measure` para
   produzir os pares e inventariar diferenças sem aceite. A omissão de ambos exige zero diferenças de imagem.
   Uma regressão bloqueia este componente. Preservar o anterior em `076254d` com seus limites.
4. Próximas provas, alvos do cubo atrás do rodapé, foco e ordem de sobreposição, comandos da linha do tempo
   e saída pela tecla Escape na janela. Manter PWA e desktop atuais.

SHA-256 da referência, comparativos DX12 e web e módulo WASM

- `c185636b6df9c9094074e7907e472bf913cd837b43008585ea386712dfa3735e`
- `520714e625312bf62e9a91ef614a1780bdfe2e889ad3054536a5c758fefef1ca`
- `2d32bbb64e7783cd406b680d5de0a2c69a0fc8e8f409ada11ccfdbb8804a947e`
- `77f404e39de9861073afc5fd2bdce86a635512c44c123525127b9ea0698c5d10`

## REG-ZERO-15 · Cubo, Home e barra sobreposta

- [x] 15a. `node tests/parity/region-origin-cube.cjs --probe portrait` verifica sem gravar.
  Sem argumentos registra os três perfis. `src/ui/workspace.css` e `src/ui/tablet.css` posicionam o cubo
  no grupo externo. A barra do tablet intercepta o centro de Home e da face Direita. Superior e a faixa
  exposta de Home funcionam. Nem as duas recusas, nem a execução de Superior e Home marcam edição de câmera
  ou revisão do projeto, conforme os eventos de `app.js` 3168–3170 e 5526.
- [x] 15b. `view_cube.rs` recebe as áreas sobrepostas separadamente e mantém as partes livres clicáveis.
  `timeline/origin.rs` usa a orientação da mesma cena e redesenha o bloco após a escolha.
  Em run-32 o teste local do cubo passou, mas a comparação com o aplicativo falhou nos dois tablets.
  O toque sobre a face Direita escondida caiu 2 px acima do botão Cancelar e encerrou a seleção no porte.
  Em paisagem a borda esquerda do cubo passou de 909 para 593 px. A referência permaneceu em 909.
  Corrigido em `stock_picker/hint.rs` e `press.rs`, exigindo pressão e soltura no botão. Mantidos
  teclado, cancelamento e bloqueio com dois dedos. A guia de toque não é um segundo controle.
- [x] 15c. Windows, dois testes dirigidos de view_cube e dez de stock_picker. Run-34 DX12,
  84 + 126 + 126 valores iguais. Run-35 Edge WebGL2 em retrato sem adaptador, 126 iguais.
  Total 462 em 22 estados. Medidos posição e tamanho, foco, contorno, câmera, projeto, cálculo,
  seleção. Tempo, posição, pausa, contato e estoque preservados. SHA-256 das 82.944 alturas conferido.
- [ ] 15v. Superior e Home têm respectivamente 266370/327407, 455181/514669 e 348062/471328 pixels
  divergentes em clássico, paisagem e retrato DX12. Em retrato WebGL2 são 347948/471479. Nenhum aceite visual.
  O ensaio não abrange todas as faces, pinça, tamanhos intermediários ou dispositivos físicos.
- [x] Reiniciar, Tab até o progresso e End com a seleção aberta em REG-ZERO-16.
  Se houver regressão retirar a integração do cubo do ensaio isolado. Último estado anterior em `f8ad5b9`.

Repetir a preparação de 14 com OFICINA_LIVE_PICKER=cube. Antes de executar a bancada usar
`node tests/parity/region-origin-cube-check.cjs --prepare`. Gera somente rótulos dos passos e posições do ponteiro
relativas ao recorte, sem orientar a câmera ou fornecer resultados. Repetir o comparador após a execução
com `--probe` e depois `--measure`, acrescentando `--web-samples` na web. Sem ambos exige zero diferenças.
Os exemplos de teste são `live_assembly/origin/cube.rs` e `region-origin-cube-web.cjs`.

SHA-256 da referência, dos relatórios DX12 e web e do módulo WASM usado em run-35

- `879f932acf76b7c8ef2ef128668604de8106c22ec6e5fdef42302404fda9b29f`
- `1e1cc88ab299b5e624825d9ace605e5512d86c10e49b9c0648bb5403abd5c7aa`
- `fe3cd24dfea73af72b272a9a8d724f03e4b712d574b03f9f4fc32ba95e636ad0`
- `93caab85895a796f44962814a72e83231be7a23dbabadd902591c960e57448f2`

## REG-ZERO-16 · Reiniciar e voltar à primeira pausa durante a seleção

- [x] 16a. `region-origin-timeline.cjs` registra o aplicativo portátil da mesma revisão, idioma, escalas,
  perfis e peça de 14. End → pausa → Definir zero → Reiniciar → Tab (velocidade) → Tab (reposicionar)
  → Tab (progresso) → End. Não reconhecer colisão. O estoque passa de revisão 3 a 4 e 6,
  retorna ao mesmo contato em 7,489671661366022 s, com a mesma posição, volume e SHA-256 de 82.944 alturas.
  Na seleção, a revisão do projeto 4 muda para 5 apenas com o input do progresso (`src/app/app.js:5525`).
  Versão do cálculo 7. No tablet tocar o centro do progresso encoberto entrega pointerdown e click
  à barra, retira o foco e não produz input, edição, retomada ou nova remoção.
- [x] 16b. A mesma instância de Player publica a nova cena da seleção após mudar o material.
  `native/ui/examples/detail_support/timeline/{origin,transport}.rs` e `timeline.rs` mantêm relógio e
  atualização compartilhados. A barra de `stock_picker/hint.rs` não acrescenta uma parada de Tab.
  O primeiro toque vazava pelo teste bruto de posição em `native/ui/src/timeline/progress.rs`.
  Run-37 Edge mudou o projeto de 5 para 7, run-38 DX12 de 5 para 6. Impedir só o início de gesto coberto,
  preservar arrastes iniciados fora e acesso pelo teclado. Regressão dirigida com o mesmo toque.
- [x] 16c. Run-39 DX12 nos três perfis e run-40 Edge WebGL2 em retrato sem adaptador WebGPU.
  19 observações, 1.197 valores exatos e 171 textos iguais. Grade verificada também durante o foco.
  Run-41 Cancelar, reabrir e escolher em retrato, 99 medidas e alturas iguais. 10 testes stock_picker passaram.
- [ ] 16v. Sem aceite visual. Reinício/segunda chegada à primeira pausa, pixels diferentes em todo o recorte
  sem alinhamento ou máscara, 303752/313592 clássico, 496928/500151 paisagem, 452128/457360 retrato DX12,
  452075/457471 retrato WebGL2. Faltam abas, dados do bloco, tipografia, fundo e contorno de foco fiel.
  Neste ensaio sem extensão do percurso, o texto de estado de Continuar é medido, mas o botão não é
  desenhado na pausa. Conferir separadamente com movimentos e ticks reais. Sem validação de tablet físico.
- [ ] Próximos, retomada com seleção e Escape no aplicativo. Ver a precedência na Lateral em 17.
  Para isolar regressão retornar ao recorte `614a6a9` na experimental, sem trocar a versão de uso.

Reprodução em pastas vazias. Executar `node tests/parity/region-origin-timeline.cjs` (sondagem sem gravação com
`--probe`). A pasta de referência é `region-origin-timeline-touch/reference`. Seguir o preparo de 14 com
`OFICINA_LIVE_PICKER=timeline`, sem entrada pré-gravada de teclas ou resultados. Em cada perfil do teste
`live_assembly/origin/timeline.rs` ou `region-origin-timeline-web.cjs`, selecionar OFICINA_ONLY e executar
`node tests/parity/region-origin-timeline-check.cjs --probe`, depois trocar por `--measure`. Na web incluir
`--web-samples`. Sem os modos de medição, o comparador exige zero pixels diferentes.

SHA-256 da referência, relatórios clássico, paisagem e retrato DX12, retrato web e módulo WASM

- `472799abc74d487f29aa9e37d9a8ddd040d4a3920f571d2f2c1d816d52b58dba`
- `250f474be327793188437ce0a96e06e977669950885edde0802156b88e8c8611`
- `65783a79f68066bb0fc8c239dde2c5022aa4ecfc6b1f4c5cd0638c2b6cbf7eb1`
- `9e7de876810357f2725cee0b79659b2c89b227e289e5b27b97d62c205c26624a`
- `3753c1b6a817ebca7ff23de1a13c6a6e28247050ac37dcf2ec1524aba0947cbb`
- `2030c5434bb26a176d3016e4f923b9db3a17e4026f53b717624e8d434a448315`

## REG-ZERO-17 · Precedência na Lateral

- [x] 17a. `region-origin-side.cjs` mede no app em execução a pilha de botões, alvo no centro exato e arredondado,
  novamente após hover no clássico, pointerdown e click confiáveis. Mesmo caso do item 14. Definir zero → Lateral
  → centro coincidente. A orientação usa -workAxisAngle() em `src/app/app.js:3168`. Para X+ o sinal de -0
  é preservado no WebRunner e representado por 0 no JSON. Campos de passes/pontos da referência exibem “—”.
- [x] 17b. As 18 alças se projetam em seis centros. As de topo 6, 7 e 8 prevalecem sobre 0–5.
  As três colunas de base estão cobertas no clássico e em paisagem. Em retrato apenas a central está coberta.
  O clique no centro de topo 1 escolhe 7, G54 (36, 72, 0) no clássico e em paisagem. Em retrato o toque em
  base 2 escolhe 8, G54 (72, 72, -14.53082010059234). Revisão do projeto 4 → 5 → 6 e cálculo 7 → 8.
  Seleção encerrada, simulação anterior invalidada. O teste do legado confirma também foco, mensagens e comandos
  bloqueados. A bancada termina com a invalidação. Não afirmar equivalência da tela seguinte.
- [x] 17c. Run-42 DX12 e o mesmo WASM de run-40 sem recompilação em WebGL2 retrato. 496/496 valores
  iguais, incluindo as caixas, alvos dos 18 centros por perfil e posição após o comando real.
  Comparar a pilha obtida pelo DOM com o hit test do Rust no Windows e com movimento do ponteiro no navegador.
  Em cada perfil um só ponto foi efetivamente aplicado. Nenhuma mudança de produção nem de regra G54.
- [ ] 17v. 339842, 518707, 487351 e 487402 pixels diferentes na Lateral, respectivamente. Sem aceite.
  Ainda faltam bordas, prioridade de teclado sobre alça encoberta, caneta física e painel após a escolha.

Reproduzir em diretórios novos como em 16, usando `region-origin-side.cjs`, `OFICINA_LIVE_PICKER=side` e
`region-origin-side-check.cjs`. Em 40 os nomes exclusivos `*-side.absent.*` preservam a prova de 16.
Em caso de regressão, manter o bloqueio de 17 e isolar a mudança após `fb94324`, sem mexer no legado.

SHA-256 de referência, DX12 e web

- `e5d9639faf2a61ada5efcaf41829fd15ee244b2d022c52efdd01d83b63619f74`
- `2f79002a6405a65158d4d6c4703eead78cceba2ac1b6512abdc9f72610006d18`
- `646e31e443b7f15f606e6bc3d88551fc40923eda7fc1e726a6179aac4e5b108a`

## REG-ZERO-18 · Uma retomada durante a seleção do zero

- [x] 18a. `region-origin-resume.cjs` na referência portátil. Mesmos perfis e peça. Após End e Definir zero,
  o centro exposto de Continuar recebe um único clique ou toque confiável a 1×. O monitor reconhece o primeiro
  contato, sem remover nada no clique nem no primeiro tick. No segundo contato a haste para a simulação.
  O seletor continua aberto, projeto 4, versão 7, câmera inalterada, foco em sim-play. Tempo de máquina
  7,489671661366022 → 7,4982166516395585 s. Volume 151,88275602121587 → 153,45110145701534 mm³.
  Fração do segundo contato 0,12362386433683792. O reconhecimento não persiste.
- [x] 18b. A extensão de movimentos de `region-resume` só entra após conferir todo o trecho comum de 27 segmentos.
  Mesmo bloco, G54, perfis lineares 3–30. O arco 31 fica excluído. Os tempos de animação são desta nova captura.
  O código em `timeline/origin.rs` e `web_player.rs` encontra o único Player durante a transferência ao rascunho.
  `live_assembly/origin/resume.rs` e `region-origin-resume-web.cjs` enviam entradas reais por posição,
  amostram o relógio manual e encerram na segunda pausa. Não autorizam outro avanço.
- [x] 18c. Run-43 DX12 nos três perfis e run-44 Edge WebGL2 retrato com adaptador WebGPU ausente.
  Nas duas pausas estabilizadas, 8/8 estados com 36 números, 9 textos por estado e hashes das 82.944 alturas
  iguais. A medição inclui botão, painel, câmera, foco, seleção e reconhecimento. SHA-256 do segundo estoque
  `0330f54f7315eef105f710c9066b1587890f61a9a397fb59b8202ca6796397d7`.
  Run-45, controle de regressão do mesmo módulo em Edge WebGPU clássico, fora do seletor.
  Cenário original `OFICINA_LIVE_RESUME=1`, 4 amostras de `region-resume-ui.cjs` e os dois hashes iguais.
- [ ] 18d. **Publicação intermediária divergente**. Na captura do clássico e paisagem o alvo avançou a
  7,589671661366022 s enquanto o estado publicado manteve posição, revisão e estoque por mais um quadro
  com “Atualizando material…”. A bancada síncrona já publicou a segunda pausa. Em retrato não houve essa espera.
  O comparador conserva os desvios por índice, inclusive de alturas. Não enviar ticks depois da parada.
  `simulation.js:631–653` e `stock-frames.js:49–71` permitem que a reconstrução do cursor ceda por orçamento.
  A causa do quadro específico exige telemetria de recomposição. Nunca atrasar um perfil por regra fixa.
- [ ] 18e. A posição vertical do botão e da faixa durante a publicação do clique e da pausa antecede
  o reposicionamento por ResizeObserver (`simulation-timeline.js:65`). Diferenças de 14 px no clássico e
  28 px nos tablets entre publicação e posição estabilizada. Não confundir o DOM transitório com imagem apresentada.
  O comparador mantém ambas. Pixels diferentes primeira/segunda pausa, 310754/310761, 495419/495418,
  454905/452628 no DX12 e 455011/452734 na web. Sem aceite visual ou de tempo real e sem cobertura do programa inteiro.
- [ ] Próximos, medir a recomposição com orçamento e a interrupção sem fresagem duplicada, depois Escape no painel.
  Recuar o ensaio à seleção de `eae0fed` se a retomada violar pausa, estoque ou foco. Manter as demais provas.

Usar diretórios vazios como em 16, com `OFICINA_LIVE_PICKER=resume`. Após a preparação de `region-live-check.cjs`,
executar `node tests/parity/region-origin-resume-check.cjs --prepare`. Rodar o teste live_assembly ou o WebRunner
e o mesmo comparador com `--probe` e depois `--measure`, na web incluindo `--web-samples`. Sem modo de medição,
exige também as publicações intermediárias e as imagens. Sondagem e medição não concedem o aceite.
Para recapturar o oráculo usar `node tests/parity/region-origin-resume.cjs` em diretório de evidências novo,
sempre mantendo os originais e verificando hashes antes de vincular outras capturas.

SHA-256 de referência, DX12, web e módulo WASM

- `69cead8cef51b02132571445aa1e45750afc501b51c4187b41610567faf8b0c9`
- `5fc153dd90fe7271749b4ff330e736247ed54d013281e500140456ba803cfaaa`
- `864f1a4297ce5ebcd1546c68be1789b0d7c919e52be0aba6ef4f2e3b9cc4b34f`
- `70cc9c5b0fb3bb3b89dcbe11478d91e64732e87831d58a5f8e3b502fa3e4a2a1`

## REG-ZERO-19 · Reconstrução do cursor e estado pendente

- [x] 19a. `node tests/parity/region-origin-rebuild.cjs` cria três simulações isoladas a partir do primeiro
  contato da montagem do item 18. Na revisão fe9df17, restaurar o quadro deixa o cursor por reconstruir
  (`simulation.js:620–653`). Sem limites ocorre novo contato. Com 1 segmento ou orçamento zero a primeira
  chamada devolve false, recompõe até o índice 1 e conserva o material, alerta, tempo e posição. O alvo
  7,589671661366022 s é mantido. Liberando o restante, as três vias convergem ao segundo contato do item 18
  nos três perfis sem alterar a instância visível. Experimento controlado, sem atribuir a causa do tempo real.
- [x] 19b. `DetailPlayer::cursor_yielded` consome o relógio do host sem receber o estoque.
  `DetailSeek::checked_target` aplica a mesma proteção de prefixo. `detail_readout` conserva a indicação
  de contato durante “Atualizando material…” e usa o limite do aplicativo. 8 testes detail_player passaram,
  inclusive espera repetida, pausa, reinício e recusa além da cobertura. Passaram também os recortes
  detail_readout, detail_seek, playback_target e os 10 casos originais de `simulation/stock-frames.test.mjs`.
- [x] 19c. Run-46 clássico DX12 e run-47 paisagem WebGL2. Para repetir, seguir 18 em destinos novos com
  `OFICINA_ORIGIN_REBUILD=1`. O teste injeta uma cessão do cursor no primeiro avanço após estabelecer a base
  de tempo. Sem calibração por perfil. As cinco amostras de cada execução conferem em relógio, contato,
  foco, posição, volume, revisão, mensagens e hash do estoque. Somente os dois Y transitórios em cada direção
  de troca de altura diferem. Pixels diferentes 310754/310761 e 495390/495386. Sem aceite visual.
- [ ] 19d. **O marcador .yield impede aceitar o ensaio como execução automática.** Repetir 18 sem a variável
  ao integrar o serviço de reconstrução real e o descarte de respostas tardias por geração. Nenhum ajuste de
  relógio por plataforma. Em caso de falha isolar o recorte após `9051f54` e preservar os registros sem espera.

SHA-256 de referência, DX12, web e módulo WASM

- `1357b80e8bfca147aa0c70ab4680857b2204b05d1a195de14a19cfcc31246c36`
- `df1a7ee1dcace5a6676a5b303671445580ef91a6d5a25711f76ff6fe5d7ce471`
- `f39fdf25cc68b196bef9b3e59b7cfbc224d6eaeaccc11110cff2b960a5377469`
- `a364ee18b89b41344ed058bf53b4794cd17714398fffde1adc33292a74775fd0`
