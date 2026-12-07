OFICINA CAM WEB 0.83 — PROTOTIPO

ÂNGULO DOS PASSES E VIRADAS DO PARALELO 3D (WEB 0.83)

Ângulo dos passes, em Passadas, orienta as linhas em relação ao X do zero G54: 0° segue X, 90° segue Y e 45° cria diagonais. Aceita valores negativos e voltas completas; o motor usa o ângulo equivalente entre 0° e 360°. O STL não é girado e o passo lateral é medido perpendicularmente às linhas. O valor fica salvo em cada operação. Projetos antigos mantêm X como 0° e Y como 90°; aplicar uma ferramenta ou preset não muda esse ângulo.

O aplicativo pode unir faixas vizinhas por um semicírculo tangente em XY, sem encurtar a passada, quando a varredura da fresa inteira preserva STL, seleção e limites Z. Em Bloco inteiro, a virada pode ultrapassar brevemente o bloco em até um passo lateral. Seleções explícitas precisam conter a varredura completa. Viradas com Z constante usam G2/G3 em G17; com variação em Z, usam segmentos G1 certificados. Sem espaço ou sem comprovação, mantém a ligação lateral de corte ou a retração existente. A operação pressupõe desbaste anterior e não mede engajamento constante.

Nos passes 0°/90°, o ajuste de curvas verticais pode usar arcos nos planos XZ/YZ (G18/G19). Passes oblíquos usam G1 em XYZ, pois o Mach3 não interpola arcos em um plano vertical oblíquo. Percursos, simulação e G-code mantêm a mesma geometria; nem toda transição vira arco ou dispensa retração. Esta versão web não gera novos instaladores desktop.

LIGAÇÕES E CANTOS DO DESBASTE ADAPTATIVO 3D (WEB 0.82)

Nas ligações comprovadamente livres pelo material já removido nesta própria operação, a ferramenta sobe 0,3 mm em G0, percorre XY em G0 e retorna à altura de corte em G1 com o avanço de Mergulho. Trechos livres consecutivos na mesma altura compartilham uma única subida e um único retorno. A verificação considera toda a largura da fresa e as coordenadas arredondadas do G-code. Sem comprovação, não transforma corte em rápido; mantém o movimento de corte ou a retração necessária. A microelevação não substitui o Z seguro do início, do fim ou das trocas de operação.

Nos cantos, pequenos arredondamentos são aceitos somente quando respeitam a tolerância e a passagem da fresa inteira, sem invadir o modelo protegido. Não há um raio fixo: onde falta espaço, a geometria original é mantida. O avanço local usa patamares de 100%, 90%, 80%, 70% ou 60% do avanço nominal conforme a mudança de direção. Volta ao nominal nas retas e preserva o avanço de Mergulho nas hélices. Por exemplo, um avanço nominal de 1800 mm/min pode chegar a 1080 mm/min num canto; o exemplo explica o cálculo e não recomenda parâmetros para uma ferramenta ou material.

A redução é uma regra geométrica baseada no ângulo, não uma medição da carga da fresa nem controle de engajamento constante. A remoção de operações anteriores não é usada para certificar essas ligações. Simulação, estimativa e G-code incluem os mesmos movimentos e avanços. Os rápidos aparecem em amarelo e o retorno em avanço aparece como entrada vermelha. A microelevação acrescenta movimentos em Z e não garante redução do tempo total; aceleração e G64 do Mach3 continuam influindo na execução.

Esta atualização é da versão web. A Release desktop publicada continua sendo a 0.79.0.

COBERTURA E ALTURA DO ACABAMENTO PLANO (WEB 0.81)

As novidades desta seção pertencem à versão web. A Release desktop publicada continua sendo a 0.79.0; esta atualização não gera novos instaladores.

O Acabamento Plano usa fresa de topo reto e preenche toda a área acessível em XY na altura escolhida. O passo lateral define o espaçamento e o cálculo acrescenta os contornos necessários para a cobertura. O campo Passadas XY foi removido; sua quantidade antiga não limita o novo cálculo.

Em novas operações, Altura do acabamento começa em Operação anterior. A referência é o menor Z efetivamente cortado pela operação imediatamente anterior na árvore, mesmo que esteja desmarcada. O sobremetal atual é somado à referência, e o resultado é limitado às linhas inferior e superior atuais. Um novo rascunho no fim da árvore usa a última operação adicionada. Se a antecessora estiver pendente, recalcule-a primeiro. Alterar, remover ou reordenar a antecessora pode exigir recalcular os acabamentos dependentes.

Sem antecessora, o aplicativo informa que usará a face selecionada, a abertura de cada cavidade ou o topo do STL. Face / aberturas selecionadas / topo STL e Linha inferior continuam disponíveis como referências explícitas. Projetos anteriores conservam a referência de altura gravada. Usar a altura anterior não calcula o material residual e não é usinagem de resíduos; uma profundidade alcançada em um ponto não prova que toda a área tenha sido desbastada.

O percurso ordena contornos por proximidade e procura ligá-los sem levantar Z quando comprova passagem livre para a fresa, sem atravessar os limites da área selecionada nem as ilhas e paredes protegidas do STL. São movimentos de corte G1 que podem remover pequeno residual entre contornos; não comprovam estoque vazio. Se a passagem geométrica não for comprovada, conserva uma retração segura. Confira o acabamento junto às operações anteriores na simulação.

LADO DA SILHUETA E NOMES DAS OPERAÇÕES (WEB 0.80)

Na versão web 0.80, Desbaste 2D passou a se chamar Acabamento Plano e Contorno externo 2D passou a se chamar Contorno 2D. Os identificadores contours2d e profile2d e os endereços antigos dos capítulos do manual são preservados.

Em Geometria, Usar silhueta inteira do STL disponibiliza Lado da silhueta: Interna trabalha dentro do contorno inteiro; Externa trabalha por fora. Interna não significa selecionar somente os furos. No Acabamento Plano, o padrão é Interna e os furos da projeção continuam preservados. Externa fica limitada ao bloco e exige espaço para a fresa inteira. Faces e cavidades continuam disponíveis para outras regiões.

No Contorno 2D, Externa é o padrão. O centro da fresa fica afastado pelo raio e pelo sobremetal para o lado escolhido; a largura adicional amplia o canal nessa direção, conforme o passo lateral. A entrada é sempre em rampa, tanto na passagem única quanto nas múltiplas profundidades. As guias podem atravessar o canal interno ou externo e são preservadas nas rampas e em todos os passes laterais. Confira o lado cortado e a ligação de material de cada guia na simulação.

O lado pertence à operação, fica salvo no projeto e não altera o zero nem a altura. Projetos anteriores mantêm Interna no Acabamento Plano e Externa no Contorno 2D.

EDIÇÃO DESKTOP (0.79)

Instaladores: https://github.com/gitalexcampos/oficina-cam/releases

Windows x64: .exe ou .msi. macOS: .dmg separado para Apple Silicon e Intel. Linux x64: .AppImage ou .deb. A edição Tauri compartilha o motor CAM e os arquivos .ofcam com a versão web; acrescenta abertura/salvamento nativos, dados locais das bibliotecas, recuperação e manual incluído.

O uso do CAM e do manual é offline; a primeira instalação de dependências pode exigir internet. Para transferir dados do navegador, exporte e importe as bibliotecas de ferramentas e presets e abra o projeto .ofcam. O desktop não importa automaticamente o armazenamento privado do navegador.

Esta primeira edição não possui certificado comercial de assinatura Windows nem notarização Apple. O macOS usa assinatura ad-hoc. SpaceMouse depende do driver instalado e precisa de validação com o equipamento em cada sistema.

Desenvolvimento: instale Node.js 24, Rust estável e os pré-requisitos Tauri do sistema; execute npm ci e npm run desktop:dev. Para instaladores locais: npm run desktop:build. Recursos gerados ficam em desktop-dist/; o código nativo em src-tauri/.

GitHub Actions: Release desktop aceita execução manual com tag v0.79.0 e opção de rascunho, ou uma tag v* enviada ao repositório. Os testes e os quatro builds devem passar antes de reunir seis instaladores e SHA256SUMS.txt na Release. A versão precisa coincidir em package.json, tauri.conf.json e Cargo.toml. Versões publicadas não são sobrescritas. O GitHub Pages continua com seu processo de publicação separado.

Abra Oficina-CAM.html em Chrome ou Edge. A versão portátil não exige instalação ou servidor. Arquivos STL são processados localmente.

O logotipo e o ícone da aba do navegador são desenhos SVG incorporados ao aplicativo. Ambos funcionam offline, inclusive neste HTML portátil.

LIGAÇÕES DO PARALELO 3D E CONTATO CÔNICO (0.78)

Faixas vizinhas podem se conectar por um movimento lateral G1 no avanço de corte, sem levantar antes a ferramenta. A conexão curta exige verificação contínua do volume da fresa contra o STL inteiro, a seleção XY e os limites Z. Obstáculos, regiões separadas e verificações inconclusivas mantêm a retração. A simulação e o G-code usam as mesmas ligações.

O contato da fresa cônica com planos quase verticais foi estabilizado para evitar perda de precisão numérica. O limite inferior restringe a ponta; paredes acima da faixa continuam protegidas pelo perfil cônico informado até o Corte útil. A geometria da haste e do porta-ferramenta não faz parte dessa verificação.

DOCUMENTAÇÃO ILUSTRADA (0.77)

Manual completo: https://gitalexcampos.github.io/oficina-cam/manual.html

O botão Documentação no cabeçalho abre o manual em outra aba. Há 22 capítulos, 12 diagramas, capturas de tela, exemplos e uma referência alfabética de 189 campos e comandos. Busque por função ou parâmetro, navegue pelo índice lateral e compartilhe o endereço de um capítulo ou seção. Imprimir / PDF usa a impressão do navegador para o manual completo.

O manual cobre projetos, STL e orientação, bloco e G54, áreas e alturas, ferramentas, presets, seis estratégias, simulação, G-code, solução de problemas e instalação. Os desenhos são esquemáticos: explicam o controle sem representar um percurso pronto para usinar. A documentação descreve os algoritmos implementados, incluindo suas diferenças em relação a outros CAMs.

npm run build gera site/index.html, site/manual.html e site/.nojekyll. O manual reúne imagens, estilos, busca e diagramas em um só arquivo para publicação ou consulta offline. Textos em manual-workflow.mjs, manual-operations.mjs e manual-tools.mjs; diagramas em manual-diagrams.mjs; apresentação em manual-ui.mjs. build-manual.mjs reúne o conteúdo e a referência atual da ajuda do app.

FACEAMENTO COM MARGENS E PASSAGENS EXTRAS (0.76)

