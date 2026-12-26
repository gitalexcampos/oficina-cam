import {cpsDialectSettings,matchesSettings} from './cps-profile.js';
import {retractText} from '../i18n/retract-text.js';

// The source and labels of a third-party post are untrusted, even when the
// file was saved inside a project. Never interpret those strings as markup.
const dialectNames={estlcam:'Estlcam',grbl:'GRBL',uccnc:'UCCNC',mach3mill:'Mach3Mill'};
const copy={
 configuredZ:'Z de referência cadastrado para G28|Configured G28 reference Z|Z de referencia configurada para G28|Hinterlegte G28-Z-Referenz|Z di riferimento configurata per G28|Z de référence configuré pour G28|Заданная координата Z для G28|G28 için tanımlı referans Z değeri|Zapisane Z odniesienia dla G28',
 title:'Avisos do CPS|CPS notices|Avisos del CPS|CPS-Hinweise|Avvisi CPS|Avis du CPS|Предупреждения CPS|CPS uyarıları|Ostrzeżenia CPS',
 review:'Antes de usinar|Before machining|Antes de mecanizar|Vor der Bearbeitung|Prima di lavorare|Avant usinage|Перед обработкой|İşlemeden önce|Przed obróbką',
 external:'Confira na máquina as condições que o programa pressupõe.|Check the program’s starting conditions on the machine.|Verifique en la máquina las condiciones iniciales del programa.|Startbedingungen des Programms an der Maschine prüfen.|Verifica sulla macchina le condizioni iniziali del programma.|Vérifiez sur la machine les conditions initiales du programme.|Проверьте на станке начальные условия программы.|Programın başlangıç koşullarını tezgâhta kontrol edin.|Sprawdź na maszynie warunki, które zakłada program.',
 unverified:'Há comandos cujo efeito o Oficina CAM não verificou. Revise-os no controlador.|Oficina CAM could not verify the effect of some commands. Review them on the controller.|Oficina CAM no pudo verificar el efecto de algunos comandos. Revíselos en el controlador.|Oficina CAM konnte die Wirkung einiger Befehle nicht prüfen. Prüfen Sie diese an der Steuerung.|Oficina CAM non ha potuto verificare l’effetto di alcuni comandi. Controllali sul controllo CNC.|Oficina CAM n’a pas pu vérifier l’effet de certaines commandes. Contrôlez-les sur la machine.|Oficina CAM не смог проверить действие некоторых команд. Проверьте их на контроллере.|Oficina CAM bazı komutların etkisini doğrulayamadı. Bu komutları kontrol ünitesinde inceleyin.|Są polecenia, których skutku Oficina CAM nie sprawdził. Sprawdź je w sterowniku.',
 line:'Linha|Line|Línea|Zeile|Riga|Ligne|Строка|Satır|Wiersz',
 more:'Outros avisos|More notices|Otros avisos|Weitere Hinweise|Altri avvisi|Autres avis|Другие предупреждения|Diğer uyarılar|Inne ostrzeżenia',
 warn_dialect:'Confira o comando no manual do controlador.|Check the command in the controller manual.|Consulte el comando en el manual del controlador.|Befehl im Handbuch der Steuerung prüfen.|Verifica il comando nel manuale del controllo.|Vérifiez la commande dans le manuel du contrôleur.|Проверьте команду по руководству контроллера.|Komutu kontrol ünitesinin kılavuzundan doğrulayın.|Sprawdź polecenie w instrukcji sterownika.',
 warn_tool:'Confira a troca de ferramenta e os corretores.|Check the tool change and offsets.|Revise el cambio de herramienta y los correctores.|Werkzeugwechsel und Korrekturwerte prüfen.|Controlla il cambio utensile e i correttori.|Vérifiez le changement d’outil et les correcteurs.|Проверьте смену инструмента и корректоры.|Takım değişimini ve ofsetleri kontrol edin.|Sprawdź wymianę narzędzia i korekcje narzędzi.',
 warn_return:'Confira o destino do retorno e a folga até ele.|Check the return position and clearance along the way.|Compruebe el destino y el espacio libre durante el retorno.|Rückzugsziel und Freiraum auf dem Weg prüfen.|Controlla la posizione di ritorno e lo spazio libero lungo il percorso.|Vérifiez la position de retour et le dégagement sur le trajet.|Проверьте точку возврата и зазоры на всём пути.|Dönüş konumunu ve dönüş yolundaki boşluğu kontrol edin.|Sprawdź cel powrotu i prześwit na drodze do niego.',
 warn_mode:'Confira os modos ativos no controlador.|Check the active controller modes.|Revise los modos activos del controlador.|Aktive Modi der Steuerung prüfen.|Verifica le modalità attive sul controllo.|Vérifiez les modes actifs du contrôleur.|Проверьте активные режимы контроллера.|Kontrol ünitesinde etkin olan modları kontrol edin.|Sprawdź tryby aktywne w sterowniku.',
 warn_macro:'Verifique os movimentos e efeitos da macro na máquina.|Check the macro’s motion and effects on the machine.|Revise los movimientos y efectos de la macro en la máquina.|Bewegungen und Wirkung des Makros an der Maschine prüfen.|Controlla i movimenti e gli effetti della macro sulla macchina.|Vérifiez les mouvements et les effets de la macro sur la machine.|Проверьте перемещения и действие макроса на станке.|Makronun hareketlerini ve etkilerini tezgâhta kontrol edin.|Sprawdź ruchy i skutki makra na maszynie.',
 warn_spindle:'Confira a parada do spindle antes de manusear a ferramenta.|Check that the spindle has stopped before handling the tool.|Compruebe que el husillo se ha detenido antes de manipular la herramienta.|Vor dem Berühren des Werkzeugs Spindelstillstand prüfen.|Prima di toccare l’utensile verifica che il mandrino sia fermo.|Vérifiez l’arrêt de la broche avant de manipuler l’outil.|Убедитесь, что шпиндель остановлен, прежде чем касаться инструмента.|Takıma dokunmadan önce iş milinin durduğunu kontrol edin.|Sprawdź, czy wrzeciono się zatrzymało, zanim dotkniesz narzędzia.',
 liveReturn:'O G28 retorna em Z e depois em XY com o spindle girando, antes de M5. Confira o trajeto livre e G0 ou G1 ativo ao iniciar.|G28 returns Z then XY with the spindle running before M5. Check the entire path and that G0 or G1 is active at startup.|G28 retorna en Z y después en XY con el husillo girando antes de M5. Revise el recorrido y que G0 o G1 esté activo al iniciar.|G28 fährt vor M5 mit laufender Spindel erst in Z und dann in XY zurück. Freien Weg und G0 oder G1 beim Start prüfen.|G28 torna prima in Z e poi in XY con il mandrino in rotazione prima di M5. Controlla il percorso libero e G0 o G1 attivo all’avvio.|G28 revient en Z puis en XY, broche en marche avant M5. Vérifiez le trajet et l’activation de G0 ou G1 au départ.|До M5 команда G28 возвращает сначала Z, затем XY при вращающемся шпинделе. Проверьте весь путь и режим G0 или G1 при запуске.|G28, M5 komutundan önce iş mili dönerken önce Z, ardından XY eksenlerini geri döndürür. Yolun tamamının açık olduğunu ve başlangıçta G0 veya G1 komutunun etkin olduğunu kontrol edin.|G28 wraca w Z, a potem w XY przy obracającym się wrzecionie, przed M5. Sprawdź, czy droga jest wolna i czy przy starcie aktywne jest G0 lub G1.',
 check_spindle:'Pare o spindle antes de iniciar o programa ou instalar a ferramenta.|Stop the spindle before starting the program or fitting the tool.|Detenga el husillo antes de iniciar el programa o montar la herramienta.|Spindel vor Programmstart und Werkzeugeinbau stoppen.|Arresta il mandrino prima di avviare il programma o montare l’utensile.|Arrêtez la broche avant de lancer le programme ou de monter l’outil.|Остановите шпиндель перед запуском программы или установкой инструмента.|Programı başlatmadan veya takımı takmadan önce iş milini durdurun.|Zatrzymaj wrzeciono przed uruchomieniem programu lub założeniem narzędzia.',
 check_clearance:'Antes do primeiro rápido em XY{after}, confira a origem e mantenha a ponta acima do Z seguro, da peça e dos fixadores.|Before the first XY rapid{after}, check the work offset and keep the tip above safe Z, stock and clamps.|Antes del primer rápido en XY{after}, compruebe el origen y mantenga la punta por encima de la Z segura, la pieza y las fijaciones.|Vor dem ersten XY-Eilgang{after} Nullpunkt prüfen und Werkzeugspitze über Sicherheits-Z, Werkstück und Spannmitteln halten.|Prima del primo rapido XY{after}, verifica lo zero e mantieni la punta sopra la Z di sicurezza, il pezzo e gli staffaggi.|Avant le premier rapide XY{after}, vérifiez l’origine et gardez la pointe au-dessus du Z de sécurité, du brut et des brides.|Перед первым быстрым ходом XY{after} проверьте рабочий ноль и держите вершину выше безопасной Z, заготовки и зажимов.|İlk hızlı XY hareketinden önce{after} iş parçası sıfırını kontrol edin. Takım ucunu güvenli Z seviyesinin, ham parçanın ve bağlama elemanlarının üzerinde tutun.|Przed pierwszym ruchem szybkim w XY{after} sprawdź bazę i utrzymuj wierzchołek powyżej bezpiecznego Z, części i mocowań.',
 check_modes:'Confira mm, G90, G94, G17, IJ incremental e a folga em movimento contínuo{continuous}. Verifique ciclos e compensações ativos após cada troca.|Check mm, G90, G94, G17, incremental IJ and clearance in continuous motion{continuous}. Check for active cycles and offsets after each tool change.|Revise mm, G90, G94, G17, IJ incremental y el espacio para movimiento continuo{continuous}. Compruebe los ciclos y correctores activos después de cada cambio.|mm, G90, G94, G17, inkrementelle IJ und Freiraum im Bahnmodus{continuous} prüfen. Nach jedem Wechsel aktive Zyklen und Korrekturen prüfen.|Verifica mm, G90, G94, G17, IJ incrementali e lo spazio per il moto continuo{continuous}. Controlla i cicli e i correttori attivi dopo ogni cambio.|Vérifiez mm, G90, G94, G17, IJ incrémentaux et le dégagement en mouvement continu{continuous}. Contrôlez les cycles et correcteurs actifs après chaque changement.|Проверьте мм, G90, G94, G17, приращения IJ и зазор при непрерывном движении{continuous}. После каждой смены проверьте активные циклы и смещения.|mm, G90, G94, G17, artımsal IJ ve sürekli hareketteki{continuous} boşluğu kontrol edin. Her takım değişiminden sonra etkin çevrimleri ve telafileri kontrol edin.|Sprawdź mm, G90, G94, G17, przyrostowe IJ i prześwit w ruchu ciągłym{continuous}. Po każdej wymianie sprawdź aktywne cykle i kompensacje.',
 check_table:'Confira a rotina M6, a altura após a troca e os comprimentos T/H em G43.|Check the M6 routine, tip height after each change and T/H lengths for G43.|Verifique la rutina M6, la altura tras el cambio y las longitudes T/H para G43.|M6-Ablauf, Spitzenhöhe nach dem Wechsel und T/H-Längen für G43 prüfen.|Controlla la procedura M6, l’altezza dopo il cambio e le lunghezze T/H per G43.|Vérifiez la séquence M6, la hauteur après changement et les longueurs T/H pour G43.|Проверьте процедуру M6, высоту после смены и длины T/H для G43.|M6 yordamını, her değişimden sonraki takım ucu yüksekliğini ve G43 için T/H boylarını kontrol edin.|Sprawdź procedurę M6, wysokość po wymianie i długości T/H w G43.',
 check_reference:'Confira o referenciamento e a altura real da ponta no retorno em Z.|Check machine homing and actual tip clearance on the Z return.|Compruebe el referenciado y la altura real de la punta al retornar en Z.|Referenzfahrt und tatsächliche Spitzenhöhe beim Z-Rückzug prüfen.|Controlla l’azzeramento macchina e l’altezza effettiva della punta durante il ritorno Z.|Vérifiez la prise d’origine machine et la hauteur réelle de la pointe au retour en Z.|Проверьте привязку станка и фактическую высоту вершины при возврате по Z.|Tezgâhın referansa dönüşünü ve Z dönüşü sırasında takım ucunun gerçek boşluğunu kontrol edin.|Sprawdź bazowanie i rzeczywistą wysokość wierzchołka przy powrocie w Z.',
 storedAxes:'Confira os destinos salvos em G28 e se apenas os eixos indicados se movem.|Check the stored G28 destinations and that only the specified axes move.|Compruebe las posiciones guardadas en G28 y que solo se muevan los ejes indicados.|Gespeicherte G28-Ziele prüfen. Nur die angegebenen Achsen dürfen sich bewegen.|Controlla le posizioni G28 memorizzate e che si muovano solo gli assi indicati.|Vérifiez les positions G28 mémorisées et que seuls les axes indiqués se déplacent.|Проверьте сохранённые точки G28 и движение только указанных осей.|G28 için kayıtlı hedefleri ve yalnızca belirtilen eksenlerin hareket ettiğini kontrol edin.|Sprawdź cele zapisane w G28 oraz to, czy poruszają się tylko wskazane osie.',
 check_parking:'Confira a posição final em XY e a folga em todo o percurso.|Check the final XY position and clearance along the entire path.|Revise la posición final XY y el espacio libre en todo el trayecto.|XY-Endposition und Freiraum auf dem gesamten Weg prüfen.|Controlla la posizione XY finale e lo spazio libero lungo tutto il percorso.|Vérifiez la position finale en XY et le dégagement sur tout le trajet.|Проверьте конечную точку XY и зазоры на всём пути.|Son XY konumunu ve yolun tamamındaki boşluğu kontrol edin.|Sprawdź pozycję końcową w XY i prześwit na całej drodze.',
 estPause:'A pausa M00 não garante a parada do spindle. Aguarde a parada completa antes de tocar na ferramenta.|M00 alone does not ensure a spindle stop. Wait for a complete stop before handling the tool.|M00 no garantiza que el husillo se detenga. Espere a que pare por completo antes de tocar la herramienta.|M00 garantiert keinen Spindelstillstand. Werkzeug erst bei völligem Stillstand berühren.|M00 non garantisce l’arresto del mandrino. Prima di toccare l’utensile, attendi l’arresto completo.|M00 ne garantit pas l’arrêt de la broche. Attendez l’arrêt complet avant de toucher l’outil.|M00 не гарантирует остановку шпинделя. Не касайтесь инструмента до полной остановки.|M00 duraklatması tek başına iş milinin durmasını garanti etmez. Takıma dokunmadan önce iş milinin tamamen durmasını bekleyin.|Pauza M00 nie gwarantuje zatrzymania wrzeciona. Poczekaj na całkowite zatrzymanie, zanim dotkniesz narzędzia.',
 afterChange:' e após cada {code}| and after each {code}| y después de cada {code}| und nach jedem {code}| e dopo ogni {code}| et après chaque {code}| и после каждой команды {code}| ve her {code} komutundan sonra| oraz po każdym {code}',
 machineReturn:'Retorno em coordenadas de máquina|Return in machine coordinates|Retorno en coordenadas de máquina|Rückfahrt in Maschinenkoordinaten|Ritorno in coordinate macchina|Retour en coordonnées machine|Возврат в машинных координатах|Tezgâh koordinatlarında dönüş|Powrót we współrzędnych maszyny',
 drillMoves:'Os ciclos de furação são convertidos em movimentos explícitos.|Drilling cycles are expanded into explicit moves.|Los ciclos de taladrado se convierten en movimientos explícitos.|Bohrzyklen werden in einzelne Bewegungen aufgelöst.|I cicli di foratura vengono convertiti in movimenti espliciti.|Les cycles de perçage sont convertis en mouvements explicites.|Циклы сверления преобразуются в отдельные перемещения.|Delik delme çevrimleri ayrı hareketlere dönüştürülür.|Cykle wiercenia są zamieniane na ruchy jawne.',
 dialect:'Perfil de validação do CPS|CPS validation profile|Perfil de validación del CPS|CPS-Prüfprofil|Profilo di verifica CPS|Profil de vérification du CPS|Профиль проверки CPS|CPS doğrulama profili|Profil walidacji CPS',
 strict:'Genérico|Generic|Genérico|Allgemein|Generico|Générique|Общий|Genel|Ogólny',
 estArcs:'Ative Arcos para usar G2/G3 no plano XY até 180°, com I/J incrementais. As hélices continuam em segmentos G1.|Enable Arcs to use G2/G3 in the XY plane up to 180° with incremental I/J. Helices still use G1 segments.|Active Arcos para usar G2/G3 en el plano XY hasta 180° con I/J incrementales. Las hélices siguen usando segmentos G1.|Aktivieren Sie Kreisbögen für G2/G3 in der XY-Ebene bis 180° mit inkrementellem I/J. Schraubenlinien verwenden weiterhin G1-Segmente.|Attiva Archi per usare G2/G3 nel piano XY fino a 180° con I/J incrementali. Le eliche continuano a usare segmenti G1.|Activez Arcs pour utiliser G2/G3 dans le plan XY jusqu’à 180° avec I/J incrémentaux. Les hélices restent en segments G1.|Включите «Дуги» для G2/G3 в плоскости XY до 180° с относительными I/J. Винтовые линии по-прежнему задаются отрезками G1.|G2/G3 komutlarını XY düzleminde 180° değerine kadar artımsal I/J merkezleriyle kullanmak için Yaylar seçeneğini etkinleştirin. Helislerde G1 parçaları kullanılmaya devam eder.|Włącz Łuki, aby używać G2/G3 w płaszczyźnie XY do 180°, z przyrostowymi I/J. Spirale pozostają odcinkami G1.',
 locked:'Definido pelo perfil de validação.|Set by the validation profile.|Definido por el perfil de validación.|Durch das Prüfprofil festgelegt.|Definito dal profilo di verifica.|Défini par le profil de vérification.|Задаётся профилем проверки.|Doğrulama profili tarafından belirlenir.|Określone przez profil walidacji.',
 preset:'O perfil XYZ limita as propriedades enviadas ao CPS. Confira a retração selecionada para cada programa.|The XYZ profile restricts the properties passed to the CPS. Check the selected retract method for each program.|El perfil XYZ limita las propiedades que se envían al CPS. Compruebe la retracción elegida para cada programa.|Das XYZ-Profil begrenzt die an das CPS übergebenen Einstellungen. Prüfen Sie die Rückzugsart für jedes Programm.|Il profilo XYZ limita le proprietà inviate al CPS. Verifica la ritrazione scelta per ogni programma.|Le profil XYZ limite les propriétés transmises au CPS. Vérifiez le mode de retrait choisi pour chaque programme.|Профиль XYZ ограничивает параметры, передаваемые в CPS. Проверяйте способ отвода для каждой программы.|XYZ profili CPS betiğine gönderilen özellikleri sınırlar. Her program için seçilen geri çekilme yöntemini kontrol edin.|Profil XYZ ogranicza właściwości przekazywane do CPS. Sprawdź wycofanie wybrane dla każdego programu.',
 estlcam:'Confira mm, mm/min e o zero atual do Estlcam em relação ao G54. Use uma ferramenta por arquivo. Pare o spindle antes da instalação e confira o zero da ponta em M00.|Check mm, mm/min and the current Estlcam zero against G54. Use one tool per file. Stop the spindle before fitting the tool and check the tip zero at M00.|Compruebe mm, mm/min y el cero actual de Estlcam respecto a G54. Use una herramienta por archivo. Pare el husillo antes de montarla y compruebe el cero de la punta en M00.|In Estlcam mm, mm/min und den aktuellen Nullpunkt für G54 prüfen. Ein Werkzeug pro Datei. Spindel vor dem Einsetzen anhalten und bei M00 den Nullpunkt der Werkzeugspitze prüfen.|Verifica mm, mm/min e lo zero attuale di Estlcam rispetto a G54. Usa un utensile per file. Arresta il mandrino prima del montaggio e controlla lo zero della punta a M00.|Vérifiez les unités mm et mm/min et le zéro actif d’Estlcam par rapport à G54. Un outil par fichier. Arrêtez la broche avant le montage et vérifiez le zéro de la pointe à M00.|Проверьте мм, мм/мин и соответствие текущего нуля Estlcam системе G54. Один инструмент на файл. Остановите шпиндель перед установкой и проверьте ноль по вершине инструмента при M00.|mm ve mm/min birimlerini kontrol edin ve Estlcam sıfırını G54 ile karşılaştırın. Her dosyada tek takım kullanın. Takımı takmadan önce iş milini durdurun ve M00 sırasında takım ucunun sıfırını kontrol edin.|Sprawdź mm, mm/min i bieżące zero Estlcam względem G54. Używaj jednego narzędzia na plik. Zatrzymaj wrzeciono przed założeniem narzędzia i sprawdź zero wierzchołka przy M00.',
 grbl:'Use uma ferramenta por arquivo. T não faz a troca no GRBL. Instale a ferramenta com o spindle parado e confira o zero da ponta antes de iniciar.|Use one tool per file. T does not change the tool on GRBL. Fit the tool with the spindle stopped and check the tip zero before starting.|Use una herramienta por archivo. T no cambia la herramienta en GRBL. Móntela con el husillo parado y compruebe el cero de la punta antes de iniciar.|Ein Werkzeug pro Datei. T löst in GRBL keinen Werkzeugwechsel aus. Werkzeug bei stillstehender Spindel einsetzen und vor dem Start den Nullpunkt der Spitze prüfen.|Usa un utensile per file. T non cambia l’utensile in GRBL. Montalo a mandrino fermo e verifica lo zero della punta prima di iniziare.|Un outil par fichier. T ne change pas l’outil sous GRBL. Montez-le avec la broche à l’arrêt et vérifiez le zéro de la pointe avant le démarrage.|Один инструмент на файл. Команда T в GRBL не меняет инструмент. Установите инструмент при остановленном шпинделе и перед пуском проверьте ноль по его вершине.|Her dosyada tek takım kullanın. GRBL üzerinde T komutu takımı değiştirmez. İş mili durmuşken takımı takın ve başlatmadan önce takım ucunun sıfırını kontrol edin.|Używaj jednego narzędzia na plik. T nie wykonuje wymiany w GRBL. Załóż narzędzie przy zatrzymanym wrzecionie i sprawdź zero wierzchołka przed uruchomieniem.',
 lengthTable:'Confira mm, mm/min e a rotina M6. Pare o spindle antes da troca. Confira os comprimentos na tabela e a correspondência de T e H em G43.|Check mm, mm/min and the M6 routine. Stop the spindle before each change. Verify the tool table lengths and matching T and H numbers for G43.|Compruebe mm, mm/min y la rutina M6. Pare el husillo antes de cada cambio. Verifique las longitudes de la tabla y que T y H coincidan en G43.|Einheiten mm und mm/min sowie M6-Ablauf prüfen. Spindel vor jedem Wechsel anhalten. Werkzeuglängen in der Tabelle und übereinstimmende T- und H-Nummern für G43 prüfen.|Verifica mm, mm/min e la procedura M6. Arresta il mandrino prima di ogni cambio. Controlla le lunghezze in tabella e la corrispondenza di T e H per G43.|Vérifiez mm, mm/min et la séquence M6. Arrêtez la broche avant chaque changement. Contrôlez les longueurs dans la table et la correspondance de T et H pour G43.|Проверьте мм, мм/мин и процедуру M6. Останавливайте шпиндель перед каждой сменой. Сверьте длины в таблице и совпадение номеров T и H для G43.|mm ve mm/min birimlerini ve M6 yordamını kontrol edin. Her değişimden önce iş milini durdurun. Takım tablosundaki boyları ve G43 için T ve H numaralarının eşleştiğini doğrulayın.|Sprawdź mm, mm/min i procedurę M6. Zatrzymaj wrzeciono przed wymianą. Sprawdź długości w tabeli oraz zgodność T i H w G43.',
 clearance:'Confira a origem de trabalho e a posição inicial da ferramenta. O Z seguro deve ficar acima da peça e de todos os fixadores.|Verify the work offset and starting tool position. Safe Z must clear the workpiece and all fixtures.|Verifique el origen de trabajo y la posición inicial de la herramienta. La Z de seguridad debe superar la pieza y todas las fijaciones.|Werkstücknullpunkt und Startposition des Werkzeugs prüfen. Die sichere Z-Höhe muss über Werkstück und allen Spannmitteln liegen.|Verificare l’origine di lavoro e la posizione iniziale dell’utensile. La Z di sicurezza deve essere sopra il pezzo e tutti gli staffaggi.|Vérifiez l’origine de travail et la position initiale de l’outil. Le Z de sécurité doit dépasser la pièce et tous les bridages.|Проверьте рабочий ноль и исходное положение инструмента. Безопасная высота Z должна превышать высоту заготовки и всех креплений.|İş parçası sıfırını ve takımın başlangıç konumunu doğrulayın. Güvenli Z, iş parçasının ve tüm bağlama elemanlarının üzerinde olmalıdır.|Sprawdź bazę przedmiotu i pozycję początkową narzędzia. Bezpieczne Z musi leżeć powyżej części i wszystkich mocowań.',
 originalOutput:'O Oficina CAM preserva a saída do CPS e sinaliza comandos que não conseguiu verificar. Falhas de execução e movimentos perigosos detectados bloqueiam a exportação.|Oficina CAM preserves the CPS output and flags commands it could not verify. Execution errors and detected unsafe motion block export.|Oficina CAM conserva la salida del CPS y señala los comandos que no pudo verificar. Los errores de ejecución y movimientos peligrosos detectados bloquean la exportación.|Oficina CAM belässt die CPS-Ausgabe unverändert und meldet ungeprüfte Befehle. Ausführungsfehler und erkannte gefährliche Bewegungen sperren den Export.|Oficina CAM conserva l’output del CPS e segnala i comandi che non ha potuto verificare. Errori di esecuzione e movimenti pericolosi rilevati bloccano l’esportazione.|Oficina CAM préserve la sortie du CPS et signale les commandes qu’il n’a pas pu vérifier. Les erreurs d’exécution et les mouvements dangereux détectés bloquent l’exportation.|Oficina CAM сохраняет вывод CPS без изменений и отмечает непроверенные команды. Ошибки выполнения и обнаруженные опасные перемещения блокируют экспорт.|Oficina CAM, CPS çıktısını korur ve doğrulayamadığı komutları işaretler. Çalıştırma hataları ve tespit edilen tehlikeli hareketler dışa aktarmayı engeller.|Oficina CAM zachowuje wyjście CPS i oznacza polecenia, których nie udało się sprawdzić. Błędy wykonania i wykryte niebezpieczne ruchy blokują eksport.',
 properties:'Propriedades do CPS|CPS properties|Propiedades del CPS|CPS-Eigenschaften|Proprietà CPS|Propriétés CPS|Свойства CPS|CPS özellikleri|Właściwości CPS',
 source:'Código de origem|Source code|Código fuente|Quelltext|Codice sorgente|Code source|Исходный код|Kaynak kod|Kod źródłowy',
 original:'Original .cps|Original .cps|Original .cps|Original .cps|Originale .cps|Original .cps|Исходный .cps|Özgün .cps|Oryginał .cps',
 originalHint:'O .cps original é somente leitura. Exporte o .ofpost para incluir as propriedades editadas.|The original .cps is read-only. Export the .ofpost to include edited properties.|El .cps original es de solo lectura. Exporte el .ofpost para incluir los ajustes.|Die ursprüngliche .cps-Datei ist schreibgeschützt. Geänderte Eigenschaften werden mit .ofpost exportiert.|Il .cps originale è di sola lettura. Esporta il file .ofpost per includere le modifiche.|Le .cps original est en lecture seule. Exportez le .ofpost pour conserver les modifications.|Исходный .cps доступен только для чтения. Для сохранения изменений экспортируйте .ofpost.|Özgün .cps dosyası salt okunurdur. Değiştirilen özellikleri de eklemek için .ofpost dosyasını dışa aktarın.|Oryginalny plik .cps jest tylko do odczytu. Wyeksportuj .ofpost, aby uwzględnić edytowane właściwości.',
 limits:'CPS experimental · G21 e G90, arcos XY com IJ incremental e furação por movimentos explícitos. O eixo A exige funções compatíveis. Confira as macros no controlador.|Experimental CPS · G21 and G90, XY arcs with incremental IJ and drilling with explicit moves. Axis A requires supported callbacks. Review macros on the controller.|CPS experimental · G21 y G90, arcos XY con IJ incremental y taladrado con movimientos explícitos. El eje A requiere funciones compatibles. Revise las macros en el controlador.|CPS experimentell · G21 und G90, XY-Bögen mit inkrementellem IJ und Bohren mit Einzelbewegungen. Die A-Achse erfordert kompatible Funktionen. Makros an der Steuerung prüfen.|CPS sperimentale · G21 e G90, archi XY con IJ incrementale e foratura con movimenti espliciti. L’asse A richiede funzioni compatibili. Controlla le macro sul controllo CNC.|CPS expérimental · G21 et G90, arcs XY avec IJ incrémental et perçage par mouvements explicites. L’axe A exige des fonctions compatibles. Vérifiez les macros sur le contrôleur.|Экспериментальный CPS · G21 и G90, дуги XY с относительными IJ, сверление отдельными движениями. Ось A требует совместимых функций. Проверьте макросы на контроллере.|Deneysel CPS · G21 ve G90, artımsal IJ ile XY yayları ve tek tek hareketlerle delik delme. A ekseni için uyumlu geri çağırma işlevleri gerekir. Makroları kontrol ünitesinde inceleyin.|Eksperymentalny CPS · G21 i G90, łuki XY z przyrostowym IJ i wiercenie ruchami jawnymi. Oś A wymaga zgodnych funkcji. Sprawdź makra w sterowniku.',
 verify:'Confira o programa e as trocas no controlador antes de usinar. A prévia verifica apenas o exemplo selecionado.|Check the program and tool changes on the controller before machining. The preview checks only the selected sample.|Compruebe el programa y los cambios en el controlador antes de mecanizar. La vista previa solo verifica el ejemplo seleccionado.|Programm und Werkzeugwechsel vor der Bearbeitung an der Steuerung prüfen. Die Vorschau prüft nur das gewählte Beispiel.|Verifica programma e cambi utensile sul controllo prima di lavorare. L’anteprima verifica solo l’esempio selezionato.|Vérifiez le programme et les changements d’outil sur le contrôleur avant usinage. L’aperçu vérifie uniquement l’exemple choisi.|Перед обработкой проверьте программу и смены инструмента на контроллере. Предпросмотр проверяет только выбранный пример.|İşlemeden önce programı ve takım değişimlerini kontrol ünitesinde doğrulayın. Önizleme yalnızca seçilen örneği denetler.|Przed obróbką sprawdź program i wymiany w sterowniku. Podgląd sprawdza tylko wybrany przykład.',
 diagnostics:'Avisos de compatibilidade|Compatibility warnings|Avisos de compatibilidad|Kompatibilitätshinweise|Avvisi di compatibilità|Avertissements de compatibilité|Предупреждения о совместимости|Uyumluluk uyarıları|Ostrzeżenia o zgodności',
 unsupported:'Confira o arquivo CPS e os recursos compatíveis.|Check the CPS file and supported features.|Revise el archivo CPS y las funciones admitidas.|CPS-Datei und unterstützte Funktionen prüfen.|Controlla il file CPS e le funzioni supportate.|Vérifiez le fichier CPS et les fonctions prises en charge.|Проверьте файл CPS и поддерживаемые функции.|CPS dosyasını ve desteklenen özellikleri kontrol edin.|Sprawdź plik CPS i obsługiwane funkcje.',
 empty:'O script não declarou propriedades editáveis.|This script declares no editable properties.|Este script no declara propiedades editables.|Das Skript enthält keine bearbeitbaren Eigenschaften.|Lo script non dichiara proprietà modificabili.|Ce script ne déclare aucune propriété modifiable.|Скрипт не объявляет редактируемых свойств.|Bu betik düzenlenebilir özellik tanımlamamış.|Skrypt nie zadeklarował właściwości do edycji.',
 run:'Executar exemplo|Run sample|Ejecutar ejemplo|Beispiel ausführen|Esegui esempio|Exécuter l’exemple|Запустить пример|Örneği çalıştır|Uruchom przykład',
 paused:'Prévia em pausa. Revise o código antes de testar o exemplo no ambiente isolado local.|Preview paused. Review the source before running the sample in the local sandbox.|Vista previa en pausa. Revise el código antes de ejecutar el ejemplo en el entorno local aislado.|Vorschau pausiert. Prüfen Sie den Code, bevor Sie das Beispiel in der lokalen Sandbox ausführen.|Anteprima in pausa. Verifica il codice prima di eseguire l’esempio nell’ambiente locale isolato.|Aperçu en pause. Vérifiez le code avant d’exécuter l’exemple en environnement local isolé.|Предпросмотр приостановлен. Проверьте код перед запуском примера в изолированной локальной среде.|Önizleme duraklatıldı. Örneği yalıtılmış yerel ortamda çalıştırmadan önce kaynak kodu inceleyin.|Podgląd wstrzymany. Sprawdź kod przed przetestowaniem przykładu w lokalnym środowisku izolowanym.',
 drill:'Furação|Drilling|Taladrado|Bohren|Foratura|Perçage|Сверление|Delik delme|Wiercenie',
 invalid:'Escolha um .cps UTF-8 de até 512 KiB ou um .ofpost compatível.|Choose a UTF-8 .cps up to 512 KiB or a compatible .ofpost.|Elija un .cps UTF-8 de hasta 512 KiB o un .ofpost compatible.|Eine UTF-8-.cps-Datei bis 512 KiB oder eine kompatible .ofpost-Datei wählen.|Scegli un .cps UTF-8 fino a 512 KiB o un .ofpost compatibile.|Choisissez un .cps UTF-8 de 512 Kio maximum ou un .ofpost compatible.|Выберите .cps в UTF-8 до 512 КиБ или совместимый .ofpost.|En fazla 512 KiB boyutunda UTF-8 kodlu bir .cps veya uyumlu bir .ofpost dosyası seçin.|Wybierz plik .cps UTF-8 o rozmiarze do 512 KiB lub zgodny plik .ofpost.',
 loading:'Verificando o CPS localmente…|Checking the CPS locally…|Verificando el CPS localmente…|CPS wird lokal geprüft…|Verifica locale del CPS…|Vérification locale du CPS…|Локальная проверка CPS…|CPS yerel olarak denetleniyor…|Lokalne sprawdzanie CPS…'
};
export function cpsEditorText(language){
 const column=['pt','en','es','de','it','fr','ru','tr','pl'].indexOf(language);
 return key=>copy[key].split('|')[column<0?1:column];
}

