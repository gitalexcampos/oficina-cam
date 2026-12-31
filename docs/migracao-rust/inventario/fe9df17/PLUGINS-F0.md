# F0 · Biblioteca de plugins na web

Referência de #131 em `fe9df17bdc9875d3366f924650b79fb10d4da0c5`. Evidência do comportamento de origem, com aceite nativo pendente.
O aplicativo exibe v0.100.2. O controle é o build local do SHA, independente de distribuição pública.

## Como reproduzir

Partir de `site/` gerado por `npm run build` no SHA indicado. Com `playwright-core` acessível ao Node e `CAM_BROWSER` apontando
para o Edge, executar `node tests/parity/plugins.cjs` na raiz do worktree isolado. O teste confere a referência de
`src/`, `scripts/build/` e `tests/helpers/plugin-fixture.mjs`. Usa o padrão de `tests/browser/plugin-ui-browser.cjs`.
Cada tamanho abre um contexto descartável com idioma pt-BR e a tela inicial real. O roteador só entrega o HTML e módulos
locais de plugins na origem fictícia `https://oficina.invalid`. Bloqueia service workers e demais destinos.
A seleção de arquivo usa o seletor disparado pelo botão, com bytes sintéticos entregues pelo Playwright.
A prova é deliberadamente inválida. A execução não instala pacotes e não consulta o catálogo.

Hospedeiro Windows com Microsoft Edge headless 159.0.4402.78 e Playwright 1.66.1. Escala 1, página em português.
Clássico C 1440×900 com mouse. Tablet H 1024×768 e V 768×1024 com toque emulado.
A rota parte de `#startup-continue`, passa por `.touch-more>.touch-trigger` no tablet e segue por
`#app-settings-button` → `#tab-plugins` → `#panel-plugins`.
A aba depende da origem em `src/ui/workspace.js:87–96,277`. O botão de tablet vem de `src/ui/tablet.js:145–191`.

## Estados observados nos três tamanhos

Cada linha corresponde a uma captura por tamanho. Os IDs ROT e EVT remetem ao inventário congelado, fases F3 e F10.
Os números de linha abaixo referem-se a `src/plugins/plugin-settings.js`.

| Estado | Evidência observada | Referências |
|---|---|---|
| 01-empty | Geração 0, nenhum plugin, modo seguro desmarcado e Ver catálogo habilitado, sem clicar. | L310–340 · ROT-F3389DEF425D |
| 02-safe | Marcar modo seguro salva a geração 1. Desmarcar leva à geração 2. | L317–318 · ROT-50A5284E95BD, EVT-63E4A73765AC |
| 03-offline | Em offline a consulta fica desabilitada e surge o aviso de conexão. Reconectar remove o aviso. | L327–337 e eventos offline/online · ROT-F3389DEF425D |
| 04-extension | Escolher invalid.txt rejeita a extensão com format. | L298,321–322 · ROT-5D04E94163AF, EVT-663C5B335849, ROT-C9C38CC60AD2 |
| 05-empty-file | Arquivo .ofplugin de zero bytes rejeitado com limit. | L298 · ROT-BC5C9CCD42CA |
| 06-encoding | Byte FF em .ofplugin rejeitado como UTF-8 inválido com format. | L299–301 |
| 07-review | Pacote sintético assinado Inspection 1.0.0 abre revisão de editor externo, autorização desabilitada. | L246–274 · ROT-B2DDFA15F222 |
| 08-selection | Selecionar invalid.txt como prova habilita o botão. O conteúdo ainda aguarda verificação. | L258–275 · EVT-6540E9451BA0 |
| 09-rejected | Acionar o botão rejeita o texto inválido antes de instalar. O anúncio usa status com aria-live polite. | L13–29,266–272 · ROT-7BF08FB7D482 |
| 10-cancel | Cancelar remove a revisão e mantém a mensagem de erro. Nova seleção começa sem prova e com autorização desabilitada. | L292–307 · ROT-0D178C989B76 |

As 30 observações mantiveram zero registros e zero editores, sem índice carregado. O único worker observado em cada contexto foi
`plugin-verifier-worker.js`. Nenhuma requisição externa foi observada pelo roteador. Nenhum erro de página.
A mudança de geração do modo seguro é local ao perfil temporário. As rejeições não alteraram a geração 2.
Após a rejeição, a permanência do erro ao cancelar é comportamento da referência. Não se alterou o aplicativo.

## Comparação e limites

Conferir em cada tamanho a ordem, o texto, a árvore de acessibilidade, o foco, a disponibilidade dos controles, o painel e o recorte.
A aba começa com foco em `tab-plugins`. Depois de alternar o modo seguro, o foco passa a BODY.
Nenhum painel excedeu sua largura em mais de 1 px CSS. O teste registra a caixa de cada controle e se o centro recebe o toque.
A rolagem para a revisão em H deixa os controles iniciais acima da área útil nos estados 07–09. Em C, ao revelar a mensagem
no estado 09, os botões finais ficam abaixo da área útil até rolar. O cancelamento foi alcançado nas três execuções.
O teste usa rolagem automática do Playwright. A verificação de deslocamento manual por dedo permanece pendente.

Ficam pendentes a instalação e execução de plugins, editores confiáveis, configurações, revogação, atualização, retorno de versão,
o catálogo populado e sua persistência, a PWA instalada, Tauri, outros idiomas, diálogos nativos, teclado e tecnologias assistivas,
toque e caneta físicos em Android e iPad e a comparação de aparência e comportamento com Rust. O estado offline cobre a reação
da aba à perda da conexão depois de aberta. Não comprova o arranque offline.
A expansão futura exige preservar os bloqueios de confiança e de acesso, sem transformar esta amostra em aceite da família inteira.

