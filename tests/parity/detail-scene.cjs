// UI-7D2980227142 · Default compatibility route, --gpu for normal stock rendering.
// Retain the original interruption. No UI state injected and no NC or user input.
'use strict';
const fs=require('node:fs');
const {join,resolve}=require('node:path');
const {pathToFileURL}=require('node:url');
const {createHash}=require('node:crypto');
const {execFileSync}=require('node:child_process');
const assert=require('node:assert/strict');
const {chromium}=require('playwright-core');
const sha='fe9df17bdc9875d3366f924650b79fb10d4da0c5';
const hash=b=>createHash('sha256').update(b).digest('hex');
const app=resolve('portable-output/Oficina-CAM.html');
const bundle=hash(fs.readFileSync(app));
assert.equal(bundle,'39e525bd1a78416901a07609ec672aab43c4a3d38dc052c4bd66b210e4e03d49');
execFileSync('git',['diff','--quiet',sha,'--','src','scripts/build','package.json','package-lock.json'],{windowsHide:true});
const script=fs.readFileSync(__filename,'utf8').replace(/^\uFEFF/,'').replaceAll('\r\n','\n');
assert.equal(script,script.trimEnd()+'\n');
const stages={classic:[1440,900],landscape:[1024,768],portrait:[768,1024]};
const seek=process.argv.includes('--seek');
const camera=process.argv.includes('--camera');
const panel=process.argv.includes('--panel');
const legend=process.argv.includes('--legend');
const cube=process.argv.includes('--cube');
const play=process.argv.includes('--play');
const manual=process.argv.includes('--manual');
const timeline=manual||play||cube||legend||panel||camera||seek||process.argv.includes('--timeline');
const controls=timeline||process.argv.includes('--controls');
const overlays=controls||process.argv.includes('--overlays');
const gpu=overlays||process.argv.includes("--gpu");
const root=resolve('artifacts/131'),out=join(root,manual?'detail-manual':play?'detail-play':cube?'detail-cube':legend?'detail-legend':panel?'detail-panel':camera?'detail-camera':seek?'detail-range':timeline?'detail-timeline':controls?'detail-controls':overlays?'detail-overlays':gpu?'detail-gpu':'detail-scene'),dir=join(out,'reference');

const probe=process.argv.includes('--probe');

if(!probe){fs.mkdirSync(out,{recursive:true});fs.mkdirSync(dir);}
const report={sha,bundle,script:hash(script),runs:[]};
if(manual)report.manual=hash(fs.readFileSync(join(__dirname,'detail-manual.cjs'),'utf8').replaceAll('\r\n','\n'));
else if(play)report.play=hash(fs.readFileSync(join(__dirname,'detail-play.cjs'),'utf8').replaceAll('\r\n','\n'));
else if(cube)report.cube=hash(fs.readFileSync(join(__dirname,'detail-cube.cjs'),'utf8').replaceAll('\r\n','\n'));
else if(legend)report.legend=hash(fs.readFileSync(join(__dirname,'detail-legend.cjs'),'utf8').replaceAll('\r\n','\n'));
else if(panel)report.panel=hash(fs.readFileSync(join(__dirname,'detail-panel.cjs'),'utf8').replaceAll('\r\n','\n'));
else if(camera)report.camera=hash(fs.readFileSync(join(__dirname,'detail-camera.cjs'),'utf8').replaceAll('\r\n','\n'));
else if(seek)report.seek=hash(fs.readFileSync(join(__dirname,'detail-seek.cjs'),'utf8').replaceAll('\r\n','\n'));
else if(timeline)report.timeline=hash(fs.readFileSync(join(__dirname,'detail-timeline.cjs'),'utf8').replaceAll('\r\n','\n'));
else if(controls)report.controls=hash(fs.readFileSync(join(__dirname,'detail-ui.cjs'),'utf8').replaceAll('\r\n','\n'));
if(overlays)report.observer=hash(fs.readFileSync(join(__dirname,'detail-overlays.cjs'),'utf8').replaceAll('\r\n','\n'));

