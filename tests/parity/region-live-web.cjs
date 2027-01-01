// Isolated Edge/WebGPU or WebGL2 probe. Only real tab navigation, keys and reset hits.
// No expected camera, contact, tool position or height buffer enters the app.
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {join,resolve}=require('node:path');
const {chromium}=require('playwright-core');

const dir=resolve(process.env.OFICINA_REGION_FIELDS);
const modes=['classic','landscape','portrait'];
const only=process.env.OFICINA_ONLY;
if(only)assert.ok(modes.includes(only),'unknown OFICINA_ONLY layout');
const read=name=>fs.readFileSync(join(dir,name));
const write=(file,bytes)=>fs.writeFileSync(join(dir,file),bytes,{flag:'wx'});
const origin='http://127.0.0.1:18437';
const fonts=['arial','arialbd','seguisb','segoeui','seguisym','consola','consolab','segoeuib','timesbd'];
const assets=new Map([
 ['/', ['<!doctype html><style>html,body,canvas{margin:0;width:100%;height:100%;overflow:hidden;display:block}</style><canvas></canvas>','text/html']],
 ['/detail_web.js',[read('detail_web.js'),'text/javascript']],
 ['/detail_web_bg.wasm',[read('detail_web_bg.wasm'),'application/wasm']],
]);
for(const name of fonts){
 const font=fs.readFileSync(join(process.env.WINDIR,'Fonts',name+'.ttf'));
 assets.set('/'+name,[font,'application/octet-stream']);
}

