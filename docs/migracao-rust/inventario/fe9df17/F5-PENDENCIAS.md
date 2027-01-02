# #131 · Pendências de F5 após a solução dos 22

Posição de 02/01/2027. Esta tabela complementa [Fases](FASES.md) e
[Rotas](ROTAS.md). Cada linha tem um teste de continuidade e um limite.
Um resultado de painel, isoladamente, não certifica uma família. Os
[22 casos](BACKLOG.md#f5-22) foram [resolvidos no editor](F5-LIBERADOS.md) em
02/01/2027 e saem desta lista. As [cinco decisões técnicas](F5-REVISAO.md#cinco-decisões-de-revisão-pendentes)
continuam registradas para o que ficou fora deles. A 1, a 2 e a 3 estão encerradas quanto ao acesso ao núcleo pela
[ponte](F5-PONTE.md#revisão-independente), e cada cálculo que as usa ainda precisa da própria comparação. Não estender a solução dos 22 a
outras divergências. O [plano](F5-PLANO.md) define a ordem das etapas a partir do [mapa](F5-MAPA.md) do que falta.

| Rotas | Prova utilizável | Próxima comparação e restrição |
| --- | --- | --- |
| P16, V-IMP | [Face STEP](F5-FACES.md), [arestas e cadeias STEP](F5-ARESTAS.md) e [montagem](F5-PAINEIS.md). | Vínculo manual e alturas conferidos em duas vistas. Faltam a troca de instância, perfis CAD fechados, vistas oblíquas e a projeção XY geral, dependente da revisão 2. |
| P17 | [Origem XYZ](F5-REVISAO.md), [mudança do bruto](F5-PROGRAMA-T.md) e [zero por furo STEP](F5-ZERO-STEP.md). | Validação do painel nos dois alvos. Falta a associação no cliente. [Giro em Z de peça STEP](F5-ZERO-GIRO.md) conferido no painel de furação. [Cinco tipos de ponto STEP](F5-ZERO-PONTOS.md) conferidos na peça única. Repetir a troca em desenhos, por instância e nas demais operações. [Furo de malha](F5-ZERO-MALHA.md) conferido na reabertura de furação em peça única. |
| P21, FRT-16 | [Controle de entregas](F5-OPERACOES.md), [painéis](F5-PAINEIS.md), [reabertura](F5-PASSES.md). | Intercalar os dois controles de cancelamento de editor e projeto, navegação e troca de documento no cliente completo. Não transferir escolhas de mergulho ao worker. A revisão 4 é indispensável nos dois modos protegidos. |
| P22 | [Faceamento de bloco](F5-XYZ.md) e [por faces, silhueta e cavidade](F5-REGIOES.md). | Cálculo por área conferido. Faltam a escolha da área na tela, o material remanescente e o estoque de sequência. |
| P23 | [Cavidades isoladas](F5-OPERACOES.md). | [Desbaste 2D geral](F5-DESBASTE-2D.md) e suas [entradas e saídas](F5-ENTRADAS-SAIDAS.md) conferidos no cálculo. Faltam parede ativa, pontas abertas e entrada lateral. Conferir entrada e ligações de cada estratégia em limites abertos, fechados e compostos. Registrar ilhas e invasão da região. Projeção geral sujeita à revisão 2. |
| P24 | [Rampa e perfil](F5-REVISAO.md) e [programa](F5-PROGRAMA-T.md). | [Dez círculos resolvidos](F5-LIBERADOS.md). Manter os nove diagnósticos já documentados. [Perfis fechados não circulares](F5-PERFIL-FECHADO.md) e [entradas e saídas](F5-ENTRADAS-SAIDAS.md) conferidos no cálculo. Falta a escolha na tela. Preservar a guarda vertical e B22. |
| P25 | [Entalhe e chanfro](F5-OPERACOES.md), [lado manual](F5-ARESTAS.md) e [edição por ID](F5-LADOS-STEP.md). | Parâmetros por aresta e [reposicionamento da montagem](F5-MONTAGEM-LADOS.md) conferidos no Windows e no Edge. As 12 atribuições da referência JS nas duas peças continuam sem inferência Rust. A revisão 2 afeta a projeção e a 3 o compartilhamento do núcleo de entalhe em V. Manter o bloqueio do cálculo STEP. |
| P26 | [Rasgos, gravação e perfis laterais](F5-OPERACOES.md), [fresas especiais, macho e lateral de forma](F5-REGIOES.md). | Cálculo conferido, com [entradas e saídas](F5-ENTRADAS-SAIDAS.md). Faltam os controles na tela e a geometria do encaixe na montagem. O desbaste do macho continua sem saída. |
| P27–29 | [Centros STEP](F5-FUROS-STEP.md), [ciclos](F5-PAINEIS.md), [programa, ferramentas e pós](F5-PROGRAMA-T.md). | Ligar as escolhas ao programa e à biblioteca do cliente, comparar cada controlador e provar limites de diâmetro, aproximação e retirada. Manter a autorização individual e a revisão 4. |
| P30 | [Peças, furos e linhas na montagem](F5-PAINEIS.md). | [Troca de cópias](F5-MONTAGEM-COPIAS.md) conferida em cinco operações de furo. [Linhas e perfis de chanfro](F5-MONTAGEM-LADOS.md) conferidos em deslocamento, giro e perda parcial. Faltam zero por instância, demais operações, cálculo e persistência no cliente. |
| P31 | [Desbaste](F5-OPERACOES.md) e [hélices](F5-HELICES-EDITOR.md). | [Doze desbastes resolvidos](F5-LIBERADOS.md). [Alturas e ligações da grade fixa](F5-GRADE-FIXA.md) devolvidas, também no [faceamento e no 2D](F5-PONTE.md#alturas-do-faceamento-e-do-2d-b38). [Grade fixa por faces, silhueta e cavidade](F5-REGIOES.md) conferida. A malha adaptativa por área continua recusada. Os dois casos de hélice conferidos não liberam resíduos, obstáculos, múltiplas regiões ou cálculo geral. |
| P32 | [Ângulos de passe e reabertura](F5-PASSES.md). | Dez reaberturas do paralelo têm quatro referências distintas e dependem do cálculo adaptativo. Registrar B23 e preservar revisão 1 sobre contatos. Faltam também complementos, ilhas, acabamento multicamada e curvatura geral. |
| P33 | [Poses A/B](F5-EDITOR.md), [3+1](F5-PAINEIS.md) e [posições salvas](F5-POSICOES.md). | Sequência, máquina, fixação, reorientação e resposta atrasada conferidas no painel com furação manual. Faltam as demais operações nas posições, ordem e edição das linhas e o encaixe no cliente, com B34 e B36. Cálculo com placa, castanhas ou contraponto depende de P19. Verificação do programa inteiro em F6 (B35). |
| P34 | [Rotativo contínuo](F5-OPERACOES.md), [B20](BACKLOG.md). | Conferir costura, sincronismo, limites e avanço inverso nas variantes suportadas. O exemplo isolado com coordenadas não finitas do JS continua bloqueado. |

Antes de qualquer passagem, confrontar as 18 operações e suas variantes com os
critérios de F5, incluindo parâmetros, identidade, seleção, cálculo e descarte de
respostas. Contar exemplos repetidos em idiomas separadamente de diferenças
geométricas. Não remover da matriz um cenário indisponível.

## Consequências nas fases seguintes

| Fase | Dependência que permanece |
| --- | --- |
| F6 | Cada sequência precisa estar íntegra e recalculada. Um pedido bloqueado impede conferir as etapas que consomem sua trajetória ou estoque. Não pular a operação nem aproveitar a última prévia. |
| F7 | Usar somente resultados conferidos. Verificar cena, detalhe e perda de superfície por alvo sem desenhar uma trajetória inexistente. |
| F8 | Em domínio incompleto, manter leitura. Abertura e restauração de sessão preservam pedidos indisponíveis e exigem novo cálculo. |
| F9 | Conferir controles, estados, acessibilidade e traduções nas interfaces com os bloqueios ativos. |
| F10 | SDK, plugins WASM, assistência e integrações preservam os mesmos limites. Dados externos não autorizam usinagem. |
| F11 | A paridade e homologação integrais continuam abertas enquanto houver diferenças. |
| F12 | F11 e decisão expressa continuam obrigatórias. Nenhuma mudança de distribuição, produto estável ou canal de atualização. |
