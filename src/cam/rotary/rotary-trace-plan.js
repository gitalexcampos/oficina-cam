// Mach3 cylindrical Trace and rotary finishing. Only rounded G54 moves feed
// collision check, the timeline and the post. Never send this to the XYZ post.
const messages={
 assembly:["Cadastre placa, castanhas, haste e porta-ferramenta reais e confira o comprimento de corte. A continuidade do material no volume simulado não comprova resistência mecânica.","Define the actual chuck, jaws, shank and holder and check the flute length. Connected stock in the simulation does not prove mechanical strength.","Defina el plato, las garras, el mango y el portaherramientas reales y compruebe la longitud de corte. La continuidad del material simulado no demuestra su resistencia.","Erfassen Sie Futter, Spannbacken, Schaft und Halter mit realen Maßen und prüfen Sie die Schneidenlänge. Durchgehendes Material in der Simulation belegt keine Festigkeit.","Definire autocentrante, griffe, gambo e portautensile reali e verificare la lunghezza di taglio. La continuità del materiale simulato non prova la resistenza meccanica.","Renseignez les dimensions réelles du mandrin, des mors, de la queue et du porte-outil et vérifiez la longueur de coupe. La continuité du brut simulé ne prouve pas sa résistance.","Задайте фактические размеры патрона, кулачков, хвостовика и держателя и проверьте длину резания. Непрерывность материала в симуляции не доказывает его прочность.","Ayna, çeneler, sap ve tutucunun gerçek ölçülerini girin ve kesici boyunu kontrol edin. Simülasyonda malzemenin kesintisiz olması dayanımı kanıtlamaz.","Wprowadź rzeczywiste wymiary uchwytu, szczęk, chwytu i oprawki oraz sprawdź długość ostrza. Ciągłość materiału w symulacji nie potwierdza wytrzymałości.","請輸入實際的夾頭、夾爪、刀柄及刀把尺寸並檢查刃長。模擬中材料連通不代表強度足夠。"],
 support:["Não foi possível confirmar a ligação do material entre os apoios. Reduza a profundidade ou reveja as posições.","Cannot verify a material bridge between supports. Reduce depth or review the indexed positions.","No se pudo verificar la continuidad del material entre apoyos. Reduzca la profundidad o revise las posiciones.","Keine durchgehende Materialverbindung zwischen den Auflagen bestätigt. Tiefe verringern oder Positionen prüfen.","Continuità del materiale tra i supporti non verificata. Ridurre la profondità o controllare le posizioni.","Continuité de matière entre les appuis non vérifiée. Réduisez la profondeur ou vérifiez les positions.","Связность материала между опорами не подтверждена. Уменьшите глубину или проверьте положения.","Destekler arasında malzeme sürekliliği doğrulanamadı. Derinliği azaltın veya konumları inceleyin.","Nie potwierdzono ciągłości materiału między podporami. Zmniejsz głębokość lub sprawdź pozycje.","無法確認支撐點間的材料連通性。請減少深度或檢查分度位置。"],
 sides:["Confira os limites esquerdo e direito em Alturas. A fresa deve caber no trecho de corte. Recalcule o percurso.","Check the left and right limits in Heights. The cutter must fit the cutting span. Recalculate the path.","Revise los límites izquierdo y derecho en Alturas. La fresa debe caber en el tramo de corte. Recalcule la trayectoria.","Linke und rechte Grenze unter Höhen prüfen. Der Fräser muss in den Bearbeitungsbereich passen. Bahn neu berechnen.","Controlla i limiti sinistro e destro in Altezze. La fresa deve rientrare nella zona di taglio. Ricalcola il percorso.","Vérifiez les limites gauche et droite dans Hauteurs. La fraise doit tenir dans la zone de coupe. Recalculez le parcours.","Проверьте левую и правую границы на вкладке «Высоты». Фреза должна помещаться в зоне резания. Пересчитайте траекторию.","Yükseklikler sekmesinde sol ve sağ sınırları kontrol edin. Kesici kesim aralığına sığmalıdır. Takım yolunu yeniden hesaplayın.","Sprawdź lewą i prawą granicę w sekcji Wysokości. Frez musi mieścić się w odcinku skrawania. Przelicz ścieżkę narzędzia ponownie.","請在「高度」中檢查左右界限。切削範圍必須容得下銑刀。請重新計算刀具路徑。"],
 regions:['Confira os limites em X e A das regiões rotativas. Recalcule a operação.','Check the X and A limits of the rotary regions. Recalculate the operation.','Revise los límites X y A de las regiones rotativas. Vuelva a calcular la operación.','X- und A-Grenzen der Rotationsbereiche prüfen und Vorgang neu berechnen.','Verificare i limiti X e A delle regioni rotative e ricalcolare l’operazione.','Vérifiez les limites X et A des zones rotatives et recalculez l’opération.',"Проверьте границы областей по X и A на поворотной оси. Пересчитайте операцию.","Döner işleme bölgelerinin X ve A sınırlarını kontrol edin. Operasyonu yeniden hesaplayın.","Sprawdź granice w X i A obszarów obrotowych. Przelicz operację ponownie.",'請檢查旋轉區域的 X 與 A 界限。請重新計算作業。'],
 overlap:['Há regiões rotativas sobrepostas na mesma operação. Separe as regiões.','Rotary regions overlap in this operation. Separate the regions.','Hay regiones rotativas superpuestas en esta operación. Separe las regiones.','Rotationsbereiche in diesem Vorgang überlappen sich. Bereiche trennen.','Le regioni rotative si sovrappongono nella stessa operazione. Separare le regioni.','Des zones rotatives se chevauchent dans cette opération. Séparez-les.',"Области обработки на поворотной оси перекрываются. Разделите их.","Bu operasyondaki döner işleme bölgeleri çakışıyor. Bölgeleri ayırın.","W tej samej operacji obszary obrotowe nakładają się. Rozdziel obszary.",'此作業中的旋轉區域互相重疊。請將區域分開。'],
 sectorSpiral:['A espiral exige uma volta completa de 360°. Para setores, use passadas circulares ou longitudinais.','Spiral requires a full 360° turn. Use circular or longitudinal passes for sectors.','La espiral requiere una vuelta completa de 360°. Use pasadas circulares o longitudinales para sectores.','Die Spirale erfordert eine volle Umdrehung von 360°. Für Sektoren Kreis- oder Längsbahnen wählen.','La spirale richiede un giro completo di 360°. Per i settori usare passate circolari o longitudinali.','La spirale exige un tour complet de 360°. Utilisez des passes circulaires ou longitudinales pour les secteurs.',"Для спирали нужен полный оборот 360°. Для секторов используйте круговые или продольные проходы.","Spiral için 360° tam tur gerekir. Sektörlerde dairesel veya boyuna pasolar kullanın.","Spirala wymaga pełnego obrotu 360°. Dla wycinków użyj przejść obwodowych lub wzdłużnych.",'螺旋需要完整的 360° 一圈。扇形區請使用圓周或縱向刀次。'],
 regionPath:['A fresa ultrapassa a região rotativa. Confira a seleção e recalcule.','The cutter extends outside the rotary region. Check the selection and recalculate.','La fresa sobrepasa la región rotativa. Revise la selección y vuelva a calcular.','Der Fräser überschreitet den Rotationsbereich. Auswahl prüfen und neu berechnen.','La fresa esce dalla regione rotativa. Verificare la selezione e ricalcolare.','La fraise sort de la zone rotative. Vérifiez la sélection et recalculez.',"Фреза выходит за границы области на поворотной оси. Проверьте выбор и пересчитайте операцию.","Kesici döner işleme bölgesinin dışına taşıyor. Seçimi kontrol edip yeniden hesaplayın.","Frez wykracza poza obszar obrotowy. Sprawdź wybór i przelicz ponownie.",'銑刀超出旋轉區域。請檢查選取範圍並重新計算。'],
 regionTravel:['A passada inteira não cabe no curso de A. Confira os limites da máquina e o setor.','The entire pass must fit within A travel. Check the machine limits and sector.','La pasada completa debe caber en el recorrido de A. Revise los límites de la máquina y el sector.','Die gesamte Bahn muss in den A-Verfahrweg passen. Maschinenlimits und Sektor prüfen.','La passata intera deve rientrare nella corsa di A. Controllare i limiti della macchina e il settore.','La passe entière doit tenir dans la course de A. Vérifiez les limites de la machine et le secteur.',"Весь проход должен укладываться в диапазон хода A. Проверьте ограничения станка и сектор.","Pasonun tamamı A ekseni hareket sınırlarında kalmalıdır. Tezgâh sınırlarını ve sektörü kontrol edin.","Całe przejście nie mieści się w przejeździe A. Sprawdź limity maszyny i wycinek.",'整個刀次必須在 A 軸行程內。請檢查機台行程限制與扇形區。'],
 roughTool:['Use uma fresa de topo reto ou esférica com corte útil suficiente.','Use a flat or ball end mill with enough cutting length.','Use una fresa plana o esférica con suficiente longitud de corte.','Flach- oder Kugelfräser mit ausreichender Schneidenlänge verwenden.','Usare una fresa piana o sferica con taglio utile sufficiente.','Utilisez une fraise plate ou boule avec une longueur taillée suffisante.',"Используйте фрезу с плоским торцом или сферическую фрезу с достаточной длиной режущей части.","Yeterli kesme boyuna sahip düz veya küresel uçlu bir parmak freze kullanın.","Użyj frezu walcowo-czołowego lub kulowego o wystarczającej długości części skrawającej.",'請使用刃長足夠的平刀或球刀。'],
 stock:['Recalcule e inclua todas as operações anteriores de desbaste na ordem original.','Recalculate and include all previous roughing operations in their original order.','Recalcule e incluya todas las operaciones de desbaste previas en su orden original.','Alle vorigen Schruppvorgänge in der ursprünglichen Reihenfolge neu berechnen und auswählen.','Ricalcolare e includere tutte le sgrossature precedenti nel loro ordine originale.','Recalculez et incluez toutes les ébauches précédentes dans leur ordre initial.',"Пересчитайте и включите все предыдущие черновые операции в исходном порядке.","Önceki tüm kaba işleme operasyonlarını yeniden hesaplayın ve özgün sıralarıyla ekleyin.","Przelicz ponownie i uwzględnij wszystkie wcześniejsze operacje obróbki zgrubnej w pierwotnej kolejności.",'請重新計算，並依原始順序納入所有先前的粗加工作業。'],
 prepared:['Confirme que a peça já foi desbastada antes do acabamento rotativo.','Confirm that the part has already been roughed before rotary finishing.','Confirme que la pieza ya se ha desbastado antes del acabado rotativo.','Bestätigen Sie vor dem Drehachs-Schlichten, dass das Werkstück bereits geschruppt wurde.','Confermare che il pezzo sia già stato sgrossato prima della finitura rotativa.','Confirmez que la pièce est déjà ébauchée avant la finition rotative.',"Перед ротационной чистовой обработкой подтвердите, что деталь уже обработана начерно.","Döner finişten önce parçanın kaba işlemesinin yapıldığını onaylayın.","Potwierdź, że część została obrobiona zgrubnie przed obrotową obróbką wykańczającą.",'旋轉精加工前，請確認工件已完成粗加工。'],
 spiral:['A espiral exige rotação contínua de A. Confira a máquina ou escolha outra estratégia.','Spiral requires continuous A rotation. Check the machine or choose another strategy.','La espiral requiere rotación continua de A. Revise la máquina o cambie de estrategia.','Die Spirale erfordert eine kontinuierliche A-Drehung. Maschine prüfen oder andere Strategie wählen.','La spirale richiede la rotazione continua di A. Controllare la macchina o cambiare strategia.','La spirale exige une rotation continue de A. Vérifiez la machine ou changez de stratégie.',"Для спирали нужно непрерывное вращение A. Проверьте станок или выберите другую стратегию.","Spiral için sürekli A ekseni dönüşü gerekir. Tezgâhı kontrol edin veya başka bir strateji seçin.","Spirala wymaga ciągłego obrotu A. Sprawdź maszynę lub wybierz inną strategię.",'螺旋需要 A 軸連續旋轉。請檢查機台或選擇其他策略。'],
 finishSetup:['Use somente acabamentos rotativos da mesma peça e montagem.','Use only rotary finishing operations on the same part and setup.','Use solo acabados rotativos de la misma pieza y montaje.','Nur Drehachs-Schlichtbahnen am selben Teil in derselben Aufspannung verwenden.','Usare solo finiture rotative sullo stesso pezzo e staffaggio.','Utilisez uniquement des finitions rotatives de la même pièce et du même montage.',"Используйте только операции ротационной чистовой обработки одной детали в одной установке.","Yalnızca aynı parçaya ve kuruluma ait döner finiş operasyonları kullanın.","Używaj tylko obrotowych obróbek wykańczających tej samej części i ustawienia.",'請只使用同一工件、同一加工設定的旋轉精加工作業。'],
 finishPath:['Percurso rotativo inválido ou fora do cilindro. Confira a montagem e recalcule.','Invalid rotary path or point outside cylinder. Check the setup and recalculate.','Recorrido rotativo no válido o fuera del cilindro. Revise el montaje y recalcule.','Ungültige Drehachsbahn oder Punkt außerhalb des Zylinders. Aufspannung prüfen und neu berechnen.','Percorso rotativo non valido o fuori dal cilindro. Controllare lo staffaggio e ricalcolare.','Parcours rotatif non valide ou hors du cylindre. Vérifiez le montage et recalculez.',"Недопустимая ротационная траектория или точка за пределами цилиндра. Проверьте установку и пересчитайте операцию.","Döner takım yolu geçersiz veya nokta silindir dışında. Kurulumu kontrol edip yeniden hesaplayın.","Ścieżka obrotowa nieprawidłowa lub poza walcem. Sprawdź ustawienie i przelicz ponownie.",'旋轉刀具路徑無效，或有點位於圓柱外。請檢查加工設定並重新計算。'],
 finishTool:['Use uma fresa esférica ou cônica esférica e confira as dimensões de corte.','Use a ball or tapered ball end mill and check its cutting dimensions.','Utilice una fresa esférica o cónica de punta esférica y compruebe sus dimensiones de corte.','Kugelfräser oder konischen Kugelfräser verwenden und Schneidenmaße prüfen.','Usare una fresa sferica o conica a punta sferica e controllare le dimensioni di taglio.','Utilisez une fraise boule ou conique à bout sphérique et vérifiez ses dimensions de coupe.',"Используйте сферическую или коническую сферическую фрезу и проверьте размеры режущей части.","Küresel uçlu freze veya küresel uçlu konik freze kullanın ve kesme ölçülerini kontrol edin.","Użyj frezu kulowego lub stożkowego kulowego i sprawdź wymiary części skrawającej.",'請使用球刀或錐度球刀，並檢查其切削尺寸。'],
 finishLarge:['O acabamento excede 500 mil movimentos. Aumente o passo ou a tolerância.','Finishing exceeds 500,000 moves. Increase the stepover or tolerance.','El acabado supera 500 000 movimientos. Aumente el paso o la tolerancia.','Über 500 000 Bewegungen. Bahnabstand oder Toleranz erhöhen.','Oltre 500.000 movimenti. Aumentare il passo o la tolleranza.','Plus de 500 000 mouvements. Augmentez le pas ou la tolérance.',"Более 500 000 перемещений при чистовой обработке. Увеличьте поперечный шаг или допуск.","Finiş 500.000 hareket sınırını aşıyor. Yanal adımı veya toleransı artırın.","Obróbka wykańczająca przekracza 500 tysięcy ruchów. Zwiększ krok lub tolerancję.",'精加工超過 500,000 個移動。請加大側向步距或公差。'],
 finishTravel:['A excede o limite de 10 milhões de graus. Aumente o passo.','A exceeds the limit of 10 million degrees. Increase the stepover.','A supera el límite de 10 millones de grados. Aumente el paso.','A überschreitet 10 Millionen Grad. Bahnabstand erhöhen.','A supera 10 milioni di gradi. Aumentare il passo.','A dépasse la limite de 10 millions de degrés. Augmentez le pas.',"Угол A превышает предел в 10 миллионов градусов. Увеличьте поперечный шаг.","A ekseni 10 milyon derece sınırını aşıyor. Yanal adımı artırın.","A przekracza limit 10 milionów stopni. Zwiększ krok.",'A 軸超過 1,000 萬度的上限。請加大側向步距。'],
 machine:['Aplique uma máquina com o eixo A paralelo a X.','Apply a machine with an A axis parallel to X.','Aplique una máquina con eje A paralelo a X.','Maschine mit A-Achse parallel zu X anwenden.','Applicare una macchina con asse A parallelo a X.','Appliquez une machine avec axe A parallèle à X.',"Примените станок с осью A, параллельной X.","A ekseni X’e paralel olan bir tezgâh seçip uygulayın.","Zastosuj maszynę z osią A równoległą do X.",'請套用 A 軸平行於 X 的機台。'],
 setup:['Confira o diâmetro, o comprimento e a folga do cilindro.','Check cylinder diameter, length and clearance.','Revise diámetro, longitud y holgura del cilindro.','Zylinderdurchmesser, Länge und Abstand prüfen.','Verificare diametro, lunghezza e distanza del cilindro.','Vérifiez le diamètre, la longueur et le dégagement du cylindre.',"Проверьте диаметр цилиндра, длину и зазор.","Silindirin çapını, uzunluğunu ve emniyet mesafesini kontrol edin.","Sprawdź średnicę, długość i prześwit walca.",'請檢查圓柱直徑、長度與間隙。'],
 mixed:['Selecione somente traços cilíndricos da mesma montagem.','Select only cylindrical traces from the same setup.','Seleccione solo trazos cilíndricos del mismo montaje.','Nur zylindrische Gravuren derselben Aufspannung auswählen.','Selezionare solo tracce cilindriche dello stesso staffaggio.','Sélectionnez uniquement des tracés cylindriques du même montage.',"Выберите только операции гравировки по цилиндру из одной установки.","Yalnızca aynı kurulumdaki silindirik çizgi kazıma operasyonlarını seçin.","Wybierz tylko kreski walcowe z tego samego ustawienia.",'請只選取同一加工設定中的圓柱沿線加工作業。'],
 tool:['Confira a ferramenta, os avanços e a rotação do spindle.','Check the tool, feeds and spindle speed.','Revise la herramienta, los avances y las revoluciones.','Werkzeug, Vorschübe und Drehzahl prüfen.','Controllare utensile, avanzamenti e giri mandrino.','Vérifiez l’outil, les avances et la vitesse de broche.',"Проверьте инструмент, подачи и частоту вращения шпинделя.","Takımı, ilerlemeleri ve iş mili devrini kontrol edin.","Sprawdź narzędzie, posuwy i obroty wrzeciona.",'請檢查刀具、進給與主軸轉速。'],
 depth:['A profundidade deve caber no corte útil e ser menor que o raio da peça.','Depth must fit the cutting length and be less than the stock radius.','La profundidad debe caber en la longitud de corte y ser inferior al radio del bloque.','Tiefe auf Schneidenlänge und unter den Rohteilradius begrenzen.','La profondità deve rientrare nella lunghezza utile ed essere minore del raggio del grezzo.','La profondeur doit respecter la longueur utile et rester inférieure au rayon du brut.',"Глубина не должна превышать длину режущей части и должна быть меньше радиуса заготовки.","Derinlik, kesme boyunu aşmamalı ve kütük yarıçapından küçük olmalıdır.","Głębokość musi mieścić się w długości części skrawającej i być mniejsza niż promień części.",'深度必須在刃長範圍內，且小於素材半徑。'],
 outside:['O sulco ultrapassa a extremidade do cilindro. Ajuste X ou aumente o comprimento.','The groove extends past a cylinder end. Adjust X or increase the length.','La ranura excede el extremo del cilindro. Ajuste X o aumente la longitud.','Nut überragt das Zylinderende. X anpassen oder Länge vergrößern.','Il solco supera il bordo del cilindro. Regolare X o aumentare la lunghezza.','La rainure dépasse du cylindre. Ajustez X ou augmentez la longueur.',"Канавка выходит за торец цилиндра. Измените X или увеличьте длину.","Kanal silindir ucunu aşıyor. X değerini ayarlayın veya uzunluğu artırın.","Rowek wykracza poza koniec walca. Dopasuj X lub zwiększ długość.",'溝槽超出圓柱端部。請調整 X 或加大長度。'],
 wrap:['A altura selecionada excede uma volta do cilindro.','The selected height exceeds one full turn of the cylinder.','La altura seleccionada supera una vuelta del cilindro.','Auswahlhöhe überschreitet einen Zylinderumfang.','L’altezza selezionata supera un giro del cilindro.','La hauteur sélectionnée dépasse un tour de cylindre.',"Выбранная высота превышает длину одного полного оборота цилиндра.","Seçili yükseklik silindirin bir tam turunu aşıyor.","Wybrana wysokość przekracza jeden obrót walca.",'所選高度超過圓柱一整圈。'],
 invalid:['Percurso cilíndrico inválido. Recalcule o Trace.','Invalid cylindrical path. Recalculate Trace.','Trayectoria cilíndrica no válida. Vuelva a calcular Trace.','Ungültige Zylinderbahn. Gravur neu berechnen.','Percorso cilindrico non valido. Ricalcolare la traccia.','Parcours cylindrique invalide. Recalculez le tracé.',"Недопустимая траектория на цилиндре. Пересчитайте гравировку по линии.","Geçersiz silindirik takım yolu. Çizgi Kazıma operasyonunu yeniden hesaplayın.","Nieprawidłowa ścieżka walcowa. Przelicz ponownie grawerowanie po linii.",'圓柱刀具路徑無效。請重新計算沿線加工。'],
 small:['O traço é menor que a precisão do código. Aumente a escala.','A stroke is below NC precision. Increase its scale.','Un trazo es menor que la precisión del código. Aumente la escala.','Gravurstrich unterhalb der NC-Auflösung. Maßstab erhöhen.','Tratto inferiore alla precisione NC. Aumentare la scala.','Tracé inférieur à la précision CN. Augmentez l’échelle.',"Штрих меньше разрешения программы ЧПУ. Увеличьте масштаб.","Bir çizgi NC hassasiyetinin altında. Ölçeğini büyütün.","Kreska jest mniejsza niż dokładność kodu. Zwiększ skalę.",'有線條小於 NC 精度。請放大其比例。'],
 large:['Muitos movimentos. Reduza a seleção de traços.','Too many moves. Select fewer strokes.','Demasiados movimientos. Seleccione menos trazos.','Zu viele Bewegungen. Weniger Linien auswählen.','Troppi movimenti. Selezionare meno tracce.','Trop de mouvements. Sélectionnez moins de tracés.',"Слишком много перемещений. Выберите меньше штрихов.","Çok fazla hareket var. Daha az çizgi seçin.","Zbyt wiele ruchów. Ogranicz wybór kresek.",'移動過多。請減少選取的線條。']
};
const mm=v=>v.toFixed(3),deg=v=>v.toFixed(5);
const floorFeed=v=>Math.floor(v*1000)/1000;
const up=v=>Math.ceil(v*1000-1e-8)/1000;
const positive=v=>Number.isFinite(v)&&v>0;
const text=v=>String(v??'').normalize('NFD').replace(/[^A-Za-z0-9 ._+-]/g,' ').replace(/ +/g,' ').slice(0,44);
// Kept in the standalone rotary asset, including the portable build.
// PT / EN / ES / DE / IT / FR. Legacy NC uses the English column here.
const ncMessages={
 bands:["FAIXAS LONGITUDINAIS / PODE SOBRAR MATERIAL / DIRECOES INTERROMPIDAS {0}","LONGITUDINAL BANDS / STOCK MAY REMAIN / INTERRUPTED DIRECTIONS {0}","FRANJAS LONGITUDINALES / POSIBLE MATERIAL RESTANTE / INTERRUPCIONES {0}","LAENGSBAHNEN / RESTMATERIAL MOEGLICH / UNTERBRECHUNGEN {0}","FASCE LONGITUDINALI / MATERIALE RESIDUO POSSIBILE / INTERRUZIONI {0}","BANDES LONGITUDINALES / RESTES POSSIBLES / INTERRUPTIONS {0}","PRODOLNYE POLOSY / VOZMOZHEN OSTATOK / PRERYVANIYA {0}","BOYUNA SERITLER / MALZEME KALABILIR / KESINTILER {0}","PASMA WZDLUZNE / MOZLIWY NADMIAR / PRZERWY {0}","縱向分帶 / 可能留料 / 中斷方向數 {0}"],
 roughTitle:['OFICINA CAM - DESBASTE ROTATIVO EXPERIMENTAL - MACH3','OFICINA CAM - EXPERIMENTAL ROTARY ROUGHING - MACH3','OFICINA CAM - DESBASTE ROTATIVO EXPERIMENTAL - MACH3','OFICINA CAM - EXPERIMENTELLES ROTATIONSSCHRUPPEN - MACH3','OFICINA CAM - SGROSSATURA ROTATIVA SPERIMENTALE - MACH3','OFICINA CAM - EBAUCHE ROTATIVE EXPERIMENTALE - MACH3'],
 finishTitle:['OFICINA CAM - ACABAMENTO ROTATIVO EXPERIMENTAL - MACH3','OFICINA CAM - EXPERIMENTAL ROTARY FINISHING - MACH3','OFICINA CAM - ACABADO ROTATIVO EXPERIMENTAL - MACH3','OFICINA CAM - EXPERIMENTELLES ROTATIONSSCHLICHTEN - MACH3','OFICINA CAM - FINITURA ROTATIVA SPERIMENTALE - MACH3','OFICINA CAM - FINITION ROTATIVE EXPERIMENTALE - MACH3'],
 traceTitle:['OFICINA CAM - GRAVACAO CILINDRICA EXPERIMENTAL - MACH3','OFICINA CAM - EXPERIMENTAL CYLINDRICAL TRACE - MACH3','OFICINA CAM - GRABADO CILINDRICO EXPERIMENTAL - MACH3','OFICINA CAM - EXPERIMENTELLE ZYLINDERGRAVUR - MACH3','OFICINA CAM - INCISIONE CILINDRICA SPERIMENTALE - MACH3','OFICINA CAM - GRAVURE CYLINDRIQUE EXPERIMENTALE - MACH3'],
 stock:['BLOCO CILINDRICO - VERIFICAR ALCANCE DA FRESA E PROFUNDIDADE POR PASSE','CYLINDRICAL STOCK - CHECK CUTTER REACH AND STEP DEPTH','BRUTO CILINDRICO - VERIFICAR ALCANCE DE LA FRESA Y PROFUNDIDAD POR PASADA','ZYLINDRISCHES ROHTEIL - WERKZEUGREICHWEITE UND ZUSTELLTIEFE PRUEFEN','GREZZO CILINDRICO - VERIFICARE SPORGENZA UTENSILE E PROFONDITA DI PASSATA','BRUT CYLINDRIQUE - VERIFIER PORTEE DE LA FRAISE ET PROFONDEUR DE PASSE'],
 tapered:['SOMENTE ACABAMENTO - BLOCO JA DESBASTADO - VERIFICAR CONICIDADE E DIAMETRO DA PONTA','FINISH ONLY - PRE-ROUGHED STOCK - CHECK TAPER AND TIP DIAMETER','SOLO ACABADO - BRUTO YA DESBASTADO - VERIFICAR CONICIDAD Y DIAMETRO DE LA PUNTA','NUR SCHLICHTEN - VORGESCHRUPPTES ROHTEIL - KONUS UND SPITZENDURCHMESSER PRUEFEN','SOLO FINITURA - GREZZO GIA SGROSSATO - VERIFICARE CONICITA E DIAMETRO PUNTA','FINITION SEULE - BRUT DEJA EBAUCHE - VERIFIER CONICITE ET DIAMETRE DE POINTE'],
 ball:['SOMENTE ACABAMENTO - EXIGE BLOCO JA DESBASTADO E FRESA ESFERICA','FINISH ONLY - REQUIRES PRE-ROUGHED STOCK AND BALL END MILL','SOLO ACABADO - REQUIERE BRUTO YA DESBASTADO Y FRESA ESFERICA','NUR SCHLICHTEN - VORGESCHRUPPTES ROHTEIL UND KUGELFRAESER ERFORDERLICH','SOLO FINITURA - RICHIEDE GREZZO GIA SGROSSATO E FRESA SFERICA','FINITION SEULE - BRUT DEJA EBAUCHE ET FRAISE SPHERIQUE REQUIS'],
 continuous:['A ABSOLUTO SEM RETORNO A ZERO - VERIFICAR CURSO ILIMITADO E FOLGA DOS CABOS','ABSOLUTE UNWRAPPED A - CONFIRM UNLIMITED TRAVEL AND CABLE CLEARANCE','A ABSOLUTO SIN REINICIO - CONFIRMAR RECORRIDO ILIMITADO Y HOLGURA DE CABLES','A ABSOLUT OHNE RUECKSETZUNG - UNBEGRENZTEN DREHWEG UND KABELFREIHEIT PRUEFEN','A ASSOLUTO SENZA AZZERAMENTO - VERIFICARE CORSA ILLIMITATA E SPAZIO PER I CAVI','A ABSOLU SANS REMISE A ZERO - VERIFIER COURSE ILLIMITEE ET DEGAGEMENT DES CABLES'],
 frame:['A EM TORNO DE X / G54 NO CENTRO DO CILINDRO / INICIO A0 / ROLLOVER DESATIVADO','A ABOUT X / G54 AT CYLINDER CENTRE / A0 START / ROLLOVER OFF','A ALREDEDOR DE X / G54 EN EL CENTRO DEL CILINDRO / INICIO A0 / ROLLOVER DESACTIVADO','A UM X / G54 IN ZYLINDERMITTE / START A0 / ROLLOVER AUS','A ATTORNO A X / G54 AL CENTRO DEL CILINDRO / INIZIO A0 / ROLLOVER DISATTIVATO','A AUTOUR DE X / G54 AU CENTRE DU CYLINDRE / DEPART A0 / ROLLOVER DESACTIVE'],
 inverse:['CONFIRMAR TEMPO INVERSO G93 E ACIONAMENTO ROTATIVO CONTINUO ANTES DE USAR','CONFIRM G93 INVERSE TIME AND CONTINUOUS ROTARY DRIVE BEFORE USE','CONFIRMAR TIEMPO INVERSO G93 Y ACCIONAMIENTO ROTATIVO CONTINUO ANTES DEL USO','VOR EINSATZ G93 INVERSE ZEIT UND KONTINUIERLICHEN DREHANTRIEB PRUEFEN','PRIMA DI USARE VERIFICARE TEMPO INVERSO G93 E AZIONAMENTO ROTATIVO CONTINUO','AVANT USAGE VERIFIER TEMPS INVERSE G93 ET ENTRAINEMENT ROTATIF CONTINU'],
 start:['PRIMEIRA FERRAMENTA MONTADA / PONTA ZERADA G49 / INICIAR FORA DO BLOCO / VERIFICAR CURSO Z','FIRST TOOL MOUNTED / G49 TOOL TIP ZERO / START CLEAR / CHECK Z TRAVEL','PRIMERA HERRAMIENTA MONTADA / PUNTA A CERO G49 / INICIAR FUERA DEL BRUTO / VERIFICAR RECORRIDO Z','ERSTES WERKZEUG MONTIERT / G49 SPITZE GENULLT / FREI STARTEN / Z-VERFAHRWEG PRUEFEN','PRIMO UTENSILE MONTATO / G49 PUNTA AZZERATA / AVVIO IN ZONA LIBERA / VERIFICARE CORSA Z','PREMIER OUTIL MONTE / G49 POINTE A ZERO / DEMARRER HORS MATIERE / VERIFIER COURSE Z'],
 change:['M6 - REZERAR A PONTA NO MESMO G54 E VOLTAR AO MESMO XYZ A ANTES DE RETOMAR','M6 - REZERO TIP IN SAME G54 AND RETURN TO SAME XYZ A BEFORE RESUMING','M6 - PONER LA PUNTA A CERO EN EL MISMO G54 Y VOLVER AL MISMO XYZ A ANTES DE REANUDAR','M6 - VOR DEM FORTSETZEN SPITZE IM SELBEN G54 NULLEN UND ZU GLEICHEM XYZ A ZURUECKKEHREN','M6 - RIAZZERARE LA PUNTA NELLO STESSO G54 E TORNARE ALLO STESSO XYZ A PRIMA DI RIPRENDERE','M6 - REFAIRE LE ZERO DE POINTE EN G54 ET REVENIR AU MEME XYZ A AVANT REPRISE'],
 dimensions:['D{0} / COMPRIMENTO {1} / Z SEGURO {2}','D{0} / LENGTH {1} / SAFE Z{2}','D{0} / LONGITUD {1} / Z SEGURO {2}','D{0} / LAENGE {1} / SICHERES Z{2}','D{0} / LUNGHEZZA {1} / Z SICURA {2}','D{0} / LONGUEUR {1} / Z DE SECURITE {2}'],
 hardware:['SOMENTE FIXACAO CADASTRADA VERIFICADA - CONFERIR MONTAGEM REAL','ONLY REGISTERED WORKHOLDING CHECKED - VERIFY ACTUAL SETUP','SOLO SE VERIFICO LA SUJECION REGISTRADA - COMPROBAR MONTAJE REAL','NUR ERFASSTE SPANNMITTEL GEPRUEFT - REALE AUFSPANNUNG PRUEFEN','VERIFICATO SOLO IL FISSAGGIO REGISTRATO - CONTROLLARE IL MONTAGGIO REALE','SEUL LE BRIDAGE ENREGISTRE A ETE VERIFIE - CONTROLER LE MONTAGE REEL'],
 noHardware:['SEM GEOMETRIA DA FIXACAO - VERIFICAR FOLGAS','NO WORKHOLDING GEOMETRY - VERIFY CLEARANCES','SIN GEOMETRIA DE SUJECION - COMPROBAR HOLGURAS','KEINE SPANNMITTELGEOMETRIE - ABSTAENDE PRUEFEN','GEOMETRIA DEL FISSAGGIO ASSENTE - CONTROLLARE LE DISTANZE','GEOMETRIE DE BRIDAGE ABSENTE - VERIFIER LES DEGAGEMENTS'],
 tool:['FERRAMENTA T{0} / {1} / D{2}','TOOL T{0} / {1} / D{2}','HERRAMIENTA T{0} / {1} / D{2}','WERKZEUG T{0} / {1} / D{2}','UTENSILE T{0} / {1} / D{2}','OUTIL T{0} / {1} / D{2}'],
 exclusion:['EXCLUSAO POR FIXACAO - CONFERIR MATERIAL RESTANTE','WORKHOLDING EXCLUSION - CHECK REMAINING STOCK','EXCLUSION POR SUJECION - COMPROBAR MATERIAL RESTANTE','SPANNBEREICH AUSGESPART - RESTMATERIAL PRUEFEN','ZONA DI FISSAGGIO ESCLUSA - VERIFICARE IL MATERIALE RESIDUO','ZONE DE BRIDAGE EXCLUE - VERIFIER LA MATIERE RESTANTE'],
 same:['MESMO NUMERO T - FRESA DIFERENTE - TROCA OBRIGATORIA','SAME T NUMBER - DIFFERENT CUTTER - TOOL CHANGE REQUIRED','MISMO NUMERO T - FRESA DIFERENTE - CAMBIO OBLIGATORIO','GLEICHE T-NUMMER - ANDERER FRAESER - WERKZEUGWECHSEL ERFORDERLICH','STESSO NUMERO T - FRESA DIVERSA - CAMBIO OBBLIGATORIO','MEME NUMERO T - FRAISE DIFFERENTE - CHANGEMENT OBLIGATOIRE'],
 rough:['DESBASTE / PASSO RADIAL {0} / SOBREMETAL {1}','ROUGH / RADIAL STEP {0} / ALLOWANCE {1}','DESBASTE / PASO RADIAL {0} / SOBREMATERIAL {1}','SCHRUPPEN / RADIALE ZUSTELLUNG {0} / AUFMASS {1}','SGROSSATURA / PASSO RADIALE {0} / SOVRAMETALLO {1}','EBAUCHE / PAS RADIAL {0} / SUREPAISSEUR {1}'],
 rest:['MATERIAL RESTANTE','REST','MATERIAL RESTANTE','RESTMATERIAL','RESIDUO','MATIERE RESTANTE'],
 finish:['ACABAMENTO / MATERIAL VERIFICADO ATE {0} MM','FINISH / VERIFIED STOCK UP TO {0} MM','ACABADO / MATERIAL VERIFICADO HASTA {0} MM','SCHLICHTEN / GEPRUEFTES RESTMATERIAL BIS {0} MM','FINITURA / MATERIALE VERIFICATO FINO A {0} MM','FINITION / MATIERE VERIFIEE JUSQU A {0} MM'],
 regions:['REGIOES EM G54 X E A FISICO ANTES DA INVERSAO DO ACIONAMENTO','REGIONS IN G54 X AND PHYSICAL A BEFORE DRIVE REVERSAL','REGIONES EN G54 X Y A FISICO ANTES DE INVERTIR EL ACCIONAMIENTO','BEREICHE IN G54 X UND PHYSISCHEM A VOR ANTRIEBSUMKEHR','REGIONI IN G54 X E A FISICO PRIMA DI INVERTIRE AZIONAMENTO','ZONES EN G54 X ET A PHYSIQUE AVANT INVERSION DU MOTEUR'],
 region:['REGIAO {0} / X {1} A {2} / PECA A {3} +{4} GRAUS','REGION {0} / X {1} TO {2} / PART A {3} +{4} DEG','REGION {0} / X {1} A {2} / PIEZA A {3} +{4} GRADOS','BEREICH {0} / X {1} BIS {2} / TEIL A {3} +{4} GRAD','REGIONE {0} / X {1} A {2} / PEZZO A {3} +{4} GRADI','ZONE {0} / X {1} A {2} / PIECE A {3} +{4} DEGRES'],
 taper:['PONTA D{0} / GRAUS POR LADO {1} / CORTE {2} / D MAX {3}','TIP D{0} / DEG PER SIDE {1} / FLUTE {2} / MAX D{3}','PUNTA D{0} / GRADOS POR LADO {1} / FILO {2} / D MAX {3}','SPITZE D{0} / GRAD PRO SEITE {1} / SCHNEIDENLAENGE {2} / MAX D{3}','PUNTA D{0} / GRADI PER LATO {1} / TAGLIENTE {2} / D MAX {3}','POINTE D{0} / DEGRES PAR COTE {1} / LONGUEUR DE COUPE {2} / D MAX {3}'],
 reserves:['RESERVAS DO BLOCO EM X MM / ESQUERDA {0} / DIREITA {1}','X STOCK RESERVES MM / LEFT {0} / RIGHT {1}','RESERVAS DEL BRUTO EN X MM / IZQUIERDA {0} / DERECHA {1}','ROHTEILRESERVEN X MM / LINKS {0} / RECHTS {1}','RISERVE GREZZO IN X MM / SINISTRA {0} / DESTRA {1}','RESERVES DU BRUT EN X MM / GAUCHE {0} / DROITE {1}'],
 prep:['PREPARACAO DO BLOCO / {0} PASSES / PASSO MAX {1} MM','STOCK PREP / {0} PASSES / MAX STEP {1} MM','PREPARACION DEL BRUTO / {0} PASADAS / PASO MAX {1} MM','ROHTEILVORBEREITUNG / {0} BAHNEN / MAX ZUSTELLUNG {1} MM','PREPARAZIONE GREZZO / {0} PASSATE / PASSO MAX {1} MM','PREPARATION DU BRUT / {0} PASSES / PAS MAX {1} MM'],
 trimmed:['SEM APOIO RADIAL / CENTROS OMITIDOS X {0} A {1}','NO RADIAL SUPPORT / CENTRES OMITTED X {0} TO {1}','SIN APOYO RADIAL / CENTROS OMITIDOS X {0} A {1}','KEINE RADIALE ABSTUETZUNG / MITTELPUNKTE AUSGELASSEN X {0} BIS {1}','SENZA SUPPORTO RADIALE / CENTRI OMESSI X DA {0} A {1}','SANS APPUI RADIAL / CENTRES OMIS X DE {0} A {1}']
};
const stockKeys=['diameter','length','clearance','reverse'];
const finishSetupKeys=[...stockKeys,'mode','offsetX','offsetY','offsetZ','angle','depth'];
const finishKeys=[...finishSetupKeys,'strategy','step','scallop','tolerance','prepared','roughing','stepDown','allowance','useRest','restLimit','prepasses'];
const same=(a,b,keys)=>a&&b&&keys.every(k=>a[k]===b[k]);

