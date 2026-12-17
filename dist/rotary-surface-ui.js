// Optional relief and finishing controls. Model import, tools, persistence,
// progress, cancellation, workholding and the post stay in the same CAM flow.
const words={
 relief:['Relevo cilíndrico','Cylindrical relief','Relieve cilíndrico','Zylinderrelief','Rilievo cilindrico','Relief cylindrique'],
 model:['Acabamento rotativo contínuo','Continuous rotary finishing','Acabado rotativo continuo','Kontinuierliches Rotationsschlichten','Finitura rotativa continua','Finition rotative continue'],
 strategy:['Estratégia','Strategy','Estrategia','Strategie','Strategia','Stratégie'],
 longitudinal:['Longitudinal','Longitudinal','Longitudinal','Längs','Longitudinale','Longitudinale'],
 circular:['Circular','Circular','Circular','Kreisförmig','Circolare','Circulaire'],
 spiral:['Espiral contínua','Continuous spiral','Espiral continua','Durchgehende Spirale','Spirale continua','Spirale continue'],
 step:['Passo máximo','Maximum step','Paso máximo','Max. Abstand','Passo massimo','Pas maximal'],
 scallop:['Crista alvo','Target cusp','Cresta objetivo','Ziel-Rautiefe','Cresta obiettivo','Crête cible'],
 tolerance:['Tolerância','Tolerance','Tolerancia','Toleranz','Tolleranza','Tolérance'],
 depth:['Altura radial','Radial height','Altura radial','Radiale Höhe','Altezza radiale','Hauteur radiale'],
 offsetY:['Eixo ΔY','Axis ΔY','Eje ΔY','Achse ΔY','Asse ΔY','Axe ΔY'],
 offsetZ:['Eixo ΔZ','Axis ΔZ','Eje ΔZ','Achse ΔZ','Asse ΔZ','Axe ΔZ'],
 angle:['Fase angular','Angular phase','Fase angular','Winkellage','Fase angolare','Phase angulaire'],
 openModel:['Abrir modelo 3D','Open 3D model','Abrir modelo 3D','3D-Modell öffnen','Apri modello 3D','Ouvrir un modèle 3D'],
 openImage:['Abrir mapa de altura','Open height map','Abrir mapa de altura','Höhenkarte öffnen','Apri mappa di altezza','Ouvrir une carte de hauteur'],
 current:['Usar peça atual','Use current part','Usar pieza actual','Aktuelles Teil verwenden','Usa pezzo attuale','Utiliser la pièce actuelle'],
 sourceRelief:['Importe um PNG ou JPG em Relevo 3D. A largura ocupa X e a altura da imagem cobre uma volta completa.','Import a PNG or JPG in 3D Relief. Width runs along X and the image height wraps one full turn.','Importe un PNG o JPG en Relieve 3D. El ancho sigue X y la altura cubre una vuelta.','PNG oder JPG als 3D-Relief laden. Breite entlang X, Höhe über eine Umdrehung.','Importa PNG o JPG in Rilievo 3D. Larghezza su X e altezza su un giro.','Importez un PNG ou JPG en relief 3D. Largeur selon X et hauteur sur un tour.'],
 sourceModel:['Use uma peça única com o comprimento em X. Antes de criar a operação, ajuste a orientação em Configuração.','Use one part with its length along X. Set its orientation in Setup before creating the operation.','Use una pieza alineada con X. Ajuste la orientación en Configuración antes de crear la operación.','Ein Werkstück entlang X verwenden. Ausrichtung vor der Bearbeitung im Setup festlegen.','Usa un solo pezzo lungo X. Imposta l’orientamento prima di creare l’operazione.','Utilisez une pièce dans l’axe X. Réglez son orientation avant de créer l’opération.'],
 assembly:['Use um projeto separado com uma peça e uma montagem cilíndrica.','Use a separate project with one part and one cylindrical setup.','Use un proyecto separado con una pieza y un montaje cilíndrico.','Separates Projekt mit einem Teil und einer Zylinderaufspannung verwenden.','Usa un progetto separato con un pezzo e un montaggio cilindrico.','Utilisez un projet distinct avec une pièce et un montage cylindrique.'],
 prepare:['Confirme que a peça está pré-desbastada.','Confirm that the stock is pre-roughed.','Confirme que la pieza está desbastada.','Vorgeschrupptes Werkstück bestätigen.','Conferma che il pezzo è sgrossato.','Confirmez que la pièce est ébauchée.'],
 prepared:['Peça preparada para acabamento','Stock prepared for finishing','Pieza preparada para acabado','Werkstück vorgeschruppt','Pezzo pronto per la finitura','Pièce prête pour la finition'],
 caution:['Uma única camada. Confira o sobremetal antes de cortar. A simulação parte do cilindro cheio.','Single layer. Verify stock allowance before cutting. Simulation starts with a solid cylinder.','Una capa. Compruebe el sobremetal. La simulación parte del cilindro macizo.','Eine Lage. Aufmaß prüfen. Simulation startet mit einem Vollzylinder.','Uno strato. Verifica il sovrametallo. Simulazione da cilindro pieno.','Une couche. Vérifiez la surépaisseur. Simulation sur cylindre plein.'],
 toolOnly:['Selecione uma fresa esférica na aba Ferramenta.','Select a ball end mill on the Tool tab.','Seleccione una fresa esférica en Herramienta.','Kugelfräser unter Werkzeug wählen.','Seleziona una fresa sferica nella scheda Utensile.','Choisissez une fraise boule dans Outil.'],
 drive:['A espiral exige A contínuo na máquina e ângulos acumulados sem retorno automático.','Spiral requires continuous A and accumulated angles without rollover.','La espiral requiere A continuo y ángulos acumulados sin reinicio.','Spirale erfordert endlose A-Achse und fortlaufende Winkel ohne Rücklauf.','La spirale richiede asse A continuo e angoli cumulativi senza ritorno.','La spirale exige A continu et des angles cumulés sans retour automatique.'],
 cuts:['Somente a superfície externa acessível à esfera. Reentrâncias podem reter material.','Only exterior surfaces accessible to the ball. Undercuts can retain stock.','Solo el exterior accesible a la esfera. Puede quedar material en entrantes.','Nur für den Kugelfräser erreichbare Außenflächen. Hinterschnitte bleiben ggf. stehen.','Solo l’esterno accessibile alla sfera. I sottosquadri possono trattenere materiale.','Extérieur accessible à la fraise boule. Les contre-dépouilles peuvent garder de la matière.'],
 height:['O ponto mais alto fica no raio externo. A base plana é ignorada. Confira a emenda entre o topo e a base da imagem.','The highest point is on the outer radius. The flat base is ignored. Check the top-to-bottom image seam.','El punto más alto queda en el radio exterior. Se ignora la base plana. Revise la unión de los bordes.','Höchster Punkt auf Außenradius. Flacher Sockel entfällt. Bildnaht oben und unten prüfen.','Il punto più alto è sul raggio esterno. Base piana ignorata. Controlla la giunzione dei bordi.','Point haut sur le rayon externe. Base plane ignorée. Vérifiez la jonction haut-bas.'],
 seam:['Emenda ajustada. Confira os detalhes junto à junção.','Seam adjusted. Inspect details at the join.','Unión ajustada. Revise los detalles.','Naht angepasst. Details prüfen.','Giunzione adattata. Controlla i dettagli.','Raccord ajusté. Vérifiez les détails.'],
 lines:['Mostrar passadas','Show passes','Mostrar pasadas','Bahnen anzeigen','Mostra passate','Afficher les passes'],
 spacing:['Passo calculado','Calculated step','Paso calculado','Berechneter Abstand','Passo calcolato','Pas calculé'],
 pathInfo:['A crista define o passo nominal da esfera. A inclinação e a tolerância também afetam o acabamento.','Cusp sets nominal ball stepover. Slope and tolerance also affect the finish.','La cresta fija el paso nominal. Pendiente y tolerancia también influyen.','Rautiefe bestimmt den Nennabstand. Neigung und Toleranz beeinflussen die Oberfläche.','La cresta imposta il passo nominale. Inclinazione e tolleranza influenzano la finitura.','La crête donne le pas nominal. Pente et tolérance influencent la finition.'],
 working:['Calculando contato da esfera…','Calculating ball contact…','Calculando contacto esférico…','Kugelkontakt wird berechnet…','Calcolo del contatto sferico…','Calcul du contact de la fraise boule…'],
 machineNote:['Confira G93, curso Z, sentido físico de A e a fixação.','Check G93, Z travel, A direction and workholding.','Revise G93, carrera Z, sentido de A y sujeción.','G93, Z-Verfahrweg, A-Richtung und Spannung prüfen.','Verifica G93, corsa Z, direzione A e staffaggio.','Vérifiez G93, course Z, sens de A et bridage.']
};
export function mountSurfaceControls(host,api){
 const $=id=>document.getElementById(id), get=k=>$('finish-'+k);
 const tr=k=>words[k]?.[['pt','en','es','de','it','fr'].indexOf(document.documentElement.lang.slice(0,2))]??words[k]?.[1]??api.t(k);
 const label=k=>'<span data-rf="'+k+'"></span>';
 const number=k=>'<label><span>'+label(k)+' · '+(k==='angle'?'°':'mm')+'</span><input id="finish-'+k+'" type="number" step="any" required></label>';
 const checkbox=k=>'<label class="rf-check"><input type="checkbox" id="finish-'+k+'">'+label(k)+'</label>';
 const grid=keys=>'<div class="rf-grid">'+keys.map(number).join('')+'</div>';
 const section=(tab,html)=>{
  const n=document.createElement('div');n.className='rotary-panel rf-panel';n.hidden=true;n.setAttribute('data-i18n-skip','');n.innerHTML=html;
  $('panel-'+tab).prepend(n);return n;
 };
 const passes=section('strategy','<div class="rf-head"><strong id="finish-title"></strong><small>X Z A</small></div>'+
  '<label>'+label('strategy')+'<select id="finish-strategy">'+['longitudinal','circular','spiral'].map(k=>'<option value="'+k+'" data-rf="'+k+'"></option>').join('')+'</select></label>'+
  grid(['step','scallop'])+'<div class="rf-pair">'+number('tolerance')+number('depth')+'</div>'+
  '<p data-rf="pathInfo"></p><p id="finish-stats"></p><p id="finish-seam" class="rf-alert" data-rf="seam"></p>'+
  '<div id="finish-preview-controls">'+checkbox('preview')+'<input type="range" id="finish-view" min="-180" max="180" step="1" value="0">'+checkbox('lines')+'</div>'+
  '<p id="finish-state"></p><button type="button" id="finish-machine" data-rf="setup"></button>');
 const geometry=section('area','<strong id="finish-part"></strong><p id="finish-map"></p>'+grid(['diameter','length','offsetX','angle'])+
  '<div id="finish-center">'+grid(['offsetY','offsetZ'])+'</div>'+checkbox('reverse')+'<p id="finish-span"></p><p data-rf="center"></p>');
 const heights=section('heights','<strong>G54 · Z</strong>'+number('clearance')+'<p data-rf="caution"></p><p data-rf="machineNote"></p>');
 // Keep the stock acknowledgement at hand before Calculate.
 const confirm=document.createElement('div');confirm.className='rf-confirm';confirm.innerHTML=checkbox('prepared')+'<p data-rf="caution"></p>';passes.append(confirm);
 const dialog=document.createElement('dialog');dialog.id='finish-dialog';dialog.setAttribute('data-i18n-skip','');
 dialog.innerHTML='<h2></h2><p></p><input type="file" hidden id="finish-file"><div><button type="button" id="finish-cancel" data-rf="cancel"></button><button type="button" id="finish-current" data-rf="current"></button><button type="button" id="finish-open"></button></div>';document.body.append(dialog);
 const panels=[passes,geometry,heights];
 const controls=['step','scallop','tolerance','depth','diameter','length','offsetX','angle','offsetY','offsetZ','clearance'];
 let mode=null,requested=null,stats=null;
 const image=s=>s.source?.format==='image'||!!s.source?.reliefEditor;
 function allowed(s,k){return !s.model.dxf&&!s.assembly&&!s.indexed&&!!s.source&&image(s)===(k==='relief');}
 function open(k){
  const s=host.state();
  if(s.busy)throw Error(tr('busy'));
  if(s.indexed||s.assembly)throw Error(tr('assembly'));
  requested=k;const relief=k==='relief';
  dialog.querySelector('h2').textContent=tr(k);dialog.querySelector('p').textContent=tr(relief?'sourceRelief':'sourceModel');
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
  return {mode,strategy:get('strategy').value,...Object.fromEntries(controls.map(k=>[k,get(k).valueAsNumber])),reverse:get('reverse').checked,prepared:get('prepared').checked};
 }
 function fill(f){
  mode=f?.mode??null;stats=null;
  if(!mode)return;
  for(const k of controls)get(k).value=f[k];
  get('strategy').value=f.strategy;
  for(const k of ['reverse','prepared'])get(k).checked=f[k];
  get('lines').checked=false;
 }
 function check(k){
  const s=host.state();
  if(!allowed(s,k)||s.entries.some(e=>e.parameters?.rotaryFinish?.mode!==k)||s.fixtures.length||s.post!=='mach3')throw Error(tr('assembly'));
  if(k==='relief'&&s.rotation.some(a=>a!==0))throw Error(tr('sourceRelief'));
 }
 function activate(k){
  check(k);
  const {model,machine,source,entries}=host.state(),[x,y,z]=model.size;
  let diameter=40;
  if(k==='model'){
   let r2=0;
   for(const t of model.triangles)for(let i=0;i<9;i+=3)r2=Math.max(r2,(t[i+1]-y/2)**2+(t[i+2]+z/2)**2);
   diameter=Math.ceil(Math.sqrt(r2)*2000)/1000;
  }
  const d=machine.rotaryA?.jaws?.gripDiameter??diameter;
  const f=entries[0]?.parameters?.rotaryFinish??{diameter:d,length:Math.ceil(x+30),offsetX:0,offsetY:0,offsetZ:0,angle:0,clearance:5,reverse:false,
   mode:k,strategy:'longitudinal',step:.6,scallop:.025,tolerance:.04,depth:k==='relief'?Math.min(d*.3,source.reliefEditor?.reliefMM??source.relief?.reliefMM??2):1};
  fill({...f,prepared:false});
  $('operation-name').value=tr(k);
  host.invalidate();api.refresh();
 }
 function language(){
  for(const n of [...panels,dialog])for(const e of n.querySelectorAll('[data-rf]'))e.textContent=tr(e.dataset.rf);
  get('view').setAttribute('aria-label',tr('angle'));
 }
 function refresh(visible,preview){
  for(const n of panels)n.hidden=!visible;
  document.body.classList.toggle('editing-rf',visible);
  if(!visible)return;
  const s=host.state(),f=read(),a=s.machine.rotaryA,relief=mode==='relief';
  const locked=s.entries.length>(s.editing?1:0);
  for(const k of ['diameter','length','offsetX','offsetY','offsetZ','angle','depth','clearance','reverse'])get(k).disabled=locked;
  get('depth').closest('label').hidden=!relief;
  get('center').hidden=relief;
  get('part').textContent=tr(mode)+' · X '+s.model.size[0].toFixed(2)+' mm';
  get('map').textContent=tr(relief?'sourceRelief':'sourceModel');
  get('span').textContent=tr('span')+' · '+(Math.PI*f.diameter).toFixed(2)+' mm · '+tr(relief?'height':'cuts');
  get('title').textContent=tr(mode);
  get('preview-controls').hidden=!preview;
  get('stats').hidden=!stats;
  get('stats').textContent=stats?tr('spacing')+' '+stats.step.toFixed(3)+' mm · Z '+stats.minZ.toFixed(3)+' … '+stats.maxZ.toFixed(3)+' mm':'';
  get('seam').hidden=!stats?.seamAdjusted;
  const issue=!a?tr('machine'):f.strategy==='spiral'&&!a.continuous?tr('drive'):$('tool').value!=='ball'?tr('toolOnly'):!a.chuck&&!a.tailstock?tr('unsafe'):'';
  get('state').classList.toggle('rf-alert',!!issue);
  get('state').textContent=issue||s.machine.name+' · A '+a.maxFeed+' °/min';
 }
 function validate(p){
  const f=p.rotaryFinish;
  if(p.tool!=='ball')throw Error(tr('toolOnly'));
  if(!f.prepared)throw Error(tr('prepare'));
  const a=host.state().machine.rotaryA;
  if(!a)throw Error(tr('machine'));
  if(f.strategy==='spiral'&&!a.continuous)throw Error(tr('drive'));
  check(f.mode);
 }
 function clear(){stats=null;get('preview').checked=false;get('preview-controls').hidden=true;}
 for(const k of [...controls,'reverse','strategy','prepared'])get(k).addEventListener('input',()=>{
  if(k!=='prepared'&&!['step','tolerance','scallop','strategy'].includes(k))get('prepared').checked=false;
  host.invalidate();api.refresh();
 });
 get('preview').onchange=()=>{api.view(get('preview').checked);host.draw();};
 get('lines').onchange=host.draw;
 get('view').oninput=()=>{api.angle(get('view').valueAsNumber);host.draw();};
 function show(info,angle){stats=info;get('view').value=angle;}
 language();
 return {open,activate,fill,read,check,refresh,language,tr,validate,clear,show,
  current:()=>mode,lines:()=>get('lines').checked,
  toggle(on){get('preview').checked=on;get('view').hidden=!on;get('lines').closest('label').hidden=!on;}};
}
