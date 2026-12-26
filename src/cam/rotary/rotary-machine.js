// This module is part of the optional rotary bundle. A machine registration
// only describes hardware. Indexed machining is enabled in the stock setup.
const words={
 orientation:['Orientação física','Physical orientation','Orientación física','Physische Ausrichtung','Orientamento fisico','Orientation physique','Ориентация оси','Fiziksel yönelim','Orientacja fizyczna'],
 alignment:['Paralelo a','Parallel to','Paralelo a','Parallel zu','Parallelo a','Parallèle à','Параллельно','Paralel','Równolegle do'],
 automatic:['Automático','Automatic','Automático','Automatisch','Automatico','Automatique','Автоматически','Otomatik','Automatycznie'],
 addressHint:[
  'Montagem paralela a {long}. A letra altera apenas o G-code. Confira o sentido de giro na configuração da operação.',
  'Rotary axis parallel to {long}. The letter only changes the G-code. Check the rotation direction when setting up the operation.',
  'Montaje paralelo a {long}. La letra solo cambia el código G. Compruebe el sentido de giro al configurar la operación.',
  'Drehachse parallel zu {long}. Der Buchstabe ändert nur den G-Code. Beim Einrichten der Operation die Drehrichtung prüfen.',
  'Asse rotativo parallelo a {long}. La lettera cambia solo il G-code. Controllare il senso di rotazione durante la configurazione dell’operazione.',
  'Axe rotatif parallèle à {long}. La lettre ne modifie que le G-code. Vérifiez le sens de rotation lors du réglage de l’opération.',
  'Ось вращения параллельна {long}. Буква меняет только G-код. При настройке операции проверьте направление вращения.',
  'Döner eksen {long} eksenine paraleldir. Harf yalnızca G kodunu değiştirir. İşlemi ayarlarken dönüş yönünü kontrol edin.','Ustawienie równoległe do {long}. Litera zmienia tylko G-code. Sprawdź kierunek obrotu w konfiguracji operacji.'],
 ddcsLetter:['Letra no programa CNC','NC axis letter','Letra en el programa CNC','Achsbuchstabe im NC-Programm','Lettera asse nel programma CNC','Lettre de l’axe dans le programme CN','Буква оси в УП',"NC eksen harfi","Litera w programie CNC"],
 stopMs:['Espera após M5 antes do giro','Wait after M5 before turning','Espera tras M5 antes del giro','Wartezeit nach M5 vor der Drehung','Attesa dopo M5 prima della rotazione','Attente après M5 avant rotation','Пауза после M5 до поворота',"Döndürmeden önce M5 sonrası bekleme","Oczekiwanie po M5 przed obrotem"],
 settleMs:['Espera após o giro','Wait after indexing','Espera tras el giro','Wartezeit nach der Drehung','Attesa dopo la rotazione','Attente après rotation','Пауза после поворота',"İndeksleme sonrası bekleme","Oczekiwanie po obrocie"],
 ddcsHint:[
  'Em Automático, esta letra vale só para o DDCS no eixo paralelo a {long}. As esperas não detectam a parada do spindle nem do eixo.',
  'In Automatic mode this letter applies only to DDCS on the axis parallel to {long}. Timed waits cannot detect whether the spindle or axis has stopped.',
  'En modo automático esta letra solo se usa en DDCS para el eje paralelo a {long}. Las esperas no detectan la parada del husillo ni del eje.',
  'Bei automatischer Auswahl gilt dieser Buchstabe nur für DDCS an der Drehachse parallel zu {long}. Wartezeiten erkennen keinen Stillstand von Spindel oder Achse.',
  'In automatico questa lettera si applica solo a DDCS per l’asse parallelo a {long}. Le pause non rilevano l’arresto del mandrino o dell’asse.',
  'En mode automatique, cette lettre ne s’applique qu’au DDCS pour l’axe parallèle à {long}. Les temporisations ne détectent pas l’arrêt de la broche ni de l’axe.',
  'В автоматическом режиме эта буква применяется только для DDCS к оси, параллельной {long}. Паузы по таймеру не определяют остановку шпинделя или оси.',
  'Otomatik modda bu harf yalnızca DDCS üzerinde {long} eksenine paralel döner eksen için geçerlidir. Zamanlı beklemeler iş milinin veya eksenin durduğunu algılamaz.','W trybie Automatycznie ta litera dotyczy tylko DDCS na osi równoległej do {long}. Oczekiwania nie wykrywają zatrzymania wrzeciona ani osi.'],
 demo:["Medidas de exemplo. A abertura das castanhas acompanha o bruto. Confira placa, castanhas, contraponto, porta-ferramenta e limites de {axis} na sua máquina.","Example dimensions. The jaws open to fit the stock. Check your chuck, jaws, tailstock, tool holder and {axis} travel.","Medidas de ejemplo. La apertura de las garras sigue el bruto. Comprueba plato, garras, contrapunto, portaherramientas y límites de {axis}.","Beispielmaße. Die Backenöffnung folgt dem Rohteil. Futter, Backen, Reitstock, Werkzeughalter und {axis}-Verfahrweg prüfen.","Misure di esempio. Le griffe si aprono in base al grezzo. Verifica mandrino, griffe, contropunta, portautensile e corsa {axis}.","Dimensions d’exemple. Les mors s’ouvrent selon le brut. Vérifiez le mandrin, les mors, la contre-pointe, le porte-outil et la course {axis}.","Пример размеров. Раскрытие кулачков зависит от заготовки. Проверьте патрон, кулачки, заднюю бабку, держатель и пределы {axis}.","Örnek ölçüler. Ayna ayaklarının açıklığı ham parçaya göre ayarlanır. Aynayı, ayna ayaklarını, gezer puntayı, takım tutucuyu ve {axis} ekseni hareket sınırlarını kontrol edin.","Wymiary przykładowe. Rozwarcie szczęk dopasowuje się do półfabrykatu. Sprawdź uchwyt, szczęki, konik, oprawkę i limity {axis} w swojej maszynie."],
 measured:["Conferi as medidas reais e vou definir a abertura de aperto","I checked the actual dimensions and will set the jaw opening","He comprobado las medidas reales y definiré la apertura de las garras","Ich habe die Maße geprüft und lege die Backenöffnung fest","Ho verificato le misure reali e imposterò l’apertura delle griffe","J’ai vérifié les dimensions réelles et je vais régler l’ouverture des mors","Я проверил размеры и задам раскрытие кулачков","Gerçek ölçüleri kontrol ettim ve ayna ayaklarının açıklığını ayarlayacağım","Potwierdzam sprawdzenie rzeczywistych wymiarów i ustawię rozwarcie zacisku"],
 safetyMargin:['Margem de segurança','Safety margin','Margen de seguridad','Sicherheitsabstand','Margine di sicurezza','Marge de sécurité','Запас безопасности',"Emniyet payı","Margines bezpieczeństwa"],
 autoAvoid:['Limitar usinagem perto da fixação','Limit machining near workholding','Limitar el mecanizado cerca de la sujeción','Bearbeitung nahe den Spannmitteln begrenzen','Limita la lavorazione vicino allo staffaggio','Limiter l’usinage près du bridage','Ограничить обработку у креплений',"Bağlama elemanları yakınında işlemeyi sınırla","Ogranicz obróbkę w pobliżu mocowania"],
 marginHint:[
  'Distância mínima entre a fixação cadastrada e a ferramenta, a haste ou o porta-ferramenta. No giro, prevalece a maior folga.',
  'Minimum gap between registered workholding and the cutter, shank or holder. Indexing uses the larger clearance.',
  'Distancia mínima entre la sujeción registrada y la herramienta, el vástago o el portaherramientas. Al girar se usa la mayor holgura.',
  'Mindestabstand der erfassten Spannmittel zu Schneide, Schaft und Halter. Beim Drehen gilt der größere Abstand.',
  'Distanza minima tra lo staffaggio registrato e tagliente, gambo o portautensile. In rotazione vale la distanza maggiore.',
  'Distance minimale entre le bridage enregistré et la fraise, la queue ou le porte-outil. La rotation utilise le plus grand dégagement.',
  'Минимальный зазор от заданных креплений до фрезы, хвостовика или патрона. При повороте действует больший зазор.',
 "Tanımlı bağlama elemanlarıyla kesici, sap veya tutucu arasındaki minimum boşluk. İndekslemede daha büyük emniyet mesafesi kullanılır.","Minimalna odległość między zapisanym mocowaniem a narzędziem, chwytem lub oprawką. Przy obrocie obowiązuje większy prześwit."],
 avoidHint:[
  'Limita a área de corte perto dos dispositivos cadastrados. Pode sobrar material. Se desmarcada, mantém o percurso completo e bloqueia colisões.',
  'Restricts the cutting area near registered workholding and may leave stock. When off, keeps the full path and blocks collisions.',
  'Limita el corte cerca de la sujeción registrada y puede dejar material. Al desactivarla se conserva la trayectoria completa y se bloquean las colisiones.',
  'Begrenzt den Schnitt an erfassten Spannmitteln. Es kann Material stehen bleiben. Ausgeschaltet bleibt die volle Bahn erhalten und Kollisionen werden gesperrt.',
  'Limita il taglio vicino allo staffaggio registrato e può lasciare materiale. Se disattivata, mantiene il percorso completo e blocca le collisioni.',
  'Limite la coupe près du bridage enregistré. De la matière peut subsister. Désactivée, cette option conserve le parcours entier et bloque les collisions.',
  'Ограничивает резание у заданных креплений. Может остаться материал. Если отключить, траектория сохраняется целиком, а столкновения блокируются.',
 "Tanımlı bağlama elemanlarının yakınında kesim alanını sınırlar. Malzeme kalabilir. Kapalıyken takım yolunun tamamını korur ve çarpışmaları engeller.","Ogranicza obszar skrawania w pobliżu zapisanych przyrządów. Może pozostać materiał. Gdy odznaczone, zachowuje pełną ścieżkę narzędzia i blokuje kolizje."],
 continuous:['{axis} contínuo · múltiplas voltas','Continuous {axis} · multiple turns','{axis} continuo · varias vueltas','{axis} endlos · mehrere Umdrehungen','{axis} continuo · più giri','{axis} continu · plusieurs tours',"Непрерывная ось {axis} · несколько оборотов","Sürekli {axis} · birden fazla tur","{axis} ciągła · wiele obrotów"],
 rotations:['Ative apenas se o eixo aceitar ângulos absolutos acumulados, sem batentes nem retorno automático. No acabamento rotativo, essa opção libera o giro além dos limites de indexação.','Only enable for unrestricted absolute angles, with no end stops or rollover. Rotary finishing can then exceed the indexing limits.','Solo para ángulos absolutos acumulados sin topes ni reinicio automático. El acabado rotativo podrá superar los límites de indexación.','Nur für unbegrenzte Absolutwinkel ohne Anschläge oder automatischen Rücklauf. Rotationsschlichten kann die Indexiergrenzen überschreiten.','Solo per angoli assoluti cumulativi senza finecorsa né ritorno automatico. La finitura rotativa potrà superare i limiti di indicizzazione.','Uniquement pour les angles absolus cumulés sans butée ni retour automatique. La finition rotative pourra dépasser les limites d’indexation.',"Включайте только для неограниченных абсолютных углов, без концевых упоров и сброса угла после оборота. Тогда при ротационной чистовой обработке можно выходить за пределы индексации.","Yalnızca mutlak açı değerleri sınırsızsa ve eksende mekanik son durdurucu veya açı sıfırlama yoksa etkinleştirin. Döner finiş bu durumda indeksleme sınırlarını aşabilir.","Włącz tylko wtedy, gdy oś przyjmuje skumulowane kąty bezwzględne, bez ograniczników i automatycznego powrotu. W obrotowej obróbce wykańczającej ta opcja pozwala na obrót poza limity indeksowania."],
 limits:['Limites de {axis}','{axis}-axis limits','Límites de {axis}','Grenzen der {axis}-Achse','Limiti di {axis}','Limites de {axis}',"Ограничения оси {axis}","{axis} ekseni sınırları","Limity {axis}"],
 maxFeed:['Avanço máx.','Max. feed','Avance máx.','Max. Vorschub','Avanzamento max.','Avance max.',"Макс. подача","Maks. ilerleme","Posuw maks."],
 acceleration:['Aceleração','Acceleration','Aceleración','Beschleunigung','Accelerazione','Accélération',"Ускорение","İvme","Przyspieszenie"],
 minAngle:['{axis} mínimo','{axis} minimum','{axis} mínimo','{axis} Minimum','{axis} minimo','{axis} minimum',"Минимум {axis}","Minimum {axis}","{axis} minimum"],
 maxAngle:['{axis} máximo','{axis} maximum','{axis} máximo','{axis} Maximum','{axis} massimo','{axis} maximum',"Максимум {axis}","Maksimum {axis}","{axis} maksimum"],
 zero:['O curso deve incluir {axis}0° e permitir algum movimento.','Travel must include {axis}0° and allow some motion.','El recorrido debe incluir {axis}0° y permitir movimiento.','Der Verfahrbereich muss {axis}0° einschließen und eine Bewegung erlauben.','La corsa deve includere {axis}0° e consentire il movimento.','La course doit inclure {axis}0° et permettre un mouvement.',"Диапазон хода должен включать {axis}0° и допускать перемещение.","Hareket aralığı {axis}0° konumunu içermeli ve hareket etmeye izin vermelidir.","Przejazd musi obejmować {axis}0° i pozwalać na ruch."],
 side:['Lado da placa','Chuck side','Lado del plato','Futterseite','Lato mandrino','Côté du mandrin',"Сторона патрона","Ayna tarafı","Strona uchwytu"],
 chuck:['Placa','Chuck','Plato','Spannfutter','Mandrino','Mandrin',"Зажимной патрон","Ayna","Uchwyt"],
 diameter:['Diâmetro','Diameter','Diámetro','Durchmesser','Diametro','Diamètre',"Диаметр","Çap","Średnica"],
 length:['Comprimento {long}','{long} length','Longitud {long}','Länge {long}','Lunghezza {long}','Longueur {long}',"Длина по {long}","{long} uzunluğu","Długość {long}"],
 jaws:['Castanhas','Jaws','Garras','Spannbacken','Griffe','Mors',"Кулачки","Ayna ayakları","Szczęki"],
 gripDiameter:['Ø de aperto','Grip Ø','Ø de sujeción','Spann-Ø','Ø di presa','Ø de serrage',"Ø зажима","Kavrama çapı Ø","Ø zacisku"],
 count:['Quantidade','Count','Cantidad','Anzahl','Numero','Nombre',"Количество","Adet","Liczba"],
 depth:['Avanço em {long}','Axial overlap','Solape axial','Axialer Überstand','Presa assiale','Prise axiale',"Длина зажима по оси","Eksenel kavrama boyu","Wsunięcie wzdłuż {long}"],
 width:['Largura tangencial','Tangential width','Ancho tangencial','Tangentialbreite','Larghezza tangenziale','Largeur tangentielle',"Ширина по касательной","Teğetsel genişlik","Szerokość styczna"],
 height:['Altura radial','Radial height','Altura radial','Radiale Höhe','Altezza radiale','Hauteur radiale',"Радиальная высота","Radyal yükseklik","Wysokość promieniowa"],
 phase:['1ª castanha','First jaw','Primera garra','Erste Backe','Prima griffa','Premier mors',"Первый кулачок","İlk ayna ayağı","1. szczęka"],
 tailstock:['Contraponto','Tailstock','Contrapunto','Reitstock','Contropunta','Contre-pointe',"Задняя бабка","Gezer punta","Konik"],
 tipDiameter:['Ø base do cone','Cone base Ø','Ø base del cono','Kegelbasis-Ø','Ø base del cono','Ø base du cône',"Ø основания конуса","Koni taban çapı Ø","Ø podstawy stożka"],
 tipLength:['Compr. do cone','Cone length','Longitud del cono','Kegellänge','Lunghezza cono','Longueur du cône',"Длина конуса","Koni uzunluğu","Dł. stożka"],
 placement:[
  'A face da placa toca a extremidade do bloco no lado escolhido. O contraponto apoia a extremidade oposta.',
  'The chuck face touches the selected end of the stock. The tailstock centre touches the opposite end.',
  'La cara del plato toca el extremo elegido del bloque. El contrapunto apoya el extremo opuesto.',
  'Das Futter liegt am gewählten Ende des Rohteils an. Die Reitstockspitze stützt das andere Ende.',
  'La faccia del mandrino tocca il lato scelto del grezzo. La contropunta appoggia sul lato opposto.',
  'La face du mandrin touche le côté choisi du brut. La contre-pointe appuie sur le côté opposé.',"Торец патрона касается выбранного торца заготовки. Центр задней бабки касается противоположного торца.",
 "Aynanın alın yüzeyi ham parçanın seçili ucuna temas eder. Punta ucu karşı uca temas eder.","Czoło uchwytu dotyka końca półfabrykatu po wybranej stronie. Konik podpiera przeciwległy koniec."],
 grip:[
  'Meça o avanço da face da placa para dentro do bloco. Em {axis}0°, meça o ângulo da primeira castanha de {cross} para +Z.',
  'Measure overlap from the chuck face into the stock. At {axis}0°, measure the first jaw angle from {cross} towards +Z.',
  'Mida el solape desde la cara del plato hacia el bloque. En {axis}0°, mida el ángulo de la primera garra desde {cross} hacia +Z.',
  'Überstand ab der Futterfläche ins Rohteil messen. Bei {axis}0° den Winkel der ersten Backe von {cross} nach +Z messen.',
  'Misurare la presa dalla faccia del mandrino verso il grezzo. Ad {axis}0°, misurare l’angolo della prima griffa da {cross} verso +Z.',
  'Mesurez la prise depuis la face du mandrin vers le brut. À {axis}0°, mesurez l’angle du premier mors de {cross} vers +Z.',"Измерьте длину зажима от торца патрона вдоль заготовки. При {axis}0° отсчитайте угол первого кулачка от {cross} к +Z.",
 "Kavrama boyunu aynanın alın yüzeyinden ham parçanın içine doğru ölçün. {axis}0° konumunda ilk ayna ayağının açısını {cross} yönünden +Z yönüne doğru ölçün.","Zmierz wsunięcie od czoła uchwytu w głąb półfabrykatu. Przy {axis}0° zmierz kąt pierwszej szczęki od {cross} w kierunku +Z."],
 cone:[
  'Informe as medidas do corpo cilíndrico e do cone separadamente.',
  'Enter separate dimensions for the cylindrical body and cone.',
  'Indique por separado las medidas del cuerpo cilíndrico y del cono.',
  'Maße von zylindrischem Körper und Kegel getrennt eingeben.',
  'Immettere separatamente le misure del corpo cilindrico e del cono.',
  'Saisissez séparément les dimensions du corps cylindrique et du cône.',"Укажите размеры цилиндрического корпуса и конуса по отдельности.",
 "Silindirik gövde ve koni için ölçüleri ayrı ayrı girin.","Podaj osobno wymiary korpusu walcowego i stożka."],
 verify:[
  'Cadastre cada dispositivo instalado. A verificação de colisões requer diâmetro e comprimento do porta-ferramenta.',
  'Include all mounted hardware. Collision checks require the tool holder diameter and length.',
  'Incluya todos los dispositivos montados. La detección de colisiones requiere el diámetro y la longitud del portaherramientas.',
  'Alle montierten Spannmittel erfassen. Für die Kollisionsprüfung sind Durchmesser und Länge des Werkzeughalters erforderlich.',
  'Includere tutte le attrezzature montate. Il controllo delle collisioni richiede diametro e lunghezza del portautensile.',
  'Renseignez tous les dispositifs montés. La détection des collisions nécessite le diamètre et la longueur du porte-outil.',"Укажите все установленные устройства. Для проверки столкновений нужны диаметр и длина инструментального патрона.",
 "Takılı tüm donanımı ekleyin. Çarpışma kontrolü için takım tutucunun çapı ve uzunluğu gereklidir.","Zapisz każdy zamontowany przyrząd. Kontrola kolizji wymaga średnicy i długości oprawki."],
 invalid:['Revise o valor','Check this value','Revise el valor','Wert prüfen','Verificare il valore','Vérifiez la valeur',"Проверьте значение","Bu değeri kontrol edin","Sprawdź wartość"]
};

