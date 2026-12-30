// Authored against the current interface and project/setup implementation.
export const workflowChapters = [
  {
 id:"inicio",title:"Primeiros passos",group:"Comece aqui",
 summary:"Da peça, desenho ou imagem ao percurso conferido e ao projeto salvo.",
 html:`
<p>O Oficina CAM calcula os percursos no seu computador a partir de modelos STL, STEP, IGES e OBJ, desenhos DXF e SVG ou imagens PNG e JPEG. Confira o bloco, as ferramentas e a remoção simulada. Em Pós-processar, escolha um dos <a href="#gcode-pos-processador">dez pós-processadores nativos</a> ou um <a href="#pos-processadores">pós personalizado</a>. O arquivo <code>.ofpost</code> guarda o perfil do controlador. Exporte o programa NC separadamente para a máquina.</p>
<p><strong>Antes de importar</strong>, use o seletor no canto superior esquerdo. Escolha <strong>3 eixos</strong> para usinar em XYZ, inclusive <a href="#bloco-multimodelo">várias peças no mesmo bloco</a>. Para uma peça no eixo rotativo (A ∥ X ou B ∥ Y), consulte <a href="#quatro-eixos">Quatro eixos</a> e <a href="#zeramento-a">Zeramento da peça</a>. Use <a href="#indexado">3+1 indexado</a> para cortar em ângulos fixos ou <a href="#rotativo">giro contínuo</a> para girar a peça durante o corte. Os dois modos são experimentais. Após a importação, abra outro projeto para trocar de modo.</p>
<p>A interface oferece inglês, português, espanhol, alemão, italiano, francês, russo, turco e polonês. Na primeira abertura, o aplicativo usa o idioma do navegador ou do sistema. Se ele não estiver disponível, usa o inglês. Selecione o idioma ao iniciar, ao lado de <strong>Ajuda</strong> ou em <strong>Configurações do aplicativo</strong>. Há oito versões do manual. A interface em russo abre o manual em inglês. Para entrar diretamente no aplicativo, marque “Não mostrar esta janela nas próximas vezes”. Para recuperar a janela inicial, clique na engrenagem e ative <strong>Mostrar janela inicial ao abrir</strong>.</p>
{{screenshot:workspace}}
<h2 id="inicio-roseta">Experimente a roseta da imagem</h2><p><a download="Rosette.dxf" href="{{example:rosette}}">Baixar o exemplo · Rosette.dxf</a></p><ol>
<li>Abra o arquivo baixado em Importar modelo. Confirme milímetros, desenho de 88 × 88 mm e espessura de 12 mm. Use margens X e Y de 5 mm para obter um bloco de 98 × 98 mm.</li>
<li>Posicione o G54 no centro do topo do bloco. Escolha Entalhe em V e selecione a faixa entre os contornos. O centro deve ficar fora do corte.</li>
<li>Para esta simulação, use fresa em V de 60°, ponta de 0,2 mm, diâmetro máximo de 10 mm, corte útil de 10 mm e limite de profundidade de 5,5 mm. Confira as sobras em laranja antes de adicionar a operação.</li>
<li>Simule até o fim. Compare as pétalas e a abertura central com a prévia em carvalho. Use o exercício apenas para inspeção.</li>
</ol>
<p><a href="#entalhe-v">Entalhe em V</a> · <a href="#simulacao">Simulação e inspeção do acabamento</a></p>

<h2 id="inicio-primeiro-trabalho">Seu primeiro trabalho em três eixos</h2>
<ol>
<li><strong>Escolha como começar.</strong> Na janela inicial, <strong>Começar sem salvar</strong> abre uma peça de exemplo. Para trabalhar em um arquivo desde o começo, use <strong>Criar e salvar um projeto</strong>, informe o nome e escolha o destino do <code>.ofcam</code>.</li>
<li>Escolha <strong>Importar modelo</strong>. O navegador abre o seletor de arquivos. Em um projeto vazio no desktop, escolha <strong>Do computador</strong> ou <strong>Do SolidCraft</strong>. Confira X × Y × Z na vista. Para abrir <strong>Configurar modelo</strong>, clique no modelo na árvore do projeto.</li>
<li><strong>Oriente a peça.</strong> A face que será acessada pela ferramenta precisa estar voltada para cima. Digite as rotações ou use os botões de 90° e aplique a orientação. Girar a câmera com o mouse não muda a montagem.</li>
<li><strong>Defina bloco e origem.</strong> Em <strong>Configuração</strong>, ajuste as margens e escolha o zero G54. Você pode selecionar um ponto no topo ou na base do bloco. Veja <a href="#bloco-origem">Bloco e origem</a> para distinguir a referência do STL da referência da máquina.</li>
<li><strong>Crie uma operação.</strong> Clique no ícone da estratégia na barra superior. Use <strong>Passadas</strong> para escolher a fresa, o preset e os parâmetros. Revise também <strong>Ferramenta</strong>, <strong>Geometria</strong> e <strong>Alturas</strong>.</li>
<li><strong>Calcule e adicione.</strong> Clique em <strong>Calcular percurso</strong> dentro do painel. Confira o resultado e use <strong>Adicionar operação</strong> para guardar a etapa na árvore. Calcular sozinho não equivale a salvar o projeto.</li>
<li><strong>Monte a sequência.</strong> Repita para as outras etapas. Um trabalho pode combinar faceamento, desbaste, acabamento e recorte externo. A escolha e a ordem dependem da peça e da fixação.</li>
<li><strong>Confira e exporte.</strong> Marque as operações desejadas, execute a <a href="#simulacao">simulação</a> e abra <strong>Pós-processar</strong> para escolher o pós-processador e gerar o arquivo G-code. Salve também o <code>.ofcam</code> para continuar a programação depois.</li>
</ol>
<h2 id="inicio-escolher-estrategia">Qual estratégia abrir?</h2>
<table><thead><tr><th>Intenção</th><th>Capítulo</th></tr></thead><tbody>
<tr><td>Passar sobre o topo do bloco ou rebaixar uma face plana</td><td><a href="#faceamento">Faceamento</a></td></tr>
<tr><td>Desbastar por contornos em várias alturas e reduzir degraus nas paredes</td><td><a href="#adaptativo-3d">Desbaste 3D</a></td></tr>
<tr><td>Cobrir uma região acessível em altura fixa ou em várias profundidades</td><td><a href="#desbaste-2d">Desbaste 2D</a></td></tr>
<tr><td>Cortar por dentro ou por fora de silhuetas e perfis selecionados, com guias opcionais</td><td><a href="#contorno-externo">Contorno 2D</a></td></tr>
<tr><td>Acabar superfícies ou remover material em múltiplas camadas</td><td><a href="#paralelo-3d">Paralelo 3D</a></td></tr>
<tr><td>Comparar passadas adaptativas e trocoidais em uma cavidade</td><td><a href="#adaptativo-2d">Estratégias experimentais do Desbaste 2D</a></td></tr>
<tr><td>Acabar paredes íngremes por níveis de Z</td><td><a href="#contorno-3d-z">Contorno 3D em Z (experimental)</a></td></tr>
<tr><td>Controlar a altura das cristas em superfícies curvas</td><td><a href="#crista-constante">Crista Constante (experimental)</a></td></tr>
<tr><td>Gravar traços abertos ou fechados em profundidade definida</td><td><a href="#gravacao-linha">Gravação em Linha</a></td></tr>
<tr><td>Entalhar letras e logos fechados com profundidade variável</td><td><a href="#entalhe-v">Entalhe em V</a></td></tr>
<tr><td>Gravar uma foto com sulcos paralelos</td><td><a href="#photo-vcarve">Photo V-Carve</a></td></tr>
<tr><td>Criar um relevo por mapa de altura ou extrair vetores</td><td><a href="#preparacao-imagens">Importação e preparação de imagens</a></td></tr>
<tr><td>Furar vários centros na mesma profundidade ou escolher um ciclo de furação</td><td><a href="#furacao">Furação</a></td></tr>
<tr><td>Abrir ou ampliar um furo circular com fresa de topo</td><td><a href="#furacao-fresamento">Fresamento de furos</a></td></tr>
<tr><td>Escarear ou rebaixar o alojamento da cabeça de um parafuso</td><td><a href="#furacao-alojamentos">Alojamentos de parafusos</a></td></tr>
<tr><td>Fresar uma rosca interna ou externa (experimental)</td><td><a href="#furacao-rosca">Rosqueamento com fresa</a></td></tr>
<tr><td>Rosquear um pré-furo com o spindle sincronizado (LinuxCNC G33.1)</td><td><a href="#furacao-macho">Rosqueamento com macho</a></td></tr>
<tr><td>Chanfrar uma aresta horizontal com largura definida</td><td><a href="#contorno-externo-chanfro">Chanfro 2D</a></td></tr>
</tbody></table>
<h2 id="inicio-tres-arquivos">Três arquivos, três finalidades</h2>
<p><strong>Modelo ou desenho</strong> fornece a geometria da peça. <strong>OFCAM</strong> é o projeto editável, com a geometria incorporada e a programação. <strong>G-code (.tap, .nc ou .ngc)</strong> é o programa de movimentos para a CNC; não substitui o projeto. As bibliotecas pessoais de <a href="#ferramentas">fresas</a> e <a href="#presets">presets</a> possuem seus próprios backups JSON.</p>
<p>Confira o bloco, o G54 e a ferramenta montada. Cadastre os dispositivos e as dimensões do porta-ferramentas antes de calcular. Confira a simulação e os avisos de exportação. O modelo não cobre grampos omitidos, medidas incorretas ou os cursos reais da máquina.</p>`
},
  {
    id: 'interface', title: 'Conhecendo a interface', group: 'Comece aqui',
    summary: 'Barra superior, árvore, painel de parâmetros, vista 3D, ajuda e atalhos.',
    html: `
<p>A tela se organiza em quatro áreas: comandos na barra superior, projeto na árvore esquerda, vista 3D central e opções no painel direito. Cada comando abre o contexto correspondente. O mesmo botão pode fechar um painel já aberto; alterações pendentes de uma operação passam pela confirmação de adicionar, atualizar ou descartar.</p>
<h2 id="interface-barra">Comandos da barra superior</h2>
<table><thead><tr><th>Comando</th><th>O que faz</th></tr></thead><tbody>
<tr><td>+ · Novo projeto</td><td>Use o + junto das abas de projeto. Ele cria outra aba quando já há trabalho e reutiliza uma aba vazia.</td></tr>
<tr><td>Abrir projeto</td><td>Abra um projeto .ofcam com sua geometria e configurações. O trabalho atual permanece na própria aba.</td></tr>
<tr><td>Salvar projeto</td><td>Grava diretamente o projeto. Na primeira vez, pede o destino; depois atualiza o arquivo vinculado quando o navegador permite. O nome do projeto é salvo dentro do OFCAM e pode ser diferente do nome do arquivo.</td></tr>
<tr><td>Importar modelo</td><td>Abre o seletor de arquivos ou, em um projeto vazio no desktop, a escolha entre arquivo e SolidCraft. No modo de <a href="#bloco-multimodelo">bloco fixo</a>, a importação adiciona peças ao mesmo bloco. Para iniciar um trabalho separado, use <strong>+</strong>.</td></tr>
<tr><td>Configuração</td><td>Orientação, origem G54, bloco, dispositivos e máquina do projeto.</td></tr>
<tr><td><a href="#ferramentas">Ferramentas e parâmetros de corte</a> · <a href="#presets">Presets por fresa, material e operação</a> · <a href="#maquinas">Máquinas e tempo de usinagem</a></td><td>Use o menu da biblioteca para editar cadastros reutilizáveis. Aplique a máquina ao projeto para usar seus limites de movimento.</td></tr>
<tr><td>Ícones das operações</td><td>Abra a seta junto de Entalhe em V para acessar Gravação em Linha. Para fotos, relevos ou vetorização, comece em Importar modelo. Selecione a estratégia em Passadas dentro de Desbaste 2D ou 3D.</td></tr>
<tr><td>Furação ▾</td><td>Em XYZ, abra a seta ao lado de <strong>Furação</strong> para escolher <a href="#furacao-fresamento">Fresamento de furos</a>, <a href="#furacao-alojamentos">Alojamentos de parafusos</a>, <a href="#furacao-rosca">Rosqueamento com fresa</a> ou <a href="#furacao-macho">Rosqueamento com macho</a>.</td></tr>
<tr><td>Contorno 2D ▾</td><td>Em XYZ, abra a seta ao lado de <strong>Contorno 2D</strong> e escolha <a href="#contorno-externo-chanfro">Chanfro 2D</a>.</td></tr>
<tr><td><a href="https://www.oficinacam.com/ebook-pt.html" target="_blank" rel="noopener noreferrer">E-book</a></td><td>Ao lado do botão de versão, o link abre o guia de CNC e CAM para iniciantes no navegador. É preciso acesso à internet.</td></tr>
<tr><td>Simular → Calcular</td><td>Abra a seta ao lado de <strong>Simular</strong> e escolha <strong>Calcular</strong> para recalcular as operações da árvore. No rascunho use <strong>Calcular percurso</strong> no painel da operação. O mesmo menu oferece <strong>Analisar alcance</strong>.</td></tr>
<tr><td>Simular / Pós-processar</td><td>Abre a inspeção da remoção e a exportação de G-code no pós-processador escolhido.</td></tr>
</tbody></table>
<p><strong>Ajuda → Documentação</strong> abre o manual no idioma selecionado, com a versão em inglês para a interface em russo. O ícone do GitHub abre o repositório. A engrenagem ao lado abre <strong>Configurações do aplicativo</strong> para transferir cadastros, escolher o idioma e ajustar a janela inicial, a atualização do modelo e a recuperação local. Em telas estreitas, os comandos ocupam mais linhas.</p>
<p>Em <strong>Ajuda</strong>, escolha <strong>Relatar um problema</strong> ou <strong>Enviar um projeto feito</strong>. Os dois formulários do Tally estão em inglês e precisam de internet. Só a versão e a plataforma são preenchidas automaticamente. Você escolhe quais arquivos anexar. Se o formulário não carregar no aplicativo, use <strong>Abrir no navegador</strong>.</p>
<p>No desktop, a engrenagem também oferece <strong>MCP · Assistentes de IA</strong>. Consulte o capítulo <a href="#mcp-desktop">MCP e assistentes de IA</a> para habilitar a conexão local, escolher permissões e configurar o cliente.</p>
<h2 id="interface-atualizacoes">Atualizar o aplicativo desktop</h2>
<p>Ao iniciar, o desktop procura uma versão estável mais recente no GitHub. O botão de versão mostra a instalada e avisa quando você pode iniciar uma atualização verificada.</p>
<ol><li>Conclua os cálculos e salve ou descarte edições pendentes de operações e bibliotecas.</li><li>Clique no botão de versão. Se houver atualização, o aplicativo consulta novamente o release e tenta salvar o projeto e as configurações antes de prosseguir. Cancelar ou falhar no salvamento impede a instalação.</li><li>Acompanhe download, verificação da assinatura e instalação. O pacote corresponde ao sistema, à arquitetura e ao tipo de instalação.</li><li>O aplicativo reinicia ao concluir. Se o reinício automático falhar, use <strong>Reiniciar aplicativo</strong>. O sistema pode pedir permissão ou senha de administrador para instalar, especialmente em pacotes DEB.</li></ol>
<p>Uma consulta bem-sucedida sem versão mais nova informa que você já usa a versão mais recente disponível. Falta de conexão ou erro no servidor aparece como falha de verificação, não como confirmação de versão atual. O recurso existe no desktop para Windows NSIS/MSI, Linux AppImage/DEB e macOS Apple Silicon/Intel; não aparece no navegador. A assinatura do atualizador é verificada antes da instalação e é diferente da assinatura/notarização do sistema operacional.</p>
<p><a href="#instalacao">Uso online, offline e código-fonte</a></p>
<h2 id="interface-arvore">Árvore do projeto</h2>
<p>Clique no modelo da árvore para conferir a origem do arquivo. Clique na operação para editar, use as setas para reordenar ou × para remover. O cartão mostra a ferramenta e o tempo estimado após o cálculo.</p>
<p>As caixas selecionam os percursos para visualização, simulação e exportação. Clicar no nome de uma operação permite editá-la sem mudar a seleção. Clique com o botão direito ou use <strong>Shift+F10</strong>. Para uma operação, use <strong>Atualizar percurso</strong>. Conforme a origem do modelo, o menu pode oferecer <strong>Atualizar modelo</strong>, <strong>Editar relevo</strong> ou <strong>Editar vetorização</strong>.</p>
<h2 id="interface-painel">Abas de uma operação</h2>
<table><thead><tr><th>Aba</th><th>Conteúdo</th></tr></thead><tbody>
<tr><td>Passadas</td><td>Estratégia, escolha da biblioteca, preset, tolerância, espaçamentos e ajustes próprios da operação.</td></tr>
<tr><td>Ferramenta</td><td>Geometria e dimensões da fresa, avanços, rotação do spindle e dados de corte.</td></tr>
<tr><td>Geometria</td><td>Área XY, faces, cavidades ou, no contorno externo, silhueta e guias.</td></tr>
<tr><td>Alturas</td><td>Limites superior e inferior de corte, altura de segurança para deslocamentos e reservas nas extremidades quando disponíveis.</td></tr>
</tbody></table>
<p>O rodapé do painel reúne nome, número T, cálculo e gravação da operação. Em uma operação salva, aparece somente o nome da estratégia em vez do seletor completo. <strong>Gerenciar biblioteca</strong> e <strong>Biblioteca de presets</strong> oferecem <strong>Voltar para a operação</strong> quando foram abertos a partir dela.</p>
<h2 id="interface-vista">Vista 3D e ajuda</h2>
<p>Arraste com o <strong>botão esquerdo</strong> para girar a câmera e com o <strong>direito</strong> para deslocar a vista; a roda controla o zoom. <strong>3D</strong>, <strong>Topo</strong>, <strong>Lateral</strong>, <strong>Ajustar</strong> e o cubo de orientação facilitam o enquadramento. Esses controles não alteram a peça, o zero ou o programa. As dimensões exibidas são X × Y × Z, na unidade do projeto.</p>
<p>No tablet, gire a vista 3D com um dedo, desloque com dois e aproxime ou afaste em pinça. Ao encostar o segundo dedo, o arraste ou a pincelada em curso é cancelado. Levante os dois antes de selecionar.</p><p>Em Configurações do aplicativo, escolha Modo de interface. Automático usa o modo tablet com toque principal ou em janelas com menos de 950 px de largura ou 560 px de altura. Modo clássico e Modo tablet mantêm a escolha neste dispositivo. Os gestos funcionam nos dois modos. No tablet, as abas ficam no topo, Projeto se recolhe à esquerda e o chat de IA fica oculto. Por padrão, Desbaste 2D e Paralelo 3D ficam à esquerda de + Operações. Toque no lápis ou em Configurações do aplicativo → Editar atalhos de operações. Arraste o ícone para a barra ou para Atalhos. Para remover, arraste de volta para + Operações. Também é possível tocar nos itens. Toque em Concluir. A escolha fica neste dispositivo e só aparecem as operações compatíveis. Deslize a faixa quando houver muitos atalhos. No tablet, abra … → Máquinas ou a aba Máquina junto de Fresas e Presets. No modo clássico, a aba continua em Configuração.</p><p><strong>Web no tablet</strong> · Projeto abre a árvore e os arquivos. Use + Operação, toque em uma região e conclua a seleção na vista. A seta recolhe o painel sem perder a edição ou pausar a simulação. Toque na aba lateral para voltar, em ••• para ver ações e mantenha um controle pressionado para ler a dica.</p><p>No Chrome para Android ou no Safari do iPad, abra o site por HTTPS e adicione-o à tela de início pelo menu do navegador ou por Compartilhar. Abra o aplicativo com internet. Se solicitado, salve o projeto e reabra o aplicativo. Confira se aparece “Disponível offline” em •••. Se faltar algum arquivo, reconecte e abra novamente. Quando o download terminar, o número da versão no topo ficará verde. Salve e feche os projetos, aguarde o fim dos cálculos e feche as outras janelas do Oficina CAM. Toque em <strong>Atualizar agora</strong> ao lado da versão, mesmo sem internet. Se o tablet apagar os dados do site, abra o aplicativo novamente com internet. O iPad pode separar os dados do Safari e do ícone. Salve os arquivos .ofcam e exporte o backup das configurações com as bibliotecas antes de mudar. Abra os projetos e importe o backup no novo ambiente.</p>
<p>Deixe o cursor parado cerca de 1,5 segundo sobre um campo ou ícone para abrir sua explicação. O foco pelo teclado também pode mostrar a ajuda. <strong>Esc</strong> fecha o popup. As abas aceitam setas, Home e End. A legenda identifica vermelho para hélice/rampa, verde para corte e amarelo para deslocamentos. Veja <a href="#simulacao">Simulação e navegação</a> para SpaceMouse e controles de inspeção.</p>`
  },
  {
    id: 'projetos', title: 'Projetos, salvamento e recuperação', group: 'Projeto e montagem',
    summary: 'O que o OFCAM guarda, como levar o trabalho para outro PC e como funciona a proteção automática.',
    html: `
<p>O arquivo <code>.ofcam</code> reúne os dados editáveis do trabalho e a geometria incorporada. Para continuar em outro computador, basta levar esse arquivo; o arquivo de origem só volta a ser necessário se você quiser verificar uma atualização externa do modelo.</p>
<p>Se o sistema associou <code>.ofcam</code> ao Oficina CAM instalado, abra o arquivo com um clique duplo. Caso contrário, use Abrir projeto no aplicativo. Abra apenas projetos de origem confiável e confira o pós selecionado antes de exportar.</p>
<h2 id="projetos-abas">Vários projetos em abas</h2>
<p>Clique em <strong>+ · Novo projeto</strong> junto das abas ou em <strong>Abrir projeto</strong> na barra. O trabalho da aba atual continua aberto. Clique no título da aba para retornar ao modelo, montagem, operações, rascunho, percursos, destino do arquivo e estado do salvamento automático. Trocar de aba preserva os percursos válidos. As bibliotecas de ferramentas, presets e máquinas são compartilhadas.</p>
<p>O <strong>×</strong> da aba fecha somente aquele projeto. Havendo alterações não salvas, escolha <strong>Salvar</strong>, <strong>Descartar</strong> ou <strong>Cancelar</strong>. Cancelar ou falhar no salvamento mantém a aba aberta. Durante um cálculo ou uma operação de arquivo, conclua ou cancele a tarefa antes de trocar de projeto.</p>
<p>Cada projeto tem sua própria cópia de recuperação. Em <strong>Configurações do aplicativo → Projeto e recuperação</strong>, use o seletor de cópias locais para escolher o trabalho a recuperar. Recuperar outra cópia preserva o projeto em andamento em sua aba. Trocar de aba conserva os resultados em memória; reabrir um OFCAM salvo continua exigindo o recálculo explicado abaixo.</p>
<h2 id="projetos-montagens">Configurações independentes no mesmo arquivo</h2>
<p>Na árvore, use <strong>Configurações → Nova configuração</strong>. Cada uma guarda os próprios modelos, bloco, origem, fixadores e operações. Ative a configuração antes de editar. Salvar ou salvar automaticamente inclui todas as configurações no mesmo <code>.ofcam</code>, até 32 por projeto. Uma nova aba cria outro projeto.</p>
<p>Duplique com ou sem operações. Em <strong>Duplicar com CAD compartilhado</strong>, uma alteração no CAD atualiza os modelos vinculados. A posição, o bloco e os parâmetros seguem independentes. Revise as seleções e recalcule os percursos afetados. Use <strong>Tornar independente</strong> para interromper o compartilhamento.</p>
<p>Uma cópia comum mantém o modelo incorporado e começa com a atualização automática do SolidCraft pausada. Use o CAD compartilhado para que uma mudança no desenho afete várias configurações. Confira a origem e o estoque inicial de cada cópia antes de usiná-la.</p>
<p>Ao importar de outro projeto, selecione juntas as configurações que devem manter o vínculo CAD entre si. A atualização automática do SolidCraft começa pausada nas cópias importadas.</p>
<p>Na seção de origem, escolha <strong>Origem de trabalho</strong> e <strong>Estoque inicial</strong>. Para reaproveitar o estoque, mantenha o mesmo modelo, posição, bloco, fixadores e porta-ferramenta. Calcule e execute todas as operações da configuração de origem antes da seguinte. Virar a peça, mudar a fixação ou usinar com eixo rotativo impede essa transferência. A simulação parte do estoque anterior. Para limitar o Desbaste 3D às sobras, ative também o uso de estoque das operações anteriores.</p>
<h2 id="projetos-inicio">As opções da janela inicial</h2>
<table><thead><tr><th>Opção</th><th>Resultado</th></tr></thead><tbody>
<tr><td>Começar sem salvar</td><td>Abre o modelo de exemplo e mantém a proteção automática desativada até a primeira gravação. Esc tem o mesmo efeito quando não há uma importação de configurações em análise.</td></tr>
<tr><td>Importar modelo</td><td>Escolha um arquivo 3D, desenho ou imagem do computador. Para vincular um corpo do SolidCraft, feche a janela inicial e use Importar modelo na barra da versão desktop.</td></tr>
<tr><td>Abrir projeto existente</td><td>Escolhe um OFCAM já criado. Cancelar a escolha ou encontrar um arquivo inválido mantém a janela inicial aberta, com a mensagem correspondente.</td></tr>
<tr><td>Criar e salvar um projeto</td><td>Recebe um nome e já solicita o destino do arquivo. Se o salvamento for cancelado, conserva o nome digitado.</td></tr>
<tr><td>Recuperar cópia local</td><td>Restaura a cópia disponível neste navegador. A opção fica indisponível quando não existe recuperação acessível.</td></tr>
<tr><td>Importar configurações</td><td>Abre o JSON exportado de outro computador, mostra a prévia de fresas, máquinas e presets e só substitui as configurações após Aplicar importação. A janela inicial permanece aberta.</td></tr>
</tbody></table>
<h2 id="projetos-conteudo">O que acompanha o projeto</h2>
<table><thead><tr><th>Guardado no OFCAM</th><th>Separado ou recalculado</th></tr></thead><tbody>
<tr><td>Geometria, origem do modelo e orientação</td><td>Inclui a geometria usada. Conforme a origem, o projeto também pode guardar o STEP, os vetores ou a imagem editável. As permissões de arquivo ficam no computador.</td></tr>
<tr><td>Margens do bloco, origem e sentidos dos eixos</td><td>Não ajusta nem mede fisicamente o zero na CNC.</td></tr>
<tr><td>Fixadores, perfil da máquina e pós-processador</td><td>Confira a montagem em cada aba. Trocar de máquina pode exigir nova verificação de folga do porta-ferramentas.</td></tr>
<tr><td>Operações, ordem, seleção, parâmetros e dados das fresas usadas</td><td>A biblioteca inteira de ferramentas não é transferida.</td></tr>
<tr><td>Faces, cavidades, guias manuais e rascunho atual</td><td>Revise seleções após mudanças de geometria. Reabra a imagem editável no projeto antes de substituir a fonte.</td></tr>
<tr><td>Preferências de visualização suportadas, incluindo material simulado</td><td>Percursos calculados e remoção simulada não são armazenados.</td></tr>
</tbody></table>
<p>Por isso, <strong>reabrir um projeto deixa as operações pendentes</strong>. Use <strong>Recalcular operações</strong> antes de simular ou exportar. O recálculo não começa sozinho. Os parâmetros continuam preenchidos; não é necessário refazer a programação. <strong>Abrir um projeto já ativa o salvamento automático</strong>, sem exigir um primeiro clique em Salvar projeto. A mensagem abaixo da árvore informa se as alterações irão para o arquivo ou apenas para a cópia local.</p>
<h2 id="projetos-gravar">Salvar, Salvar como e cópia local</h2>
<ol>
<li>Defina o <strong>Nome do projeto</strong> na janela de criação ou em <strong>Configurações do aplicativo → Projeto e recuperação</strong>. Esse título fica dentro do OFCAM e aparece na árvore; o arquivo pode ter outro nome.</li>
<li>Clique em <strong>Salvar projeto</strong> na barra superior. Na primeira gravação, o seletor de destino sugere o título como nome do <code>.ofcam</code>. Escolher outro nome de arquivo não altera o título do projeto.</li>
<li>Nos próximos cliques, o aplicativo salva no mesmo arquivo autorizado. Sem acesso persistente a arquivos, a primeira gravação pede <strong>Nome do projeto</strong> e baixa um arquivo com esse nome. Os próximos cliques não repetem a pergunta.</li>
<li>Confira a mensagem de resultado abaixo da árvore. Ela distingue arquivo atualizado de recuperação salva somente no navegador.</li>
<li>Na engrenagem, use <strong>Salvar projeto como…</strong> para escolher outro destino. O seletor preserva o título. No modo de download, a pergunta <strong>Nome do projeto</strong> permite alterá-lo antes de baixar a cópia.</li>
</ol>
<p>Abrir ou recuperar um projeto preserva o título guardado dentro dele, mesmo que o arquivo tenha sido renomeado no computador. Caracteres incompatíveis com nomes de arquivo são adaptados apenas no nome sugerido do arquivo.</p>
<p>Depois de abrir um projeto ou concluir a primeira gravação, as alterações são agrupadas para evitar salvar o STL inteiro a cada tecla: normalmente há um intervalo de quatro segundos depois da última alteração, com tentativa de gravação em até trinta segundos enquanto você continua editando. Isso é um agendamento, não uma garantia de conclusão em tempo fixo. Cálculos, permissões e o armazenamento do navegador podem afetar o resultado.</p>
<p>Quando existe permissão de escrita persistente, o aplicativo tenta atualizar o arquivo vinculado e guardar uma cópia local. A autorização só é solicitada quando necessária; se não for concedida, a mensagem orienta como usar <strong>Salvar projeto</strong> para autorizar. Sem acesso persistente, a proteção mantém a cópia de recuperação; <strong>um arquivo já baixado não é substituído automaticamente</strong>. Clique em Salvar projeto para baixar uma versão atual antes de transferir o trabalho.</p>
<h2 id="projetos-recuperar">Recuperar e trocar de computador</h2>
<p>A recuperação fica no mesmo navegador, perfil e endereço do aplicativo. Pode ser acessada na janela inicial ou em <strong>Configurações do aplicativo → Recuperar cópia local</strong>. Ela não é um histórico de versões nem uma cópia na sua conta GitHub. Apagar os dados do site, usar navegação privada ou mudar de navegador pode torná-la indisponível.</p>
<p>Para levar um trabalho completo, salve o OFCAM e abra-o no outro computador. Uma fresa que não existe na nova biblioteca continua preenchida na operação com seus dados do projeto. Para transferir também os cadastros reutilizáveis, use o backup conjunto descrito abaixo.</p>
<h2 id="projetos-configuracoes">Transferir configurações do aplicativo</h2>
<ol>
<li>Abra a <strong>engrenagem à direita do GitHub</strong> e clique em <strong>Exportar configurações</strong>.</li>
<li>O JSON inclui as bibliotecas de ferramentas, máquinas e presets, o idioma e a preferência da janela inicial. Se houver uma biblioteca de <a href="#pos-processadores">pós-processadores personalizados</a> salva, ela também será incluída.</li>
<li>No destino, escolha <strong>Importar configurações</strong> na janela inicial ou na engrenagem. Abra o JSON e confira as quantidades de ferramentas, máquinas e presets. A prévia não mostra o número de pós.</li>
<li>Antes de clicar em <strong>Aplicar importação</strong>, faça um backup no destino. A importação substitui cada biblioteca incluída no arquivo. Backups antigos sem a seção <code>posts</code> preservam os pós locais.</li>
</ol>
<p>Na janela inicial, importar configurações não cria, abre nem recupera um projeto. O nome digitado é preservado. Durante a leitura ou aplicação, as outras ações aguardam. Na prévia, <strong>Cancelar</strong> ou <strong>Esc</strong> abandona somente a importação e mantém a janela inicial aberta. Depois de aplicar, idioma e preferência da janela inicial são atualizados; escolha então como começar o trabalho.</p>
<p>O projeto aberto conserva suas operações, parâmetros de ferramenta e máquina aplicada. O backup de configurações não inclui seu STL, projetos, cópia de recuperação ou permissões de acesso a arquivos. Leve também o <code>.ofcam</code> quando precisar transferir a usinagem. Presets sem uma ferramenta correspondente são indicados na prévia e conservados para quando a ferramenta estiver disponível.</p>
<p>Esse mesmo painel permite trocar o idioma, ativar <strong>Mostrar janela inicial ao abrir</strong>, usar <strong>Atualizar modelo atual</strong> e <strong>Recuperar cópia local</strong>. A atualização do modelo segue as mesmas regras do painel do modelo: preserva percursos se a geometria não mudou e exige recálculo quando mudou.</p>
<p>O limite de 64 MB vale para o arquivo <code>.ofcam</code> inteiro, incluindo todas as configurações e geometrias incorporadas. Se a gravação falhar, mantenha a sessão aberta, corrija o problema informado e tente Salvar como. Adicionar uma operação à árvore não garante que o projeto já esteja salvo em disco.</p>`
  },
  {
 id:"modelo",title:"Importar e orientar modelos",group:"Projeto e montagem",
 summary:"Escolha o formato, confira as dimensões e oriente a peça antes de definir a origem de trabalho.",
 html:`<p>Use <strong>Importar modelo</strong> para uma peça 3D, desenho ou imagem. O navegador abre o seletor de arquivos. Em um projeto vazio no desktop, escolha <strong>Do computador</strong> para um arquivo ou <a href="#solidcraft-desktop">Do SolidCraft</a> para vincular um corpo CAD.</p>

<h2 id="modelo-importar">Arquivos 3D e escala</h2>
<p>Para STL binário ou ASCII, confira a unidade de origem e a escala antes de continuar. Para OBJ, escolha a unidade de origem e compare uma medida conhecida. Importe uma peça por arquivo STEP (.step, .stp, .ste) ou IGES (.igs, .iges). A conversão em malha é local. Confira X × Y × Z, oriente a peça e defina as margens do bloco e o G54.</p>
<p>Na importação local, o STL admite até 128 MiB e 500 mil triângulos. Se o arquivo for grande demais, exporte em STL binário. Se houver triângulos demais, aumente a tolerância de exportação ou use STEP. STEP, IGES e OBJ admitem até 25 MiB e 250 mil triângulos. STL aceita de 0,001 a 3.000 mm por eixo na escala original, incluindo uma chapa de 2.440 × 1.220 × 18 mm. STEP, IGES e OBJ aceitam até 2.000 mm por eixo. A malha é reposicionada com mínimos X e Y em zero e topo em Z0. Ajuste o zero G54 separadamente.</p><p>O limite de 64 MiB do projeto inclui todas as peças e configurações. Versões anteriores não abrem o projeto se algum STL de origem ultrapassar 25 MiB ou tiver mais de 250 mil triângulos.</p>

<h2 id="modelo-cad">Seleção de geometria STEP</h2>
<p>Quando disponível, o projeto .ofcam guarda o STEP original alinhado à malha. Em <strong>Geometria</strong>, clique em uma face visível e confira os contornos destacados antes de calcular. No STL a seleção usa a malha.</p>
<table><thead><tr><th>Operação</th><th>Como usa o STEP</th></tr></thead><tbody>
<tr><td><a href="#contorno-externo">Contorno 2D</a></td><td>Mostra os perfis CAD fechados da face paralelos ao XY. Clique no contorno que quer cortar, inclusive o de um furo. O offset é aplicado antes da compensação da fresa. Círculos compatíveis geram arcos G2/G3.</td></tr>
<tr><td><a href="#desbaste-2d">Desbaste 2D</a></td><td>Ao clicar num fundo plano paralelo ao XY, usa seu Z, a borda original e os contornos das ilhas. A faixa de alturas e o sobremetal limitam a descida.</td></tr>
<tr><td><a href="#adaptativo-2d">Estratégia adaptativa do Desbaste 2D</a></td><td>Selecione o fundo do bolsão com as ilhas ou uma projeção compatível. Confira o limite antes de definir a carga radial.</td></tr>
<tr><td><a href="#paralelo-3d">Paralelo 3D</a></td><td>Usa limites CAD das faces selecionadas e verifica o contato da fresa nas superfícies compatíveis, com proteção da malha. Superfícies livres e outros casos sem contato analítico continuam usando a malha.</td></tr>
<tr><td><a href="#furacao">Furação</a></td><td>Reconhece paredes cilíndricas alinhadas com Z para sugerir centro, diâmetro e entrada. Quando identifica fundo ou saída, permite revisar a profundidade antes de confirmar o Z da ponta.</td></tr>
</tbody></table>

<p>Para fresar furos, fazer alojamentos ou rosquear, confira os centros marcados e defina as medidas na operação. O círculo localiza o eixo da ferramenta. Seu diâmetro por si só não determina a profundidade do pré-furo, o passo da rosca nem o tamanho da cabeça do parafuso. No <a href="#contorno-externo-chanfro">Chanfro 2D</a>, selecione a aresta horizontal a chanfrar.</p>
<h2 id="modelo-vetores">DXF, SVG e imagens</h2>
<ul>
<li><strong>DXF</strong> aceita geometria ASCII no espaço do modelo em um só plano Z. Confira a unidade declarada ou escolha uma se estiver ausente. Use LINE, ARC, CIRCLE, POLYLINE, LWPOLYLINE, ELLIPSE ou SPLINE em 2D. Blocos (INSERT) são expandidos. Elipses e splines viram segmentos de reta, com desvio de até 0,002 mm. Confira os itens ignorados e converta textos e curvas incompatíveis no programa de desenho.</li>
<li><strong>SVG</strong> lê linhas, polilinhas, polígonos, círculos, elipses e caminhos com curvas e arcos. Converta textos em caminhos. Imagens incorporadas são ignoradas. Use um desenho sem scripts nem recursos externos. Em caso de escala incerta, informe <strong>Maior dimensão do desenho · mm</strong> e confirme o tamanho. Confira a extensão do desenho, inclusive a geometria fora da página. Um círculo SVG nativo mantém o centro e o raio mesmo após rotação ou espelhamento. Se uma escala desigual ou um cisalhamento o transformar em elipse, a importação aproxima a curva por segmentos. Nesse caso, informe o centro em <a href="#furacao">Furação</a> pelas coordenadas XY.</li>
<li>Para <strong>PNG, JPG ou JPEG</strong>, escolha o resultado em <a href="#preparacao-imagens">Importação e preparação de imagens</a>. As abas compartilham recorte e tamanho físico.</li>
</ul>
<p>DXF e SVG aceitam até 8 MB. Informe a espessura do bloco, confira as dimensões do desenho e ajuste as margens. Use o fundo do bloco em <strong>Alturas</strong> para incluir a margem inferior no corte passante. Para traços abertos use <a href="#gravacao-linha">Gravação em Linha</a>. Para letras preenchidas use <a href="#entalhe-v">Entalhe em V</a>. O projeto guarda os vetores.</p>
<p>Após importar, clique no nome do modelo na árvore para abrir <strong>Configurar modelo</strong>. Para uma peça 3D, <strong>Orientar peça</strong> e <strong>Exportar STL</strong> ficam nesse mesmo painel. Em um desenho vetorial, há acesso ao bloco. Com <a href="#bloco-multimodelo">bloco fixo</a>, Importar modelo adiciona peças ao bloco atual. Para outro trabalho, primeiro crie uma aba de projeto com +.</p>
<h2 id="modelo-orientacao">Controles de orientação</h2>
<table><thead><tr><th>Campo ou comando</th><th>Unidade / início</th><th>Uso</th></tr></thead><tbody>
<tr><td>Rotação X, Y e Z</td><td>Graus; 0° no STL importado</td><td>Define ângulos absolutos em relação à malha original. A ordem aplicada é X → Y → Z.</td></tr>
<tr><td>−90° / +90°</td><td>Incremento por eixo</td><td>Faz um giro de quarto de volta e aplica a montagem.</td></tr>
<tr><td>Aplicar orientação</td><td>Após digitar ângulos</td><td>Transforma a malha usada no cálculo e ajusta o bloco, conservando as margens.</td></tr>
<tr><td>Restaurar orientação original</td><td>Retorna a 0°, 0°, 0°</td><td>Volta à orientação de entrada sem acumular giros sucessivos.</td></tr>
</tbody></table>
<p>Em três eixos, gire o modelo em 180° em torno de X para colocar a face oposta para cima. Confira Z+, dimensões e zero. Monte a peça nessa posição. Girar o modelo por si só não programa um movimento em A. Para usar vários ângulos na mesma fixação, consulte <a href="#indexado">Usinagem indexada</a>.</p>
<p>Digitar um ângulo deixa uma orientação pendente e impede calcular até aplicá-la. Alterar a montagem marca os percursos existentes para recálculo. As seleções que podem ser reconhecidas são mantidas, mas inclinações podem invalidar cavidades e guias definidas no plano XY. A câmera continua independente: arrastar a imagem só muda a maneira de enxergar a mesma montagem.</p>
<h2 id="modelo-atualizar">Atualizar o arquivo vinculado</h2>
<p>Para uma malha ou arquivo CAD local, clique no modelo na árvore e escolha <strong>Atualizar modelo</strong>. Você também pode clicar com o botão direito no modelo. O app tenta reler o arquivo vinculado. Se a geometria for igual, mantém os percursos. Se mudou, confira as seleções reconhecidas e recalcule as operações pendentes.</p>
<p>Quando não há vínculo disponível, o arquivo não existe mais ou o navegador não consegue reabri-lo, será necessário localizar um arquivo do mesmo formato. Uma permissão negada pode exigir autorizar o arquivo novamente. Esse acesso depende do navegador e não é transportado livremente para outro PC pelo OFCAM. Cancelar a escolha ou falhar na leitura preserva o trabalho atual.</p>
<p>A conexão CAD do desktop tem um capítulo próprio: <a href="#solidcraft-desktop">Integração com o SolidCraft</a>, com seleção do corpo, sincronização, reconexão e limites.</p>
<h2 id="modelo-exportar">Exportar o STL incorporado</h2>
<p><strong>Exportar STL</strong>, no painel do modelo, baixa a malha incorporada em STL binário. Exporta a geometria de entrada reposicionada pelo importador, <strong>antes da rotação CAM</strong>. Não inclui margens do bloco, zero G54, percursos, guias de usinagem ou a forma removida pela simulação. Use-o para recuperar a geometria contida no projeto; o OFCAM continua sendo o formato para preservar a programação.</p>
<p>Se o projeto incluir o STEP de origem, <strong>Exportar STEP original</strong> salva o arquivo original, inclusive com as coordenadas originais. Use essa opção para recuperar o CAD. Para obter a malha incorporada, use <strong>Exportar STL</strong>.</p>
`
},
  {
 id:'solidcraft-desktop',title:'Integração com o SolidCraft',group:'Integração',
 summary:'Importe um corpo do CAD, mantenha o vínculo por projeto e revise a usinagem após mudanças na peça.',
 html:`<h2 id="modelo-solidcraft">Como a conexão funciona</h2>
<p>Use <strong>Importar modelo → Do SolidCraft</strong> no computador com os dois aplicativos desktop. A conexão lê um corpo do documento ativo sem alterar o desenho. A versão web não oferece esse integrador e abre o seletor de arquivos locais.</p>
<figure><svg viewBox="0 0 760 150" role="img" aria-labelledby="modelo-solidcraft-fluxo-title"><title id="modelo-solidcraft-fluxo-title">Do corpo CAD ao projeto CAM</title><desc>O corpo do documento ativo no SolidCraft atualiza a malha e o STEP disponível na aba CAM ativa; mudanças exigem revisar e recalcular as operações.</desc><g fill="#e9f2fa" stroke="#66869e" stroke-width="2"><rect x="10" y="20" width="218" height="90" rx="10"/><rect x="270" y="20" width="218" height="90" rx="10"/><rect x="530" y="20" width="218" height="90" rx="10"/></g><path d="M234 65h28m-8-7 8 7-8 7M494 65h28m-8-7 8 7-8 7" fill="none" stroke="#367bb0" stroke-width="3"/><g fill="#183347" text-anchor="middle" font-family="sans-serif" font-size="17"><text x="119" y="54">SolidCraft</text><text x="119" y="82">Documento ativo + corpo</text><text x="379" y="54">Malha + STEP, se disponível</text><text x="379" y="82">Aba CAM ativa</text><text x="639" y="54">Operações</text><text x="639" y="82">Revisar e recalcular</text></g></svg><figcaption>O vínculo atualiza a geometria; a programação continua no projeto CAM.</figcaption></figure>
<h2 id="modelo-solidcraft-conectar">Escolher o corpo e controlar o vínculo</h2>
<ol>
<li>Abra a peça no SolidCraft e mantenha sua aba ativa. Se a conexão estiver indisponível, habilite <strong>Preferences → Assistant → Agents through MCP → Let AI agents connect</strong>, conforme o <a href="https://github.com/tangency-labs/solidcraft/blob/main/docs/control-protocol.md" target="_blank" rel="noopener">protocolo oficial do SolidCraft</a>.</li>
<li>Se já houver um modelo carregado, clique primeiro em <strong>+ · Novo projeto</strong>. No projeto vazio do desktop, abra <strong>Importar modelo → Do SolidCraft</strong>, clique em <strong>Buscar documentos</strong> e escolha um corpo. Para outro documento, ative a aba correspondente no SolidCraft.</li>
<li>Clique em <strong>Importar e vincular</strong>. Confira as dimensões, orientação, bloco e zero G54. Para gerenciar o vínculo depois, clique no modelo na árvore para abrir <strong>Configurar modelo</strong>.</li>
<li>Edite a peça no SolidCraft. Quando uma alteração concluída mudar a malha, o CAM substitui o modelo e mantém os parâmetros das operações. Os percursos ficam pendentes; revise as regiões sinalizadas e use <strong>Recalcular operações</strong> antes de simular ou exportar.</li>
<li>Use <strong>Desvincular</strong> para parar a sincronização e continuar com a malha atual.</li>
</ol>
<p>Não há botão SolidCraft separado no cabeçalho. Todos os controles do modelo vinculado ficam no seu painel:</p>
<table><thead><tr><th>Controle</th><th>Resultado</th></tr></thead><tbody>
<tr><td>Buscar documentos / Corpo / Importar e vincular</td><td>Escolhe o corpo no documento ativo do SolidCraft e incorpora a sua malha ao projeto CAM.</td></tr>
<tr><td>Atualizar automaticamente</td><td>Começa habilitado. Permite receber mudanças concluídas sem solicitar cada leitura.</td></tr>
<tr><td>Atualizar agora</td><td>Consulta o vínculo manualmente, inclusive quando a atualização automática está desativada.</td></tr>
<tr><td>Desvincular</td><td>Interrompe a conexão e conserva a malha atual e a programação.</td></tr>
<tr><td>Exportar STL / Orientar peça</td><td>Exporta a malha incorporada ou abre sua orientação CAM, como no modelo importado de arquivo.</td></tr>
</tbody></table>
<h2 id="modelo-solidcraft-sincronizar">Sincronização, abas e recálculo</h2>
<p>Somente a aba de projeto ativa no CAM sincroniza. Ative o documento vinculado no SolidCraft e conclua cálculos, simulações ou edições pendentes. Se a malha permanecer igual, os percursos continuam válidos. Se o corpo foi excluído ou recriado, verifique o vínculo mesmo que o nome coincida.</p>
<p>Para <a href="#bloco-multimodelo">várias peças no mesmo bloco</a>, abra <strong>Adicionar modelos → Do SolidCraft</strong> no desktop. Escolha um ou mais corpos do documento ativo e clique em <strong>Adicionar e vincular</strong>. Atualizar ou desvincular uma origem afeta todas as cópias daquele corpo.</p>
<p>Quando a geometria muda, os parâmetros de usinagem são mantidos. O aplicativo tenta preservar as seleções de faces e cavidades reconhecíveis e marca as demais para revisão. Confira também a orientação, o bloco, a origem e os limites antes de recalcular; o vínculo não recalcula nem executa a usinagem automaticamente.</p>
<h2 id="modelo-solidcraft-reconectar">Reabrir, transportar e limites da conexão</h2>
<p>O <code>.ofcam</code> conserva a malha incorporada: você pode fechar o SolidCraft e continuar trabalhando no CAM. Quando o documento CAD está salvo, o vínculo guarda também um identificador opaco desse arquivo. Com a atualização automática habilitada, reabrir o SolidCraft ou restaurar o projeto CAM reconecta o mesmo arquivo e corpo quando a correspondência é única, mesmo que o identificador da sessão tenha mudado. Com a atualização automática desativada, use Atualizar agora para reconectar esse vínculo manualmente. Nomes iguais não bastam. Documentos ainda não salvos, arquivos movidos, vínculos antigos sem esse identificador ou correspondências ambíguas exigem selecionar e vincular o corpo novamente. Credenciais e caminhos locais completos não são gravados no projeto.</p>
<p>Quando o SolidCraft consegue exportar o corpo escolhido como <strong>STEP</strong>, o projeto preserva esse arquivo e a malha correspondente. Veja <a href="#modelo-cad">como cada operação usa o STEP original</a> para escolher contornos, calcular desbaste e acabamento ou localizar furos. Se a transferência STEP falhar ou o corpo for uma malha, o vínculo usa STL. A geometria incorporada permite reabrir o projeto com o SolidCraft fechado.</p>
<p>Como na importação de STL, a malha é reposicionada para mínimo X/Y igual a zero e topo em Z0, antes da orientação CAM. Uma translação global do corpo no CAD não desloca o zero da máquina. Alterações nos limites da peça podem mudar esse reposicionamento; confira bloco, alturas e seleções após atualizar.</p>
<h2 id="solidcraft-desktop-problemas">Resolver problemas de sincronização</h2>
<table><thead><tr><th>Situação</th><th>O que verificar</th></tr></thead><tbody>
<tr><td>A opção SolidCraft não aparece</td><td>Abra a versão desktop do Oficina CAM. No navegador, importe o STEP ou a malha exportada pelo CAD.</td></tr>
<tr><td>Nenhum corpo disponível</td><td>Abra o SolidCraft, ative o documento desejado, confirme a permissão de conexão nas preferências e use Buscar documentos. Escolha o corpo antes de Importar e vincular.</td></tr>
<tr><td>Atualização aguardando</td><td>Conclua ou descarte a edição, termine o cálculo ou feche a simulação. Ative a aba CAM vinculada e o documento correto no CAD. Use Atualizar agora para conferir uma mudança pontual.</td></tr>
<tr><td>O SolidCraft foi fechado e reaberto</td><td>Abra e ative o arquivo CAD original salvo. Aguarde a reconexão automática ou use Atualizar agora. Se não houver uma correspondência única, selecione o corpo original e vincule novamente.</td></tr>
<tr><td>Seleções para revisar</td><td>Abra a geometria de cada operação indicada, confira faces, cavidades e guias, confirme ou selecione novamente a região e recalcule os percursos.</td></tr>
<tr><td>Continuar sem acompanhar alterações no CAD</td><td>Escolha <strong>Desvincular</strong>. A malha incorporada continua disponível para exportar em STL. Para reconectar, clique no modelo na árvore e use os controles do SolidCraft em <strong>Configurar modelo</strong>.</td></tr>
</tbody></table>
<p>A conexão SolidCraft importa geometria. O <a href="#mcp-desktop">servidor MCP do Oficina CAM</a> é outro recurso, para disponibilizar comandos CAM a assistentes de IA; não é necessário ativá-lo para importar um corpo.</p>`
},
{
    id: 'bloco-origem', title: 'Bloco e ponto zero G54', group: 'Projeto e montagem',
    summary: 'Margens independentes, pontos no topo e na base e o sentido dos eixos exportados.',
    html: `
<p>O bloco representa o material inicial. A origem G54 define as coordenadas compartilhadas pelas operações. Recalcule os percursos após alterar a montagem. O exemplo abaixo usa três eixos. Para um bloco montado no eixo rotativo, siga as instruções de <a href="#zeramento-a">zeramento da peça</a>.</p>
{{diagram:bloco-origem}}
<h2 id="bloco-origem-margens">Dimensões e margens</h2>
<table><thead><tr><th>Campo</th><th>Padrão</th><th>O que acrescenta</th></tr></thead><tbody>
<tr><td>Margem X · mm</td><td>0</td><td>Material em cada lado de X; 2 mm aumentam a dimensão total em 4 mm.</td></tr>
<tr><td>Margem Y · mm</td><td>0</td><td>Material em cada lado de Y, independentemente de X.</td></tr>
<tr><td>Margem superior · mm</td><td>0</td><td>Material acima do ponto mais alto do STL.</td></tr>
<tr><td>Margem inferior · mm</td><td>0</td><td>Material abaixo da base do STL; não desloca a peça.</td></tr>
</tbody></table>
<p>Para um STL de 60 × 40 × 12 mm, margens X = 2, Y = 3, superior = 1 e inferior = 2 produzem um bloco de <strong>64 × 46 × 15 mm</strong>. No sistema reposicionado do modelo, esse bloco vai de X−2 a X62, de Y−3 a Y43 e de Z−14 a Z+1. As dimensões permanecem visíveis na vista 3D.</p>
<p>A margem inferior acrescenta material sob o modelo. No <a href="#contorno-externo">Contorno 2D</a> em 3 eixos, use <a href="#contorno-externo-placa">Placa de sacrifício</a> para ultrapassar a base do bloco sem alterar essa margem. A <strong>margem externa do Faceamento</strong> amplia apenas a cobertura da operação.</p>
<h2 id="bloco-multimodelo">Vários modelos no mesmo bloco em três eixos</h2>
<ol>
<li>Importe um modelo 3D. Em <strong>Configuração → Bloco → Tipo de bloco</strong>, escolha <strong>Dimensões fixas</strong> e informe as medidas reais em X, Y e Z. Para experimentar na simulação, coloque duas peças de 40 × 30 × 10 mm em um bloco de 120 × 60 × 12 mm.</li>
<li>Use <strong>Adicionar modelos</strong> na árvore para trazer outra peça, <strong>Duplicar</strong> para criar uma cópia ou <strong>Padrão retangular</strong> para distribuir em linhas e colunas. Selecione uma peça e arraste as setas ou digite as distâncias até as faces do bloco. Confira a altura na vista lateral.</li>
<li><strong>Preencher bloco</strong> reposiciona a peça selecionada e acrescenta cópias nos espaços livres. <strong>Encaixe inteligente</strong> reorganiza todas as peças pelas silhuetas. Defina o espaço entre peças, a margem nas bordas e o giro permitido em Z.</li>
<li>Clique em <strong>Calcular encaixe</strong>. Verifique sobreposições, bordas, fixadores e passagem da fresa e do porta-ferramentas. O espaçamento por si só não garante a folga necessária. Se as posições estiverem corretas, escolha <strong>Aplicar ao bloco</strong>.</li>
<li>Em cada operação, confira <strong>Geometria → Peças a usinar</strong>. Marque peças individuais, <strong>Todas as cópias</strong> de uma origem ou <strong>Todas as peças</strong>. Com <strong>Escolher na vista 3D</strong>, clique nas peças para marcar ou desmarcar. O Faceamento cobre todo o bloco. Depois de mover peças, revise as faces e cavidades selecionadas e recalcule.</li>
<li>Simule o trabalho. Use <strong>Detalhe por região</strong> para inspecionar uma peça na resolução de acabamento. O volume corresponde à região e o tempo ao programa inteiro. Volte a <strong>Bloco inteiro</strong> para conferir as ligações entre as peças.</li>
</ol>
<p>Salve o projeto .ofcam para manter os modelos juntos. Para voltar ao bloco por margens, primeiro salve uma cópia, remova as operações da montagem e mantenha uma única peça. O aplicativo vai recentralizá-la.</p>
<p>Em uma montagem, confira os centros de cada peça antes de calcular furos, alojamentos ou roscas. A seleção das peças limita onde a operação pode atuar. Verifique os marcadores de cada cópia, inclusive os pontos XY manuais. Para o chanfro, confira as arestas escolhidas e a folga em relação às peças vizinhas.</p>
<p>Cada peça tem sua própria rotação X, Y e Z. As distâncias às seis faces do bloco usam os limites da peça após a rotação. Centralize em um eixo ou alinhe ao topo ou à base e confira todas as folgas. O bloco aceita até 256 peças, respeitados os limites dos modelos e do projeto.</p>
<h2 id="bloco-origem-campos">Configuração da origem</h2>
<table><thead><tr><th>Campo</th><th>Padrão / opções</th><th>Significado</th></tr></thead><tbody>
<tr><td>Referência XY</td><td>Limites do bloco</td><td>Usa a caixa do bloco, a caixa do STL ou uma posição personalizada para escolher X0 e Y0.</td></tr>
<tr><td>Grade de nove pontos</td><td>Canto X mínimo / Y mínimo</td><td>Quatro cantos, quatro meios de borda ou centro da referência XY.</td></tr>
<tr><td>Zero X / Zero Y no modelo</td><td>mm; exibidos no modo personalizado</td><td>Coordenadas do zero no STL reposicionado, cujos mínimos XY são zero.</td></tr>
<tr><td>Referência Z</td><td>Topo do modelo STL</td><td>Topo ou base do modelo, topo ou base do bloco, ou altura personalizada.</td></tr>
<tr><td>Zero Z no modelo</td><td>mm; modo personalizado</td><td>Altura do zero em relação ao topo do STL: positiva acima e negativa abaixo.</td></tr>
<tr><td>Direção de X positivo</td><td>X+ da peça</td><td>Pode apontar para X+, Y+, X− ou Y− da peça; Y acompanha a rotação e Z continua para cima.</td></tr>
<tr><td>Inverter X e Y · 180°</td><td>Comando</td><td>Gira os dois eixos no plano; não espelha a geometria.</td></tr>
</tbody></table>
<h2 id="bloco-origem-clique">Escolher diretamente na vista</h2>
<ol>
<li>Use <strong>Escolher diretamente na vista 3D</strong> no painel ou <strong>Definir zero</strong> sobre a vista.</li>
<li>Observe os nove pontos no topo e os nove na base do bloco. Gire a câmera se precisar separar pontos sobrepostos.</li>
<li>Clique no canto, meio ou centro desejado. A referência XY passa a ser o bloco e a referência Z muda automaticamente para o topo ou a base escolhida.</li>
<li>Confira as setas e o resumo G54 antes de recalcular.</li>
</ol>
<p><strong>Zero XY na geometria.</strong> Em três eixos, use Definir zero. Na montagem, ative primeiro a cópia desejada. Aponte para um vértice STEP, uma ponta, o meio de uma aresta ou o centro de um arco ou círculo. Você também pode apontar para a borda destacada de um furo no topo. Confira o marcador, o tipo, XY na unidade do projeto e as setas dos eixos. Clique para confirmar. Na tela de toque, toque duas vezes no mesmo ponto. Esc cancela. Se dois pontos competirem, aproxime ou gire a vista.</p><p>DXF e SVG oferecem segmentos e arcos exatos. Pontos POINT do DXF também podem ser usados. Vértices de malha e segmentos de aproximação ficam de fora. Em projetos DXF antigos, reimporte o desenho para identificar retas originais ou use Posição personalizada. Se não for possível associar o STEP a um único sólido da peça, use XY manual.</p><p>A escolha só altera XY da preparação ativa. Mantém Z, eixos, G54 a G59 e a entrada da ferramenta. O projeto guarda XY em milímetros. Se o ponto mudar ou não puder ser confirmado após girar, mover, substituir ou atualizar a peça, XY permanece fixo. Selecione o zero de novo ou edite XY e recalcule antes de exportar, inclusive em conjunto.</p>
<p>No exemplo do bloco anterior, escolher o canto mínimo do topo coloca o zero no modelo em X−2, Y−3, Z+1. O topo do STL passa a estar em G54 Z−1. Escolher a base do bloco coloca Z0 em −14 no modelo e o topo do STL passa a G54 Z+14. A peça não se move: o referencial muda.</p>
<p>A mesma referência precisa ser definida na máquina. O aplicativo calcula e exporta coordenadas, mas não mede nem configura automaticamente G54 no controlador. Veja <a href="#alturas">Alturas e limites</a> para separar zero, plano de corte e Z seguro.</p>`
  },
  {
    id: 'operacoes', title: 'Criar e organizar operações', group: 'Programação',
    summary: 'Rascunhos, edição, seleção, recálculo e a ordem usada na simulação e no G-code.',
    html: `
<p>Uma operação guarda uma estratégia, uma cópia dos dados da fresa, parâmetros de corte, limites e seleções próprias. A árvore reúne essas etapas na ordem de execução. Cada configuração aceita até 20 operações. Um <a href="#gcode-montagens">programa conjunto</a> pode reunir no máximo 20 operações marcadas, somando todas as configurações incluídas.</p>
<h2 id="operacoes-criar">Da programação ao cartão da árvore</h2><p>É possível abrir outra operação sem aviso se nada mudou. Alterações em parâmetros, ferramenta ou seleção e um cálculo novo protegem a edição.</p>
<ol>
<li>Clique na estratégia desejada na barra superior para abrir um rascunho.</li>
<li>Confira a ferramenta sugerida. A fresagem costuma começar com T1 e o Paralelo 3D com T2. Furação sugere uma broca por padrão. Gravação em Linha e Entalhe em V procuram fresa em V. Confira dimensões e avanços na operação.</li>
<li>Configure Passadas, Ferramenta, Geometria e Alturas. Dê um nome que identifique a etapa e confira o número T.</li>
<li>Use <strong>Calcular percurso</strong> no próprio painel. O cálculo mostra andamento e permite cancelar; um resultado incompleto não fica disponível para exportação.</li>
<li>Confira o percurso e clique em <strong>Adicionar operação</strong>. Ela aparece marcada na árvore.</li>
</ol>
<p>É possível sair de um rascunho ainda não calculado. A confirmação permite <strong>Adicionar</strong> com percurso pendente, <strong>Não adicionar</strong> ou <strong>Continuar editando</strong>. Isso evita perder parâmetros que você já preencheu, mas a operação pendente ainda precisa ser calculada.</p>
<h2 id="operacoes-editar">Editar uma operação salva</h2>
<p>Abra o cartão para editar. O tipo de operação permanece fixo. No Desbaste 2D ou 3D, você pode mudar a estratégia em Passadas. Recalcule, confira e atualize a operação. Para passar do desbaste ao acabamento, crie outra operação.</p>
<p>Alterar parâmetros invalida o resultado da edição. Calcule e use <strong>Atualizar operação</strong> para substituir a versão guardada. <strong>Descartar edição</strong> abandona as mudanças do painel e mantém a operação salva. Ao trocar de painel ou fechar, a confirmação oferece atualizar, descartar ou continuar. A fresa do projeto continua preenchida mesmo que não exista na biblioteca local.</p>
<h2 id="operacoes-controles">Controles da sequência</h2><p>Em Geometria, escolha a região na linha de botões. No Contorno em Z e na Crista, a região XY também pode limitar faces ou uma cavidade.</p>{{screenshot:region-picker}}
<table><thead><tr><th>Controle</th><th>Efeito</th></tr></thead><tbody>
<tr><td>Caixa de seleção</td><td>Inclui a etapa na exibição dos percursos, na simulação e na exportação; não a remove do projeto.</td></tr>
<tr><td>Subir / Descer</td><td>Muda a posição na sequência. O programa e a simulação seguem essa ordem.</td></tr>
<tr><td>Editar</td><td>Carrega os parâmetros no painel sem mudar as caixas marcadas.</td></tr>
<tr><td>Remover</td><td>Retira a operação. O arquivo de projeto salvo anteriormente não é um desfazer automático da sessão.</td></tr>
<tr><td>Botão direito → Atualizar percurso</td><td>Recalcula somente aquela operação, com seus parâmetros salvos.</td></tr>
<tr><td>Recalcular operações</td><td>Aparece quando há resultado pendente e recalcula a sequência inteira, inclusive operações desmarcadas.</td></tr>
</tbody></table>
<h2 id="operacoes-recalculo">Quando recalcular</h2>
<p>Editar origem, margens ou orientação atualiza a montagem compartilhada e destaca os cartões que perderam seu percurso válido. Alterar o STL também exige recálculo e pode exigir revisar Geometria. Ao abrir um .ofcam, os parâmetros são restaurados e os percursos ficam pendentes.</p>
<p>Abra a seta junto de <strong>Simular</strong> e escolha <strong>Calcular</strong>. Esse comando e <strong>Recalcular operações</strong> processam <strong>todas as operações salvas</strong> na ordem da árvore, inclusive as desmarcadas. A janela informa o progresso. Uma operação com erro fica pendente. Para recalcular uma só, clique com o botão direito no cartão e escolha <strong>Atualizar percurso</strong>.</p>
<p>Durante o cálculo de um rascunho ou a busca de uma cavidade, o recálculo fica indisponível. Aguarde a conclusão ou cancele a tarefa em andamento. Durante cálculos longos, acompanhe a barra no canto inferior esquerdo. A etapa aparece abaixo de Cancelar. Após cancelar, verifique quais operações ficaram pendentes antes de exportar.</p>
<p>Antes de calcular o Desbaste 2D, recalcule na ordem da árvore as operações pendentes das quais ele depende. Com a referência <strong>Operação anterior</strong>, a altura vem da antecessora imediata, mesmo desmarcada. Se mudar essa operação ou a ordem da árvore, recalcule os acabamentos que usam essa altura.</p>
<p>Resolva uma edição pendente e aplique ângulos de orientação digitados antes de iniciar um recálculo geral. Depois, confira a seleção das operações e a <a href="#simulacao">remoção acumulada</a>. As caixas controlam simulação e exportação. No Desbaste 3D, <strong>Usar estoque das operações anteriores</strong> ativa o cálculo sobre o material previsto após todas as predecessoras, inclusive as desmarcadas. Recalcule as pendentes na ordem da árvore. Alterar, remover ou reordenar uma predecessora deixa os REST dependentes pendentes de recálculo. Com a opção desmarcada, cada operação mantém as hipóteses de material da própria estratégia.</p>
<h2 id="operacoes-tempo">Tempo estimado e arquivo final</h2>
<p>Quando há percurso calculado, o cartão mostra horas, minutos e segundos. O total no canto inferior direito soma todas as operações do projeto, incluindo desmarcadas; uma operação atual ainda não adicionada é indicada separadamente. O tempo considera os limites e a aceleração da <a href="#maquinas">máquina aplicada</a>, mudanças de direção, rápidos e pausas programadas. Configure a duração manual das trocas se quiser incluí-la. O <a href="#gcode">arquivo final</a>, por sua vez, contém apenas as operações marcadas.</p>`
  },
  {
    id: 'geometria', title: 'Limites por silhueta, faces e cavidades', group: 'Programação',
    summary: 'Selecionar áreas em cadeia, reunir várias regiões e compreender a projeção XY usada pelo cálculo.',
    html: `
<p>A aba <strong>Geometria</strong> delimita onde a operação pode trabalhar em X e Y. A profundidade é definida separadamente em <a href="#alturas">Alturas</a>. Cada operação possui suas próprias faces, cavidades ou guias; não há uma seleção global que obrigatoriamente se aplique às etapas seguintes.</p>
{{diagram:geometria}}
<h2 id="geometria-modos">Modos de área</h2>
<p>O cálculo usa somente o modo de área ativo. É possível selecionar várias faces ou várias cavidades, mas os dois conjuntos não são combinados. Ao alternar o modo, as seleções inativas permanecem guardadas para edição.</p>
<table><thead><tr><th>Modo</th><th>Região usada</th><th>Quando considerar</th></tr></thead><tbody>
<tr><td>Bloco inteiro</td><td>Área XY do bloco da montagem.</td><td>Quando a estratégia deve cobrir toda a área disponível. No Faceamento, aceita as margens externas próprias da operação.</td></tr>
<tr><td>Silhueta da peça inteira</td><td>Projeção superior do STL.</td><td>Limitar à forma vista de cima sem selecionar faces individualmente.</td></tr>
<tr><td>Faces planas ou curvas</td><td>União das projeções das superfícies escolhidas.</td><td>Usinar uma ou várias partes da peça, preservando recortes entre elas.</td></tr>
<tr><td>Cavidades</td><td>Aberturas detectadas em cadeia, incluindo ilhas internas.</td><td>Trabalhar dentro de uma ou várias cavidades com os mesmos parâmetros.</td></tr>
</tbody></table>
<p>No <a href="#desbaste-2d">Desbaste 2D</a> e no <a href="#contorno-externo">Contorno 2D</a>, o botão <strong>Usar silhueta inteira</strong> mostra a opção <strong>Lado da silhueta</strong>. <strong>Interna</strong> trabalha dentro do limite inteiro; <strong>Externa</strong> trabalha fora dele. A escolha é salva em cada operação e não altera o zero ou a altura. Interna não significa selecionar somente furos.</p>
<p>Desbaste 2D começa por dentro da silhueta. O lado externo é limitado pelo bloco. Contorno 2D começa por fora. Para um laço individual, escolha uma face compatível ou um perfil fechado. Trocar o lado da silhueta inteira não seleciona os furos.</p>
<p>Primeiro identifique onde remover material. No STEP, clique no fundo visível ao redor de uma ilha para selecionar o bolsão. Para um contorno, clique em uma face e escolha a curva destacada desejada. Se a face não for reconhecida, revise o limite antes de prosseguir. Veja a <a href="#modelo-cad">seleção no STEP por operação</a>.</p>
<h2 id="geometria-faces">Selecionar faces planas ou curvas</h2>
<ol>
<li>Na operação, abra Geometria e clique em <strong>Limitar por faces</strong>.</li>
<li>Em uma malha, clique na superfície para agrupar triângulos conectados. No STEP, confira o destaque da face ou do laço CAD. Em um desenho vetorial, selecione os perfis ou traços desejados.</li>
<li>Clique em outras superfícies para acrescentar regiões. Clicar novamente em uma região selecionada permite retirá-la.</li>
<li>Confira o destaque e o contorno rosa. Use <strong>Concluir faces</strong> ou Esc para encerrar a seleção.</li>
</ol>
<p><strong>Ângulo entre triângulos</strong> usa graus, aceita 1° a 60° e começa em 20°. Diminua quando a seleção atravessar uma quina e alcançar uma face vizinha; aumente quando parar no meio de uma curva facetada. Alterar esse campo afeta os próximos cliques e preserva as regiões já selecionadas. O STL não possui os nomes ou limites paramétricos das faces do CAD: a seleção é reconstruída a partir de seus triângulos.</p>
<p>Para uma única peça em XYZ, selecione por face um piso plano rebaixado no <strong>Desbaste comum</strong> 2D ou 3D. A fresa de topo reto pode descer fora do bloco e entrar pela lateral se o piso chegar à borda sem margem e o cálculo confirmar a abertura e a passagem livre. A entrada original é mantida nas camadas sem passagem comprovada, com entrada programada, no desbaste de resíduos ou com controle de carga em 3D. Simule cada nível, inclusive as hélices, e confira os fixadores e o curso fora da peça.</p>
<p>Para furar uma face plana, adicione <strong>Furação simples</strong> ou <strong>Furação profunda</strong> com broca helicoidal após o desbaste na mesma montagem e recalcule a sequência. A fresa só pode passar sobre o centro de um furo cilíndrico completo se o modelo confirmar centro, diâmetro e alturas compatíveis. O desbaste preserva o piso com o sobremetal e mantém o avanço programado. Alterar, remover ou reordenar a furação pode exigir novo cálculo do desbaste. Desmarcá-la para exportação não muda a sequência física.</p>
<h2 id="geometria-cavidades">Selecionar várias cavidades</h2>
<ol>
<li>Clique em <strong>Limitar por cavidade</strong>. A vista muda para Topo.</li>
<li>Clique dentro de uma abertura. O aplicativo busca seu contorno em cadeia, mantendo as ilhas no interior.</li>
<li>Clique nas outras aberturas para incluí-las. Clicar novamente na mesma cadeia e altura remove a seleção.</li>
<li>Confira a lista de cavidades e conclua a seleção. As regiões recebem a mesma ferramenta e os mesmos parâmetros da operação.</li>
</ol>
<table><thead><tr><th>Controle da cavidade</th><th>Comportamento</th></tr></thead><tbody>
<tr><td>Altura da próxima seleção: Automática</td><td>Procura a abertura acima da superfície atingida pelo clique.</td></tr>
<tr><td>Altura da próxima seleção: Manual</td><td>Usa o plano Z informado para detectar a próxima cadeia.</td></tr>
<tr><td>Z da silhueta sobre o topo STL · mm</td><td>0 fica no topo do STL; negativo desce. É o plano da seleção, não o limite inferior de usinagem.</td></tr>
<tr><td>Lista de cavidades</td><td>Identifica as regiões selecionadas e permite retirar uma delas.</td></tr>
<tr><td>Limpar todas as seleções</td><td>Apaga faces e cavidades deste rascunho, inclusive as guardadas no outro modo; não altera outras operações.</td></tr>
</tbody></table>
<h2 id="geometria-interpretar">Como interpretar o desenho</h2>
<p>O contorno rosa é mostrado no topo do bloco para facilitar a conferência. Sua altura de desenho não determina onde a fresa corta. O cálculo usa a projeção XY da região e recua o centro da ferramenta para que seu volume de corte caiba na área. Regiões menores que a fresa ou muito estreitas podem não produzir percurso.</p>
<p>Uma face inclinada selecionada não transforma a máquina em cinco eixos: paredes ocultas e reentrâncias ainda dependem de acesso por cima. Uma parede sem área na projeção XY não define, sozinha, uma faixa utilizável. Furos passantes e cavidades com fundo podem ter silhuetas diferentes; escolha o modo de cavidade quando a intenção for a abertura.</p>
<p>Ao adicionar ou descartar, a próxima operação começa sem seleções. Ao editar uma salva, suas regiões reaparecem. Se o STL mudar, o aplicativo tenta reconhecer triângulos e contornos ainda existentes; mudanças de forma, posição ou triangulação podem exigir uma nova seleção. Revise os cartões sinalizados antes de recalcular.</p>`
  },
  {
    id: 'alturas', title: 'Alturas, sobremetal e tolerância', group: 'Programação',
    summary: 'Separar zero G54, linhas de corte, Z seguro, descida por camada e aproximação geométrica.',
    html: `
<p>A <strong>origem</strong> informa onde estão as coordenadas zero; as <strong>linhas superior e inferior</strong> definem a faixa permitida para a ponta da fresa em corte. O <strong>Z seguro</strong> é usado nas aproximações e retrações. A <strong>descida por camada</strong> divide uma operação em alturas intermediárias. Alterar um desses conceitos não substitui a configuração dos outros.</p>
{{diagram:alturas}}
<h2 id="alturas-campos">Linhas superior e inferior</h2>
<table><thead><tr><th>Campo</th><th>Padrão</th><th>Interpretação</th></tr></thead><tbody>
<tr><td>Referência do limite superior</td><td>Topo do bloco</td><td>Também pode usar topo ou base do STL, ou Z personalizado em G54.</td></tr>
<tr><td>Deslocamento superior · mm</td><td>0</td><td>Soma à referência. Positivo sobe a linha; negativo desce.</td></tr>
<tr><td>Referência do limite inferior</td><td>Base do modelo STL</td><td>Define a profundidade máxima da ponta. Para cortar abaixo do bloco no Contorno 2D em 3 eixos, escolha <a href="#contorno-externo-placa">Placa de sacrifício</a>.</td></tr>
<tr><td>Deslocamento inferior · mm</td><td>0</td><td>Positivo deixa o fundo mais alto; negativo aprofunda, dentro dos limites permitidos.</td></tr>
<tr><td>Penetração · mm</td><td>Em branco</td><td>Informe a distância positiva abaixo da base do bloco. O mínimo é 0,001 mm.</td></tr>
<tr><td>Z personalizado (G54)</td><td>Alternativa em cada referência</td><td>O valor informado é a coordenada Z desejada no zero de trabalho, não a distância ao topo do STL.</td></tr>
<tr><td>Ver linhas na vista lateral</td><td>Comando</td><td>Ajuda a comparar faixa, peça e bloco sem alterar os parâmetros.</td></tr>
<tr><td>Mostrar limites Z</td><td>Marcado inicialmente</td><td>Mostra ou oculta os limites de corte e o plano de segurança sem alterar o percurso.</td></tr>
</tbody></table>
<h2 id="alturas-exemplo">Exemplo de referências</h2>
<p>Considere um STL com 10 mm de altura, margem superior de 2 mm e zero G54 no topo do bloco. O topo do STL está em G54 Z−2 e sua base em Z−12. Para parar 1 mm acima da base, escolha <strong>Base do modelo STL + 1 mm</strong>: a linha inferior fica em G54 Z−11. Usar <strong>Z personalizado = −11</strong> define a mesma altura nessa montagem.</p>
<p>Na aba <strong>Alturas</strong>, defina <strong>Altura de segurança · mm</strong> como 10 neste exemplo de três eixos. A referência é o topo do STL, portanto o plano fica em G54 Z+8. Na furação, use <strong>Z seguro para deslocamento · mm</strong>. Confira se a retração passa acima do bloco, do limite superior e da fixação. Mudar o G54 pode alterar o valor exibido sem mudar a distância física.</p>
<h2 id="alturas-camadas">Profundidade, passos e sobremetal</h2>
<table><thead><tr><th>Parâmetro</th><th>O que controla</th><th>Não confundir com</th></tr></thead><tbody>
<tr><td>Descida máxima por camada</td><td>O Faceamento e o Contorno 2D usam esse limite nas múltiplas passagens. No Contorno 2D, ele também limita a descida vertical por camada.</td><td>Profundidade total, verificada pelo comprimento livre da ferramenta.</td></tr>
<tr><td>Subida nas paredes</td><td>Passes intermediários do Desbaste 3D, após uma camada principal.</td><td>Descida principal; zero desativa as subidas.</td></tr>
<tr><td>Sobremetal</td><td>Material deixado para acabamento. Em superfície acrescenta altura; nos contornos também afasta o corte das bordas.</td><td>Margens do bloco, que representam o material inicial.</td></tr>
<tr><td>Passo lateral</td><td>Distância entre passadas vizinhas em XY. No Desbaste 2D e 3D, um passo pequeno demais para gerar as passadas bloqueia o cálculo. O programa não ajusta o valor automaticamente.</td><td>Tolerância ou tamanho da malha de apoio.</td></tr>
</tbody></table>
<p>Paralelo 3D, Desbaste 2D e Contorno 2D novos começam com sobremetal zero; o Desbaste 3D começa com 0,4 mm. Faceamento não soma sobremetal. Operações salvas conservam os valores programados.</p>
<p>No Desbaste 2D, <strong>Altura do acabamento → Operação anterior</strong> usa o menor Z de corte efetivo da antecessora imediata, soma o sobremetal atual e enquadra o plano na faixa atual. Sem antecessora, informa o uso da face, abertura ou topo do STL; se a antecessora está pendente, exige seu recálculo. A referência não mede o material residual nem remove a proteção do modelo.</p>
<p>No Desbaste 3D, a <a href="#adaptativo-3d-ligacoes">microelevação de 0,3 mm</a> dá folga nas ligações rápidas comprovadamente livres. É um movimento de deslocamento, não uma nova camada de corte nem a Subida nas paredes. Ela não substitui o Z seguro. O retorno à altura de corte usa o avanço de Mergulho.</p>
<h2 id="alturas-faixa">Regras que afetam o resultado</h2>
<p>O programa arredonda as alturas de forma conservadora para a precisão de 0,001 mm do G-code. No Contorno 2D, um deslocamento negativo pode usar a margem inferior disponível até a base do bloco. Para avançar além dela, escolha Placa de sacrifício. Todas as passagens extras do Faceamento devem caber na faixa programada.</p>
<p>Baixar o limite superior pode pressupor que o material acima já foi removido. A prévia isolada não cria esse corte. A sequência costuma começar com o bloco cheio. Se a primeira operação usar material restante, confira o bloco inicial previsto. O Faceamento parte do topo original do bloco. Use as passagens extras para remover mais material. <a href="#simulacao">Simulação e inspeção do acabamento</a></p>
<h2 id="alturas-tolerancia">Tolerância e malha de apoio</h2>
<p><strong>Tolerância do percurso</strong>, na unidade do projeto, controla o alvo de aproximação das curvas e da superfície. Valores menores podem gerar mais pontos e trabalho de cálculo. A <strong>Malha de apoio</strong> controla a busca de regiões, detalhes estreitos e alguns limites de seleção; reduza seu espaçamento quando um detalhe não estiver sendo encontrado. Trechos retos, como no Faceamento, não precisam de pontos adicionais só porque a tolerância diminuiu.</p>
<p>A tolerância não é o passo lateral, não muda o tamanho dos triângulos do STL e não configura o G64 do Mach3. Consulte o capítulo da estratégia para seu uso específico e <a href="#solucao-problemas">Solução de problemas</a> quando a faixa, a ferramenta ou a região não produzirem um percurso.</p>`
  }
,
  {
    id: 'mcp-desktop', title: "MCP e assistentes de IA no desktop", group: 'Consulta',
    summary: "Conectar um cliente de IA local, controlar permissões e acompanhar comandos em projetos identificados.",
    html: `
<p>O MCP permite que um assistente de IA compatível consulte o Oficina CAM desktop e, quando você permitir, programe o projeto por comandos estruturados. O assistente usa as ferramentas que o aplicativo publica; não precisa clicar em cada campo da interface. O servidor funciona no mesmo computador, enquanto o Oficina CAM está aberto. A versão web não inclui esse servidor.</p>
<figure><svg viewBox="0 0 760 155" role="img" aria-labelledby="mcp-desktop-fluxo-title mcp-desktop-fluxo-desc" xmlns="http://www.w3.org/2000/svg"><title id="mcp-desktop-fluxo-title">Do assistente ao projeto CAM</title><desc id="mcp-desktop-fluxo-desc">O cliente de IA envia comandos autenticados ao servidor local. Os comandos de projeto identificam o trabalho, e o aplicativo valida as alterações antes de calcular o CAM.</desc><g fill="#eaf3fb" stroke="#6a879a" stroke-width="2"><rect x="8" y="30" width="165" height="80" rx="8"/><rect x="200" y="30" width="165" height="80" rx="8"/><rect x="392" y="30" width="165" height="80" rx="8"/><rect x="584" y="30" width="165" height="80" rx="8"/></g><g fill="#18384c" font-family="system-ui,sans-serif" font-size="14" text-anchor="middle"><text x="90" y="62">Cliente de IA</text><text x="90" y="89">Comandos MCP</text><text x="282" y="62">Servidor local</text><text x="282" y="89">Chave + permissão</text><text x="474" y="62">Projeto identificado</text><text x="474" y="89">Revisão conferida</text><text x="666" y="62">Oficina CAM</text><text x="666" y="89">Dados e percursos</text></g><g stroke="#4381a6" stroke-width="3" fill="none"><path d="M177 70h17m-7-6 7 6-7 6 M369 70h17m-7-6 7 6-7 6 M561 70h17m-7-6 7 6-7 6"/></g></svg><figcaption>O cliente de IA interpreta a solicitação; o Oficina CAM valida e executa os comandos disponíveis.</figcaption></figure>
<h2 id="mcp-desktop-chat">Conversa com IA</h2>
<p>Na barra superior do desktop, abra <strong>Conversa com IA</strong>. O servidor MCP externo pode ficar desligado. Antes de
enviar a primeira mensagem, escolha um assistente instalado que esteja pronto. Para trocar depois, use
<strong>Nova conversa</strong>.</p>
<p>Só no desktop, o painel procura Codex e Claude Code. Também lista Antigravity, OpenCode, Mistral Vibe, Grok,
GitHub Copilot, Qwen Code e Goose com aviso de isolamento não verificado.</p>
<p>Em <strong>Adicionar ou editar modelo…</strong>, escolha Ollama ou LM Studio em execução neste computador, ou um serviço
como OpenAI com sua chave de API. Escolha ou digite o modelo e salve. A chave fica no cofre do sistema operacional. Remover o
modelo não apaga a chave. Use <strong>Apagar chave</strong> para isso.</p>
<p>Para usar um programa próprio compatível, escolha <strong>Adicionar ou editar assistente…</strong>. Informe o programa e um
argumento por linha, sem senhas. Use apenas programas de confiança. Assistentes com aviso podem usar ferramentas próprias fora
do controle do Oficina CAM.</p>
<p>A mensagem inclui nome, identificação e revisão do projeto e as operações marcadas. A empresa do assistente online recebe a
conversa e os dados que ele lê, inclusive vistas solicitadas. Um programa local também pode repassar esses dados.</p>
<ul>
<li>Cada conversa começa em <strong>Somente leitura</strong>. O assistente pode consultar o projeto.</li>
<li>Em <strong>Perguntar antes de cada alteração</strong>, confira no cartão a ação, a operação e os valores, como diâmetro e
avanço. Escolha <strong>Permitir</strong> ou <strong>Negar</strong> antes de vencer o prazo. Se faltar um valor importante,
negue.</li>
<li><strong>Alterar sem perguntar, com opção de desfazer</strong> vale só nesta conversa. O assistente pode alterar o projeto
e calcular percursos. Rascunhos, troca de aba e simulação ainda pedem autorização.</li>
</ul>
<p>Durante o cálculo, use <strong>Parar</strong> para interromper a resposta e o cálculo em curso. Se a resposta já terminou,
cancele na janela de progresso.</p>
<p>Na aba original, use <strong>Desfazer alterações</strong> junto à mensagem, da mais recente para trás. O limite é de 8
mensagens com alterações entre as conversas. Se o projeto mudou depois, o aplicativo recusa. Arquivos já salvos não voltam à
versão anterior. Recalcule os percursos. O salvamento automático fica pausado até você salvar manualmente.</p>
<p>O assistente nunca exporta G-code nem aciona a máquina pelo Oficina CAM. Confira os parâmetros e a simulação antes de
liberar o programa.</p>
<h2 id="mcp-desktop-ativar">Ativar e conectar</h2>
<ol>
<li>Na versão desktop, clique na engrenagem e abra <strong>MCP · Assistentes de IA</strong>.</li>
<li>Marque <strong>Ativar servidor MCP</strong> e clique em <strong>Aplicar</strong>.
O Oficina CAM se conecta aos assistentes compatíveis que encontrar.</li>
<li>Se o aplicativo não aparecer, instale-o, abra-o e clique em <strong>Atualizar estado</strong>. Quando aparecer, use
<strong>Conectar</strong>. Esse botão também pode ligar o servidor com as permissões salvas.</li>
<li><strong>Configurado</strong> indica que o assistente salvou a configuração. Isso não confirma uma conversa ativa.</li>
<li>Mantenha o Oficina CAM aberto. Abra uma nova conversa no assistente e peça a lista de projetos.</li>
</ol>
<p>O suporte inclui Codex, Claude Code, Claude Desktop, Cursor, VS Code, Windsurf,
Zed, OpenCode, Gemini CLI, GitHub Copilot CLI, Muse Code e AtomCode.
Alguns assistentes precisam ser reiniciados.</p>
<p><strong>Última chamada</strong> mostra o último comando recebido pelo servidor.</p>
<p>Para remover a configuração do assistente, clique em <strong>Desconectar</strong>. O servidor continua no estado atual.</p>
<p>Para cortar o acesso de todos os aplicativos externos, desmarque <strong>Ativar servidor MCP</strong> e clique em
<strong>Aplicar</strong>. As configurações ficam salvas. Ao ligar de novo, o Oficina CAM tenta reconectar os aplicativos
encontrados, inclusive os desconectados antes.</p>
<p>Para usar outro cliente local, marque <strong>Ativar servidor MCP</strong> e clique em <strong>Aplicar</strong>.
Abra <strong>Configuração manual</strong> e use <strong>Copiar configuração HTTP</strong>.
Cole os dados no cliente. Confira a porta padrão <code>49731</code> ou use a porta que você aplicou.</p>
<p>A chave é exigida mesmo no modo somente leitura. O servidor escuta apenas em <code>127.0.0.1</code>; um cliente no mesmo computador pode acessá-lo. Um serviço de IA que executa sua conexão MCP em outro servidor não consegue alcançar este endereço local. Os dados retornados seguem o tratamento do cliente e do provedor de IA escolhido.</p>
<h2 id="mcp-desktop-controles">Controles da conexão</h2>
<table><thead><tr><th>Controle</th><th>Uso</th></tr></thead><tbody>
<tr><td>Ativar servidor MCP</td><td>Começa desmarcado. Aplicar inicia ou encerra o atendimento local.</td></tr>
<tr><td>Permitir alterações nos projetos</td><td>Começa desmarcado. Libera os comandos que mudam projetos, operações, seleção ou resultados calculados. Não dá acesso irrestrito ao sistema de arquivos.</td></tr>
<tr><td>Porta</td><td>Porta TCP local entre 1024 e 65535. Só as conexões manuais precisam do novo endereço.</td></tr>
<tr><td>Atualizar estado</td><td>Verifica o servidor e procura novamente os assistentes neste computador.</td></tr>
<tr><td>Endereço local</td><td>URL que o cliente deve usar, incluindo <code>/mcp</code>.</td></tr>
<tr><td>Mostrar chave / Ocultar chave / Copiar chave</td><td>A chave começa oculta. Copie-a somente para o cliente que poderá acessar o aplicativo.</td></tr>
<tr><td>Gerar nova chave</td><td>A nova chave invalida a anterior. Atualize apenas as conexões manuais. As feitas pelo botão continuam funcionando.</td></tr>
<tr><td>Copiar configuração HTTP</td><td>Copia endereço e autenticação para facilitar o cadastro. Não instala nem configura automaticamente outro aplicativo.</td></tr>
</tbody></table>
<p>As opções e a chave pertencem à instalação desktop. A chave não é incluída no projeto OFCAM nem em <strong>Exportar configurações</strong>. Ao mudar de computador, configure a conexão e use a chave daquela instalação. A indicação do último comando ajuda a acompanhar a atividade sem exibir seus argumentos.</p>
<h2 id="mcp-desktop-configuracao">Exemplo de configuração do cliente</h2>
<pre><code>{
  "mcpServers": {
    "oficina-cam": {
      "type": "http",
      "url": "http://127.0.0.1:49731/mcp",
      "headers": {
        "Authorization": "Bearer SUA_CHAVE"
      }
    }
  }
}</code></pre>
<p>Esse é um exemplo genérico. Substitua <code>SUA_CHAVE</code> pela chave exibida no aplicativo e use a porta configurada. Alguns clientes usam outra estrutura para registrar URL e cabeçalhos. A conexão usa <a href="https://modelcontextprotocol.io/specification/2025-11-25/basic/transports" target="_blank" rel="noopener">MCP Streamable HTTP</a> com respostas JSON. Abrir a URL no navegador não equivale a conectar um cliente MCP.</p>
<h2 id="mcp-desktop-projetos">Projetos, revisões e cálculos</h2>
<p>Comece com <code>get_status</code> e <code>list_projects</code> e use o <code>projectId</code> retornado em <code>get_project</code>. Nomes podem se repetir; o identificador distingue as abas. É permitido consultar o retrato de um projeto inativo. As alterações de projeto atendem somente a aba ativa: use <code>activate_project</code> explicitamente quando necessário. Uma solicitação endereçada nunca é redirecionada para o projeto que estiver aberto por acaso. <code>capture_view</code> também exige que o projeto indicado esteja ativo.</p>
<p>Antes de alterar um projeto, consulte sua <code>revision</code> atual e envie esse valor como <code>expectedRevision</code>. Consulte novamente após alterações. Se o usuário ou outro comando já modificou o trabalho, uma revisão antiga é recusada: consulte o projeto e reveja a ação. Não repita uma edição com números inventados. Edições pendentes na interface, cálculos e outras atividades podem impedir comandos incompatíveis até serem concluídos ou cancelados.</p>
<p><code>calculate_operations</code> inicia o trabalho e retorna <code>jobId</code>; consulte <code>get_job</code> até o estado mudar de <code>running</code> para <code>completed</code>, <code>failed</code> ou <code>cancelled</code>. Todos os percursos solicitados são aplicados juntos. Se o cálculo falhar, se o projeto mudar ou se você usar <code>cancel_job</code>, a tarefa não altera o projeto.</p>
<h2 id="mcp-desktop-recursos">Comandos disponíveis</h2>
<table><thead><tr><th>Comando MCP</th><th>Uso e permissão</th></tr></thead><tbody>
<tr><td><code>get_status</code> / <code>list_projects</code></td><td>Consultam disponibilidade, atividade e projetos abertos com identificadores e revisões.</td></tr>
<tr><td><code>get_project</code></td><td>Consulta modelo, montagem, operações e resultados do projeto indicado, inclusive uma aba inativa. Não retorna a malha nem caminhos privados do computador.</td></tr>
<tr><td><code>get_libraries</code> / <code>get_operation_schema</code></td><td>Consultam bibliotecas e os parâmetros, unidades e valores iniciais da estratégia. As bibliotecas compartilhadas não são editadas pelo MCP. A consulta de bibliotecas aceita <code>kind</code>, <code>offset</code> e <code>limit</code> para paginação, com no máximo 100 registros por grupo em cada página.</td></tr>
<tr><td><code>create_project</code></td><td>Cria uma aba independente, sem arquivo salvo, preservando os trabalhos existentes. Exige alterações permitidas.</td></tr>
<tr><td><code>activate_project</code></td><td>Ativa explicitamente a aba identificada, com sua revisão conferida. Exige alterações permitidas; atividades incompatíveis impedem a troca.</td></tr>
<tr><td><code>import_stl</code></td><td>Recebe nome e conteúdo STL em base64. Exige alterações permitidas. Substituir o modelo existente requer <code>replaceExisting: true</code>; preserva a programação e invalida percursos quando a geometria muda.</td></tr>
<tr><td><code>update_setup</code></td><td>Altera bloco, origem G54, rotação XYZ absoluta, nome ou máquina aplicada. Exige alterações permitidas. Mudanças geométricas deixam os percursos dependentes pendentes.</td></tr>
<tr><td><code>add_operation</code> / <code>update_operation</code></td><td>Adicionam ou editam parâmetros validados, com escolha de ferramenta e preset. Exigem alterações permitidas. Adicionar não calcula o percurso; editar não muda o tipo da estratégia existente.</td></tr>
<tr><td><code>remove_operation</code></td><td>Remove exatamente a operação indicada e invalida as dependências afetadas. Exige alterações permitidas.</td></tr>
<tr><td><code>reorder_operations</code> / <code>select_operations</code></td><td>Reordenam a sequência ou escolhem as operações mostradas, simuladas e exportadas. Exigem alterações permitidas. A reordenação recebe todos os IDs uma vez, na ordem desejada.</td></tr>
<tr><td><code>calculate_operations</code></td><td>Inicia a tarefa de cálculo e retorna <code>jobId</code>. Sem <code>operationId</code>, recalcula a sequência; com ele, solicita uma operação. Exige alterações permitidas.</td></tr>
<tr><td><code>get_job</code> / <code>cancel_job</code></td><td>Use o <code>jobId</code> na sessão que iniciou a tarefa. Cancelar exige permissão de escrita e preserva os percursos anteriores.</td></tr>
<tr><td><code>export_gcode</code></td><td>Retorna <code>NC_ACCESS_DENIED</code>.</td></tr><tr><td><code>export_project</code></td><td>Cria uma cópia do projeto OFCAM. Exporte projetos com pós personalizados pelo aplicativo.</td></tr>
<tr><td><code>read_artifact</code></td><td>Consulta os trechos de texto de uma exportação imutável usando seu <code>artifactId</code>.</td></tr>
<tr><td><code>capture_view</code></td><td>Retorna uma imagem PNG da vista 3D do projeto ativo. É uma prévia do aplicativo, não uma medição da peça usinada.</td></tr>
<tr><td><code>set_view</code></td><td>Escolhe câmera isométrica, superior, lateral ou ajustar. Exige alterações permitidas; não gira a montagem da usinagem.</td></tr>
<tr><td><code>show_simulation</code> / <code>close_simulation</code></td><td>Abrem a simulação das operações selecionadas e calculadas ou restauram a vista original. Exigem alterações permitidas. <code>play: true</code> inicia a reprodução; abrir a simulação não equivale a concluir uma verificação do programa.</td></tr>
</tbody></table>
<p>O catálogo <code>tools/list</code> informa os esquemas exatos. Os nomes internos permanecem em inglês em todos os idiomas. Para <code>operation</code>, use <code>face</code> (Faceamento), <code>rough</code> (Desbaste em camadas), <code>adaptive3d</code> (Desbaste 3D), <code>contours2d</code> (Desbaste 2D), <code>profile2d</code> (Contorno 2D) ou <code>parallel</code> (Paralelo 3D). Consulte o esquema da estratégia antes de enviar campos específicos.</p>
<p>Os valores seguem as unidades do CAM: dimensões e tolerâncias em milímetros, avanços em mm/min, ângulos em graus e rotação em rpm. <code>toolId</code> identifica o cadastro da biblioteca; <code>toolNumber</code> é o número T da operação. Um <code>presetMaterial</code> aplica o preset correspondente à ferramenta e à estratégia, e os campos de <code>parameters</code> enviados junto substituem os valores resultantes. Uma solicitação de IA não transforma os valores iniciais em condições de corte validadas para sua máquina.</p>
<p>Limites por faces podem usar IDs de triângulos; uma seleção por cavidade precisa existir no projeto. O MCP não inventa cadeias de cavidade nem oferece seleção interativa de todas as entidades CAD. Confira as regiões na vista 3D. Operações preservam seus próprios parâmetros de ferramenta, e as bibliotecas continuam compartilhadas e disponíveis apenas para consulta pelo MCP.</p>
<p>Uma sequência possível é: consultar o estado e os projetos, ativar explicitamente o trabalho desejado, ler sua revisão, consultar o esquema da estratégia, adicionar a operação e acompanhar seu cálculo. Depois, peça a abertura da simulação ou uma captura da vista e revise o resultado. O MCP não envia comandos para a CNC, não inicia o spindle e não executa o programa na máquina.</p>
<p>Revise e exporte o NC localmente. Permitir alterações no projeto ou escolher um <code>postProcessor</code> (<code>mach3</code>, <code>grbl</code>, <code>linuxcnc</code>) não dá acesso ao NC. Alterar as configurações do MCP ou gerar uma nova chave invalida os identificadores de artefatos anteriores.</p>
<h2 id="mcp-desktop-arquivos">Importação e exportações em partes</h2>
<p><code>import_stl</code> aceita <code>dataBase64</code> com STL binário ou ASCII de até 25 MiB antes da codificação. Os limites e a normalização do importador continuam valendo. Não há argumento de caminho local: quem fornece o conteúdo é o cliente. Para trabalhos maiores que o limite de mensagens do cliente de IA, importe o STL pela interface e use o MCP no projeto já aberto.</p>
<p>Para cada cópia, confira o cliente MCP, o projeto e a revisão e autorize no aplicativo antes de o prazo expirar. A cópia inclui o CAD e todas as configurações. Permitir alterações não autoriza a cópia. Editar ou fechar o projeto invalida o acesso.</p><p><code>export_project</code> retorna metadados e um <code>artifactId</code>. Use <code>read_artifact</code> começando no deslocamento zero, concatene o texto na ordem recebida e continue pelo <code>nextOffset</code> até <code>eof</code>. Deslocamentos e tamanhos são contados em bytes UTF-8; cada leitura tem no máximo 65.536 bytes e respeita os limites de caracteres completos. Não conte os caracteres visíveis para inventar o próximo deslocamento.</p>
<p>Os artefatos são cópias imutáveis em memória, não arquivos salvos pelo Oficina CAM. Expiram em 30 minutos; o cache comporta até quatro artefatos e 128 MiB, podendo descartar os mais antigos. Se um artefato expirou ou foi removido do cache, exporte novamente e leia o novo identificador desde o começo. O cliente é responsável por gravar o conteúdo em arquivo. Exportar OFCAM pelo MCP não vincula um destino de salvamento automático; use Salvar projeto na interface para isso. Cada exportação é limitada a 64 MiB; para arquivos maiores, use a janela de exportação da interface.</p>
<h2 id="mcp-desktop-problemas">Quando a conexão ou um comando falhar</h2>
<table><thead><tr><th>Situação</th><th>O que conferir</th></tr></thead><tbody>
<tr><td>Conexão recusada ou servidor desativado</td><td>Mantenha o desktop aberto, habilite o servidor, aplique e consulte Atualizar estado. Confira a porta e o endereço completo.</td></tr>
<tr><td>Porta ocupada</td><td>Escolha uma porta livre e clique em Aplicar. Atualize apenas as conexões manuais.</td></tr>
<tr><td>Autenticação recusada</td><td>Na configuração manual, confira o cabeçalho Bearer e use a chave atual.</td></tr>
<tr><td>Alterações não permitidas</td><td>Habilite Permitir alterações nos projetos somente quando quiser que o cliente faça essas ações; consultas não precisam dessa permissão.</td></tr>
<tr><td>Projeto, revisão ou tarefa desatualizados</td><td>Liste e consulte novamente o projeto ou a tarefa. Não troque silenciosamente para outro trabalho nem presuma que um cálculo terminou.</td></tr>
<tr><td>Aplicativo ocupado ou edição pendente</td><td>Conclua, salve ou descarte a edição pela interface, ou aguarde a atividade em andamento. Depois consulte o estado novamente.</td></tr>
</tbody></table>
<p>O MCP e o <a href="#solidcraft-desktop">vínculo com o SolidCraft</a> são recursos distintos. O vínculo CAD atualiza a malha; o MCP disponibiliza comandos do Oficina CAM ao assistente. A existência de um vínculo não autoriza o assistente a modelar no SolidCraft. Os dois recursos respeitam as abas e o estado de trabalho do CAM.</p>`
  },
{
 id:"preparacao-imagens",title:"Importação e preparação de imagens",group:"Projeto e montagem",
 summary:"Use o mesmo PNG ou JPEG para criar um relevo editável, uma operação Photo V-Carve ou um desenho vetorial.",
 html:`<p>Em <strong>Importar modelo</strong>, abra um PNG, JPG ou JPEG de até 25 MB e 32 megapixels. <strong>Importar imagem</strong> abre em <strong>Relevo 3D · Editor</strong>. Defina o recorte em pixels, medindo Y a partir do topo. Ajuste a largura ou a altura na unidade do projeto. A outra medida acompanha a proporção do recorte. Troque de aba para comparar as prévias. O projeto só muda ao confirmar. <strong>Cancelar</strong> mantém o projeto intacto.</p>
<p>Use um mapa de altura para modelar uma superfície, <a href="#photo-vcarve">Photo V-Carve</a> para sulcos paralelos no bloco plano ou <strong>Vetorizar desenho</strong> para obter caminhos selecionáveis. O processamento é local. Na web, o contraste local carrega o OpenCV sob demanda.</p>

<h2 id="imagem-relevo">Dos tons ao relevo</h2>
<ol>
<li>Escolha <strong>Tons de cinza</strong> para um mapa de altura pronto. Branco dá a maior altura e preto fica na base. Inverter troca os tons. Pixels totalmente transparentes começam na base. <strong>Equilibrado</strong> ajusta os tons de uma imagem comum. Sombras e reflexos de uma foto podem gerar cavidades ou saliências indesejadas.</li>
<li>Defina a espessura da base e a altura do relevo. Base de 2 mm e relevo de 3 mm dão até 5 mm no total. A altura da imagem é a dimensão em Y. Inspecione a prévia 3D com vários ângulos de luz. Luz e material do bloco alteram apenas a aparência.</li>
<li>Pinte na vista de relevo ou de alturas. As teclas 1–4 selecionam <strong>Elevar</strong>, <strong>Baixar</strong>, <strong>Suavizar</strong> e <strong>Inverter</strong>. Ajuste <strong>Raio</strong> e <strong>Intensidade</strong>. Experimente <strong>Inverter só detalhe</strong> para inverter a textura preservando o volume local. Desfaça uma pincelada ou compare com <strong>Sem retoques</strong>.</li>
</ol>

{{screenshot:relief}}
<p>Termine o recorte e a inversão antes de pintar. Se mudar um deles depois, <strong>Recalcular relevo</strong> descarta retoques e histórico do recorte. <strong>Manter retoques</strong> restaura o recorte e a inversão anteriores.</p>
<p><strong>Exportar PNG</strong> salva o mapa de altura em 16 bits. <strong>Exportar STL</strong> usa a grade do editor, com até 1.025 pontos no lado maior. <strong>Criar relevo</strong> gera o modelo CAM com até 250 mil triângulos. Confira os detalhes finos e planeje o acabamento em <a href="#paralelo-3d">Paralelo 3D</a>. Salve em .ofcam para reabrir o modelo em <strong>Editar relevo</strong>.</p>

<h2 id="vetor-desenho">Vetorizar logos e desenhos</h2>
<p>Em <strong>Vetorizar desenho</strong>, escolha <strong>Logo ou desenho</strong>. Use <strong>Original</strong> para ajustar o limiar, <strong>Limiar automático</strong> para obter um valor global ou <strong>Papel adaptativo</strong> para iluminação irregular. Transparência vira fundo. Confira a área mínima da mancha em mm² na escala final.</p>
<ul>
<li><strong>Bordas (Entalhe em V)</strong> gera contornos fechados. Compare <strong>Original</strong>, <strong>Fiel</strong> para bordas com tons intermediários e <strong>Compacto</strong> para menos segmentos. Confira o miolo de um O antes de <strong>Criar contornos</strong>.</li>
<li><strong>Linha central (Trace)</strong> segue o meio do traço. Compare <strong>Original</strong> com <strong>Ajustada</strong>, que usa as duas bordas para refinar o centro. Confira junções e pontas antes de remover ramos curtos. <strong>Mostrar na prévia</strong> permite sobrepor os resultados. Só <strong>Enviar ao projeto</strong> determina a saída.</li>
</ul>

{{screenshot:vector}}

<h2 id="vetor-foto">Simplificar uma foto</h2>
<p>Escolha <strong>Foto: simplificar antes</strong> e <strong>Misto</strong>. <strong>Vetorizar tons claros</strong> começa marcado nesse perfil. Desmarque para os tons escuros. Cada perfil lembra o ajuste. Comece com grade de 384 px, corte de resposta 6,5 e limpeza 10. Aumente o corte para eliminar marcas fracas. A limpeza pode remover manchas e fechar furos. Defina o foco no assunto ou use <strong>Restaurar Misto</strong> para recomeçar.</p>
<p><strong>Faixas finas</strong> separa detalhes. <strong>Contraste local (OpenCV)</strong> destaca marcas mais escuras que a vizinhança. Em <strong>Redução de tons</strong>, escolha o tom a entalhar. <strong>Quatro tons em camadas</strong> é só prévia. Os perfis de Trace seguem mudanças de brilho e podem marcar os dois lados de um traço largo. <strong>Hachuras tonais</strong> cria linhas paralelas. Confira o comprimento total e as entradas antes de <strong>Criar traços</strong>.</p>

<h2 id="vetor-conferencia">Conferir na escala final</h2>
<p>Aproxime a vista e ative <strong>Mostrar detalhes estreitos e removidos</strong>. Vermelho indica manchas ou ramos removidos. Amarelo marca detalhes estreitos para a grade ou a ponta plana da fresa de comparação. <strong>Comparar versão para Entalhe em V</strong> pode sugerir uma grade menor. Confira os furos e ilhas alterados antes de aplicar. A estimativa não garante um percurso válido.</p>
<p>Confirme para criar um desenho. Selecione a geometria em <strong>Entalhe em V</strong> ou <strong>Gravação em Linha</strong>. Salve o .ofcam para guardar a imagem original e os ajustes. Clique no modelo na árvore e escolha <strong>Editar vetorização</strong>. Depois de <strong>Aplicar alterações</strong>, selecione novamente os perfis alterados e recalcule antes de simular ou exportar.</p>
`
}
];
