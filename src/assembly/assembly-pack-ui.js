import {assemblyText} from './assembly-i18n.js';
import {instanceFootprint} from './assembly.js';
import {applyPacking,packingObstacles} from './assembly-packing.js';

// The preview is a planar projection in millimetres. Draw a union of triangles
// with consistent winding so back faces cannot cancel front faces or fill holes.
function topView(canvas,layout,fixtures,margin,mode){
 const {width,height}=canvas.getBoundingClientRect();
 if(!width||!height)return;
 const dpr=Math.min(devicePixelRatio||1,2);
 canvas.width=Math.ceil(width*dpr);canvas.height=Math.ceil(height*dpr);
 const c=canvas.getContext('2d'),[w,h]=layout.size,scale=Math.min((width-32)/w,(height-32)/h);
 if(!(scale>0))return;
 c.scale(dpr,dpr);c.translate((width-w*scale)/2,(height+h*scale)/2);c.scale(scale,-scale);
 c.fillStyle='#253848';c.fillRect(0,0,w,h);
 c.strokeStyle='#8cbbd8';c.lineWidth=1/scale;c.strokeRect(0,0,w,h);
 c.beginPath();c.rect(0,0,w,h);c.clip();
 if(margin>0&&margin*2<Math.min(w,h)){
  c.strokeStyle='#dfbf79';c.setLineDash([4/scale,4/scale]);c.strokeRect(margin,margin,w-2*margin,h-2*margin);c.setLineDash([]);
 }
 const paths=new Map(),colors=new Map(layout.sources.map((s,i)=>[s.id,['#7dc9ef','#85cebb','#bab6f4','#e8bd82','#d899bf'][i%5]]));
 for(const item of layout.instances){
  const shape=instanceFootprint(layout,item);
  let path=paths.get(shape);
  if(!path){
   path=new Path2D();paths.set(shape,path);
   const t=shape.xy;
   if(shape.solidBox)path.rect(0,0,...shape.size);
   else for(let i=0;i<t.length;i+=6){
    const cross=(t[i+2]-t[i])*(t[i+5]-t[i+1])-(t[i+3]-t[i+1])*(t[i+4]-t[i]);
    if(!cross)continue;
    const a=cross>0?i+2:i+4,b=cross>0?i+4:i+2;
    path.moveTo(t[i],t[i+1]);path.lineTo(t[a],t[a+1]);path.lineTo(t[b],t[b+1]);path.closePath();
   }
  }
  c.save();c.translate(item.position[0],item.position[1]);
  c.fillStyle=item.id===layout.selectedId?'#cbebff':mode==='fill'&&item.sourceId!==layout.instances.find(i=>i.id===layout.selectedId).sourceId?'#8195a8':colors.get(item.sourceId);
  c.fill(path);c.restore();
 }
 for(const obstacle of packingObstacles(fixtures)){
  c.fillStyle='#e7745fb0';c.fillRect(obstacle.x,obstacle.y,obstacle.w,obstacle.h);
  c.strokeStyle='#ffa99a';c.strokeRect(obstacle.x,obstacle.y,obstacle.w,obstacle.h);
 }
}