Margem externa X e Y ampliam a cobertura do faceamento dos dois lados de cada eixo, sem alterar o bloco da montagem ou outras operações. Os valores começam em zero e valem para Bloco inteiro. Silhueta, faces e cavidades conservam seus limites selecionados. A extensão além da fresa continua controlando o espaço de entrada e saída no sentido de corte.

Múltiplas passagens começa desmarcado: a fresa passa somente sobre o topo do bloco, sem remover espessura nominal. Ative para programar Passagens extras além do topo. Cada extra desce usando Descida máxima por camada; três extras de 0,5 mm dão quatro passagens ao todo e 1,5 mm removido. O cálculo verifica limite inferior, corte útil por camada e comprimento livre total. As alturas são arredondadas conservadoramente para a precisão de 0,001 mm do G-code. O resumo informa níveis e altura final. A simulação usa o bloco nominal; as margens de cobertura não inventam material fora dele.

Os parâmetros pertencem à operação, ficam no .ofcam e retornam ao editar. Projetos anteriores continuam com margens zero e sem passagens extras. O cabeçalho exibe Desenvolvido por Alex Campos e o ícone com link do projeto no GitHub, no lugar do botão Guia rápido.

NOME E ILUSTRAÇÃO DAS OPERAÇÕES (0.75)

Na versão 0.75, Contornos 2D passou a se chamar Desbaste 2D. Na versão web 0.80, seu nome passa a ser Acabamento Plano. O identificador interno continua contours2d; os projetos e parâmetros existentes permanecem compatíveis. A estratégia profile2d, antes Contorno externo 2D, passa a se chamar Contorno 2D na versão web 0.80.

A ajuda do Desbaste Adaptativo 3D usa uma ilustração própria, mostrando contornos em camadas de Z, entrada em hélice e passes menores de baixo para cima junto às paredes. As cores acompanham o percurso: vermelho para entrada e verde para corte.

CONTORNO EXTERNO 2D (0.74)

Nova estratégia para recortar ou acabar o exterior da silhueta inteira do STL, com fresa de topo reto (T1 inicialmente), sobremetal inicial zero e compensação do raio no cálculo. Acabamento Plano continua disponível para seus passes em regiões internas; a nova estratégia ignora furos e contornos aninhados.

Passadas: Passagem única chega à linha inferior em rampa e conclui uma volta nessa altura. Múltiplas passagens usam Descida máxima por camada. Largura adicional zero abre o canal da fresa; um valor maior acrescenta passes externos limitados pelo Passo lateral. Ângulo da rampa controla a entrada em cada camada, usando Mergulho como avanço. As transições sobre guias retangulares também movem XY e Z, mas podem ser mais inclinadas que a entrada. A passagem precisa respeitar o corte útil; o alcance total é verificado pelo comprimento livre.

Geometria: Silhueta inteira do STL seleciona o exterior. Guias habilita ligações retangulares ou triangulares, com largura e altura configuráveis. Distribua por distância ou quantidade, ou escolha Manual e clique no contorno na vista superior. Clique novamente numa posição para remover, use a lista ou Limpar guias manuais. Esc termina a seleção. As posições pertencem à operação e são salvas no .ofcam; adicionar/descartar limpa o próximo rascunho.

As guias são protegidas nas entradas, voltas, alturas e passes laterais. A altura é contada acima do limite inferior. Deixe margem no bloco para existir material do outro lado do canal, e confira se a guia alcança a base do STL. O resultado informa guias sem conexão com o bloco ou abaixo da base da peça. A simulação mostra o material remanescente; não avalia a resistência mecânica da fixação. Esta operação pode usar a margem inferior do bloco, respeitando sua base. Outras operações conservam seus limites anteriores.

Ao atualizar o STL, guias manuais que continuam sobre a silhueta são mantidas; posições perdidas exigem revisão. Rotações no plano XY transformam suas posições; inclinações exigem selecionar novamente. Presets antigos recebem um perfil independente de Contorno 2D, inicialmente copiado de Acabamento Plano; os parâmetros das operações existentes não mudam.

Referências das opções: Autodesk, 2D Contour e Tabs:
https://help.autodesk.com/cloudhelp/ENU/Fusion-CAM/files/GUID75B6821B-DE26-4E3B-AF10-4A54131CD9E4.htm
https://help.autodesk.com/cloudhelp/ENU/Fusion-CAM/files/MFG-REF-2D-CONTOUR-TABS.htm

VELOCIDADE NO PAINEL FLUTUANTE (0.73)

Velocidade fica ao lado de Reiniciar no painel flutuante da simulação, com opções 1×, 10×, 50× e 200×. O controle sai do painel de informações à direita.

ABRIR PROJETO NA JANELA INICIAL (0.72)

A janela Como deseja começar? inclui Abrir projeto existente. Selecione um arquivo .ofcam para restaurar o STL incorporado, a montagem, as operações e os dados de ferramentas. A janela só fecha depois da abertura concluída; cancelar o seletor ou falhar na leitura mantém as opções disponíveis e mostra o resultado ali. O comando Abrir projeto da barra superior continua disponível.

O formato .ofcam guarda a programação editável, mas não os percursos calculados nem a remoção simulada. As operações reabrem pendentes e precisam de Recalcular operações antes de simular ou exportar. O recálculo não é automático e não significa que os parâmetros ou o STL tenham sido perdidos.

ORIGEM NO TOPO OU BASE E PADRÕES DE SOBREMETAL (0.71)

Novas montagens começam com Referência XY em Limites do bloco. Escolher diretamente na vista 3D e Definir zero mostram cantos, meios das bordas e centro no topo e na base do bloco. O ponto escolhido define XY pelos limites do bloco e muda Referência Z para Topo do bloco ou Base do bloco. A base inclui a margem inferior. Projetos abertos preservam sua origem programada; alterar a montagem deixa os percursos pendentes de recálculo.

Novas operações de Paralelo 3D e Acabamento Plano começam com Sobremetal 0 mm. Desbaste em camadas e Desbaste Adaptativo 3D começam com 0,4 mm. Faceamento não usa sobremetal e começa com passagem apenas no topo; a opção de múltiplas passagens permite descer. Editar operações salvas mantém os valores existentes.

REFERÊNCIAS DE CORTE NOS PRESETS E PAINEL COMPACTO (0.70)

O cadastro de presets inclui Avanço por dente · mm/dente e Velocidade de corte Vc · m/min por operação. Usa o diâmetro e o número de cortes da fresa vinculada. Editar avanço por dente recalcula o avanço. Editar Vc recalcula RPM e avanço mantendo o valor por dente. Editar RPM mantém o avanço por dente; editar avanço recalcula a indicação por dente.

Aplicar nesta operação substitui avanço e RPM pelos valores salvos para a estratégia atual, atualizando também as indicações por dente e Vc. Salvar ou consultar o preset preserva os parâmetros da operação e os avanços da biblioteca de ferramentas. Dados e backups existentes permanecem compatíveis; as referências são reconstruídas dos dados gravados. O primeiro conjunto de um novo material continua sendo replicado para as demais operações.

O bloco inferior da operação ocupa menos altura, com nome e número da ferramenta na mesma linha e botões de cálculo e adicionar/atualizar lado a lado.

VELOCIDADE DE CORTE VC (0.69)

Velocidade de corte Vc · m/min aparece nas ferramentas das operações e da biblioteca. É uma referência calculada por π × diâmetro em mm × RPM / 1000. Editar Vc recalcula o RPM e o avanço, mantendo o avanço por dente. Editar RPM atualiza Vc e o avanço. Editar o diâmetro atualiza Vc, mantendo RPM e avanço.

A referência usa o diâmetro informado: o nominal na fresa esférica e o da ponta na cônica. O diâmetro efetivo de contato pode variar durante o corte. Carregar projetos, ferramentas ou presets deriva Vc dos parâmetros recebidos sem alterar os valores gravados. Vc e avanço por dente são reconstruídos a partir dos parâmetros salvos; os arquivos existentes continuam compatíveis.

Referência da fórmula: https://www.sandvik.coromant.com/en-gb/knowledge/machining-formulas-definitions/milling-formulas-definitions

AVANÇO POR DENTE E ACABAMENTO PARALELO (0.68)

Avanço por dente · mm/dente aparece nos dados da ferramenta de cada operação e no cadastro da biblioteca. A fórmula é avanço / (rotação × número de cortes). Editar o avanço por dente recalcula o avanço em mm/min. Editar o avanço recalcula o valor por dente. Ao mudar rotação ou número de cortes, o programa mantém o avanço por dente e recalcula o avanço em mm/min. Mergulho é independente.

Abrir projetos, editar operações, escolher ferramentas ou aplicar presets deriva o valor por dente dos dados recebidos, preservando os avanços. Os arquivos de projeto e os cadastros existentes continuam compatíveis.

Novas operações de Paralelo 3D começam com Sobremetal = 0 mm. Operações salvas preservam o valor programado.

EDIÇÃO DA FRESA E PROGRESSO DO RECÁLCULO (0.67)

Ao editar uma operação adicionada, Escolher da biblioteca conserva a fresa selecionada quando seu cadastro ainda existe. A seleção identifica o cadastro sem reaplicar seus valores: geometria e avanços continuam sendo os parâmetros salvos na operação. Sem o cadastro local, o seletor fica vazio e os dados do projeto são preservados.

Recalcular operações, na árvore à esquerda, abre um popup com a operação atual, barra de progresso, contagem de operações processadas e etapa do cálculo. Cancelar recálculo interrompe o trabalho e mantém os percursos concluídos. O resultado ou os erros permanecem visíveis até clicar em Fechar.

FERRAMENTAS INICIAIS E PRESETS DA T3 (0.66)

Novas operações recebem a T1 da biblioteca; Paralelo 3D recebe a T2. O seletor em Passadas mostra a ferramenta aplicada, com os valores atuais do cadastro. Abrir um projeto ou editar uma operação salva restaura os parâmetros do projeto, mesmo se a fresa não existir na biblioteca local.

Todos os materiais e operações dos presets da T3 recebem avanço 1800 mm/min, mergulho 333 mm/min e rotação 18000 rpm, mantendo passo lateral e descida máxima. A atualização dos cadastros existentes ocorre uma vez; edições posteriores são preservadas. Novos presets padrão da T3 já começam preenchidos. Isso não aplica presets automaticamente às operações salvas.

REPRODUÇÃO NO PAINEL FLUTUANTE (0.65)

Simular/Pausar e Reiniciar ficam no cabeçalho do painel flutuante de progresso. Simular reproduz os movimentos; Pausar interrompe no ponto atual. Reiniciar volta ao começo e recompõe o bloco. A alça move o painel, e o botão de reposicionar apenas muda sua posição. Desde a versão 0.73, Velocidade fica ao lado de Reiniciar. Resultado final, qualidade e aparência do material permanecem no painel direito.

