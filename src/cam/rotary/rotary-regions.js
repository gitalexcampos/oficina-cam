// Regional editing is loaded with the rotary tools. Angles are measured
// on the part from +Z towards +Y, before the drive direction is applied.
const words={
 aim:['Girar até a região','Rotate to region','Girar a la región','Zum Bereich drehen','Ruota sulla regione','Tourner vers la région',"Повернуть к области","Bölgeye döndür","Obróć do obszaru"],
 border:['Uma fresa menor chega mais perto das bordas. Se houver sobra excessiva, reduza a região ou desbaste novamente.','A smaller cutter reaches closer to the edges. If stock is excessive, narrow the region or rough again.','Una fresa menor llega más cerca del borde. Si sobra demasiado, reduzca la región o vuelva a desbastar.','Ein kleinerer Fräser erreicht mehr Randmaterial. Bei zu viel Aufmaß den Bereich verkleinern oder erneut schruppen.','Una fresa più piccola si avvicina ai bordi. Se resta troppo materiale, riduci la regione o ripeti la sgrossatura.','Une petite fraise s’approche davantage des bords. Si le surplus est excessif, réduisez la zone ou refaites une ébauche.',"Фреза меньшего диаметра подойдёт ближе к краям. Если осталось слишком много материала, сузьте область или повторите черновую обработку.","Daha küçük bir kesici kenarlara daha çok yaklaşır. Çok fazla malzeme kalıyorsa bölgeyi daraltın veya kaba işlemeyi tekrarlayın.","Mniejszy frez dociera bliżej krawędzi. Jeśli pozostaje zbyt dużo materiału, zmniejsz obszar lub ponów obróbkę zgrubną."],
 area:['Área de usinagem','Machining area','Área de mecanizado','Bearbeitungsbereich','Area di lavorazione','Zone d’usinage',"Область обработки","İşleme alanı","Obszar obróbki"],
 whole:['Peça inteira','Entire part','Pieza completa','Ganzes Werkstück','Pezzo intero','Pièce entière',"Вся деталь","Parçanın tamamı","Cała część"],
 regions:['Regiões rotativas','Rotary regions','Regiones rotativas','Rotationsbereiche','Regioni rotative','Régions rotatives',"Области на поворотной оси","Döner işleme bölgeleri","Obszary obrotowe"],
 setup:['Montagem e tarugo','Setup and stock','Montaje y material','Aufspannung und Rohteil','Staffaggio e grezzo','Montage et brut',"Установка и заготовка","Kurulum ve ham parça","Ustawienie i wałek"],
 zone:['Região','Region','Región','Bereich','Regione','Région',"Область","Bölge","Obszar"],
 add:['Adicionar região','Add region','Añadir región','Bereich hinzufügen','Aggiungi regione','Ajouter une région',"Добавить область","Bölge ekle","Dodaj obszar"],
 remove:['Remover região','Remove region','Quitar región','Bereich entfernen','Rimuovi regione','Supprimer la région',"Удалить область","Bölgeyi kaldır","Usuń obszar"],
 fromX:['X inicial','Start X','X inicial','Start X','X iniziale','Début X',"Начало X","Başlangıç X","X początkowe"],
 toX:['X final','End X','X final','Ende X','X finale','Fin X',"Конец X","Bitiş X","X końcowe"],
 start:['A inicial','Start A','A inicial','Start A','A iniziale','Début A',"Начало A","Başlangıç A","A początkowe"],
 span:['Amplitude','Angular span','Amplitud','Winkelbereich','Ampiezza','Amplitude',"Угловой диапазон","Açısal aralık","Zakres kątowy"],
 band:['Faixa de 360°','360° band','Banda de 360°','360°-Band','Fascia a 360°','Bande de 360°',"Пояс 360°","360° bant","Pas 360°"],
 sector:['Setor angular','Angular sector','Sector angular','Winkelsektor','Settore angolare','Secteur angulaire',"Угловой сектор","Açısal sektör","Wycinek kątowy"],
 map:['Cilindro aberto','Unwrapped cylinder','Cilindro desplegado','Zylinderabwicklung','Cilindro sviluppato','Cylindre déroulé',"Развёртка цилиндра","Silindir açınımı","Rozwinięcie walca"],
 mapTip:['Arraste no mapa para ajustar a região ativa.','Drag on the map to adjust the active region.','Arrastre en el mapa para ajustar la región activa.','Zum Ändern des Bereichs auf der Karte ziehen.','Trascina sulla mappa per regolare la regione attiva.','Faites glisser sur la carte pour ajuster la région active.',"Перетащите указатель на карте, чтобы изменить активную область.","Etkin bölgeyi ayarlamak için harita üzerinde sürükleyin.","Przeciągnij na mapie, aby dopasować aktywny obszar."],
 mark:['Marcar na peça','Pick on part','Marcar en la pieza','Am Werkstück wählen','Seleziona sul pezzo','Choisir sur la pièce',"Выбрать на детали","Parça üzerinde seç","Zaznacz na części"],
 cancel:['Cancelar marcação','Cancel picking','Cancelar selección','Auswahl abbrechen','Annulla selezione','Annuler la sélection',"Отменить выбор","Seçimi iptal et","Anuluj zaznaczanie"],
 nextX:['Clique nos dois extremos da faixa em X.','Pick both X limits on the part.','Marque los dos extremos en X.','Beide X-Grenzen am Werkstück wählen.','Seleziona i due estremi X.','Indiquez les deux limites en X.',"Укажите на детали обе границы по X.","Parça üzerinde iki X sınırını da seçin.","Kliknij oba końce pasa w X."],
 nextA:['Clique em dois cantos na peça. Será usado o arco menor.','Pick two corners on the part. The shorter arc is used.','Marque dos esquinas. Se usará el arco menor.','Zwei Ecken wählen. Der kürzere Bogen wird verwendet.','Seleziona due angoli. Verrà usato l’arco più corto.','Indiquez deux coins. L’arc le plus court sera utilisé.',"Укажите два угла области на детали. Будет выбрана короткая дуга.","Parça üzerinde iki köşe seçin. Kısa olan yay kullanılır.","Kliknij dwa narożniki na części. Zostanie użyty krótszy łuk."],
 second:['Selecione o segundo ponto. Esc cancela.','Pick the second point. Esc cancels.','Marque el segundo punto. Esc cancela.','Zweiten Punkt wählen. Esc bricht ab.','Scegli il secondo punto. Esc annulla.','Indiquez le second point. Échap annule.',"Укажите вторую точку. Для отмены нажмите Esc.","İkinci noktayı seçin. İptal etmek için Esc tuşuna basın.","Wybierz drugi punkt. Esc anuluje."],
 miss:['Clique na superfície visível da peça.','Pick the visible surface of the part.','Haga clic en la superficie visible de la pieza.','Sichtbare Werkstückoberfläche anklicken.','Fare clic sulla superficie visibile del pezzo.','Cliquez sur la surface visible de la pièce.',"Выберите видимую поверхность детали.","Parçanın görünen yüzeyini seçin.","Kliknij widoczną powierzchnię części."],
 swap:['Outro arco','Other arc','Otro arco','Gegenbogen','Altro arco','Autre arc',"Другая дуга","Diğer yay","Drugi łuk"],
 fit:['Usar todo o X','Full X range','Todo el eje X','Gesamtes X','Tutto X','Tout X',"Весь диапазон X","Tüm X aralığı","Użyj całego X"],
 limit:['A fresa fica inteira nos limites. Pode sobrar material nas bordas.','The entire cutter stays inside. Stock may remain along the edges.','Toda la fresa queda dentro. Puede quedar material en los bordes.','Der Fräser bleibt vollständig im Bereich. Am Rand kann Material verbleiben.','L’utensile rimane entro i limiti. Può restare materiale sui bordi.','La fraise reste entièrement dans la zone. Les bords peuvent garder de la matière.',"Вся фреза остаётся в пределах области. Вдоль границ может остаться материал.","Kesicinin tamamı bölge içinde kalır. Kenarlarda malzeme kalabilir.","Frez pozostaje w całości w granicach. Przy krawędziach może pozostać materiał."],
 invalid:['Confira os limites em X e a amplitude de A.','Check the X limits and angular span.','Revise los límites de X y la amplitud de A.','X-Grenzen und Winkelbereich prüfen.','Controllare i limiti X e l’ampiezza di A.','Vérifiez les limites X et l’amplitude de A.',"Проверьте границы по X и угловой диапазон.","X sınırlarını ve açısal aralığı kontrol edin.","Sprawdź granice w X i zakres kątowy A."],
 noRoom:['A região precisa ser mais larga que a fresa.','The region must be wider than the cutter.','La región debe ser más ancha que la fresa.','Der Bereich muss breiter als der Fräser sein.','La regione deve essere più larga della fresa.','La région doit être plus large que la fraise.',"Область должна быть шире фрезы.","Bölge kesiciden daha geniş olmalıdır.","Obszar musi być szerszy niż frez."],
 overlap:['Há regiões sobrepostas. Ajuste X ou A.','Regions overlap. Adjust X or A.','Las regiones se solapan. Ajuste X o A.','Bereiche überlappen sich. X oder A anpassen.','Regioni sovrapposte. Regolare X o A.','Les régions se chevauchent. Ajustez X ou A.',"Области перекрываются. Измените X или A.","Bölgeler çakışıyor. X veya A değerini ayarlayın.","Obszary nakładają się. Dopasuj X lub A."],
 space:['Libere espaço reduzindo a região atual.','Reduce the current region to make room.','Reduzca la región actual para dejar espacio.','Aktuellen Bereich verkleinern, um Platz zu schaffen.','Riduci la regione corrente per creare spazio.','Réduisez la région active pour libérer de la place.',"Уменьшите текущую область, чтобы освободить место.","Yer açmak için mevcut bölgeyi küçültün.","Zwolnij miejsce, zmniejszając bieżący obszar."],
 spiral:['A espiral exige 360°. Em setores, use Circular ou Longitudinal.','Spiral needs 360°. For sectors use Circular or Longitudinal.','La espiral requiere 360°. En sectores use Circular o Longitudinal.','Spirale braucht 360°. Für Sektoren Kreis- oder Längsbahnen wählen.','La spirale richiede 360°. Nei settori usare Circolare o Longitudinale.','La spirale exige 360°. En secteur, utilisez Circulaire ou Longitudinale.',"Для спирали нужно 360°. Для секторов выберите круговые или продольные проходы.","Spiral için 360° gerekir. Sektörlerde Dairesel veya Boyuna seçeneğini kullanın.","Spirala wymaga 360°. Dla wycinków użyj strategii Obwodowa lub Wzdłużna."],
 circle:['Usar circular','Use circular','Usar circular','Kreisbahnen wählen','Usa circolare','Utiliser circulaire',"Круговые проходы","Dairesel kullan","Użyj obwodowej"],
 center:['Centro da fresa','Cutter center','Centro de la fresa','Fräsermitte','Centro fresa','Centre de la fraise',"Центр фрезы","Kesici merkezi","Środek frezu"],
 applying:['Preparando superfície…','Preparing surface…','Preparando superficie…','Oberfläche wird vorbereitet…','Preparazione superficie…','Préparation de la surface…',"Подготовка поверхности…","Yüzey hazırlanıyor…","Przygotowywanie powierzchni…"],
 coarse:['Sem WebGL, o destaque é aproximado por triângulo. Confira os limites no mapa.','Without WebGL, highlighting is approximate per triangle. Check the limits on the map.','Sin WebGL, el resaltado es aproximado por triángulo. Compruebe los límites en el mapa.','Ohne WebGL ist die Markierung pro Dreieck angenähert. Grenzen auf der Karte prüfen.','Senza WebGL, evidenziazione approssimata per triangolo. Verifica i limiti sulla mappa.','Sans WebGL, le surlignage est approximatif par triangle. Vérifiez les limites sur la carte.',"Без WebGL подсветка приблизительна и выполняется по треугольникам. Проверьте границы на карте.","WebGL olmadan vurgulama üçgen bazında yaklaşık olarak yapılır. Haritadaki sınırları kontrol edin.","Bez WebGL wyróżnienie jest przybliżone do trójkątów. Sprawdź granice na mapie."],
 failed:['Prévia indisponível. Confira a montagem.','Preview unavailable. Check the setup.','Vista previa no disponible. Revise el montaje.','Vorschau nicht verfügbar. Aufspannung prüfen.','Anteprima non disponibile. Verifica il montaggio.','Aperçu indisponible. Vérifiez le montage.',"Предпросмотр недоступен. Проверьте установку.","Önizleme kullanılamıyor. Kurulumu kontrol edin.","Podgląd niedostępny. Sprawdź ustawienie."],
};
const rad=Math.PI/180;
const wrap=a=>((a+180)%360+360)%360-180;
const round=x=>Math.round(x*1000)/1000;
const finite=Number.isFinite;
const band=r=>r.span===360;
const legal=r=>r&&[r.x0,r.x1,r.a0,r.span].every(finite)&&r.x1>r.x0&&r.span>0&&r.span<=360&&Math.abs(r.a0)<=360;
const overlaps=(u,v)=>Math.min(u.x1,v.x1)-Math.max(u.x0,v.x0)>1e-8&&
 Math.abs(wrap(u.a0+u.span/2-v.a0-v.span/2))<(u.span+v.span)/2-1e-8;
