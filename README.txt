OFICINA CAM 0.100.0
Guia rápido em português

O Oficina CAM permite planejar trabalhos em três eixos, quatro eixos indexados ou rotação contínua. Escolha o modo antes de importar o modelo e confira os percursos e a simulação antes de exportar.

Abrir o aplicativo             https://app.oficinacam.com/
Site do projeto                https://www.oficinacam.com/
Instaladores para desktop      https://github.com/gitalexcampos/oficina-cam/releases/latest
Arquivos da versão 0.100.0      https://github.com/gitalexcampos/oficina-cam/releases/tag/v0.100.0

MANUAIS ILUSTRADOS

Português    https://app.oficinacam.com/manual.html
English      https://app.oficinacam.com/manual-en.html
Español      https://app.oficinacam.com/manual-es.html
Deutsch      https://app.oficinacam.com/manual-de.html
Italiano     https://app.oficinacam.com/manual-it.html
Français     https://app.oficinacam.com/manual-fr.html
Türkçe       https://app.oficinacam.com/manual-tr.html
Polski       https://app.oficinacam.com/manual-pl.html

Ajuda → Documentação abre o manual do idioma escolhido. Em russo, o manual abre em inglês. O aplicativo começa em inglês quando não há preferência salva. Escolha o idioma na janela inicial, ao lado de Ajuda ou nas Configurações do aplicativo. Cada navegador, perfil e instalação desktop guarda a própria preferência.

NOVIDADES DA VERSÃO 0.100.0

- No desktop, um cliente de IA autorizado via MCP v2 pode preparar um rascunho privado para a placa P01, com um bolsão e quatro furos. O motor CAM calcula os percursos. Confira a preparação, a simulação e o programa antes de liberar qualquer usinagem.
- Em Configurações → Plugins, confira o autor e as permissões do pacote assinado no desktop ou na web. A autorização de um plugin é independente da autorização do cliente de IA.
- No seletor da origem, aponte para a borda destacada de um furo no topo da peça. Confira o centro e clique para definir XY e manter Z. Revise a posição após mover ou atualizar a peça e recalcule os percursos.
- A instalação inclui o manual em inglês. Na inicialização, após uma atualização ou ao trocar o idioma, o desktop confere a cópia local e baixa a edição correspondente quando necessário. Sem rede, usa uma cópia compatível ou o inglês. A tentativa é automática quando a conexão volta.
- A interface e o manual ganharam a edição polonesa e correções de terminologia em turco.

DESTAQUES ANTERIORES

- No Chanfro 2D, selecione arestas ou cadeias na mesma altura Z. Clique na seta para inverter o lado de corte em uma aresta, inclusive em projetos com várias peças.
- Escolha a montagem A paralela a X ou B paralela a Y para usinagem indexada e contínua nas máquinas e pós compatíveis. Confira a letra de saída no G-code.
- Revisamos a terminologia em turco na interface e no manual com as sugestões do Ramazan.

TAMBÉM NA VERSÃO 0.98.0

- Use milímetros ou polegadas no projeto, digite frações e escolha a unidade de saída do G-code nos pós compatíveis.
- No Contorno 2D, ajuste a rampa contínua por volta e finalize em profundidade constante.
- Os controles de formulário agora acompanham o tema escuro.

TAMBÉM NA VERSÃO 0.97.0

- Importe scripts .cps compatíveis do Fusion na biblioteca de pós-processadores. Os perfis .ofpost continuam disponíveis. Confira a ferramenta, os arcos XY opcionais e a refrigeração na prévia.
- Escolha a altura de segurança ou os retornos de máquina compatíveis. O Estlcam nativo oferece opções de M6, saídas auxiliares e pausa para ajustar a rotação.
- Posicione entradas e saídas e escolha a ordem de usinagem no Desbaste 2D e 3D. Confira na simulação as melhorias de cobertura da Crista Constante e das ligações do Paralelo 3D.

Veja a apresentação ilustrada em https://app.oficinacam.com/manual.html#novidades

PRIMEIRO TRABALHO

