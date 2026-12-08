// Shared structure keeps the fixture guide and its illustration aligned across languages.
const copy = {
 pt: {
  title:'Suportes de fixação da peça', group:'Preparação',
  summary:'Represente grampos, batentes e apoios com caixas e cilindros para considerar a fixação no planejamento e na conferência dos percursos.',
  intro:'Disponível na versão web e no desktop a partir da 0.87.0. Abra Configuração → Fixadores ou clique em Fixadores, dentro da montagem na árvore à esquerda. Os fixadores pertencem ao projeto, não a uma operação individual: ficam salvos no arquivo .ofcam e são independentes entre abas.',
  headings:['Cadastrar e posicionar','Dimensões, posição e folga','O que muda no percurso','Verificar antes de exportar','Exemplo de altura','Limites da verificação'],
  steps:[
   'Escolha + Caixa para um grampo ou batente retangular, ou + Cilindro para um apoio ou pino circular. Dê um nome que permita identificar o objeto real.',
   'Informe as dimensões medidas, incluindo as partes salientes que possam alcançar a ferramenta. Uma fixação composta pode ser aproximada por vários volumes; não existe importação de STL de fixadores neste cadastro.',
   'Preencha X e Y do centro e Z da base, em coordenadas G54. Ajuste a Rotação Z para caixas e a Folga adicional desejada.',
   'Clique em Posicionar na vista 3D. Use a vista de topo ou uma vista 3D inclinada para clicar no local ou arrastar o fixador. Esse gesto altera XY e mantém a altura da base; ajuste Z no campo numérico.',
   'Clique em Concluir posicionamento. Use Duplicar para criar outro apoio semelhante ou Remover para excluir o selecionado. São permitidos até 64 fixadores por montagem.',
   'Confira também as medidas da fresa, da haste e do comprimento livre. As dimensões do porta-ferramenta ficam em Configuração → Máquina; aplique ao projeto a máquina correspondente à montagem real.',
   'Após adicionar, mover, redimensionar ou remover fixadores, recalcule as operações afetadas. Confira os avisos, execute Verificar percursos e examine a simulação antes de exportar.'
  ],
  columns:['Campo','Como interpretar'],
  fields:[
   ['Largura X / Largura Y · mm','Dimensões da caixa antes da rotação; X e Y da posição indicam seu centro, não um canto.'],
   ['Diâmetro · mm','Diâmetro externo do cilindro.'],
   ['Altura · mm','Altura do fixador a partir da base. O topo é base Z + altura.'],
   ['Rotação Z · °','Gira a caixa no plano XY; não inclina o fixador.'],
   ['Folga · mm','Distância adicional de separação considerada nos cálculos. Não é uma margem de bloco nem modifica o STL.'],
   ['Posição G54 · mm — centro XY / base Z','X/Y localizam o centro; Z localiza a face inferior. Alterar o zero muda os números exibidos, sem arrastar a fixação junto com a origem.']
  ],
  behavior:[
   'O cálculo evita regiões inacessíveis por causa dos fixadores e ajusta as ligações. Áreas bloqueadas podem manter material; verifique os avisos de corte, passadas ou grupos de contorno omitidos.',
   'Pode ser necessário elevar a passagem segura para transpor um obstáculo. No Paralelo 3D, ligações diretas e curvas são mantidas onde a passagem livre é comprovada; a presença de um fixador não exige levantar Z ao fim de todas as linhas.',
   'O Contorno 2D precisa manter sua entrada em rampa. Quando os fixadores impedem uma cadeia válida, ela pode ser omitida ou o cálculo pode informar que todas as cadeias foram bloqueadas. O programa não substitui a rampa por um mergulho vertical para forçar a passagem.',
   'Mover um fixador não corrige um percurso antigo. Recalcular adapta o planejamento; Verificar percursos confere os movimentos existentes. Se precisar remover material sob um grampo, planeje outra etapa de fixação e recalcule com essa montagem.'
  ],
  check:'O botão Verificar percursos apresenta o estado, os componentes examinados e, quando há conflito, o nome do fixador e o componente envolvido. O indicador na vista 3D também abre esse painel. A exportação verifica novamente o programa e bloqueia conflitos detectados ou percursos desatualizados em relação aos fixadores.',
  states:[
   ['Não verificado','Ainda não há resultado válido para o percurso e a montagem atuais.'],
   ['Colisão ou folga insuficiente','Corrija a posição, as dimensões ou a programação e recalcule. A exportação fica bloqueada quando há conflito detectado.'],
   ['Verificação incompleta / parcial','Faltam dados ou há componentes ou movimentos não verificados. Consulte Não verificado e Escopo da verificação; esse estado não equivale a uma liberação completa.'],
   ['Nenhuma colisão detectada nos componentes verificados','Não foram encontrados conflitos no escopo efetivamente conferido. Isso não certifica toda a máquina ou a montagem física.']
  ],
  example:'Se o zero Z está no topo de um bloco de 20 mm e um apoio de 15 mm começa na base do bloco, informe base Z = −20 mm e altura = 15 mm: o topo do apoio estará em Z = −5 mm. Informar Z = 0 colocaria a base do apoio no topo do bloco. Exemplo geométrico, não uma recomendação de folga.',
  limits:'A conferência usa os volumes cadastrados e os movimentos programados, incluindo a geometria cortante e os envelopes conhecidos de haste e porta-ferramenta. Dados em branco não são tratados como dimensões reais conhecidas. Nos rápidos, o volume verificado é conservador e pode ser maior que a linha desenhada.',
  excluded:'Não estão incluídos a aproximação desde a posição real da máquina até o primeiro ponto, a mesa, o spindle, os movimentos manuais de troca de ferramenta nem a suavização G64 aplicada pelo controlador. Simulação e verificação geométrica não medem a fixação real nem sua resistência. Confira a montagem na CNC.',
  related:'Veja também', links:['Máquina e porta-ferramenta','Ferramentas','Simulação'],
  figure:['Fixadores e regiões de passagem','Vista superior esquemática: bloco, fixadores em caixa e cilindro, folga e percurso interrompido junto à região bloqueada.','Bloco / peça','Caixa','Cilindro','Folga','Região bloqueada','Percurso acessível','Esquema sem escala. A folga e os volumes cadastrados podem limitar o corte e deixar material; o caminho real depende da ferramenta e da montagem.']
 },
 en: {
  title:'Workholding fixtures', group:'Preparation',
  summary:'Represent clamps, stops and supports with boxes and cylinders so workholding is considered during toolpath planning and checking.',
  intro:'Available in the web app and desktop 0.87.0 or later. Open Setup → Fixtures or click Fixtures under the setup in the left tree. Fixtures belong to the project, not an individual operation: they are saved in the .ofcam file and remain independent between tabs.',
  headings:['Add and position fixtures','Dimensions, position and clearance','How toolpaths change','Check before exporting','Height example','Check limitations'],
  steps:[
   'Choose + Box for a rectangular clamp or stop, or + Cylinder for a round support or pin. Give it a name that identifies the physical object.',
   'Enter measured dimensions, including protruding parts that could reach the tool. Several volumes can approximate a compound fixture; this panel does not import fixture STL files.',
   'Enter the center X and Y and base Z in G54 coordinates. Adjust Z rotation for boxes and the required additional Clearance.',
   'Click Position in 3D view. Use the top view or an angled 3D view to click a location or drag the fixture. This gesture changes XY while preserving the base height; edit Z in the numeric field.',
   'Click Finish positioning. Use Duplicate to create a similar support or Remove to delete the selected one. A setup supports up to 64 fixtures.',
   'Also check the cutter, shank and stickout measurements. Holder dimensions belong in Setup → Machine; apply the machine matching the physical assembly to the project.',
   'After adding, moving, resizing or removing fixtures, recalculate affected operations. Review warnings, run Check toolpaths and inspect the simulation before exporting.'
  ],
  columns:['Field','Meaning'],
  fields:[
   ['Width X / Width Y · mm','Box dimensions before rotation; the position X and Y identify its center, not a corner.'],
   ['Diameter · mm','Outside diameter of the cylinder.'],
   ['Height · mm','Fixture height measured from its base. Its top is base Z + height.'],
   ['Z rotation · °','Rotates the box in XY; it does not tilt the fixture.'],
   ['Clearance · mm','Additional separation distance used in the calculations. It is not a stock margin and does not change the STL.'],
   ['G54 position · mm — XY center / Z base','X/Y locate the center; Z locates the bottom face. Changing the origin changes the displayed numbers without dragging the fixture along with it.']
  ],
  behavior:[
   'Calculation avoids regions made inaccessible by fixtures and adjusts linking moves. Blocked areas can retain stock; review warnings about omitted cutting, passes or contour groups.',
   'Safe travel height may need to increase to cross an obstacle. In 3D Parallel, direct and curved links are retained where clearance is established; adding a fixture does not require a Z lift at the end of every line.',
   '2D Contour must preserve its ramp entry. If fixtures prevent a valid chain, the chain may be omitted or calculation may report that all chains are blocked. The program does not replace the ramp with a vertical plunge to force access.',
   'Moving a fixture does not repair an old toolpath. Recalculation adapts planning; Check toolpaths examines existing movements. To remove stock under a clamp, plan another workholding stage and recalculate for that setup.'
  ],
  check:'Check toolpaths shows the status, checked components and, for a conflict, the fixture name and component involved. The 3D view indicator also opens this panel. Export checks the program again and blocks detected conflicts or paths outdated with respect to the fixtures.',
  states:[
   ['Not checked','No valid result exists for the current toolpath and setup yet.'],
   ['Collision or insufficient clearance','Correct the position, dimensions or programming and recalculate. Export is blocked when a conflict is detected.'],
   ['Incomplete / partial check','Data is missing or some components or motions were not checked. Read Not checked and Check scope; this is not a complete clearance approval.'],
   ['No collision detected in the checked components','No conflicts were found within the scope actually examined. This does not certify the entire machine or physical setup.']
  ],
  example:'With Z zero on top of 20 mm stock and a 15 mm support starting at the stock base, enter base Z = −20 mm and height = 15 mm: the support top is Z = −5 mm. Entering Z = 0 would place its base on top of the stock. This is a geometry example, not a clearance recommendation.',
  limits:'Checking uses registered volumes and programmed motions, including cutting geometry and known shank and holder envelopes. Blank values are not treated as known physical dimensions. Rapid moves use a conservative checked volume that can exceed the drawn line.',
  excluded:'The approach from the actual machine position to the first point, the table, spindle, manual tool-change movements and controller G64 blending are not included. Simulation and geometric checking do not measure the real fixture or its holding strength. Check the physical CNC setup.',
  related:'See also', links:['Machine and holder','Tools','Simulation'],
  figure:['Fixtures and travel regions','Schematic top view: stock, box and cylinder fixtures, clearance and a path interrupted near the blocked region.','Stock / part','Box','Cylinder','Clearance','Blocked region','Accessible path','Not to scale. Registered clearance and volumes can limit cutting and leave stock; the actual path depends on the tool and setup.']
 },
 es: {
  title:'Soportes de fijación de la pieza', group:'Preparación',
  summary:'Represente abrazaderas, topes y apoyos con cajas y cilindros para considerar la fijación en la planificación y comprobación de las trayectorias.',
  intro:'Disponible en la versión web y en desktop 0.87.0 o posterior. Abra Configuración → Fijaciones o pulse Fijaciones dentro del montaje en el árbol izquierdo. Las fijaciones pertenecen al proyecto, no a una operación individual: se guardan en el archivo .ofcam y son independientes entre pestañas.',
  headings:['Crear y colocar fijaciones','Dimensiones, posición y separación','Cómo cambian las trayectorias','Comprobar antes de exportar','Ejemplo de altura','Límites de la comprobación'],
  steps:[
   'Elija + Caja para una abrazadera o tope rectangular, o + Cilindro para un apoyo o pasador circular. Asigne un nombre que identifique el objeto real.',
   'Introduzca las dimensiones medidas, incluidas las partes salientes que puedan alcanzar la herramienta. Varios volúmenes pueden aproximar una fijación compuesta; este panel no importa archivos STL de fijaciones.',
   'Introduzca X e Y del centro y Z de la base en coordenadas G54. Ajuste Rotación Z para las cajas y la Separación adicional deseada.',
   'Pulse Colocar en la vista 3D. Use la vista superior o una vista 3D inclinada para pulsar una ubicación o arrastrar la fijación. Este gesto cambia XY y mantiene la altura de la base; ajuste Z en el campo numérico.',
   'Pulse Finalizar colocación. Use Duplicar para crear otro apoyo similar o Eliminar para borrar el seleccionado. Se permiten hasta 64 fijaciones por montaje.',
   'Compruebe también las medidas de la fresa, del vástago y de la longitud libre. Las dimensiones del portaherramientas están en Configuración → Máquina; aplique al proyecto la máquina correspondiente al montaje real.',
   'Después de añadir, mover, redimensionar o eliminar fijaciones, recalcule las operaciones afectadas. Revise los avisos, ejecute Verificar trayectorias e inspeccione la simulación antes de exportar.'
  ],
  columns:['Campo','Interpretación'],
  fields:[
   ['Ancho X / Ancho Y · mm','Dimensiones de la caja antes de la rotación; X e Y de la posición indican su centro, no una esquina.'],
   ['Diámetro · mm','Diámetro exterior del cilindro.'],
   ['Altura · mm','Altura de la fijación desde su base. La parte superior es base Z + altura.'],
   ['Rotación Z · °','Gira la caja en XY; no inclina la fijación.'],
   ['Separación · mm','Distancia adicional considerada en los cálculos. No es un margen del bloque ni modifica el STL.'],
   ['Posición G54 · mm — centro XY / base Z','X/Y localizan el centro; Z localiza la cara inferior. Cambiar el origen modifica los números mostrados sin arrastrar la fijación junto con él.']
  ],
  behavior:[
   'El cálculo evita las regiones inaccesibles por las fijaciones y ajusta los enlaces. Las zonas bloqueadas pueden conservar material; revise los avisos de corte, pasadas o grupos de contorno omitidos.',
   'Puede ser necesario elevar la altura de paso seguro para superar un obstáculo. En Paralelo 3D se mantienen enlaces directos y curvos donde se comprueba el paso libre; una fijación no exige elevar Z al terminar cada línea.',
   'Contorno 2D debe conservar su entrada en rampa. Si las fijaciones impiden una cadena válida, puede omitirse o el cálculo puede indicar que todas las cadenas están bloqueadas. El programa no sustituye la rampa por una penetración vertical para forzar el acceso.',
   'Mover una fijación no corrige una trayectoria antigua. Recalcular adapta la planificación; Verificar trayectorias examina los movimientos existentes. Para retirar material bajo una abrazadera, planifique otra etapa de fijación y recalcule con ese montaje.'
  ],
  check:'Verificar trayectorias muestra el estado, los componentes comprobados y, si hay conflicto, el nombre de la fijación y el componente implicado. El indicador de la vista 3D también abre este panel. La exportación vuelve a comprobar el programa y bloquea conflictos detectados o trayectorias desactualizadas respecto a las fijaciones.',
  states:[
   ['Sin verificar','Todavía no hay un resultado válido para la trayectoria y el montaje actuales.'],
   ['Colisión o separación insuficiente','Corrija la posición, las dimensiones o la programación y recalcule. La exportación se bloquea si se detecta un conflicto.'],
   ['Verificación incompleta / parcial','Faltan datos o hay componentes o movimientos sin verificar. Consulte Sin verificar y Alcance de la verificación; no equivale a una aprobación completa.'],
   ['No se detectaron colisiones en los componentes verificados','No se encontraron conflictos dentro del alcance comprobado. Esto no certifica toda la máquina ni el montaje físico.']
  ],
  example:'Con cero Z en la parte superior de un bloque de 20 mm y un apoyo de 15 mm que comienza en la base del bloque, introduzca base Z = −20 mm y altura = 15 mm: la parte superior del apoyo estará en Z = −5 mm. Introducir Z = 0 colocaría su base encima del bloque. Es un ejemplo geométrico, no una recomendación de separación.',
  limits:'La comprobación usa los volúmenes registrados y los movimientos programados, incluida la geometría cortante y las envolventes conocidas del vástago y del portaherramientas. Los campos vacíos no se tratan como dimensiones físicas conocidas. En rápidos, el volumen comprobado es conservador y puede superar la línea dibujada.',
  excluded:'No se incluyen la aproximación desde la posición real de la máquina hasta el primer punto, la mesa, el husillo, los movimientos manuales de cambio de herramienta ni el suavizado G64 del controlador. La simulación y la comprobación geométrica no miden la fijación real ni su resistencia. Compruebe el montaje físico en la CNC.',
  related:'Vea también', links:['Máquina y portaherramientas','Herramientas','Simulación'],
  figure:['Fijaciones y zonas de paso','Vista superior esquemática: bloque, fijaciones de caja y cilindro, separación y trayectoria interrumpida junto a la región bloqueada.','Bloque / pieza','Caja','Cilindro','Separación','Región bloqueada','Trayectoria accesible','Esquema sin escala. La separación y los volúmenes registrados pueden limitar el corte y dejar material; la trayectoria real depende de la herramienta y del montaje.']
 }
};
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
function illustration(f){return `<figure><svg class="manual-diagram" viewBox="0 0 780 340" role="img" aria-label="${esc(f[1])}" xmlns="http://www.w3.org/2000/svg"><title>${esc(f[0])}</title><rect width="780" height="340" rx="12" fill="#edf4f8"/><rect x="100" y="60" width="430" height="220" rx="12" fill="#d5e5ef" stroke="#45667c" stroke-width="2"/><rect x="451" y="111" width="150" height="118" rx="9" fill="#ffd9b0" fill-opacity=".7" stroke="#ba6500" stroke-width="2" stroke-dasharray="7 5"/><rect x="477" y="137" width="98" height="66" rx="3" fill="#ba5365" stroke="#743543" stroke-width="2"/><circle cx="205" cy="68" r="39" fill="#ffd9b0" stroke="#ba6500" stroke-width="2" stroke-dasharray="7 5"/><circle cx="205" cy="68" r="23" fill="#ba5365" stroke="#743543" stroke-width="2"/><path d="M130 130 H420 M130 160 H420 M130 190 H420 M130 220 H420 M420 130 Q448 145 420 160 M130 160 Q102 175 130 190 M420 190 Q448 205 420 220" fill="none" stroke="#187a50" stroke-width="4" stroke-linecap="round"/><g font-family="system-ui,sans-serif" font-size="16" fill="#18384c"><text x="115" y="260">${esc(f[2])}</text><text x="610" y="158">${esc(f[3])}</text><text x="264" y="35">${esc(f[4])}</text><text x="610" y="215">${esc(f[5])}</text><text x="440" y="310">${esc(f[6])}</text><text x="115" y="310">${esc(f[7])}</text></g><g fill="none" stroke="#45667c" stroke-width="1.5"><path d="M601 153 H577 M601 210 H588 M264 40 L231 57 M480 290 L475 230 M233 291 L248 220"/></g></svg><figcaption>${esc(f[8])}</figcaption></figure>`;}
export function fixtureChapter(language='pt'){
 const c=copy[language];if(!c)throw Error('Unsupported fixture guide language');
 const list=items=>items.map(t=>'<li>'+esc(t)+'</li>').join('');
 const table=rows=>`<table><thead><tr><th>${esc(c.columns[0])}</th><th>${esc(c.columns[1])}</th></tr></thead><tbody>${rows.map(row=>'<tr>'+row.map(t=>'<td>'+esc(t)+'</td>').join('')+'</tr>').join('')}</tbody></table>`;
 const heading=(index,id)=>`<h2 id="fixadores-${id}">${esc(c.headings[index])}</h2>`;
 return {id:'fixadores',title:c.title,group:c.group,summary:c.summary,html:`<p>${esc(c.intro)}</p>${illustration(c.figure)}${heading(0,'cadastro')}<ol>${list(c.steps)}</ol>${heading(1,'campos')}${table(c.fields)}${heading(2,'percursos')}<ul>${list(c.behavior)}</ul>${heading(3,'verificacao')}<p>${esc(c.check)}</p>${table(c.states)}${heading(4,'exemplo')}<p>${esc(c.example)}</p>${heading(5,'limites')}<p>${esc(c.limits)}</p><p>${esc(c.excluded)}</p><p>${esc(c.related)}: <a href="#maquinas">${esc(c.links[0])}</a> · <a href="#ferramentas">${esc(c.links[1])}</a> · <a href="#simulacao">${esc(c.links[2])}</a>.</p>`};
}
