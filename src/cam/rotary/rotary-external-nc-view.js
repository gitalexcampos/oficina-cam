// Imported motion lives only in this dialog. It never enters CAM projects,
// the active simulation, a post-processor, or a machine connection.
const messages={
 title:'NC rotativo · somente leitura|Rotary NC · read only|NC rotativo · solo lectura|Rotations-NC · nur lesen|NC rotativo · sola lettura|CN rotatif · lecture seule|Поворотная УП · только чтение|Döner NC · salt okunur|Obrotowy NC · tylko odczyt|旋轉軸 NC · 唯讀',
 file:'Abrir G-code|Open G-code|Abrir G-code|G-Code öffnen|Apri G-code|Ouvrir le G-code|Открыть G-код|G kodu aç|Otwórz G-code|開啟 G-code',
 mount:'Montagem|Mounting|Montaje|Aufspannung|Montaggio|Montage|Установка|Montaj|Mocowanie|裝夾方式',
 dia:'Diâmetro|Diameter|Diámetro|Durchmesser|Diametro|Diamètre|Диаметр|Çap|Średnica|直徑',
 length:'Comprimento|Length|Longitud|Länge|Lunghezza|Longueur|Длина|Uzunluk|Długość|長度',
 cutter:'Ferramenta|Tool|Herramienta|Werkzeug|Utensile|Outil|Инструмент|Takım|Narzędzie|刀具',
 center:'Centro|Center|Centro|Mitte|Centro|Centre|Центр|Merkez|Środek|中心',
 axisZ:'Eixo|Axis|Eje|Achse|Asse|Axe|Ось|Eksen|Oś|軸線',
 surface:'Superfície|Surface|Superficie|Oberfläche|Superficie|Surface|Поверхность|Yüzey|Powierzchnia|表面',
 reverse:'Inverter rotação|Reverse rotation|Invertir giro|Drehrichtung umkehren|Inverti rotazione|Inverser la rotation|Обратить вращение|Dönüşü ters çevir|Odwróć obrót|反轉旋轉方向',
 preview:'Visualizar|Preview|Vista previa|Vorschau|Anteprima|Aperçu|Просмотр|Önizle|Podgląd|預覽',
 paths:'Percurso|Toolpath|Trayectoria|Werkzeugweg|Percorso|Trajectoire|Траектория|Takım yolu|Ścieżka|刀具路徑',
 close:'Fechar|Close|Cerrar|Schließen|Chiudi|Fermer|Закрыть|Kapat|Zamknij|關閉',
 play:'Reproduzir / pausar|Play / pause|Reproducir / pausar|Wiedergabe / Pause|Avvia / pausa|Lecture / pause|Пуск / пауза|Oynat / duraklat|Odtwórz / wstrzymaj|播放 / 暫停',
 line:'Linha|Line|Línea|Zeile|Riga|Ligne|Строка|Satır|Wiersz|行號',
 size:'Arquivo ou percurso grande demais ou vazio|Empty or oversized file or path|Archivo o recorrido vacío o excesivo|Datei oder Bahn leer oder zu groß|File o percorso vuoto o troppo grande|Fichier ou trajet vide ou trop grand|Файл или путь пуст или слишком велик|Dosya veya yol boş ya da çok büyük|Pusty lub za duży plik albo ścieżka|檔案或路徑空白或過大',
 syntax:'Arquivo ou bloco inválido|Invalid file or block|Archivo o bloque no válido|Datei oder Satz ungültig|File o blocco non valido|Fichier ou bloc incorrect|Неверный файл или кадр|Geçersiz dosya veya blok|Niepoprawny plik lub blok|檔案或程式單節無效',
 unsupported:'Comando sem suporte|Unsupported command|Comando no admitido|Befehl nicht unterstützt|Comando non supportato|Commande non prise en charge|Команда не поддерживается|Desteklenmeyen komut|Nieobsługiwane polecenie|不支援的指令',
 units:'Declare G20 ou G21 sem trocar de unidade|Declare G20 or G21 and keep one unit|Indique G20 o G21 sin cambiar de unidad|G20 oder G21 ohne Wechsel angeben|Indica G20 o G21 senza cambiare unità|Indiquez G20 ou G21 sans changer d’unité|Укажите G20 или G21 без смены единиц|G20 veya G21 belirtin ve değiştirmeyin|Podaj G20 lub G21 bez zmiany jednostki|請宣告 G20 或 G21，並保持同一單位',
 setup:'Confira o cilindro e as origens|Check cylinder dimensions and origins|Revise el cilindro y los orígenes|Zylinder und Nullpunkte prüfen|Controlla cilindro e origini|Vérifiez le cylindre et les origines|Проверьте цилиндр и нули|Silindiri ve sıfırları kontrol edin|Sprawdź walec i zera|請檢查圓柱尺寸與原點',
 axis:'Eixo incompatível ou fora do centro|Wrong axis or off-center motion|Eje incompatible o descentrado|Falsche Achse oder außermittig|Asse errato o fuori centro|Axe incorrect ou hors centre|Неверная ось или смещение|Yanlış eksen veya merkez dışı|Zła oś lub ruch poza środkiem|軸向不符或運動偏離中心',
 start:'Defina a posição inicial completa em G90 G0 fora do material|Set the full starting pose in G90 G0 above stock|Defina la posición inicial completa en G90 G0 fuera del material|Startposition mit G90 G0 über dem Rohteil festlegen|Definisci la posizione iniziale completa in G90 G0 sopra il grezzo|Définissez la position initiale complète en G90 G0 au-dessus du brut|Задайте начальную позицию в G90 G0 над заготовкой|Başlangıcı stok üstünde G90 G0 ile tanımlayın|Podaj pełną pozycję początkową G90 G0 nad półfabrykatem|請在素材上方使用 G90 G0 完整指定起始位置',
 feed:'Avanço F ausente ou inválido|Missing or invalid feed F|Avance F ausente o no válido|Vorschub F fehlt oder ungültig|Avanzamento F assente o errato|Avance F absente ou incorrecte|Не задана или неверна подача F|İlerleme F eksik veya geçersiz|Brak lub błędny posuw F|缺少進給 F 或數值無效',
 tool:'Selecione uma única fresa compatível com T|Select one compatible cutter matching T|Seleccione una fresa que coincida con T|Ein passendes Werkzeug für T wählen|Seleziona una fresa compatibile con T|Choisissez une fraise compatible avec T|Выберите одну фрезу с номером T|T ile eşleşen tek bir freze seçin|Wybierz jeden zgodny frez o numerze T|請選取一把符合 T 號的相容銑刀',
 bounds:'Fora dos limites do cilindro ou da fresa|Outside stock or cutter limits|Fuera de los límites de pieza o fresa|Rohteil- oder Werkzeuggrenze überschritten|Oltre i limiti del cilindro o della fresa|Limites du brut ou de la fraise dépassées|Вне пределов цилиндра или фрезы|Silindir veya takım sınırı aşıldı|Przekroczono granicę walca lub freza|超出圓柱或刀具限制',
 rapid:'Rápido dentro do cilindro|Rapid inside cylinder|Rápido dentro del cilindro|Eilgang im Zylinder|Rapido nel cilindro|Rapide dans le cylindre|Быстрый ход внутри цилиндра|Silindir içinde hızlı hareket|Ruch szybki wewnątrz walca|在圓柱內快速移動',
 stopped:'Corte após M5|Cut after M5|Corte tras M5|Schnitt nach M5|Taglio dopo M5|Coupe après M5|Резание после M5|M5 sonrası kesim|Cięcie po M5|M5 後仍有切削',
 ramp:'Fresa em V exige profundidade constante|V-bit requires constant depth|Fresa en V requiere profundidad constante|V-Fräser braucht konstante Tiefe|Fresa a V a profondità costante|Profondeur constante requise pour la fraise en V|Для V-фрезы нужна постоянная глубина|V freze sabit derinlik gerektirir|Frez V wymaga stałej głębokości|V 型刀需要固定切深',
 end:'Fim de programa inválido|Invalid program end|Fin de programa incorrecto|Ungültiges Programmende|Fine programma non valida|Fin de programme incorrecte|Неверное завершение программы|Geçersiz program sonu|Błędny koniec programu|程式結尾無效',
 empty:'Nenhum corte rotativo identificável|No identifiable rotary cut|No se identificó corte rotativo|Keine Drehachsbearbeitung erkannt|Nessun taglio rotativo identificato|Aucune coupe rotative identifiable|Не найдено поворотное резание|Döner kesim bulunamadı|Nie wykryto cięcia obrotowego|找不到可辨識的旋轉軸切削',
 note:[
  'G0/G1 · G54 · eixo transversal em zero. Progresso por distância. Remoção aproximada pela grade. Não verifica colisões nem valida a máquina.',
  'G0/G1 · G54 · transverse axis at zero. Progress by distance. Grid-based removal is approximate. No collision or machine verification.',
  'G0/G1 · G54 · eje transversal en cero. Progreso por distancia. Eliminación aproximada por celdas. Sin validar colisiones ni máquina.',
  'G0/G1 · G54 · Querachse auf null. Fortschritt nach Strecke. Rasterabtrag angenähert. Keine Kollisions- oder Maschinenprüfung.',
  'G0/G1 · G54 · asse trasversale a zero. Progresso per distanza. Asportazione stimata su griglia. Nessuna verifica di collisioni o macchina.',
  'G0/G1 · G54 · axe transversal à zéro. Progression par distance. Enlèvement estimé sur grille. Sans contrôle de collision ni de machine.',
  'G0/G1 · G54 · поперечная ось в нуле. Ход по расстоянию. Съём приближённый по сетке. Нет проверки столкновений или станка.',
  'G0/G1 · G54 · enine eksen sıfırda. İlerleme mesafeye göre. Talaş kaldırma yaklaşık. Çarpışma veya makine denetimi yok.',
  'G0/G1 · G54 · oś poprzeczna na zerze. Postęp według drogi. Przybliżone usuwanie według siatki. Bez kontroli kolizji i maszyny.',
  'G0/G1 · G54 · 橫向軸須為零。進度依路徑距離計算。移除量以網格估算，不包含碰撞或機台檢查。'
 ].join('|')
};
export function externalNCText(lang){
 const index=['pt','en','es','de','it','fr','ru','tr','pl','zh-TW'].indexOf(lang);
 return key=>messages[key]?.split('|')[index<0?1:index]??messages.syntax.split('|')[index<0?1:index];
}

