import {customEditorText} from '../../../src/postprocessors/custom-editor-i18n.js';
import {translateText} from '../../../src/i18n/i18n.js';

// Keep the names of tabs, controls and sample paths in sync with the editor.
const tabs=['general','moves','axes','tools','power','coordinates','format','sequences','preview'];
const tokens=[
 '{x} {y} {z}', '{a} {feed}', '{i} {j} {k} {radius}', '{tool} {toolName} {diameter}', '{nextTool} {nextToolName}',
 '{lengthOffset} {cuttingEdge}', '{rpm} {dwell}', '{workOffset} {safeZ}', '{programName} {programNumber} {operationName}'
];
export function postEditorChapter(lang){
 const t=customEditorText(lang),d=copy[lang];
 const label=k=>k==='post'?translateText('Pós-processar',lang):k==='controller'?translateText('Controlador',lang):t(k);
 const rich=s=>s.replace(/%([a-zA-Z]+)/g,(_,k)=>'<strong>'+label(k)+'</strong>');
 const steps=items=>'<ol>'+items.map(s=>'<li>'+rich(s)+'</li>').join('')+'</ol>';
 const section=(id,n)=>'<h2 id="pos-editor-'+id+'">'+d.head[n]+'</h2>';
 const table=(heads,names,rows)=>{
  if(rows.length!==names.length)throw Error('Manual post editor rows · '+lang);
  return '<table><thead><tr>'+heads.map(s=>'<th scope="col">'+s+'</th>').join('')+'</tr></thead><tbody>'+
   rows.map((s,i)=>'<tr><th scope="row">'+names[i]+'</th><td>'+rich(s)+'</td></tr>').join('')+'</tbody></table>';
 };
 return {
  id:'pos-processadores',title:t('title'),summary:d.summary,
  html:`<p>${rich(d.intro)}</p>
   <p><a href="#pos-fanuc">${d.tutorial}</a> · <a href="#pos-codigos">${d.links[0]}</a> · <a href="#pos-operacoes">${d.links[1]}</a> · <a href="#gcode">${d.links[2]}</a></p>
   ${section('inicio',0)}${steps(d.start)}
   <p class="note">${rich(d.native)}</p>
   ${section('abas',1)}${table(d.tabHead,tabs.map(t),d.tabs)}
   ${section('modelos',2)}<p>${rich(d.syntax)}</p>
   <pre><code>G1 X{x} Y{y} Z{z} F{feed}
G1 X5.000 Y4.000 Z-1.000 F600.000</code></pre>
   <p>${rich(d.words)}</p>
   ${table(d.varHead,tokens.map(s=>s.split(' ').map(v=>'<code>'+v+'</code>').join(' ')),d.vars)}
   ${section('teste',3)}${steps(d.test)}
   <p class="warning">${rich(d.warning)}</p>
   ${section('arquivos',4)}
   <p>${rich(d.revision)}</p><p>${rich(d.files)}</p>
   <ul><li><a download="fanuc-0i-mf-plus.ofpost" href="{{example:fanuc}}">FANUC 0i-MF Plus · XYZ (.ofpost)</a> — ${d.fanuc}</li>
   <li><a download="sinumerik-828d.ofpost" href="{{example:siemens}}">Siemens SINUMERIK 828D · XYZ (.ofpost)</a> — ${d.siemens}</li></ul>
   ${section('erros',5)}${table(d.faultHead,d.faults,d.fixes)}`
 };
}

