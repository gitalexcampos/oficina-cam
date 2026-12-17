// Optional X/A trace controls. The drawing and path IDs remain in millimetres.
const strings={
 title:['Trace cilíndrico','Cylindrical Trace','Trace cilíndrico','Zylindrische Gravur','Traccia cilindrica','Tracé cylindrique',"Гравировка по линии на цилиндре"],
 current:['Usar desenho atual','Use current drawing','Usar dibujo actual','Aktuelle Zeichnung verwenden','Usa disegno corrente','Utiliser le dessin actuel',"Использовать текущий чертёж"],
 open:['Abrir DXF ou SVG','Open DXF or SVG','Abrir DXF o SVG','DXF oder SVG öffnen','Apri DXF o SVG','Ouvrir un DXF ou SVG',"Открыть DXF или SVG"],
 lettering:['Texto de traço único','Single-line lettering','Texto de un trazo','Einlinienschrift','Testo a tratto singolo','Texte monoligne',"Однолинейная надпись"],
 alphabet:['Maiúsculas, números e acentos. Para outras fontes, importe o texto convertido em curvas.','Uppercase, digits and accents. For other fonts, import text converted to paths.','Mayúsculas, números y acentos. Para otras fuentes, importe el texto convertido en curvas.','Großbuchstaben, Zahlen und Akzente. Weitere Schriftarten als Pfade importieren.','Maiuscole, numeri e accenti. Per altri caratteri importare il testo convertito in tracciati.','Majuscules, chiffres et accents. Pour d’autres polices, importez le texte converti en tracés.',"Заглавные буквы, цифры и диакритические знаки. Для других шрифтов импортируйте текст, преобразованный в кривые."],
 height:['Altura da letra','Letter height','Altura de letra','Buchstabenhöhe','Altezza lettera','Hauteur des lettres',"Высота букв"],
 create:['Criar texto','Create text','Crear texto','Text erstellen','Crea testo','Créer le texte',"Создать текст"],
 cancel:['Cancelar','Cancel','Cancelar','Abbrechen','Annulla','Annuler',"Отмена"],
 guide:['X segue o eixo da peça. Y se enrola na circunferência, sem mudar a escala.','X runs along the shaft. Y wraps around the circumference at the original scale.','X sigue el eje. Y se enrolla en la circunferencia a escala original.','X verläuft längs der Achse, Y maßstabsgetreu um den Umfang.','X segue l’asse. Y si avvolge sulla circonferenza in scala originale.','X suit l’axe et Y s’enroule sur la circonférence à l’échelle d’origine.',"X направлена вдоль вала. Y разворачивается по окружности в исходном масштабе."],
 center:['G54 no centro do cilindro. O ângulo é medido no meio do desenho.','G54 at the cylinder centre. Angle is measured at the drawing centre.','G54 en el centro del cilindro. El ángulo se mide en el centro del dibujo.','G54 im Zylinderzentrum. Winkel in der Zeichnungsmitte.','G54 al centro del cilindro. Angolo misurato al centro del disegno.','G54 au centre du cylindre. Angle mesuré au centre du dessin.',"G54 в центре цилиндра. Угол измеряется в центре чертежа."],
 diameter:['Diâmetro','Diameter','Diámetro','Durchmesser','Diametro','Diamètre',"Диаметр"],
 length:['Comprimento X','X length','Longitud X','Länge X','Lunghezza X','Longueur X',"Длина по X"],
 offsetX:['Centro X','X centre','Centro X','X-Mitte','Centro X','Centre X',"Центр по X"],
 angle:['Centro A','A centre','Centro A','A-Mitte','Centro A','Centre A',"Центр по A"],
 clearance:['Folga de giro','Rotary clearance','Holgura de giro','Drehfreiraum','Gioco rotazione','Garde de rotation',"Зазор при вращении"],
 reverse:['Inverter sentido físico de A','Reverse physical A direction','Invertir sentido físico de A','Physische A-Richtung umkehren','Inverti direzione fisica di A','Inverser le sens physique de A',"Инвертировать физическое направление A"],
 safe:['Retração','Retract','Retracción','Rückzug','Retrazione','Retrait',"Отвод"],
 stockNote:['Defina o cilindro em Passadas. Confira a fixação na aba Máquina.','Define the cylinder under Passes. Check workholding in the Machine tab.','Defina el cilindro en Pasadas. Compruebe la sujeción en Máquina.','Zylinder unter Durchgänge einstellen. Aufspannung unter Maschine prüfen.','Imposta il cilindro in Passate. Verifica lo staffaggio in Macchina.','Définissez le cylindre dans Passes. Vérifiez le bridage dans Machine.',"Задайте цилиндр на вкладке «Проходы». Проверьте крепление детали на вкладке «Станок»."],
 span:['Volta completa','Full turn','Vuelta completa','Volle Umdrehung','Giro completo','Tour complet',"Полный оборот"],
 all:['Selecionar todos os traços','Select all strokes','Seleccionar todos los trazos','Alle Linien auswählen','Seleziona tutti i tratti','Sélectionner tous les tracés',"Выбрать все штрихи"],
 select:['Ajuste a seleção em Geometria.','Adjust selection under Geometry.','Ajuste la selección en Geometría.','Auswahl unter Geometrie ändern.','Modifica la selezione in Geometria.','Ajustez la sélection dans Géométrie.',"Измените выбор на вкладке «Геометрия»."],
 machine:['Aplique uma máquina com eixo A.','Apply an A-axis machine.','Aplique una máquina con eje A.','Maschine mit A-Achse anwenden.','Applica una macchina con asse A.','Appliquez une machine avec axe A.',"Примените станок с осью A."],
 setup:['Configurar máquina','Set up machine','Configurar máquina','Maschine einrichten','Configura macchina','Configurer la machine',"Настроить станок"],
 mixed:['Use um projeto separado para o Trace cilíndrico.','Use a separate project for cylindrical tracing.','Use un proyecto aparte para el Trace cilíndrico.','Für die Zylindergravur ein eigenes Projekt verwenden.','Usare un progetto separato per la traccia cilindrica.','Utilisez un projet distinct pour le tracé cylindrique.',"Для гравировки по цилиндру используйте отдельный проект."],
 post:["Use um pós com eixo A simultâneo em G93 e remova os fixadores planos.", "Choose a post with simultaneous A-axis motion in G93 and remove planar fixtures.", "Elija un posprocesador con eje A simultáneo en G93 y quite las fijaciones planas.", "Wählen Sie einen Postprozessor für simultane A-Bewegung in G93 und entfernen Sie flache Spannmittel.", "Usare un postprocessor con asse A simultaneo in G93 e rimuovere gli staffaggi piani.", "Choisissez un post-processeur avec axe A simultané en G93 et retirez les bridages plans.","Выберите постпроцессор с одновременным движением по оси A в G93 и удалите плоские крепления."],
 unsafe:['Sem dispositivos cadastrados. Confira a fixação e o curso Z.','No hardware registered. Check workholding and Z travel.','Sin dispositivos registrados. Compruebe la sujeción y el recorrido Z.','Keine Spannmittel hinterlegt. Spannung und Z-Weg prüfen.','Nessuno staffaggio registrato. Verificare serraggio e corsa Z.','Aucun bridage enregistré. Vérifiez le serrage et la course Z.',"Устройства не указаны. Проверьте крепление детали и ход Z."],
 preview:['Prévia no cilindro','Preview on cylinder','Vista sobre cilindro','Zylindervorschau','Anteprima su cilindro','Aperçu sur le cylindre',"Предпросмотр на цилиндре"],
 busy:['Conclua a edição ou o cálculo antes de continuar.','Finish editing or calculating first.','Termine la edición o el cálculo.','Erst Bearbeitung oder Berechnung beenden.','Concludere prima la modifica o il calcolo.','Terminez d’abord la modification ou le calcul.',"Сначала завершите редактирование или расчёт."],
 fontError:['Confira os caracteres e o tamanho do texto.','Check the characters and text size.','Revise los caracteres y el tamaño.','Zeichen und Textgröße prüfen.','Verificare caratteri e dimensioni.','Vérifiez les caractères et la taille du texte.',"Проверьте символы и размер текста."],
 selected:['Traços selecionados','Selected paths','Trazos seleccionados','Ausgewählte Linien','Tratti selezionati','Tracés sélectionnés',"Выбранные траектории"],
 limit:['Até uma volta por operação. Confira o modo G93 e desative o retorno automático de A.','One turn per operation. Verify G93 and disable A rollover.','Una vuelta por operación. Verifique G93 y desactive el reinicio de A.','Eine Umdrehung pro Vorgang. G93 prüfen und A-Rollover deaktivieren.','Un giro per operazione. Verificare G93 e disabilitare il rollover di A.','Un tour par opération. Vérifiez G93 et désactivez le retour automatique de A.',"Один оборот на операцию. Проверьте G93 и отключите сброс угла A после оборота."]
};
const lang=()=>document.documentElement.lang.slice(0,2);
const t=k=>strings[k]?.[['pt','en','es','de','it','fr','ru'].indexOf(lang())]??strings[k]?.[1];
const $=id=>document.getElementById(id);
const wrap=id=>$('wrap-'+id);
const button=k=>'<button type="button" data-wrap="'+k+'" id="wrap-'+k+'"></button>';
const field=k=>'<label><span><span data-wrap="'+k+'"></span> · '+(k==='angle'?'°':'mm')+'</span><input id="wrap-'+k+'" type="number" step="any"></label>';
const keys=['diameter','length','offsetX','angle','clearance'];

