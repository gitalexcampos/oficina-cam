// Keyboard focus in the four wired view commands. No simulation input,
// synthetic focus or zero picking. Keep the same whole stock at 0/1000.
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {join}=require('node:path');

require('./assembly-reference.cjs')({name:'region-focus',file:__filename,ops:['parallel'],
 async check({page,mode,by,hit,hasTouch,record,region,probe,dir,hash}){
  const raw=fs.readFileSync('artifacts/131/region-live/reference/report.json');
  assert.equal(hash(raw),'75c8fcf8386eae4c6710cc01a870fdb0b9e19ef2b0372059c4186d410b1b978c');
  const source=JSON.parse(raw);
  assert.equal(source.sha,'fe9df17bdc9875d3366f924650b79fb10d4da0c5');
  const run=source.runs.find(r=>r.mode===mode&&r.op==='parallel');
  assert.ok(run.passed&&!run.errors.length);
  assert.deepEqual([record.width,record.height,hasTouch],[run.width,run.height,run.hasTouch]);
  const origin=run.states.find(s=>s.state==='origin');
  assert.deepEqual([origin.time,origin.progress,origin.revision,origin.selected,origin.quality],[0,0,1,'','detail']);
  await region.scrollIntoViewIfNeeded();
  await page.waitForFunction(()=>!simPlaying&&!simFrame&&sim.time===0&&simTarget===0);
  const setup=await page.evaluate(()=>{
   const {operation,tool,diameter,step}=result.p;
   return [operation,tool,diameter,step,activeWorkOffset(),document.getElementById('assembly-mode').value];
  });
  assert.deepEqual(setup,['parallel','ball',4,1,'G54','fixed']);
  const view=await by('#view').boundingBox();
  const park=()=>page.mouse.move(view.x+view.width/2,view.y+view.height/2);
  const ids=['iso','topview','sideview','fit'];
  // Fit can be a visual no-op. Observe actual activations separately from
  // focus, including the absence of any click while traversing with Tab.
  const observer=await page.evaluateHandle(ids=>{
   const clicks=[];
   const observe=e=>clicks.push({id:e.currentTarget.id,trusted:e.isTrusted});
   for(const id of ids)document.getElementById(id).addEventListener('click',observe,true);
   return ()=>clicks.splice(0);
  },ids);

  async function capture(state,focus,key,expected){
   if(key)await page.keyboard.press(key);
   else await hit('#'+focus);
   await park();
   const row=await page.evaluate(async ids=>{
    await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
    const s=sim.stock,b=document.getElementById('view').getBoundingClientRect();
    if(simPlaying||simFrame||simTarget!==0||sim.time!==0||sim.safety.paused||sim.safety.event||
       sim.safety.recent||sim.displayStock||sim.indexed||sim.cylindrical||s.region?.id||s.quality!=='detail'||
       s.undercut||s.barrelBands||s.voids||workAxisAngle()!==0)throw Error('Unexpected XYZ simulation state');
    const el=k=>document.getElementById('sim-'+k);
    const box=e=>{
     if(!e||!e.getClientRects().length||getComputedStyle(e).visibility!=='visible')return null;
     const r=e.getBoundingClientRect();
     return r.width&&r.height?[r.x-b.x,r.y-b.y,r.width,r.height]:null;
    };
    const css=['fontFamily','fontWeight','fontSize','color','borderTopColor','borderTopWidth','borderRadius',
     'backgroundColor','padding','lineHeight','minWidth','minHeight','outlineWidth','outlineStyle','outlineColor','outlineOffset'];
    const tools=ids.map(id=>{
     const button=document.getElementById(id),style=getComputedStyle(button);
     return {id,text:button.textContent,title:button.title,disabled:button.disabled,box:box(button),
      focus:button===document.activeElement,ring:button.matches(':focus-visible'),
      style:Object.fromEntries(css.map(k=>[k,style[k]]))};
    });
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
     ring:document.activeElement.matches(':focus-visible'),tools,
     texts:words.map(k=>el(k).textContent),cube:box(cube),home:box(cube.querySelector('.cube-home')),
     fields:[box(el('region')),box(el('quality'))],progress:Number(el('progress').value),
     paused:!!sim.safety.paused,playing:simPlaying};
   },ids);
   const tab=key==='Tab'||key==='Shift+Tab';
   row.clicks=await observer.evaluate(read=>read());
   assert.deepEqual(row.clicks,tab?[]:[{id:focus,trusted:true}]);
   for(const k of ['rect','time','revision','volume','heights','position','index','selected','quality',
    'nx','ny','progress','paused','playing','texts','cube','home','fields','timeline']){
    assert.deepEqual(row[k],origin[k],mode+' '+state+' '+k);
   }
   assert.deepEqual(row.view.map(v=>v===0?0:v),expected);
   assert.equal(row.focus,focus);
   assert.equal(row.cubeFocus,-1);
   assert.deepEqual(row.tools.map(t=>t.text),['3D','Topo','Lateral','Ajustar']);
   assert.ok(row.tools.every(t=>t.box&&!t.disabled));
   assert.deepEqual(row.tools.filter(t=>t.focus).map(t=>t.id),[focus]);
   assert.deepEqual(row.tools.filter(t=>t.ring).map(t=>t.id),row.ring?[focus]:[]);
   if(key)assert.ok(row.ring,'keyboard focus must be visible');
   if(row.ring){
    const style=row.tools.find(t=>t.focus).style;
    assert.deepEqual([style.outlineWidth,style.outlineStyle,style.outlineColor,style.outlineOffset],
     ['2px','solid','rgb(155, 211, 255)','1px']);
   }
   if(record.states.length)assert.deepEqual(row.tools.map(t=>t.box),record.states[0].tools.map(t=>t.box));
   if(tab)assert.deepEqual(row.samples,record.states.at(-1).samples);
   if(!probe){
    const file=mode+'-'+state+'.png';
    const bytes=await page.screenshot({path:join(dir,file)});
    row.shot={file,hash:hash(bytes)};
   }
   console.log(mode,state,row.focus,row.ring,row.view);
   record.states.push({state,...row});
  }

  const projection=origin.view.slice(3);
  const iso=[-.65,.8,0,...projection],top=[0,Math.PI/2,0,...projection],side=[0,0,0,...projection];
  await capture('iso','iso',null,iso);
  await capture('tab-top','topview','Tab',iso);
  await capture('top','topview','Enter',top);
  await capture('tab-side','sideview','Tab',top);
  await capture('side','sideview','Space',side);
  await capture('back','topview','Shift+Tab',side);
  await capture('fit','fit',null,[0,0,0,0,0,1]);
  await observer.dispose();
 }}).catch(e=>{console.error(e);process.exitCode=1});