1. Abra um projeto .ofcam ou clique em Importar modelo. Também é possível iniciar sem salvar, criar e salvar um projeto ou recuperar uma cópia local. Se dispensou a janela inicial, reative-a nas Configurações do aplicativo.
2. Confira as dimensões em milímetros. Em Configuração, revise a orientação da peça, o bloco, o zero G54, os fixadores e a máquina.
3. Escolha a operação e confira as abas Passadas, Ferramenta, Geometria e Alturas conforme o caso. Dê um nome à operação e confira o número T da ferramenta.
4. Clique em Calcular percurso. Inspecione o resultado, resolva os avisos e adicione a operação à sequência. Para alterar uma operação salva, abra-a na árvore, edite, recalcule e atualize.
5. Marque as operações que pretende executar e use Simular. Verifique as entradas, as ligações, as retrações, a sobra de material e o resultado final.
6. Salve o projeto. Em Pós-processar, escolha o controlador e examine a prévia do G-code antes da exportação. Confira o programa com a montagem e a máquina reais.

As duas capturas da raiz do repositório usam a interface em inglês. A primeira mostra a faixa selecionada entre dois contornos de uma roseta DXF, os percursos do Entalhe em V e a árvore de operações. A segunda mostra o sulco e o miolo preservado em carvalho simulado.

Percursos    ./docs/screenshots/screenshot-oficina-cam-workspace.jpg
Simulação    ./docs/screenshots/screenshot-oficina-cam-simulation.jpg

IMPORTAR MODELO E ATUALIZAR A PEÇA

Na versão web, Importar modelo abre o seletor de arquivos. Em uma aba vazia do desktop, escolha o computador ou o SolidCraft como origem. A barra mantém o comando Importar modelo. Quando já existe uma peça, a importação de outro arquivo abre uma nova aba de projeto. Para configurar a peça atual, clique no modelo da árvore e abra Configurar modelo.

- STL binário ou ASCII usa milímetros. Confira a escala e o limite de 3.000 mm por eixo. Um modelo em polegadas precisa de conversão adequada.
- STEP (.step, .stp, .ste) e IGES (.igs, .iges) aceitam uma peça. A importação CAD converte as unidades para milímetros. Quando disponível, o STEP original fica no projeto junto com a malha e pode ser exportado novamente pelo painel do modelo.
- OBJ aceita faces poligonais, inclusive côncavas. Escolha a unidade e confirme as medidas. A leitura considera a geometria sem os materiais e as texturas.
- DXF ASCII admite linhas, arcos, círculos e polilinhas planas. Revise unidade, espessura e margens do bloco.
- SVG preserva caminhos abertos e fechados compatíveis. Confira o tamanho em milímetros e confirme a escala se necessário. Converta texto em curvas no editor de origem e leia os alertas sobre elementos não suportados.
- PNG e JPEG abrem a janela Importar imagem, com três abas. Veja as opções abaixo.

A atualização de um modelo vinculado depende das permissões do arquivo e do navegador. Quando mudar a geometria, confira as dimensões, o zero e as seleções de faces, perfis e cavidades sinalizadas pelo aplicativo. Recalcule os percursos afetados. Quando disponível, Exportar STL grava uma cópia binária da malha incorporada.

Guia de importação e uso do CAD    https://app.oficinacam.com/manual.html#modelo-cad

IMAGENS, RELEVOS E VETORES

Use Importar modelo para abrir a imagem. O recorte e o tamanho físico acompanham a troca de abas. Alternar a prévia ou cancelar deixa o projeto intacto. Confirme somente quando o resultado estiver pronto.

Relevo 3D
A aba inicial interpreta a imagem como mapa de altura. Tons claros ficam mais altos por padrão. A transparência total permanece na base. Para um relevo previsível, prefira um mapa de altura preparado, inclusive PNG em tons de cinza de 16 bits. Em uma foto comum, sombras e reflexos também alteram a altura.

Ajuste largura, altura do relevo e espessura da base. Confira a escala, compare a referência com a superfície e use os pincéis para elevar, abaixar, suavizar ou inverter regiões. O editor permite desfazer, refazer e exportar PNG ou STL. Ao criar o relevo, o resultado entra como modelo. Programe o desbaste e o acabamento apropriados, por exemplo Paralelo 3D, levando em conta o material inicial.