PRESETS POR MATERIAL E OPERAÇÃO (0.64)

Escolha a fresa e o material na biblioteca. Logo abaixo de Nome do material, escolha Operação para editar Passo lateral, Descida máxima, Avanço, Avanço por dente, Mergulho, Rotação e Vc. Passo lateral e descida são porcentagens do diâmetro; avanços usam mm/min e rotação usa rpm. O formulário não mostra explicações fixas, prévia de aplicação ou campo de observações.

Cada material possui valores independentes para Faceamento, Desbaste em camadas, Desbaste Adaptativo 3D, Acabamento Plano e Paralelo 3D. Presets antigos recebem uma cópia dos valores atuais para cada operação. Novas fresas começam com os padrões de material anteriores, copiados para as cinco operações. Os ajustes existentes são preservados.

Novo material cria um cadastro para a fresa selecionada. O primeiro conjunto de valores é replicado para as demais operações, que depois podem ser ajustadas separadamente. Trocar a operação no formulário preserva as edições pendentes; Salvar preset grava o material com os conjuntos de todas as operações. Trocar de material ou sair continua protegendo as edições não salvas.

Aplicar nesta operação sempre usa o conjunto do tipo de operação que está sendo programado, inclusive ao aplicar pela biblioteca enquanto outro tipo está selecionado para consulta. Somente os campos utilizados pela estratégia são aplicados, respeitando os limites físicos existentes. Salvar o preset não muda as operações do projeto; a alteração exige Aplicar e recálculo.

O backup JSON contém os materiais personalizados e os conjuntos por operação. Backups antigos continuam compatíveis. Observações já cadastradas ficam preservadas nos dados e no backup, sem ocupar espaço no formulário.

SIMULAÇÃO E CONTROLES DA OPERAÇÃO (0.63)

Na aba Passadas, Escolher da biblioteca de ferramentas fica imediatamente acima de Presets para esta operação. Os dois quadros são compactos, com seletores e botões, sem explicações fixas ou tabela de prévia. Consulte e edite os detalhes na Biblioteca de presets. Geometria, medidas e avanços da fresa continuam na aba Ferramenta. Ao abrir as bibliotecas por esses controles, Voltar à operação retorna a Passadas, preservando os parâmetros em edição.

O progresso da simulação fica na parte inferior da vista 3D, junto ao tempo, à posição da fresa e ao volume removido. Arraste a alça para reposicionar o painel dentro da vista. Com a alça em foco, use setas (Shift para passos maiores). Home ou o botão de reposicionar restaura a posição inferior central. A posição fica neste navegador e é ajustada ao espaço disponível; reaparece ao reabrir a simulação. Reproduzir/pausar, reiniciar e velocidade ficam no cabeçalho do painel flutuante; resultado final, qualidade e iluminação continuam à direita.

Material do bloco oferece Padrão (aparência anterior), Madeira (tons e veios ancorados à peça), Grafite (escuro e fosco) e Alumínio (metálico com reflexo moderado). A escolha acompanha o projeto .ofcam e muda somente o desenho do material simulado. Não altera a geometria, a remoção, os percursos, os avanços nem o G-code; não aplica presets de ferramentas. O modelo STL de referência mantém sua própria aparência. As texturas são geradas no aplicativo, sem internet; o modo de compatibilidade usa cores simplificadas.

EDIÇÃO E SIMULAÇÃO (0.62)

Ao abrir a biblioteca de fresas ou presets pelos controles da operação em Passadas, o botão Voltar à operação retorna à aba Passadas com os mesmos parâmetros. Alterações pendentes no preset continuam exigindo a escolha de salvar ou descartar antes de voltar. A biblioteca aberta sem uma operação não mostra esse botão.

Passadas mostra somente o nome da estratégia ao editar uma operação salva. Os parâmetros continuam editáveis; use os ícones superiores para criar outra estratégia. A explicação permanente da tolerância foi ocultada, mantendo o campo e a ajuda ao passar o mouse.

O padrão para uma nova operação Paralelo 3D é a T2 da biblioteca, inicialmente de topo esférico Ø4 mm. As demais operações recebem a T1, inicialmente de topo reto Ø4 mm. Operações salvas e edições em andamento preservam suas ferramentas.

Ao fechar a simulação, a vista, o bloco e o STL anteriores são restaurados e os percursos das operações marcadas voltam a aparecer. Durante a simulação, Mostrar percursos continua opcional.

O README.md ilustra o aplicativo com modelos de exemplo em screenshot-oficina-cam-workspace.jpg e screenshot-oficina-cam-simulation.jpg.

GRAFITE (0.62)

O novo material preserva os quatro presets existentes. Referência adaptada, metal duro e dois cortes: reta Ø4, avanço 1080 mm/min, 18000 RPM, mergulho 150 mm/min; esférica Ø4, 720 mm/min, 18000 RPM, mergulho 100 mm/min. Os percentuais 150%/25% da biblioteca não correspondem às tabelas MOLDINO: GSR/GSL/GXR usam 50%/5%, GBR/GBL/GXB usam 10%/30%. Confira ferramenta, grafite, montagem, porcentagens e captação de pó. Não são valores certificados para uma fresa apenas anunciada 55 HRC. Fontes e método estão no README.md e nas observações de cada preset.

APLICAÇÃO DO GRAFITE CORRIGIDA EM 0.63: presets com velocidades e demais parâmetros válidos podem ser aplicados diretamente na operação; as observações da referência são informativas. A atualização remove a antiga trava da referência nos cadastros gerados pela 0.62, quando os parâmetros são válidos e a ferramenta ainda corresponde, sem substituir seus valores editados. Mudanças reais na geometria ou montagem da fresa ainda exigem revisão do preset. A T3 usa os valores solicitados na versão 0.66. Outras cônicas e ferramentas fora da faixa Ø2–8 mm / 2 cortes continuam com velocidades manuais obrigatórias: preencha e salve esses campos antes de aplicar. Nenhuma operação recebe um preset automaticamente.

INÍCIO DO TRABALHO

Ao abrir o aplicativo, escolha uma das quatro opções da janela Como deseja começar?:
1. Começar sem salvar: entra com o modelo de exemplo; você pode importar STL e salvar depois. Esc também começa sem salvar.
2. Criar e salvar um projeto: informe um nome e grave o .ofcam. Cancelar mantém o nome e a janela para escolher como continuar.
3. Abrir projeto existente: escolha um .ofcam para restaurar o modelo e a programação; cancelamentos e erros mantêm a janela inicial aberta.
4. Recuperar cópia local: restaura o backup disponível neste navegador e endereço, somente após seu clique. Sem backup, a opção fica indisponível.

EXPORTAR STL E LEGENDA FIXA

Clique no modelo da árvore e use Exportar STL no painel. O download contém a malha incorporada ao projeto, antes da orientação CAM, nas coordenadas já normalizadas pelo aplicativo, em milímetros e precisão Float32. Bloco, margens, zero G54 e percursos não entram no STL. Após Atualizar modelo, a exportação usa a malha atualizada. Para guardar a programação e a montagem, salve o .ofcam.

A legenda de cores permanece no canto inferior esquerdo da vista 3D enquanto a câmera gira.

SPACEMOUSE

A conexão usa o SDK oficial 3DconnexionJS e o serviço local do driver 3DxWare. No Windows, instale 3DxWare 10.8.12 ou posterior e mantenha-o em execução. Conecte o dispositivo e clique no botão de conexão SpaceMouse da vista 3D. A conexão é manual; se o navegador solicitar acesso à rede local, permita a comunicação com o serviço instalado. Driver oficial: https://3dconnexion.com/us/drivers/

O SpaceMouse controla a câmera. Não muda a orientação CAM, bloco, zero G54 ou percursos. O mouse normal continua disponível. O SDK acompanha o aplicativo e o HTML portátil; não é baixado durante o uso, mas a navegação pelo dispositivo exige o driver local e as permissões do navegador.

Há testes automatizados da integração e da câmera, mas não houve validação com um SpaceMouse físico. Se a conexão falhar, confira o driver e a mensagem de conexão antes de tentar novamente. Crédito e licença aparecem nos detalhes do SpaceMouse; os termos do SDK e dependências também estão em dist/3dconnexion-LICENSE.txt e incorporados ao HTML portátil. Referência oficial do SDK: https://www.npmjs.com/package/@3dconnexion/3dconnexionjs

Implementado: STL binário/ASCII; visualização rotacionável; acabamento paralelo X/Y com envelope superior conservador; fresas esféricas/retas; desbaste raster em camadas; faceamento; seleção do zero por pontos no bloco; parâmetros de bloco/ferramenta; exportação Mach3 .tap; simulação animada da ferramenta e remoção aproximada do bloco.

PRESETS POR FERRAMENTA

Cada fresa cadastrada recebe cinco materiais iniciais: alumínio, MDF/Pinus/madeira macia, compensado/madeira média, madeira dura e grafite. Novo material permite acrescentar outros. Use Presets na barra superior ou Ferramentas > Presets para editar os parâmetros de cada operação dentro de um material. Os padrões solicitados são descida de 150% do diâmetro e lateral de 25%: Ø4 = 6 mm e 1 mm. Na cônica, usa-se o diâmetro da ponta.

Salvar preset altera somente a biblioteca. Em Operação > Passadas > Presets para esta operação, escolha o material e clique em Aplicar nesta operação; depois recalcule. O aplicativo escolhe os valores daquele material cadastrados para o tipo da operação em edição. A descida só se aplica nos desbastes por camadas e respeita o corte útil/comprimento livre. Os campos não utilizados pela estratégia permanecem iguais.

Velocidades iniciais calculadas por diâmetro, número de cortes e material, com máximos de 3000 mm/min e 24000 RPM. A T3 usa os valores definidos pelo usuário na versão 0.66 em todos os materiais. Percentuais e velocidades ficam editáveis por operação. Restaurar avanços e RPM preenche somente a operação selecionada no formulário e requer Salvar; materiais personalizados não têm esse comando de referência. Mudanças na fresa pedem revisão sem sobrescrever seus presets. Backup em JSON disponível; leve também o backup das ferramentas ao trocar de computador. Com exceção da T3, referências sem dados automáticos ficam com velocidades vazias para preenchimento manual. Veja limites e fontes em README.md.

AJUDA NOS CAMPOS E COMANDOS

Deixe o mouse parado sobre uma opção por cerca de 1,5 segundo para abrir uma dica explicando sua função. Há ajuda nos ícones da barra superior e nos campos de operações, ferramentas, bloco, orientação e origem, além dos comandos de projeto e simulação. Alguns ajustes incluem pequenos desenhos ilustrativos.

Ao navegar com o teclado, o foco no controle também mostra a ajuda. Pressione Esc para fechar a dica. Consultar a explicação não altera parâmetros, seleções ou percursos da usinagem.

