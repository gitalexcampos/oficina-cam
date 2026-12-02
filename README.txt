OFICINA CAM 0.48 — PROTOTIPO

Abra Oficina-CAM.html em Chrome ou Edge. A versão portátil não exige instalação ou servidor. Arquivos STL são processados localmente.

Implementado: STL binário/ASCII; visualização rotacionável; acabamento paralelo X/Y com envelope superior conservador; fresas esféricas/retas; desbaste raster em camadas; faceamento; seleção do zero por pontos no bloco; parâmetros de bloco/ferramenta; exportação Mach3 .tap; simulação animada da ferramenta e remoção aproximada do bloco.

AJUDA NOS CAMPOS E COMANDOS

Deixe o mouse parado sobre uma opção por cerca de 1,5 segundo para abrir uma dica explicando sua função. Há ajuda nos ícones da barra superior e nos campos de operações, ferramentas, bloco, orientação e origem, além dos comandos de projeto e simulação. Alguns ajustes incluem pequenos desenhos ilustrativos.

Ao navegar com o teclado, o foco no controle também mostra a ajuda. Pressione Esc para fechar a dica. Consultar a explicação não altera parâmetros, seleções ou percursos da usinagem.

PROJETOS PORTÁTEIS (.OFCAM)

Use Abrir projeto e Salvar projeto diretamente na barra superior. Na primeira gravação, escolha onde guardar o .ofcam; se o navegador não permite gravar diretamente, o arquivo é baixado. Em Opções do projeto, abaixo da árvore, é possível editar o nome e usar Salvar como… para criar outra cópia. O .ofcam pode ser transferido a outro computador ou aberto mais tarde.

O projeto inclui a geometria original do STL antes da orientação aplicada, a orientação da peça, margens do bloco, zero G54 e sentido dos eixos, operações na ordem programada com parâmetros e fresas, seleções de área, rascunho atual e preferências de visualização. Cada operação e o rascunho guardam seus próprios dados de fresa. Um rascunho incompleto pode ser salvo; os parâmetros precisam ser válidos antes do cálculo.

O STL externo não precisa acompanhar o .ofcam: a geometria já fica incorporada. Abrir projeto restaura esse conteúdo mesmo em outro computador. O programa pede confirmação antes de substituir um trabalho com alterações não salvas. Ao editar cada operação, a aba Ferramenta já mostra seus parâmetros de fresa salvos. A biblioteca local não é sobrescrita e não precisa conter essa fresa para abrir ou calcular a operação.

Os percursos e a remoção simulada não são gravados no arquivo. Ao abrir, todas as operações ficam pendentes. Use Recalcular operações para gerar os caminhos com os parâmetros salvos; o recálculo não começa automaticamente. Depois confira a simulação antes de exportar o programa Mach3. O .tap executa na máquina, enquanto o .ofcam permite reabrir e editar o projeto.

SALVAMENTO AUTOMÁTICO: depois da primeira gravação, alterações são guardadas após cerca de 4 segundos sem editar, ou a cada 30 segundos de edição contínua. O processo não recalcula os percursos. Quando há permissão de escrita, atualiza o mesmo arquivo .ofcam. Se não puder gravá-lo, mantém uma cópia de recuperação local no navegador. A situação aparece abaixo da árvore; Opções do projeto oferece Recuperar cópia local quando houver uma cópia disponível.

A recuperação pertence ao mesmo navegador, perfil e endereço do aplicativo; não é enviada à nuvem. Limpar os dados do navegador pode apagá-la. Alterações feitas pouco antes de uma falha podem não ter entrado na última cópia. Use Salvar projeto antes de fechar ou levar o trabalho a outro computador, principalmente quando o estado indicar que há apenas recuperação local.

ATUALIZAR MODELO: clique no modelo da árvore e use Atualizar modelo no painel, ou clique com o botão direito no modelo ou na pasta Modelos e escolha Atualizar modelo. O app relê o STL vinculado e compara seu conteúdo. Se não mudou, conserva a peça e os percursos. Se mudou, mantém a orientação, as margens, o G54, as operações e seus parâmetros, mas invalida todos os percursos e simulações anteriores, mesmo se as dimensões forem iguais. Referências automáticas de alturas/zero acompanham o modelo atualizado; confira a montagem antes de recalcular.

Quando o STL mudou, o aplicativo tenta reconhecer e preservar faces e cavidades que continuam existindo na peça. Se alguma região não puder ser confirmada, a operação fica marcada para revisão e não pode ser recalculada. As partes reconhecidas permanecem selecionadas; na aba Geometria, acrescente ou corrija as regiões necessárias e use Confirmar região revisada antes de calcular e atualizar a operação. O modo Faces/Cavidades é mantido; a operação não muda automaticamente para Bloco inteiro. Mesmo quando todas as regiões são reconhecidas, os percursos anteriores são invalidados. Após revisar, use Recalcular operações e salve o projeto novamente para guardar a peça atualizada.

Quando disponível, o aplicativo lembra uma referência autorizada ao arquivo STL neste navegador e neste endereço. Atualizar modelo usa esse vínculo e só abre o seletor se não houver acesso ao arquivo, se ele não for encontrado ou se o projeto estiver em outro computador. Escolher outro STL…, no painel aberto ao clicar no modelo, abre sempre o seletor para substituir a peça ou indicar novamente o arquivo. O navegador não permite buscar livremente arquivos por seu caminho. A referência local facilita atualizações; abrir o .ofcam continua independente dela. Cancelar a seleção ou falhar na leitura preserva o trabalho atual.

LIMITES DE USINAGEM: as linhas superior (azul) e inferior (laranja) delimitam a altura da ponta em corte para todas as estratégias. Escolha uma referência (topo do bloco, topo/base do modelo) e um deslocamento, ou Z personalizado relativo ao zero G54. Positivo sobe; negativo desce. Use Ver linhas na vista lateral para comparar com o modelo. Retrações e deslocamentos rápidos em XY podem usar alturas locais mais baixas quando o estoque remanescente permite; início, fim e trocas de operação conservam o Z seguro. No Desbaste Adaptativo 3D, aproximações verticais podem descer em rápido por espaço comprovadamente removido antes de iniciar o corte. Os limites são arredondados para dentro da faixa na precisão de 0,001 mm do Mach3. No paralelo, os trechos fora da faixa são omitidos. O desbaste para na linha inferior; o faceamento mantém o topo do bloco e exige que ele esteja dentro da faixa.