// [field, unit, minimum, maximum, initial value]. Hardware dimensions are
// blank on user-created profiles. Only the factory machine has a sample mount.
const fields={
 axis:[['maxFeed','°/min',1,360000,720],['acceleration','°/s²',.001,100000,90],['minAngle','°',-360,0,-360],['maxAngle','°',0,360,360]],
 chuck:[['diameter'],['length']],
 jaws:[['count','',2,12,3],['gripDiameter'],['depth'],['phase','°',-360,360,0],['width'],['height']],
 tailstock:[['diameter'],['length'],['tipDiameter'],['tipLength']]
};
export function installRotaryMachine(panel,getLanguage){
 const node=id=>panel.querySelector('#machine-a-'+id);
 const rotary=()=>node('orientation').value==='B'?'B':'A';
 const axial=()=>rotary()==='B'?'Y':'X';
 function tr(k){
  const text=words[k][['pt','en','es','de','it','fr','ru','tr','pl'].indexOf(getLanguage?.())]??words[k][1];
  return text.replaceAll('{axis}',rotary()).replaceAll('{long}',axial()).replaceAll('{cross}',rotary()==='B'?'−X':'+Y');
 }
 const id=(part,key)=>part==='axis'?key:part+'-'+key;
 const caption=k=>'<span data-am="'+k+'"></span>';
 const hint=k=>'<p class="hint" data-am="'+k+'"></p>';
 const waits=[['stopMs',0],['settleMs',1]];
 const ddcs='<details id="machine-a-ddcsIndex"><summary>DDCS 4.1 / Expert · 3+1</summary>'+
  '<label class="hardware-side">'+caption('ddcsLetter')+'<select id="machine-a-ddcs-letter"><option>A</option><option>B</option></select></label>'+
  '<div class="hardware-grid">'+waits.map(([key,min])=>'<label><span>'+caption(key)+' · ms</span>'+
   '<input type="number" id="machine-a-ddcs-'+key+'" min="'+min+'" max="60000" step="1" required></label>').join('')+'</div>'+
  hint('ddcsHint')+'</details>';
 const grid=part=>'<div class="hardware-grid">'+fields[part].map(([key,unit='mm',min=.001,max=10000])=>
  '<label><span>'+caption(key)+(unit?' · '+unit:'')+'</span><input type="number" id="machine-a-'+id(part,key)+
  '" min="'+min+'" max="'+max+'" step="'+(key==='count'?'1':'any')+'" required></label>').join('')+'</div>';
 const part=(key,help)=>'<div id="machine-a-'+key+'-group"><label class="hardware-switch"><input type="checkbox" id="machine-a-'+key+'">'+caption(key)+'</label>'+
  '<fieldset id="machine-a-'+key+'-fields">'+grid(key)+(help?hint(help):'')+'</fieldset></div>';
 panel.innerHTML='<legend data-am="limits"></legend>'+
  '<label class="hardware-side">'+caption('orientation')+'<select id="machine-a-orientation"><option value="A" id="machine-a-parallelX"></option><option value="B" id="machine-a-parallelY"></option></select></label>'+
  '<label class="hardware-side">'+caption('ddcsLetter')+'<select id="machine-a-outputAxis"><option value="auto" id="machine-a-auto"></option><option>A</option><option>B</option></select></label>'+
  hint('addressHint')+grid('axis')+
  '<label class="hardware-switch"><input type="checkbox" id="machine-a-continuous">'+caption('continuous')+'</label>'+hint('rotations')+
  '<label class="hardware-side">'+caption('side')+'<select id="machine-a-side"><option value="x-" id="machine-a-negative"></option><option value="x+" id="machine-a-positive"></option></select></label>'+
  ddcs+'<div id="machine-a-example" hidden>'+hint('demo')+'<label class="hardware-switch"><input type="checkbox" id="machine-a-measured">'+caption('measured')+'</label></div>'+
  hint('placement')+part('chuck')+part('jaws','grip')+part('tailstock','cone')+hint('verify')+
  '<fieldset id="machine-a-protection"><div class="hardware-grid"><label><span>'+caption('safetyMargin')+' · mm</span>'+
  '<input type="number" min="0" max="1000" step="any" required id="machine-a-safetyMargin"></label>'+
  '<label class="hardware-switch" id="machine-a-avoid-label"><input type="checkbox" id="machine-a-autoAvoid">'+caption('autoAvoid')+'</label></div>'+
  hint('marginHint')+hint('avoidHint')+'</fieldset>';
 const parts=['chuck','jaws','tailstock'];
 let prior;
 function language(){
  for(const item of panel.querySelectorAll('[data-am]'))item.textContent=tr(item.dataset.am);
  node('parallelX').textContent='A · '+tr('alignment')+' X';
  node('parallelY').textContent='B · '+tr('alignment')+' Y';
  node('auto').textContent=tr('automatic')+' · '+rotary();
  node('negative').textContent=axial()+'−';
  node('positive').textContent=axial()+'+';
  node('avoid-label').title=node('autoAvoid').title=tr('avoidHint');
  node('safetyMargin').title=tr('marginHint');
 }
 // With automatic addressing the DDCS indexer can retain its own alias.
 // A deliberate change of mounting or output resets the old DDCS mapping.
 function address(letter){
  const requested=node('outputAxis').value;
  node('ddcs-letter').disabled=requested!=='auto';
  node('ddcs-letter').value=requested==='auto'?(letter??rotary()):requested;
 }
 node('orientation').onchange=()=>{address();language();};
 node('outputAxis').onchange=()=>address();
 function update(){
  const chuck=node('chuck').checked;
  const automatic=!!prior?.exampleHardware&&!node('measured').checked;
  node('jaws-gripDiameter').parentElement.hidden=automatic;
  node('jaws-gripDiameter').disabled=automatic;
  node('protection').hidden=node('protection').disabled=!chuck&&!node('tailstock').checked;
  node('jaws-group').hidden=!chuck;
  for(const part of parts){
   const group=node(part+'-fields');
   group.hidden=group.disabled=!node(part).checked||part==='jaws'&&!chuck;
  }
 }
 for(const part of parts)node(part).onchange=update;
 node('measured').onchange=update;
 function fill(value){
  prior=value;
  node('example').hidden=!value?.exampleHardware;node('measured').checked=false;
  // New hardware starts protected. Never change a mounted legacy setup by
  // merely displaying it or switching library records.
  const mounted=value?.chuck||value?.tailstock;
  node('safetyMargin').value=value?.safetyMargin??(mounted?0:1);
  node('autoAvoid').checked=value?.autoAvoid??!mounted;
  node('side').value=value?.side??'x-';
  node('continuous').checked=value?.continuous===true;
  node('orientation').value=value?.orientation??'A';
  node('outputAxis').value=value?.outputAxis??'auto';
  address(value?.ddcsIndex?.letter);
  language();
  for(const [key,min] of waits)node('ddcs-'+key).value=value?.ddcsIndex?.[key]??min;
  for(const [part,entries] of Object.entries(fields)){
   const source=part==='axis'?value:value?.[part];
   if(part!=='axis')node(part).checked=!!source;
   for(const [key,,,,initial] of entries)node(id(part,key)).value=source?.[key]??initial??'';
  }
  update();
 }
 function read(){
  const out={side:node('side').value};
  const orientation=node('orientation').value,output=node('outputAxis').value;
  if(!['A','B'].includes(orientation)||!['auto','A','B'].includes(output))throw Error(tr('orientation')+' · '+tr('invalid'));
  if(orientation==='B'||prior?.orientation==='A')out.orientation=orientation;
  if(output!=='auto')out.outputAxis=output;
  if(prior?.exampleHardware&&!node('measured').checked)out.exampleHardware=true;
  if(node('continuous').checked)out.continuous=true;
  const index={letter:out.outputAxis??node('ddcs-letter').value};
  for(const [key,min] of waits){
   const field=node('ddcs-'+key),v=field.valueAsNumber;
   if(!Number.isInteger(v)||v<min||v>60000){
    node('ddcsIndex').open=true;
    field.focus();
    throw Error(tr(key)+' · '+tr('invalid')+' ('+min+' … 60000 ms).');
   }
   index[key]=v;
  }
  if(prior?.ddcsIndex||index.letter!==(out.outputAxis??orientation)||index.stopMs!==0||index.settleMs!==1)out.ddcsIndex=index;
  const margin=node('safetyMargin'),avoid=node('autoAvoid').checked;
  if(!node('protection').disabled){
   const v=margin.valueAsNumber;
   if(!Number.isFinite(v)||v<0||v>1000){
    margin.focus();
    throw Error(tr('safetyMargin')+' · '+tr('invalid')+' (0 … 1000 mm).');
   }
   const newMount=!prior?.chuck&&!prior?.tailstock;
   if(newMount||v!==0||prior?.safetyMargin!==undefined)out.safetyMargin=v;
   if(newMount||avoid||prior?.autoAvoid!==undefined)out.autoAvoid=avoid;
  }else{
   if(prior?.safetyMargin!==undefined)out.safetyMargin=prior.safetyMargin;
   if(prior?.autoAvoid!==undefined)out.autoAvoid=prior.autoAvoid;
  }
  for(const [part,entries] of Object.entries(fields)){
   if(part!=='axis'&&node(part+'-fields').disabled)continue;
   const target=part==='axis'?out:(out[part]={});
   for(const [key,,min=.001,max=10000] of entries){
    // In sample mode this nominal value is kept for project compatibility.
    // Runtime geometry derives the actual demonstration opening from stock.
    if(part==='jaws'&&key==='gripDiameter'&&out.exampleHardware){
     target[key]=prior.jaws?.gripDiameter??36;continue;
    }
    const field=node(id(part,key)),v=field.valueAsNumber;
    if(!Number.isFinite(v)||v<min||v>max||key==='count'&&!Number.isInteger(v)){
     field.focus();
     const name=(part==='axis'?'':tr(part)+' · ')+tr(key);
     throw Error(name+' · '+tr('invalid')+' ('+min+' … '+max+').');
    }
    target[key]=v;
   }
  }
  if(out.minAngle===out.maxAngle){node('minAngle').focus();throw Error(tr('zero'));}
  return out;
 }
 language();
 return {fill,read,language};
}