const windowKeys=['x0','x1','a0','span'];
function validateRegions(entry,radius,fail){
 const {p,modelSize,surfaceStats}=entry.result,f=p.rotaryFinish,regions=f.regions;
 const saved=entry.parameters?.rotaryFinish?.regions,computed=surfaceStats?.regions;
 if(regions===undefined&&saved===undefined&&computed===undefined)return;
 if(!Array.isArray(regions)||!regions.length||regions.length>16||!positive(modelSize[0])||
    !Array.isArray(computed)||computed.length!==regions.length||
    entry.parameters&&(!Array.isArray(saved)||saved.length!==regions.length||
     !same(p,entry.parameters,['tool','diameter','flute'])))fail('regions');
 const left=Math.max(-f.length/2,f.offsetX-modelSize[0]/2);
 const right=Math.min(f.length/2,f.offsetX+modelSize[0]/2);
 for(const [i,r] of regions.entries()){
  if(!same(r,computed[i],windowKeys)||entry.parameters&&!same(r,saved[i],windowKeys)||
     !windowKeys.every(k=>Number.isFinite(r[k]))||r.x0<left-1e-8||r.x1>right+1e-8||
     r.x1-r.x0<2*radius+.001-1e-8||Math.abs(r.a0)>360||r.span<=0||r.span>360)fail('regions');
  if(f.strategy==='spiral'&&r.span!==360)fail('sectorSpiral');
  for(let j=0;j<i;j++){
   const other=regions[j];
   if(Math.min(r.x1,other.x1)-Math.max(r.x0,other.x0)<=1e-8)continue;
   // A positive overlap may also occur at the far side of the seam.
   const start=((r.a0-other.a0)%360+360)%360;
   if(start<other.span-1e-8||start+r.span>360+1e-8)fail('overlap');
  }
 }
}