Photo V-Carve
Cria uma operação de linhas paralelas, com profundidade modulada pelos tons da foto. Confira a fresa em V, os perfis disponíveis, o espaçamento, o ângulo, a profundidade máxima e a inversão. Compare a foto com os sulcos na madeira. Veja a largura máxima prevista, a faixa de material que sobra entre linhas e os alertas sobre sobreposição ou segmentos curtos. Ao editar uma operação com os dados de imagem preservados, reveja os ajustes no próprio painel da foto.

Vetorizar desenho
Em Logo ou desenho, ajuste o limiar, a inversão e a remoção de manchas. Use Bordas para regiões fechadas com furos, próprias para Entalhe em V. Para uma assinatura ou um traço grosso, experimente Linha central e confira as pontas e os cruzamentos. A sobreposição serve para comparar. Só a saída escolhida entra no projeto.

Na preparação de fotos, compare os métodos disponíveis, incluindo o contraste local com OpenCV. Confira os contornos e furos antes de confirmar. Reduzir a malha ou remover regiões pequenas pode apagar detalhes na escala final. Os vetores confirmados entram diretamente nos seletores do aplicativo.

Guia de imagens    https://app.oficinacam.com/manual.html#preparacao-imagens
Entalhe em V       https://app.oficinacam.com/manual.html#entalhe-v
Gravação em Linha  https://app.oficinacam.com/manual.html#gravacao-linha
Photo V-Carve      https://app.oficinacam.com/manual.html#photo-vcarve

MONTAGEM, BLOCO E ZERO G54

- Revise os ângulos X, Y e Z em relação ao modelo importado. A rotação da câmera muda apenas a vista. Aplicar uma nova orientação altera a montagem e pode invalidar percursos.
- Margem X e Margem Y acrescentam material nos dois lados de cada eixo. A margem superior acrescenta material acima do modelo. A inferior mantém apoio abaixo dele. Confira se a referência inferior escolhida é a base do modelo ou do bloco.
- Use um dos nove pontos do topo ou da base para posicionar o zero. Confira o plano Z, a direção positiva de X no G54 e a posição de Y. Há referências pelo modelo, pelo bloco e coordenadas personalizadas.
- Em Configuração → Fixadores, represente grampos, batentes e apoios com caixas e cilindros. Informe o centro XY, o Z da base, as dimensões e a folga adicional. A rotação em Z se aplica às caixas. Use vários volumes para representar uma fixação composta.
- Arrastar um fixador na vista desloca XY. Confira a altura numérica, inclusive a parte que interfere com a haste ou o porta-ferramenta. Recalcule depois de alterar a montagem. Uma colisão detectada com fixador bloqueia a exportação.

Bloco e zero    https://app.oficinacam.com/manual.html#bloco-origem
Fixadores       https://app.oficinacam.com/manual.html#fixadores

FERRAMENTAS, MATERIAIS E MÁQUINA

A biblioteca oferece fresa de topo reto, esférica, cônica de ponta esférica, fresa em V e broca. A biblioteca inicial inclui T1 de topo reto Ø4 mm, T2 esférica Ø4 mm, T3 cônica esférica de ponta R0,5 mm, brocas Ø3, Ø5, Ø6 e Ø8 mm e fresas em V de 30°, 60° e 90°. Verifique seus cadastros, pois a biblioteca local é editável.

Para a cônica esférica, informe o diâmetro da ponta e o ângulo de um lado em relação ao eixo Z. Uma ponta R0,5 mm corresponde a Ø1 mm. Um cone de 10° no total tem 5° de cada lado. Para a fresa em V, informe o ângulo total entre as faces, o diâmetro da ponta, o máximo de corte e o comprimento útil. Use zero para uma ponta aguda e um valor positivo para a ponta plana. A profundidade é limitada pela geometria e pelo comprimento de corte.

