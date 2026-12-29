// @ts-check
const guides={
 pt:[
  'Mostrar máquina',
  'Na simulação XYZ, marque Mostrar máquina para enquadrar a mesa e acompanhar o movimento do pórtico, do '+
  'carro e do cabeçote. Desmarque para recuperar a vista anterior. A opção começa desligada e não fica salva '+
  'no projeto.',
  'Informe o comprimento livre de cada ferramenta e o comprimento e diâmetro do porta-ferramenta na máquina. Ao trocar de '+
  'ferramenta, o cabeçote muda de altura sem animar a troca física.',
  "Em 3+1 e no rotativo contínuo, confira o eixo A ou B no cadastro. Para usar a sua máquina, informe o centro do "+
  "bloco rotativo em XYZ a partir do centro da face da mesa. Sem essa referência, a vista é ilustrativa. "+
  "Verifique o sentido de giro e as medidas do mandril e das castanhas.",
  'Em Ferramentas → Máquinas, selecione um cadastro salvo. Abra Modelo 3D e importe uma montagem GLB 2.0 '+
  'estática com componentes separados, sem compressão ou arquivos externos. Exporte sem a fresa e o '+
  'porta-ferramenta. Confira as dimensões em mm. Limites de 64 MiB, 2.048 componentes e 800 mil triângulos. '+
  'Para reduzir o arquivo, experimente um desvio de corda de 0,3 a 0,5 mm.',
  'Escolha componentes na vista ou na lista e atribua cada um ao grupo Y, ao carro X ou ao cabeçote Z. O '+
  'restante fica fixo. Marque a face superior plana da mesa e a face inferior plana do cabeçote. Os centros '+
  'dessas faces posicionam o bloco e o encaixe do porta-ferramenta. Teste os eixos na tela, salve e aplique a '+
  'máquina ao projeto.',
  'Selecione o que se move em Y. Com a mesa móvel, deixe o pórtico fixo e atribua à mesa todas as peças que a '+
  'acompanham. O bloco e os fixadores seguem a mesa no sentido oposto ao Y programado. Clique no nome de um '+
  'conjunto para selecionar os seus componentes ou na seta para abri-lo. Ao mudar o tipo de movimento, atribua Y '+
  'novamente e confira a face da mesa.',
  'Você pode editar os movimentos, substituir o GLB ou removê-lo. O desenho e as marcações ficam neste '+
  'navegador ou aplicativo, fora do projeto e do backup. Excluir a máquina exclui o desenho. Na ausência dele, '+
  'a simulação usa a máquina genérica.',
  "Com uma CNC em GLB aplicada ao projeto, abra Configuração → Bloco → Posicionamento na mesa. Arraste o "+
  "bloco na vista superior, puxe uma seta X ou Y ou informe as distâncias às bordas. Centralize os dois "+
  "eixos ou só um. As medidas usam o retângulo que envolve a face escolhida, sem verificar ranhuras ou apoio "+
  "real.",
  "Na posição do bloco, informe a espessura da placa de sacrifício e a altura de apoio acima dela. Use zero para "+
  "o que já estiver incluído na face de referência. Cada configuração guarda a posição no .ofcam. Para levar a "+
  "máquina a outro computador, exporte o .ofmachine e importe-o na biblioteca de destino. O pacote inclui "+
  "cadastro, geometria e marcações. O projeto viaja separado.",
  "Também é possível importar uma montagem STEP ou vários STL com origem comum. Confira a unidade dos STL. No "+
  "desktop, confira o documento ativo do SolidCraft e importe a montagem visível ou os corpos escolhidos. É uma "+
  "cópia independente. Em uma mesa XY, atribua o suporte inferior a X e a mesa superior a Y. O bloco acompanha os "+
  "dois movimentos.",
  "Em Fixadores, adicione uma morsa, paralelas ou um grampo. Confira a abertura e a altura de apoio. Ao importar "+
  "dispositivos, use a origem no centro inferior do bloco. Cada componente é protegido por uma caixa que também "+
  "ocupa seus vazios. Por padrão os fixadores seguem o bloco. Se prender um à mesa, reposicionar o bloco muda a "+
  "distância até esse fixador e exige recalcular o percurso.",
  "No modelo 3D, cadastre os limites absolutos e a leitura de máquina que corresponderia ao assento do "+
  "porta-ferramenta no centro da face da mesa. Use dados medidos em mm, sem mover a máquina. Na simulação, clique "+
  "em Verificar curso e estrutura e localize o primeiro alerta. A análise percorre o caminho CAM com volumes "+
  "conservadores, incluindo a rotação completa. Pode alertar em vãos livres. Contatos iniciais da estrutura e "+
  "dados ausentes ficam pendentes. Confira separadamente a fixação, o programa NC e a máquina real.",
  "Exporte os fixadores em JSON para reutilizar o conjunto em outro bloco de mesmas dimensões. A "+
  "importação acrescenta cópias independentes. Confira a montagem na mesa."
 ],
 en:[
  'Show machine',
  'In XYZ simulation, select Show machine to frame the table and follow the gantry, carriage and spindle head. '+
  'Clear it to restore the previous view. It starts off and is not saved in the '+
  'project.',
  'Enter the stickout for each tool and the holder length and diameter in the machine profile. At a tool change, the head '+
  'moves to the new height without animating the physical exchange.',
  "For indexed and continuous rotary jobs, check axis A or B. Enter the XYZ location of the rotary stock centre "+
  "relative to the centre of the table face. Without this reference the view is illustrative. Check the direction "+
  "of rotation and the chuck and jaw dimensions.",
  'In Tools → Machines, select a saved machine. Open 3D model and import a static GLB 2.0 assembly with '+
  'separate components, no compression or external files. Omit the cutter and holder. Check dimensions in mm. '+
  'Limits are 64 MiB, 2,048 components and 800,000 triangles. To reduce file size, try a chord deviation of '+
  '0.3–0.5 mm.',
  'Choose components in the view or list. Assign them to the Y group, X carriage or Z head. Other parts remain '+
  'fixed. Select the flat top face of the table and the flat bottom face of the head. Their centers locate the '+
  'stock and the holder seat. Test each axis on screen, save and apply the machine to the '+
  'project.',
  'Choose what moves in Y. For a moving table, keep the gantry fixed and assign all parts that travel with the '+
  'table to Y. The stock and fixtures move with the table opposite to programmed Y. Click an assembly name to '+
  'select its parts or expand it with the arrow. After changing the motion type, reassign Y and check the table '+
  'face.',
  'Edit motion assignments, replace the GLB or remove it here. The drawing and assignments stay in this browser '+
  'or app, outside projects and backups. Deleting the machine removes its drawing. If unavailable, the '+
  'simulation uses the generic machine.',
  "After applying a machine with a GLB model, open Setup → Stock → Stock placement on table. Drag the stock "+
  "in the top view, use an X or Y arrow or enter edge distances. Center one or both axes. Dimensions use the "+
  "rectangle enclosing the selected face. Slots and physical support are not checked.",
  "Set the spoilboard thickness and support height above it. Use zero for geometry already included in the "+
  "reference face. Each setup stores its placement in .ofcam. To move the machine to another computer, export an "+
  ".ofmachine file and import it in the destination library. It includes the profile, geometry and assignments. "+
  "Transfer the project separately.",
  "You can also load a STEP assembly or multiple STL files with a common origin. Check the STL units. On desktop, "+
  "verify the active SolidCraft document and import a snapshot of the visible assembly or selected bodies. For an "+
  "XY table assign the lower slide to X and the upper table to Y. The stock follows both.",
  "In Fixtures, add a vise, parallels or a clamp. Check the opening and support height. Imported fixtures use the "+
  "bottom centre of the stock as origin. Each component becomes a protective box that fills its voids. Fixtures "+
  "follow the stock by default. If a fixture is pinned to the table, moving the stock changes the clearance and "+
  "requires recalculation.",
  "In the 3D model, enter absolute limits and the machine readings corresponding to the holder seat at the centre "+
  "of the table face. Use measured data in mm without moving the machine. In simulation run the travel and "+
  "structure check and locate the first alert. It checks the CAM path with conservative volumes, including full "+
  "rotation. Air gaps may trigger warnings. Initial structural overlaps and missing data remain unresolved. "+
  "Verify workholding, NC output and the physical machine separately.",
  "Export fixtures as JSON to reuse a set on another stock of the same size. Import adds independent "+
  "copies. Check the table mounting."
 ],
 es:[
  'Mostrar máquina',
  'En la simulación XYZ, active Mostrar máquina para encuadrar la mesa y ver el movimiento del pórtico, el '+
  'carro y el cabezal. Desactívela para recuperar la vista anterior. La opción comienza desactivada y no se '+
  'guarda en el proyecto.',
  'Introduzca la longitud libre de cada herramienta y la longitud y el diámetro del portaherramientas en el perfil de la '+
  'máquina. El cabezal cambia de altura sin animar el cambio físico de herramienta.',
  "Para mecanizado indexado o rotativo continuo, compruebe el eje A o B. Indique el centro del bloque rotativo en "+
  "XYZ respecto al centro de la cara de la mesa. Sin esta referencia, la vista es ilustrativa. Compruebe el "+
  "sentido de giro y las medidas del plato y las garras.",
  'En Herramientas → Máquinas, seleccione una máquina guardada. Abra Modelo 3D e importe un conjunto GLB 2.0 '+
  'estático con componentes separados, sin compresión ni archivos externos. Omita la fresa y el '+
  'portaherramientas. Compruebe las dimensiones en mm. Límites de 64 MiB, 2048 componentes y 800 000 '+
  'triángulos. Pruebe una desviación de cuerda de 0,3 a 0,5 mm.',
  'Seleccione componentes en la vista o lista y asígnelos al grupo Y, al carro X o al cabezal Z. El resto '+
  'queda fijo. Marque la cara superior plana de la mesa y la inferior plana del cabezal. Sus centros sitúan el '+
  'bloque y el asiento del portaherramientas. Pruebe los ejes en pantalla, guarde y aplique la máquina al '+
  'proyecto.',
  'Elija qué se mueve en Y. Con mesa móvil, deje fijo el pórtico y asigne a la mesa las piezas que la siguen. El '+
  'bloque y las sujeciones se mueven con ella en sentido opuesto al Y programado. Pulse el nombre de un conjunto '+
  'para seleccionar sus piezas o la flecha para desplegarlo. Al cambiar el tipo de movimiento, reasigne Y y '+
  'revise la cara de la mesa.',
  'Puede editar los movimientos, sustituir el GLB o eliminarlo. El dibujo y las asignaciones permanecen en el '+
  'navegador o aplicación, fuera del proyecto y de la copia de seguridad. Al borrar la máquina se elimina el '+
  'dibujo. Si falta, se muestra la máquina genérica.',
  "Tras aplicar una máquina con modelo GLB, abra Configuración → Bloque → Posición en la mesa. Arrastre el "+
  "bloque en la vista superior o las flechas X e Y, introduzca distancias a los bordes o centre uno o ambos "+
  "ejes. Las medidas usan el rectángulo de la cara seleccionada. No se comprueban ranuras ni el apoyo real.",
  "Indique el espesor del tablero de sacrificio y la altura de apoyo sobre él. Use cero para lo ya incluido en la "+
  "cara de referencia. Cada configuración guarda la posición en .ofcam. Para trasladar la máquina, exporte un "+
  "archivo .ofmachine e impórtelo en la otra biblioteca. Incluye el perfil, la geometría y las asignaciones. "+
  "Transfiera el proyecto por separado.",
  "También puede cargar un conjunto STEP o varios STL con origen común. Compruebe las unidades de los STL. En "+
  "escritorio, confirme el documento activo de SolidCraft e importe una copia del conjunto visible o de los "+
  "cuerpos elegidos. En una mesa XY, asigne el carro inferior a X y la mesa superior a Y. El bloque sigue ambos "+
  "movimientos.",
  "En Fijaciones, añada una mordaza, paralelas o una brida. Revise la apertura y la altura de apoyo. Al importar "+
  "use como origen el centro inferior del bloque. Cada componente se protege con una caja que ocupa también sus "+
  "huecos. Las fijaciones siguen al bloque por defecto. Si fija una a la mesa, al mover el bloque cambia la "+
  "distancia y hay que recalcular.",
  "En el modelo 3D indique los límites absolutos y las lecturas de máquina correspondientes al asiento del "+
  "portaherramientas en el centro de la cara de la mesa. Use datos medidos en mm sin mover la máquina. En "+
  "simulación compruebe el recorrido y la estructura y localice la primera alerta. El análisis de la trayectoria "+
  "CAM usa volúmenes conservadores y el giro completo. Puede avisar en huecos libres. Los solapes iniciales de la "+
  "estructura y los datos ausentes quedan pendientes. Verifique por separado la fijación, el programa NC y la "+
  "máquina real.",
  "Exporte las fijaciones en JSON para reutilizarlas con otro bloque del mismo tamaño. Se añaden copias "+
  "independientes. Compruebe el montaje."
 ],
 de:[
  'Maschine anzeigen',
  'Aktivieren Sie in der XYZ-Simulation die Option Maschine anzeigen, um Tisch, Portal, Schlitten und '+
  'Spindelkopf zu sehen. Beim Ausschalten kehrt die vorherige Ansicht zurück. Die Option ist anfangs aus und '+
  'wird nicht im Projekt gespeichert.',
  'Geben Sie die Auskraglänge jedes Werkzeugs sowie Halterlänge und -durchmesser im Maschinenprofil an. Beim Werkzeugwechsel '+
  'wird nur die Höhe des Kopfes angepasst.',
  "Prüfen Sie bei indexierter oder kontinuierlicher Drehbearbeitung die A- oder B-Achse. Geben Sie den "+
  "Mittelpunkt des rotierenden Rohteils in XYZ relativ zur Mitte der Tischfläche an. Ohne diesen Bezug ist die "+
  "Ansicht schematisch. Prüfen Sie Drehrichtung, Futter- und Backenmaße.",
  'Unter Werkzeuge → Maschinen eine gespeicherte Maschine wählen. Unter 3D-Modell eine statische '+
  'GLB-2.0-Baugruppe mit getrennten Bauteilen ohne Komprimierung oder externe Dateien importieren. Fräser und '+
  'Halter weglassen. Maße in mm prüfen. Höchstens 64 MiB, 2.048 Bauteile und 800.000 Dreiecke. Empfohlene '+
  'Sehnenabweichung 0,3 bis 0,5 mm.',
  'Bauteile im Modell oder in der Liste auswählen und dem Y-Baugruppe, X-Schlitten oder Z-Kopf zuordnen. Der Rest '+
  'bleibt fest. Obere ebene Tischfläche und untere ebene Kopffläche anklicken. Ihre Mittelpunkte bestimmen die '+
  'Lage von Rohteil und Halteraufnahme. Achsen am Bildschirm testen, speichern und Maschine für das Projekt '+
  'übernehmen.',
  'Wählen Sie, was sich in Y bewegt. Bei beweglichem Tisch bleibt das Portal fest. Alle mitfahrenden Teile dem '+
  'Tisch zuweisen. Rohteil und Spannmittel bewegen sich mit dem Tisch entgegen der programmierten Y-Richtung. '+
  'Den Baugruppennamen zum Auswählen oder den Pfeil zum Aufklappen anklicken. Nach einem Wechsel Y neu zuweisen '+
  'und die Tischfläche prüfen.',
  'Bewegungen lassen sich ändern und die GLB-Datei ersetzen oder entfernen. Das Modell mit Zuordnungen bleibt '+
  'nur im Browser oder in der App, außerhalb von Projekt und Sicherung. Beim Löschen der Maschine wird das '+
  'Modell entfernt. Fehlt es, erscheint die Standardmaschine.',
  "Nach dem Anwenden einer Maschine mit GLB-Modell unter Einrichtung → Rohteil → Position auf dem Tisch das "+
  "Rohteil oder die X- und Y-Pfeile in der Draufsicht ziehen. Alternativ Randabstände eingeben oder eine "+
  "bzw. beide Achsen zentrieren. Die Maße beziehen sich auf das umschließende Rechteck der Fläche. Nuten und "+
  "Auflage werden nicht geprüft.",
  "Geben Sie die Dicke der Opferplatte und die Auflagehöhe darüber an. Für bereits in der Bezugsfläche "+
  "berücksichtigte Teile gilt null. Jede Aufspannung speichert ihre Position in .ofcam. Zum Übertragen "+
  "exportieren Sie die Maschine als .ofmachine und importieren sie in die Zielbibliothek. Das Paket enthält "+
  "Profil, Geometrie und Zuordnungen. Übertragen Sie das Projekt separat.",
  "Sie können auch eine STEP-Baugruppe oder mehrere STL-Dateien mit gemeinsamem Ursprung laden. Prüfen Sie die "+
  "STL-Einheit. Am Desktop prüfen Sie das aktive SolidCraft-Dokument und übernehmen eine Kopie der sichtbaren "+
  "Baugruppe oder der gewählten Körper. Bei einem XY-Tisch ordnen Sie den unteren Schlitten X und den oberen "+
  "Tisch Y zu. Das Rohteil folgt beiden.",
  "Fügen Sie unter Spannmittel einen Schraubstock, Parallelunterlagen oder eine Spannpratze hinzu. Prüfen Sie "+
  "Öffnung und Auflagehöhe. Beim Import liegt der Ursprung mittig unter dem Rohteil. Ein Schutzquader um jede "+
  "Komponente füllt auch Hohlräume. Spannmittel folgen normalerweise dem Rohteil. Bei tischfesten Spannmitteln "+
  "ändert das Verschieben den Abstand und erfordert eine Neuberechnung.",
  "Geben Sie die absoluten Grenzen und die Maschinenkoordinaten für den Haltersitz in der Tischflächenmitte an. "+
  "Verwenden Sie Messwerte in mm, ohne die Maschine zu bewegen. Prüfen Sie in der Simulation Verfahrweg und "+
  "Struktur und springen Sie zur ersten Warnung. Konservative Hüllkörper über den CAM-Pfad einschließlich voller "+
  "Drehung können auch freie Bereiche melden. Anfängliche Überschneidungen der Struktur und fehlende Daten "+
  "bleiben ungeprüft. Prüfen Sie Aufspannung, NC-Programm und reale Maschine separat.",
  "Exportieren Sie Spannmittel als JSON für ein anderes gleich großes Rohteil. Der Import ergänzt "+
  "unabhängige Kopien. Prüfen Sie die Aufspannung."
 ],
 fr:[
  'Afficher la machine',
  'En simulation XYZ, cochez Afficher la machine pour cadrer la table et suivre le portique, le chariot et la '+
  'tête de broche. Décochez pour retrouver la vue précédente. Cette option est désactivée au départ et ne se '+
  'sauvegarde pas dans le projet.',
  'Renseignez la longueur de sortie de chaque outil ainsi que la longueur et le diamètre du porte-outil dans le profil de la '+
  'machine. La hauteur de tête change sans animation du changement physique '+
  'd’outil.',
  "En usinage indexé ou rotatif continu, vérifiez l’axe A ou B. Indiquez le centre du brut rotatif en XYZ par "+
  "rapport au centre de la face de la table. Sans cette référence, la vue est indicative. Vérifiez le sens de "+
  "rotation et les dimensions du mandrin et des mors.",
  'Dans Outils → Machines, sélectionnez une machine enregistrée. Ouvrez Modèle 3D et importez un assemblage GLB '+
  '2.0 statique avec composants séparés, sans compression ni fichier externe. Excluez la fraise et le '+
  'porte-outil. Vérifiez les dimensions en mm. Limites de 64 Mio, 2 048 composants et 800 000 triangles. '+
  'Essayez un écart de corde de 0,3 à 0,5 mm.',
  'Choisissez les composants dans la vue ou la liste. Affectez-les au groupe Y, au chariot X ou à la tête Z. '+
  'Le reste demeure fixe. Sélectionnez les faces planes du dessus de la table et du dessous de la tête. Leurs '+
  'centres situent le brut et le logement du porte-outil. Testez chaque axe à l’écran, enregistrez et appliquez '+
  'la machine au projet.',
  'Choisissez le groupe mobile en Y. Pour une table mobile, laissez le portique fixe et affectez à la table '+
  'toutes les pièces qui la suivent. Le brut et les brides se déplacent avec la table en sens inverse du Y '+
  'programmé. Cliquez sur le nom d’un ensemble pour sélectionner ses pièces ou sur la flèche pour le déplier. '+
  'Après un changement, réaffectez Y et vérifiez la face de la table.',
  'Vous pouvez modifier les mouvements, remplacer le GLB ou le retirer. Le modèle et les affectations restent '+
  'dans le navigateur ou l’application, hors projet et sauvegarde. Supprimer la machine supprime son modèle. En '+
  'son absence, la simulation affiche la machine générique.',
  "Après avoir appliqué une machine avec un modèle GLB, ouvrez Configuration → Brut → Position sur la table. "+
  "Déplacez le brut en vue de dessus ou tirez les flèches X et Y. Vous pouvez aussi saisir les distances aux "+
  "bords ou centrer un ou deux axes. Les cotes utilisent le rectangle englobant la face choisie. Les "+
  "rainures et les appuis ne sont pas contrôlés.",
  "Réglez l’épaisseur du martyr et la hauteur d’appui au-dessus. Utilisez zéro si cet élément est déjà inclus "+
  "dans la face de référence. Chaque montage conserve sa position dans le fichier .ofcam. Pour transférer la "+
  "machine, exportez un fichier .ofmachine et importez-le dans la bibliothèque cible. Le profil, la géométrie et "+
  "les affectations sont inclus. Transférez le projet séparément.",
  "Vous pouvez aussi charger un assemblage STEP ou plusieurs STL de même origine. Vérifiez leur unité. Sur le "+
  "bureau, vérifiez le document SolidCraft actif et importez une copie de l’assemblage visible ou des corps "+
  "choisis. Pour une table XY, affectez le chariot inférieur à X et la table supérieure à Y. Le brut suit les "+
  "deux.",
  "Ajoutez un étau, des cales parallèles ou une bride dans les fixations. Vérifiez ouverture et hauteur d’appui. "+
  "Pour importer un dispositif, placez son origine au centre de la face inférieure du brut. Une boîte protège "+
  "chaque composant, vides compris. Les fixations suivent le brut par défaut. En cas de fixation à la table, "+
  "déplacer le brut modifie les dégagements et impose un nouveau calcul.",
  "Indiquez les limites absolues et les coordonnées machine du siège du porte-outil au centre de la face de la "+
  "table. Utilisez des mesures en mm sans déplacer la machine. En simulation, vérifiez la course et la structure "+
  "et localisez la première alerte. Les volumes englobants le long du parcours FAO incluent la rotation complète "+
  "et peuvent signaler des vides. Les chevauchements initiaux de la structure et les données manquantes restent à "+
  "vérifier. Contrôlez séparément le bridage, le programme CN et la machine réelle.",
  "Exportez les fixations en JSON pour un autre brut de mêmes dimensions. L’import ajoute des copies "+
  "indépendantes. Vérifiez le montage."
 ],
 it:[
  'Mostra macchina',
  'Nella simulazione XYZ attiva Mostra macchina per inquadrare la tavola e seguire portale, carrello e testa '+
  'del mandrino. Disattiva per ripristinare la vista precedente. L’opzione è inizialmente disattivata e non si '+
  'salva nel progetto.',
  'Inserisci la sporgenza di ogni utensile e la lunghezza e il diametro del portautensile nel profilo macchina. La testa '+
  'cambia quota senza animare il cambio utensile fisico.',
  "Per la lavorazione indicizzata o rotativa continua controlla l’asse A o B. Indica il centro del grezzo rotante "+
  "in XYZ rispetto al centro della faccia della tavola. In assenza di questo riferimento la vista è indicativa. "+
  "Verifica il verso e le dimensioni di mandrino e griffe.",
  'In Utensili → Macchine selezionare una macchina salvata. Aprire Modello 3D e importare un assieme GLB 2.0 '+
  'statico con componenti separati, senza compressione o file esterni. Escludere fresa e portautensile. '+
  'Verificare le dimensioni in mm. Limiti di 64 MiB, 2.048 componenti e 800.000 triangoli. Scostamento cordale '+
  'suggerito da 0,3 a 0,5 mm.',
  'Scegliere i componenti nella vista o nell’elenco e assegnarli al gruppo Y, al carro X o alla testa Z. Il '+
  'resto rimane fisso. Selezionare la faccia piana superiore della tavola e quella inferiore della testa. I '+
  'centri indicano la posizione del grezzo e della sede del portautensile. Provare gli assi a schermo, salvare '+
  'e applicare la macchina al progetto.',
  'Scegliere quale gruppo si muove in Y. Con tavola mobile, lasciare fisso il portale e assegnare alla tavola '+
  'tutte le parti solidali. Grezzo e staffaggi si spostano con la tavola in senso opposto alla Y programmata. '+
  'Scegliere il nome di un gruppo per selezionarne i componenti o la freccia per espanderlo. Dopo un cambio, '+
  'riassegnare Y e verificare la faccia della tavola.',
  'Si possono modificare i movimenti, sostituire o rimuovere il GLB. Modello e assegnazioni restano nel browser '+
  'o nell’app, esclusi da progetto e backup. Eliminando la macchina si elimina il modello. In sua assenza viene '+
  'mostrata la macchina generica.',
  "Dopo aver applicato una macchina con modello GLB, apri Configurazione → Grezzo → Posizione sulla tavola. "+
  "Trascina il grezzo o le frecce X e Y nella vista dall’alto, inserisci le distanze dai bordi o centra uno "+
  "o entrambi gli assi. Le misure usano il rettangolo che racchiude la faccia. Cave e appoggio reale non "+
  "vengono verificati.",
  "Indica lo spessore del piano sacrificale e l’altezza di appoggio sopra di esso. Usa zero per gli elementi già "+
  "inclusi nella faccia di riferimento. Ogni configurazione salva la posizione in .ofcam. Per trasferire la "+
  "macchina esporta il file .ofmachine e importalo nella libreria di destinazione. Include profilo, geometria e "+
  "assegnazioni. Trasferisci il progetto separatamente.",
  "Puoi anche importare un assieme STEP o più STL con origine comune. Verifica l’unità degli STL. Sul desktop "+
  "verifica il documento attivo in SolidCraft e importa una copia dell’assieme visibile o dei corpi scelti. Per "+
  "una tavola XY assegna la slitta inferiore a X e la tavola superiore a Y. Il grezzo segue entrambe.",
  "Nei fissaggi aggiungi morsa, parallele o staffa. Controlla apertura e altezza di appoggio. Per importare usa "+
  "come origine il centro inferiore del grezzo. Un parallelepipedo protegge ciascun componente, vuoti compresi. I "+
  "fissaggi seguono il grezzo. Se ne blocchi uno sulla tavola, spostando il grezzo cambiano le distanze e devi "+
  "ricalcolare.",
  "Inserisci i limiti assoluti e le coordinate macchina corrispondenti alla sede del portautensile al centro "+
  "della faccia della tavola. Usa misure in mm senza muovere la macchina. In simulazione controlla corsa e "+
  "struttura e individua il primo avviso. I volumi di ingombro lungo il percorso CAM includono la rotazione "+
  "completa e possono segnalare anche spazi vuoti. Sovrapposizioni iniziali della struttura e dati mancanti "+
  "restano da verificare. Controlla a parte fissaggio, programma NC e macchina reale.",
  "Esporta i fissaggi in JSON per un grezzo delle stesse dimensioni. L’importazione aggiunge copie "+
  "indipendenti. Verifica il montaggio."
 ],
 tr:[
  'Makineyi göster',
  'XYZ simülasyonunda tezgâh tablasını, köprüyü, kızağı ve iş mili kafasını görmek için Makineyi göster '+
  'seçeneğini açın. Kapatınca önceki görünüme dönülür. Başlangıçta kapalıdır ve projeye '+
  'kaydedilmez.',
  'Her takımın çıkma boyunu ve makine profilinde takım tutucunun boyunu ve çapını girin. Takım değişiminde kafa yüksekliği '+
  'değişir, fiziksel değişim canlandırılmaz.',
  "İndeksli veya sürekli döner işlemede A veya B eksenini kontrol edin. Dönen kütük merkezinin XYZ konumunu tabla "+
  "yüzeyinin merkezine göre girin. Bu referans yoksa görünüm temsilidir. Dönüş yönünü, ayna ve çene ölçülerini "+
  "kontrol edin.",
  'Takımlar → Makineler bölümünden kayıtlı bir makine seçin. 3B model bölümünde parçaları ayrı, sıkıştırılmamış '+
  've harici dosya kullanmayan statik bir GLB 2.0 montajı alın. Kesici ve tutucuyu dışarıda bırakın. Ölçüleri '+
  'mm olarak kontrol edin. Sınırlar 64 MiB, 2.048 bileşen ve 800.000 üçgendir. 0,3–0,5 mm kiriş sapması '+
  'deneyin.',
  'Görünümden veya listeden parçaları seçip Y grubuna, X arabasına ya da Z kafasına atayın. Diğerleri sabit '+
  'kalır. Tablanın düz üst yüzeyini ve kafanın düz alt yüzeyini seçin. Bu yüzeylerin merkezleri kütüğün ve '+
  'tutucu yuvasının konumunu belirler. Eksenleri ekranda deneyin, kaydedin ve makineyi projeye '+
  'uygulayın.',
  'Y ekseninde neyin hareket edeceğini seçin. Hareketli tabla için köprüyü sabit bırakın ve tablayla hareket '+
  'eden parçaları tablaya atayın. Kütük ve bağlama elemanları tablayla birlikte programlanan Y yönünün tersine '+
  'gider. Parçaları seçmek için grup adına, açmak için oka tıklayın. Hareket türünü değiştirince Y atamasını '+
  'yenileyin ve tabla yüzünü kontrol edin.',
  'Hareketleri düzenleyebilir, GLB dosyasını değiştirebilir veya kaldırabilirsiniz. Model ve atamalar yalnızca '+
  'bu tarayıcıda veya uygulamada tutulur. Proje ve yedek bunları içermez. Makine silinince modeli de silinir. '+
  'Model yoksa genel makine gösterilir.',
  "GLB modeli olan makineyi uyguladıktan sonra Kurulum → Kütük → Tabla üzerinde konum bölümünü açın. Üst "+
  "görünümde bloğu veya X ve Y oklarını sürükleyin, kenar mesafelerini girin ya da tek veya iki ekseni "+
  "ortalayın. Ölçüler seçili yüzü çevreleyen dikdörtgene göredir. Kanallar ve gerçek destek denetlenmez.",
  "Kurban plakanın kalınlığını ve üzerindeki destek yüksekliğini girin. Referans yüzeyine zaten dahil olan "+
  "parçalar için sıfır kullanın. Her kurulum konumunu .ofcam içinde saklar. Makineyi taşımak için .ofmachine "+
  "dosyasını dışa aktarıp diğer kitaplığa alın. Profil, geometri ve atamalar dahildir. Projeyi ayrıca taşıyın.",
  "Ortak başlangıç noktalı STL dosyalarını veya STEP montajını da açabilirsiniz. STL birimini doğrulayın. "+
  "Masaüstünde etkin SolidCraft belgesini kontrol edip görünür montajın ya da seçilen gövdelerin kopyasını alın. "+
  "XY tablasında alt kızağı X, üst tablayı Y eksenine atayın. Kütük ikisini de izler.",
  "Bağlama elemanlarında mengene, paralel takoz veya pabuç ekleyin. Açıklığı ve destek yüksekliğini kontrol edin. "+
  "İçe aktarırken başlangıç noktası kütüğün alt yüzey merkezidir. Her bileşen boşlukları da içeren bir kutuyla "+
  "korunur. Bağlama elemanları kütüğü izler. Tablaya sabit bir eleman varsa kütüğü taşımak mesafeyi değiştirir ve "+
  "yeniden hesaplama gerektirir.",
  "Mutlak sınırları ve takım tutucu yuvasının tabla yüzeyi merkezine karşılık gelen makine koordinatlarını girin. "+
  "Makineyi hareket ettirmeden mm cinsinden ölçüm verilerini kullanın. Simülasyonda hareket sınırlarını ve yapıyı "+
  "denetleyip ilk uyarının konumuna gidin. CAM yolunun ve tam dönüşün kapsayıcı hacimleri boşluklarda da uyarı "+
  "verebilir. Yapıdaki ilk çakışmalar ve eksik bilgiler doğrulanmaz. Bağlamayı, NC programını ve gerçek makineyi "+
  "ayrıca kontrol edin.",
  "Aynı boyuttaki başka bir kütük için bağlama elemanlarını JSON olarak dışa aktarın. İçe aktarma "+
  "bağımsız kopyalar ekler. Bağlamayı kontrol edin."
 ],
 pl:[
  'Pokaż maszynę',
  'W symulacji XYZ włącz Pokaż maszynę, aby zobaczyć stół i śledzić ruch bramy, wózka i głowicy. Wyłącz, aby '+
  'wrócić do poprzedniego widoku. Opcja jest domyślnie wyłączona i nie jest zapisywana w '+
  'projekcie.',
  'Podaj wysięg każdego narzędzia oraz długość i średnicę oprawki w profilu maszyny. Przy zmianie narzędzia głowica '+
  'zmienia wysokość bez animacji fizycznej wymiany.',
  "Przy obróbce indeksowanej lub ciągłej sprawdź oś A albo B. Podaj środek obrotowego półfabrykatu w XYZ względem "+
  "środka powierzchni stołu. Bez tych danych widok jest poglądowy. Sprawdź kierunek obrotu oraz wymiary uchwytu i "+
  "szczęk.",
  'W menu Narzędzia → Maszyny wybierz zapisaną maszynę. Otwórz Model 3D i wczytaj statyczne złożenie GLB 2.0 z '+
  'osobnymi częściami, bez kompresji i plików zewnętrznych. Pomiń frez i oprawkę. Sprawdź wymiary w mm. Limity '+
  'wynoszą 64 MiB, 2048 części i 800 000 trójkątów. Wypróbuj odchylenie cięciwy od 0,3 do 0,5 '+
  'mm.',
  'Wybierz części w widoku lub na liście i przypisz je do grupy Y, wózka X lub głowicy Z. Pozostałe części są '+
  'nieruchome. Wskaż płaską górną powierzchnię stołu i dolną powierzchnię głowicy. Ich środki określają '+
  'położenie półfabrykatu i gniazda oprawki. Przetestuj osie na ekranie, zapisz i zastosuj maszynę w '+
  'projekcie.',
  'Wybierz, co porusza się w osi Y. Przy ruchomym stole pozostaw bramę nieruchomą i przypisz do stołu wszystkie '+
  'przemieszczające się z nim części. Półfabrykat i mocowania jadą ze stołem przeciwnie do zaprogramowanego '+
  'ruchu Y. Kliknij nazwę zespołu, aby zaznaczyć części, lub strzałkę, aby je rozwinąć. Po zmianie ponownie '+
  'przypisz Y i sprawdź powierzchnię stołu.',
  'Możesz edytować ruchy, zastąpić lub usunąć GLB. Model i przypisania pozostają w przeglądarce lub aplikacji, '+
  'poza projektem i kopią zapasową. Usunięcie maszyny usuwa też model. Gdy go brakuje, symulacja pokazuje '+
  'maszynę standardową.',
  "Po zastosowaniu maszyny z modelem GLB otwórz Konfiguracja → Półfabrykat → Położenie na stole. Przeciągnij "+
  "półfabrykat lub strzałki X i Y w widoku z góry, wprowadź odległości od krawędzi albo wyśrodkuj jedną lub "+
  "obie osie. Wymiary dotyczą prostokąta otaczającego wybraną powierzchnię. Rowki i rzeczywiste podparcie "+
  "nie są sprawdzane.",
  "Podaj grubość płyty ofiarnej i wysokość podparcia nad nią. Wpisz zero dla elementów ujętych już w powierzchni "+
  "odniesienia. Każda konfiguracja zapisuje położenie w .ofcam. Aby przenieść maszynę, wyeksportuj plik "+
  ".ofmachine i zaimportuj go do biblioteki docelowej. Zawiera profil, geometrię i przypisania. Projekt przenieś "+
  "osobno.",
  "Możesz też wczytać złożenie STEP lub kilka plików STL o wspólnym początku układu. Sprawdź jednostki STL. W "+
  "aplikacji komputerowej sprawdź aktywny dokument SolidCraft i wczytaj kopię widocznego złożenia lub wybranych "+
  "brył. Dla stołu XY przypisz dolne sanie do X i górny stół do Y. Półfabrykat porusza się z nimi.",
  "W mocowaniach dodaj imadło, podkładki równoległe lub docisk. Sprawdź rozwarcie i wysokość podparcia. Przy "+
  "imporcie użyj środka dolnej powierzchni półfabrykatu jako początku. Każdy element chroni prostopadłościan "+
  "obejmujący również puste miejsca. Mocowania domyślnie podążają za półfabrykatem. Po przytwierdzeniu do stołu "+
  "przesunięcie półfabrykatu zmienia odstęp i wymaga przeliczenia.",
  "Wprowadź granice bezwzględne i współrzędne maszynowe odpowiadające gniazdu oprawki na środku powierzchni "+
  "stołu. Użyj pomiarów w mm bez poruszania maszyny. W symulacji sprawdź zakres ruchu i konstrukcję, a następnie "+
  "znajdź pierwsze ostrzeżenie. Obwiednie wzdłuż toru CAM uwzględniają pełny obrót i mogą sygnalizować także "+
  "wolną przestrzeń. Początkowe nakładanie się części konstrukcji oraz brakujące dane wymagają weryfikacji. "+
  "Osobno sprawdź mocowanie, program NC i rzeczywistą maszynę.",
  "Wyeksportuj mocowania do JSON dla półfabrykatu o tych samych wymiarach. Import dodaje niezależne "+
  "kopie. Sprawdź mocowanie."
 ]
};
export function machineGuide(language){
 const [title,...paragraphs]=guides[language];
 return '<h2 id="simulacao-maquina">'+title+'</h2>'+paragraphs.map(text=>'<p>'+text+'</p>').join('');
}