// Check the rounded sweep independently of the solver and its margins.
// The whole path must belong to one window in one unwrapped revolution.
// For each linear block, its smaller endpoint Z bounds the angular extent
// of the cutter throughout that block, including the plunge and retract.
function regionalTurn(path,regions,r,reverse,axis,position,fail,bands=false){
 let xmin=Infinity,xmax=-Infinity,amin=Infinity,amax=-Infinity,lo=Infinity,hi=-Infinity;
 let lastA,lastZ;
 for(const point of path){
  if(!Array.isArray(point)||point.length!==3||!point.every(Number.isFinite)||!bands&&point[2]<=0)fail('invalid');
  if(Math.abs(point[1])>1e7)fail('finishTravel');
  const x=Number(mm(point[0])),a=Number(deg(point[1])),z=up(point[2]);
  xmin=Math.min(xmin,x-r);xmax=Math.max(xmax,x+r);
  amin=Math.min(amin,a);amax=Math.max(amax,a);
  if(lastA!==undefined&&!bands){
   const reach=Math.atan2(r,Math.min(lastZ,z))*180/Math.PI;
   lo=Math.min(lo,Math.min(a,lastA)-reach);
   hi=Math.max(hi,Math.max(a,lastA)+reach);
  }
  lastA=a;lastZ=z;
 }
 if(!regions.some(({x0,x1,a0,span})=>{
  if(xmin<x0-1e-8||xmax>x1+1e-8)return false;
  if(span===360)return true;
  if(bands)return false;
  // Choose the copy beginning at or just before the swept interval.
  const base=a0+360*Math.floor((lo-a0+1e-8)/360);
  return lo>=base-1e-8&&hi<=base+span+1e-8;
 }))fail('regionPath');
 // Only a whole-turn offset at safe Z can change. In particular, never
 // reduce individual A coordinates modulo 360 along a cut.
 const continuous=axis.continuous===true;
 const min=continuous?-1e7:axis.minAngle,max=continuous?1e7:axis.maxAngle;
 const lower=Math.ceil((min-(reverse?-amax:amin)-1e-8)/360);
 const upper=Math.floor((max-(reverse?-amin:amax)+1e-8)/360);
 if(lower>upper)fail(continuous?'finishTravel':'regionTravel');
 const start=Number(deg(path[0][1]))*(reverse?-1:1);
 return 360*Math.max(lower,Math.min(upper,Math.round((position-start)/360)));
}

