// One set of physical examples for every edition. Input is literal, results use
// the reader's decimal separator. NC words always use a decimal point.
const copy={
 pt:{
  pitch:'O campo TPI indica fios por polegada. Para uma rosca de 20 TPI, o passo é 1,27 mm ou 0,05 in por volta. Trocar a unidade do projeto mantém os 20 TPI.',
  profile:'Em Geral ou Formatação, confira o par de comandos e a precisão. Compare as duas saídas na prévia.',
  scripts:'Nos testes com os scripts .cps da revisão 44253, Mach3Mill e GRBL aceitaram polegadas. Estlcam e UCCNC exigiram milímetros. Esse resultado vale para esses scripts.',
  title:'Milímetros e polegadas',
  summary:'Um projeto em milímetros pode usar uma fresa de 1/4″ e gerar um programa em polegadas. A peça mantém o mesmo tamanho nas três etapas.',
  headings:['Escolher a unidade do projeto','Digitar frações e misturar unidades','Conferir a escala ao importar','Escolher a unidade do G-code','Verificar o pós-processador'],
  project:'Na árvore à esquerda, abaixo do nome do projeto, escolha <strong>Unidades do projeto</strong>. Todas as configurações desse projeto usam a mesma unidade. Outra aba pode usar uma unidade diferente.',
  defaults:'Na engrenagem, ajuste <strong>Unidade padrão para novos projetos</strong>. Sem preferência salva, o padrão é mm. O arquivo .ofcam guarda a unidade do projeto e a opção de saída. Projetos antigos sem essa informação abrem em mm.',
  input:'Digite a medida no campo de diâmetro, profundidade ou avanço. Pressione Tab ou clique fora. Sem sufixo, vale a unidade do campo. Para usar outra só nessa medida, acrescente mm, in ou aspas duplas para polegadas. Use ponto ou vírgula decimal.',
  columns:['Projeto','Digite','Resultado'],
  fraction:'Separe o inteiro da fração com um espaço. Em um projeto em mm, <code>1/4</code> significa um quarto de milímetro. Para uma fresa de um quarto de polegada, digite <code>1/4"</code>. Um denominador zero ou uma unidade incompatível com o campo gera erro.',
  scale:'O STL não registra a unidade. Em projetos em polegadas, escolha a unidade de origem e confira uma dimensão conhecida na prévia. Em mm, o app presume um STL em mm. Para receber a mesma pergunta, marque <strong>Perguntar a unidade do STL também em projetos métricos</strong> na engrenagem.',
  import:'Uma peça de 2 in deve medir 50,8 mm. Errou a escala por um fator de 25,4? Importe de novo com a unidade correta. Mudar a unidade do projeto preserva o tamanho físico. STEP e IGES usam a unidade do arquivo. Para OBJ, informe a unidade de origem.',
  output:'Em <strong>Pós-processar → Unidade do G-code</strong>, escolha <strong>Unidade do projeto</strong> para acompanhar futuras mudanças ou fixe <strong>Milímetros</strong> ou <strong>Polegadas</strong>. Confira a linha <strong>Saída</strong> e a prévia antes de exportar.',
  check:'Exemplo com Mach3 em XYZ absoluto e avanço por minuto. Cada linha da tabela representa o mesmo destino e o mesmo avanço. São trechos de conferência, sem preparação da máquina.',
  headers:['Saída','Modo','Movimento equivalente'],
  warning:'Nunca troque apenas G21 por G20 no arquivo. Exporte de novo para converter também posições, centros de arco e avanços. RPM, ângulos e tempo inverso G93 não recebem o fator 25,4.',
  controllers:'No DDCS 3.1, G20 muda as coordenadas e o avanço linear continua em mm/min. DDCS 4.1 e Expert exigem saída em mm. No Estlcam, ajuste distância e avanço no próprio controlador. Para polegadas, confirme in e in/min no painel.',
  custom:'Se a saída estiver bloqueada, confira o pós e o modo de usinagem. Em .ofpost, habilite as unidades aceitas e use <code>{unit}</code> no início do programa. Perfis antigos são métricos até serem configurados. Para .cps, a saída em polegadas depende da validação do script em XYZ.',
  reference:'Os exemplos métricos deste manual usam mm e mm/min. Os campos do projeto em polegadas mostram in e in/min.',
  variables:'As medidas e os avanços lineares da tabela abaixo usam o exemplo em mm. Para saída em polegadas, leia in e in/min.',
  mcp:'No MCP, measurementUnit continua em mm para os parâmetros CAM. outputUnit indica a unidade efetiva do programa.'
 },
 en:{
  pitch:'TPI means threads per inch. A 20 TPI thread has a pitch of 1.27 mm or 0.05 in per turn. Switching project units keeps 20 TPI unchanged.',
  profile:'In General or Formatting, check the command pair and precision. Compare both outputs in the preview.',
  scripts:'In software tests of revision 44253 .cps scripts, Mach3Mill and GRBL accepted inches. Estlcam and UCCNC required millimeters. These results apply to those scripts.',
  title:'Millimeters and inches',
  summary:'Use a 1/4″ cutter in a metric project and export an inch program. The physical dimensions stay the same throughout.',
  headings:['Choose project units','Enter fractions and mix units','Check the scale on import','Choose G-code units','Check the post-processor'],
  project:'In the tree on the left, choose <strong>Project units</strong> below the project name. All setups in this project share one unit. Another project tab can use a different unit.',
  defaults:'Open the gear menu and set <strong>Default units for new projects</strong>. The initial default is mm. The .ofcam file saves both the project unit and the output choice. Older projects without these settings open in mm.',
  input:'Type a diameter, depth or feed and press Tab or click outside the field. An entry without a suffix uses the field’s unit. To override it for one entry, add mm, in or a double quote for inches. A decimal point or comma works.',
  columns:['Project','Enter','Result'],
  fraction:'Separate the whole number and fraction with a space. In a metric project, <code>1/4</code> means a quarter of a millimeter. For a quarter-inch cutter, enter <code>1/4"</code>. A zero denominator or an incompatible unit produces an error.',
  scale:'STL files carry no unit. In an inch project, choose the source unit and check a known dimension in the preview. Metric projects assume mm unless you enable <strong>Ask for STL units in metric projects too</strong> in the gear menu.',
  import:'A 2 in part should measure 50.8 mm. If the scale is off by a factor of 25.4, import again with the correct source unit. Switching project units preserves the physical size. STEP and IGES use the file’s unit. For OBJ, choose the source unit.',
  output:'In <strong>Post process → G-code units</strong>, select <strong>Project units</strong> to follow future changes, or lock the output to <strong>Millimeters</strong> or <strong>Inches</strong>. Check the <strong>Output</strong> line and preview before exporting.',
  check:'Mach3 example with absolute XYZ positions and feed per minute. Both rows describe the same destination and feed. These fragments omit machine setup and are for comparison only.',
  headers:['Output','Mode','Equivalent move'],
  warning:'Never change G21 to G20 alone in a file. Export again to convert positions, arc centers and feeds together. RPM, angles and G93 inverse time do not scale by 25.4.',
  controllers:'On DDCS 3.1, G20 changes coordinates while linear feed stays in mm/min. DDCS 4.1 and Expert require mm output. In Estlcam, set both length and feed on the controller. For inches, confirm in and in/min in the export panel.',
  custom:'If output is blocked, check the post and machining mode. In .ofpost, enable supported units and use <code>{unit}</code> at program start. Older profiles stay metric until configured. Inch output for .cps requires a script validated for XYZ inch output.',
  reference:'Metric examples in this manual use mm and mm/min. Inch project fields show in and in/min.',
  variables:'The dimensional values and linear feeds in the table below use a metric example. For inch output, read in and in/min.',
  mcp:'In MCP, measurementUnit stays in mm for CAM parameters. outputUnit reports the effective program unit.'
 },
 es:{
  pitch:'TPI indica los hilos por pulgada. Una rosca de 20 TPI tiene un paso de 1,27 mm o 0,05 in por vuelta. Los 20 TPI se mantienen al cambiar la unidad del proyecto.',
  profile:'En General o Formato, revise el par de comandos y la precisión. Compare las dos salidas en la vista previa.',
  scripts:'En las pruebas con los scripts .cps de la revisión 44253, Mach3Mill y GRBL admitieron pulgadas. Estlcam y UCCNC requirieron milímetros. El resultado se aplica a esos scripts.',
  title:'Milímetros y pulgadas',
  summary:'Puede usar una fresa de 1/4″ en un proyecto métrico y exportar en pulgadas. La pieza conserva su tamaño físico.',
  headings:['Elegir la unidad del proyecto','Introducir fracciones y combinar unidades','Comprobar la escala al importar','Elegir la unidad del código G','Comprobar el posprocesador'],
  project:'En el árbol de la izquierda, debajo del nombre del proyecto, elija <strong>Unidades del proyecto</strong>. Todas sus configuraciones comparten la unidad. Otro proyecto en otra pestaña puede usar una distinta.',
  defaults:'En el menú del engranaje, ajuste <strong>Unidad predeterminada para proyectos nuevos</strong>. El valor inicial es mm. El archivo .ofcam guarda la unidad del proyecto y la elección de salida. Los proyectos antiguos sin estos datos se abren en mm.',
  input:'Introduzca el diámetro, la profundidad o el avance y pulse Tab o haga clic fuera del campo. Sin sufijo se usa la unidad del campo. Para cambiarla solo en esa medida, añada mm, in o comillas dobles para pulgadas. Puede usar punto o coma decimal.',
  columns:['Proyecto','Entrada','Resultado'],
  fraction:'Separe el entero de la fracción con un espacio. En un proyecto en mm, <code>1/4</code> significa un cuarto de milímetro. Para una fresa de un cuarto de pulgada, escriba <code>1/4"</code>. Un denominador cero o una unidad incompatible produce un error.',
  scale:'El STL carece de unidad. En proyectos en pulgadas, elija la unidad de origen y compruebe una medida conocida en la vista previa. En proyectos métricos se presuponen mm. Para elegir, active <strong>Preguntar la unidad del STL también en proyectos métricos</strong> en el menú del engranaje.',
  import:'Una pieza de 2 in debe medir 50,8 mm. Si la escala difiere por un factor de 25,4, vuelva a importar con la unidad correcta. Cambiar la unidad del proyecto conserva el tamaño físico. STEP e IGES usan la unidad del archivo. Para OBJ, indique la unidad de origen.',
  output:'En <strong>Posprocesar → Unidad del código G</strong>, elija <strong>Unidad del proyecto</strong> para seguir los cambios o fije la salida en <strong>Milímetros</strong> o <strong>Pulgadas</strong>. Revise la línea <strong>Salida</strong> y la vista previa antes de exportar.',
  check:'Ejemplo de Mach3 en XYZ absoluto con avance por minuto. Ambas filas representan el mismo destino y avance. Son fragmentos de comprobación sin preparación de máquina.',
  headers:['Salida','Modo','Movimiento equivalente'],
  warning:'Nunca cambie solo G21 por G20 en el archivo. Exporte de nuevo para convertir posiciones, centros de arco y avances. Las RPM, los ángulos y el tiempo inverso G93 no se multiplican por 25,4.',
  controllers:'En DDCS 3.1, G20 cambia las coordenadas y el avance lineal se mantiene en mm/min. DDCS 4.1 y Expert requieren salida en mm. En Estlcam, ajuste la distancia y el avance en el controlador. Para pulgadas, confirme in e in/min en el panel.',
  custom:'Si se bloquea la salida, revise el posprocesador y el modo de mecanizado. En .ofpost, habilite las unidades admitidas y use <code>{unit}</code> al inicio del programa. Los perfiles anteriores siguen en mm hasta configurarlos. Para .cps, la salida en pulgadas requiere validar el script en XYZ.',
  reference:'Los ejemplos métricos del manual usan mm y mm/min. En proyectos en pulgadas, los campos muestran in e in/min.',
  variables:'La tabla usa un ejemplo métrico para las medidas y los avances lineales. Para una salida en pulgadas, lea in e in/min.',
  mcp:'En MCP, measurementUnit sigue en mm para los parámetros CAM. outputUnit indica la unidad efectiva del programa.'
 },
 de:{
  pitch:'TPI bedeutet Gewindegänge pro Zoll. Bei 20 TPI beträgt die Steigung 1,27 mm oder 0,05 in pro Umdrehung. Die 20 TPI bleiben beim Einheitenwechsel gleich.',
  profile:'Prüfen Sie unter Allgemein oder Formatierung das Befehlspaar und die Genauigkeit. Vergleichen Sie beide Ausgaben in der Vorschau.',
  scripts:'Im Softwaretest mit den .cps-Skripten der Revision 44253 unterstützten Mach3Mill und GRBL Zoll. Estlcam und UCCNC erforderten Millimeter. Dies gilt für die geprüften Skripte.',
  title:'Millimeter und Zoll',
  summary:'Verwenden Sie einen 1/4″-Fräser im metrischen Projekt und geben Sie das Programm in Zoll aus. Die Werkstückgröße bleibt gleich.',
  headings:['Projekteinheit wählen','Brüche und abweichende Einheiten eingeben','Maßstab beim Import prüfen','G-Code-Einheit wählen','Postprozessor prüfen'],
  project:'Wählen Sie links im Baum unter dem Projektnamen die <strong>Projekteinheit</strong>. Sie gilt für alle Aufspannungen dieses Projekts. Ein Projekt in einer anderen Registerkarte kann eine andere Einheit verwenden.',
  defaults:'Unter dem Zahnrad finden Sie <strong>Standardeinheit für neue Projekte</strong>. Anfangs gilt mm. Die .ofcam-Datei speichert die Projekteinheit und die Ausgabewahl. Ältere Projekte ohne diese Angaben öffnen sich in mm.',
  input:'Geben Sie Durchmesser, Tiefe oder Vorschub ein. Drücken Sie Tab oder klicken Sie außerhalb des Felds. Ohne Zusatz gilt die angezeigte Einheit. Mit mm, in oder dem Zollzeichen ändern Sie die Einheit nur für diese Eingabe. Punkt und Komma sind als Dezimaltrennzeichen zulässig.',
  columns:['Projekt','Eingabe','Ergebnis'],
  fraction:'Trennen Sie ganze Zahl und Bruch durch ein Leerzeichen. Im metrischen Projekt bedeutet <code>1/4</code> einen Viertelmillimeter. Für einen Viertelzollfräser geben Sie <code>1/4"</code> ein. Ein Nenner von null oder eine unpassende Einheit führt zu einer Fehlermeldung.',
  scale:'STL enthält keine Einheit. Bei Zollprojekten wählen Sie die Quelleinheit und prüfen ein bekanntes Maß in der Vorschau. Für metrische Projekte gilt zunächst mm. Aktivieren Sie bei Bedarf im Zahnradmenü <strong>STL-Einheit auch in metrischen Projekten abfragen</strong>.',
  import:'Ein 2 in langes Teil muss 50,8 mm messen. Bei einer Abweichung um den Faktor 25,4 importieren Sie es mit der richtigen Quelleinheit erneut. Die Projekteinheit ändert die reale Größe nicht. STEP und IGES verwenden die Dateieinheit. Bei OBJ wählen Sie die Quelleinheit.',
  output:'Wählen Sie unter <strong>Postprozessor → G-Code-Einheit</strong> die <strong>Projekteinheit</strong>, damit die Ausgabe Änderungen folgt. Alternativ legen Sie <strong>Millimeter</strong> oder <strong>Zoll</strong> fest. Prüfen Sie vor dem Export die Zeile <strong>Ausgabe</strong> und die Vorschau.',
  check:'Mach3 mit absoluten XYZ-Koordinaten und Vorschub pro Minute. Beide Zeilen beschreiben dieselbe Zielposition und denselben Vorschub. Die Ausschnitte dienen zum Vergleich und enthalten keine Maschinenvorbereitung.',
  headers:['Ausgabe','Modus','Gleiche Bewegung'],
  warning:'Ersetzen Sie niemals nur G21 durch G20. Exportieren Sie erneut, damit Positionen, Kreismittelpunkte und Vorschübe zusammen umgerechnet werden. Drehzahl, Winkel und der inverse Zeitmodus G93 bleiben vom Faktor 25,4 unberührt.',
  controllers:'Bei DDCS 3.1 ändert G20 die Koordinaten, der lineare Vorschub bleibt in mm/min. DDCS 4.1 und Expert verlangen die Ausgabe in mm. Stellen Sie bei Estlcam Länge und Vorschub an der Steuerung ein. Bestätigen Sie für Zoll die Einstellungen in und in/min im Exportfenster.',
  custom:'Prüfen Sie bei gesperrter Ausgabe den Postprozessor und die Bearbeitungsart. Aktivieren Sie in .ofpost die unterstützten Einheiten und verwenden Sie <code>{unit}</code> am Programmanfang. Alte Profile bleiben bis zur Umstellung metrisch. Bei .cps erfordert die Zollausgabe ein dafür geprüftes XYZ-Skript.',
  reference:'Die metrischen Beispiele verwenden mm und mm/min. In Zollprojekten zeigen die Felder in und in/min an.',
  variables:'Die folgende Tabelle verwendet metrische Maße und lineare Vorschübe. Bei Zollausgabe gelten in und in/min.',
  mcp:'Bei MCP bleibt measurementUnit für CAM-Parameter auf mm. outputUnit gibt die tatsächliche Programmeinheit an.'
 },
 it:{
  pitch:'TPI indica i filetti per pollice. A 20 TPI il passo è 1,27 mm o 0,05 in per giro. Cambiando unità restano 20 TPI.',
  profile:'In Generale o Formato controlla la coppia di comandi e la precisione. Confronta le due uscite nell’anteprima.',
  scripts:'Nei test con gli script .cps della revisione 44253, Mach3Mill e GRBL hanno accettato i pollici. Estlcam e UCCNC hanno richiesto i millimetri. Il risultato riguarda questi script.',
  title:'Millimetri e pollici',
  summary:'Puoi usare una fresa da 1/4″ in un progetto metrico ed esportare il programma in pollici. Le dimensioni fisiche del pezzo restano invariate.',
  headings:['Scegliere l’unità del progetto','Inserire frazioni e combinare unità','Controllare la scala di importazione','Scegliere l’unità del G-code','Verificare il post-processore'],
  project:'Nell’albero a sinistra, sotto il nome del progetto, scegli <strong>Unità del progetto</strong>. Tutte le configurazioni del progetto condividono questa unità. Un progetto in un’altra scheda può usarne una diversa.',
  defaults:'Dal menu dell’ingranaggio imposta <strong>Unità predefinita per nuovi progetti</strong>. Il valore iniziale è mm. Il file .ofcam conserva l’unità del progetto e la scelta di uscita. I vecchi progetti privi di questi dati si aprono in mm.',
  input:'Inserisci diametro, profondità o avanzamento e premi Tab oppure fai clic fuori dal campo. Senza suffisso vale l’unità indicata. Per una singola misura aggiungi mm, in o le virgolette doppie per i pollici. Puoi usare il punto o la virgola decimale.',
  columns:['Progetto','Inserisci','Risultato'],
  fraction:'Separa l’intero dalla frazione con uno spazio. In un progetto in mm, <code>1/4</code> equivale a un quarto di millimetro. Per una fresa da un quarto di pollice digita <code>1/4"</code>. Un denominatore pari a zero o un’unità incompatibile genera un errore.',
  scale:'Il file STL non specifica l’unità. Nei progetti in pollici scegli l’unità di origine e verifica una quota nota nell’anteprima. Nei progetti metrici il valore predefinito è mm. Per scegliere, attiva <strong>Chiedi l’unità STL anche nei progetti metrici</strong> nel menu dell’ingranaggio.',
  import:'Un pezzo da 2 in deve misurare 50,8 mm. Se la scala è errata di un fattore 25,4, importa di nuovo con l’unità corretta. Cambiare l’unità del progetto conserva le dimensioni fisiche. STEP e IGES usano l’unità del file. Per OBJ indica quella di origine.',
  output:'In <strong>Post-processore → Unità del G-code</strong> scegli <strong>Unità del progetto</strong> per seguire le modifiche future oppure fissa <strong>Millimetri</strong> o <strong>Pollici</strong>. Controlla la riga <strong>Uscita</strong> e l’anteprima prima di esportare.',
  check:'Esempio Mach3 con coordinate XYZ assolute e avanzamento al minuto. Le due righe indicano la stessa destinazione e lo stesso avanzamento. Sono frammenti di confronto privi della preparazione della macchina.',
  headers:['Uscita','Modalità','Movimento equivalente'],
  warning:'Non sostituire solo G21 con G20. Esporta di nuovo per convertire posizioni, centri degli archi e avanzamenti. Il fattore 25,4 non si applica a giri al minuto, angoli e tempo inverso G93.',
  controllers:'Su DDCS 3.1, G20 cambia le coordinate e l’avanzamento lineare resta in mm/min. DDCS 4.1 ed Expert richiedono l’uscita in mm. In Estlcam imposta lunghezza e avanzamento sul controllo. Per i pollici conferma in e in/min nel pannello.',
  custom:'Se l’uscita è bloccata, verifica post-processore e modalità di lavorazione. In .ofpost abilita le unità supportate e usa <code>{unit}</code> a inizio programma. I profili precedenti rimangono metrici finché non li configuri. Per .cps serve uno script convalidato per l’uscita XYZ in pollici.',
  reference:'Gli esempi metrici usano mm e mm/min. Nei progetti in pollici i campi mostrano in e in/min.',
  variables:'La tabella usa un esempio metrico per quote e avanzamenti lineari. Per l’uscita in pollici leggi in e in/min.',
  mcp:'In MCP, measurementUnit rimane in mm per i parametri CAM. outputUnit indica l’unità effettiva del programma.'
 },
 fr:{
  pitch:'TPI indique le nombre de filets par pouce. À 20 TPI, le pas vaut 1,27 mm ou 0,05 in par tour. Changer d’unité conserve les 20 TPI.',
  profile:'Dans Général ou Formatage, vérifiez la paire de commandes et la précision. Comparez les deux sorties dans l’aperçu.',
  scripts:'Lors des essais logiciels des scripts .cps de la révision 44253, Mach3Mill et GRBL ont accepté les pouces. Estlcam et UCCNC ont exigé les millimètres. Ce résultat concerne ces scripts.',
  title:'Millimètres et pouces',
  summary:'Utilisez une fraise de 1/4″ dans un projet métrique et exportez le programme en pouces. La pièce conserve ses dimensions réelles.',
  headings:['Choisir l’unité du projet','Saisir des fractions et combiner des unités','Vérifier l’échelle à l’importation','Choisir l’unité du G-code','Vérifier le post-processeur'],
  project:'Dans l’arborescence à gauche, sous le nom du projet, choisissez <strong>Unité du projet</strong>. Toutes les configurations du projet partagent cette unité. Un autre projet ouvert dans un autre onglet peut en utiliser une différente.',
  defaults:'Dans le menu de la roue dentée, réglez <strong>Unité par défaut des nouveaux projets</strong>. La valeur initiale est mm. Le fichier .ofcam conserve l’unité du projet et le choix de sortie. Les anciens projets sans ces données s’ouvrent en mm.',
  input:'Saisissez un diamètre, une profondeur ou une avance, puis appuyez sur Tab ou cliquez hors du champ. Sans suffixe, l’unité du champ s’applique. Pour changer d’unité sur une seule valeur, ajoutez mm, in ou un guillemet droit pour les pouces. Le point et la virgule sont acceptés.',
  columns:['Projet','Saisie','Résultat'],
  fraction:'Séparez la partie entière de la fraction par une espace. Dans un projet métrique, <code>1/4</code> vaut un quart de millimètre. Pour une fraise d’un quart de pouce, saisissez <code>1/4"</code>. Un dénominateur nul ou une unité incompatible entraîne une erreur.',
  scale:'Le STL ne contient aucune unité. Dans un projet en pouces, choisissez l’unité source et vérifiez une cote connue dans l’aperçu. Les projets métriques supposent des mm. Pour choisir, activez <strong>Demander l’unité STL aussi pour les projets métriques</strong> dans le menu de la roue dentée.',
  import:'Une pièce de 2 in doit mesurer 50,8 mm. En cas d’écart d’un facteur 25,4, réimportez le fichier avec la bonne unité. Changer l’unité du projet conserve la taille réelle. STEP et IGES utilisent l’unité du fichier. Pour OBJ, indiquez l’unité source.',
  output:'Dans <strong>Post-processeur → Unité du G-code</strong>, choisissez <strong>Unité du projet</strong> pour suivre les modifications ou imposez <strong>Millimètres</strong> ou <strong>Pouces</strong>. Vérifiez la ligne <strong>Sortie</strong> et l’aperçu avant l’exportation.',
  check:'Exemple Mach3 avec coordonnées XYZ absolues et avance par minute. Les deux lignes décrivent la même destination et la même avance. Ces extraits de comparaison omettent la préparation de la machine.',
  headers:['Sortie','Mode','Déplacement équivalent'],
  warning:'Ne remplacez jamais uniquement G21 par G20. Relancez l’exportation pour convertir les positions, les centres des arcs et les avances. Le facteur 25,4 ne s’applique ni aux tr/min, ni aux angles, ni au temps inverse G93.',
  controllers:'Sur DDCS 3.1, G20 change les coordonnées et l’avance linéaire reste en mm/min. DDCS 4.1 et Expert exigent une sortie en mm. Dans Estlcam, réglez longueur et avance sur la commande. Pour les pouces, confirmez in et in/min dans le panneau.',
  custom:'Si la sortie est bloquée, vérifiez le post-processeur et le mode d’usinage. Dans .ofpost, activez les unités acceptées et placez <code>{unit}</code> en début de programme. Les anciens profils restent métriques tant que ce réglage est inchangé. Pour .cps, le script doit être validé pour la sortie XYZ en pouces.',
  reference:'Les exemples métriques utilisent mm et mm/min. En pouces, les champs affichent in et in/min.',
  variables:'Le tableau utilise un exemple métrique pour les cotes et les avances linéaires. En sortie impériale, lisez in et in/min.',
  mcp:'Dans MCP, measurementUnit reste en mm pour les paramètres CAM. outputUnit indique l’unité effective du programme.'
 },
 tr:{
  pitch:'TPI, inç başına diş sayısıdır. 20 TPI için adım tur başına 1,27 mm veya 0,05 in olur. Proje birimi değişse bile 20 TPI aynı kalır.',
  profile:'Genel veya Biçimlendirme sekmesinde komut çiftini ve hassasiyeti denetleyin. İki çıktıyı önizlemede karşılaştırın.',
  scripts:'44253 sürümündeki .cps betikleriyle yapılan yazılım testlerinde Mach3Mill ve GRBL inç kabul etti. Estlcam ve UCCNC milimetre gerektirdi. Bu sonuçlar denenen betikler için geçerlidir.',
  title:'Milimetre ve inç',
  summary:'Metrik bir projede 1/4″ freze kullanıp programı inç olarak dışa aktarabilirsiniz. Parçanın gerçek boyutları korunur.',
  headings:['Proje birimini seçme','Kesir ve farklı birim girme','İçe aktarırken ölçeği kontrol etme','G kodu birimini seçme','Post işlemciyi kontrol etme'],
  project:'Soldaki ağaçta proje adının altında <strong>Proje birimi</strong> seçeneğini bulun. Aynı projedeki tüm kurulumlar bu birimi kullanır. Başka bir sekmedeki proje farklı bir birim kullanabilir.',
  defaults:'Dişli simgesinden <strong>Yeni projeler için varsayılan birim</strong> ayarını yapın. Başlangıç değeri mm’dir. .ofcam dosyası proje birimini ve çıktı tercihini saklar. Bu bilgileri içermeyen eski projeler mm ile açılır.',
  input:'Çap, derinlik veya ilerleme değerini yazıp Tab tuşuna basın ya da alanın dışına tıklayın. Birim yazmazsanız alanın birimi geçerlidir. Tek bir değer için mm, in veya inç anlamında çift tırnak ekleyebilirsiniz. Ondalık ayırıcı olarak nokta veya virgül kullanın.',
  columns:['Proje','Giriş','Sonuç'],
  fraction:'Tam sayı ile kesir arasına boşluk bırakın. Metrik projede <code>1/4</code> çeyrek milimetredir. Çeyrek inçlik freze için <code>1/4"</code> yazın. Sıfır payda veya alanla uyumsuz birim hata verir.',
  scale:'STL dosyasında birim bulunmaz. İnç kullanılan projede kaynak birimi seçip önizlemede bilinen bir ölçüyü kontrol edin. Metrik projelerde mm varsayılır. Seçim için dişli menüsünde <strong>Metrik projelerde de STL birimini sor</strong> seçeneğini etkinleştirin.',
  import:'2 in uzunluğundaki parça 50,8 mm olmalıdır. Ölçek 25,4 kat farklıysa doğru kaynak birimiyle yeniden içe aktarın. Proje birimini değiştirmek gerçek boyutu korur. STEP ve IGES dosyadaki birimi kullanır. OBJ için kaynak birimi seçin.',
  output:'<strong>NC kodu oluştur → G kodu birimi</strong> altında değişiklikleri izlemek için <strong>Proje birimi</strong> seçeneğini kullanın. Çıktıyı <strong>Milimetre</strong> veya <strong>İnç</strong> olarak da sabitleyebilirsiniz. Dışa aktarmadan önce <strong>Çıkış</strong> satırını ve önizlemeyi kontrol edin.',
  check:'Mach3 örneğinde mutlak XYZ koordinatları ve dakika başına ilerleme kullanılır. İki satır da aynı hedefi ve ilerlemeyi gösterir. Karşılaştırma amaçlı bu kesitler makine hazırlığını içermez.',
  headers:['Çıkış','Mod','Eşdeğer hareket'],
  warning:'Dosyada yalnızca G21 kodunu G20 ile değiştirmeyin. Konumları, yay merkezlerini ve ilerlemeleri birlikte dönüştürmek için yeniden dışa aktarın. Devir, açılar ve G93 ters zaman değeri 25,4 ile ölçeklenmez.',
  controllers:'DDCS 3.1 için G20 koordinatları değiştirir, doğrusal ilerleme mm/min olarak kalır. DDCS 4.1 ve Expert mm çıktı gerektirir. Estlcam denetleyicisinde uzunluk ve ilerleme birimlerini ayarlayın. İnç için panelde in ve in/min ayarlarını onaylayın.',
  custom:'Çıktı engellenirse post işlemciyi ve işleme modunu denetleyin. .ofpost içinde desteklenen birimleri açın ve program başında <code>{unit}</code> kullanın. Eski profiller ayarlanana kadar metrik kalır. .cps için betik XYZ inç çıktısı için doğrulanmış olmalıdır.',
  reference:'Kılavuzdaki metrik örnekler mm ve mm/min kullanır. İnç kullanılan projelerde alanlar in ve in/min gösterir.',
  variables:'Tablodaki ölçüler ve doğrusal ilerlemeler metrik örneğe aittir. İnç çıktısında in ve in/min geçerlidir.',
  mcp:'MCP içinde CAM parametreleri için measurementUnit mm kalır. outputUnit programın gerçek çıktı birimini gösterir.'
 },
 pl:{
  pitch:'TPI to liczba zwojów na cal. Dla 20 TPI skok wynosi 1,27 mm lub 0,05 in na obrót. Po zmianie jednostek projektu 20 TPI pozostaje bez zmian.',
  profile:'Na karcie Ogólne lub Formatowanie sprawdź parę poleceń i dokładność. Porównaj oba wyniki w podglądzie.',
  scripts:'W testach programowych ze skryptami .cps w wersji 44253 Mach3Mill i GRBL przyjęły cale. Estlcam i UCCNC wymagały milimetrów. Wyniki te dotyczą sprawdzonych skryptów.',
  title:'Milimetry i cale',
  summary:'W projekcie metrycznym można użyć frezu 1/4″ i wyeksportować program w calach. Rzeczywiste wymiary części pozostają bez zmian.',
  headings:['Wybór jednostek projektu','Wpisywanie ułamków i innych jednostek','Kontrola skali przy imporcie','Wybór jednostek G-code','Kontrola postprocesora'],
  project:'W drzewie po lewej, pod nazwą projektu, znajdź opcję <strong>Jednostki projektu</strong>. Wszystkie konfiguracje w tym samym projekcie używają tych jednostek. Projekt na innej karcie może używać innych jednostek.',
  defaults:'W menu z ikoną koła zębatego ustaw <strong>Domyślne jednostki nowych projektów</strong>. Wartością początkową są mm. Plik .ofcam przechowuje jednostki projektu i wybór jednostek wyjściowych. Starsze projekty bez tych danych otwierają się w mm.',
  input:'Wpisz średnicę, głębokość lub posuw i naciśnij Tab albo kliknij poza polem. Jeśli nie podasz jednostki, obowiązuje jednostka pola. Dla pojedynczej wartości możesz dopisać mm, in lub cudzysłów oznaczający cale. Separatorem dziesiętnym może być kropka lub przecinek.',
  columns:['Projekt','Wpis','Wynik'],
  fraction:'Liczbę całkowitą oddziel od ułamka spacją. W projekcie metrycznym <code>1/4</code> oznacza ćwierć milimetra. Dla frezu ćwierćcalowego wpisz <code>1/4"</code>. Zerowy mianownik lub jednostka niezgodna z polem powoduje błąd.',
  scale:'Plik STL nie zawiera jednostek. W projekcie calowym wybierz jednostki źródłowe i sprawdź w podglądzie znany wymiar. W projektach metrycznych przyjmowane są mm. Aby móc wybierać, włącz w menu z kołem zębatym opcję <strong>Pytaj o jednostki STL także w projektach metrycznych</strong>.',
  import:'Część o długości 2 in powinna mieć 50,8 mm. Jeśli skala różni się 25,4 raza, zaimportuj model ponownie z właściwymi jednostkami źródłowymi. Zmiana jednostek projektu zachowuje rzeczywisty rozmiar. STEP i IGES używają jednostek zapisanych w pliku. Dla OBJ wybierz jednostki źródłowe.',
  output:'W <strong>Postprocesor → Jednostki G-code</strong> wybierz <strong>Jednostki projektu</strong>, aby wyjście podążało za zmianami. Wyjście można też ustawić na stałe na <strong>Milimetry</strong> lub <strong>Cale</strong>. Przed eksportem sprawdź wiersz <strong>Wyjście</strong> i podgląd.',
  check:'Przykład dla Mach3 używa bezwzględnych współrzędnych XYZ i posuwu na minutę. Oba wiersze opisują ten sam punkt docelowy i ten sam posuw. Fragmenty służą do porównania i nie zawierają przygotowania maszyny.',
  headers:['Wyjście','Tryb','Równoważny ruch'],
  warning:'Nie zamieniaj w pliku samego kodu G21 na G20. Wyeksportuj program ponownie, aby razem przeliczyć pozycje, środki łuków i posuwy. Obroty, kąty i wartość czasu odwrotnego G93 nie są skalowane przez 25,4.',
  controllers:'W DDCS 3.1 kod G20 zmienia współrzędne, a posuw liniowy pozostaje w mm/min. DDCS 4.1 i Expert wymagają wyjścia w mm. W sterowniku Estlcam ustaw jednostki długości i posuwu. Dla cali potwierdź w panelu ustawienia in i in/min.',
  custom:'Jeśli wyjście jest zablokowane, sprawdź postprocesor i tryb obróbki. W .ofpost włącz obsługiwane jednostki i użyj <code>{unit}</code> na początku programu. Starsze profile pozostają metryczne, dopóki nie zostaną skonfigurowane. W przypadku .cps skrypt musi być zweryfikowany dla wyjścia XYZ w calach.',
  reference:'Przykłady metryczne w podręczniku używają mm i mm/min. W projektach calowych pola pokazują in i in/min.',
  variables:'Wymiary i posuwy liniowe w tabeli pochodzą z przykładu metrycznego. Dla wyjścia w calach obowiązują in i in/min.',
  mcp:'W MCP measurementUnit dla parametrów CAM pozostaje w mm. outputUnit pokazuje rzeczywiste jednostki wyjściowe programu.'
 },
 ru:{
  pitch:'TPI означает число витков на дюйм. Для 20 TPI шаг равен 1,27 мм или 0,05 in за оборот. Смена единиц не меняет 20 TPI.',
  profile:'В общих настройках или на вкладке форматирования проверьте пару команд и точность. Сравните оба варианта в окне просмотра.',
  scripts:'При проверке скриптов .cps версии 44253 Mach3Mill и GRBL поддерживали дюймы. Estlcam и UCCNC требовали миллиметры. Это результат проверки указанных скриптов.',
  title:'Миллиметры и дюймы',
  headings:['Единицы проекта','Дроби и ввод в других единицах','Масштаб при импорте','Единицы G-кода','Проверка постпроцессора'],
  project:'В дереве слева под названием проекта выберите <strong>Единицы проекта</strong>. Все установки проекта используют одну единицу. В другой вкладке можно выбрать другую единицу для другого проекта.',
  defaults:'В меню с шестерёнкой выберите <strong>Единицы новых проектов</strong>. По умолчанию используются мм. Файл .ofcam сохраняет и единицы проекта, и настройку вывода. Старые проекты без этих данных открываются в мм.',
  input:'Введите диаметр, глубину или подачу и нажмите Tab или щёлкните вне поля. Без суффикса используется единица поля. Чтобы задать другую единицу для одного значения, добавьте mm, in или двойную кавычку для дюймов. Допустимы десятичная точка и запятая.',
  columns:['Проект','Ввод','Результат'],
  fraction:'Отделяйте целую часть пробелом. В метрическом проекте <code>1/4</code> означает четверть миллиметра. Для фрезы в четверть дюйма введите <code>1/4"</code>. Нулевой знаменатель и несовместимые единицы вызывают ошибку.',
  scale:'В STL нет единиц. В дюймовом проекте укажите исходную единицу и проверьте известный размер в окне просмотра. В метрическом проекте предполагаются мм. Для выбора включите <strong>Спрашивать единицы STL и в метрических проектах</strong> в меню с шестерёнкой.',
  import:'Длина 2 in равна 50,8 мм. При ошибке масштаба в 25,4 раза повторите импорт с верной единицей. Смена единицы проекта сохраняет физический размер. STEP и IGES используют единицу файла. Для OBJ укажите её вручную.',
  output:'В разделе <strong>Постпроцессор → Единицы G-кода</strong> выберите <strong>Единицы проекта</strong> для автоматической смены или зафиксируйте <strong>Миллиметры</strong> или <strong>Дюймы</strong>. Перед экспортом проверьте строку <strong>Вывод</strong> и предварительный просмотр.',
  check:'Пример Mach3 с абсолютными координатами XYZ и подачей в минуту. Обе строки задают одну и ту же точку и подачу. Это фрагменты для сравнения без подготовки станка.',
  headers:['Вывод','Режим','То же перемещение'],
  warning:'Нельзя заменять только G21 на G20. Повторите экспорт для пересчёта координат, центров дуг и подач. Обороты, углы и обратное время G93 не масштабируются в 25,4 раза.',
  controllers:'В DDCS 3.1 код G20 меняет координаты, а линейная подача остаётся в мм/мин. Для DDCS 4.1 и Expert нужен вывод в мм. В Estlcam настройте единицы длины и подачи на контроллере. Для дюймов подтвердите in и in/min на панели.',
  custom:'Если вывод заблокирован, проверьте постпроцессор и режим обработки. В .ofpost включите нужные единицы и используйте <code>{unit}</code> в начале программы. Старые профили до настройки используют мм. Для .cps требуется проверка вывода в дюймах в режиме XYZ.'
 }
};
const sections=['projeto','fracoes','importacao','saida','pos'];
const entries=[
 ['mm','1/4','0.25 mm'],
 ['mm','1/4"','6.35 mm'],
 ['mm','1 1/2 in','38.1 mm'],
 ['in','2 1/2','2.5 in'],
 ['in','6.35 mm','0.25 in'],
 ['in','1270 mm/min','50 in/min'],
 ['mm','0.001 in','0.0254 mm']
];
const equivalent=[
 ['mm','G21 G90 G94','G1 X25.4 Y12.7 F1270'],
 ['in','G20 G90 G94','G1 X1 Y0.5 F50']
];
function table(headers,rows){
 return '<table><thead><tr>'+headers.map(h=>'<th scope="col">'+h+'</th>').join('')+'</tr></thead><tbody>'+
  rows.map(([unit,input,result])=>'<tr><th scope="row">'+unit+'</th><td><code>'+input+'</code></td><td><code>'+result+'</code></td></tr>').join('')+
  '</tbody></table>';
}
function guide(lang){
 const d=copy[lang];
 const decimal=text=>lang==='en'?text:text.replace('.',',');
 const inputs=entries.map(([unit,value,result])=>[unit,value==='6.35 mm'?decimal(value):value,decimal(result)]);
 const content=[
  '<p>'+d.project+'</p><p>'+d.defaults+'</p>',
  '<p>'+d.input+'</p>'+table(d.columns,inputs)+'<p class="note">'+d.fraction+'</p><p>'+d.pitch+'</p>',
  '<p>'+d.scale+'</p><p>'+d.import+'</p>',
  '<p>'+d.output+'</p><p>'+d.check+'</p>'+table(d.headers,equivalent)+'<p class="note">'+d.warning+'</p>',
  '<p>'+d.controllers+'</p><p>'+d.custom+' '+d.profile+'</p>'+
   '<p><a href="#pos-editor-abas">.ofpost</a> · FANUC G21 / G20 · SINUMERIK G710 / G700</p>'+
   '<p>'+d.scripts+' <a href="#pos-editor-cps-xyz">.cps · XYZ →</a></p>'
 ];
 return sections.map((key,i)=>(lang==='ru'?'<p><strong>'+d.headings[i]+'</strong></p>':'<h2 id="unidades-'+key+'">'+d.headings[i]+'</h2>')+content[i]).join('\n');
}
export function unitChapter(lang){
 const d=copy[lang];
 // The Russian UI currently opens the English edition. Keep the same deep links
 // across complete editions and provide the translated instructions there.
 const supplement=lang==='en'?'<details lang="ru"><summary>Русский · '+copy.ru.title+'</summary>'+guide('ru')+'</details>':'';
 return {id:'unidades',title:d.title,summary:d.summary,html:supplement+guide(lang)};
}
export function unitNote(lang,chapter){
 const d=copy[lang];
 const targets={
  inicio:0,interface:0,projetos:0,modelo:2,'preparacao-imagens':2,'bloco-origem':1,alturas:1,
  ferramentas:1,presets:1,maquinas:1,'referencia-campos':1,glossario:1,
  gcode:3,'pos-processadores':4,'pos-codigos':4,'mcp-desktop':3,'solucao-problemas':2
 };
 const i=targets[chapter];
 if(i===undefined)return '';
 const intro=chapter==='mcp-desktop'?d.mcp:i===1?d.reference:'';
 return '<p class="note">'+(intro?intro+' ':'')+'<a href="#unidades-'+sections[i]+'">'+d.title+' · '+d.headings[i]+' →</a></p>';
}
export function unitVariableNote(lang){return copy[lang].variables;}