TOPO PREVIAMENTE PREPARADO: se a linha superior ficar abaixo do topo do bloco, a operação pressupõe que o excesso acima já foi removido. A simulação inicia na área preparada e preserva as partes altas do STL com sobremetal. O faceamento não permite preparar uma altura mais baixa: passa no topo original do bloco. Isso vale para a prévia isolada. Em Simular selecionadas, o bloco começa cheio e mantém o material removido pelas operações anteriores. Os limites controlam a ponta, não a altura da haste/porta-ferramenta.

Ainda não implementado: suavização industrial de trajetórias, colisões com haste/porta-ferramenta/fixação, escala do STL, verificação de curso da máquina.

Os percursos usam segmentos lineares e arcos XY verificados no Desbaste Adaptativo 3D e nos Contornos 2D. No Paralelo 3D por tolerância, arcos ZX (G18) ou YZ (G19) também podem ser usados quando certificados contra o STL. Centros IJK são incrementais (G91.1); o programa retorna a G17 no fim da operação. As hélices continuam segmentadas. O botão Cancelar cálculo interrompe o processamento e descarta o percurso incompleto. No desbaste raster e nas estratégias tradicionais com áreas restritas, as entradas são verticais; o Desbaste Adaptativo 3D usa entrada helicoidal em bolsões fechados. A preparação do estoque e o corte ao centro da fresa devem ser conferidos.

FACEAMENTO: passa a fresa de fundo plano somente sobre o topo do bloco, sem descida, espessura removida ou sobremetal. Defina o topo na configuração do bloco e ajuste passo lateral, direção X/Y, extensão e padrão. Há uma única altura; a camada máxima e o Z final não são opções desta operação. A extensão soma ao raio para aproximar e conectar linhas fora do bloco. Zigue-zague alterna a direção; sentido único retrai a cada linha. A faixa de alturas deve incluir o topo. O G-code arredonda esse plano para cima quando necessário, em menos de 0,001 mm, para não entrar no bloco. Projetos antigos são ajustados para essa passagem no topo e exigem recálculo.

Referência de estratégia: https://help.autodesk.com/cloudhelp/ENU/Fusion-CAM/files/2D-FACE-STEPS.htm

SELEÇÃO DIRETA NA VISTA 3D: clique em Definir zero, na barra da visualização, e depois no ponto desejado na face superior do bloco. Há nove pontos: quatro cantos, quatro meios de borda e o centro. Eles acompanham rotação e zoom, e também podem ser selecionados por teclado. O clique altera XY para os limites do bloco e preserva a referência Z atual. Escape ou Cancelar sai sem alterar o zero. A seleção invalida o percurso e a simulação anteriores; recalcule antes de exportar.

PONTO ZERO G54: escolha a referência XY (limites do modelo, limites do bloco ou personalizada) e um dos nove pontos: quatro cantos, quatro meios de borda ou centro. A referência Z pode ser o topo do STL, topo do bloco, base do modelo, base do bloco ou altura personalizada. Um marcador na vista 3D indica o zero. A configuração padrão continua sendo X/Y mínimos do modelo e Z no topo do STL.

Coordenadas personalizadas são medidas no STL reposicionado: X/Y mínimos = 0, topo = Z0 e base = -altura do STL. Defina o mesmo ponto como G54 no Mach3. O programa apenas transforma as coordenadas exportadas; não configura os offsets da máquina com G10/G92. O caminho físico em relação à peça não muda. A posição XYZ da simulação é exibida no G54 escolhido.

Z é a ponta da ferramenta. O programa cancela compensação de comprimento (G49); zere a ponta manualmente. Bloco vai da base do STL menos a margem inferior até o topo do STL mais a margem superior. O percurso da ferramenta ultrapassa a margem pelo raio. Topo do bloco e Z seguro continuam medidos em relação ao topo do STL. O painel Ponto zero informa o valor da retração em coordenadas G54. Alterar a origem exige recalcular o percurso antes de exportar.

O acabamento exige desbaste prévio. Entradas verticais exigem ferramenta com corte ao centro e parâmetros adequados. Z seguro deve superar bloco e fixações. G64 usa velocidade contínua por padrão; G61 permanece disponível em Passadas → Movimento no Mach3. O arredondamento CV depende do controlador e das configurações da máquina, não da tolerância do CAM. F1500 em G21/G94 significa 1500 mm/min (25 mm/s). Não há qualificação em máquina real.

VISUALIZAÇÃO DO STL: a peça é renderizada inteira, sem pular triângulos. Superfície sólida com profundidade WebGL e iluminação; normais suavizadas preservam quinas e não alteram a geometria de usinagem. Se WebGL não estiver disponível, o desenho alternativo também conserva todos os triângulos.

SIMULAÇÃO: calcule o percurso e clique em Simular. Use Pausar, Reiniciar, velocidade (1x a 200x), barra de progresso ou Ver resultado final. Alterar parâmetros invalida a simulação. A visualização permite alternar o STL e o material simulado.

A prévia isolada começa com um bloco cheio até o topo inicial da operação, mesmo no acabamento. Simular selecionadas começa no bloco original e acumula somente a remoção das operações marcadas, na ordem da árvore, sem repor material entre elas. Calcula a varredura da parte cortante da fresa sobre amostras XY. A qualidade Rápida usa até 100 amostras no lado maior, Detalhada até 400 e Acabamento até 900. A malha considera tamanho do bloco, ferramentas e passo do acabamento, independentemente da resolução usada para calcular o percurso. O painel informa o espaçamento efetivo: detalhes menores podem não aparecer. O volume removido é aproximado. O resultado não certifica ausência de colisões, esforço de corte ou precisão dimensional.