PROJETOS PORTÁTEIS (.OFCAM)

Na barra superior, Abrir projeto abre o seletor de arquivos e Salvar projeto abre o painel do projeto. Nesse painel, edite o nome e clique em Salvar projeto .ofcam para gravar, ou use Salvar como… para criar outra cópia. Na primeira gravação, escolha onde guardar o .ofcam; se o navegador não permite gravar diretamente, o arquivo é baixado. O .ofcam pode ser transferido a outro computador ou aberto mais tarde.

O projeto inclui todos os triângulos da malha STL antes da orientação aplicada, a orientação da peça, margens do bloco, zero G54 e sentido dos eixos, operações na ordem programada com parâmetros e fresas, seleções de área, rascunho atual e preferências de visualização. Cada operação e o rascunho guardam seus próprios dados de fresa. Um rascunho incompleto pode ser salvo; os parâmetros precisam ser válidos antes do cálculo.

Para continuar em outro computador, leve apenas o .ofcam. A geometria do STL já fica incorporada. Abrir projeto restaura a malha completa e sua orientação sem buscar o STL externo, consultar um vínculo de arquivo ou depender de cache do navegador. O programa pede confirmação antes de substituir um trabalho com alterações não salvas. Ao editar cada operação, a aba Ferramenta já mostra seus parâmetros de fresa salvos. A biblioteca local não é sobrescrita e não precisa conter essa fresa para abrir ou calcular a operação.

Os percursos e a remoção simulada não são gravados no arquivo. Ao abrir, todas as operações ficam pendentes. Use Recalcular operações para gerar os caminhos com os parâmetros salvos; o recálculo não começa automaticamente. Depois confira a simulação antes de exportar o programa Mach3. O .tap executa na máquina, enquanto o .ofcam permite reabrir e editar o projeto.

SALVAMENTO AUTOMÁTICO: depois da primeira gravação, alterações são guardadas após cerca de 4 segundos sem editar, ou a cada 30 segundos de edição contínua. O processo não recalcula os percursos. Quando há permissão de escrita, atualiza o mesmo arquivo .ofcam. Se não puder gravá-lo, mantém uma cópia de recuperação local no navegador. A situação aparece abaixo da árvore; o painel aberto por Salvar projeto oferece Recuperar cópia local quando houver uma cópia disponível.

A recuperação pertence ao mesmo navegador, perfil e endereço do aplicativo; não é enviada à nuvem. Limpar os dados do navegador pode apagá-la. Alterações feitas pouco antes de uma falha podem não ter entrado na última cópia. Grave pelo botão Salvar projeto .ofcam do painel antes de fechar ou levar o trabalho a outro computador, principalmente quando o estado indicar que há apenas recuperação local.

ATUALIZAR MODELO: comando opcional para conferir uma nova versão do STL externo. Clique no modelo da árvore e use Atualizar modelo no painel, ou clique com o botão direito no modelo ou na pasta Modelos e escolha Atualizar modelo. O app relê o STL vinculado e compara seu conteúdo. Se não mudou, conserva a peça e os percursos. Se mudou, mantém a orientação, as margens, o G54, as operações e seus parâmetros, mas invalida todos os percursos e simulações anteriores, mesmo se as dimensões forem iguais. Referências automáticas de alturas/zero acompanham o modelo atualizado; confira a montagem antes de recalcular. Salve novamente o .ofcam para incorporar a geometria atualizada.

Quando o STL mudou, o aplicativo tenta reconhecer e preservar faces e cavidades que continuam existindo na peça. Se alguma região não puder ser confirmada, a operação fica marcada para revisão e não pode ser recalculada. As partes reconhecidas permanecem selecionadas; na aba Geometria, acrescente ou corrija as regiões necessárias e use Confirmar região revisada antes de calcular e atualizar a operação. O modo Faces/Cavidades é mantido; a operação não muda automaticamente para Bloco inteiro. Mesmo quando todas as regiões são reconhecidas, os percursos anteriores são invalidados. Após revisar, use Recalcular operações e salve o projeto novamente para guardar a peça atualizada.

A importação no painel do modelo e na barra superior usa o seletor com vínculo ao STL quando o navegador permite. Arquivos carregados anteriormente pelo seletor simples podem exigir uma seleção inicial em Atualizar modelo para vincular. A partir daí, o arquivo acessível é relido sem outra janela e os percursos são conservados se a geometria não mudou. Em navegadores sem acesso persistente, a seleção continua necessária para verificar alterações no disco.

Quando disponível, o aplicativo lembra uma referência autorizada ao arquivo STL neste navegador e neste endereço. Atualizar modelo usa esse vínculo e só abre o seletor se não houver acesso ao arquivo, se ele não for encontrado ou se o projeto estiver em outro computador. Não há um comando separado para abrir outro STL nesse painel. O navegador não permite buscar livremente arquivos por seu caminho. A referência local facilita atualizações; abrir o .ofcam continua independente dela. Cancelar a seleção ou falhar na leitura preserva o trabalho atual.

DIMENSÕES NA VISTA 3D: no canto superior esquerdo da vista 3D, STL e Bloco mostram X × Y × Z em milímetros, inclusive com um painel aberto ou durante a simulação. STL mede a caixa da peça na orientação aplicada. Bloco inclui as margens X, Y, superior e inferior da montagem. Selecionar uma região de usinagem ou remover material na simulação não altera essas medidas.

LIMITES DE USINAGEM: as linhas superior (azul) e inferior (laranja) delimitam a altura da ponta em corte para todas as estratégias. Escolha uma referência (topo do bloco, topo/base do modelo) e um deslocamento, ou Z personalizado relativo ao zero G54. Positivo sobe; negativo desce. Use Ver linhas na vista lateral para comparar com o modelo. Retrações e deslocamentos rápidos em XY podem usar alturas locais mais baixas quando o estoque remanescente permite; início, fim e trocas de operação conservam o Z seguro. No Desbaste Adaptativo 3D, aproximações verticais podem descer em rápido por espaço comprovadamente removido antes de iniciar o corte. Os limites são arredondados para dentro da faixa na precisão de 0,001 mm do Mach3. No paralelo, os trechos fora da faixa são omitidos. O desbaste para na linha inferior; o faceamento começa no topo do bloco e exige que ele e todas as passagens extras estejam dentro da faixa.

TOPO PREVIAMENTE PREPARADO: se a linha superior ficar abaixo do topo do bloco, a operação pressupõe que o excesso acima já foi removido. A simulação inicia na área preparada e preserva as partes altas do STL com sobremetal. O faceamento começa no topo original do bloco; para rebaixá-lo, ative Múltiplas passagens e configure a quantidade extra e a descida. Isso vale para a prévia isolada. Em Simular selecionadas, o bloco começa cheio e mantém o material removido pelas operações anteriores. Os limites controlam a ponta, não a altura da haste/porta-ferramenta.

Ainda não implementado: suavização industrial de trajetórias, colisões com haste/porta-ferramenta/fixação, escala do STL, verificação de curso da máquina.

Os percursos usam segmentos lineares e arcos XY verificados no Desbaste Adaptativo 3D e no Acabamento Plano. No Paralelo 3D por tolerância, arcos ZX (G18) ou YZ (G19) também podem ser usados quando certificados contra o STL. Centros IJK são incrementais (G91.1); o programa retorna a G17 no fim da operação. As hélices continuam segmentadas. O botão Cancelar cálculo interrompe o processamento e descarta o percurso incompleto. No desbaste raster e nas estratégias tradicionais com áreas restritas, as entradas são verticais; o Desbaste Adaptativo 3D usa entrada helicoidal em bolsões fechados. A preparação do estoque e o corte ao centro da fresa devem ser conferidos.

FACEAMENTO: passa a fresa de fundo plano somente sobre o topo do bloco, sem descida, espessura removida ou sobremetal. Defina o topo na configuração do bloco e ajuste passo lateral, direção X/Y, extensão e padrão. Há uma única altura; a camada máxima e o Z final não são opções desta operação. A extensão soma ao raio para aproximar e conectar linhas fora do bloco. Zigue-zague alterna a direção; sentido único retrai a cada linha. A faixa de alturas deve incluir o topo. O G-code arredonda esse plano para cima quando necessário, em menos de 0,001 mm, para não entrar no bloco. Projetos antigos são ajustados para essa passagem no topo e exigem recálculo.

Referência de estratégia: https://help.autodesk.com/cloudhelp/ENU/Fusion-CAM/files/2D-FACE-STEPS.htm

SELEÇÃO DIRETA NA VISTA 3D: clique em Definir zero, na barra da visualização, ou em Escolher diretamente na vista 3D no painel de origem. Há nove pontos no topo e nove na base do bloco: quatro cantos, quatro meios de borda e o centro de cada plano. Eles acompanham rotação e zoom e podem ser selecionados por teclado. O clique altera XY para os limites do bloco e muda Referência Z para Topo do bloco ou Base do bloco, conforme o ponto escolhido. A base inclui a margem inferior configurada. Escape ou Cancelar sai sem alterar o zero. A seleção invalida os percursos e a simulação anteriores; recalcule antes de exportar.

PONTO ZERO G54: escolha a referência XY (limites do modelo, limites do bloco ou personalizada) e um dos nove pontos: quatro cantos, quatro meios de borda ou centro. A referência Z pode ser o topo do STL, topo do bloco, base do modelo, base do bloco ou altura personalizada. Um marcador na vista 3D indica o zero. A configuração inicial usa X/Y mínimos do bloco e Z no topo do STL; escolher um ponto diretamente na vista também ajusta Z para o topo ou a base do bloco.

Coordenadas personalizadas são medidas no STL reposicionado: X/Y mínimos = 0, topo = Z0 e base = -altura do STL. Defina o mesmo ponto como G54 no Mach3. O programa apenas transforma as coordenadas exportadas; não configura os offsets da máquina com G10/G92. O caminho físico em relação à peça não muda. A posição XYZ da simulação é exibida no G54 escolhido.

Z é a ponta da ferramenta. O programa cancela compensação de comprimento (G49); zere a ponta manualmente. Bloco vai da base do STL menos a margem inferior até o topo do STL mais a margem superior. O percurso da ferramenta ultrapassa a margem pelo raio. Topo do bloco e Z seguro continuam medidos em relação ao topo do STL. O painel Ponto zero informa o valor da retração em coordenadas G54. Alterar a origem exige recalcular o percurso antes de exportar.

O acabamento exige desbaste prévio. Entradas verticais exigem ferramenta com corte ao centro e parâmetros adequados. Z seguro deve superar bloco e fixações. Todas as operações usam velocidade contínua G64. O seletor Movimento no Mach3 não aparece na aba Passadas; projetos antigos com G61 passam a usar G64 ao abrir e exigem recálculo. O arredondamento CV depende do controlador e das configurações da máquina, não da tolerância do CAM. F1500 em G21/G94 significa 1500 mm/min (25 mm/s). Não há qualificação em máquina real.

