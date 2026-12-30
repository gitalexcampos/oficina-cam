import {bindTouchGestures,anchoredView} from '../ui/touch-gestures.js';
import {createReliefSession,reliefDimensions,reliefSource} from './relief-session.js';
import {getProjectUnit} from '../ui/units.js';
import {decodeReliefPNG16} from './relief-png.js';
import {renderReliefMap,createReliefPreview} from './relief-preview.js';
import {saveDownload} from '../desktop/desktop.js';
import {stlExportFilename} from '../importers/stl-export.js';
import {getLanguage} from '../i18n/i18n.js';
import {reliefRecord} from './relief-project.js';

const brushNames=['raise','lower','smooth','invert'];
const hints={
 raise:'Eleva a superfície dentro do pincel.',
 lower:'Rebaixa a superfície dentro do pincel.',
 smooth:'Suaviza as variações locais de altura.',
 invert:'Inverte o relevo em relação à borda do pincel.',
 detail:'Inverte a textura preservando o volume local.'
};
const initialView=()=>({yaw:0,tilt:.18,zoom:1.08,panX:0,panY:0});

export const reliefEditorPanel=`
 <div id="editor-panel" role="tabpanel" aria-labelledby="relief-tab" hidden>
  <div class="relief-tools" id="editor-crop">
   <span>Recortar ou inverter a imagem recalcula o relevo.</span>
  </div>
  <div class="relief-tools" id="editor-commands">
   <div><button type="button" id="editor-compare" aria-pressed="false">Lado a lado</button>
    <button type="button" data-zoom="1">Peça inteira</button><button type="button" data-zoom="2">Centro</button><button type="button" data-zoom="4">Detalhe</button></div>
   <div><button type="button" id="editor-png">Exportar PNG</button><button type="button" id="editor-stl">Exportar STL</button></div>
   <div><button type="button" id="editor-undo">Desfazer</button><button type="button" id="editor-redo">Refazer</button><button type="button" id="editor-reset">Repor base</button></div>
  </div>
  <div class="relief-tools" id="editor-presets">
   <strong>Acabamento</strong><button type="button" data-preset="tones">Tons de cinza</button><button type="button" data-preset="balanced">Equilibrado</button>
   <span id="editor-feedback" role="status"></span>
  </div>
  <div id="editor-rebuild" class="relief-tools" hidden>
   <span>Recalcular descarta os retoques e o histórico deste recorte.</span>
   <button type="button" id="editor-revert">Manter retoques</button><button type="button" id="editor-apply">Recalcular relevo</button>
  </div>
  <div class="relief-space">
   <div class="relief-side">
    <strong>Pincéis <small>1–4</small></strong>
    <div class="relief-brushes">
     <button type="button" data-brush="raise"><b aria-hidden="true">+</b>Elevar</button>
     <button type="button" data-brush="lower"><b aria-hidden="true">−</b>Baixar</button>
     <button type="button" data-brush="smooth"><b aria-hidden="true">≈</b>Suavizar</button>
     <button type="button" data-brush="invert"><b aria-hidden="true">⇄</b>Inverter</button>
    </div>
    <label>Raio <output id="editor-radius-value"></output><input id="editor-radius" type="range" min=".5" max="24" step=".25" value="2"></label>
    <label>Intensidade <output id="editor-strength-value"></output><input id="editor-strength" type="range" min="5" max="100" step="5" value="30"></label>
    <label hidden id="editor-detail-control"><input type="checkbox" id="editor-detail">Inverter só detalhe</label>
    <p id="editor-hint"></p>
    <strong>Dimensões <small>mm</small></strong>
    <div id="editor-measures"></div>
    <label>Ângulo da luz <output id="editor-light-value"></output><input id="editor-light" type="range" min="0" max="360" step="5" value="120"></label>
   </div>
   <div class="relief-card" id="editor-flat">
    <div class="relief-head"><div><strong>Área de edição</strong><p id="editor-source" data-i18n-skip></p></div>
     <div><button type="button" data-view="reference">Referência</button><button type="button" data-view="shade">Relevo</button><button type="button" data-view="height">Alturas</button></div>
    </div>
    <div id="editor-stage" class="relief-stage"><canvas id="editor-map" tabindex="0" title="Pinte com o botão esquerdo. Arraste com o direito para mover a área ampliada." aria-label="Área de edição do relevo"></canvas><span hidden id="editor-cursor"></span></div>
    <div class="relief-foot">
     <label for="editor-overlay">Sobrepor referência</label>
     <input id="editor-overlay" type="range" min="0" max="70" step="5" value="0"><output id="editor-overlay-value"></output>
     <button type="button" id="editor-tones">Gerar por tons</button>
    </div>
   </div>
   <div class="relief-card" id="editor-model">
    <div class="relief-head"><div><strong id="editor-preview-title">Prévia 3D</strong><p id="editor-physical"></p></div>
     <div class="relief-appearance">
      <label><span>Material do bloco</span>
       <select id="editor-material" aria-label="Material do bloco" title="Material do bloco"><option value="default">Padrão</option></select>
      </label>
      <button type="button" id="editor-before" aria-pressed="false">Sem retoques</button>
     </div>
    </div>
    <div class="relief-stage"><canvas id="editor-orbit" aria-label="Prévia 3D do relevo"></canvas><canvas id="editor-fallback" hidden></canvas>
     <span hidden id="editor-comparison">Antes dos retoques</span></div>
    <div class="relief-foot"><span id="editor-gesture"><span class="mouse-hint">Arraste para girar · role para aproximar</span><span class="touch-hint">Um dedo: girar · Dois dedos: mover · Pinça: zoom</span></span><button type="button" id="editor-home">Vista inicial</button></div>
   </div>
   <div id="editor-gallery" hidden>
    <figure><figcaption>Referência</figcaption><div><canvas id="editor-original"></canvas></div></figure>
    <figure><figcaption>Tons de cinza</figcaption><div><canvas id="editor-gray"></canvas></div></figure>
    <figure><figcaption>Relevo atual</figcaption><div><canvas id="editor-result"></canvas></div></figure>
   </div>
  </div>
 </div>`;