function machineText(dialect,translate){
 return translate(dialect==='estlcam'||dialect==='grbl'?dialect:'lengthTable')+' '+translate('clearance');
}
function inUnits(text,unit){
 if(unit!=='in')return text;
 return text.replace(/(?<!\p{L})(mm|мм)(?!\p{L})/gu,'in').replaceAll('G21','G20');
}
export function cpsMachineNotice(profile,language,outputUnit){
 const dialect=profile?.cps?.dialect;
 if(!Object.hasOwn(dialectNames,dialect))return '';
 const translate=cpsEditorText(language);
 return dialectNames[dialect]+' · XYZ · '+inUnits(machineText(dialect,translate),outputUnit);
}

function createElements(doc){
 return (tag,text,cls)=>{
  const node=doc.createElement(tag);
  if(text!==undefined)node.textContent=text;
  if(cls)node.className=cls;
  return node;
 };
}

// Advisory text is independent of the NC output. Only the verifier decides
// whether a file can be generated. A report never requests authorization.
export function cpsReportNode(doc,report,language){
 if(!report)return null;
 const {dialect,method,safeZ,workOffset,tools,parkZ,parkXY}=report;
 const unit=report.outputUnit==='in'?'in':'mm',distance=n=>unit==='in'?Number((n/25.4).toFixed(9)):n;
 const requirements=Array.isArray(report.requirements)?report.requirements:[];
 const warnings=Array.isArray(report.warnings)?report.warnings:[];
 if(!requirements.length&&!warnings.length)return null;
 const t=cpsEditorText(language),make=createElements(doc);
 const card=make('div',undefined,'cps-advisory');
 card.dataset.i18nSkip='';
 const clean=value=>typeof value==='string'?value.replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g,' ').trim().slice(0,200):'';
 const label=Object.hasOwn(dialectNames,dialect)?dialectNames[dialect]:t('strict');
 const heading=make('strong',t('title')+' · '+label);
 const body=make('details'),summary=make('summary',t('review'));
 const list=make('ul');
 card.append(heading);
 const live=method==='G28'&&dialect==='grbl'&&requirements.includes('parking');
 if(live){
  const note=make('div',t('liveReturn'),'pe-live-return');
  note.dataset.cpsRequirement='parking';
  card.append(note);
 }
 if(warnings.length){
  const pause=dialect==='estlcam'&&warnings.some(item=>item?.kind==='tool');
  if(pause)card.append(make('div',t('estPause'),'pe-live-return'));
  else if(warnings.some(item=>item?.kind!=='script'))card.append(make('div',t('unverified')));
  const limit=8;
  for(const warning of warnings.slice(0,limit)){
   const kind=['tool','return','mode','macro','spindle','script'].includes(warning?.kind)?warning.kind:'dialect';
   const line=Number.isSafeInteger(warning?.line)&&warning.line>0?t('line')+' '+warning.line:'CPS';
   const code=clean(warning?.code);
   const item=make('li'),lead=make('code',line+(code?' · '+code:''));
   item.dataset.cpsWarning=kind;
   item.append(lead);
   if(kind!=='script'&&!(kind==='tool'&&pause))item.append(' '+t('warn_'+kind));
   list.append(item);
  }
  if(warnings.length>limit)list.append(make('li',t('more')+' · '+(warnings.length-limit)));
 }else if(!live)card.append(make('div',t('external')));
 const axes=[];
 if(method==='G53'||method==='G28'){
  if(Number.isFinite(parkZ))axes.push('Z'+distance(parkZ));
  if(method==='G53'&&Number.isFinite(parkXY?.x)&&Number.isFinite(parkXY?.y))axes.push('X'+distance(parkXY.x)+' Y'+distance(parkXY.y));
 }
 const info=[method==='clearanceHeight'?retractText('clearance',language):clean(method),
  clean(workOffset),Number.isFinite(safeZ)?retractText('safe',language)+' '+distance(safeZ)+' '+unit:'',
  Array.isArray(tools)?tools.slice(0,20).filter(Number.isInteger).map(n=>'T'+n).join(', '):''].filter(Boolean);
 body.append(summary);
 if(info.length)body.append(make('div',info.join(' · '),'cps-report-data'));
 if(axes.length)body.append(make('div',t(method==='G28'?'configuredZ':'machineReturn')+' · '+axes.join(' ')+' '+unit,'cps-report-data'));
 const change=dialect==='estlcam'?'M00':requirements.includes('table')?'M6':'';
 for(const key of ['clearance','spindle','modes','table','reference','parking']){
  if(!requirements.includes(key)||live&&key==='parking')continue;
  let text=t('check_'+key);
  if(key==='spindle'&&dialect==='grbl')text=t('grbl');
  if(key==='clearance')text=text.replace('{after}',change?t('afterChange').replace('{code}',change):'');
  if(key==='modes')text=text.replace('{continuous}',change==='M6'?' (G64)':'');
  if(method==='G28'&&key==='reference')text+=' '+t('storedAxes');
  const item=make('li',inUnits(text,unit));
  item.dataset.cpsRequirement=key;
  list.append(item);
 }
 if(list.childElementCount)body.append(list);
 card.append(body);
 return card;
}

