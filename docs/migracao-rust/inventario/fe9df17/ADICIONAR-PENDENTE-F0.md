# F0 · Adicionar o Faceamento antes de calcular

Referência `fe9df17bdc9875d3366f924650b79fb10d4da0c5`. [Coletor](../../../../tests/parity/add-pending-reference.cjs) e evidências em `artifacts/131/add-pending-reference/measured/`. Os seis casos passaram em contextos offline separados. As telas de entrada coincidiram byte a byte com os três `before` de [ADICIONAR-F0](ADICIONAR-F0.md) e os três `division-tab` de `validity/measured/`. Os hashes dos 12 JSON, telas e recortes disponíveis foram conferidos. Esta é a referência da versão web. A candidata Rust tem aceite independente.

## Duas transições diferentes

O exemplo XYZ abre em Continuar, Faceamento e Ferramenta. Após selecionar todo o diâmetro, digitar `6,5` ou `1/0` e pressionar Tab, o foco vai para `#flutes`. O rascunho está pendente e os nove pontos de teste de `#save-operation` são clicáveis. Um clique confiável em `+ Adicionar operação` sem pressionar Calcular produz os estados seguintes em todos os formatos.

| Estado | `valid` com 6,5 | `division` com 1/0 |
|---|---|---|
| Campo | Valor canônico 6.5 | Tipo text, texto 1/0, valor canônico `NaN`, customError, “Medida inválida” |
| Resultado | Sucesso, uma linha `pending`, ID 1, selecionada, Faceamento T1 Ø6.5, `entry.result=null` | Erro, zero linhas, sem operação selecionada |
| Mensagem após clique | Operação salva. Use Recalcular operações abaixo da árvore para gerar o percurso. | Parâmetros devem ser números positivos até 1000000. |
| Rascunho e contador | `draftPending=false`, `nextOperationId=2` | `draftPending=true`, `nextOperationId=1` |
| Inspetor e foco | Fecha. Foco no botão Faceamento do ribbon clássico ou em body nos tablets | `operation/tool` permanece aberto. Foco em `#save-operation`, ainda habilitado |
| Árvore | “Falta calcular” e “Estimativa: aguardando recálculo”. Recalcular habilitado. Nos tablets a árvore está recolhida | Recalcular oculto e desabilitado |
| Estatísticas e comandos | Travessões, sem resultado. Simular e exportar selecionadas, código e exportação desabilitados | Travessões, sem resultado. Mesmos quatro comandos desabilitados |

As caixas de Adicionar antes do clique e após a rejeição são [1263.5,757.40625,166.5,32], [869.5,614.40625,146.5,44] e [613.5,870.40625,146.5,44] em pixels CSS absolutos, na ordem clássico, tablet deitado e retrato. Na inclusão válida, inspetor, rodapé e botão passam a [0,0,0,0] e a cena ocupa o espaço liberado, como na inclusão calculada. A linha existe na árvore mesmo se esta está recolhida.

As fontes em `src/app/app.js:1059,1276–1306,1445` permitem a tentativa com rascunho e `allowPending:true`. Sem resultado, a aplicação valida os parâmetros antes de criar a entrada. `src/ui/workspace.js:303,570` condiciona o fechamento ao sucesso. `src/app/app.js:4526–4528` controla Recalcular. Os estados de edição, atualização, rotação, colisão e lotação do programa ficam fora deste ensaio.

## Documento exclusivamente em memória

No portátil, `captureProjectState()` → `serializeProject(state)` → `JSON.parse(raw)` e `parseProject(raw)`. Apenas resumos estruturais, contagens e SHA-256 dos bytes UTF-8 saem da página. Nenhuma cópia de projeto foi gravada. Os resumos de entrada, JSON e leitura do formato coincidiram nos 12 registros. Isso não compara todos os campos após uma reabertura. O formato observado é `oficina-cam-project` versão 2. A revisão converte valores numéricos não finitos em null na captura (`src/app/app.js:4501–4521`, `src/projects/project.js:1591–1612`).

| Etapa comum aos três formatos | Bytes | SHA-256 do documento |
|---|---:|---|
| Válido antes | 113222 | `83dcc6769bb8f789c69847adec5b35ad7ae1fc18a9423d810bc0483fe09fc103` |
| Válido depois | 114261 | `9d187af76e91f78e7203599c04a0335df586d2580d0ec866cc22b24e24a289d3` |
| Inválido antes e depois | 113036 | `ff28ba9e2f0c36d19aa23c048bd76c5fa04926edb55c3b5c142ad79c33591f0b` |

No válido há uma ferramenta T1 Ø6.5. A operação adicionada guarda os parâmetros sem chaves de trajetória ou resultado. O inválido mantém o mesmo documento, `draft.parameters.diameter=null`, `operations=[]` e `tools=[]`. O texto inválido pertence ao estado do campo. A referência após cálculo e inclusão é distinta, com SHA-256 `6cfad79e2c04e04eb66695b41159829e3d8252dc93bd3675b7b42821d9d01a1d` em `project-oracle/sample/*-committed.ofcam`.

## Reprodução

Windows, Node v24.21.0, Edge headless 159.0.4402.78, pt-BR, DPR 1, 1440×900 com mouse e 1024×768 ou 768×1024 com toque emulado. Nenhum diálogo, confirmação, requisição HTTP(S), erro de página, download, arquivo vinculado ou salvamento automático ativo. Não houve geração de percurso, envio, exportação ou uso de máquina. Com o portátil e as ferramentas existentes, escolher um rótulo novo.

```powershell
$env:NODE_PATH = (Resolve-Path -LiteralPath 'artifacts/test-tools/node_modules').Path
$env:CAM_BROWSER = 'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe'
node tests/parity/add-pending-reference.cjs nova-captura
```

Cada arquivo `{modo}-{valid|division}-{before|after}.json` traz os estados do campo, botão, rodapé, árvore, foco, mensagens, eventos e `document`. A pasta medida usa o coletor UTF-8 LF SHA-256 `7699d12ed9cf12c3512834b1129592dc7aa14f18b1cc656eb34d8cd0aded0c87`. O `report.json` tem SHA-256 `2f6b2c8f2caf7eac438dd792d10aa87e13f4c58570d16f673c40ddfc9a108ecb`.
