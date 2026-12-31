// Rebuild the stock during a real ball-tool plunge, before any alert.
'use strict';
const assert=require('node:assert/strict');
const {join}=require('node:path');
require('./assembly-reference.cjs')({name:'region-plunge',file:__filename,ops:['parallel'],
 async check({by,mode,op,record,page,region,progress,quality,probe,dir,hash}){
  const step=18;
  await progress.press('Home');
  for(let i=1;i<=step;i++){
   await progress.press('ArrowRight');
   await page.waitForFunction(i=>!simPlaying&&Number(document.getElementById('sim-progress').value)===i&&Math.abs(sim.time-simTarget)<1e-7,i);
  }
  record.step=step;
  record.prefix=await page.evaluate(()=>{
   const monitor=sim.safety,tool=monitor.tool(sim.currentParameters);
   const motion=[];
   for(const seg of simulationMotionSegments(sim.result,sim.timingProfile)){
    const {a,b,kind,start,end,motion:profile,arc}=seg;
    motion.push({a,b,kind,start,end,profile,arc:!!arc});
    if(motion.length===3)break;
   }
   return {motion,components:tool.components.map(({name,low,high,radius})=>({name,low,high,radius})),
    margin:monitor.margin,missing:tool.missing,fixtures:fixtureManager?.getFixtures()?.length??0,
    complex:!!(sim.stock.undercut||sim.stock.voids||sim.indexed||sim.cylindrical||sim.stock.barrelBands)};
  });
  if(probe)console.log(JSON.stringify(record.prefix));
  assert.deepEqual(record.prefix.motion.map(m=>m.kind),['dwell','plunge','cut']);
  assert.equal(record.prefix.fixtures,0);
  assert.ok(!record.prefix.complex&&record.prefix.missing.length===0);
  async function capture(state){
   await page.waitForFunction(()=>sim.time>0&&!simPlaying&&Math.abs(sim.time-simTarget)<1e-7);
   const row=await page.evaluate(async()=>{
    await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
    const get=id=>document.getElementById(id);
    const rect=e=>{const b=e.getBoundingClientRect();return b.width&&b.height?[b.x,b.y,b.width,b.height]:null};
    const box=id=>rect(get('sim-'+id));
    const stock=s=>Object.fromEntries(['quality','nx','ny','x0','y0','dx','dy','sampleCount',
      'maxAxisSamples','requestedSpacing','effectiveSpacing','samplingLimited','removed','revision'].map(k=>[k,s[k]]));
    const {tool,diameter,step,marginX,marginY,resolution}=result.p;
    const bytes=await crypto.subtle.digest('SHA-256',sim.stock.heights);
    const fields=['region-field','region-title','region','region-hint','quality-field','quality'];
    const region=get('sim-region'),quality=get('sim-quality');
    return {size:result.modelSize,tool:{tool,diameter,step,marginX,marginY,resolution},
     material:stock(sim.stock),display:sim.displayStock?stock(sim.displayStock):null,
     heights:Array.from(new Uint8Array(bytes),v=>v.toString(16).padStart(2,'0')).join(''),
     kind:sim.kind,index:sim.index,event:!!sim.safety.event,region:sim.stock.region??null,camera:[yaw,pitch,roll,panX,panY,zoom],view:rect(get('view')),selected:region.value,quality:quality.value,
     controls:fields.map(box),labels:fields.map(id=>get('sim-'+id).textContent),
     options:[...region.options].map(o=>[o.value,o.text]),focus:document.activeElement.id,
     progress:get('sim-progress').value,playing:simPlaying,paused:sim.safety.paused,
     target:simTarget,clock:sim.time,duration:sim.plan.duration,position:sim.position.slice()};
   });
   assert.equal(row.clock,row.target);
   assert.equal(row.target,step/1000*row.duration);
   assert.equal(row.progress,String(step));
   assert.ok(!row.paused&&!row.playing&&!row.display);
   if(probe)console.log(state,row.material.removed,row.material.revision,row.position,row.event,row.kind,row.index);
   assert.equal(row.kind,'plunge');
   assert.equal(row.material.revision,2);
   assert.ok(row.index===1&&!row.event&&row.position[2]<0&&row.material.removed>0);
   assert.equal(row.selected,row.region?.id??'');
   assert.ok(row.controls[2]);
   assert.equal(!!row.controls[5],!row.region);
   if(!probe){
    const file=mode+'-'+op+'-'+state+'.png';
    const bytes=await page.screenshot({path:join(dir,file)});
    row.shot={file,hash:hash(bytes)};
   }
   console.log(mode,op,state,row.focus,row.material.quality,row.material.nx,row.material.ny,row.target);
   record.states.push({state,...row});
   return row;
  }

  await region.scrollIntoViewIfNeeded();
  const first=await capture('advanced');
  assert.equal(first.focus,'sim-progress');
  for(const [key,id] of [['ArrowDown','i1'],['ArrowUp','']]){
   await region.press(key);
   await page.waitForFunction(id=>(sim.stock.region?.id??'')===id,id);
   const row=await capture(id||'whole');
   assert.equal(row.focus,'sim-region');
   assert.equal(row.quality,first.quality);
   assert.deepEqual(row.position,first.position);
   if(!id){
    assert.deepEqual(row.camera,first.camera);
    assert.deepEqual(row.material,first.material);
    assert.equal(row.heights,first.heights);
   }
  }
  await quality.scrollIntoViewIfNeeded();
  for(const [key,value] of [['Home','standard'],['End','finish'],['ArrowUp','detail']]){
   await quality.press(key);
   await page.waitForFunction(q=>sim.stock.quality===q,value);
   const row=await capture(value);
   assert.equal(row.quality,value);
   if(value==='detail')assert.equal(row.heights,first.heights);
   assert.equal(row.focus,'sim-quality');
   assert.deepEqual(row.position,first.position);
  }
 }}).catch(e=>{console.error(e);process.exitCode=1});
