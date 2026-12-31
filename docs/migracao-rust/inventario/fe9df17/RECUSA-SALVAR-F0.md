# F0 · Recuperação abortada após solicitar a cópia portátil

[Main fe9df17bdc9875d3366f924650b79fb10d4da0c5](https://github.com/gitalexcampos/oficina-cam/tree/fe9df17bdc9875d3366f924650b79fb10d4da0c5) · [Coletor](../../../../tests/parity/recovery-abort.cjs) · [Controle de sucesso](../../../../tests/parity/save-copy.cjs)

**Resultado observado em uma execução.** No Edge 159.0.4402.78 offline, PT-BR, clássico 1440 × 900, DPR 1, o navegador recebeu uma cópia válida do projeto demonstrativo. A transação de recuperação não foi confirmada. O aplicativo manteve a edição pendente e o salvamento automático desativado. Mesmo depois de liberar os controles, continuou a exibir “Salvando projeto…” durante a janela observada.

## Protocolo e isolamento

1. A worktree experimental permaneceu em `experiment/131-rust-paridade`, HEAD `e18412cd15d62a3b2843c02c05af5051d68196bc`, antes e depois da execução. A conexão estava ativa após o horário do aviso de reinício. O coletor conferiu os arquivos de produto contra o SHA congelado e o portátil contra o controle de sucesso. O texto da versão na captura não identifica a revisão.
2. Um contexto novo e descartável do Edge carregou o portátil local com service workers bloqueados e os dois seletores de arquivos desativados apenas nessa página. Nenhum pedido HTTP ou HTTPS observado. Nenhum erro de página ou abertura de seletor. Nenhum dado de usuário, comando de máquina, simulação ou pós-processamento.
3. Continuar → Faceamento XYZ → Ferramenta → Ø6,5 → Tab para número de cortes → Calcular → Adicionar operação. Cancelar o primeiro prompt de Salvar preservou o ponto de partida e não gerou download. No comando seguinte, preencher o mesmo prompt com Controle131. O clique real em `#ribbon-project-save` acionou `#project-save` programaticamente.
4. O observador temporário aguardou o primeiro put de dados no banco `oficina-cam-project-recovery`, store `projects`, transação readwrite, chave da aba ativa e nome Controle131.ofcam. Restaurou imediatamente o método original e chamou abort no evento de sucesso desse pedido, antes do commit. Assim os dois puts da main puderam ser enfileirados. O evento abort ocorreu e o evento complete não ocorreu. O teste não alterou o programa nem simulou o retorno do escritor.
5. Ler o único download como fluxo em memória. Nenhum saveAs ou arquivo de projeto retido. Depois de terminar a tentativa e cruzar o atraso inicial de quatro segundos do agendador, reler o registro da aba, a última recuperação e a lista usando as APIs da main. A captura final confirmou os textos visíveis. Fechar o contexto e o navegador.

## Estado após 4,25 s de observação

| Item | Antes do aborto | Depois |
|---|---|---|
| Documento atual | Projeto CAM, título do campo vazio, revisão 5 | Mesmos bytes, título e revisão |
| Operação | 1 Faceamento Ø6,5, ready, 146 pontos | Mantida |
| Nome de arquivo e handle | Ausentes | Ausentes |
| Edição pendente / ocupado | true / false | true / false |
| Automático | Desativado, idle, geração 1 | Desativado, idle, geração 2, sem agendamento ou data salva |
| Recuperação em sessão, última, por aba e lista | Nenhuma | Nenhuma |
| Proteção local | “Projeto sem arquivo. Use Salvar projeto quando quiser guardar este trabalho.” | “Salvando projeto…” com tipo info |
| Mensagem inferior | “Operação salva. Use Simular selecionadas para conferir.” | Inalterada, referente à operação |
| Foco por ID | ribbon-project-save | Sem ID |
| Nova tentativa | Comando disponível | Ambos os botões habilitados e centro do botão da faixa atingível |

A nova tentativa **não foi disparada**. A prova demonstra que o controle ficou acessível. Não mede a conclusão de outra gravação nem o comportamento além do intervalo observado. A verificação automática conferiu a operação, os bytes, a sessão, a transação e o número de downloads. O relatório e a imagem permitem a conferência dos textos e do estado do controle. O sinal passed indica que o ensaio reproduziu a condição controlada.

## Evidências locais

Todos os valores são SHA-256. Somente o relatório e a captura foram mantidos na pasta de evidência deste ensaio.

| Origem | SHA-256 |
|---|---|
| `artifacts/131/recovery-abort/reference/report.json` | `4ec1fb49c77fba3f96e198eb792d709f006f01a2c6f2282aa3514395ba3ca500` |
| `artifacts/131/recovery-abort/reference/after.png` | `eebdc29e582f51a7d43fe03d8eebfeab23f946df4b50216d6353e89fc53f1c87` |
| Coletor desta execução | `87fe9679772dbc484eb88cde7f9264396bab970a7d251b231178ac6778785dfc` |
| Controle anterior `artifacts/131/save-copy/reference/report.json` | `34cdea15873218f8af756c6177910855d7349ebfea93773d0264750e5354ae3b` |
| Portátil | `39e525bd1a78416901a07609ec672aab43c4a3d38dc052c4bd66b210e4e03d49` |
| Documento da sessão antes e depois | `6cfad79e2c04e04eb66695b41159829e3d8252dc93bd3675b7b42821d9d01a1d` |
| Controle131.ofcam, 114182 bytes, idêntico ao controle | `09bb77e1db5e9f105d70400233dad1e91a6ee7d1ec097e0e4c354d9d2d317dee` |

Para reproduzir em outra bancada limpa com os mesmos insumos, preparar NODE_PATH para artifacts/test-tools/node_modules e CAM_BROWSER para o Edge local. Executar `node tests/parity/recovery-abort.cjs` uma única vez na raiz. O coletor exige que a pasta reference de saída ainda não exista.

## Registro separado para backlog · mensagem de gravação após aborto

Gravidade proposta média. A interface pode induzir o operador a esperar por uma gravação que terminou sem proteção automática. O download foi recebido, a edição ficou pendente e não se observou perda de documento. A mensagem não deve ser interpretada como confirmação de recuperação.

A cadeia provável está em `src/projects/project-persistence.js:85–90,103–106`, `src/projects/project-writer.js:45–51` e `src/app/app.js:5412–5425`. A main solicita o download antes da recuperação e trata AbortError sem atualizar a mensagem de erro. O ensaio observou o evento de aborto e os textos, sem interceptar a exceção retornada ao chamador. Não confundir o caso com cota esgotada, falha de escrita com handle ou cancelamento do prompt.

No catálogo TESTES-F0, GRP-AF9A6E2FFD06 cobre cancelamento, GRP-DA5858984280 cobre o download seguido de recuperação bem-sucedida e GRP-93B9C3E406B1 cobre a falha dupla com handle. GRP-87C875469D57 cobre isolamento de slots e aborto na camada de armazenamento. Este caso observa a integração sem handle. O achado pertence à referência e não autoriza correção durante o porte nem atesta paridade da candidata Rust.
