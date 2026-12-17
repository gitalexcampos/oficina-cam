// This module is part of the optional A-axis bundle. A machine registration
// only describes hardware. Indexed machining is enabled in the stock setup.
const words={
 continuous:['A contínuo · múltiplas voltas','Continuous A · multiple turns','A continuo · varias vueltas','A endlos · mehrere Umdrehungen','A continuo · più giri','A continu · plusieurs tours',"Непрерывная ось A · несколько оборотов"],
 rotations:['Ative apenas se o eixo aceitar ângulos absolutos acumulados, sem batentes nem retorno automático. No acabamento rotativo, essa opção libera o giro além dos limites de indexação.','Only enable for unrestricted absolute angles, with no end stops or rollover. Rotary finishing can then exceed the indexing limits.','Solo para ángulos absolutos acumulados sin topes ni reinicio automático. El acabado rotativo podrá superar los límites de indexación.','Nur für unbegrenzte Absolutwinkel ohne Anschläge oder automatischen Rücklauf. Rotationsschlichten kann die Indexiergrenzen überschreiten.','Solo per angoli assoluti cumulativi senza finecorsa né ritorno automatico. La finitura rotativa potrà superare i limiti di indicizzazione.','Uniquement pour les angles absolus cumulés sans butée ni retour automatique. La finition rotative pourra dépasser les limites d’indexation.',"Включайте только для неограниченных абсолютных углов, без концевых упоров и сброса угла после оборота. Тогда при ротационной чистовой обработке можно выходить за пределы индексации."],
 limits:['Limites de A','A-axis limits','Límites de A','Grenzen der A-Achse','Limiti di A','Limites de A',"Ограничения оси A"],
 maxFeed:['Avanço máx.','Max. feed','Avance máx.','Max. Vorschub','Avanzamento max.','Avance max.',"Макс. подача"],
 acceleration:['Aceleração','Acceleration','Aceleración','Beschleunigung','Accelerazione','Accélération',"Ускорение"],
 minAngle:['A mínimo','A minimum','A mínimo','A Minimum','A minimo','A minimum',"Минимум A"],
 maxAngle:['A máximo','A maximum','A máximo','A Maximum','A massimo','A maximum',"Максимум A"],
 zero:['O curso deve incluir A0° e permitir algum movimento.','Travel must include A0° and allow some motion.','El recorrido debe incluir A0° y permitir movimiento.','Der Verfahrbereich muss A0° einschließen und eine Bewegung erlauben.','La corsa deve includere A0° e consentire il movimento.','La course doit inclure A0° et permettre un mouvement.',"Диапазон хода должен включать A0° и допускать перемещение."],
 side:['Lado da placa','Chuck side','Lado del plato','Futterseite','Lato mandrino','Côté du mandrin',"Сторона патрона"],
 chuck:['Placa','Chuck','Plato','Spannfutter','Mandrino','Mandrin',"Зажимной патрон"],
 diameter:['Diâmetro','Diameter','Diámetro','Durchmesser','Diametro','Diamètre',"Диаметр"],
 length:['Comprimento X','X length','Longitud X','Länge X','Lunghezza X','Longueur X',"Длина по X"],
 jaws:['Castanhas','Jaws','Garras','Spannbacken','Griffe','Mors',"Кулачки"],
 gripDiameter:['Ø de aperto','Grip Ø','Ø de sujeción','Spann-Ø','Ø di presa','Ø de serrage',"Ø зажима"],
 count:['Quantidade','Count','Cantidad','Anzahl','Numero','Nombre',"Количество"],
 depth:['Avanço em X','Axial overlap','Solape axial','Axialer Überstand','Presa assiale','Prise axiale',"Длина зажима по оси"],
 width:['Largura tangencial','Tangential width','Ancho tangencial','Tangentialbreite','Larghezza tangenziale','Largeur tangentielle',"Ширина по касательной"],
 height:['Altura radial','Radial height','Altura radial','Radiale Höhe','Altezza radiale','Hauteur radiale',"Радиальная высота"],
 phase:['1ª castanha','First jaw','Primera garra','Erste Backe','Prima griffa','Premier mors',"Первый кулачок"],
 tailstock:['Contraponto','Tailstock','Contrapunto','Reitstock','Contropunta','Contre-pointe',"Задняя бабка"],
 tipDiameter:['Ø base do cone','Cone base Ø','Ø base del cono','Kegelbasis-Ø','Ø base del cono','Ø base du cône',"Ø основания конуса"],
 tipLength:['Compr. do cone','Cone length','Longitud del cono','Kegellänge','Lunghezza cono','Longueur du cône',"Длина конуса"],
 placement:[
  'A face da placa toca a extremidade do bloco no lado escolhido. O contraponto apoia a extremidade oposta.',
  'The chuck face touches the selected end of the stock. The tailstock centre touches the opposite end.',
  'La cara del plato toca el extremo elegido del bloque. El contrapunto apoya el extremo opuesto.',
  'Das Futter liegt am gewählten Ende des Rohteils an. Die Reitstockspitze stützt das andere Ende.',
  'La faccia del mandrino tocca il lato scelto del grezzo. La contropunta appoggia sul lato opposto.',
  'La face du mandrin touche le côté choisi du brut. La contre-pointe appuie sur le côté opposé.',"Торец патрона касается выбранного торца заготовки. Центр задней бабки касается противоположного торца."],
 grip:[
  'Meça o avanço da face da placa para dentro do bloco. Em A0°, meça o ângulo da primeira castanha de +Y para +Z.',
  'Measure overlap from the chuck face into the stock. At A0°, measure the first jaw angle from +Y towards +Z.',
  'Mida el solape desde la cara del plato hacia el bloque. En A0°, mida el ángulo de la primera garra desde +Y hacia +Z.',
  'Überstand ab der Futterfläche ins Rohteil messen. Bei A0° den Winkel der ersten Backe von +Y nach +Z messen.',
  'Misurare la presa dalla faccia del mandrino verso il grezzo. Ad A0°, misurare l’angolo della prima griffa da +Y verso +Z.',
  'Mesurez la prise depuis la face du mandrin vers le brut. À A0°, mesurez l’angle du premier mors de +Y vers +Z.',"Измерьте длину зажима от торца патрона вдоль заготовки. При A0° отсчитайте угол первого кулачка от +Y к +Z."],
 cone:[
  'Informe as medidas do corpo cilíndrico e do cone separadamente.',
  'Enter separate dimensions for the cylindrical body and cone.',
  'Indique por separado las medidas del cuerpo cilíndrico y del cono.',
  'Maße von zylindrischem Körper und Kegel getrennt eingeben.',
  'Immettere separatamente le misure del corpo cilindrico e del cono.',
  'Saisissez séparément les dimensions du corps cylindrique et du cône.',"Укажите размеры цилиндрического корпуса и конуса по отдельности."],
 verify:[
  'Cadastre cada dispositivo instalado. A verificação de colisões requer diâmetro e comprimento do porta-ferramenta.',
  'Include all mounted hardware. Collision checks require the tool holder diameter and length.',
  'Incluya todos los dispositivos montados. La detección de colisiones requiere el diámetro y la longitud del portaherramientas.',
  'Alle montierten Spannmittel erfassen. Für die Kollisionsprüfung sind Durchmesser und Länge des Werkzeughalters erforderlich.',
  'Includere tutte le attrezzature montate. Il controllo delle collisioni richiede diametro e lunghezza del portautensile.',
  'Renseignez tous les dispositifs montés. La détection des collisions nécessite le diamètre et la longueur du porte-outil.',"Укажите все установленные устройства. Для проверки столкновений нужны диаметр и длина инструментального патрона."],
 invalid:['Revise o valor','Check this value','Revise el valor','Wert prüfen','Verificare il valore','Vérifiez la valeur',"Проверьте значение"]
};