// Keep source files, CAD links and unrelated project data on the main
// thread. One source mesh per file is cloned, even for a large array.
function planningInput(a){
 return {size:a.size,selectedId:a.selectedId,instances:a.instances,sources:a.sources.map(({id,name,model,source})=>({
  id,name,model:{size:model.size,triangles:model.triangles,cadTessellationToleranceMM:model.cadTessellationToleranceMM??source?.step?.toleranceMM}
 }))};
}
export function createPackingDialog({get,commit,getFixtures}){
 const t=assemblyText,dialog=document.createElement('dialog');
 dialog.className='asm-pack-dialog';dialog.id='asm-pack-dialog';
 dialog.setAttribute('data-i18n-skip','');dialog.setAttribute('aria-labelledby','asm-pack-title');
 dialog.innerHTML=`
 <header><h2 id="asm-pack-title"></h2><button type="button" id="asm-pack-close">×</button></header>
 <div class="asm-pack-main">
  <div class="asm-pack-map">
   <div><span data-key="packStock"></span><strong id="asm-pack-size"></strong></div>
   <canvas id="asm-pack-view" role="img"></canvas>
   <div><span id="asm-pack-clamps" data-key="packClamp"></span><span id="asm-pack-metrics"></span></div>
  </div>
  <div class="asm-pack-options">
   <strong id="asm-pack-name"></strong><p id="asm-pack-help"></p>
   <label><span data-key="packGap"></span><input id="asm-pack-gap" type="number" min="0" step="any" value="5" required></label>
   <label><span data-key="packMargin"></span><input id="asm-pack-margin" type="number" min="0" step="any" value="2" required></label>
   <label><span data-key="packZ"></span><select id="asm-pack-turn">
    <option value="0" data-key="packKeep"></option><option value="180">0° / 180°</option><option value="90" selected>0° / 90° / 180° / 270°</option>
   </select></label>
   <button type="button" id="asm-pack-preview" data-key="packPreview"></button>
   <p class="asm-pack-caution" data-key="packCaution"></p>
  </div>
 </div>
 <footer><div id="asm-pack-status" role="status" aria-live="polite"></div>
  <button type="button" id="asm-pack-cancel" data-key="cancel"></button>
  <button type="button" id="asm-pack-apply" data-key="packApply" disabled></button>
 </footer>`;
 document.body.append(dialog);
 const $=key=>dialog.querySelector('#asm-pack-'+key);
 let mode,origin,fixtures,worker,proposal=null;
 const options=()=>({mode,gap:$('gap').valueAsNumber,margin:$('margin').valueAsNumber,turn:Number($('turn').value)});
 const current=()=>get()===origin&&JSON.stringify(getFixtures())===JSON.stringify(fixtures);
 const message=(text,error=false)=>{$('status').textContent=text;$('status').classList.toggle('asm-error',error);};
 const render=()=>{
  if(!dialog.open||!origin)return;
  const shown=proposal??origin;
  $('metrics').textContent=t('total')+' · '+shown.instances.length;
  topView($('view'),shown,fixtures,options().margin,mode);
 };
 function stop(){
  worker?.terminate();worker=null;proposal=null;
  $('apply').disabled=true;$('preview').disabled=false;dialog.removeAttribute('aria-busy');
 }
 function discard(){stop();message('');render();}
 function failed(error){
  stop();render();const msg=error?.message;
  message(t(msg?.startsWith('assembly.')?msg:'assembly.packFailed'),true);
 }
 function calculate(){
  stop();
  if(!current()){message(t('wait'),true);return;}
  const config=options();
  if(![config.gap,config.margin].every(n=>Number.isFinite(n)&&n>=0)){failed(Error('assembly.packOptions'));return;}
  try{
   $('preview').disabled=true;dialog.setAttribute('aria-busy','true');message(t('packBusy'));
   const job=worker=new Worker('./assembly-pack-worker.js',{type:'module'});
   job.onerror=()=>{if(worker===job)failed();};
   job.onmessageerror=job.onerror;
   job.onmessage=({data})=>{
    if(worker!==job||!dialog.open)return;
    stop();
    if(!current()){message(t('wait'),true);return;}
    if(data.error){failed(Error(data.error));return;}
    try{
     proposal=applyPacking(origin,config,fixtures,data.result);
     const {added,rotations,capped}=data.result;
     message([mode==='fill'?t('packCopies')+' · '+added:'',t('packTurned')+' · '+rotations,capped?t('packCapped'):''].filter(Boolean).join('   /   '));
     $('apply').disabled=false;render();
    }catch(e){failed(e);}
   };
   job.postMessage({layout:planningInput(origin),options:config,fixtures});
  }catch(e){failed(e);}
 }
 function close(){
  stop();origin=fixtures=null;
  if(dialog.open)dialog.close();
 }
 function open(method){
  stop();origin=get();fixtures=structuredClone(getFixtures());mode=method;
  const fill=mode==='fill',part=origin.instances.find(p=>p.id===origin.selectedId);
  for(const n of dialog.querySelectorAll('[data-key]'))n.textContent=t(n.dataset.key);
  $('title').textContent=t(fill?'packFill':'packNest');
  $('name').textContent=fill?part.name:t('packSources')+' · '+origin.sources.length;
  $('help').textContent=t(fill?'packFillHelp':'packNestHelp');
  $('size').textContent=origin.size.slice(0,2).map(n=>Number(n.toFixed(3))).join(' × ')+' mm';
  $('clamps').hidden=!fixtures.length;
  $('view').setAttribute('aria-label',t('packStock'));
  $('close').setAttribute('aria-label',t('cancel'));
  dialog.showModal();$('gap').focus();render();calculate();
 }
 $('close').onclick=$('cancel').onclick=close;
 dialog.oncancel=e=>{e.preventDefault();close();};
 $('preview').onclick=calculate;
 $('apply').onclick=()=>{
  if(!proposal||!current()){stop();message(t('wait'),true);return;}
  try{commit(proposal);close();}catch(error){failed(error);}
 };
 dialog.oninput=discard;
 dialog.onkeydown=e=>{
  e.stopPropagation();
  if(e.key==='Escape'){e.preventDefault();close();return;}
  if(e.key==='Enter'&&e.target.tagName==='INPUT'){e.preventDefault();calculate();}
 };
 if(typeof ResizeObserver==='function')new ResizeObserver(render).observe($('view'));
 return {open,close,isOpen:()=>dialog.open};
}
