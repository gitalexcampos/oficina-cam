# F0 · Importações DXF e fotográfica no portátil offline

Referência da #131 em `fe9df17bdc9875d3366f924650b79fb10d4da0c5`. Evidência de origem para F1 e F5.
Os controles e percursos registrados servem de comparação para um futuro porte. Aceite de paridade nativa pendente.

## Ambiente e entrada

Usar o portátil gerado pelo projeto na referência acima. Com `playwright-core` já acessível ao Node e `CAM_BROWSER` apontando
para o Edge, executar `node tests/parity/imports.cjs` na raiz experimental. O ensaio compara com o SHA os arquivos rastreados
em `src/`, `scripts/build/` e as duas entradas usadas. Os hashes abaixo identificam os bytes efetivamente testados.

| Entrada | SHA-256 |
|---|---|
| portable-output/Oficina-CAM.html | `39e525bd1a78416901a07609ec672aab43c4a3d38dc052c4bd66b210e4e03d49` |
| tests/fixtures/vcarve/Letra-O.dxf | `1b5bd9ed265530465d870cc89f53ab5650be77e061bac03595f5eafc32c013b1` |
| tests/fixtures/retrato.jpg | `a8ca6d734765703b09728ab47fe59f473d93ae3967fc24c7c0288c3c7adb7130` |

Windows, Edge headless 159.0.4402.78, Playwright 1.66.1, idioma pt-BR, escala 1.
Cada fluxo inicia em três contextos descartáveis offline, com mouse a 1440×900 e toque emulado a 1024×768 e 768×1024.
Zero erros de página e zero tentativas HTTP(S) observadas. O seletor de arquivo usa o caminho convencional de
`tests/browser/language-browser.cjs`, com as APIs de seleção avançada desativadas só no contexto do teste.
Partir de `#startup-continue`, tocar em `.touch-project` quando necessário, acionar `#ribbon-model` e escolher a entrada do repositório.
O JPEG é a amostra de Matplotlib documentada em `tests/browser/photo-portable.cjs:1–3`. Não são usadas imagens do manual.

## Entalhe em V · CAM-vcarve

| Capturas DXF | Ação e resultado de origem | Inventário |
|---|---|---|
| 01-model | Abrir Operações no tablet. O modelo de superfície inicial não oferece Entalhe em V. | OPR-220CE6BB7E9B |
| 02-dialog, 03-invalid | Letra-O.dxf contém dois círculos concêntricos. A unidade mm está bloqueada. Espessura inicia em 3, faixa 0,001–2000 mm. Zero desativa Importar. Cancelar preserva revisão, tamanho do modelo, aba, quantidade de operações e chave da origem. | UI-02466CBD3EDF, UI-6CC119C232FB |
| 04-stock | Reabrir, aceitar os 3 mm. Bloco de 20 × 20 × 3 mm, vista superior, aba Bloco, editor profile2d sem operação adicionada. | OPR-06DD3D9B15B7 |
| 05-menu | A faixa clássica mostra diretamente contours2d, vcarve, profile2d e drill. O menu aberto do tablet também expõe trace, chamfer, bore, screwSeat, thread e tap. | OPR-E8AFF8568B5F |
| 06-strategy, 07-tool, 08-area | Abrir Entalhe em V, Ferramenta e Geometria. Profundidade 2 mm, T8 em V, diâmetro 3,175 mm. | OPR-E8D5712772E0 |
| 09-hole | Ativar seleção em #pick-dxf-profile. Clicar ou tocar em (10, 10) mm. O aviso informa que o contorno é um furo preservado. Seleção vazia. | OPR-DCF72D597532-3 |
| 10-region, 11-finish | Em (18, 10) mm, selecionar a região 0 com um furo preservado. Concluir no comando de geometria ou em .touch-finish no tablet, com retorno ao editor. | CAM-vcarve |
| 12-result, 13-added | Acionar #generate, conferir um furo no resultado, adicionar com #save-operation e conferir uma operação na sequência. | CAM-vcarve |

O cálculo das coordenadas da tela usa a projeção da cena de `tests/browser/vector-portable.cjs`.
Antes de cada clique ou toque é exigido que o ponto atinja o canvas `#view`. O teste não atribui a seleção por código.
Regras em `src/importers/dxf-ui.js:3–31`, `src/app/app.js:1842–1846,2352–2375,3382–3389` e `src/ui/tablet.js:206–236`.

## Foto · CAM-photo