INSPEÇÃO DO ACABAMENTO: clique em Simular e Inspecionar acabamento. O programa reconstrói o resultado final com a qualidade mais alta, mostra o material, oculta ferramenta/percurso/limites e ativa luz rasante. Gire com o botão esquerdo, faça pan com o direito e aproxime com a roda. Em Luz e visualização, ajuste direção da luz, contraste e exibição da ferramenta. Há iluminação de estúdio e rasante para destacar marcas e degraus. Alterar a qualidade pausa a reprodução e reconstrói o material desde o bloco inicial até a posição escolhida; não amplia uma simulação grosseira já pronta. Percursos, avanços, tempo e G-code não mudam.

A superfície usa profundidade e iluminação 3D, preservando as alturas amostradas e as descontinuidades das paredes. O sombreamento interpola a luz, não apaga marcas da malha de remoção. A qualidade Acabamento custa mais processamento. Em navegadores sem aceleração 3D, uma prévia simplificada é identificada no painel. Esta é uma previsão geométrica da ferramenta: não calcula rugosidade real (Ra), vibração, flexão, desgaste ou comportamento do material. Não há exagero da escala Z.

As cores dos percursos são: vermelho para entradas em hélice/rampa e mergulhos dentro do bloco; verde para passes de corte; amarelo para rápidos, retrações e trechos externos. A ferramenta da simulação usa a mesma classificação. Marque as caixas na árvore para exibir os percursos e escolher quais operações entram na simulação e no G-code. A simulação começa com os percursos ocultos; Mostrar percursos, no painel direito, permite exibi-los. Ao fechar, os percursos ficam ocultos e a vista, o bloco e o STL originais são restaurados, mantendo as operações marcadas. Marcar/desmarcar uma operação ou ativar Mostrar percurso volta a exibir a seleção. Clicar no nome abre os parâmetros, sem alterar as caixas. A cor considera o tipo de movimento e o envelope do bloco com o alcance da fresa; não mede o contato real com o material restante. A ferramenta é desenhada por cima do material para facilitar a leitura e tem comprimento visual limitado. A simulação começa na primeira posição XY a Z seguro. O tempo soma movimentos a avanço constante, com rápidos assumidos de 3000 mm/min; exclui aproximação inicial, pausas, aceleração/desaceleração, comportamento G61 e tempo do spindle. Não é previsão do tempo real de ciclo.

Valide num simulador independente e faça teste no ar antes de usinar. Os valores padrão são exemplos, não recomendações para um material específico.

Algoritmo no modo Fixa: recorta os triângulos por células XY e guarda o Z máximo de cada célula; calcula o envelope da fresa sobre as células. Expande a consulta pelo comprimento do segmento para proteger também os movimentos interpolados. O resultado é conservador e pode deixar sobremetal adicional. No modo por tolerância, Paralelo 3D e Desbaste em camadas consultam diretamente os triângulos e a geometria da fresa. Veja as diferenças por operação em RESOLUÇÃO POR TOLERÂNCIA EM TODAS AS OPERAÇÕES.

Limites: 25 MB, 250 mil faces, dimensões até 2000 mm, 180 mil células e 350 mil pontos nas estratégias tradicionais. Desbaste Adaptativo 3D não tem limite fixo de alturas ou pontos. Modelos muito complexos podem atingir o limite de cálculo. Use mm; STL não define unidade. Reentrâncias são tratadas pelo envelope superior.

Desenvolvimento: Node.js; npm test executa os testes de CAM e simulação; node serve.mjs serve dist em http://127.0.0.1:4173. node portable.mjs DIRETORIO gera a versão HTML única.

Referência de comandos Mach3: https://www.machsupport.com/wp-content/uploads/2013/02/Mach3Mill_Install_Config.pdf


SELEÇÃO DE ÁREA: na aba Geometria de cada operação, Bloco inteiro mantém o percurso completo. Silhueta usa a união da projeção XY dos triângulos STL, preservando concavidades e furos passantes. Limitar por face permite adicionar/remover regiões planas conectadas clicando na vista 3D. Limitar por cavidade seleciona as aberturas em cadeia. Os botões ficam nas opções da operação, e o painel permanece aberto durante a seleção. Concluir, Esc ou sair da aba encerra a seleção por clique e mantém os contornos escolhidos. Limpar todas as seleções remove todas as faces e cavidades da operação em edição, inclusive as guardadas no outro modo, sem alterar as demais operações. O modo da área é mantido; em Faces ou Cavidades, escolha outra região antes de calcular. A seleção aparece em roxo; importação de outro STL a limpa. STL não possui faces CAD: curvas são trianguladas; use silhueta ou várias seleções. Exemplo com faces planas permite experimentar.

CONTENÇÃO: a malha mantém somente células integralmente cobertas pela área e recua o percurso pelo raio da fresa, com folga de arredondamento. Pode deixar uma faixa sem corte junto à borda; reduza a resolução para aproximar. Furos cegos continuam dentro da silhueta se houver fundo projetado; use faces para restringir uma região específica. A seleção limita XY e combina com os limites Z. Faceamento usa sempre o topo do bloco, independentemente da altura da face clicada. Nas estratégias tradicionais com área restrita, entradas ocorrem verticalmente dentro da região; valide o material prévio e a fresa. Simulação e G-code usam o mesmo percurso recortado.


RETORNO DO CÁLCULO: progresso, sucesso e falhas aparecem junto ao botão Calcular percurso. O corte útil é comparado à profundidade dos pontos que restaram após os limites de área e Z, não à altura inteira do STL. Se insuficiente, o aviso informa os dois valores. Ajuste a área ou o limite inferior; nunca declare comprimento de ferramenta maior que o real. O cálculo pode ser cancelado. As operações continuam até terminar, encontrar um erro de geometria/parâmetros ou ser canceladas. Após 120 segundos, o aplicativo avisa que o cálculo continua; não descarta mais um percurso apenas pelo tempo decorrido. Os limites geométricos de cada estratégia permanecem.


