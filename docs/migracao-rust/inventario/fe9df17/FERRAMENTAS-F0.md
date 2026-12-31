# F0 · Presets de ferramentas, configurações e origem

Referência `fe9df17bdc9875d3366f924650b79fb10d4da0c5` · [Mapa original](DOM-F0.md) · [Execução](EXECUCAO.md) · [Coletor](../../../../tests/parity/library-tools.cjs).

**Observação do portátil, sem aceite de paridade nativa.** Das 18 linhas selecionadas com um ID montado e zero visíveis no [DOM-F0](DOM-F0.md), 17 tiveram caixa CSS e centro atingível em pelo menos um estado de cada modo. São 13 IDs de presets e 4 IDs de configuração. As 10 chaves AUD-MAP desses presets estão associadas às mesmas linhas e não somam dez campos. O 18º ID é um input oculto acionado pelo botão Importar. O lote inicial de 489 estados tinha 150 IDs com caixa visível dentre 437 montados. A união **somente** com este recorte resulta em 167/437. Outras rodadas devem ser unidas pela chave, sem somar contagens.

## Procedimento e validade

Portátil local com SHA-256 `39e525bd1a78416901a07609ec672aab43c4a3d38dc052c4bd66b210e4e03d49`, Edge headless `159.0.4402.78`, Playwright, locale pt-BR, documento pt, DPR 1. Foram nove contextos descartáveis offline, um por rota e modo, usando Continuar na inicialização do exemplo padrão. C = classic 1440×900 com mouse, H = landscape 1024×768 e V = portrait 768×1024 com toque emulado. A coleta recusa diferenças rastreadas em src, scripts/build, package.json e package-lock.json relativas ao SHA e verifica o hash do portátil. Nenhuma mudança no produto.

O coletor usa click ou tap nas entradas da interface. O preenchimento com fill e as escolhas com selectOption são automatizados. Os eventos input e change de selectOption podem ter isTrusted falso. O coletor omite os seletores nativos de abertura e salvamento no contexto temporário para testar o fallback de download do projeto. O filechooser é interceptado com arquivos sintéticos em memória. Nenhuma leitura de arquivo de usuário, comunicação com máquina ou exportação de NC.

Na raiz da worktree com o mesmo portátil e as ferramentas de teste já disponíveis, executar em PowerShell com um rótulo novo.

```powershell
$env:NODE_PATH = (Resolve-Path -LiteralPath 'artifacts/test-tools/node_modules').Path
$env:CAM_BROWSER = 'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe'
node tests/parity/library-tools.cjs nova-medicao
```

O lote de referência local é `artifacts/131/tools/measured/`. O arquivo `report.json` contém ações anteriores a cada captura e hashes completos. Resultados conferidos em disco para 87 estados, 87 PNG, 87 árvores ARIA e 3 cópias sintéticas .ofcam. As nove rotas terminaram com status observed e sem pageerror. Os lotes exploratórios lot-01 e lot-02 não entram nesses números. No segundo, a hipótese de aceitar estoque de origem sem operações calculadas falhou nos três modos. A expectativa foi corrigida no coletor após confrontar a regra stockRecalculate. Nenhum defeito de produto foi inferido dessa recusa.

- SHA-256 do coletor medido `67df40a9399354812e5be64d6c3b041ea6b5d44e1abd8593d2bcd7c395cb5d86`
- SHA-256 de report.json `593357e9c4136276c42ebdc4a304758993d5c3bdd3bc41a587e5b773e7f448a0`

## Matriz de observação

A coluna de ocorrência indica o primeiro estado com centro atingível, obtido com elementFromPoint sobre a caixa, ou a ocorrência do seletor para o arquivo oculto. Acrescentar o prefixo do modo e um hífen, por exemplo `landscape-presets-invalid.json`. Mesmo com centro atingível, um campo pode ser desabilitado, somente leitura ou exigir rolagem em outros estados. As linhas referem-se ao mapa original, não a números de funções.

