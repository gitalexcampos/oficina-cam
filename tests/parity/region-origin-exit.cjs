// Escape from the stock picker after a Top view. The tablet's own
// bottom action closes the active picker by delegating to its toggle.
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {join}=require('node:path');

function observe(){
 const by=id=>document.getElementById(id);
 const owner=sim,material=sim.stock,monitor=sim.safety,source=result;
 const revision=projectRevision,calc=version,edits=cameraEdits;
 const picker=by('pick-zero'),finish=document.querySelector('.touch-finish');
 const events=[];
 const prior=simulationViewBefore;
 const restored=[prior.yaw,prior.pitch,prior.roll,prior.panX,prior.panY,prior.zoom];
 function log(e){
  const target=e.target.closest?.('button');
  events.push({kind:e.type,key:e.key,button:target?.id||target?.className,
   trusted:e.isTrusted,active:pickingZero});
 }
 document.addEventListener('click',log,true);
 document.addEventListener('keydown',log,true);
 async function sample(){
  await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
  const rect=el=>{
   if(!el||!el.getClientRects().length||getComputedStyle(el).visibility!=='visible')return null;
   const {x,y,width,height}=el.getBoundingClientRect();
   return [x,y,width,height];
  };
  const focus=document.activeElement;
  const hash=await crypto.subtle.digest('SHA-256',material.heights);
  return {events:events.splice(0),view:[yaw,pitch,roll,panX,panY,zoom],
   picking:pickingZero,geometry:zeroPick?.points.length??0,pressed:picker.getAttribute('aria-pressed'),
   label:picker.textContent,hint:zeroPick?.hint??null,
   focus:focus.id||focus.dataset.panel||focus.tagName,ring:focus.matches(':focus-visible'),
   screen:rect(by('view')),finish:rect(finish),picker:rect(picker),group:rect(by('zero-handles')),
   active:simActive,open:simulationPanelOpen,clock:sim?[sim.time,simTarget,simLast,+simPlaying,+!!simFrame]:null,
   restored,hasOwner:!!sim,priorCleared:!simulationViewBefore,hasResult:source===result,
   sameVersion:calc===version,hidden:by('sim-timeline').hidden,paths:by('showpath').checked,
   limits:by('showlimits').checked,priorLimits:prior.showLimits,
   paused:monitor.paused,acknowledged:!!monitor.checkpoint().acknowledged,
   same:owner===sim&&material===sim.stock&&monitor===sim.safety&&source===result&&calc===version,
   project:{revision:projectRevision,delta:projectRevision-revision,cameraEdits:cameraEdits-edits,dirty:projectDirty},
   heights:Array.from(new Uint8Array(hash),x=>x.toString(16).padStart(2,'0')).join('')};
 }
 return {sample,close(){
  document.removeEventListener('click',log,true);
  document.removeEventListener('keydown',log,true);
 }};
}

require('./assembly-reference.cjs')({name:'region-origin-exit',file:__filename,ops:['parallel'],
 async check({page,by,hit,mode,record,region,progress,hasTouch,probe,dir,hash}){
  const raw=fs.readFileSync('artifacts/131/region-origin-handles/reference/report.json');
  assert.equal(hash(raw),'261fca1d9099f9c8ecfdd6c92f1502279644bdf8323c685b26a6f52636ff6754');
  const source=JSON.parse(raw);
  assert.equal(source.sha,'fe9df17bdc9875d3366f924650b79fb10d4da0c5');
  const script=file=>hash(fs.readFileSync(join(__dirname,file+'.cjs'),'utf8').replaceAll('\r\n','\n'));
  assert.equal(script('assembly-reference'),source.producer);
  assert.equal(script('region-origin-handles'),source.script);
  const run=source.runs.find(r=>r.mode===mode&&r.op==='parallel');
  assert.ok(run.passed&&!run.errors.length);
  assert.deepEqual([record.width,record.height,hasTouch],[run.width,run.height,run.hasTouch]);
  const [stop,pick]=run.states;
  await by('#sim-speed').press('Home');
  await region.scrollIntoViewIfNeeded();
  await progress.press('End');
  await page.waitForFunction(()=>sim.safety.paused&&!simPlaying&&!simFrame,null,{timeout:45000});
  const watch=await page.evaluateHandle(observe);
  async function capture(state,on){
   const row=await watch.evaluate(m=>m.sample());
   const closed=state==='escape';
   assert.ok(row.paused&&!row.acknowledged);
   assert.ok(row.sameVersion&&row.hasResult);
   if(closed){
    assert.ok(!row.hasOwner&&!row.active&&!row.open&&row.priorCleared&&row.paths&&row.hidden);
    assert.equal(row.limits,row.priorLimits);
    assert.equal(row.clock,null);
   }else{
    assert.ok(row.same&&row.active&&row.open&&!row.hidden);
    assert.deepEqual(row.clock,[stop.time,stop.target,stop.last,0,0]);
   }
   // A click on Top marks the camera and the project once. The automatic
   // angle change in setZeroPicking is not a second preset click.
   assert.deepEqual([row.project.delta,row.project.cameraEdits,row.project.dirty],[1,1,true]);
   assert.equal(row.heights,stop.heights);
   assert.equal(row.picking,on);
   if(state==='finish')assert.deepEqual([row.focus,row.ring],['BODY',false]);
   if(closed)assert.deepEqual([row.focus,row.ring],[hasTouch?'pick-zero':'simulation',true]);
   if(on)assert.deepEqual([row.focus,row.ring],['pick-zero',false]);
   assert.equal(row.pressed,String(on));
   assert.equal(row.label,(on?pick:stop).picker.text);
   assert.equal(row.hint,on?pick.message.text:null);
   assert.equal(row.geometry,0);
   assert.equal(!!row.group,on);
   assert.equal(!!row.finish,on&&hasTouch);
   const orientation=state==='top'?[0,Math.PI/2,0,...stop.view.slice(3)]:stop.view;
   const normalized=values=>values.map(x=>x===0?0:x);
   assert.deepEqual(normalized(row.view),normalized(closed?row.restored:orientation));
   if(!probe){
    const file=mode+'-'+state+'.png';
    row.shot={file,hash:hash(await page.screenshot({path:join(dir,file)}))};
   }
   console.log(mode,state,row.focus,row.ring,row.active,row.open,row.screen,row.events.map(e=>e.key||e.button));
   record.states.push({state,...row});
   return row;
  }
  try{
   await hit('#topview');
   await capture('top',false);
   await hit('#pick-zero');
   await capture('pick',true);
   if(hasTouch){
    await hit('.touch-picking .touch-finish');
    const exit=await capture('finish',false);
    assert.ok(exit.events.some(e=>e.trusted&&e.button?.includes('touch-finish')));
    assert.ok(exit.events.some(e=>!e.trusted&&e.button==='pick-zero'));
    await hit('#pick-zero');
    await capture('again',true);
   }
   await page.keyboard.press('Escape');
   const esc=await capture('escape',false);
   assert.ok(esc.events.some(e=>e.key==='Escape'&&e.trusted&&e.active));
  }finally{await watch.evaluate(m=>m.close());await watch.dispose()}
 }}).catch(e=>{console.error(e);process.exitCode=1});
