// Apply one stock origin to the disposable portable example. No project IO,
// NC action or continuation through the safety stop.
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {join}=require('node:path');

function observe(){
 const get=id=>document.getElementById(id),el=k=>get('sim-'+k);
 const part=model,job=result,owner=sim,stock=sim.stock,parameters=sim.currentParameters;
 const view=get('view'),group=get('zero-handles'),picker=get('pick-zero');
 const selector='button.zero-handle[data-zero-plane="stock-bottom"][data-zero-point="4"]';
 const events=[];
 const log=e=>{
  const h=e.target.closest('button.zero-handle');
  events.push({type:e.type,trusted:e.isTrusted,control:e.currentTarget.id,
   handle:h?h.dataset.zeroPlane+':'+h.dataset.zeroPoint:null,
   x:e.clientX,y:e.clientY,pointer:e.pointerType,focus:document.activeElement.id});
 };
 for(const button of [picker,group,el('play'),el('reset'),get('generate'),get('export'),get('code')]){
  for(const type of ['pointerdown','click'])button.addEventListener(type,log,true);
 }
 const ids=['originRef','originPoint','originZ','originAxis','originX','originY','originZValue',
  'marginX','marginY','top','bottomMargin','safe'];
 const text=id=>get(id).textContent;
 function target(){
  const matches=group.querySelectorAll(selector),button=matches[0];
  if(matches.length!==1||button.hidden||button.disabled||group.hidden||!pickingZero||
   projectIOBusy||recalculationRun||zeroPick?.points.length!==0||!sim?.safety.paused||
   sim!==owner||result!==job||model!==part||simPlaying||simFrame)throw Error('Unexpected origin target');
  const r=button.getBoundingClientRect(),b=view.getBoundingClientRect();
  const x=r.x+r.width/2,y=r.y+r.height/2;
  const reaches=(u,v)=>document.elementFromPoint(u,v)?.closest('button.zero-handle')===button;
  if(!r.width||!r.height||!reaches(x,y)||!reaches(Math.round(x),Math.round(y)))
   throw Error('Center of bottom handle obstructed');
  return {id:button.dataset.zeroPlane+':'+button.dataset.zeroPoint,aria:button.getAttribute('aria-label'),
   title:button.title,pressed:button.getAttribute('aria-pressed'),box:[r.x-b.x,r.y-b.y,r.width,r.height],
   local:[x-b.x,y-b.y],page:[x,y],hit:true,roundedHit:true};
 }
 async function sample(){
  await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
  const b=view.getBoundingClientRect();
  const box=e=>{
   if(!e||!e.getClientRects().length||getComputedStyle(e).visibility!=='visible')return null;
   const r=e.getBoundingClientRect();
   return r.width&&r.height?[r.x-b.x,r.y-b.y,r.width,r.height]:null;
  };
  const describe=e=>e?{text:e.textContent,box:box(e),hidden:e.hidden,disabled:e.disabled,
   pressed:e.getAttribute('aria-pressed')}:null;
  const num=id=>Number(get(id).value)||0;
  const origin=currentOrigin(),mx=num('marginX'),my=num('marginY'),top=num('top');
  const bottom=-model.size[2]-Math.max(0,num('bottomMargin'));
  const setup={size:model.size,mx,my,top,bottom,ref:get('originRef').value,
   point:num('originPoint'),z:get('originZ').value,geometry:!!get('originRef').geometry,
   position:origin.position,axes:origin.axes,offset:activeWorkOffset(),revision:projectRevision,
   dirty:projectDirty,entries:entries.length,draftPending,editingDirty};
  // Whitelist only machining parameters and editor state. No draft names,
  // project identifiers, paths, model payloads or serialized documents.
  const d=captureProjectDraft(),p=d.parameters;
  const draft={operation:p.operation,tool:p.tool,diameter:p.diameter,step:p.step,
   pending:d.pending,editing:d.editingId!==null,editingDirty:d.editingDirty,shelf:$.shelf.length,
   rotationPending:d.rotationPending,needsAreaReview:d.needsAreaReview,collisionBlocked:!!d.collisionBlocked,
   parameters:Object.fromEntries(ids.map(id=>[id,p[id]]))};
  const originFields=Object.fromEntries(ids.map(id=>[id,get(id).value]));
  const choices=Array.from(document.querySelectorAll('[data-origin-point]'),e=>({
   point:+e.dataset.originPoint,selected:e.classList.contains('selected'),pressed:e.getAttribute('aria-pressed')}));
  const summaries=Object.fromEntries(['origin-axis-summary','origin-summary','origin-coordinates',
   'origin-clearance','origin-badge','limits-summary'].map(id=>[id,text(id)]));
  const calculation={version,result:!!result,worker:!!worker,recalculating:!!recalculationRun,
   generate:describe(get('generate')),exportDisabled:get('export').disabled,codeDisabled:get('code').disabled,
   passes:text('passes'),points:text('points'),limitsHidden:get('limits-result').hidden};
  const status={kind:get('calculation-status').dataset.kind,panel:describe(get('calculation-status')),
   footer:describe(get('status')),progressHidden:get('calculation-progress')?.hidden??null};
  const h=sim?.safety.event,s=sim?.stock,viewport=view.parentElement;
  const bits=await crypto.subtle.digest('SHA-256',stock.heights);
  const previousStock={revision:stock.revision,volume:stock.removed,time:owner.time,
   heights:Array.from(new Uint8Array(bits),v=>v.toString(16).padStart(2,'0')).join('')};
  const controls=['timeline','timeline-handle','timeline-reset','reset','time','position','volume','progress','percent'];
  return {setup,origin,originFields,choices,summaries,draft,calculation,status,
   sameModel:part===model,same:owner===sim&&stock===s&&parameters===sim.currentParameters&&job===result,
   events:events.slice(),picking:pickingZero,points:zeroPick?.points.length??0,preview:!!zeroPick?.preview,
   picker:describe(picker),message:describe(get('zero-pick-message')),group:box(group),handle:box(group.querySelector(selector)),
   touch:box(viewport.querySelector('.touch-picking')),summary:describe(viewport.querySelector('.touch-summary')),
   focus:document.activeElement.id,ring:document.activeElement.matches(':focus-visible'),
   rect:[b.x,b.y,b.width,b.height],camera:cameraFrame,view:[yaw,pitch,roll,panX,panY,zoom],
   projectedOrigin:faceProjection(origin.position),
   simPresent:!!sim,active:simActive,open:simulationPanelOpen,playing:simPlaying,
   time:sim?.time??null,target:simTarget,last:simLast,frame:simFrame,index:sim?.index??null,
   kind:sim?.kind??null,position:sim?.position.slice()??null,revision:s?.revision??null,
   volume:s?.removed??null,heights:s?previousStock.heights:null,previousStock,
   paused:sim?.safety.paused??null,acknowledged:sim?!!sim.safety.checkpoint().acknowledged:null,
   hit:h?{component:h.component,obstacle:h.obstacle,collision:h.collision,fraction:h.fraction,gap:h.gap}:null,
   safetyBox:box(el('safety')),contactBox:box(el('contact')),contact:el('contact').hidden?'':el('contact').textContent,
   timeline:controls.map(k=>box(el(k))),fields:[box(el('region')),box(el('quality'))],
   disabled:Object.fromEntries(['play','reset','end','progress','view','inspect','quality'].map(k=>[k,el(k).disabled])),
   quality:el('quality').value,selected:el('region').value,speed:num('sim-speed'),progress:num('sim-progress'),
   texts:['time','position','volume','state','play','percent'].map(k=>el(k).textContent)};
 }
 return {target,sample};
}