| Linha DOM-F0 | ID e auditoria | Campo | C | H | V | Limite da prova |
|---:|---|---|---|---|---|---|
| [L349](DOM-F0.md#L349) | UI-88245FED96B8 | `preset-library-tool` | presets-open | presets-open | presets-open | Seleção T1, T4, T8, T21 |
| [L350](DOM-F0.md#L350) | UI-A9CB74F6BBB8 | `preset-library-list` | presets-open | presets-open | presets-open | Primeiro material de T1 |
| [L351](DOM-F0.md#L351) | UI-92B5CB2DED2E · AUD-MAP-8FB2D6739C7D | `preset-library-name` | presets-material | presets-material | presets-material | Rascunho vazio, obrigatório, até 120 caracteres. Edição e descarte |
| [L352](DOM-F0.md#L352) | UI-640227C912F0 · AUD-MAP-D8CC87EA0AE7 | `preset-library-operation` | presets-material | presets-material | presets-material | parallel → face no preset T1 |
| [L353](DOM-F0.md#L353) | UI-9863619817E4 · AUD-MAP-D22D29401754 | `preset-library-stepPercent` | presets-material | presets-material | presets-material | 0,001 a 80%. Recusa de 81% |
| [L354](DOM-F0.md#L354) | UI-C79890B79CB0 · AUD-MAP-C66A36D9B9D8 | `preset-library-depthPercent` | presets-material | presets-material | presets-material | 0,001 a 1000%. Caixa e valor lidos |
| [L355](DOM-F0.md#L355) | UI-2AB6A5864D1F · AUD-MAP-08FF458B662C | `preset-library-drillPeck` | presets-T4 | presets-T4 | presets-T4 | T4 opcional, de 0,001 a 2000 mm |
| [L356](DOM-F0.md#L356) | UI-74605E27856E | `preset-library-feed` | presets-material | presets-material | presets-material | 0,001 a 3000 mm/min. T21 somente leitura |
| [L357](DOM-F0.md#L357) | UI-70527727BEA4 · AUD-MAP-69E124568546 | `preset-library-feedPerTooth` | presets-material | presets-material | presets-material | Mínimo 0 mm/dente. Oculto e desabilitado em T21 |
| [L358](DOM-F0.md#L358) | UI-54BF53FA3A19 · AUD-MAP-9588F89D04FB | `preset-library-plunge` | presets-material | presets-material | presets-material | 0,001 a 3000 mm/min. Oculto em T4 e T21 |
| [L359](DOM-F0.md#L359) | UI-38BC699B8FAF · AUD-MAP-CB2B87808B2B | `preset-library-rpm` | presets-material | presets-material | presets-material | T1 mínimo 0,001, T21 mínimo 1 e passo 1. Máximo 24000 |
| [L360](DOM-F0.md#L360) | UI-5A21E9E82FB4 · AUD-MAP-BB41E660FFFC | `preset-library-cuttingSpeed` | presets-material | presets-invalid | presets-material | Mínimo 0 m/min. T21 somente leitura |
| [L361](DOM-F0.md#L361) | UI-62BCC79271AC · AUD-MAP-96704B973C35 | `preset-library-import` | presets-open | presets-open | presets-open | Arquivo JSON de formato incompatível recusado |
| [L674](DOM-F0.md#L674) | DOM-ef2192cd203a | `configuration-import-all` | setup-import | setup-import | setup-import | Parcial, todos e nenhum. Sem confirmar a importação |
| [L675](DOM-F0.md#L675) | DOM-d55cedc1d08a | `configuration-import-file` | setup-import (oculto) | setup-import (oculto) | setup-import (oculto) | Oculto. Clique no botão e ID do filechooser conferidos |
| [L676](DOM-F0.md#L676) | DOM-7d79c0004c89 | `configuration-name` | setup-new | setup-new | setup-new | Nova, vazio, nome repetido, Escape e duplicação |
| [L677](DOM-F0.md#L677) | DOM-7c99582f3511 | `configuration-stock-from` | setup-stock | setup-stock | setup-stock | Desabilitado na primeira. Seleção recusada na segunda sem operações na origem |
| [L678](DOM-F0.md#L678) | DOM-23461f9ad647 | `configuration-work-offset` | setup-stock | setup-stock | setup-stock | G54 → G55 → G54. Ofertas G54 a G59 |

## Evidências de comportamento

### Presets

- Biblioteca → aba Presets → ferramenta → material → operação → Novo material. No tablet, abrir Mais antes de Biblioteca. Estados `presets-open`, `presets-material` e `presets-operation`. A primeira opção de material usada foi Alumínio · referência 6061 · Topo reto Ø4 · corte 15 mm. A seleção mudou de parallel para face. Referências em `src/tools/preset-library-ui.js` linhas 20–31, 55–68, 104–125 e 140–148.
- `presets-T1` abriu o nome vazio em foco e perfil parallel com passo 25%, descida 150%, avanço 640, avanço por dente 0,02, mergulho 96, rotação 16000 e Vc 201,06192983. Em H o centro de Vc ficou fora do alvo nessa captura e passou a ser alcançável em `presets-invalid`. Não comparar só caixas fora do recorte.
- `presets-T4` exibiu drill e passo máximo de furação vazio, sem passo lateral, descida ou mergulho. `presets-T8` exibiu chamfer, avanço 600, mergulho 120 e rotação 12000 sem campos percentuais. `presets-T21` exibiu tap com rotação vazia, avanço e Vc somente leitura e avanço por dente oculto e desabilitado. Conferir as combinações antes de comparar defaults de famílias diferentes.
- `presets-overflow` e `presets-invalid` registram o nome F0 T1 e 81 no passo lateral, clique em Salvar preset, rangeOverflow, evento invalid sem submit e foco devolvido ao passo. Em `presets-guard`, `presets-keep` e `presets-discard`, a primeira recusa do descarte manteve o nome e a segunda confirmação fechou o formulário. `presets-bad-json` registra a importação de `{}` e mensagem de formato ou versão não reconhecido. É JSON sintaticamente válido. Ver `src/tools/preset-library-ui.js` linhas 116–120, 149–158 e 172–183.

### Configurações

- Árvore → + → `setup-new` sugere Configuração 2. Três espaços em `setup-empty` e Configuração 1 em `setup-duplicate` produziram mensagens diferentes e aria-invalid verdadeiro. Escape devolveu foco a configuration-new em `setup-escape`. O menu de ações em `setup-menu` ofereceu rename, duplicate, emptyCopy, up, down e delete, incluindo estados desabilitados. Somente duplicate foi acionado. `setup-copy` sugeriu Configuração 1 · cópia. A confirmação com F0 B gerou duas linhas em `setup-two`, com foco no botão de configuração em C e no body em H e V. Ver `src/ui/configuration-tree.js` linhas 138–157, 235–269 e 289–309.
- Salvar o exemplo duplicado pela faixa → Importar configurações → cópia do mesmo modo. `setup-import`, `setup-toggle1`, `setup-toggle2` e `setup-cancel` mostram duas caixas sem ID, na ordem Configuração 1 e F0 B. A primeira recebe foco. Só a primeira estava marcada, depois ambas, depois nenhuma. O seletor geral passou de indeterminado a marcado e a desmarcado. Confirmar ficou desabilitado sem seleção. Cancelar preservou as duas linhas e devolveu foco ao botão de importação. Conferir eventos do input oculto e o hash de chooser em report.json. Ver `src/ui/configuration-tree.js` linhas 145, 195–245 e 270–287 e `src/app/app.js` linha 4493.
- Árvore → Origem → `origin-first`, `origin-G55`, `origin-return`. Apenas bloco novo na primeira configuração, estoque desabilitado. No contexto duplicado, `setup-stock` habilita duas escolhas. Selecionar Configuração 1 · G54 em `setup-stock-rejected` restaura bloco novo e exibe “Configuração 1 · Conclua a edição e recalcule as operações desta configuração primeiro.” A origem tinha zero operações. Ver `src/ui/configuration-machining.js` linhas 103–115, 194–219 e 235–240, `src/app/app.js` linha 4196 e `src/projects/configuration-work.js` linhas 38 e 173–178.

## Limites para aceite futuro

Atingir o centro ou registrar min e max não testa todos os valores de fronteira. Avaliar separadamente salvar e aplicar presets válidos, conflitos de importação, inclusão efetiva das configurações, estoque calculado válido e persistência após reabrir. Faltam navegação por teclado real, teclado virtual, leitores de tela, caneta, dispositivos físicos, WebViews, outros idiomas, comparação visual com a candidata e resultados CAM. Os hashes identificam estes arquivos locais. IDs gerados, capturas e documentos futuros podem variar. O aceite exige comparação das propriedades, tipos, estados, textos, foco e trajetos acima, mais revisão visual. Não há equivalência nativa declarada.

## Manifesto local

| Modo | Exemplo sintético | Versão | SHA-256 |
|---|---|---:|---|
| classic | classic-demo.ofcam | 35 | eb75802437584e51117307099dc2da6758407c678dbf75922aaa4e7d35a4060e |
| landscape | landscape-demo.ofcam | 35 | 92b337639e7ae2d3394bd1981716eca6d25776658749dbae53c301904c008e57 |
| portrait | portrait-demo.ofcam | 35 | f43d391be157bc80e88074f07b0634d6e3d238bdafd46775fa3cf60c74b94097 |

Abaixo estão os primeiros 16 dígitos de cada SHA-256 para localizar o arquivo no manifesto completo report.json.

| Nome sem extensão | .json | .png | .aria.txt |
|---|---|---|---|
| classic-presets-open | eec181b85c3f20ed | 7b468533730a2412 | 79d5282c4093b05d |
| classic-presets-material | dea33d162ce34018 | 1095c0aeb03bda81 | 728bd5ae86eb6ee8 |
| classic-presets-operation | 6f72d39f1a924d6e | d38e5fbff54cf40d | 4fd7c821dcc9f859 |
| classic-presets-T1 | 2adf978cfc41af3c | 8ebefb31daa74897 | 3f71969c77f385a0 |
| classic-presets-overflow | c6f7fc79044aa3b9 | 6bf6f528b40ed45f | df204c59680625df |
| classic-presets-invalid | c3ca8c74d7a02e2d | cc9dfbf90deae529 | df204c59680625df |
| classic-presets-guard | 002dfe240f39895e | d782e467fb014f68 | 6e0485d766dfe231 |
| classic-presets-keep | 1e075d5f5d838765 | 3163a17184b0275a | df204c59680625df |
| classic-presets-discard | e61a00e6ea897272 | c227eb54ee8d646c | 6455dab5c3eb9c52 |
| classic-presets-T4 | a500cf1711c68b4a | 2dd3b46142d95c71 | c7ad475f0b12dd5b |
| classic-presets-T8 | 53b9d8d8615c0e5b | 62745c6dcb058efb | 14393c3cdd54e6db |
| classic-presets-T21 | e65a0f170c3703d0 | 6c6e0965a0452465 | 56958cc1c39787b3 |
| classic-presets-bad-json | 3d14bfc5b97cbf35 | f8b2c73b98592ea3 | 2ae1af7afba1cdda |
| classic-setup-new | 691560dc92b976eb | 5da81a1a33bd4710 | 396762cbba8c615b |
| classic-setup-empty | fa93b2dc6ef6ae27 | fd7d26449eb4070a | a323025e9da81275 |
| classic-setup-duplicate | 5a9e7d3e729d285d | 583ffa6c86871077 | 1d25147645dbc014 |
| classic-setup-escape | 3a2ca4868356a862 | 6a12f21637221aa2 | 353c6a1255929fe8 |
| classic-setup-menu | 90d55e8e9c7cb35d | 979600893e941631 | 2153e4549950af1e |
| classic-setup-copy | eefc8330aa298aed | fe3349869573239e | ca9bf34cb2a9ccb8 |
| classic-setup-two | 4e2a15885f3df42a | 5d57c5bc81b239c2 | 13a1ddd6fbc2dd6c |
| classic-setup-import | 8beb696ab4a4eb7e | eb6f98e1f58b451f | 3c3ccedb2cdf1b20 |
| classic-setup-toggle1 | 489fc7175d40915d | 4ffacbc9204cc723 | 91a39726a097f442 |
| classic-setup-toggle2 | a0faae361a7087e7 | d259b278ea457b60 | 98b18eec33ce2d01 |
| classic-setup-cancel | e7cb248ed754fe70 | aaf55bf3ee63d650 | f5494abd7291dca9 |
| classic-setup-stock | 58ac0f46579a41b5 | 305b9dee0eeac615 | eaafeb5934c14a05 |
| classic-setup-stock-rejected | 1608fc70449179a0 | 3e0ec862f1b8bc15 | ee9ad35f2ca078af |
| classic-origin-first | 9f0aca725a58583f | 25e89ddb2724c5d3 | a858015002b0b75f |
| classic-origin-G55 | ab3f0cb7d5e8c618 | 3fcccf07e22b9ae5 | 8d56f51747675124 |
| classic-origin-return | 3f8da10219677a19 | f720258b00775aaf | edbacdab57282acf |
| landscape-presets-open | dbf83b2ef63a7413 | 9a487d34fffbdaa1 | 827eec99ba5a3088 |
| landscape-presets-material | 7ea58f2af27c5dd4 | 80c5efad3c0cc975 | a0a1e90c525bc25f |
| landscape-presets-operation | 01d934c083fd85de | 5770439766a581df | 440fc15c81eec1ca |
| landscape-presets-T1 | 1a2d29d3a709e77b | ba2e35228d6edced | 0ba52c65f0cb5c88 |
| landscape-presets-overflow | a74325f3c7221e8f | 53c6734bc0a6fc96 | b7235f40d37b4f20 |
| landscape-presets-invalid | b4dc953c4154821c | 5a6826c1c82cfd21 | b7235f40d37b4f20 |
| landscape-presets-guard | d3dc59bbd76cae11 | 10be6de30eee7f71 | f1b4a901b5666841 |
| landscape-presets-keep | 9a30657a39be4ed7 | 153f7bb8b6e0de0c | b7235f40d37b4f20 |
| landscape-presets-discard | 5a585d8d13cdf4ba | 421d658e037669cc | 28dbdae67ce900cb |
| landscape-presets-T4 | c478fffcfe8e2732 | 2209f26d05cfff7a | b6c110aea2f3a95c |
| landscape-presets-T8 | 29f9c2432ef16f7d | b2e42756cc202aa8 | aee71fb4246b4efd |
| landscape-presets-T21 | 6fc98912fa4b663d | aed10cfafc5f5762 | dcf38bbf07d543dc |
| landscape-presets-bad-json | e898a8b7e31dd8a1 | 7b5d8c541fae4c74 | dfe590bb0c3371fb |
| landscape-setup-new | 089693034ef214ae | 6182ef4220bcf00c | ed355e84e209c9ae |
| landscape-setup-empty | c13410df910d9299 | 420512d5916dbd56 | e9dd007039314bbb |
| landscape-setup-duplicate | d1f1d1e6064354c4 | f3144372de9ac671 | e62945c5187555da |
| landscape-setup-escape | 780a859777d77a50 | 54a8be83f2294676 | e93509d88b2812b4 |
| landscape-setup-menu | 5e0537c486c3e4ea | d75e126775f71176 | f3f457b8d98b2f39 |
| landscape-setup-copy | 01d6c8df83297f43 | 39b8a3df9abc33ab | 0967485d3397180e |
| landscape-setup-two | ed9a64e0d2282a51 | ef16c9f57b8c5863 | f694c2fea375a3e8 |
| landscape-setup-import | e50c124e8a0ef4bd | aa939d097f58cd08 | d9d3e7a15a5627b0 |
| landscape-setup-toggle1 | 612c10d8b3afdbd2 | 12adca1fa0c6c71d | 77c3a46619b51f4a |
| landscape-setup-toggle2 | e129e3f0980164c8 | 0c492814cf6ae121 | 4a0c3a57519dbc54 |
| landscape-setup-cancel | 9d7365d0f3a06fb4 | 048c7e4d14b1a651 | 103ce3eb582f5d1b |
| landscape-setup-stock | 59c0aa61af5546b1 | ee2d5ad14c606378 | 9c7e8a4b038323ef |
| landscape-setup-stock-rejected | 3b4b672a700e6a47 | ceb90dc25c7c69c1 | 7e32ab8d6a7dfb38 |
| landscape-origin-first | 3f42889307689f5c | acc7d69c514f8006 | 54f1b69b930166c6 |
| landscape-origin-G55 | bfd8a044ab96a6ce | 77e2c7aa702d3456 | ffce69ce13061be4 |
| landscape-origin-return | 2470b76ff18b880c | 0fb8051dcc749d87 | 130b36dbc3805c77 |
| portrait-presets-open | 2ca9497828989170 | 55cef1203dd1bcc4 | 827eec99ba5a3088 |
| portrait-presets-material | a8bd39c5977f94d0 | c02518b3ac0777f2 | a0a1e90c525bc25f |
| portrait-presets-operation | 30dcb2b8e21b6c12 | 6e1162b9c9abe679 | 440fc15c81eec1ca |
| portrait-presets-T1 | 42105aeb75edd5c1 | f524bc7a7b4b9117 | 0ba52c65f0cb5c88 |
| portrait-presets-overflow | c4f14331fe8e9da4 | 56d29f9441d1b67b | b7235f40d37b4f20 |
| portrait-presets-invalid | a9cfdef53283388b | a25692a532be4576 | b7235f40d37b4f20 |
| portrait-presets-guard | c29fab5b4ec35b64 | f8a431d409b6b506 | f1b4a901b5666841 |
| portrait-presets-keep | e4254bd9262d9231 | f5fc7c03a37fc651 | b7235f40d37b4f20 |
| portrait-presets-discard | d15e382bced6155f | 7e475e0f3223a14c | 28dbdae67ce900cb |
| portrait-presets-T4 | 1ed731f71df002eb | 3284335068846bce | b6c110aea2f3a95c |
| portrait-presets-T8 | fc6fcdb8b0fdf66b | d2df3624a29457c6 | aee71fb4246b4efd |
| portrait-presets-T21 | 7070ea9045dfe87c | ef9c70ba2e370ba8 | dcf38bbf07d543dc |
| portrait-presets-bad-json | 7dc1e36a248bec26 | bb2d8ba0462907b4 | dfe590bb0c3371fb |
| portrait-setup-new | ea99f7a97b01c2e4 | 51c11053a69b0660 | ed355e84e209c9ae |
| portrait-setup-empty | f1c769dd43914f9e | 01448320935dd651 | e9dd007039314bbb |
| portrait-setup-duplicate | 23d8dfc4012d8246 | 2a24c2e238bdbbe4 | e62945c5187555da |
| portrait-setup-escape | dbe428ca8e59dadd | 19c93e1ced046624 | e93509d88b2812b4 |
| portrait-setup-menu | 74ddced2417f144c | 8f44ea02bec03a1b | f3f457b8d98b2f39 |
| portrait-setup-copy | fd22403ccfe62ff7 | 08ef446c15569b44 | 0967485d3397180e |
| portrait-setup-two | 09259b490aec2e0d | cb1d07bc305cc057 | f694c2fea375a3e8 |
| portrait-setup-import | a9656fc591051196 | a196a085e761e518 | 8f047507af025f0e |
| portrait-setup-toggle1 | 7a9d39c458ffd5b7 | 1157d636e0d4523d | 26df2dddbac180f2 |
| portrait-setup-toggle2 | 72ea7b8498bab7ad | b131d53fed6355d3 | 581fd04a9d06f890 |
| portrait-setup-cancel | cb80033ca76277bf | 3bf555a6a08f1b7c | bab51a4af3de0832 |
| portrait-setup-stock | b28c49a4461f5e65 | 319ca308cd98d72e | 9c7e8a4b038323ef |
| portrait-setup-stock-rejected | 2608d7b4b6a1bafc | 92bdda4d976ddc15 | 7e32ab8d6a7dfb38 |
| portrait-origin-first | 7a896cb183e29e3a | 11515325af8b5ef8 | 54f1b69b930166c6 |
| portrait-origin-G55 | 0415b5a5bd9d3a4c | 0fe07b27cbafecda | ffce69ce13061be4 |
| portrait-origin-return | 0152cfcfecccc28c | 67b6c59ae6286673 | 130b36dbc3805c77 |
