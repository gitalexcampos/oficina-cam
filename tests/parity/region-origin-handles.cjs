// Real XYZ stock picker at the first shank stop. Only the entry button
// is clicked (again to cancel). Never activate a handle, Play or Reset.
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {join}=require('node:path');

// Hold identities in the reference page, without serializing project data.
function observe(){
 const get=id=>document.getElementById(id),el=k=>get('sim-'+k);
 const owner=sim,stock=sim.stock,parameters=sim.currentParameters,part=model,job=result;
 const input=get('pick-zero'),group=get('zero-handles'),clicks=[];
 const onClick=e=>clicks.push({id:e.currentTarget.id,trusted:e.isTrusted});
 const targets=[input,group,el('play'),el('reset')];
 for(const target of targets)target.addEventListener('click',onClick,true);
 async function sample(){
  await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
  const view=get('view'),b=view.getBoundingClientRect(),s=sim.stock;
  const box=e=>{
   if(!e||!e.getClientRects().length||getComputedStyle(e).visibility!=='visible')return null;
   const r=e.getBoundingClientRect();
   return r.width&&r.height?[r.x-b.x,r.y-b.y,r.width,r.height]:null;
  };
  const describe=e=>{
   if(!e)return null;
   const style=getComputedStyle(e);
   const keys=['color','backgroundColor','fontFamily','fontSize','fontWeight','lineHeight','border',
    'borderRadius','boxShadow','transform','touchAction','pointerEvents','zIndex'];
   return {domId:e.id,text:e.textContent,aria:e.getAttribute('aria-label'),title:e.title,
    box:box(e),hidden:e.hidden,disabled:e.disabled,pressed:e.getAttribute('aria-pressed'),
    style:Object.fromEntries(keys.map(k=>[k,style[k]]))};
  };
  const num=id=>Number(get(id).value)||0;
  const [w,d,h]=model.size,mx=num('marginX'),my=num('marginY');
  const top=num('top'),bottom=-h-Math.max(0,num('bottomMargin'));
  const origin=currentOrigin(),point=Number(get('originPoint').value),ref=get('originRef').value;
  const setup={size:model.size,mx,my,top,bottom,ref,point,z:get('originZ').value,
   geometry:!!get('originRef').geometry,position:origin.position,axes:origin.axes,offset:activeWorkOffset(),
   revision:projectRevision,dirty:projectDirty,entries:entries.length,draftPending,editingDirty};
  const handles=Array.from(group.querySelectorAll('button.zero-handle'),button=>{
   const plane=button.dataset.zeroPlane,point=Number(button.dataset.zeroPoint);
   const xyz=[-mx+(w+2*mx)*(point%3)/2,-my+(d+2*my)*Math.floor(point/3)/2,
    plane==='stock-top'?top:bottom];
   const projection=faceProjection(xyz);
   const center=pickingZero?[parseFloat(button.style.left),parseFloat(button.style.top)]:null;
   const hit=center&&document.elementFromPoint(b.x+center[0],b.y+center[1]);
   // The DOM has no per-handle id. Preserve that fact alongside a stable key.
   return {id:plane+':'+point,plane,point,xyz,projection,center,...describe(button),
    hit:!!hit&&button.contains(hit),cover:hit?(hit.id||hit.className?.toString()||hit.localName):null};
  });
  const e=sim.safety.event;
  const hit=e?{component:e.component,obstacle:e.obstacle,collision:e.collision,fraction:e.fraction,gap:e.gap}:null;
  const bits=await crypto.subtle.digest('SHA-256',s.heights);
  const cube=document.querySelector('.view-cube'),parent=view.parentElement;
  const controls=['timeline','timeline-handle','timeline-reset','reset','time','position','volume','progress','percent'];
  return {same:owner===sim&&stock===s&&parameters===sim.currentParameters&&part===model&&job===result,
   setup,handles,picking:pickingZero,preview:!!zeroPick?.preview,points:zeroPick?.points.length??0,
   toolBounds:{radius:sim.safety.bounds.radius,top:sim.safety.bounds.top},
   showLimits:get('showlimits').checked,showPaths:el('show-paths').checked,
   picker:describe(input),group:box(group),message:describe(get('zero-pick-message')),
   viewport:box(parent),legend:box(parent.querySelector('.legend')),dock:document.body.dataset.dock??'',
   touch:box(parent.querySelector('.touch-picking')),summary:describe(parent.querySelector('.touch-summary')),
   finish:describe(parent.querySelector('.touch-finish')),clicks:clicks.slice(),
   rect:[b.x,b.y,b.width,b.height],camera:cameraFrame,view:[yaw,pitch,roll,panX,panY,zoom],
   samples:[sim.position,[0,0,0],[72,0,0],[0,72,0],[72,72,0],[36,36,s.bottom]].map(p=>faceProjection(p)),
   timeline:controls.map(k=>box(el(k))),fields:[box(el('region')),box(el('quality'))],
   cube:box(cube),home:box(cube?.querySelector('.cube-home')),contactBox:box(el('contact')),
   safetyBox:box(el('safety')),playBox:box(el('play')),
   time:sim.time,target:simTarget,last:simLast,frame:simFrame,active:simActive,open:simulationPanelOpen,
   playing:simPlaying,paused:sim.safety.paused,acknowledged:!!sim.safety.checkpoint().acknowledged,hit,
   position:sim.position.slice(),index:sim.index,kind:sim.kind,revision:s.revision,volume:s.removed,
   heights:Array.from(new Uint8Array(bits),v=>v.toString(16).padStart(2,'0')).join(''),
   quality:el('quality').value,selected:el('region').value,region:s.region?.id??'',stockQuality:s.quality,
   nx:s.nx,ny:s.ny,speed:Number(el('speed').value),progress:Number(el('progress').value),
   focus:document.activeElement.id,ring:document.activeElement.matches(':focus-visible'),
   level:el('safety').dataset.level,alertTitle:el('alert-title').textContent,
   alertHit:el('alert-hit').textContent,contact:el('contact').hidden?'':el('contact').textContent,
   toolVisible:el('show-tool').checked,
   texts:['time','position','volume','state','play','percent'].map(k=>el(k).textContent)};
 }
 return {sample,close(){for(const target of targets)target.removeEventListener('click',onClick,true)}};
}