require('./assembly-reference.cjs')({name:'region-origin-apply',file:__filename,ops:['parallel'],
 async check({page,by,hit,mode,record,region,progress,hasTouch,probe,dir,hash}){
  const raw=fs.readFileSync('artifacts/131/region-origin-handles/reference/report.json');
  assert.equal(hash(raw),'261fca1d9099f9c8ecfdd6c92f1502279644bdf8323c685b26a6f52636ff6754');
  const ref=JSON.parse(raw);
  assert.equal(ref.sha,'fe9df17bdc9875d3366f924650b79fb10d4da0c5');
  const script=name=>hash(fs.readFileSync(join(__dirname,name+'.cjs'),'utf8').replaceAll('\r\n','\n'));
  assert.equal(script('assembly-reference'),ref.producer);
  assert.equal(script('region-origin-handles'),ref.script);
  const run=ref.runs.find(r=>r.mode===mode&&r.op==='parallel');
  assert.ok(run.passed&&!run.errors.length);
  assert.deepEqual([record.width,record.height,hasTouch],[run.width,run.height,run.hasTouch]);
  const control=state=>run.states.find(s=>s.state===state);
  const center=control('pick').handles.find(h=>h.id==='stock-bottom:4');
  assert.ok(center.hit&&center.box&&!center.hidden&&!center.disabled);

  await by('#sim-speed').press('Home');
  await region.scrollIntoViewIfNeeded();
  assert.deepEqual(await page.evaluate(()=>{
   const {operation,tool,diameter,step}=result.p;
   return [operation,tool,diameter,step,activeWorkOffset(),document.getElementById('assembly-mode').value,
    sim.time,simTarget,simPlaying,!!sim.safety.event,entries.length];
  }),['parallel','ball',4,1,'G54','fixed',0,0,false,false,0]);
  await progress.press('End');
  await page.waitForFunction(()=>sim.safety.paused&&!simPlaying&&!simFrame,null,{timeout:45000});
  const watch=await page.evaluateHandle(observe);
  async function capture(state){
   const b=await by('#view').boundingBox();
   await page.mouse.move(b.x+b.width/2,b.y+b.height/2);
   const row=await watch.evaluate(o=>o.sample());
   assert.ok(row.sameModel&&!row.playing&&!row.frame&&!row.points&&!row.preview);
   assert.equal(row.picking,state==='pick');
   assert.equal(row.picker.pressed,String(row.picking));
   assert.equal(!!row.group,row.picking);
   assert.equal(row.setup.offset,'G54');
   const actions=state==='stop'?[]:['pick-zero'];
   if(state==='applied')actions.push('zero-handles');
   for(const type of ['pointerdown','click']){
    const events=row.events.filter(e=>e.type===type);
    assert.deepEqual(events.map(e=>e.control),actions);
    assert.ok(events.every(e=>e.trusted));
    if(state==='applied')assert.equal(events.at(-1).handle,center.id);
   }
   if(state!=='applied'){
    const base=control(state);
    for(const k of ['setup','picking','focus','ring','rect','view','camera','time','target','position','index',
     'revision','heights','volume','paused','acknowledged','hit','contact','texts','speed','progress']){
     assert.deepEqual(row[k],base[k],mode+' '+state+' '+k);
    }
    assert.ok(row.same&&row.active&&row.open&&row.simPresent&&row.calculation.result);
   }
   if(!probe){
    const file=mode+'-'+state+'.png';
    const bytes=await page.screenshot({path:join(dir,file)});
    row.shot={file,hash:hash(bytes)};
   }
   record.states.push({state,...row});
   console.log(mode,state,row.focus,row.setup.position,row.setup.revision,row.calculation.result,row.simPresent);
   return row;
  }

  try{
   const stop=await capture('stop');
   await hit('#pick-zero');
   await page.waitForFunction(()=>pickingZero&&!document.getElementById('zero-handles').hidden);
   const pick=await capture('pick');
   assert.deepEqual(pick.draft,stop.draft);
   assert.deepEqual(pick.originFields,stop.originFields);
   const target=record.target=await watch.evaluate(o=>o.target());
   for(const k of ['id','aria','title','pressed','box'])assert.deepEqual(target[k],center[k],k);
   if(hasTouch)await page.touchscreen.tap(...target.page);
   else await page.mouse.click(...target.page);
   await page.waitForFunction(()=>!pickingZero&&!sim&&!result&&!simFrame);
   const applied=await capture('applied');
   const {setup,origin,choices,calculation,status,draft}=applied;
   assert.deepEqual([setup.ref,setup.point,setup.z,setup.geometry],['stock',4,'stock-bottom',false]);
   assert.deepEqual(origin.position,center.xyz);
   assert.deepEqual(origin.axes,stop.origin.axes);
   assert.equal(origin.zLabel,'Base do bloco');
   assert.deepEqual(choices.filter(c=>c.selected).map(c=>c.point),[4]);
   assert.ok(choices.every(c=>c.pressed===String(c.selected)));
   record.changedFields=Object.keys(applied.originFields).filter(k=>applied.originFields[k]!==pick.originFields[k]);
   assert.deepEqual(record.changedFields,['originPoint','originZ']);
   assert.deepEqual([draft.parameters.originRef,draft.parameters.originPoint,draft.parameters.originZ],
    ['stock',4,'stock-bottom']);
   assert.deepEqual([draft.pending,draft.editingDirty,draft.shelf,setup.entries],
    [pick.draft.pending,pick.draft.editingDirty,pick.draft.shelf,0]);
   assert.ok(setup.dirty&&setup.revision>pick.setup.revision&&calculation.version>pick.calculation.version);
   assert.ok(!calculation.result&&!calculation.worker&&!calculation.recalculating&&!calculation.generate.disabled);
   assert.ok(calculation.exportDisabled&&calculation.codeDisabled);
   assert.deepEqual([calculation.passes,calculation.points],['—','—']);
   assert.ok(!applied.simPresent&&!applied.active&&!applied.target&&!applied.progress&&!applied.contactBox);
   assert.deepEqual(applied.previousStock,stop.previousStock);
   for(const k of ['play','reset','end','progress','view','inspect'])assert.ok(applied.disabled[k]);
   assert.equal(applied.focus,'pick-zero');
   assert.equal(status.kind,'info');
   assert.equal(status.panel.text,'Zero definido na vista 3D: base do bloco. Calcule novamente o percurso.');
   assert.equal(status.footer.text,status.panel.text);
   assert.equal(applied.message.text,'XY: centro do bloco. Z: Base do bloco. Recalcule o percurso.');
  }finally{await watch.dispose()}
 }}).catch(e=>{console.error(e);process.exitCode=1});