VISUALIZAÇÃO DO STL: a peça é renderizada inteira, sem pular triângulos. Superfície sólida com profundidade WebGL e iluminação; normais suavizadas preservam quinas e não alteram a geometria de usinagem. Se WebGL não estiver disponível, o desenho alternativo também conserva todos os triângulos.

SIMULAÇÃO: calcule o percurso e clique em Simular. Reproduza/pause e reinicie pelos botões do painel flutuante de progresso. Ajuste Velocidade (1× a 200×) ao lado de Reiniciar ou use Ver resultado final no painel direito. Alterar parâmetros invalida a simulação. A visualização permite alternar o STL e o material simulado.

A prévia isolada começa com um bloco cheio até o topo inicial da operação, mesmo no acabamento. Simular selecionadas começa no bloco original e acumula somente a remoção das operações marcadas, na ordem da árvore, sem repor material entre elas. Calcula a varredura da parte cortante da fresa sobre amostras XY. A qualidade Rápida usa até 100 amostras no lado maior, Detalhada até 400 e Acabamento até 900. A malha considera tamanho do bloco, ferramentas e passo do acabamento, independentemente da resolução usada para calcular o percurso. O painel informa o espaçamento efetivo: detalhes menores podem não aparecer. O volume removido é aproximado. O resultado não certifica ausência de colisões, esforço de corte ou precisão dimensional.

INSPEÇÃO DO ACABAMENTO: clique em Simular e Inspecionar acabamento. O programa reconstrói o resultado final com a qualidade mais alta, mostra o material, oculta ferramenta/percurso/limites e ativa luz rasante. Gire com o botão esquerdo, faça pan com o direito e aproxime com a roda. Em Luz e visualização, ajuste direção da luz, contraste e exibição da ferramenta. Há iluminação de estúdio e rasante para destacar marcas e degraus. Alterar a qualidade pausa a reprodução e reconstrói o material desde o bloco inicial até a posição escolhida; não amplia uma simulação grosseira já pronta. Percursos, avanços, tempo e G-code não mudam.

A superfície usa profundidade e iluminação 3D, preservando as alturas amostradas e as descontinuidades das paredes. O sombreamento interpola a luz, não apaga marcas da malha de remoção. A qualidade Acabamento custa mais processamento. Em navegadores sem aceleração 3D, uma prévia simplificada é identificada no painel. Esta é uma previsão geométrica da ferramenta: não calcula rugosidade real (Ra), vibração, flexão, desgaste ou comportamento do material. Não há exagero da escala Z.

As cores dos percursos são: vermelho para entradas em hélice/rampa e mergulhos dentro do bloco; verde para passes de corte; amarelo para rápidos, retrações e trechos externos. A ferramenta da simulação usa a mesma classificação. Marque as caixas na árvore para exibir os percursos e escolher quais operações entram na simulação e no G-code. A simulação começa com os percursos ocultos; Mostrar percursos, no painel direito, permite exibi-los. Ao fechar, a vista, o bloco e o STL originais são restaurados e os percursos das operações marcadas voltam a aparecer. Clicar no nome abre os parâmetros, sem alterar as caixas. A cor considera o tipo de movimento e o envelope do bloco com o alcance da fresa; não mede o contato real com o material restante. A ferramenta é desenhada por cima do material para facilitar a leitura e tem comprimento visual limitado. A simulação começa na primeira posição XY a Z seguro. O tempo soma movimentos a avanço constante, com rápidos assumidos de 3000 mm/min; exclui aproximação inicial, pausas, aceleração/desaceleração, arredondamento CV e tempo do spindle. Não é previsão do tempo real de ciclo.

Valide num simulador independente e faça teste no ar antes de usinar. Os valores padrão são exemplos, não recomendações para um material específico.

CALCULAR NA BARRA SUPERIOR: esse comando calcula operações já adicionadas à árvore. Se não houver operações, informa que a sequência está vazia. Para calcular uma operação nova antes de adicioná-la, use Calcular percurso no painel da operação.

ESTIMATIVA DE USINAGEM: cada operação calculada mostra seu tempo em horas, minutos e segundos na árvore. O canto inferior direito soma todas as operações salvas, inclusive as desmarcadas; se algum percurso estiver pendente, apresenta o subtotal calculado e a quantidade pendente. Um percurso do rascunho, ou de uma edição ainda não atualizada, aparece separado do total salvo. A simulação usa somente as operações selecionadas. Os tempos seguem os mesmos movimentos com limites de velocidade e aceleração da máquina, frenagem em cantos, arcos, rápidos, G4 P3 por operação e duração manual das trocas quando cadastrada.

MÁQUINAS: em Configuração → Máquina, escolha ou cadastre uma CNC e use Aplicar ao projeto. A máquina inicial CNC 3 eixos vem com 3000 mm/min e 150 mm/s². Parâmetros avançados incluem rápido, desvio nos cantos para o modelo de tempo, troca manual estimada e limites individuais de X/Y/Z. Eixos em branco herdam os valores gerais. O desvio de 0,02 mm é apenas do estimador, não configura G64/CV do Mach3. Troca em zero segundos exclui a espera humana. O movimento desde a posição inicial desconhecida da CNC não entra na estimativa. Não há emulação de LookAhead, jerk, atrasos, overrides ou comportamento sob carga.

BIBLIOTECA DE MÁQUINAS: use Nova máquina, Salvar na biblioteca, Excluir, Exportar biblioteca e Importar biblioteca. O projeto .ofcam guarda uma cópia da máquina aplicada. Editar a biblioteca não altera outros projetos. Alterar a máquina atualiza estimativas e reinicia a simulação, sem invalidar percursos, modificar o estoque previsto ou escrever novos parâmetros no G-code. Projetos antigos recebem os padrões. A estimativa cinemática deve ser comparada com tempos reais medidos na CNC.

CÁLCULO DOS PERCURSOS: todas as operações usam resolução por tolerância. Paralelo 3D e Desbaste em camadas consultam diretamente os triângulos e a geometria da fresa. A malha de apoio continua disponível onde é necessária para localizar regiões, estimar material ou limitar seleções. Veja o comportamento de cada estratégia em RESOLUÇÃO POR TOLERÂNCIA EM TODAS AS OPERAÇÕES.

Limites: 25 MB, 250 mil faces, dimensões até 2000 mm e 180 mil células. O teto de 350 mil pontos permanece nas estratégias tradicionais, exceto no Paralelo 3D por tolerância. Desbaste Adaptativo 3D não tem limite fixo de alturas ou pontos. Paralelo 3D por tolerância continua além de 350 mil pontos sem alterar automaticamente a tolerância nem o passo lateral; simulação e exportação usam o percurso completo. A capacidade prática depende do computador; modelos muito complexos ainda podem atingir limites de trabalho geométrico. Use mm; STL não define unidade. Reentrâncias são tratadas pelo envelope superior.

Desenvolvimento: Node.js; npm test executa os testes de CAM e simulação; node serve.mjs serve dist em http://127.0.0.1:4173. node portable.mjs DIRETORIO gera a versão HTML única.

Referência de comandos Mach3: https://www.machsupport.com/wp-content/uploads/2013/02/Mach3Mill_Install_Config.pdf


SELEÇÃO DE ÁREA: na aba Geometria de cada operação, Bloco inteiro mantém o percurso completo. Silhueta usa a união da projeção XY dos triângulos STL, preservando concavidades e furos passantes. Limitar por faces permite adicionar/remover várias superfícies planas ou curvas conectadas, clicando na vista 3D. Limitar por cavidade seleciona as aberturas em cadeia. Os botões ficam nas opções da operação, e o painel permanece aberto durante a seleção. Concluir, Esc ou sair da aba encerra a seleção por clique e mantém os contornos escolhidos. Limpar todas as seleções remove todas as faces e cavidades da operação em edição, inclusive as guardadas no outro modo, sem alterar as demais operações. O modo da área é mantido; em Faces ou Cavidades, escolha outra região antes de calcular. A seleção aparece em roxo; importação de outro STL a limpa. Exemplo com faces planas permite experimentar.

CONTENÇÃO: a malha mantém somente células integralmente cobertas pela área e recua o percurso pelo raio da fresa, com folga de arredondamento. Pode deixar uma faixa sem corte junto à borda; reduza a resolução para aproximar. Furos cegos continuam dentro da silhueta se houver fundo projetado; use faces para restringir uma região específica. A seleção limita XY e combina com os limites Z. Faceamento começa no topo do bloco, independentemente da altura da face clicada; as passagens extras seguem a descida programada. Nas estratégias tradicionais com área restrita, entradas ocorrem verticalmente dentro da região; valide o material prévio e a fresa. Simulação e G-code usam o mesmo percurso recortado.


RETORNO DO CÁLCULO: progresso, sucesso e falhas aparecem junto ao botão Calcular percurso. O comprimento livre é comparado à profundidade dos pontos que restaram após os limites de área e Z, medida abaixo do topo do bloco. Se não foi informado, o corte útil continua sendo usado como limite conservador. Se insuficiente, o aviso informa a profundidade necessária e a medida usada; informe o comprimento livre real ou ajuste a área/limite inferior. O cálculo pode ser cancelado. As operações continuam até terminar, encontrar um erro de geometria/parâmetros ou ser canceladas. Após 120 segundos, o aplicativo avisa que o cálculo continua; não descarta mais um percurso apenas pelo tempo decorrido. Os limites geométricos de cada estratégia permanecem.

CORTE ÚTIL E COMPRIMENTO LIVRE: Corte útil é o comprimento das arestas que cortam, sem a haste lisa. Nos desbastes em camadas e Adaptativo 3D, a descida máxima de cada camada não pode superar essa medida. Comprimento livre é a distância da ponta até a face inferior da pinça ou porta-ferramenta, na montagem real; limita a profundidade total abaixo do topo do bloco e deve ser pelo menos igual ao corte útil. Informe os dois campos na aba Ferramenta ou no cadastro da biblioteca.

Exemplo: corte útil 15 mm, comprimento livre medido 25 mm e camada 5 mm permitem um percurso de 15,434 mm de profundidade sem confundir alcance com comprimento das arestas. Projetos, cadastros e ferramentas iniciais sem comprimento livre continuam com esse campo vazio: o aplicativo usa o corte útil como alcance conservador até você informar a medida real. A verificação é somente vertical; não modela a haste, o porta-ferramenta nem as fixações. Confira a folga lateral dessas partes junto às paredes. Uma camada menor que o corte útil não comprova essa folga. Acabamentos Paralelo 3D e Acabamento Plano pressupõem material previamente desbastado.