| Capturas Photo | Ação e resultado de origem | Inventário |
|---|---|---|
| 01-relief, 02-photo | O JPEG de 512 × 600 px abre o editor de relevo. Selecionar Photo V-Carve. O perfil inicial P1 tem espaçamento 0,9 mm, profundidade 0,545 mm e ângulo 0°. | UI-8D6F9FD191B3, OPR-ECB8F9818D1A |
| 03-invalid | Selecionar perfil Clássico e profundidade 11 mm. Criar operação fica desabilitado, com aviso sobre corte útil e diâmetro máximo do V. Cancelar preserva os mesmos cinco indicadores do caso DXF. | UI-F226E7C88A67 |
| 04-classic | Reabrir, largura 36 mm, aba Photo, perfil Clássico, espaçamento 0,7 mm e profundidade 0,5 mm. T8 V Ø3,175. A altura interna 42,1875 mm aparece arredondada a 42,188 no resumo. | UI-65D514CEFE35, UI-F226E7C88A67 |
| 05-added | Criar operação já calcula o percurso. Há uma entrada photo na sequência e bloco de 36 × 42,1875 × 3 mm com 12 triângulos. Os bytes da imagem em parameters.photo.original coincidem com o JPEG de origem. | OPR-2CA7B2A11109 |
| 06-edit | Abrir a operação pela árvore. Conferir perfil e profundidade. Alterar o ângulo para 27° e cancelar. A operação guardada continua com 0°. | OPR-3A0944C7F40D |

Distinguir o campo global do editor, que pode continuar em parallel, da operação salva em `entries[0].parameters.operation`.
Referências em `src/images/photo-studio.js:7–18,140–188` e `src/app/app.js:5054–5084,5177`.

## Limite de rough · OPR-3CE21D9B63D7

Em todas as 57 capturas, o botão interno `[data-op=rough]` tinha o atributo hidden e estava invisível.
Nenhum comando rough foi encontrado em `#workbench-operations`. A marcação ainda existe em `src/index.html:13`.
Os conjuntos de operações disponíveis em `src/ui/workspace.js:478–483` não incluem rough.
Em `src/app/app.js:1174`, startNewOperation retorna sem abrir essa estratégia. Esta última conclusão vem da leitura.
Não se forçou o botão oculto. Uma nova entrada direta mudaria a referência. Continuam independentes a abertura de
projetos legados e os testes do motor para essa operação.

## Comparação e integridade

O SHA-256 de `JSON.stringify(entries[0].result.paths)` e os campos de resultado foram iguais entre os três tamanhos por caso.

| Operação | Caminhos | Pontos | SHA-256 das coordenadas |
|---|---:|---:|---|
| vcarve | 2 | 582 | `55037b0a292694b92d0390cf752b0777b74ea2ab9f4cdfd20ec962a8811bbf1b` |
| photo | 75 | 17318 | `19106e8eadb4a3befde53c8b157e68c49bc082494e2540c43c30903b7dd1978a` |

O manifesto em `artifacts/131/imports/manifest.json` inclui estados, foco, caixas, seleção, comandos, árvore de acessibilidade,
mensagens, origem, versões e imagens. SHA-256 do manifesto · `7a4e045a9695d6e5d191abe6a78c4b1dd2f3c7be71abfff0c70f92f1d1eebb90`.
A comparação futura deve incluir os elementos visuais e condicionais, além dos hashes. A evidência cobre estas duas
entradas e os estados indicados. Não cobre todos os formatos, máquinas, arquivos .ofcam, exportação NC, simulação,
gestos físicos, caneta, leitores de tela, diálogos nativos, PWA, Tauri ou aceite global da operação.

