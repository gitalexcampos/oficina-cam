// Only loaded with the optional indexed A modules. Gear and angles live in
// the machine snapshot. Stock size, manual sweep and clearance live in setup.
const words={
 ddcsTitle:['Conferir indexação','Check indexing','Comprobar indexación','Indexierung prüfen','Verifica indicizzazione','Vérifier l’indexation','Проверка индексации',"İndekslemeyi kontrol edin","Sprawdź indeksowanie",'檢查分度'],
 ddcsRange:['Faixa desde 0°','Range from 0°','Rango desde 0°','Bereich ab 0°','Intervallo da 0°','Plage depuis 0°','Диапазон от 0°',"0° konumundan itibaren aralık","Zakres od 0°",'從 0° 起的範圍'],
 ddcsSafe:['Z seguro','Safe Z','Z segura','Sicheres Z','Z sicura','Z de sécurité','Безопасная Z',"Güvenli Z","Bezpieczne Z",'安全高度'],
 ddcsWait:[
  'Espera após M5 e após o giro, sem sensor de parada.',
  'Waits after M5 and indexing. No stop sensor feedback.',
  'Esperas tras M5 y tras el giro, sin detección de parada.',
  'Wartezeiten nach M5 und Drehung ohne Stillstandsrückmeldung.',
  'Attese dopo M5 e dopo la rotazione, senza rilevamento di arresto.',
  'Attentes après M5 et après rotation, sans détection de l’arrêt.',
  'Выдержки после M5 и поворота без контроля полной остановки.',
 "M5 ve indeksleme sonrasında bekler. Duruş sensörü geri bildirimi yoktur.","Oczekiwanie po M5 i po obrocie, bez czujnika zatrzymania.",'M5 與分度後會等待。沒有停止感測器回饋。'],
 ddcsSettings:[
  'Confira no controlador se o eixo independente paralelo a X gira em graus, sem retorno cíclico, e se o giro isolado usa o F do programa em °/min. Confira o G0 interpolado, o Z de partida e retomada e a ausência de retorno automático após M30.',
  'Check that the independent axis parallel to X rotates in degrees without rollover and that a rotary-only move uses program F in °/min. Verify interpolated G0, start and resume Z, and no automatic return after M30.',
  'Compruebe que el eje independiente paralelo a X gire en grados sin reinicio cíclico y que el giro aislado use F del programa en °/min. Verifique G0 interpolado, Z al iniciar y reanudar y que no haya retorno automático tras M30.',
  'Prüfen Sie, ob die unabhängige Drehachse parallel zu X in Grad ohne zyklischen Umbruch läuft und bei reiner Drehung den Programmvorschub F in °/min nutzt. G0-Interpolation und Z bei Start und Wiederanlauf prüfen. Keine automatische Rückfahrt nach M30.',
  'Verifica che l’asse indipendente parallelo a X ruoti in gradi senza azzeramento ciclico e che la sola rotazione usi F del programma in °/min. Controlla G0 interpolato, Z all’avvio e alla ripresa e l’assenza di ritorno automatico dopo M30.',
  'Vérifiez que l’axe indépendant parallèle à X tourne en degrés sans remise à zéro cyclique et que la rotation seule utilise le F du programme en °/min. Contrôlez G0 interpolé, Z au démarrage et à la reprise et l’absence de retour automatique après M30.',
  'Убедитесь, что независимая ось параллельно X вращается в градусах без циклического сброса и при отдельном повороте использует F из программы в °/мин. Проверьте интерполяцию G0, Z при запуске и возобновлении и отсутствие автовозврата после M30.',
 "X eksenine paralel bağımsız eksenin derece cinsinden, açı sıfırlanmadan döndüğünü ve yalnızca dönme içeren bir harekette programdaki F değerinin °/dk olarak uygulandığını doğrulayın. İnterpolasyonlu G0 hareketini, başlangıç ve devam Z konumlarını ve M30 sonrasında otomatik dönüş olmadığını kontrol edin.","Sprawdź w sterowniku, czy niezależna oś równoległa do X obraca się w stopniach, bez cyklicznego zawijania, oraz czy sam obrót używa F programu w °/min. Sprawdź interpolowany G0, Z startu i wznowienia oraz brak automatycznego powrotu po M30.",'請確認與 X 平行的獨立軸以度為單位旋轉、角度不會自動歸零，且單獨旋轉時使用程式的 F（°/min）。請確認 G0 為插補移動、開始與續行時的 Z，以及 M30 後不會自動回原點。'],
 ddcsAck:[
  'Conferi os ajustes do DDCS, o zero, o sentido físico do giro, os limites e as esperas.',
  'I checked the DDCS settings, zero, physical rotation direction, travel limits and waits.',
  'He verificado los ajustes del DDCS, el cero, el sentido físico de giro, los límites y las esperas.',
  'Ich habe DDCS-Einstellungen, Nullpunkt, tatsächliche Drehrichtung, Verfahrgrenzen und Wartezeiten geprüft.',
  'Ho verificato le impostazioni DDCS, lo zero, il verso fisico di rotazione, i limiti e le attese.',
  'J’ai vérifié les réglages DDCS, le zéro, le sens réel de rotation, les limites et les temporisations.',
  'Я проверил настройки DDCS, ноль, физическое направление поворота, пределы перемещения и выдержки.',
 "DDCS ayarlarını, sıfırı, fiziksel dönüş yönünü, hareket sınırlarını ve bekleme sürelerini kontrol ettim.","Potwierdzam sprawdzenie ustawień DDCS, zera, fizycznego kierunku obrotu, limitów i czasów oczekiwania.",'我已檢查 DDCS 設定、原點、實際旋轉方向、行程極限與等待時間。'],
 ddcsPreview:['Ver código','Preview code','Ver código','Code anzeigen','Anteprima codice','Voir le code','Просмотреть код',"Kodu önizle","Pokaż kod",'預覽程式碼'],
 ddcsDownload:['Exportar','Export','Exportar','Exportieren','Esporta','Exporter','Экспортировать',"Dışa aktar","Eksportuj",'匯出'],
 exampleTitle:['Montagem de exemplo','Example setup','Montaje de ejemplo','Beispielaufspannung','Montaggio di esempio','Montage d’exemple','Пример установки',"Örnek kurulum","Przykładowe ustawienie",'夾持範例'],
 exampleNotice:[
  'As medidas são de exemplo. A montagem real não foi verificada.',
  'These dimensions are examples. The actual setup has not been verified.',
  'Las medidas son de ejemplo. No se ha verificado el montaje real.',
  'Die Maße sind Beispiele. Die tatsächliche Aufspannung wurde nicht geprüft.',
  'Le misure sono di esempio. Il montaggio reale non è stato verificato.',
  'Les dimensions sont données à titre d’exemple. Le montage réel n’a pas été vérifié.',
  'Размеры приведены для примера. Фактическая установка не проверена.'
 ,
 "Bu ölçüler örnektir. Gerçek kurulum doğrulanmadı.","Wymiary są przykładowe. Rzeczywiste ustawienie nie zostało zweryfikowane.",'這些尺寸只是範例，尚未確認實際的夾持狀況。'],
 exampleRisk:[
  'Há risco de colisão. Antes de usinar, confira as medidas da placa, das castanhas, do contraponto e do porta-ferramentas. Atualize o cadastro da máquina e recalcule os percursos.',
  'There is a collision risk. Before machining, check the chuck, jaws, tailstock and tool holder dimensions. Update the machine profile and recalculate the toolpaths.',
  'Hay riesgo de colisión. Antes de mecanizar, compruebe las medidas del plato, las mordazas, el contrapunto y el portaherramientas. Actualice el perfil de la máquina y recalcule las trayectorias.',
  'Kollisionsgefahr. Prüfen Sie vor der Bearbeitung die Maße von Spannfutter, Spannbacken, Reitstock und Werkzeughalter. Aktualisieren Sie das Maschinenprofil und berechnen Sie die Werkzeugwege neu.',
  'Rischio di collisione. Prima di lavorare il pezzo, verificare le misure di mandrino, griffe, contropunta e portautensile. Aggiornare il profilo della macchina e ricalcolare i percorsi.',
  'Risque de collision. Avant l’usinage, vérifiez les dimensions du mandrin, des mors, de la poupée mobile et du porte-outil. Mettez à jour le profil de la machine et recalculez les parcours.',
  'Возможна коллизия. До начала обработки проверьте размеры патрона, кулачков, задней бабки и держателя инструмента. Обновите профиль станка и пересчитайте траектории.'
 ,
 "Çarpışma riski var. İşlemeden önce ayna, ayna ayakları, gezer punta ve takım tutucu ölçülerini kontrol edin. Tezgâh profilini güncelleyin ve takım yollarını yeniden hesaplayın.","Istnieje ryzyko kolizji. Przed obróbką sprawdź wymiary uchwytu, szczęk, konika i oprawki. Zaktualizuj dane maszyny i przelicz ścieżki narzędzia ponownie.",'有碰撞風險。加工前請檢查夾頭、夾爪、尾座與刀把尺寸。請更新機台設定檔並重新計算刀具路徑。'],
 exampleAck:[
  'Entendo que as medidas são de exemplo e que preciso conferir a montagem real antes de usinar.',
  'I understand these dimensions are examples and I must check the actual setup before machining.',
  'Entiendo que las medidas son de ejemplo y que debo comprobar el montaje real antes de mecanizar.',
  'Ich verstehe, dass die Maße Beispiele sind und ich die tatsächliche Aufspannung vor der Bearbeitung prüfen muss.',
  'Ho capito che le misure sono di esempio e devo verificare il montaggio reale prima della lavorazione.',
  'Je comprends que ces dimensions sont des exemples et que je dois vérifier le montage réel avant l’usinage.',
  'Я понимаю, что размеры приведены для примера и перед обработкой нужно проверить фактическую установку.'
 ,
 "Bu ölçülerin örnek olduğunu ve işlemeden önce gerçek kurulumu kontrol etmem gerektiğini anlıyorum.","Rozumiem, że wymiary są przykładowe i że przed obróbką muszę sprawdzić rzeczywiste ustawienie.",'我了解這些尺寸只是範例，加工前必須確認實際的夾持狀況。'],
 outputTitle:['Verificação de fixação incompleta','Incomplete workholding check','Comprobación de sujeción incompleta','Unvollständige Spannmittelprüfung','Verifica dello staffaggio incompleta','Vérification du bridage incomplète','Неполная проверка крепления',"Bağlama düzeni kontrolü eksik","Niepełna weryfikacja mocowania",'夾持檢查不完整'],
 outputMissing:['Sem medidas para verificar','No dimensions to check','Faltan medidas para verificar','Fehlende Maße zur Prüfung','Misure mancanti per la verifica','Dimensions manquantes pour la vérification','Нет размеров для проверки',"Kontrol edilecek ölçü yok","Brak wymiarów do weryfikacji",'沒有可檢查的尺寸'],
 outputRisk:[
  'A ferramenta ou o porta-ferramentas pode atingir uma peça da fixação que não foi cadastrada. Confira a montagem real e os movimentos durante o corte e o giro.',
  'The cutter or holder could hit a fixture that was not added to the setup. Check the actual workholding and all cutting and rotary moves.',
  'La herramienta o el portaherramientas podría chocar con un elemento de sujeción sin registrar. Revise el montaje real y los movimientos de corte y giro.',
  'Werkzeug oder Halter können mit nicht erfassten Spannmitteln kollidieren. Prüfen Sie die tatsächliche Aufspannung sowie alle Schnitt- und Drehbewegungen.',
  'L’utensile o il portautensile potrebbe urtare uno staffaggio non registrato. Verificare il montaggio reale e i movimenti di taglio e rotazione.',
  'L’outil ou le porte-outil peut heurter un élément de bridage non renseigné. Vérifiez le montage réel ainsi que les mouvements de coupe et de rotation.',
  'Инструмент или патрон может столкнуться с неуказанным креплением. Проверьте реальную установку и все движения при резании и повороте.'
 ,
 "Kesici veya tutucu, kuruluma eklenmemiş bir bağlama elemanına çarpabilir. Gerçek bağlama düzenini, tüm kesme ve dönme hareketlerini kontrol edin.","Narzędzie lub oprawka może uderzyć w element mocowania, który nie został zapisany. Sprawdź rzeczywiste ustawienie oraz ruchy podczas skrawania i obrotu.",'銑刀或刀把可能撞到未加入加工設定的夾治具。請檢查實際的夾持狀況，以及所有切削與旋轉移動。'],
 outputAck:[
  'Entendo o risco e quero prosseguir desta vez sem a verificação completa.',
  'I understand the risk and want to proceed this time without a full check.',
  'Entiendo el riesgo y quiero continuar esta vez sin la comprobación completa.',
  'Ich verstehe das Risiko und möchte diesmal ohne vollständige Prüfung fortfahren.',
  'Comprendo il rischio e desidero procedere questa volta senza la verifica completa.',
  'Je comprends le risque et souhaite continuer cette fois sans vérification complète.',
  'Я понимаю риск и хочу продолжить в этот раз без полной проверки.'
 ,
 "Riski anlıyorum ve bu defa tam kontrol yapılmadan devam etmek istiyorum.","Rozumiem ryzyko i chcę tym razem kontynuować bez pełnej weryfikacji.",'我了解風險，這次要在未完整檢查的情況下繼續。'],
 outputReview:['Revisar máquina','Review machine','Revisar máquina','Maschine prüfen','Controlla macchina','Vérifier la machine','Проверить станок',"Tezgâhı gözden geçir","Sprawdź maszynę",'檢查機台'],
 outputCancel:['Cancelar','Cancel','Cancelar','Abbrechen','Annulla','Annuler','Отмена',"İptal","Anuluj",'取消'],
 outputPreview:['Ver código mesmo assim','Preview code anyway','Ver código de todos modos','Code trotzdem anzeigen','Mostra comunque il codice','Afficher le code quand même','Всё равно показать код',"Yine de kodu önizle","Pokaż kod mimo to",'仍要預覽程式碼'],
 outputDownload:['Exportar mesmo assim','Export anyway','Exportar de todos modos','Trotzdem exportieren','Esporta comunque','Exporter quand même','Всё равно экспортировать',"Yine de dışa aktar","Eksportuj mimo to",'仍要匯出'],
 outputChanged:['O projeto mudou. Confira a seleção e tente novamente.','The project changed. Check your selection and try again.','El proyecto cambió. Compruebe la selección y vuelva a intentarlo.','Das Projekt wurde geändert. Auswahl prüfen und erneut versuchen.','Il progetto è cambiato. Verifica la selezione e riprova.','Le projet a changé. Vérifiez la sélection et réessayez.','Проект изменился. Проверьте выбор и повторите попытку.',"Proje değişti. Seçiminizi kontrol edip yeniden deneyin.","Projekt się zmienił. Sprawdź wybór i spróbuj ponownie.",'專案已變更。請檢查您的選取並再試一次。'],
 safetyMargin:['Margem de segurança','Safety margin','Margen de seguridad','Sicherheitsabstand','Margine di sicurezza','Marge de sécurité','Запас безопасности',"Emniyet payı","Margines bezpieczeństwa",'安全距離'],
 jaw:['castanha','jaw','mordaza','Spannbacke','griffa','mors',"кулачок","ayna ayağı","szczęka",'夾爪'],
 drill:['broca','drill','broca','Bohrer','punta','foret',"сверло","matkap","wiertło",'鑽頭'],
 chuck:['placa','chuck','plato','Spannfutter','mandrino','mandrin',"зажимной патрон","ayna","uchwyt",'夾頭'],
 jaws:['castanhas','jaws','mordazas','Spannbacken','griffe','mors',"кулачки","ayna ayakları","szczęki",'夾爪'],
 tailstock:['contraponto','tailstock','contrapunto','Reitstock','contropunta','poupée mobile',"задняя бабка","gezer punta","konik",'尾座'],
 tip:['ponta do contraponto','tailstock centre','punta del contrapunto','Reitstockspitze','punta della contropunta','pointe de la poupée mobile',"центр задней бабки","punta ucu","kieł konika",'尾座頂心'],
 cutter:['fresa','cutter','fresa','Fräser','fresa','fraise',"фреза","kesici","frez",'銑刀'],
 holder:['porta-ferramenta','holder','portaherramientas','Werkzeughalter','portautensile','porte-outil',"инструментальный патрон","tutucu","oprawka",'刀把'],
 shank:['haste','shank','vástago','Schaft','gambo','queue',"хвостовик","sap","chwyt",'柄部'],
 reach:['projeção da ferramenta','tool stickout','salida de la herramienta','Ausspannlänge','sporgenza utensile','sortie outil',"вылет инструмента","takım çıkıntısı","wysięg narzędzia",'刀具伸出長度'],
 unknown:['Informe as dimensões em falta','Enter missing dimensions','Indique las medidas que faltan','Fehlende Maße eingeben','Inserire le misure mancanti','Renseignez les dimensions manquantes',"Укажите недостающие размеры","Eksik ölçüleri girin","Podaj brakujące wymiary",'請輸入缺少的尺寸'],
 invalid:['Não foi possível verificar o percurso completo. Exportação bloqueada.','The full path could not be verified. Export blocked.','No se pudo verificar todo el recorrido. Exportación bloqueada.','Bahnprüfung unvollständig. Export gesperrt.','Verifica percorso incompleta. Esportazione bloccata.','Vérification du parcours incomplète. Export bloqué.',"Не удалось проверить всю траекторию. Экспорт заблокирован.","Takım yolunun tamamı doğrulanamadı. Dışa aktarma engellendi.","Nie udało się zweryfikować całej ścieżki narzędzia. Eksport zablokowany.",'無法驗證完整路徑，已封鎖匯出。'],
 unsafe:['Retração insuficiente para girar.','Not enough clearance to index.','Altura insuficiente para girar.','Zu wenig Freiraum zum Drehen.','Altezza insufficiente per ruotare.','Dégagement insuffisant pour tourner.',"Недостаточный зазор для индексации.","İndeksleme için yeterli boşluk yok.","Wycofanie niewystarczające do obrotu.",'間隙不足，無法分度。'],
 collision:['Risco de colisão','Collision risk','Riesgo de colisión','Kollisionsgefahr','Rischio di collisione','Risque de collision',"Риск столкновения","Çarpışma riski","Ryzyko kolizji",'碰撞風險'],
 disabled:['Mantenha o eixo A habilitado nesta montagem.','Keep A enabled for this setup.','Mantenga A habilitado para este montaje.','A für diese Aufspannung aktiviert lassen.','Tenere attivo A per questo staffaggio.','Gardez A actif pour ce montage.',"Для этой установки ось A должна оставаться включённой.","Bu kurulumda A eksenini etkin tutun.","Pozostaw oś A włączoną w tym ustawieniu.",'此加工設定請保持啟用 A 軸。'],
 travel:['Fora do curso de A','Outside A travel','Fuera del recorrido de A','Außerhalb des A-Verfahrwegs','Oltre la corsa di A','Hors course de A',"Выход за пределы хода A","A ekseninin hareket sınırları dışında","Poza przejazdem A",'超出 A 軸行程'],
 grip:['As castanhas invadem o bloco ou se sobrepõem. Confira a abertura, a largura, a fase e o comprimento.','Jaws overlap the blank or each other. Check opening, width, phase and length.','Las mordazas invaden el bloque o se solapan. Revise apertura, ancho, fase y longitud.','Spannbacken überlappen das Rohteil oder einander. Öffnung, Breite, Phase und Länge prüfen.','Le griffe si sovrappongono al grezzo o tra loro. Verificare apertura, larghezza, fase e lunghezza.','Les mors se chevauchent ou pénètrent dans le brut. Vérifiez ouverture, largeur, phase et longueur.',"Кулачки пересекаются с заготовкой или друг с другом. Проверьте раскрытие, ширину, угловое положение и длину.","Ayna ayakları kütükle veya birbiriyle çakışıyor. Açıklığı, genişliği, açısal konumu ve uzunluğu kontrol edin.","Szczęki wchodzą w półfabrykat lub nachodzą na siebie. Sprawdź rozwarcie, szerokość, fazę kątową i długość.",'夾爪與素材重疊或彼此重疊。請檢查開口、寬度、相位與長度。'],
 gap:['Há castanhas sem contato com o bloco. Confira a fixação.','Some jaws do not touch the stock. Check clamping.','Hay mordazas sin contacto con el bloque. Revise la sujeción.','Nicht alle Backen berühren das Rohteil. Spannung prüfen.','Alcune griffe non toccano il grezzo. Verificare il serraggio.','Certains mors ne touchent pas le brut. Vérifiez le serrage.',"Не все кулачки касаются заготовки. Проверьте зажим.","Bazı ayna ayakları kütüğe temas etmiyor. Bağlamayı kontrol edin.","Niektóre szczęki nie stykają się z półfabrykatem. Sprawdź mocowanie.",'部分夾爪未接觸素材。請檢查夾持。'],
 manual:['Só o raio manual protege o giro. Cadastre os dispositivos em Máquina para verificar colisões no corte.','Only the manual radius protects indexing. Add workholding under Machine for cutting checks.','Solo el radio manual protege el giro. Añada dispositivos en Máquina para verificar colisiones de corte.','Nur der manuelle Radius schützt beim Drehen. Für Schnittprüfungen Spannmittel unter Maschine erfassen.','Solo il raggio manuale protegge la rotazione. Aggiungere gli elementi in Macchina per controllare i tagli.','Seul le rayon manuel protège la rotation. Ajoutez les bridages dans Machine pour vérifier les coupes.',"При индексации учитывается только заданный вручную радиус. Для проверки при резании добавьте крепления на вкладке «Станок».","İndekslemede yalnızca elle girilen yarıçap dikkate alınır. Kesim sırasında çarpışma kontrolü için Tezgâh sekmesinde bağlama elemanlarını ekleyin.","Obrót chroni tylko promień ręczny. Zapisz przyrządy w sekcji Maszyna, aby sprawdzać kolizje podczas skrawania.",'只有手動輸入的半徑保護分度動作。請在「機台」中新增夾治具，以進行切削檢查。'],
 envelope:['Raio de giro','Sweep radius','Radio de giro','Schwenkradius','Raggio di rotazione','Rayon de rotation',"Радиус вращения","Dönüş yarıçapı","Promień obrotu",'迴轉半徑'],
 hardware:['Verificação limitada aos dispositivos cadastrados. Confira o curso Z e a fixação real.','Only registered hardware is checked. Check Z travel and actual clamping.','Solo se verifican los elementos registrados. Compruebe recorrido Z y sujeción real.','Nur erfasste Spannmittel werden geprüft. Z-Verfahrweg und reale Spannung prüfen.','Controllo limitato ai dispositivi registrati. Verificare la corsa Z e il serraggio reale.','Seuls les éléments enregistrés sont vérifiés. Vérifiez la course Z et le serrage réel.',"Проверяются только указанные устройства. Проверьте ход Z и фактическое крепление.","Yalnızca tanımlanmış donanım kontrol edilir. Z ekseni hareket sınırlarını ve gerçek bağlama düzenini kontrol edin.","Weryfikacja ograniczona do zapisanych przyrządów. Sprawdź przejazd Z i rzeczywiste mocowanie.",'只檢查已建檔的夾治具。請檢查 Z 行程與實際夾持狀況。'],
 limited:['Avanço limitado pela máquina','Feed capped by machine','Avance limitado por la máquina','Vorschub durch Maschine begrenzt','Avanzamento limitato dalla macchina','Avance limitée par la machine',"Подача ограничена станком","İlerleme tezgâh sınırına düşürüldü","Posuw ograniczony przez maszynę",'進給受機台限制'],
 verified:['Sem interferência detectada','No interference detected','Sin interferencias detectadas','Keine Kollision erkannt','Nessuna interferenza rilevata','Aucune interférence détectée',"Пересечений не обнаружено","Çakışma saptanmadı","Nie wykryto kolizji",'未偵測到干涉'],
 timing:['Giro desde A0° com aceleração estimada.','Indexing from A0° with estimated acceleration.','Giro desde A0° con aceleración estimada.','Drehung ab A0° mit geschätzter Beschleunigung.','Rotazione da A0° con accelerazione stimata.','Rotation depuis A0° avec accélération estimée.',"Индексация от A0° с расчётным ускорением.","Tahmini ivmeyle A0° konumundan indeksleme.","Obrót od A0° z szacowanym przyspieszeniem.",'從 A0° 分度，使用估計的加速度。']
};
export function rotaryGuardText(key,lang){
 const list=words[key];
 return list?.[['pt','en','es','de','it','fr','ru','tr','pl','zh-TW'].indexOf(lang)]??list?.[1]??'';
}
// The machine profile has already validated every supplied solid. A tailstock
// is optional, but registering it alone can't verify the clamping end.
export function rotaryOutputReview(machine,t){
 const axis=machine?.rotaryA;
 const missing=['chuck','jaws'].filter(part=>!axis?.[part]);
 const holderMissing=![machine?.holderDiameter,machine?.holderLength].every(n=>Number.isFinite(n)&&n>0);
 if(holderMissing)missing.push('holder');
 return {
  blocked:holderMissing&&!!(axis?.chuck||axis?.jaws||axis?.tailstock),
  warning:[axis?.exampleHardware===true&&t('exampleNotice'),
   missing.length?t('outputMissing')+' · '+missing.map(t).join(', '):''].filter(Boolean).join(' · ')
 };
}

