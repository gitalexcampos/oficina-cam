# Oficina CAM — publicação

Versão 0.56 · [Abrir o aplicativo](https://gitalexcampos.github.io/oficina-cam/)

Esta branch `gh-pages` contém a versão executável gerada para o GitHub Pages. Os fontes modulares, testes, scripts e a documentação completa ficam na [branch main](https://github.com/gitalexcampos/oficina-cam/tree/main).

O Pages está configurado para publicar `gh-pages`, pasta `/ (root)`. O arquivo `index.html` também pode ser aberto diretamente no Chrome ou Edge.

A versão 0.56 corrige o aviso indevido ao sair da orientação para criar uma operação. Importar o STL e alterar orientação, bloco ou origem não criam um rascunho de operação. A primeira estratégia abre diretamente pelo menu, mesmo com Configuração aberta; operações em andamento e edições não salvas continuam protegidas pelo aviso.

A versão 0.55 unifica a seleção de superfícies planas e curvas no comando Limitar por faces. Adicionar, atualizar, descartar ou iniciar outra operação limpa as faces e cavidades do rascunho; cada operação guarda seus próprios limites e os restaura ao editar. Não é uma seleção global do projeto.

A versão 0.54 calcula os limites por faces pela silhueta da união das projeções XY, evitando a fragmentação temporária por célula que podia falhar em superfícies curvas com muitos triângulos. A fronteira preserva furos, concavidades e espaços entre regiões. As faces escolhidas e os parâmetros do projeto permanecem; Alturas controla a profundidade. Recalcule as operações para aplicar a correção.

A versão 0.53 acrescenta Limitar por face curva à aba Geometria de cada operação. Cliques selecionam cadeias de triângulos conectados, permitindo reunir várias superfícies no mesmo limite por faces. O ângulo de seleção é ajustável e vale para os próximos cliques. As regiões e os parâmetros ficam no projeto. O limite usa a projeção XY e mantém as alturas e a proteção do modelo completo; o STL não conserva as divisões originais das faces CAD, e transições suaves podem formar a mesma cadeia.

A versão 0.52 oculta os seletores Movimento no Mach3 e Resolução do percurso nas operações. Todas as operações usam velocidade contínua G64 e resolução adaptativa por tolerância. Projetos antigos com G61 ou malha fixa são ajustados para esses padrões ao abrir e salvar, mantendo os valores disponíveis de tolerância e malha de apoio; os percursos precisam ser recalculados. Os campos Tolerância do percurso e Malha de apoio continuam editáveis conforme a estratégia.

A versão 0.51 mostra Recalcular operações na árvore somente quando existe algum percurso pendente, incluindo operações desmarcadas ou com região a revisar. Os comandos + Nova operação e Opções do projeto foram removidos da árvore. Os ícones de operações na barra superior iniciam novas operações sem alterar o tipo de uma operação salva; alterações ainda não salvas continuam protegidas pela confirmação. Salvar projeto, no menu superior, abre o painel do projeto, onde o botão Salvar projeto .ofcam grava o arquivo e permanecem Salvar como e recuperação local. O salvamento automático continua disponível após a primeira gravação. As dimensões X × Y × Z do STL orientado e do bloco ficam no canto superior esquerdo da vista 3D, em vez de uma faixa abaixo da barra de ferramentas.

A versão 0.50 remove o teto de 350 mil pontos do Paralelo 3D por tolerância, preservando a tolerância e o passo lateral solicitados. O cálculo mantém as verificações geométricas, o progresso e o cancelamento; simulação e exportação recebem o percurso completo. O tempo e a capacidade prática dependem do computador. Paralelo 3D, em ambos os modos, fica fora do orçamento acumulado de 2 milhões de pontos da sequência, junto com Desbaste Adaptativo 3D; o modo fixo continua com seus limites próprios. A faixa abaixo da barra de ferramentas mostra sempre as dimensões X × Y × Z do STL orientado e do bloco com suas margens, inclusive com os painéis abertos e durante a simulação. Foi removido o comando separado Escolher outro STL. Atualizar modelo continua verificando o arquivo vinculado e só pede para localizá-lo quando não consegue acessá-lo.

A versão 0.49 separa Corte útil (comprimento das arestas) de Comprimento livre (da ponta à face inferior da pinça ou porta-ferramenta, na montagem real). A descida por camada dos desbastes continua limitada pelas arestas; a profundidade total usa o comprimento livre informado. Sem essa medida, permanece o limite conservador pelo corte útil. A verificação é vertical e não simula colisões da haste, do porta-ferramenta ou das fixações. Mudar a montagem entre operações gera pausa para ajuste e novo zero da ponta. Erros ao aplicar uma ferramenta na operação aparecem junto ao seletor, sem abrir a biblioteca.

A versão 0.48 adiciona botões diretos Abrir projeto e Salvar projeto na barra superior. Opções do projeto, abaixo da árvore, reúne nome, Salvar como e recuperação local. Após a primeira gravação, o salvamento automático aguarda cerca de 4 segundos sem editar, ou 30 segundos de edição contínua; atualiza o mesmo .ofcam quando há acesso autorizado, com cópia de recuperação no navegador quando não for possível. O estado do salvamento fica visível abaixo da árvore. Essa recuperação não é enviada à nuvem nem substitui o arquivo portátil para levar o projeto a outro computador. No painel do modelo, Atualizar modelo verifica o STL vinculado e preserva os percursos quando o conteúdo não mudou; se houver alteração, mantém parâmetros e seleções reconhecidas, exigindo recálculo. Só pede o arquivo se o vínculo não estiver acessível. Escolher outro STL abre sempre o seletor.

A versão 0.47 simplifica o uso das fresas: cada operação mantém seus próprios parâmetros no projeto e os restaura diretamente nos campos de edição. Aplicar uma fresa da biblioteca substitui somente a da operação atual. Se outra operação usar o mesmo número T, o app avisa sem impedir a aplicação. Foi removido o seletor separado de fresas do projeto. O programa combinado insere pausa M0 para troca manual quando mudar o número T ou a geometria da fresa, inclusive com o mesmo número; alterações apenas de avanço ou rotação não acrescentam uma troca.

A versão 0.46 permite editar margens, origem G54, sentidos dos eixos e orientação mesmo com operações salvas. As alterações invalidam todos os percursos; o contorno tracejado na árvore identifica o recálculo pendente. Recalcular operações, a barra de progresso e o cancelamento ficam abaixo da lista. O botão direito em uma operação oferece Atualizar percurso; no modelo ou na pasta Modelos oferece Atualizar modelo, também disponível no painel do modelo. Faces e cavidades reconhecidas são preservadas após atualizar ou reorientar o STL; seleções não confirmadas precisam de revisão em Geometria. O recálculo não começa automaticamente.

A versão 0.45 reúne os comandos de seleção de faces e cavidades na aba Geometria da operação. Limpar seleção remove as faces e as cavidades do rascunho atual e exige recalcular seu percurso. Ao sair da operação, a seleção por clique é encerrada, mantendo as regiões já escolhidas. As demais operações salvas continuam independentes.

A versão 0.44 adiciona caixas de seleção na árvore: somente as operações marcadas exibem percursos e entram na simulação e no G-code, na ordem da árvore. A seleção acompanha o arquivo .ofcam. Operações novas e projetos antigos começam selecionados. Uma operação marcada precisa ter o percurso calculado para simular ou exportar; operações desmarcadas não bloqueiam as selecionadas.

A simulação começa com os percursos ocultos e oferece Mostrar percursos no painel direito. Ao fechar, restaura o bloco, o STL, a câmera e os limites anteriores, oculta os percursos e mantém as operações marcadas. Clique no nome da operação para editar parâmetros; o tipo de uma operação salva fica bloqueado. Ao sair de uma operação com alterações pendentes, escolha adicionar/atualizar, descartar ou continuar editando. Operações ainda não calculadas podem ser adicionadas como pendentes.

A versão 0.43 estende as otimizações: Contornos 2D usa arcos XY e agrupa contornos próximos; Paralelo 3D por tolerância pode usar arcos XZ/YZ certificados contra o STL e ordenar passes por proximidade sem alterar o passo lateral. Faceamento, Desbaste em camadas, Contornos 2D e Paralelo 3D reduzem entradas e retrações quando o estoque remanescente permite. Retas são compactadas sem erro adicional na precisão do NC. O pós usa G91.1 para IJK incrementais e retorna a G17 ao final de cada operação. Recalcule as operações existentes.

A versão 0.42 otimiza o Desbaste Adaptativo 3D: agrupa os contornos próximos respeitando a ordem de remoção, gera arcos G2/G3 no plano XY quando validados dentro da tolerância e reduz as retrações quando a passagem está livre no estoque remanescente. A exportação declara G17 e G91.1 para arcos com I/J incrementais; hélices e rampas continuam segmentadas. Simulação e visualização seguem os mesmos movimentos exportados. Entrada inicial, saída final e trocas de operação conservam o Z seguro. Recalcule os projetos antigos para aplicar as melhorias.

A versão 0.41 usa velocidade contínua G64 por padrão no Mach3, com G61 opcional por operação. O G-code modal omite G1 e avanços repetidos e conserva o percurso programado; o arredondamento depende das configurações CV e da aceleração no Mach3. Os avanços são em mm/min (F1500 = 25 mm/s). O faceamento passa somente sobre o topo do bloco, sem remover espessura ou acrescentar sobremetal. Durante a simulação, o percurso fica oculto para facilitar a inspeção do material. Ao selecionar uma operação na árvore, apenas seu percurso aparece na vista 3D; simulação e exportação completas continuam seguindo todas as operações.

Esta versão mostra o STL como superfície sólida com todos os triângulos e iluminação do relevo. O Paralelo 3D por tolerância calcula os contatos da ferramenta com buscas espaciais e soluções analíticas, mantendo os parâmetros programados. Cálculos prolongados mostram um aviso após 120 segundos e continuam até concluir, falhar na validação geométrica ou serem cancelados.

## Dicas de uso

Deixe o mouse parado sobre um campo ou comando por cerca de 1,5 segundo para ver sua explicação. Bloco, origem, orientação, ferramentas e estratégias incluem desenhos quando úteis. O foco pelo teclado também abre a dica; Esc fecha o popup sem fechar o painel. As ilustrações são locais e funcionam também no HTML portátil.

## Projetos portáteis

Use **Projeto → Salvar projeto** para baixar um arquivo `.ofcam` com o STL incorporado, orientação, bloco, zero, operações, parâmetros, seleções e fresas do projeto. **Abrir projeto** restaura o trabalho em outro computador, sem depender do caminho original do STL. Recalcule as operações para gerar os percursos.

**Atualizar STL** tenta reler o arquivo vinculado neste navegador, quando houver acesso. **Escolher outro STL…** permite localizar uma nova cópia. O aplicativo tenta preservar as faces e cavidades ainda reconhecidas; regiões alteradas ou incertas exigem revisão. Atualizar o modelo invalida todos os percursos: use **Recalcular operações** antes de simular ou exportar.

## Atualizar o aplicativo

Na branch `main`, execute `npm test` e `npm run build`. Confira o HTML gerado e copie `site/index.html` e `site/.nojekyll` para a raiz desta branch. Faça commit e push para atualizar o site. Alterações em `main` não publicam automaticamente uma nova versão.

O aplicativo processa STL localmente no navegador. Projetos não são enviados nem salvos pelo GitHub. A biblioteca pessoal de ferramentas pertence ao navegador e endereço em uso; exporte um backup JSON para transferi-la por completo. As fresas usadas no projeto acompanham o arquivo `.ofcam` sem substituir a biblioteca pessoal.