PROGRAMA COM MÚLTIPLAS OPERAÇÕES:
1. Escolha o STL, bloco e G54 antes de adicionar a primeira operação.
2. Configure uma operação e clique em Calcular percurso. Dê um nome, informe o número da ferramenta e clique em Adicionar operação. A seleção é salva nessa operação e o rascunho fica sem faces ou cavidades selecionadas para a próxima.
3. Clique no ícone da estratégia na barra superior, configure e calcule o próximo percurso, e adicione. A lista guarda uma cópia independente dos parâmetros, faces selecionadas e percurso.
4. Use as setas para reordenar, Editar para carregar uma operação, recalcule e Atualizar operação para salvar. O tipo da operação salva fica bloqueado; crie uma nova operação para outra estratégia. Alterações pendentes bloqueiam exportação/simulação até atualizar ou descartar a edição; Descartar edição conserva a operação salva. Remover exclui só aquele item. Ao fechar ou sair do painel com alterações pendentes, o aplicativo pergunta se deseja adicionar/atualizar, descartar ou continuar editando. Uma operação ainda não calculada pode ser adicionada como pendente para calcular depois.
5. Marque as caixas das operações desejadas. Simular selecionadas percorre somente as marcadas na ordem da árvore, desde o bloco cheio, mantendo a remoção acumulada e usando a fresa de cada operação. Mostra o nome, posição na sequência selecionada e ferramenta em uso. Reiniciar e retroceder recompõem o material dessa seleção. Nenhuma operação desmarcada é presumida executada. A prévia não pausa nas trocas; o tempo delas não é contado.
6. Exportar selecionadas gera um .tap somente com as operações marcadas, na ordem da árvore, com um único M30 final. Rascunhos não adicionados não entram no arquivo. É necessário selecionar ao menos uma operação e recalcular as marcadas que estiverem pendentes. Operações desmarcadas pendentes não bloqueiam a exportação. A seleção acompanha o .ofcam; operações novas e projetos antigos começam marcados.

TROCA MANUAL: ferramentas são identificadas pelo número informado, usado como etiqueta nos comentários (não chama T/M6 nem macros da máquina). Operações podem usar o mesmo número com dados de fresa diferentes; o aplicativo avisa sem bloquear. Monte a primeira ferramenta e zere a ponta antes de iniciar. Entre operações, retrai ao maior Z seguro configurado na sequência e desliga o spindle. Se mudar o número, a geometria da ferramenta (tipo, diâmetro, corte útil ou ângulo cônico) ou o comprimento livre da montagem, emite M0 para troca ou ajuste manual, mesmo que o número T continue igual. Alterar apenas avanços ou rotação com a mesma ferramenta e montagem não acrescenta uma troca. Após trocar a fresa ou alterar seu comprimento livre, refaça o zero Z da ponta no MESMO referencial físico G54, sem alterar XY; se o topo original já foi usinado, não zere indiscriminadamente na nova superfície. Confira a posição/altura segura e retome com Cycle Start. Mantém G49, sem compensação automática de comprimento. Não move para uma estação de troca, não detecta fixações e não foi qualificado na máquina real.

O bloco, a orientação da peça, a origem G54 e os sentidos dos eixos podem ser alterados em Configuração mesmo com operações salvas. A montagem é compartilhada: uma alteração invalida todos os percursos e a simulação anterior, mantendo as operações, suas fresas e parâmetros. As alturas e áreas de corte continuam independentes por operação. Referências automáticas acompanham a nova montagem; confira também valores personalizados. A sequência não recalcula engajamento, nem detecta se uma operação pressupõe material removido sem que outra realmente o tenha removido; verifique a remoção acumulada.

Importar o STL ou editar a montagem não inicia uma operação. Com o painel de Configuração aberto, clique diretamente na estratégia desejada no menu superior. O aviso para adicionar/atualizar é reservado a uma operação em criação ou edição ainda não salva; alterações de orientação, bloco ou origem preservam esse estado caso já exista uma operação em andamento.

RECÁLCULO NA ÁRVORE: operações pendentes têm contorno tracejado laranja. O botão Recalcular operações aparece abaixo da lista somente quando há alguma operação pendente. Clique nele para abrir o popup com a barra de progresso, a contagem processada e a mensagem da operação em cálculo. O resultado permanece visível até clicar em Fechar. Cancelar recálculo interrompe o trabalho; as operações ainda não concluídas permanecem pendentes. O recálculo não começa automaticamente após uma alteração. Para atualizar somente uma operação com os parâmetros salvos, clique nela com o botão direito e escolha Atualizar percurso. Shift+F10 ou a tecla de menu de contexto também abrem essas ações pelo teclado. Percursos pendentes de operações marcadas impedem sua simulação e exportação.

Ao atualizar o STL ou aplicar uma nova orientação, o aplicativo tenta preservar as faces e cavidades reconhecidas. Seleções não confirmadas deixam a operação destacada para revisão e impedem o recálculo. Abra Geometria, confira ou corrija a seleção e use Confirmar região revisada antes de recalcular. O modo da área é mantido; ele não muda automaticamente para Bloco inteiro.

Limites da sequência: 20 operações. O orçamento de 2 milhões de pontos considera Faceamento, Desbaste em camadas e Acabamento Plano; pontos de Desbaste Adaptativo 3D e Paralelo 3D, em ambos os modos de resolução, não entram nessa contagem. Abra Salvar projeto na barra superior e grave pelo botão Salvar projeto .ofcam do painel antes de sair. Confira o estado do salvamento automático abaixo da árvore; alterações ainda não gravadas podem ser perdidas ao recarregar/fechar. O arquivo .tap não serve para reabrir/editar o projeto CAM; use o .ofcam.

Referência M0/M5/M30 (manual Mach3, seção 10.8): https://www.machsupport.com/wp-content/uploads/2013/02/Mach3Mill_1.84.pdf


CONTORNO POR CLIQUE NA FACE: abra a operação e, na aba Geometria, clique em Limitar por faces para regiões planas ou curvas. Clique na superfície desejada: a região aparece em roxo e suas bordas em rosa, sem as diagonais internas da triangulação. Clique em outras faces para somar regiões; clique novamente numa região inteiramente selecionada para retirá-la. Concluir, Esc ou sair da aba encerra a seleção por clique. Calcule e adicione/atualize a operação na sequência. Cada operação guarda a própria seleção e seus parâmetros no projeto; durante Simular selecionadas, mostra o contorno da operação em andamento.

SELEÇÕES POR OPERAÇÃO: adicionar ou atualizar salva as faces e cavidades na respectiva operação e limpa a seleção do rascunho seguinte. Descartar limpa as seleções ainda em edição, preservando a operação que já estava salva. Iniciar outra operação também começa sem copiar a região anterior. Editar restaura somente as faces e cavidades daquele item. Esses limites pertencem a cada operação, não ao projeto inteiro.

Silhueta da peça inteira continua usando todo o modelo. Silhueta de faces limita à união das projeções XY das faces clicadas, conservando recortes e furos da face. A fresa inteira fica contida nessa região, com a margem conservadora da malha. Alturas superior/inferior e plano final do faceamento permanecem independentes: o clique seleciona área, não profundidade. O cálculo mantém a proteção do modelo completo, mesmo fora dos triângulos selecionados. Faces inferiores e reentrâncias continuam inacessíveis por cima em três eixos; selecionar uma delas não cria acesso lateral. Uma região sem área na projeção XY não pode delimitar um percurso.

SILHUETA DAS FACES NO CÁLCULO: a partir da versão 0.54, a região interna é obtida pela união das projeções das faces selecionadas, como vistas por cima. As arestas internas da triangulação são descartadas antes de verificar a contenção da área e da fresa. Isso evita a fragmentação temporária que podia interromper o cálculo com “Malha da seleção muito complexa nesta célula” mesmo quando a silhueta final era simples. Concavidades, furos da projeção e intervalos entre regiões selecionadas são preservados; não se usa um contorno convexo para cobrir os vazios. O destaque na vista continua identificando as faces selecionadas, e o projeto mantém essas seleções. Alturas, tolerância e passo lateral continuam com os valores programados. A malha de apoio ainda pode limitar a representação de regiões estreitas. Recalcule as operações existentes para aplicar a correção.

FACES EM CADEIA: o STL contém triângulos, sem os limites originais das faces CAD. Limitar por faces funciona para superfícies planas e curvas: a seleção avança por arestas compartilhadas enquanto a mudança de direção entre os triângulos vizinhos não supera o Ângulo de seleção. O padrão é 20°, ajustável de 1° a 60°. Diminua se a cadeia incluir uma superfície vizinha; aumente se ela parar no meio da curva. Transições suaves podem reunir superfícies que no CAD eram separadas: confira o destaque. O ângulo vale somente para os próximos cliques e não redefine as regiões já selecionadas, nem altera o STL ou a tolerância do percurso. Limpar todas as seleções remove as faces e cavidades desta operação. Após reorientar a peça, partes da seleção podem deixar de ter projeção XY; a operação exige revisão da região se alguma parte não puder ser preservada.


ORIENTAÇÃO DA PEÇA: abaixo de Modelo, informe os ângulos X, Y e Z e clique em Aplicar orientação, ou use os botões ±90°. Restaurar orientação original retorna ao STL importado. A rotação modifica os triângulos usados pelo CAM, pelo cálculo de silhuetas/faces, pelo G-code e pela simulação. Arrastar a vista continua girando apenas a câmera. Não há movimento de eixo A/B/C: monte fisicamente a peça nessa orientação na máquina XYZ.

Os ângulos são absolutos em relação ao modelo importado, aplicados na ordem X, depois Y, depois Z (eixos fixos, regra da mão direita). Cada aplicação parte do original, sem acumular deformação. O modelo é girado pelo centro de sua caixa e reposicionado com XY mínimos em zero e topo em Z0. O bloco ajusta as dimensões à nova orientação, preservando as margens X, Y, superior e inferior. Não mantém um bloco de dimensões fixas.

Ao aplicar, invalida os percursos de todas as operações e a simulação anterior. O aplicativo tenta preservar as faces e cavidades reconhecidas; regiões não confirmadas exigem revisão na aba Geometria. Referências automáticas de zero/alturas acompanham as novas dimensões; valores personalizados são mantidos e precisam ser conferidos. Ângulos pendentes impedem calcular/adicionar operações. A orientação pode ser alterada com operações salvas; depois use Recalcular operações na árvore. Rotacionar permite escolher uma montagem, não torna reentrâncias acessíveis em 3 eixos.


