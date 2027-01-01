**Estado vigente da #131, 01/01/2027** · [F0 a F3 encerradas tecnicamente, critérios F4–F12](FASES.md) · [Cliente integrado](F3-CLIENTE.md) · [Bancada e medições](F2-MEDICOES.md) · [Estado e seleção](F1-ESTADO.md) · [Rastreio por consumidor](F1-RASTREIO.md) · [Execução, evidências e limites](EXECUCAO.md). A paridade integral segue aberta. As seções abaixo preservam o planejamento histórico, anterior à autorização do porte.

# Oficina CAM · Inventário de paridade estrita

**Referência histórica de 31/12/2026 · Situação da proposta original**

A primeira verificação cobre os arquivos da [main congelada](https://github.com/gitalexcampos/oficina-cam/tree/fe9df17bdc9875d3366f924650b79fb10d4da0c5) e reúne evidências estáticas. A equivalência funcional, visual e por aparelho ainda não foi certificada. Nenhum porte, otimização, publicação do aplicativo ou alteração de formato foi autorizado. O plano revisado anterior permanece intacto. Este anexo registra a proposta de correção da sequência para a decisão do mantenedor.

> Durante desenvolvimento futuro, o objetivo é SOMENTE converter o código e interface atuais para Rust nativo mantendo a paridade; sem otimizações oportunistas, mudanças de design, novas funções nem correções de defeitos preexistentes. Registre tudo que encontrar no backlog, com evidência, e continue as demais tarefas. Corrija somente regressões causadas pelo porte. Proibido liberar risco crítico sem revisão; escale o ponto específico sem desviar o restante.

## Como navegar

| Para fazer isso | Abra |
|---|---|
| Ver as jornadas e instanciar casos | [Roteiros, exemplos e regressões](ROTAS.md) |
| Auditar campos e opções por operação e pós | [CAM, parâmetros e saídas](CAM.md) |
| Conferir painéis, estados, regiões e plataformas | [Inventário visual e ensaios físicos](VISUAL.md) |
| Buscar um campo, comando, teste, mensagem, contrato ou arquivo | [Índice técnico](MATRIZ.md) |
| Ligar controles a fontes, seletores, atribuições, condições e testes | [Cruzamentos da segunda leitura](AUDITORIA.md) |
| Tratar lacunas de arquivos e de controles | [Classificação e fila de auditoria](PENDENCIAS.md) |
| Registrar uma prova, comparar versões e fechar a cobertura | [Ficha e regras de aceite](REGISTRO.md) |
| Distinguir defeito do controle e regressão do porte | [Backlog separado](BACKLOG.md) |

**Exemplo para começar.** Pesquisar `CAM-COMUM-diameter` em CAM.md, abrir `UI-609C20AA0ED1` em Campos-01, `MAP-7E2328E60391` em Mapa-campos-01 e verificar as referências de atribuição. Na revisão atual o HTML declara 4 mm e passo 0,1. A ferramenta e o preset podem alterar o valor. Registrar em fichas separadas o primeiro uso, a edição, a retomada, a rejeição e o recálculo. O valor inicial declarado nunca substitui essa conferência.

## Identidade reproduzível

| Referência | Identificação |
|---|---|
| Autoridade para todos os aceites | [`fe9df17bdc9875d3366f924650b79fb10d4da0c5`](https://github.com/gitalexcampos/oficina-cam/commit/fe9df17bdc9875d3366f924650b79fb10d4da0c5) |
| Árvore Git confrontada em memória | `b247fbc2412982829aac6b6c11b4ecfbd233cd3a`, 1.898 arquivos. A reconstrução dos objetos e modos do arquivo público reproduziu a árvore. |
| Dependências | Blobs Git de `package-lock.json` `0d0e4aaeb3621a6aecd5b7b1314b818ca58bc7ed`, `cam-core/Cargo.lock` `bd4212bfba631c6d3d31282ab098e557630efb9f` e `src-tauri/Cargo.lock` `24b336a46028aa2e2564e5f54f7ff0e279c25837` |
| CAM Core embarcado | Blob Git `src/cam/cam-bytes.js` `f55cfd582561aaf30cfadfca38a1b2f0ac7a3bb5`. Registrar também o SHA-256 dos bytes realmente executados no futuro. |
| Controle de distribuição e compatibilidade | [v0.100.2](https://github.com/gitalexcampos/oficina-cam/releases/tag/v0.100.2), tag resolvida para `ee68d0efc3df7c69b64684ade1867ebfc0416a40`. Diferenciar a revisão instalada do canal web e do cache. |
| Plano anterior | [Diferenças desde 5383fbc](https://github.com/gitalexcampos/oficina-cam/compare/5383fbc2e606688a7d90a8e817267b2871c2e6e2...fe9df17bdc9875d3366f924650b79fb10d4da0c5), seis commits e 145 arquivos. [CI da referência](https://github.com/gitalexcampos/oficina-cam/actions/runs/52873174753). |

A [PR 126](https://github.com/gitalexcampos/oficina-cam/pull/126) integrou os rascunhos da #106, etapas 7 e 8, com v54 condicional. A [PR 125](https://github.com/gitalexcampos/oficina-cam/pull/125) integrou a biblioteca e a ficha da #109. A [revisão de segurança](https://github.com/gitalexcampos/oficina-cam/actions/runs/52870318956) passou sobre `e656c91`. O catálogo real continua inativo. Não reabrir o formato ou ativar produção ao qualificar os recursos já existentes. As PRs 122 e 123 são trabalhos separados. Não incluir seus ganhos ou efeitos em uma referência que ainda não as contém.

## O que foi confrontado

A leitura foi feita sobre arquivos do commit, sem executar o produto, scripts, plugins ou testes. Primeiro foram analisados HTML e modelos em strings, registros de medidas, comandos, atribuições e condições, menus, seletores CSS, eventos, mensagens, estados, campos persistidos, enums, esquemas, referências de tradução, contrato MCP, arquivos de exemplo, manual e testes. Em seguida foram cruzados identificadores literais, declarações de funções, ramos, configurações, assertivas diretas e manuais adicionais.

| Objeto observado | Resultado e limite |
|---|---|
| Catálogo primário | 75.880 entradas técnicas. Inclui 1.898 linhas de arquivo. Não é a contagem de funcionalidades. |
| Segunda leitura | 48.677 vínculos e entradas técnicas adicionais. Há sobreposição entre os catálogos. |
| Declarações | 471 controles ou modelos e 342 opções literais, 233 registros dimensionais e 105 registros dimensionais sem associação literal inicial. Campos gerados podem compartilhar uma fábrica. |
| Operações e saídas | 18 tipos de operação persistidos, inclusive tipos ocultos ou históricos. 10 pós integrados e rotas personalizadas e CPS. Os 216 pares documentais exigem verificar se a resposta correta é aceite ou recusa. |
| MCP | 47 ferramentas, 887 entradas de esquema e 232 valores enumerados. Confirmar versões, transportes, autorização, erros e efeitos. Os links aos campos apontam ao início da ferramenta no JSON. |
| Limites | 549 arquivos sem pista na primeira leitura, 435 associados na segunda e 114 para classificação dirigida. Há 164 controles sem correspondência textual direta nos testes pela busca usada. Nem a coincidência nem a ausência de um literal conclui a cobertura. |
| Aceites | Nenhum. Os vínculos de texto são candidatos. Validar aliases, inferências, campos efetivos, estado invisível, geradores, código morto e possíveis falsos positivos. |

Os índices técnicos apontam ao arquivo e à linha do trecho. A coluna de contexto pode ser abreviada, com símbolos de marcação substituídos para leitura segura. Consultar a fonte vinculada para a expressão integral, os tipos e as condições. Nem todas as relações podem ser deduzidas estaticamente. Os apontamentos de triagem permanecem ao lado dos cruzamentos para preservar o histórico da auditoria.

## Barreira anterior à primeira linha do porte

**Barreira histórica substituída.** Os itens abaixo são a proposta original. A regra de 01/01 divide a comprovação entre a [F0 revisada e as fases funcionais](FASES.md). As caixas ainda abertas preservam os requisitos de qualificação de produto. Não instalar, publicar ou iniciar uma máquina por causa deste documento.

- [ ] **G0.1** · Registrar SHA, árvore, manifesto, pacotes derivados, ambiente e perfis isolados. Conferir as revisões posteriores e separar regressões da referência.
- [ ] **G0.2** · Conciliar cada arquivo, ponto de entrada e regra com requisito identificável ou exclusão justificada e revisada. Incluir código gerado, listas por dados, scripts de empacotamento e ativos. Revisar os 549 registros de triagem, com prioridade para os 114 remanescentes.
- [ ] **G0.3** · Percorrer, no controle real, todas as edições e rotas aplicáveis desde ícone, arquivo ou comando. Identificar dinamicamente controles novos ou transformados. Incluir estados vazios, ocupados, inválidos, recuperados, condicionais, indisponíveis e autorizados. Resolver aliases e duplicatas com ID pai.
- [ ] **G0.4** · Conferir cada campo, opção e parâmetro por operação, host e contexto. Guardar valores iniciais, finais e efetivos, unidades, limites, regras cruzadas, foco, entradas e saídas, inclusive caminhos recusados. Resolver os 164 sinais de ausência em testes, sem presumir que são 164 lacunas funcionais.
- [ ] **G0.5** · Reconciliar nas duas direções código, telas, contratos, manuais, testes, uso observado e artefatos. Toda observação deve apontar a requisito e todo requisito aplicável deve possuir entrada, controle reproduzível, verificação e evidência. Itens sem teste automatizado precisam de roteiro verificável e evidência do controle.
- [ ] **G0.6** · Registrar 100% das combinações aplicáveis no denominador. Fechar órfãos, exclusões sem justificativa, referências ambíguas, campos sem regra, atividades sem evidência, estados não visitados e plataformas pendentes. Exigir zero casos sem classificação e zero requisitos sem controle.
- [ ] **G0.7** · Segundo revisor reproduz amostra orientada a risco, verifica o relatório completo e assina a conciliação. A referência é aprovada pelo mantenedor e a implementação requer autorização expressa posterior.

A análise documental não substitui G0.3–G0.7. Um item apenas observado no código fica pendente. Uma função interna pode atender vários requisitos. Cada ocorrência de um gerador pode representar muitos controles. A prova de completude é a conciliação e a ausência demonstrada de lacunas na revisão congelada.

## Sequência proposta e governança

Issue principal com escopo, resumo de cobertura, SHA, decisões e links. Sub-issues futuras por fase e por bancada somente quando autorizadas. Vínculo bidirecional entre sub-issue, requisitos, testes, evidências e divergências. Proposta de pasta na futura branch experimental — `docs/migracao-rust/inventario/fe9df17/`. Não criar links GitHub para documentos ainda locais. Manter evidências privadas fora do repositório e publicar futuramente apenas material autorizado e sanitizado.

| Fase | Entrega e condição de passagem |
|---|---|
| 0 | Referência, auditoria, cobertura e aprovação explícita. Nenhuma migração agora. |
| 1 | Comandos, estados e transições atuais por domínio. Identidade, revisão e autoridade únicas. |
| 2 | Medições comparáveis para identificar regressão. Nenhuma otimização ou nova meta de produto. |
| 3 | Após G0, réplica visual limitada e primeiro fluxo real do diâmetro à reabertura. Decisão do mantenedor antes de expandir. |
| 4 | Persistência, configurações, recuperação, compatibilidade v54 e reversão. |
| 5 | Cálculo por operação, isolamento por tarefa, importação e preservação das identidades. |
| 6 | Verificação integral de simulação, segurança e NC de cada família. |
| 7 | Cena com os mesmos modos, detalhes, gestos, seleções e desempenho comparável. |
| 8 | Cliente experimental isolado, sem gravação própria não qualificada. Simulação só após 6 para toda a sequência recalculada. |
| 9 | Bancadas completas, uma de cada vez. Não promover um catálogo de demonstrações. |
| 10 | Serviços, permissões, plugins, catálogo, MCP, chat, SolidCraft e desktop. Mapear contratos antes do piloto. |
| 11 | Matriz de paridade aprovada em todos os ambientes. Retorno comprovado. |
| 12 | Decisões independentes de canal, beta e retirada do Tauri. Nada automático. |
| 13 | Integração nova com OficinaCAD fora do porte, em planejamento independente. |

Preservar o trabalho anterior e seus 18 arquivos locais. Não copiar seu estado ou seus resultados como nova referência. Manter o Tauri, a PWA e o portátil enquanto o processo estiver em aberto.