Diferencie o corte útil do comprimento livre abaixo da pinça. Informe também o diâmetro da haste. Na máquina, preencha o diâmetro e o comprimento do porta-ferramenta. A análise de alcance indica amostras acessíveis em verde, obstáculos em vermelho e resultados inconclusivos em âmbar. Uma região acessível ainda pode conter material sem usinar. Faça também a verificação do percurso completo e da fixação.

Os presets associam ferramenta, material e operação. Em Aplicar nesta operação, o aplicativo copia o perfil compatível. Alterar a biblioteca depois preserva os parâmetros já salvos na operação. Avanço por dente, avanço, número de arestas, rotação e velocidade de corte Vc estão vinculados. A Vc calculada pelo diâmetro informado pode diferir da velocidade no ponto de contato de uma fresa cônica. Confira valores iniciais com os dados da ferramenta e da máquina.

Em Configuração → Máquina, aplique o cadastro ao projeto. O perfil inicial usa 3.000 mm/min e aceleração de 150 mm/s². Ajuste rápidos, limites de eixo, desaceleração em cantos e espera de troca conforme a máquina. Mudar somente os limites de movimento atualiza a estimativa. Alterar a geometria do porta-ferramenta exige revisar as verificações de passagem.

A estimativa considera aceleração e frenagem, retas, arcos, cantos, rápidos e as pausas programadas. A espera de troca manual entra no tempo quando há troca e duração configurada. O deslocamento antes do início do programa depende da posição real da máquina e fica fora da conta. A velocidade de reprodução da simulação não muda a duração calculada.

Ferramentas    https://app.oficinacam.com/manual.html#ferramentas
Presets        https://app.oficinacam.com/manual.html#presets
Máquinas       https://app.oficinacam.com/manual.html#maquinas

OPERAÇÕES E ESTRATÉGIAS

Faceamento
Planeje as passadas no topo do bloco. Extensões em X e Y e camadas extras precisam de espaço para toda a ferramenta. Confira o material a remover e a proximidade dos fixadores.

Desbaste 2D e Desbaste 3D
Ambos oferecem Passadas → Estratégia de desbaste. Comece com o desbaste comum, que é o padrão. As demais opções são experimentais.

- Desbaste comum usa passadas convencionais conforme o passo lateral e os limites de profundidade.
- Adaptativo procura controlar o engajamento radial da fresa de topo reto. Verifique a carga, a hélice de entrada e o espaço disponível em cada região.
- Trocoidal procura aplicar movimentos cíclicos em passagens que comportem a varredura da fresa.
- Adaptativo + trocoidal automático escolhe o movimento conforme a região. O resumo pode mostrar zero ciclos trocoidais quando o adaptativo atende ao percurso.

Nas estratégias experimentais, Movimento no Mach3 oferece Híbrido, G61 e G64. O híbrido usa movimento contínuo nos trechos validados e parada exata nos pontos críticos. G61 favorece a precisão de parada e pode aumentar o tempo. G64 favorece a velocidade, com arredondamentos que dependem do controlador. O cálculo limita o engajamento geométrico. A carga real também depende da montagem, da ferramenta, do material e da resposta da máquina.

No Desbaste 2D, confira a seleção de faces, cavidades, ilhas e perfis fechados. A referência Operação anterior usa o menor Z de corte da antecessora, mesmo se estiver desmarcada. Um ponto profundo não comprova que a área inteira esteja livre. Se a antecessora estiver pendente, recalcule-a. Para várias camadas, revise a altura inferior e a descida máxima.

No Desbaste 3D, revise camadas principais, passos intermediários de parede e entrada helicoidal. Onde a passagem no material já removido estiver comprovada, o desbaste comum pode usar uma elevação de 0,3 mm, movimento XY em rápido e retorno em avanço de mergulho. Nos cantos, o avanço pode variar de 60% a 100% do nominal. Essas regras preservam o Z seguro das transições necessárias.

Quando disponível, Usar estoque das operações anteriores estima a sobra a partir das trajetórias e ferramentas anteriores, inclusive de operações desmarcadas. Use essa hipótese somente se os cortes correspondentes tiverem sido feitos. Confira os resíduos na simulação e recalcule as dependências após editar ou reordenar o programa.

