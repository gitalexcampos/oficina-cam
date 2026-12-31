// Single-part indexed work. The setup uses the local axial frame.
const labels={
 mountingB:['Na montagem B, o X do modelo alinhado segue +Y da máquina e o Y segue −X. Oriente a peça nos eixos do modelo.','With B, aligned model X follows machine +Y and model Y follows −X. Orient the part in model axes.','Con B, X del modelo alineado sigue +Y de la máquina e Y sigue −X. Oriente la pieza en los ejes del modelo.','Bei B entspricht Modell-X der Maschinenachse +Y und Modell-Y der Achse −X. Richten Sie das Teil in Modellachsen aus.','Con B, X del modello allineato segue +Y della macchina e Y segue −X. Orienta il pezzo sugli assi del modello.','Avec B, le X du modèle aligné suit +Y de la machine et son Y suit −X. Orientez la pièce selon les axes du modèle.','При установке B ось X модели направлена вдоль +Y станка, а Y вдоль −X. Ориентируйте деталь в осях модели.','B kurulumunda modelin X ekseni tezgâhın +Y yönünü, Y ekseni −X yönünü izler. Parçayı model eksenlerine göre yönlendirin.','W ustawieniu B oś X wyrównanego modelu biegnie wzdłuż +Y maszyny, a Y wzdłuż −X. Zorientuj część w osiach modelu.','旋轉軸裝成 B 軸時，對齊後模型的 X 沿機台 +Y，模型的 Y 沿 −X。請依模型座標軸擺放工件。'],
 reserveX:["Reservas nas extremidades · X","End allowances · X","Reservas en los extremos · X","Schutzbereiche an den Enden · X","Margini alle estremità · X","Réserves aux extrémités · X","Запас на торцах · X","Uç payları · X","Rezerwy na końcach · X","兩端留料 · X"],
 sideLeft:["Esquerda","Left","Izquierda","Links","Sinistra","Gauche","Слева","Sol","Lewa","左"],
 sideRight:["Direita","Right","Derecha","Rechts","Destra","Droite","Справа","Sağ","Prawa","右"],
 sideInfo:["Meça de cada ponta do bloco para dentro. O limite vale para a borda da fresa.","Measure inward from each stock end. The limit applies to the cutter edge.","Mida desde cada extremo del material hacia dentro. El límite se aplica al filo de la fresa.","Von jedem Rohteilende nach innen messen. Die Grenze gilt für die Schneide.","Misurare verso l’interno da ciascuna estremità del grezzo. Il limite vale per il tagliente.","Mesurer depuis chaque extrémité du brut vers l’intérieur. La limite concerne le bord de la fraise.","Отступ от каждого торца заготовки внутрь. Ограничение относится к режущей кромке.","Kütüğün her iki ucundan içeriye doğru ölçün. Sınır kesici kenarı için geçerlidir.","Mierz od każdego końca półfabrykatu do wewnątrz. Limit dotyczy krawędzi frezu.","從素材兩端向內量測。此限制以刀具外緣為準。"],
 depthTool:["Cadastre placa, castanhas, haste e porta-ferramenta reais e confira o comprimento de corte. A continuidade do material no volume simulado não comprova resistência mecânica.","Define the actual chuck, jaws, shank and holder and check the flute length. Connected stock in the simulation does not prove mechanical strength.","Defina el plato, las garras, el mango y el portaherramientas reales y compruebe la longitud de corte. La continuidad del material simulado no demuestra su resistencia.","Erfassen Sie Futter, Spannbacken, Schaft und Halter mit realen Maßen und prüfen Sie die Schneidenlänge. Durchgehendes Material in der Simulation belegt keine Festigkeit.","Definire autocentrante, griffe, gambo e portautensile reali e verificare la lunghezza di taglio. La continuità del materiale simulato non prova la resistenza meccanica.","Renseignez les dimensions réelles du mandrin, des mors, de la queue et du porte-outil et vérifiez la longueur de coupe. La continuité du brut simulé ne prouve pas sa résistance.","Задайте фактические размеры патрона, кулачков, хвостовика и держателя и проверьте длину резания. Непрерывность материала в симуляции не доказывает его прочность.","Ayna, çeneler, sap ve tutucunun gerçek ölçülerini girin ve kesici boyunu kontrol edin. Simülasyonda malzemenin kesintisiz olması dayanımı kanıtlamaz.","Wprowadź rzeczywiste wymiary uchwytu, szczęk, chwytu i oprawki oraz sprawdź długość ostrza. Ciągłość materiału w symulacji nie potwierdza wytrzymałości.","請輸入實際的夾頭、夾爪、刀柄及刀把尺寸並檢查刃長。模擬中材料連通不代表強度足夠。"],
 indexedFloor:["Por padrão, o corte para em G54 Z0. Só novas operações 3+1 aceitam limite inferior personalizado negativo.","Cutting stops at G54 Z0 by default. Only new 3+1 operations accept a negative custom bottom limit.","Por defecto el corte se detiene en G54 Z0. Solo las operaciones 3+1 nuevas admiten un límite inferior personalizado negativo.","Standardmäßig endet der Schnitt bei G54 Z0. Nur neue 3+1-Operationen erlauben eine negative benutzerdefinierte Untergrenze.","Per impostazione predefinita il taglio si ferma a G54 Z0. Solo le nuove operazioni 3+1 accettano un limite inferiore personalizzato negativo.","Par défaut, la coupe s’arrête à G54 Z0. Seules les nouvelles opérations 3+1 acceptent une limite basse personnalisée négative.","По умолчанию резание ограничено G54 Z0. Отрицательная нижняя граница вручную доступна только для новых операций 3+1.","Varsayılan kesim sınırı G54 Z0’dır. Yalnızca yeni 3+1 işlemlerinde özel alt sınır negatif olabilir.","Domyślnie skrawanie kończy się na G54 Z0. Tylko nowe operacje 3+1 dopuszczają ujemny własny limit dolny.","預設加工至 G54 Z0。只有新建的 3+1 作業可自訂負的下限。"],
 stockMin:["Mínimo por lado","Minimum per side","Mínimo por lado","Minimum je Seite","Minimo per lato","Minimum par côté","Минимум с каждой стороны","Her tarafta minimum","Minimum na stronę","每側最小值"],
 badSides:["Confira as reservas. Mantenha o mínimo por lado e deixe uma faixa para o corte.","Check both end allowances. Keep the minimum per side and leave room for cutting.","Compruebe las reservas. Respete el mínimo por lado y deje espacio para cortar.","Schutzbereiche prüfen. Mindestmaß je Seite einhalten und Platz zum Fräsen lassen.","Controllare i margini. Rispettare il minimo per lato e lasciare spazio per il taglio.","Vérifiez les réserves. Respectez le minimum de chaque côté et laissez de la place pour la coupe.","Проверьте запас. Соблюдайте минимум с каждой стороны и оставьте место для обработки.","Her iki uç payını kontrol edin. Her iki tarafta minimum payı koruyun ve kesim için yer bırakın.","Sprawdź rezerwy. Zachowaj minimum na stronę i zostaw pas na skrawanie.","請檢查兩端留料。保持每側最小值，並留出切削空間。"],
 safeIndexed:["Z acima do topo do modelo nesta posição. A retração respeita também a folga de giro.","Z above the model top at this angle. Retracts also respect rotary clearance.","Z sobre el modelo en esta posición. Las retracciones respetan la holgura de giro.","Z über der Modelloberseite bei diesem Winkel. Der Rückzug berücksichtigt auch den Drehfreiraum.","Z sopra il modello in questa posizione. La retrazione rispetta anche il gioco di rotazione.","Z au-dessus du modèle dans cette position. Le retrait respecte aussi la garde de rotation.","Z над моделью в этом положении. Отвод учитывает зазор при вращении.","Bu açıda modelin üst yüzeyinden itibaren Z yüksekliği. Geri çekmelerde dönüş emniyet mesafesi de dikkate alınır.","Z powyżej góry modelu w tej pozycji. Wycofanie uwzględnia też prześwit obrotu.","此角度下模型頂面上方的 Z。提刀高度也會顧及旋轉間隙。"],
 safeRadial:["Z acima da superfície do cilindro. A retração respeita também a folga de giro.","Z above the cylinder surface. Retracts also respect rotary clearance.","Z sobre el cilindro. Las retracciones respetan la holgura de giro.","Z über der Zylinderoberfläche. Der Rückzug berücksichtigt auch den Drehfreiraum.","Z sopra il cilindro. La retrazione rispetta anche il gioco di rotazione.","Z au-dessus du cylindre. Le retrait respecte aussi la garde de rotation.","Z над поверхностью цилиндра. Отвод учитывает зазор при вращении.","Silindir yüzeyinden itibaren Z yüksekliği. Geri çekmelerde dönüş emniyet mesafesi de dikkate alınır.","Z powyżej powierzchni walca. Wycofanie uwzględnia też prześwit obrotu.","圓柱表面上方的 Z。提刀高度也會顧及旋轉間隙。"],
 batch:["Calcular várias posições de A","Calculate multiple A positions","Calcular varias posiciones de A","Mehrere A-Positionen berechnen","Calcola più posizioni di A","Calculer plusieurs positions de A","Рассчитать несколько положений A","Birden fazla A konumunu hesapla","Oblicz kilka pozycji A","計算多個 A 軸位置"],
 batchHint:["A posição atual vem primeiro. Selecione os outros ângulos na ordem de corte. Use bloco, silhueta ou furos manuais.","The current position comes first. Pick the other angles in cutting order. Use stock, silhouette or manual holes.","La posición actual va primero. Elige los demás ángulos en orden de corte. Usa bloque, silueta o agujeros manuales.","Die aktuelle Position kommt zuerst. Weitere Winkel in Schnittreihenfolge wählen. Rohteil, Silhouette oder manuelle Bohrungen verwenden.","Si inizia dalla posizione attuale. Seleziona gli altri angoli in ordine di taglio. Usa grezzo, sagoma o fori manuali.","La position actuelle passe en premier. Choisissez les autres angles dans l’ordre de coupe. Utilisez le brut, la silhouette ou des trous manuels.","Первой идёт текущая позиция. Выберите остальные углы в порядке обработки. Используйте заготовку, силуэт или ручные отверстия.","Önce mevcut konum işlenir. Diğer açıları kesim sırasına göre seçin. Kütük, silüet veya elle girilen delikleri kullanın.","Bieżąca pozycja jest pierwsza. Wybierz pozostałe kąty w kolejności skrawania. Użyj półfabrykatu, zarysu lub otworów ręcznych.","目前位置排在第一個。請依切削順序選取其他角度。請使用素材、外輪廓或手動孔。"],
 extraAngle:["Outro ângulo · °","Other angle · °","Otro ángulo · °","Weiterer Winkel · °","Altro angolo · °","Autre angle · °","Другой угол · °","Başka bir açı · °","Inny kąt · °","其他角度 · °"],
 addAngle:["+ Incluir","+ Add","+ Añadir","+ Hinzufügen","+ Aggiungi","+ Ajouter","+ Добавить","+ Ekle","+ Dodaj","+ 新增"],
 removeAngle:["Remover posição","Remove position","Eliminar posición","Position entfernen","Rimuovi posizione","Supprimer la position","Убрать положение","Konumu kaldır","Usuń pozycję","移除位置"],
 sameAngle:["Esta posição de A já está na sequência.","This A position is already in the sequence.","Esta posición de A ya está en la secuencia.","Diese A-Position ist bereits in der Folge.","Questa posizione A è già nella sequenza.","Cette position de A figure déjà dans la séquence.","Это положение A уже есть в последовательности.","Bu A konumu zaten sıralamada var.","Ta pozycja A jest już w sekwencji.","此 A 軸位置已在順序中。"],
 batchLimit:["O programa comporta até 20 operações. Cada ângulo usa uma operação.","Up to 20 operations per program. Each angle uses one operation.","Hasta 20 operaciones por programa. Cada ángulo usa una operación.","Bis zu 20 Operationen pro Programm. Jeder Winkel belegt eine Operation.","Fino a 20 operazioni per programma. Ogni angolo usa un’operazione.","20 opérations par programme au maximum. Chaque angle correspond à une opération.","До 20 операций в программе. На каждый угол нужна одна операция.","Program başına en fazla 20 operasyon. Her açı bir operasyon kullanır.","Program mieści do 20 operacji. Każdy kąt zajmuje jedną operację.","每個程式最多 20 個作業。每個角度使用一個作業。"],
 batchArea:["Para várias posições, use bloco, silhueta sem abas ou furos manuais. Selecione regiões específicas em cada posição separadamente.","For multiple positions, use stock, a silhouette without tabs or manual holes. Select specific regions separately at each position.","Usa bloque, silueta sin pestañas o agujeros manuales. Selecciona las regiones específicas en cada posición por separado.","Rohteil, Silhouette ohne Stege oder manuelle Bohrungen verwenden. Bestimmte Bereiche für jede Position separat wählen.","Usa grezzo, sagoma senza ponticelli o fori manuali. Seleziona le aree specifiche per ogni posizione separatamente.","Utilisez le brut, une silhouette sans attaches ou des trous manuels. Sélectionnez les zones spécifiques séparément pour chaque position.","Используйте заготовку, силуэт без перемычек или ручные отверстия. Для каждого положения выбирайте отдельные области заново.","Birden fazla konum için kütüğü, tutma köprüsü olmayan silüeti veya elle girilen delikleri kullanın. Belirli bölgeleri her konumda ayrı seçin.","Dla kilku pozycji użyj półfabrykatu, zarysu bez mostków lub otworów ręcznych. Konkretne obszary wybieraj w każdej pozycji osobno.","多個位置時，請使用素材、無連接橋的外輪廓或手動孔。特定區域請在各位置分別選取。"],
 chooseAngles:["Escolha pelo menos mais uma posição. Confirme o ângulo digitado com Incluir.","Choose at least one more position. Confirm a typed angle with Add.","Elige al menos otra posición. Confirma el ángulo escrito con Añadir.","Mindestens eine weitere Position wählen. Eingaben mit Hinzufügen bestätigen.","Scegli almeno un’altra posizione. Conferma l’angolo con Aggiungi.","Choisissez une autre position au minimum. Confirmez l’angle saisi avec Ajouter.","Выберите ещё хотя бы одну позицию. Подтвердите угол кнопкой «Добавить».","En az bir konum daha seçin. Yazdığınız açıyı Ekle ile onaylayın.","Wybierz co najmniej jeszcze jedną pozycję. Wpisany kąt potwierdź przyciskiem Dodaj.","請至少再選擇一個位置。輸入的角度請按「新增」確認。"],
 batchAdd:["+ Adicionar {n} operações","+ Add {n} operations","+ Añadir {n} operaciones","+ {n} Operationen hinzufügen","+ Aggiungi {n} operazioni","+ Ajouter {n} opérations","+ Добавить операции ({n})","+ {n} operasyon ekle","+ Dodaj {n} operacji","+ 新增 {n} 個作業"],
 batchReady:["{n} percursos calculados. A prévia mostra a primeira posição. Adicione as operações para conferir cada posição na árvore.","{n} paths calculated. The preview shows the first position. Add the operations to inspect each position in the tree.","{n} trayectorias calculadas. La vista muestra la primera posición. Añade las operaciones para ver cada posición en el árbol.","{n} Bahnen berechnet. Die Vorschau zeigt die erste Position. Operationen hinzufügen, um jede Position im Baum zu prüfen.","{n} percorsi calcolati. Anteprima della prima posizione. Aggiungi le operazioni per esaminare ogni posizione nell’albero.","{n} parcours calculés. Aperçu de la première position. Ajoutez les opérations pour les vérifier dans l’arbre.","Рассчитано траекторий — {n}. Показана первая позиция. Добавьте операции, чтобы проверить каждую позицию в дереве.","{n} takım yolu hesaplandı. Önizlemede ilk konum gösterilir. Her konumu ağaçta incelemek için operasyonları ekleyin.","Obliczono {n} ścieżek narzędzia. Podgląd pokazuje pierwszą pozycję. Dodaj operacje, aby sprawdzić każdą pozycję w drzewie.","已計算 {n} 條刀具路徑。預覽顯示第一個位置。新增作業後，即可在作業樹中檢查各位置。"],
 batchFirst:["Calcule todas as posições antes de adicionar as operações.","Calculate all positions before adding operations.","Calcula todas las posiciones antes de añadir las operaciones.","Vor dem Hinzufügen alle Positionen berechnen.","Calcola tutte le posizioni prima di aggiungere le operazioni.","Calculez toutes les positions avant d’ajouter les opérations.","Перед добавлением операций рассчитайте все позиции.","Operasyonları eklemeden önce tüm konumları hesaplayın.","Oblicz wszystkie pozycje przed dodaniem operacji.","請先計算所有位置，再新增作業。"],
 singlePosition:["Uma única posição de corte. Para usinar outro lado, adicione uma operação em outro ângulo.","Only one cutting position. To machine another side, add an operation at a different angle.","Una sola posición de corte. Para mecanizar otro lado, añada una operación en otro ángulo.","Nur eine Schnittposition. Für eine weitere Seite eine Operation mit anderem Winkel hinzufügen.","Una sola posizione di taglio. Per lavorare un altro lato, aggiungi una lavorazione con un angolo diverso.","Une seule position de coupe. Pour usiner un autre côté, ajoutez une opération à un angle différent.","Одна позиция резания. Для обработки другой стороны добавьте операцию под другим углом.","Tek kesim konumu. Başka bir yüzü işlemek için farklı açıda bir operasyon ekleyin.","Tylko jedna pozycja skrawania. Aby obrobić inną stronę, dodaj operację pod innym kątem.","只有一個切削位置。若要加工另一側，請以不同角度新增作業。"],
 noTurn:["Só A0° selecionado. A peça não vai girar. Para usinar o verso, crie outra operação em A180°.","Only A0° selected. The part will not rotate. To cut the opposite side, create another operation at A180°.","Solo A0° seleccionado. La pieza no girará. Para la cara opuesta, cree otra operación a A180°.","Nur A0° ausgewählt. Das Werkstück dreht sich nicht. Für die Rückseite eine weitere Operation bei A180° anlegen.","È selezionato solo A0°. Il pezzo non ruota. Per il lato opposto crea una lavorazione ad A180°.","Seul A0° est sélectionné. La pièce ne tournera pas. Créez une autre opération à A180° pour usiner le dos.","Выбрано только A0°. Деталь не будет вращаться. Для обработки обратной стороны добавьте операцию при A180°.","Yalnızca A0° seçili. Parça dönmeyecek. Karşı yüzü işlemek için A180° konumunda başka bir operasyon oluşturun.","Wybrano tylko A0°. Część się nie obróci. Aby obrobić drugą stronę, utwórz kolejną operację w A180°.","只選了 A0°，工件不會旋轉。若要切削對側，請在 A180° 另建一個作業。"],
 fixedHint:["Em 3+1, o eixo A gira entre posições e fica parado durante o corte.","In 3+1, the A axis turns between positions and stays still during the cut.","En 3+1, el eje A gira entre posiciones y permanece fijo durante el corte.","Bei 3+1 dreht sich die A-Achse zwischen den Positionen und steht beim Fräsen still.","In 3+1, l’asse A ruota tra le posizioni e resta fermo durante il taglio.","En 3+1, l’axe A tourne entre les positions et reste fixe pendant la coupe.","В режиме 3+1 ось A поворачивается между позициями и остаётся неподвижной во время резания.","3+1 modunda A ekseni konumlar arasında döner ve kesim sırasında sabit kalır.","W trybie 3+1 oś A obraca się między pozycjami i stoi podczas skrawania.","3+1 時，A 軸在位置之間旋轉，切削期間保持不動。"],
 editAngle:["Para mudar o ângulo desta operação, abra Geometria.","Open Geometry to change this operation’s angle.","Abra Geometría para cambiar el ángulo de esta operación.","Den Winkel dieser Operation unter Geometrie ändern.","Apri Geometria per cambiare l’angolo della lavorazione.","Ouvrez Géométrie pour modifier l’angle de cette opération.","Измените угол этой операции на вкладке «Геометрия».","Bu operasyonun açısını değiştirmek için Geometri sekmesini açın.","Aby zmienić kąt tej operacji, otwórz sekcję Geometria.","請開啟「幾何」變更此作業的角度。"],
 next:["Escolha um ângulo e uma operação 2D ou 3D. Para calcular vários ângulos de uma vez, abra Geometria.","Pick an angle and a 2D or 3D operation. Open Geometry to calculate several angles at once.","Elige un ángulo y una operación 2D o 3D. Abre Geometría para calcular varios ángulos a la vez.","Winkel und 2D- oder 3D-Operation wählen. Unter Geometrie lassen sich mehrere Winkel auf einmal berechnen.","Scegli un angolo e una lavorazione 2D o 3D. Apri Geometria per calcolare più angoli insieme.","Choisissez un angle et une opération 2D ou 3D. Ouvrez Géométrie pour calculer plusieurs angles à la fois.","Выберите угол и операцию 2D или 3D. Для одновременного расчёта нескольких углов откройте вкладку «Геометрия».","Bir açı ve 2B veya 3B operasyon seçin. Birden fazla açıyı aynı anda hesaplamak için Geometri sekmesini açın.","Wybierz kąt i operację 2D lub 3D. Aby obliczyć kilka kątów naraz, otwórz sekcję Geometria.","請選擇角度與 2D 或 3D 作業。開啟「幾何」可一次計算多個角度。"],
 reviewMachine:['Máquina alterada. Recalcule as operações.','Machine changed. Recalculate operations.','Máquina modificada. Recalcule las operaciones.','Maschine geändert. Bearbeitungen neu berechnen.','Macchina modificata. Ricalcolare le operazioni.','Machine modifiée. Recalculez les opérations.',"Станок изменён. Пересчитайте операции.","Tezgâh değişti. Operasyonları yeniden hesaplayın.","Zmieniono maszynę. Przelicz operacje ponownie.",'機台已變更。請重新計算作業。'],
 beta:['Experimental','Experimental',"Experimental", "Experimentell", "Sperimentale", "Expérimental", "Экспериментально","Deneysel","Eksperymentalne",'實驗性'],
 shape:['Formato','Shape','Forma','Form','Forma','Forme',"Форма","Şekil","Kształt",'形狀'],
 geometry:['Bloco e eixo','Stock and axis',"Bloque y eje", "Rohteil und Achse", "Grezzo e asse", "Brut et axe","Заготовка и ось","Kütük ve eksen","Półfabrykat i oś",'素材與軸'],
 box:['Retangular','Rectangular',"Rectangular", "Rechteckig", "Rettangolare", "Rectangulaire","Прямоугольная","Dikdörtgen","Prostokątny",'矩形'],
 cylinder:['Cilíndrico','Cylindrical',"Cilíndrico", "Zylindrisch", "Cilindrico", "Cylindrique","Цилиндрическая","Silindirik","Walcowy",'圓柱'],
 length:['Comprimento X','X length',"Longitud X", "Länge X", "Lunghezza X", "Longueur X","Длина по X","X uzunluğu","Długość X",'X 長度'],
 width:['Largura Y','Y width',"Anchura Y", "Breite Y", "Larghezza Y", "Largeur Y","Ширина по Y","Y genişliği","Szerokość Y",'Y 寬度'],
 height:['Altura Z','Z height',"Altura Z", "Höhe Z", "Altezza Z", "Hauteur Z","Высота по Z","Z yüksekliği","Wysokość Z",'Z 高度'],
 diameter:['Diâmetro','Diameter',"Diámetro", "Durchmesser", "Diametro", "Diamètre","Диаметр","Çap","Średnica",'直徑'],
 offsetY:['Centro Y','Y centre',"Centro Y", "Mitte Y", "Centro Y", "Centre Y","Центр по Y","Y merkezi","Środek Y",'Y 中心'],
 offsetZ:['Centro Z','Z centre',"Centro Z", "Mitte Z", "Centro Z", "Centre Z","Центр по Z","Z merkezi","Środek Z",'Z 中心'],
 centre:['G54 no centro do bloco. Informe o deslocamento do eixo A em Y e Z a partir do centro do modelo orientado.','G54 at stock centre. Enter A-axis offsets in Y and Z from the oriented model centre.',"G54 en el centro del bloque. Indique los desplazamientos del eje A en Y y Z respecto al centro del modelo orientado.", "G54 liegt in der Rohteilmitte. Geben Sie den Versatz der A-Achse in Y und Z zur Mitte des ausgerichteten Modells ein.", "G54 al centro del grezzo. Inserire gli scostamenti dell’asse A in Y e Z rispetto al centro del modello orientato.", "G54 au centre du brut. Indiquez les décalages de l’axe A en Y et Z par rapport au centre du modèle orienté.","G54 в центре заготовки. Введите смещения оси A по Y и Z от центра ориентированной модели.","G54 kütüğün merkezindedir. A ekseninin Y ve Z ofsetlerini, yönlendirilmiş modelin merkezini referans alarak girin.","G54 w środku półfabrykatu. Podaj przesunięcie osi A w Y i Z względem środka zorientowanego modelu.",'G54 位於素材中心。請輸入 A 軸相對於擺放後模型中心的 Y、Z 偏移。'],
 protection:['Giro e segurança','Indexing and clearance',"Indexado y seguridad", "Indexierung und Sicherheit", "Indicizzazione e sicurezza", "Indexage et sécurité","Индексация и зазор","İndeksleme ve emniyet mesafesi","Obrót i bezpieczeństwo",'分度與間隙'],
 fixtureRadius:['Raio da fixação','Fixture radius',"Radio de la sujeción", "Spannmittelradius", "Raggio di staffaggio", "Rayon du dispositif de serrage","Радиус крепления","Bağlama elemanı yarıçapı","Promień mocowania",'夾治具半徑'],
 clearance:['Folga radial','Radial clearance',"Holgura radial", "Radialer Abstand", "Distanza radiale di sicurezza", "Dégagement radial","Радиальный зазор","Radyal emniyet mesafesi","Prześwit promieniowy",'徑向間隙'],
 speed:['Avanço A · °/min','A feed · °/min',"Avance A · °/min", "Vorschub A · °/min", "Avanzamento A · °/min", "Avance A · °/min","Подача A · °/мин","A ilerlemesi · °/dk","Posuw A · °/min",'A 軸進給 · °/min'],
 reverse:['Inverter sentido físico de A','Reverse physical A direction',"Invertir el sentido físico del eje A", "Drehrichtung der A-Achse umkehren", "Inverti il senso di rotazione dell’asse A", "Inverser le sens de rotation de l’axe A","Инвертировать физическое направление A","Fiziksel A yönünü tersine çevir","Odwróć fizyczny kierunek A",'反轉 A 軸實際旋轉方向'],
 warning:['Confira o curso Z, a placa e o contraponto. O raio informado protege o giro. As colisões com a fixação durante o corte não são verificadas.','Check Z travel, chuck and tailstock. The specified radius protects indexing. Fixture collisions during cutting are not checked.',"Compruebe el recorrido Z, el plato y el contrapunto. El radio indicado protege el giro. No se comprueban las colisiones con la sujeción durante el corte.", "Prüfen Sie den Z-Verfahrweg, das Spannfutter und den Reitstock. Der angegebene Radius sichert die Drehung ab. Kollisionen mit Spannmitteln während des Fräsens werden nicht geprüft.", "Verificare la corsa Z, il mandrino portapezzo e la contropunta. Il raggio specificato protegge la rotazione. Il software non controlla le collisioni con lo staffaggio durante il taglio.", "Vérifiez la course en Z, le mandrin et la contre-pointe. Le rayon indiqué protège la rotation. Les collisions avec les dispositifs de serrage ne sont pas vérifiées pendant la coupe.","Проверьте ход Z, зажимной патрон и заднюю бабку. Заданный радиус учитывается для безопасности индексации. Столкновения с креплениями при резании не проверяются.","Z hareket sınırlarını, aynayı ve gezer puntayı kontrol edin. Belirtilen yarıçap indeksleme için koruma sağlar. Kesim sırasında bağlama elemanlarıyla çarpışma kontrol edilmez.","Sprawdź przejazd Z, uchwyt i konik. Podany promień chroni obrót. Kolizje z mocowaniem podczas skrawania nie są sprawdzane.",'請檢查 Z 行程、夾頭與尾座。輸入的半徑可保護分度動作。切削期間不檢查與夾治具的碰撞。'],
 activate:["Aplicar bloco","Apply stock","Aplicar bloque","Rohteil übernehmen","Applica grezzo","Appliquer le brut","Применить заготовку","Kütüğü uygula","Zastosuj półfabrykat","套用素材"],
 close:['Cancelar','Cancel',"Cancelar", "Abbrechen", "Annulla", "Annuler","Отмена","İptal","Anuluj",'取消'],
 exit:['Voltar a 3 eixos','Return to 3 axes',"Volver a 3 ejes", "Zurück zu 3 Achsen", "Torna a 3 assi", "Revenir à 3 axes","Вернуться к 3 осям","3 eksene dön","Wróć do 3 osi",'回到 3 軸'],
 angle:['Posição A · graus','A position · degrees',"Posición A · grados", "Position A · Grad", "Posizione A · gradi", "Position A · degrés","Положение A · градусы","A konumu · derece","Pozycja A · stopnie",'A 軸位置 · 度'],
 at:['Aplicar ângulo','Apply angle',"Aplicar ángulo", "Winkel anwenden", "Applica angolo", "Appliquer l’angle","Применить угол","Açıyı uygula","Zastosuj kąt",'套用角度'],
 applied:['Posição de corte','Cutting position',"Posición de corte", "Bearbeitungsposition", "Posizione di taglio", "Position de coupe","Положение обработки","Kesim konumu","Pozycja skrawania",'切削位置'],
 limit:['Z mínimo para giro','Minimum indexing Z',"Z mínima para girar", "Mindest-Z zum Drehen", "Z minima per la rotazione", "Z minimal pour la rotation","Минимальная Z для индексации","Minimum indeksleme Z değeri","Minimalne Z do obrotu",'最低分度 Z'],
 single:['Use apenas um modelo 3D, sem montagem, cópias, imagens ou desenhos vetoriais.','Use a single 3D model without a layout, copies, images or vector drawings.',"Use un único modelo 3D sin montaje, copias, imágenes ni dibujos vectoriales.", "Verwenden Sie ein einzelnes 3D-Modell ohne Anordnung, Kopien, Bilder oder Vektorzeichnungen.", "Usare un solo modello 3D senza disposizione multipla, copie, immagini o disegni vettoriali.", "Utilisez un seul modèle 3D, sans assemblage, copies, images ni dessins vectoriels.","Используйте одну 3D-модель без компоновки, копий, изображений или векторных чертежей.","Yerleşim, kopya, görüntü veya vektör çizimi olmadan tek bir 3B model kullanın.","Użyj tylko jednego modelu 3D, bez złożenia, kopii, obrazów i rysunków wektorowych.",'請使用單一 3D 模型，不含排版、複本、影像或向量圖。'],
 unsupported:['Use uma operação XYZ sem material restante nem altura de operação anterior.','Use an XYZ operation without rest machining or previous operation height.',"Use una operación XYZ sin mecanizado de restos ni altura de la operación anterior.", "Wählen Sie eine XYZ-Bearbeitung ohne Restbearbeitung und ohne Höhenbezug zur vorherigen Operation.", "Usare un’operazione XYZ senza ripresa del residuo né riferimento alla quota dell’operazione precedente.", "Utilisez une opération XYZ sans reprise de matière résiduelle ni référence à la hauteur de l’opération précédente.","Используйте операцию XYZ без обработки остатков и без привязки высоты к предыдущей операции.","Kalan talaş işlemeyi veya önceki operasyonun yüksekliğini kullanmayan bir XYZ operasyonu seçin.","Użyj operacji XYZ bez pozostałego materiału i bez wysokości poprzedniej operacji.",'請使用 XYZ 作業，不使用殘料加工或前一作業的高度。'],
 invalid:['Verifique dimensões, folga e avanço de A.','Check stock dimensions, clearance and A feed.',"Revise las dimensiones del bloque, la holgura y el avance de A.", "Prüfen Sie die Rohteilmaße, den Sicherheitsabstand und den Vorschub der A-Achse.", "Verificare le dimensioni del grezzo, la distanza di sicurezza e l’avanzamento di A.", "Vérifiez les dimensions du brut, le dégagement et l’avance de l’axe A.","Проверьте размеры заготовки, зазор и подачу по A.","Kütük boyutlarını, emniyet mesafesini ve A ilerlemesini kontrol edin.","Sprawdź wymiary, prześwit i posuw A.",'請檢查素材尺寸、間隙與 A 軸進給。'],
 outside:['O modelo ultrapassa o bloco. Verifique o tamanho e o centro do eixo.','Model exceeds stock. Check dimensions and axis centre.',"El modelo sobresale del bloque. Revise las dimensiones y el centro del eje.", "Das Modell ragt aus dem Rohteil heraus. Prüfen Sie die Maße und die Lage der Drehachse.", "Il modello sporge dal grezzo. Verificare le dimensioni e il centro di rotazione.", "Le modèle dépasse du brut. Vérifiez les dimensions et le centre de rotation.","Модель выходит за границы заготовки. Проверьте размеры и центр оси.","Model kütüğün dışına taşıyor. Boyutları ve eksen merkezini kontrol edin.","Model wykracza poza półfabrykat. Sprawdź rozmiar i środek osi.",'模型超出素材。請檢查尺寸與軸中心。'],
 badAngle:['Use um ângulo entre −360° e 360°, com até três casas decimais.','Use an angle from −360° to 360° with up to three decimal places.',"Indique un ángulo entre −360° y 360° con un máximo de tres decimales.", "Geben Sie einen Winkel zwischen −360° und 360° mit höchstens drei Nachkommastellen ein.", "Inserire un angolo tra −360° e 360° con un massimo di tre decimali.", "Saisissez un angle entre −360° et 360° avec trois décimales au maximum.","Введите угол от −360° до 360° с точностью до трёх знаков после запятой.","−360° ile 360° arasında en fazla üç ondalık basamaklı bir açı kullanın.","Użyj kąta od −360° do 360°, z maksymalnie trzema miejscami po przecinku.",'請使用 −360° 到 360° 之間、最多三位小數的角度。'],
 locked:['Configure o eixo antes de adicionar operações. Para alterar o bloco, use um projeto sem operações.','Set up the axis before adding operations. To change the stock, use a project without operations.',"Configure el eje antes de añadir operaciones. Para cambiar el bloque, use un proyecto sin operaciones.", "Richten Sie die Achse ein, bevor Sie Operationen hinzufügen. Das Rohteil lässt sich nur in einem Projekt ohne Operationen ändern.", "Configurare l’asse prima di aggiungere operazioni. Per modificare il grezzo, usare un progetto senza operazioni.", "Configurez l’axe avant d’ajouter des opérations. Pour modifier le brut, utilisez un projet sans opérations.","Настройте ось до добавления операций. Для изменения заготовки используйте проект без операций.","Operasyon eklemeden önce ekseni ayarlayın. Kütüğü değiştirmek için operasyon içermeyen bir proje kullanın.","Skonfiguruj oś przed dodaniem operacji. Aby zmienić półfabrykat, użyj projektu bez operacji.",'請先設定旋轉軸，再新增作業。若要變更素材，請使用沒有作業的專案。'],
 busy:['Termine o cálculo, a orientação ou a edição antes de continuar.','Finish the calculation, orientation or edit first.',"Finalice el cálculo, la orientación o la edición antes de continuar.", "Schließen Sie zuerst die Berechnung, die Ausrichtung oder die Bearbeitung der Einstellungen ab.", "Terminare il calcolo, l’orientamento o la modifica prima di continuare.", "Terminez le calcul, l’orientation ou la modification avant de continuer.","Сначала завершите расчёт, ориентацию или редактирование.","Önce hesaplamayı, yönlendirmeyi veya düzenlemeyi bitirin.","Zakończ obliczenia, orientację lub edycję przed kontynuowaniem.",'請先完成計算、擺放方向或編輯。'],
 post:["O modo 3+1 requer um pós com indexação A e uma montagem sem fixadores planos.", "3+1 requires an A-axis indexing post and a setup without planar fixtures.", "3+1 requiere un posprocesador con indexación A y un montaje sin fijaciones planas.", "3+1 erfordert einen Postprozessor mit A-Indexierung und einen Aufbau ohne flache Spannmittel.", "3+1 richiede un postprocessor con indicizzazione A e un montaggio senza staffaggi piani.", "Le mode 3+1 requiert un post-processeur avec indexation A et un montage sans bridages plans.","Для режима 3+1 нужен постпроцессор с индексацией по оси A и установка без плоских креплений.","3+1 için A ekseninde indekslemeyi destekleyen bir post işlemci ve düzlemsel bağlama elemanı içermeyen bir kurulum gerekir.","Tryb 3+1 wymaga postprocesora z indeksowaniem A i ustawienia bez mocowań płaskich.","3+1 需要支援 A 軸分度的後處理器，以及不含平面夾治具的加工設定。"],
 review:['O ângulo mudou. Selecione novamente a geometria desta operação.','Angle changed. Select this operation’s geometry again.',"El ángulo ha cambiado. Vuelva a seleccionar la geometría de esta operación.", "Der Winkel hat sich geändert. Wählen Sie die Geometrie dieser Operation erneut aus.", "L’angolo è cambiato. Selezionare di nuovo la geometria dell’operazione.", "L’angle a changé. Sélectionnez à nouveau la géométrie de cette opération.","Угол изменён. Повторно выберите геометрию этой операции.","Açı değişti. Bu operasyonun geometrisini yeniden seçin.","Kąt się zmienił. Wybierz ponownie geometrię tej operacji.",'角度已變更。請重新選取此作業的幾何。'],
 sim:['A remoção se acumula nas posições marcadas, na ordem da árvore. Selecione uma posição para ir ao início do corte.','Cuts accumulate across checked positions in tree order. Select a position to jump to the start of its cut.','La retirada se acumula en las posiciones marcadas en orden. Seleccione una posición para ir al inicio del corte.','Der Abtrag bleibt über alle ausgewählten Positionen erhalten. Position wählen, um zum Schnittanfang zu springen.','Il materiale asportato resta rimosso nelle posizioni selezionate, in ordine. Selezionare una posizione per andare a inizio taglio.','La matière retirée reste enlevée au fil des positions cochées. Sélectionnez une position pour aller au début de la coupe.',"Съём материала накапливается по отмеченным положениям в порядке дерева. Выберите положение, чтобы перейти к началу обработки в нём.","İşaretli konumlardaki kesimler ağaç sırasıyla birikir. Kesimin başlangıcına gitmek için bir konum seçin.","Usuwanie materiału kumuluje się w zaznaczonych pozycjach, w kolejności drzewa. Wybierz pozycję, aby przejść do początku skrawania.",'依作業樹順序，累積已勾選位置的切除。選取某個位置可跳到其切削起點。'],
 indexing:['Giro do eixo A','Indexing A','Giro del eje A','A-Achse dreht','Rotazione asse A','Rotation de l’axe A',"Индексация A","A ekseni indeksleniyor","Obrót osi A",'A 軸分度'],
 grid:['Resolução do volume','Volume resolution','Resolución del volumen','Volumenauflösung','Risoluzione del volume','Résolution du volume',"Разрешение объёмной модели","Hacim çözünürlüğü","Rozdzielczość objętości",'體積解析度'],
 limitGrid:['Detalhes menores que a resolução podem não aparecer.','Details smaller than the resolution may be lost.','Los detalles menores que la resolución pueden perderse.','Kleinere Details als die Auflösung können verloren gehen.','I dettagli più piccoli della risoluzione potrebbero non apparire.','Les détails plus fins que la résolution peuvent disparaître.',"Элементы меньше разрешения могут потеряться.","Çözünürlükten küçük ayrıntılar kaybolabilir.","Szczegóły mniejsze niż rozdzielczość mogą nie być widoczne.",'小於解析度的細節可能遺失。'],
 accumulated:['Simulação acumulada','Cumulative simulation','Simulación acumulada','Kumulative Simulation','Simulazione cumulativa','Simulation cumulée',"Накопительная симуляция","Birikimli simülasyon","Symulacja skumulowana",'累積模擬'],
 hint:['O giro começa em A0° e usa o avanço angular programado, sem aceleração de A. A marca âmbar acompanha a peça. A simulação não verifica colisões com a fixação.','Indexing starts at A0° at the programmed angular feed, without A acceleration. The amber mark follows the part. Fixture collisions are not checked.','Giro desde A0° al avance angular programado, sin aceleración de A. La marca ámbar gira con la pieza. No se verifican colisiones con la sujeción.','Drehung ab A0° mit programmiertem Winkelvorschub ohne Beschleunigung von A. Die gelbe Markierung dreht sich mit dem Werkstück. Keine Prüfung auf Kollisionen mit Spannmitteln.','Rotazione da A0° con avanzamento angolare programmato, senza accelerazione di A. Il segno ambra segue il pezzo. Collisioni con i fissaggi non verificate.','Rotation depuis A0° à l’avance programmée sans accélération de A. Le repère orange suit la pièce. Les collisions avec les fixations ne sont pas vérifiées.',"Индексация начинается с A0° при заданной угловой подаче без учёта ускорения оси A. Янтарная метка движется вместе с деталью. Столкновения с креплениями не проверяются.","İndeksleme A0° konumunda programlanan açısal ilerlemeyle, A ekseninin ivmesi hesaba katılmadan başlar. Kehribar renkli işaret parçayı izler. Bağlama elemanlarıyla çarpışma kontrol edilmez.","Obrót zaczyna się w A0° i używa zaprogramowanego posuwu kątowego, bez przyspieszenia A. Bursztynowy znacznik podąża za częścią. Symulacja nie sprawdza kolizji z mocowaniem.",'分度從 A0° 開始，以程式設定的角度進給執行，不計 A 軸加速度。琥珀色標記會跟著工件移動。不檢查與夾治具的碰撞。'],
 group:['Grupo de corte','Cutting group',"Grupo de corte", "Bearbeitungsgruppe", "Gruppo di lavorazione", "Groupe d’usinage","Группа операций","Kesim grubu","Grupa skrawania",'切削群組'],
 time:['Giros de A incluídos no total','A indexing included in total','Giros de A incluidos en el total','A-Drehungen in Gesamtzeit enthalten','Rotazioni di A incluse nel totale','Rotations de A incluses dans le total','Индексация A включена в общее время',"A indekslemesi toplama dahil","Obroty A wliczone w sumę",'總計含 A 軸分度'],
 duration:['Tempo da seleção com giros de A, ligações, pausas e trocas de ferramenta.','Selection time including A indexing, transfers, dwells and tool changes.','Tiempo de la selección con giros de A, enlaces, pausas y cambios de herramienta.','Zeit der Auswahl mit A-Drehungen, Verbindungen, Pausen und Werkzeugwechseln.','Tempo della selezione con rotazioni di A, collegamenti, pause e cambi utensile.','Durée de la sélection avec rotations de A, liaisons, pauses et changements d’outil.','Время выбранных операций с поворотами A, переходами, паузами и сменой инструмента.',"A indekslemesi, geçişler, beklemeler ve takım değişimleri dahil seçim süresi.","Czas wyboru z obrotami A, połączeniami, postojami i wymianami narzędzia.",'所選項目的時間，含 A 軸分度、連接移動、暫停與換刀。'],
 ready:['Eixo A ativo. Escolha o ângulo em Geometria antes de selecionar a região.','A axis active. Choose the angle under Geometry before selecting a region.',"Eje A activo. Elija el ángulo en Geometría antes de seleccionar la región.", "A-Achse aktiv. Stellen Sie unter Geometrie den Winkel ein, bevor Sie den Bereich auswählen.", "Asse A attivo. Impostare l’angolo in Geometria prima di selezionare la regione.", "Axe A actif. Réglez l’angle dans Géométrie avant de sélectionner la zone.","Ось A активна. Перед выбором области задайте угол на вкладке «Геометрия».","A ekseni etkin. Bölge seçmeden önce Geometri sekmesinde açıyı seçin.","Oś A aktywna. Wybierz kąt w sekcji Geometria przed wybraniem obszaru.",'A 軸已啟用。選取區域前，請先在「幾何」中選擇角度。'],
 restricted:['No modo 3+1, use o modelo atual. Para substituir a peça, abra outro projeto.','In 3+1 mode use the current model. Open another project to replace the part.',"En modo 3+1, use el modelo actual. Para sustituir la pieza, abra otro proyecto.", "Verwenden Sie im Modus 3+1 das aktuelle Modell. Öffnen Sie ein anderes Projekt, um das Werkstück zu ersetzen.", "In modalità 3+1 usare il modello attuale. Per sostituire il pezzo, aprire un altro progetto.", "En mode 3+1, utilisez le modèle actuel. Pour remplacer la pièce, ouvrez un autre projet.","В режиме 3+1 используйте текущую модель. Для замены детали откройте другой проект.","3+1 modunda mevcut modeli kullanın. Parçayı değiştirmek için başka bir proje açın.","W trybie 3+1 używaj bieżącego modelu. Aby zastąpić część, otwórz inny projekt.",'3+1 模式請使用目前的模型。若要更換工件，請開啟另一個專案。'],
 repeat:['Repetir em A','Repeat on A',"Repetir en A", "Um A wiederholen", "Ripeti su A", "Répéter sur A","Повторить по A","A ekseninde tekrarla","Powtórz w A",'沿 A 軸重複'],
 count:['Posições','Positions',"Posiciones", "Positionen", "Posizioni", "Positions","Положения","Konumlar","Pozycje",'位置'],
 pitch:['Incremento · °','Increment · °',"Incremento · °", "Winkelschritt · °", "Incremento · °", "Incrément · °","Шаг · °","Artış · °","Przyrost · °",'增量 · °'],
 only:['Marque uma operação calculada de bloco inteiro, silhueta ou furos manuais. Recalcule as cópias antes de usinar.','Select one calculated operation using the full stock, silhouette or manual holes. Recalculate copies before machining.',"Marque una sola operación calculada para todo el bloque, la silueta o los agujeros manuales. Vuelva a calcular las copias antes de mecanizar.", "Markieren Sie genau eine berechnete Operation für das gesamte Rohteil, die Silhouette oder manuell gesetzte Bohrungen. Berechnen Sie die Kopien vor der Bearbeitung neu.", "Selezionare una sola operazione già calcolata per l’intero grezzo, la sagoma o i fori manuali. Ricalcolare le copie prima della lavorazione.", "Cochez une seule opération déjà calculée pour le brut entier, la silhouette ou les trous définis manuellement. Recalculez les copies avant l’usinage.","Выберите одну рассчитанную операцию для всей заготовки, силуэта или отверстий, заданных вручную. Перед обработкой пересчитайте копии.","Kütüğün tamamını, silüeti veya elle girilen delikleri kullanan, hesaplanmış tek bir operasyon seçin. İşlemeden önce kopyaları yeniden hesaplayın.","Zaznacz obliczoną operację dla całego półfabrykatu, zarysu lub otworów ręcznych. Przed obróbką przelicz kopie ponownie.",'請選取一個已計算、使用完整素材、外輪廓或手動孔的作業。加工前請重新計算複本。'],
 repeated:['Repetições adicionadas. Recalcule as operações.','Repeats added. Recalculate operations.',"Se han añadido las repeticiones. Vuelva a calcular las operaciones.", "Wiederholungen hinzugefügt. Berechnen Sie die Operationen neu.", "Ripetizioni aggiunte. Ricalcolare le operazioni.", "Répétitions ajoutées. Recalculez les opérations.","Повторы добавлены. Пересчитайте операции.","Tekrarlar eklendi. Operasyonları yeniden hesaplayın.","Dodano powtórzenia. Przelicz operacje ponownie.",'已新增重複。請重新計算作業。'],
 cancelEdit:['Conclua ou descarte a edição antes de mudar a vista.','Finish or discard your edit before changing the view.',"Finalice o descarte la edición antes de cambiar de vista.", "Schließen Sie die Bearbeitung ab oder verwerfen Sie Ihre Änderungen, bevor Sie die Ansicht wechseln.", "Completare o annullare le modifiche prima di cambiare vista.", "Terminez ou annulez la modification avant de changer de vue.","Перед сменой вида завершите или отмените редактирование.","Görünümü değiştirmeden önce düzenlemenizi tamamlayın veya iptal edin.","Zakończ lub odrzuć edycję przed zmianą widoku.",'變更視圖前，請先完成或捨棄編輯。'],
 pending:['Aplique o ângulo ou restaure o valor anterior.','Apply the angle or restore the previous value.',"Aplique el ángulo o restablezca el valor anterior.", "Übernehmen Sie den Winkel oder stellen Sie den vorherigen Wert wieder her.", "Applicare l’angolo o ripristinare il valore precedente.", "Appliquez l’angle ou rétablissez la valeur précédente.","Примените угол или восстановите прежнее значение.","Açıyı uygulayın veya önceki değeri geri yükleyin.","Zastosuj kąt lub przywróć poprzednią wartość.",'請套用角度或還原先前的值。']
};