export function mountCylinderTrace(kit,host){
 const dlg=document.createElement('dialog');
 dlg.id='wrap-dialog';dlg.setAttribute('data-i18n-skip','');
 dlg.innerHTML='<form><h2 data-wrap="title"></h2><p data-wrap="guide"></p><div class="wrap-actions">'+button('current')+button('open')+
  '<input id="wrap-file" type="file" accept=".dxf,.svg" hidden></div><fieldset><legend data-wrap="lettering"></legend>'+
  '<div class="wrap-type"><input id="wrap-string" maxlength="80" autocomplete="off" value="OFICINA">'+field('height')+'</div>'+
  '<svg id="wrap-letters" width="100%" height="90" viewBox="0 0 460 90" aria-hidden="true"><path fill="none" stroke="#89e8ce" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>'+
  '<p data-wrap="alphabet"></p></fieldset><p id="wrap-error" role="alert"></p><footer>'+button('cancel')+'<button data-wrap="create" id="wrap-create"></button></footer></form>';
 document.body.append(dlg);
 const axes=document.createElement('small'),dims=document.createElement('span');
 axes.id='wrap-axes';axes.textContent='Trace · X + A';
 dims.id='wrap-dims';dims.className='dimensions-item';
 document.querySelector('.workspace-label').append(axes);
 $('viewport-dimensions').append(dims);
 const notes=['orientation','origin','stock'].map(id=>{
  const node=document.createElement('div');
  node.className='rotary-panel wrap-note';node.setAttribute('data-i18n-skip','');
  const heading=document.createElement('strong'),detail=document.createElement('p');
  node.append(heading,detail);
  $('panel-'+id)?.prepend(node);
  return {heading,detail};
 });
 const back=document.createElement('button');
 back.type='button';back.id='wrap-return';back.hidden=true;back.onclick=host.resume;
 $('panel-machine').prepend(back);
 const box=document.createElement('div');
 box.id='wrap-options';box.className='rotary-panel';box.hidden=true;box.setAttribute('data-i18n-skip','');
 box.innerHTML='<label class="wrap-check"><input type="checkbox" id="wrap-on"><strong data-wrap="title"></strong><small>X + A</small></label>'+
  '<div id="wrap-fields"><p data-wrap="center"></p><div class="wrap-grid">'+keys.map(field).join('')+
  '<label class="wrap-check"><input id="wrap-reverse" type="checkbox"><span data-wrap="reverse"></span></label></div>'+
  '<p id="wrap-info"></p><p id="wrap-machine"></p>'+button('setup')+
  '<div class="wrap-actions">'+button('all')+'</div><p id="wrap-selection"></p><p data-wrap="select"></p>'+
  '<label class="wrap-check" id="wrap-toggle"><input type="checkbox" id="wrap-show"><span data-wrap="preview"></span></label>'+
  '<input type="range" id="wrap-view" min="-360" max="360" step="1" value="0" hidden>'+
  '<p data-wrap="limit"></p></div>';
 $('panel-strategy').prepend(box);
 const note=document.createElement('div');
 note.id='wrap-summary';note.className='rotary-panel';note.setAttribute('data-i18n-skip','');note.hidden=true;
 $('program-list').before(note);
 wrap('height').value=10;
 let preview=null,cache=null,activeView=false;
 const surface=kit.mountSurfaceControls(host,{kit,t,refresh,view:togglePreview,angle:a=>{if(preview)preview.angle=a;}});
 const title=f=>f?.mode?surface.tr(f.roughing?f.useRest?'restRough':'rough':f.mode):t('title');
 function textDrawing(){return kit.traceLettering(wrap('string').value,wrap('height').valueAsNumber,t('fontError'));}
 function letters(){
  const path=wrap('letters').firstChild;
  try{
   const segments=host.paths(textDrawing()).flatMap(p=>p.chains.flatMap(c=>c.slice(1).map((b,i)=>({a:c[i],b}))));
   const x=Math.max(...segments.flatMap(s=>[s.a[0],s.b[0]])),y=Math.max(...segments.flatMap(s=>[s.a[1],s.b[1]]));
   const scale=Math.min(424/(x||1),66/(y||1));
   const coord=([u,v])=>[230+(u-x/2)*scale,45-(v-y/2)*scale].join(' ');
   path.setAttribute('d',segments.map(s=>'M'+coord(s.a)+' L'+coord(s.b)).join(' '));
   wrap('error').textContent=x.toFixed(1)+' × '+y.toFixed(1)+' mm';
   wrap('create').disabled=false;
  }catch(e){path.removeAttribute('d');wrap('error').textContent=e.message;wrap('create').disabled=true;}
 }
 function language(){
  for(const n of [box,dlg])for(const item of n.querySelectorAll('[data-wrap]'))item.textContent=t(item.dataset.wrap);
  wrap('string').setAttribute('aria-label',t('lettering'));wrap('view').setAttribute('aria-label',t('angle'));
  surface.language();if(dlg.open)letters();
  refresh();
 }
 function open(){
  const state=host.state();
  if(state.busy)throw Error(t('busy'));
  if(!host.rotaryActionAllowed('trace'))throw Error(t('mixed'));
  if(!host.engine.getPostProcessor(state.post).inverseTime||state.fixtures.length)throw Error(t('post'));
  wrap('current').hidden=!state.model.dxf;
  if(state.model.dxf)wrap('current').textContent=t('current')+' · '+state.model.dxf.name;
  letters();dlg.showModal();
 }
 const choose=async args=>{
  try{dlg.close();await host.accept(args);}
  catch(e){host.message(e.message,'error');}
 };
 wrap('cancel').onclick=()=>dlg.close();
 wrap('open').onclick=()=>{wrap('file').value='';wrap('file').click();};
 wrap('file').onchange=()=>{const f=wrap('file').files[0];if(f)choose({file:f});};
 wrap('current').onclick=()=>choose({});
 dlg.querySelector('form').onsubmit=e=>{e.preventDefault();choose({drawing:textDrawing()});};
 wrap('string').oninput=wrap('height').oninput=letters;
 function read(){
  if(!wrap('on').checked)return;
  return {...Object.fromEntries(keys.map(k=>[k,wrap(k).valueAsNumber])),reverse:wrap('reverse').checked};
 }
 const wrapOf=e=>e.parameters?.cylinderTrace??e.parameters?.rotaryFinish??e.result?.p?.cylinderTrace??e.result?.p?.rotaryFinish;
 const has=entries=>entries.some(wrapOf);
 function clear(){
  surface.clear();preview=null;activeView=false;cache=null;wrap('show').checked=false;wrap('view').hidden=true;
 }
 function fill(c,f){
  clear();surface.fill(f);wrap('on').checked=!!c;
  if(c){
   for(const k of keys)wrap(k).value=c[k];
   wrap('reverse').checked=c.reverse;
  }
  refresh();
 }
 function selectAll(){
  const d=host.state().model.dxf;
  // Branched networks have no single chain order. Preserve the individual
  // source entities and do not cross joints by proximity.
  const byId=host.tracePaths(d).byId;
  host.select([...byId.values()].filter(p=>p.parentId==null||!byId.has(p.parentId)).map(p=>p.id));
 }
 function activate(){
  const {entries,model,machine,post,fixtures}=host.state();
  if(!host.engine.getPostProcessor(post).inverseTime||fixtures.length)throw Error(t('post'));
  if(!model.dxf||entries.some(e=>!wrapOf(e)))throw Error(t('mixed'));
  const dia=machine.rotaryA?.jaws?.gripDiameter??Math.max(40,Math.ceil(model.size[1]/Math.PI));
  const first=wrapOf(entries[0]??{});
  fill({...first??{diameter:dia,length:Math.ceil(model.size[0]+30),clearance:5,reverse:false},offsetX:0,angle:0});
  if(!host.selected().length)selectAll();
  host.invalidate();refresh();
 }
 function refresh(){
  const {operation,model,machine,entries}=host.state();
  box.hidden=operation!=='trace'||!model.dxf;
  const editingFinish=operation==='parallel'&&!!surface.current();
  surface.refresh(editingFinish,preview);
  const stock=(editingFinish&&surface.read())||(!box.hidden&&read())||entries.map(wrapOf).find(Boolean);
  axes.textContent=stock?.mode?'X · Z · A':'Trace · X + A';
  const body=document.body.classList,wasWrapped=body.contains('has-cylinder-trace');
  body.toggle('has-cylinder-trace',!!stock);
  host.setRotaryMode(body.contains('has-rotary')?'indexed':stock?(stock.mode??'trace'):null);
  if((stock||wasWrapped)&&!body.contains('has-rotary')){
   document.querySelector('.workspace-top .machine').firstChild.nodeValue=stock?.mode?'X Z A ':stock?'X + A ':'XYZ ';
  }
  if(stock){
   dims.textContent=stock.diameter>0&&stock.length>0?'Ø'+stock.diameter.toFixed(2)+' × '+stock.length.toFixed(2)+' mm':'—';
  }
  if(stock)for(const {heading,detail} of notes){
   heading.textContent=title(stock)+' · '+dims.textContent;
   detail.textContent=t('center')+' '+(stock?.mode?surface.tr('machineNote'):t('stockNote'));
  }
  back.hidden=!editingFinish&&(box.hidden||!wrap('on').checked);
  if(!back.hidden)back.textContent='← '+title(stock);
  if(box.hidden)return;
  wrap('fields').hidden=!wrap('on').checked;
  wrap('on').disabled=wrap('on').checked&&entries.some(wrapOf);
  if(wrap('fields').hidden)return;
  const c=read(),a=machine.rotaryA;
  const arc=Math.PI*c.diameter;
  const fixed=entries.some(wrapOf)&&(entries.length>1||!host.state().editing);
  for(const k of ['length','diameter','clearance','reverse'])wrap(k).disabled=fixed;
  wrap('info').textContent=arc>0?`X ${model.size[0].toFixed(2)} mm · A ${(360*model.size[1]/arc).toFixed(1)}° (${model.size[1].toFixed(2)} mm) · ${t('span')} ${arc.toFixed(2)} mm`:'—';
  wrap('selection').textContent=t('selected')+' · '+host.selected().length;
  wrap('machine').textContent=a?machine.name+' · A '+a.minAngle+'° … '+a.maxAngle+'° · '+a.maxFeed+' °/min'+(!a.chuck&&!a.tailstock?' · '+t('unsafe'):''):t('machine');
  wrap('machine').classList.toggle('wrap-alert',!a||!a.chuck&&!a.tailstock);
  wrap('setup').hidden=!!a;
  wrap('toggle').hidden=!preview;
 }
 wrap('setup').onclick=host.machine;
 wrap('on').onchange=()=>{
  try{if(wrap('on').checked)activate();else{fill();host.invalidate();}}
  catch(e){fill();host.message(e.message,'error');}
 };
 wrap('all').onclick=()=>{selectAll();host.invalidate();};
 for(const k of [...keys,'reverse'])wrap(k).oninput=()=>{clear();host.invalidate();refresh();};
 function togglePreview(on){
  activeView=!!(on&&preview);surface.toggle(activeView);wrap('show').checked=activeView;wrap('view').hidden=!activeView;
 }
 wrap('show').onchange=()=>{togglePreview(wrap('show').checked);host.draw();};
 wrap('view').oninput=()=>{if(preview){preview.angle=wrap('view').valueAsNumber;host.draw();}};
 function program(rows){
  const {post,fixtures,machine}=host.state();
  if(!host.engine.getPostProcessor(post).inverseTime||fixtures.length)throw Error(t('post'));
  return kit.createCylindricalProgram(rows,machine,kit,host.engine,lang(),post);
 }
 // Provenance is session-local. Projects store parameters, never stock
 // snapshots. Recalculation assigns new identities even to identical paths.
 let calculation=0;
 function prefix(p,id){
  if(!p.rotaryFinish?.useRest)return [];
  const {entries}=host.state(),index=id==null?entries.length:entries.findIndex(e=>e.id===id);
  const rows=entries.slice(0,index);
  if(index<1||!host.ready(rows)||!rows[0].result.p.rotaryFinish?.roughing||
     rows.some(e=>!e.result.rotaryId||!e.result.p.rotaryFinish))throw Error(surface.tr('stock'));
  return rows;
 }
 function context(p,id){
  const rows=prefix(p,id);
  let link;
  if(rows.length&&p.rotaryFinish.roughing){
   const {machine}=host.state(),{diameter,length,clearance}=p.rotaryFinish;
   const config={shape:'cylinder',length,width:diameter,height:diameter,fixtureRadius:0,clearance,degreesPerMinute:machine.rotaryA?.maxFeed};
   const guard=kit.guardRotarySetup(config,machine,kit,k=>kit.rotaryGuardText(k,lang()));
   const lift=Math.max(guard.sweepRadius+clearance,...[...rows.map(e=>e.result.p),p].map(q=>diameter/2+q.safe-q.top));
   link={machine,safeZ:Math.ceil(lift*1000-1e-8)/1000};
  }
  return {link,rotaryId:'radial-'+(++calculation),rotarySources:rows.map(e=>e.result.rotaryId),
   previous:rows.map(({result:{p,paths}})=>({p,paths}))};
 }
 function withStock(row){
  const id=row.id||host.state().editingId;
  return [...prefix(row.result.p,id),row];
 }
 function verify(row,show=false){
  const seq=program(withStock(row));
  if(show){
   preview=kit.createCylindricalPreview({rotaryNC:seq},seq.config,kit,host.engine);
   preview.angle=wrapOf(row).angle;
   if(row.result.p.rotaryFinish)surface.show(row.result.surfaceStats,preview.angle);
   wrap('view').value=preview.angle;
   togglePreview(true);refresh();
  }
  return seq;
 }

 // Only the side bar may reuse a timing summary. Preflight, playback and
 // the post always obtain a fresh sequence with the current machine.
 function timing(rows){
  const s=host.state();
  if(!rows.length||!has(rows)||rows.some(e=>!e.result||e.needsAreaReview))return;
  if(cache&&cache.machine===s.machine&&rows.length===cache.ids.length&&rows.every((e,i)=>cache.ids[i]===e.result&&cache.tools[i]===e.toolNumber)&&cache.post===s.post&&!s.fixtures.length)return cache.info;
  const seq=program(rows),perOperation=rows.map(e=>({id:e.id,duration:0}));
  for(const move of seq.moves)perOperation[move.operationIndex].duration+=move.end-move.start;
  const info={setup:wrapOf(rows[0]),duration:seq.duration,perOperation,safeZ:seq.safeZ,count:seq.moves.length};
  cache={info,machine:s.machine,ids:rows.map(e=>e.result),tools:rows.map(e=>e.toolNumber),post:s.post};
  return info;
 }
 function summary(info,err){
  note.hidden=!info&&!err;
  note.classList.toggle('wrap-alert',!!err);
  note.textContent=err||(!info?'':title(info.setup)+' · G93 · '+t('safe')+' G54 Z+'+info.safeZ.toFixed(3)+' mm · '+host.time(info.duration));
 }
 function hardware(config){
  return kit.createRotaryHardware(config,host.state().machine.rotaryA,null,kit.rotaryFixtureSolids);
 }
 let renderer;
 function frame(play,info){
  if(play.regional)return play.frame(info,hardware(play.config));
  const isPreview=!play.cylindrical||play===preview;
  if(!isPreview)renderer??=kit.createRotaryRenderer(host.engine);
  return kit.cylindricalFrame(play,renderer,{...info,hardware:hardware(play.config),
   showPaths:isPreview?(!play.rotaryFinish||surface.lines()):$('sim-show-paths').checked,...(isPreview?{stock:false,showTool:false}:{})});
 }
 function simulate(target,options){
  return kit.createCylindricalSimulation(target,target.rotaryNC.config,options,kit,host.engine);
 }
 function describe(sim){
  const a=host.state().machine.rotaryA;
  const f=sim.result.operations[0]?.result?.p.rotaryFinish;
  $('sim-scope').textContent=title(f)+' · G93';
  $('sim-note').textContent=(f?surface.tr('machineNote'):t('limit'))+' '+(!a?.chuck&&!a?.tailstock?t('unsafe'):kit.rotaryGuardText('hardware',lang()));
  $('rotary-sim').hidden=false;
  const list=$('rotary-group');
  list.replaceChildren(...sim.result.operations.map((e,i)=>new Option((i+1)+' · '+e.name,i)));
  list.disabled=list.options.length<2;
  $('rotary-sim').querySelector('[data-i="sim"]').textContent=f?surface.tr(f.strategy)+' · '+surface.tr(f.roughing?'accumulated':'caution'):t('guide');
 }
 function resume(){togglePreview(false);}
 language();
 return {open,activate,program,verify,context,withStock,refresh,surface,worker:kit.surfaceWorker,clearFrame:()=>renderer?.clear(),read,fill,clear,has,timing,summary,frame,simulate,describe,resume,language,t,
  preview:()=>activeView?preview:surface.regions.preview()};
}