async function exercise(browser,mode,route){
 const tablet=mode!=='classic';
 const input=read(mode+'.input').toString('utf8').trim().split(/\s+/).map(Number);
 assert.ok(input.length===88&&input[0]===5&&input.every(Number.isFinite));
 const empty=['editor-empty','editor-empty-input'].includes(process.env.OFICINA_LIVE_PICKER);
 const reopen=['reopen','editor-legend','editor-empty','editor-empty-input'].includes(process.env.OFICINA_LIVE_PICKER);
 const tree=!tablet&&['classic-tree','machine','machine-finish','exit','editor-zero','reopen','editor-legend','editor-empty','editor-empty-input'].includes(process.env.OFICINA_LIVE_PICKER);
 const sceneWidth=Math.round(input[13]),height=Math.round(input[14])+(tree?35:0)+(reopen?(tablet?56:82):0)+(empty?(tablet?30:29):0);
 const width=sceneWidth+(tablet?316:360)+(tree?260:0);
 assert.ok(sceneWidth>0&&height>0);
 const context=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,
  locale:'pt-BR',hasTouch:tablet,serviceWorkers:'block',offline:true,acceptDownloads:false});
 const errors=[];
 try{
  await context.route('**/*',route=>{
   const url=new URL(route.request().url()),item=assets.get(url.pathname);
   if(url.origin!==origin||!item){errors.push('unexpected request');return route.abort()}
   return route.fulfill({body:item[0],contentType:item[1]});
  });
  const page=await context.newPage();
  page.on('pageerror',e=>errors.push(e.message));
  page.on('dialog',d=>{errors.push('dialog');void d.dismiss()});
  page.on('download',d=>{errors.push('download');void d.cancel()});
  page.setDefaultTimeout(15000);
  // Offline bootstrap of a fresh Edge context can stall before the first
  // local document. Keep the interaction and selector deadlines unchanged.
  await page.goto(origin,{timeout:60000});
  const picking=!!process.env.OFICINA_LIVE_PICKER;
  await page.evaluate(async({input,tablet,fonts,route,picking,reopen,empty})=>{
   if(route==='gl')Object.defineProperty(navigator,'gpu',{value:undefined});
   if(route==='absent')Object.defineProperty(navigator.gpu,'requestAdapter',{value:()=>Promise.resolve(null)});
   const {default:init,TimelineProbe}=await import('/detail_web.js');
   await init();
   const p=window.detailProbe=new TimelineProbe();
   if(picking)p.enable_origin_exercise();
   if(reopen)p.enable_simulation_command();
   if(empty)p.reserve_status();
   const load=async name=>new Uint8Array(await(await fetch('/'+name)).arrayBuffer());
   await p.start(document.querySelector('canvas'),new Float64Array(input),tablet,await Promise.all(fonts.map(load)));
  },{input,tablet,fonts,route,picking,reopen,empty});
  await page.waitForFunction(()=>!!window.detailProbe.backend());
  const backend=await page.evaluate(()=>window.detailProbe.backend());
  assert.equal(backend,route==='web'?'BrowserWebGpu':'Gl');

  // Range is 0..48. 90..97 depths, fraction and gap, 98..101 inspector message box.
  const moving=!!process.env.OFICINA_LIVE_PLAYING;
  const dragging=!!process.env.OFICINA_LIVE_DRAG;
  const viewFocus=!!process.env.OFICINA_LIVE_FOCUS;
  const resuming=!!process.env.OFICINA_LIVE_RESUME;
  const cycle=process.env.OFICINA_LIVE_RESUME==='reset';
  const switchRegion=!!process.env.OFICINA_LIVE_STOP_SWITCH;
  const switchQuality=!!process.env.OFICINA_LIVE_STOP_QUALITY;
  assert.ok([moving,dragging,viewFocus,resuming,switchQuality,switchRegion,picking,!!process.env.OFICINA_LIVE_ORBIT].filter(Boolean).length<2);
  const settle=async()=>{
   await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(done)))));
   assert.deepEqual(errors,[]);
  };
  async function metrics(){
   const v=await page.evaluate(()=>Array.from(window.detailProbe.live_metrics()));
   assert.equal(v.length,102);
   assert.ok(v.every(Number.isFinite));
   if(!moving)assert.equal(v[89],0,'unexpected playback');
   return v;
  }
  async function press(key){
   const before=await metrics();
   assert.equal(before[88],0,'never send a key during a safety pause');
   await page.keyboard.press(key);
   await settle();
  }
  const focusAt={progress:[36,4],region:[83,1],quality:[83,2]};
  async function focus(name,back=false){
   const [offset,value]=focusAt[name];
   const start=await metrics();
   assert.equal(start[88],0);
   for(let i=0;i<48;i++){
    const v=await metrics();
    assert.deepEqual(v.slice(37,41),start.slice(37,41),'tab navigation changed the stock or clock');
    if(v[offset]===value)return;
    // Also try the opposite direction if focus did not wrap at an edge.
    await press((i<24?back:!back)?'Shift+Tab':'Tab');
   }
   assert.fail(mode+' could not focus '+name);
  }
  async function reset(){
   // The fourth timeline rectangle is #sim-reset. Never hit the play area.
   const before=await metrics();
   const [x,y,w,h]=before.slice(12,16);
   assert.ok(x>=0&&y>=0&&w>0&&h>0&&x+w<=sceneWidth&&y+h<=height);
   if(tablet)await page.touchscreen.tap(x+w/2,y+h/2);
   else await page.mouse.click(x+w/2,y+h/2);
   await park();
   await settle();
   const now=await metrics();
   assert.deepEqual([now[37],now[38],now[39],now[40],now[45],now[88]],[before[37]+1,0,0,0,0,0]);
  }
  const park=()=>page.mouse.move(sceneWidth/2,height/2);
  async function save(state,q,region,step){
   await settle();
   const v=await metrics();
   assert.equal(v[89],0,'must be stationary at capture');
   const stop=state.startsWith('stop-')||(resuming&&state!=='reset');
   if(resuming){
    assert.ok(state==='stop'||state==='second-stop'||(cycle&&['reset','again'].includes(state)));
    assert.equal(await page.evaluate(()=>window.detailProbe.playback_refusal()),'');
   }
   assert.deepEqual(v.slice(84,86),[q,region]);
   const side=region?576:[100,288,576][q];
   assert.deepEqual(v.slice(86,88),[side,side]);
   if(switchQuality||switchRegion){
    assert.equal(await page.evaluate(()=>window.detailProbe.playback_refusal()),'');
    const clean=state==='reset',near=switchRegion?state==='whole':state==='standard';
    assert.deepEqual([v[37],v[41],v[44],v[45],v[88]],[clean?4:3,+!clean,state==='stop'?1000:-1,clean?0:2,+!(clean||near)]);
    if(clean)assert.deepEqual(v.slice(38,41),[0,0,0]);
   }else{
    assert.equal(v[88],Number(stop));
    assert.equal(v[41],Number(stop));
    if(stop){
     const second=resuming&&state==='second-stop';
     const revision=second?4:cycle&&state==='again'?7:3;
     assert.deepEqual([v[36],v[37],v[44],v[45]],[second?5:4,revision,1000,2]);
     assert.ok(v[38]>0&&v[39]>0&&v[40]>0&&v[40]<1000);
     assert.ok(v[96]>0&&v[96]<1&&v[97]===0);
    }else{
     assert.equal(v[40],step);
     assert.equal(v[37],cycle?5:viewFocus||state==='origin'?1:state==='step'||state==='reset'?3:2);
     assert.equal(v[45],step?1:0);
     if(step)assert.ok(v[38]>0&&v[39]>0&&v[48]<0);
     else assert.deepEqual(v.slice(38,40),[0,0]);
    }
   }
   const {digest,labels,count}=await page.evaluate(async()=>{
    const p=window.detailProbe,heights=p.heights();
    if(!(heights instanceof Float64Array)||new Uint8Array(new Uint16Array([1]).buffer)[0]!==1)
     throw Error('expected f64 little-endian height buffer');
    const bits=await crypto.subtle.digest('SHA-256',heights);
    return {digest:Array.from(new Uint8Array(bits),b=>b.toString(16).padStart(2,'0')).join(''),
     labels:p.labels(),count:heights.length};
   });
   assert.equal(count,v[86]*v[87]);
   assert.ok(labels.includes('\t')&&!/[\r\n]/.test(labels));
   const png=await page.screenshot();
   assert.deepEqual(await metrics(),v,'scene changed during capture');
   const name=mode+'-'+state+'.'+route+'.';
   write(name+'txt',v.join(' ')+'\n'+labels+'\n');
   write(name+'sha256',digest);
   write(name+'png',png);
   if(process.env.OFICINA_LIVE_ORBIT||dragging||viewFocus){
    const cube=await page.evaluate(()=>Array.from(window.detailProbe.cube().slice(8,10)));
    write(name+'cube',cube.join(' '));
   }
   console.log(mode,state,backend,v[37],v[39],v[40],v[88]);
   return {v,digest};
  }

  await park();
  if(picking){
   await require('./region-origin-scene-web.cjs')({page,mode,tablet,write,route,press,focus,park,metrics,settle});
   assert.deepEqual(errors,[]);
   return;
  }
  if(switchRegion||switchQuality){
   const scenario=switchRegion?'./region-stop-switch-web.cjs':'./region-stop-quality-web.cjs';
   await require(scenario)({page,metrics,focus,press,settle,save,reset});
   return;
  }
  if(resuming){
   await require('./region-resume-web.cjs')({page,mode,tablet,read,write,route,press,focus,park,metrics,settle,save,reset,cycle});
   assert.deepEqual(errors,[]);
   return;
  }
  if(viewFocus){
   await require('./region-focus-web.cjs')({page,mode,tablet,write,route,press,park,settle,save});
   assert.deepEqual(errors,[]);
   return;
  }
  if(moving){
   assert.ok(!process.env.OFICINA_LIVE_ORBIT);
   await require('./region-playing-web.cjs')({page,mode,tablet,read,write,route,press,focus,park,metrics,settle,save});
   assert.deepEqual(errors,[]);
   return;
  }
  const initial=process.env.OFICINA_LIVE_ORBIT||dragging?null:await save('origin',1,0,0);
  await focus('progress');
  for(let step=1;step<=18;step++){
   await press('ArrowRight');
   const v=await metrics();
   assert.deepEqual([v[36],v[40],v[88]],[4,step,0]);
  }
  const advance=await save('advance',1,0,18);
  if(dragging){
   await require('./region-drag-web.cjs')({page,sceneWidth,height,focus,press,settle,save,advance});
   assert.deepEqual(errors,[]);
   return;
  }
  if(process.env.OFICINA_LIVE_ORBIT){
   await require('./region-orbit-web.cjs')({page,mode,tablet,focus,press,settle,park,metrics,save});
   assert.deepEqual(errors,[]);
   return;
  }
  await focus('region');
  await press('ArrowDown');
  await save('i1',1,1,18);
  await focus('progress',true);
  await press('ArrowRight');
  await save('step',1,1,19);
  await focus('region');
  await press('ArrowUp');
  const whole=await save('whole',1,0,19);
  for(const [key,state,q] of [['Home','fast',0],['End','fine',2],['ArrowUp','detail',1]]){
   await focus('quality');
   await press(key);
   const row=await save(state,q,0,19);
   if(q===1)assert.equal(row.digest,whole.digest);
  }
  await reset();
  assert.equal((await save('reset',1,0,0)).digest,initial.digest);

  // Each End starts on a newly rebuilt, untouched stock. Reset is the
  // only allowed interaction after the stop, except closing the last run.
  const stops=[];
  for(const [key,state,q,part] of [['Home','standard',0,0],['ArrowDown','detail',1,0],
                                  ['End','finish',2,0],['ArrowUp','i1',1,1]]){
   await focus('quality');
   await press(key);
   if(part){
    await focus('region',true);
    await press('ArrowDown');
   }
   await focus('progress',true);
   const v=await metrics();
   assert.deepEqual([...v.slice(37,41),v[84],v[85],v[88]],[1,0,0,0,q,part,0]);
   await press('End');
   stops.push(await save('stop-'+state,q,part));
   if(!part)await reset();
  }
  const [fast,detail,finish,part]=stops;
  assert.ok(fast.v[39]>detail.v[39]&&detail.v[39]>finish.v[39]);
  assert.equal(finish.digest,part.digest);
  assert.deepEqual(finish.v.slice(38,41),part.v.slice(38,41));
  assert.deepEqual(finish.v.slice(45,49),part.v.slice(45,49));
  assert.deepEqual(finish.v.slice(96),part.v.slice(96));
  assert.deepEqual(errors,[]);
 }finally{await context.close()}
}

async function main(){
 const edge=process.env.CAM_BROWSER?{executablePath:process.env.CAM_BROWSER}:{channel:'msedge'};
 const browser=await chromium.launch({...edge,headless:true});
 try{
  const version=JSON.parse(fs.readFileSync('artifacts/131/region-live/reference/report.json')).browser;
  assert.equal(browser.version(),version);
  const target=process.env.OFICINA_LIVE_BACKEND;
  const routes=['web','gl','absent'];
  if(target)assert.ok(routes.includes(target));
  for(const route of routes)if(!target||target===route)
   for(const mode of modes)if(!only||only===mode)await exercise(browser,mode,route);
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