// Show the emitted address and the physical mounting independently.
// Legacy DDCS profiles can address an X-mounted rotary as B.
function describeDDCS(index,t,node,mountedY){
 const {postProcessor,letter,angles,reverse,rate,safeZ,stopMs,settleMs}=index;
 const expert=postProcessor==='ddcsexpert';
 node('ddcs-title').textContent=(expert?'DDCS Expert':'DDCS 4.1')+' · 3+1 · '+t('ddcsTitle');
 node('ddcs-data').textContent=[
  letter+(mountedY?' ∥ Y':' ∥ X'),t('ddcsRange')+'  '+Math.min(0,...angles)+'° … '+Math.max(0,...angles)+'°',
  '+'+letter+(mountedY?' (−X → ':' (+Y → ')+(reverse?'−':'+')+'Z)','F'+rate+' °/min',t('ddcsSafe')+' '+safeZ+' mm'
 ].join(' · ');
 node('ddcs-wait').textContent='M5 '+stopMs+' ms · '+letter+' '+settleMs+' ms — '+t('ddcsWait');
 node('ddcs-settings').textContent=t('ddcsSettings');
 node('ddcs-params').textContent=expert?
  '#443='+letter+' · #449=Rotation · #9 · #488–492 · #79–80 · #60=G Code · Ignore F=No · #72=Interpolation · #222 · #90 / #69 · #230=No Action':
  '#033–035 · #036=0 · #039='+(letter==='B'?1:0)+' · #188–189 · #101=0 · #117 · #120=1 · #900–902';
 node('ddcs-ack-text').textContent=t('ddcsAck');
}