// Recheck the physical envelope even when no workholding is configured.
// Use the full flute radius for X reserves and angular sectors, as in
// the surface solver. The spherical diameter alone only describes the tip.
function finishRadius(p,engine,fail){
 const r=p.diameter/2;
 if(p.tool!=='tapered-ball')return r;
 if(!positive(p.taperAngle)||p.taperAngle>45||p.diameter>2000||p.flute>2000||p.reach>2000)fail('finishTool');
 const a=p.taperAngle*Math.PI/180,h=r*(1-Math.sin(a));
 const radius=engine.cutterProfile?.(p).radius??(r*Math.cos(a)+(p.flute-h)*Math.tan(a));
 if(!(a>0)||p.flute<h||!positive(radius)||radius>1000)fail('finishTool');
 return radius;
}

function toolRadius(p,depth,engine,fail){
 if(!['flat','ball','tapered-ball','vbit'].includes(p.tool)||![p.flute,p.diameter,p.plunge,p.feed,p.rpm].every(positive)||
    p.rpm<1||p.rpm>1000000||p.depth>p.flute+1e-9)fail('tool');
 const r=p.diameter/2;
 if(p.tool==='flat')return r;
 if(p.tool==='ball')return depth>=r?r:Math.sqrt(depth*(2*r-depth));
 if(p.tool==='vbit'&&(!positive(p.vAngle)||p.vAngle>=180||!Number.isFinite(p.tipDiameter)||p.tipDiameter<0||p.tipDiameter>=p.diameter)||
    p.tool==='tapered-ball'&&(!positive(p.taperAngle)||p.taperAngle>45))fail('tool');
 const profile=engine.cutterProfile(p);
 if(p.tool==='vbit'&&p.depth>profile.coneHeight+1e-9)fail('depth');
 const radius=profile.radiusAtHeight(depth);
 if(!positive(radius))fail('tool');
 return radius;
}

