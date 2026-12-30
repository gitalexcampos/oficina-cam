import {fixtureChapter} from '../shared/fixtures.mjs';
// Manual chapters checked against the editable application modules.
export const toolChapters = [
fixtureChapter('pt'),
{
 id:'maquinas',title:'Máquinas e tempo de usinagem',group:'Ferramentas e materiais',
 summary:'Cadastre máquinas, aplique seus limites ao projeto e estime o tempo incluindo aceleração, cantos e pausas.',
 html:`<p>Abra <strong>Configuração → Máquina</strong>. Projetos novos usam a <strong>CNC XYZ + A</strong>, com velocidade máxima e rápidos de 3.000 mm/min e aceleração de 150 mm/s². Projetos existentes mantêm a máquina salva. Substitua as medidas e os limites de exemplo pelos da sua montagem.</p><p>Para <a href="#quatro-eixos">quatro eixos</a>, confira o acionamento de A, o curso angular, o avanço em graus/min, a aceleração em graus/s² e a possibilidade de giro contínuo. Informe o lado da placa, a abertura e a fase das castanhas, o contraponto, o porta-ferramentas e a margem de segurança. A abertura de exemplo acompanha o tamanho do bloco. A fixação real precisa ser conferida na máquina.</p>
 <h2 id="maquinas-cadastro">Biblioteca e máquina do projeto</h2>
 <ol><li>Escolha uma máquina na biblioteca ou clique em <strong>+ Nova máquina</strong>.</li><li>Preencha o nome e os limites. Use <strong>Salvar na biblioteca</strong> para guardar o cadastro neste navegador ou instalação.</li><li>Clique em <strong>Aplicar ao projeto</strong> para atualizar a estimativa e a simulação do trabalho atual.</li></ol>
 <p>Selecionar ou salvar um cadastro não o aplica automaticamente. O projeto guarda sua própria cópia: editar ou excluir a biblioteca não modifica projetos existentes. <strong>Dados do projeto</strong> restaura os campos dessa cópia. Use <strong>Exportar biblioteca</strong> e <strong>Importar biblioteca</strong> para levar todos os cadastros em JSON a outro computador. O arquivo <code>.ofcam</code> já leva a máquina aplicada, mesmo sem o cadastro na biblioteca de destino.</p>
 <p>Para <a href="#furacao-macho">rosqueamento com macho</a>, a máquina tem um ajuste específico para LinuxCNC G33.1, desligado de fábrica. Confira a faixa de RPM e o sobrecurso de inversão medido antes de ativá-lo. O cadastro por si só não verifica o sincronismo do spindle.</p>
<h2 id="maquinas-campos">Campos da máquina</h2>
 <table><thead><tr><th>Campo</th><th>Uso</th></tr></thead><tbody>
 <tr><td>Velocidade máxima · mm/min</td><td>Limita a velocidade estimada. O movimento continua respeitando o avanço solicitado pela operação.</td></tr>
 <tr><td>Aceleração · mm/s²</td><td>Limita o crescimento e a redução da velocidade. Movimentos curtos podem terminar antes de atingir o avanço nominal.</td></tr>
 <tr><td>Avanço rápido · mm/min</td><td>Velocidade de referência para G0, sujeita aos limites da máquina e dos eixos.</td></tr>
 <tr><td>Desvio nos cantos · mm</td><td>Parâmetro do modelo de velocidade nas mudanças de direção, inicialmente 0,02 mm. Menor valor estima frenagens maiores; zero estima parada nos cantos. Não altera a geometria nem configura G64/CV no Mach3.</td></tr>
 <tr><td>Troca manual estimada · s</td><td>Tempo acrescentado quando a sequência pede troca de fresa. Zero não estima a espera humana. Não cria uma pausa nova no G-code.</td></tr>
 <tr><td>Limites por eixo X/Y/Z</td><td>Velocidades e acelerações individuais. Em branco herdam os valores gerais. O cálculo considera os componentes do movimento nos eixos G54.</td></tr>
 <tr><td>Ø porta-ferramenta / Comprimento do porta-ferramenta · mm</td><td>Envelope cilíndrico da montagem da máquina. Usado nas verificações de alcance, paredes e fixadores. Em branco significa geometria desconhecida.</td></tr>
 </tbody></table>
 <h2 id="maquinas-modelo">Aceleração e reprodução</h2>
 <p>O planejador considera o comprimento, avanço e direção dos movimentos; faz a previsão das frenagens necessárias nos próximos segmentos. Segmentos colineares mantêm continuidade. Reversões, cantos, arcos e limites de eixo reduzem a velocidade disponível. A posição da ferramenta na reprodução acompanha aceleração, trecho em velocidade constante e desaceleração, em vez de dividir o tempo proporcionalmente à distância.</p>
 <p>Considere três segundos por operação para a partida do spindle (<code>G4 P3</code>, ou G4 P3000 no DDCS e no MASSO G3). No Mach3, se você escolher milissegundos para a <a href="#furacao-ciclos">pausa de furação</a>, a partida também usa <code>G4 P3000</code>. Confira a unidade no controlador. No Estlcam, a espera depende da configuração do controlador. Informe à parte o tempo da troca manual. Monte a primeira ferramenta antes de começar. A árvore soma as operações calculadas e a simulação considera a sequência selecionada.</p><p>Os limites de velocidade e aceleração XYZ atualizam a estimativa. Os limites de A também podem afetar a indexação e os avanços em tempo inverso. Ao mudar a fixação ou as dimensões do porta-ferramentas, recalcule e confira novamente as folgas e o programa.</p>
 <h2 id="maquinas-limites">Como interpretar a estimativa</h2>
 <p>Este é um modelo cinemático aproximado, não um emulador do Mach3. O desvio do modelo não corresponde diretamente a CV Distance Tolerance. Não calcula jerk, atrasos da controladora, overrides, flexão, perda de velocidade sob carga ou tempo humano não informado. O deslocamento desde a posição inicial desconhecida da CNC até o início do programa também não é estimado. Ajuste os campos com os valores reais da máquina e compare com trabalhos cronometrados.</p>
 <p>Para comparar estratégias de desbaste, mantenha máquina, ferramenta, bloco e limites. Compare tempo de corte e ligações para a mesma seleção. Paradas exatas e segmentos curtos podem aumentar o tempo mesmo em percurso menor.</p>`
},
{
 id:'ferramentas',title:'Ferramentas e parâmetros de corte',group:'Ferramentas e materiais',
 summary:'Cadastre as fresas, diferencie corte útil de comprimento livre e entenda avanço, avanço por dente, mergulho, RPM e Vc.',
 html:`<p>A biblioteca guarda ferramentas para reutilizar. Cada operação recebe uma <strong>cópia dos parâmetros</strong>: editar ou excluir o cadastro não modifica uma operação que já foi salva. Isso permite abrir um projeto em outro computador sem depender da biblioteca daquele navegador.</p>
 {{diagram:ferramentas}}
 <h2 id="ferramentas-cadastrar">Cadastrar e aplicar</h2>
 <ol><li>Abra <strong>Ferramentas</strong> no menu superior e clique em <strong>+ Nova ferramenta</strong>. <strong>Copiar da operação</strong> preenche um cadastro a partir da fresa atual.</li><li>Informe nome, número T, geometria, medidas reais e parâmetros de corte. Use <strong>Salvar ferramenta</strong>.</li><li>Na operação, abra <strong>Passadas → Escolher da biblioteca</strong>, escolha a fresa e clique em <strong>Aplicar ferramenta</strong>. Também existe <strong>Usar na operação</strong> no cadastro.</li><li>Confira os dados na aba <strong>Ferramenta</strong>, recalcule e atualize a operação. O botão <strong>← Voltar à operação</strong> retorna da biblioteca à edição.</li></ol>
 <p>O seletor conserva a ferramenta associada quando ela ainda corresponde ao cadastro. Se a fresa de um projeto não existir na biblioteca local, os campos da operação continuam preenchidos com os dados do projeto. Escolher outra ferramenta substitui apenas esses dados.</p>
<p>Em <strong>Furação</strong>, escolha a fresa de topo reto na operação. Em <strong>Contorno 2D</strong>, selecione <strong>Descida vertical por camada</strong> com essa fresa. Durante a sessão, o cálculo, o recálculo, a prévia e a exportação dispensam nova confirmação dessa escolha. Ela vale só para a operação e a fresa escolhidas, mesmo que outra use o mesmo T.</p>
<p>Ao reabrir um arquivo, copiar uma operação ou receber uma nova proposta de IA ou plugin, confira a fresa em <strong>Passadas → Escolher da biblioteca</strong> e clique em <strong>Aplicar ferramenta</strong>. Confira o avanço axial. Cabe ao operador verificar o corte ao centro, a capacidade de mergulho e a fixação da peça antes de liberar o programa.</p>
 <p>Na biblioteca inicial, T19 e T20 são <a href="#furacao-rosca">fresas de rosca</a> de perfil único e múltiplo. T21 e T22 são <a href="#furacao-macho">machos de corte e de conformação</a>. Antes de aplicar um preset, confira a geometria e o passo da ferramenta instalada. Bibliotecas já personalizadas podem ter outros números T.</p>
<h2 id="ferramentas-campos">Campos da ferramenta</h2>
 <table><thead><tr><th>Campo</th><th>Unidade e uso</th></tr></thead><tbody>
 <tr><td>Nome / Número T</td><td>Nome descritivo e identificador inteiro de 1 a 999. A biblioteca exige números T únicos.</td></tr>
 <tr><td>Tipo / Geometria</td><td>Escolha a geometria de acordo com a operação. Na furação, use a ferramenta do ciclo ou uma fresa de topo reto compatível. Use fresa de topo reto no fresamento de furos e fresa de rosca ou macho na operação de rosqueamento correspondente. Confira os demais perfis em ferramentas especiais.</td></tr>
 <tr><td>Diâmetro</td><td>Na cônica esférica, informe o <strong>diâmetro da ponta esférica</strong> em mm. R0,5 equivale a Ø1 mm. Na cônica de topo reto, informe o diâmetro da ponta plana. Na fresa em V, informe separadamente o diâmetro máximo de corte e o diâmetro da ponta.</td></tr>
 <tr><td>Ângulo por lado</td><td>Graus entre a lateral do cone e o eixo da fresa. Um ângulo total de 8,36° corresponde a 4,18° por lado.</td></tr>
<tr><td>Fresa em V</td><td>Informe o ângulo total, o diâmetro máximo de corte e o comprimento útil. Use diâmetro de ponta zero para ponta aguda. O sulco de uma ponta plana tem pelo menos a largura da ponta.</td></tr><tr><td>Broca</td><td>Informe o ângulo total da ponta e o corte útil. A ponta avança abaixo da parte cilíndrica de um furo cego. Confira o Z da ponta e a folga sob o bloco.</td></tr>
 <tr><td>Corte útil</td><td>Comprimento das arestas que cortam, em mm. Limita a descida por camada nas estratégias que fazem desbaste.</td></tr>
 <tr><td>Comprimento livre abaixo da pinça</td><td>Distância real da ponta até a fixação, em mm. Limita o alcance total em Z. Em branco, o cálculo usa o corte útil como limite conservador. Não representa a forma da haste ou do porta-ferramenta.</td></tr>
 <tr><td>Número de cortes</td><td>Quantidade de arestas, de 1 a 12. Participa do cálculo do avanço por dente.</td></tr>
 <tr><td>Avanço</td><td>Velocidade dos cortes programados, em <strong>mm/min</strong>.</td></tr>
 <tr><td>Mergulho</td><td>Velocidade de entrada, em mm/min. Alimenta os mergulhos e as entradas em rampa/hélice conforme a estratégia; não há três campos de velocidade separados.</td></tr>
 <tr><td>Rotação</td><td>RPM do spindle solicitado no G-code.</td></tr>
 <tr><td>Avanço por dente / Vc</td><td>Referências sincronizadas, explicadas abaixo.</td></tr>
 <tr><td>Material / observações</td><td>Texto livre para fabricante, referência e informações do cadastro. Não escolhe automaticamente um preset.</td></tr>
 <tr><td>Z seguro na operação</td><td>Ajuste a retração em <a href="#alturas">Alturas</a>. Em quatro eixos, confira a folga acima de todo o volume varrido no giro.</td></tr>
 </tbody></table>
 <h2 id="ferramentas-especiais">Fresas especiais e perfis personalizados</h2>
<p>Para topo com raio de canto, confira o raio e a base plana. Na cônica de topo reto, confira a ponta e o ângulo por lado. Reserve a fresa de pastilhas para Faceamento. Use Arredondamento de bordas em linhas compatíveis no Contorno 2D ou na Gravação em Linha.</p>
<p>Na fresa barril, informe o diâmetro máximo, o da ponta, o raio de canto R1, o raio lateral R2 e o corte útil. Confira haste, alcance e desbaste prévio antes do Paralelo 3D em camada única ou do Contorno 3D em Z.</p>
<p>Para um perfil personalizado, confira a meia seção da ponta até a haste. Defina os trechos retos e circulares e informe separadamente o pescoço e o rolamento quando existirem. O acabamento 3D aceita perfis convexos compatíveis, sem reentrância, pescoço ou rolamento. Para perfis reentrantes, confira a entrada e a saída lateral. <a href="#gravacao-linha-canais">Canais e encaixes de três eixos</a>.</p>
<p>Para uma fresa de perfil personalizado compatível, veja o <a href="#paralelo-3d-pre-desbaste">pré-desbaste automático com uma segunda fresa de topo reto</a>.</p>
<h2 id="ferramentas-alcance">Analisar alcance da ferramenta</h2>
 <p>O mapa de alcance aceita fresas de topo reto, esféricas e cônicas esféricas. Confira brocas e fresas em V nas próprias operações.</p>
<p>Abra a seta junto de <strong>Simular</strong> e escolha <strong>Analisar alcance</strong> ou use o painel do modelo. Selecione a fresa, defina a resolução espacial e clique em <strong>Analisar</strong>. O mapa usa a orientação atual da montagem. Repita com outra ferramenta para comparar. <strong>Ocultar mapa</strong> restaura a vista normal.</p>
 <p>A análise procura posições de contato da parte cortante sem invasão do modelo na aproximação por cima, incluindo contato lateral em superfícies inclinadas. Usa o diâmetro da esfera da ponta, o ângulo por lado e o corte útil da cônica. Uma ponta R0,5 que cabe na abertura não garante acesso ao fundo: o cone pode tocar as paredes antes dela.</p>
 <table><thead><tr><th>Cor</th><th>Interpretação</th></tr></thead><tbody><tr><td>Verde</td><td>Contato e aproximação vertical encontrados nos pontos analisados, com os componentes considerados.</td></tr><tr><td>Vermelho</td><td>A geometria impede o contato considerado na orientação de três eixos.</td></tr><tr><td>Âmbar</td><td>Resultado inconclusivo: faltam dados, a resolução é insuficiente ou o orçamento de análise foi atingido.</td></tr></tbody></table>
 <p>A fresa guarda o <strong>Diâmetro da haste</strong> e o comprimento livre. O <strong>Diâmetro / comprimento do porta-ferramenta</strong> fica em <strong>Configuração → Máquina</strong> e vale para as fresas usadas nessa máquina. São envelopes cilíndricos: a haste ocupa o trecho entre o corte útil e o comprimento livre, e o porta-ferramenta começa na face de fixação, à distância do comprimento livre desde a ponta. O painel identifica os componentes incluídos e os dados ausentes; não inventa medidas para os cadastros antigos.</p>
 <p>Triângulos grandes são subdivididos e recebem várias amostras para examinar porções menores. A cor resume os pontos analisados, não uma prova contínua de cada ponto da área entre eles. A resolução define a escala da análise visual, não a tolerância dos percursos; detalhes menores podem exigir uma resolução mais fina. Resultado misto ou inconclusivo usa âmbar. O mapa não representa fixações, cursos ou flexão da ferramenta, e não substitui a verificação de um programa de usinagem. A análise usa o porta-ferramenta da máquina aplicada ao projeto, inclusive quando você escolhe uma fresa da biblioteca. Alterar sua geometria exige refazer a análise e recalcular as operações.</p>
 <p><strong>Alcance não é estoque restante.</strong> Uma região verde pode continuar cheia porque nenhum percurso passou por ela. O desbaste restante usa a remoção prevista pelos movimentos anteriores; o mapa de alcance consulta a geometria do modelo e da ferramenta, sem supor material já removido. Uma nova orientação ou outro STL exige nova análise.</p>
 <h2 id="ferramentas-sincronizacao">Avanço por dente e velocidade de corte</h2>
 {{diagram:parametros-corte}}
 <p><code>F = fz × n × z</code>, em que F é avanço em mm/min, fz é mm/dente, n é RPM e z é número de cortes. <code>Vc = π × D × n ÷ 1000</code>, com D em mm e Vc em m/min.</p>
 <table><thead><tr><th>Quando você altera</th><th>O que o aplicativo recalcula</th></tr></thead><tbody>
 <tr><td>Avanço</td><td>Avanço por dente; conserva RPM e número de cortes.</td></tr>
 <tr><td>Avanço por dente</td><td>Avanço em mm/min.</td></tr>
 <tr><td>RPM ou número de cortes</td><td>Avanço, conservando o avanço por dente. RPM também atualiza Vc.</td></tr>
 <tr><td>Vc</td><td>RPM e avanço, conservando o avanço por dente.</td></tr>
 <tr><td>Diâmetro</td><td>Vc; conserva RPM e avanço.</td></tr>
 </tbody></table>
 <p><strong>Exemplo matemático:</strong> Ø4 mm, 2 cortes, 15.000 RPM e 1.800 mm/min resultam em fz = 0,06 mm/dente e Vc ≈ 188,50 m/min. São contas de referência, não uma recomendação de usinagem. Na cônica e na esférica, o diâmetro efetivo de contato pode variar; Vc usa o diâmetro informado no cadastro.</p>
 <h2 id="ferramentas-iniciais">Biblioteca inicial e números repetidos nas operações</h2>
 <table><thead><tr><th>Cadastro inicial</th><th>Geometria</th><th>Corte útil / livre</th><th>Avanço / mergulho / RPM</th></tr></thead><tbody>
 <tr><td>T1</td><td>Topo reto Ø4 mm</td><td>15 / 40 mm</td><td>1.800 / 300 mm/min / 15.000 RPM</td></tr>
 <tr><td>T2</td><td>Esférica Ø4 mm</td><td>12 / 40 mm</td><td>1.800 / 300 mm/min / 15.000 RPM</td></tr>
 <tr><td>T3</td><td>Cônica R0,5; 4,18° por lado</td><td>20 / 40 mm</td><td>1.800 / 300 mm/min / 18.000 RPM</td></tr>
 </tbody></table>
 <p>T1–T3 têm dois cortes. Uma biblioteca nova também contém brocas HSS em T4–T7 (Ø5, 3, 6 e 8 mm, 118°) e fresas em V em T8–T10 (60°, 30° e 90°, Ø3,175 mm com ponta de 0,1 mm). Bibliotecas existentes podem usar outros números T. Confira a ferramenta montada.</p>
<p>A biblioteca inicial também inclui os exemplos abaixo. Ao adicionar os novos modelos, o Oficina CAM preserva os números T existentes e escolhe um número livre quando o sugerido já está em uso. Identifique a ferramenta pela geometria antes de aplicar um preset ou exportar.</p>
<ul><li>T11 rabo de andorinha, T12 canal T e T13 Keyhole. Confira o pescoço, a entrada e a saída lateral antes de qualquer subida do eixo Z.</li>
<li>T14 topo com raio de canto, T15 cônica de topo reto e T16 faceamento com pastilhas. Confira o raio, o ângulo por lado ou as dimensões do cabeçote.</li>
<li>T17 arredondamento de bordas. Selecione <a href="#contorno-externo-linhas">linhas no Contorno 2D</a> ou segmentos compatíveis na Gravação em Linha. T18 barril. Confira o desbaste prévio e a folga do porta-ferramenta.</li></ul>
<p>No <a href="#rotativo">acabamento rotativo contínuo e no relevo cilíndrico</a>, use fresa esférica ou cônica esférica. Para a T3, informe o diâmetro da ponta esférica Ø1 mm e o ângulo de 4,18° por lado. Confira a folga entre a peça e a parte mais larga do cone, a haste e o porta-ferramentas.</p><p>O projeto pode guardar geometrias diferentes com o mesmo T. Use um número próprio para cada ferramenta antes de exportar. O Mach4 e os programas com troca manual por M0 rejeitam números ambíguos.</p>
 <h2 id="ferramentas-backup">Buscar, excluir e transferir</h2>
 <p>Use <strong>Buscar ferramenta</strong> por nome ou número. <strong>Excluir</strong> pede confirmação e remove apenas o cadastro, preservando operações salvas. <strong>Exportar biblioteca .json</strong> cria um backup. A importação acrescenta registros e ignora cópias idênticas; um T já existente com outros dados cancela a importação inteira, sem sobrescrever ferramentas. A biblioteca comporta até 500 ferramentas e o backup importado deve ter até 1 MB.</p>
 <p>O armazenamento pertence ao navegador, perfil e endereço usados. Para outro computador, leve o <a href="#projetos">projeto .ofcam</a> e, se quiser os cadastros reutilizáveis, os JSON de ferramentas e <a href="#presets">presets</a>.</p>`
},
{
 id:'presets',title:'Presets por fresa, material e operação',group:'Ferramentas e materiais',
 summary:'Edite receitas por operação, entenda os percentuais do diâmetro e aplique os valores somente à programação atual.',
 html:`<p>Um preset é um conjunto de parâmetros associado a uma <strong>fresa cadastrada</strong>, um <strong>material</strong> e uma <strong>operação</strong>. O mesmo material pode ter valores diferentes para Faceamento, Desbaste em camadas, Desbaste 3D, Desbaste 2D, Contorno 2D e Paralelo 3D.</p>
 <h2 id="presets-aplicar">Aplicar na operação</h2>
 <ol><li>Na aba <strong>Passadas</strong>, aplique a ferramenta desejada no quadro <strong>Escolher da biblioteca</strong>.</li><li>No quadro <strong>Presets para esta operação</strong>, selecione o <strong>Material</strong>.</li><li>Clique em <strong>Aplicar nesta operação</strong>. O programa usa o perfil correspondente à estratégia atual.</li><li>Confira os campos substituídos, recalcule e atualize a operação da árvore.</li></ol>
 <p>Selecionar um material não aplica valores por si só. Editar ou salvar um preset também não altera automaticamente as operações existentes. O preset não troca a fresa, não altera as seleções de geometria, não muda bloco, zero, sobremetal ou Z seguro.</p>
<p>Na furação, confira avanço, RPM e profundidade por mergulho conforme o corte útil. Brocas e machos também têm cadastro de aço baixo carbono. Aplique apenas valores conferidos para a ferramenta e a peça. A aparência do material na simulação não altera os parâmetros de corte.</p>
<p>As fresas em V usam o preset de chanfro no Chanfro 2D e nos alojamentos cônicos de parafusos. A fresa de topo reto usa as velocidades do Desbaste 2D no fresamento de furos e nos rebaixos cilíndricos. Essas operações copiam apenas avanço, mergulho e rotação. Defina a geometria e as profundidades separadamente. Gravação em Linha e Entalhe em V não usam esse seletor.</p>
 <p>Confira também os campos que cada preset altera em <a href="#furacao">furação e roscas</a> e no <a href="#contorno-externo-chanfro">chanfro</a>.</p>
<h2 id="presets-cadastro">Editar ou criar material</h2>
 <ol><li>Abra a seta junto de <strong>Ferramentas</strong> e escolha <strong>Presets</strong> ou abra a <strong>Biblioteca de presets</strong> na operação.</li><li>Escolha <strong>Ferramenta cadastrada</strong> e <strong>Material</strong>. Para acrescentar outro, use <strong>Novo material</strong> e informe o nome.</li><li>No campo <strong>Operação</strong>, escolha qual receita deseja editar. Trocar esse seletor conserva as edições dos outros perfis do mesmo material.</li><li>Preencha os valores e clique em <strong>Salvar preset</strong>. Use <strong>Descartar alterações</strong> para voltar ao que estava gravado.</li><li>Se estiver programando, <strong>← Voltar à operação</strong> retorna ao painel de usinagem.</li></ol>
 <p>Ao criar um material, o primeiro perfil preenchido serve de base para os demais. Você pode então escolher outra operação e ajustar sua receita separadamente. O botão <strong>Restaurar avanços e RPM</strong> recupera os valores iniciais de avanço, mergulho e rotação do perfil selecionado quando existe referência padrão; conserva os percentuais de passo lateral e descida. Salve para confirmar.</p>
 <h2 id="presets-campos">Campos e conversão do passo lateral</h2>
 <table><thead><tr><th>Campo</th><th>Significado e aplicação</th></tr></thead><tbody>
 <tr><td>Passo lateral · % do diâmetro</td><td>Converte para mm usando o diâmetro cadastrado. No Adaptativo 3D preenche o passo lateral dos contornos; nas demais estratégias, o passo lateral comum.</td></tr>
 <tr><td>Descida máxima · % do diâmetro</td><td>Converte para mm e limita o resultado ao corte útil e ao comprimento livre informado. Só é aplicado nas estratégias que usam descidas.</td></tr>
 <tr><td>Avanço · mm/min</td><td>Substitui o avanço da operação.</td></tr>
 <tr><td>Mergulho · mm/min</td><td>Substitui o avanço de entrada.</td></tr>
 <tr><td>Rotação · rpm</td><td>Substitui a rotação solicitada.</td></tr>
 <tr><td>Avanço por dente / Vc</td><td>Campos sincronizados com avanço e RPM pelas mesmas regras da <a href="#ferramentas-sincronizacao">ferramenta</a>. Ao aplicar, os valores derivados da operação passam a corresponder à receita.</td></tr>
 </tbody></table>
 <p><strong>Exemplo geométrico:</strong> numa fresa Ø4, 25% correspondem a 1 mm lateral e 150% a 6 mm de descida. Se o corte útil informado for 4 mm, a descida aplicada é limitada a 4 mm. Essa conversão não significa que esses passos sejam apropriados a toda máquina, fresa e material.</p>
 <table><thead><tr><th>Estratégia</th><th>O que ocorre com a descida do preset</th></tr></thead><tbody>
 <tr><td>Desbaste em camadas / Adaptativo 3D / Contorno 2D</td><td>Recebe o valor em mm. No Contorno 2D, só tem efeito quando o modo usa múltiplas passagens.</td></tr>
 <tr><td>Faceamento</td><td>Recebe a descida somente quando <strong>Múltiplas passagens</strong> está marcado. O preset não ativa essa opção nem muda a quantidade extra.</td></tr>
 <tr><td>Paralelo 3D / Desbaste 2D</td><td>Não recebe descida por camadas; recebe velocidades e passo lateral.</td></tr>
 </tbody></table>
 <p>No Desbaste 3D, aplicar o preset pode reduzir a subida nas paredes para caber na descida principal. Confira os dois valores após aplicar.</p>
 <h2 id="presets-padroes">Materiais iniciais e revisão</h2>
 <p>O cadastro inicial inclui <strong>MDF / Pinus / Madeira macia</strong>, <strong>Compensado / Madeira média</strong>, <strong>Madeira dura</strong>, <strong>Alumínio</strong> e <strong>Grafite</strong>. Os percentuais iniciais são 25% lateral e 150% axial; as velocidades dependem da geometria, diâmetro, número de cortes e material. Os cadastros iniciais de T3 usam avanço 1.800, mergulho 333 mm/min e 18.000 RPM em todos os materiais e operações. Isso difere do mergulho de 300 mm/min na biblioteca de ferramentas.</p>
 <p>Os presets são pontos de partida editáveis. O programa não conhece a potência, rigidez, revestimento, fixação ou material real de cada trabalho. Combinações sem referência automática podem exigir preenchimento manual. Alterar a geometria da fresa vinculada pode marcar seus presets para revisão; confira-os e salve antes de aplicar. A indicação “55 HRC” não identifica por si só o revestimento da ferramenta.</p>
 <h2 id="presets-backup">Backup e limites do cadastro</h2>
 <p><strong>Exportar presets .json</strong> salva a biblioteca; <strong>Importar presets .json</strong> acrescenta receitas e ignora cópias idênticas. Quando há conflito, o painel pergunta se deseja substituir os presets pelos valores do backup. Ferramentas e presets usam arquivos separados: importe primeiro as ferramentas e depois os presets.</p>
 <p>O vínculo usa a identificação interna da ferramenta, não apenas o número T ou o nome. Recriar manualmente uma fresa igual em outro navegador não recupera esse vínculo. Se já existir um cadastro idêntico com outro identificador, a importação da ferramenta o conserva e não religa automaticamente os presets importados. Preserve os backups originais e confira a ferramenta vinculada quando uma receita não aparecer.</p>
 <p>O cadastro aceita percentuais laterais até 80%, descida até 1.000%, avanço e mergulho até 3.000 mm/min e RPM até 24.000. São limites do editor, não uma aprovação para cortar nesses valores. A importação de presets aceita até 20 MB. Veja <a href="#solucao-problemas">Solução de problemas</a> se o botão Aplicar estiver indisponível.</p>`
},
{
 id:'simulacao',title:'Simulação e inspeção do acabamento',group:'Verificação e saída',
 summary:'Reproduza as operações selecionadas, acompanhe a remoção do material e use os controles de qualidade, luz e aparência.',
 html:`<p>A simulação remove material nos percursos calculados, na ordem da árvore. Pause em uma entrada, examine uma ligação e compare a superfície final com o modelo.</p>
 {{screenshot:simulation}}
 <h2 id="simulacao-iniciar">Preparar e reproduzir</h2>
 <ol><li>Calcule as operações que deseja conferir. Na árvore, marque as caixas das operações que entrarão na simulação.</li><li>Abra <strong>Simular</strong> no menu superior. Confira a sequência e a ferramenta indicadas no painel à direita.</li><li>Use <strong>Simular selecionadas</strong> ou o botão de reprodução no painel flutuante.</li><li>Pause, gire a vista e aproxime regiões importantes. Arraste a barra de progresso para inspecionar uma etapa.</li><li>Para conferir apenas o resultado acumulado, use <strong>Ver resultado final</strong>.</li></ol>
 <p>Quando não existe sequência na árvore, a operação atual calculada pode ser simulada. Ao selecionar outra combinação de operações, a simulação é reconstruída para esse conjunto. Operações desmarcadas não removem material nessa prévia.</p>
 <p><strong>XYZ</strong> · A sequência selecionada normalmente começa do bloco completo. Se a primeira operação usa <strong>Usar estoque das operações anteriores</strong>, inicia no estoque previsto por essas operações, pressupondo que elas já foram executadas. Esse estado inicial não é aplicado novamente no meio da sequência. Uma seleção parcial que omite uma predecessora necessária a um REST posterior é recusada: inclua as anteriores ou inicie a seleção pelo próprio REST. Confira a indicação <strong>Estoque previsto das operações anteriores</strong> no painel.</p>
<p>A prévia isolada de uma operação sem REST pode assumir que o excesso acima de sua linha superior foi removido, conforme a faixa programada, preservando os picos protegidos quando esse cálculo existe. Confira o texto <strong>Topo inicial</strong>: esse pressuposto não executa um desbaste anterior.</p>
 <h2 id="simulacao-controles">Painel flutuante</h2>
 <table><thead><tr><th>Controle</th><th>Função</th></tr></thead><tbody>
 <tr><td>Reproduzir / Pausar</td><td>Inicia ou interrompe o avanço da ferramenta. Reproduzir após o fim começa novamente.</td></tr>
 <tr><td>Reiniciar</td><td>Volta ao início, com o bloco sem a remoção dessa simulação.</td></tr>
 <tr><td>Velocidade</td><td>1×, 10×, 50× ou 200×; o padrão é 50×. Acelera a reprodução, sem alterar avanços do G-code ou a estimativa de usinagem.</td></tr>
 <tr><td>Progresso</td><td>Navega no tempo do programa e pausa a reprodução. Voltar no tempo recompõe o material correspondente.</td></tr>
 <tr><td>Tempo, posição e volume</td><td>Mostram tempo atual/total, XYZ e volume removido aproximado.</td></tr>
 <tr><td>Alça “Simulação”</td><td>Arraste para mover o painel dentro da vista. Com foco na alça, use setas; Shift aumenta o deslocamento. Home ou o botão de reposicionar retorna à parte inferior.</td></tr>
 </tbody></table>
 <p>A posição do painel é lembrada nesse navegador. Mover o painel não movimenta a peça nem altera o progresso.</p>
 <h2 id="simulacao-acabamento">Inspeção e aparência</h2>
 {{diagram:simulacao}}
 <table><thead><tr><th>Opção</th><th>Como usar</th></tr></thead><tbody>
 <tr><td>Visualização</td><td><strong>Material simulado</strong> exibe o bloco removido; <strong>Modelo STL</strong> exibe a referência geométrica.</td></tr>
 <tr><td>Material do bloco</td><td>Padrão, nogueira, carvalho, pinus, ipê, peroba, MDF, compensado, grafite, alumínio ou aço. Veios e sombras de contato ajudam a leitura sem alterar avanços ou dimensões do bloco.</td></tr>
 <tr><td>Qualidade da remoção</td><td>Rápida, Detalhada (inicial) ou Acabamento. Mais detalhe aumenta o custo da simulação. O painel informa espaçamento XY e dimensões da malha resultante.</td></tr>
 <tr><td>Inspecionar acabamento</td><td>Vai ao resultado final em qualidade Acabamento, seleciona material simulado e luz rasante e oculta ferramenta, percursos e linhas de limite Z.</td></tr>
 <tr><td>Iluminação</td><td>Estúdio ou Luz rasante. A luz rasante destaca diferenças de altura e marcas entre passadas.</td></tr>
 <tr><td>Direção da luz / Contraste</td><td>Ajustam somente a visualização. Os padrões são 315° e 60%.</td></tr>
 <tr><td>Mostrar ferramenta / Mostrar percursos</td><td>Permitem conferir posição da fresa e trajetória ou limpar a vista para avaliar a superfície.</td></tr>
 </tbody></table>
 <p>A simulação começa com os percursos ocultos. Quando exibidos, <strong>vermelho</strong> identifica entradas em hélice/rampa, <strong>verde</strong> os movimentos de corte programados e <strong>amarelo</strong> deslocamentos/trechos externos. Verde não comprova que existe cavaco sendo removido naquele instante: a classificação vem do movimento planejado.</p>
 <h2 id="simulacao-seguranca">Porta-ferramentas, folga e pausa automática</h2>
<p>Ative <strong>Mostrar ferramenta</strong>. Confira o balanço e o diâmetro da haste na ferramenta e as medidas do porta-ferramentas na máquina. Marque <strong>Porta-ferramentas translúcido</strong> para enxergar por trás dele. Uma verificação parcial indica dados ausentes.</p><p>O aviso de proximidade aparece a até 1 mm do limite. Uma possível colisão ou violação da margem de segurança pausa a simulação. Leia os componentes envolvidos e a posição. Gire a vista e confira haste, porta-ferramentas, material restante e fixadores. Verifique as medidas reais e recalcule antes de exportar. Continuar a simulação apenas reconhece o alerta naquele trecho.</p><p>Com vários modelos em XYZ, use <strong>Detalhe por região</strong> para examinar uma peça em qualidade de acabamento. O volume corresponde à área selecionada e o tempo à sequência inteira. Cortes das peças vizinhas podem atingir essa área. Volte ao bloco inteiro para conferir as ligações.</p><p>No <a href="#indexado">3+1</a>, acompanhe os grupos de corte e o ângulo A. A remoção se acumula entre posições. Confira toda a montagem na resolução indicada, inclusive retrações e giros.</p>
<p>Em blocos alongados, a prévia 3D distribui as amostras pela área do bloco. Para conferir furos pequenos, escolha Acabamento e compare o diâmetro com o espaçamento exibido. Na qualidade Rápida, um furo pode parecer quadrado ou desaparecer. A verificação de colisões e o volume removido mantêm a grade de referência.</p>
<h2 id="simulacao-o-que-confere">O que a prévia permite concluir</h2>
<p>Com fresas rabo de andorinha, Canal T, Keyhole ou de perfil lateral, a abertura vista de cima pode ser mais estreita que o corte interno. Gire a peça e observe a entrada do canal pela lateral. A vista 3D e o volume removido estimado incluem os rebaixos amostrados. A seção mostra as medidas nominais. Aumente a qualidade se a grade XY ocultar detalhes finos.</p>
 <p>Confira profundidade, ilhas, pontes de fixação, aproximações e sobras. A remoção se acumula na sequência selecionada. Ao calcular material restante, o Desbaste 3D usa todas as operações anteriores calculadas na montagem, inclusive as desmarcadas. Confira se o bloco real corresponde a essa previsão.</p>
 <p>Para conferir cristas discretas, escolha o material padrão, inspecione o acabamento e gire a luz. Se o sulco for menor que o passo da grade XY exibida, aumente a qualidade primeiro. Isso altera só a simulação. Para mudar o corte, edite a operação e recalcule.</p><p>Confira os avisos sobre fixadores e porta-ferramentas no cálculo e na exportação. A simulação isolada não certifica folgas, forças de corte, vibração, acabamento real ou cursos da máquina.</p>
 <p>O tempo usa a <a href="#maquinas">máquina aplicada ao projeto</a>: limites de velocidade e aceleração, frenagens em cantos, rápidos, pausas programadas e duração manual das trocas quando informada. A posição acompanha essa velocidade variável. A prévia segue os movimentos exportados, mas não reproduz o arredondamento CV configurado no Mach3; 50× multiplica a reprodução, sem mudar o tempo estimado.</p>
 <p>Ao fechar a simulação, o STL e o bloco original voltam, a vista anterior é recuperada e <strong>Mostrar percurso</strong> fica marcado para as operações selecionadas. A remoção simulada não é uma alteração permanente no STL ou no projeto.</p>
 <p>Com a fresa barril, examine a peça de lado na simulação. A parte mais larga pode remover material sob uma borda preservada. Em rampas, os limites superior e inferior do corte podem ocorrer em posições diferentes. A haste e o porta-ferramenta não removem material. Aumente a resolução para conferir detalhes finos.</p>
<p>A simulação acompanha os movimentos planejados da ferramenta. Ela não executa modelos personalizados .ofpost, macros do controlador nem trocas físicas. Confira a prévia do código NC separadamente.</p>
<h2 id="simulacao-furos">Pré-furo, rosca e tempo da hélice</h2>
<p>Para conferir o pré-furo, simule a broca e o rosqueamento na ordem de execução. Ao iniciar sem estoque anterior, a primeira operação pode partir do pré-furo ou da folga externa que você confirmou. A simulação das operações seguintes usa o material que sobrou. A animação do macho mostra a descida e o retorno sincronizados. Ela não modela os filetes. O perfil simulado da fresa de rosca é uma aproximação e não comprova o ajuste da rosca.</p>
<p>Para as hélices XYZ programadas, a estimativa considera o pós escolhido. Mach3, Mach4, LinuxCNC, GRBL 1.1, FluidNC, Estlcam e MASSO G3 podem usar G2/G3 com variação de Z. Os pós DDCS usam segmentos G1. A segmentação pode mudar o tempo estimado. A resposta real depende também do controlador.</p>
<h2 id="simulacao-spacemouse">Mouse e SpaceMouse</h2>
 <p>O botão esquerdo gira, o direito desloca a vista e a roda aproxima/afasta. Os botões 3D, Topo, Lateral, Ajustar e o cubo de orientação ajudam a comparar vistas. Em <strong>Configurações do aplicativo → Mouse espacial</strong>, confira o estado e use <strong>Conectar</strong> ou <strong>Desconectar</strong>. Com o 3DxWare em execução, o aplicativo tenta conectar automaticamente por padrão e respeita sua preferência. Se o navegador exigir interação, use Conectar. Eixos e velocidade seguem o driver. A integração foi implementada e testada em software, mas não validada com dispositivo físico. Girar a câmera, pelo mouse ou SpaceMouse, não muda a <a href="#modelo">orientação da montagem</a>.</p>`
},
{
 id:'gcode',title:'Exportação e pós-processadores',group:'Verificação e saída',
 summary:'Escolha um dos dez pós-processadores nativos ou um perfil da biblioteca personalizada. Confira o modo de usinagem, o idioma dos comentários e as trocas de ferramenta.',
 html:`<p><strong>Pós-processar</strong> usa a unidade de saída escolhida para o G-code. <strong>Mach3</strong> é o padrão em projetos novos e nos antigos sem perfil salvo. Para gerar movimentos de A, escolha um <a href="#quatro-eixos">modo de quatro eixos</a> antes de importar a peça.</p>
 <p>Aprenda a <a href="#pos-processadores">criar e testar um pós personalizado</a>. Para comparar os perfis nativos, consulte as tabelas de <a href="#pos-codigos">G-codes gerados</a> e de <a href="#pos-operacoes">operações compatíveis</a>.</p>
 <h2 id="gcode-sequencia">Escolher o que exportar</h2>
 <ol><li>Na árvore, marque as operações desejadas e ajuste sua ordem pelas setas.</li><li>Recalcule as que estiverem pendentes. Se editou parâmetros, use <strong>Atualizar operação</strong> para registrar a versão pretendida.</li><li>Simule exatamente o mesmo conjunto de operações e confira o zero, as alturas e a ferramenta.</li><li>Abra <strong>Pós-processar</strong>. Use <strong>Ver código das selecionadas</strong> e <strong>Exportar selecionadas</strong>. Sem sequência, esses comandos aparecem como <strong>Ver código gerado</strong> e <strong>Exportar operação atual</strong>.</li></ol>
 <p>Com operações na árvore, a exportação usa as marcadas, na ordem exibida. Sem operações adicionadas, pode usar a operação atual calculada. O programa exige modelo, bloco, orientação e origem compatíveis dentro de cada configuração. Uma sequência pode conter até 20 operações.</p>
 <h2 id="gcode-por-ferramenta">Um arquivo por ferramenta</h2>
<p>Marque as operações de uma única configuração XYZ na ordem de usinagem. Quando o pós usa uma ferramenta por arquivo, o Oficina CAM agrupa automaticamente operações consecutivas com o mesmo número T e a mesma geometria de ferramenta. Se houver um único grupo, a exportação gera um arquivo NC como de costume.</p>
<p>No Mach3 e no Mach4, M6 continua como padrão. Para separar os arquivos, desative a troca manual com M0 se estiver ativa e marque <strong>Um arquivo por ferramenta</strong>. Os pós nativos que exigem uma ferramenta por arquivo e os perfis personalizados configurados para ferramenta única fazem a divisão automaticamente. Os demais perfis personalizados mantêm sua própria forma de troca.</p>
<p><strong>T1 → T2 → T1</strong> gera três programas, mesmo com apenas duas fresas. No exemplo, o Desbaste 3D usa T1, o Paralelo 3D usa T2 e o Contorno 2D volta a usar T1. Assim o contorno fica para o final.</p>
<ol><li>Confira a prévia de cada arquivo. Verifique a ferramenta, a origem, a primeira aproximação e a retração final.</li><li>Clique em <strong>Exportar selecionadas</strong>. Na web e na versão portátil, extraia os programas do ZIP. No aplicativo desktop, escolha a pasta de destino.</li><li>Execute os arquivos na ordem numérica. Aguarde o fim do programa e a parada do spindle antes de trocar a fresa. Confira o Z da nova ponta na mesma origem de trabalho e preserve X e Y.</li></ol>
<p>Em pós compatíveis, <code>M0</code> ou <code>M6</code> permite manter as trocas no mesmo programa. Confira as condições de cada opção em <a href="#gcode-trocas-opcoes">Como escolher a troca de ferramenta</a>.</p>
<h3 id="gcode-ddcs-lote">Exemplo com o DDCS 4.1</h3>
<p>Deixe a troca manual com M0 desmarcada no DDCS 4.1. Confira se aparecem três arquivos antes de clicar em <strong>Exportar selecionadas</strong>. Se quiser um único programa, escolha M0 ou a troca pelo controlador somente quando o pós e a máquina forem compatíveis. A separação por ferramenta não se aplica a movimentos rotativos nem à exportação conjunta de configurações.</p>
<h2 id="gcode-montagens">Exportar várias configurações</h2>
<p>Em <strong>Exportação conjunta</strong>, marque pelo menos duas configurações com o mesmo pós-processador. Confira a prévia das operações marcadas na ordem da árvore. O limite conjunto é de 20 operações e 2 milhões de pontos. Prepare cada origem no comando antes de iniciar. Em cada M0, confira a montagem, a ferramenta, o zero Z e o caminho livre para retomar. Se não puder reposicionar com segurança, use arquivos separados. O Estlcam exige um arquivo por configuração.</p>
<h2 id="gcode-pos-processador">Escolher o pós-processador</h2>
<p>Abra <strong>Pós-processar</strong> e selecione o <strong>Controlador</strong> antes da prévia ou da exportação. O projeto salva a escolha de cada configuração. Trocar o pós preserva os percursos calculados, mas pode alterar a saída dos movimentos, a compatibilidade e o tempo previsto para hélices. Confira o programa gerado.</p>
<table><thead><tr><th>Perfil</th><th>Arquivo</th><th>XYZ</th><th>3+1</th><th>Simultâneo</th><th>Troca de ferramenta</th></tr></thead><tbody>
<tr><td>Mach3</td><td><code>.tap</code></td><td>Sim</td><td>Sim</td><td>Sim</td><td>M6 / M0 / <a href="#gcode-por-ferramenta">Uma ferramenta (XYZ)</a></td></tr>
<tr><td>Mach4</td><td><code>.tap</code></td><td>Sim</td><td>Sim</td><td>Sim</td><td>M6 + M0 / <a href="#gcode-por-ferramenta">Uma ferramenta (XYZ)</a></td></tr>
<tr><td>FluidNC</td><td><code>.nc</code></td><td>Sim</td><td>Sim</td><td>Sim</td><td>Uma ferramenta / M0 / M6</td></tr>
<tr><td>DDCS 3.1</td><td><code>.nc</code></td><td>Sim</td><td>Sim</td><td>Sim</td><td>Uma ferramenta ou M0</td></tr>
<tr><td>DDCS 4.1</td><td><code>.nc</code></td><td>Sim</td><td>Sim</td><td>Não</td><td>Uma ferramenta ou M0</td></tr>
<tr><td>DDCS Expert</td><td><code>.nc</code></td><td>Sim</td><td>Sim</td><td>Não</td><td>Uma ferramenta ou M0</td></tr>
<tr><td>Estlcam</td><td><code>.nc</code></td><td>Sim</td><td>Não</td><td>Não</td><td>Uma ferramenta / M6 + M00</td></tr>
<tr><td>MASSO G3</td><td><code>.nc</code></td><td>Sim</td><td>Sim</td><td>Sim</td><td>Uma ferramenta / Tn M6 (XYZ, T1–T100)</td></tr>
<tr><td>GRBL 1.1</td><td><code>.nc</code></td><td>Sim</td><td>Não</td><td>Não</td><td>Uma ferramenta</td></tr>
<tr><td>LinuxCNC</td><td><code>.ngc</code></td><td>Sim</td><td>Sim</td><td>Sim</td><td>Uma ferramenta / M0 / M6 (XYZ)</td></tr>
</tbody></table>
<p>A tabela descreve os perfis do aplicativo. Confira o controlador e o firmware instalados. Movimentos simultâneos com o eixo rotativo exigem G93. No DDCS 3.1, G93 requer o firmware 2019-05-27-111 ou mais recente. Os perfis DDCS usam segmentos G1 por padrão. No FluidNC, confira se o eixo rotativo usa graus sem retorno automático a zero.</p><p>No ajuste manual, confira a primeira ponta na origem selecionada com a compensação desativada. Para Tn M6 gerenciado pelo LinuxCNC, FluidNC ou MASSO G3, verifique os ajustes de comprimento correspondentes. DDCS 3.1, Estlcam e MASSO G3 omitem G49. Em quatro eixos, mantenha o <a href="#zeramento-a">mesmo zero de trabalho no eixo rotativo</a> durante todo o serviço.</p>
<p><a href="#indexado-ddcs">Confira a configuração do DDCS 4.1 ou Expert para 3+1.</a></p>
<h2 id="gcode-idioma">Idioma dos comentários</h2>
<p>Por padrão, os dez pós-processadores geram os comentários no idioma da interface. Se estiver usando outro idioma, marque <strong>Comentários em inglês</strong> para mudar a prévia e o arquivo. A escolha é temporária. Em russo, turco e polonês, o inglês é obrigatório e vem marcado. Na interface em inglês, a opção fica oculta.</p><p>Os comentários usam ASCII. Acentos podem ser removidos e avisos longos podem ocupar várias linhas. Compare coordenadas, avanços e comandos nas duas prévias. Só o texto gerado muda.</p>
<h2 id="gcode-trocas-opcoes">Como escolher a troca de ferramenta</h2>
<p>Com <strong>Troca manual com M0 (experimental)</strong>, Mach3, LinuxCNC, FluidNC e DDCS retraem, desligam o spindle com M5 e pausam sem chamar M6. Use apenas pontas pré-ajustadas à mesma altura. Confira a parada do spindle e se a retomada preserva XYZ, A/B e a origem ativa até a partida programada. Verifique a opção ao trocar de perfil ou reabrir o projeto.</p><p>Sem troca habilitada, LinuxCNC, FluidNC e DDCS exigem uma ferramenta e um T por arquivo. No GRBL, essa regra vale sempre. No <a href="#gcode-estlcam">Estlcam</a>, vale enquanto M6 estiver desativado. Entre arquivos, zere cada ponta na mesma referência.</p><p>No LinuxCNC e no FluidNC, <strong>Tn M6</strong> vem desligado. Use essa opção em vez de M0 apenas com operações XYZ já adicionadas à árvore, de uma única configuração, sem eixo rotativo. Use um número T distinto por ferramenta e confira o percurso da troca.</p><p>Nesses dois pós, a refrigeração vem sem comandos. Com as saídas configuradas, escolha M7 para névoa ou M8 para fluido. M9 desliga a refrigeração antes da parada.</p><p>O Mach4 exige uma macro M6 testada e um T exclusivo de 1 a 255 por geometria de ferramenta. Após M6, o programa restabelece G90 G54 G49 (G54 é a origem padrão) e pausa com M0 para confirmação. Confira a referência da nova ponta e a posição de retorno antes de continuar.</p>
<h2 id="gcode-interpretacao">O que aparece no arquivo</h2>
 <table><thead><tr><th>Elemento</th><th>Comportamento do pós-processador</th></tr></thead><tbody>
 <tr><td>Comentários iniciais</td><td>Identificam operação, fresa, montagem, zero, limites e pressupostos do percurso.</td></tr>
 <tr><td>G20 / G90 / G94</td><td>Polegadas e coordenadas absolutas. Confira se o avanço linear está em in/min. No DDCS 3.1, F permanece em mm/min.</td></tr><tr><td>G21 / G90 / G94</td><td>Unidades métricas e coordenadas absolutas. Em G94, avanços lineares usam mm/min e a indexação pura de A usa graus/min.</td></tr><tr><td>G93</td><td>Tempo inverso nos cortes rotativos simultâneos. Cada bloco tem seu próprio F. F60 significa um segundo para aquele bloco.</td></tr>
 <tr><td>G54–G59.3</td><td>Para XYZ, LinuxCNC e FluidNC também aceitam G59.1, G59.2 e G59.3 além de G54 a G59. Configure cada zero no controlador antes de iniciar. No FluidNC, confirme a compatibilidade do firmware. A referência verificada foi a versão 4.1.1. O rotativo usa G54. Usa o referencial escolhido no aplicativo. O código não cria esse zero por G92 ou G10.</td></tr>
 <tr><td>G49</td><td>Cancela a compensação de comprimento. Confira como a ponta foi referenciada.</td></tr>
 <tr><td>Controle de trajetória</td><td>G64 permite suavização no Mach3. G61 exige parada exata entre blocos. O desbaste híbrido alterna modos conforme o movimento. Confira os blocos e a configuração CV do comando. O GRBL usa o planejador do firmware.</td></tr>
 <tr><td>G0</td><td>Aproximações e retrações rápidas. A estimativa usa Avanço rápido e limites da máquina aplicada ao projeto; inicialmente 3.000 mm/min.</td></tr>
 <tr><td>G1 e F</td><td>O Estlcam exige G1 em cada movimento linear de avanço. Outros perfis podem omitir G1 e F quando os valores continuam ativos.</td></tr>
 <tr><td>G2/G3</td><td>Centros I/J/K incrementais quando aceitos. No DDCS 4.1 e no Expert, o raio R é opcional para arcos XY compatíveis. Confira o plano ativo.</td></tr>
 <tr><td>S… M3 / M5</td><td>Partida e parada do spindle. Confira a unidade da espera. O DDCS e o MASSO G3 usam milissegundos.</td></tr>
 <tr><td>Tn M6 / M30 / M2</td><td>O LinuxCNC termina com M2. O Estlcam encerra após a retração e M5. Os demais perfis usam M30.</td></tr>
 </tbody></table>
 <p>No <a href="#contorno-externo">Contorno 2D</a>, um círculo selecionado no STEP sem guias pode gerar arcos <code>G2/G3</code> na passada em Z constante, se a tolerância e o pós permitirem. As rampas e os trechos sobre guias usam segmentos lineares. Omitir um <code>G1</code> que continua ativo não altera a trajetória.</p>
 <h2 id="gcode-troca">Mach3 com Tn M6</h2>
 <p>A primeira ferramenta precisa estar montada e zerada antes do início, com a ferramenta atual conferida no Mach3. O primeiro <strong>Tn</strong> apenas seleciona a ferramenta; não executa M6 nem atualiza, por si só, o registro da ferramenta montada. Entre operações, mudar o número T ou a geometria da fresa gera <strong>Tn M6</strong>. Alterar somente avanço ou RPM não exige troca.</p>
 <p>Antes da troca, o programa retrai ao Z seguro compartilhado e para o spindle com <strong>M5</strong>. Configure o Mach3 em <strong>Config → General Config → Tool Change → Stop Spindle, Wait for Cycle Start</strong>. Não use <strong>Ignore Tool Change</strong>, pois a troca seria ignorada. Nesse modo manual, M6 chama <strong>M6Start</strong> e aguarda Cycle Start antes de M6End e da continuação. Consulte o <a href="https://www.machsupport.com/wp-content/uploads/2013/02/Mach3Mill_1.84.pdf" target="_blank" rel="noopener">manual oficial do Mach3, seções 10.8.3 e 10.10.3</a>.</p>
 <p>Durante a troca, monte a ferramenta indicada, ajuste novamente o Z da ponta na mesma origem de trabalho, preservando X e Y, e confira a folga antes de Cycle Start. O programa mantém <strong>G49</strong>: não aplica compensação automática de comprimento. O aplicativo não instala macros, altera o Mach3 nem acrescenta posições G53 de troca.</p>
 <p>Fresas com geometrias diferentes que compartilham o mesmo T também geram <strong>Tn M6</strong>, sem renumerar as ferramentas. Verifique se as macros instaladas não pulam a troca quando SelectedTool e CurrentTool são iguais. Confira <strong>M6Start/M6End</strong> e o plugin do controlador: liberar movimentos manuais para zerar Z e retomar depende deles. A emissão foi verificada em testes de software; o comportamento físico de jog e retomada não foi validado em CNC.</p>
 <p>O arquivo Mach3 aceita <strong>T1 a T255</strong>. Um cadastro acima desse intervalo pode continuar na biblioteca, mas precisa receber um número compatível na operação antes da exportação.</p>
 <h2 id="gcode-ddcs-r">DDCS 4.1 e Expert · arcos XY com R</h2>
<p>Em <strong>Pós-processador</strong>, marque <strong>Arcos XY com R (experimental)</strong> para a prévia e a exportação. A opção é temporária, começa desligada e mantém o percurso calculado. Vale para três eixos e para os cortes XYZ entre giros indexados. O DDCS 3.1 sempre recebe os arcos em segmentos G1.</p>
<p>Apenas arcos XY com Z fixo e abertura inferior a 180° podem sair como G2/G3 com raio R positivo. O pós verifica a equivalência após o arredondamento. Se não puder confirmá-la, ou se o arco estiver fora desses limites, usa segmentos G1. Esses perfis não emitem centros I/J/K. Confira os arcos na prévia do controlador.</p>
<h2 id="gcode-estlcam">Estlcam · três eixos XYZ</h2>
<p>Selecione <strong>Estlcam</strong> e exporte uma configuração XYZ por arquivo <code>.nc</code>. Por padrão, use uma ferramenta por arquivo. No Estlcam, para saída métrica, escolha <strong>mm</strong> e <strong>mm/min</strong>. Para saída em polegadas, use in e in/min. Com a fresa montada, ajuste manualmente o zero XYZ da ponta para coincidir com a origem da prévia. Configure e confira na controladora o tempo de partida do spindle antes do primeiro corte. O arquivo não inclui espera G4 nem seleciona a origem por G54–G59.</p>
<p>Cada movimento usa G0, G1, G2 ou G3 explícito e coordenadas absolutas. Os arcos no plano XY usam I/J incrementais. Para fresar furos, roscas e rebaixos, o pós aceita arcos parciais em XY com Z variável. Divide voltas completas e usa G1 nos planos verticais ou quando a hélice não atende à tolerância. Exporte cada configuração separadamente. O perfil não aceita movimentos rotativos nem percursos comuns que exigem parada exata. Confira a primeira aproximação e a retração final na prévia do Estlcam. <a href="https://www.estlcam.de/steuerung_cnc_programme_en.php" target="_blank" rel="noopener noreferrer">Requisitos de programas CNC do Estlcam ↗</a></p>
<p>Para a <strong>fresa rabo de andorinha</strong>, use uma linha reta na <strong>Gravação em Linha</strong> ou no <strong>Contorno 2D</strong> com saída lateral verificada. Em canais cegos, a fresa volta pelo canal na profundidade de corte. O Estlcam pausa com <code>M00</code> no ar antes de cada retração em Z. Confirme que a cabeça inteira está livre do bloco e dos fixadores e retome manualmente. Nunca levante o Z com a cabeça presa. Não mova os eixos durante essa pausa. A mesma proteção vale para Canal T, Keyhole lateral e perfis personalizados com saída lateral validada. O rasgo Keyhole para pendurar permanece bloqueado.</p>
<p><strong>Troca de ferramenta no Estlcam (experimental).</strong> Atribua números T diferentes às ferramentas. Escolha <code>M6 Tn</code> no Estlcam 12 ou <code>M6 (Tn)</code> no formato anterior, em que T é só comentário. Para exportar o encaixe macho com desbaste completo ou limitado no mesmo arquivo, ative M6. Comece em posição livre. Inclusive na primeira ferramenta, o pós envia M5 antes da troca e M00 após a troca. Confira o sensor, o zero da ponta e o caminho de retorno antes de retomar. O pós não aplica G43.</p>
<p><strong>Saídas auxiliares do Estlcam.</strong> Confira a ligação elétrica antes de ativar a saída 1 (M8/M9), a saída 2 (M10/M11) ou ambas. Por padrão, o pós não comanda as saídas. Para ajustar a rotação manualmente, ative a pausa M00 antes da primeira partida e a cada mudança de RPM. Essa pausa é independente da confirmação de saída do canal.</p>
<p>O perfil exclui indexação, movimento rotativo simultâneo e rosqueamento com macho.</p>
<h2 id="gcode-masso">MASSO G3 · XYZ / A / B</h2>
<p>Por padrão, use uma ferramenta por arquivo .nc. Confira a origem, o comprimento e a folga antes de iniciar. O perfil aceita refrigeração M7/M8 e usa M9 para desligá-la.</p>
<p>Para trocar ferramentas em uma sequência XYZ, ative a troca pelo controlador. Cada ferramenta precisa de um T exclusivo entre T1 e T100. O programa para o spindle com M5 antes de Tn M6. Em F1 → Tool Changer, configure a troca manual ou automática. Confira Auto Tool Zero ou os comprimentos na tabela F4. Mantenha Z livre antes da primeira troca. Entre configurações G54 a G59, confira o novo zero e a transferência durante a pausa M0.</p>
<p>Em XYZ, ative os ciclos para usar G81 na furação simples e G82 na furação com pausa em milissegundos. G98 retorna à altura segura e G80 cancela o ciclo após cada furo. As bicadas continuam em movimentos explícitos para preservar as profundidades e a reentrada.</p>
<p>No eixo rotativo (A ∥ X ou B ∥ Y), use uma ferramenta e G54. Para indexar em 3+1, confira o Z de segurança e o sentido de giro em graus. O Trace cilíndrico e o acabamento contínuo usam G93 com F em cada bloco de corte. Confira o curso angular acumulado. Teste em vazio. A simulação não reproduz a troca física nem a suavização da máquina. O pós bloqueia o macho sincronizado e percursos que exigem parada exata.</p>
<p>A troca pelo controlador e os ciclos G81/G82 ficam disponíveis em XYZ. Ao passar para o eixo rotativo, as duas opções são desmarcadas. Confira-as ao voltar para XYZ ou trocar de pós. A troca pelo controlador desativa a pausa manual de troca de ferramenta.</p>
<h2 id="gcode-grbl">GRBL 1.1: um arquivo por fresa</h2>
<p>Para as operações XYZ de uma configuração, use a <a href="#gcode-por-ferramenta">separação automática por ferramenta</a>. Conclua cada programa antes da troca e ajuste o Z da nova ponta na mesma origem de trabalho antes de iniciar o arquivo seguinte.</p>
<p>O pós usa G17/G18/G19, centros de arco incrementais com G91.1, G49 e os movimentos já validados pelo CAM. Não emite comandos de troca M6 nem substitui G64 por G61. As configurações de aceleração e continuidade pertencem ao firmware. Os comentários usam caracteres ASCII e as linhas são limitadas para o GRBL 1.1. Consulte os <a href="https://github.com/gnea/grbl/blob/master/README.md" target="_blank" rel="noopener">comandos suportados no projeto oficial GRBL</a>.</p>
<h2 id="gcode-linuxcnc">LinuxCNC: referência da ponta e continuidade</h2>
<p>No LinuxCNC, M0 mantém o modo automático. Se usar Tn M6, confira o cadastro e os comprimentos na tabela. Após a troca, G43 Hn aplica a correção da ferramenta n. <a href="https://linuxcnc.org/docs/html/gcode/m-code.html" target="_blank" rel="noopener">comandos de pausa e troca do LinuxCNC</a>.</p>
<p>Para indexação 3+1 ou corte simultâneo em A ou B (Trace e superfície), use um eixo angular livre, sem trava de indexação, com <code>WRAPPED_ROTARY = 0</code> e curso suficiente para todos os ângulos acumulados. G61.1 exige parada exata na indexação e na interpolação G93. Cada bloco de avanço em G93 leva seu próprio F.</p><p>No modo contínuo XYZ, o pós emite <strong>G64 P… Q0</strong>. P é limitado ao menor valor entre 0,01 mm e a tolerância positiva da operação. Na falta de tolerância válida, o limite é 0,01 mm. O valor é arredondado para baixo a seis casas. Abaixo de 0,000001 mm, o pós usa G61. Q0 desativa a simplificação de segmentos curtos. A simulação não reproduz o arredondamento do controlador. <a href="https://linuxcnc.org/docs/html/gcode/g-code.html#gcode:g64" target="_blank" rel="noopener">controle de trajetória na documentação do LinuxCNC</a>.</p><p><strong>FluidNC</strong> · Use Tn M6 apenas com macro ou trocador automático configurado para manter ou ajustar o comprimento da ferramenta e retornar a uma posição segura. G49 cancelaria a correção. O controlador pode seguir sem pausa se faltar configuração ou a ferramenta já estiver ativa. O pós sincroniza as paradas protegidas com G4 P0. Não conte com G64. Para furar, o programa usa movimentos G0/G1 explícitos em vez de G81/G83.</p>
<p>Os pós GRBL e LinuxCNC foram verificados em testes de software; essa validação não substitui um teste na máquina com sua controladora, montagem e configuração. O aplicativo exporta arquivos e não configura nem envia movimentos à CNC.</p>
<h2 id="gcode-ligacoes">Retrações, arcos e continuidade</h2>
 <p>O CAM simplifica movimentos que podem ser representados com menos pontos e usa ligações/retrações locais quando comprova espaço livre no material remanescente da operação. No faceamento com margem externa, essa área ampliada também entra na verificação das ligações. Se não consegue comprovar a passagem, mantém uma retração maior.</p>
 <p>A sequência adota um Z seguro comum suficiente para suas operações. Início, fim e transição entre operações conservam esse plano. A ordem de contornos pode ser otimizada por proximidade, mas isso não significa eliminar toda retração nem pressupor material removido por outra operação.</p>
 <h2 id="gcode-tempo">Estimativas e comparação com a CNC</h2>
 <p>O cartão de cada operação mostra horas, minutos e segundos. O canto inferior direito soma as operações do projeto, incluindo as desmarcadas, e informa pendências quando não há todos os cálculos. A simulação usa o conjunto selecionado.</p>
 <p><strong>Exemplo de unidade:</strong> 1.800 mm/min equivalem a 30 mm/s. Digite 1800 mm/min mesmo se o projeto estiver em polegadas. Se a execução real demora mais que a estimativa, aceleração, desaceleração, configuração CV, pausas e pequenos segmentos podem contribuir. O valor de tolerância do CAM não é uma configuração de G64 no Mach3.</p>
 <p>Antes de executar, compare a primeira aproximação, Z mínimo, origem selecionada, números T, rotação e retração final com a montagem e os cursos reais. Resolva avisos de fixação e salve o .ofcam editável à parte.</p>`
},
{
 id:'solucao-problemas',title:'Solução de problemas',group:'Consulta e ajuda',
 summary:'Encontre causas frequentes de erros de cálculo, seleção, ferramentas, salvamento, visualização e exportação.',
 html:`<p>Leia a mensagem exibida junto ao cálculo ou ao campo. O primeiro passo é conferir <strong>operação, ferramenta, área e alturas</strong>. Corrigir uma dimensão real é diferente de aumentar artificialmente um valor para fazer o cálculo passar.</p>
 <h2 id="solucao-problemas-calculo">Cálculo e geometria</h2>
 <table><thead><tr><th>Sintoma ou mensagem</th><th>O que conferir</th></tr></thead><tbody>
 <tr><td>Não há operações para calcular</td><td><strong>Simular</strong> → <strong>Calcular</strong> usa as operações salvas. No rascunho, use <strong>Calcular percurso</strong> no painel e depois adicione a operação à árvore.</td></tr>
 <tr><td>Operações pendentes ao abrir o projeto</td><td>É o comportamento atual: o .ofcam guarda programação e STL, não percursos. Use <strong>Recalcular operações</strong>.</td></tr>
 <tr><td>Cálculo continua após 120 segundos</td><td>A versão atual informa que continua em andamento e permite aguardar ou cancelar. Não interprete o aviso de andamento como o antigo encerramento obrigatório aos 120 segundos.</td></tr>
 <tr><td>“Malha muito grande” ou cálculo complexo</td><td>Confira a malha de apoio, a área selecionada e o tamanho do STL. Um espaçamento maior reduz o custo, mas pode perder detalhes estreitos. Teste primeiro uma região menor; não aumente a tolerância sem avaliar o resultado.</td></tr>
 <tr><td>“Nenhum percurso dentro dos limites”</td><td>Confira as referências e os deslocamentos das linhas Z, sobremetal, ferramenta e região. Uma seleção XY válida pode estar fora da faixa vertical.</td></tr>
 <tr><td>“A fresa não cabe na área”</td><td>A contenção considera o raio da ferramenta. Verifique largura da região, ilhas, diâmetro real e altura. Uma fresa menor pode ser necessária.</td></tr>
 <tr><td>“Selecione uma face, uma cavidade ou a silhueta” no Desbaste 2D</td><td>Essa estratégia precisa de uma área delimitada. Escolha-a na aba Geometria; Bloco inteiro não fornece o contorno exigido.</td></tr>
 <tr><td>Desbaste 2D exige recalcular a operação anterior</td><td>A referência Operação anterior precisa de um percurso calculado da antecessora imediata, mesmo desmarcada. Recalcule-a ou recalcule a sequência. Se não houver antecessora, o aplicativo informa que usará face, abertura ou topo do STL.</td></tr>
 <tr><td>Altura automática exige faces horizontais</td><td>Na referência de superfície do Desbaste 2D, faces em alturas distintas ou inclinadas não definem um único plano. Escolha faces horizontais compatíveis, Linha inferior ou Operação anterior com uma antecessora calculada.</td></tr>
 <tr><td>Cavidade não reconhecida ou contorno aberto</td><td>Use a vista superior, clique dentro da abertura e confira o plano da seleção. Revise a malha STL se houver fendas ou cadeias quebradas; o aplicativo não fecha todos os defeitos automaticamente.</td></tr>
 <tr><td>Faces selecionadas projetam uma área inesperada</td><td>Na malha, confira projeção e ângulo de encadeamento. No STEP, confira laço, fundo e ilhas. Inspecione de cima e depois gire para verificar o acesso da ferramenta.</td></tr>
 <tr><td>“As passagens extras… ultrapassam o limite inferior”</td><td>No faceamento, multiplique quantidade extra pela descida. Reduza uma delas ou corrija a faixa apenas se corresponder à usinagem pretendida.</td></tr>
 <tr><td>Faceamento não remove material</td><td>Com Múltiplas passagens desmarcado, ele passa no topo nominal. Para remover espessura, ative a opção e programe passagens extras.</td></tr>
 <tr><td>Margens externas do faceamento indisponíveis</td><td>Elas valem para Bloco inteiro. Silhueta, faces e cavidades conservam seus limites selecionados.</td></tr>
 <tr><td>Limite inferior abaixo da base do bloco</td><td>No Contorno 2D em 3 eixos, escolha <a href="#contorno-externo-placa">Placa de sacrifício</a> em Alturas. Digite a penetração como valor positivo, sem o sinal de menos.</td></tr>
 <tr><td>Guias sem apoio ou abaixo da peça</td><td>Confira a largura do canal e o apoio da guia nos dois lados. Com Placa de sacrifício, meça a altura da guia a partir da base do bloco.</td></tr>
 <tr><td>Erro de limite de pontos</td><td>Isole a região e confira tolerância e espaçamento. Em imagem complexa, visualize a redução de resolução sugerida. Compare vazios, ilhas e traços estreitos antes de confirmar.</td></tr>
 </tbody></table>
 <h2 id="solucao-problemas-ferramentas">Ferramentas e presets</h2>
 <table><thead><tr><th>Mensagem ou situação</th><th>Ação</th></tr></thead><tbody>
 <tr><td>Corte útil insuficiente para a camada</td><td>Reduza a descida por camada ou use uma ferramenta com arestas adequadas. Não informe haste lisa como corte útil.</td></tr>
 <tr><td>Comprimento livre insuficiente</td><td>Confira a profundidade total e a medida real da ponta até a fixação. Uma camada pequena não resolve falta de alcance total.</td></tr>
 <tr><td>Comprimento livre não informado</td><td>O cálculo usa o corte útil como limite conservador. Meça e informe o comprimento livre real, se apropriado à montagem.</td></tr>
 <tr><td>Aplicar ferramenta mostra erro</td><td>Leia a mensagem junto ao seletor. Faceamento e os contornos de desbaste exigem topo reto. A tentativa recusada conserva a fresa anterior.</td></tr>
 <tr><td>“T… já está cadastrada” na biblioteca</td><td>Edite o cadastro existente ou escolha outro T. Isso é diferente de operações salvas reutilizarem um mesmo número com dados próprios.</td></tr>
 <tr><td>Preset não disponível ou pede revisão</td><td>Aplique a fresa cadastrada correspondente, confira se sua geometria mudou, preencha as velocidades faltantes e salve o preset. O tipo de fresa precisa ser compatível com a operação.</td></tr>
 <tr><td>Valores por dente ou Vc ficam vazios</td><td>Confira diâmetro, RPM, avanço e número inteiro de cortes. Um campo base vazio/inválido limpa o resultado dependente.</td></tr>
<tr><td>A ferramenta aparece na biblioteca, mas está indisponível na operação</td><td>Confira o modo da configuração, a geometria e o ciclo de furação. O macho e a fresa de rosca exigem operações diferentes. A barra de mandrilar serve apenas para cadastro. Para fresar furos, use uma fresa de topo reto compatível.</td></tr>
<tr><td>O arquivo exportado difere da última versão do pós na biblioteca</td><td>Confira a revisão do <a href="#pos-processadores">pós personalizado</a> salva no projeto. Para trocar de revisão, selecione o perfil desejado, compare o código gerado e salve uma cópia separada do projeto.</td></tr>
 </tbody></table>
 <h2 id="solucao-problemas-arquivos">Arquivos e bibliotecas</h2>
 <table><thead><tr><th>Situação</th><th>Ação</th></tr></thead><tbody>
 <tr><td>Biblioteca “sumiu”</td><td>Confira navegador, perfil, endereço e modo privado. Exportações JSON são o backup transferível; o .ofcam preserva as fresas usadas nas operações, não substitui a biblioteca completa.</td></tr>
 <tr><td>Atualizar modelo pede arquivo</td><td>Se o arquivo de origem estiver inacessível ou a permissão tiver expirado, selecione-o novamente no mesmo formato. A geometria incorporada ainda abre com o projeto.</td></tr>
 <tr><td>Importação de JSON cancelada por conflito</td><td>Confira se é biblioteca de ferramentas ou presets. Ferramentas com o mesmo T e dados diferentes não são sobrescritas. Presets conflitantes oferecem confirmação de substituição.</td></tr>
 <tr><td>Não há confirmação de salvamento</td><td>Confira o estado abaixo da árvore e em Salvar projeto. Um erro de permissão não significa que o arquivo no disco foi atualizado. Grave uma cópia explícita antes de fechar.</td></tr>
 <tr><td>STL inválido, incompleto ou dimensões inesperadas</td><td>Confira os triângulos e importe novamente com a unidade de origem correta. Verifique uma medida conhecida antes de calcular.</td></tr>
 </tbody></table>
 <h2 id="solucao-problemas-vista">Vista, simulação e máquina</h2>
 <p>Se os percursos desaparecerem, confira as caixas das operações e <strong>Mostrar percurso</strong>; na simulação, a opção própria começa desmarcada. Se o detalhe parecer grosseiro, confira a qualidade e o espaçamento informado; aumentar o detalhe visual não corrige um percurso impreciso. Use <strong>Ajustar</strong>, Topo ou 3D para recuperar a vista.</p>
 <p>Se SpaceMouse não conectar, confira se o driver 3DxWare e seu serviço estão disponíveis e se o navegador permite a conexão. Tente o botão Conectar novamente e clique na vista 3D para dar foco a ela. Diálogos e modos de seleção suspendem essa navegação; velocidade e eixos pertencem ao driver.</p>
 <p>Se a CNC estiver mais lenta que a estimativa, confira a unidade de avanço (mm/min ou in/min), os valores no código e os limites em <strong>Configuração → Máquina</strong>. O modelo inclui aceleração, mas não reproduz exatamente o CV, LookAhead, jerk ou atrasos da sua controladora. Não existe percentual universal de aceleração que possa ser deduzido do avanço máximo.</p>
 <h2 id="solucao-problemas-relatar">Como relatar um problema reproduzível</h2><p>Os formulários de ajuda e envio de projeto abrem em inglês em todos os idiomas. Confira se os anexos contêm dados privados antes de enviar.</p>
 <p>Informe versão do aplicativo, navegador, operação, fresa, passo lateral, descida, tolerância, malha de apoio, área e limites Z, além da mensagem completa e dos passos. Um projeto .ofcam de exemplo reúne esses parâmetros e o STL. Compartilhe somente arquivos que possam ser divulgados; não é necessário publicar uma peça privada para descrever o erro.</p>`
},
{
 id:"instalacao",title:"Uso online, offline e código-fonte",group:"Consulta e ajuda",
 summary:"Use o app web, instale o desktop ou gere um HTML portátil com os manuais offline.",
 html:`<p>Os cálculos de usinagem rodam localmente nas três edições. A web carrega componentes CAD e de imagem sob demanda. Para trabalhar offline, use o desktop instalado ou gere o portátil abaixo.</p>
 <h2 id="instalacao-online">Acesso online</h2>
 <p><a href="https://app.oficinacam.com/">app.oficinacam.com</a> · Ajuda → Documentação</p>
 <p>Projetos, bibliotecas e permissões de arquivos continuam pertencendo ao ambiente local. Estar na mesma conta do GitHub não sincroniza suas fresas, presets ou recuperação entre computadores. Para transferi-los, use <a href="#projetos">.ofcam</a> e os backups JSON.</p>
 <h2 id="instalacao-desktop">Desktop</h2><p><a href="https://github.com/gitalexcampos/oficina-cam/releases/latest" target="_blank" rel="noopener noreferrer">Baixar a versão estável mais recente</a> · Windows x64 (EXE / MSI), macOS (Intel / Apple Silicon DMG), Linux x64 (AppImage / DEB).</p><p>Escolha um instalador para seu sistema. Faça backup dos projetos e configurações antes de atualizar. O desktop inclui os manuais e as conexões com SolidCraft e MCP. Consulte atualizações pelo botão de versão.</p>
<h2 id="instalacao-fonte">Executar a versão modular</h2>
 <p>Use Git e Node.js 24. Instale as dependências fixadas no projeto antes de iniciar o servidor local.</p>
 <pre><code>git clone https://github.com/gitalexcampos/oficina-cam.git
cd oficina-cam
npm ci
npm start</code></pre>
 <p>Abra <a href="http://127.0.0.1:4173">http://127.0.0.1:4173</a>. O servidor serve a versão modular em <code>src/</code>. Recarregue o navegador após editar os módulos. Para encerrar o servidor no terminal, use Ctrl+C. Se a porta já estiver ocupada, confira se outra instância está em execução.</p>
 <p>Não abra diretamente o <code>src/index.html</code> como substituto da versão portátil: os módulos e o Worker foram organizados para a execução pelo servidor local.</p>
 <h2 id="instalacao-portatil">Gerar o aplicativo para uso offline</h2>
 <pre><code>npm run build</code></pre>
 <p>Para hospedar a web, use toda a pasta site/. Ela inclui oito manuais, workers, Open CASCADE e OpenCV. Copiar apenas site/index.html deixa parte das importações indisponível.</p>
 <p>Para gerar o aplicativo autônomo e os oito manuais offline, rode os dois comandos no repositório e leve a pasta de saída inteira.</p>
 <pre><code>npm run portable
npm run manual</code></pre>
 <p>O resultado é <code>portable-output/Oficina-CAM.html</code>. Essa geração é feita uma vez no computador com Node.js; o computador que abre o arquivo pronto não precisa dele. Recursos dependentes de driver ou permissões, como SpaceMouse e acesso persistente aos arquivos, continuam sujeitos ao ambiente.</p>
 <p>A versão publicada não deve ser tratada como um aplicativo offline instalado automaticamente. Para trabalhar sem conexão de forma previsível, guarde a versão portátil gerada. No protocolo de arquivo local, a persistência das bibliotecas pode variar conforme navegador e caminho; conserve os backups JSON e o projeto .ofcam.</p>
 <h2 id="instalacao-organizacao">Organização e atualização</h2>
 <table><thead><tr><th>Local</th><th>Conteúdo</th></tr></thead><tbody>
 <tr><td>Branch main</td><td>Fonte modular, testes, documentação, imagens e scripts.</td></tr>
 <tr><td>src/</td><td>Módulos editáveis da interface, geometria, estratégias, simulação e persistência.</td></tr>
 <tr><td>site/</td><td>Saída gerada do build; não é o local de edição do aplicativo.</td></tr>
 <tr><td>Branch gh-pages</td><td>Arquivos publicados pelo GitHub Pages.</td></tr>
 </tbody></table>
 <p>Para verificar uma alteração:</p>
 <pre><code>npm test
npm run build</code></pre>
 <p>Depois, confira o HTML gerado no navegador. A publicação deste projeto é feita copiando a saída validada para a branch <code>gh-pages</code>; uma alteração em <code>main</code> não atualiza automaticamente o aplicativo público. Preserve o manual junto à página do app.</p>
 <p>O código e as informações para contribuir estão no <a href="https://github.com/gitalexcampos/oficina-cam">repositório do Oficina CAM</a>. Em uma contribuição, descreva o comportamento, os passos para reproduzir e a verificação realizada; atualize o manual se a função mudar.</p>`
},
{
 id:'glossario',title:'Glossário e unidades',group:'Consulta e ajuda',
 summary:'Referência rápida de termos usados nos campos, nas operações e no programa exportado.',
 html:`<h2 id="glossario-termos">Termos do aplicativo</h2>
 <table><thead><tr><th>Termo</th><th>Significado no Oficina CAM</th></tr></thead><tbody>
 <tr><td>STL</td><td>Malha de triângulos usada como referência da peça. O STL não informa a unidade de origem.</td></tr>
 <tr><td>Bloco</td><td>Material inicial. Confira as margens em XYZ ou as dimensões do tarugo rotativo.</td></tr>
 <tr><td>Montagem</td><td>Orientação da peça, bloco, ponto zero e sentidos dos eixos compartilhados pelas operações.</td></tr>
 <tr><td>Origem de trabalho</td><td>Em XYZ, use a origem atribuída à configuração. O padrão é G54. Operações rotativas exigem G54. No Estlcam, defina o zero manualmente.</td></tr><tr><td>A</td><td>Rotação em graus absolutos em torno de X. O centro do bloco define o <a href="#zeramento-a">zero em quatro eixos</a>.</td></tr>
 <tr><td>Margem do bloco</td><td>Material acrescentado à caixa nominal em X, Y, topo ou base.</td></tr>
 <tr><td>Margem externa do faceamento</td><td>Cobertura adicional do percurso além do bloco; não muda a montagem.</td></tr>
 <tr><td>Sobremetal</td><td>Material deixado pela estratégia para uma usinagem posterior. Não é a margem de definição do bloco.</td></tr>
 <tr><td>Passo lateral</td><td>Distância XY entre passadas vizinhas, em mm na operação ou em % do diâmetro no preset.</td></tr>
 <tr><td>Descida máxima</td><td>Limite do avanço em Z entre camadas principais, distinto da profundidade total.</td></tr>
 <tr><td>Subida nas paredes</td><td>Incremento entre os níveis adicionais do Desbaste 3D que percorrem a parede de baixo para cima.</td></tr>
 <tr><td>Tolerância</td><td>Alvo de aproximação geométrica do CAM; não configura CV do Mach3 nem representa toda a precisão da máquina.</td></tr>
 <tr><td>Malha de apoio</td><td>Espaçamento auxiliar usado para localizar regiões e apoiar o cálculo geométrico.</td></tr>
 <tr><td>Silhueta</td><td>Projeção do contorno da peça ou da região sobre XY.</td></tr>
 <tr><td>Guia</td><td>Ligação de material preservada entre peça e bloco no Contorno 2D.</td></tr>
 <tr><td>Corte útil / comprimento livre</td><td>Comprimento das arestas / distância da ponta até a fixação. Verificam requisitos distintos.</td></tr>
 <tr><td>Avanço F</td><td>Velocidade linear programada em mm/min.</td></tr>
 <tr><td>Mergulho</td><td>Avanço usado nas entradas, em mm/min, conforme a estratégia.</td></tr>
 <tr><td>fz / avanço por dente</td><td>Avanço dividido por RPM e número de cortes, em mm/dente.</td></tr>
 <tr><td>Vc</td><td>Velocidade de corte de referência, em m/min, calculada pelo diâmetro nominal informado.</td></tr>
 <tr><td>Retração / Z seguro</td><td>Movimento de afastamento / altura programada para aproximações e transferências.</td></tr>
 <tr><td>Preset</td><td>Receita editável por fresa, material e operação, aplicada explicitamente.</td></tr>
 <tr><td>Percurso</td><td>Sequência de posições calculadas para a ponta da ferramenta.</td></tr>
 <tr><td>.ofcam / .json</td><td>Projeto editável / backup de biblioteca ou configurações.</td></tr><tr><td>.ofpost</td><td>Arquivo de um <a href="#pos-processadores">pós-processador personalizado</a>. Contém as regras de geração do programa. Para usinar, exporte o código NC do projeto.</td></tr>
<tr><td>.tap / .nc / .ngc</td><td>Mach3, Mach4 / GRBL 1.1, FluidNC, DDCS, Estlcam, MASSO G3 / LinuxCNC</td></tr><tr><td>Carga radial</td><td>Largura de engajamento desejada no plano XY. O valor calculado em milímetros não mede a força de corte.</td></tr>
 </tbody></table>
 <h2 id="glossario-unidades">Conversões úteis</h2>
 <p><code>mm/s = mm/min ÷ 60</code>. <code>Diâmetro = 2 × raio</code>. <code>Ângulo total do cone = 2 × ângulo por lado</code>. Nos presets, <code>passo em mm = diâmetro × percentual ÷ 100</code>. RPM significa rotações por minuto.</p>
 <p>Para exemplos e regras de sincronização, consulte <a href="#ferramentas">Ferramentas</a>. Para distinguir zero, faixa de corte e Z seguro, consulte <a href="#alturas">Alturas</a>.</p>`
}
];