// [field, unit, minimum, maximum, initial value]. Hardware dimensions are
// deliberately empty on first use. They must be measured on the real machine.
const fields={
 axis:[['maxFeed','°/min',1,360000,720],['acceleration','°/s²',.001,100000,90],['minAngle','°',-360,0,-360],['maxAngle','°',0,360,360]],
 chuck:[['diameter'],['length']],
 jaws:[['count','',2,12,3],['gripDiameter'],['depth'],['phase','°',-360,360,0],['width'],['height']],
 tailstock:[['diameter'],['length'],['tipDiameter'],['tipLength']]
};
export function installRotaryMachine(panel,getLanguage){
 const tr=k=>words[k][['pt','en','es','de','it','fr','ru'].indexOf(getLanguage?.())]??words[k][1];
 const node=id=>panel.querySelector('#machine-a-'+id);
 const id=(part,key)=>part==='axis'?key:part+'-'+key;
 const caption=k=>'<span data-am="'+k+'"></span>';
 const hint=k=>'<p class="hint" data-am="'+k+'"></p>';
 const grid=part=>'<div class="hardware-grid">'+fields[part].map(([key,unit='mm',min=.001,max=10000])=>
  '<label><span>'+caption(key)+(unit?' · '+unit:'')+'</span><input type="number" id="machine-a-'+id(part,key)+
  '" min="'+min+'" max="'+max+'" step="'+(key==='count'?'1':'any')+'" required></label>').join('')+'</div>';
 const part=(key,help)=>'<div id="machine-a-'+key+'-group"><label class="hardware-switch"><input type="checkbox" id="machine-a-'+key+'">'+caption(key)+'</label>'+
  '<fieldset id="machine-a-'+key+'-fields">'+grid(key)+(help?hint(help):'')+'</fieldset></div>';
 panel.innerHTML='<legend data-am="limits"></legend>'+grid('axis')+
  '<label class="hardware-switch"><input type="checkbox" id="machine-a-continuous">'+caption('continuous')+'</label>'+hint('rotations')+
  '<label class="hardware-side">'+caption('side')+'<select id="machine-a-side"><option value="x-">X−</option><option value="x+">X+</option></select></label>'+
  hint('placement')+part('chuck')+part('jaws','grip')+part('tailstock','cone')+hint('verify');
 const parts=['chuck','jaws','tailstock'];
 function language(){
  for(const item of panel.querySelectorAll('[data-am]'))item.textContent=tr(item.dataset.am);
 }
 function update(){
  const chuck=node('chuck').checked;
  node('jaws-group').hidden=!chuck;
  for(const part of parts){
   const group=node(part+'-fields');
   group.hidden=group.disabled=!node(part).checked||part==='jaws'&&!chuck;
  }
 }
 for(const part of parts)node(part).onchange=update;
 function fill(value){
  node('side').value=value?.side??'x-';
  node('continuous').checked=value?.continuous===true;
  for(const [part,entries] of Object.entries(fields)){
   const source=part==='axis'?value:value?.[part];
   if(part!=='axis')node(part).checked=!!source;
   for(const [key,,,,initial] of entries)node(id(part,key)).value=source?.[key]??initial??'';
  }
  update();
 }
 function read(){
  const out={side:node('side').value};
  if(node('continuous').checked)out.continuous=true;
  for(const [part,entries] of Object.entries(fields)){
   if(part!=='axis'&&node(part+'-fields').disabled)continue;
   const target=part==='axis'?out:(out[part]={});
   for(const [key,,min=.001,max=10000] of entries){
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