Contorno 2D
Selecione uma silhueta ou perfis fechados compatíveis. Confira lado interno ou externo, compensação, rampas, profundidades e pontes de fixação. Interna refere-se ao interior da projeção inteira. Para seguir apenas um furo, selecione o perfil correspondente. No STEP, confira as curvas originais e os limites paralelos ao plano de trabalho.

Paralelo 3D
O ângulo de 0° segue X do G54, 90° segue Y e 45° gera diagonais. O passo lateral é perpendicular às linhas. Use Múltiplas camadas e defina a descida máxima quando for necessário trabalhar por níveis. Semicírculos tangentes e ligações locais exigem espaço para a fresa inteira. Onde a verificação falhar, o movimento conserva a ligação adequada ou a retração. O ajuste de curvas e a suavização respeitam a tolerância configurada e podem conservar segmentos retos.

Contorno 3D em Z e Crista Constante
Estas operações experimentais usam fresa esférica. Selecione a região e confirme o desbaste anterior somente depois de verificar a sobra. Use o contorno em Z para paredes e a crista constante para controlar a altura de crista prevista. Revise inclinações, trechos omitidos e cobertura do acabamento.

Furação
Use a detecção de furos compatíveis em STEP, centros circulares ou posições XY. Uma operação compartilha a broca, a altura de entrada e a profundidade da ponta. Confira o comprimento da ponta antes de definir um furo cego ou passante. Na furação por incrementos com retração completa, a broca volta acima da abertura entre mergulhos.

Entalhe em V, Gravação em Linha e Photo V-Carve
No Entalhe em V, selecione regiões fechadas e confira furos e ilhas. A fresa aprofunda nas partes largas e sobe nas estreitas. Confira as sobras indicadas quando a ponta plana não cabe ou a profundidade máxima limita o corte. Para seguir o centro de linhas abertas, conjuntos de traços ou caminhos fechados, use Gravação em Linha pelo menu junto de Entalhe em V. Confira as ligações em altura segura entre traços separados. Para a gravação tonal de uma foto, use a aba Photo V-Carve em Importar imagem.

Desbaste 2D    https://app.oficinacam.com/manual.html#desbaste-2d
Desbaste 3D    https://app.oficinacam.com/manual.html#adaptativo-3d
Geometria      https://app.oficinacam.com/manual.html#geometria
Alturas        https://app.oficinacam.com/manual.html#alturas

SIMULAR E INSPECIONAR

Arraste com o botão esquerdo para girar e com o direito para deslocar. A roda controla o zoom. O cubo de orientação permite escolher vistas. Em Configurações do aplicativo → SpaceMouse, confira a conexão com o driver local 3DxWare. O navegador pode exigir que você clique em Conectar.

Marque as operações na ordem de execução e abra Simular. A remoção é acumulada. Use reproduzir, pausar, reiniciar e ir ao final. É possível mover o painel de progresso e escolher 1×, 10×, 50× ou 200×. Ative Mostrar percursos para conferir entradas em vermelho, corte em verde e rápidos ou trechos fora do bloco em amarelo.

Inspecionar acabamento seleciona a malha de acabamento, a vista do material simulado e a luz rasante. Oculta a ferramenta, os percursos e os limites Z. Compare o espaçamento XY indicado com o menor detalhe a conferir. A malha pode omitir detalhes pequenos.

A aparência do bloco pode ser padrão, nogueira, carvalho, pinus, ipê, peroba, MDF, compensado, alumínio, grafite ou aço. A troca de aparência afeta a visualização. Ajuste os parâmetros de corte separadamente nos presets da ferramenta.

PÓS-PROCESSAR E CONFERIR O G-CODE

O programa admite até 20 operações. Use as setas da árvore para reordenar. O tempo no rodapé inclui as operações salvas, mesmo desmarcadas. Com cálculos pendentes, o total é parcial. A simulação e a exportação usam as operações marcadas na ordem da árvore.