const selected=(r,x,a)=>x>=r.x0&&x<=r.x1&&(band(r)||Math.abs(wrap(a-r.a0-r.span/2))<=r.span/2);

// Keep the highlighted boundary independent of triangle size. The shader
// evaluates X and polar angle per visible pixel on the original mesh.
function selectionTint(){
 return {
  uniforms:'uniform vec4 uRegion[16]; uniform vec4 uOrigin; uniform int uActive;',
  paint:`
   vec3 pos=vSource-uOrigin.xyz;
   float angle=atan(pos.y,pos.z)+uOrigin.w;
   for(int i=0;i<16;i++){
    vec4 box=uRegion[i];
    float xEdge=min(pos.x-box.x,box.y-pos.x);
    if(box.w>0.0 && xEdge>=0.0){
     float aEdge=box.w-abs(mod(angle-box.z+3.14159265,6.28318531)-3.14159265);
     if(aEdge>=-0.000001){
      float edge=box.w>=3.14159?xEdge:min(xEdge,aEdge*length(pos.yz));
      vec3 fill=i==uActive?vec3(.16,.86,.72):vec3(.25,.64,.97);
      color=mix(color,fill*(.5+.55*diffuse),.83);
      if(edge<.16)color=mix(color,vec3(.81,1.,.98),.86);
     }
    }
   }`,
  bind(gl,program){
   gl.uniform4fv(gl.getUniformLocation(program,'uOrigin'),this.origin);
   gl.uniform4fv(gl.getUniformLocation(program,'uRegion[0]'),this.windows);
   gl.uniform1i(gl.getUniformLocation(program,'uActive'),this.active);
  }
 };
}
function coordinates(p,origin){
 return {x:p[0]-origin[0],a:wrap((Math.atan2(p[1]-origin[1],p[2]-origin[2])+origin[3])/rad)};
}
function drawStockEnds(ctx,project,origin,f,x){
 // Indicate the registered blank past the two end faces. Drawing a
 // ghost outline keeps the actual target visible for point picking.
 ctx.save();ctx.strokeStyle='#85b7ce88';ctx.lineWidth=1;ctx.setLineDash([4,4]);
 const point=(u,theta)=>project([u+origin[0],origin[1]+f.diameter/2*Math.sin(theta),origin[2]+f.diameter/2*Math.cos(theta)]);
 for(const side of [-1,1]){
  const end=side*f.length/2,edge=f.offsetX+side*x/2;
  if((end-edge)*side<.01)continue;
  ctx.beginPath();
  for(const u of [end,edge])for(let i=0;i<=64;i++){
   const [h,k]=point(u,i*Math.PI/32);if(i)ctx.lineTo(h,k);else ctx.moveTo(h,k);
  }
  for(let i=0;i<8;i++){
   const theta=i*Math.PI/4;
   const [h,k]=point(edge,theta),[l,m]=point(end,theta);
   ctx.moveTo(h,k);ctx.lineTo(l,m);
  }
  ctx.stroke();
 }
 ctx.restore();
}
function regionScene(host,kit,notify){
 const tint=selectionTint();
 let painter,job,cache,projection,coarse=false;
 function clear(){
  job?.terminate();job=null;cache=projection=null;
  painter?.clear();coarse=false;
 }
 // Heightmaps use precisely the seam treatment and tessellation of the
 // contact solver. Do not build a second mesh for an ordinary solid.
 function mapped(model,f){
  const key=[f.diameter,f.depth,f.angle,f.offsetX,f.tolerance].join('/');
  if(cache?.source===model&&key===cache.key)return cache.mesh;
  clear();
  cache={key,source:model};
  const worker=kit.surfaceWorker();
  job=worker;
  const finish=data=>{
   worker.terminate();
   if(job!==worker)return;
   job=null;
   if(data.surface){
    const triangles=[],v=data.surface;
    for(let i=0;i<v.length;i+=9)triangles.push(v.subarray(i,i+9));
    cache.mesh={size:[model.size[0],f.diameter,f.diameter],triangles};
   }
   notify(cache.mesh?null:'failed');host.draw();
  };
  worker.onmessage=e=>finish(e.data);worker.onerror=()=>finish({});
  notify('applying');
  worker.postMessage({regionalPreview:true,model,p:{rotaryFinish:f},context:{lang:document.documentElement.lang.slice(0,2)}});
 }
 function create(f,model,active,first,focus){
  if(![f.diameter,f.length,f.offsetX,f.offsetY,f.offsetZ,f.angle,f.tolerance,f.depth].every(finite)||
   f.length<=0||f.diameter<=0||f.depth<=0||f.tolerance<.004){projection=null;return null;}
  const wrapped=f.mode==='relief';
  const mesh=wrapped?mapped(model,f):model;
  if(!mesh)return null;
  const [x,y,z]=model.size;
  const origin=wrapped?[0,0,0,0]:[x/2-f.offsetX,y/2+f.offsetY,-z/2+f.offsetZ,f.angle*rad];
  const config={shape:'cylinder',length:f.length,width:f.diameter,height:f.diameter,reverse:f.reverse};
  const view={angle:(f.reverse?-1:1)*origin[3]/rad,model:mesh,setup:{originX:origin[0],originY:origin[1],originZValue:origin[2]}};
  const r=f.regions[active],a=focus&&legal(r)?wrap(r.a0+r.span/2):0;
  return {regional:true,cylindrical:true,config,view,angle:(f.reverse?-a:a),rotation:a*rad,kind:'ready',result:{origin:{position:[0,0,0]}},
   frame(info,hardware){
    return kit.indexedFrame(this,view,null,{...info,hardware,stock:false,showTool:false,limits:null,paths(){},
     drawModel:(mesh,project)=>{
      const {ctx,W,H}=info;
      projection={mesh,project,origin};
      drawStockEnds(ctx,project,origin,f,x);
      painter??=host.createModelRenderer({tint,onRestore:host.draw});
      tint.windows=new Float32Array(64);tint.origin=origin;tint.active=active;
      for(const [i,r] of f.regions.entries())if(legal(r))tint.windows.set([r.x0,r.x1,(r.a0+r.span/2)*rad,r.span*rad/2],4*i);
      const fallback=!painter.draw(ctx,mesh,project,W,H);
      if(fallback!==coarse){coarse=fallback;notify(coarse?'coarse':null);}
      if(fallback){
       const selection=new Set();
       mesh.triangles.forEach((t,i)=>{
        const p=coordinates([0,1,2].map(k=>(t[k]+t[k+3]+t[k+6])/3),origin);
        if(f.regions.some(r=>legal(r)&&selected(r,p.x,p.a)))selection.add(i);
       });
       info.drawModel(mesh,project,selection);
      }
      if(first){
       const p=project(first.point);
       ctx.save();ctx.beginPath();ctx.arc(p[0],p[1],5,0,2*Math.PI);ctx.fillStyle='#ffc66e';ctx.fill();
       ctx.lineWidth=2;ctx.strokeStyle='#152b38';ctx.stroke();ctx.restore();
      }
     }});
   }};
 }
 function hit(x,y){
  if(!projection)return;
  const {mesh,project,origin}=projection;
  const p=host.visibleMeshHitAt(x,y,mesh,project)?.point;
  if(p)return {...coordinates(p,origin),point:p};
 }
 return {clear,create,hit};
}