// Created anew on each request, never retained as project/session consent.
export async function confirmRotaryOutput(machine,preview,t,doc=document,ddcs=null){
 const {blocked,warning}=rotaryOutputReview(machine,t);
 if(blocked)throw Error(t('unknown')+' · '+t('holder'));
 if(!warning&&!ddcs)return 'proceed';
 if(doc.getElementById('rotary-output-confirm'))return 'cancel';
 const dialog=doc.createElement('dialog');
 dialog.id='rotary-output-confirm';
 dialog.dataset.i18nSkip='';
 if(ddcs)dialog.dataset.ddcs='';
 dialog.setAttribute('aria-labelledby',ddcs?'rotary-output-ddcs-title':'rotary-output-title');
 dialog.setAttribute('aria-describedby',[ddcs&&'rotary-output-ddcs-data rotary-output-ddcs-settings',
  warning&&'rotary-output-missing rotary-output-risk'].filter(Boolean).join(' '));
 dialog.innerHTML=(ddcs?'<h2 id="rotary-output-ddcs-title"></h2><p id="rotary-output-ddcs-data"></p>'+
  '<p id="rotary-output-ddcs-wait"></p><p id="rotary-output-ddcs-settings"></p><p id="rotary-output-ddcs-params"></p>'+
  '<label><input type="checkbox" id="rotary-output-ddcs-ack" autocomplete="off"><span id="rotary-output-ddcs-ack-text"></span></label>':'')+
  (warning?'<h2 id="rotary-output-title"></h2><p id="rotary-output-missing"></p><p id="rotary-output-risk"></p>'+
  '<label><input type="checkbox" id="rotary-output-ack" autocomplete="off"><span id="rotary-output-ack-text"></span></label>':'')+
  '<div><button type="button" id="rotary-output-cancel" autofocus></button>'+
  '<button type="button" id="rotary-output-review"></button><button type="button" id="rotary-output-proceed" disabled></button></div>';
 const node=id=>dialog.querySelector('#rotary-output-'+id);
 if(ddcs)describeDDCS(ddcs,t,node,machine?.rotaryA?.orientation==='B');
 if(warning){
  const example=machine?.rotaryA?.exampleHardware===true;
  node('title').textContent=t(example?'exampleTitle':'outputTitle');
  node('missing').textContent=warning;
  node('risk').textContent=t(example?'exampleRisk':'outputRisk');
  node('ack-text').textContent=t(example?'exampleAck':'outputAck');
 }
 const checks=[node('ack'),node('ddcs-ack')].filter(Boolean),proceed=node('proceed');
 const confirmed=()=>checks.every(box=>box.checked);
 for(const box of checks){
  box.checked=false;
  box.onchange=()=>{proceed.disabled=!confirmed();};
 }
 proceed.textContent=t(warning?(preview?'outputPreview':'outputDownload'):(preview?'ddcsPreview':'ddcsDownload'));
 let decision='cancel';
 for(const id of ['cancel','review','proceed']){
  if(id!=='proceed')node(id).textContent=t(id==='cancel'?'outputCancel':'outputReview');
  node(id).onclick=()=>{
   if(id==='proceed'&&(!confirmed()||proceed.disabled))return;
   decision=id;dialog.close();
  };
 }
 // Escape closes this dialog only, keeping the output panel and draft intact.
 dialog.onkeydown=event=>event.stopPropagation();
 doc.body.append(dialog);
 try{
  await new Promise(resolve=>{dialog.onclose=resolve;dialog.showModal();});
  return decision;
 }finally{dialog.remove();}
}
export function rotaryHitText(t,hit,angleAxis='A'){
 const where=Number.isFinite(hit.angle)?' · '+angleAxis+hit.angle+'°':'';
 const part=hit.jaw?t('jaw')+' '+hit.jaw:t(hit.part),tool=t(hit.tool==='cutter'&&hit.drill?'drill':hit.tool);
 const text=hit.kind==='collision'&&part&&tool?t('collision')+' · '+tool+' × '+part:
  hit.kind==='unknown'&&tool?t('unknown')+' · '+tool:hit.kind==='unsafe'?t('unsafe'):t('invalid');
 return text+where+(hit.safetyMargin>0?' · '+t('safetyMargin')+' '+hit.safetyMargin+' mm':'');
}
export function checkAxisTravel(a,angle,t){
 if(a&&(angle<a.minAngle||angle>a.maxAngle))throw Error(t('travel')+' · '+(a.orientation??'A')+angle+'° ('+a.minAngle+'° … '+a.maxAngle+'°)');
}
// Opening is measured across flats. At A0° test separating axes of both
// rectangles. The stock and jaws stay rigidly connected at all subsequent A.
export function rotaryGrip(config,a,t){
 const j=a?.jaws;
 if(!j)return;
 const r=j.gripDiameter/2,w=j.width/2;
 if(j.depth>config.length||w>r*Math.tan(Math.PI/j.count)+1e-7)throw Error(t('grip'));
 let gap=false;
 for(let i=0;i<j.count;i++){
  const angle=(j.phase+i*360/j.count)*Math.PI/180;
  const c=Math.abs(Math.cos(angle)),s=Math.abs(Math.sin(angle)),y=config.width/2,z=config.height/2;
  const separation=config.shape==='cylinder'?r-y:Math.max(r-y*c-z*s,r*c-w*s-y,r*s-w*c-z);
  if(separation< -1e-7)throw Error(t('grip'));
  gap||=separation>1e-6;
 }
 return gap?t('gap'):'';
}