PROGRAMA COM MÚLTIPLAS OPERAÇÕES:
1. Escolha o STL, bloco e G54 antes de adicionar a primeira operação.
2. Configure uma operação e clique em Calcular percurso. Dê um nome, informe o número da ferramenta e clique em Adicionar operação.
3. Clique em Nova operação, configure e calcule o próximo percurso, e adicione. A lista guarda uma cópia independente dos parâmetros, faces selecionadas e percurso.
4. Use as setas para reordenar, Editar para carregar uma operação, recalcule e Atualizar operação para salvar. O tipo da operação salva fica bloqueado; crie uma nova operação para outra estratégia. Alterações pendentes bloqueiam exportação/simulação até atualizar ou descartar a edição; Descartar edição conserva a operação salva. Remover exclui só aquele item. Ao fechar ou sair do painel com alterações pendentes, o aplicativo pergunta se deseja adicionar/atualizar, descartar ou continuar editando. Uma operação ainda não calculada pode ser adicionada como pendente para calcular depois.
5. Marque as caixas das operações desejadas. Simular selecionadas percorre somente as marcadas na ordem da árvore, desde o bloco cheio, mantendo a remoção acumulada e usando a fresa de cada operação. Mostra o nome, posição na sequência selecionada e ferramenta em uso. Reiniciar e retroceder recompõem o material dessa seleção. Nenhuma operação desmarcada é presumida executada. A prévia não pausa nas trocas; o tempo delas não é contado.
6. Exportar selecionadas gera um .tap somente com as operações marcadas, na ordem da árvore, com um único M30 final. Rascunhos não adicionados não entram no arquivo. É necessário selecionar ao menos uma operação e recalcular as marcadas que estiverem pendentes. Operações desmarcadas pendentes não bloqueiam a exportação. A seleção acompanha o .ofcam; operações novas e projetos antigos começam marcados.

TROCA MANUAL: ferramentas são identificadas pelo número informado, usado como etiqueta nos comentários (não chama T/M6 nem macros da máquina). Operações podem usar o mesmo número com dados de fresa diferentes; o aplicativo avisa sem bloquear. Monte a primeira ferramenta e zere a ponta antes de iniciar. Entre operações, retrai ao maior Z seguro configurado na sequência e desliga o spindle. Se mudar o número ou a geometria da ferramenta (tipo, diâmetro, corte útil ou ângulo cônico), emite M0 e instruções de troca manual, mesmo que o número T continue igual. Alterar apenas avanços ou rotação com a mesma geometria e número não acrescenta uma troca. Após trocar, refaça o zero Z da ponta no MESMO referencial físico G54, sem alterar XY; se o topo original já foi usinado, não zere indiscriminadamente na nova superfície. Confira a posição/altura segura e retome com Cycle Start. Mantém G49, sem compensação automática de comprimento. Não move para uma estação de troca, não detecta fixações e não foi qualificado na máquina real.

O bloco, a orientação da peça, a origem G54 e os sentidos dos eixos podem ser alterados em Configuração mesmo com operações salvas. A montagem é compartilhada: uma alteração invalida todos os percursos e a simulação anterior, mantendo as operações, suas fresas e parâmetros. As alturas e áreas de corte continuam independentes por operação. Referências automáticas acompanham a nova montagem; confira também valores personalizados. A sequência não recalcula engajamento, nem detecta se uma operação pressupõe material removido sem que outra realmente o tenha removido; verifique a remoção acumulada.

RECÁLCULO NA ÁRVORE: operações pendentes têm contorno tracejado laranja. Clique em Recalcular operações abaixo da lista e acompanhe a barra de progresso e a mensagem da operação em cálculo. Cancelar recálculo interrompe o trabalho; as operações ainda não concluídas permanecem pendentes. O recálculo não começa automaticamente após uma alteração. Para atualizar somente uma operação com os parâmetros salvos, clique nela com o botão direito e escolha Atualizar percurso. Shift+F10 ou a tecla de menu de contexto também abrem essas ações pelo teclado. Percursos pendentes de operações marcadas impedem sua simulação e exportação.

Ao atualizar o STL ou aplicar uma nova orientação, o aplicativo tenta preservar as faces e cavidades reconhecidas. Seleções não confirmadas deixam a operação destacada para revisão e impedem o recálculo. Abra Geometria, confira ou corrija a seleção e use Confirmar região revisada antes de recalcular. O modo da área é mantido; ele não muda automaticamente para Bloco inteiro.

Limites da sequência: 20 operações. O orçamento de 2 milhões de pontos considera somente as outras estratégias; pontos de Desbaste Adaptativo 3D não entram nessa contagem. Use Salvar projeto para guardar a sequência, o modelo e os parâmetros antes de sair. Confira o estado do salvamento automático abaixo da árvore; alterações ainda não gravadas podem ser perdidas ao recarregar/fechar. O arquivo .tap não serve para reabrir/editar o projeto CAM; use o .ofcam.

Referência M0/M5/M30 (manual Mach3, seção 10.8): https://www.machsupport.com/wp-content/uploads/2013/02/Mach3Mill_1.84.pdf


CONTORNO POR CLIQUE NA FACE: abra a operação e, na aba Geometria, clique em Limitar por face e depois na superfície desejada. A região aparece em roxo e suas bordas em rosa, sem as diagonais internas da triangulação. Clique em outras faces para somar regiões; clique novamente para retirar. Concluir, Esc ou sair da aba encerra a seleção por clique. Calcule e adicione/atualize a operação na sequência. Cada operação guarda a própria seleção; durante Simular selecionadas, mostra o contorno da operação em andamento.

Silhueta da peça inteira continua usando todo o modelo. Silhueta de faces limita à união das projeções XY das faces clicadas, conservando recortes e furos da face. A fresa inteira fica contida nessa região, com a margem conservadora da malha. Alturas superior/inferior e plano final do faceamento permanecem independentes: o clique seleciona área, não profundidade. Em STL, faces planas conectadas são agrupadas; superfícies curvas são trianguladas e podem exigir várias seleções.


ORIENTAÇÃO DA PEÇA: abaixo de Modelo, informe os ângulos X, Y e Z e clique em Aplicar orientação, ou use os botões ±90°. Restaurar orientação original retorna ao STL importado. A rotação modifica os triângulos usados pelo CAM, pelo cálculo de silhuetas/faces, pelo G-code e pela simulação. Arrastar a vista continua girando apenas a câmera. Não há movimento de eixo A/B/C: monte fisicamente a peça nessa orientação na máquina XYZ.