export function showCpsReport(doc,report,language){
 const host=doc.getElementById('cps-report'),node=cpsReportNode(doc,report,language);
 if(host){
  host.replaceChildren();
  host.hidden=!node;
  if(node)host.append(node);
 }
 return node;
}

export function cpsEditorFields(container,cps,tab,update,translate,changeDialect){
 const make=createElements(container.ownerDocument);
 const note=make('div',undefined,'pe-box pe-cps-info');
 const dialect=cps.dialect,settings=dialect?cpsDialectSettings(dialect):{};
 const heading=make('div',undefined,'pe-dialect');
 if(tab==='general'){
  const label=make('label',translate('dialect')),select=make('select');
  select.id='ofpost-cps-dialect';
  for(const [value,name] of Object.entries({strict:translate('strict'),...dialectNames})){
   const option=make('option',value==='strict'?name:name+' · XYZ');
   option.disabled=!matchesSettings(cps.properties,value);
   option.value=value;select.append(option);
  }
  select.value=dialect??'strict';
  select.onchange=()=>{if(!changeDialect(select.value))select.value=dialect??'strict';};
  label.append(select);heading.append(label);
 }else if(dialect){
  heading.append(make('h3',translate('dialect')+' · '+dialectNames[dialect]+' · XYZ'));
 }
 if(heading.childElementCount)note.append(heading);
 if(cps.inch)note.append(make('p','mm · G21 / in · G20 (XYZ)','pe-guidance'));
 if(dialect){
  const notice=machineText(dialect,translate);
  note.append(make('p',cps.inch?notice.replace(/(?<!\p{L})(mm|мм)(\/(?:min|мин))?(?!\p{L})/gu,(_,u,m='')=>u+m+' / in'+m):notice,'pe-warning'));
  if(tab==='general')note.append(make('p',translate('preset')+' '+translate('originalOutput'),'pe-guidance'));
 }else note.append(make('p',translate('limits').replace('G21',cps.inch?'G21 / G20 (XYZ)':'G21')+' '+translate('originalOutput'),'pe-guidance'));
 if(cps.warnings.length){
  const list=make('ul');
  for(const warning of cps.warnings)list.append(make('li',warning==='Drilling cycles expanded to motion records'?translate('drillMoves'):warning));
  note.append(make('h3',translate('diagnostics')),list);
 }
 container.append(note);
 if(tab==='source'){
  const source=make('textarea',undefined,'pe-code pe-source');
  source.readOnly=true;source.spellcheck=false;source.value=cps.source;
  source.setAttribute('aria-label',translate('source'));
  container.append(make('p',translate('originalHint')),source);
 }
 if(tab!=='properties')return;
 const box=make('div',undefined,'pe-box');
 box.append(make('h3',translate('properties')+' · '+cps.properties.length));
 if(!cps.properties.length)box.append(make('p',translate('empty')));
 for(const prop of cps.properties){
  const check=prop.type==='boolean',number=['integer','number'].includes(prop.type);
  const field=make('label',undefined,'pe-cps-property');
  const text=make('span',(prop.title||prop.id)+(prop.measure==='feed'?' · mm/min':prop.measure==='spatial'?' · mm':''));
  if(prop.description)text.append(make('small',prop.description));
  const input=make(prop.type==='enum'?'select':'input');
  input.dataset.cpsProperty=prop.id;
  const current=cps.values[prop.id];
  if(prop.type==='enum'){
   // The HTML option value is always a string. Preserve numeric IDs.
   for(const [index,item] of prop.values.entries()){
    const option=make('option',item.title||String(item.id));
    option.value=String(index);option.selected=item.id===current;
    input.append(option);
   }
  }else if(check){
   input.type='checkbox';input.checked=current;
  }else{
   if(number){input.type='number';input.step=prop.type==='integer'?'1':'any';}
   else{input.type='text';input.autocomplete='off';input.spellcheck=false;}
   input.value=current;
  }
  if(Object.hasOwn(settings,prop.id)){
   input.disabled=true;field.title=translate('locked');
  }
  input.oninput=()=>{
   if(input.disabled)return;
   const value=check?input.checked:number?input.valueAsNumber:
    prop.type==='enum'?prop.values[input.selectedIndex].id:input.value;
   update(prop.id,value);
  };
  field.append(text,input);
  box.append(field);
 }
 container.append(box);
}