function checkHandles(row){
 const {setup,handles,rect:[,,w,h]}=row;
 assert.equal(handles.length,18);
 assert.equal(new Set(handles.map(b=>b.aria)).size,18);
 for(const [i,b] of handles.entries()){
  const top=i<9,point=i%9,plane=top?'stock-top':'stock-bottom';
  assert.equal(b.id,plane+':'+point);
  assert.equal(b.text,point===4?'◎':top?'●':'◆');
  assert.ok(!b.disabled&&b.title&&b.aria);
  assert.equal(b.pressed,String(setup.ref==='stock'&&setup.point===point&&setup.z===plane));
  const [x,y]=b.projection,[u,v]=handles[top?i+9:i-9].projection;
  const sx=x+(Math.hypot(x-u,y-v)<34?(top?-19:19):0);
  assert.equal(b.hidden,sx<16||sx>w-16||y<16||y>h-16);
  assert.equal(!!b.box,!b.hidden);
  // CSSOM serializes inline px to limited precision. Keep the unrounded
  // leader endpoint separately from both that value and the DOM layout box.
  b.anchor=[sx,y];
  assert.ok(b.center.every(Number.isFinite));
  if(b.box){
   const [l,t,width,height]=b.box;
   assert.ok(Math.abs(l+width/2-sx)<=1/64&&Math.abs(t+height/2-y)<=1/64,b.id+' DOM layout unit');
  }
 }
}