Os ângulos são absolutos em relação ao modelo importado, aplicados na ordem X, depois Y, depois Z (eixos fixos, regra da mão direita). Cada aplicação parte do original, sem acumular deformação. O modelo é girado pelo centro de sua caixa e reposicionado com XY mínimos em zero e topo em Z0. O bloco ajusta as dimensões à nova orientação, preservando as margens X, Y, superior e inferior. Não mantém um bloco de dimensões fixas.

Ao aplicar, invalida os percursos de todas as operações e a simulação anterior. O aplicativo tenta preservar as faces e cavidades reconhecidas; regiões não confirmadas exigem revisão na aba Geometria. Referências automáticas de zero/alturas acompanham as novas dimensões; valores personalizados são mantidos e precisam ser conferidos. Ângulos pendentes impedem calcular/adicionar operações. A orientação pode ser alterada com operações salvas; depois use Recalcular operações na árvore. Rotacionar permite escolher uma montagem, não torna reentrâncias acessíveis em 3 eixos.


INTERFACE DE MANUFATURA: barra superior com ícones para importar STL, configurar montagem, escolher faceamento/desbaste/paralelo, calcular, simular e pós-processar. Importar STL abre diretamente a janela de arquivos; após uma importação válida, abre Orientação à direita. Os demais ícones abrem seus painéis de opções. A árvore à esquerda organiza Modelo, Configuração 1 e operações na ordem de execução. Clique no nome de uma operação para editar; use as setas para reordenar. Nova operação inicia outro percurso. Após calcular, Adicionar operação salva na árvore. Fechar ou sair do painel de uma operação com alterações pendentes abre as escolhas Adicionar/Atualizar, Não adicionar/Descartar ou Continuar editando; Descartar edição conserva a operação salva. Simular abre os controles, incluindo Simular selecionadas. Pós-processar abre a exportação Mach3. Abrir projeto e Salvar projeto são botões diretos na barra superior. Opções do projeto, abaixo da árvore, abre nome, Salvar como e recuperação local. Clique no modelo para Atualizar modelo ou Escolher outro STL. Salve o projeto antes de fechar a aba para continuar a programação depois.

FERRAMENTAS PADRÃO: a operação inicia com fresa de topo reto Ø4 mm e corte útil de 15 mm. A biblioteca inclui essa fresa, uma esférica Ø4 mm com corte útil de 12 mm e uma cônica esférica com ponta R0,5 mm (diâmetro de 1 mm), corte útil de 20 mm e ângulo de 4,18° por lado (8,36° total). Os três cadastros são acrescentados uma única vez; ferramentas existentes, edições e exclusões são preservadas. Os números T são escolhidos entre os disponíveis. Avanços e rotação continuam valores iniciais editáveis.

SELEÇÃO DE CAVIDADES EM CADEIA: abra a operação e, na aba Geometria, clique em Limitar por cavidade, ou escolha Cavidades · selecionar aberturas. A vista muda para Topo. Clique dentro da abertura; o programa procura o contorno da abertura mais alta acima da superfície atingida pelo ponto, projeta o contorno em rosa no topo do bloco e preserva ilhas internas. Essa projeção é apenas visual: a altura da abertura e os cálculos permanecem iguais. Funciona também em furos passantes, onde não há piso sob o clique. A seleção permanece ativa: clique nas outras aberturas para adicionar, ou novamente na mesma cadeia e altura para retirar. Use Concluir ou Esc quando terminar. A lista da aba Geometria permite remover cada cavidade, e Limpar todas as seleções esvazia as faces e cavidades desta operação. Todas usam a ferramenta e os parâmetros da mesma operação; para parâmetros diferentes, adicione outra operação.

Em Altura da próxima seleção, use Automática para encontrar a abertura, ou Manual para escolher outra seção horizontal: 0 corresponde ao topo do STL, valores negativos descem na peça. A altura da silhueta define o limite XY; configure a profundidade e o topo de usinagem na aba Alturas. Em Contornos 2D com altura automática, cada cavidade usa a altura da própria abertura; Linha inferior usa a mesma altura final para todas. As regiões separadas recebem retração entre os percursos. Confira sempre o contorno rosa antes de calcular. Quando a cavidade possui canais que se abrem pelas laterais, a seleção inclui esses canais e termina nas bordas do retângulo XY da peça. A lista identifica essas aberturas. O ponto deve atingir uma superfície abaixo do plano da abertura; cliques no espaço externo não selecionam uma cavidade aberta. Malhas com cadeias quebradas ou ramificadas continuam sendo recusadas: não há fechamento de fendas do STL. Pequenas descontinuidades ou defeitos podem impedir a seleção.

As cavidades e suas ilhas ficam guardadas com cada operação, são restauradas ao editar e aparecem na simulação. Alterar a altura da próxima seleção mantém os contornos anteriores, permitindo selecionar aberturas em níveis diferentes. Importar outro modelo ou aplicar uma rotação exige nova seleção. A busca ocorre separadamente da interface e pode ser cancelada pelo botão de cavidade na aba Geometria ou por Esc. Sair dessa aba também encerra a seleção por clique.

BIBLIOTECA DE FERRAMENTAS: clique em Ferramentas na barra superior, depois Nova ferramenta. Preencha nome, número T, topo reto/esférica, diâmetro, corte útil, avanço, mergulho, rpm e observações. Salvar ferramenta persiste o cadastro neste navegador e neste endereço. Copiar da operação preenche os valores atuais para um novo cadastro. Cada número T é único na biblioteca.

Para reutilizar, selecione o cadastro e clique em Usar na operação; ou abra a aba Ferramenta da operação e use Escolher da biblioteca > Aplicar ferramenta. Os dados substituem a fresa da operação em edição e seu percurso é invalidado para recálculo. Recalcule e atualize a operação para salvar a troca. As demais operações guardam os próprios valores: aplicar, alterar ou excluir um cadastro não muda essas operações. Se outra operação já usar o mesmo número T, aparece um aviso sem impedir a aplicação. A compatibilidade com a estratégia continua sendo verificada; faceamento exige fresa plana. Passo lateral, camada máxima e Z seguro não são alterados pela biblioteca.