// Protect the actual cut width in G54. In cylindrical Trace, only the
// cutter profile below the blank surface can remove material. The rounded
// depth is identical to the one used in the post and volume simulation.
function axialRange(sides,length,r,fail){
 if(sides===undefined)return null;
 const {left,right}=sides??{};
 if(![left,right].every(x=>Number.isFinite(x)&&x>=0)||left+right>=length)fail('sides');
 if(!left&&!right)return null;
 const lo=left?Math.ceil((left-length/2+r)*1000-1e-9)/1000:-Infinity;
 const hi=right?Math.floor((length/2-right-r)*1000+1e-9)/1000:Infinity;
 if(lo>hi)fail('sides');
 return {lo,hi};
}

// Only during generation. Every retained stroke is independently approached
// at safe Z. Reopening a project regenerates from the original vector IDs.
export function limitRotaryTrace(result,engine,lang,kit){
 const {p}=result,c=p.cylinderTrace;
 const index=['pt','en','es','de','it','fr','ru','tr','pl','zh-TW'].indexOf(lang);
 const error=k=>Error(messages[k][index<0?1:index]);
 const fail=k=>{throw error(k);};
 if(!c||!positive(c.length)||!positive(c.diameter)||!Number.isFinite(c.offsetX))fail('setup');
 if(!positive(p.depth)||p.depth>=c.diameter/2)fail('depth');
 const radius=c.diameter/2,depth=radius-up(radius-p.depth);
 const range=axialRange(p.rotarySides,c.length,toolRadius(p,depth,engine,fail),fail);
 return range?kit.trimTrace(result,range,()=>error('sides')):result;
}

