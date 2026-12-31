// Real XYZ controls on the portable reference. Stay before the first alert.
// The only scroll request is before the first image. All overlay boxes use
// the fractional #view origin, even for fields in the inspector beside it.
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {join}=require('node:path');

require('./assembly-reference.cjs')({name:'region-live',file:__filename,ops:['parallel'],
 async check({page,by,hit,mode,record,region,progress,quality,probe,dir,hash}){
  const raw=fs.readFileSync('artifacts/131/region-plunge/reference/report.json');
  assert.equal(hash(raw),'bae7c7685ff95b970443134133812cfbc6ad3f54f2b3d2092d96ea2248bb4570');
  const sealed=JSON.parse(raw);
  assert.equal(sealed.sha,'fe9df17bdc9875d3366f924650b79fb10d4da0c5');
  const script=name=>hash(fs.readFileSync(join(__dirname,name),'utf8').replaceAll(/\r\n/g,'\n'));
  assert.equal(script('assembly-reference.cjs'),sealed.producer);
  assert.equal(script('region-plunge.cjs'),sealed.script);
  const source=sealed.runs.find(r=>r.mode===mode&&r.op==='parallel');
  assert.ok(source.passed);
  assert.deepEqual(source.errors,[]);
  assert.deepEqual([record.width,record.height,record.hasTouch],[source.width,source.height,source.hasTouch]);
  const reference=state=>source.states.find(s=>s.state===state);
  const start=reference('advanced');
  const setup=await page.evaluate(()=>{
   const {operation,tool,diameter,step,marginX,marginY,resolution}=result.p;
   const monitor=sim.safety,mount=monitor.tool(sim.currentParameters);
   return {operation,tool:{tool,diameter,step,marginX,marginY,resolution},size:result.modelSize,
    duration:sim.plan.duration,initial:sim.plan.start.slice(),offset:activeWorkOffset(),
    components:mount.components.map(({name,low,high,radius})=>({name,low,high,radius})),
    fixtures:fixtureManager?.getFixtures()?.length??0,margin:monitor.margin,missing:mount.missing,
    instances:[...document.getElementById('sim-region').options].map(e=>e.value)};
  });
  assert.deepEqual(setup,{operation:'parallel',tool:start.tool,size:start.size,duration:start.duration,
   initial:source.prefix.motion[0].a,offset:'G54',components:source.prefix.components,fixtures:0,
   margin:source.prefix.margin,missing:[],instances:['','i1']});
  assert.deepEqual([setup.tool.tool,setup.tool.diameter,setup.tool.step],['ball',4,1]);
  assert.ok(19/1000*setup.duration<source.prefix.motion[1].end);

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
  async function capture(state,step,base,focus){
   const control=reference(base);
   await settled(step,control.selected,control.quality);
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
     texts:words.map(k=>el(k).textContent),cube:box(cube),home:box(cube?.querySelector('.cube-home')),
     fields:[box(el('region')),box(el('quality'))],progress:Number(el('progress').value),
     paused:!!sim.safety.paused,playing:simPlaying};
   });
   assert.deepEqual(row.rect,control.view);
   assert.deepEqual(row.view,control.camera);
   assert.deepEqual([row.selected,row.quality,row.nx,row.ny],
    [control.selected,control.quality,control.material.nx,control.material.ny]);
   assert.deepEqual([row.time,row.progress,row.paused,row.playing],[step/1000*start.duration,step,false,false]);
   assert.ok(row.timeline.every(Boolean)&&row.fields[0]);
   assert.equal(!!row.fields[1],!row.selected);
   assert.equal(!!row.cube,!!row.home);
   if(focus)assert.equal(row.focus,focus);
   if(!step){
    assert.deepEqual(row.position,setup.initial);
    assert.equal(row.index,0);
    assert.equal(row.volume,0);
    assert.equal(row.revision,state==='origin'?1:3);
    if(state==='reset')assert.equal(row.heights,record.states[0].heights);
   }else{
    assert.ok(row.volume>0&&row.position[2]<0&&row.index===1);
    // The 19th step cuts the already advanced i1 grid. Switching away then
    // rebuilds at 19/1000 directly, so the revision history is different.
    assert.equal(row.revision,state==='step'?3:2);
    if(step===18){
     assert.deepEqual([row.time,row.position,row.volume,row.heights],
      [control.clock,control.position,control.material.removed,control.heights]);
    }else if(state!=='step'){
     assert.deepEqual(row.position,record.states.find(s=>s.state==='step').position);
     if(state==='detail'){
      const whole=record.states.find(s=>s.state==='whole');
      assert.deepEqual([row.heights,row.volume],[whole.heights,whole.volume]);
     }
    }
   }
   if(!probe){
    const file=mode+'-'+state+'.png';
    const bytes=await page.screenshot({path:join(dir,file)});
    row.shot={file,hash:hash(bytes)};
   }
   console.log(mode,state,row.focus,row.progress,row.revision,row.volume,row.fields);
   record.states.push({state,...row});
  }

  assert.ok(await region.isVisible()&&await progress.isVisible());
  await region.scrollIntoViewIfNeeded();
  const view=await by('#view').boundingBox();
  const park=()=>page.mouse.move(view.x+view.width/2,view.y+view.height/2);
  await park();
  await capture('origin',0,'advanced');
  for(let step=1;step<=18;step++){
   await progress.press('ArrowRight');
   await settled(step);
  }
  await capture('advance',18,'advanced','sim-progress');
  await region.press('ArrowDown');
  await capture('i1',18,'i1','sim-region');
  await progress.press('ArrowRight');
  await capture('step',19,'i1','sim-progress');
  await region.press('ArrowUp');
  await capture('whole',19,'whole','sim-region');
  for(const [key,state,base] of [['Home','fast','standard'],['End','fine','finish'],['ArrowUp','detail','detail']]){
   assert.ok(await quality.isVisible());
   await quality.press(key);
   await capture(state,19,base,'sim-quality');
  }
  assert.ok(await by('#sim-reset').isVisible());
  await hit('#sim-reset');
  await park();
  await capture('reset',0,'detail');
 }}).catch(e=>{console.error(e);process.exitCode=1});
