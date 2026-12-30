// Optional relief and finishing controls. Model import, tools, persistence,
// progress, cancellation, workholding and the post stay in the same CAM flow.
const words={
 bands:["Faixas longitudinais. Pode sobrar material fora do alcance. Sem reaproveitamento de sobras. Direções interrompidas","Longitudinal bands. Unreachable stock may remain. No rest machining. Interrupted directions","Franjas longitudinales. Puede quedar material inaccesible. Sin mecanizado de restos. Direcciones interrumpidas","Längsbahnen. Unerreichbares Material kann stehen bleiben. Keine Restbearbeitung. Unterbrochene Richtungen","Fasce longitudinali. Può restare materiale irraggiungibile. Nessuna ripresa. Direzioni interrotte","Bandes longitudinales. Du brut inaccessible peut subsister. Sans reprise de matière. Directions interrompues","Продольные полосы. Может остаться недоступный припуск. Дообработка недоступна. Прерванные направления","Boyuna şeritler. Erişilemeyen malzeme kalabilir. Kalan talaş işlenemez. Kesintili yönler","Pasma wzdłużne. Może pozostać niedostępny materiał. Bez obróbki resztek. Przerwane kierunki","縱向分帶。無法觸及的位置可能留料。不支援殘料加工。中斷方向數"],
 prepasses:["Retirar excesso antes de acabar","Remove excess before finishing","Retirar el exceso antes del acabado","Überschuss vor dem Schlichten entfernen","Rimuovi eccesso prima della finitura","Retirer l’excédent avant finition","Снять излишки перед чистовой обработкой","Finişten önce fazla talaşı kaldır","Usuń nadmiar przed wykańczaniem","精加工前先清除多餘材料"],
 prepInfo:["Se a sobra superar o limite, a mesma fresa fará pré-passadas. O passo radial respeita o limite e o passo do último desbaste. Confira se a fresa permite essas entradas.","Above the limit, the same cutter makes preliminary passes. Radial step is capped by both the limit and the last roughing step. Check that the tool allows these entries.","Si se supera el límite, la misma fresa dará pasadas previas. El paso radial respeta el límite y el último paso de desbaste. Compruebe las entradas.","Über dem Grenzwert erfolgen Vorbahnen mit demselben Fräser. Grenzwert und letzte Schruppzustellung begrenzen die radiale Zustellung. Eintauchen prüfen.","Oltre il limite, la stessa fresa esegue passate preliminari. Il passo radiale rispetta il limite e l’ultima passata di sgrossatura. Verificare le entrate.","Au-delà de la limite, la même fraise effectue des passes préalables. Le pas radial respecte la limite et le dernier pas d’ébauche. Vérifier les plongées.","При превышении предела та же фреза сделает предварительные проходы. Радиальный шаг ограничен пределом и шагом последней черновой обработки. Проверьте врезания.","Sınır aşıldığında aynı kesici ön pasolar uygular. Radyal adım hem bu sınırla hem son kaba işleme adımıyla kısıtlanır. Takımın bu girişlere uygun olduğunu kontrol edin.","Jeśli pozostały materiał przekroczy limit, ten sam frez wykona przejścia wstępne. Krok promieniowy uwzględnia limit i krok ostatniej obróbki zgrubnej. Sprawdź, czy frez pozwala na takie wejścia.","超過上限時，會以同一把銑刀先進行預加工刀次。徑向步距會同時受此上限與最後一次粗加工步距限制。請確認刀具允許這些進刀方式。"],
 prepCount:["Pré-passadas","Preliminary passes","Pasadas previas","Vorbahnen","Passate preliminari","Passes préalables","Предварительные проходы","Ön pasolar","Przejścia wstępne","預加工刀次"],
 unsupported:["Extremidade sem apoio radial. Faixa omitida do percurso do centro da fresa","End without radial support. Omitted cutter centre range","Extremo sin apoyo radial. Rango omitido del centro de la fresa","Ende ohne radiale Auflage. Ausgelassener Fräsermittelpunktbereich","Estremità priva di appoggio radiale. Intervallo escluso del centro fresa","Extrémité sans appui radial. Plage exclue du centre de la fraise","Торец без радиальной опоры. Пропущен диапазон центра фрезы","Radyal desteği olmayan uç. Atlanan kesici merkezi aralığı","Koniec bez podparcia promieniowego. Zakres pominięty w ścieżce środka frezu","端部無徑向支撐。已省略的銑刀中心範圍"],
 remaining:["Pode sobrar material. Confira a simulação.","Stock may remain. Check the simulation.","Puede quedar material. Revise la simulación.","Restmaterial möglich. Simulation prüfen.","Può rimanere materiale. Verificare la simulazione.","Du brut peut rester. Vérifiez la simulation.","Может остаться материал. Проверьте симуляцию.","Malzeme kalabilir. Simülasyonu kontrol edin.","Może pozostać materiał. Sprawdź symulację.","可能留有殘料。請檢查模擬。"],
 alignX:['Alinhar comprimento com X','Align length with X','Alinear longitud con X','Länge an X ausrichten','Allinea lunghezza a X','Aligner la longueur sur X','Выровнять длину по X',"Uzunluğu X eksenine hizala","Wyrównaj długość z X",'將長度對齊 X'],
 chooseOperation:['Confira o tarugo e escolha a operação na barra superior.','Check the stock and select an operation above.','Revise el material y elija la operación en la barra superior.','Rohteil prüfen und oben eine Operation wählen.','Controlla il grezzo e scegli una lavorazione in alto.','Vérifiez le brut et choisissez une opération en haut.','Проверьте заготовку и выберите операцию на верхней панели.',"Kütüğü kontrol edin ve yukarıdan bir operasyon seçin.","Sprawdź wałek i wybierz operację na górnym pasku.",'請檢查素材，並在上方選取作業。'],
 sampleMachine:["Montagem de exemplo. Abertura conforme o bruto. Confira a fixação e as medidas da ferramenta antes de usinar.","Example setup. Jaw opening follows the stock. Check the mounting and tool dimensions before cutting.","Montaje de ejemplo. La apertura sigue el bruto. Comprueba la fijación y las medidas de la herramienta antes de mecanizar.","Beispielaufspannung. Die Backenöffnung folgt dem Rohteil. Vor dem Fräsen Aufspannung und Werkzeugmaße prüfen.","Montaggio di esempio. Apertura in base al grezzo. Verifica fissaggio e misure dell’utensile prima di lavorare.","Montage d’exemple. Ouverture adaptée au brut. Vérifiez le bridage et les dimensions de l’outil avant usinage.","Пример установки. Раскрытие зависит от заготовки. Проверьте крепление и размеры инструмента до обработки.","Örnek kurulum. Ayna ayaklarının açıklığı kütüğe göre ayarlanır. Kesmeden önce bağlamayı ve takım ölçülerini kontrol edin.","Przykładowe ustawienie. Rozwarcie według półfabrykatu. Przed obróbką sprawdź mocowanie i wymiary narzędzia.","夾持範例。夾爪開口會依素材調整。加工前請檢查夾持與刀具尺寸。"],
 machine:['Para calcular, aplique uma máquina com eixo A paralelo a X.','To calculate the toolpath, apply a machine with an A axis parallel to X.','Para calcular la trayectoria, aplique una máquina con el eje A paralelo a X.','Wählen Sie für die Berechnung eine Maschine mit A-Achse parallel zu X und übernehmen Sie sie.','Per calcolare il percorso, applica una macchina con asse A parallelo a X.','Pour calculer le parcours, appliquez une machine avec un axe A parallèle à X.',"Для расчёта траектории примените станок с осью A, параллельной оси X.","Takım yolunu hesaplamak için A ekseni X’e paralel bir tezgâh seçip uygulayın.","Aby obliczyć, zastosuj maszynę z osią A równoległą do X.",'若要計算刀具路徑，請套用 A 軸平行於 X 的機台。'],
 rough:['Desbaste rotativo 3D','3D rotary roughing','Desbaste rotativo 3D','3D-Rotationsschruppen','Sgrossatura rotativa 3D','Ébauche rotative 3D',"Ротационная черновая обработка 3D","3B döner kaba işleme","Obrotowa obróbka zgrubna 3D",'3D 旋轉粗加工'],
 restRough:['Redesbaste rotativo','Rotary rest roughing','Redesbaste rotativo','Rotations-Restschruppen','Sgrossatura rotativa del residuo','Reprise d’ébauche rotative',"Ротационная доработка остатков","Döner kalan talaş işleme","Obrotowa obróbka zgrubna resztek",'旋轉殘料粗加工'],
 allowance:['Sobremetal','Stock to leave','Sobrematerial','Aufmaß','Sovrametallo','Surépaisseur',"Оставляемый припуск","Bırakılacak işleme payı","Naddatek",'預留量'],
 stepDown:['Passo radial','Radial stepdown','Paso radial','Radiale Zustellung','Passo radiale','Passe radiale',"Радиальный шаг по глубине","Radyal paso derinliği","Krok promieniowy",'徑向每層切深'],
 useRest:['Usar material restante acumulado','Use accumulated remaining stock','Usar material restante acumulado','Bisheriges Restmaterial nutzen','Usa materiale residuo cumulato','Utiliser le brut restant cumulé',"Учитывать накопленный остаток материала","Birikimli kalan malzemeyi kullan","Użyj skumulowanego pozostałego materiału",'使用累積的殘料'],
 restLimit:['Sobra máxima antes do acabamento','Maximum stock before finishing','Material máximo antes del acabado','Max. Aufmaß vor dem Schlichten','Residuo massimo prima della finitura','Surépaisseur maxi avant finition',"Максимальный остаток перед чистовой обработкой","Finiş öncesi maksimum işleme payı","Maks. pozostały materiał przed wykańczaniem",'精加工前的最大殘料'],
 roughTool:['Escolha uma fresa de topo reto ou esférica.','Choose a flat or ball end mill.','Elija una fresa plana o esférica.','Flach- oder Kugelfräser wählen.','Scegliere una fresa piana o sferica.','Choisissez une fraise plate ou boule.',"Выберите фрезу с плоским торцом или сферическую фрезу.","Düz veya küresel uçlu bir parmak freze seçin.","Wybierz frez walcowo-czołowy lub kulowy.",'請選擇平刀或球刀。'],
 roughInfo:['Camadas a partir do cilindro. A fresa deixa o sobremetal nas superfícies acessíveis.','Layers from the cylinder. The cutter leaves stock on accessible surfaces.','Capas desde el cilindro. La fresa deja sobrematerial en las superficies accesibles.','Schichten ab Zylinder mit Aufmaß auf erreichbaren Flächen.','Strati dal cilindro con sovrametallo sulle superfici accessibili.','Couches depuis le cylindre avec surépaisseur sur les surfaces accessibles.',"Слои отсчитываются от цилиндра. Фреза оставляет припуск на доступных поверхностях.","Katmanlar silindirden başlar. Kesici, erişilebilir yüzeylerde işleme payı bırakır.","Warstwy od walca. Frez zostawia naddatek na dostępnych powierzchniach.",'自圓柱向內分層。銑刀會在可到達的曲面上留下預留量。'],
 restInfo:['Só são pulados trechos comprovadamente no vazio. Confira as retrações.','Only proven air cuts are skipped. Check retracts.','Solo se omiten cortes comprobados en vacío. Revise las retiradas.','Nur bestätigte Leerwege werden übersprungen. Rückzüge prüfen.','Si saltano solo tratti sicuramente a vuoto. Controllare le retrazioni.','Seuls les trajets à vide vérifiés sont ignorés. Vérifiez les retraits.',"Пропускаются только проверенные проходы по воздуху. Проверьте отводы.","Yalnızca boşta olduğu doğrulanmış kesimler atlanır. Geri çekmeleri kontrol edin.","Pomijane są tylko odcinki, które na pewno biegną w powietrzu. Sprawdź wycofania.",'只會略過確定為空切的路段。請檢查提刀。'],
 verifyInfo:['O acabamento mantém todas as passadas. Se a sobra estimada superar o limite, inclua um redesbaste.','Finishing keeps all passes. Add rest roughing if the estimated stock exceeds the limit.','El acabado conserva todas las pasadas. Añada redesbaste si se supera el límite.','Alle Schlichtbahnen bleiben erhalten. Bei zu viel Restmaterial erneut schruppen.','La finitura mantiene tutte le passate. Sgrossare di nuovo se il residuo supera il limite.','Toutes les passes de finition sont conservées. Si la limite est dépassée, ajoutez une reprise.',"При чистовой обработке сохраняются все проходы. Если расчётный остаток превышает предел, добавьте черновую доработку.","Finişte tüm pasolar korunur. Tahmini kalan malzeme sınırı aşıyorsa kalan talaş işleme ekleyin.","Obróbka wykańczająca zachowuje wszystkie przejścia. Jeśli szacowany pozostały materiał przekroczy limit, dodaj obróbkę zgrubną resztek.",'精加工會保留所有刀次。若估計殘料超過上限，請加入旋轉殘料粗加工。'],
 stock:['Recalcule e inclua todas as operações anteriores de desbaste na ordem original.','Recalculate and include all previous roughing operations in their original order.','Recalcule e incluya todas las operaciones de desbaste previas en su orden original.','Alle vorigen Schruppvorgänge in der ursprünglichen Reihenfolge neu berechnen und auswählen.','Ricalcolare e includere tutte le sgrossature precedenti nel loro ordine originale.','Recalculez et incluez toutes les ébauches précédentes dans leur ordre initial.',"Пересчитайте и включите все предыдущие черновые операции в исходном порядке.","Önceki tüm kaba işleme operasyonlarını yeniden hesaplayın ve özgün sıralarıyla ekleyin.","Przelicz ponownie i uwzględnij wszystkie wcześniejsze operacje obróbki zgrubnej w pierwotnej kolejności.",'請重新計算，並依原始順序納入所有先前的粗加工作業。'],
 layers:['Camadas','Layers','Capas','Schichten','Strati','Couches',"Слои","Katmanlar","Warstwy",'層數'],
 saved:['Corte no vazio evitado','Air cutting avoided','Corte en vacío evitado','Vermiedener Leerweg','Taglio a vuoto evitato','Trajet à vide évité',"Исключено проходов по воздуху","Önlenen boşta kesim","Uniknięto skrawania w powietrzu",'已避免空切'],
 maximum:['Sobra estimada até','Estimated stock up to','Material estimado hasta','Restmaterial bis','Residuo stimato fino a','Surépaisseur estimée maxi',"Расчётный остаток до","Tahmini maksimum kalan malzeme","Szacowany pozostały materiał do",'估計殘料最多'],
 accumulated:['Remoção estimada por operação e acumulada (Σ).','Estimated removal per operation and total (Σ).','Remoción estimada por operación y total (Σ).','Geschätzter Abtrag je Vorgang und gesamt (Σ).','Asportazione stimata per operazione e totale (Σ).','Volume retiré estimé par opération et total (Σ).',"Расчётный съём по операциям и суммарно (Σ).","Her operasyon için ve toplamda (Σ) kaldırılacağı tahmin edilen talaş.","Szacowane usunięcie materiału na operację i łącznie (Σ).",'每個作業的估計切除量及累計（Σ）。'],
 roughSource:['Use uma peça única com o comprimento em X. Confira o diâmetro do tarugo e a posição do eixo A.','Use one part along X. Check the blank diameter and A-axis position.','Use una pieza a lo largo de X. Verifique el diámetro y la posición de A.','Ein Werkstück entlang X. Rohteildurchmesser und Lage der A-Achse prüfen.','Un pezzo lungo X. Controllare il diametro del grezzo e la posizione di A.','Une pièce le long de X. Vérifiez le diamètre du brut et la position de A.',"Используйте одну деталь вдоль X. Проверьте диаметр заготовки и положение оси A.","X yönünde tek bir parça kullanın. Kütük çapını ve A ekseni konumunu kontrol edin.","Użyj jednej części o długości wzdłuż X. Sprawdź średnicę wałka i położenie osi A.",'請使用沿 X 方向放置的單一工件。請檢查素材直徑與 A 軸位置。'],
 roughSettings:['Confira o passo radial, o sobremetal e o limite do material restante.','Check radial stepdown, stock to leave and remaining stock limit.','Revise el paso radial, el sobrematerial y el límite de material restante.','Zustellung, Aufmaß und Restmaterialgrenze prüfen.','Controllare il passo radiale, il sovrametallo e il limite del residuo.','Vérifiez la passe radiale, la surépaisseur et la limite de matière restante.',"Проверьте радиальный шаг по глубине, оставляемый припуск и предел остатка материала.","Radyal paso derinliğini, işleme payını ve kalan malzeme sınırını kontrol edin.","Sprawdź krok promieniowy, naddatek i limit pozostałego materiału.",'請檢查徑向每層切深、預留量與殘料上限。'],
 relief:['Relevo cilíndrico','Cylindrical relief','Relieve cilíndrico','Zylinderrelief','Rilievo cilindrico','Relief cylindrique',"Цилиндрический рельеф","Silindirik rölyef","Relief walcowy",'圓柱浮雕'],
 model:['Acabamento rotativo contínuo','Continuous rotary finishing','Acabado rotativo continuo','Kontinuierliches Rotationsschlichten','Finitura rotativa continua','Finition rotative continue',"Непрерывная ротационная чистовая обработка","Sürekli döner finiş","Ciągła obrotowa obróbka wykańczająca",'連續旋轉精加工'],
 strategy:['Estratégia','Strategy','Estrategia','Strategie','Strategia','Stratégie',"Стратегия","Strateji","Strategia",'策略'],
 longitudinal:['Longitudinal','Longitudinal','Longitudinal','Längs','Longitudinale','Longitudinale','Продольные проходы',"Boyuna","Wzdłużna",'縱向'],
 circular:['Circular','Circular','Circular','Kreisförmig','Circolare','Circulaire','Круговые проходы',"Dairesel","Obwodowa",'圓周'],
 spiral:['Espiral contínua','Continuous spiral','Espiral continua','Durchgehende Spirale','Spirale continua','Spirale continue',"Непрерывная спираль","Sürekli spiral","Spirala ciągła",'連續螺旋'],
 step:['Passo máximo','Maximum step','Paso máximo','Max. Abstand','Passo massimo','Pas maximal',"Максимальный шаг","Maksimum adım","Krok maksymalny",'最大步距'],
 scallop:['Crista alvo','Target cusp','Cresta objetivo','Ziel-Rautiefe','Cresta obiettivo','Crête cible',"Заданная высота гребешка","Hedef tarak yüksekliği","Docelowa wysokość nierówności",'目標殘留高度'],
 tolerance:['Tolerância','Tolerance','Tolerancia','Toleranz','Tolleranza','Tolérance',"Допуск","Tolerans","Tolerancja",'公差'],
 depth:['Altura radial','Radial height','Altura radial','Radiale Höhe','Altezza radiale','Hauteur radiale',"Радиальная высота","Radyal yükseklik","Wysokość promieniowa",'徑向高度'],
 offsetY:['Eixo ΔY','Axis ΔY','Eje ΔY','Achse ΔY','Asse ΔY','Axe ΔY',"Ось ΔY","Eksen ΔY","Oś ΔY",'軸心 ΔY'],
 offsetZ:['Eixo ΔZ','Axis ΔZ','Eje ΔZ','Achse ΔZ','Asse ΔZ','Axe ΔZ',"Ось ΔZ","Eksen ΔZ","Oś ΔZ",'軸心 ΔZ'],
 angle:['Fase angular','Angular phase','Fase angular','Winkellage','Fase angolare','Phase angulaire',"Угловая фаза","Açısal faz","Faza kątowa",'角度相位'],
 openModel:['Abrir modelo 3D','Open 3D model','Abrir modelo 3D','3D-Modell öffnen','Apri modello 3D','Ouvrir un modèle 3D',"Открыть 3D-модель","3B model aç","Otwórz model 3D",'開啟 3D 模型'],
 openImage:['Abrir mapa de altura','Open height map','Abrir mapa de altura','Höhenkarte öffnen','Apri mappa di altezza','Ouvrir une carte de hauteur',"Открыть карту высот","Yükseklik haritası aç","Otwórz mapę wysokości",'開啟高度圖'],
 current:['Usar peça atual','Use current part','Usar pieza actual','Aktuelles Teil verwenden','Usa pezzo attuale','Utiliser la pièce actuelle',"Использовать текущую деталь","Mevcut parçayı kullan","Użyj bieżącej części",'使用目前的工件'],
 sourceRelief:['Importe um PNG ou JPG em Relevo 3D. A largura ocupa X e a altura da imagem cobre uma volta completa.','Import a PNG or JPG in 3D Relief. Width runs along X and the image height wraps one full turn.','Importe un PNG o JPG en Relieve 3D. El ancho sigue X y la altura cubre una vuelta.','PNG oder JPG als 3D-Relief laden. Breite entlang X, Höhe über eine Umdrehung.','Importa PNG o JPG in Rilievo 3D. Larghezza su X e altezza su un giro.','Importez un PNG ou JPG en relief 3D. Largeur selon X et hauteur sur un tour.',"Импортируйте PNG или JPG в режиме «3D-рельеф». Ширина направлена вдоль X, высота изображения соответствует полному обороту.","3B Rölyef bölümünde bir PNG veya JPG içe aktarın. Genişlik X boyunca uzanır, görüntü yüksekliği silindiri bir tam tur sarar.","Zaimportuj PNG lub JPG w Reliefie 3D. Szerokość biegnie wzdłuż X, a wysokość obrazu obejmuje jeden pełny obrót.",'請在「3D 浮雕」中匯入 PNG 或 JPG。寬度沿 X 方向，影像高度包覆一整圈。'],
 sourceModel:['Use uma peça única com o comprimento em X. Antes de criar a operação, ajuste a orientação em Configuração.','Use one part with its length along X. Set its orientation in Setup before creating the operation.','Use una pieza alineada con X. Ajuste la orientación en Configuración antes de crear la operación.','Ein Werkstück entlang X verwenden. Ausrichtung vor der Bearbeitung im Setup festlegen.','Usa un solo pezzo lungo X. Imposta l’orientamento prima di creare l’operazione.','Utilisez une pièce dans l’axe X. Réglez son orientation avant de créer l’opération.',"Используйте одну деталь, расположенную вдоль X. Перед созданием операции задайте её ориентацию в разделе «Установка».","Uzunluğu X boyunca uzanan tek bir parça kullanın. Operasyonu oluşturmadan önce yönünü Kurulum bölümünde ayarlayın.","Użyj jednej części o długości wzdłuż X. Przed utworzeniem operacji dopasuj orientację w sekcji Konfiguracja.",'請使用長度沿 X 方向的單一工件。建立作業前，請先在「加工設定」中設定其擺放方向。'],
 assembly:['Use um projeto separado com uma peça e uma montagem cilíndrica.','Use a separate project with one part and one cylindrical setup.','Use un proyecto separado con una pieza y un montaje cilíndrico.','Separates Projekt mit einem Teil und einer Zylinderaufspannung verwenden.','Usa un progetto separato con un pezzo e un montaggio cilindrico.','Utilisez un projet distinct avec une pièce et un montage cylindrique.',"Используйте отдельный проект с одной деталью и одной цилиндрической установкой.","Tek parça ve tek silindirik kurulum için ayrı bir proje kullanın.","Użyj osobnego projektu z jedną częścią i jednym ustawieniem walcowym.",'請使用獨立的專案，其中只有一個工件與一個圓柱加工設定。'],
 prepare:['Confirme que a peça está pré-desbastada.','Confirm that the stock is pre-roughed.','Confirme que la pieza está desbastada.','Vorgeschrupptes Werkstück bestätigen.','Conferma che il pezzo è sgrossato.','Confirmez que la pièce est ébauchée.',"Подтвердите, что черновая обработка заготовки уже выполнена.","Kütüğün kaba işlemesinin yapıldığını onaylayın.","Potwierdź, że część jest wstępnie obrobiona zgrubnie.",'請確認素材已完成預粗加工。'],
 prepared:['Peça preparada para acabamento','Stock prepared for finishing','Pieza preparada para acabado','Werkstück vorgeschruppt','Pezzo pronto per la finitura','Pièce prête pour la finition',"Заготовка подготовлена к чистовой обработке","Kütük finişe hazır","Część przygotowana do obróbki wykańczającej",'素材已備妥供精加工'],
 caution:['Uma única camada. Confira o sobremetal antes de cortar. A simulação parte do cilindro cheio.','Single layer. Verify stock allowance before cutting. Simulation starts with a solid cylinder.','Una capa. Compruebe el sobremetal. La simulación parte del cilindro macizo.','Eine Lage. Aufmaß prüfen. Simulation startet mit einem Vollzylinder.','Uno strato. Verifica il sovrametallo. Simulazione da cilindro pieno.','Une couche. Vérifiez la surépaisseur. Simulation sur cylindre plein.',"Один слой. Перед резанием проверьте припуск. Симуляция начинается со сплошного цилиндра.","Tek katman. Kesimden önce işleme payını kontrol edin. Simülasyon dolu bir silindirle başlar.","Jedna warstwa. Przed skrawaniem sprawdź naddatek. Symulacja zaczyna od pełnego walca.",'單一層。切削前請確認預留量。模擬會從實心圓柱開始。'],
 toolOnly:["Selecione uma fresa esférica ou cônica esférica na aba Ferramenta.","Select a ball end mill or tapered ball end mill on the Tool tab.","Seleccione una fresa esférica o cónica de punta esférica en Herramienta.","Unter Werkzeug einen Kugelfräser oder konischen Kugelfräser wählen.","Seleziona una fresa sferica o conica a punta sferica nella scheda Utensile.","Dans Outil, choisissez une fraise boule ou conique à bout sphérique.","На вкладке «Инструмент» выберите сферическую или коническую сферическую фрезу.","Takım sekmesinden küresel uçlu freze veya küresel uçlu konik freze seçin.","Wybierz frez kulowy lub stożkowy kulowy na karcie Narzędzie.","請在「刀具」頁籤中選取球刀或錐度球刀。"],
 drive:['A espiral exige A contínuo na máquina e ângulos acumulados sem retorno automático.','Spiral requires continuous A and accumulated angles without rollover.','La espiral requiere A continuo y ángulos acumulados sin reinicio.','Spirale erfordert endlose A-Achse und fortlaufende Winkel ohne Rücklauf.','La spirale richiede asse A continuo e angoli cumulativi senza ritorno.','La spirale exige A continu et des angles cumulés sans retour automatique.',"Для спирали требуются непрерывная ось A и накопление угла без сброса после оборота.","Spiral için sürekli A ekseni dönüşü ve açıların sıfırlanmadan birikmesi gerekir.","Spirala wymaga ciągłej osi A w maszynie i skumulowanych kątów bez automatycznego powrotu.",'螺旋需要 A 軸可連續旋轉，且角度須持續累積、不會自動歸零。'],
 cuts:["Somente a superfície externa acessível à fresa. Reentrâncias podem reter material.","Only exterior surfaces accessible to the cutter. Undercuts can retain stock.","Solo el exterior accesible a la fresa. Puede quedar material en entrantes.","Nur für den Fräser erreichbare Außenflächen. Hinterschnitte bleiben ggf. stehen.","Solo l’esterno accessibile alla fresa. I sottosquadri possono trattenere materiale.","Extérieur accessible à la fraise. Les contre-dépouilles peuvent garder de la matière.","Обрабатываются только наружные поверхности, доступные фрезе. В поднутрениях может остаться материал.","Yalnızca kesicinin erişebildiği dış yüzeyler işlenir. Ters açılı bölgelerde malzeme kalabilir.","Tylko powierzchnia zewnętrzna dostępna dla frezu. We wgłębieniach może pozostać materiał.","僅加工銑刀可到達的外表面。倒勾處可能留有殘料。"],
 height:['O ponto mais alto fica no raio externo. A base plana é ignorada. Confira a emenda entre o topo e a base da imagem.','The highest point is on the outer radius. The flat base is ignored. Check the top-to-bottom image seam.','El punto más alto queda en el radio exterior. Se ignora la base plana. Revise la unión de los bordes.','Höchster Punkt auf Außenradius. Flacher Sockel entfällt. Bildnaht oben und unten prüfen.','Il punto più alto è sul raggio esterno. Base piana ignorata. Controlla la giunzione dei bordi.','Point haut sur le rayon externe. Base plane ignorée. Vérifiez la jonction haut-bas.',"Высшая точка лежит на наружном радиусе. Плоское основание не учитывается. Проверьте стык верхнего и нижнего краёв изображения.","En yüksek nokta dış yarıçaptadır. Düz taban dikkate alınmaz. Görüntünün üst ve alt kenarlarının birleşimini kontrol edin.","Najwyższy punkt leży na promieniu zewnętrznym. Płaska podstawa jest pomijana. Sprawdź szew między górą a dołem obrazu.",'最高點位於外半徑。平坦底面會被忽略。請檢查影像頂端與底端的接縫。'],
 seam:['Emenda ajustada. Confira os detalhes junto à junção.','Seam adjusted. Inspect details at the join.','Unión ajustada. Revise los detalles.','Naht angepasst. Details prüfen.','Giunzione adattata. Controlla i dettagli.','Raccord ajusté. Vérifiez les détails.',"Стык скорректирован. Проверьте детали в месте соединения.","Birleşim düzeltildi. Birleşimdeki ayrıntıları kontrol edin.","Szew dopasowany. Sprawdź szczegóły przy połączeniu.",'已調整接縫。請檢查接合處的細節。'],
 lines:['Mostrar passadas','Show passes','Mostrar pasadas','Bahnen anzeigen','Mostra passate','Afficher les passes',"Показать проходы","Pasoları göster","Pokaż przejścia",'顯示刀次'],
 spacing:['Passo calculado','Calculated step','Paso calculado','Berechneter Abstand','Passo calcolato','Pas calculé',"Расчётный шаг","Hesaplanan adım","Krok obliczony",'計算出的步距'],
 pathInfo:["A crista define o passo nominal pela ponta esférica. A inclinação e a tolerância também afetam o acabamento.","The target cusp sets nominal stepover at the ball tip. Slope and tolerance also affect the finish.","La cresta fija el paso nominal de la punta esférica. La pendiente y la tolerancia también influyen.","Die Rautiefe bestimmt den Nennabstand an der Kugelspitze. Neigung und Toleranz beeinflussen die Oberfläche.","La cresta imposta il passo nominale della punta sferica. Inclinazione e tolleranza influenzano la finitura.","La crête donne le pas nominal de la pointe sphérique. Pente et tolérance influencent la finition.","Высота гребешка задаёт номинальный поперечный шаг сферического наконечника. На качество поверхности также влияют уклон и допуск.","Hedef tarak yüksekliği, küresel uçtaki nominal yanal adımı belirler. Eğim ve tolerans da yüzey kalitesini etkiler.","Wysokość nierówności wyznacza nominalny krok dla kulistego wierzchołka. Nachylenie i tolerancja też wpływają na wykończenie.","目標殘留高度決定球刀刀尖處的標稱側向步距。斜度與公差也會影響表面品質。"],
 working:["Calculando contato da fresa…","Calculating cutter contact…","Calculando contacto de la fresa…","Fräserkontakt wird berechnet…","Calcolo del contatto della fresa…","Calcul du contact de la fraise…","Расчёт контакта фрезы…","Kesici teması hesaplanıyor…","Obliczanie styku frezu…","正在計算銑刀接觸…"],
 machineNote:['Confira G93, curso Z, sentido físico de A e a fixação.','Check G93, Z travel, A direction and workholding.','Revise G93, carrera Z, sentido de A y sujeción.','G93, Z-Verfahrweg, A-Richtung und Spannung prüfen.','Verifica G93, corsa Z, direzione A e staffaggio.','Vérifiez G93, course Z, sens de A et bridage.',"Проверьте G93, ход Z, направление A и крепление детали.","G93 modunu, Z hareket sınırlarını, A yönünü ve bağlama düzenini kontrol edin.","Sprawdź G93, przejazd Z, fizyczny kierunek A i mocowanie.",'請檢查 G93、Z 行程、A 軸方向與夾持。']
};
export function mountSurfaceControls(host,api){
 const $=id=>document.getElementById(id), get=k=>$('finish-'+k);
 const axes=()=>api.kit.rotaryPanelFrame(host.machineAxis());
 const tr=k=>words[k]?axes().label(k,words[k][['pt','en','es','de','it','fr','ru','tr','pl','zh-TW'].indexOf(document.documentElement.lang)]??words[k][1]):api.t(k);
 const label=k=>'<span data-rf="'+k+'"></span>';
 const number=k=>'<label><span>'+label(k)+' · '+(k==='angle'?'°':'mm')+'</span><input id="finish-'+k+'" type="number" step="any" required></label>';
 const checkbox=k=>'<label class="rf-check"><input type="checkbox" id="finish-'+k+'">'+label(k)+'</label>';
 const grid=keys=>'<div class="rf-grid">'+keys.map(number).join('')+'</div>';
 const section=(tab,html)=>{
  const n=document.createElement('div');n.className='rotary-panel rf-panel';n.hidden=true;n.setAttribute('data-i18n-skip','');n.innerHTML=html;
  $('panel-'+tab).prepend(n);return n;
 };
 // Project stock is editable before the first toolpath. Once a draft or a
 // saved operation owns the cylinder, its geometry remains authoritative.
 const stockPanel=section('stock','<strong id="finish-stock-title"></strong><p id="finish-stock-hint"></p><button type="button" id="finish-align" hidden></button><div class="rf-grid">'+
  ['diameter','length'].map(k=>'<label><span>'+label(k)+' · mm</span><input type="number" id="finish-stock-'+k+'" required min="0.001" max="10000" step="any"></label>').join('')+'</div><p data-rf="machineNote"></p><p class="rf-alert" id="finish-example-machine" data-rf="sampleMachine"></p><p id="finish-next-hint" data-rf="chooseOperation"></p><button type="button" id="finish-continue" hidden></button>');
 stockPanel.id='rotary-stock';
 let measuredModel,measuredDiameter,blank;
 function stockFor(s){
  if(s.rotaryStock)return s.rotaryStock;
  const {model,machine}=s,[x,y,z]=model.size;
  const axis=machine.rotaryA;
  let diameter=axis?.exampleHardware?null:axis?.jaws?.gripDiameter;
  if(!diameter){
   if(model.dxf)diameter=Math.max(40,Math.ceil(y/Math.PI));
   else if(image(s))diameter=40;
   else{
    if(measuredModel!==model){
     let r2=0;
     for(const t of model.triangles)for(let i=0;i<9;i+=3)r2=Math.max(r2,(t[i+1]-y/2)**2+(t[i+2]+z/2)**2);
     measuredDiameter=Math.ceil(Math.sqrt(r2)*2000)/1000;measuredModel=model;
    }
    diameter=measuredDiameter;
   }
  }
  const ends=axis?.exampleHardware&&axis.jaws?axis.jaws.depth+8:15;
  return {diameter,length:Math.ceil(x+2*ends)};
 }
 const nextOperations=new WeakMap();
 function reviewStock(key){
  nextOperations.set(host.state().original,key);
  syncStock(false);
  // Mesh imports already opened Orientation. Retain the requested operation
  // for the next step, including after the user rotates the model.
  if(key==='trace'||key==='relief')host.openStock();
 }
 function syncStock(active){
  const s=host.state(),show=host.workbench()==='continuous'&&!active&&!s.indexed&&!s.assembly;
  document.body.classList.toggle('rotary-stock-setup',show);stockPanel.hidden=!show;
  blank=show?stockFor(s):null;
  if(active)nextOperations.delete(s.original);
  if(!show)return;
  const stock=blank,key=nextOperations.get(s.original);
  const next=get('continue'),align=get('align'),[x,y,z]=s.model.size;
  next.hidden=!key;get('next-hint').hidden=!!key;
  if(key)next.textContent=(key==='trace'?api.t('title'):tr(key))+' →';
  next.disabled=s.pendingRotation||!!s.busy;
  get('example-machine').hidden=!s.sampleMachine;
  align.hidden=!!s.model.dxf||image(s)||x>=Math.max(y,z)||s.rotation.some(Boolean)||s.pendingRotation||s.draft;
  align.textContent=tr('alignX')+' · '+(z>y?'Y':'Z')+' 90°';
  get('stock-title').textContent=host.workbenchLabel('continuous')+' · '+axes().longitudinal+' / '+axes().angle;
  get('stock-hint').textContent=s.model.dxf?api.t('stockNote'):tr(image(s)?'sourceRelief':'sourceModel');
  for(const key of ['diameter','length']){
   const field=get('stock-'+key);
   if(document.activeElement!==field)field.value=stock[key];
  }
 }
 get('align').onclick=()=>{
  const [,y,z]=host.state().model.size;
  host.alignStock(z>y?[0,90,0]:[0,0,90]);
 };
 get('continue').onclick=async()=>{
  const s=host.state(),key=nextOperations.get(s.original);
  if(s.busy||s.pendingRotation||!key||!host.rotaryActionAllowed(key))return;
  try{if(key==='trace')await host.accept({});else await host.startSurface(key);}
  catch(e){host.message(e.message,'error');}
 };
 stockPanel.onchange=e=>{
  if(stockPanel.hidden)return;
  const field=e.target;
  if(!field.checkValidity()){field.reportValidity();field.value=stockFor(host.state())[field.id.split('-').at(-1)];return;}
  host.changeStock({diameter:get('stock-diameter').valueAsNumber,length:get('stock-length').valueAsNumber});
  api.refresh();host.draw();
 };
 const passes=section('strategy','<div class="rf-head"><strong id="finish-title"></strong><small id="finish-axes"></small></div>'+
  '<label>'+label('strategy')+'<select id="finish-strategy">'+['longitudinal','circular','spiral'].map(k=>'<option value="'+k+'" data-rf="'+k+'"></option>').join('')+'</select></label>'+
  grid(['step','scallop','tolerance','depth','stepDown','allowance'])+checkbox('useRest')+number('restLimit')+checkbox('prepasses')+
  '<p id="finish-trim" class="rf-alert" hidden></p><p id="finish-help"></p><p id="finish-stats"></p><p id="finish-seam" class="rf-alert" data-rf="seam"></p>'+
  '<div id="finish-preview-controls">'+checkbox('preview')+'<input type="range" id="finish-view" min="-180" max="180" step="1" value="0">'+checkbox('lines')+'</div>'+
  '<div id="finish-machine-panel"><p id="finish-state" role="status"></p><button type="button" id="finish-machine" data-rf="setup" aria-describedby="finish-state"></button></div>');
 const geometry=section('area','<div id="finish-regions"></div><details id="finish-fixture"><summary></summary><div class="rr-fixture"><strong id="finish-part"></strong><p id="finish-map"></p>'+grid(['diameter','length','offsetX','angle'])+
  '<div id="finish-center">'+grid(['offsetY','offsetZ'])+'</div>'+checkbox('reverse')+'<p id="finish-span"></p><p data-rf="center"></p></div></details>');
 const heights=section('heights','<strong>G54 · Z</strong>'+number('clearance')+'<p data-rf="caution"></p><p data-rf="machineNote"></p>');
 const clearanceField=get('clearance').closest('label');
 clearanceField.hidden=true;clearanceField.setAttribute('data-i18n-skip','');
 $('operation-clearance').append(clearanceField);
 get('clearance').min='0.1';
 // Keep the stock acknowledgement at hand before Calculate.
 const confirm=document.createElement('div');confirm.className='rf-confirm';confirm.innerHTML=checkbox('prepared')+'<p data-rf="caution"></p>';passes.append(confirm);
 const dialog=document.createElement('dialog');dialog.id='finish-dialog';dialog.setAttribute('data-i18n-skip','');
 dialog.innerHTML='<h2></h2><p></p><input type="file" hidden id="finish-file"><div><button type="button" id="finish-cancel" data-rf="cancel"></button><button type="button" id="finish-current" data-rf="current"></button><button type="button" id="finish-open"></button></div>';document.body.append(dialog);
 const panels=[passes,geometry,heights];
 const controls=['step','scallop','tolerance','depth','diameter','length','offsetX','angle','offsetY','offsetZ','clearance'];
 let mode=null,requested=null,stats=null,rough=false;
 const regions=api.kit.mountRotaryRegions(host,api.kit,get('regions'),{read,setup:get('fixture'),active:()=>!!mode,edit:()=>api.view(false)});
 const image=s=>s.source?.format==='image'||!!s.source?.reliefEditor;
 function allowed(s,k){return !s.model.dxf&&!s.assembly&&!s.indexed&&(s.imported||s.example)&&image(s)===(k==='relief');}
 function open(k){
  const s=host.state();
  if(s.busy)throw Error(tr('busy'));
  if(s.indexed||s.assembly||!host.rotaryActionAllowed(k))throw Error(tr('assembly'));
  if(!host.engine.getPostProcessor(s.post).inverseTime||s.fixtures.length)throw Error(api.t('post'));
  requested=k;const relief=k==='relief';
  dialog.querySelector('h2').textContent=tr(k);dialog.querySelector('p').textContent=tr(relief?'sourceRelief':k==='rough'?'roughSource':'sourceModel');
  get('current').hidden=!allowed(s,k)||s.entries.some(e=>!e.parameters?.rotaryFinish);
  get('open').textContent=tr(relief?'openImage':'openModel');
  get('file').accept=relief?'.png,.jpg,.jpeg':'.stl,.step,.stp,.obj';
  dialog.showModal();
 }
 async function use(file){
  dialog.close();
  try{await host.startSurface(requested,file);}catch(e){host.message(e.message,'error');}
 }
 get('open').onclick=()=>{get('file').value='';get('file').click();};
 get('file').onchange=()=>{const file=get('file').files[0];if(file)use(file);};
 get('current').onclick=()=>use();
 get('cancel').onclick=()=>dialog.close();
 get('machine').onclick=host.machine;
 function read(){
  if(!mode)return;
  const useRest=get('useRest').checked,selection=regions.read();
  return {mode,...(selection?{regions:selection}:{}),strategy:get('strategy').value,...Object.fromEntries(controls.map(k=>[k,k==='offsetY'?axes().offset(get(k).valueAsNumber):get(k).valueAsNumber])),
   reverse:get('reverse').checked,prepared:!rough&&!useRest&&get('prepared').checked,
   ...(rough?{roughing:true,useRest,stepDown:get('stepDown').valueAsNumber,allowance:get('allowance').valueAsNumber}:
      useRest?{useRest,restLimit:get('restLimit').valueAsNumber,...(get('prepasses').checked?{prepasses:true}:{})}:{})};
 }
 function fill(f){
  mode=f?.mode??null;stats=null;rough=!!f?.roughing;
  if(!mode){regions.fill();return;}
  for(const k of controls)get(k).value=k==='offsetY'?axes().offset(f[k]):f[k];
  get('stepDown').value=f.stepDown??1.5;
  get('allowance').value=f.allowance??.6;
  get('restLimit').value=f.restLimit??2.5;
  get('useRest').checked=!!f.useRest;
  get('prepasses').checked=!!f.prepasses;
  get('strategy').value=f.strategy;
  for(const k of ['reverse','prepared'])get(k).checked=f[k];
  get('lines').checked=$('showpath').checked;
  regions.fill(f);
 }
 function check(k){
  if(k==='rough')k='model';
  const s=host.state();
  if(!host.engine.getPostProcessor(s.post).inverseTime||s.fixtures.length)throw Error(api.t('post'));
  if(!allowed(s,k)||s.entries.some(e=>e.parameters?.rotaryFinish?.mode!==k))throw Error(tr('assembly'));
  if(k==='relief'&&s.rotation.some(a=>a!==0))throw Error(tr('sourceRelief'));
 }
 function activate(k){
  check(k);
  const isRough=k==='rough';
  if(isRough)k='model';
  const s=host.state(),{source,entries,machine}=s,stock=stockFor(s),d=stock.diameter;
  const f=entries[0]?.parameters?.rotaryFinish??{...stock,offsetX:0,offsetY:0,offsetZ:0,angle:0,clearance:5,reverse:false,
   mode:k,strategy:'longitudinal',step:.6,scallop:.025,tolerance:.04,depth:k==='relief'?Math.min(d*.3,source.reliefEditor?.reliefMM??source.relief?.reliefMM??2):1};
  const useRest=entries.some(e=>e.parameters?.rotaryFinish?.roughing);
  const last=entries.at(-1)?.parameters?.rotaryFinish;
  fill({...f,regions:last?.regions,roughing:isRough,prepared:false,useRest,restLimit:2.5,
   stepDown:1.5,allowance:useRest ? .2 : .6,strategy:last?.regions?.some(r=>r.span<360)?'circular':isRough||useRest?machine.rotaryA?.continuous?'spiral':'circular':f.strategy,
   step:isRough?useRest?1.25:3:useRest ? .6 : f.step,scallop:useRest ? .025 : f.scallop});
  $('safe').value=String(f.clearance);
  $('operation-name').value=tr(isRough?useRest?'restRough':'rough':k);
  host.invalidate();api.refresh();
 }
 function language(){
  get('axes').textContent=axes().longitudinal+' Z '+axes().angle;
  for(const n of [...panels,stockPanel,dialog,clearanceField])for(const e of n.querySelectorAll('[data-rf]'))e.textContent=tr(e.dataset.rf);
  get('view').setAttribute('aria-label',tr('angle'));
  regions.language();get('fixture').querySelector('summary').textContent=regions.tr('setup');
 }
 function trimNote(info){
  if(!info?.trimmedEnds?.length)return '';
  const bands=info.trimmedEnds.map(([a,b])=>axes().longitudinal+' '+a.toFixed(3)+' … '+b.toFixed(3)+' mm');
  return '⚠ '+tr('unsupported')+' · '+bands.join(' / ')+'. '+tr('remaining');
 }
 function refresh(visible,preview){
  for(const n of panels)n.hidden=!visible;
  clearanceField.hidden=!visible;
  document.body.classList.toggle('editing-rf',visible);
  if(!visible)return;
  const s=host.state(),f=read(),a=s.machine.rotaryA,relief=mode==='relief';
  const locked=s.entries.length>(s.editing?1:0);
  for(const k of ['diameter','length','offsetX','offsetY','offsetZ','angle','depth','clearance','reverse'])get(k).disabled=locked;
  get('depth').closest('label').hidden=!relief;
  get('center').hidden=relief;
  const role=rough?f.useRest?'restRough':'rough':mode;
  get('part').textContent=tr(role)+' · '+axes().longitudinal+' '+s.model.size[0].toFixed(2)+' mm';
  get('map').textContent=tr(relief?'sourceRelief':rough||f.useRest?'roughSource':'sourceModel');
  get('span').textContent=tr('span')+' · '+(Math.PI*f.diameter).toFixed(2)+' mm · '+tr(relief?'height':rough?'roughInfo':'cuts');
  const prior=s.editing?s.entries.slice(0,s.entries.findIndex(e=>e.id===s.editingId)):s.entries;
  const follows=prior.some(e=>e.parameters?.rotaryFinish?.roughing);
  const field=(k,on)=>{get(k).closest('label').hidden=!on;get(k).disabled=!on;};
  field('scallop',!rough);field('stepDown',rough);field('allowance',rough);
  field('useRest',!relief&&(follows||f.useRest));
  get('useRest').disabled=!rough&&follows&&!!f.useRest;
  field('restLimit',!rough&&!!f.useRest);
  field('prepasses',!rough&&!!f.useRest);
  get('prepasses').closest('label').title=tr('prepInfo');
  get('trim').textContent=trimNote(stats);
  get('trim').hidden=!stats?.trimmedEnds;
  confirm.hidden=rough||!!f.useRest;
  heights.querySelector('[data-rf="caution"]').hidden=confirm.hidden;
  get('title').textContent=tr(role);
  regions.refresh();
  get('help').textContent=tr(rough?f.useRest?'restInfo':'roughInfo':f.prepasses?'prepInfo':f.useRest?'verifyInfo':'pathInfo');
  get('preview-controls').hidden=!preview;
  get('lines').checked=$('showpath').checked;
  get('stats').hidden=!stats;
  get('stats').textContent=stats?tr('spacing')+' '+stats.step.toFixed(3)+' mm · Z '+stats.minZ.toFixed(3)+' … '+stats.maxZ.toFixed(3)+' mm':'';
  if(stats?.bands)get('stats').textContent+=' · '+tr('bands')+' '+stats.interruptions;
  if(stats?.layers)get('stats').textContent+=' · '+tr('layers')+' '+stats.layers;
  if(stats?.restApplied)get('stats').textContent+=' · '+(rough?tr('saved')+' '+stats.restRemovedMM.toFixed(1):tr('maximum')+' '+stats.restMaxMM.toFixed(3))+' mm';
  if(stats?.prepasses)get('stats').textContent+=' · '+tr('prepCount')+' '+stats.prepasses+' · '+tr('stepDown')+' '+stats.prepassStep.toFixed(3)+' mm';
  if(f.regions)get('help').textContent+=' '+regions.tr('regions')+' · '+f.regions.length+
   (f.useRest&&!rough?' · '+regions.tr('border'):'');
  get('seam').hidden=!stats?.seamAdjusted;
  const machinePanel=get('machine-panel'),needsAxis=!a;
  if(machinePanel.classList.contains('rf-needs-axis')!==needsAxis){
   machinePanel.classList.toggle('rf-needs-axis',needsAxis);
   if(needsAxis)passes.querySelector('.rf-head').after(machinePanel);
   else confirm.before(machinePanel);
  }
  const issue=!a?tr('machine'):f.strategy==='spiral'&&f.regions?.some(r=>r.span<360)?regions.tr('spiral'):f.strategy==='spiral'&&!a.continuous?tr('drive'):!validTool($('tool').value)?tr(rough?'roughTool':'toolOnly'):!a.chuck&&!a.tailstock?tr('unsafe'):a.exampleHardware?tr('sampleMachine'):'';
  get('state').classList.toggle('rf-alert',!!issue);
  const message=issue||s.machine.name+' · '+axes().angle+' '+a.maxFeed+' °/min';
  if(get('state').textContent!==message)get('state').textContent=message;
 }
 function validTool(tool,isRough=rough){return tool==='ball'||tool===(isRough?'flat':'tapered-ball');}
 function validate(p){
  const f=p.rotaryFinish;
  if(!validTool(p.tool,f.roughing===true))throw Error(tr(f.roughing?'roughTool':'toolOnly'));
  if(!f.roughing&&!f.useRest&&!f.prepared)throw Error(tr('prepare'));
  const valid=v=>Number.isFinite(v)&&v>=.001&&v<=10000;
  if(f.roughing&&(!valid(f.stepDown)||!Number.isFinite(f.allowance)||f.allowance<0||f.allowance>10000)||
     !f.roughing&&f.useRest&&!valid(f.restLimit))throw Error(tr('roughSettings'));
  regions.validate(f,p.tool==='tapered-ball'?2*host.engine.cutterProfile(p).radius:p.diameter);
  const a=host.state().machine.rotaryA;
  if(!a)throw Error(tr('machine'));
  if(f.strategy==='spiral'&&!a.continuous)throw Error(tr('drive'));
  check(f.mode);
 }
 function clear(){stats=null;regions.stop();regions.show(null);get('preview').checked=false;get('preview-controls').hidden=true;}
 for(const k of [...controls,'reverse','strategy','prepared','stepDown','allowance','useRest','restLimit','prepasses'])get(k).addEventListener('input',()=>{
  if(k!=='prepared'&&!['step','tolerance','scallop','strategy'].includes(k))get('prepared').checked=false;
  host.invalidate();api.refresh();
 });
 get('preview').onchange=()=>{api.view(get('preview').checked);host.draw();};
 // The passes control is a second location for the viewport toggle.
 $('showpath').addEventListener('change',()=>{get('lines').checked=$('showpath').checked;});
 get('lines').onchange=()=>{
  $('showpath').checked=get('lines').checked;
  $('showpath').dispatchEvent(new Event('input',{bubbles:true}));
  host.draw();
 };
 get('view').oninput=()=>{api.angle(get('view').valueAsNumber);host.draw();};
 function show(info,angle){stats=info;regions.show(info);get('view').value=angle;}
 language();
 return {open,activate,fill,read,check,refresh,trimNote,syncStock,reviewStock,stockFor,blank:()=>blank,language,tr,validate,clear,show,regions,
  current:()=>mode,operation:()=>rough?'rough':mode,
  toggle(on){get('preview').checked=on;get('view').hidden=!on;get('lines').closest('label').hidden=!on;}};
}