Em Pós-processar, confira o controlador do projeto. As opções incluem Mach3, Mach4, GRBL 1.1, LinuxCNC, FluidNC, DDCS 3.1, DDCS 4.1, DDCS Expert, MASSO G3 e Estlcam. A saída usa milímetros. Confira o zero da peça e a compatibilidade de cada movimento.

Em XYZ, marque “Um arquivo por ferramenta” no Mach3 ou Mach4. No DDCS 4.1 e nos demais pós de ferramenta única, mantenha a troca de ferramenta desativada. Operações consecutivas com a mesma ferramenta e geometria ficam juntas. T1 → T2 → T1 gera três programas numerados. Veja a prévia de cada arquivo. O navegador baixa um ZIP e o desktop permite escolher uma pasta. Execute na ordem numérica, conferindo a ferramenta, a origem e o zero da ponta antes de cada programa. A separação automática não se aplica aos programas rotativos.

- Mach3 (.tap) é a seleção inicial. A primeira ferramenta deve estar montada e zerada corretamente. A seleção T inicial não solicita M6. Para trocar, confira a retração, a parada do spindle e o comando Tn M6. Verifique a configuração de troca, os macros M6 e o plugin da controladora. Preserve XY e restabeleça a referência Z da ponta no mesmo G54. Confira os modos G61 e G64 no arquivo.
- GRBL 1.1 (.nc) exige a mesma ferramenta física e o mesmo T por arquivo. Execute os arquivos numerados na ordem indicada. Troque e zere a ferramenta entre programas.
- Estlcam usa uma ferramenta por padrão. Em sequências XYZ compatíveis, escolha M6 Tn para a versão 12 ou M6 (Tn) para a antiga. Confira o zero da ponta e o retorno na pausa M00. Nunca eleve a fresa rabo de andorinha dentro do canal.
- LinuxCNC (.ngc) e FluidNC (.nc) usam por padrão uma ferramenta por arquivo, sem comandos de refrigeração. No XYZ, aceitam G54 a G59 e G59.1, G59.2 e G59.3. Confira o firmware do FluidNC. A referência consultada foi a versão 4.1.1.
- Use M0 apenas com ferramentas pré-ajustadas ao mesmo comprimento. Como alternativa, habilite Tn M6 apenas para operações XYZ já adicionadas em uma única configuração sem rotativo. No LinuxCNC, confira a tabela de ferramentas e a compensação G43 Hn após M6. No FluidNC, exija uma macro ou trocador configurado que preserve ou ajuste o comprimento e retorne em segurança. Sem configuração ou com a ferramenta já ativa, M6 pode prosseguir sem pausa.
- Com saídas de refrigeração configuradas, M7 usa névoa e M8 usa fluido. M9 desliga a refrigeração antes da parada.
- Nos dois perfis o rotativo mantém G54. Confira o giro livre e o curso angular de A. No LinuxCNC, use WRAPPED_ROTARY = 0 e eixo sem trava de indexação. Na indexação 3+1 e na interpolação simultânea G93, o LinuxCNC usa G61.1. No XYZ contínuo, usa G64 P… Q0 com tolerância limitada. O FluidNC sincroniza as paradas protegidas com G4 P0.

A simulação representa a remoção por cima da peça. Rebaixos inacessíveis em três eixos podem exigir outra montagem. Revise fixação, comprimento livre, limites da máquina, entradas, retrações, zero e G-code. Verificações de software não garantem o comportamento da CNC física.

Simulação      https://app.oficinacam.com/manual.html#simulacao
G-code         https://app.oficinacam.com/manual.html#gcode
Troca manual   https://app.oficinacam.com/manual.html#gcode-troca

PROJETOS, RECUPERAÇÃO E BACKUP

Use + junto das abas de projeto para abrir um trabalho novo. Cada aba mantém seu modelo, montagem, operações, rascunho, cálculos, destino de gravação e cópia de recuperação. Aguarde ou cancele um processamento antes de alternar abas. Ao fechar com ×, confira se há alterações a salvar.

