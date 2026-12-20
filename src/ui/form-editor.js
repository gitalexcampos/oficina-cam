import {formAssemblyExample,formAssemblyControls,wireFormAssembly,formAttachmentBands} from './form-assembly.js';
import {formMillProfile,formContactProfile,normalizeFormProfile} from '../tools/form-profile.js';
import {formProfileFromTool} from '../tools/cutter.js';
import {importFormDxf} from '../tools/form-dxf.js';
import {drawFormTool,drawFormStock} from './form-preview.js';
import {translateText} from '../i18n/i18n.js';

const surfaceSample=()=>({reference:'tip',points:[
 {r:2,z:0,bulge:Math.SQRT2-1},{r:3,z:1},{r:3,z:15}
]});
const sample=()=>({reference:'tip',points:[
 {r:1,z:0,bulge:1-Math.SQRT2},{r:4,z:3},{r:4,z:4,bulge:Math.SQRT2-1},{r:7,z:7},{r:7,z:9}
]});
const fixed=n=>String(+n.toFixed(6));
const arcRadius=(a,b)=>a?.bulge&&b?Math.hypot(b.r-a.r,b.z-a.z)*(1+Math.pow(a.bulge,2))/(4*Math.abs(a.bulge)):0;
function minimumRadius(a,b,allow){
 const dr=Math.abs(b.r-a.r),dz=b.z-a.z;
 if(allow&&dz>0)return (dr*dr+dz*dz)/(2*dz);
 return dr>0&&dz>0?(dr*dr+dz*dz)/(2*Math.min(dr,dz)):Infinity;
}
function setArc(a,b,sign,radius){
 if(!sign){delete a.bulge;return;}
 const chord=Math.hypot(b.r-a.r,b.z-a.z),d=2*radius;
 if(!Number.isFinite(d)||!(d>=chord&&chord>0))throw Error('O arco deve subir em Z. Ajuste o raio ou os pontos.');
 a.bulge=sign*chord/(d+Math.sqrt((d-chord)*(d+chord)));
}

