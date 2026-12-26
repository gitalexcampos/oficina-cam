// Keep anchors shared with the two native post matrices.
const sections=['pos-desbastes','pos-furos','pos-canais','pos-rotacao'];
const notes={
 tr:[
  ['Kaba işleme ve yol kontrolü',
   'Estlcam ile MASSO G3, karma mod dâhil tam duruş gerektiren adaptif, trokoidal veya otomatik kaba işlemeyi engeller. Parça izin veriyorsa Pasolar bölümünde sürekli hareketi seçin, yeniden hesaplayıp simüle edin. Duruş şartsa uyumlu bir son işlemci seçin ve duruşları dosyada koruyun.',
   'GRBL kendi hareket planlayıcısını kullanır. Dosya üretilebilmesi G61 ve G64 arasında geçiş yapılabileceği anlamına gelmez. <a href="#pos-codigos">Son işlemci komutlarını</a> karşılaştırın.'],
  ['Delme, helisler ve dişler',
   'Dipte bekleme için Mach3 birimini (saniye veya milisaniye) kontrol edin. Estlcam bu çevrimi engeller. MASSO G3 üzerinde basit ve beklemeli delme için XYZ modunda G81 ve G82 seçilebilir. Derin delmede hareketler tek tek yazılır.',
   '<code>G1</code> işaretli satırlarda helis, doğrulanmış doğru parçalarına bölünür. <a href="#furacao-macho">Kılavuz çekme</a> için LinuxCNC, G33.1, senkronize ve ters dönebilen iş mili, ön delik ve fazladan hareket payı gerekir. Koşullar sağlanmıyorsa uygun takımla diş frezelemeyi değerlendirin ve yeniden hesaplayın.'],
  ['Kanaldan çıkış ve takım değiştirme',
   'Kırlangıç kuyruğu, T kanal, yandan girişli Keyhole ve özel yanal profillerde <a href="#gcode-estlcam">Estlcam</a> doğrulanmış çıkış gerektirir. Z yükselmeden önce başın tamamı dışarıda olmalıdır. <code>M00</code> duraklamasında eksenleri hareket ettirmeyin. Askı yuvası engellenir. Tam veya sınırlı ön kaba işlemeli erkek geçme için M6 gerekir.',
   'Takımın ve sapın girişte, dar kesitte ve dönüşte yeterli boşluğa sahip olduğunu kontrol edin. Birleştirilmiş programda takım değişimini ve yeni takım boyunu doğrulayın.'],
  ['İndeksleme ve döner eksen',
   '<a href="#indexado">3+1 modunda</a> takım geri çekildiğinde ham parçanın güvenle dönebildiğini doğrulayın. Kesim sırasında dönme ekseni sabittir. DDCS 4.1 ve Expert yalnızca bu tür dördüncü eksen hareketini destekler.',
   '<a href="#rotativo">Eş zamanlı işlemede</a> <code>G1</code> doğrusal enterpolasyonu, <code>G93</code> ters zamanlı ilerlemeyi belirtir. Her eş zamanlı kesim bloğu kendi F değerini içerir. G93 yerine elle G94 yazmayın. G93 desteği yoksa geometri izin verdiğinde işi sabit açılarla yeniden programlayın.']
 ],
 pl:[
  ['Obróbka zgrubna i sterowanie ścieżką',
   'Estlcam i MASSO G3 blokują adaptacyjną, trochoidalną lub automatyczną obróbkę zgrubną wymagającą zatrzymania dokładnego, także w trybie mieszanym. Jeśli część na to pozwala, wybierz ruch ciągły w sekcji Przejścia, przelicz ponownie i zasymuluj. Jeśli zatrzymanie jest konieczne, wybierz zgodny postprocesor i zachowaj zatrzymania w pliku.',
   'GRBL korzysta z własnego planera ruchu. To, że plik można wygenerować, nie oznacza, że da się przełączać między G61 i G64. Porównaj <a href="#pos-codigos">polecenia postprocesorów</a>.'],
  ['Wiercenie, spirale i gwinty',
   'Dla postoju na dnie sprawdź jednostkę w Mach3 (sekundy lub milisekundy). Estlcam blokuje ten cykl. W MASSO G3 do wiercenia prostego i wiercenia z postojem można w trybie XYZ wybrać G81 i G82. Przy wierceniu głębokim ruchy są zapisywane pojedynczo.',
   'W wierszach oznaczonych <code>G1</code> spirala jest dzielona na zweryfikowane odcinki proste. <a href="#furacao-macho">Gwintowanie gwintownikiem</a> wymaga LinuxCNC, G33.1, zsynchronizowanego wrzeciona z obrotami w obu kierunkach, otworu wstępnego i zapasu na wybieg. Jeśli te warunki nie są spełnione, rozważ frezowanie gwintów odpowiednim narzędziem i przelicz ponownie.'],
  ['Wyjście z rowka i wymiana narzędzia',
   'Przy jaskółczym ogonie, rowku teowym, frezie Keyhole z wejściem bocznym i niestandardowych profilach bocznych <a href="#gcode-estlcam">Estlcam</a> wymaga zweryfikowanego wyjścia. Zanim Z się podniesie, cała główka frezu musi być na zewnątrz. Podczas postoju <code>M00</code> nie przesuwaj osi. Rowek do zawieszania jest zablokowany. Czop z pełną lub ograniczoną wcześniejszą obróbką zgrubną wymaga M6.',
   'Sprawdź, czy narzędzie i chwyt mają wystarczający prześwit na wejściu, w wąskim przekroju i przy powrocie. W połączonym programie sprawdź wymianę narzędzia i długość nowego narzędzia. Nigdy nie wycofuj frezu uwięzionego w rowku.'],
  ['Indeksowanie i oś obrotowa',
   'W <a href="#indexado">trybie 3+1</a> sprawdź, czy przy wycofanym narzędziu półfabrykat może się bezpiecznie obrócić. Podczas skrawania oś obrotowa stoi w miejscu. DDCS 4.1 i Expert obsługują tylko taki ruch czwartej osi.',
   'W <a href="#rotativo">obróbce symultanicznej</a> <code>G1</code> oznacza interpolację liniową, a <code>G93</code> posuw w czasie odwrotnym. Każdy blok skrawania symultanicznego zawiera własną wartość F. Nie zastępuj ręcznie G93 przez G94. Jeśli sterownik nie obsługuje G93, a geometria na to pozwala, zaprogramuj obróbkę ponownie ze stałymi kątami.']
 ],
 pt:[
  ['Desbaste e controle da trajetória',
   'Estlcam e MASSO G3 bloqueiam o desbaste adaptativo, trocoidal ou automático que exige parada exata, inclusive no modo híbrido. Se a peça permitir movimento contínuo, escolha esse modo nas passadas, recalcule e simule. Se a parada for necessária, use um pós compatível com a máquina. Preserve as paradas no arquivo.',
   'O GRBL usa o planejador do firmware. A exportação do percurso não garante a alternância entre G61 e G64. Consulte os <a href="#pos-codigos">comandos de cada pós</a>.'],
  ['Furação, hélices e roscas',
   'Para a pausa no fundo, confirme se o Mach3 usa segundos ou milissegundos. O Estlcam bloqueia esse ciclo. No MASSO G3, os ciclos opcionais G81 e G82 atendem à furação simples e com pausa em XYZ. A furação profunda continua em movimentos explícitos.',
   'Nas linhas marcadas com <code>G1</code>, o pós aproxima a hélice com segmentos lineares validados. Já o <a href="#furacao-macho">rosqueamento com macho</a> exige LinuxCNC, G33.1, spindle sincronizado e reversível, pré-furo e folga para o sobrecurso. Sem esses requisitos, avalie o rosqueamento com fresa e recalcule com a ferramenta adequada.'],
  ['Saída do canal e troca de ferramenta',
   'Rabo de andorinha, Canal T, Keyhole lateral e perfis personalizados laterais exigem saída verificada no <a href="#gcode-estlcam">Estlcam</a>. Na pausa <code>M00</code>, confirme que toda a cabeça saiu antes de subir Z. Não mova os eixos na pausa. O rasgo para pendurar fica bloqueado. Para o macho com desbaste completo ou limitado, habilite M6.',
   'O encaixe macho com pré-desbaste usa duas ferramentas. Confirme a troca no pós e na máquina. A pausa manual M0 exige ferramentas pré-ajustadas com o mesmo comprimento de referência. Nunca retraia uma fresa presa no canal.'],
  ['Indexação e corte rotativo',
   'No <a href="#indexado">modo 3+1</a>, confira a folga para girar o bloco com a ferramenta recolhida. O eixo fica parado durante o corte. DDCS 4.1 e Expert limitam o quarto eixo a esse modo.',
   'No <a href="#rotativo">corte simultâneo</a>, <code>G1</code> define a interpolação linear e <code>G93</code> define o avanço em tempo inverso. Cada bloco de corte coordenado traz seu próprio F. Não troque G93 por G94 manualmente. Se o comando não aceitar G93, reprograme por posições fixas quando a geometria permitir.']
 ],
 en:[
  ['Roughing and path control',
   'Estlcam and MASSO G3 block adaptive, trochoidal or automatic roughing that requires exact stops, including hybrid mode. If the part permits continuous motion, select it under Passes, recalculate and simulate. If a stop is essential, use a compatible post for the machine. Keep the stops in the file.',
   'GRBL uses its firmware planner. Exporting the path does not guarantee switching between G61 and G64. Check the <a href="#pos-codigos">commands each post emits</a>.'],
  ['Drilling, helices and threads',
   'For bottom dwell, check whether Mach3 uses seconds or milliseconds. Estlcam blocks this cycle. The optional MASSO G3 cycles G81 and G82 cover simple drilling and drilling with dwell in XYZ. Deep drilling still uses explicit moves.',
   'In rows marked <code>G1</code>, the post approximates the helix with validated linear segments. <a href="#furacao-macho">Rigid tapping</a> requires LinuxCNC, G33.1, a synchronized reversible spindle, a pilot hole and room for overtravel. If these conditions are missing, consider thread milling and recalculate with a suitable cutter.'],
  ['Slot exit and tool changes',
   'On <a href="#gcode-estlcam">Estlcam</a>, dovetails, T-slots, side-entry Keyhole cutters and custom side-cutting profiles require a verified lateral exit. At <code>M00</code>, check that the full head is clear before the Z retract. Do not jog during this pause. Hanger slots remain blocked. Enable M6 for a male joint with full or limited roughing.',
   'A male joint with pre-roughing uses two tools. Check the tool change on both the post and the machine. Manual M0 changes require tools preset to the same gauge length. Never retract a cutter trapped in a slot.'],
  ['Indexing and rotary cutting',
   'In <a href="#indexado">3+1 mode</a>, check clearance to rotate the stock with the tool retracted. The rotary axis stays stationary during the cut. DDCS 4.1 and Expert support only this fourth-axis mode.',
   'In <a href="#rotativo">simultaneous cutting</a>, <code>G1</code> selects linear interpolation and <code>G93</code> selects inverse-time feed. Each coordinated cutting block has its own F. Avoid manually replacing G93 with G94. If the control lacks G93, reprogram at fixed angles where geometry permits.']
 ],
 es:[
  ['Desbaste y control de trayectoria',
   'Estlcam y MASSO G3 bloquean el desbaste adaptativo, trocoidal o automático que exige paradas exactas, incluido el modo híbrido. Si la pieza admite movimiento continuo, selecciónelo en Pasadas, recalcule y simule. Si la parada es indispensable, use un posprocesador compatible con la máquina. Conserve las paradas en el archivo.',
   'GRBL usa el planificador del firmware. Exportar la trayectoria no garantiza la alternancia entre G61 y G64. Consulte los <a href="#pos-codigos">comandos de cada posprocesador</a>.'],
  ['Taladrado, hélices y roscas',
   'Para la pausa en el fondo, compruebe si Mach3 usa segundos o milisegundos. Estlcam bloquea este ciclo. Los ciclos opcionales G81 y G82 de MASSO G3 permiten taladrar en XYZ con o sin pausa. El taladrado profundo conserva los movimientos explícitos.',
   'En las filas marcadas con <code>G1</code>, el posprocesador aproxima la hélice con segmentos lineales validados. El <a href="#furacao-macho">roscado con macho</a> exige LinuxCNC, G33.1, un husillo sincronizado y reversible, un pretaladro y espacio para la sobrecarrera. Sin estos requisitos, considere el fresado de roscas y recalcule con la fresa adecuada.'],
  ['Salida de la ranura y cambio de herramienta',
   'En <a href="#gcode-estlcam">Estlcam</a>, la cola de milano, las ranuras en T, las fresas Keyhole de entrada lateral y los perfiles personalizados laterales requieren una salida verificada. En la pausa <code>M00</code>, confirme que el cabezal esté libre antes de elevar Z. No mueva los ejes durante la pausa. Las ranuras para colgar siguen bloqueadas. Active M6 para el ensamble macho con desbaste completo o limitado.',
   'El ensamble macho con desbaste previo usa dos herramientas. Compruebe el cambio en el posprocesador y la máquina. La pausa manual M0 exige herramientas preajustadas a la misma longitud de referencia. Nunca retire en Z una fresa atrapada en la ranura.'],
  ['Indexado y corte rotativo',
   'En <a href="#indexado">modo 3+1</a>, compruebe que el bloque pueda girar con la herramienta retirada. El eje giratorio permanece fijo durante el corte. DDCS 4.1 y Expert solo admiten este modo de cuarto eje.',
   'En el <a href="#rotativo">corte simultáneo</a>, <code>G1</code> indica interpolación lineal y <code>G93</code> avance en tiempo inverso. Cada bloque de corte coordinado lleva su propio F. No sustituya G93 por G94 manualmente. Si el control no admite G93, reprograme por ángulos fijos cuando la geometría lo permita.']
 ],
 de:[
  ['Schruppen und Bahnsteuerung',
   'Estlcam und MASSO G3 sperren adaptives, trochoidales oder automatisches Schruppen mit erforderlichem Genauhalt, auch im Hybridmodus. Lässt das Werkstück eine kontinuierliche Bewegung zu, wählen Sie diese bei den Durchgängen, berechnen Sie die Bahn neu und simulieren Sie sie. Ist ein Halt erforderlich, verwenden Sie einen zur Maschine passenden Postprozessor. Behalten Sie die Halte im Programm bei.',
   'GRBL verwendet den Bahnplaner der Firmware. Der Export garantiert keinen Wechsel zwischen G61 und G64. Prüfen Sie die <a href="#pos-codigos">Befehle der einzelnen Postprozessoren</a>.'],
  ['Bohren, Schraubenlinien und Gewinde',
   'Prüfen Sie bei einer Verweilzeit am Bohrungsgrund, ob Mach3 Sekunden oder Millisekunden verwendet. Estlcam sperrt diesen Zyklus. Die optionalen MASSO-G3-Zyklen G81 und G82 dienen zum einfachen Bohren und zum Bohren mit Verweilzeit in XYZ. Beim Tiefbohren bleiben die Einzelbewegungen erhalten.',
   'In den mit <code>G1</code> gekennzeichneten Zeilen nähert der Postprozessor die Schraubenlinie durch geprüfte Geraden an. <a href="#furacao-macho">Gewindebohren</a> erfordert LinuxCNC, G33.1, eine synchronisierte, umsteuerbare Spindel, eine Kernbohrung und Platz für den Überlauf. Fehlen diese Voraussetzungen, prüfen Sie das Gewindefräsen und berechnen Sie die Bahn mit dem passenden Fräser neu.'],
  ['Nutausfahrt und Werkzeugwechsel',
   'Bei <a href="#gcode-estlcam">Estlcam</a> benötigen Schwalbenschwanzfräser, T-Nut-Fräser, seitlich einfahrende Keyhole-Fräser und seitlich schneidende Sonderprofile eine geprüfte Ausfahrt. Prüfen Sie bei <code>M00</code> vor dem Z-Rückzug, ob der ganze Kopf frei ist. Bewegen Sie in dieser Pause keine Achse. Aufhängenuten bleiben gesperrt. Aktivieren Sie M6 für Zapfen mit vollständigem oder begrenztem Vorschruppen.',
   'Für einen Zapfen mit Vorschruppen brauchen Sie zwei Werkzeuge. Prüfen Sie den Wechsel an Postprozessor und Maschine. Der manuelle Wechsel mit M0 erfordert auf dieselbe Bezugslänge voreingestellte Werkzeuge. Heben Sie einen in der Nut gefangenen Fräser nie in Z an.'],
  ['Indexieren und Drehachsbearbeitung',
   'Prüfen Sie im <a href="#indexado">3+1-Betrieb</a>, ob sich das Rohteil bei zurückgezogenem Werkzeug frei drehen kann. Beim Fräsen steht die Drehachse still. DDCS 4.1 und Expert unterstützen die vierte Achse nur in diesem Modus.',
   'Bei der <a href="#rotativo">Simultanbearbeitung</a> wählt <code>G1</code> die Geradeninterpolation und <code>G93</code> den Vorschub in inverser Zeit. Jeder koordinierte Schnittsatz enthält einen eigenen F-Wert. Ersetzen Sie G93 nie manuell durch G94. Fehlt G93, programmieren Sie feste Winkelstellungen, sofern die Geometrie dies zulässt.']
 ],
 it:[
  ['Sgrossatura e controllo della traiettoria',
   'Estlcam e MASSO G3 bloccano la sgrossatura adattiva, trocoidale o automatica che richiede arresti esatti, anche in modalità ibrida. Se il pezzo consente il movimento continuo, selezionalo in Passate, ricalcola e simula. Se serve un arresto, usa un post-processore compatibile con la macchina. Mantieni gli arresti nel file.',
   'GRBL usa il pianificatore del firmware. Esportare il percorso non garantisce l’alternanza tra G61 e G64. Consulta i <a href="#pos-codigos">comandi di ogni post-processore</a>.'],
  ['Foratura, eliche e filettature',
   'Per la sosta sul fondo, verifica se Mach3 usa secondi o millisecondi. Estlcam blocca questo ciclo. I cicli opzionali G81 e G82 di MASSO G3 consentono la foratura semplice e con sosta in XYZ. La foratura profonda mantiene i movimenti espliciti.',
   'Nelle righe contrassegnate da <code>G1</code>, il post-processore approssima l’elica con segmenti lineari verificati. La <a href="#furacao-macho">maschiatura rigida</a> richiede LinuxCNC, G33.1, un mandrino sincronizzato e reversibile, un preforo e spazio per l’extracorsa. Senza questi requisiti, valuta la filettatura per fresatura e ricalcola con la fresa adatta.'],
  ['Uscita dalla cava e cambio utensile',
   'Con <a href="#gcode-estlcam">Estlcam</a> le frese a coda di rondine, per cave a T, Keyhole a ingresso laterale e con profilo laterale personalizzato richiedono un’uscita verificata. Alla pausa <code>M00</code> verifica che la testa sia libera prima di alzare Z. Non muovere gli assi durante la pausa. L’asola per appendere resta bloccata. Attiva M6 per l’incastro maschio con sgrossatura completa o limitata.',
   'L’incastro maschio con pre-sgrossatura usa due utensili. Verifica il cambio sul post-processore e sulla macchina. La pausa manuale M0 richiede utensili preregolati alla stessa lunghezza di riferimento. Non sollevare mai in Z una fresa bloccata nella cava.'],
  ['Indicizzazione e taglio rotativo',
   'In <a href="#indexado">modalità 3+1</a>, verifica che il grezzo possa ruotare con l’utensile retratto. Durante il taglio l’asse rotativo resta fermo. DDCS 4.1 ed Expert supportano il quarto asse solo in questa modalità.',
   'Nel <a href="#rotativo">taglio simultaneo</a>, <code>G1</code> seleziona l’interpolazione lineare e <code>G93</code> l’avanzamento in tempo inverso. Ogni blocco di taglio coordinato ha il proprio F. Non sostituire G93 con G94 a mano. Se il controllo non supporta G93, riprogramma il lavoro ad angoli fissi dove la geometria lo consente.']
 ],
 fr:[
  ['Ébauche et suivi de trajectoire',
   'Estlcam et MASSO G3 bloquent l’ébauche adaptative, trochoïdale ou automatique qui exige des arrêts exacts, y compris en mode hybride. Si la pièce permet le mouvement continu, sélectionnez ce mode dans Passes, recalculez et simulez. Si un arrêt est indispensable, utilisez un postprocesseur compatible avec la machine. Conservez les arrêts dans le fichier.',
   'GRBL utilise le planificateur du micrologiciel. L’exportation ne garantit pas l’alternance entre G61 et G64. Consultez les <a href="#pos-codigos">commandes de chaque postprocesseur</a>.'],
  ['Perçage, hélices et filetages',
   'Pour la temporisation au fond, vérifiez si Mach3 utilise des secondes ou des millisecondes. Estlcam bloque ce cycle. Les cycles facultatifs G81 et G82 de MASSO G3 couvrent le perçage simple et le perçage avec temporisation en XYZ. Le perçage profond conserve les mouvements explicites.',
   'Dans les lignes marquées <code>G1</code>, le postprocesseur approche l’hélice par des segments linéaires vérifiés. Le <a href="#furacao-macho">taraudage rigide</a> exige LinuxCNC, G33.1, une broche synchronisée et réversible, un avant-trou et une marge de dépassement. Si ces conditions manquent, envisagez le filetage à la fraise et recalculez avec l’outil adapté.'],
  ['Sortie de rainure et changement d’outil',
   'Avec <a href="#gcode-estlcam">Estlcam</a>, les fraises à queue d’aronde, à rainurer en T, Keyhole à entrée latérale et à profil latéral personnalisé exigent une sortie vérifiée. À la pause <code>M00</code>, vérifiez le dégagement de toute la tête avant de relever Z. Ne déplacez pas les axes pendant cette pause. Les rainures de suspension restent bloquées. Activez M6 pour un tenon avec ébauche complète ou limitée.',
   'Un tenon avec pré-ébauche nécessite deux outils. Vérifiez le changement sur le postprocesseur et la machine. La pause manuelle M0 exige des outils préréglés à la même longueur de référence. Ne relevez jamais en Z une fraise prisonnière de la rainure.'],
  ['Indexation et usinage rotatif',
   'En <a href="#indexado">mode 3+1</a>, vérifiez que le brut peut tourner lorsque l’outil est dégagé. L’axe rotatif reste immobile pendant la coupe. Les DDCS 4.1 et Expert limitent le quatrième axe à ce mode.',
   'En <a href="#rotativo">usinage simultané</a>, <code>G1</code> définit l’interpolation linéaire et <code>G93</code> l’avance en temps inverse. Chaque bloc de coupe coordonnée comporte sa propre valeur F. Ne remplacez pas G93 par G94 à la main. Si la commande ne prend pas en charge G93, reprogrammez l’usinage à angles fixes lorsque la géométrie le permet.']
 ]
};

export function operationNotes(lang){
 if(!Object.hasOwn(notes,lang))throw Error('Unsupported post operation language');
 return notes[lang].map(([title,first,second],index)=>
  '<h2 id="'+sections[index]+'">'+title+'</h2><p>'+first+'</p><p>'+second+'</p>'
 ).join('\n');
}