require('./assembly-reference.cjs')({name:'region-origin-handles',file:__filename,ops:['parallel'],
 async check({page,by,hit,mode,record,region,progress,hasTouch,probe,dir,hash}){
  const raw=fs.readFileSync('artifacts/131/region-resume/reference/report.json');
  assert.equal(hash(raw),'5f710957d2efac1c5d289fe38ded30d9b6673b2bd67f71bf07e5e0f33cc54773');
  const source=JSON.parse(raw);
  assert.equal(source.sha,'fe9df17bdc9875d3366f924650b79fb10d4da0c5');
  const script=name=>hash(fs.readFileSync(join(__dirname,name),'utf8').replaceAll(/\r\n/g,'\n'));
  assert.equal(script('assembly-reference.cjs'),source.producer);
  assert.equal(script('region-resume.cjs'),source.script);
  const run=source.runs.find(r=>r.mode===mode&&r.op==='parallel');
  assert.ok(run.passed&&!run.errors.length);
  assert.deepEqual([record.width,record.height,hasTouch],[run.width,run.height,run.hasTouch]);
  const control=run.states.find(s=>s.state==='stop');
  await by('#sim-speed').press('Home');
  await region.scrollIntoViewIfNeeded();
  assert.deepEqual(await page.evaluate(()=>{
   const {operation,tool,diameter,step}=result.p;
   return [operation,tool,diameter,step,activeWorkOffset(),document.getElementById('assembly-mode').value,
    sim.time,simTarget,simPlaying,!!sim.safety.event];
  }),['parallel','ball',4,1,'G54','fixed',0,0,false,false]);
  await progress.press('End');
  await page.waitForFunction(()=>sim.safety.paused&&!simPlaying&&!simFrame,null,{timeout:45000});
  const observation=await page.evaluateHandle(observe);
  const expected=[];
  async function capture(state){
   const picking=state==='pick';
   const b=await by('#view').boundingBox();
   await page.mouse.move(b.x+b.width/2,b.y+b.height/2);
   const row=await observation.evaluate(o=>o.sample());
   for(const k of ['time','target','last','frame','playing','paused','acknowledged','hit','position',
    'index','kind','revision','volume','heights','quality','selected','region','stockQuality','nx','ny',
    'speed','progress','level','alertTitle','alertHit','contact','toolVisible','texts','view']){
    assert.deepEqual(row[k],control[k],mode+' '+state+' '+k);
   }
   assert.ok(row.active&&row.open&&row.same&&row.hit.collision&&row.contactBox);
   assert.deepEqual(row.clicks,expected);
   assert.equal(row.picking,picking);
   assert.equal(row.picker.pressed,String(picking));
   assert.equal(row.picker.text,picking?'✕ Cancelar':'⊙ Definir zero');
   assert.ok(row.picker.box&&!row.picker.disabled&&!row.points&&!row.preview);
   assert.equal(row.focus,state==='stop'?control.focus:'pick-zero');
   assert.equal(row.ring,state==='stop'?control.ring:false);
   assert.equal(!!row.group,picking);
   assert.equal(!!row.touch,picking&&hasTouch);
   assert.equal(!!row.message.box,picking&&!hasTouch);
   assert.deepEqual(row.setup.size,run.setup.size);
   if(state!=='stop')for(const k of ['setup','showLimits','showPaths','toolBounds']){
    assert.deepEqual(row[k],record.states[0][k],mode+' '+state+' '+k);
   }
   if(picking){
    assert.equal(row.camera.anchorY,-10);
    assert.equal(row.legend,null);
    assert.equal(row.message.text,'Escolha o zero no topo (●) ou na base (◆) do bloco. XY e Z serão atualizados.');
    if(hasTouch){
     assert.equal(row.finish.text,'Cancelar');
     assert.equal(row.summary.text,row.message.text);
    }
    checkHandles(row);
   }else{
    for(const k of ['rect','samples','timeline','contactBox','cube','home','playBox']){
     assert.deepEqual(row[k],control[k],mode+' '+state+' '+k);
    }
    assert.ok(row.handles.every(h=>!h.box&&!h.hit));
    if(state==='cancel')assert.deepEqual(row.camera,record.states[0].camera);
   }
   if(!probe){
    const file=mode+'-'+state+'.png';
    const bytes=await page.screenshot({path:join(dir,file)});
    row.shot={file,hash:hash(bytes)};
   }
   console.log(mode,state,row.rect,row.focus,row.ring,row.handles.filter(b=>b.hit).length);
   record.states.push({state,...row});
  }
  try{
   await capture('stop');
   for(const state of ['pick','cancel']){
    await hit('#pick-zero');
    expected.push({id:'pick-zero',trusted:true});
    await page.waitForFunction(on=>pickingZero===on&&
     document.getElementById('zero-handles').hidden!==on,state==='pick');
    await capture(state);
   }
  }finally{
   await observation.evaluate(o=>o.close());
   await observation.dispose();
  }
 }}).catch(e=>{console.error(e);process.exitCode=1});