| Captura local | SHA-256 |
|---|---|
| `classic-1440x900-dxf-01-model.png` | `215702945b450c345e789fb8d7ad280d7bc46f7e76df78ca4f899abdc41bed4b` |
| `classic-1440x900-dxf-02-dialog.png` | `1d9138e883c9717f0d9882f65f7a1700dcdfbf78cd4a5a7af7723ad5290f69d6` |
| `classic-1440x900-dxf-03-invalid.png` | `6d3d5f1f3cb23788cc65c70211af6dbbd2ba75bb1258726ae29c6262df373a01` |
| `classic-1440x900-dxf-04-stock.png` | `5f7241cd2abb6feae8eada56630c86430f01b639a2a1e12f5c30fb6049bdbb59` |
| `classic-1440x900-dxf-05-menu.png` | `5f7241cd2abb6feae8eada56630c86430f01b639a2a1e12f5c30fb6049bdbb59` |
| `classic-1440x900-dxf-06-strategy.png` | `e684dba607a785e8931987f488b8bfeab0d3d4ef875d79f4e16eab66740c117d` |
| `classic-1440x900-dxf-07-tool.png` | `8fce5bd8c46727054668f99bf296b7e50fe5f76b4be603e744715a23046b66c7` |
| `classic-1440x900-dxf-08-area.png` | `fca720892f67314c66e4c14969b4376d8564a7a1d4235e5eb2b62edc6b9ee5d4` |
| `classic-1440x900-dxf-09-hole.png` | `cd7c29b3ce973d1713ad00fa58def6f18de967dedc69b680242f0817c660bd8a` |
| `classic-1440x900-dxf-10-region.png` | `e150e543fb2a83f545431bbf2e87408ca645618a1a9f85617f07b92e962afc1d` |
| `classic-1440x900-dxf-11-finish.png` | `2806787596345d22fcf98c9ad46bfd23421a7a91a86d772754e657a246303ad7` |
| `classic-1440x900-dxf-12-result.png` | `f2176d58ec6be88a0771d5da22bf9f7ea012a238ed75aaaabf7373271886484c` |
| `classic-1440x900-dxf-13-added.png` | `f714217eda6764e5a0ba81e6eeb814cbb6a0b9a2d5c8c3ce92d7840617c1efd1` |
| `tablet-1024x768-dxf-01-model.png` | `acdb5cb91512f1cd2176030c9120a6829eb276e3e5a66fdd30d378cab36aedaa` |
| `tablet-1024x768-dxf-02-dialog.png` | `eddd724213a0b4f2352ffc9ca7fcc96be05100857c70ce30fdc304909875a5f0` |
| `tablet-1024x768-dxf-03-invalid.png` | `e14ea505e259edce45ada883c14372acce1196c1b30b7adae9cd0619d4a85859` |
| `tablet-1024x768-dxf-04-stock.png` | `bdb4d397898f3f1a273285021ac5309b7dd42bdcd64f96be2d824e5abd49099f` |
| `tablet-1024x768-dxf-05-menu.png` | `e294f5a7043b3119bff943b1ed8b3aaa475617b53c10eab358533311d8700667` |
| `tablet-1024x768-dxf-06-strategy.png` | `90db13de8b577f918c2c8593682eb8f144ed635c91ba0f30e3c4d76ccb3b6a1a` |
| `tablet-1024x768-dxf-07-tool.png` | `bb4ce8829bc33b287a41cbeb1f7436194adef50f0dad9492bc84120d6ed6e090` |
| `tablet-1024x768-dxf-08-area.png` | `a3908e0259d2b81236ce71a4f72a7a7290677371155891de3d69365a2f90d5f0` |
| `tablet-1024x768-dxf-09-hole.png` | `31456a2b99bf33d0b3d5b3ff3064c7ffdc3c6bafbcb1fe157e51fba46616a5c8` |
| `tablet-1024x768-dxf-10-region.png` | `1fe1696cbf6a1277a5e413f5769c49d6b3c4c5f354bad9b18906345bf14c6497` |
| `tablet-1024x768-dxf-11-finish.png` | `1c4cd5b7c990918be47edbd8da33ead4f9ea9c412719ea33a0b8a18913d5a9d9` |
| `tablet-1024x768-dxf-12-result.png` | `a3fdd348b228ce7425529c532f89be983fe2462abd29771a5d5445ff96115995` |
| `tablet-1024x768-dxf-13-added.png` | `eaa8b1f50b28a5a68b647d04df14340e483c1175bf6bc240c26cc9eb3e737e75` |
| `tablet-768x1024-dxf-01-model.png` | `b3f67a761e30304a17d06306241bac5401eb60023fdb142138364c4b6515b459` |
| `tablet-768x1024-dxf-02-dialog.png` | `de4b14a8fe48442c6362bad2ef7d1bf97b6ac014bc2849dad6ec9558c02a4dd8` |
| `tablet-768x1024-dxf-03-invalid.png` | `3cf42054512e79ee7547666c9bedd3a927b781ef7627025862547d7cb03a58d8` |
| `tablet-768x1024-dxf-04-stock.png` | `459d4f35cff1f89a95e08fb8f76c97ffb78dc48bda6ea4e09326323798952c85` |
| `tablet-768x1024-dxf-05-menu.png` | `9536f8b3faa7c594a108cd46058d0952e956de3b357ec665b27b27de04716beb` |
| `tablet-768x1024-dxf-06-strategy.png` | `fc02ae81c4ae758661d12c63d42af88f3429ca08fa392f6d31a708fd3434c29d` |
| `tablet-768x1024-dxf-07-tool.png` | `de1ac3b72ceabeb8be0cf32f814ab690f5da888a79b48d9a47027bef98e03d83` |
| `tablet-768x1024-dxf-08-area.png` | `d27826197206937df78e9c1c6277b7eb5e4d067fd79fcd58c50419c265c3bff0` |
| `tablet-768x1024-dxf-09-hole.png` | `101ccd3729c71f1b0f0a3d8031a81dafd0561500deef5b03d5b67e4787d9e3c9` |
| `tablet-768x1024-dxf-10-region.png` | `7e9b24910c482aa65ef777d6ebba69805b9c9f22724fc25aee6f209a9ea92b17` |
| `tablet-768x1024-dxf-11-finish.png` | `ce5df7356e47d6ed962377397be52c886179b0f68dba4b845fd63a7339b13563` |
| `tablet-768x1024-dxf-12-result.png` | `c3b78804964177d4ee7b7d2c6e4fe83af9e3d1971b979bc0f83d18d90f6e0b78` |
| `tablet-768x1024-dxf-13-added.png` | `4d05253caf76464e579e1b01918209d22421322bffe7767618905e929726c9bf` |
| `classic-1440x900-photo-01-relief.png` | `effb4b6926e055a8e54a8d7426552180f26db44c57653e4992fb33db99378e43` |
| `classic-1440x900-photo-02-photo.png` | `d36a444d2a807416b6c5f5fa25ddc4ae5dfd56064a0796b11b23230f748f6e0d` |
| `classic-1440x900-photo-03-invalid.png` | `15530f97fd295e7a259a17c00067188e137c7e882bef596d69076b11eb4b1f2b` |
| `classic-1440x900-photo-04-classic.png` | `71e98c1affac06863d8e02d46183a2827a044c77a01361e3c20572041744cf44` |
| `classic-1440x900-photo-05-added.png` | `f6b868ed1a9073f14ce7c518f71c25b9b7a2289313e93ed32012fd08d433c33a` |
| `classic-1440x900-photo-06-edit.png` | `ec107d050521adcef9b0877a67654275743f056972e941cda147f7dd59dc3890` |
| `tablet-1024x768-photo-01-relief.png` | `ef580841eb4d28d5617ad52a1e7c4bb4b1271605e47fa9dc4e8b90fede37f9a2` |
| `tablet-1024x768-photo-02-photo.png` | `3f3f08a5d4753c7f44282b794988b1dc1bec207e9d46a84ebce077e56391a60c` |
| `tablet-1024x768-photo-03-invalid.png` | `4afddd2469a59857a516825420156a4e4c3f67711b34b7ad8cf1304969231778` |
| `tablet-1024x768-photo-04-classic.png` | `e4bb0373cbf81b54fbc7ae992accee085f3578ffc7561e104c6bbc8e62474b82` |
| `tablet-1024x768-photo-05-added.png` | `b7fe926693af21d5c764873a790637f50ca6f847f89fb2cab1d3e3bc692a3dc6` |
| `tablet-1024x768-photo-06-edit.png` | `7013297e269b6265af5c89afcf75db645cd50aeabf1dfaafec9ac1197170b9b1` |
| `tablet-768x1024-photo-01-relief.png` | `d7cf12f4d029a16d8897ca99490a9dfc3c9bd1060d26f8a2a386d8e630e81178` |
| `tablet-768x1024-photo-02-photo.png` | `35b9c845af8a0637632d87756ad8ab5787f82982b0c1593c93adb66d4d67331c` |
| `tablet-768x1024-photo-03-invalid.png` | `009865ec3d27650ece2dc36fe30fd73ab26e85e58a2764f436f284b18e808dcc` |
| `tablet-768x1024-photo-04-classic.png` | `ba204248894838bd027b26bba203d326e15c3c46215b0a4681e4c190b228b96b` |
| `tablet-768x1024-photo-05-added.png` | `6e803a07729ac5a892b92b0c742e57496154d1d5b902fcf17102a98978a0d78e` |
| `tablet-768x1024-photo-06-edit.png` | `d1d3d3e75824578a0ae75e3f8f045930d3fb64720fa9a3a889f3add99d2d294a` |