// Project onto the exact meridian, not the chord of the display tessellation.
export function nearestFormPoint(profile,r,z){
 let best={r:Math.min(profile.flatRadius,Math.max(r,0)),z:0};
 const dist=p=>Math.hypot(p.r-r,p.z-z);
 const consider=p=>{if(dist(p)<dist(best))best={r:p.r,z:p.z};};
 for(const {a,b,center,radius} of profile.segments){
  consider(a);consider(b);
  if(center){
   const n=dist(center);if(!n)continue;
   const p={r:center.r+(r-center.r)*radius/n,z:center.z+(z-center.z)*radius/n};
   if(p.r>=Math.min(a.r,b.r)&&p.r<=Math.max(a.r,b.r)&&p.z>=a.z&&p.z<=b.z)consider(p);
  }else{
   const dr=b.r-a.r,dz=b.z-a.z,t=((r-a.r)*dr+(z-a.z)*dz)/(dr*dr+dz*dz);
   if(t>0&&t<1)consider({r:a.r+t*dr,z:a.z+t*dz});
  }
 }
 return best;
}
function contents(){
 return `<header><div><h2 id="fm-title">Perfil personalizado</h2><p>Desenhe a aresta de corte em R e Z. Configure o pescoço e o rolamento em Montagem.</p></div>
 <button data-f="close" aria-label="Fechar">×</button></header>
 <div class="fm-tools">
  <button data-f="clear">Novo perfil</button><button data-f="sample">Exemplo de moldura</button><button data-f="convex">Perfil convexo para acabamento 3D</button>
  <select data-f="examples" aria-label="Exemplos de montagem"><option value="">Exemplos de montagem</option><option value="groove">Canal com reentrância</option><option value="upper">Rolamento superior</option><option value="lower">Rolamento inferior</option></select>
  <select aria-label="Partir de uma ferramenta" data-f="from"><option value="">Partir de uma ferramenta</option></select>
  <button data-f="dxf">Importar DXF</button><input data-f="file" type="file" accept=".dxf" hidden>
  <select data-f="unit" aria-label="Unidade se ausente"><option value="">Unidade se ausente</option><option value="mm">mm</option><option value="in">in</option><option value="cm">cm</option><option value="m">m</option></select>
  <span class="fm-grow"></span><button data-f="undo">Desfazer</button><button data-f="redo">Refazer</button>
 </div>
 <main>
  <section class="fm-left">
   ${formAssemblyControls()}
   <div data-f="edge-fields" class="fm-stack">
   <h3>Coordenadas · mm</h3>
   <div class="fm-grid fm-colhead"><span>#</span><span>R</span><span>Z</span><span>R ↷</span></div>
   <div data-f="rows"></div>
   <div class="fm-pair"><button data-f="add">Adicionar ponto</button><button data-f="remove">Remover ponto</button></div>
   <label>Trecho<select data-f="kind"><option value="0">Reta</option><option value="-1">Arco côncavo</option><option value="1">Arco convexo</option></select></label>
   <label data-f="rad-label">Raio do arco<input data-f="radius" type="number" min="0.000001" step="any"></label>
   <small data-f="minimum"></small>
   </div>
   <label>Ponto de compensação<select data-f="ref"><option value="center">Centro da ponta</option><option value="tip">Extremidade da ponta</option><option value="max">Diâmetro máximo</option><option value="point">Ponto no perfil</option><option data-f="bearing-ref" value="bearing">Raio do rolamento</option></select></label>
   <label data-f="contact" hidden><span>Inclinação da superfície · °</span> <output data-f="angle"></output>
    <input type="range" min="0" max="90" step="1" value="45" data-f="slope"></label>
   <output data-f="point"></output>
   <p data-f="guide"></p>
  </section>
  <section class="fm-drawing"><div class="fm-tools"><h3>Desenho do perfil</h3><span class="fm-grow"></span>
   <label class="fm-inline"><input type="checkbox" data-f="undercut">Permitir reentrâncias</label>
   <button data-f="fit">Ajustar vista</button></div>
   <div class="fm-tools"><label class="fm-inline"><input type="checkbox" data-f="snap" checked>Encaixar na grade</label>
   <select data-f="grid" aria-label="Encaixar na grade"><option value="0.1">0.1 mm</option><option value="0.25">0.25 mm</option><option value="0.5" selected>0.5 mm</option><option value="1">1 mm</option></select>
   <select data-f="pen" aria-label="Modo de desenho"><option value="0">Reta</option><option value="-1">Arco côncavo</option><option value="1">Arco convexo</option></select>
   </div>
   <canvas data-f="drawing" aria-label="Desenho do perfil"></canvas>
   <p data-f="instruction"></p><small data-f="lateral" hidden>Use uma reta aberta com acesso lateral. A fresa só sobe fora do bloco.</small><small>Eixo em X0. No DXF, X é o raio e Y é a altura.</small>
  </section>
  <section class="fm-preview">
   <div class="fm-tools"><h3>Prévia da fresa</h3><span class="fm-grow"></span><output data-f="size"></output></div>
   <canvas data-f="tool" aria-label="Prévia da fresa"></canvas>
   <div class="fm-tools"><h3 data-f="caption">Prévia do corte</h3><span class="fm-grow"></span><select data-f="mode" aria-label="Prévia do corte"><option value="edge">Borda da peça</option><option value="trace">Linha de centro</option></select></div>
   <canvas data-f="stock" aria-label="Prévia do corte"></canvas>
   <small data-f="stock-hint">A linha tracejada indica a superfície original.</small>
   <div class="fm-pair">
    <label>Material da prévia<select data-f="material"><option value="oak">Carvalho</option><option value="walnut">Nogueira</option><option value="pine">Pinus</option><option value="ipe">Ipê</option><option value="peroba">Peroba</option><option value="plywood">Compensado</option><option value="mdf">MDF</option></select></label>
    <label>Profundidade da prévia · mm<input data-f="depth" type="number" step="any" min="0.001"></label>
   </div>
  </section>
 </main>
 <footer><div role="status" data-f="message"></div><span class="fm-grow"></span><button data-f="cancel">Cancelar</button><button class="primary" data-f="apply">Aplicar perfil</button></footer>`;
}