Salvar projeto grava o .ofcam. O nome interno do projeto e o nome do arquivo podem ser diferentes. Salvar projeto como permite escolher outra cópia. O arquivo inclui geometria, montagem, fixadores, operações, seleções, parâmetros de ferramenta, máquina aplicada e pós-processador. Dependendo da origem, incorpora o STEP, os vetores ou dados editáveis de imagem. Uma malha antiga pode não conter a imagem original. Ao reabrir, use Recalcular operações. Os percursos e a remoção simulada são reconstruídos.

Depois de abrir um projeto ou fazer a primeira gravação, alterações acionam o salvamento automático. Com acesso persistente autorizado, o aplicativo atualiza o arquivo. Em outros casos, mantém uma cópia local de recuperação. Confira a indicação abaixo da árvore. Limpar os dados do navegador pode apagar a recuperação.

Em Configurações do aplicativo, exporte as bibliotecas de ferramentas, máquinas e presets, o idioma e a preferência de inicialização para JSON. A importação apresenta uma prévia e substitui as bibliotecas locais ao confirmar. Faça um backup do destino primeiro. Transfira o .ofcam separadamente. O JSON de configurações não leva modelos, cópias de recuperação, permissões de arquivos nem credenciais MCP.

DESKTOP, INTEGRAÇÕES E PRIVACIDADE

O processamento de modelos, imagens, percursos e G-code é local. A versão web busca os arquivos do aplicativo e componentes sob demanda. O HTML portátil e o desktop funcionam offline para os cálculos. Os formulários opcionais de Ajuda e a busca por atualizações usam a rede.

- Windows x64 oferece EXE e MSI. macOS oferece DMG para Intel e Apple Silicon. Linux x64 oferece AppImage e DEB. Baixe pelo repositório oficial e confira SHA256SUMS.txt.
- O botão de versão do desktop permite conferir e aplicar uma atualização assinada. Salve os trabalhos antes de atualizar. A publicação da web e a atualização do desktop são independentes.
- No desktop, vincule um corpo do SolidCraft pela opção de importação. Uma atualização pode invalidar percursos e exigir revisão das seleções. O modelo incorporado continua disponível com o SolidCraft fechado.
- O servidor MCP local do desktop vem desligado. A permissão de alterar projetos é separada. Proteja a chave de acesso e reveja o serviço de IA escolhido antes de compartilhar dados. O MCP do aplicativo não controla a máquina CNC.

SolidCraft    https://app.oficinacam.com/manual.html#solidcraft-desktop
MCP           https://app.oficinacam.com/manual.html#mcp-desktop

USO LOCAL A PARTIR DO CÓDIGO-FONTE

Com Git e Node.js 24 instalados, execute em um terminal

    git clone https://github.com/gitalexcampos/oficina-cam.git
    cd oficina-cam
    npm ci
    npm start

Abra http://127.0.0.1:4173 e use Ctrl+C para encerrar o servidor. Os módulos editáveis ficam em src/. O repositório já inclui o CAM Core compilado em WebAssembly. Se alterar o código Rust desse núcleo, consulte cam-core/README.md para recompilá-lo.

Para gerar o HTML portátil e os oito manuais, execute na raiz após npm ci

    npm run portable
    npm run manual

Abra portable-output/Oficina-CAM.html. Para consultar o manual em português offline, abra portable-output/manual.html diretamente. Os outros idiomas usam manual-en.html, manual-es.html, manual-de.html, manual-it.html, manual-fr.html, manual-tr.html e manual-pl.html. O link Ajuda → Documentação da versão de navegador usa o endereço online.

Para testar e gerar a distribuição web completa

    npm test
    npm run build

Use a pasta site/ inteira em um servidor. Ela inclui os oito manuais, os componentes CAD, OpenCV, os arquivos auxiliares e as licenças. Para o desktop, instale também Rust e os pré-requisitos do Tauri. Use npm run desktop:dev para desenvolvimento e npm run desktop:build para compilar os pacotes.

Consulte README.md na raiz para mais detalhes sobre compilação, testes, assinaturas e licenças. O código original e a documentação usam a licença MIT. Os componentes de terceiros mantêm suas próprias licenças.
