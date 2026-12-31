// An orientation change during a live cut must survive leaving the local grid.
// Replay the clicks on the real cube and verify both the hit target and the cut.
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {join}=require('node:path');

require('./assembly-reference.cjs')({name:'region-orbit',file:__filename,ops:['parallel'],
 async check({page,mode,by,hit,hasTouch,record,region,progress,probe,dir,hash}){
  function sealed(name,digest){
   const raw=fs.readFileSync(join('artifacts/131',name,'reference/report.json'));
   assert.equal(hash(raw),digest);
   const source=JSON.parse(raw);
   assert.equal(source.sha,'fe9df17bdc9875d3366f924650b79fb10d4da0c5');
   const run=source.runs.find(r=>r.mode===mode&&r.op==='parallel');
   assert.ok(run.passed);
   assert.deepEqual(run.errors,[]);
   assert.deepEqual([record.width,record.height,hasTouch],[run.width,run.height,run.hasTouch]);
   return state=>run.states.find(s=>s.state===state);
  }
  const reference=sealed('region-live','75c8fcf8386eae4c6710cc01a870fdb0b9e19ef2b0372059c4186d410b1b978c');
  const frame=sealed('region-frame','4224d406faad15c0a74887670e5c00a8e58869324ef4094fd9c007374ce4dd53');
  assert.deepEqual(await page.evaluate(()=>{
   const {operation,tool,diameter,step}=result.p;
   return [operation,tool,diameter,step,activeWorkOffset(),document.getElementById('assembly-mode').value];
  }),['parallel','ball',4,1,'G54','fixed']);

  async function settled(step,id='',q='detail'){
   await page.waitForFunction(([step,id,q])=>{
    const s=sim.stock,el=k=>document.getElementById('sim-'+k);
    return sim.safety.paused||!!sim.safety.event||(!simPlaying&&!simFrame&&
     (s.region?.id??'')===id&&s.quality===(id?'finish':q)&&el('quality').value===q&&
     el('region').value===id&&Number(el('progress').value)===step&&
     simTarget===step/1000*sim.plan.duration&&sim.time===simTarget);
   },[step,id,q]);
   assert.ok(await page.evaluate(()=>!simPlaying&&!sim.safety.paused&&!sim.safety.event&&!sim.safety.recent&&
    !sim.displayStock&&!sim.stock.undercut&&!sim.stock.barrelBands&&!sim.stock.voids&&!sim.indexed&&!sim.cylindrical),
    'Only a stationary, unalerted single XYZ stock is supported');
  }
  async function capture(state,base,point=null){
   const control=reference(base);
   await settled(control.progress,control.selected,control.quality);
   await park();
   const row=await page.evaluate(async()=>{
    await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
    const s=sim.stock,b=document.getElementById('view').getBoundingClientRect();
    const el=k=>document.getElementById('sim-'+k);
    const box=e=>{
     if(!e||!e.getClientRects().length||getComputedStyle(e).visibility!=='visible')return null;
     const r=e.getBoundingClientRect();
     return r.width&&r.height?[r.x-b.x,r.y-b.y,r.width,r.height]:null;
    };
    const cube=document.querySelector('.view-cube');
    const controls=['timeline','timeline-handle','timeline-reset','reset','time','position','volume','progress','percent'];
    const words=['time','position','volume','state','play','percent'];
    const bits=await crypto.subtle.digest('SHA-256',s.heights);
    return {rect:[b.x,b.y,b.width,b.height],view:[yaw,pitch,roll,panX,panY,zoom],
     samples:[sim.position,[0,0,0],[72,0,0],[0,72,0],[72,72,0],[36,36,s.bottom]].map(p=>faceProjection(p)),
     time:sim.time,revision:s.revision,volume:s.removed,
     heights:Array.from(new Uint8Array(bits),x=>x.toString(16).padStart(2,'0')).join(''),
     position:sim.position.slice(),index:sim.index,selected:el('region').value,quality:el('quality').value,
     nx:s.nx,ny:s.ny,focus:document.activeElement.id,timeline:controls.map(k=>box(el(k))),
     cubeFocus:[...cube.querySelectorAll('.cube-face'),cube.querySelector('.cube-home')].indexOf(document.activeElement),
     ring:document.activeElement.matches(':focus-visible'),
     texts:words.map(k=>el(k).textContent),cube:box(cube),home:box(cube?.querySelector('.cube-home')),
     fields:[box(el('region')),box(el('quality'))],progress:Number(el('progress').value),
     paused:!!sim.safety.paused,playing:simPlaying};
   });
   for(const k of ['rect','time','revision','volume','heights','position','index','selected','quality',
    'nx','ny','progress','paused','playing','texts','cube','home','fields']){
    assert.deepEqual(row[k],control[k],mode+' '+state+' '+k);
   }
   assert.ok(row.cube&&row.home&&row.timeline.every(Boolean));
   if(point)row.point=[point[0]-row.rect[0],point[1]-row.rect[1]];
   const enlarged=frame('enlarged');
   if(['right','step','whole'].includes(state)){
    const camera=state==='whole'?enlarged:frame('i1');
    assert.deepEqual(row.view,[-Math.PI/2,0,0,...camera.view.slice(3)]);
   }else{
    const camera=state==='advance'?control:state==='home'?enlarged:frame(state);
    assert.deepEqual(row.view,camera.view);
    // The tool has advanced by one tick at Home. The fixed sample sites have not.
    const skip=state==='home'?1:0;
    assert.deepEqual(row.samples.slice(skip),camera.samples.slice(skip));
   }
   if(!probe){
    const file=mode+'-'+state+'.png';
    const bytes=await page.screenshot({path:join(dir,file)});
    row.shot={file,hash:hash(bytes)};
   }
   console.log(mode,state,row.view,row.timeline[0],row.focus,row.cubeFocus,row.point);
   record.states.push({state,...row});
  }

  async function pick(home){
   const point=await page.evaluate(home=>{
    const cube=document.querySelector('.view-cube');
    const target=home?cube.querySelector('.cube-home'):cube.querySelectorAll('.cube-face')[2];
    const box=(home?target:cube).getBoundingClientRect();
    const matrix=home?null:target.querySelector('text').transform.baseVal.getItem(0).matrix;
    const x=box.x+box.width*(home?0.5:matrix.e/176);
    const y=box.y+box.height*(home?0.5:matrix.f/176);
    const matches=(a,b)=>document.elementFromPoint(a,b)?.closest(home?'.cube-home':'.cube-face')===target;
    if(!matches(x,y)||!matches(Math.round(x),Math.round(y)))throw Error('Cube target is obstructed');
    return [x,y];
   },home);
   if(hasTouch)await page.touchscreen.tap(...point);
   else await page.mouse.click(...point);
   await page.waitForFunction(home=>home?yaw===-.65&&pitch===.8:yaw===-Math.PI/2&&pitch===0,home);
   return point;
  }

  await region.scrollIntoViewIfNeeded();
  const view=await by('#view').boundingBox();
  const park=()=>page.mouse.move(view.x+view.width/2,view.y+view.height/2);
  await park();
  await settled(0);
  for(let step=1;step<=18;step++){
   await progress.press('ArrowRight');
   await settled(step);
  }
  await capture('advance','advance');
  await page.mouse.wheel(0,-120);
  await page.waitForFunction(()=>zoom>1);
  await capture('enlarged','advance');
  await region.press('ArrowDown');
  await capture('i1','i1');
  // In portrait the floating timeline masks the cube. Use its real handle.
  record.lift=mode==='portrait'?5:0;
  if(record.lift){
   await hit('#sim-timeline-handle');
   for(let i=0;i<record.lift;i++)await page.keyboard.press('Shift+ArrowUp');
   await page.waitForTimeout(170);
  }
  await capture('right','i1',await pick(false));
  await progress.press('ArrowRight');
  await capture('step','step');
  await region.press('ArrowUp');
  await capture('whole','whole');
  await capture('home','whole',await pick(true));
 }}).catch(e=>{console.error(e);process.exitCode=1});