export function openFormEditor({formProfile,tools=[],shankDiameter,trace=false,surface=false,previewDepth,onApply}){
 const dialog=document.createElement('dialog');
 dialog.className='form-editor';dialog.setAttribute('aria-labelledby','fm-title');
 dialog.innerHTML=contents();
 document.body.append(dialog);
 const $=key=>dialog.querySelector('[data-f="'+key+'"]');
 const canvas=$('drawing'),undo=[],redo=[],list=$('rows');
 let state=structuredClone(formProfile||(surface?surfaceSample():sample())),selected=0,model=null,drag,view,extents,pendingDXF;
 let frame,editStart,contact;
 if(surface){
  dialog.querySelector('header p').textContent='Perfil convexo para acabamento 3D';
  $('examples').hidden=$('mount-tab').parentElement.hidden=$('undercut').parentElement.hidden=true;
  $('ref').parentElement.hidden=true;$('contact').hidden=false;
  for(const field of ['pen','kind'])$(field).querySelector('option[value="-1"]').disabled=true;
  $('slope').oninput=()=>{showContact();draw();previews();};
 }
 function showContact(){
  const slope=$('slope').valueAsNumber;
  $('angle').textContent=slope+'°';
  if(!contact){$('point').textContent='—';return;}
  const r=contact.supportRadius(slope===90?Infinity:Math.tan(slope*Math.PI/180));
  const z=contact.offset(r);
  model={...model,referenceRadius:r,referenceHeight:z};
  $('point').textContent='R '+fixed(r)+' · Z '+fixed(z)+' mm';
 }
 const msg=(value='')=>{$('message').textContent=value;};
 const clicked=(key,fn)=>{$(key).onclick=()=>{try{fn();}catch(error){msg(error.message);}};};
 const push=previous=>{
  if(JSON.stringify(state)===JSON.stringify(previous))return;
  undo.push(previous);if(undo.length>60)undo.shift();redo.length=0;
 };
 function restore(value,remember=true){
  if(remember)pushAfter(value);else state=structuredClone(value);
  selected=0;extents=null;editStart=null;pendingDXF=null;
  const height=(state.points.at(-1)?.z||1)+(state.bearing?.position==='lower'?state.bearing.height||0:0);
  if(state.bearing)$('mode').value='edge';
  const previewDefault=state.neck||state.bearing?.position==='upper'?height-Math.min(.5,(state.points.at(-1)?.z||1)*.1):height;
  $('depth').value=String(previewDepth>0&&previewDepth<=height?previewDepth:previewDefault);
  render();
 }
 function pushAfter(value){const old=state;state=structuredClone(value);push(old);}
 function change(fn){
  const before=structuredClone(state);
  try{fn();push(before);render();}catch(error){state=before;render();msg(error.message);}
 }
 function edited(){
  pendingDXF=null;
  if(surface&&state.reference==='point')state.reference='tip';
  if(state.reference==='point'||surface)delete state.point;
 }
 const mount=wireFormAssembly($,()=>state,change);
 const heading=()=>selected===state.points.length-1?selected-1:selected;
 function controls(){
  mount.sync();
  const k=heading(),a=state.points[k],b=state.points[k+1],segment=!!(a&&b);
  $('kind').disabled=!segment;
  $('kind').value=String(Math.sign(a?.bulge||0));
  $('rad-label').hidden=!segment||!a.bulge;
  $('radius').value=a?.bulge&&b?String(+arcRadius(a,b).toPrecision(14)):'';
  $('minimum').textContent=a?.bulge&&b?translateText('Raio mínimo do arco')+' · '+fixed(minimumRadius(a,b,state.allowUndercut))+' mm':'';
  $('remove').disabled=!state.points.length;
  $('add').disabled=state.points.length>=256;
  $('undo').disabled=!undo.length;$('redo').disabled=!redo.length;
  $('ref').value=state.reference;
  $('instruction').textContent=surface?'O ponto dourado indica o contato teórico na inclinação escolhida. A prévia não altera o percurso.':state.reference==='point'?'Clique na aresta para escolher o ponto de compensação.':'Arraste os pontos ou clique na grade para acrescentar um trecho.';
  $('guide').textContent=surface?'Use um perfil convexo sem rolamento. Ative o pré-desbaste ou confirme em Geometria que a região já foi desbastada.':state.bearing?.position==='lower'?'Profundidade a partir do ponto mais baixo da montagem, incluindo o rolamento inferior.':$('mode').value==='trace'?'A ponta segue o centro do traço. O ponto de compensação só desloca contornos laterais.':'A compensação lateral usa o ponto do perfil. A profundidade é medida na ponta.';
 }
 function rows(){
  list.replaceChildren();
  state.points.forEach((p,i)=>{
   const row=document.createElement('div');row.className='fm-grid';
   row.innerHTML='<button></button><input type="number" min="0" step="any"><input type="number" min="0" step="any"><span></span>';
   const [index,r,z,rad]=row.children;index.textContent=i+1;
   index.onclick=()=>{selected=i;selectRow();controls();draw();};
   for(const [input,key] of [[r,'r'],[z,'z']]){
    input.setAttribute('aria-label',key.toUpperCase()+' '+(i+1));
    input.value=p[key]??'';input.readOnly=key==='z'&&!i;
    input.onfocus=()=>{selected=i;editStart=structuredClone(state);selectRow();controls();draw();};
    input.oninput=()=>{
     p[key]=input.value===''?null:input.valueAsNumber;
     edited();validate();updateRadii();
    };
    input.onchange=()=>{if(editStart)push(editStart);editStart=null;controls();};
   }
   list.append(row);
  });
  selectRow();updateRadii();
 }
 function updateRadii(){
  for(const [i,p] of state.points.entries()){
   const radius=arcRadius(p,state.points[i+1]);
   list.children[i].lastChild.textContent=radius?fixed(radius):'—';
  }
 }
 function selectRow(){
  for(let i=0;i<list.children.length;i++)list.children[i].classList.toggle('selected',i===selected);
 }
 function draw(){
  const w=canvas.clientWidth,h=canvas.clientHeight;
  if(w<65||h<60)return;
  const d=Math.min(devicePixelRatio,2);
  canvas.width=w*d;canvas.height=h*d;
  const c=canvas.getContext('2d');c.scale(d,d);
  const pts=state.points,lower=model?.cutLow||0;
  const extent=Math.max(.2,model?.assemblyHeight||0,model?.assemblyRadius||0,...pts.map(p=>Math.max(p.r||0,p.z||0)));
  const zoom=pts.length>1?extent:Math.max(extent,10);
  if(!extents||!drag&&extent>extents)extents=zoom*1.22;
  const scale=Math.min((w-57)/extents,(h-51)/extents);
  const X=r=>37+r*scale,Y=z=>h-29-(z+lower)*scale;
  view={X,Y,scale};
  const line=(x,y,x2,y2,color,width=1)=>{c.beginPath();c.moveTo(x,y);c.lineTo(x2,y2);c.lineWidth=width;c.strokeStyle=color;c.stroke();};
  let step=Number($('grid').value);while(step*scale<11)step*=2;
  c.font='11px Segoe UI, sans-serif';c.fillStyle='#aababf';c.textAlign='center';
  const labels=Math.max(1,Math.ceil(42/(step*scale)));
  for(let i=1;X(i*step)<w-25;i++){
   const x=X(i*step);
   line(x,14,x,Y(-lower),'#314351');if(i%labels===0)c.fillText(fixed(i*step),x,h-12);
  }
  for(let i=-Math.floor(lower/step);Y(i*step)>13;i++){
   if(!i)continue;
   const y=Y(i*step);line(X(0),y,w-10,y,'#314351');if(i%labels===0)c.fillText(fixed(i*step),17,y+4);
  }
  c.fillStyle='#91d4fc';c.fillText('Z',20,15);c.fillText('R',w-10,h-13);c.fillText('0',26,Y(0)+4);
  line(X(0),Y(0),w-10,Y(0),'#829eaf');
  line(X(0),Y(-lower),X(0),8,'#8ec8f0',1.5);
  for(const {z,r,h:height,color} of formAttachmentBands(model)){
   c.fillStyle=color+'45';c.strokeStyle=color;
   c.fillRect(X(0),Y(z+height),scale*r,scale*height);
   c.strokeRect(X(0),Y(z+height),scale*r,scale*height);
  }
  const shape=model?.sections??pts.map(p=>[p.z,p.r]);
  if(shape.length){
   c.beginPath();c.moveTo(X(0),Y(0));for(const [z,r] of shape)c.lineTo(X(r),Y(z));
   c.strokeStyle=model?'#8dd5ff':'#ffa266';c.lineWidth=2.6;c.stroke();
   c.lineTo(X(0),Y(shape.at(-1)[0]));c.closePath();c.fillStyle='#5faddc35';c.fill();
  }
  for(let i=0;i<pts.length;i++){
   const {r,z}=pts[i],x=X(r),y=Y(z);
   c.beginPath();c.arc(x,y,i===selected?6:4.5,0,Math.PI*2);
   c.fillStyle=i===selected?'#b9ee8b':'#e1f2ff';c.fill();
   c.fillText(i+1,x+12,y-7);
  }
  if(model&&(surface?contact:state.point||state.reference!=='point')){
   const x=X(model.referenceRadius),y=Y(model.referenceHeight);
   if(surface){
    const a=$('slope').valueAsNumber*Math.PI/180,dx=62*Math.cos(a),dy=62*Math.sin(a);
    line(x-dx,y+dy,x+dx,y-dy,'#ffc968',1.8);
   }
   c.setLineDash([4,3]);line(X(0),y,x,y,'#ffcd6a');line(x,y,x,Y(0),'#ffcd6a');c.setLineDash([]);
   c.beginPath();c.arc(x,y,9,0,Math.PI*2);c.lineWidth=2;c.strokeStyle='#ffce72';c.stroke();
  }
 }
 function validate(){
  model=null;contact=null;let accepted=false;
  try{
   model=formMillProfile({...state,reference:'tip'});
   model=formMillProfile(state);
   if(surface)contact=formContactProfile(model);
   msg();accepted=true;
  }catch(error){msg(error.message);}
  $('apply').disabled=!accepted||!!pendingDXF;
  $('point').textContent=accepted?'R '+fixed(model.referenceRadius)+' · Z '+fixed(model.referenceHeight)+' mm':'—';
  if(surface)showContact();
  $('size').textContent=model?'Ø'+fixed(2*model.radius)+' × '+fixed(model.height)+' mm':'—';
  $('base').textContent=model?fixed(model.cutLow)+' mm':'—';
  $('height').textContent=model?fixed(model.assemblyHeight)+' mm':'—';
  $('lateral').hidden=!model?.lateral;
  if(model&&($('depth').valueAsNumber>model.cutHigh||!($('depth').valueAsNumber>0)))$('depth').value=String(model.cutHigh);
  $('depth').max=String(model?.cutHigh||0);
  draw();previews();
 }
 function previews(){
  cancelAnimationFrame(frame);
  const depth=$('depth').valueAsNumber;
  frame=requestAnimationFrame(()=>{
   drawFormTool($('tool'),model,shankDiameter);
   const warning=drawFormStock($('stock'),depth<=model?.cutHigh?model:null,$('material').value,depth,$('mode').value==='trace');
   $('caption').textContent=model?.lateral?'Seção do corte':'Prévia do corte';
   $('stock-hint').textContent=warning||(model?.bearing?'A prévia mostra o corte em seção. O dourado indica o rolamento.':'A linha tracejada indica a superfície original.');
   $('stock-hint').classList.toggle('fm-warning',!!warning);
  });
 }
 function render(){
  selected=Math.max(0,Math.min(selected,state.points.length-1));
  rows();controls();validate();
 }
 function append(r,z,sign){
  const a=state.points.at(-1),b={r,z:a?z:0};
  if(state.points.length>=256)return;
  if(a&&sign)setArc(a,b,sign,minimumRadius(a,b,state.allowUndercut));
  state.points.push(b);selected=state.points.length-1;edited();
 }
 function cursor(e,snap=true){
  const rect=canvas.getBoundingClientRect(),{X,Y,scale}=view;
  const step=snap&&$('snap').checked?Number($('grid').value):.0001;
  const mm=x=>+Math.max(0,Math.round(x/step)*step).toFixed(5);
  return {r:mm((e.clientX-rect.left-X(0))/scale),z:mm((Y(0)-e.clientY+rect.top)/scale)};
 }
 canvas.onpointerdown=e=>{
  if(!view||e.button!==0||e.clientY-canvas.getBoundingClientRect().top>view.Y(0)+7)return;
  const pos=cursor(e,false);
  if(!surface&&state.reference==='point'&&model){
   change(()=>{state.point=nearestFormPoint(model,pos.r,pos.z);});
   return;
  }
  const i=state.points.findIndex(p=>Math.hypot(p.r-pos.r,p.z-pos.z)*view.scale<=10);
  if(i!==-1){
   mount.tab(false);selected=i;drag={index:i,before:structuredClone(state),id:e.pointerId};
   canvas.setPointerCapture(e.pointerId);selectRow();controls();draw();return;
  }
  const p=cursor(e);
  mount.tab(false);
  change(()=>append(p.r,p.z,Number($('pen').value)));
  list.scrollTop=list.scrollHeight;
 };
 canvas.onpointermove=e=>{
  if(drag?.id!==e.pointerId)return;
  const pos=cursor(e);if(!drag.index)pos.z=0;
  Object.assign(state.points[drag.index],pos);edited();rows();validate();
 };
 canvas.onlostpointercapture=()=>{if(drag){push(drag.before);drag=null;render();}};
 clicked('fit',()=>{extents=null;draw();});
 clicked('cancel',()=>dialog.close());
 clicked('close',()=>dialog.close());
 clicked('clear',()=>{restore({points:[],reference:'tip'});mount.tab(false);});
 $('sample').hidden=surface;
 clicked('convex',()=>{restore(surfaceSample());mount.tab(false);});
 clicked('sample',()=>{restore(sample());mount.tab(false);});
 $('examples').onchange=()=>{
  const kind=$('examples').value;if(!kind)return;
  $('mode').value=kind==='groove'?'trace':'edge';
  restore(formAssemblyExample(kind));mount.tab(true);
  $('depth').value=String(model.cutHigh-.5);previews();
  $('examples').value='';
 };
 clicked('undo',()=>{if(undo.length){redo.push(state);restore(undo.pop(),false);}});
 clicked('redo',()=>{if(redo.length){undo.push(state);restore(redo.pop(),false);}});
 clicked('add',()=>{
  const p=state.points.at(-1);
  change(()=>append(p?.r||1,p?p.z+1:0,0));
  list.scrollTop=list.scrollHeight;
 });
 clicked('remove',()=>change(()=>{
  state.points.splice(selected,1);
  if(selected)delete state.points[selected-1].bulge;
  else if(state.points.length)state.points[0].z=0;
  edited();
 }));
 $('kind').onchange=()=>change(()=>{
  const k=heading(),a=state.points[k],b=state.points[k+1];
  setArc(a,b,Number($('kind').value),minimumRadius(a,b,state.allowUndercut));edited();
 });
 $('radius').onchange=()=>change(()=>{
  const k=heading(),a=state.points[k],b=state.points[k+1];
  setArc(a,b,Math.sign(a.bulge),$('radius').valueAsNumber);edited();
 });
 $('ref').onchange=()=>change(()=>{state.reference=$('ref').value;delete state.point;});
 $('mode').value=trace?'trace':'edge';
 $('mode').onchange=()=>{controls();previews();};
 $('depth').onchange=()=>{if(model&&(!$('depth').validity.valid||!$('depth').value))$('depth').value=String(model.cutHigh);previews();};
 $('depth').oninput=previews;$('material').onchange=previews;
 $('grid').onchange=draw;
 for(const tool of tools){
  const source=formProfileFromTool(tool);
  if(!source)continue;
  if(surface){try{formContactProfile(formMillProfile(source));}catch{continue;}}
  const option=document.createElement('option');
  option.value=String(tools.indexOf(tool));option.textContent='T'+tool.toolNumber+' · '+tool.name;
  $('from').append(option);
 }
 $('from').onchange=()=>{
  if(!$('from').value)return;
  restore(formProfileFromTool(tools[Number($('from').value)]));
  mount.tab(!!(state.neck||state.bearing));
  $('from').value='';
 };
 function loadDxf(){
  try{
   const imported=importFormDxf(pendingDXF,$('unit').value,!!state.allowUndercut);
   if(state.neck)imported.neck=state.neck;
   if(state.bearing)imported.bearing=state.bearing;
   if(state.reference==='bearing')imported.reference='bearing';
   pendingDXF=null;restore(imported);mount.tab(false);
  }catch(error){
   if(error.message==='Escolha a unidade do DXF.')$('unit').focus();
   else pendingDXF=null;
   $('apply').disabled=true;msg(error.message);
  }
 }
 clicked('dxf',()=>$('file').click());
 $('unit').onchange=()=>{if(pendingDXF)loadDxf();};
 $('file').onchange=async()=>{
  const file=$('file').files[0];$('file').value='';
  if(!file)return;
  try{
   pendingDXF=null;
   if(!/\.dxf$/i.test(file.name)||!file.size||file.size>8*1024*1024)throw Error('Selecione um arquivo DXF de até 8 MB.');
   pendingDXF=await file.text();loadDxf();
  }catch(error){msg(error.message);}
 };
 clicked('apply',()=>{
  const value=normalizeFormProfile(state);
  onApply(value,formMillProfile(value));dialog.close();
 });
 dialog.addEventListener('keydown',e=>e.stopPropagation());
 const observer=new ResizeObserver(()=>{draw();previews();});
 dialog.onclose=()=>{observer.disconnect();cancelAnimationFrame(frame);dialog.remove();};
 dialog.showModal();observer.observe(canvas);
 restore(state,false);
 return dialog;
}
