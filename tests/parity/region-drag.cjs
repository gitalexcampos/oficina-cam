// Exercise mouse navigation on desktop and touch-capable layouts alike.
// The old and rebuilt whole grid must match at the same 18/1000 seek.
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {join}=require('node:path');

require('./assembly-reference.cjs')({name:'region-drag',file:__filename,ops:['parallel'],
 async check({page,mode,by,hasTouch,record,region,progress,probe,dir,hash}){
  const raw=fs.readFileSync('artifacts/131/region-live/reference/report.json');
  assert.equal(hash(raw),'75c8fcf8386eae4c6710cc01a870fdb0b9e19ef2b0372059c4186d410b1b978c');
  const source=JSON.parse(raw);
  assert.equal(source.sha,'fe9df17bdc9875d3366f924650b79fb10d4da0c5');
  const run=source.runs.find(r=>r.mode===mode&&r.op==='parallel');
  assert.ok(run.passed&&!run.errors.length);
  assert.deepEqual([record.width,record.height,hasTouch],[run.width,run.height,run.hasTouch]);
  const reference=state=>run.states.find(s=>s.state===state);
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
  async function capture(state,expected,focus,drag=null){
   const control=reference(state==='i1'?'i1':'advance');
   await settled(control.progress,control.selected,control.quality);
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
   assert.deepEqual(row.view,expected);
   assert.equal(row.focus,focus);
   assert.equal(row.cubeFocus,-1);
   if(state==='advance')assert.deepEqual(row.samples,control.samples);
   if(state==='whole')assert.deepEqual(row.samples,record.states.find(s=>s.state==='pan').samples);
   if(drag){
    row.point=drag.to;
    row.drag=drag;
   }
   if(!probe){
    const file=mode+'-'+state+'.png';
    const bytes=await page.screenshot({path:join(dir,file)});
    row.shot={file,hash:hash(bytes)};
   }
   console.log(mode,state,row.view,row.focus,row.ring,drag?.events);
   record.states.push({state,...row});
  }

  await region.scrollIntoViewIfNeeded();
  const canvas=by('#view'),b=await canvas.boundingBox();
  // Integer pixel in the rounded scene crop. Keep the fractional CSS origin
  // until dispatch and retain actual pointer coordinates relative to #view.
  // Record the real initial hint and inline separator positions. The panel
  // can overlap the hint in the final screenshot. Never hide the panel.
  record.hints=await canvas.evaluate(view=>{
   const origin=view.getBoundingClientRect();
   const rect=r=>[r.x-origin.x,r.y-origin.y,r.width,r.height];
   const describe=k=>{
    const node=document.querySelector(k),s=getComputedStyle(node);
    const visible=node.getClientRects().length>0&&s.visibility==='visible';
    const ranges=visible?Array.from(node.childNodes,part=>{
     const range=document.createRange();range.selectNodeContents(part);
     return [part.textContent,...rect(range.getBoundingClientRect())];
    }):[];
    return {visible,text:node.textContent,font:s.fontFamily,size:s.fontSize,line:s.lineHeight,
     color:s.color,pointer:s.pointerEvents,rect:visible?rect(node.getBoundingClientRect()):null,ranges};
   };
   return {coarse:matchMedia('(pointer:coarse)').matches,
    mouse:describe('.canvas-hint.mouse-hint'),touch:describe('.canvas-hint.touch-hint')};
  });
  const center=n=>Math.floor(Math.round(n)/2);
  const from=[center(b.width),center(b.height)];
  const move=([x,y])=>page.mouse.move(b.x+x,b.y+y,{steps:1});
  async function drag(button,dx,dy){
   const to=[from[0]+dx,from[1]+dy];
   const listener=await canvas.evaluateHandle((view,points)=>{
    const r=view.getBoundingClientRect(),events=[];
    for(const [x,y] of points){
     if(document.elementFromPoint(r.x+x,r.y+y)!==view)throw Error('Obstructed drag');
    }
    const types=['pointerdown','pointermove','pointerup','pointercancel'];
    const observe=e=>events.push({type:e.type,pointer:e.pointerType,trusted:e.isTrusted,
     buttons:e.buttons,x:e.clientX-r.x,y:e.clientY-r.y});
    for(const type of types)view.addEventListener(type,observe,true);
    return ()=>{
     for(const type of types)view.removeEventListener(type,observe,true);
     return events;
    };
   },[from,to]);
   await page.mouse.down({button});
   await move(to);
   await page.mouse.up({button});
   const events=await listener.evaluate(read=>read());
   await listener.dispose();
   assert.deepEqual(events.map(e=>e.type),['pointerdown','pointermove','pointerup']);
   assert.ok(events.every(e=>e.trusted&&e.pointer==='mouse'));
   const mask=button==='left'?1:2;
   assert.deepEqual(events.map(e=>e.buttons),[mask,mask,0]);
   const [start,end,up]=events;
   assert.deepEqual([end.x-start.x,end.y-start.y],[dx,dy]);
   assert.deepEqual([up.x,up.y],[end.x,end.y]);
   await move(from);
   return {button,from,to,events};
  }

  await settled(0);
  for(let step=1;step<=18;step++){
   await progress.press('ArrowRight');
   await settled(step);
  }
  await move(from);
  const initial=reference('advance').view;
  const angles=[initial[0]+30*.006,initial[1]+12*.006,initial[2]];
  const rotated=[...angles,0,0,initial[5]],panned=[...angles,-18,9,initial[5]];
  await capture('advance',initial,'sim-progress');
  await capture('rotate',rotated,'view',await drag('left',30,12));
  await capture('pan',panned,'view',await drag('right',-18,9));
  await region.press('ArrowDown');
  await capture('i1',[...angles,0,0,1],'sim-region');
  await region.press('ArrowUp');
  await capture('whole',panned,'sim-region');
 }}).catch(e=>{console.error(e);process.exitCode=1});