export function mountReliefEditor({dialog,doc,el,bitmap,buffer,context,cropValue,commit}){
 const panel=el('editor-panel'),form=dialog.querySelector('form'),body=dialog.querySelector('.image-import-body');
 const accept=el('relief-accept'),status=el('relief-size'),feedback=el('editor-feedback');
 const cropFields=body.querySelector('.image-dimensions details'),invert=el('relief-invert');
 const shared=['relief-width','image-height','relief-range','relief-base'].map(id=>el(id).parentElement);
 const fullLabels=shared.map(label=>label.firstChild);
 const shortLabels=['Largura','Altura','Relevo','Base'].map(name=>doc.createTextNode(name));
 const homes=[cropFields,invert.parentElement,...shared].map(node=>({node,parent:node.parentElement}));
 const stage=el('editor-stage'),map=el('editor-map'),cursor=el('editor-cursor'),orbit=el('editor-orbit');
 const material=el('editor-material'),appearance=context.appearance??{};
 let pickedMaterial=false;
 if(Array.from(material.options).some(o=>o.value===appearance.material))material.value=appearance.material;
 const number=id=>el(id).valueAsNumber;
 const format=value=>getProjectUnit()==='in'?String(value):value.toLocaleString(getLanguage(),{maximumFractionDigits:3});
 const view=doc.defaultView;
 let active=false,disposed=false,busy=false,valid=false,waiting=false,request=0,frame=0,timer;
 let session,dimensions,decoded,preview,meshDirty=false,mapDirty=false;
 let brush='raise',mode='shade',compare=false,before=false,camera=initialView();
 let zoom=1,offsetX=0,offsetY=0,pan,orbitDrag,pointer,touchPan=false;
 const fileName=context.name||'relevo.png';
 const resume=context.resume,previous=resume?.record;
 const pixelAspect=previous?.pixelAspect??1;
 if(resume){
  if(bitmap.width!==previous.sourceWidth||bitmap.height!==previous.sourceHeight)throw Error('Dados de edição do relevo inválidos.');
  el('editor-crop').querySelector('span').textContent='Ao alterar a geometria, será preciso recalcular as operações.';
 }else{
  el('editor-crop').querySelector('span').textContent='Recortar ou inverter recalcula o relevo. A imagem original fica no projeto.';
 }
 const setPressed=(node,on)=>node.setAttribute('aria-pressed',String(on));
 const buttons=(selector)=>panel.querySelectorAll(selector);
 function controls(){
  const locked=!valid||busy||!!session?.drawing;
  accept.disabled=locked;
  el('editor-undo').disabled=locked||!session?.canUndo;
  el('editor-redo').disabled=locked||!session?.canRedo;
  el('editor-reset').disabled=locked||!session?.hasWork;
  el('editor-stl').disabled=el('editor-png').disabled=locked;
  for(const b of buttons('[data-preset]'))setPressed(b,b.dataset.preset===session?.preset);
  for(const b of buttons('[data-brush]'))setPressed(b,b.dataset.brush===brush);
  for(const b of buttons('[data-view]'))setPressed(b,b.dataset.view===mode);
  for(const b of buttons('[data-zoom]'))setPressed(b,Number(b.dataset.zoom)===zoom);
  el('editor-detail-control').hidden=brush!=='invert';
  el('editor-hint').textContent=hints[brush==='invert'&&el('editor-detail').checked?'detail':brush];
  setPressed(el('editor-before'),before);
  setPressed(el('editor-compare'),compare);
  el('editor-comparison').hidden=!before;
  el('editor-gallery').hidden=!compare;
  el('editor-flat').hidden=el('editor-model').hidden=compare;
  el('editor-rebuild').hidden=!waiting;
  for(const id of ['radius','strength','light','overlay']){
   el('editor-'+id+'-value').textContent=format(number('editor-'+id))+(id==='radius'?' mm':id==='light'?'°':'%');
  }
 }
 function fail(error){
  valid=false;
  status.dataset.error='1';
  status.textContent=error.message;
  controls();
 }
 function fallback(){
  preview?.dispose();preview=null;
  orbit.hidden=true;el('editor-fallback').hidden=false;
  el('editor-gesture').textContent='WebGL indisponível. Prévia plana com iluminação.';
  el('editor-preview-title').textContent='Prévia sombreada';
  el('editor-home').hidden=true;
  draw(true);
 }
 function fitCanvas(){
  if(!dimensions||!stage.clientWidth)return;
  const ratio=dimensions.widthMM/dimensions.heightMM;
  const w=Math.min(stage.clientWidth,stage.clientHeight*ratio)*zoom,h=w/ratio;
  const dx=Math.max(touchPan?w*.4:0,(w-stage.clientWidth)/2);
  const dy=Math.max(touchPan?h*.4:0,(h-stage.clientHeight)/2);
  offsetX=Math.min(dx,Math.max(-dx,offsetX));offsetY=Math.min(dy,Math.max(-dy,offsetY));
  map.style.width=w+'px';map.style.height=h+'px';
  map.style.transform='translate('+offsetX+'px,'+offsetY+'px)';
 }
 function paint(){
  frame=0;
  if(!active||disposed||!session||!dimensions)return;
  const {width,height,reference,tones}=session.source;
  const angle=number('editor-light')*Math.PI/180;
  const render=(id,heights,display='shade',overlay=0,wood)=>{
   renderReliefMap(el(id),{width,height,reference,heights},dimensions,display,overlay,angle,session.drawing,wood);
  };
  if(compare){
   el('editor-gallery').style.setProperty('--relief-zoom',zoom);
   render('editor-original',tones,'reference');
   render('editor-gray',tones);render('editor-result',session.heights);
   return;
  }
  fitCanvas();
  if(mapDirty)render('editor-map',session.heights,mode,number('editor-overlay')/100);
  const surface=before?session.base:session.heights;
  if(preview){
   if(meshDirty)preview.update(surface,width,height,dimensions,session.drawing);
   orbit.classList.toggle('wood',material.value!=='default');
   preview.draw(camera,angle,{...appearance,material:material.value,preview:session.drawing||!!orbitDrag});
   if(!preview)return;
  }else if(mapDirty||meshDirty)render('editor-fallback',surface,'shade',0,material.value);
  meshDirty=mapDirty=false;
 }
 function draw(mesh=false,flat=true){
  meshDirty||=mesh;mapDirty||=flat;
  if(!frame&&active&&!disposed)frame=view.requestAnimationFrame(()=>{
   try{paint();}catch(error){if(preview)fallback();else fail(error);}
  });
 }
 const resize=new view.ResizeObserver(()=>draw(false,false));
 resize.observe(stage);resize.observe(orbit.parentElement);
 function ready(){
  valid=true;waiting=false;
  const {width,height,exact}=session.source;
  const size=format(dimensions.widthMM)+' × '+format(dimensions.heightMM)+' mm';
  el('editor-source').textContent=fileName+' · '+width+' × '+height;
  el('editor-physical').textContent=size+' · Z '+format(dimensions.reliefMM)+' mm';
  status.dataset.error='0';
  status.textContent=(exact?'PNG 16 bits · ':'')+width+' × '+height+' pontos · '+size+' · CAM até 250 mil triângulos'+(context.newTab?' · novo projeto':'');
  controls();draw(true);
 }
 function sameSource(crop){
  const old=session?.source;
  return old&&old.invert===invert.checked&&['x','y','w','h'].every(k=>old.crop[k]===crop[k]);
 }
 async function rebuild(crop,id){
  try{
   decoded??=decodeReliefPNG16(buffer);
   const exact=await decoded;
   if(!active||disposed||id!==request)return;
   const source=reliefSource(bitmap,crop,invert.checked,exact,doc);
   const restoring=resume&&!session;
   session=createReliefSession(source,restoring?resume:undefined,context.cylindrical);
   before=false;zoom=1;offsetX=offsetY=0;touchPan=false;
   feedback.textContent=restoring?(resume.recovered?'Relevo recuperado da malha. A foto original não está disponível.':'Retoques do projeto carregados.'):exact?'Mapa de 16 bits carregado.':context.cylindrical?'Tons de cinza':'Relevo equilibrado gerado a partir da foto.';
   ready();
  }catch(error){if(active&&id===request)fail(error);}
 }
 function refresh(target,confirmed=false){
  clearTimeout(timer);
  const id=++request;
  valid=false;waiting=false;
  controls();
  try{
   const crop=cropValue(),aspect=crop.h/crop.w*pixelAspect;
   if(target===el('image-height'))el('relief-width').value=number('image-height')/aspect;
   const width=number('relief-width');
   if(target!==el('image-height'))el('image-height').value=Number.isFinite(width)?Number((width*aspect).toFixed(6)):'';
   dimensions=reliefDimensions(width,number('relief-range'),number('relief-base'),crop,pixelAspect);
   if(sameSource(crop)){ready();return;}
   if(!confirmed&&session?.hasWork){
    waiting=true;status.textContent='Confirme o recálculo ou mantenha os retoques.';
    controls();return;
   }
   status.textContent='Preparando o relevo…';
   if(target?.id.startsWith('crop-'))timer=setTimeout(()=>rebuild(crop,id),180);
   else void rebuild(crop,id);
  }catch(error){fail(error);}
 }
 el('editor-revert').onclick=()=>{
  for(const [key,value] of Object.entries(session.source.crop))el('crop-'+key).value=value;
  invert.checked=session.source.invert;
  refresh();
 };
 el('editor-apply').onclick=()=>refresh(null,true);
 function activate(on,event){
  if(on!==active){
   active=on;dialog.classList.toggle('editing-relief',on);
   panel.hidden=!on;body.hidden=on;form.noValidate=on;
   shared.forEach((label,i)=>label.replaceChild(on?shortLabels[i]:fullLabels[i],label.firstChild));
   if(on){
    el('editor-crop').prepend(cropFields,invert.parentElement);
    el('editor-measures').append(...shared);
    el('relief-tab').setAttribute('aria-controls','editor-panel');
    if(preview===undefined){
     preview=createReliefPreview(orbit,fallback);
     if(!preview)fallback();
    }
   }else{
    ++request;clearTimeout(timer);
    for(const {node,parent} of homes)parent.append(node);
    status.dataset.error='0';
   }
  }
  if(on){
   accept.textContent=resume?'Aplicar alterações':'Criar relevo';
   refresh(event?.target);
  }
 }
 function edit(action){
  if(!valid||busy||session.drawing)return;
  action();before=false;
  feedback.textContent='';controls();draw(true);
 }
 function selectBrush(name){
  brush=name;
  if(compare){compare=false;draw(true);}
  if(mode==='reference'){mode='shade';draw();}
  controls();
 }
 for(const b of buttons('[data-brush]'))b.onclick=()=>selectBrush(b.dataset.brush);
 for(const b of buttons('[data-view]'))b.onclick=()=>{mode=b.dataset.view;controls();draw();};
 for(const b of buttons('[data-preset]'))b.onclick=()=>edit(()=>session.changePreset(b.dataset.preset));
 for(const b of buttons('[data-zoom]'))b.onclick=()=>{
  zoom=Number(b.dataset.zoom);offsetX=offsetY=0;touchPan=false;
  camera.zoom=Math.min(3.2,1.08*zoom);controls();draw(false,false);
 };
 el('editor-before').onclick=()=>{before=!before;controls();draw(true,false);};
 el('editor-compare').onclick=()=>{compare=!compare;controls();draw(true);};
 el('editor-home').onclick=()=>{camera=initialView();draw(false,false);};
 el('editor-undo').onclick=()=>edit(()=>session.undo());
 el('editor-redo').onclick=()=>edit(()=>session.redo());
 el('editor-reset').onclick=()=>edit(()=>session.reset());
 el('editor-tones').onclick=()=>edit(()=>session.changePreset('tones'));
 panel.oninput=event=>{
  if(!event.target.id.startsWith('editor-'))return;
  event.stopPropagation();controls();
  if(event.target===material){
   pickedMaterial=true;
   draw(false,!preview);
  }
  if(['editor-light','editor-overlay'].includes(event.target.id))draw();
 };
 dialog.addEventListener('keydown',event=>{
  if(!active||event.target.matches('input,select,textarea')||event.altKey||event.repeat)return;
  if(event.ctrlKey||event.metaKey){
   if(event.key.toLowerCase()==='z'){
    event.preventDefault();edit(()=>event.shiftKey?session.redo():session.undo());
   }else if(event.key.toLowerCase()==='y'){
    event.preventDefault();edit(()=>session.redo());
   }
  }else if(/^[1-4]$/.test(event.key))selectBrush(brushNames[Number(event.key)-1]);
  else if(event.key==='Escape'&&compare){event.preventDefault();el('editor-compare').click();}
 });
 function position(event){
  const box=map.getBoundingClientRect(),rect=stage.getBoundingClientRect();
  const x=event.clientX-box.left,y=event.clientY-box.top;
  const diameter=number('editor-radius')*2;
  cursor.hidden=!!pan||mode==='reference'||event.pointerType==='touch';
  cursor.style.left=(event.clientX-rect.left)+'px';cursor.style.top=(event.clientY-rect.top)+'px';
  cursor.style.width=(diameter*box.width/dimensions.widthMM)+'px';
  cursor.style.height=(diameter*box.height/dimensions.heightMM)+'px';
  return [x*(session.source.width-1)/box.width,y*(session.source.height-1)/box.height];
 }
 const releaseMap=bindTouchGestures(stage,{
  cancel(id){
   if(pointer!==id)return;
   pointer=undefined;
   pan=null;
   cursor.hidden=true;
   if(session?.drawing){session.cancel();controls();draw(true);}
  },
  move(g){
   if(!valid||busy)return;
   touchPan=true;
   const next=anchoredView({zoom,panX:offsetX,panY:offsetY},g,stage.getBoundingClientRect(),1,4);
   ({zoom,panX:offsetX,panY:offsetY}=next);
   fitCanvas();
   controls();
  }
 });
 const releaseOrbit=bindTouchGestures(orbit,{
  cancel(id){if(orbitDrag?.id===id)orbitDrag=null;},
  move(g){
   Object.assign(camera,anchoredView(camera,g,orbit.getBoundingClientRect(),.47,3.2));
   draw(false,false);
  }
 });
 map.onpointerdown=event=>{
  if(!valid||pointer!==undefined||busy||!event.isPrimary)return;
  if(event.button===1||event.button===2||event.shiftKey)pan={x:event.clientX-offsetX,y:event.clientY-offsetY};
  else if(event.button!==0||mode==='reference')return;
  event.preventDefault();map.focus();pointer=event.pointerId;map.setPointerCapture(pointer);
  if(pan)return;
  before=false;
  session.start(...position(event),{mode:brush,radius:number('editor-radius'),strength:number('editor-strength')/100,detail:el('editor-detail').checked},dimensions);
  controls();draw(true);
 };
 map.oncontextmenu=e=>e.preventDefault();
 map.onpointermove=event=>{
  if(!valid||busy||!event.isPrimary)return;
  if(pan&&event.pointerId===pointer){
   offsetX=event.clientX-pan.x;offsetY=event.clientY-pan.y;fitCanvas();
  }else{
   const point=position(event);
   if(event.pointerId===pointer){session.drag(...point);draw(true);}
  }
 };
 map.onpointerleave=()=>{cursor.hidden=true;};
 function stop(event){
  if(event.pointerId!==pointer)return;
  pointer=undefined;pan=null;cursor.hidden=true;
  session.finish();controls();draw(true);
 }
 map.onpointerup=map.onpointercancel=map.onlostpointercapture=stop;
 orbit.onpointerdown=e=>{
  if(e.button!==0||orbitDrag)return;
  orbit.setPointerCapture(e.pointerId);orbitDrag={id:e.pointerId,x:e.clientX,y:e.clientY};
 };
 orbit.onpointermove=e=>{
  if(orbitDrag?.id!==e.pointerId)return;
  camera.yaw+=(e.clientX-orbitDrag.x)*.008;
  camera.tilt=Math.max(0,Math.min(1.32,camera.tilt+(e.clientY-orbitDrag.y)*.007));
  orbitDrag.x=e.clientX;orbitDrag.y=e.clientY;draw(false,false);
 };
 orbit.onpointerup=orbit.onpointercancel=orbit.onlostpointercapture=e=>{
  if(orbitDrag?.id===e.pointerId){orbitDrag=null;draw(false,false);}
 };
 orbit.onwheel=e=>{
  e.preventDefault();
  camera.zoom=Math.max(.47,Math.min(3.2,camera.zoom*Math.exp(-e.deltaY*.002)));
  draw(false,false);
 };
 async function download(png){
  if(!valid||busy||session.drawing)return;
  busy=true;controls();
  try{
   const name=stlExportFilename(fileName.replace(/\.(png|jpe?g)$/i,''));
   const saved=png?await saveDownload(session.png(),name.replace(/\.stl$/,'-heightmap.png'),{type:'image/png',kind:'png'}):
    await saveDownload(session.stl(dimensions),name,{type:'model/stl',kind:'stl'});
   if(saved)feedback.textContent=png?'Mapa de alturas exportado em PNG de 16 bits.':'STL exportado na resolução do editor.';
  }catch{feedback.textContent='Não foi possível exportar o relevo.';}
  finally{busy=false;if(active)controls();}
 }
 el('editor-png').onclick=()=>download(true);el('editor-stl').onclick=()=>download(false);
 form.addEventListener('submit',event=>{
  if(!active)return;
  event.preventDefault();
  if(!valid||busy||session.drawing||!dialog.open)return;
  busy=true;controls();status.textContent='Preparando a malha…';
  try{
   // Never remesh an untouched legacy surface. Even a round trip through STL
   // would otherwise change its floating-point coordinates or triangle order.
   const unchanged=resume&&session.preset===previous.preset&&sameSource(previous.crop)&&
    ['widthMM','baseMM','reliefMM'].every(key=>previous[key]===dimensions[key])&&
    session.heights.every((z,i)=>z===resume.heights[i]);
   if(unchanged)commit({mode:'editor',unchanged:true});
   else{
    const edited=session.model(dimensions,fileName);
    edited.reliefEditor=reliefRecord(session,dimensions,bitmap,buffer,fileName,previous);
    commit(edited);
   }
   dialog.close('import');
  }catch(error){
   busy=false;feedback.textContent=error.message;ready();
  }
 });
 return {activate,
  // A non-wood simulation material has no matching option in this editor.
  get material(){return pickedMaterial||material.value!=='default'?material.value:null;},
  close(){
  disposed=true;active=false;request++;
  releaseMap();releaseOrbit();
  clearTimeout(timer);view.cancelAnimationFrame(frame);resize.disconnect();preview?.dispose();
  decoded=session=null;
 }};
}