// In G61 each segment begins and ends at rest. Work in fractions of the
// move per second so that angular and linear velocity/acceleration limits
// are applied independently without treating a degree as a millimetre.
function stopped(tCruise,invAccel){
 const rampSeconds=Math.min(Math.sqrt(invAccel),invAccel/tCruise);
 return {duration:Math.max(tCruise,rampSeconds)+rampSeconds,rampSeconds};
}
function motion(kind,dx,dz,da,p,m,radius,descending){
 const A=m.rotaryA;
 const axial=A.orientation==='B'?'y':'x';
 const cap=axis=>Math.min(m.maxFeed,m.axes?.[axis]?.maxFeed??m.maxFeed);
 const accel=axis=>Math.min(m.acceleration,m.axes?.[axis]?.acceleration??m.acceleration);
 if(kind==='cut'){
  // G93 uses inverse minutes for a whole block. Surface speed refers to
  // the original cylinder, even for a cut with a recessed tip.
  const length=Math.hypot(dx,da*radius*Math.PI/180,dz);
  const t=60*Math.max(length/p.feed,dx/cap(axial),da/A.maxFeed,dz/cap('z'),descending?dz/p.plunge:0);
  const invAccel=Math.max(dx/accel(axial),da/A.acceleration,dz/accel('z'));
  const ideal=stopped(t,invAccel);
  // Round down, so the command cannot ask for a shorter interpolation.
  const feed=Math.floor(60e6/ideal.duration)/1e6,duration=60/feed;
  // Solve ramp * (duration - ramp) = invAccel without cancellation.
  const rampSeconds=2*invAccel/(duration+Math.sqrt(Math.max(0,duration*duration-4*invAccel)));
  return {feed,duration,rampSeconds};
 }
 if(kind==='index'){
  const feed=floorFeed(A.maxFeed);
  return {feed,...stopped(60*da/feed,da/A.acceleration)};
 }
 const axis=dx?axial:'z',length=dx||dz;
 const feed=floorFeed(Math.min(cap(axis),kind==='rapid'?m.rapidFeed:p.plunge));
 return {feed,...stopped(60*length/feed,length/accel(axis))};
}

// Compare the actual air blocks with the same G61 retract, transfer and
// plunge the post would emit. A tie keeps the original certified path.
export function rotaryAirLink(p,machine,safeZ){
 const radius=p.rotaryFinish.diameter/2;
 return (path,start,end)=>{
  const a=path[start],b=path[end];
  const dx=Math.abs(b[0]-a[0]),da=b[1]-a[1];
  const turn=Math.abs(machine.rotaryA.continuous?da-360*Math.round(da/360):da);
  let transfer=motion('rapid',0,safeZ-a[2],0,p,machine).duration+
   motion('plunge',0,safeZ-b[2],0,p,machine).duration;
  if(dx)transfer+=motion('rapid',dx,0,0,p,machine).duration;
  if(turn)transfer+=motion('index',0,0,turn,p,machine).duration;
  let air=0;
  for(let i=start;i<end;i++){
   const q=path[i],r=path[i+1];
   air+=motion('cut',Math.abs(q[0]-r[0]),Math.abs(q[2]-r[2]),Math.abs(q[1]-r[1]),
    p,machine,Math.max(radius,q[2],r[2]),r[2]<q[2]).duration;
   if(air>transfer)return true;
  }
  return false;
 };
}

// The worker is the only producer of signed surface paths. A cloned project,
// plugin or edited list of points cannot confer this session-local certificate.
const bandSeals=new WeakMap();
function bandParameters(p){
 return JSON.stringify([p.rotaryFinish,p.rotarySides,p.diameter,p.tool,p.taperAngle,p.flute,p.shankDiameter,p.reach,
  p.operation,p.safe,p.top,p.feed,p.plunge,p.rpm]);
}
export function acceptSurfaceBands(result,model){
 if(!result?.surfaceStats?.bands)return;
 const paths=result.paths;
 if(!paths?.length||!model?.triangles?.length)throw Error('Invalid rotary geometry');
 for(const row of paths){
  for(const q of row)Object.freeze(q);
  Object.freeze(row);
 }
 bandSeals.set(paths[0],{paths:paths.slice(),parameters:bandParameters(result.p),model});
}
function qualifiedBands(e,guard,fail){
 const {p,paths,surfaceStats}=e.result;
 const stamp=bandSeals.get(paths[0]);
 if(!stamp&&!surfaceStats?.bands)return null;
 const c=p.rotaryFinish;
 if(!stamp||!surfaceStats?.bands||!e.parameters||c?.mode!=='model'||c.useRest||
    stamp.parameters!==bandParameters(p)||stamp.parameters!==bandParameters(e.parameters)||
    paths.length!==stamp.paths.length||paths.some((row,i)=>row!==stamp.paths[i]))fail('finishPath');
 stamp.toolNumber??=e.toolNumber;
 if(stamp.toolNumber!==e.toolNumber)fail('tool');
 let low=Infinity;
 for(const path of paths)for(const [x,a,z] of path){
  if(path[0][1]!==a||!Number.isFinite(x)||!Number.isFinite(z)||z<=-c.diameter/2)fail('finishPath');
  low=Math.min(low,z);
 }
 if(!guard.depthTool?.({...p,top:c.diameter/2},low))fail('assembly');
 return stamp;
}

