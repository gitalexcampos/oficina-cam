# F0 · Importar modelo, escolher unidade OBJ e filtrar componentes da máquina

Referência [fe9df17](https://github.com/gitalexcampos/oficina-cam/tree/fe9df17bdc9875d3366f924650b79fb10d4da0c5) da issue #131. O build portátil local exibe v0.100.2. A identificação reproduzível é o SHA do código e do artefato abaixo. **Evidência de referência em três tamanhos. Aceite nativo pendente.**

## Vínculos e resultados

| Registro em [CONTROLES-F0](CONTROLES-F0.md) | Rota da referência | Resultado observado |
|---|---|---|
| [AUD-MAP-F417C0EBE116](PENDENCIAS.md#L130) · [UI-A95ADA5BD502](Campos-01.md#L21) | Início → Importar modelo → `startup-model-file` | O botão disparou o seletor com o ID esperado, oculto e com .obj em accept. Sem arquivo, o aplicativo permitiu repetir e exibiu o aviso de cancelamento. Com o OBJ, a tela inicial fechou e o seletor de unidades recebeu o foco. |
| [AUD-MAP-51ACE9755FFA](PENDENCIAS.md#L181) · [UI-35DE14918BE5](Campos-01.md#L188) | Unidades do OBJ → `obj-source-unit` → Cancelar ou Importar modelo | Seis opções em ordem, contando a opção vazia. Sem unidade ou acima do limite, confirmação desabilitada. Cancelar manteve as dimensões exibidas do exemplo. Em novo contexto, confirmar cm importou o prisma de 40 × 30 × 10 mm com 12 triângulos. |
| [AUD-MAP-8AD6A6DE99EE](PENDENCIAS.md#L195) · [UI-F18EFC2ABB83](Campos-01.md#L381) | Começar sem salvar → Máquina → Modelo 3D → importar GLB → `mm-search` | Quatro componentes. O texto ` mEsA ` retornou só Mesa. Após selecionar Mesa, `xyz131` não retornou linhas. Limpar o texto com Ctrl+A e Backspace trouxe as quatro linhas e manteve Mesa selecionada. Limpar seleção removeu a marcação. Cancelar fechou o editor sem salvar. |

O caminho até Máquina muda com o modo, conforme [workspace.js](../../../../src/ui/workspace.js#L336). No clássico, usar Configuração → Máquina. Em tablet, usar Mais opções → Biblioteca → Máquina. Uma primeira tentativa usou Configuração nos tablets e expirou à espera da aba. Corrigiu-se o roteiro de teste. As pastas locais de ensaio `probe` e `baseline` ficam fora do conjunto de referência.

No [início](../../../../src/app/startup.js#L60), [seleção de arquivo](../../../../src/app/app.js#L5272), [diálogo OBJ](../../../../src/importers/obj-import-ui.js#L14) e [filtro](../../../../src/machines/machine-editor.js#L268), comparar o contexto e o estado, além da aparência. As três execuções registraram o seletor de unidade com 378 × 38 pixels CSS no clássico e 378 × 44 nos tablets. O campo de busca mediu 330 × 33, 330 × 40 e aproximadamente 317,36 × 40, respectivamente. Em retrato, quatro linhas voltaram ao layout após limpar o filtro, mas apenas parte delas coube na área visível da lista. Conferir rolagem separadamente.

## Reprodução e integridade

Na raiz da worktree, com o portátil já construído, usar Node v24.21.0, Edge 159.0.4402.78 em modo headless e o playwright-core de `artifacts/test-tools/node_modules`. Definir NODE_PATH com o caminho absoluto desse diretório e CAM_BROWSER com o executável do Edge. Executar `node tests/parity/startup-machine.cjs repeticao01` com um rótulo inédito. O [teste](../../../../tests/parity/startup-machine.cjs) usa contexto descartável por cenário, arquivo local, offline, português do Brasil, documento pt e DPR 1. O ensaio de referência usou o rótulo `reference`. O teste compara os fontes sensíveis ao SHA antes de iniciar.

| Artefato | SHA-256 |
|---|---|
| portable-output/Oficina-CAM.html | `39e525bd1a78416901a07609ec672aab43c4a3d38dc052c4bd66b210e4e03d49` |
| Prisma131.obj, prisma sintético com lados 4, 3 e 1 | `d6b8e2b6a749e2143bf04edc198c09fdb3689a328fe5818ae56a83612d172d53` |
| Router131.glb, [gerador do projeto](../../../../tests/helpers/machine-glb.mjs#L2) | `19cba42373452c0a6e7f6650d1d7935106779fc659e753aa48ed54b7f1b05269` |
| report.json da execução | `1c7665ad1df25321e5aeb3e51dbd153aa3d3b2360937ab4e42bedfdcb1a90cd2` |

O registro local `artifacts/131/startup-machine/reference/` contém as duas amostras sintéticas, report.json e as trincas por imagem. Usar o mesmo nome-base com extensão `.png`, `.json` e `.aria.txt` para consultar captura, medições e árvore acessível. O hash de cada imagem foi recalculado, comparado ao relatório e ao JSON individual, com dimensão do PNG verificada. Nenhum erro de página registrado nos três contextos de tamanho. ID vazio de foco aparece como traço e não identifica o elemento ativo. O foco imediatamente após seleção vazia variou entre ensaios. Repetir esse ponto antes de fixar uma expectativa de foco.

## Limites

O teste força o caminho de arquivo HTML ao remover showOpenFilePicker só no contexto descartável. Playwright responde ao seletor com bytes locais ou lista vazia e seleciona opções por selectOption. A confirmação e o cancelamento são cliques ou toques emulados. A busca usa teclado emulado. Esses dados não comprovam o seletor nativo do sistema, o teclado virtual, a caneta, a PWA instalada, WebView2/Tauri, Android ou iPad físicos, tecnologias assistivas nem o futuro port Rust. Faltam ainda nova versão vinculada do modelo OBJ, limites exatos da escala, arquivo corrompido, árvore de componentes agrupados, rolagem física e comparações de regressão visual e funcional na candidata. Nenhuma alteração na geometria de produção, cálculo de usinagem ou exportação de NC foi exercitada.

## Registro das 48 imagens

### 1440 × 900 · mouse

| Imagem | Estado | Foco por ID | SHA-256 do PNG |
|---|---|---|---|
| classic-start.png | Início e botão Importar modelo | startup-continue | `5823f2cc08f126d858d7e5c0da050d7ebde4fade1dda83b04310e4cdd9fd0fea` |
| classic-empty-picker.png | Seletor devolveu lista vazia | — | `b843c0264e2eb2d01e8ea325e9a3720ea1d845fa79a20cc4f5301970b675129a` |
| classic-unit-empty.png | Sem unidade, confirmação bloqueada | obj-source-unit | `a47cb5adfbc3abcf2098a0f0a302cdc26ed1c0712f801ea36a48f3c3e92b47d4` |
| classic-unit-mm.png | 4 × 3 × 1 mm | obj-source-unit | `9ce779e98908eac6917a4b8bdf3a328b5d98549b2488bec53f7fc1910bb5e723` |
| classic-unit-cm.png | 40 × 30 × 10 mm | obj-source-unit | `c4806bb574340db43f371631315f5d878a83476a1c76b9393ec6cadde09c452c` |
| classic-unit-m.png | 4000 × 3000 × 1000 mm, bloqueado | obj-source-unit | `0282cf83ab3540fc16735e9086870f044a748f997d9bef57f6a0edbc3b59efed` |
| classic-unit-in.png | 101,6 × 76,2 × 25,4 mm | obj-source-unit | `1c2099f029239b45670014d3062fc5f943ab09a4a38bf616ef7363b8d83fc3d4` |
| classic-unit-ft.png | 1219,2 × 914,4 × 304,8 mm | obj-source-unit | `e6fcd0775e3956d9efc320626bd0dbe6774673f8dba047ad83ce236e241dc117` |
| classic-unit-cancel.png | Retorno ao exemplo | — | `040013abf8898caa0d8e8d1f21a1a2180df01de851fb72340f785dd6538ea699` |
| classic-imported.png | Prisma em cm confirmado | — | `3ccd419bd3afdc587595bc5337823c4193d99626b7c4ddb5c85124dbbe5bef57` |
| classic-machine.png | Seção do modelo da máquina | mm-title-section | `a678c53d2cc10d29e3adce14b9d1aaa1e66fb1650fd9b9e194970fbf001711a5` |
| classic-parts.png | GLB com quatro componentes | mm-fit | `2e53a1af58476a23e6ef72ae432c0b7435e7f852afcf3cacf06ff0df0c2e1830` |
| classic-filter-one.png | Busca com espaços e caixa mista | mm-search | `485bef4dcfe610603b38f26ea5879368e4f97035ef2c252df6499607d0ffc48a` |
| classic-filter-none.png | Nenhuma linha, seleção mantida | mm-search | `7e4bc2acbb72549d29b0061a84d379a06eceff5e79b18989780429aac973da88` |
| classic-filter-reset.png | Quatro linhas, Mesa selecionada | mm-search | `7e8e013cc7c489e6f2f53a81d28da9a4b10128babba722e0f5c8e07646b22720` |
| classic-machine-return.png | Retorno após cancelar | — | `88c314f5e743b68a52497bc91cf788763287b99dac3c4a3a7cb8f0c1fe42bd16` |

### 1024 × 768 · toque emulado

| Imagem | Estado | Foco por ID | SHA-256 do PNG |
|---|---|---|---|
| tablet-start.png | Início e botão Importar modelo | startup-continue | `22bb37e301903a74b4b88fc1bff1b525c6876d864f7ae82f12e2d460d12ebb4e` |
| tablet-empty-picker.png | Seletor devolveu lista vazia | — | `d971c9288ca01172095b57f9e70d051525dda0ec639f49abecaa1ae761c4ce60` |
| tablet-unit-empty.png | Sem unidade, confirmação bloqueada | obj-source-unit | `155850d56450b146923f9723ccba11bc0d2d1b8d72cc1321a743f8409d114f7d` |
| tablet-unit-mm.png | 4 × 3 × 1 mm | obj-source-unit | `1af71fd223dfe01968df1465082dcc8271a53881572ac61705ad76135b7e7bcf` |
| tablet-unit-cm.png | 40 × 30 × 10 mm | obj-source-unit | `ff8a015b2c05b9a2d152cb113d8ea6a3de1a0c857c1884fb7022e7664f1fb06a` |
| tablet-unit-m.png | 4000 × 3000 × 1000 mm, bloqueado | obj-source-unit | `02193fb8d0b5b31d532c9fbac5627704edfc1eefd2f67ec7e9677f8c6ad35168` |
| tablet-unit-in.png | 101,6 × 76,2 × 25,4 mm | obj-source-unit | `2d280601043652d2d51ceded432b7cfc6aaa7f665509dd5d3d4c56da107721a8` |
| tablet-unit-ft.png | 1219,2 × 914,4 × 304,8 mm | obj-source-unit | `fe64a9b8c20041983818b658ba9f78c8e625e146f4e779f84bec4b8cd2d32b8c` |
| tablet-unit-cancel.png | Retorno ao exemplo | — | `a890bd30d16c2f640a05e699e1b9a7ce01426f57c064ba8ef79b6e054b8c287a` |
| tablet-imported.png | Prisma em cm confirmado | — | `7e22020ee04e767117d17d8a586c685a2104717085a8c0ba1603243b47053ba5` |
| tablet-machine.png | Seção do modelo da máquina | mm-title-section | `f7a0ef50af9a22579213b6e03cfd602af6f87211c02ccbd0c3223eae33ea9534` |
| tablet-parts.png | GLB com quatro componentes | mm-fit | `eb3570e8d71005a22a5c1e02aede23c7ad4fcffc1e16187240f2dac14649d5da` |
| tablet-filter-one.png | Busca com espaços e caixa mista | mm-search | `3b62956182fc9e1516b7a13bd9e53c268d32346c7379329e02c957c421e63682` |
| tablet-filter-none.png | Nenhuma linha, seleção mantida | mm-search | `4475119c447b10adb3cc19bb1c0a6c7552ad29d188911b76027f3a3289c88e25` |
| tablet-filter-reset.png | Quatro linhas, Mesa selecionada | mm-search | `5d899f023c7945d6c7841e09f635d4bf53a480c77f90f9481403b575047caeb1` |
| tablet-machine-return.png | Retorno após cancelar | — | `e8543beb68d023dce1f493196fca00979f196a11d1d2268b815ebab4097571e9` |

### 768 × 1024 · toque emulado

| Imagem | Estado | Foco por ID | SHA-256 do PNG |
|---|---|---|---|
| portrait-start.png | Início e botão Importar modelo | startup-continue | `d231971867ea230ff8a7f13f4480e254374d2fcdb9d537e120ace2aba963311a` |
| portrait-empty-picker.png | Seletor devolveu lista vazia | startup-model | `da7387a17ff53788d6f08522120099563ef5ce6ed466a735b623efa2741c6602` |
| portrait-unit-empty.png | Sem unidade, confirmação bloqueada | obj-source-unit | `22111af06b9420a915d1cca5ea6d515c4bc8d18a6535970ee9f2c8be0efe2604` |
| portrait-unit-mm.png | 4 × 3 × 1 mm | obj-source-unit | `1afd114863b817e0998a012eb42a33b43aee8e68a4d0347f110edd3d9032c96f` |
| portrait-unit-cm.png | 40 × 30 × 10 mm | obj-source-unit | `b097d63a94fcbeadfc5d7b36febfb23ae772c3aca0888a4d05a165294d64d51a` |
| portrait-unit-m.png | 4000 × 3000 × 1000 mm, bloqueado | obj-source-unit | `2c4bef4d1f24e5f8ba01628f3323ca0e2ff09786c8f555f95195c6bc226f2762` |
| portrait-unit-in.png | 101,6 × 76,2 × 25,4 mm | obj-source-unit | `eb9a7fff9d1d06b71893dc9a4151fdf008747ca0a077b65272bbc21f7c96c883` |
| portrait-unit-ft.png | 1219,2 × 914,4 × 304,8 mm | obj-source-unit | `43d9a5ec33ce546cf03a84713f42c970934c5d2a11e5ae42508e9fcd946bd1c5` |
| portrait-unit-cancel.png | Retorno ao exemplo | — | `5e434a138d5ff0cdc9a5e41432de012c101d57e14607c977adffb41192b39ab8` |
| portrait-imported.png | Prisma em cm confirmado | — | `f3fa39866097c1708a26f4c58aaefc7d1d07a7925c6018ceab355a0731d1d2bb` |
| portrait-machine.png | Seção do modelo da máquina | mm-title-section | `fd9f7b1507b25ccefcde43e70706e843d7b5fbcbc35db211ded56ebbcf77553b` |
| portrait-parts.png | GLB com quatro componentes | mm-fit | `0c35a53b780b396cbd0623dcb2394b4dcc59a54ee76f0c526ed9b8397a25d368` |
| portrait-filter-one.png | Busca com espaços e caixa mista | mm-search | `e3f4ccee7f61431e41354024e47645c431902104f37e04abebb46f646a84db83` |
| portrait-filter-none.png | Nenhuma linha, seleção mantida | mm-search | `8fa73995f5b93af75aa5ddc220cba3f54209317ada09b390ce1beff9eedd689e` |
| portrait-filter-reset.png | Quatro linhas, Mesa selecionada | mm-search | `aa303fc1b7d08b8e60c8cb41503fd17142b24d647f0fc55ededb5293f793c13c` |
| portrait-machine-return.png | Retorno após cancelar | — | `0f86c8ca7f1573e608be4c49e61bd142b575240e70329b15a0ce9bab7a0eb504` |