async function run(browser,mode,mill){
 const route=mill?'parallel':'face';
 const [width,height]=stages[mode],hasTouch=mode!=='classic';
 const ctx=await browser.newContext({viewport:{width,height},locale:'pt-BR',deviceScaleFactor:1,
  hasTouch,offline:true,serviceWorkers:'block',acceptDownloads:false});
 const record={mode,route,width,height,hasTouch,errors:[]};
 report.runs.push(record);
 try{
  const page=await ctx.newPage();
  await ctx.route(/^https?:/i,r=>{record.errors.push('network');return r.abort()});
  page.on('pageerror',e=>record.errors.push(String(e)));
  page.on('dialog',d=>{record.errors.push('dialog');void d.dismiss()});
  page.on('download',d=>{record.errors.push('download');void d.cancel()});
  page.setDefaultTimeout(10000);
  const by=q=>page.locator(q).first();
  const hit=q=>hasTouch?by(q).tap():by(q).click();
  await page.goto(pathToFileURL(app).href);
  assert.equal(await page.evaluate(()=>navigator.onLine),false);
  await hit('#startup-continue');
  await by('#cam-boot').waitFor({state:'detached'});
  if(hasTouch&&!await by('#tree-setup').isVisible())await hit('.touch-project');
  await hit('#tree-setup');
  await hit('#tab-stock');
  await by('#assembly-mode').selectOption('fixed');
  await by('#asm-name').waitFor({state:'attached'});
  if(hasTouch)await hit('.touch-ops .touch-trigger');
  await hit(mill?'#workbench-operations [data-cam-help="parallel"]':'#workbench-operations [data-cam-help="face"]');
  if(!mill)assert.equal(await by('#faceMultiPass').isChecked(),false);
  await hit('#generate');
  await page.waitForFunction(()=>['success','error'].includes(document.querySelector('#calculation-status').dataset.kind));
  assert.equal(await by('#calculation-status').getAttribute('data-kind'),'success');
  const button='.ribbon [data-panel="simulation"]';
  if(hasTouch&&!await by(button).isVisible())await hit('.touch-sim>.touch-trigger');
  if(!await by(button).isVisible())await hit('button[aria-controls="ribbon-actions-menu"]');
  await hit(button);
  await by('#sim-speed').waitFor();
  const before=await page.evaluate(()=>stockRenderer.getStats().draws);
  const region=by('#sim-region');
  await region.scrollIntoViewIfNeeded();
  await region.press('ArrowDown');
  await page.waitForFunction(()=>sim.stock.region?.id==='i1'&&sim.time===0);
  if(mill){
   await hit('#sim-end');
   await page.waitForFunction(()=>sim.safety.paused||sim.time>=sim.plan.duration-1e-7,null,{timeout:45000});
  }
  await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
  const data=await page.evaluate(async gpu=>{
   const s=sim.displayStock??sim.stock;
   const rect=document.getElementById('view').getBoundingClientRect();
   const color=e=>getComputedStyle(e).backgroundColor;
   const webgl=!!document.createElement('canvas').getContext('webgl2')||!!document.createElement('canvas').getContext('webgl');
   const ids=['sim-view','sim-show-tool','sim-show-paths','showlimits','sim-material'];
   const opts=ids.map(id=>[id,document.getElementById(id)?.value,document.getElementById(id)?.checked]);
   const spans=[];
   const segments=typeof simulationMotionSegments;
   const target=sim.position.slice();
   if(segments==='function'&&sim.time>0){
    let cursor=sim.plan.start.slice(),n=0;
    for(const segment of simulationMotionSegments(sim.result,sim.timingProfile)){
     const end=n===sim.index?target:segment.b;
     if(!['rapid','dwell'].includes(segment.kind)&&segment.start<sim.time)spans.push([...cursor,...end]);
     if(n++===sim.index)break;
     cursor=end;
    }
   }
   const bytes=new Uint8Array(s.heights.buffer,s.heights.byteOffset,s.heights.byteLength);
   const digest=async b=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),v=>v.toString(16).padStart(2,'0')).join('');
   const trace=[];
   const record=(x,y)=>trace.push(x,y);
   const ctx131={beginPath(){},moveTo:record,lineTo:record,closePath(){},fill(){trace.push(parseInt(this.fillStyle.slice(1),16))}};
   paintStockFallback(ctx131,s,faceProjection,W,H,stockAppearance());
   const commands=await digest(new Float64Array(trace));
   const warning=document.getElementById('sim-safety').textContent.trim().replace(/\s+/g,' ').slice(0,220);
   const extra={};
   if(gpu){
    const monitor=sim.safety,tool=monitor.tool(sim.currentParameters);
    const motion=[];
    for(const seg of simulationMotionSegments(sim.result,sim.timingProfile)){
     const {a,b,kind,start,end,motion:profile,arc}=seg;
     motion.push({a,b,kind,start,end,profile,arc:!!arc});
     if(motion.length>sim.index)break;
    }
    const event=monitor.event;
    extra.contact={motion,components:tool.components.map(({name,low,high,radius})=>({name,low,high,radius})),
     margin:monitor.margin,missing:tool.missing,fixtures:fixtureManager?.getFixtures()?.length??0,
     hit:event?{component:event.component,obstacle:event.obstacle,collision:event.collision,
      fraction:event.fraction,gap:event.gap}:null};
    extra.appearance=stockAppearance();
    extra.display=!!sim.displayStock;
    extra.complex=!!(s.undercut||s.voids||sim.indexed||sim.cylindrical||s.barrelBands);
    const layer=document.createElement('canvas');
    layer.width=canvas.width;layer.height=canvas.height;
    const renderer=createStockRenderer();
    try{
     const c=layer.getContext('2d');
     c.setTransform(devicePixelRatio,0,0,devicePixelRatio,0,0);
     extra.drawn=renderer.draw(c,s,faceProjection,W,H,stockAppearance());
     extra.layerStats=renderer.getStats();
     extra.layerImage=layer.toDataURL('image/png').split(',')[1];
    }finally{renderer.dispose()}
   }
   return {...extra,warning,segments,spans,index:sim.index,kind:sim.kind,target,commands,traceLength:trace.length,
    heights:await digest(bytes),size:model.size,dpr:devicePixelRatio,webgl,opts,rect:[rect.x,rect.y,rect.width,rect.height],
    backgrounds:[color(canvas),color(canvas.parentElement),color(canvas.parentElement.parentElement)],
    camera:{W,H,yaw,pitch,roll,panX,panY,zoom,frame:cameraFrame},
    boundsTool:sim.safety?.bounds?.top,view:readViewportInputs($,operation),safe:limitView().safeZ+limitView().origin.position[2],time:sim.time,duration:sim.plan.duration,paused:!!sim.safety.paused,
    cutter:[result.p.operation,result.p.tool,result.p.diameter,result.p.step],heightCount:s.heights.length,
    grid:{x0:s.x0,y0:s.y0,dx:s.dx,dy:s.dy,nx:s.nx,ny:s.ny,top:s.top,bottom:s.bottom,region:s.region,
     quality:s.quality,revision:s.revision,removed:s.removed,spacing:s.requestedSpacing},
    center:faceProjection([36,36,0]),painter:typeof paintStockFallback,stats:stockRenderer.getStats?.()};
  },gpu);
  console.log(mode,route,data.rect,data.grid.removed,data.time,data.paused,data.commands);
  assert.equal(data.opts[4][1],'default');
  assert.equal(data.opts[0][1],'stock');
  if(gpu){
   const layer=Buffer.from(data.layerImage,'base64');delete data.layerImage;
   if(probe)console.log(JSON.stringify({before,stats:data.stats,layer:data.layerStats,visual:data.appearance,contact:data.contact,display:data.display}));
   assert.ok(data.stats.draws>before);
   assert.equal(data.stats.reason,null);
   assert.ok(data.stats.triangles>0);
   assert.equal(data.drawn,true);
   assert.equal(data.display,false);
   assert.equal(data.complex,false);
   assert.equal(data.contact.fixtures,0);
   assert.deepEqual(data.contact.missing,[]);
   assert.deepEqual(data.contact.motion.map(m=>m.kind),mill?['dwell','plunge','cut']:['dwell']);
   if(mill){
    assert.deepEqual(data.contact.motion.at(-1).b,[69,3,-12.248]);
    assert.deepEqual(data.contact.hit,{component:'shank',obstacle:'stock',collision:true,fraction:0.03646207521665357,gap:0});
   }
   assert.equal(data.layerStats.triangles,data.stats.triangles);
   assert.equal(data.layerStats.vertices,data.stats.vertices);
   assert.equal(data.layerStats.reason,null);
   assert.deepEqual(data.appearance,{material:'default',contrast:0.6,lightAngle:315*Math.PI/180,lighting:'studio'});
   if(!probe)fs.writeFileSync(join(dir,mode+'-'+route+'-layer.png'),layer,{flag:'wx'});
   record.layer=hash(layer);
   // Exclude timings from the trace. No performance comparison here.
   delete data.layerStats.buildMs;
   delete data.stats.buildMs;
  }else assert.equal(data.stats.draws,0);
  assert.deepEqual(data.grid.region,{id:'i1',x0:0,x1:72,y0:0,y1:72});
  if(mill){
   assert.equal(data.paused,true);
   assert.match(data.warning,/Pausa automática.*Haste.*Material restante/);
   assert.equal(data.index,2);
   assert.equal(data.spans.length,2);
   assert.deepEqual(data.spans.at(-1).slice(3),data.target);
   assert.deepEqual(data.cutter,['parallel','ball',4,1]);
   assert.equal(data.grid.removed,147.29899529558963);
   assert.equal(data.time,7.4767566064376565);
   assert.equal(data.heights,'77ff69ebfa2fb535eaaf60c204210ce86521764a4321a87d9df2a204487497b4');
  }else{
   assert.equal(data.time,0);
   assert.equal(data.paused,false);
   assert.equal(data.spans.length,0);
  }
  if(overlays){
   data.overlays=await page.evaluate(require('./detail-overlays.cjs'));
   const a=data.overlays;
   if(probe)console.log(JSON.stringify({...a,words:a.words.length}));
   assert.equal(a.transparent,false);
   assert.equal(a.offset,'G54');
   assert.deepEqual(a.origin,[0,0,0]);
   assert.deepEqual(a.origin,a.limitsOrigin);
   assert.deepEqual(a.axes,[[1,0,0],[0,1,0],[0,0,1]]);
   assert.equal(a.boxes.length,3);
   assert.ok(a.words.every(Number.isFinite));
   assert.equal(a.bounds.height,75);
   assert.equal(a.bounds.radius,14);
  }
  record.data=data;
  assert.deepEqual(record.errors,[]);
  assert.equal(data.webgl,gpu);
  assert.equal(data.dpr,1);
  if(!mill)assert.deepEqual([data.grid.nx,data.grid.ny,data.grid.quality],[450,450,'finish']);
  assert.equal(data.painter,'function');
  if(!probe){
   const full=await page.screenshot({path:join(dir,mode+'-'+route+'-full.png')});
   record.full=hash(full);
   const view=await by('#view').screenshot({path:join(dir,mode+'-'+route+'-view.png')});
   record.view=hash(view);
  }
  if(manual)record.manual=await require('./detail-manual.cjs')({page,record,hit,probe,dir});
  else if(play)record.series=await require('./detail-play.cjs')({page,record,hit,probe,dir});
  else if(cube)record.states=await require('./detail-cube.cjs')({page,record,hit,probe,dir});
  else if(legend)record.states=await require('./detail-legend.cjs')({page,record,hit,probe,dir});
  else if(panel)record.states=await require('./detail-panel.cjs')({page,record,hit,probe,dir});
  else if(camera)record.states=await require('./detail-camera.cjs')({page,record,hit,probe,dir});
  else if(seek)record.states=await require('./detail-seek.cjs')({page,record,hit,probe,dir});
  else if(timeline)record.states=await require('./detail-timeline.cjs')({page,record,hit,probe,dir});
  else if(controls)record.states=await require('./detail-ui.cjs')({page,record,hit,probe,dir});
  assert.deepEqual(record.errors,[]);
  record.passed=true;
 }finally{await ctx.close()}
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CAM_BROWSER,headless:true,args:gpu?[]:['--disable-webgl']});
 try{
  report.browser=browser.version();
  for(const mode of Object.keys(stages)){
   if(probe&&process.argv[3]&&!process.argv[3].startsWith("--")&&mode!==process.argv[3])continue;
   for(const mill of timeline?[true]:[false,true])await run(browser,mode,mill);
  }
 }finally{await browser.close()}
 if(!probe)fs.writeFileSync(join(dir,'report.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx'});
})().catch(e=>{console.error(e);process.exitCode=1});