## Integridade

Evidências locais em `artifacts/131/plugins/`. O manifesto inclui controles, foco, mensagens, acessibilidade, ambiente,
volumes de rede e SHA-256 dos 17 recursos carregados e das capturas. Cada hash abaixo identifica os bytes desta coleta.
Uma execução futura deve comparar também o estado e a imagem, pois o identificador de integridade sozinho não mede paridade visual.

SHA-256 de `site/index.html` · `819b8ed7982ddb8c8aecaf071e96e92c6c601c5bba223d138b688371cc0f8b00`

SHA-256 de `manifest.json` · `890119ff1a8bb46a34f0be281a98230f70c8aa854a888bd34650b10ad938353c`

| Captura | SHA-256 |
|---|---|
| `classic-1440x900-01-empty.png` | `70ca7faaa2a1c24904ae64b730b79aff286a17d26782a91e64f17935f9228e1e` |
| `classic-1440x900-02-safe.png` | `5c61501bcfddf5a39014a5843f55c6405b0aecf27cac965c05033340a317e90b` |
| `classic-1440x900-03-offline.png` | `961aaa864fed7167c96a9ae100e2b0cb04153aae4fc28bb1cb0540644227987d` |
| `classic-1440x900-04-extension.png` | `2dfbfe0c8ce8996d981a9ebe5d80adc4b97b5d507597cb599b865e11b35bc30c` |
| `classic-1440x900-05-empty-file.png` | `993f9676477f93b602859d4ba20e5618491823e8ce242450313d1f04c25de690` |
| `classic-1440x900-06-encoding.png` | `2dfbfe0c8ce8996d981a9ebe5d80adc4b97b5d507597cb599b865e11b35bc30c` |
| `classic-1440x900-07-review.png` | `a047f0333f39202f76d08549a1894fc3c74a5f542cfe60fe3684547c360e0c0b` |
| `classic-1440x900-08-selection.png` | `b1940bc8dff5546155e0442a8068236d92c0844dfecf6c4b8fa1797dda0c5f82` |
| `classic-1440x900-09-rejected.png` | `9fa983c7823f37bce34ab95abdec6d048e5d1c267589845f0dae362b5607e1f1` |
| `classic-1440x900-10-cancel.png` | `443eca988ea9774625f7681af16bafb215e607dbda5b22c6c5dfa2b68f9b9b7c` |
| `tablet-1024x768-01-empty.png` | `ef2a9579028ac70fd5ec92f00d7c17065d76cdc15f6604e29ab713de4a8b1873` |
| `tablet-1024x768-02-safe.png` | `09034fa8dabadc4792e483104a423daf2fb8063c22d467c6e856725044dc646d` |
| `tablet-1024x768-03-offline.png` | `28da5c0d24f20146c2a8c5a812a462781bf4b33a03415ee0d7f0e55e87ec11f8` |
| `tablet-1024x768-04-extension.png` | `31f4516a5e6dd3cbd3ecf36075354f0b0049b7196ca64273bd8910fd1b4ef39a` |
| `tablet-1024x768-05-empty-file.png` | `e20089e7ed055ca941743d12e6f5b9ec9a5608952516b3c51c00517631808f7f` |
| `tablet-1024x768-06-encoding.png` | `31f4516a5e6dd3cbd3ecf36075354f0b0049b7196ca64273bd8910fd1b4ef39a` |
| `tablet-1024x768-07-review.png` | `ddba79b7281445781f93e29321d44ac891740b47910be3384a826fe250230f0f` |
| `tablet-1024x768-08-selection.png` | `d6359664bd667993a4a8b567cc718680c17900727e59b6e0d2ca0690a959dee3` |
| `tablet-1024x768-09-rejected.png` | `61ddc350ed0958f2258b13e3d4e17e0ef931237b78aa827112faabd8c334b597` |
| `tablet-1024x768-10-cancel.png` | `54261985545ae868e561dd3dae12dca53231c9984bfe362898caf1c950725b2e` |
| `tablet-768x1024-01-empty.png` | `e270de29d2913f84ad2b99ffd5c296a7c79c7524747049c2e2a72a5089b39937` |
| `tablet-768x1024-02-safe.png` | `e60f5cc3a7bda8ab4b3564343ead5daab59fb3e8c7a8c732816b5759dcea1ce4` |
| `tablet-768x1024-03-offline.png` | `a8b43975e8635419da01d798111f49ab290572573f7e55291d10761f77b6f4c0` |
| `tablet-768x1024-04-extension.png` | `da0948fc79f960e713175bdcfd81e78f0bfd4bb848fd5e152633181963e2325d` |
| `tablet-768x1024-05-empty-file.png` | `25e94cf32721064b460c2e7f7a07984bffe077abf9cb63efe746b1b1be07ff1b` |
| `tablet-768x1024-06-encoding.png` | `da0948fc79f960e713175bdcfd81e78f0bfd4bb848fd5e152633181963e2325d` |
| `tablet-768x1024-07-review.png` | `eccdf533fc528bc68d8d3751267b9e9cfd768053021f7187f21dbbd897b3fda7` |
| `tablet-768x1024-08-selection.png` | `192f732b0d8f5cfee6f0031c26a13703455c18f26846e9038993585f7d6ff4f3` |
| `tablet-768x1024-09-rejected.png` | `c6c9112ae5c166b0585aeed025938230b37f270e07e18cf0785e6c9ac94f11cf` |
| `tablet-768x1024-10-cancel.png` | `1cabc5e74b4251d63f0f2bd482839e37d5b25441ee6ddc1ab4f9444d2b3d1cac` |
