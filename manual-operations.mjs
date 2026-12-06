// Operation chapters describe the actual Oficina CAM algorithms and controls.
// Figure tokens are resolved by the manual builder into local SVG diagrams.
export const operationChapters = [
 {
  id:'faceamento',title:'Faceamento',group:'Operações',summary:'Cobrir o topo do bloco, ampliar a cobertura em X/Y e remover espessura com passagens extras opcionais.',
  html:`
<p class="lead">O Faceamento percorre o topo do bloco com uma fresa de fundo plano. Pode apenas passar sobre o topo nominal ou, com múltiplas passagens ativadas, remover uma espessura programada.</p>
{{diagram:faceamento}}
<h2 id="faceamento-comportamento">O que a operação faz</h2>
<p>A referência inicial é sempre o <strong>topo do bloco</strong>, incluindo sua margem superior. Ela não é o topo do STL nem a altura da face clicada. No modo padrão, há uma única altura de corte: a ferramenta passa sobre esse plano, sem descer e sem retirar espessura do bloco nominal. O faceamento não soma sobremetal.</p>
<p>As margens externas ampliam a cobertura do percurso para compensar uma pequena diferença entre o bloco real e o tamanho cadastrado. Elas pertencem a esta operação: não mudam o bloco da montagem, o zero G54 ou os percursos das outras operações. A simulação continua usando o bloco nominal e, por isso, não mostra material desconhecido além dele.</p>
<h2 id="faceamento-campos">Campos da aba Passadas</h2>
<div class="table-scroll"><table><thead><tr><th>Campo</th><th>Efeito no percurso</th></tr></thead><tbody>
<tr><td>Direção</td><td>Escolhe linhas de corte ao longo de X ou Y do zero G54. A orientação dos eixos da montagem é considerada.</td></tr>
<tr><td>Passo lateral · mm</td><td>Define o espaçamento máximo entre linhas vizinhas. O cálculo distribui as linhas sobre a área; o espaçamento realizado pode ser um pouco menor para cobrir a largura inteira.</td></tr>
<tr><td>Margem externa X · mm / Margem externa Y · mm</td><td>Acrescentam cobertura nos dois lados de cada eixo. Começam em zero e funcionam em <strong>Bloco inteiro</strong>. Uma margem X de 2 mm amplia a cobertura total em X em 4 mm.</td></tr>
<tr><td>Múltiplas passagens</td><td>Desmarcada: apenas a passagem inicial no topo. Marcada: habilita passagens adicionais abaixo do topo e a descida máxima.</td></tr>
<tr><td>Passagens extras abaixo do topo</td><td>Quantidade de alturas adicionais. O total de alturas é sempre uma a mais, pois inclui o topo.</td></tr>
<tr><td>Descida máxima por camada · mm</td><td>Quanto cada passagem extra desce. Deve caber no corte útil da fresa. O cálculo arredonda a descida para baixo na precisão de 0,001 mm do G-code.</td></tr>
<tr><td>Extensão além da fresa · mm</td><td>Espaço de entrada e saída no sentido das linhas, além da compensação pelo raio da fresa. É diferente das margens externas X/Y.</td></tr>
<tr><td>Padrão de faceamento</td><td><strong>Zigue-zague contínuo</strong> alterna o sentido das linhas. <strong>Sentido único com retração</strong> mantém a direção de corte e separa as linhas por retrações.</td></tr>
<tr><td>Tolerância do percurso · mm</td><td>Parâmetro geométrico compartilhado. As passadas retas do faceamento são calculadas diretamente; diminuir a tolerância não aproxima as linhas, tarefa do passo lateral.</td></tr>
</tbody></table></div>
<h2 id="faceamento-programar">Como programar</h2>
<ol><li>Abra <strong>Faceamento</strong> na barra superior. Novas operações recebem a T1 da biblioteca; confira se os dados correspondem à fresa de topo reto montada.</li><li>Em <strong>Geometria</strong>, deixe <strong>Bloco inteiro</strong> para cobrir o material completo. Se escolher silhueta, faces ou cavidades, as margens externas ficam indisponíveis e o percurso permanece contido na seleção.</li><li>Em <strong>Passadas</strong>, ajuste direção, passo lateral, margens, extensão e padrão.</li><li>Para retirar espessura, marque <strong>Múltiplas passagens</strong>, informe as extras e a descida. Leia o resumo de quantidade, remoção total e plano final em G54.</li><li>Confira <strong>Alturas</strong> e o Z seguro da ferramenta. Calcule, inspecione e adicione a operação ao projeto.</li></ol>
<h2 id="faceamento-exemplo">Exemplo de geometria</h2>
<p>Considere um bloco nominal de 80 × 50 mm. Margens externas X = 2 mm e Y = 1 mm ampliam a região coberta para 84 × 52 mm, antes do espaço adicional de entrada e saída da fresa. Com o topo em G54 Z0, <strong>3 passagens extras de 0,5 mm</strong> produzem os níveis Z0, Z−0,5, Z−1,0 e Z−1,5: quatro alturas e 1,5 mm removido. O exemplo demonstra a contagem; não prescreve uma profundidade adequada a qualquer material ou ferramenta.</p>
<h2 id="faceamento-conferir">O que conferir e como corrigir problemas</h2>
<p>O topo e todas as passagens extras precisam caber na faixa de <a href="#alturas">Alturas</a>. Se o plano final ultrapassar a linha inferior, o cálculo recusa a operação; não corta menos camadas silenciosamente. Reduza a quantidade ou a descida, ou ajuste a faixa de forma intencional. O alcance total é verificado pelo comprimento livre, separado do corte útil por camada.</p>
<p>Com uma área selecionada, a entrada pode ser vertical dentro dela. Confira a condição do material e a capacidade de entrada da ferramenta. Margens externas não são uma verificação de fixações ou do curso da CNC. Para entender a remoção prevista, veja <a href="#simulacao">Simulação</a>; para salvar e combinar o resultado, veja <a href="#operacoes">Árvore de operações</a> e <a href="#gcode">Exportação Mach3</a>.</p>`
 },
 {
  id:'desbaste-camadas',title:'Desbaste em camadas',group:'Operações',summary:'Remover material por linhas paralelas em níveis sucessivos, respeitando o relevo do STL.',
  html:`
<p class="lead">O Desbaste em camadas remove material com faixas paralelas em X ou Y e sucessivas descidas em Z. É o desbaste por raster: linhas atravessam a região, em vez de acompanhar seus contornos.</p>
{{diagram:desbaste-camadas}}
<h2 id="desbaste-camadas-comportamento">Quando usar e como ele trabalha</h2>
<p>Use esta estratégia quando o percurso por linhas for adequado à peça e você quiser dividir a remoção vertical em camadas. Cada camada tem um nível nominal, mas a ponta sobe onde o contato da fresa com o STL exige uma altura maior. Portanto, uma linha pode seguir o relevo acima daquele nível, preservando as saliências do modelo com o sobremetal definido.</p>
<p>O cálculo consulta a superfície acessível por cima. Ele não alcança reentrâncias escondidas sob uma saliência nem cria movimentos de quarto eixo. A seleção de faces limita a região XY, mas não elimina a proteção das outras partes do modelo. O resultado deve ser interpretado como um desbaste geométrico em três eixos, sem controle de engajamento constante.</p>
<h2 id="desbaste-camadas-campos">Campos que controlam o desbaste</h2>
<div class="table-scroll"><table><thead><tr><th>Campo</th><th>Como usar</th></tr></thead><tbody>
<tr><td>Direção</td><td>Escolhe o eixo G54 ao longo do qual passam as linhas. Girar somente a câmera não muda essa direção.</td></tr>
<tr><td>Passo lateral · mm</td><td>Distância entre linhas vizinhas em XY. Reduzi-lo aumenta a quantidade de linhas e o tempo previsto; não altera a descida de cada camada.</td></tr>
<tr><td>Descida máxima por camada · mm</td><td>Limita a separação vertical dos níveis principais. A última camada pode ser menor para terminar na linha inferior. Não pode superar o corte útil informado.</td></tr>
<tr><td>Sobremetal · mm</td><td>Acrescenta material sobre a superfície calculada para uma operação posterior. Novas operações começam com 0,4 mm; valores de operações salvas são preservados.</td></tr>
<tr><td>Tolerância do percurso · mm</td><td>Controla a aproximação das linhas ao contato com o STL. Curvas e alterações do relevo podem receber mais pontos que trechos simples.</td></tr>
<tr><td>Malha de apoio · mm</td><td>Participa da preparação da área e dos limites. Uma malha muito espaçada pode não representar uma seleção estreita, mesmo quando a tolerância do percurso é pequena.</td></tr>
<tr><td>Geometria e Alturas</td><td>A área XY define onde as linhas podem passar; as linhas superior e inferior definem a faixa da ponta em corte. A margem inferior do bloco não amplia automaticamente essa faixa.</td></tr>
</tbody></table></div>
<h2 id="desbaste-camadas-programar">Como programar</h2>
<ol><li>Confira bloco, orientação e origem antes de criar <strong>Desbaste em camadas</strong>.</li><li>Confira a ferramenta aplicada. A operação nova recebe T1, de topo reto. A geometria cadastrada da fresa participa do cálculo; o motor também admite as geometrias esférica e cônica esférica nesta estratégia.</li><li>Em <strong>Geometria</strong>, selecione bloco inteiro ou limite à projeção da silhueta, faces ou cavidades. Use <strong>Limpar todas as seleções</strong> para retirar limites antigos deste rascunho.</li><li>Em <strong>Passadas</strong>, escolha direção, passo lateral, descida e sobremetal. Se aplicar um preset, revise os valores copiados para a operação.</li><li>Em <strong>Alturas</strong>, confira de onde começa o material e até onde a ponta poderá descer. Calcule, veja as linhas e simule antes de adicionar à sequência.</li></ol>
<h2 id="desbaste-camadas-exemplo">Exemplo de níveis</h2>
<p>Uma faixa que começa em Z0 e termina em Z−5, com descida máxima de 2 mm, tem níveis nominais em Z−2, Z−4 e Z−5. Se o modelo preservado estiver em Z−1 naquele ponto, a ferramenta não será forçada ao nível mais baixo: a linha sobe conforme o contato da fresa com a superfície e o sobremetal. Isso explica por que uma camada do percurso não é necessariamente toda plana.</p>
<p>Em uma faixa de 30 mm de largura, reduzir o passo lateral de 1 mm para 0,5 mm aproximadamente dobra a quantidade de linhas por nível. A tolerância trata a forma de cada linha; o passo lateral trata a distância entre elas. Alterar somente a tolerância não substitui um passo lateral adequado ao objetivo.</p>
<h2 id="desbaste-camadas-limites">Limites e resolução de problemas</h2>
<p>O cálculo desta estratégia não usa o material removido por outras operações como estoque residual. A simulação acumulada mostra a sequência, mas isso não transforma o desbaste em uma operação automática de restos. Podem existir movimentos sobre regiões já abertas e entradas verticais. As ligações locais só são reduzidas quando o aplicativo consegue comprovar passagem livre.</p>
<p>Se houver excesso de pontos, confira o passo lateral, a quantidade de camadas e a área selecionada antes de apenas aumentar a tolerância. Se uma região estreita desaparecer, confira o diâmetro da fresa e a malha de apoio. Uma mensagem de alcance insuficiente se refere ao comprimento livre da montagem; não se resolve aumentando ficticiamente o corte útil. Veja <a href="#ferramentas">Ferramentas</a>, <a href="#geometria">Seleções</a> e <a href="#simulacao">Inspeção da simulação</a>.</p>`
 },
 {
  id:'adaptativo-3d',title:'Desbaste Adaptativo 3D',group:'Operações',summary:'Desbastar por contornos em camadas, com entrada helicoidal em cavidades e subidas menores junto às paredes.',
  html:`
<p class="lead">Esta estratégia desce por camadas principais, remove material com contornos em XY e pode subir em passos menores junto às paredes para reduzir os degraus deixados pelo desbaste.</p>
{{diagram:adaptativo-3d}}
<h2 id="adaptativo-3d-comportamento">A estratégia implementada no Oficina CAM</h2>
<p>O nome da operação é <strong>Desbaste Adaptativo 3D</strong>, mas seu algoritmo é um desbaste por contornos de afastamento em camadas. Ele <strong>não implementa controle industrial de engajamento constante</strong>. O contato da fresa pode aumentar nos cantos e ligações; o passo lateral programado não certifica uma carga radial constante em todo o percurso.</p>
<p>Em regiões abertas, a entrada procura a borda do bloco. Em cavidades fechadas, utiliza entrada em hélice quando há espaço e, em seguida, contornos que avançam do centro para as paredes. O modelo, a área escolhida, o raio da fresa e o sobremetal delimitam o material que pode ser removido. A ferramenta exigida é de <strong>topo reto</strong>; uma operação nova recebe a T1 da biblioteca.</p>
<h2 id="adaptativo-3d-campos">Campos da aba Passadas</h2>
<div class="table-scroll"><table><thead><tr><th>Campo</th><th>O que controla</th></tr></thead><tbody>
<tr><td>Descida máxima por camada · mm</td><td>Profundidade das camadas principais. Deve ser positiva e não superar o corte útil. A última camada pode ser menor.</td></tr>
<tr><td>Passo lateral XY · mm</td><td>Espaçamento solicitado entre contornos de desbaste. Deve ser maior que zero e de até 80% do diâmetro da fresa. Esse limite de entrada do programa não é recomendação de usinagem.</td></tr>
<tr><td>Subida nas paredes · mm</td><td>Incremento dos passes intermediários, feitos de baixo para cima após a camada principal. Zero desativa essa etapa. O incremento não pode ser maior que a descida principal.</td></tr>
<tr><td>Diâmetro da hélice · mm</td><td>Diâmetro da órbita do <em>centro</em> da fresa, não da cavidade nem do corte total. Deve ser positivo e de até 80% do diâmetro da ferramenta.</td></tr>
<tr><td>Ângulo da rampa · °</td><td>Inclinação da descida helicoidal, maior que zero e até 10°. Um ângulo menor pode exigir mais voltas para alcançar a camada.</td></tr>
<tr><td>Sobremetal · mm</td><td>Preserva material para acabamento, afastando o percurso da peça. O padrão de uma nova operação é 0,4 mm.</td></tr>
<tr><td>Tolerância do percurso · mm</td><td>Refina os contornos em relação à geometria. A faixa aceita nesta estratégia é de 0,005 a 5 mm; valores menores podem gerar mais trabalho de cálculo e pontos.</td></tr>
<tr><td>Malha de apoio · mm</td><td>Ajuda a localizar as regiões e planejar os contornos. Pode limitar a descoberta de detalhes estreitos; não é o mesmo parâmetro que a tolerância final.</td></tr>
</tbody></table></div>
<h2 id="adaptativo-3d-programar">Como programar</h2>
<ol><li>Crie a operação e confira o cadastro da fresa de topo reto, principalmente diâmetro, corte útil e comprimento livre.</li><li>Em <strong>Geometria</strong>, escolha bloco inteiro, silhueta, faces ou uma ou mais cavidades. A seleção pertence somente a esta operação.</li><li>Em <strong>Alturas</strong>, delimite a faixa real de remoção. Confira o Z seguro separadamente.</li><li>Ajuste camada principal, passo XY, subida nas paredes e hélice. Use o botão de exemplo com ilha curva para conhecer o padrão antes de trabalhar em um projeto próprio.</li><li>Calcule e confira a ordem dos níveis, as entradas vermelhas, os cortes verdes e os deslocamentos amarelos. Adicione à árvore somente após revisar o resultado.</li></ol>
<h2 id="adaptativo-3d-exemplo">Exemplo de descida e subida</h2>
<p>Considere, apenas para entender a geometria, topo em Z0, camada principal de 4 mm e subida nas paredes de 1 mm. A primeira camada principal fica próxima de Z−4. Depois dela, aparecem passes intermediários próximos de Z−3, Z−2 e Z−1 nas faixas liberadas junto às paredes; em seguida vem a próxima descida principal. O plano final depende também da linha inferior, do sobremetal e das pequenas folgas geométricas do cálculo.</p>
<p>Uma fresa Ø4 mm com órbita helicoidal Ø2 mm varre, geometricamente, um diâmetro total de aproximadamente 6 mm. Ainda são necessárias as folgas do cálculo. Por isso, uma abertura com 4 mm não comporta essa hélice. Aumentar apenas a profundidade não cria espaço lateral para a entrada.</p>
<h2 id="adaptativo-3d-conferir">O que verificar no resultado</h2>
<p>As subidas intermediárias removem degraus próximos às paredes, não repetem necessariamente todo o bolsão. O planejador ordena contornos por proximidade e reduz movimentos no ar quando a geometria permite. Retrações locais dependem do material que esta operação já abriu; não são uma autorização para atravessar paredes ou fixações.</p>
<p>O cálculo parte do bloco desta operação e não reutiliza automaticamente o residual de operações anteriores. A simulação, por sua vez, pode mostrar remoção acumulada das operações marcadas. Se a entrada não couber ou não puder ser verificada, reveja fresa, órbita, área e malha de apoio. Não existe o antigo teto fixo de 150 alturas ou 350 mil pontos nesta estratégia, mas tempo, memória e verificações geométricas continuam impondo limites práticos.</p>
<p>Veja <a href="#geometria">Seleção por faces e cavidades</a>, <a href="#alturas">Alturas</a>, <a href="#ferramentas">Comprimentos da ferramenta</a> e <a href="#gcode">Movimentos exportados</a>.</p>`
 },
 {
  id:'desbaste-2d',title:'Acabamento Plano',group:'Operações',summary:'Cobrir a área acessível em XY, usar a altura da operação anterior e ligar contornos quando há passagem livre.',
  html:`
<p class="lead">O Acabamento Plano preenche a área acessível com contornos em XY na altura escolhida. O passo lateral define o espaçamento e o cálculo cria as passadas necessárias até cobrir a região; não há um campo para limitar sua quantidade. Use fresa de topo reto sobre material previamente desbastado.</p>
{{diagram:desbaste-2d}}
<h2 id="desbaste-2d-comportamento">Escolher o lado da silhueta</h2>
<p>Em <strong>Geometria</strong>, clique em <strong>Usar silhueta inteira do STL</strong>. Em <strong>Lado da silhueta</strong>, escolha <strong>Interna · dentro da silhueta</strong> para acabar a área por dentro do contorno inteiro, ou <strong>Externa · fora da silhueta</strong> para fazer passadas ao redor dele. O padrão é <strong>Interna</strong>. Essa escolha não muda o zero nem a referência de altura.</p>
<p>Interna significa o espaço dentro do limite inteiro, não apenas os furos. No Acabamento Plano, os furos presentes na área projetada continuam preservados. Externa usa o espaço entre o contorno externo e os limites do bloco; precisa haver margem suficiente para a fresa. O preenchimento respeita as bordas, as ilhas e o volume protegido do STL. Uma região estreita demais para a ferramenta continua inacessível.</p>
<p>Faces e cavidades continuam disponíveis para delimitar outras regiões. O campo de lado vale somente para a silhueta inteira. Para cortar um canal com entrada em rampa e uma ou várias profundidades, use <a href="#contorno-externo">Contorno 2D</a>.</p>
<h2 id="desbaste-2d-campos">Campos e referências de altura</h2>
<div class="table-scroll"><table><thead><tr><th>Campo</th><th>Efeito</th></tr></thead><tbody>
<tr><td>Passo lateral · mm</td><td>Distância entre contornos. O número necessário é calculado para cobrir a área acessível na altura escolhida, considerando a fresa e os limites.</td></tr>
<tr><td>Lado da silhueta</td><td>Na aba Geometria, escolhe de qual lado do contorno inteiro a fresa trabalha. O centro fica afastado da linha pelo raio, pelo sobremetal e pelas folgas do cálculo.</td></tr>
<tr><td>Altura do acabamento: Operação anterior</td><td>Padrão de uma nova operação. Usa o menor Z de corte efetivo da antecessora imediata na árvore. Soma o sobremetal e enquadra o resultado entre as linhas inferior e superior atuais.</td></tr>
<tr><td>Altura do acabamento: Face / aberturas selecionadas / topo STL</td><td>Usa a altura das faces horizontais selecionadas, a altura de abertura de cada cavidade ou o topo do STL quando a área é sua silhueta.</td></tr>
<tr><td>Altura do acabamento: Linha inferior</td><td>Usa uma altura comum definida pela linha inferior da operação, acrescida do sobremetal. Não cria uma sequência de descidas até ela.</td></tr>
<tr><td>Sobremetal · mm</td><td>Soma à referência de altura e afasta o corte das bordas. O padrão de uma operação nova é zero. No modo Operação anterior, a altura final é enquadrada na faixa atual após essa soma.</td></tr>
<tr><td>Tolerância do percurso · mm</td><td>Refina curvas e contornos em relação à geometria da área e à peça protegida.</td></tr>
<tr><td>Malha de apoio · mm</td><td>Ajuda a encontrar as regiões. Uma passagem estreita pode exigir uma malha menor, independentemente da tolerância.</td></tr>
<tr><td>Geometria</td><td>Escolha silhueta, faces ou cavidades. Esta estratégia precisa de uma região delimitada; Bloco inteiro não substitui essa seleção.</td></tr>
</tbody></table></div>
<h2 id="desbaste-2d-altura-anterior">Como a altura da operação anterior funciona</h2>
<p>A referência vem da operação <strong>imediatamente anterior na ordem da árvore</strong>, mesmo que sua caixa de seleção esteja desmarcada. O cálculo usa a menor altura realmente atingida no seu percurso de corte, não simplesmente o valor de sua linha inferior. Para um novo rascunho no fim da sequência, a referência vem da última operação adicionada.</p>
<p>Se a antecessora existe, mas seu percurso está pendente, <strong>recalcule a operação anterior</strong> antes do acabamento. Recalcular a sequência inteira resolve as etapas na ordem da árvore. Alterar, remover ou reordenar a antecessora pode deixar os acabamentos dependentes pendentes, pois sua referência precisa ser atualizada.</p>
<p>Se não houver uma operação anterior, o aplicativo informa que usará <strong>Face / aberturas selecionadas / topo STL</strong>. Para faces, essa alternativa exige faces horizontais na mesma altura; nas cavidades, pode usar uma altura para cada abertura. As referências de superfície e Linha inferior também podem ser escolhidas diretamente.</p>
<p>Essa referência escolhe um plano. Ela <strong>não calcula o material residual</strong> da operação anterior e não é usinagem de resíduos (<em>rest machining</em>). A menor altura atingida em um ponto não significa que toda a área já esteja livre nessa profundidade. O preenchimento e as ligações continuam respeitando a geometria do STL e os limites; confira a preparação do material na simulação conjunta.</p>
<h2 id="desbaste-2d-programar">Como programar</h2>
<ol><li>Calcule o desbaste ou a operação que deve fornecer a altura. Abra <strong>Acabamento Plano</strong> e confira a T1 de topo reto.</li><li>Em <strong>Geometria</strong>, use a silhueta inteira e escolha Interna ou Externa. Se preferir uma região específica, selecione suas faces ou cavidades.</li><li>Em <strong>Passadas</strong>, mantenha Operação anterior ou escolha a superfície ou Linha inferior. Confira a antecessora na árvore e os limites da operação atual.</li><li>Ajuste passo lateral, sobremetal e tolerância. O cálculo define a quantidade de contornos para cobrir a área acessível.</li><li>Calcule e confira os cortes verdes, a altura resultante e as ligações entre contornos. Simule junto ao desbaste anterior e depois adicione ou atualize a operação.</li></ol>
<h2 id="desbaste-2d-exemplo">Exemplo de cobertura e altura</h2>
<p>Em uma região oval, um passo lateral de 0,8 mm faz o cálculo acrescentar contornos com esse espaçamento até preencher a área acessível. O primeiro percurso já considera o raio da fresa e as folgas do cálculo. Em Externa, a cobertura fica entre a silhueta e o limite do bloco; trocar o lado não cria margem nem muda a referência Z.</p>
<p>Considere a antecessora chegando efetivamente a G54 Z−6, sobremetal atual de 0,2 mm e faixa atual entre Z−8 e Z0. O acabamento usa Z−5,8. Se a linha inferior atual for Z−4, o modo Operação anterior enquadra o plano em Z−4. O exemplo compara alturas na mesma montagem; não define condições de corte adequadas a qualquer fresa.</p>
<p>Com duas cavidades de abertura em Z0 e Z−2, a referência explícita <strong>Face / aberturas selecionadas / topo STL</strong> pode criar um grupo em cada altura. Operação anterior usa o plano de referência da antecessora, e Linha inferior usa o plano configurado. Essas escolhas não comprovam que todo o volume acima do plano já foi removido.</p>
<h2 id="desbaste-2d-problemas">Ligações, entradas e limites</h2>
<p>O programa ordena contornos por proximidade e procura uma <strong>ligação sem subir em Z</strong> quando consegue comprovar passagem livre. A verificação considera a fresa inteira, os limites da região selecionada e as ilhas e paredes protegidas do STL. A ligação é um movimento de corte G1 e pode remover um pequeno residual entre contornos; não comprova que o estoque esteja vazio. Quando a passagem geométrica não pode ser comprovada, conserva uma retração segura. Não há promessa de um único percurso contínuo entre ilhas ou regiões separadas.</p>
<p>Arcos G2/G3 podem reduzir segmentos quando a geometria é verificada. As ligações não transformam a entrada em hélice; entradas verticais continuam possíveis. Ajustes de aceleração e G64 do Mach3 influenciam o tempo real e permanecem independentes da tolerância CAM.</p>
<p><strong>“A fresa não cabe na área nessa altura”</strong> pode indicar diâmetro excessivo, região estreita, altura que encontra o modelo protegido ou uma malha de apoio que não encontrou a passagem. <strong>“Altura automática exige faces horizontais”</strong> pede uma seleção plana compatível ou outra referência. Se a antecessora estiver pendente, recalcule-a antes de insistir no acabamento.</p>
<p>A simulação geométrica não certifica a fixação, a haste ou o porta-ferramenta. Continue em <a href="#geometria">Geometria</a>, <a href="#alturas">Alturas</a> e <a href="#simulacao">Simulação</a>.</p>`
 },
 {
  id:'contorno-externo',title:'Contorno 2D',group:'Operações',summary:'Cortar pelo lado interno ou externo da silhueta inteira, sempre em rampa, com profundidades e guias configuráveis.',
  html:`
<p class="lead">O Contorno 2D abre um canal acompanhando a silhueta inteira do STL. Escolha se a fresa passa por dentro ou por fora desse limite. A entrada é sempre em rampa; a operação pode usar uma ou várias profundidades e deixar guias atravessando o canal.</p>
{{diagram:contorno-externo}}
<h2 id="contorno-externo-comportamento">Silhueta e entrada</h2>
<p>Em <strong>Geometria → Usar silhueta inteira do STL</strong>, o programa obtém o contorno inteiro da peça vista de cima. <strong>Externa · fora da silhueta</strong> é o padrão e coloca o corte por fora desse contorno. <strong>Interna · dentro da silhueta</strong> coloca o corte por dentro do mesmo contorno. Interna não significa selecionar somente os furos; os furos não viram canais independentes nesta estratégia.</p>
<p>O centro da fresa é afastado pelo raio e pelo sobremetal para o lado escolhido. Assim, Interna remove uma faixa dentro do limite da peça, enquanto Externa remove uma faixa fora dele. Essa escolha define qual lado recebe o canal e deve corresponder ao resultado que você quer manter. A operação exige fresa de topo reto, começa com T1 e sobremetal zero.</p>
<p>A entrada no material ocorre em <strong>rampa ao longo do contorno</strong>, tanto em passagem única quanto em múltiplas passagens. Uma rampa longa pode completar várias voltas antes de atingir a profundidade. Ao final da descida, a ferramenta conclui o contorno naquela altura. O ângulo controla a entrada; não limita necessariamente as transições curtas de subida e descida das guias retangulares.</p>
<h2 id="contorno-externo-passadas">Passadas e compensação lateral</h2>
<div class="table-scroll"><table><thead><tr><th>Campo</th><th>Como funciona</th></tr></thead><tbody>
<tr><td>Lado da silhueta</td><td>Interna corta dentro do contorno inteiro; Externa corta fora. Fica na aba Geometria e começa em Externa.</td></tr>
<tr><td>Passagens em profundidade</td><td><strong>Passagem única</strong> alcança a linha inferior em uma entrada em rampa. <strong>Múltiplas passagens</strong> divide a altura usando a descida máxima.</td></tr>
<tr><td>Descida máxima por camada · mm</td><td>Vale no modo de múltiplas passagens. A última descida pode ser menor. Na passagem única, toda a espessura percorrida precisa caber no corte útil.</td></tr>
<tr><td>Largura adicional · mm</td><td>Zero abre o canal da própria fresa. Um valor maior acrescenta passadas para dentro em Interna ou para fora em Externa. Não altera o bloco nem muda o lado escolhido.</td></tr>
<tr><td>Passo lateral · mm</td><td>Espaçamento entre passes que ampliam o canal. É relevante quando a largura adicional é maior que zero.</td></tr>
<tr><td>Ângulo da rampa · °</td><td>Inclinação máxima programada para a entrada, entre 0,1° e 10°. A rampa usa o avanço de Mergulho da ferramenta.</td></tr>
<tr><td>Sobremetal · mm</td><td>Afasta o corte da silhueta para preservar material nas paredes. O padrão é zero. Não é a largura adicional do canal.</td></tr>
<tr><td>Tolerância / Malha de apoio · mm</td><td>Ajudam a aproximar e verificar o afastamento da fresa no lado escolhido. O percurso mantém folgas geométricas; não é apenas uma cópia da linha rosa.</td></tr>
</tbody></table></div>
<h2 id="contorno-externo-guias">Guias na aba Geometria</h2>
<p>Ative <strong>Guias de fixação</strong> para preservar pequenas pontes de material. Elas atravessam o canal para o lado escolhido: para dentro em Interna e para fora em Externa. São mantidas nas alturas, nas rampas e em todas as passagens laterais. Para segurarem o material, precisam alcançar material dos dois lados do canal.</p>
<div class="table-scroll"><table><thead><tr><th>Campo</th><th>Significado</th></tr></thead><tbody>
<tr><td>Forma da guia</td><td>Retangular: trecho com altura constante. Triangular: altura cresce até o centro e diminui dos dois lados.</td></tr>
<tr><td>Largura da guia · mm</td><td>Largura de material preservado ao longo da silhueta. O trecho elevado do centro da fresa é maior, pois inclui a compensação do raio.</td></tr>
<tr><td>Altura da guia · mm</td><td>Medida acima da linha inferior da operação. Precisa ser menor que a espessura usinada e alcançar a peça para criar uma ligação.</td></tr>
<tr><td>Posicionamento das guias</td><td>Por distância ao longo de cada contorno, por quantidade em cada contorno ou por cliques manuais na vista superior.</td></tr>
<tr><td>Selecionar guias na vista 3D / Limpar guias</td><td>No modo manual, clique perto da silhueta para posicionar. Clicar novamente em uma posição permite retirá-la. Limpar remove as posições manuais desta operação.</td></tr>
</tbody></table></div>
<h2 id="contorno-externo-programar">Como programar e conferir</h2>
<ol><li>Confira o bloco, a referência G54 e o espaço necessário para o canal.</li><li>Crie <strong>Contorno 2D</strong>, confira T1 e selecione a silhueta inteira em Geometria. Escolha Interna ou Externa conforme o lado que deseja cortar.</li><li>Defina a linha inferior. Esta operação pode usar a margem inferior do bloco, respeitando a base do bloco; acrescentar margem não aprofunda o percurso automaticamente.</li><li>Escolha passagem única ou múltipla, ângulo da rampa e largura adicional. Configure as guias e confira seus marcadores na vista.</li><li>Calcule e simule. Confira o lado cortado e se as guias ligam os dois lados do canal. Depois adicione e ordene a operação na árvore.</li></ol>
<h2 id="contorno-externo-exemplo">Exemplo de profundidades e guias</h2>
<p>Com topo em Z0, linha inferior em Z−6 e descida máxima de 2 mm, o modo múltiplo programa três níveis nominais: Z−2, Z−4 e Z−6, com entradas em rampa. Uma guia de 1 mm medida a partir de Z−6 preserva material até próximo de Z−5, acrescido das folgas do cálculo. Se a base efetiva da peça estiver acima disso, essa guia poderá não alcançar a peça.</p>
<p>Com fresa Ø4 e largura adicional de 2 mm, o canal nominal abre cerca de 6 mm, além das folgas do cálculo. Em Interna, essa ampliação segue para dentro da silhueta; em Externa, para fora. O passo lateral decide quantos percursos são necessários. Confira se resta material para as guias após ampliar o canal.</p>
<h2 id="contorno-externo-limites">Avisos e limites</h2>
<p>Se o contorno interno for estreito demais para a fresa ou para a largura solicitada, o cálculo pode recusar essa geometria. O aplicativo também avisa quando falta apoio para guias ou quando elas ficam abaixo da base do modelo. Esses avisos não avaliam a resistência mecânica da fixação. Ao atualizar o STL, posições manuais reconhecidas podem ser preservadas; posições perdidas pedem revisão. Rotações no plano podem acompanhar as posições, mas inclinações exigem nova conferência.</p>
<p>Uma cadeia aberta impede encontrar a silhueta externa: revise a integridade do STL. Se não for possível verificar a compensação, confira a malha de apoio e a geometria. Veja <a href="#ferramentas">Ferramenta e alcance</a>, <a href="#alturas">Alturas</a>, <a href="#simulacao">Simulação</a> e <a href="#gcode">G-code</a>.</p>`
 },
 {
  id:'paralelo-3d',title:'Paralelo 3D',group:'Operações',summary:'Acabar relevos e superfícies 3D com linhas paralelas cujo Z acompanha o contato da ferramenta com o STL.',
  html:`
<p class="lead">O Paralelo 3D é uma operação de acabamento. As linhas avançam em X ou Y e variam sua altura para acompanhar a superfície da peça, considerando a geometria da fresa.</p>
{{diagram:paralelo-3d}}
<h2 id="paralelo-3d-comportamento">Como o acabamento é calculado</h2>
<p>O aplicativo calcula o contato da ferramenta com os triângulos do STL e refina o percurso conforme a tolerância. Nos trechos curvos ou com mudanças de relevo, pode criar mais pontos; nos trechos simples, preserva segmentos maiores. Essa adaptação ocorre ao longo da trajetória. A distância lateral entre linhas continua sendo um parâmetro independente.</p>
<p>Uma operação nova recebe a <strong>T2 esférica Ø4</strong> da biblioteca e começa com <strong>sobremetal zero</strong>. É possível usar topo reto, esférica ou cônica com ponta esférica, desde que o cadastro corresponda à ferramenta real. A geometria modifica a posição da ponta necessária para tocar a peça; trocar somente o nome ou o número T não troca o formato calculado.</p>
<h2 id="paralelo-3d-campos">Campos da aba Passadas</h2>
<div class="table-scroll"><table><thead><tr><th>Campo</th><th>O que significa</th></tr></thead><tbody>
<tr><td>Direção</td><td>Linhas ao longo do eixo X ou Y de G54. As duas direções podem gerar comprimentos, ligações e marcas diferentes sobre o mesmo relevo.</td></tr>
<tr><td>Passo lateral · mm</td><td>Distância entre linhas. Reduzi-lo aproxima as passadas e costuma reduzir o relevo residual entre elas, aumentando a quantidade de trajetórias.</td></tr>
<tr><td>Sobremetal · mm</td><td>Material preservado sobre a superfície calculada. Zero é o padrão para concluir o acabamento; um valor positivo deixa material para outra etapa.</td></tr>
<tr><td>Tolerância do percurso · mm</td><td>Alvo de aproximação geométrica ao longo das linhas. Não é a altura garantida das marcas entre linhas nem a precisão total da CNC.</td></tr>
<tr><td>Malha de apoio · mm</td><td>Participa da preparação dos limites e da localização da área selecionada. Não substitui o contato adaptativo com os triângulos nem o passo lateral.</td></tr>
<tr><td>Escolher da biblioteca / Presets para esta operação</td><td>Aplicam os dados da ferramenta ou do perfil de material da operação atual. O preset não transforma o Paralelo em desbaste por camadas.</td></tr>
</tbody></table></div>
<h2 id="paralelo-3d-programar">Como programar</h2>
<ol><li>Prepare o material com desbaste adequado antes do acabamento. A visualização de um percurso válido não garante que a fresa possa remover, em uma passada, todo o bloco ainda cheio.</li><li>Crie <strong>Paralelo 3D</strong>. Confira T2 ou aplique outra fresa; na cônica, informe diâmetro da ponta esférica e ângulo por lado.</li><li>Em <strong>Geometria</strong>, use bloco inteiro ou limite pela silhueta, por faces ou por cavidades. Você pode selecionar várias faces, ou várias cavidades; o cálculo usa somente o modo de área ativo.</li><li>Escolha direção, passo lateral, sobremetal e tolerância. Confira os avanços e RPM na aba Ferramenta ou pelos presets.</li><li>Em <strong>Alturas</strong>, delimite a faixa desejada. Calcule, examine os trechos excluídos pelos limites e simule o acabamento junto às operações anteriores.</li></ol>
<h2 id="paralelo-3d-exemplo">Passo lateral e tolerância são diferentes</h2>
<p>Considere uma região de 20 mm na direção transversal das passadas. Um passo de 0,2 mm produz aproximadamente cem intervalos entre linhas; um passo de 0,1 mm produz aproximadamente duzentos. A quantidade exata depende da área, da sua divisão e dos limites.</p>
<p>Agora mantenha o passo em 0,1 mm e altere a tolerância de 0,05 para 0,01 mm. As linhas continuam espaçadas em 0,1 mm, mas cada uma pode receber mais pontos para seguir as curvas. Esse exemplo explica o efeito dos campos; não determina um valor ideal para toda peça. A qualidade física também depende da fresa, do material, da máquina e do processo.</p>
<h2 id="paralelo-3d-ferramentas">Particularidades da fresa cônica</h2>
<p>Na cônica R0,5, o diâmetro informado da ponta deve ser 1 mm. O ângulo é por lado, e o comprimento de corte define até onde o cone participa do modelo da ferramenta. A proteção geométrica usa o corpo cortante, não apenas a pequena ponta esférica. Uma cavidade pode admitir a ponta e ainda assim não admitir o cone na profundidade solicitada.</p>
<p>O comprimento livre é verificado separadamente para o alcance vertical. O programa não possui o modelo completo da haste lisa, pinça, porta-ferramenta ou fixações. A seleção de uma parede curva também não permite acessar uma região escondida por cima: a operação continua limitada a três eixos.</p>
<h2 id="paralelo-3d-conferir">Resultado, desempenho e inspeção</h2>
<p>O Paralelo não possui o antigo bloqueio geral de 350 mil pontos para percursos por tolerância. Ainda há limites práticos de memória, tempo e complexidade; um passo muito pequeno em uma grande área pode gerar muitos movimentos. Antes de relaxar um parâmetro, confira se a região programada é realmente a que precisa de acabamento.</p>
<p>Entre faixas vizinhas do zigue-zague, o aplicativo pode fazer uma ligação lateral curta em <strong>G1, no avanço de corte</strong>, sem levantar antes a ferramenta. A ligação acompanha a diferença de altura entre os extremos e só é aceita quando o volume varrido pela fresa inteira preserva o STL, permanece na área selecionada e respeita a faixa Z. Pequenas cristas entre as faixas podem ser removidas nesse movimento de corte.</p>
<p>Se houver uma parede, ilha, interrupção na seleção ou se a passagem não puder ser verificada, permanece a retração. Regiões separadas e cortes limitados em Z podem continuar produzindo vários trechos. As ligações aceitas aparecem na simulação e são exportadas no G-code; o primeiro acesso, a saída final e as trocas de operação mantêm o Z seguro.</p>
<p>Na cônica, a proteção usa o perfil da ponta e das laterais até o <strong>Corte útil</strong> informado, contra o STL inteiro, inclusive paredes acima da faixa Z selecionada. O limite inferior restringe a ponta; não autoriza atravessar uma parede com a lateral. Quando o cone exige uma posição mais alta que a faixa permite, esse trecho fica sem usinagem. Haste e porta-ferramenta não possuem geometria cadastrada para essa verificação.</p>
<p>Use <a href="#simulacao">Inspecionar acabamento</a> e compare modelo e material simulado; a prévia não representa rugosidade real nem a suavização G64. Veja também <a href="#geometria">Seleções</a>, <a href="#alturas">Alturas</a> e <a href="#gcode">Exportação Mach3</a>.</p>`
 }
];