export function externalNCDefaults(state){
 const selected=state.entries.find(e=>e.id===(state.editingId??state.selectedOperationId))??state.entries[0];
 const p=selected?.parameters??selected?.result?.p??state.draft;
 const setup=p?.cylinderTrace??p?.rotaryFinish;
 const indexed=state.indexed?.shape==='cylinder'?state.indexed:null;
 const stock=setup??state.rotaryStock??indexed;
 const axis=state.machine?.rotaryA;
 const orientation=axis?.orientation??'A';
 const matched=setup&&state.tools.findIndex(t=>t.toolNumber===selected?.toolNumber&&t.tool===p.tool&&
  t.diameter===p.diameter&&t.flute===p.flute&&t.vAngle===p.vAngle&&t.tipDiameter===p.tipDiameter);
 return {orientation,letter:axis?.outputAxis??orientation,reverse:!!(setup??indexed)?.reverse,
  length:stock?.length,diameter:stock?.diameter??stock?.width,
  axialOrigin:setup||indexed?'center':'',zOrigin:setup||indexed?'axis':'',toolIndex:matched??-1};
}

export function externalNCPlayback(plan,kit,engine){
 const {moves,config,travel,safeZ,tool}=plan;
 const operations=[{toolNumber:tool.toolNumber,result:{p:tool}}];
 const source={externalSurface:tool.tool!=='vbit',rotaryNC:{moves,config,safeZ,duration:travel,operations}};
 const machine={rotaryA:{orientation:config.orientation}};
 return kit.createCylindricalSimulation(source,config,{quality:'finish',machine},kit,engine);
}

