// As seis edições compartilham as mesmas âncoras.
export const rotaryChapters=[
{
 id:'quatro-eixos',title:'Escolha do modo e configuração do bloco',
 summary:'Uma peça e um eixo rotativo (A ∥ X ou B ∥ Y). Escolha se a peça deve girar entre os cortes ou durante a usinagem.',
 html:`
<p>Em um projeto vazio, abra o seletor de usinagem no canto superior esquerdo, ao lado de <strong>Abrir projeto</strong>. Escolha o modo <strong>antes de importar</strong>. Você pode experimentar o cabo de exemplo. Ao importar sua peça, ela substitui o exemplo. Depois da importação, abra outra aba de projeto para mudar de modo.</p>
<table><thead><tr><th>Modo</th><th>Movimento</th><th>Aplicação</th></tr></thead><tbody>
<tr><td><a href="#indexado">4 eixos indexado</a> · 3+1</td><td>A gira entre posições. Durante o corte em XYZ, A fica parado.</td><td>Fazer faces planas ou furos em vários lados de um modelo 3D.</td></tr>
<tr><td><a href="#rotativo">4 eixos rotativo</a></td><td>X e A trabalham juntos. Z acompanha a superfície quando necessário. Y permanece sobre o eixo durante o corte.</td><td>Gravar letras, aplicar um relevo ou desbastar e acabar um cabo.</td></tr>
</tbody></table>
<p>O menu acompanha o arquivo. No rotativo, um vetor mostra o Trace cilíndrico. Um mapa de altura permite criar um Relevo cilíndrico. Um modelo 3D oferece desbaste e acabamento. Para distribuir vários modelos em um bloco, use três eixos.</p>
<p>Os novos comandos <a href="#furacao-fresamento">Fresamento de furos</a>, Alojamentos de parafusos, Rosqueamento com fresa, Rosqueamento com macho e <a href="#contorno-externo-chanfro">Chanfro 2D</a> exigem uma configuração XYZ. A Furação continua disponível no modo indexado. Escolher um controlador com quatro eixos não acrescenta operações exclusivas de XYZ à barra de operações rotativas.</p>
<p>No <a href="#gcode-masso">MASSO G3</a>, use G54 e uma única ferramenta entre T1 e T100 por arquivo rotativo. Confira a retração de segurança antes de cada indexação. O corte simultâneo exige G93 e avanço em cada bloco interpolado. As opções de troca pelo controlador e G81/G82 valem somente para XYZ.</p>
<h2 id="quatro-maquina">Confira a máquina e a fixação</h2>
<ol><li>Em <a href="#maquinas">Máquinas</a>, escolha A paralelo a X para este exemplo. As medidas da máquina padrão são exemplos. Verifique o curso angular, o avanço máximo e a aceleração. Só habilite múltiplas voltas se o equipamento permitir.</li>
<li>Informe o lado, diâmetro e comprimento da placa. Confira a quantidade de castanhas, o diâmetro de aperto, a largura, a altura radial, o avanço em X e a posição da primeira castanha em A0. Meça o corpo e o cone do contraponto. Escolher o lado da placa mantém o sentido de X.</li>
<li>Informe o diâmetro e o comprimento do porta-ferramentas, o comprimento livre da fresa e o diâmetro da haste. Confira a margem de segurança e <strong>Limitar usinagem perto da fixação</strong>. Revise as exclusões em laranja e os furos omitidos. A verificação depende dos componentes cadastrados. Aplique a máquina ao projeto.</li></ol>
<h2 id="quatro-bloco">Oriente a peça e defina o bruto</h2>
<p>Em <strong>Configuração → Orientação</strong>, alinhe o comprimento com X. Confira qual face está para cima em A0 e aplique a orientação. Girar a vista com o mouse muda apenas a câmera.</p>
{{screenshot:rotary-setup}}
<p>No indexado, abra <strong>Bloco</strong>. Informe o comprimento total em X e o diâmetro do cilindro ou a largura Y e a altura Z do bloco retangular. <strong>Centro Y</strong> e <strong>Centro Z</strong> localizam o eixo de giro em relação ao centro da caixa que envolve o modelo orientado. Para uma peça centrada, deixe ambos em zero. Confira o raio da fixação, a folga radial e o avanço de A em graus por minuto. Aplique o bloco antes de criar operações.</p>
<p>No rotativo, use um cilindro. Confira as dimensões em <strong>Passadas</strong> no Trace ou em <strong>Geometria → Montagem e tarugo</strong> nas operações de superfície. Centro X e Fase angular posicionam o desenho. Eixo ΔY e Eixo ΔZ localizam o eixo de giro no modelo 3D. Esses ajustes mantêm o zero da máquina.</p>
<aside class="warning">A usinagem em quatro eixos é experimental. Meça a montagem real. Um bloco quadrado de 36 × 36 mm varre um raio de aproximadamente 25,46 mm ao girar, embora o topo em A0 fique apenas 18 mm acima do eixo. Considere também as castanhas salientes, a folga e o curso disponível em Z.</aside>
<p>Antes de conferir o programa, veja <a href="#zeramento-a">como zerar o G54 e definir A0</a>.</p>`
},
{
 id:'zeramento-a',title:'Zeramento do G54 e do eixo A',
 summary:'Nos dois modos de quatro eixos, a origem fica no meio do comprimento do bruto, sobre o eixo de giro. O Oficina CAM calcula as coordenadas. O zeramento é feito no controlador.',
 html:`
<h2 id="zero-referencia">Localize a origem sem cortar</h2>
<p>Considere o comprimento total do bloco, incluindo as duas reservas para fixação. O cabo do exemplo tem 80 mm de comprimento em um bruto de 124 mm. As pontas do bloco estão em X−62 e X+62. As extremidades do modelo estão em X−40 e X+40. A linha Y0 Z0 coincide com o eixo físico de giro.</p>
{{rotary-zero}}
<h2 id="zero-procedimento">Exemplo com um cilindro de Ø36 × 124 mm</h2>
<ol>
<li><strong>Prepare a máquina.</strong> Faça o referenciamento conforme o fabricante. Selecione o sistema de trabalho G54 e confira a unidade em milímetros. Fixe a peça, pare o spindle e afaste a fresa. Confira o diâmetro real e o batimento em uma superfície cilíndrica concêntrica. Se o bruto for irregular, use uma barra de referência calibrada.</li>
<li><strong>X0 · meio do comprimento.</strong> Localize as duas faces com um apalpador adequado ou uma referência conhecida da fixação. Compense o raio do apalpador. O ponto médio é X0. Na ponta direita a coordenada de trabalho deve ser +62 mm, mesmo que uma parte da outra ponta esteja dentro da placa.</li>
<li><strong>Y0 · alinhamento sobre o eixo.</strong> Localize as duas laterais opostas do cilindro na mesma altura. Use o ponto médio das leituras corrigidas. Repita em outra posição de X para conferir o paralelismo. Se o centro variar, corrija a montagem.</li>
<li><strong>Z0 · altura do eixo.</strong> Em Y0, o topo está um raio acima do eixo. Com a ponta da fresa como referência, o contato no topo deve indicar <strong>Z+18 mm</strong> no G54. Sobre um calço de 2 mm apoiado no topo, a leitura deve ser <strong>Z+20 mm</strong>. Compense a espessura do calço ou a altura do sensor uma única vez. Os valores são leituras esperadas da posição de trabalho. O procedimento para ajustar o deslocamento depende do controlador.</li>
<li><strong>A0 · referência angular.</strong> Alinhe uma marca ou face de referência com o topo mostrado no CAM em A0. Defina essa posição como A0 de trabalho conforme o manual do controlador. Antes de girar, afaste a fresa de todo o volume varrido. No sentido padrão, +90° leva o lado +Y para cima. Compare o sentido real com a prévia. Se houver diferença, revise <strong>Inverter sentido físico de A</strong> e recalcule.</li>
</ol>
<aside class="warning">Nunca mande a fresa até Z0 para conferir o centro. Esse ponto fica dentro do material. Zerar no topo deste cilindro deslocaria o programa em 18 mm. Em blocos retangulares ou excêntricos, meça o eixo real a partir de uma referência conhecida. A metade da altura do bruto pode levar a erro.</aside>
<h2 id="zero-conferir">Confira as leituras e os primeiros movimentos</h2>
<p>Um Trace cilíndrico de 0,5 mm de profundidade nesse bruto deve cortar em <strong>Z+17,5 mm</strong>, com Y0. Essa conta vale para a linha em profundidade constante. No acabamento, o percurso compensado varia com a superfície e a fresa. As alturas de contato do exemplo não servem como alturas de retração.</p>
<p>Retire o calço e o apalpador. Confira na prévia do G-code a primeira retração, o posicionamento em X/Y, o sentido de A e os limites de curso. Verifique as folgas seguindo o procedimento de teste em vazio do controlador. Mantenha o mesmo G54 e A0 em todas as faces. Após trocar a ferramenta, confira a nova ponta em relação ao mesmo eixo e siga o <a href="#gcode">procedimento de troca do pós-processador</a>.</p>`
},
{
 id:'indexado',title:'Usinagem indexada · 3+1',
 summary:'Usine o cabo de exemplo em 0°, 90°, 180° e 270°. Cada posição gera uma operação que pode ser editada separadamente.',
 html:`
<h2 id="indexado-escolher">Escolha uma operação com A parado</h2>
<p>Comece em <a href="#quatro-eixos">4 eixos indexado</a> e confira o <a href="#zeramento-a">G54 e A0</a>. Você pode usar <a href="#faceamento">Faceamento</a>, <a href="#desbaste-2d">Desbaste 2D</a>, <a href="#contorno-externo">Contorno 2D</a>, <a href="#adaptativo-3d">Desbaste 3D</a>, <a href="#paralelo-3d">Paralelo 3D</a>, <a href="#contorno-3d-z">Contorno 3D em Z</a>, <a href="#crista-constante">Crista Constante</a> ou <a href="#furacao">Furação</a>. Um único Paralelo 3D em A0 usina somente o lado exposto.</p>
<h2 id="indexado-lote">Calcule quatro posições de uma vez</h2>
<ol><li>Escolha A0, abra <strong>Desbaste 3D</strong> e confira a fresa e as passadas. Em <strong>Geometria</strong>, use o bloco ou a silhueta. Escolha o ângulo antes de selecionar a geometria.</li>
<li>Marque <strong>Calcular várias posições de A</strong>. A posição atual vem primeiro. Selecione 90°, 180° e 270° na ordem de corte. Ao digitar outro ângulo, confirme com <strong>+ Incluir</strong>.</li>
<li>Em <strong>Alturas</strong>, confira a altura de segurança e as reservas medidas de cada ponta do bloco para dentro. No exemplo de 124 mm, ficam pelo menos 22 mm em cada ponta em torno do modelo de 80 mm. A borda da fresa precisa respeitar esses limites. Aumente as reservas se precisar de mais apoio.</li>
<li>Calcule, confira os percursos e clique em <strong>+ Adicionar 4 operações</strong>. Para acabar a peça, repita com Paralelo 3D e a fresa apropriada. Confira as oito operações na árvore antes de simular.</li></ol>
{{screenshot:rotary-index}}
<p>Para repetir uma operação existente, deixe somente ela marcada e use <strong>Repetir em A</strong>. Quatro posições com incremento de 90° já incluem a original. Recalcule as cópias. O programa aceita até 20 operações. Para o cálculo em lote use bloco, silhueta sem abas ou furos manuais. Selecione faces, cavidades e outras regiões locais separadamente em cada posição.</p>
<h2 id="indexado-limites">Verifique a sustentação da peça e o giro</h2>
<p>No rotativo simultâneo, se faltar superfície para uma volta completa, o cálculo local pode usar faixas longitudinais com giro apenas no Z seguro. Use uma operação isolada com volta inteira e confira as áreas inacessíveis. Não há reaproveitamento das sobras. No acabamento, confirme que o pré-desbaste preservou a ligação da peça aos apoios. A verificação parte do cilindro nominal e exige corte útil até o ponto mais fundo.</p>
<p>Por padrão, o corte para em G54 Z0. Só novas operações 3+1 aceitam limite inferior personalizado negativo. Cadastre placa, castanhas, haste e porta-ferramenta reais e confira o comprimento de corte. A continuidade do material no volume simulado não comprova resistência mecânica. A penetração na placa de sacrifício fica indisponível. Programe o lado oposto para alcançá-lo. O modo 3+1 não usa a altura da operação anterior nem o redesbaste por material restante. A simulação acumula a remoção entre as posições selecionadas, embora cada percurso seja calculado com o eixo parado.</p>
<p>Use <strong>Simular selecionadas</strong>. Confira no grupo de corte a retração, o giro e a próxima entrada. Operações consecutivas no mesmo ângulo compartilham a posição. Revise os ângulos absolutos na ordem da árvore e o Z seguro comum. Confira o material perto das castanhas, do contraponto e do centro. Resolva os alertas de colisão antes de exportar.</p>
<h2 id="indexado-ddcs">DDCS 4.1 e Expert · preparação para o giro indexado</h2>
<p>Em <strong>Máquina → Quarto eixo rotativo · A / B → DDCS 4.1 / Expert · 3+1</strong>, escolha a letra A ou B usada pelo controlador. A letra só muda o endereço no arquivo. Escolha a montagem física separadamente. Esses dois pós permitem girar entre os cortes e mantêm o eixo parado durante o corte XYZ. Entre indexações, os cortes XYZ admitem a opção <a href="#gcode-ddcs-r">Arcos XY com R</a>. O corte simultâneo com G93 está indisponível nesses perfis.</p>
<p>Antes de confirmar a configuração para a prévia ou a exportação, confira a máquina real e a versão do firmware.</p>
<ul><li>Verifique se o eixo é independente, em graus, sem vínculo com outro motor ou com o spindle. Confira o zero físico de trabalho a 0° e o sentido de giro em relação à prévia. Use ângulos absolutos acumulados, sem retorno cíclico a zero.</li>
<li>Confirme que um giro isolado com G1 usa o avanço F do programa em °/min. Confira os limites de velocidade, o G0 interpolado e a ausência de retorno automático ao terminar com M30.</li></ul>
<table><thead><tr><th>DDCS</th><th>Confira no controlador</th></tr></thead><tbody>
<tr><td>4.1</td><td>Mapeamento #033–035, modo cíclico #036 desativado e letra #039. Confira o canal do servospindle em #188–189. Verifique #101 em G-code, a proteção #117 e #120 em interpolação.</td></tr>
<tr><td>Expert</td><td>Confira a letra #443 e o tipo rotativo #449 do quarto eixo, a calibração #9 e o mapeamento #488–492, se disponível. Verifique o spindle em #79–80, #60 em G Code, Ignore F desativado, #72 em interpolação, o limite #222 e #230 em No Action.</td></tr>
</tbody></table>
<aside class="warning">A espera extra após M5 e antes do giro começa em 0 ms. A estabilização após o giro começa em 1 ms. Ajuste cada espera até 60 000 ms conforme a montagem. Os tempos não detectam a parada do spindle nem o travamento do eixo. Verifique a parada, a fixação e a folga real antes de usinar.</aside>`
},
{
 id:'rotativo',title:'Operações com giro contínuo',
 summary:'Escolha a operação pelo tipo de arquivo. O controlador precisa coordenar os movimentos com A ou B em graus e aceitar avanço por tempo inverso G93.',
 html:`
<h2 id="rotativo-trace">Trace cilíndrico · desenhos e textos</h2>
<p>Em <strong>4 eixos rotativo</strong>, abra um DXF ou SVG ou use Texto de traço único no <strong>Trace cilíndrico</strong>. Converta outras fontes em curvas antes da importação. Confira o cilindro em Passadas e selecione os traços em Geometria. X segue o comprimento. O Y do desenho envolve o cilindro na escala original. Uma altura de um quarto da circunferência ocupa 90°.</p>
<p>Ajuste Centro X e Centro A para posicionar o desenho. A altura selecionada deve caber em uma volta (π × diâmetro). Confira a profundidade, a largura real do sulco e as reservas nas pontas. Veja a prévia sobre o cilindro e os deslocamentos entre traços separados. Use um projeto próprio para o Trace cilíndrico.</p>
<h2 id="rotativo-relevo">Relevo cilíndrico · PNG ou JPG</h2>
<p>Abra um mapa de altura em <strong>Relevo 3D</strong>. Ajuste recorte e escala, crie o relevo e selecione <strong>Relevo cilíndrico</strong>. Mantenha o mapa plano, sem inclinação. A largura segue X e a altura envolve uma volta completa. O ponto mais alto fica no raio externo. Altura radial determina quanto o ponto mais baixo recua. A base plana é ignorada.</p>
<p>Ajuste a fase angular para posicionar o meio da imagem. As bordas superior e inferior se encontram do lado oposto. Se o app ajustar diferenças entre as bordas, inspecione a emenda. Uma imagem repetível com bordas coincidentes facilita a continuidade do desenho.</p>
<h2 id="rotativo-desbaste">Desbaste rotativo 3D e material restante</h2>
<ol><li>Importe um único modelo 3D, alinhe o comprimento com X e confira o cilindro e o eixo. Em <strong>Desbaste rotativo 3D</strong>, escolha uma fresa de topo reto ou esférica. Ajuste o passo radial, o passo máximo e o sobremetal. Calcule e adicione a operação.</li>
<li>Para usar uma fresa menor, adicione outro desbaste e marque <strong>Usar material restante acumulado</strong>. O app pula apenas os trechos comprovadamente no vazio. Mantenha os desbastes anteriores selecionados na ordem original. Ao editar um deles, recalcule as operações dependentes.</li>
<li>Abra <strong>Acabamento rotativo contínuo</strong>. Confira a sobra máxima antes do acabamento. Se a estimativa ultrapassar o limite, faça um redesbaste ou marque <strong>Retirar excesso antes de acabar</strong> para gerar pré-passadas com a própria fresa de acabamento. Verifique se ela suporta essas entradas. O acabamento mantém todas as passadas.</li></ol>
<h2 id="rotativo-acabamento">Acabamento do cabo ou do relevo</h2>
<p>Use uma fresa esférica ou cônica esférica, como a T3. Confira diâmetro da ponta, ângulo por lado, corte útil e folga do porta-ferramentas. Sem histórico de desbaste, confirme <strong>Peça preparada para acabamento</strong> somente após verificar a sobra real. A camada única de acabamento pressupõe uma peça preparada, mas a simulação começa com o cilindro cheio.</p>
<table><thead><tr><th>Estratégia</th><th>Movimento</th></tr></thead><tbody>
<tr><td>Longitudinal</td><td>Percorre X e avança em A para a passada seguinte.</td></tr>
<tr><td>Circular</td><td>Percorre a circunferência ou o arco escolhido e avança em X.</td></tr>
<tr><td>Espiral contínua</td><td>Avança em X enquanto A gira. Exige faixas de 360° e ângulos acumulados, sem voltar a zero a cada volta.</td></tr></tbody></table>
<p>Confira passo máximo, crista alvo e tolerância. A crista define um espaçamento nominal na ponta esférica. A inclinação e o acesso da fresa afetam o resultado. Se faltar superfície radial, confira a malha e o centro do eixo. Revise pontas omitidas. Reentrâncias podem reter material.</p>
{{screenshot:rotary-cut}}
<h2 id="rotativo-regioes">Limite a área de usinagem</h2>
<p>Em <strong>Geometria → Regiões rotativas</strong>, escolha uma faixa de 360° ou um setor angular. Informe os limites em X, A inicial e amplitude ou marque dois pontos na peça. O app seleciona primeiro o arco menor. Use <strong>Outro arco</strong> para trocar de lado. Confira o mapa do cilindro aberto. Mantenha as regiões separadas e mais largas que a fresa. A fresa inteira fica dentro dos limites, por isso pode sobrar material nas bordas. Em setores, use passadas circulares ou longitudinais.</p>
<h2 id="rotativo-saida">Simule e pós-processe</h2>
<p>Confira <a href="#zeramento-a">G54 e A0</a>, folgas, reservas nas pontas e percurso com o porta-ferramentas visível. Verifique o curso para várias voltas e a folga dos cabos. Examine retrações, emenda, material restante e eventuais pausas. Escolha um <a href="#gcode">pós-processador compatível com G93</a>. Nos blocos de corte por tempo inverso, F corresponde ao inverso do tempo do movimento em minutos. Interpretá-lo como mm/min altera a movimentação.</p>`
}
];