Exportar biblioteca .json gera o backup para outro navegador/computador/endereço. Importar acrescenta cadastros, ignora cópias idênticas e cancela toda a importação se uma T já existir com outros dados. Limites: 500 ferramentas e arquivo de até 1 MB. A gravação só é confirmada se o navegador aceitar o armazenamento; dados inválidos existentes não são sobrescritos. Não existe sincronização na nuvem. Limpar dados do navegador ou usar outro perfil/endereço separa ou apaga a biblioteca. No HTML portátil, o armazenamento depende do navegador e do caminho do arquivo: mantenha backups .json, especialmente antes de mover o HTML. O backup da biblioteca não inclui o projeto nem a sequência de operações: use Salvar projeto .ofcam para isso. As fresas salvas nas operações são restauradas diretamente nos campos ao editá-las, sem um seletor separado de fresas do projeto. Abrir um .ofcam mantém a biblioteca deste navegador separada, sem sobrescrever cadastros.

CUBO DE ORIENTAÇÃO: no canto inferior direito, acompanha a câmera com faces Superior, Frontal, Direita, Traseira e Esquerda e eixos XYZ coloridos. Clique em uma face visível para alinhar a vista; o botão de casa retorna à isométrica. Também funciona por Tab e Enter/Espaço. O cubo altera apenas a visualização: rotação física do STL continua em Configuração > Orientação.


SENTIDO DOS EIXOS DO ZERO: Configuração > Zero G54 > Direção de X positivo. Escolha X+, Y+, X− ou Y− da peça. O botão Inverter X e Y gira ambos 180°. Y acompanha X e Z+ fica para cima; nunca espelha um eixo isolado. O marcador mostra setas nomeadas X+/Y+/Z+. A escolha transforma as coordenadas do .tap, as leituras da simulação e a direção das passadas. Monte fisicamente a peça com esses sentidos alinhados aos eixos XYZ da máquina; G54 continua definindo o ponto zero, sem reconfigurar motores, G68 ou eixos rotativos. A orientação do zero pode ser alterada com operações salvas e deixa todos os percursos pendentes de recálculo. O padrão mantém o G-code anterior. A projeção da câmera foi corrigida: vista Superior tem X+ à direita e Y+ para cima, sem espelhamento. Cubo e botões de vista acompanham os eixos G54.


NAVEGAÇÃO: arrastar com botão esquerdo gira a vista; com botão direito desloca a vista (pan). A roda faz zoom. O menu de contexto é desativado apenas na área 3D. Ajustar recentraliza e restaura o zoom. Pan/rotação não mudam a peça, o zero ou o G-code. Clique esquerdo sem arrastar continua selecionando faces quando esse modo está ativo; botão direito nunca seleciona faces.

FRESA CONICA COM PONTA ESFERICA
- Selecione na geometria da operacao ou na Biblioteca de ferramentas.
- Diametro e o da ponta esferica: uma ponta R0,5 usa diametro 1 mm.
- Angulo informado por lado, relativo a Z: 10 graus totais correspondem a 5 graus por lado.
- Corte util e medido axialmente desde a ponta ate o fim da parte cortante. O diametro superior e calculado pela tangencia entre esfera e cone.
- Percurso e simulacao consideram a esfera e o cone; o passo lateral usa o diametro da ponta. Os limites XY reservam o diametro maximo do corpo cortante, de forma conservadora.
- Geometria salva na biblioteca e no backup JSON; operacoes guardam uma copia. Angulos diferentes exigem numeros T diferentes no programa. Faceamento continua exigindo fundo plano.
- A simulacao continua aproximada por malha de alturas, sem porta-ferramenta, haste ou fixacoes.

MARGEM INFERIOR DO BLOCO
A margem inferior acrescenta material de apoio abaixo do STL. Altura do bloco = altura do STL + margem superior + margem inferior. O modelo não é deslocado. A linha inferior de usinagem permanece na base do modelo; acrescentar apoio não manda a fresa cortar mais fundo. O material extra aparece no bloco, na simulação e na montagem compartilhada. Base do modelo e Base do bloco são referências Z separadas para o zero G54.

MARGENS INDEPENDENTES DO BLOCO
Margem X e Margem Y acrescentam material nos dois lados de cada eixo. Largura = X do STL + 2 x Margem X; comprimento = Y do STL + 2 x Margem Y. Percursos, simulação e zero baseado no bloco seguem esses valores. As margens continuam compartilhadas e podem ser editadas quando existem operações na sequência; a alteração deixa todos os percursos pendentes de recálculo. Parâmetros antigos com margem única continuam aceitos pelo motor.

CONTORNOS 2D - ACABAMENTO EM XY
- Nova operacao simples: passo lateral, quantidade de passadas e altura. Cada contorno fechado mantem Z fixo e recebe retracao antes do proximo. Nao ha controle adaptativo de engajamento.
- Face selecionada: altura automatica de faces horizontais coplanares. Silhueta: topo Z0 do STL. Linha inferior: altura do limite inferior. Soma o sobremetal e preserva as partes do STL acima da altura.
- Fresa de topo reto, regiao previamente desbastada e entradas verticais. Ilhas e furos permanecem excluidos da area.
- Aproximacao por malha: deixa margem adicional conservadora. A resolucao efetiva e a margem sao exibidas. Nao substitui acabamento vetorial com tolerancia garantida.
- A malha se ajusta automaticamente ao tamanho do bloco para limitar memoria, sem reduzir silenciosamente a seguranca geometrica. Valores finos podem ser elevados; confira o valor efetivo.

