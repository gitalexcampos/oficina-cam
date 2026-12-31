# Registro por ID, cobertura e aceitação

[Guia](README.md) · [Índice](MATRIZ.md) · [Cruzamentos](AUDITORIA.md) · [Pendências](PENDENCIAS.md) · [Backlog](BACKLOG.md)

## Chaves e estados

Base única `fe9df17bdc9875d3366f924650b79fb10d4da0c5`. F identifica a fase de destino sugerida. Conferir a fase na auditoria inicial. P0 prioriza geometria, autorizações, estado, fabricação e retorno. P1 abrange os demais requisitos, inclusive aparência. Ambos são obrigatórios. Os IDs de jornada P01 a P55 têm dois dígitos e constituem dimensão separada.

O prefixo técnico indica o catálogo. O sufixo deriva dos primeiros 12 caracteres hexadecimais do SHA-256 do tipo, caminho e chave da ocorrência, com ordinal para colisões de chaves iguais. A chave pode incluir texto ou contexto. Preservar os IDs atribuídos mesmo se o usuário alterar nome, origem ou posição. Uma nova varredura produz candidatos à reconciliação, sem substituir automaticamente os IDs originais. Conservar aliases e registrar divisões, fusões e retiradas. Não reutilizar ID. Para variantes novas, usar chave semântica, por exemplo `CAM-face.facePattern.oneway.WIN-T.classic.mm`.

A caixa à esquerda fecha o registro após revisão. I significa implementação, V comparação visual, F comparação funcional e R retorno. O item nasce pendente. Um indicador associado ao código ou ao teste exige ligação a um requisito observável ou justificativa revisada de inaplicabilidade. Um item pai não fecha enquanto houver qualquer opção ou comportamento obrigatório pendente. A indicação de fase serve para atribuição inicial, sem substituir a decisão de aprovação.

## Ficha para cada item e variante

| Dimensão | Evidência obrigatória |
|---|---|
| Identidade | ID, pai, aliases, edição, prioridade, fase, issue, sub-issue futura, responsável, revisor e data |
| Versões | SHA da referência, tag pública, candidato, base de integração, hash de artefatos e dados, ambiente e dependências |
| Ambiente | Plataforma, aparelho, resolução física e lógica, escala, monitor, fonte, driver, GPU, navegador, WebView, ponteiro, teclado, idioma, modo, rede, cache e perfil |
| Rota | Entrada, painel, menu, comando, atalho, pré-condições, fixture, aba, configuração, operação, ferramenta, preset, seleção, revisão e autorização |
| Definição | Arquivo, linha, teste e contrato. Tipo, padrão inicial, unidade, precisão, incremento, limites, campo obrigatório ou opcional, dependências, visibilidade e editabilidade |
| Valor efetivo | Ao abrir, escolher ferramenta ou preset, trocar unidade, editar, mudar de aba, confirmar, calcular, salvar e reabrir. Verificar o valor consumido pelo motor |
| Interação | Rota normal e alternativa, ativação por teclado e gesto, confirmação, erro, interrupção, cancelamento, retomada, desfazer existente, foco e retorno à cena |
| Efeitos | Solicitação, resposta, registro canônico, arquivo, bloqueios, avisos, dados derivados, permissões, dados não revelados e persistência |
| Fabricação | Geometria, identidade, movimentos completos, material, colisões, pós, bytes e hash do NC, primeira divergência, justificativa ou recusa esperada |
| Prova | Captura do controle e candidata, diferença por região, árvore acessível, teste, log, passos reproduzíveis, retorno e anexos privados |
| Resultado | Pendente, equivalente, reprovado ou inaplicável comprovado. I/V/F/R individuais, exceção visual aprovada pelo mantenedor, backlog ou regressão, prazo e próxima decisão |

Guardar o material por `<SHA>/<host>/<ID>/` com entrada, metadados, capturas de controle e candidata, diferença, estados, teste e retorno. Nenhuma captura futura foi gerada nesta revisão. Não publicar dados privados, credenciais, caminhos pessoais, modelos de clientes ou programas identificáveis.

## Protocolos referenciados em ROTAS