INTERFACE DE MANUFATURA: barra superior com ícones para importar STL, configurar montagem, escolher faceamento/desbaste/paralelo, calcular, simular e pós-processar. Importar STL abre diretamente a janela de arquivos; após uma importação válida, abre Orientação à direita. Os demais ícones abrem seus painéis de opções. A árvore à esquerda organiza Modelo, Configuração 1 e operações na ordem de execução. Clique no nome de uma operação para editar; use as setas para reordenar. Os ícones das estratégias na barra superior iniciam novas operações; o tipo de uma operação salva permanece fixo ao editar seus parâmetros. Após calcular, Adicionar operação salva na árvore. Fechar ou sair do painel de uma operação com alterações pendentes abre as escolhas Adicionar/Atualizar, Não adicionar/Descartar ou Continuar editando; Descartar edição conserva a operação salva. Simular abre os controles, incluindo Simular selecionadas. Pós-processar abre a exportação Mach3. Abrir projeto abre o seletor de arquivos. Salvar projeto, na barra superior, abre o painel com nome, Salvar projeto .ofcam, Salvar como e recuperação local. Clique no modelo para Atualizar modelo. Salve o projeto antes de fechar a aba para continuar a programação depois.

FERRAMENTAS PADRÃO: novas operações recebem a T1 da biblioteca; Paralelo 3D recebe a T2. O seletor em Passadas mostra o cadastro aplicado, e seus parâmetros atuais são copiados sem alterar operações já salvas. A biblioteca inicial contém a reta Ø4/corte15, a esférica Ø4/corte12 e a cônica ponta R0,5 (diâmetro1)/corte20/4,18° por lado. Os padrões são avanço 1800 mm/min, mergulho 300 mm/min, comprimento livre 40 mm, rotação 18000 rpm na cônica e 15000 rpm nas esféricas e retas. A biblioteca existente recebe esses valores uma única vez, preservando números T, nomes e geometria; edições posteriores e exclusões continuam preservadas. Operações salvas guardam seus próprios dados. Se algum cadastro tiver corte útil maior que 40 mm, revise-o antes da atualização dos padrões, pois o comprimento livre não pode ser menor que as arestas.

SELEÇÃO DE CAVIDADES EM CADEIA: abra a operação e, na aba Geometria, clique em Limitar por cavidade, ou escolha Cavidades · selecionar aberturas. A vista muda para Topo. Clique dentro da abertura; o programa procura o contorno da abertura mais alta acima da superfície atingida pelo ponto, projeta o contorno em rosa no topo do bloco e preserva ilhas internas. Essa projeção é apenas visual: a altura da abertura e os cálculos permanecem iguais. Funciona também em furos passantes, onde não há piso sob o clique. A seleção permanece ativa: clique nas outras aberturas para adicionar, ou novamente na mesma cadeia e altura para retirar. Use Concluir ou Esc quando terminar. A lista da aba Geometria permite remover cada cavidade, e Limpar todas as seleções esvazia as faces e cavidades desta operação. Todas usam a ferramenta e os parâmetros da mesma operação; para parâmetros diferentes, adicione outra operação.

Em Altura da próxima seleção, use Automática para encontrar a abertura, ou Manual para escolher outra seção horizontal: 0 corresponde ao topo do STL, valores negativos descem na peça. A altura da silhueta define o limite XY; configure a profundidade e o topo de usinagem na aba Alturas. Em Acabamento Plano com altura automática, cada cavidade usa a altura da própria abertura; Linha inferior usa a mesma altura final para todas. As regiões separadas recebem retração entre os percursos. Confira sempre o contorno rosa antes de calcular. Quando a cavidade possui canais que se abrem pelas laterais, a seleção inclui esses canais e termina nas bordas do retângulo XY da peça. A lista identifica essas aberturas. O ponto deve atingir uma superfície abaixo do plano da abertura; cliques no espaço externo não selecionam uma cavidade aberta. Malhas com cadeias quebradas ou ramificadas continuam sendo recusadas: não há fechamento de fendas do STL. Pequenas descontinuidades ou defeitos podem impedir a seleção.

As cavidades e suas ilhas ficam guardadas com cada operação, são restauradas ao editar e aparecem na simulação. Alterar a altura da próxima seleção mantém os contornos anteriores, permitindo selecionar aberturas em níveis diferentes. Importar outro modelo ou aplicar uma rotação exige nova seleção. A busca ocorre separadamente da interface e pode ser cancelada pelo botão de cavidade na aba Geometria ou por Esc. Sair dessa aba também encerra a seleção por clique.

BIBLIOTECA DE FERRAMENTAS: clique em Ferramentas na barra superior, depois Nova ferramenta. Preencha nome, número T, topo reto/esférica, diâmetro, corte útil, comprimento livre medido, avanço, mergulho, rpm e observações. O comprimento livre pode ficar vazio; nesse caso, o corte útil será o limite conservador de alcance. Salvar ferramenta persiste o cadastro neste navegador e neste endereço. Copiar da operação preenche os valores atuais para um novo cadastro. Cada número T é único na biblioteca.

Para reutilizar, selecione o cadastro e clique em Usar na operação; ou abra a aba Passadas da operação e use Escolher da biblioteca > Aplicar ferramenta, logo acima do quadro de presets. Geometria, medidas, avanço, mergulho e rotação continuam na aba Ferramenta. Os dados substituem a fresa da operação em edição e seu percurso é invalidado para recálculo. Recalcule e atualize a operação para salvar a troca. As demais operações guardam os próprios valores: aplicar, alterar ou excluir um cadastro não muda essas operações. Se outra operação já usar o mesmo número T, aparece um aviso sem impedir a aplicação. A compatibilidade com a estratégia continua sendo verificada; faceamento exige fresa plana. Passo lateral, camada máxima e Z seguro não são alterados pela biblioteca.

Se Aplicar ferramenta falhar na aba da operação, a mensagem aparece junto ao seletor. O painel continua na operação e a fresa anterior permanece; não abre a biblioteca para mostrar o erro. Erros de Usar na operação dentro da biblioteca ficam no cadastro onde o comando foi acionado.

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

DESBASTE 2D - ACABAMENTO EM XY
- Nova operacao simples: passo lateral, quantidade de passadas e altura. Cada contorno fechado mantem Z fixo e recebe retracao antes do proximo. Nao ha controle adaptativo de engajamento.
- Face selecionada: altura automatica de faces horizontais coplanares. Silhueta: topo Z0 do STL. Linha inferior: altura do limite inferior. Soma o sobremetal e preserva as partes do STL acima da altura.
- Fresa de topo reto, regiao previamente desbastada e entradas verticais. Ilhas e furos permanecem excluidos da area.
- Aproximacao por malha: deixa margem adicional conservadora. A resolucao efetiva e a margem sao exibidas. Nao substitui acabamento vetorial com tolerancia garantida.
- A malha se ajusta automaticamente ao tamanho do bloco para limitar memoria, sem reduzir silenciosamente a seguranca geometrica. Valores finos podem ser elevados; confira o valor efetivo.

IMPORTACAO E SIMULACAO NO PAINEL DIREITO
Importar STL na barra superior abre diretamente a janela para procurar o arquivo. Após importar com sucesso, Configuração abre na aba Orientação. Novo modelo inicia Margem X, Margem Y, Margem superior e Margem inferior em 0 mm. Cancelar ou falhar preserva o modelo, as margens e o painel anterior.
Simular na barra superior abre o painel direito com visualização, simular selecionadas, resultado final, qualidade e material. O painel flutuante na vista 3D reúne reproduzir/pausar, reiniciar, velocidade e progresso. Fechar a simulação ou trocar de painel encerra a reprodução, restaura o bloco, o STL e a vista anteriores e mostra os percursos das operações marcadas. Reabrir inicia uma nova simulação das selecionadas.

RESOLUÇÃO POR TOLERÂNCIA EM TODAS AS OPERAÇÕES
A resolução adaptativa por tolerância é usada em todas as operações, sem seletor de modo na aba Passadas. O valor inicial da tolerância é 0,10 mm. Tolerância do percurso e Malha de apoio continuam editáveis quando se aplicam à estratégia. A tolerância controla a aproximação geométrica ao longo dos percursos; não altera o passo lateral, a profundidade de camada, as alturas, o sobremetal ou a fresa. Valores menores podem exigir mais tempo de cálculo. Não representa rugosidade real nem a precisão dimensional total da máquina.
- Paralelo 3D e Desbaste em camadas: refinamento local da superfície do STL, incluindo a geometria da fresa. Regiões planas podem usar segmentos maiores; detalhes recebem mais pontos. A malha de apoio permanece usada para o estoque preparado e, quando aplicável, a seleção de área.
- Acabamento Plano: refinamento das curvas pelo contorno da união das faces ou da silhueta, mantendo furos e concavidades. A busca inicial dos percursos ainda usa a malha de apoio; regiões estreitas podem exigir ajuste nela. Se algum contorno precisar manter a aproximação anterior, a quantidade aparece no resultado.
- Faceamento: as passadas retas já são calculadas diretamente e não precisam de pontos intermediários. Com seleção, os trechos são recortados pelo contorno, considerando o afastamento circular da fresa em torno dos cantos. A tolerância não muda essas retas nem o passo lateral.
- Desbaste Adaptativo 3D: mantém o refinamento e os passes intermediários da versão 0.29.
Simulação, operações salvas e arquivo Mach3 completo usam o percurso calculado por tolerância. Projetos antigos com malha fixa são ajustados para resolução por tolerância ao abrir, preservando os valores de tolerância e malha de apoio disponíveis. As gravações usam sempre resolução por tolerância e G64. Recalcule após abrir um projeto ou alterar a tolerância.