IMPORTACAO E SIMULACAO NO PAINEL DIREITO
Importar STL na barra superior abre diretamente a janela para procurar o arquivo. Após importar com sucesso, Configuração abre na aba Orientação. Novo modelo inicia Margem X, Margem Y, Margem superior e Margem inferior em 0 mm. Cancelar ou falhar preserva o modelo, as margens e o painel anterior.
Simular na barra superior abre os controles no painel direito: visualizacao, simular selecionadas, reproduzir/pausar, reiniciar, velocidade, resultado final e progresso. Fechar o painel ou trocar de painel encerra e reinicia a simulacao, restaura bloco/STL e oculta os percursos. As operacoes continuam marcadas. Reabrir inicia uma nova simulacao das selecionadas.

RESOLUÇÃO POR TOLERÂNCIA EM TODAS AS OPERAÇÕES
Na aba Passadas, escolha Adaptativa · por tolerância ou Fixa · por malha. O padrão da interface é Adaptativa, com tolerância de 0,10 mm. A tolerância controla a aproximação geométrica ao longo dos percursos; não altera o passo lateral, a profundidade de camada, as alturas, o sobremetal ou a fresa. Valores menores podem exigir mais tempo de cálculo. Não representa rugosidade real nem a precisão dimensional total da máquina.
- Paralelo 3D e Desbaste em camadas: refinamento local da superfície do STL, incluindo a geometria da fresa. Regiões planas podem usar segmentos maiores; detalhes recebem mais pontos. A malha de apoio permanece usada para o estoque preparado e, quando aplicável, a seleção de área.
- Contornos 2D: refinamento das curvas pelo contorno da união das faces ou da silhueta, mantendo furos e concavidades. A busca inicial dos percursos ainda usa a malha de apoio; regiões estreitas podem exigir ajuste nela. Se algum contorno precisar manter a aproximação anterior, a quantidade aparece no resultado.
- Faceamento: as passadas retas já são calculadas diretamente e não precisam de pontos intermediários. Com seleção, os trechos são recortados pelo contorno, considerando o afastamento circular da fresa em torno dos cantos. A tolerância não muda essas retas nem o passo lateral.
- Desbaste Adaptativo 3D: mantém o refinamento e os passes intermediários da versão 0.29.
O modo fixo preserva o cálculo anterior. Simulação, operações salvas e arquivo Mach3 completo usam o percurso calculado com o modo escolhido. Recalcule após alterar o modo ou a tolerância.

DESBASTE ADAPTATIVO 3D
- Clique em Desbaste Adaptativo 3D na barra superior. Use fresa de topo reto.
- Descida máxima por camada: desce até essa profundidade por vez, limitada pela linha inferior e pelo sobremetal.
- Passo lateral XY: distância entre contornos sucessivos. Cada contorno de remoção mantém Z fixo e acompanha as paredes e ilhas presentes naquela altura.
- Regiões abertas começam pela borda do bloco. Cavidades fechadas começam com uma hélice e se abrem do centro para as paredes. Ajuste diâmetro da hélice e ângulo da rampa; a hélice usa o avanço de mergulho.
- Subida nas paredes: depois de cada camada principal, sobe em incrementos menores para retirar degraus que a geometria liberou. Zero desativa. Regiões já removidas não são desbastadas por inteiro novamente.
- O passo lateral não é um controle de carga constante: o contato pode aumentar em cantos e ligações de corte. O nome Desbaste Adaptativo 3D identifica a estratégia atual de contornos em camadas.
- Alturas superior/inferior, margens X/Y, zero G54, seleção de faces/silhueta e orientação da peça continuam aplicados. O envelope superior do STL protege a peça; reentrâncias não são acessíveis em três eixos.
- A remoção e as aproximações consideram apenas os movimentos executados. Deslocamentos rápidos em XY permanecem no Z seguro. Aproximações verticais curtas só ocorrem em colunas comprovadamente livres. Entre contornos adjacentes pode haver uma pequena ligação em avanço cortando material.
- Resolução do percurso: Adaptativa (padrão na interface) ou Fixa. No modo adaptativo, Tolerância do percurso controla o refinamento local dos segmentos: curvas e detalhes recebem mais pontos; trechos retos podem usar segmentos maiores. O cálculo consulta os triângulos do STL em cada altura para aproximar os contornos das paredes. Comece com 0,10 mm; valores menores exigem mais cálculo. A tolerância não recupera detalhes ausentes no STL nem representa a precisão dimensional total da máquina.
- A malha de apoio continua usada para descobrir regiões, estimar material removido e limitar seleções por faces/silhueta. Uma cavidade muito estreita pode exigir malha de apoio menor. O modo adaptativo não é uma promessa de tolerância global de usinagem. O modo Fixa mantém o comportamento anterior.
- O resultado informa as camadas, as alturas de subida executadas, a resolução efetiva e o residual estimado. A aproximação por células pode deixar sobremetal adicional, principalmente em cantos estreitos ou regiões onde a ferramenta não consegue entrar.
- Simulação e G-code usam todos os movimentos. O tempo é estimado a avanço constante, com rápidos de 3000 mm/min, sem acelerações, pausas ou paradas G61. Não é uma garantia de tempo real de máquina.
- A simulação acumula as operações salvas; o cálculo desta operação parte do seu bloco, sem usar automaticamente a remoção de operações anteriores.
- Curvas XY verificadas do Desbaste Adaptativo 3D podem ser exportadas em G2/G3; os demais trechos continuam em G1. Mantém G49, G54, o modo G64/G61 escolhido e as pausas manuais de troca de ferramenta do programa completo. Sem análise de haste, porta-ferramenta ou fixações.

Desbaste Adaptativo 3D: sem limite fixo de alturas ou pontos e sem encerramento automático por tempo. Simulação e exportação conservam o percurso completo. O tempo de processamento e a capacidade prática dependem do computador e da complexidade da geometria; continuam as validações da ferramenta, da malha e do trabalho geométrico. O programa aceita até 20 operações; o orçamento de 2 milhões de pontos se aplica somente às outras estratégias. Cálculos interrompidos não exportam percursos parciais. O residual é aproximado, não uma tolerância dimensional garantida.

0.48: Botões Abrir projeto e Salvar projeto na barra superior; Opções do projeto abaixo da árvore, com Salvar como e recuperação local. Salvamento automático após a primeira gravação. Atualizar modelo compara o STL vinculado e mantém percursos quando não há alteração; Escolher outro STL abre sempre o seletor no painel do modelo.