- **T0** · Identidade da árvore, dependências e ambiente. Verificar os comandos em [package.json](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/package.json) e separar CI anterior, reprodução local, automação e aparelho real.
- **T1** · Manter os 25 controles CAM e as comparações rápida e completa. Expandir por operação, modelo, montagem e combinação aplicável. Conferir testes absolutos além do diferencial.
- **T2** · Mesmos dados, qualidade e estratégia. Separar legado, engagement do editor e auto do MCP. Alternar pares controle/candidato, frio e quente, medir mediana, P95, pausas, memória e incerteza. Apenas regressão.
- **T3** · Campo real, teclado, IME, decimal e fração, valor parcial e inválido, troca de unidade, entrada em toque ou caneta, seleção e retorno à cena.
- **T4** · Projeto antigo, v54 condicional, cópias, abas, estoque herdado, gravação interrompida, recuperação, reabertura e recálculo. Respeitar recusa de leitor anterior.
- **T5** · Execução isolada A–B–A, concorrência, cancelamento, resposta tardia e limites numéricos. Importador, transformações, IDs, tesselação, seleção, movimentos, material, alarmes e programa integral. Exigir bytes idênticos em condições determinísticas.
- **T6** · Plugins, catálogo, relatórios, permissões, MCP, chat, CPS e SolidCraft. Conferir efeito real, negativa, revogação, cancelamento e mudança de revisão por canal.
- **T7** · Matriz [visual](VISUAL.md) e cena representativa. Rotativo de quatro operações em 3450 × 1757 físicos a 150% e mesmo detalhe visível. Não somar ganhos ou incorporar alterações de PRs abertas.
- **T8** · PWA instalada offline, arquivo portátil sem servidor, armazenamento, atualização interrompida, reinstalação e retorno por plataforma. Perfis separados.
- **T9** · Reserva para iniciativa futura de OficinaCAD. Fora da migração atual.

## Auditoria de fechamento

1. Conciliar os conjuntos independentes de arquivos, controles, valores, ações, observações, variantes, testes, saídas e provas. 1.349 + 549 = 1.898 arquivos. Das 549 entradas, 435 têm pistas adicionais e 114 precisam de associação dirigida. Não converter essas somas em percentual de paridade.
2. Percorrer o controle real por todas as entradas e edições. Comparar lista de superfícies, árvore acessível, elementos criados e removidos, comandos configuráveis, controles virtuais e estados com ou sem plugins. Repetir em cada ambiente pertinente. Duas passagens independentes sem descoberta adicional complementam a inspeção de código.
3. Desdobrar cada valor finito, alternativa, estado e lado de uma condição. Nos intervalos contínuos, usar classes, fronteiras, valores internos e inválidos. Para interdependências testar combinações válidas e recusadas, identificando as inviáveis com justificativa. Não reduzir casos de segurança por amostragem.
4. Conferir nos dois sentidos declarações sem observação, observações sem fonte, ações sem rota, testes sem requisito, enumerações sem prova, atalhos e opções sem efeito. Falsos positivos e aliases exigem revisão. Para operação dinâmica registrar valor inicial, após carregamento e efetivamente utilizado.
5. Relatar total distinto de requisitos, variantes aplicáveis, observadas, testadas, aprovadas, reprovadas, pendentes e exclusões justificadas. Cobertura do controle = variantes com prova do controle ÷ variantes aplicáveis confirmadas. Paridade = variantes aceitas integralmente ÷ mesmo denominador. Denominador em aberto é indeterminado. Exigir todos os itens de G0 antes de iniciar o porte.
6. A cada nova main comparar arquivos adicionados, alterados e removidos e os consumidores afetados. Registrar SHA e efeitos por ID. Refazer observações e testes, mantendo o histórico anterior. Antes da substituição, reconciliar a main vigente. Uma PR aberta não altera a referência.
7. Corrigir exclusivamente regressão do porte. Defeito existente tem registro independente. Risco crítico exige revisão e suspensão da entrega afetada. Conservar controle, instalação e perfis separados. Reabrir a cópia íntegra em leitor compatível, recalcular e conferir as saídas. Nunca apagar o armazenamento para reverter.