export function createCylindricalProgram(entries,machine,kit,engine,lang='en',postProcessor='mach3',inspect=null){
 const post=postProcessor==='mach3'?null:engine.getPostProcessor(postProcessor);
 const language=['pt','en','es','de','it','fr','ru','tr','pl','zh-TW'].indexOf(lang);
 const finish=!!entries?.[0]?.result?.p?.rotaryFinish;
 const finishErrors={mixed:'finishSetup',invalid:'finishPath',small:'finishPath',large:'finishLarge'};
 const t=k=>kit.rotaryGuardText(k,lang),axis=machine?.rotaryA;
 const orientation=axis?.orientation??'A',letter=axis?.outputAxis??orientation,axial=orientation==='B'?'Y':'X';
 const rotaryFrame=Object.freeze({orientation,letter,explicit:axis?.outputAxis!==undefined,language:lang});
 const fail=k=>{
  const message=messages[finish?finishErrors[k]??k:k][language<0?1:language];
  if(orientation!=='B')throw Error(message);
  let value=message.replace(/\bX\b/g,'Y');
  if(['regions','machine','finishTravel'].includes(k))value=value.replace(/\bA\b/g,'B');
  if(['regionTravel','spiral'].includes(k))value=value.replace(/\bA\b(?!.*\bA\b)/,'B');
  throw Error(value);
 };
 if(!['A','B'].includes(orientation)||!['A','B'].includes(letter))fail('machine');
 if(post&&!post.inverseTime)throw Error([
  'O pós selecionado não admite movimentos simultâneos com '+letter+' em G93.',
  'The selected post does not support simultaneous '+letter+' motion in G93.',
  'El posprocesador no admite movimientos simultáneos con '+letter+' en G93.',
  'Der Postprozessor unterstützt keine simultane Bewegung mit '+letter+' in G93.',
  'Il post non supporta il movimento simultaneo con '+letter+' in G93.',
  'Le post-processeur ne prend pas en charge le mouvement simultané avec '+letter+' en G93.',
  'Постпроцессор не поддерживает одновременное движение с '+letter+' в G93.',
  'Post işlemci G93 ile eşzamanlı '+letter+' hareketini desteklemiyor.',
  'Postprocesor nie obsługuje ruchu jednoczesnego z '+letter+' w G93.'
 ][language<0?1:language]);
 if(!axis||![machine.maxFeed,machine.rapidFeed,machine.acceleration,axis.maxFeed,axis.acceleration].every(positive)||
    ![axis.minAngle,axis.maxAngle].every(Number.isFinite)||axis.minAngle>0||axis.maxAngle<0||
    axis.minAngle< -360||axis.maxAngle>360||axis.maxAngle<=axis.minAngle||axis.maxFeed<1||axis.maxFeed>360000)fail('machine');
 if(!Array.isArray(entries)||!entries.length||entries.length>20)fail('mixed');
 const operation=finish?'parallel':'trace',key=finish?'rotaryFinish':'cylinderTrace',other=finish?'cylinderTrace':'rotaryFinish';
 const continuous=finish&&axis.continuous===true;
 const setup=entries[0]?.result?.p?.[key];
 if(!setup)fail('mixed');
 const {length,diameter,reverse,clearance}=setup,radius=diameter/2;
 if(![diameter,length,clearance].every(v=>positive(v)&&v<=10000)||clearance<.1||typeof reverse!=='boolean')fail('setup');
 const config={shape:'cylinder',length,width:diameter,height:diameter,reverse,fixtureRadius:0,clearance,degreesPerMinute:axis.maxFeed};
 const guard=kit.guardRotarySetup(config,machine,kit,t);
 const checkAngle=value=>{
  if(!continuous)guard.angle(value);
  else if(Math.abs(value)>1e7)fail('finishTravel');
 };
 if(guard.axis?.jaws&&guard.axis.jaws.gripDiameter>diameter+2e-6)throw Error(t('gap'));
 let lift=guard.sweepRadius+guard.effective.clearance;
 const fromStock=finish&&setup.roughing===true;
 const sources=[],radii=[];
 let bandModel=null;
 let finished=false;
 for(const e of entries){
  const r=e?.result,p=r?.p,c=p?.[key];
  if(finish&&c){
   const rough=c.roughing===true,rest=c.useRest===true;
   if(!rough&&!rest&&(c.prepared!==true||e.parameters?.rotaryFinish&&e.parameters.rotaryFinish.prepared!==true))fail('prepared');
   if(c.roughing!=null&&typeof c.roughing!=='boolean'||c.useRest!=null&&typeof c.useRest!=='boolean')fail('finishSetup');
   if(fromStock){
    if(typeof r.rotaryId!=='string'||!r.rotaryId.trim()||sources.includes(r.rotaryId)||rough&&finished)fail('stock');
    if(e.parameters&&!same(p,e.parameters,['tool','diameter','flute']))fail('tool');
    if(!rough)finished=true;
   }
   if((rough||rest)&&(c.prepared!==false||c.mode!=='model'||!fromStock))fail('stock');
   if(rough&&(!positive(c.stepDown)||c.stepDown<.001||c.stepDown>10000||typeof c.useRest!=='boolean'||
      !Number.isFinite(c.allowance)||c.allowance<0||c.allowance>10000))fail('finishSetup');
   if(c.prepasses!=null&&(!rest||rough||typeof c.prepasses!=='boolean'))fail('stock');
   if(rest){
    const stats=r.surfaceStats,ids=r.rotarySources;
    if(stats?.prepasses!=null&&(!c.prepasses||!Number.isInteger(stats.prepasses)||stats.prepasses<1||
       stats.prepasses>=r.paths?.length||!positive(stats.prepassStep)||stats.prepassStep>c.restLimit+1e-8||
       !positive(stats.restBeforeMM)||stats.restBeforeMM<=c.restLimit))fail('stock');
    if(!sources.length||stats?.restApplied!==true||stats.restOperations!==sources.length||
       !Array.isArray(ids)||ids.length!==sources.length||sources.some((id,i)=>!id||id!==ids[i])||
       !rough&&(!positive(c.restLimit)||!Number.isFinite(stats.restMaxMM)||stats.restMaxMM<0||stats.restMaxMM>c.restLimit+1e-8))fail('stock');
   }else if(fromStock&&!rough)fail('stock');
   sources.push(r.rotaryId);
  }
  if(p?.operation!==operation||p[other]!=null||p.rotaryAngle!==undefined||p.assemblyIds||p.restMachining||r.assemblyParts||
     !same(c,setup,finish?finishSetupKeys:stockKeys)||e.needsAreaReview||
     e.parameters&&(e.parameters.operation!==operation||e.parameters[other]!=null||
      !same(c,e.parameters[key],finish?finishKeys:[...stockKeys,'offsetX','angle'])))fail('mixed');
  if(post?.id==='masso'&&(!Number.isInteger(e.toolNumber)||e.toolNumber<1||e.toolNumber>100))
   throw Error('MASSO G3: use T1 a T100 para o spindle principal.');
  if(!Number.isInteger(e.toolNumber)||e.toolNumber<1||e.toolNumber>(post?.manualPause?999:255))fail('tool');
  if(![p.safe,p.top].every(Number.isFinite)||p.safe<=p.top||p.safe>1e6||
     (!finish&&![c.offsetX,c.angle].every(Number.isFinite))||
     !Array.isArray(r.modelSize)||r.modelSize.length!==3||!r.modelSize.every(Number.isFinite)||
     !Array.isArray(r.paths)||!r.paths.length)fail('invalid');
  if(finish){
   if(!['model','relief'].includes(c.mode)||!['circular','longitudinal','spiral'].includes(c.strategy)||
      p.areaMode!=null&&p.areaMode!=='stock'||p.areaFaces?.length||
      ![c.offsetX,c.offsetY,c.offsetZ,c.angle].every(x=>Number.isFinite(x)&&Math.abs(x)<=10000)||Math.abs(c.angle)>360||
      ![c.step,c.scallop,c.tolerance,c.depth].every(x=>Number.isFinite(x)&&x>=.001&&x<=10000)||
      c.mode==='relief'&&(c.depth>=radius||c.offsetY!==0||c.offsetZ!==0))fail('finishSetup');
   if(c.strategy==='spiral'&&!continuous)fail('spiral');
   if(!(p.tool==='ball'||(c.roughing?p.tool==='flat':p.tool==='tapered-ball'))||!positive(p.diameter)||!positive(p.flute)||p.tool==='ball'&&p.flute<p.diameter/2||
      p.reach!=null&&p.reach!==''&&(!positive(p.reach)||p.reach+1e-9<p.flute))fail(c.roughing?'roughTool':'finishTool');
   if(e.parameters&&(p.tool==='tapered-ball'||e.parameters.tool==='tapered-ball')&&
      !same(p,e.parameters,['tool','diameter','flute','taperAngle','reach','shankDiameter']))fail('finishTool');
   if(!positive(p.feed)||!positive(p.plunge)||!Number.isFinite(p.rpm)||p.rpm<1||p.rpm>1e6)fail('tool');
   const band=qualifiedBands(e,guard,fail);
   if(band){
    if(entries.length!==1)fail('stock');
    bandModel=band.model;
   }
   const rCut=finishRadius(p,engine,fail);
   validateRegions(e,rCut,fail);
   radii.push(rCut);
  }else if(!positive(p.depth)||p.depth<.001||p.depth>=radius||p.depth>p.flute+1e-9)fail('depth');
  // With regions the model phase is not itself an A command.
  if(!finish||!c.regions)checkAngle((finish&&reverse?-1:1)*c.angle);
  lift=Math.max(lift,radius+p.safe-p.top);
 }
 const safeZ=up(lift),moves=[],operations=entries.slice(),headers=[];
 if(!positive(safeZ)||safeZ>1e6)fail('setup');
 let pos=Object.freeze([0,0,safeZ,0]),duration=0,toolChanges=0;
 for(const [operationIndex,e] of operations.entries()){
  const {modelSize:[width,height],paths,p}=e.result,c=p[key];
  const traceZ=finish?null:up(radius-p.depth);
  if(!finish&&(traceZ<=0||traceZ>=radius))fail('depth');
  const halfGroove=finish?radii[operationIndex]:toolRadius(p,radius-traceZ,engine,fail);
  const range=axialRange(p.rotarySides,length,halfGroove,fail);
  if(e.parameters){
   const saved=e.parameters.rotarySides;
   if(saved!==undefined)axialRange(saved,length,halfGroove,fail);
   if((saved?.left??0)!==(p.rotarySides?.left??0)||(saved?.right??0)!==(p.rotarySides?.right??0))fail('sides');
   if(range&&!same(p,e.parameters,finish?['diameter','tool']:['diameter','tool','depth','tipDiameter','vAngle','taperAngle']))fail('sides');
  }
  let pathIndex=0,ymin=Infinity,ymax=-Infinity;
  const add=(kind,x,h,a,pause=0)=>{
   const dx=Math.abs(x-pos[0]),dz=Math.abs(h-pos[2]),da=Math.abs(a-pos[3]);
   if(!pause&&!dx&&!dz&&!da)return;
   if(moves.length>=500000)fail('large');
   const info=kind==='dwell'?{duration:pause,feed:0,rampSeconds:0}:motion(kind,dx,dz,da,p,machine,Math.max(radius,pos[2],h),h<pos[2]);
   if(!positive(info.duration)||kind!=='dwell'&&!positive(info.feed)||!Number.isFinite(info.rampSeconds))fail('invalid');
   const b=Object.freeze([x,0,h,a]),end=duration+info.duration;
   if(!Number.isFinite(end)||end<=duration)fail('invalid');
   moves.push(Object.freeze({kind,a:pos,b,start:duration,end,rampSeconds:info.rampSeconds,operationIndex,pathIndex,feed:info.feed}));
   duration=end;pos=b;
  };
  const change=operationIndex>0&&engine.requiresToolChange(operations[operationIndex-1],e);
  // Snapshot values, not translated strings. The same plan can be previewed
  // and exported after the interface language changes.
  const stage=!finish?null:c.roughing?['rough',mm(c.stepDown),mm(c.allowance)]:
   c.useRest?['finish',mm(e.result.surfaceStats.restMaxMM)]:null;
  const regions=finish&&c.regions;
  const windows=regions?regions.map(({x0,x1,a0,span},i)=>
   ['region',i+1,mm(x0),mm(x1),deg(a0),deg(span)]):[];
  const notes=[],report=e.result.surfaceStats;
  if(finish&&p.tool==='tapered-ball')notes.push(['taper',mm(p.diameter),mm(p.taperAngle),mm(p.flute),mm(2*halfGroove)]);
  if(range)notes.push(['reserves',mm(p.rotarySides.left),mm(p.rotarySides.right)]);
  if(report?.bands)notes.push(['bands',report.interruptions]);
  if(report?.prepasses)notes.push(['prep',report.prepasses,mm(report.prepassStep)]);
  for(const [lo,hi] of report?.trimmedEnds??[])notes.push(['trimmed',mm(lo),mm(hi)]);
  const parameters={operation,cylinderTrace:!finish,rotaryFinish:finish?{mode:c.mode,roughing:c.roughing,useRest:c.useRest}:undefined};
  headers.push({stage,windows,notes,change,excluded:!!e.result.rotaryExclusion,tool:e.toolNumber,rpm:Math.round(p.rpm),
   name:String(e.name??''),parameters,cutter:text(p.tool),diameter:mm(p.diameter)});
  if(change){
   toolChanges++;
   if(machine.toolChangeSeconds)add('dwell',pos[0],safeZ,pos[3],machine.toolChangeSeconds);
  }
  add('dwell',pos[0],safeZ,pos[3],3);
  for(const path of paths){
   if(!Array.isArray(path)||path.length<2)fail('invalid');
   let first=null,cut=false,offsetA=regions?regionalTurn(path,regions,halfGroove,reverse,axis,pos[3],fail,!!bandModel):0;
   for(const point of path){
    if(!Array.isArray(point)||point.length!==3||!point.every(Number.isFinite))fail('invalid');
    let rawA,x,z;
    if(finish){
     // The surface planner already applied X offsets and cutter compensation.
     // Its angles are unwrapped and physical. Change sign exactly once here.
     x=Number(mm(point[0]));rawA=reverse?-point[1]:point[1];z=up(point[2]);
     // Choose the nearest equivalent turn only at safe Z. Keep every
     // subsequent delta intact, including multi-turn spiral segments.
     if(regions)rawA=Number(deg(rawA))+offsetA;
     else if(fromStock&&continuous){
      if(!first)offsetA=Math.round((pos[3]-rawA)/360)*360;
      rawA+=offsetA;
     }
     if(Math.abs(point[0])>length/2+1e-8||Math.abs(x)>length/2+.00050001||
        (!bandModel&&(point[2]<=0||z<=0))||point[2]>radius+.05000001||z>=safeZ)fail('finishPath');
     if(radius-point[2]>p.flute+1e-8)fail(c.roughing?'roughTool':'finishTool');
    }else{
     if(Math.abs(point[2]-(p.top-p.depth))>.00100001)fail('invalid');
     const y=point[1]-height/2;
     ymin=Math.min(ymin,y);ymax=Math.max(ymax,y);
     if(ymax-ymin>Math.PI*diameter+1e-7)fail('wrap');
     const rawX=c.offsetX+point[0]-width/2;
     x=Number(mm(rawX));z=traceZ;
     if(Math.max(Math.abs(x),Math.abs(rawX))+halfGroove>length/2+1e-8)fail('outside');
     rawA=c.angle+(reverse?-1:1)*360*y/(Math.PI*diameter);
    }
    // G1 interpolates X monotonically, so both rounded endpoints certify
    // the entire block. Never silently alter a stale path at export time.
    if(range&&(x<range.lo||x>range.hi))fail('sides');
    const a=Number(deg(rawA));
    checkAngle(a);
    if(rawA<axis.minAngle-1e-8||rawA>axis.maxAngle+1e-8)checkAngle(rawA);
    if(!first){
     first=[x,a,z];
     add('rapid',x,safeZ,pos[3]);
     add('index',x,safeZ,a);
     add('plunge',x,z,a);
    }else if(x!==pos[0]||a!==pos[3]||z!==pos[2]){
     add('cut',x,z,a);cut=true;
    }
   }
   // Do not turn a collapsed polyline into a drill, or round an open
   // stroke closed without making the loss of resolution visible.
   if(!cut||first[0]===pos[0]&&first[1]===pos[3]&&first[2]===pos[2]&&
      Math.hypot(path[0][0]-path.at(-1)[0],path[0][1]-path.at(-1)[1],path[0][2]-path.at(-1)[2])>1e-8)fail('small');
   add('rapid',pos[0],safeZ,pos[3]);
   pathIndex++;
  }
 }
 Object.freeze(moves);
 const plan={cylindrical:true,...(finish?{rotaryFinish:true}:{}),moves,operations,config,duration,safeZ,toolChanges};
 const hit=kit.checkCylindricalCollisions(plan,config,machine,engine);
 if(hit){
  const failure=Object.assign(Error(kit.rotaryHitText(t,hit,orientation)),{rotaryHit:hit});
  if(inspect&&hit.kind==='collision')failure.inspection=inspect(hit,plan);
  throw failure;
 }
 if(bandModel){
  if(!kit.surfaceBridge?.(plan,kit,engine))fail('support');
  plan.bandModel=bandModel;
  plan.verifiedBand=(list,lift)=>list===moves&&lift===safeZ;
  plan.bandMinimum=moves.reduce((low,m)=>Math.min(low,m.b[2]),safeZ);
 }
 const rate=mm(floorFeed(axis.maxFeed));
 // Do not expose a partial program before checking even the final move.
 // Metadata and frozen moves are snapshots, independent of later UI edits.
 function* emit(context={}){
  const {ncTranslator,ncOperationName,ncToolName,language}=context;
  const nc=context.format??{unit:'G21',xyz:mm,z:mm,feed:mm};
  // Snapshotted annotation arguments are metric strings. Convert only
  // physical dimensions; counts, tool IDs and angular values are invariant.
  const lengths={dimensions:[0,1,2],tool:[2],taper:[0,2,3],reserves:[0,1],prep:[1],trimmed:[0,1],region:[1,2],rough:[0,1],finish:[0]};
  const tr=ncTranslator?.(language||'en',ncMessages)??((key,...args)=>ncMessages[key][1].replace(/\{(\d+)\}/g,(_,i)=>args[i]));
  const describe=(key,...values)=>{
   const inch=nc.inch&&lengths[key];
   if(inch)for(const i of lengths[key])values[i]=nc.description(Number(values[i]));
   let value=tr(key,...values);
   // Only axis references in known, generated annotations. Never change
   // operator-supplied names or the 'A' preposition between two dimensions.
   if(key==='frame')value=value.replace(/^A /,letter+' ').replace(' A0',' '+letter+'0').replace(' X /',' '+axial+' /');
   if(key==='continuous')value=value.replace(/\bA\b/,letter);
   if(key==='change')value=value.replace('XYZ A','XYZ '+letter);
   if(['regions','region','reserves','trimmed'].includes(key))value=value.replace(/\bX\b/,axial);
   if(key==='regions'||key==='region')value=value.replace(/\bA\b(?!.*\bA\b)/,orientation);
   return inch?value.replace(/\bMM\b/g,'IN'):value;
  };
  const comment=(...args)=>'('+describe(...args)+')';
  yield* [comment(fromStock?'roughTitle':finish?'finishTitle':'traceTitle'),
   ...(finish?[comment(fromStock?'stock':headers.some(op=>op.cutter==='tapered-ball')?'tapered':'ball'),
    ...(continuous?[comment('continuous')]:[])]:[]),
   comment('frame'),comment('inverse'),comment('start'),comment('change'),comment('dimensions',mm(diameter),mm(length),mm(safeZ)),
   ...(guard.axis?.exampleHardware?[]:[comment(guard.hardware?'hardware':'noHardware')]),
   ...(guard.outputWarning?[guard.warningFor?.(context)??guard.outputWarning]:[]),
   nc.unit+' G17 G90 G94 G40 G49 G80','G54 G61','M5','G0 Z'+nc.z(safeZ),'G0 X'+nc.xyz(0)+' Y'+nc.xyz(0),'G1 '+letter+'0.00000 F'+rate];
  let prior=-1,inverse=false;
  for(const m of moves){
   if(m.operationIndex!==prior){
    const op=headers[m.operationIndex];
    if(prior>=0)yield 'M5';
    const name=language?ncOperationName(op,language).normalize('NFD').replace(/[\u0300-\u036f]/g,''):op.name;
    yield '(OP '+(m.operationIndex+1)+' / '+text(name)+')';
    yield comment('tool',op.tool,language?ncToolName(op.cutter,language):op.cutter,op.diameter);
    if(op.excluded)yield comment('exclusion');
    for(const note of op.notes)yield comment(...note);
    if(op.stage)yield '('+describe(...op.stage)+(op.stage[0]==='rough'&&op.parameters.rotaryFinish.useRest?' / '+tr('rest'):'')+')';
    if(op.windows.length){
     yield comment('regions');
     for(const window of op.windows)yield comment(...window);
    }
    if(prior<0)yield 'T'+op.tool;
    if(op.change){
     if(op.tool===headers[prior].tool)yield comment('same');
     yield 'T'+op.tool+' M6';
     yield nc.unit+' G17 G90 G94 G40 G49 G80';yield 'G54 G61';yield 'G0 Z'+nc.z(safeZ);
    }
    yield 'S'+op.rpm+' M3';yield 'G4 P3';prior=m.operationIndex;
   }
   if(m.kind==='dwell')continue;
   const [x,,z,a]=m.b;
   if(m.kind==='cut'){
    if(!inverse){yield 'G93';inverse=true;}
    yield 'G1 '+axial+nc.xyz(x)+(finish?' Z'+nc.z(z):'')+' '+letter+deg(a)+' F'+m.feed.toFixed(6);
   }else{
    if(inverse){yield 'G94';inverse=false;}
    if(m.kind==='rapid')yield m.a[2]!==z?'G0 Z'+nc.z(z):'G0 '+axial+nc.xyz(x);
    else if(m.kind==='index')yield 'G1 '+letter+deg(a)+' F'+mm(m.feed);
    else yield 'G1 Z'+nc.z(z)+' F'+nc.feed(m.feed);
   }
  }
  yield 'G94';yield 'M5';yield 'M30';
 }
 function lines(options={}){
  if(post?.custom)throw Error('Use o exportador de pós-processadores personalizados.');
  if(!post&&!operations.some(e=>e.coolant)&&(options.outputUnit===undefined||options.outputUnit==='mm')&&options.manualPause!==true&&!options.language&&options.machineReturn==null&&(options.retractMethod===undefined||options.retractMethod==='clearanceHeight'))return emit();
  return engine.postRotaryLines(emit,post??engine.getPostProcessor(postProcessor),operations,engine,
   {...options,rotaryFrame,...(post?.id==='masso'?{massoMotion:{safeZ,bandMinimum:plan.bandMinimum}}:{})});
 }
 return {...plan,postProcessor,rate:Number(rate),rotaryWarning:guard.outputWarning,rotaryFrame,lines};
}