// Keep this warning with the NC even after it leaves the screen on which
// the operator acknowledged the limits. Resolve its language on export.
const ncWarnings={
 example:['ATENCAO - DIMENSOES DE EXEMPLO - {0}','WARNING - EXAMPLE DIMENSIONS - {0}','AVISO - DIMENSIONES DE EJEMPLO - {0}','WARNUNG - BEISPIELMASSE - {0}','ATTENZIONE - DIMENSIONI DI ESEMPIO - {0}','ATTENTION - DIMENSIONS INDICATIVES - {0}'],
 missing:['ATENCAO - {0}','WARNING - {0}','AVISO - {0}','WARNUNG - {0}','ATTENZIONE - {0}','ATTENTION - {0}'],
 chuck:['PLACA E CASTANHAS NAO VERIFICADAS','CHUCK AND JAWS NOT CHECKED','PLATO Y MORDAZAS SIN VERIFICAR','SPANNFUTTER UND BACKEN NICHT GEPRUEFT','MANDRINO E GRIFFE NON VERIFICATI','MANDRIN ET MORS NON VERIFIES'],
 jaws:['CASTANHAS DA PLACA NAO VERIFICADAS','CHUCK JAWS NOT CHECKED','MORDAZAS DEL PLATO SIN VERIFICAR','SPANNBACKEN NICHT GEPRUEFT','GRIFFE DEL MANDRINO NON VERIFICATE','MORS DU MANDRIN NON VERIFIES'],
 actual:['MONTAGEM REAL NAO VERIFICADA','ACTUAL SETUP NOT VERIFIED','MONTAJE REAL SIN VERIFICAR','REALE AUFSPANNUNG NICHT GEPRUEFT','MONTAGGIO REALE NON VERIFICATO','MONTAGE REEL NON VERIFIE']
};
export function guardRotarySetup(config,machine,kit,t){
 const a=machine?.rotaryA?.exampleHardware?kit.rotaryStockAxis(machine.rotaryA,config):machine?.rotaryA,fixtureRadius=Math.max(config.fixtureRadius,kit.rotaryFixtureRadius(a));
 const clearance=a?.safetyMargin===undefined?config.clearance:kit.rotaryWorkholdingClearance(a,config.clearance);
 const effective={...config,fixtureRadius,clearance};
 const sweepRadius=kit.sweptRadius(effective);
 const degreesPerMinute=Math.min(config.degreesPerMinute,a?.maxFeed??Infinity);
 const hardware=!!(a?.chuck||a?.tailstock);
 const missing=!a?.chuck?'chuck':!a.jaws?'jaws':'';
 const example=a?.exampleHardware===true;
 function warningFor({ncTranslator,language}={}){
  if(!example&&!missing)return '';
  const tr=ncTranslator?.(language||'en',ncWarnings)??((key,detail)=>ncWarnings[key][1].replace('{0}',detail));
  return '('+tr(example?'example':'missing',tr(missing||'actual'))+')';
 }
 const outputWarning=warningFor();
 const gap=rotaryGrip(config,a,t);
 const parts=['chuck','jaws','tip','tailstock'].filter(k=>a?.[k]||k==='tip'&&a?.tailstock).map(k=>
  k==='jaws'&&example?t(k)+' Ø'+Number(a.jaws.gripDiameter.toFixed(3))+' mm':t(k));
 const note=[a&&machine.name,parts.join(' · '),t('envelope')+' '+(Math.ceil(sweepRadius*1000)/1000)+' mm',
  a&&(a.orientation??'A')+' '+a.minAngle+'° … '+a.maxAngle+'°',degreesPerMinute<config.degreesPerMinute&&t('limited')+' · '+degreesPerMinute+' °/min',
  hardware&&a.safetyMargin>0&&t('safetyMargin')+' '+a.safetyMargin+' mm',
  gap,t(example?'exampleNotice':hardware?'hardware':'manual')].filter(Boolean).join(' · ');
 return {hardware,effective,note,outputWarning,warningFor,sweepRadius,degreesPerMinute,acceleration:a?.acceleration,axis:a,
  depthTool(p,floor){
   const dims=[machine?.holderDiameter,machine?.holderLength,p.shankDiameter,p.flute,p.reach];
   return !!(a?.chuck&&a.jaws&&!example&&dims.every(n=>Number.isFinite(n)&&n>0&&n<=10000)&&
    p.flute>=p.top-floor-1e-8&&p.reach>=p.flute);
  },
  verifyDepth(sequence,engine){
   return kit.indexedBridge?.(sequence,config,engine)===true;
  },
  angle(value){checkAxisTravel(a,value,t);},
  verify(sequence,engine){
   if(!hardware)return;
   const hit=kit.checkRotaryCollisions(sequence,config,machine,engine);
   if(hit){
    hit.drill=sequence.groups.flatMap(g=>g.program.operations?.map(e=>e.result)??[g.program])[hit.index-1]?.p.tool==='drill';
    throw Object.assign(Error(rotaryHitText(t,hit,a?.orientation)),{rotaryHit:hit});
   }
  }
 };
}