const copy={
 pt:{
  tutorial:'FANUC passo a passo',
  summary:'Crie um pós personalizado, compare os comandos na prévia e guarde a revisão usada em cada projeto.',
  intro:'Abra %post → %title. O CAM calcula o percurso. O pós recebe os movimentos, as trocas e os estados da máquina e escreve um programa no formato do controlador. A simulação mostra o percurso calculado. Confira também o arquivo exportado.',
  links:['Códigos dos pós nativos','Operações por controlador','Exportar um programa'],
  head:['Criar uma cópia de trabalho','O que configurar em cada aba','Escrever um modelo de comando','Comparar e usar no projeto','Revisões, backup e exemplos','Quando a saída é bloqueada'],
  start:[
   'Consulte o manual da máquina e confirme o modelo, as opções instaladas, a unidade de espera, as origens e a rotina de troca.',
   'Em %library, escolha FANUC 0i-MF Plus ou SINUMERIK 828D e clique em %duplicate. Para começar com o modelo XYZ genérico, use %new.',
   'Em %general, dê à cópia um nome que identifique a máquina e registre a versão. Habilite apenas recursos conferidos. Mudar a extensão do arquivo não altera os comandos.'
  ],
  native:'A lista %builtIn cria um modelo XYZ editável. Os ciclos e as proteções específicos do pós nativo podem diferir. O original permanece disponível e o Mach3 continua como padrão dos novos projetos.',
  tabHead:['Aba','Decisões e verificações'],
  tabs:[
   'Preencha fabricante, modelo, descrição, versão, extensão e capacidades.',
   'Defina rápidos, retas, rampas, retrações, esperas, sincronização e parada exata. Confira os planos XY, XZ e YZ, o ângulo máximo, os círculos completos e as hélices. Se habilitada e validada, a conversão em retas atende aos arcos incompatíveis.',
   'Configure letras e precisão. O quarto eixo físico gira em torno de X e exige máquina compatível, G54, uma ferramenta e parada exata disponível. A indexação ocorre em Z seguro. O corte simultâneo usa G93 e retorna a G94.',
   'Escolha uma ferramenta por arquivo, troca manual ou automática. Confira pré-seleção, corretores e cancelamento. Para selecionar por nome, associe cada T ao nome real, uma linha por ferramenta, como <code>1=END_MILL_4</code>.',
   'Defina sentido, rotação, parada e espera de partida. Confira segundos ou milissegundos. Só o modo de refrigeração selecionado emite comandos.',
   'XYZ usa milímetros e posições absolutas. Libere as origens realmente disponíveis entre G54 e G59.3. Confira mudança de montagem e plano. A convenção dos centros de arco é independente.',
   'Ajuste número ou nome do programa, numeração, separadores, comentários, limite da linha e precisão. XYZ aceita de 3 a 6 casas. Mais casas não refinam o percurso.',
   'Ordene os blocos de início e fim do programa e da operação, troca e indexação. Campos repetidos em outras abas editam o mesmo comando. Uma troca ocorre na primeira seleção ou quando muda a ferramenta, se habilitada.',
   'Escolha um exemplo e compare %before e %after. A prévia e a exportação usam o mesmo motor, com dados diferentes.'
  ],
  syntax:'Clique em um comando, abra %variables e selecione o evento. Clique na variável para inseri-la no campo ativo. Escreva um movimento por linha. Eventos de preparação e troca aceitam várias linhas. O exemplo mostra o modelo e, abaixo, uma possível saída.',
  words:'Use as chaves literalmente e não traduza os identificadores. O editor aceita dados e modelos declarativos, sem JavaScript. Se um movimento não tiver X ou Y, o motor omite essas palavras. Uma variável obrigatória sem valor bloqueia a saída.',
  varHead:['Variáveis','Uso no evento'],
  vars:[
   'Destino em mm. Na retração, use apenas Z.',
   'A em graus. Avanço em mm/min no corte linear XYZ ou em 1/min no corte simultâneo G93.',
   'Arcos. Centros incrementais a partir do início ou absolutos no plano ativo. Como alternativa, raio positivo em mm para arcos de até 180°.',
   'Número, nome e diâmetro em mm da ferramenta atual nos eventos de estado da operação.',
   'Próxima ferramenta diferente. Prefira o bloco de pré-seleção, omitido quando não houver próxima troca.',
   'Corretor de comprimento e aresta. Corretor configurado como 0 usa o número T.',
   'Rotação em rpm no comando de velocidade. Duração em s ou ms no comando de espera.',
   'Origem do projeto e Z seguro em mm nos blocos de estado. O CAM calcula as retrações.',
   'Nome e número identificam o programa. O nome da operação só existe no contexto da operação.'
  ],
  test:[
   'Em %preview, selecione %arcs e clique em %freeze. Em %format, alterne %lineNumbers. Volte à comparação e confira que só a numeração mudou.',
   'Teste %linear, %toolMode e %origins. Confira a retração antes de T2 e a passagem de G54 para G55. Teste os modos rotativos apenas se habilitados.',
   'Use %save. Feche a janela e, em %post → %controller, selecione explicitamente a revisão. Recalcule as operações pendentes, simule a sequência e confira no programa completo o primeiro Z, as trocas, os avanços e a parada final.'
  ],
  warning:'A aprovação da prévia verifica o cadastro com aquele exemplo. A simulação não executa a lógica de troca, as entradas e saídas ou as compensações da máquina. Valide o arquivo no controlador e siga o procedimento de teste do fabricante antes de usinar.',
  revision:'Cada gravação cria uma revisão. Ao salvar o projeto, o .ofcam inclui a revisão selecionada. Se o cadastro mudar ou for excluído, %project mantém os comandos anteriores. Para adotar uma alteração, selecione a nova revisão e salve o projeto novamente.',
  files:'%export na biblioteca grava um .ofpost em JSON. Use %import para abrir um arquivo de até 128 KiB, revise e use %save. O backup geral também leva a biblioteca. Os exemplos são instalados uma vez e podem ser recuperados pelos links abaixo. Ambos são referências para simulação.',
  fanuc:'arcos XY com I/J incrementais, T numérico, M06 e corretor H igual a T. Confira a unidade de espera IS-B.',
  siemens:'arcos XY com CR, nomes de ferramenta, M6 e aresta D1. Confira os nomes atribuídos a T1 e T2.',
  faultHead:['Sintoma','O que conferir'],faults:['Variável indisponível','Arco incompatível','Troca ou origem recusada','Parada exata obrigatória'],
  fixes:['Abra %variables no evento certo. Confira maiúsculas, nomes e presença da próxima ferramenta.','Confira plano, modo do centro, limite angular e conversão em retas dentro da tolerância.','Verifique a origem da montagem, o modo de troca, os nomes e os corretores distintos.','Escolha um pós que atenda à exigência. O rosqueamento rígido com macho está bloqueado nos pós personalizados.']
 },
 en:{
  tutorial:'FANUC step by step',
  summary:'Create a custom post, compare commands in the preview and keep the exact revision used by each project.',
  intro:'Open %post → %title. CAM calculates the toolpath. The post receives motion, tool changes and machine states and writes a program for the controller. Simulation shows the planned path. Inspect the exported file as well.',
  links:['Built-in post codes','Operations by controller','Export a program'],
  head:['Make a working copy','Settings by tab','Write a command template','Compare and apply to a project','Revisions, backup and examples','When output is blocked'],
  start:[
   'Check the machine manual for the controller model, installed options, dwell units, work offsets and tool change routine.',
   'Under %library, select FANUC 0i-MF Plus or SINUMERIK 828D and click %duplicate. To start from a generic XYZ template, use %new.',
   'In %general, name the copy after your machine and assign a version. Enable only verified features. Changing the file extension leaves the commands unchanged.'
  ],
  native:'Selecting a post under %builtIn creates an editable XYZ template. Specific cycles and safeguards may differ from those in the built-in post. The original stays available and Mach3 remains the default for new projects.',
  tabHead:['Tab','Choices and checks'],
  tabs:[
   'Enter manufacturer, model, description, version, extension and capabilities.',
   'Define rapids, lines, ramps, retracts, dwells, synchronization and exact stop. Check XY, XZ and YZ planes, maximum sweep, full circles and helices. Unsupported arcs can use line segments when conversion is enabled and validated.',
   'Set letters and precision. The physical fourth axis rotates about X and requires a compatible machine, G54, one tool and exact stop support. Indexing takes place at safe Z. Simultaneous cutting uses G93 and returns to G94.',
   'Choose one tool per file, manual change or automatic change. Check preselection, offsets and cancellation. For selection by name, map each T number to the actual name, one per line, such as <code>1=END_MILL_4</code>.',
   'Set direction, speed, stop and spin-up delay. Check seconds or milliseconds. Only the selected coolant mode generates commands.',
   'XYZ positions are absolute in millimeters. Enable only available work offsets from G54 through G59.3. Check setup and plane changes. Arc center mode is independent.',
   'Set program number or name, line numbering, separators, comments, line length and precision. XYZ accepts 3 to 6 decimal places. Extra digits do not refine the path.',
   'Arrange blocks for program and operation start and end, tool changes and indexing. Fields repeated in other tabs edit the same command. If enabled, tool change runs on initial selection and whenever the tool changes.',
   'Choose a sample and compare %before and %after. Preview and export use the same engine with different input data.'
  ],
  syntax:'Click a command, open %variables and select the event. Click a variable to insert it in the active field. Use one motion per line. Preparation and tool change events accept several lines. The template below is followed by one possible output.',
  words:'Keep the braces and the original spelling. The editor accepts data and declarative templates without JavaScript. If a move has no X or Y component, the engine omits those words. A missing required value blocks output.',
  varHead:['Variables','Event usage'],
  vars:[
   'Destination in mm. Use only Z for a retract.',
   'A in degrees. Feed in mm/min for linear XYZ cutting or in 1/min for simultaneous G93 cutting.',
   'Arcs. Incremental centers relative to the start or absolute centers in the active plane. Alternatively use a positive radius in mm for sweeps up to 180°.',
   'Current tool number, name and diameter in mm in operation state events.',
   'Next different tool. Prefer the preselection block, which is skipped when there is no further change.',
   'Length offset and cutting edge. Setting the length offset to 0 uses the T number.',
   'Spindle speed in rpm in the speed command. Duration in s or ms in the dwell command.',
   'Project work offset and safe Z in mm in state blocks. CAM calculates the retracts.',
   'Name and number identify the program. The operation name requires an operation context.'
  ],
  test:[
   'In %preview, select %arcs and click %freeze. In %format, toggle %lineNumbers. Return to the comparison and verify that only line numbering changed.',
   'Test %linear, %toolMode and %origins. Check the retract before T2 and the change from G54 to G55. Test rotary modes only if enabled.',
   'Click %save. Close the editor and explicitly select the revision under %post → %controller. Recalculate pending operations, simulate the sequence and check initial Z, tool changes, feeds and final stop in the full program.'
  ],
  warning:'A successful preview checks the profile against that sample. Simulation does not execute the machine’s tool change logic, I/O or compensation. Verify the file on the controller and follow the manufacturer’s test procedure before cutting.',
  revision:'Each save creates a revision. Saving a project embeds the selected revision in the .ofcam file. If the profile changes or is deleted, %project retains the previous commands. To adopt a change, select the new revision and save the project again.',
  files:'In the library, %export writes a JSON .ofpost file. Use %import to open a file up to 128 KiB, review it and click %save. The settings backup includes the library. The examples are installed once and can be restored using the links below. Both are simulation references.',
  fanuc:'XY arcs with incremental I/J, numeric T, M06 and H offset matching T. Check the IS-B dwell unit.',
  siemens:'XY arcs with CR, named tools, M6 and D1 cutting edge. Check the names mapped to T1 and T2.',
  faultHead:['Symptom','What to check'],faults:['Unavailable variable','Incompatible arc','Rejected tool change or work offset','Exact stop required'],
  fixes:['Open %variables for the correct event. Check capitalization, names and whether there is a next tool.','Check plane, center mode, sweep limit and conversion to lines within tolerance.','Check the setup work offset, tool change mode, names and distinct tool offsets.','Select a post that meets the requirement. Custom posts block rigid tapping.']
 },
 es:{
  tutorial:'FANUC paso a paso',
  summary:'Cree un posprocesador personalizado, compare los comandos en la vista previa y conserve la revisión utilizada en cada proyecto.',
  intro:'Abra %post → %title. El CAM calcula la trayectoria. El posprocesador recibe los movimientos, los cambios de herramienta y los estados de la máquina y escribe el programa para el controlador. La simulación muestra la trayectoria calculada. Revise también el archivo exportado.',
  links:['Códigos de los posprocesadores nativos','Operaciones por controlador','Exportar un programa'],
  head:['Crear una copia de trabajo','Ajustes por pestaña','Escribir una plantilla de comando','Comparar y aplicar al proyecto','Revisiones, copia de seguridad y ejemplos','Si se bloquea la salida'],
  start:[
   'Consulte el manual de la máquina para confirmar modelo, opciones instaladas, unidad de espera, orígenes y rutina de cambio de herramienta.',
   'En %library, elija FANUC 0i-MF Plus o SINUMERIK 828D y pulse %duplicate. Para empezar con la plantilla XYZ genérica, use %new.',
   'En %general, asigne a la copia un nombre que identifique la máquina y una versión. Active solo funciones verificadas. Cambiar la extensión del archivo no modifica los comandos.'
  ],
  native:'La lista %builtIn crea una plantilla XYZ editable. Los ciclos y las protecciones específicos pueden diferir del posprocesador nativo. El original sigue disponible y Mach3 se mantiene como predeterminado en proyectos nuevos.',
  tabHead:['Pestaña','Decisiones y comprobaciones'],
  tabs:[
   'Indique fabricante, modelo, descripción, versión, extensión y capacidades.',
   'Defina rápidos, rectas, rampas, retracciones, esperas, sincronización y parada exacta. Revise los planos XY, XZ e YZ, el ángulo máximo, los círculos completos y las hélices. Los arcos incompatibles se pueden convertir en rectas si se habilita y valida la conversión.',
   'Configure letras y precisión. El cuarto eje físico gira alrededor de X y requiere una máquina compatible, G54, una herramienta y parada exacta disponible. El indexado ocurre en Z segura. El corte simultáneo usa G93 y vuelve a G94.',
   'Elija una herramienta por archivo, cambio manual o automático. Revise preselección, correctores y cancelación. Para seleccionar por nombre, asocie cada T a su nombre real, uno por línea, como <code>1=END_MILL_4</code>.',
   'Defina sentido, velocidad, parada y espera de arranque. Revise segundos o milisegundos. Solo el modo de refrigeración seleccionado emite comandos.',
   'XYZ usa milímetros y posiciones absolutas. Habilite solo los orígenes disponibles entre G54 y G59.3. Revise los cambios de montaje y de plano. El modo de los centros de arco es independiente.',
   'Ajuste número o nombre del programa, numeración, separadores, comentarios, longitud de línea y precisión. XYZ acepta entre 3 y 6 decimales. Más cifras no refinan la trayectoria.',
   'Ordene los bloques de inicio y fin del programa y de cada operación, los cambios y el indexado. Los campos repetidos en otras pestañas editan el mismo comando. Si se habilita el cambio, se ejecuta al seleccionar la primera herramienta y al cambiarla.',
   'Elija un ejemplo y compare %before y %after. La vista previa y la exportación usan el mismo motor con datos distintos.'
  ],
  syntax:'Pulse un comando, abra %variables y elija el evento. Pulse la variable para insertarla en el campo activo. Escriba un movimiento por línea. Los eventos de preparación y cambio admiten varias líneas. Debajo de la plantilla aparece una salida posible.',
  words:'Conserve las llaves y la grafía original. El editor admite datos y plantillas declarativas sin JavaScript. Si un movimiento carece de X o Y, el motor omite esas palabras. La falta de un valor obligatorio bloquea la salida.',
  varHead:['Variables','Uso en el evento'],
  vars:[
   'Destino en mm. En una retracción, use solo Z.',
   'A en grados. Avance en mm/min para el corte lineal XYZ o en 1/min para el corte simultáneo G93.',
   'Arcos. Centros incrementales respecto al inicio o absolutos en el plano activo. También se admite radio positivo en mm para arcos de hasta 180°.',
   'Número, nombre y diámetro en mm de la herramienta actual en eventos de estado de la operación.',
   'Próxima herramienta distinta. Use el bloque de preselección, que se omite si no hay otro cambio.',
   'Corrector de longitud y filo. El valor 0 del corrector usa el número T.',
   'Velocidad en rpm en el comando de giro. Duración en s o ms en el comando de espera.',
   'Origen del proyecto y Z segura en mm en los bloques de estado. El CAM calcula las retracciones.',
   'El nombre y número identifican el programa. El nombre de la operación requiere el contexto de la operación.'
  ],
  test:[
   'En %preview, elija %arcs y pulse %freeze. En %format, cambie %lineNumbers. Vuelva a la comparación y compruebe que solo cambió la numeración.',
   'Pruebe %linear, %toolMode y %origins. Revise la retracción antes de T2 y el paso de G54 a G55. Pruebe los modos rotativos solo si están habilitados.',
   'Pulse %save. Cierre el editor y seleccione expresamente la revisión en %post → %controller. Recalcule las operaciones pendientes, simule la secuencia y compruebe la Z inicial, los cambios, los avances y la parada final en el programa completo.'
  ],
  warning:'La vista previa comprueba el perfil con ese ejemplo. La simulación no ejecuta la lógica de cambio, las entradas y salidas ni las compensaciones de la máquina. Verifique el archivo en el controlador y siga el procedimiento de prueba del fabricante antes de mecanizar.',
  revision:'Cada guardado crea una revisión. Al guardar el proyecto se incluye la revisión elegida en el .ofcam. Si cambia o elimina el perfil, %project conserva los comandos anteriores. Para adoptar los cambios, elija la nueva revisión y vuelva a guardar el proyecto.',
  files:'En la biblioteca, %export guarda un .ofpost en JSON. Use %import para abrir un archivo de hasta 128 KiB, revíselo y pulse %save. La copia de seguridad general incluye la biblioteca. Los ejemplos se instalan una vez y pueden recuperarse con estos enlaces. Ambos son referencias para simulación.',
  fanuc:'arcos XY con I/J incrementales, T numérico, M06 y corrector H igual a T. Revise la unidad de espera IS-B.',
  siemens:'arcos XY con CR, nombres de herramienta, M6 y filo D1. Revise los nombres asociados a T1 y T2.',
  faultHead:['Síntoma','Qué comprobar'],faults:['Variable no disponible','Arco incompatible','Cambio u origen rechazado','Parada exacta obligatoria'],
  fixes:['Abra %variables en el evento correcto. Revise mayúsculas, nombres y la existencia de una herramienta siguiente.','Revise plano, modo del centro, límite angular y conversión en rectas dentro de la tolerancia.','Revise el origen del montaje, el modo de cambio, los nombres y los correctores distintos.','Elija un posprocesador que cumpla el requisito. Los personalizados bloquean el roscado rígido con macho.']
 },
 de:{
  tutorial:'FANUC Schritt für Schritt',
  summary:'Erstellen Sie einen eigenen Postprozessor, vergleichen Sie die Befehle in der Vorschau und sichern Sie den verwendeten Stand im Projekt.',
  intro:'Öffnen Sie %post → %title. Das CAM berechnet die Werkzeugbahn. Der Postprozessor erhält Bewegungen, Werkzeugwechsel und Maschinenzustände und schreibt daraus das Programm für die Steuerung. Die Simulation zeigt die berechnete Bahn. Prüfen Sie auch die exportierte Datei.',
  links:['Codes der integrierten Postprozessoren','Operationen je Steuerung','Programm exportieren'],
  head:['Arbeitskopie anlegen','Einstellungen nach Registerkarte','Befehlsvorlage schreiben','Vergleichen und im Projekt einsetzen','Versionen, Sicherung und Beispiele','Wenn die Ausgabe gesperrt ist'],
  start:[
   'Prüfen Sie im Maschinenhandbuch Modell, installierte Optionen, Einheit der Verweilzeit, Nullpunkte und Werkzeugwechselablauf.',
   'Wählen Sie unter %library FANUC 0i-MF Plus oder SINUMERIK 828D und klicken Sie auf %duplicate. Mit %new beginnen Sie mit einer allgemeinen XYZ-Vorlage.',
   'Geben Sie der Kopie unter %general einen zur Maschine passenden Namen und eine Version. Aktivieren Sie nur geprüfte Funktionen. Eine andere Dateiendung ändert die Befehle nicht.'
  ],
  native:'Unter %builtIn entsteht eine bearbeitbare XYZ-Vorlage. Spezielle Zyklen und Schutzfunktionen können vom integrierten Postprozessor abweichen. Das Original bleibt verfügbar. Mach3 bleibt die Vorgabe für neue Projekte.',
  tabHead:['Registerkarte','Einstellungen und Prüfungen'],
  tabs:[
   'Hersteller, Modell, Beschreibung, Version, Dateiendung und Funktionen eintragen.',
   'Eilgänge, Geraden, Rampen, Rückzüge, Verweilzeiten, Synchronisation und Genauhalt festlegen. Ebenen XY, XZ und YZ, maximalen Bogenwinkel, Vollkreise und Schraubenlinien prüfen. Ungeeignete Bögen lassen sich bei aktivierter und geprüfter Umwandlung durch Geraden ersetzen.',
   'Buchstaben und Genauigkeit einstellen. Die vierte Achse dreht um X und setzt eine geeignete Maschine, G54, ein Werkzeug und Genauhalt voraus. Indexieren erfolgt auf sicherer Z-Höhe. Beim Simultanschnitt gilt G93, danach wieder G94.',
   'Ein Werkzeug pro Datei, manuellen oder automatischen Wechsel wählen. Vorwahl, Korrekturen und Abwahl prüfen. Bei Namenswahl jede T-Nummer zeilenweise dem tatsächlichen Namen zuordnen, etwa <code>1=END_MILL_4</code>.',
   'Drehrichtung, Drehzahl, Stopp und Anlaufzeit festlegen. Sekunden oder Millisekunden prüfen. Nur die gewählte Kühlungsart erzeugt Befehle.',
   'Absolute XYZ-Positionen in Millimetern. Nur verfügbare Nullpunkte von G54 bis G59.3 freigeben. Aufspannungs- und Ebenenwechsel prüfen. Der Modus für Kreismittelpunkte ist davon unabhängig.',
   'Programmnummer oder Name, Satznummern, Trennzeichen, Kommentare, Zeilenlänge und Genauigkeit einstellen. XYZ erlaubt 3 bis 6 Nachkommastellen. Mehr Stellen verfeinern die Bahn nicht.',
   'Sätze für Programm- und Operationsanfang und -ende, Werkzeugwechsel und Indexieren anordnen. Gleichnamige Felder auf mehreren Seiten bearbeiten denselben Befehl. Ein aktivierter Wechsel erfolgt bei der ersten Auswahl und bei jedem Werkzeugwechsel.',
   'Ein Beispiel wählen und %before mit %after vergleichen. Vorschau und Export verwenden denselben Programmgenerator mit unterschiedlichen Eingabedaten.'
  ],
  syntax:'Klicken Sie auf einen Befehl, öffnen Sie %variables und wählen Sie das Ereignis. Ein Klick fügt die Variable ins aktive Feld ein. Schreiben Sie eine Bewegung je Zeile. Vorbereitung und Wechsel erlauben mehrere Zeilen. Unter der Vorlage steht eine mögliche Ausgabe.',
  words:'Behalten Sie geschweifte Klammern und Schreibweise bei. Der Editor nutzt Daten und deklarative Vorlagen ohne JavaScript. Fehlt X oder Y bei einer Bewegung, entfällt das betreffende Wort. Fehlt ein Pflichtwert, wird die Ausgabe gesperrt.',
  varHead:['Variablen','Verwendung im Ereignis'],
  vars:[
   'Ziel in mm. Beim Rückzug nur Z verwenden.',
   'A in Grad. Vorschub in mm/min beim linearen XYZ-Schnitt oder in 1/min beim Simultanschnitt mit G93.',
   'Bögen. Mittelpunkt relativ zum Startpunkt oder absolut in der aktiven Ebene. Alternativ positiver Radius in mm für Bögen bis 180°.',
   'Nummer, Name und Durchmesser in mm des aktuellen Werkzeugs in den Zustandsblöcken der Operation.',
   'Nächstes abweichendes Werkzeug. Den Vorwahlblock verwenden, der ohne weiteren Wechsel entfällt.',
   'Längenkorrektur und Schneide. Bei Längenkorrektur 0 gilt die T-Nummer.',
   'Drehzahl in U/min im Drehzahlbefehl. Dauer in s oder ms im Verweilbefehl.',
   'Projektnullpunkt und sichere Z-Höhe in mm in Zustandsblöcken. Das CAM berechnet Rückzüge.',
   'Name und Nummer kennzeichnen das Programm. Der Operationsname ist nur im Kontext einer Operation verfügbar.'
  ],
  test:[
   'Wählen Sie unter %preview die Option %arcs und klicken Sie auf %freeze. Schalten Sie unter %format die Option %lineNumbers um. Prüfen Sie im Vergleich, ob sich nur die Nummerierung geändert hat.',
   'Testen Sie %linear, %toolMode und %origins. Prüfen Sie den Rückzug vor T2 und den Wechsel von G54 auf G55. Testen Sie Drehachsmodi nur bei entsprechender Freigabe.',
   'Klicken Sie auf %save. Schließen Sie den Editor und wählen Sie unter %post → %controller ausdrücklich die neue Version. Berechnen Sie ausstehende Operationen, simulieren Sie die Folge und prüfen Sie im vollständigen Programm die erste Z-Position, Wechsel, Vorschübe und den abschließenden Stopp.'
  ],
  warning:'Die Vorschau prüft das Profil am gewählten Beispiel. Die Simulation führt weder die Wechselroutine noch die Ein- und Ausgänge oder Korrekturen der Maschine aus. Prüfen Sie die Datei an der Steuerung und befolgen Sie vor der Bearbeitung das Testverfahren des Herstellers.',
  revision:'Jeder Speichervorgang erstellt eine neue Version. Die .ofcam-Datei enthält beim Speichern die gewählte Version. Nach Änderungen oder Löschen behält die %project die bisherigen Befehle. Wählen Sie die neue Version und speichern Sie das Projekt erneut, um Änderungen zu übernehmen.',
  files:'%export schreibt eine .ofpost-Datei im JSON-Format. Öffnen Sie mit %import eine Datei bis 128 KiB, prüfen Sie sie und klicken Sie auf %save. Die Einstellungssicherung umfasst die Bibliothek. Beide Beispiele dienen der Simulation, werden einmal eingerichtet und lassen sich über die folgenden Links wiederherstellen.',
  fanuc:'XY-Bögen mit inkrementellem I/J, numerischer T-Wert, M06 und H gleich T. Verweilzeiteinheit für IS-B prüfen.',
  siemens:'XY-Bögen mit CR, Werkzeugnamen, M6 und Schneide D1. Namen für T1 und T2 prüfen.',
  faultHead:['Meldung','Prüfung'],faults:['Variable nicht verfügbar','Bogen inkompatibel','Wechsel oder Nullpunkt abgelehnt','Genauhalt erforderlich'],
  fixes:['%variables für das richtige Ereignis öffnen. Großschreibung, Namen und Folgewerkzeug prüfen.','Ebene, Mittelpunktmodus, Winkelgrenze und Umwandlung in Geraden innerhalb der Toleranz prüfen.','Nullpunkt der Aufspannung, Wechselmodus, Namen und getrennte Werkzeugkorrekturen prüfen.','Passenden Postprozessor wählen. Starres Gewindebohren ist bei eigenen Postprozessoren gesperrt.']
 },
 it:{
  tutorial:'FANUC passo per passo',
  summary:'Crea un post-processore personalizzato, confronta i comandi in anteprima e conserva la revisione usata nel progetto.',
  intro:'Apri %post → %title. Il CAM calcola il percorso. Il post-processore riceve i movimenti, i cambi utensile e gli stati macchina e scrive un programma per il controllo. La simulazione mostra il percorso calcolato. Verifica anche il file esportato.',
  links:['Codici dei post-processori integrati','Operazioni per controllo','Esportare un programma'],
  head:['Creare una copia di lavoro','Impostazioni delle schede','Scrivere un modello di comando','Confrontare e applicare al progetto','Revisioni, backup ed esempi','Quando la generazione è bloccata'],
  start:[
   'Consulta il manuale della macchina per confermare modello, opzioni installate, unità della sosta, origini e procedura di cambio utensile.',
   'In %library scegli FANUC 0i-MF Plus o SINUMERIK 828D e fai clic su %duplicate. Per partire dal modello XYZ generico usa %new.',
   'In %general assegna alla copia un nome che identifichi la macchina e una versione. Attiva solo le funzioni verificate. Cambiare estensione non modifica i comandi.'
  ],
  native:'La lista %builtIn crea un modello XYZ modificabile. Cicli e protezioni specifici possono differire dal post-processore integrato. L’originale rimane disponibile e Mach3 resta predefinito per i nuovi progetti.',
  tabHead:['Scheda','Scelte e verifiche'],
  tabs:[
   'Indica produttore, modello, descrizione, versione, estensione e funzioni.',
   'Definisci rapidi, rette, rampe, ritrazioni, soste, sincronizzazione e arresto esatto. Verifica piani XY, XZ e YZ, angolo massimo, cerchi completi ed eliche. Gli archi incompatibili possono diventare segmenti lineari se la conversione è abilitata e verificata.',
   'Imposta lettere e precisione. Il quarto asse fisico ruota attorno a X e richiede una macchina compatibile, G54, un utensile e arresto esatto disponibile. L’indicizzazione avviene a Z sicura. Il taglio simultaneo usa G93 e torna a G94.',
   'Scegli un utensile per file, cambio manuale o automatico. Controlla preselezione, correttori e annullamento. Per la scelta per nome, associa ogni T al nome reale, uno per riga, come <code>1=END_MILL_4</code>.',
   'Definisci senso di rotazione, velocità, arresto e attesa di avvio. Verifica secondi o millisecondi. Solo la modalità di refrigerazione scelta genera comandi.',
   'XYZ usa posizioni assolute in millimetri. Attiva solo le origini disponibili fra G54 e G59.3. Controlla cambio di piazzamento e piano. Il modo dei centri degli archi è indipendente.',
   'Imposta numero o nome del programma, numerazione, separatori, commenti, lunghezza della riga e precisione. XYZ accetta da 3 a 6 decimali. Più cifre non affinano il percorso.',
   'Ordina i blocchi di inizio e fine del programma e delle operazioni, cambio e indicizzazione. I campi ripetuti nelle altre schede modificano lo stesso comando. Se attivo, il cambio avviene alla prima selezione e a ogni variazione di utensile.',
   'Scegli un esempio e confronta %before e %after. Anteprima ed esportazione usano lo stesso motore con dati diversi.'
  ],
  syntax:'Fai clic su un comando, apri %variables e scegli l’evento. Fai clic sulla variabile per inserirla nel campo attivo. Scrivi un movimento per riga. Preparazione e cambio accettano più righe. Sotto il modello compare un possibile risultato.',
  words:'Mantieni le parentesi graffe e i nomi originali. L’editor accetta dati e modelli dichiarativi senza JavaScript. Se il movimento non include X o Y, il motore omette le parole corrispondenti. Un valore obbligatorio mancante blocca la generazione.',
  varHead:['Variabili','Uso nell’evento'],
  vars:[
   'Destinazione in mm. Per la ritrazione usa solo Z.',
   'A in gradi. Avanzamento in mm/min per il taglio lineare XYZ o in 1/min per il taglio simultaneo G93.',
   'Archi. Centri incrementali rispetto all’inizio o assoluti nel piano attivo. In alternativa, raggio positivo in mm per archi fino a 180°.',
   'Numero, nome e diametro in mm dell’utensile attuale negli eventi di stato dell’operazione.',
   'Utensile successivo diverso. Preferisci il blocco di preselezione, omesso in assenza di altri cambi.',
   'Correttore di lunghezza e tagliente. Il correttore impostato a 0 usa il numero T.',
   'Velocità in giri/min nel comando di velocità. Durata in s o ms nel comando di sosta.',
   'Origine del progetto e Z sicura in mm nei blocchi di stato. Il CAM calcola le ritrazioni.',
   'Nome e numero identificano il programma. Il nome dell’operazione richiede il contesto di un’operazione.'
  ],
  test:[
   'In %preview seleziona %arcs e fai clic su %freeze. In %format cambia %lineNumbers. Torna al confronto e verifica che sia cambiata solo la numerazione.',
   'Prova %linear, %toolMode e %origins. Verifica la ritrazione prima di T2 e il passaggio da G54 a G55. Prova le modalità rotative solo se abilitate.',
   'Fai clic su %save. Chiudi l’editor e seleziona esplicitamente la revisione in %post → %controller. Ricalcola le operazioni in sospeso, simula la sequenza e verifica nel programma completo la Z iniziale, i cambi, gli avanzamenti e l’arresto finale.'
  ],
  warning:'L’anteprima verifica il profilo con l’esempio scelto. La simulazione non esegue la logica di cambio, gli ingressi e le uscite o le compensazioni della macchina. Verifica il file sul controllo e segui la procedura di prova del costruttore prima di lavorare.',
  revision:'Ogni salvataggio crea una revisione. Il progetto .ofcam salvato include la revisione scelta. Se il profilo viene modificato o eliminato, %project mantiene i comandi precedenti. Per adottare una modifica, scegli la nuova revisione e salva nuovamente il progetto.',
  files:'%export nella libreria salva un file .ofpost in JSON. Usa %import per aprire un file fino a 128 KiB, controllalo e fai clic su %save. Il backup delle impostazioni include la libreria. Gli esempi vengono installati una volta e si possono ripristinare con questi link. Entrambi servono da riferimento per la simulazione.',
  fanuc:'archi XY con I/J incrementali, T numerico, M06 e correttore H uguale a T. Verifica l’unità di sosta IS-B.',
  siemens:'archi XY con CR, nomi utensile, M6 e tagliente D1. Controlla i nomi assegnati a T1 e T2.',
  faultHead:['Problema','Cosa controllare'],faults:['Variabile non disponibile','Arco incompatibile','Cambio o origine rifiutati','Arresto esatto obbligatorio'],
  fixes:['Apri %variables per l’evento corretto. Controlla maiuscole, nomi e presenza dell’utensile successivo.','Controlla piano, modalità del centro, limite angolare e conversione in rette entro la tolleranza.','Controlla origine del piazzamento, modalità di cambio, nomi e correttori distinti.','Scegli un post-processore compatibile. La maschiatura rigida è bloccata nei profili personalizzati.']
 },
 fr:{
  tutorial:'FANUC pas à pas',
  summary:'Créez un post-processeur personnalisé, comparez les commandes dans l’aperçu et conservez la révision utilisée dans chaque projet.',
  intro:'Ouvrez %post → %title. La FAO calcule le parcours. Le post-processeur reçoit les mouvements, les changements d’outil et les états de la machine et rédige le programme pour la commande numérique. La simulation montre le parcours calculé. Vérifiez aussi le fichier exporté.',
  links:['Codes des post-processeurs intégrés','Opérations par commande numérique','Exporter un programme'],
  head:['Créer une copie de travail','Réglages par onglet','Écrire un modèle de commande','Comparer et appliquer au projet','Révisions, sauvegarde et exemples','Si la génération est bloquée'],
  start:[
   'Consultez le manuel de la machine pour confirmer le modèle, les options installées, l’unité de temporisation, les origines et la procédure de changement d’outil.',
   'Dans %library, choisissez FANUC 0i-MF Plus ou SINUMERIK 828D et cliquez sur %duplicate. Pour partir du modèle XYZ générique, utilisez %new.',
   'Dans %general, donnez à la copie un nom identifiant la machine et une version. Activez seulement les fonctions vérifiées. Modifier l’extension du fichier ne change pas les commandes.'
  ],
  native:'La liste %builtIn crée un modèle XYZ modifiable. Les cycles et protections spécifiques peuvent différer de ceux du post-processeur intégré. L’original reste disponible et Mach3 demeure le choix par défaut des nouveaux projets.',
  tabHead:['Onglet','Choix et vérifications'],
  tabs:[
   'Indiquez le fabricant, le modèle, la description, la version, l’extension et les fonctions.',
   'Réglez les rapides, droites, rampes, retraits, temporisations, synchronisation et arrêt exact. Vérifiez les plans XY, XZ et YZ, l’angle maximal, les cercles complets et les hélices. Les arcs incompatibles peuvent devenir des segments de droite si la conversion est activée et validée.',
   'Réglez les lettres et la précision. Le quatrième axe physique tourne autour de X et exige une machine compatible, G54, un outil et la prise en charge de l’arrêt exact. L’indexation a lieu à Z de sécurité. La coupe simultanée utilise G93 puis revient à G94.',
   'Choisissez un outil par fichier, un changement manuel ou automatique. Vérifiez la présélection, les correcteurs et leur annulation. Pour la sélection par nom, associez chaque T à son nom réel, un par ligne, comme <code>1=END_MILL_4</code>.',
   'Indiquez le sens, la vitesse, l’arrêt et le délai de démarrage. Vérifiez les secondes ou millisecondes. Seul le mode d’arrosage choisi émet des commandes.',
   'XYZ utilise des positions absolues en millimètres. Autorisez uniquement les origines disponibles de G54 à G59.3. Vérifiez les changements de montage et de plan. Le mode des centres d’arc est indépendant.',
   'Réglez le numéro ou nom du programme, la numérotation, les séparateurs, les commentaires, la longueur de ligne et la précision. XYZ accepte de 3 à 6 décimales. Des chiffres en plus n’affinent pas le parcours.',
   'Organisez les blocs de début et de fin du programme et des opérations, les changements et les indexations. Les champs répétés dans plusieurs onglets modifient la même commande. Si activé, le changement a lieu à la première sélection et à chaque nouvel outil.',
   'Choisissez un exemple et comparez %before et %after. L’aperçu et l’export utilisent le même moteur avec des données différentes.'
  ],
  syntax:'Cliquez sur une commande, ouvrez %variables et sélectionnez l’événement. Cliquez sur la variable pour l’insérer dans le champ actif. Écrivez un mouvement par ligne. Les événements de préparation et de changement acceptent plusieurs lignes. Un exemple de résultat figure sous le modèle.',
  words:'Conservez les accolades et l’orthographe d’origine. L’éditeur accepte des données et des modèles déclaratifs sans JavaScript. Si un mouvement ne comporte pas X ou Y, le moteur omet les mots correspondants. L’absence d’une valeur obligatoire bloque la génération.',
  varHead:['Variables','Utilisation dans l’événement'],
  vars:[
   'Destination en mm. Pour le retrait, utilisez uniquement Z.',
   'A en degrés. Avance en mm/min en coupe linéaire XYZ ou en 1/min en coupe simultanée G93.',
   'Arcs. Centres relatifs au point de départ ou absolus dans le plan actif. Autre possibilité, rayon positif en mm pour des arcs jusqu’à 180°.',
   'Numéro, nom et diamètre en mm de l’outil courant dans les événements d’état de l’opération.',
   'Prochain outil différent. Préférez le bloc de présélection, omis en l’absence de changement ultérieur.',
   'Correcteur de longueur et arête. La valeur 0 du correcteur reprend le numéro T.',
   'Vitesse en tr/min dans la commande de vitesse. Durée en s ou ms dans la commande de temporisation.',
   'Origine du projet et Z de sécurité en mm dans les blocs d’état. La FAO calcule les retraits.',
   'Le nom et le numéro identifient le programme. Le nom de l’opération demande le contexte d’une opération.'
  ],
  test:[
   'Dans %preview, choisissez %arcs et cliquez sur %freeze. Dans %format, modifiez %lineNumbers. Revenez à la comparaison et vérifiez que seule la numérotation a changé.',
   'Testez %linear, %toolMode et %origins. Vérifiez le retrait avant T2 et le passage de G54 à G55. Testez uniquement les modes rotatifs activés.',
   'Cliquez sur %save. Fermez l’éditeur et choisissez explicitement la révision dans %post → %controller. Recalculez les opérations en attente, simulez la séquence et vérifiez dans le programme complet le premier Z, les changements, les avances et l’arrêt final.'
  ],
  warning:'L’aperçu vérifie le profil avec l’exemple choisi. La simulation n’exécute ni la logique de changement, ni les entrées et sorties, ni les compensations de la machine. Vérifiez le fichier sur la commande et suivez la procédure d’essai du constructeur avant d’usiner.',
  revision:'Chaque enregistrement crée une révision. Le projet .ofcam enregistré inclut la révision sélectionnée. Si le profil change ou disparaît, %project conserve les commandes précédentes. Pour appliquer une modification, choisissez la nouvelle révision et enregistrez de nouveau le projet.',
  files:'Dans la bibliothèque, %export crée un fichier .ofpost en JSON. Utilisez %import pour ouvrir un fichier de 128 Kio au maximum, vérifiez-le et cliquez sur %save. La sauvegarde des réglages inclut la bibliothèque. Les exemples sont installés une fois et peuvent être restaurés avec ces liens. Tous deux servent de référence pour la simulation.',
  fanuc:'arcs XY avec I/J incrémentaux, T numérique, M06 et correcteur H égal à T. Vérifiez l’unité de temporisation IS-B.',
  siemens:'arcs XY avec CR, noms d’outil, M6 et arête D1. Vérifiez les noms attribués à T1 et T2.',
  faultHead:['Symptôme','Vérifications'],faults:['Variable indisponible','Arc incompatible','Changement ou origine refusé','Arrêt exact requis'],
  fixes:['Ouvrez %variables pour le bon événement. Vérifiez la casse, les noms et la présence d’un outil suivant.','Vérifiez le plan, le mode du centre, la limite angulaire et la conversion en droites dans la tolérance.','Vérifiez l’origine du montage, le mode de changement, les noms et les correcteurs distincts.','Choisissez un post-processeur compatible. Le taraudage rigide est bloqué dans les profils personnalisés.']
 }
};
