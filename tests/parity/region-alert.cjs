// Capture the inspector's native scroll and alert reflow on the portable main.
// Repeat region-live, then request the end once. Never resume a contact.
'use strict';
const assert=require('node:assert/strict');
const {join}=require('node:path');

require('./assembly-reference.cjs')({name:'region-alert',file:__filename,ops:['parallel'],
 async check({page,by,hit,mode,record,region,progress,quality,probe,dir,hash}){
  const setup=await page.evaluate(()=>{
   const {operation,tool,diameter,step}=result.p;
   const mount=sim.safety.tool(sim.currentParameters);
   const moves=[];
   for(const s of simulationMotionSegments(sim.result,sim.timingProfile)){
    moves.push([s.kind,s.end,s.b,!!s.arc]);
    if(moves.length===3)break;
   }
   return {operation,tool,diameter,step,moves,offset:activeWorkOffset(),duration:sim.plan.duration,
    missing:mount.missing,fixtures:fixtureManager?.getFixtures()?.length??0,margin:sim.safety.margin,
    components:mount.components.map(c=>[c.name,c.low,c.high,c.radius])};
  });
  assert.deepEqual(setup,{operation:'parallel',tool:'ball',diameter:4,step:1,offset:'G54',
   duration:288.29518944158207,fixtures:0,missing:[],margin:1,
   components:[['cutter',0,12,2],['shank',12,40,2],['holder',40,75,14]],
   moves:[['dwell',3,[69.5,3,10],false],['plunge',7.470891010582769,[69.5,3,-12.253],false],
    ['cut',7.5366689552894925,[69,3,-12.248],false]]});
  record.setup=setup;
  // Passive observation only. Native scrollIntoView, focus, hit-testing and
  // the alarm update run unchanged. No synthetic events or style overrides.
  await page.evaluate(()=>{
   const safety=document.getElementById('sim-safety'),region=document.getElementById('sim-region');
   const trace=window.inspectorScroll=[];
   document.addEventListener('scroll',e=>{
    const node=e.target===document?document.scrollingElement:e.target;
    if(!node?.contains(region)&&!node?.contains(safety))return;
    trace.push({id:node.id,classes:node.className,top:node.scrollTop,focus:document.activeElement.id,
     safetyY:safety.getBoundingClientRect().y,regionY:region.getBoundingClientRect().y,
     level:safety.dataset.level});
   },{capture:true,passive:true});
  });
  async function settled(step,id='',q='detail'){
   await page.waitForFunction(([step,id,q])=>{
    const el=k=>document.getElementById('sim-'+k);
    return sim.safety.paused||sim.safety.event||(!simFrame&&!simPlaying&&simTarget===sim.time&&
     sim.time===step/1000*sim.plan.duration&&Number(el('progress').value)===step&&
     el('quality').value===q&&el('region').value===id&&(sim.stock.region?.id??'')===id&&
     sim.stock.quality===(id?'finish':q));
   },[step,id,q]);
   assert.ok(await page.evaluate(()=>!simPlaying&&!sim.safety.paused&&!sim.safety.event&&!sim.safety.recent&&
    !sim.safety.checkpoint().acknowledged&&!sim.displayStock&&!sim.stock.undercut&&!sim.stock.voids&&
    !sim.indexed&&!sim.cylindrical&&!sim.stock.barrelBands));
  }

  async function capture(state,shot=false){
   const row=await page.evaluate(async()=>{
    await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
    const el=k=>document.getElementById('sim-'+k),safety=el('safety');
    const view=document.getElementById('view').getBoundingClientRect();
    const rect=r=>[r.x,r.y,r.width,r.height];
    const nodes=[safety,...safety.querySelectorAll('*'),el('material').closest('.sim-inspection'),
     el('material').parentElement,el('material'),el('region-field'),el('region-field').querySelector('label'),
     el('region-title'),el('region'),el('region-hint'),el('quality-field'),el('quality')];
    const key=e=>e.id?'#'+e.id:e.classList.length?'.'+[...e.classList].join('.'):
     e.parentElement?key(e.parentElement)+' > '+e.localName:e.localName;
    const ancestors=new Set();
    const css=['display','visibility','position','boxSizing','width','height','fontFamily','fontWeight',
     'fontSize','lineHeight','letterSpacing','whiteSpace','overflowWrap','margin','padding','borderWidth',
     'rowGap','columnGap','gridTemplateRows','scrollMargin','overflowAnchor'];
    const boxes={};
    for(const e of nodes){
     const r=e.getBoundingClientRect(),style=getComputedStyle(e),lines=[],scroll=[];
     for(const child of e.childNodes){
      if(child.nodeType!==Node.TEXT_NODE||!child.textContent.trim())continue;
      const range=document.createRange();
      range.selectNodeContents(child);
      lines.push(...Array.from(range.getClientRects(),rect));
     }
     for(let a=e.parentElement;a;a=a.parentElement){
      const c=getComputedStyle(a);
      if(a.scrollTop||a.scrollLeft||/auto|scroll/.test(c.overflowY+c.overflowX)||a===document.scrollingElement){
       ancestors.add(a);
       scroll.push(key(a));
      }
     }
     boxes[key(e)]={tag:e.localName,hidden:e.hidden,rect:rect(r),lines,scroll,
      text:e.localName==='select'?e.selectedOptions[0]?.textContent:e.textContent.trim(),
      style:Object.fromEntries(css.map(k=>[k,style[k]]))};
    }
    const scrolls={};
    for(const a of ancestors){
     const c=getComputedStyle(a);
     scrolls[key(a)]={tag:a.localName,rect:rect(a.getBoundingClientRect()),scrollTop:a.scrollTop,
      scrollLeft:a.scrollLeft,scrollHeight:a.scrollHeight,clientHeight:a.clientHeight,clientTop:a.clientTop,
      overflow:[c.overflowX,c.overflowY],scrollPadding:c.scrollPadding,padding:c.padding,border:c.borderWidth,
      scrollBehavior:c.scrollBehavior,overflowAnchor:c.overflowAnchor};
    }
    const fields=['region','quality','material'].map(k=>{
     const r=el(k).getBoundingClientRect();
     return r.width&&r.height?[r.x-view.x,r.y-view.y,r.width,r.height]:null;
    });
    const event=sim.safety.event;
    return {rect:rect(view),dpr:devicePixelRatio,fields,boxes,scrolls,trace:window.inspectorScroll.splice(0),
     selected:el('region').value,quality:el('quality').value,stockQuality:sim.stock.quality,
     focus:document.activeElement.id,time:sim.time,target:simTarget,progress:Number(el('progress').value),
     revision:sim.stock.revision,volume:sim.stock.removed,level:safety.dataset.level,
     playing:simPlaying,paused:sim.safety.paused,acknowledged:!!sim.safety.checkpoint().acknowledged,
     hit:event?{component:event.component,obstacle:event.obstacle,collision:event.collision,
      fraction:event.fraction,gap:event.gap}:null};
   });
   assert.equal(row.playing,false);
   assert.equal(row.acknowledged,false);
   assert.equal(row.paused,state==='stop');
   assert.equal(row.time,row.target);
   if(state==='stop'){
    assert.deepEqual([row.selected,row.quality,row.stockQuality,row.level,row.hit?.component,
     row.hit?.obstacle,row.hit?.collision,row.hit?.gap],['','detail','detail','collision','shank','stock',true,0]);
    assert.ok(row.time>setup.moves[1][1]&&row.time<setup.moves[2][1]);
   }else assert.equal(row.hit,null);
   if(shot&&!probe){
    const file=mode+'-'+state+'.png';
    const bytes=await page.screenshot({path:join(dir,file)});
    row.shot={file,hash:hash(bytes)};
   }
   record.states.push({state,...row});
   console.log(mode,state,row.focus,row.fields[0][1],row.boxes['#sim-safety'].rect,
    Object.entries(row.scrolls).map(([k,v])=>[k,v.scrollTop]));
  }

  await settled(0);
  await capture('loaded');
  await region.scrollIntoViewIfNeeded();
  const view=await by('#view').boundingBox();
  const park=()=>page.mouse.move(view.x+view.width/2,view.y+view.height/2);
  await park();
  await capture('origin');
  for(let step=1;step<=18;step++){
   await progress.press('ArrowRight');
   await settled(step);
  }
  await capture('advance');
  await region.press('ArrowDown');
  await settled(18,'i1');
  await capture('i1');
  await progress.press('ArrowRight');
  await settled(19,'i1');
  await capture('step');
  await region.press('ArrowUp');
  await settled(19);
  await capture('whole');
  for(const [key,q] of [['Home','standard'],['End','finish'],['ArrowUp','detail']]){
   await quality.press(key);
   await settled(19,'',q);
   await capture(q);
  }
  async function reset(){
   assert.ok(await by('#sim-reset').isVisible());
   await hit('#sim-reset');
   await park();
   await settled(0);
  }
  await reset();
  await capture('before',true);
  assert.ok(await page.evaluate(()=>sim.stock.removed===0&&sim.stock.heights.every(h=>h===0)&&
   sim.stock.nx===288&&sim.stock.ny===288&&sim.index===0&&sim.kind==='ready'));
  await progress.press('End');
  await page.waitForFunction(end=>sim.safety.paused||sim.time>=end||simPlaying,setup.moves[2][1],{timeout:45000});
  await capture('stop',true);
  await reset();
  await capture('reset',true);
 }}).catch(e=>{console.error(e);process.exitCode=1});
