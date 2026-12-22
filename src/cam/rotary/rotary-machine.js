// This module is part of the optional A-axis bundle. A machine registration
// only describes hardware. Indexed machining is enabled in the stock setup.
const words={
 ddcsLetter:['Letra no programa CNC','NC axis letter','Letra en el programa CNC','Achsbuchstabe im NC-Programm','Lettera asse nel programma CNC','Lettre de l’axe dans le programme CN','Буква оси в УП',"NC eksen harfi"],
 stopMs:['Espera após M5 antes do giro','Wait after M5 before turning','Espera tras M5 antes del giro','Wartezeit nach M5 vor der Drehung','Attesa dopo M5 prima della rotazione','Attente après M5 avant rotation','Пауза после M5 до поворота',"Döndürmeden önce M5 sonrası bekleme"],
 settleMs:['Espera após o giro','Wait after indexing','Espera tras el giro','Wartezeit nach der Drehung','Attesa dopo la rotazione','Attente après rotation','Пауза после поворота',"İndeksleme sonrası bekleme"],
 ddcsHint:[
  'Escolha a letra configurada no DDCS para o eixo físico paralelo a X. As esperas são temporizadas e não detectam a parada do spindle nem do eixo.',
  'Use the DDCS letter for the physical axis parallel to X. Timed waits cannot detect whether the spindle or axis has stopped.',
  'Elija la letra del DDCS para el eje físico paralelo a X. Las esperas son temporizadas y no detectan la parada del husillo ni del eje.',
  'Wählen Sie den im DDCS eingestellten Buchstaben für die Drehachse parallel zu X. Die Wartezeiten erkennen keinen Stillstand von Spindel oder Achse.',
  'Scegli la lettera configurata nel DDCS per l’asse fisico parallelo a X. Le pause a tempo non rilevano l’arresto del mandrino o dell’asse.',
  'Choisissez la lettre configurée dans le DDCS pour l’axe physique parallèle à X. Les temporisations ne détectent pas l’arrêt de la broche ou de l’axe.',
  'Выберите букву, заданную в DDCS для физической оси, параллельной X. Паузы по таймеру не контролируют остановку шпинделя или оси.',
 "X eksenine paralel fiziksel eksenin DDCS harfini kullanın. Zamanlı beklemeler, iş milinin veya eksenin durup durmadığını algılayamaz."],
 demo:["Medidas de exemplo. A abertura das castanhas acompanha o bruto. Confira placa, castanhas, contraponto, porta-ferramenta e limites de A na sua máquina.","Example dimensions. The jaws open to fit the stock. Check your chuck, jaws, tailstock, tool holder and A travel.","Medidas de ejemplo. La apertura de las garras sigue el bruto. Comprueba plato, garras, contrapunto, portaherramientas y límites de A.","Beispielmaße. Die Backenöffnung folgt dem Rohteil. Futter, Backen, Reitstock, Werkzeughalter und A-Verfahrweg prüfen.","Misure di esempio. Le griffe si aprono in base al grezzo. Verifica mandrino, griffe, contropunta, portautensile e corsa A.","Dimensions d’exemple. Les mors s’ouvrent selon le brut. Vérifiez le mandrin, les mors, la contre-pointe, le porte-outil et la course A.","Пример размеров. Раскрытие кулачков зависит от заготовки. Проверьте патрон, кулачки, заднюю бабку, держатель и пределы A.","Örnek ölçüler. Ayna ayaklarının açıklığı ham parçaya göre ayarlanır. Aynayı, ayna ayaklarını, gezer puntayı, takım tutucuyu ve A ekseni hareket sınırlarını kontrol edin."],
 measured:["Conferi as medidas reais e vou definir a abertura de aperto","I checked the actual dimensions and will set the jaw opening","He comprobado las medidas reales y definiré la apertura de las garras","Ich habe die Maße geprüft und lege die Backenöffnung fest","Ho verificato le misure reali e imposterò l’apertura delle griffe","J’ai vérifié les dimensions réelles et je vais régler l’ouverture des mors","Я проверил размеры и задам раскрытие кулачков","Gerçek ölçüleri kontrol ettim ve ayna ayaklarının açıklığını ayarlayacağım"],
 safetyMargin:['Margem de segurança','Safety margin','Margen de seguridad','Sicherheitsabstand','Margine di sicurezza','Marge de sécurité','Запас безопасности',"Emniyet payı"],
 autoAvoid:['Limitar usinagem perto da fixação','Limit machining near workholding','Limitar el mecanizado cerca de la sujeción','Bearbeitung nahe den Spannmitteln begrenzen','Limita la lavorazione vicino allo staffaggio','Limiter l’usinage près du bridage','Ограничить обработку у креплений',"Bağlama elemanları yakınında işlemeyi sınırla"],
 marginHint:[
  'Distância mínima entre a fixação cadastrada e a ferramenta, a haste ou o porta-ferramenta. No giro, prevalece a maior folga.',
  'Minimum gap between registered workholding and the cutter, shank or holder. Indexing uses the larger clearance.',
  'Distancia mínima entre la sujeción registrada y la herramienta, el vástago o el portaherramientas. Al girar se usa la mayor holgura.',
  'Mindestabstand der erfassten Spannmittel zu Schneide, Schaft und Halter. Beim Drehen gilt der größere Abstand.',
  'Distanza minima tra lo staffaggio registrato e tagliente, gambo o portautensile. In rotazione vale la distanza maggiore.',
  'Distance minimale entre le bridage enregistré et la fraise, la queue ou le porte-outil. La rotation utilise le plus grand dégagement.',
  'Минимальный зазор от заданных креплений до фрезы, хвостовика или патрона. При повороте действует больший зазор.',
 "Tanımlı bağlama elemanlarıyla kesici, sap veya tutucu arasındaki minimum boşluk. İndekslemede daha büyük emniyet mesafesi kullanılır."],
 avoidHint:[
  'Limita a área de corte perto dos dispositivos cadastrados. Pode sobrar material. Se desmarcada, mantém o percurso completo e bloqueia colisões.',
  'Restricts the cutting area near registered workholding and may leave stock. When off, keeps the full path and blocks collisions.',
  'Limita el corte cerca de la sujeción registrada y puede dejar material. Al desactivarla se conserva la trayectoria completa y se bloquean las colisiones.',
  'Begrenzt den Schnitt an erfassten Spannmitteln. Es kann Material stehen bleiben. Ausgeschaltet bleibt die volle Bahn erhalten und Kollisionen werden gesperrt.',
  'Limita il taglio vicino allo staffaggio registrato e può lasciare materiale. Se disattivata, mantiene il percorso completo e blocca le collisioni.',
  'Limite la coupe près du bridage enregistré. De la matière peut subsister. Désactivée, cette option conserve le parcours entier et bloque les collisions.',
  'Ограничивает резание у заданных креплений. Может остаться материал. Если отключить, траектория сохраняется целиком, а столкновения блокируются.',
 "Tanımlı bağlama elemanlarının yakınında kesim alanını sınırlar. Malzeme kalabilir. Kapalıyken takım yolunun tamamını korur ve çarpışmaları engeller."],
 continuous:['A contínuo · múltiplas voltas','Continuous A · multiple turns','A continuo · varias vueltas','A endlos · mehrere Umdrehungen','A continuo · più giri','A continu · plusieurs tours',"Непрерывная ось A · несколько оборотов","Sürekli A · birden fazla tur"],
 rotations:['Ative apenas se o eixo aceitar ângulos absolutos acumulados, sem batentes nem retorno automático. No acabamento rotativo, essa opção libera o giro além dos limites de indexação.','Only enable for unrestricted absolute angles, with no end stops or rollover. Rotary finishing can then exceed the indexing limits.','Solo para ángulos absolutos acumulados sin topes ni reinicio automático. El acabado rotativo podrá superar los límites de indexación.','Nur für unbegrenzte Absolutwinkel ohne Anschläge oder automatischen Rücklauf. Rotationsschlichten kann die Indexiergrenzen überschreiten.','Solo per angoli assoluti cumulativi senza finecorsa né ritorno automatico. La finitura rotativa potrà superare i limiti di indicizzazione.','Uniquement pour les angles absolus cumulés sans butée ni retour automatique. La finition rotative pourra dépasser les limites d’indexation.',"Включайте только для неограниченных абсолютных углов, без концевых упоров и сброса угла после оборота. Тогда при ротационной чистовой обработке можно выходить за пределы индексации.","Yalnızca mutlak açı değerleri sınırsızsa ve eksende mekanik son durdurucu veya açı sıfırlama yoksa etkinleştirin. Döner finiş bu durumda indeksleme sınırlarını aşabilir."],
 limits:['Limites de A','A-axis limits','Límites de A','Grenzen der A-Achse','Limiti di A','Limites de A',"Ограничения оси A","A ekseni sınırları"],
 maxFeed:['Avanço máx.','Max. feed','Avance máx.','Max. Vorschub','Avanzamento max.','Avance max.',"Макс. подача","Maks. ilerleme"],
 acceleration:['Aceleração','Acceleration','Aceleración','Beschleunigung','Accelerazione','Accélération',"Ускорение","İvme"],
 minAngle:['A mínimo','A minimum','A mínimo','A Minimum','A minimo','A minimum',"Минимум A","Minimum A"],
 maxAngle:['A máximo','A maximum','A máximo','A Maximum','A massimo','A maximum',"Максимум A","Maksimum A"],
 zero:['O curso deve incluir A0° e permitir algum movimento.','Travel must include A0° and allow some motion.','El recorrido debe incluir A0° y permitir movimiento.','Der Verfahrbereich muss A0° einschließen und eine Bewegung erlauben.','La corsa deve includere A0° e consentire il movimento.','La course doit inclure A0° et permettre un mouvement.',"Диапазон хода должен включать A0° и допускать перемещение.","Hareket aralığı A0° konumunu içermeli ve hareket etmeye izin vermelidir."],
 side:['Lado da placa','Chuck side','Lado del plato','Futterseite','Lato mandrino','Côté du mandrin',"Сторона патрона","Ayna tarafı"],
 chuck:['Placa','Chuck','Plato','Spannfutter','Mandrino','Mandrin',"Зажимной патрон","Ayna"],
 diameter:['Diâmetro','Diameter','Diámetro','Durchmesser','Diametro','Diamètre',"Диаметр","Çap"],
 length:['Comprimento X','X length','Longitud X','Länge X','Lunghezza X','Longueur X',"Длина по X","X uzunluğu"],
 jaws:['Castanhas','Jaws','Garras','Spannbacken','Griffe','Mors',"Кулачки","Ayna ayakları"],
 gripDiameter:['Ø de aperto','Grip Ø','Ø de sujeción','Spann-Ø','Ø di presa','Ø de serrage',"Ø зажима","Kavrama çapı Ø"],
 count:['Quantidade','Count','Cantidad','Anzahl','Numero','Nombre',"Количество","Adet"],
 depth:['Avanço em X','Axial overlap','Solape axial','Axialer Überstand','Presa assiale','Prise axiale',"Длина зажима по оси","Eksenel kavrama boyu"],
 width:['Largura tangencial','Tangential width','Ancho tangencial','Tangentialbreite','Larghezza tangenziale','Largeur tangentielle',"Ширина по касательной","Teğetsel genişlik"],
 height:['Altura radial','Radial height','Altura radial','Radiale Höhe','Altezza radiale','Hauteur radiale',"Радиальная высота","Radyal yükseklik"],
 phase:['1ª castanha','First jaw','Primera garra','Erste Backe','Prima griffa','Premier mors',"Первый кулачок","İlk ayna ayağı"],
 tailstock:['Contraponto','Tailstock','Contrapunto','Reitstock','Contropunta','Contre-pointe',"Задняя бабка","Gezer punta"],
 tipDiameter:['Ø base do cone','Cone base Ø','Ø base del cono','Kegelbasis-Ø','Ø base del cono','Ø base du cône',"Ø основания конуса","Koni taban çapı Ø"],
 tipLength:['Compr. do cone','Cone length','Longitud del cono','Kegellänge','Lunghezza cono','Longueur du cône',"Длина конуса","Koni uzunluğu"],
 placement:[
  'A face da placa toca a extremidade do bloco no lado escolhido. O contraponto apoia a extremidade oposta.',
  'The chuck face touches the selected end of the stock. The tailstock centre touches the opposite end.',
  'La cara del plato toca el extremo elegido del bloque. El contrapunto apoya el extremo opuesto.',
  'Das Futter liegt am gewählten Ende des Rohteils an. Die Reitstockspitze stützt das andere Ende.',
  'La faccia del mandrino tocca il lato scelto del grezzo. La contropunta appoggia sul lato opposto.',
  'La face du mandrin touche le côté choisi du brut. La contre-pointe appuie sur le côté opposé.',"Торец патрона касается выбранного торца заготовки. Центр задней бабки касается противоположного торца.",
 "Aynanın alın yüzeyi ham parçanın seçili ucuna temas eder. Punta ucu karşı uca temas eder."],
 grip:[
  'Meça o avanço da face da placa para dentro do bloco. Em A0°, meça o ângulo da primeira castanha de +Y para +Z.',
  'Measure overlap from the chuck face into the stock. At A0°, measure the first jaw angle from +Y towards +Z.',
  'Mida el solape desde la cara del plato hacia el bloque. En A0°, mida el ángulo de la primera garra desde +Y hacia +Z.',
  'Überstand ab der Futterfläche ins Rohteil messen. Bei A0° den Winkel der ersten Backe von +Y nach +Z messen.',
  'Misurare la presa dalla faccia del mandrino verso il grezzo. Ad A0°, misurare l’angolo della prima griffa da +Y verso +Z.',
  'Mesurez la prise depuis la face du mandrin vers le brut. À A0°, mesurez l’angle du premier mors de +Y vers +Z.',"Измерьте длину зажима от торца патрона вдоль заготовки. При A0° отсчитайте угол первого кулачка от +Y к +Z.",
 "Kavrama boyunu aynanın alın yüzeyinden ham parçanın içine doğru ölçün. A0° konumunda ilk ayna ayağının açısını +Y yönünden +Z yönüne doğru ölçün."],
 cone:[
  'Informe as medidas do corpo cilíndrico e do cone separadamente.',
  'Enter separate dimensions for the cylindrical body and cone.',
  'Indique por separado las medidas del cuerpo cilíndrico y del cono.',
  'Maße von zylindrischem Körper und Kegel getrennt eingeben.',
  'Immettere separatamente le misure del corpo cilindrico e del cono.',
  'Saisissez séparément les dimensions du corps cylindrique et du cône.',"Укажите размеры цилиндрического корпуса и конуса по отдельности.",
 "Silindirik gövde ve koni için ölçüleri ayrı ayrı girin."],
 verify:[
  'Cadastre cada dispositivo instalado. A verificação de colisões requer diâmetro e comprimento do porta-ferramenta.',
  'Include all mounted hardware. Collision checks require the tool holder diameter and length.',
  'Incluya todos los dispositivos montados. La detección de colisiones requiere el diámetro y la longitud del portaherramientas.',
  'Alle montierten Spannmittel erfassen. Für die Kollisionsprüfung sind Durchmesser und Länge des Werkzeughalters erforderlich.',
  'Includere tutte le attrezzature montate. Il controllo delle collisioni richiede diametro e lunghezza del portautensile.',
  'Renseignez tous les dispositifs montés. La détection des collisions nécessite le diamètre et la longueur du porte-outil.',"Укажите все установленные устройства. Для проверки столкновений нужны диаметр и длина инструментального патрона.",
 "Takılı tüm donanımı ekleyin. Çarpışma kontrolü için takım tutucunun çapı ve uzunluğu gereklidir."],
 invalid:['Revise o valor','Check this value','Revise el valor','Wert prüfen','Verificare il valore','Vérifiez la valeur',"Проверьте значение","Bu değeri kontrol edin"]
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
 const tr=k=>words[k][['pt','en','es','de','it','fr','ru','tr'].indexOf(getLanguage?.())]??words[k][1];
 const node=id=>panel.querySelector('#machine-a-'+id);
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
 panel.innerHTML='<legend data-am="limits"></legend>'+grid('axis')+
  '<label class="hardware-switch"><input type="checkbox" id="machine-a-continuous">'+caption('continuous')+'</label>'+hint('rotations')+
  '<label class="hardware-side">'+caption('side')+'<select id="machine-a-side"><option value="x-">X−</option><option value="x+">X+</option></select></label>'+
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
  node('avoid-label').title=node('autoAvoid').title=tr('avoidHint');
  node('safetyMargin').title=tr('marginHint');
 }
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
  node('ddcs-letter').value=value?.ddcsIndex?.letter??'A';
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
  if(prior?.exampleHardware&&!node('measured').checked)out.exampleHardware=true;
  if(node('continuous').checked)out.continuous=true;
  const index={letter:node('ddcs-letter').value};
  for(const [key,min] of waits){
   const field=node('ddcs-'+key),v=field.valueAsNumber;
   if(!Number.isInteger(v)||v<min||v>60000){
    node('ddcsIndex').open=true;
    field.focus();
    throw Error(tr(key)+' · '+tr('invalid')+' ('+min+' … 60000 ms).');
   }
   index[key]=v;
  }
  if(prior?.ddcsIndex||index.letter!=='A'||index.stopMs!==0||index.settleMs!==1)out.ddcsIndex=index;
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