export function mountRotaryRegions(host,kit,panel,settings){
 const $=k=>document.getElementById('rr-'+k);
 const axes=()=>kit.rotaryPanelFrame(host.machineAxis());
 const tr=k=>axes().label(k,words[k][['pt','en','es','de','it','fr','ru','tr','pl'].indexOf(document.documentElement.lang.slice(0,2))]??words[k][1]);
 const number=v=>Number(v.toFixed(3)).toLocaleString(document.documentElement.lang||'en',{maximumFractionDigits:3,useGrouping:false});
 const field=(id,key,unit)=>'<label><span><span data-rr="'+key+'"></span> · '+unit+'</span><input id="rr-'+id+'" type="number" step="any" required></label>';
 const button=(id,key)=>'<button type="button" id="rr-'+id+'" data-rr="'+key+'"></button>';
 const options=ks=>ks.map(k=>'<option value="'+k+'" data-rr="'+k+'"></option>').join('');
 panel.innerHTML='<label class="rr-mode"><span data-rr="area"></span><select id="rr-mode">'+options(['whole','regions'])+'</select></label>'+
  '<div id="rr-editor" hidden>'+
  '<div class="rr-row"><select id="rr-list"></select><button type="button" id="rr-add">+</button><button type="button" id="rr-remove">−</button></div>'+
  '<div class="rr-row"><select id="rr-shape">'+options(['band','sector'])+'</select>'+button('pick','mark')+'</div>'+
  '<p id="rr-gesture" role="status" hidden></p>'+
  '<div class="rf-grid">'+field('x0','fromX','mm')+field('x1','toX','mm')+field('a0','start','°')+field('span','span','°')+'</div>'+
  '<div class="rr-row rr-actions">'+button('fit','fit')+button('aim','aim')+button('swap','swap')+'</div>'+
  '<p id="rr-warning" class="rf-alert" role="status"></p>'+button('circle','circle')+
  '<div class="rr-row rr-caption"><span data-rr="map"></span><b id="rr-output"></b></div>'+
  '<svg id="rr-map" viewBox="0 0 300 142" role="img" xmlns="http://www.w3.org/2000/svg"></svg>'+
  '<p id="rr-help"></p>'+
  '<p id="rr-center"></p><p data-rr="limit"></p></div>';
 const keys=['x0','x1','a0','span'];
 let enabled=false,rows=[],idx=0,pickMode=false,first=null,drag=null,info,notice,busyNote,focus=false;
 const scene=regionScene(host,kit,msg=>{busyNote=msg;messages();});
 const range=()=>{
  const half=host.state().model.size[0]/2,x=Number(document.getElementById('finish-offsetX').value)||0;
  return [Math.ceil((x-half)*1e3-1e-7)/1e3,Math.floor((x+half)*1e3+1e-7)/1e3];
 };
 function initial(){
  const [l,h]=range();
  return {x0:round(l+(h-l)*.2),x1:round(h-(h-l)*.2),a0:0,span:360};
 }
 function issue(f,diameter){
  if(!f.regions)return;
  const l=f.offsetX-host.state().model.size[0]/2,h=2*f.offsetX-l;
  const field=id=>document.getElementById(id).valueAsNumber;
  const d=diameter??(document.getElementById('tool').value==='tapered-ball'
   ?2*host.engine.cutterProfile({tool:'tapered-ball',diameter:field('diameter'),flute:field('flute'),taperAngle:field('taperAngle')}).radius
   :field('diameter'));
  for(const [i,r] of f.regions.entries()){
   if(!legal(r)||r.x0<l-1e-7||r.x1>h+1e-7||r.x0< -f.length/2||r.x1>f.length/2)return 'invalid';
   if(f.regions.slice(0,i).some(v=>overlaps(v,r)))return 'overlap';
   if(r.x1-r.x0<d+.001-1e-8||r.span*rad<=2*Math.atan2(d,f.diameter))return 'noRoom';
  }
  if(f.strategy==='spiral'&&f.regions.some(r=>!band(r)))return 'spiral';
 }
 function messages(){
  if(!enabled)return;
  const r=rows[idx],f=settings.read(),problem=issue(f);
  const msg=notice||busyNote||problem;
  $('warning').hidden=!msg;$('warning').textContent=msg?tr(msg):'';
  $('circle').hidden=problem!=='spiral';
  $('gesture').hidden=!pickMode;
  $('gesture').textContent=pickMode?tr(first?'second':band(r)?'nextX':'nextA'):'';
  $('help').textContent=tr('mapTip');
  $('aim').hidden=band(r);$('aim').textContent=focus?axes().angle+' 0°':tr('aim');
  $('pick').textContent=tr(pickMode?'cancel':'mark');
  $('pick').setAttribute('aria-pressed',String(pickMode));
  $('output').textContent=legal(r)?axes().angle+' '+(band(r)?'360°':number(r.a0)+'° → '+number(((r.a0+r.span)%360+360)%360)+'°'):'';
  const cut=info?.regions?.[idx];
  $('center').hidden=!cut;
  $('center').textContent=cut?tr('center')+' · '+axes().longitudinal+' '+number(cut.centerX0)+' … '+number(cut.centerX1)+' mm'+
   (band(r)?'':' · '+axes().angle+' '+number(cut.centerA0)+'° … '+number(cut.centerA1)+'°'):'';
 }
 function renderMap(temp){
  if(!enabled)return;
  const [low,high]=range(),svg=$('map');
  if(!finite(low)||!(high>low)){svg.replaceChildren();return;}
  const left=35,right=291,top=9,bottom=120;
  const x=v=>left+(v-low)/(high-low)*(right-left);
  const y=a=>top+(180-a)*(bottom-top)/360;
  const label=(u,v,s,anchor='end')=>'<text x="'+u+'" y="'+v+'" text-anchor="'+anchor+'">'+s+'</text>';
  let html='<rect x="35" y="9" width="256" height="111" fill="#102029" stroke="#526b7a"/>';
  for(const a of [180,90,0,-90,-180]){
   html+=label(30,y(a)+3,a+'°')+'<path d="M35 '+y(a)+'H291" stroke="'+(a===0?'#8dabb9':'#39505e')+'" stroke-dasharray="3 3"/>';
  }
  for(let i=0;i<=4;i++){
   const v=low+(high-low)*i/4;
   html+='<path d="M'+x(v)+' 9V120" stroke="#405664"/>'+label(x(v),135,number(v),i===0?'start':i===4?'end':'middle');
  }
  for(let i=0;i<rows.length;i++){
   const r=i===idx&&temp?temp:rows[i];
   if(!legal(r))continue;
   const l=Math.max(left,x(r.x0)),h=Math.min(right,x(r.x1));
   if(l>=h)continue;
   const a0=band(r)?-180:wrap(r.a0);
   for(const a of [a0,a0-360]){
    const from=y(Math.min(180,a+r.span)),to=y(Math.max(-180,a));
    if(to<=from)continue;
    const color=i===idx?'#63e2c3':'#6eb2ff';
    html+='<rect x="'+l+'" y="'+from+'" width="'+(h-l)+'" height="'+(to-from)+'" fill="'+color+'" fill-opacity=".28" stroke="'+color+'" stroke-width="1.5"/>';
    if(h-l>17&&to-from>14)html+=label((l+h)/2,(from+to)/2+3,i+1,'middle');
   }
  }
  svg.innerHTML=html;
 }
 function update(){
  if(!enabled)return;
  const r=rows[idx];
  $('list').replaceChildren(...rows.map((r,i)=>new Option(tr('zone')+' '+(i+1)+'  ·  '+(legal(r)?number(r.x0)+' … '+number(r.x1)+' mm  /  '+number(r.span)+'°':'—'),String(i))));
  $('list').value=String(idx);
  $('shape').value=band(r)?'band':'sector';
  for(const k of ['a0','span'])$(k).closest('label').hidden=band(r);
  $('swap').hidden=band(r);$('add').disabled=rows.length>=16;
  $('remove').disabled=rows.length<2;
  messages();renderMap();
 }
 function write(){
  $('mode').value=enabled?'regions':'whole';$('editor').hidden=!enabled;
  if(enabled)for(const k of keys)$(k).value=finite(rows[idx][k])?rows[idx][k]:'';
  update();
 }
 function stop(){
  if(!pickMode&&!drag)return;
  pickMode=false;first=drag=null;notice=null;
  document.getElementById('view').classList.remove('rr-picking');
  if(enabled)update();
 }
 function change(writeInputs=true){
  stop();notice=info=null;
  if(writeInputs)write();else update();
  host.invalidate();
 }
 function fill(f){
  stop();scene.clear();info=busyNote=notice=null;focus=false;
  enabled=!!f?.regions;rows=enabled?f.regions.map(r=>({...r})):[];idx=0;
  settings.setup.open=!enabled;
  write();
 }
 function pick(x,y){
  const point=scene.hit(x,y);
  if(!point){notice='miss';messages();return;}
  notice=null;
  if(!first){first=point;messages();host.draw();return;}
  const r=rows[idx],delta=wrap(point.a-first.a);
  const next=bounds(first,point);
  if(!band(r)){
   next.a0=round(delta<0?point.a:first.a);next.span=round(Math.abs(delta));
  }
  if(!legal(next)){notice='invalid';messages();return;}
  rows[idx]=next;change();
 }
 function bounds(a,b){
  const [l,h]=range();
  const x0=Math.max(l,round(Math.min(a.x,b.x))),x1=Math.min(h,round(Math.max(a.x,b.x)));
  return band(rows[idx])?{x0,x1,a0:0,span:360}:{x0,x1,a0:round(Math.min(a.a,b.a)),span:round(Math.abs(b.a-a.a))};
 }
 function pointer(e){
  const r=$('map').getBoundingClientRect(),[l,h]=range();
  const frac=(n,offset,size)=>Math.max(0,Math.min(1,(n-offset)/size));
  return {x:l+(h-l)*frac(300*(e.clientX-r.left)/r.width,35,256),
   a:180-360*frac(142*(e.clientY-r.top)/r.height,9,111)};
 }
 function add(){
  // Prefer a free axial band. If all X intervals overlap existing selections,
  // look for a free sector in the same axial interval as the active one.
  const [l,h]=range();
  const xs=[l,h,...rows.flatMap(r=>[r.x0,r.x1])].sort((a,b)=>a-b);
  const gaps=xs.slice(1).map((x1,i)=>({x0:xs[i],x1,a0:0,span:360})).filter(r=>legal(r)&&!rows.some(v=>overlaps(v,r)));
  const r=rows[idx],angles=[-180,180,...rows.flatMap(v=>[wrap(v.a0),wrap(v.a0+v.span)])].sort((a,b)=>a-b);
  for(let i=1;i<angles.length;i++){
   const q={x0:r.x0,x1:r.x1,a0:round(angles[i-1]),span:round(angles[i]-angles[i-1])};
   if(legal(q)&&!rows.some(v=>overlaps(v,q)))gaps.push(q);
  }
  const area=r=>(r.x1-r.x0)*r.span;
  const best=gaps.sort((a,b)=>area(b)-area(a))[0];
  if(!best){notice='space';messages();return;}
  idx=rows.push(best)-1;change();
 }
 $('mode').onchange=()=>{
  enabled=$('mode').value==='regions';
  if(enabled&&!rows.length)rows=[initial()];
  if(!enabled){scene.clear();busyNote=null;}
  settings.setup.open=!enabled;change();
 };
 $('list').onchange=()=>{stop();settings.edit();idx=+$('list').value;notice=null;write();host.draw();};
 $('shape').onchange=()=>{
  const full=$('shape').value==='band';
  Object.assign(rows[idx],full?{a0:0,span:360}:{a0:-60,span:120});change();
 };
 $('add').onclick=add;
 $('remove').onclick=()=>{if(rows.length>1){rows.splice(idx,1);idx=Math.min(rows.length-1,idx);change();}};
 $('fit').onclick=()=>{const [x0,x1]=range();Object.assign(rows[idx],{x0,x1});change();};
 $('swap').onclick=()=>{
  const r=rows[idx];if(!legal(r)||band(r))return;
  Object.assign(r,{a0:round(wrap(r.a0+r.span)),span:round(360-r.span)});change();
 };
 $('circle').onclick=()=>{
  const select=document.getElementById('finish-strategy');
  select.value='circular';select.dispatchEvent(new Event('input',{bubbles:true}));
 };
 $('aim').onclick=()=>{settings.edit();focus=!focus;messages();host.draw();};
 $('pick').onclick=()=>{
  settings.edit();
  if(pickMode)stop();
  else{notice=null;pickMode=true;first=null;document.getElementById('view').classList.add('rr-picking');messages();}
  host.draw();
 };
 for(const k of keys)$(k).oninput=()=>{rows[idx][k]=$(k).valueAsNumber;change(false);};
 $('map').onpointerdown=e=>{
  if(e.button!==0||drag)return;
  stop();drag={start:pointer(e),id:e.pointerId,x:e.clientX,y:e.clientY};
  $('map').setPointerCapture(e.pointerId);e.preventDefault();
 };
 $('map').onpointermove=e=>{if(drag?.id===e.pointerId)renderMap(bounds(drag.start,pointer(e)));};
 $('map').onpointerup=e=>{
  if(drag?.id!==e.pointerId)return;
  const pt=pointer(e),q=bounds(drag.start,pt),click=Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<4;
  drag=null;
  if(click){
   const n=rows.findIndex(r=>selected(r,pt.x,pt.a));
   if(n!==-1){settings.edit();idx=n;notice=null;write();host.draw();}
   renderMap();return;
  }
  if(!legal(q)){notice='invalid';update();return;}
  rows[idx]=q;change();
 };
 $('map').onpointercancel=$('map').onlostpointercapture=()=>{if(drag){drag=null;renderMap();}};
 document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&(pickMode||drag)){
   e.preventDefault();e.stopImmediatePropagation();stop();host.draw();
  }
 },true);
 function language(){
  for(const e of panel.querySelectorAll('[data-rr]'))e.textContent=tr(e.dataset.rr);
  for(const k of ['add','remove','list','shape','map']){
   const text=tr(k==='list'?'zone':k==='shape'?'area':k);
   $(k).setAttribute('aria-label',text);$(k).title=text;
  }
  update();
 }
 function preview(){
  const {model,operation}=host.state();
  if(!enabled||operation!=='parallel'||!model||!settings.active())return null;
  return scene.create(settings.read(),model,idx,first,focus);
 }
 return {drawStockEnds,read:()=>enabled?rows.map(r=>({...r})):undefined,fill,preview,pick,stop,language,tr,
  picking:()=>pickMode&&enabled&&!!panel.offsetParent,show:s=>{info=s;update();},
  refresh:()=>{if(enabled)update();},
  validate:(f,d)=>{const err=issue(f,d);if(err)throw Error(tr(err));}};
}
