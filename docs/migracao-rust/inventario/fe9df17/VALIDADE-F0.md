# F0 · Validação do diâmetro no Faceamento XYZ

[Execução](EXECUCAO.md) · [Coletor](../../../../tests/parity/diameter-validity.cjs) · [main de referência](https://github.com/gitalexcampos/oficina-cam/tree/fe9df17bdc9875d3366f924650b79fb10d4da0c5) · #131

**UI-609C20AA0ED1 · MAP-7E2328E60391 · CAM-COMUM-diameter.** Origem observada no portátil. A fração `1/4 in` resulta em **6,35 mm**. Ao pressionar Tab, o Edge sinaliza incompatibilidade com o passo de 0,1 mm. O clique em Calcular usa os 6,35 mm sem arredondamento e calcula o percurso. Um campo vazio passa pela validade HTML e é recusado pelo CAM. Conservar separadamente texto digitado, valor interno, validação do editor e resultado do comando. Nenhum aceite nativo concedido.

**Escopo medido** — 21 contextos limpos e independentes, distribuídos em sete casos nos três tamanhos. Todos usam a superfície de exemplo integrada e a edição em milímetros. Houve 12 cálculos e nove recusas esperadas. São 96 pares PNG/ARIA, incluindo etapas intermediárias. Não houve download, exportação, conexão física, salvamento ou acesso à área de transferência do sistema.

## Rota e resultados

Abrir o portátil em perfil novo e offline, continuar, abrir Operações no tablet, selecionar Faceamento → Ferramenta e dar foco a Diâmetro. Usar Ctrl+A, realizar a entrada, pressionar Tab e clicar ou tocar em **Calcular percurso**. No início, Ø4, dois cortes, 15.000 rpm, avanço 1.800 e 0,06 por dente. O campo tem mínimo 0,1, passo 0,1, atributo máximo vazio e não é obrigatório no HTML. A implantação de referência está em `src/index.html:79`.

| Caso | Edição e valor após Tab | Validação após Tab | Vc após Tab | Clique |
|---|---|---|---:|---|
| fraction | `1/4 in` → `6.35` | stepMismatch | 299.236700254 | Ø6,35 calculado |
| division | `1/0` continua exibido, canônico `NaN` | customError | vazia | recusa |
| empty | Backspace → vazio, valueAsNumber NaN | válido | vazia | recusa |
| zero | `0` | rangeUnderflow | vazia | recusa |
| arrows | `1/4 in`, ↑ 6,45, ↓ 6,35 | stepMismatch | 299.236700254 | Ø6,35 calculado |
| spinner | `4`, ↑ 4,1, ↓ 4 | válido | 188.495559215 | Ø4 calculado |
| paste | colagem emulada `6,5` → `6.5` | válido | 306.305283725 | Ø6,5 calculado |

- **Mensagens de validação**. A fração e as setas no editor de texto produzem “Digite um valor válido. Os dois valores válidos mais próximos são 6,3 e 6,4.” após Tab. A divisão produz “Medida inválida” e o zero “O valor deve ser maior ou igual a 0,1.” São valores de `validationMessage`. Isso não comprova exibição de balão nem anúncio por leitor de tela.
- **Comando**. Em todos os casos o centro de Ø atingiu o próprio campo na medição e Calcular estava habilitado. O valor inválido não impediu a tentativa. Na recusa, `result=null`, indicadores —/—, código e exportação desativados. O painel retornou `error` e o rodapé “Não foi possível calcular: Faceamento · Parâmetros devem ser números positivos até 1000000.” No sucesso, painel `success`, 73 passes, um caminho e 146 pontos, código e exportação habilitados. Nenhum deles foi acionado. Contagem igual não demonstra geometria igual.
- **Foco e acessibilidade**. A sequência observada foi `diameter` → `flutes` → `generate` nas recusas ou `body` nos cálculos. A árvore traz “Diâmetro · mm”. A fração, as setas sobre a fração e a vírgula emulada passam de textbox para spinbutton no Tab. A divisão permanece textbox. Os demais casos continuam spinbutton. O atributo explícito aria-invalid permaneceu ausente, inclusive nas entradas inválidas. Logs de foco incluem tag e classe quando o ID está vazio.
- **Eventos**. O coletor registra eventos em fase de captura, incluindo isTrusted e a prevenção já observada nesse instante. Houve um clique confiável em Calcular por caso. Na fração, as setas geram pares input/change sintéticos da aplicação. No campo numérico o próprio navegador produz esses pares. O arquivo de colagem usa ClipboardEvent com DataTransfer em memória, isTrusted falso, seguido de inserção pelo protocolo do navegador. Não equivale a Ctrl+V real. As ativações tablet usam toque emulado e teclado automatizado.

## Origem e condições do porte

- `src/ui/units.js:30–56` e `src/ui/unit-fields.js:25–29,71–85,95–101,112–135,157–204` distinguem o campo de comprimento, o editor de expressão, o valor métrico, o texto, as setas, a colagem e a restauração do tipo numérico no blur. A conversão de polegadas é local à edição.
- `src/app/app.js:353,747–789` converte vazio em NaN e envia o instantâneo do editor. `src/application/operation-resolution.js:30–56` separa patch e instantâneo local. `src/cam/engine.js:217` exige valor finito, positivo e até 1.000.000 nesse teste de parâmetros. Outras condições de ferramenta e usinagem continuam aplicáveis. Não converter esse teto automaticamente em máximo HTML.
- `src/application/calculation-jobs.js:344–358` atribui `data-kind` a `#calculation-status` e texto a `#status`. A primeira execução local, `baseline`, aguardou o atributo no rodapé e expirou em nove recusas. Esse lote é somente diagnóstico. O coletor foi corrigido e os 21 casos repetidos em `measured`, sem modificação do aplicativo.
- **Registro separado de comportamento anterior**. A discordância entre validade HTML e cálculo na fração e no vazio já está na origem. Evidência nas etapas tab e click dos casos fraction e empty. Impacto observado na interpretação da mensagem, sem evidência de arredondamento da fração. Qualquer decisão de corrigir essa discrepância pertence ao backlog de produto, fora da migração.

## Área de corte com foco no diâmetro

Dados em `steps.focus.geometry` de cada `*-fraction.json`. Todas as coordenadas usam pixels CSS, escala 1 e rolagem inicial zero. As caixas abaixo seguem x, y, largura e altura. O teste de centro usa elementFromPoint. Um controle pode ter caixa e continuar fora da área recortada.

| Perfil | Grade de campos | Área rolável do inspetor | Centros atingíveis de Ø até Vc |
|---|---|---|---:|
| classic · 1440×900 | 1096, 351.6875, 329, 358 | 1081, 231.6875, 359, 431.71875 | 8 de 10 |
| landscape · 1024×768 | 721, 313, 291, 419.3125 | 709, 189, 315, 301.40625 | 4 de 10 |
| portrait · 768×1024 | 465, 313, 291, 419.3125 | 453, 189, 315, 557.40625 | 10 de 10 |

Rótulos de 12 px, peso 400, cor #c6cfdb, fundo transparente sobre #303844, margem e preenchimento zero. A pilha declarada é Segoe UI, Arial, sans-serif. A altura de linha clássica é normal, com caixa de texto medida em 16 px. Nos tablets a linha CSS tem 16,2 px. Os controles têm texto #ecf0f6 e fundo #242b35, borda de 1 px #596677, raio 3 px e preenchimento de 8 px.

No clássico a grade tem intervalos de 13 px entre linhas e 10 px entre colunas. Entradas de 159,5 × 35 px, margem superior 7 px e fonte de 13 px. A legenda de Vc quebra em duas linhas. Nos tablets a grade usa 14 px e 10 px. Entradas de 140,5 × 44 px com margem superior 6 px e fonte de 16 px em linha de 21,6 px. As legendas de avanço por dente e Vc quebram em duas linhas. Os pares estão alinhados pela base. Abrir o registro de geometria para caixas individuais e ancestrais de recorte.

## Evidências individuais

O diretório local `artifacts/131/validity/measured/` contém `report.json`, um registro `<caso>.json` e os pares `<caso>-<etapa>.png` e `<caso>-<etapa>.aria.txt`. O relatório contém o hash de cada registro, que guarda os hashes de cada par. As etapas são focus, entry, tab e click. Nos dois ensaios de setas também há typed e up. A tabela registra o SHA-256 do PNG após o clique. As caixas permanecem abertas para comparação com a candidata.

Commit fe9df17bdc9875d3366f924650b79fb10d4da0c5 · Edge headless 159.0.4402.78 · Node v24.21.0 · win32 x64 · pt-BR · DPR 1.

- HTML portátil SHA-256 `39e525bd1a78416901a07609ec672aab43c4a3d38dc052c4bd66b210e4e03d49`
- Coletor SHA-256 `32d131219fec2ec7ad467aa17f118334734d57ca3d6abfe0f9a5cb458c5b69da`
- Manifesto local SHA-256 `4dfbc4ffc5c6f9171bcf0d015c70972a46ad8f71a3eb17f8cea860f9081d40b7`

| Perfil e caso | input Ø / change Ø / click Calcular | Resultado | Foco final | PNG após clique · SHA-256 |
|---|---|---|---|---|
| ☐ classic-fraction | 6 / 1 / 1 | Ø6.35 | body | `7a2d26c93ae72bd345153652723fa9e6ebf862cf5ad2ed6ac68ce44045ef68e6` |
| ☐ landscape-fraction | 6 / 1 / 1 | Ø6.35 | body | `ef1209494b278f0658d330e7e4af1f380e535a824f6d2a00905a314c2827640a` |
| ☐ portrait-fraction | 6 / 1 / 1 | Ø6.35 | body | `86b4d22adc9c66660efffceef76a0a02f91936857aac024b4747b64a7692d389` |
| ☐ classic-division | 3 / 1 / 1 | recusa | generate | `be9beb98efb860f08c9c1a9564b467cc468db4014498d88c2e975dd767f8e21f` |
| ☐ landscape-division | 3 / 1 / 1 | recusa | generate | `07c08e72f21c14219071bfb11e972a5847e62e464377e23222f780b954b14d07` |
| ☐ portrait-division | 3 / 1 / 1 | recusa | generate | `d94093962287f08d21e51d8f4333fee48b281a29bc7983434aa99f4f8d97cdb8` |
| ☐ classic-empty | 1 / 1 / 1 | recusa | generate | `1e777db1a7ac37c3a913f0bd65d5db57b94201c23a4b9dc892e3e8649d8846c9` |
| ☐ landscape-empty | 1 / 1 / 1 | recusa | generate | `644febad57f7c18fe7bd59b7a8402350d9c129aaea47732643ec416056c14cc2` |
| ☐ portrait-empty | 1 / 1 / 1 | recusa | generate | `18f5bf9cbab8b8cd55ccdd376229852912df7ea5e86c10320d3ad396fa292da7` |
| ☐ classic-zero | 1 / 1 / 1 | recusa | generate | `847c6dfbccd88f86e9700e0a51cf4878cca3e53c33f2d36973ccb5d1db372c77` |
| ☐ landscape-zero | 1 / 1 / 1 | recusa | generate | `f57fccb8c3499766a97a22652b20af59bec2e5e65e7ca743c97ed784ab8c22a6` |
| ☐ portrait-zero | 1 / 1 / 1 | recusa | generate | `bc487e07b6b35df7a4b2bea7b240368410ea16707877ae8595980ed53e8a923f` |
| ☐ classic-arrows | 8 / 3 / 1 | Ø6.35 | body | `7a2d26c93ae72bd345153652723fa9e6ebf862cf5ad2ed6ac68ce44045ef68e6` |
| ☐ landscape-arrows | 8 / 3 / 1 | Ø6.35 | body | `ef1209494b278f0658d330e7e4af1f380e535a824f6d2a00905a314c2827640a` |
| ☐ portrait-arrows | 8 / 3 / 1 | Ø6.35 | body | `86b4d22adc9c66660efffceef76a0a02f91936857aac024b4747b64a7692d389` |
| ☐ classic-spinner | 3 / 2 / 1 | Ø4 | body | `53fd778135c9fdde978a153829f53df920a92867df79a18cdb6c82f49faaea5e` |
| ☐ landscape-spinner | 3 / 2 / 1 | Ø4 | body | `54ba8baa9f41537bfc0da1eca93c16c0634598874ae37d2f8cab0a157a2417f1` |
| ☐ portrait-spinner | 3 / 2 / 1 | Ø4 | body | `ff47fee91e58303e097b151fab4e1ad14032ff12cbfc5cfaf82253ee20c5dd73` |
| ☐ classic-paste | 1 / 1 / 1 | Ø6.5 | body | `6bf5cfe328ce0e090bb3bb456ac7b7c4b1fba7c1afc2eb03ea54abc88b4314d9` |
| ☐ landscape-paste | 1 / 1 / 1 | Ø6.5 | body | `f152ec0722238627f3109967a78dc2f411951f52d4e08ce2274638dad215d4a3` |
| ☐ portrait-paste | 1 / 1 / 1 | Ø6.5 | body | `f43e4ea43735319a53ccb21bf57013b8e37d804baf1d264cb87022c41b2f13d7` |

A segunda coluna conta, na ordem, eventos input e change em Ø e click em Calcular. A análise incluiu verificação local SHA-256 dos 21 registros e dos 96 pares PNG/ARIA. Os arquivos de captura ficam fora da documentação versionável.

## Reprodução e limites

Na mesma revisão, com o HTML portátil identificado acima, dependências de teste já preparadas e Edge indicado por CAM_BROWSER, executar a partir da raiz da worktree. Escolher um rótulo inédito. O coletor recusa diretório já existente e alteração do hash do portátil.

```powershell
$env:NODE_PATH = (Resolve-Path -LiteralPath 'artifacts/test-tools/node_modules').Path
node tests/parity/diameter-validity.cjs repeticao-01
```

Comparar a candidata em cada estado, incluindo erro, retorno de foco, acessibilidade, geometria do recorte e ações disponíveis. Uma regressão no porte mantém o recorte isolado até correção e nova evidência. Permanecem sem aceite a interação física em Android e iPad, teclado virtual, IME, leitor de tela, caneta, colagem do sistema, WebViews do desktop, outras unidades de projeto, outros idiomas, geometrias, estratégias e pós. Este ensaio não valida segurança de usinagem nem autoriza produzir NC.