export function openExternalNC(kit,host){
 const defaults=externalNCDefaults(host),t=externalNCText(host.lang);
 const modal=document.createElement('dialog');
 modal.id='rotary-nc-preview';
 modal.setAttribute('data-i18n-skip','');
 modal.setAttribute('aria-labelledby','external-nc-title');
 const choices=options=>options.map(([value,label])=>'<option value="'+value+'">'+label+'</option>').join('');
 const mount=['A','B'];
 if(defaults.letter!==defaults.orientation)mount.push(defaults.orientation+defaults.letter);
 const axes=mount.map(value=>[value,value.at(-1)+' / '+(value[0]==='B'?'Y':'X')]);
 const field=(key,control)=>'<label>'+key+control+'</label>';
 const select=(id,html)=>'<select name="'+id+'">'+html+'</select>';
 const size=id=>field(t(id)+' · mm','<input name="'+id+'" type="number" min="0" max="10000" step="any">');
 const blank='<option value="">—</option>';
 modal.innerHTML=`<header><strong id="external-nc-title">${t('title')}</strong>
 <button type="button" class="close" aria-label="${t('close')}">×</button></header>
 <form>
 <div class="nc-inputs">
 <button type="button" class="choose">${t('file')}</button>
 <input type="file" hidden accept=".ngc,.tap,.nc,.cnc,.gcode,.txt">
 <output class="filename"></output>
 ${field(t('mount'),select('mount',choices(axes)))}
 ${size('dia')}${size('length')}
 ${field('<span class="axial"></span>',select('origin',blank+choices([['min','−'],['center',t('center')],['max','+']])))}
 ${field('Z0',select('zOrigin',blank+choices([['axis',t('axisZ')],['surface',t('surface')]])))}
 ${field(t('cutter'),select('cutter',blank))}
 <label><input type="checkbox" name="reverse">${t('reverse')}</label>
 <button class="primary" type="submit" disabled>${t('preview')}</button>
 </div>
 <section><canvas width="960" height="560" aria-label="${t('paths')}"></canvas>
 <div class="nc-controls"><button type="button" class="play" disabled aria-label="${t('play')}">▶</button>
 <input name="seek" type="range" min="0" max="10000" step="1" value="0" disabled aria-label="${t('paths')}">
 <label><input type="checkbox" name="paths" checked>${t('paths')}</label></div>
 <output role="status"></output><small>${t('note')}</small></section></form>`;
 const q=sel=>modal.querySelector(sel);
 const form=q('form'),controls=form.elements;
 const file=q('input[type=file]'),status=q('[role=status]'),canvas=q('canvas'),ctx=canvas.getContext('2d');
 const play=q('.play'),seek=controls.seek,apply=q('[type=submit]');
 const renderer=kit.createRotaryRenderer(host.engine);
 controls.dia.value=defaults.diameter??'';
 controls.namedItem('length').value=defaults.length??'';
 controls.mount.value=mount.at(-1).length>1?mount.at(-1):defaults.orientation;
 controls.origin.value=defaults.axialOrigin;
 controls.zOrigin.value=defaults.zOrigin;
 controls.reverse.checked=defaults.reverse;
 host.tools.forEach((item,i)=>{
  if(['flat','ball','vbit'].includes(item.tool)){
   const name='T'+item.toolNumber+' · Ø'+item.diameter+' mm · '+item.name;
   controls.cutter.add(new Option(name,String(i),false,i===defaults.toolIndex));
  }
 });
 let text,sim,plan,raf,playing=false,goal=0,last=0,request=0;
 let yaw=-.46,pitch=.54,zoom=1,panX=0,panY=0;
 function updateAxes(){
  const axis=controls.mount.value[0]==='B'?'Y':'X';
  q('.axial').textContent=axis+'0';
  controls.origin.options[1].textContent=axis+'−';
  controls.origin.options[3].textContent=axis+'+';
 }
 function stop(){
  playing=false;
  play.textContent='▶';
  cancelAnimationFrame(raf);
  raf=0;
 }
 function clear(){
  stop();
  sim=plan=null;
  seek.disabled=play.disabled=true;
  seek.value=0;
  status.textContent='';
  ctx.clearRect(0,0,canvas.width,canvas.height);
  renderer.clear();
  updateAxes();
 }
 function fail(error){
  clear();
  status.textContent=[error.line?t('line')+' '+error.line:'',t(error.code),error.word].filter(Boolean).join(' · ');
 }
 function draw(){
  if(!sim)return;
  ctx.fillStyle='#182530';
  ctx.fillRect(0,0,canvas.width,canvas.height);
  kit.cylindricalFrame(sim,renderer,{ctx,W:canvas.width,H:canvas.height,yaw,pitch,zoom,roll:0,panX,panY,
   projectViewDirection:host.projectViewDirection,stock:true,showPaths:controls.paths.checked,showTool:sim.time<plan.travel,
   drawTool:project=>host.drawSimulationTool(ctx,project,sim.position,plan.tool,{transparent:true})});
  const m=sim.currentSegment??plan.moves[0];
  const unit=m.feedUnit;
  const block=m.kind==='rapid'?'G0':'G1 F'+Number(m.feed.toFixed(4))+' '+unit;
  status.textContent=t('line')+' '+m.line+' · '+block+' · '+Math.round(sim.time/plan.travel*100)+'% · '+
   sim.stock.removed.toFixed(2)+' mm³ · Δ '+sim.stock.effectiveSpacing.toFixed(3)+' mm';
 }
 function frame(time){
  raf=0;
  if(!sim||!modal.open)return;
  try{
   if(playing){
    const seconds=Math.max(0,Math.min(.08,(time-last)/1000));
    goal=sim.playTarget(seconds*plan.travel/30);
   }
   last=time;
   const done=sim.advance(goal,600,12);
   draw();
   if(done||playing)seek.value=Math.round(10000*sim.time/plan.travel);
   if(sim.time>=plan.travel-1e-7&&done)stop();
   else if(!done||playing)raf=requestAnimationFrame(frame);
  }catch(error){fail(error);}
 }
 function start(){
  if(!raf)raf=requestAnimationFrame(frame);
 }
 play.onclick=()=>{
  if(playing){stop();return;}
  if(sim.time>=plan.travel-1e-7)sim.reset();
  playing=true;
  last=performance.now();
  play.textContent='Ⅱ';
  start();
 };
 seek.oninput=()=>{
  stop();
  goal=plan.travel*seek.valueAsNumber/10000;
  start();
 };
 controls.paths.oninput=draw;
 q('.choose').onclick=()=>file.click();
 file.onchange=async()=>{
  const id=++request;
  const picked=file.files[0];
  clear();
  apply.disabled=true;
  text=null;
  q('.filename').textContent=picked?.name??'';
  if(!picked)return;
  try{
   const contents=await kit.readExternalNC(picked);
   if(id!==request||!modal.open)return;
   text=contents;
   apply.disabled=false;
  }catch(error){if(id===request)fail(error);}
 };
 q('.nc-inputs').oninput=e=>{if(e.target!==file)clear();};
 form.onsubmit=e=>{
  e.preventDefault();
  clear();
  if(!text)return;
  try{
   const value=controls.mount.value;
   plan=kit.parseExternalNC(text,{diameter:controls.dia.valueAsNumber,length:controls.namedItem('length').valueAsNumber,
    orientation:value[0],letter:value.at(-1),reverse:controls.reverse.checked,axialOrigin:controls.origin.value,
    zOrigin:controls.zOrigin.value,tool:host.tools[controls.cutter.value]});
   sim=externalNCPlayback(plan,kit,host.engine);
   goal=0;
   seek.disabled=play.disabled=false;
   draw();
  }catch(error){fail(error);}
 };
 // Reuse the host camera helpers. The isolated rotary bundle cannot import the app shell.
 const releaseNavigation=host.bindTouchGestures(canvas,{
  cancel(){ /* Single-pointer orbit uses only native capture. */ },
  move(g){
   const rect=canvas.getBoundingClientRect();
   if(!sim||!rect.width||!rect.height)return;
   ({zoom,panX,panY}=host.anchoredView({zoom,panX,panY},g,rect,.25,12,canvas.width/rect.width,canvas.height/rect.height));
   draw();
  }
 });
 canvas.onpointerdown=e=>canvas.setPointerCapture(e.pointerId);
 canvas.onpointermove=e=>{
  if(!sim||!canvas.hasPointerCapture(e.pointerId))return;
  yaw+=e.movementX*.01;
  pitch=Math.max(-1.57,Math.min(1.57,pitch+e.movementY*.01));
  draw();
 };
 canvas.onwheel=e=>{
  e.preventDefault();
  zoom=Math.min(12,Math.max(.25,zoom*Math.exp(-e.deltaY*.001)));
  draw();
 };
 q('.close').onclick=()=>modal.close();
 modal.onkeydown=e=>e.stopPropagation();
 modal.onclose=()=>{
  releaseNavigation();
  request++;
  text=null;
  clear();
  modal.remove();
 };
 updateAxes();
 document.body.append(modal);
 modal.showModal();
}