0.47: Fresas guardadas por operação, restauradas diretamente nos campos ao abrir o projeto e editar a operação. Aplicar uma fresa da biblioteca substitui apenas a operação em edição. Números T usados em outras operações geram aviso sem bloquear; fresas diferentes com o mesmo número continuam gerando pausa manual no programa combinado. Removido o seletor separado de fresas do projeto.

0.46: Montagem editável com operações salvas. Alterações de margens, origem, eixos e orientação invalidam todos os percursos; seleções reconhecidas são preservadas e as demais exigem revisão. Contorno tracejado identifica operações pendentes. Recalcular operações, progresso e cancelamento ficam abaixo da árvore. Menu de contexto atualiza um percurso ou o modelo; o painel do modelo também tem Atualizar modelo.

0.45: Limitar por face e Limitar por cavidade ficam na aba Geometria de cada operação, com seleção contínua e Limpar todas as seleções.

0.44: Caixas de seleção na árvore controlam os percursos, a simulação e o G-code. Seleção salva no projeto. Mostrar percursos durante a simulação é opcional; fechar restaura bloco/STL e oculta os percursos, preservando as seleções. Aviso para adicionar ou atualizar ao fechar uma operação. Tipo bloqueado ao editar operações salvas.

0.43: Arcos XY e contornos próximos em Contornos 2D; arcos ZX/YZ certificados e passes próximos no Paralelo 3D por tolerância. Retas compactadas sem erro adicional, retrações locais nas demais operações e correspondência entre NC e simulação. Recalcule os projetos existentes.

0.42: Desbaste Adaptativo 3D com arcos G2/G3 em XY quando a tolerância e a folga da ferramenta permitem; escolha de contornos por proximidade respeitando a ordem de remoção; retrações locais verificadas contra o material restante. Recalcule operações existentes. A simulação acompanha os movimentos exportados.

0.41: pós Mach3 com G64 contínuo por padrão, opção G61, comandos G1/F modais e omissão de cortes consecutivos sem deslocamento; faceamento fixo no topo do bloco, sem descida ou sobremetal; percursos ocultos durante a simulação; seleção na árvore mostra somente o percurso da operação escolhida. Projetos anteriores continuam abrindo, com faceamentos ajustados para o topo e recálculo obrigatório.

0.40: STL sólido com todos os triângulos, iluminação e suavização das normais preservando quinas. Paralelo por tolerância com buscas espaciais e cálculo analítico dos contatos da ferramenta, sem aumentar a tolerância nem o passo lateral. Cálculos prolongados continuam após o aviso de 120 segundos, com cancelamento disponível e validações geométricas mantidas.

0.39: ajuda contextual nos campos e comandos, com explicações e ilustrações de geometria e usinagem.

0.38: projetos portáteis .ofcam com geometria incorporada, montagem, operações, fresas, rascunho e preferências; abertura em outro computador; atualização do STL preservando parâmetros e exigindo recálculo de todos os percursos. Fontes na branch main e aplicativo gerado na gh-pages.

0.37: várias cavidades na mesma operação, seleção contínua por clique com adição/remoção, lista individual de contornos projetados no topo do bloco, preservação de ilhas, aberturas em diferentes alturas, canais que chegam às bordas e simulação conjunta. Atualização somente local.

0.36: seleção da abertura de uma cavidade por clique, com encadeamento do contorno fechado e preservação de ilhas. Busca automática por altura, ajuste manual opcional e limite XY próprio em cada operação. Atualização somente local.

0.35: operação renomeada para Desbaste Adaptativo 3D na interface, árvore, mensagens e comentários do G-code. Mantidos o algoritmo, os percursos e os parâmetros. Atualização somente local.

0.34: ferramentas padrão de topo reto Ø4/corte15, esférica Ø4/corte12 e cônica R0,5/corte20/4,18° por lado. A operação abre com a fresa de topo reto; os cadastros ficam disponíveis na biblioteca sem sobrescrever ferramentas existentes. Atualização somente local.

0.33: removidos os tetos de alturas e pontos de Desbaste Adaptativo 3D, inclusive na sequência de operações e nos refinamentos do percurso. O cálculo pode ser cancelado manualmente, sem o prazo automático de 120 segundos nessa operação. Atualização somente local.

0.32: importação direta pelo botão da barra, seguida da aba Orientação. Margens X, Y, superior e inferior começam em zero a cada novo modelo. Margem inferior amplia o bloco e a simulação abaixo do STL; zero G54 pode usar a base do modelo ou a base do bloco.

0.31: percursos coloridos por movimento, incluindo hélices e rampas em vermelho, corte em verde e deslocamentos em amarelo. Visualização e simulação usam os mesmos movimentos do Mach3; coordenadas, avanços e tempos permanecem iguais. Atualização somente local.

0.30: resolução por tolerância disponível também em Paralelo 3D, Desbaste em camadas, Contornos 2D e Faceamento; controles compartilhados na aba Passadas. Atualização somente local.

0.29: resolução adaptativa opcional no Desbaste Adaptativo 3D, refinamento local guiado por tolerância e consulta direta da geometria do STL. Mantém o modo fixo para comparação e compatibilidade.

0.28: simulação com qualidade ajustável, superfície 3D iluminada, inspeção do acabamento, luz rasante e controle da ferramenta visível. Mantém os percursos e a exportação da versão 0.27.

0.27: substituído o desbaste adaptativo por uma estratégia simples de contornos em camadas, entrada helicoidal nas cavidades e subida junto às paredes. Mantém a biblioteca de ferramentas, as outras operações, a simulação conjunta e o arquivo Mach3 único.

Testes opcionais com STL pessoal: node adaptive-efficiency.test.mjs caminho.stl e node adaptive-rapid-safety.test.mjs caminho.stl. Os nomes internos permanecem por compatibilidade; verificam a nova estratégia por contornos, a remoção independente, os limites da peça, as aproximações e a concordância entre NC e simulação. O STL e o vídeo pessoais não estão incluídos no pacote.