const lang=()=>document.documentElement.lang;
const label=k=>labels[k]?.[['pt','en','es','de','it','fr','ru','tr','pl','zh-TW'].indexOf(lang())]??labels[k]?.[1];
const $=id=>document.getElementById(id);
const clean=a=>+a.toFixed(5);
export function mountRotary(kit,host){
 const axes=()=>kit.rotaryPanelFrame(host.machineAxis());
 const tr=k=>k==='indexed'?host.workbenchLabel(k):axes().label(k,label(k)??(kit.rotaryGuardText(k,lang())||k));
 const guardFor=(config,machine)=>kit.guardRotarySetup(config,machine,kit,tr);
 const panel=(id,html)=>{
  const node=document.createElement('div');node.className='rotary-panel';node.id=id;
  node.hidden=true;node.setAttribute('data-i18n-skip','');node.innerHTML=html;return node;
 };
 const span=k=>'<span data-i="'+k+'"></span>';
 const input=(k,id=k,unit=' · mm',attrs='',required=true)=>'<label>'+span(k)+'<input '+(required?'required ':'')+'type="number" step="any" id="rotary-'+id+'" aria-label="'+k+unit+'" '+attrs+'></label>';
 const button=(id,k)=>'<button type="button" id="rotary-'+id+'">'+span(k)+'</button>';
 const settings=panel('rotary-settings','');settings.setAttribute('aria-labelledby','rotary-title');
 settings.innerHTML='<form><div class="rotary-heading"><strong id="rotary-title" data-i="indexed"></strong>'+span('beta')+'</div>'+
  '<div id="rotary-indexed-page">'+
  '<fieldset><legend data-i="geometry"></legend><div class="rotary-grid"><label>'+span('shape')+'<select id="rotary-shape"><option value="box" data-i="box"></option><option value="cylinder" data-i="cylinder"></option></select></label>'+
  ['length','width','height','offsetY','offsetZ'].map(k=>input(k)).join('')+'</div><p data-i="centre"></p></fieldset>'+
  '<fieldset><legend data-i="protection"></legend><div class="rotary-grid">'+input('fixtureRadius')+input('clearance')+input('speed','degreesPerMinute','')+
  '<label class="check"><input id="rotary-reverse" type="checkbox">'+span('reverse')+'</label></div><p data-i="warning"></p></fieldset></div>'+
  '<p id="rotary-error" class="rotary-error" role="alert" hidden></p><div class="rotary-buttons">'+button('cancel','close')+'<button id="rotary-apply" data-i="activate"></button></div></form>';
 $('panel-stock').prepend(settings);
 const presetButtons=[0,90,180,270].map(deg=>'<button type="button" data-a="'+deg+'">'+deg+'°</button>').join('');
 const dock=panel('rotary-dock','<div><strong data-i="indexed"></strong><output id="rotary-dock-angle"></output></div><div class="rotary-presets">'+presetButtons+'</div><p data-i="next"></p>');
 $('operations-folder').before(dock);
 const position=panel('rotary-position','<strong></strong><div class="rotary-line">'+input('angle','angle','','min="-360" max="360"')+button('angle-apply','at')+
  '</div><label class="check"><input id="rotary-multiple" type="checkbox">'+span('batch')+'</label>'+
  '<div class="rotary-presets">'+presetButtons+'</div><div id="rotary-batch-tools" hidden>'+
  '<div id="rotary-order" aria-live="polite"></div><div class="rotary-line">'+input('extraAngle','extra-angle','','',false)+button('add-angle','addAngle')+
  '</div><small data-i="batchHint"></small></div><p></p>');
 $('panel-area').prepend(position);
 const sidePanel=panel('rotary-sides','<strong data-i="reserveX"></strong>'+
  '<div class="rotary-grid">'+input('sideLeft','side-left')+input('sideRight','side-right')+'</div>'+
  '<p data-i="sideInfo"></p><p id="rotary-indexed-floor" data-i="indexedFloor"></p>'+
  '<output id="rotary-side-range" aria-live="polite"></output>');
 $('operation-clearance').after(sidePanel);
 const safeHint=document.createElement('p');
 safeHint.id='rotary-safe-hint';safeHint.className='hint';safeHint.hidden=true;
 safeHint.setAttribute('data-i18n-skip','');$('operation-clearance').append(safeHint);
 const sim=panel('rotary-sim','<label>'+span('group')+'<select id="rotary-group"></select></label><strong id="rotary-live"></strong><p data-i="sim"></p>');
 $('sim-region-field').before(sim);
 const singleNote=document.createElement('p');singleNote.id='rotary-single-note';singleNote.hidden=true;
 const fixedNote=document.createElement('p');fixedNote.dataset.i='fixedHint';fixedNote.hidden=true;
 sim.append(singleNote,fixedNote);
 const repeats=panel('rotary-repeats','<strong></strong><details><summary data-i="repeat"></summary><div class="rotary-line">'+input('count','count','','value="4" min="2" max="20"')+input('pitch','pitch','','value="90"')+button('repeat','repeat')+'</div><p data-i="only"></p></details>');
 $('program-list').before(repeats);
 const alarm=document.createElement('p');
 alarm.id='rotary-alarm';alarm.hidden=true;alarm.setAttribute('role','alert');
 alarm.setAttribute('data-i18n-skip','');repeats.before(alarm);
 const outputNote=document.createElement('p');
 outputNote.id='rotary-output-warning';outputNote.hidden=true;outputNote.dataset.i18nSkip='';
 $('export').before(outputNote);
 function outputWarning(active){
  const warning=active?kit.rotaryOutputReview(host.state().machine,tr).warning:'';
  outputNote.textContent=warning?'⚠ '+warning:'';
  outputNote.hidden=!warning;
 }
 const notes=['orientation','origin','fixtures'].map(id=>{
  const n=panel('rotary-note-'+id,'<strong></strong><p data-i="'+(id==='fixtures'?'warning':'centre')+'"></p>');$('panel-'+id)?.prepend(n);return n;
 });
 const get=id=>$('rotary-'+id);
 const controls=['length','width','height','offsetY','offsetZ','fixtureRadius','clearance','degreesPerMinute'];
 const nextStock=document.createElement('button');
 nextStock.type='button';nextStock.id='rotary-orientation-stock';nextStock.setAttribute('data-i18n-skip','');
 nextStock.onclick=()=>{if(!host.state().pendingRotation)host.openStock();};
 $('rotation-summary').after(nextStock);
 let session=null,renderer,hit,lastCheck,hardwareCache;
 const sideFields=[get('side-left'),get('side-right')];
 const minimumSide=()=>session?Math.max(0,Math.ceil((session.config.length-session.view.model.size[0])*500-1e-8)/1000):0;
 let previousMinimum;
 function setSides(saved,restored){
  if(restored)indexedDepth=restored.indexedDepth===1;
  const min=minimumSide();
  for(const [i,key] of ['left','right'].entries()){
   const field=sideFields[i],v=saved?.[key];
   field.min=String(min);
   field.value=v===null?'':String(v===undefined?min:v);
  }
  previousMinimum=min;
 }
 let indexedDepth=false;
 function beginIndexedDepth(){
  indexedDepth=true;
  $('limitBottomRef').value='custom';
  $('limitBottomOffset').value='0';
 }
 function readSides(p){
  if(p?.rotaryAngle!==undefined&&indexedDepth)p.indexedDepth=1;
  if(previousMinimum!==minimumSide())setSides();
  return {left:sideFields[0].valueAsNumber,right:sideFields[1].valueAsNumber};
 }
 function invalidSides({left,right},length){
  const min=minimumSide();
  return !Number.isFinite(left+right)||left<min||right<min||!(left+right<length);
 }
 function validateSides(p){
  const length=(p.rotaryFinish??p.cylinderTrace??session?.config)?.length;
  if(invalidSides(p.rotarySides,length))refError('badSides');
 }
 function refreshSides(){
  const radial=$('finish-length'),wrapped=$('wrap-on');
  const cylinder=document.body.classList.contains('editing-rf')?radial:wrapped?.checked?$('wrap-length'):null;
  const active=!!(session||cylinder);
  sidePanel.hidden=safeHint.hidden=!active;
  $('safe-height-help').hidden=active;
  if(!active)return;
  safeHint.textContent=tr(session?'safeIndexed':'safeRadial');
  get('indexed-floor').hidden=!session;
  const length=session?.config.length??cylinder.valueAsNumber;
  const pair=readSides(),invalid=invalidSides(pair,length),range=get('side-range');
  range.classList.toggle('invalid',invalid);
  const msg=tr('stockMin')+' '+minimumSide().toFixed(3)+' mm';
  range.textContent=msg+' · '+(invalid?tr('badSides'):
   'G54 '+axes().longitudinal+' '+(pair.left-length/2).toFixed(3)+' … '+(length/2-pair.right).toFixed(3)+' mm');
 }
 for(const field of sideFields)field.oninput=()=>host.invalidate();

 function resetCheck(){
  lastCheck=hit=hardwareCache=null;
  alarm.hidden=true;alarm.textContent='';
 }
 function guarded(check){
  try{return check();}catch(e){
   if(e.rotaryHit){
    hit=e.rotaryHit;hardwareCache=null;
    alarm.textContent='⚠ '+e.message;alarm.hidden=false;
   }
   throw e;
  }
 }
 function hardware(){
  if(!session?.guard.hardware)return null;
  return hardwareCache??=kit.createRotaryHardware(session.config,session.guard.axis,hit?.jaw?hit:hit?.part,kit.rotaryFixtureSolids);
 }
 function checkResult(result){
  if(result.limits?.bottom<result.origin.position[2]&&!session.guard.depthTool(result.p,result.limits.bottom)){
   refError('depthTool');
  }
  if(!session.guard.hardware)return;
  session.guard.verify({groups:[{angle:result.p.rotaryAngle,program:result}],
   safeZ:result.p.safe-result.origin.position[2]},host.engine);
 }
 function verifyResult(result){guarded(()=>checkResult(result));}
 // One retry at most. Never repair an invalid program at export time.
 function protect(data,verify,restart){
  if(data.result?.p?.cylinderTrace&&data.result.p.rotarySides)data.result=kit.limitRotaryTrace(data.result,host.engine,lang(),kit);
  const r=data.result;
  try{
   verify(r);
   if(r.rotaryExclusion)resetCheck();
   return true;
  }
  catch(error){
   const machine=host.state().machine;
   if(r.rotaryExclusion||!error.rotaryHit||machine.rotaryA?.autoAvoid!==true)throw error;
   let change;
   try{change=kit.planRotaryExclusion(r,error.rotaryHit,session?.config,machine,kit,host.engine,lang(),checkResult);}
   catch(failure){
    if(failure.code==='NO_ROTARY_EXCLUSION'&&error.inspection)failure.inspection=error.inspection;
    throw failure;
   }
   if(!change)throw error;
   if(change.retry){restart(change.retry);return false;}
   verify(change.result);data.result=change.result;
  }
  resetCheck();return true;
 }
 const exclusionText=r=>kit.rotaryExclusionLabel(r,lang(),axes().longitudinal);
 function highlight(ctx,project,r){if(session)kit.paintRotaryExclusion(ctx,project,r,session.config);}
 const refError=k=>{throw Error(tr(k));};
 function language(){
  nextStock.textContent=tr('geometry')+' →';
  if(!outputNote.hidden)outputWarning(true);
  for(const node of [settings,dock,position,sidePanel,sim,repeats,...notes])for(const el of node.querySelectorAll('[data-i]')){
   el.textContent=tr(el.dataset.i)+(el.closest('label')?.querySelector('input[aria-label$="mm"]')?' · mm':'');
   const control=el.parentElement.matches('label')&&el.parentElement.querySelector('input');
   if(control)control.setAttribute('aria-label',el.textContent);
  }
  if(axes().angle==='B')notes[0].querySelector('p').textContent=tr('mountingB');
  if(session)showMachine(readStock(),host.state().machine);
  if(hit)alarm.textContent='⚠ '+kit.rotaryHitText(tr,hit,axes().angle);
  updateShape();refresh();
 }
 function updateShape(){
  const cyl=get('shape').value==='cylinder';
  get('width').previousElementSibling.textContent=tr(cyl?'diameter':'width')+' · mm';
  get('width').setAttribute('aria-label',get('width').previousElementSibling.textContent);
  get('height').parentElement.hidden=cyl;get('height').disabled=cyl;
 }
 function checkMode(){
  const s=host.state();
  if(s.assembly||s.original.dxf||s.source?.photo||s.source?.reliefEditor||s.source?.format==='image'||s.operation==='photo')refError('single');
  if(!host.engine.getPostProcessor(s.post).indexed||s.fixtures.length)refError('post');
  if(s.busy||s.editing||s.pendingRotation)refError('busy');
  if(s.entries.length)refError('locked');
  if(s.draft)refError('busy');
  return s;
 }
 function showMachine(c,machine){
  const warning=settings.querySelector('[data-i="warning"]');
  try{warning.textContent=guardFor(c,machine).note;}catch(e){warning.textContent=e.message;}
 }
 function updateAccess(){
  let reason='';
  try{checkMode();}catch(err){reason=err.message;}
  get('indexed-page').hidden=!!reason&&!session;
  for(const field of settings.querySelectorAll('fieldset'))field.disabled=!!reason;
  get('apply').hidden=get('apply').disabled=!!reason;

  get('error').hidden=!reason;get('error').textContent=reason;
 }
 let stockEdited=false;
 function fit(model,shape='box'){
  const c=kit.indexedDefaults(model),axis=host.state().machine.rotaryA;
  if(axis?.exampleHardware&&axis.jaws)c.length+=2*(axis.jaws.depth+8);
  if(shape==='cylinder'){
   c.shape=shape;c.height=c.width=Math.ceil(Math.hypot(c.width,c.height)*1000)/1000;
  }
  return c;
 }
 function canOrient(){
  const s=host.state();
  return !!session&&!s.example&&!stockEdited&&!s.busy&&!s.editing&&!s.draft&&!s.entries.length;
 }
 function reorient(rotated){
  const s=host.state();
  if(!canOrient())refError('busy');
  // Refit the suggested blank only. Keep manually entered and restored stock
  // fixed and let the usual centre, size and hardware checks reject a poor fit.
  const c=session.fitOnOrientation?fit(rotated,session.config.shape):session.config;
  const next=create(c,s.original,rotated.orientation,session.view.angle);
  next.fitOnOrientation=session.fitOnOrientation;
  return next;
 }
 function loadStock(){
  if(!session)return;
  const c=session.config;
  get('shape').value=c.shape;get('reverse').checked=c.reverse;
  for(const k of controls)get(k).value=k==='offsetY'?axes().offset(c[k]):c[k];
  stockEdited=false;
  updateShape();showMachine(c,host.state().machine);updateAccess();
 }
 function configure(example=null){
  if(!session){
   const s=checkMode(),c=fit(example??s.model);
   if(s.machine?.rotaryA)c.degreesPerMinute=Math.min(c.degreesPerMinute,s.machine.rotaryA.maxFeed);
   host.toggle(create(c,example??s.original,s.rotation,0),'indexed',!!example);
  }
  if(!stockEdited)loadStock();
  host.openStock();
  for(const group of document.querySelectorAll('.tree-root, .tree-root details:has(#rotary-dock)'))group.open=true;
 }
 get('shape').onchange=()=>{
  if(get('shape').value==='cylinder')get('width').value=Math.ceil(Math.hypot(+get('width').value,+get('height').value)*1000)/1000;
  updateShape();showMachine(readStock(),host.state().machine);
 };
 function readStock(){
  const c={axis:'A',shape:get('shape').value,reverse:get('reverse').checked};
  for(const k of controls)c[k]=get(k).valueAsNumber;
  c.offsetY=axes().offset(c.offsetY);
  if(c.shape==='cylinder')c.height=c.width;
  return c;
 }
 settings.addEventListener('input',()=>{
  stockEdited=true;get('error').hidden=true;
  const c=readStock();
  if(controls.every(k=>Number.isFinite(c[k])))showMachine(c,host.state().machine);
 });
 get('cancel').onclick=()=>{loadStock();host.closePlayback();};
 function applyStock(){
  if(!session||!stockEdited)return true;
  try{
   const s=checkMode(),c=readStock();
   const prepared=create(c,s.original,s.rotation,session.view.angle);
   host.toggle(prepared);
   return true;
  }catch(err){
   host.openStock();get('error').textContent=err.message;get('error').hidden=false;
   get('error').scrollIntoView({block:'nearest'});return false;
  }
 }
 settings.querySelector('form').onsubmit=e=>{
  e.preventDefault();
  if(!get('apply').disabled&&applyStock())host.closePlayback();
 };
 const run=f=>{try{f();}catch(e){host.message(e.message,'error');}};
 // The current pose is the first cut and the preview. Extra positions are
 // ordered, independent operations. Nothing enters the tree during calculation.
 const extras=[],drafts=new WeakMap();
 let running=null;
 const angleKey=a=>((Math.round(a*1000)%360000)+360000)%360000;
 const multi=()=>!!session&&get('multiple').checked;
 const positions=()=>[session.view.angle,...extras];
 function exampleTool(tool){
  if(['default-flat-4-15','default-ball-4-12'].includes(tool.id)&&tool.diameter===4)tool.shankDiameter??=4;
  if(tool.id==='default-tapered-ball-1-20'&&tool.diameter===1&&tool.flute===20)tool.shankDiameter??=6;
  if(tool.id?.startsWith('default-vbit-')&&tool.tool==='vbit')tool.reach??=Math.max(tool.flute,20);
  if(/^default-(wood|hss)-drill-/.test(tool.id)&&tool.tool==='drill')tool.reach??=tool.flute+10;
 }
 function resetBatch(){
  extras.length=0;get('multiple').checked=false;get('extra-angle').value='';
  if(session)updateBatch();
 }
 function updateBatch(){
  const s=host.state(),enabled=multi(),angles=positions(),a=session.guard.axis;
  const locked=!!s.busy||!!s.pendingRotation||!!running;
  get('multiple').parentElement.hidden=s.editing||['zContour','scallop'].includes(s.operation);
  get('multiple').disabled=locked;
  get('angle').closest('.rotary-line').hidden=enabled;
  get('batch-tools').hidden=!enabled;
  const field=get('extra-angle');
  field.min=a?.minAngle??-360;field.max=a?.maxAngle??360;
  field.disabled=get('add-angle').disabled=locked;
  for(const b of position.querySelectorAll('[data-a]')){
   const value=+b.dataset.a;
   b.setAttribute('aria-pressed',String(angles.includes(value)));
   b.disabled=locked||!!a&&(value<a.minAngle||value>a.maxAngle)||enabled&&angleKey(value)===angleKey(angles[0]);
  }
  const list=get('order');
  if(!enabled){list.replaceChildren();return;}
  list.replaceChildren(...angles.map((angle,i)=>{
   const item=document.createElement(i?'button':'span');
   item.textContent=angle+'°'+(i?' ×':'');
   if(i){
    item.type='button';item.disabled=locked;
    item.setAttribute('aria-label',tr('removeAngle')+' '+angle+'°');
    item.onclick=()=>run(()=>toggleExtra(angle,true));
   }
   return item;
  }));
 }
 function toggleExtra(a,toggle){
  const s=host.state();
  if(s.busy||s.pendingRotation)refError('busy');
  if(!Number.isFinite(a)||Math.abs(a)>360||Math.abs(a*1000-Math.round(a*1000))>1e-7)refError('badAngle');
  session.guard.angle(a);
  const index=extras.indexOf(a);
  if(toggle&&index>=0)extras.splice(index,1);
  else{
   if(positions().some(v=>angleKey(v)===angleKey(a)))refError('sameAngle');
   if(s.entries.length+extras.length+2>20)refError('batchLimit');
   extras.push(a);
  }
  get('extra-angle').value='';host.invalidate();
 }
 get('multiple').onchange=()=>run(()=>{
  if(get('angle').valueAsNumber!==session.view.angle){
   get('multiple').checked=false;refError('pending');
  }
  extras.length=0;get('extra-angle').value='';host.invalidate();
 });
 get('add-angle').onclick=()=>run(()=>toggleExtra(get('extra-angle').valueAsNumber,false));
 get('extra-angle').oninput=()=>{if(!$('save-operation').disabled)host.invalidate();};
 get('extra-angle').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();get('add-angle').click();}};
 function repeatable(p){
  return p&&['stock','silhouette'].includes(p.areaMode)&&!p.profileTabs&&!p.zRegion&&!p.cadProfile&&!p.cadProfiles?.length&&
   (p.operation!=='drill'||p.drillHoles.every(h=>h.kind==='manual'));
 }
 function parametersAt(p,a){
  const v=session.geometry.pose(a),q=session.geometry.parameters({...structuredClone(p),rotaryAngle:a},v);
  if(p.operation==='drill')for(const h of q.drillHoles){
   h.xy=[h.xy[0]-p.originX+q.originX,h.xy[1]-p.originY+q.originY];
  }
  return q;
 }
 function stopBatch(){
  if(!running)return;
  running.cancelled=true;
  running.reject?.(Error(tr('cancelEdit')));running=null;
 }
 function batchRows(first){
  const rows=drafts.get(first.result);
  return rows?rows.map((result,i)=>({...first,id:first.id+i,parameters:result.p,result})):[first];
 }
 async function calculateBatch(p,calculate){
  const s=host.state(),angles=positions();
  if(s.editing||!repeatable(p))refError('batchArea');
  if(angles.length<2||get('extra-angle').value!==''||get('extra-angle').validity.badInput)refError('chooseAngles');
  if(s.entries.length+angles.length>20)refError('batchLimit');
  const results=[],job={cancelled:false,currentId:null};
  running=job;updateBatch();
  try{
   for(const [i,a] of angles.entries()){
    job.label=(i+1)+'/'+angles.length+' · '+axes().angle+' '+a+'°';
    job.report=(message,progress={})=>host.message(job.label+' · '+message,'busy',{fraction:(i+(progress.fraction??0))/angles.length});
    job.report(tr('batch'));
    const r=await calculate(parametersAt(p,a),job);
    if(job.cancelled)throw Error(tr('cancelEdit'));
    results.push(r);
   }
   drafts.set(results[0],results);
   return results;
  }catch(error){throw Error(job.label+' · '+error.message);}
  finally{if(running===job){running=null;updateBatch();}}
 }
 function turn(a){
  const s=host.state();if(s.busy||s.pendingRotation)refError('busy');
  if(a!==session.view.angle){const view=session.geometry.pose(a);resetCheck();host.position(view,false);}
  get('angle').value=session.view.angle;
 }
 get('angle-apply').onclick=()=>run(()=>turn(get('angle').valueAsNumber));
 get('angle').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();get('angle-apply').click();}};
 const presets=[...position.querySelectorAll('[data-a]'),...dock.querySelectorAll('[data-a]')];
 for(const b of presets)b.onclick=()=>run(()=>{
  if(position.contains(b)&&multi())return toggleExtra(+b.dataset.a,true);
  if(dock.contains(b)){
   const s=host.state();
   if(s.busy||s.pendingRotation)refError('busy');
   if(s.editing||s.draft)refError('editAngle');
   if(get('angle').valueAsNumber!==session.view.angle)refError('pending');
   if(s.simulating&&!host.closePlayback())return;
  }
  turn(+b.dataset.a);
  if(dock.contains(b))host.message(tr('applied')+' · '+axes().angle+' '+session.view.angle+'°. '+tr('next'),'success');
 });
 get('group').onchange=()=>run(()=>host.seek(+get('group').value));
 get('repeat').onclick=()=>run(()=>{
  const s=host.state(),selected=s.entries.filter(e=>e.selected!==false);
  if(s.editing||s.draft||s.busy)refError('busy');
  const p=selected[0]?.result?.p;
  if(selected.length!==1||!repeatable(p))refError('only');
  const count=get('count').valueAsNumber,step=get('pitch').valueAsNumber;
  if(!Number.isInteger(count)||count<2||s.entries.length+count-1>20||!Number.isFinite(step)||!step)refError('invalid');
  const copies=[],seen=new Set([((p.rotaryAngle%360)+360)%360]);
  for(let i=1;i<count;i++){
   const a=clean(p.rotaryAngle+i*step),key=clean(((a%360)+360)%360);
   if(seen.has(key))refError('badAngle');
   seen.add(key);
   copies.push(parametersAt(p,a));
  }
  host.repeat(selected[0],copies);
  repeats.querySelector('details').open=false;
 });
 function create(config,model,rotation,angle,machine=host.state().machine){
  const guard=guardFor(config,machine);
  const geometry=kit.createIndexedGeometry(model,rotation,guard.effective,host.rotateModel,tr);
  const pose=geometry.pose;
  geometry.pose=a=>{guard.angle(a);return pose(a);};
  return {config:{...config},geometry,view:geometry.pose(angle),guard};
 }
 function changeMachine(machine){
  const s=host.state();
  if(s.busy||s.pendingRotation)refError('busy');
  if(session.guard.axis&&!machine.rotaryA)refError('disabled');
  const next=create(session.config,s.original,s.rotation,session.view.angle,machine);
  for(const entry of s.entries)next.guard.angle((entry.parameters??entry.result.p).rotaryAngle);
  next.prior=session.prior;
  return next;
 }
 function bind(next){
  session=next;stockEdited=false;resetCheck();resetBatch();
  host.setRotaryMode(next?'indexed':null);
  singleNote.hidden=fixedNote.hidden=true;
  document.body.classList.toggle('has-rotary',!!next);
  for(const n of [dock,position,settings,sim,...notes])n.hidden=!next;
  document.querySelector('.workspace-top .machine').firstChild.nodeValue=next?'XYZ + '+axes().angle+' ':'XYZ ';
  repeats.hidden=true;
  sim.querySelector('[data-i="sim"]').hidden=false;
  for(const option of $('post-processor').options){
   option.disabled=option.hidden=!!next&&!host.engine.getPostProcessor(option.value).indexed;
  }
  for(const id of ['restMachining','pick-zero-from-panel','originX','originY','originZValue','originAxis','originRef','originZ','flip-origin-axes','marginX','marginY','top','bottomMargin']){
   const node=$(id);if(node)node.disabled=!!next;
  }
  const prev=$('contourHeight').querySelector('[value="previous"]');prev.disabled=!!next;
  if(next&&$('contourHeight').value==='previous')$('contourHeight').value='surface';
  if(next){$('restMachining').checked=false;loadStock();}
  refresh();
 }
 function refresh(){
  refreshSides();
  if(!session)return;
  const {view,config}=session;
  const a=session.guard.axis;
  // Rebuild the description for a language change without mutating the machine.
  const note=guardFor(config,{rotaryA:a,name:host.state().machine?.name}).note;
  $('rotary-note-fixtures').querySelector('p').textContent=note;
  get('angle').min=a?.minAngle??-360;get('angle').max=a?.maxAngle??360;
  for(const b of presets)b.disabled=!!a&&(+b.dataset.a<a.minAngle||+b.dataset.a>a.maxAngle);
  const heading=tr('applied')+' · '+axes().angle+' '+view.angle+'°';
  for(const n of [position,...notes])n.querySelector('strong').textContent=heading;
  get('angle').value=view.angle;
  position.querySelector('p').textContent=tr('limit')+' · Z'+view.safeZ.toFixed(3)+' mm';
  get('dock-angle').textContent=axes().angle+' '+view.angle+'°';

  for(const b of presets)b.setAttribute('aria-pressed',String(+b.dataset.a===view.angle));
  updateBatch();
  if(!stockEdited)updateAccess();
 }
 function program(entries){
  const s=host.state();
  if(!host.engine.getPostProcessor(s.post).indexed||s.fixtures.length||s.assembly)refError('post');
  const guard=session.guard;
  return guarded(()=>kit.createRotaryProgram(entries.map(e=>({...e,angle:e.result?.p.rotaryAngle})),{
   ...session.config,rotaryA:s.machine.rotaryA,guard,sweepRadius:guard.sweepRadius,degreesPerMinute:guard.degreesPerMinute,
   acceleration:guard.acceleration,postProcessor:s.post,language:lang()
  },host.engine));
 }
 function simulated(target,options){
  return kit.createIndexedSimulation(target,session.config,options,kit,host.engine);
 }
 function frame(play,info){
  renderer??=kit.createRotaryRenderer(host.engine);
  return kit.indexedFrame(play,session.view,renderer,{...info,machine:host.state().machine,hardware:hardware(),envelope:kit.indexedEnvelope,highlight:kit.paintRotaryExclusion});
 }
 function detail(play){
  const v=play.stock,step=Math.max(v.effectiveSpacing,v.fieldSpacing??0);
  $('sim-detail').textContent=tr('grid')+' · '+step.toFixed(3)+' mm · '+v.nx+' × '+v.ny+' × '+v.nz+'. '+tr('limitGrid');
 }
 function singlePositionHint(groups){
  if(groups.length!==1)return null;
  const a=session.guard.axis,canFlip=!a||a.minAngle<=180&&a.maxAngle>=180;
  return canFlip&&groups[0].angle===0?'noTurn':'singlePosition';
 }
 function describe(play){
  const groups=play.plan.groups;
  singleNote.hidden=fixedNote.hidden=groups.length!==1;
  singleNote.dataset.i=singlePositionHint(groups)??'singlePosition';
  singleNote.textContent=tr(singleNote.dataset.i);
  const overview=sim.querySelector('[data-i="sim"]');
  overview.hidden=groups.length===1;
  overview.textContent=tr('sim');
  $('sim-scope').textContent=tr('accumulated')+' · 3+1';
  $('sim-note').textContent=session.guard.axis?tr('timing')+' '+tr(session.guard.axis.exampleHardware?'exampleNotice':session.guard.hardware?'hardware':'manual'):tr('hint');
  const select=get('group');
  select.replaceChildren(...play.plan.groups.map((g,i)=>new Option((i+1)+' · '+axes().angle+' '+g.angle+'°',i)));
  select.disabled=select.length<2;
  detail(play);
 }
 function progress(play,pending,playing){
  const g=play.plan.groups[play.groupIndex],turning=play.kind==='index';
  const text=play.rotaryFinish?axes().longitudinal+'/Z/'+axes().angle:play.cylindrical?axes().longitudinal+'/'+axes().angle:turning?tr('indexing')+' · '+g.from+'° → '+g.angle+'°':tr('applied');
  const removal=play.removedByOperation&&play.result?.operations?.[0]?.result.p.rotaryFinish?.roughing;
  get('live').textContent=text+' · '+axes().angle+' '+Number(play.angle.toFixed(3))+'°'+(removal?
   ' · −'+(play.removedByOperation[play.groupIndex]/1000).toFixed(2)+' cm³ · Σ −'+(play.removedByOperation.reduce((a,b)=>a+b,0)/1000).toFixed(2)+' cm³':'');
  if(turning)$('sim-state').textContent=text+' · G54 Z+'+play.plan.safeZ.toFixed(3)+' mm';
  if(!pending||playing)get('group').value=play.groupIndex;
  if(!pending)detail(play);
 }
 function render(entries,ready,draft){
  if(!session)return;
  if(host.state().editing&&multi())resetBatch();else updateBatch();
  if(!ready&&!draft)lastCheck=null;
  repeats.hidden=!entries.length;
  const guide=dock.querySelector('p');
  guide.dataset.i='next';guide.textContent=tr('next');
  repeats.querySelector('strong').textContent=tr('applied')+' · '+axes().angle+' '+session.view.angle+'°';
  const select=get('group');
  select.replaceChildren();
  // Regenerating the sidebar must not rescan a large 3+1 job. Export and
  // simulation always run a fresh verification, independent of this UI cache.
  const rows=draft?batchRows(draft):entries,s=host.state();
  const reuse=lastCheck&&lastCheck.machine===s.machine&&lastCheck.seq.postProcessor===s.post&&lastCheck.results.length===rows.length&&
   rows.every((e,i)=>e.id===lastCheck.ids[i]&&e.result===lastCheck.results[i]&&e.toolNumber===lastCheck.tools[i]);
  const seq=ready||draft?(reuse?lastCheck.seq:program(rows)):null;
  const timing=seq?(reuse?lastCheck.timing:kit.indexedTimingSummary(seq,s.machine,host.engine)):null;
  if(seq){
   if(!reuse)lastCheck={seq,timing,machine:s.machine,ids:rows.map(e=>e.id),results:rows.map(e=>e.result),tools:rows.map(e=>e.toolNumber)};
   if(session.guard.hardware&&hit&&!s.draft&&!s.editing){hit=hardwareCache=null;alarm.hidden=true;}
  }
  if(ready){
   for(const [i,g] of seq.groups.entries())select.add(new Option((i+1)+' · '+axes().angle+' '+g.angle+'°',i));
   const verification=session.guard.outputWarning?'⚠ '+tr('outputTitle'):tr('verified');
   repeats.querySelector('strong').textContent=tr('time')+' · '+seq.indexSeconds.toFixed(1)+' s · '+verification;
   const hint=singlePositionHint(seq.groups);
   if(hint&&seq.groups[0].angle===session.view.angle){
    guide.dataset.i=hint;guide.textContent=tr(hint);
   }
   select.value=host.playback()?.groupIndex??0;
  }else select.add(new Option(axes().angle+' '+session.view.angle+'°','0'));
  select.disabled=select.length<2;
  return {seq,timing};
 }
 function draw(line,blank){
  const c=blank?{shape:'cylinder',width:blank.diameter,height:blank.diameter,length:blank.length}:session.config;
  const [x,y,z]=blank?host.state().model.size:[];
  const {angle,setup:s}=blank?{angle:0,setup:{originX:x/2,originY:y/2,originZValue:-z/2}}:session.view;
  const {cos,sin}=kit.indexedEnvelope(c,angle);
  const axis=(x,y,z)=>[s.originX+x,s.originY+y*cos-z*sin,s.originZValue+y*sin+z*cos];
  line(axis(-c.length*.59,0,0),axis(c.length*.59,0,0),'#f8af44',1.8);
  const ring=c.shape==='box'?[[-1,-1],[1,-1],[1,1],[-1,1]]:Array.from({length:64},(_,i)=>[Math.cos(i*Math.PI/32),Math.sin(i*Math.PI/32)]);
  const at=(x,i)=>axis(x*c.length/2,ring[i][0]*c.width/2,ring[i][1]*c.height/2);
  for(let i=0;i<ring.length;i++){
   for(const x of [-1,1])line(at(x,i),at(x,(i+1)%ring.length),'#5bc8b4aa',1);
   if(!(i%(ring.length/4)))line(at(-1,i),at(1,i),'#5bc8b4aa',1);
  }
 }
 language();
 return {
  setupTiming:rows=>kit.indexedTimingSummary(program(rows),host.state().machine,host.engine),
  axes,envelope:kit.indexedEnvelope,viewPoint:kit.rotaryViewPoint,readSides,setSides,validateSides,refreshSides,beginIndexedDepth,configure,create,bind,fit,canOrient,reorient,exampleTool,stockAxis:kit.rotaryStockAxis,multi,calculateBatch,resetBatch,stopBatch,batchRows,applyStock,stockAccess:()=>{if(session&&!stockEdited)updateAccess();},demo:kit.rotaryDemoModel,refresh,language,program,simulated,render,detail,describe,progress,frame,
  hardware,changeMachine,resetCheck,verifyResult,protect,exclusionText,highlight,clearFrame:()=>renderer?.clear(),draw,tr,
  outputWarning,confirmOutput:(preview,seq)=>kit.confirmRotaryOutput(host.state().machine,preview,tr,document,seq?.ddcsIndex),
  pendingSetup:()=>!!session&&(stockEdited||get('angle').valueAsNumber!==session.view.angle),
  ensureApplied(){if(get('angle').valueAsNumber!==session.view.angle)refError('pending');}};
}