DESBASTE ADAPTATIVO 3D
- Clique em Desbaste Adaptativo 3D na barra superior. Use fresa de topo reto.
- Descida máxima por camada: desce até essa profundidade por vez, limitada pela linha inferior e pelo sobremetal.
- Passo lateral XY: distância entre contornos sucessivos. Cada contorno de remoção mantém Z fixo e acompanha as paredes e ilhas presentes naquela altura.
- Regiões abertas começam pela borda do bloco. Cavidades fechadas começam com uma hélice e se abrem do centro para as paredes. Ajuste diâmetro da hélice e ângulo da rampa; a hélice usa o avanço de mergulho.
- Subida nas paredes: depois de cada camada principal, sobe em incrementos menores para retirar degraus que a geometria liberou. Zero desativa. Regiões já removidas não são desbastadas por inteiro novamente.
- O passo lateral não é um controle de carga constante: o contato pode aumentar em cantos e ligações de corte. O nome Desbaste Adaptativo 3D identifica a estratégia atual de contornos em camadas.
- Alturas superior/inferior, margens X/Y, zero G54, seleção de faces/silhueta e orientação da peça continuam aplicados. O envelope superior do STL protege a peça; reentrâncias não são acessíveis em três eixos.
- A remoção e as aproximações consideram apenas os movimentos executados. Deslocamentos rápidos em XY permanecem no Z seguro. Aproximações verticais curtas só ocorrem em colunas comprovadamente livres. Entre contornos adjacentes pode haver uma pequena ligação em avanço cortando material.
- Tolerância do percurso controla o refinamento local dos segmentos: curvas e detalhes recebem mais pontos; trechos retos podem usar segmentos maiores. O cálculo consulta os triângulos do STL em cada altura para aproximar os contornos das paredes. Comece com 0,10 mm; valores menores exigem mais cálculo. A tolerância não recupera detalhes ausentes no STL nem representa a precisão dimensional total da máquina.
- A malha de apoio continua usada para descobrir regiões, estimar material removido e limitar seleções por faces/silhueta. Uma cavidade muito estreita pode exigir malha de apoio menor. O modo adaptativo não é uma promessa de tolerância global de usinagem.
- O resultado informa as camadas, as alturas de subida executadas, a resolução efetiva e o residual estimado. A aproximação por células pode deixar sobremetal adicional, principalmente em cantos estreitos ou regiões onde a ferramenta não consegue entrar.
- Simulação e G-code usam todos os movimentos. O tempo é estimado a avanço constante, com rápidos de 3000 mm/min, sem acelerações, pausas ou arredondamento CV. Não é uma garantia de tempo real de máquina.
- A simulação acumula as operações salvas; o cálculo desta operação parte do seu bloco, sem usar automaticamente a remoção de operações anteriores.
- Curvas XY verificadas do Desbaste Adaptativo 3D podem ser exportadas em G2/G3; os demais trechos continuam em G1. Mantém G49, G54, o modo G64 contínuo e as pausas manuais de troca de ferramenta do programa completo. Sem análise de haste, porta-ferramenta ou fixações.

Desbaste Adaptativo 3D: sem limite fixo de alturas ou pontos e sem encerramento automático por tempo. Simulação e exportação conservam o percurso completo. O tempo de processamento e a capacidade prática dependem do computador e da complexidade da geometria; continuam as validações da ferramenta, da malha e do trabalho geométrico. O programa aceita até 20 operações; Desbaste Adaptativo 3D e Paralelo 3D ficam fora do orçamento acumulado de 2 milhões de pontos. Cálculos interrompidos não exportam percursos parciais. O residual é aproximado, não uma tolerância dimensional garantida.

0.67: fresa vinculada permanece selecionada ao editar operações, preservando os parâmetros salvos; recálculo das operações em popup com progresso, cancelamento e resultado até fechar.

0.66: T1 aplicada em novas operações e T2 no Paralelo 3D, com o cadastro visível em Passadas; parâmetros de projetos salvos preservados; presets de T3 preenchidos com avanço 1800, mergulho 333 e rotação 18000 em todos os materiais e operações.

0.65: reproduzir/pausar e reiniciar no cabeçalho compacto do painel flutuante da simulação, mantendo a alça de arraste e o botão de reposicionar separados.

0.64: cadastro compacto de presets com cinco parâmetros independentes por operação e material; migração dos valores atuais para todas as operações; Novo material com replicação inicial; aplicação pelo tipo da operação em edição e backup JSON com todos os conjuntos.

0.63: progresso móvel da simulação na vista 3D; aparências padrão, madeira, grafite e alumínio; escolha da ferramenta e presets compactos em Passadas; aplicação direta dos presets válidos de grafite.

0.62: retorno da biblioteca à operação com preservação dos parâmetros e confirmação de presets pendentes; estratégia exibida apenas pelo nome em operações salvas; painel de tolerância mais compacto; fresa esférica como padrão do Paralelo 3D; percursos selecionados reaparecem ao fechar a simulação. README com capturas do aplicativo usando modelos de exemplo.

0.61: início com três opções explícitas (começar sem salvar, criar e salvar ou recuperar cópia local); exportação STL da malha incorporada antes da orientação CAM; legenda fixa na vista 3D; conexão manual de SpaceMouse pelo SDK e driver oficial 3Dconnexion, com código e licença incorporados. Integração de câmera/conexão testada por software, ainda sem validação com dispositivo físico.

0.60: abertura do .ofcam diretamente pela malha STL incorporada, independente de cache ou arquivo externo, inclusive em outro computador. Atualizar modelo continua opcional para conferir mudanças no STL de origem. Novo logotipo e ícone de aba em SVG incorporados, disponíveis offline e no HTML portátil.

0.59: biblioteca de presets vinculados à fresa, quatro materiais automáticos por cadastro, percentuais 150%/25% editáveis, velocidades por diâmetro/arestas/material e limites de máquina. Salvar separado de aplicar; backup JSON com confirmação de substituição.

0.58: presets por material, operação e geometria, com prévia e aplicação explícita somente na operação atual. Número de cortes persistido por ferramenta e operação; cadastros antigos assumem 2. Referências e condições de aplicação no painel. Parâmetros existentes permanecem até o usuário aplicar uma sugestão.

0.57: vínculo de STL unificado entre painel e barra superior; mensagem de recuperação indica Salvar projeto. Tempos por operação e total em h/min/s, incluindo operações desmarcadas e indicando percursos pendentes. Calcular da barra superior exige operações na árvore. Paralelo 3D inicia com a cônica da biblioteca; atualização única dos padrões para avanço1800, mergulho300, comprimento livre40 e RPM18000 na cônica/15000 nas esféricas e retas.

0.56: Importar STL e editar orientação, bloco ou origem não criam uma operação pendente. A primeira estratégia abre diretamente pelo menu superior, inclusive com Configuração aberta. O aviso continua protegendo operações em criação e edições não salvas.

0.55: Comando único Limitar por faces para superfícies planas e curvas. Adicionar, atualizar, descartar ou iniciar outra operação limpa as seleções do rascunho. Cada operação conserva seus próprios limites, restaurados ao editar.

0.54: Limites por faces calculados a partir da silhueta da união das projeções XY, sem fragmentar cada célula por todos os triângulos. Evita o erro de complexidade por célula em superfícies curvas densamente trianguladas; mantém furos, concavidades e regiões separadas. As faces selecionadas, alturas e parâmetros do percurso são preservados.

0.53: Seleção de múltiplas faces curvas na aba Geometria, com ângulo de encadeamento ajustável e persistência por operação no arquivo de projeto.

0.52: Movimento no Mach3 e Resolução do percurso deixam de aparecer como seletores. Todas as operações usam G64 e resolução adaptativa por tolerância, inclusive ao abrir projetos antigos. Tolerância do percurso e Malha de apoio continuam editáveis conforme a estratégia.

0.51: Recalcular operações só aparece quando há percursos pendentes. Removidos os botões Nova operação e Opções do projeto da árvore; os ícones superiores iniciam novas operações, preservando o tipo das operações salvas. Salvar projeto na barra superior abre o painel de projeto. Medidas STL e Bloco transferidas para o canto superior esquerdo da vista 3D.

0.50: Paralelo 3D por tolerância sem o teto de 350 mil pontos, mantendo a tolerância e o passo lateral informados. Paralelo 3D excluído do orçamento acumulado de pontos da sequência, junto com Desbaste Adaptativo 3D. Dimensões em X × Y × Z do STL orientado e do bloco sempre visíveis, inclusive na simulação. Removido o comando separado Escolher outro STL; Atualizar modelo continua pedindo o arquivo somente quando o vínculo está inacessível.

0.49: Comprimento livre separado do corte útil nas operações e na biblioteca. A profundidade total é limitada pelo alcance da montagem, e a camada de desbaste continua limitada pelas arestas. Campo vazio mantém o limite conservador anterior. Erros ao aplicar uma fresa aparecem no painel onde o comando foi acionado, sem desviar da operação para a biblioteca.

0.48: Botões Abrir projeto e Salvar projeto na barra superior; Opções do projeto abaixo da árvore, com Salvar como e recuperação local. Salvamento automático após a primeira gravação. Atualizar modelo compara o STL vinculado e mantém percursos quando não há alteração; Escolher outro STL abre sempre o seletor no painel do modelo.

0.47: Fresas guardadas por operação, restauradas diretamente nos campos ao abrir o projeto e editar a operação. Aplicar uma fresa da biblioteca substitui apenas a operação em edição. Números T usados em outras operações geram aviso sem bloquear; fresas diferentes com o mesmo número continuam gerando pausa manual no programa combinado. Removido o seletor separado de fresas do projeto.

0.46: Montagem editável com operações salvas. Alterações de margens, origem, eixos e orientação invalidam todos os percursos; seleções reconhecidas são preservadas e as demais exigem revisão. Contorno tracejado identifica operações pendentes. Recalcular operações, progresso e cancelamento ficam abaixo da árvore. Menu de contexto atualiza um percurso ou o modelo; o painel do modelo também tem Atualizar modelo.

0.45: Limitar por face e Limitar por cavidade ficam na aba Geometria de cada operação, com seleção contínua e Limpar todas as seleções.

0.44: Caixas de seleção na árvore controlam os percursos, a simulação e o G-code. Seleção salva no projeto. Mostrar percursos durante a simulação é opcional; fechar restaura bloco/STL e oculta os percursos, preservando as seleções. Aviso para adicionar ou atualizar ao fechar uma operação. Tipo bloqueado ao editar operações salvas.

0.43: Arcos XY e contornos próximos em Acabamento Plano; arcos ZX/YZ certificados e passes próximos no Paralelo 3D por tolerância. Retas compactadas sem erro adicional, retrações locais nas demais operações e correspondência entre NC e simulação. Recalcule os projetos existentes.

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

0.30: resolução por tolerância disponível também em Paralelo 3D, Desbaste em camadas, Acabamento Plano e Faceamento; controles compartilhados na aba Passadas. Atualização somente local.

0.29: resolução adaptativa opcional no Desbaste Adaptativo 3D, refinamento local guiado por tolerância e consulta direta da geometria do STL. Mantém o modo fixo para comparação e compatibilidade.

0.28: simulação com qualidade ajustável, superfície 3D iluminada, inspeção do acabamento, luz rasante e controle da ferramenta visível. Mantém os percursos e a exportação da versão 0.27.

0.27: substituído o desbaste adaptativo por uma estratégia simples de contornos em camadas, entrada helicoidal nas cavidades e subida junto às paredes. Mantém a biblioteca de ferramentas, as outras operações, a simulação conjunta e o arquivo Mach3 único.

Testes opcionais com STL pessoal: node adaptive-efficiency.test.mjs caminho.stl e node adaptive-rapid-safety.test.mjs caminho.stl. Os nomes internos permanecem por compatibilidade; verificam a nova estratégia por contornos, a remoção independente, os limites da peça, as aproximações e a concordância entre NC e simulação. O STL e o vídeo pessoais não estão incluídos no pacote.

