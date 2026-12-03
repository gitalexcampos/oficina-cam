# Oficina CAM

CAM no navegador para fresadoras CNC de **3 eixos XYZ**, com importação de STL, programação de operações, simulação de remoção de material e exportação de G-code para **Mach3**.

**Versão 0.70 · protótipo em desenvolvimento**

[Abrir o aplicativo](https://gitalexcampos.github.io/oficina-cam/) · [Código-fonte](https://github.com/gitalexcampos/oficina-cam) · [Manual detalhado](README.txt)

O aplicativo processa os modelos no próprio navegador. Não precisa de servidor de cálculo nem de envio do STL para um serviço externo. Também pode ser usado como um único arquivo HTML portátil.

## Referências de corte nos presets e painel compacto (0.70)

O cadastro de presets inclui **Avanço por dente · mm/dente** e **Velocidade de corte Vc · m/min** em cada perfil de operação. Os cálculos usam o diâmetro e o número de cortes da fresa vinculada. Editar avanço por dente recalcula o avanço; editar Vc recalcula RPM e avanço, mantendo o valor por dente. Editar RPM também mantém o avanço por dente; editar avanço recalcula a indicação por dente.

**Aplicar nesta operação** substitui avanço e RPM pelos valores salvos no perfil correspondente, atualizando também as indicações por dente e Vc da operação. Salvar ou consultar um preset conserva os parâmetros do projeto e da biblioteca de ferramentas. Perfis existentes e backups continuam compatíveis; as referências são reconstruídas dos dados salvos. O primeiro conjunto de um novo material continua sendo replicado para as outras operações.

O bloco inferior da operação usa menos altura: nome e número da ferramenta ficam numa linha, com os botões de cálculo e de adicionar/atualizar lado a lado.

## Velocidade de corte Vc (0.69)

**Velocidade de corte Vc · m/min** aparece nas ferramentas das operações e da biblioteca. É uma referência calculada por **π × diâmetro em mm × RPM ÷ 1000**, conforme a [fórmula de fresamento da Sandvik Coromant](https://www.sandvik.coromant.com/en-gb/knowledge/machining-formulas-definitions/milling-formulas-definitions). Editar Vc recalcula o RPM e o avanço, mantendo o avanço por dente. Editar o RPM atualiza Vc e o avanço; editar o diâmetro atualiza Vc, mantendo RPM e avanço.

A referência usa o diâmetro informado: o nominal na fresa esférica e o da ponta na cônica. O diâmetro efetivo de contato pode variar durante o corte. Carregar projetos, ferramentas ou presets deriva Vc dos parâmetros recebidos, sem substituir seus valores gravados.

## Avanço por dente e acabamento paralelo (0.68)

**Avanço por dente · mm/dente** aparece nos dados da ferramenta de cada operação e no cadastro da biblioteca. O valor é calculado por **avanço ÷ (rotação × número de cortes)**. Editar o avanço por dente recalcula o avanço em mm/min; editar o avanço recalcula o valor por dente. Ao mudar a rotação ou o número de cortes, o programa mantém o avanço por dente e recalcula o avanço.

Abrir projetos, editar operações, escolher ferramentas ou aplicar presets calcula a indicação por dente a partir dos parâmetros recebidos, sem alterar os avanços gravados. O mergulho permanece independente.

Novas operações de **Paralelo 3D** começam com **Sobremetal = 0 mm**. Operações já salvas conservam o sobremetal programado.

## Edição da fresa e progresso do recálculo (0.67)

Ao editar uma operação adicionada, **Escolher da biblioteca** mantém a fresa selecionada quando seu cadastro ainda existe. Essa seleção apenas identifica a ferramenta: a geometria e os avanços continuam sendo os valores salvos na operação. Se o cadastro não estiver disponível neste navegador, o seletor fica vazio e os parâmetros do projeto são mantidos.

**Recalcular operações**, na árvore à esquerda, abre um popup com a operação atual, a barra de progresso, a contagem de operações processadas e a etapa do cálculo. **Cancelar recálculo** interrompe o trabalho e conserva os percursos concluídos. Ao terminar, o resultado ou os erros permanecem visíveis até clicar em **Fechar**.

## Ferramentas iniciais e presets da T3 (0.66)

Novas operações começam com a **T1 da biblioteca** aplicada; **Paralelo 3D** começa com a **T2**. O seletor em **Passadas** mostra o cadastro utilizado e os campos da ferramenta recebem seus valores atuais. Abrir um projeto ou editar uma operação salva conserva os parâmetros gravados no projeto, mesmo se a fresa não existir na biblioteca deste computador.

Os presets da **T3** recebem **avanço de 1.800 mm/min**, **mergulho de 333 mm/min** e **rotação de 18.000 rpm** em todos os materiais e operações. Passo lateral e descida máxima são mantidos. Essa atualização acontece uma vez nos cadastros existentes, preservando edições posteriores; novos presets padrão da T3 já começam preenchidos. Aplicar um preset continua sendo uma escolha explícita na operação atual.

## Reprodução no painel flutuante (0.65)

Os botões **Simular/Pausar** e **Reiniciar** ficam no cabeçalho do painel flutuante de progresso da simulação. Use **Simular** para reproduzir e **Pausar** para interromper no ponto atual. **Reiniciar** volta ao começo e recompõe o bloco. Arraste o painel pela alça; o botão de reposicionar continua separado do reinício da simulação. Velocidade, resultado final, qualidade e aparência do material permanecem no painel direito.

## Presets por material e operação (0.64)

Na biblioteca de presets, escolha a fresa e o material. Logo abaixo de **Nome do material**, selecione a **Operação** para editar **Passo lateral**, **Descida máxima**, **Avanço**, **Avanço por dente**, **Mergulho**, **Rotação** e **Vc**. Passo lateral e descida continuam em porcentagem do diâmetro; avanços usam mm/min e rotação usa rpm. O cadastro ficou compacto, sem textos explicativos permanentes ou prévia de aplicação.

Cada material guarda valores independentes para Faceamento, Desbaste em camadas, Desbaste Adaptativo 3D, Contornos 2D e Paralelo 3D. Presets existentes começam com uma cópia dos valores atuais em cada operação, preservando os ajustes já cadastrados. Novas fresas recebem os mesmos padrões de material usados anteriormente, inicialmente iguais nas cinco operações.

Use **Novo material** para criar um cadastro para a fresa escolhida. Os primeiros valores preenchidos são replicados para as outras operações; depois, cada conjunto pode ser ajustado separadamente. Trocar a operação no formulário conserva as edições ainda não salvas. **Salvar preset** grava os conjuntos do material, sem alterar uma usinagem já programada.

Em **Passadas → Presets para esta operação**, escolher um material e clicar em **Aplicar nesta operação** usa os valores cadastrados para o tipo da operação em edição. O mesmo vale ao aplicar pela biblioteca, mesmo que outro tipo esteja sendo consultado no cadastro. Apenas os campos usados por essa estratégia são aplicados, com os limites físicos existentes da ferramenta. As outras operações do projeto conservam seus parâmetros.

O backup JSON inclui todos os conjuntos e os materiais personalizados. Backups anteriores continuam abrindo e recebem as cópias por operação. As observações antigas permanecem nos dados e no backup, embora não ocupem espaço no formulário.

## Simulação e controles da operação (0.63)

Na aba **Passadas**, o seletor **Escolher da biblioteca** de ferramentas fica imediatamente acima de **Presets para esta operação**. Os dois quadros são compactos, com seletores e botões, sem explicações fixas ou tabela de prévia. Use **Biblioteca de presets** para consultar e editar os detalhes. As medidas, a geometria e os avanços da fresa continuam na aba **Ferramenta**. Ao abrir uma das bibliotecas por esses controles, **Voltar à operação** retorna a **Passadas**, mantendo os parâmetros em edição.

O painel de **progresso da simulação** aparece na parte inferior da vista 3D, com o controle para avançar ou recuar, o tempo, a posição da fresa e o volume removido. Arraste a alça do painel para outra posição dentro da vista. Com a alça em foco, as **setas** movem o painel; **Shift + setas** usa passos maiores, e **Home** ou o botão de reposicionar o devolve à parte inferior central. A posição é lembrada neste navegador, ajustada ao espaço disponível e preservada ao reabrir a simulação. Os botões de reproduzir/pausar e reiniciar ficam no cabeçalho desse painel flutuante. Velocidade, resultado final, qualidade e iluminação continuam no painel direito.

Em **Material do bloco**, escolha a aparência da remoção simulada:

| Aparência | Visualização |
|---|---|
| Padrão | Conserva a aparência usada anteriormente. |
| Madeira | Tons de madeira com veios presos às coordenadas da peça. |
| Grafite | Superfície escura e fosca. |
| Alumínio | Superfície metálica com reflexo moderado. |

A aparência escolhida acompanha o arquivo **.ofcam**. Trocar o material apenas redesenha o bloco: não recalcula nem modifica sua geometria, remoção, percursos, parâmetros de corte ou G-code. Essa escolha é independente dos presets de material das ferramentas. Os materiais são gerados localmente, sem baixar texturas; na visualização de compatibilidade, as cores são simplificadas. A opção **Modelo STL** continua exibindo o modelo de referência.

A aplicação dos **presets de grafite** também foi corrigida: cadastros com velocidades e demais parâmetros válidos podem ser aplicados diretamente na operação. As observações da referência são informativas. Presets gerados pela versão 0.62 que ainda correspondem à ferramenta e à referência recebem essa correção sem perder os valores editados; alterações reais na geometria da fresa ainda exigem revisão. A T3 usa os valores definidos na versão 0.66; outras fresas cônicas e ferramentas fora da faixa pesquisada continuam exigindo o preenchimento das velocidades manuais.

![Simulação de remoção de material no Oficina CAM com modelo de exemplo](screenshot-oficina-cam-simulation.jpg)

## Programação e revisão dos percursos (0.62)

Ao abrir **Gerenciar biblioteca** ou **Biblioteca de presets** pelos controles da operação em **Passadas**, use **Voltar à operação** para retornar a **Passadas**, mantendo os parâmetros que estava editando. Se houver alterações não salvas no preset, resolva essa confirmação antes de voltar. O botão aparece somente quando a biblioteca foi aberta a partir da operação.

Ao editar uma operação já adicionada, a aba **Passadas** mostra apenas o nome da estratégia atual. Seus parâmetros continuam editáveis; uma estratégia diferente começa pelo ícone correspondente na barra superior. O texto explicativo permanente da tolerância foi ocultado para deixar o painel mais compacto; o campo e a ajuda ao passar o mouse continuam disponíveis.

Novas operações de **Paralelo 3D** começam com a **T2** da biblioteca, inicialmente uma fresa de topo esférico Ø4 mm. As demais operações começam com a **T1**, inicialmente de topo reto Ø4 mm. Operações salvas e os parâmetros de uma edição em andamento conservam suas próprias ferramentas.

A simulação continua iniciando com os percursos ocultos para facilitar a inspeção do material. Ao fechá-la, o bloco, o STL e a vista anteriores são restaurados, e os percursos das operações marcadas na árvore voltam a aparecer.

![Área de trabalho do Oficina CAM com modelo de exemplo e árvore de operações](screenshot-oficina-cam-workspace.jpg)

### Grafite com fresas de metal duro

O quinto material, **Grafite**, é acrescentado às ferramentas cadastradas sem substituir os quatro presets existentes. As sugestões para duas arestas são pontos de partida adaptados; o anúncio **55 HRC** não identifica uma geometria ou um revestimento específico para grafite.

| Ferramenta Ø4, dois cortes | Avanço sugerido | Rotação | Mergulho provisório |
|---|---:|---:|---:|
| Topo reto | 1.080 mm/min | 18.000 RPM | 150 mm/min |
| Esférica | 720 mm/min | 18.000 RPM | 100 mm/min |

As referências são as famílias [MOLDINO GSR/GSL/GXR, página A461](https://data.moldino.com/catalog_pdf/mdctlg25-26_endmill.pdf#page=462) e [GBR/GBL/GXB, página A445](https://data.moldino.com/catalog_pdf/mdctlg25-26_endmill.pdf#page=446). O app reduz a carga por dente derivada do menor avanço tabelado e adapta RPM aos limites da máquina. Interpola apenas entre Ø2 e Ø8 mm; essas adaptações e o mergulho não são recomendações do fabricante para a sua fresa.

Os percentuais iniciais de 150% de descida e 25% de passo lateral são os padrões escolhidos para a biblioteca, e não as condições dessas tabelas. A referência da reta usa descida de 50% e lateral de 5%; a da esférica, 10% e 30%. As observações sobre essas condições são informativas e não impedem a aplicação: com os parâmetros válidos, selecione **Grafite** e clique em **Aplicar nesta operação**. Confira grau do grafite, ferramenta, montagem e captação do pó. A T3 usa os valores solicitados na versão 0.66. Outras fresas cônicas e ferramentas fora da faixa pesquisada recebem o cadastro de Grafite com velocidades em branco para preenchimento manual, pois não há referência compatível confirmada; preencha e salve esses valores antes de aplicar. A correção da versão 0.63 remove a antiga trava da referência nos presets gerados com parâmetros válidos e ferramenta correspondente, sem substituir os ajustes salvos. Uma mudança real na geometria ou montagem da fresa continua exigindo revisão do preset. Nenhuma operação recebe esses valores automaticamente.

## Início do trabalho, STL e navegação (0.61)

Ao abrir o aplicativo, a janela **Como deseja começar?** oferece três opções:

1. **Começar sem salvar** entra no espaço de trabalho com o modelo de exemplo. Importe o STL e salve o projeto quando desejar; **Esc** também escolhe esse caminho.
2. **Criar e salvar um projeto** pede um nome e inicia a gravação do `.ofcam`. Cancelar a gravação mantém o nome e a janela, para escolher como continuar.
3. **Recuperar cópia local** restaura o backup disponível neste navegador e endereço. A recuperação depende de uma escolha explícita; se não houver cópia, a opção fica indisponível.

No painel aberto ao clicar no **modelo** da árvore, **Exportar STL** baixa a malha incorporada ao projeto em STL binário. O arquivo contém a geometria anterior à orientação CAM, nas coordenadas já normalizadas pelo aplicativo, em milímetros e precisão Float32. Bloco, margens, zero G54 e percursos não fazem parte desse arquivo. Se você tiver usado **Atualizar modelo**, a exportação usa a malha atualizada que está no projeto. Para preservar também a programação e a montagem, continue usando `.ofcam`.

A legenda de cores fica fixa no canto inferior esquerdo da vista 3D enquanto a câmera gira.

### SpaceMouse com o driver oficial

A navegação por SpaceMouse usa o **3DconnexionJS**, SDK oficial da 3Dconnexion, e o serviço local do **3DxWare**. No Windows, instale **3DxWare 10.8.12 ou posterior** e mantenha o driver em execução. O SDK é distribuído pela [3Dconnexion](https://www.npmjs.com/package/@3dconnexion/3dconnexionjs); o [driver oficial](https://3dconnexion.com/us/drivers/) é instalado separadamente.

Conecte o dispositivo e use o botão de conexão **SpaceMouse** na vista 3D. A conexão começa somente por esse comando. Se o navegador pedir acesso à rede local, permita a comunicação com o serviço 3Dconnexion instalado no computador. O controle atua na câmera; a orientação CAM, o bloco, o zero e os percursos permanecem como foram programados. Os controles normais de mouse continuam disponíveis.

O código do SDK acompanha o aplicativo, inclusive no HTML portátil, sem baixar dependências durante o uso. O funcionamento do SpaceMouse depende do driver local e das permissões do navegador. A integração foi verificada por testes automatizados de conexão e câmera; **não foi validada com um SpaceMouse físico**. Se a conexão falhar, confira o driver e a mensagem do botão antes de tentar novamente.

O SDK e suas dependências mantêm os termos de terceiros em [3dconnexion-LICENSE.txt](dist/3dconnexion-LICENSE.txt), também incorporados ao HTML portátil e disponíveis nos detalhes do SpaceMouse. O protocolo de integração com o serviço local é descrito no [fórum oficial da 3Dconnexion](https://forum.3dconnexion.com/viewtopic.php?t=39679).

## Projeto com STL incorporado e identidade visual (0.60)

**Para continuar em outro computador, leve apenas o arquivo `.ofcam`.** Salvar projeto já incorpora todos os triângulos da malha STL, além da orientação, montagem, operações, seleções e fresas de cada operação. Abra esse arquivo por **Abrir projeto**: a abertura usa a geometria incorporada, sem consultar o STL externo e sem depender de cache ou de arquivos do computador anterior. Os percursos precisam ser recalculados após abrir.

**Atualizar modelo** é opcional: use-o quando quiser conferir uma nova versão do STL no disco. Somente esse comando procura o arquivo vinculado e, se não conseguir acessá-lo, permite selecionar o STL atualizado. Após atualizar e revisar o trabalho, salve novamente o `.ofcam` para incorporar a nova geometria.

O aplicativo também ganhou um logotipo e um ícone de aba em SVG. Ambos estão incorporados ao aplicativo e funcionam offline, inclusive na versão HTML portátil.

## Presets por ferramenta (0.59)

O botão **Presets** na barra superior abre a biblioteca. Ela também está na aba **Presets** de Ferramentas e no botão **Biblioteca de presets** do quadro **Presets para esta operação**, na aba **Passadas**. Cada fresa cadastrada recebe cinco materiais iniciais: alumínio, MDF/Pinus/madeira macia, compensado/madeira média, madeira dura e grafite. É possível acrescentar materiais personalizados. Cada material guarda seus próprios parâmetros por operação.

Os percentuais iniciais solicitados são **150% do diâmetro para descida máxima** e **25% para passo lateral**. Para Ø4, isso corresponde a **6 mm e 1 mm**; para a cônica com ponta Ø1, **1,5 mm e 0,25 mm**. Na cônica, usa-se o diâmetro da ponta. Escolha a operação no cadastro, edite os cinco parâmetros e clique em **Salvar preset**. A biblioteca mantém esses dados no navegador. **Exportar/Importar presets .json** permite backup e transferência; leve também a biblioteca de ferramentas, que contém os IDs dos cadastros vinculados. A importação pede confirmação antes de substituir presets correspondentes.

**Salvar não aplica.** Na aba **Passadas** da operação, selecione o material no quadro **Presets para esta operação** e clique em **Aplicar nesta operação**. O botão usa o conjunto salvo para aquela fresa, material e tipo de operação e deixa seu percurso pendente. Outras operações e os parâmetros numéricos originais da biblioteca de ferramentas permanecem iguais. Projetos antigos conservam seus parâmetros; quando não há vínculo registrado, o app só reconhece uma correspondência física única na biblioteca. Caso contrário, aplique a fresa cadastrada antes de usar seus presets.

A descida só é aplicada em desbastes por camadas e respeita o corte útil/comprimento livre, limitando o percentual quando necessário. Faceamento continua no topo do bloco; Paralelo 3D e Contornos 2D recebem velocidades e espaçamento lateral, sem criar camadas em Z. Hélice e rampa permanecem como configuradas. A subida intermediária é preservada, inclusive zero para desativá-la; apenas é ajustada se não couber na nova camada.

As velocidades iniciais consideram **diâmetro, número de cortes e material**, sem redução automática pelo comprimento livre. Esses valores são copiados para todas as operações na criação do material e podem ser editados separadamente depois. Limites usados: **3.000 mm/min** para avanço/mergulho e **24.000 RPM**. Quando necessário, avanço e RPM iniciais são reduzidos juntos para preservar a carga por dente. Confira a rotação mínima real do spindle; ela não foi informada.

Exemplos das referências automáticas, duas arestas (avanço em mm/min). A T3 usa os valores definidos pelo usuário na versão 0.66 em todos os materiais:

| Material | Reta/esférica Ø4 | Cônica ponta Ø1 |
|---|---:|---:|
| MDF / Pinus / macia | 2400 · 20000 RPM | 1440 · 18000 RPM |
| Compensado / média | 2160 · 18000 RPM | 1260 · 18000 RPM |
| Madeira dura | 1920 · 16000 RPM | 1080 · 18000 RPM |
| Alumínio 6061 | 640 · 16000 RPM | Velocidades manuais |

**Restaurar avanços e RPM** carrega as velocidades de referência somente para a operação selecionada no formulário, preservando os percentuais. O comando depende de uma referência disponível para o material e só grava após Salvar. Alterar a geometria, número de cortes ou montagem da fresa sinaliza os presets para revisão; não sobrescreve os ajustes salvos. Revise e salve antes de aplicar novamente. Presets órfãos importados são preservados até que o cadastro da ferramenta correspondente seja importado.

As referências automáticas cobrem Ø2–8 mm para retas/esféricas e ponta Ø0,5–2 mm, duas arestas e até 10° por lado para cônicas. Com exceção da T3 configurada pelo usuário, ferramentas fora da referência e cônicas em alumínio recebem velocidades vazias para preenchimento manual.

A carga por dente parte da [Mekanika](https://www.mekanika.io/en/blog/cnc-milling/cnc-feeds-speeds-explained); a referência de ponta Ø1 vem da [Amana](https://www.amanatool.com/pub/media/productattachments/ZrN-3D-Profiling-Feed-Chip-Load-Chart-v9.pdf), com condições de aplicação da [Sienci](https://resources.sienci.com/view/cnc-feeds-speeds/?print=print). Interpolação por diâmetro e RPM são adaptações do app. **150%/25% são os padrões escolhidos pelo usuário, não uma receita universal de fabricante.** O algoritmo por contornos não garante engajamento constante; esses percentuais não garantem máximo desempenho. Confirme os valores no conjunto ferramenta, montagem, máquina e material. Não há tabela específica validada para Ipê/Jatobá/Roxinho com essas fresas.

## Recursos

- Importação de STL binário e ASCII, exportação da malha incorporada em STL binário, orientação da peça e configuração do bloco com margens independentes em X, Y, topo e base.
- Dimensões do STL orientado e do bloco em X × Y × Z no canto superior esquerdo da vista 3D, inclusive durante a simulação.
- Ponto zero G54 selecionável nos cantos, meios das bordas ou centro do bloco, com ajuste da direção dos eixos.
- Faceamento, Desbaste em camadas, Desbaste Adaptativo 3D, Contornos 2D e Paralelo 3D.
- Resolução adaptativa por tolerância em todas as operações, com tolerância e malha de apoio ajustáveis.
- Limites superior e inferior em Z; restrição da região XY pela silhueta, por uma ou mais faces planas ou curvas, ou pelas aberturas de cavidades.
- Fresas de topo reto, topo esférico e cônicas com ponta esférica; biblioteca de ferramentas com importação e exportação em JSON.
- Sequência de operações na árvore lateral, simulação acumulada e exportação de um programa `.tap` com pausas para troca manual de ferramenta.
- Estimativa de usinagem em horas, minutos e segundos em cada operação e no canto inferior direito, com subtotal quando há percursos pendentes.
- Edição da montagem após criar operações, com destaque dos percursos pendentes, recálculo com progresso e atualização individual pelo menu de contexto.
- Projetos portáteis `.ofcam` com geometria do STL, montagem, operações, fresas e rascunho; salvamento automático após a primeira gravação e verificação de alterações no STL vinculado.
- Simulação com níveis de qualidade, inspeção do acabamento e cores de percurso: vermelho para entradas, verde para cortes e amarelo para deslocamentos externos e rápidos.
- Dicas de ajuda nos campos e comandos, com pequenos desenhos para explicar ajustes de geometria e usinagem.

O **Desbaste Adaptativo 3D** atual trabalha com contornos em camadas, entrada helicoidal em cavidades quando possível e passes intermediários de baixo para cima. O nome identifica essa estratégia do aplicativo: ela não implementa controle industrial de engajamento constante da fresa. O contato com o material pode aumentar em cantos e ligações.

O **Faceamento** passa somente sobre o topo do bloco, sem descida, remoção de espessura ou sobremetal. Configure passo lateral, direção e extensão. A faixa de alturas deve incluir esse topo. Projetos antigos com faceamento são ajustados para esse comportamento e reabrem com recálculo pendente.

Na árvore à esquerda, marque as caixas das operações para mostrar seus percursos e incluí-las na simulação e no G-code, sempre na ordem da árvore. A seleção é salva no `.ofcam`; operações novas e projetos antigos começam marcados. Operações desmarcadas não são simuladas nem exportadas. Se uma operação marcada estiver pendente, recalcule antes de simular ou exportar.

A simulação começa com os percursos ocultos. Use **Mostrar percursos** no painel direito para exibi-los. Ao fechar a simulação, o bloco e o STL originais, a câmera e os limites anteriores são restaurados; os percursos das operações marcadas voltam a aparecer. A remoção acumulada considera apenas as operações selecionadas, desde o bloco completo.

O botão **Calcular** da barra superior trabalha apenas com as operações adicionadas à árvore. Se a sequência estiver vazia, informa que não há operações para calcular. Para gerar o percurso de uma nova operação antes de adicioná-la, use **Calcular percurso** no painel da própria operação.

A estimativa aparece em cada item da árvore como **h min s** e no canto inferior direito como total de todas as operações salvas, inclusive as desmarcadas. Se houver percursos pendentes, mostra o subtotal calculado e a quantidade que falta calcular. Um percurso calculado ainda não adicionado, ou uma edição ainda não atualizada, aparece separadamente para não duplicar o total salvo. A estimativa usa os mesmos movimentos da simulação, avanços constantes e rápidos de 3000 mm/min; não inclui aceleração, pausas ou a duração da troca manual.

Clique no nome de uma operação para editar seus parâmetros. Seu tipo fica bloqueado; clique no ícone da estratégia na barra superior para iniciar outra operação. Ao fechar ou sair de uma operação com alterações pendentes, escolha **Adicionar/Atualizar operação**, **Não adicionar/Descartar alterações** ou **Continuar editando**. Uma operação ainda não calculada pode ser adicionada como pendente para calcular depois.

Em **Operação → Geometria**, use **Limitar por faces** para superfícies planas ou curvas, ou **Limitar por cavidade** para aberturas. Esses comandos pertencem à operação em edição. O painel permanece aberto durante a seleção; **Concluir**, **Esc** ou sair da aba encerra a seleção por clique e preserva os contornos. **Limpar todas as seleções** remove todas as faces e cavidades dessa operação, sem alterar as demais. O modo da área é mantido; em Faces ou Cavidades, escolha uma nova região antes de calcular.

**Limitar por faces** reúne triângulos conectados, tanto em faces planas quanto curvas, parando nas quinas conforme o **Ângulo de seleção**. Clique em várias superfícies para somá-las na mesma operação; clicar novamente numa região inteiramente selecionada a retira. O ângulo começa em **20°** e pode variar de **1° a 60°**: diminua se a cadeia incluir uma superfície vizinha, ou aumente se parar no meio da curva. Ajustar o ângulo afeta somente os próximos cliques, sem redefinir as regiões já escolhidas.

Ao **adicionar ou atualizar** uma operação, suas seleções ficam guardadas naquele item da árvore e o rascunho seguinte começa sem faces ou cavidades selecionadas. **Descartar** também limpa as seleções do rascunho, mantendo a versão salva da operação. Iniciar outra operação não copia a região anterior. Ao clicar em **Editar**, o aplicativo restaura somente as seleções daquela operação. O arquivo de projeto guarda esses limites junto aos respectivos parâmetros; eles não são uma seleção global da peça.

O STL contém triângulos, sem os nomes ou limites originais das faces CAD. Superfícies unidas por uma transição suave podem formar a mesma cadeia; confira o destaque antes de calcular. O limite é a **união das projeções XY** das regiões selecionadas, combinada com as alturas da operação e a proteção do modelo completo. A seleção não cria acesso a faces inferiores ou reentrâncias: a máquina continua trabalhando em três eixos, aproximando por cima. Regiões sem área na projeção XY não podem delimitar um percurso. Após reorientar a peça, partes da seleção podem deixar de ter projeção XY; nesse caso, a operação exige revisão da região antes do recálculo.

A partir da versão 0.54, o cálculo usa internamente a **silhueta das faces selecionadas vista por cima**, unindo as projeções e descartando as arestas internas da triangulação. Isso evita a fragmentação temporária das células que podia causar o erro “Malha da seleção muito complexa nesta célula” em uma superfície curva com muitos triângulos. Concavidades, furos da projeção e espaços entre regiões continuam excluídos; a silhueta não é um retângulo nem um contorno convexo envolvendo tudo. O destaque na vista continua mostrando as faces escolhidas. A profundidade permanece na aba **Alturas**, e a tolerância e o passo lateral programados são mantidos. Recalcule as operações para usar essa correção.

### Alterar a montagem e atualizar percursos

Em **Configuração**, você pode alterar a orientação da peça, as margens do bloco, a origem G54 e os sentidos dos eixos mesmo com operações salvas. A montagem continua compartilhada por toda a sequência: uma alteração invalida todos os percursos e a simulação anterior, preservando as operações, suas fresas e seus parâmetros. Referências automáticas acompanham as novas dimensões; confira também as alturas e posições personalizadas.

As operações pendentes aparecem com **contorno tracejado laranja** na árvore. O botão **Recalcular operações** aparece abaixo da lista somente quando há alguma operação pendente. Use-o para abrir o popup com a barra de progresso, a contagem processada e a mensagem da operação em cálculo. O resultado permanece no popup até clicar em **Fechar**. **Cancelar recálculo** interrompe o trabalho; as operações ainda não concluídas permanecem pendentes. O recálculo não começa automaticamente ao alterar a montagem.

Para atualizar apenas um percurso com os parâmetros salvos, clique com o botão direito na operação e escolha **Atualizar percurso**. Os menus também abrem pelo teclado com **Shift+F10** ou a tecla de menu de contexto. Ao aplicar uma nova orientação, o aplicativo tenta preservar as faces e cavidades reconhecidas. Se não puder confirmar alguma região, a operação recebe destaque de revisão: abra **Geometria**, confira a área e use **Confirmar região revisada** antes de recalcular. Simulação e exportação exigem percursos válidos para todas as operações marcadas.

## Movimento no Mach3

Todas as operações usam **velocidade contínua · G64**. O seletor de movimento não aparece na aba Passadas. Projetos antigos que usavam G61 são ajustados para G64 ao abrir; os percursos devem ser recalculados. Com G21 e G94, `F1500` significa **1500 mm/min**, equivalentes a **25 mm/s**. O pós usa comandos modais, sem repetir G1 e F desnecessariamente. No Desbaste Adaptativo 3D e nos Contornos 2D, trechos circulares em XY podem sair como G2/G3 (G17). O Paralelo 3D por tolerância também pode usar arcos nos planos ZX (G18, I/K) e YZ (G19, J/K). Os centros são incrementais (G91.1), e o pós retorna a G17 ao terminar a operação. A conversão respeita a tolerância e verifica o espaço da ferramenta; trechos sem verificação suficiente continuam em G1. As hélices permanecem segmentadas.

O G64 pode arredondar cantos segundo as configurações de CV, aceleração e controlador da máquina. A tolerância do CAM não configura essa suavização; o pós não emite `G64 P...`. A simulação geométrica acompanha o percurso programado e não prevê esses desvios nem o tempo real com acelerações. Confira o [manual do Mach3](https://www.machsupport.com/wp-content/uploads/2013/02/Mach3Mill_1.84.pdf) e as [notas oficiais de CV](https://www.machsupport.com/wp-content/uploads/2013/02/Mach3_CVSettings_v2.pdf). Valide o novo programa em teste no ar antes da usinagem.

## Resolução por tolerância

Todas as operações usam **resolução adaptativa por tolerância**, sem seletor de modo. Na aba Passadas, **Tolerância do percurso** e **Malha de apoio** continuam editáveis quando se aplicam à estratégia. A tolerância controla o refinamento geométrico e não muda o passo lateral. A malha de apoio ajuda a localizar regiões e limitar seleções. No faceamento, as passadas retas são calculadas diretamente.

Projetos antigos configurados com malha fixa são ajustados para o modo por tolerância ao abrir, preservando os valores de tolerância e malha de apoio disponíveis. Recalcule os percursos antes de simular ou exportar. As novas gravações usam sempre G64 e resolução por tolerância.

## Visualização do STL

A peça é mostrada como superfície sólida, com todos os triângulos do STL, profundidade e iluminação. A suavização das normais melhora a leitura do relevo preservando quinas; ela não modifica a geometria usada pelo cálculo nem a seleção. A renderização usa WebGL quando disponível e mantém uma alternativa em canvas sem omitir triângulos.

Na versão 0.43, Contornos 2D agrupa contornos próximos respeitando os offsets e aproxima o início de cada volta sem inverter o corte. Paralelo 3D preserva as linhas e o passo lateral, mas pode ordenar os passes por proximidade para reduzir travessias entre regiões. A conversão para arcos no paralelo reserva parte da tolerância e verifica um envelope vertical contínuo contra o STL; curvas sem certificado continuam lineares. Retas são compactadas apenas quando os pontos são exatamente colineares na precisão do NC.

Faceamento, Desbaste em camadas, Contornos 2D e Paralelo 3D também reduzem entradas e retrações quando o estoque remanescente permite. A folga local é de 0,5 mm, com o perfil completo da fresa considerado. O certificado usa somente a remoção da própria operação, sem presumir um desbaste anterior. Início, fim e trocas de operação mantêm o Z seguro. Se o orçamento desse verificador for atingido, ele conserva uma altura acima do estoque e continua o cálculo. Recalcule operações salvas para aplicar as melhorias.

O Paralelo 3D por tolerância usa buscas espaciais e soluções analíticas para os contatos da ferramenta com as arestas do STL. Isso reduz o trabalho repetido, inclusive com fresas cônicas, mantendo a consulta à geometria original e os parâmetros programados. A partir da versão 0.50, ele não é interrompido pelo antigo teto de 350 mil pontos, sem aumentar automaticamente a tolerância ou o passo lateral. Simulação e exportação recebem o percurso completo. O cálculo informa seu andamento e pode ser cancelado. Após 120 segundos, aparece um aviso de cálculo prolongado, sem interromper o trabalho; as validações geométricas continuam ativas e a capacidade prática depende do computador.

O programa aceita até 20 operações. O orçamento acumulado de 2 milhões de pontos considera Faceamento, Desbaste em camadas e Contornos 2D; Desbaste Adaptativo 3D e Paralelo 3D ficam fora dessa contagem.



No Desbaste Adaptativo 3D, a escolha dos contornos favorece regiões próximas e respeita a dependência entre passadas para reduzir alternâncias entre paredes. Nas ligações, o programa calcula uma altura local sobre o material ainda presente, incluindo o diâmetro inteiro da ferramenta. Quando não consegue comprovar a passagem livre, mantém o Z seguro. O início, o fim e as trocas entre operações continuam no Z seguro. Recalcule operações de projetos anteriores para usar esses movimentos; a simulação e a exportação acompanham a mesma sequência.

## Usar o aplicativo

1. Abra a [versão publicada](https://gitalexcampos.github.io/oficina-cam/) em Chrome ou Edge.
2. Importe um STL em **milímetros** e ajuste a orientação da peça.
3. Configure bloco, zero G54 e ferramenta.
4. Escolha a operação, a área e as alturas de usinagem. Calcule o percurso.
5. Adicione as operações à sequência e marque as desejadas e use **Simular selecionadas** para inspecionar o resultado acumulado.
6. Exporte o programa Mach3 `.tap`.
7. Clique em **Salvar projeto**, na barra superior, e depois em **Salvar projeto .ofcam** no painel para guardar a programação e ativar o salvamento automático.

Importar o STL ou alterar orientação, bloco e origem não inicia uma operação. É possível clicar diretamente em uma estratégia na barra superior enquanto o painel de configuração está aberto. O aviso para adicionar ou atualizar aparece quando existe uma operação em criação ou uma edição ainda não salva.

O STL não informa sua unidade: o aplicativo interpreta as medidas em milímetros. As três ferramentas iniciais são uma fresa reta de 4 mm com 15 mm de corte útil, uma esférica de 4 mm com 12 mm de corte útil e uma cônica de ponta R0,5 mm, 20 mm de corte útil e ângulo de 4,18° por lado. Confira os dados da ferramenta física antes de programar.

Novas operações de **Paralelo 3D** recebem a fresa de topo esférico da biblioteca, com cópia independente dos parâmetros atuais desse cadastro. Reabrir uma operação salva conserva a ferramenta do projeto. Os padrões solicitados são **avanço de 1800 mm/min**, **mergulho de 300 mm/min** e **comprimento livre de 40 mm** nas ferramentas; rotação de **18000 rpm na cônica** e **15000 rpm nas esféricas e retas**. A biblioteca existente recebe esses ajustes uma única vez, preservando nomes, números T e geometria. Edições posteriores e ferramentas excluídas não são recriadas; operações já salvas não são alteradas por essa atualização. Um cadastro com corte útil maior que 40 mm exige revisão, pois não admite comprimento livre inferior às arestas.

### Corte útil e comprimento livre

Na aba **Ferramenta** e na biblioteca, **Corte útil** é o comprimento das arestas que cortam. **Comprimento livre** é a distância da ponta até a face inferior da pinça ou porta-ferramenta, medida com a fresa montada. São medidas diferentes: nos desbastes, a camada máxima deve caber nas arestas, enquanto a profundidade total abaixo do topo do bloco deve caber no comprimento livre.

Por exemplo, uma fresa com corte útil de 15 mm, comprimento livre medido de 25 mm e camada de 5 mm pode atingir um percurso com 15,434 mm de profundidade sem ser recusada apenas por ultrapassar os 15 mm das arestas. O comprimento livre deve ser pelo menos igual ao corte útil. Se o campo ficar vazio, inclusive em projetos e cadastros antigos, o aplicativo conserva o corte útil como limite de alcance; informe a medida real para permitir uma profundidade maior.

Essa verificação é vertical e usa o topo do bloco como referência. Ela não representa a geometria da haste, do porta-ferramenta ou das fixações, nem comprova sua folga lateral. Uma camada pequena, por si só, não garante que essas partes passem junto às paredes. Paralelo 3D e Contornos 2D continuam sendo estratégias de acabamento sobre material previamente desbastado.

### Ajuda sobre cada opção

Deixe o mouse parado sobre um campo ou comando por cerca de **1,5 segundo** para abrir a explicação. As dicas abrangem os ícones da barra superior e os ajustes de operações, ferramentas, bloco, orientação e origem, além dos comandos de projeto e simulação. Alguns ajustes incluem um pequeno desenho ilustrativo.

A ajuda também aparece ao chegar ao controle pelo teclado. Pressione **Esc** para fechar a dica. Consultar a ajuda não altera os parâmetros nem os percursos da usinagem.

### Dados e biblioteca de ferramentas

A biblioteca fica salva no armazenamento local do navegador, por perfil e endereço do aplicativo. Use **Exportar biblioteca** para guardar um backup JSON e **Importar biblioteca** para transferi-la entre computadores ou endereços. Limpar os dados do navegador pode apagar os cadastros; no HTML portátil, o comportamento do armazenamento também depende do navegador e do caminho do arquivo.

Cada operação guarda seus próprios dados de fresa no projeto. Ao abrir o `.ofcam` e editar uma operação, a aba **Ferramenta** já mostra o tipo, as medidas, o número T, os avanços e a rotação salvos nela. Esses valores não dependem de um cadastro na biblioteca deste computador. Abrir um projeto não sobrescreve a biblioteca do navegador.

Para trocar a fresa, use **Passadas → Escolher da biblioteca → Aplicar ferramenta**, logo acima do quadro de presets, ou **Usar na operação** no cadastro. Os dados físicos, o avanço, o mergulho e a rotação continuam editáveis em **Ferramenta**. Os dados substituem a fresa da operação em edição, mantendo as demais operações e a biblioteca intactas. Recalcule e atualize a operação para salvar a troca. Se outra operação já usar o mesmo número T, aparece um aviso que identifica a coincidência, sem impedir a aplicação. Não há um seletor separado de fresas do projeto.

Se a aplicação da ferramenta falhar na aba da operação, o erro aparece junto ao seletor, sem abrir a biblioteca nem alterar a fresa atual. Erros de **Usar na operação** dentro da biblioteca permanecem no cadastro. Assim, a mensagem fica no local onde o comando foi acionado.

No programa combinado, uma mudança de número T, geometria da fresa (tipo, diâmetro, corte útil ou ângulo cônico) ou comprimento livre da montagem gera pausa **M0** para troca ou ajuste manual, inclusive com o mesmo número T. Confira e refaça o zero Z da ponta após alterar a montagem. Alterar somente avanços ou rotação entre operações com a mesma fresa não acrescenta uma troca. Cada operação mantém seus próprios dados de ferramenta na simulação e no G-code.

## Salvar, abrir e atualizar projetos

Na barra superior, **Abrir projeto** abre o seletor de arquivos; **Salvar projeto** abre o painel de projeto. Nesse painel, edite o nome e clique em **Salvar projeto .ofcam** para gravar, ou use **Salvar como…** para criar outra cópia. Na primeira gravação, escolha onde guardar o `.ofcam`; quando o navegador não permite gravar diretamente, o arquivo é baixado. O arquivo contém:

- Todos os triângulos da malha STL importada, antes da orientação aplicada, para que o projeto abra sem depender do arquivo STL externo.
- Orientação da peça, margens do bloco, ponto zero G54 e sentido dos eixos.
- Operações na ordem programada, parâmetros, limites, regiões selecionadas e dados das fresas.
- O rascunho atual, inclusive configurações ainda incompletas e os dados de sua fresa, e as preferências de visualização.

Para continuar no mesmo computador ou em outro, leve apenas o `.ofcam`, escolha **Abrir projeto** e selecione esse arquivo. A abertura restaura a malha incorporada e a orientação sem buscar o STL externo, consultar um vínculo de arquivo ou depender de cache do navegador. O aplicativo pede confirmação antes de substituir um trabalho com alterações não salvas. Os percursos calculados não ficam no arquivo: as operações reabrem como pendentes. Use **Recalcular operações**, confira a simulação e então exporte o `.tap`. O recálculo não começa automaticamente. Um rascunho incompleto pode ser salvo, mas precisa de parâmetros válidos para calcular.

Depois da primeira gravação, as alterações são salvas após cerca de **4 segundos sem editar**, ou a cada **30 segundos durante uma edição contínua**. O salvamento não recalcula percursos. Quando há acesso autorizado ao arquivo, o aplicativo atualiza o mesmo `.ofcam`. Se esse acesso não estiver disponível, mantém uma **cópia de recuperação local** no navegador. O estado aparece abaixo da árvore; para recuperar a cópia, abra **Salvar projeto → Recuperar cópia local** quando disponível. Não há envio do projeto para a nuvem.

Essa recuperação pertence ao mesmo navegador, perfil e endereço do aplicativo; limpar os dados do navegador pode apagá-la. Edições feitas pouco antes de uma falha podem não ter entrado na última cópia. Grave pelo botão **Salvar projeto .ofcam** do painel antes de fechar ou transferir o trabalho, principalmente quando o estado indicar que só existe uma cópia local. O arquivo `.tap` serve para a máquina; o `.ofcam` permite reabrir e editar a programação em outro computador.

### Atualizar a peça STL

**Atualizar modelo é opcional e serve para conferir uma nova versão do STL externo.** Clique no modelo da árvore para abrir esse comando. Ele relê o STL vinculado e compara o conteúdo do arquivo. Se ele não mudou, conserva a peça e os percursos calculados. Se mudou, mantém a orientação, as margens, o G54, a ordem das operações e seus parâmetros, e invalida **todos** os percursos, mesmo quando as dimensões gerais permanecem iguais. Confira o bloco, as alturas e o zero após uma alteração, pois referências automáticas acompanham as novas dimensões. O botão direito no modelo ou em **Modelos** também oferece **Atualizar modelo**. Salve novamente o projeto para guardar a nova geometria no `.ofcam`.

Quando o STL mudou, o aplicativo tenta reconhecer e preservar as faces e cavidades que continuam existindo. Se alguma região não puder ser confirmada, a operação fica marcada para revisão e seu recálculo é bloqueado. As partes reconhecidas permanecem selecionadas; na aba Geometria, acrescente ou corrija as regiões necessárias e use **Confirmar região revisada** antes de calcular e atualizar a operação. O modo de seleção é mantido; a operação não passa automaticamente a usinar o bloco inteiro. Mesmo com todas as regiões reconhecidas, a alteração do STL exige recalcular todos os percursos. Depois da conferência, use **Recalcular operações** e salve o projeto.

A importação pelo painel do modelo e pela barra superior usa o mesmo seletor com vínculo ao arquivo quando o navegador oferece esse recurso. Arquivos importados anteriormente pelo seletor simples podem exigir uma seleção inicial em **Atualizar modelo** para criar o vínculo. Depois disso, o arquivo acessível é relido sem abrir outra janela; quando a geometria permanece igual, os percursos são mantidos. Em navegadores sem acesso persistente, a seleção do arquivo ainda é necessária para verificar uma alteração no disco.

Quando o navegador oferece acesso persistente a arquivos, o aplicativo lembra a referência autorizada ao STL neste navegador e endereço. **Atualizar modelo** só abre o seletor se não houver um vínculo acessível — por exemplo, se o arquivo não for encontrado, faltar autorização ou o projeto estiver em outro computador. Não há um comando separado para abrir outro STL nesse painel. O navegador não permite procurar livremente pelo caminho no computador. Esse vínculo facilita a atualização; o `.ofcam` já contém a geometria necessária para abrir o trabalho em outro lugar. Cancelar a seleção ou falhar na leitura preserva o trabalho atual.

As medidas **STL** e **Bloco**, no canto superior esquerdo da vista 3D, ficam visíveis com os painéis abertos ou fechados e durante a simulação. Elas seguem a ordem **X × Y × Z**, em milímetros: STL corresponde à caixa da peça após a orientação aplicada; Bloco inclui todas as margens da montagem. Recortar uma região de usinagem ou remover material na simulação não modifica essas medidas.

## Executar localmente

Tenha Git e Node.js instalados. O projeto usa módulos ES e APIs nativas do Node.js; não há dependências npm para instalar.

```sh
git clone https://github.com/gitalexcampos/oficina-cam.git
cd oficina-cam
npm start
```

Abra [http://127.0.0.1:4173](http://127.0.0.1:4173). O comando equivalente é `node serve.mjs`. O servidor local serve os arquivos de `dist/`; recarregue o navegador depois de editá-los. Encerre com `Ctrl+C`.

Apesar do nome, **`dist/` contém o código-fonte modular editável**. A versão de desenvolvimento deve ser aberta pelo servidor local, para carregar os módulos e o Worker corretamente.

## Gerar a versão portátil e o site

Para gerar a página pronta para publicação:

```sh
npm run build
```

O resultado fica em `site/index.html`, acompanhado de `site/.nojekyll`. O HTML reúne a interface, os estilos, os módulos e o código do Worker; pode ser aberto diretamente no navegador. A pasta `site/` é uma saída gerada e não deve ser usada para editar o aplicativo.

Para gerar o arquivo portátil com seu nome original em outra pasta:

```sh
node portable.mjs portable-output
```

Isso cria `portable-output/Oficina-CAM.html`. A versão portátil não exige Node.js para ser usada.

## Verificar alterações

Execute a suíte de testes antes de gerar uma publicação:

```sh
npm test
npm run build
node verify-multi-cavity-portable.mjs site/index.html
```

A suíte cobre geometria, ferramentas, limites de usinagem, origem G54, estratégias, simulação, sequência e exportação. O último comando verifica também a integração da seleção de múltiplas cavidades no HTML gerado. Outros arquivos `verify-*.mjs` oferecem verificações específicas da versão portátil; consulte os argumentos de cada script antes de executá-lo.

Alguns testes opcionais aceitam STL externo. O teste `coletor-adaptive.test.mjs`, por exemplo, exige o modelo de referência específico e recebe seu caminho como argumento. Esse STL pessoal não é distribuído e o teste não faz parte de `npm test`.

Além dos testes automatizados, abra o aplicativo, calcule uma operação representativa, confira a seleção, simule o resultado e inspecione o G-code quando alterar a geração de percursos ou a exportação.

## Organização do código

| Arquivo ou grupo | Responsabilidade |
| --- | --- |
| `dist/index.html`, `app.js`, `workspace.js`, `style.css`, `workspace.css` | Interface, painéis e integração das ações do usuário. |
| `dist/engine.js`, `worker.js` | Leitura do STL, coordenação do cálculo e processamento em Worker. |
| `dist/stock.js`, `cutter.js`, `area.js`, `curved-faces.js`, `cavity.js`, `selection-geometry.js` | Bloco, perfil da ferramenta, regiões e seleção geométrica. |
| `dist/adaptive-*.js`, `contours-2d.js`, `surface-resolution.js`, `face-resolution.js` | Estratégias por contornos e refinamento por tolerância. |
| `dist/simulation.js`, `stock-renderer.js`, `model-renderer.js`, `path-display.js`, `view-cube.js` | Remoção simulada, visualização do material, percursos e orientação da vista. |
| `dist/program.js` | Sequência de operações e programa combinado para Mach3. |
| `dist/project.js` | Formato do projeto portátil, geometria incorporada e validação dos dados restaurados. |
| `dist/project-persistence.js` | Gravação de arquivos, agendamento do salvamento automático e cópia local de recuperação. |
| `dist/tool-library.js` | Cadastro, persistência e intercâmbio da biblioteca de ferramentas. |
| `serve.mjs`, `portable.mjs`, `build-pages.mjs` | Servidor de desenvolvimento e geração do HTML portátil/site. |
| `*.test.mjs`, `tests.mjs`, `verify-*.mjs` | Testes do código modular e verificações do arquivo portátil. |
| `README.txt` | Manual de parâmetros, comportamento e limitações por operação. |

## Branches e publicação

- **`main`**: código-fonte, testes, scripts e documentação. Faça as alterações nesta branch.
- **`gh-pages`**: arquivos gerados que o GitHub Pages publica, incluindo `index.html` e `.nojekyll` na raiz.

A publicação é manual. Um commit em `main` **não atualiza automaticamente** o site. Para publicar uma nova versão, execute os testes e o build, confira o HTML gerado e copie o conteúdo de `site/` para a raiz de `gh-pages`, em um checkout separado dessa branch. Depois faça commit e push de `gh-pages`.

Não copie o código modular por cima da página publicada nem edite o HTML gerado para corrigir o aplicativo: altere a fonte em `main` e gere uma nova versão. Mantenha arquivos STL e projetos `.ofcam` pessoais, vídeos de teste e outros dados privados fora do repositório.

## Limitações atuais

Este é um protótipo de CAM geométrico, ainda sem qualificação em máquina real. A simulação aproxima a remoção de material; ela não certifica o acabamento físico nem detecta colisões com haste, porta-ferramenta, fixações ou limites de curso da máquina. O cálculo XYZ usa o envelope superior do modelo e não resolve reentrâncias inacessíveis por cima.

Os percursos exportados usam segmentos lineares, arcos XY verificados nos contornos e arcos ZX/YZ verificados no paralelo por tolerância, com G64 contínuo em todas as operações. O tempo exibido supõe avanços constantes e não inclui aceleração, desaceleração, pausas ou tempo do spindle. Nas trocas manuais, confira o novo zero da ponta: o programa cancela a compensação de comprimento com `G49`.

O faceamento passa no topo nominal do bloco e não reduz sua espessura. O acabamento pressupõe desbaste adequado. Confira montagem, alturas, ferramentas e G-code; valide em um simulador independente e faça teste no ar antes de usinar.

Há limites de entrada e de complexidade geométrica. O Desbaste Adaptativo 3D não tem teto fixo de alturas ou pontos, mas ainda depende da memória e do processamento disponíveis. Consulte o [manual detalhado](README.txt) para os limites e pressupostos de cada operação.

## Contribuir e manter

Relate problemas com a operação, os parâmetros, a versão do navegador e os passos para reproduzir. Compartilhe apenas modelos que você possa disponibilizar publicamente. Para uma correção, altere os módulos em `dist/`, acrescente uma regressão quando houver mudança de comportamento e execute as verificações correspondentes. Atualize este README ou o manual quando mudar parâmetros, comandos ou limitações.
