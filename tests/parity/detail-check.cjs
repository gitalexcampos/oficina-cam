// @ts-check
// Trace first, then compare every viewport pixel. Full app captures stay alongside the crops.
'use strict';
const fs=require('node:fs');
const {join,resolve,dirname}=require('node:path');
const {createHash}=require('node:crypto');
const {execFileSync}=require('node:child_process');
const assert=require('node:assert/strict');
const {chromium}=require('playwright-core');
const {PNG}=require(join(dirname(require.resolve('playwright-core/package.json')),'lib/utilsBundle.js'));
const sha='fe9df17bdc9875d3366f924650b79fb10d4da0c5';
execFileSync('git',['diff','--quiet',sha,'--','src','tests/auto'],{windowsHide:true});
const dir=resolve(process.env.OFICINA_DETAIL_SCENE||'');
const range=dirname(dir)===resolve('artifacts/131/detail-range');
const camera=dirname(dir)===resolve('artifacts/131/detail-camera');
const panel=dirname(dir)===resolve('artifacts/131/detail-panel');
const legend=dirname(dir)===resolve('artifacts/131/detail-legend');
const cube=dirname(dir)===resolve('artifacts/131/detail-cube');
const play=dirname(dir)===resolve('artifacts/131/detail-play');
const manual=dirname(dir)===resolve('artifacts/131/detail-manual');
const timeline=manual||play||cube||legend||panel||camera||range||dirname(dir)===resolve('artifacts/131/detail-timeline');
const controls=timeline||dirname(dir)===resolve('artifacts/131/detail-controls');
const overlays=controls||dirname(dir)===resolve('artifacts/131/detail-overlays');
const gpu=overlays||dirname(dir)===resolve('artifacts/131/detail-gpu');
const root=resolve('artifacts/131',manual?'detail-manual':play?'detail-play':cube?'detail-cube':legend?'detail-legend':panel?'detail-panel':camera?'detail-camera':range?'detail-range':timeline?'detail-timeline':controls?'detail-controls':overlays?'detail-overlays':gpu?'detail-gpu':'detail-scene');
assert.equal(dirname(dir),root);
assert.match(dir.slice(root.length+1),/^run-[0-9]+$/);
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const ref=name=>fs.readFileSync(join(root,'reference',name));
const raw=ref('report.json');
assert.equal(hash(raw),manual?'ad11423703a5abb6affe70a9a8b75e9421b0b0b3166cde0136d7acf02e5d0ffe':play?'53de8febb35f1fe4a9450193a6e000034bc8d15148e9a6bb9f85d6e75a72c363':cube?'9e5f4550e6141a943aedad47eeae18d496032d1b3047d2a5cd5ed5323d7b1383':legend?'7fa2ad64f216e1fb1190d17ea344b77ade656bf992414133144195945daee56c':panel?'aae627c9e9e6263e9060c880ff707596ed45c15e03c71c4def80dd3a7b957bc8':camera?'8f3203065fef046a78037384834c00bca9ecec35032e80cfebd5f6d6aff08962':range?'d4ba20ef97f9e6a262eed088ce490834c21648ac7e0fe010378c275fd0513022':timeline?'b13a011c069fad0db87051ceb23ae22e6cc94d9942d80350af9787afa513b7e8':controls?'97522e4b0cdeb41f98caa70eb4145a180b1c5a29002afdbdc5efc46c1f43ea94':overlays?'b3059659436b0f3746133c6aec18e79e16f493b9c2f6275a46cb6c19e8865228':gpu?'358ec5ca8e3f6463edb92403dab5bf903d20223ca9f19ce6ca0b92dd2f7428fb':'a4674268a54d91f64965bbe1722f9ce146055157623a424af566084605337e7f');
const reference=JSON.parse(raw);
assert.equal(reference.sha,sha);
const producer=hash(fs.readFileSync(join(__dirname,'detail-scene.cjs'),'utf8').replaceAll('\r\n','\n'));
// The compatibility capture was sealed in 016255a before the additional GPU probe.
if(overlays){
 if(manual){
  assert.equal(reference.script,producer);
  assert.equal(hash(fs.readFileSync(join(__dirname,'detail-manual.cjs'),'utf8').replaceAll('\r\n','\n')),reference.manual);
 }else if(play){
  assert.equal(reference.script,'9eeb3ef964d3da236aadae7f1fb2d0cdabdc0cd511641ef1e30fe248ddad227c');
  assert.equal(hash(fs.readFileSync(join(__dirname,'detail-play.cjs'),'utf8').replaceAll('\r\n','\n')),reference.play);
 }else if(cube){
  assert.equal(reference.script,'7b37622b3f285b872f8fc2d40b5e6eb8cfdf2aef2cfcb62a3808b587c0df3118');
  assert.equal(hash(fs.readFileSync(join(__dirname,'detail-cube.cjs'),'utf8').replaceAll('\r\n','\n')),reference.cube);
 }else if(legend){
  assert.equal(reference.script,'5fadff16814f602f8167b4a17288097aa36cc13bc89141f2638c7589312f3378');
  assert.equal(hash(fs.readFileSync(join(__dirname,'detail-legend.cjs'),'utf8').replaceAll('\r\n','\n')),reference.legend);
  for(const r of reference.runs){
   assert.ok(r.data.boundsTool>r.data.safe);
   assert.equal(r.data.grid.region.id,'i1');
  }
 }else if(panel){
  assert.equal(reference.script,'7f154a0ce58eb906047d00b20ad0a269ae653d36070b705aaaa76a3ef84acf7e');
  assert.equal(hash(fs.readFileSync(join(__dirname,'detail-panel.cjs'),'utf8').replaceAll('\r\n','\n')),reference.panel);
  for(const r of reference.runs){
   assert.equal(r.data.grid.region.id,'i1');
   assert.deepEqual(r.data.size.slice(0,2),[72,72]);
   assert.deepEqual([r.data.view.mx,r.data.view.my,r.data.view.top,r.data.view.bottom],[0,0,0,0]);
  }
 }else if(camera){
  assert.equal(reference.script,'b72ebfd23ba2d672365868f69474864973dbc533a001a1cd9b43b37276af0762');
  assert.equal(hash(fs.readFileSync(join(__dirname,'detail-camera.cjs'),'utf8').replaceAll('\r\n','\n')),reference.camera);
 }else if(range){
  assert.equal(reference.script,'2f842a7a58c224f4a9db1ff584e771a2a26ffa37fdf83f7f98488e3d83d016e8');
  assert.equal(hash(fs.readFileSync(join(__dirname,'detail-seek.cjs'),'utf8').replaceAll('\r\n','\n')),reference.seek);
 }else if(timeline){
  assert.equal(reference.script,'cf9cd56f2d3507b4f22043411bfaeb6308bcdc1e0b3214677e1e4e61f1a92793');
  assert.equal(hash(fs.readFileSync(join(__dirname,'detail-timeline.cjs'),'utf8').replaceAll('\r\n','\n')),reference.timeline);
 }else if(controls){
  assert.equal(reference.script,'80b6f582dadd6909b7ef3fb03120a173c16ae13884a27585c074cb1c72bd2412');
  assert.equal(hash(fs.readFileSync(join(__dirname,'detail-ui.cjs'),'utf8').replaceAll('\r\n','\n')),reference.controls);
 }else assert.equal(reference.script,'76823f32f294a14a80c25eb60677d8a7022f524c4eea991a0492caa996bdddc9');
 assert.equal(hash(fs.readFileSync(join(__dirname,'detail-overlays.cjs'),'utf8').replaceAll('\r\n','\n')),reference.observer);
}else if(gpu)assert.equal(reference.script,'b61cd7379b3e82114c66165bd589763629bc89076de026a0e858f255da4f50a8');
else assert.equal(reference.script,'dcec54a9379cca15a579537c99be73bcc51ebc6a638577e2563adc1835089d93');
assert.equal(reference.runs.length,timeline?3:6);
const nameOf=r=>r.mode+'-'+r.route;
const put=(name,b)=>fs.writeFileSync(join(dir,name),b,{flag:'wx'});
const get=name=>fs.readFileSync(join(dir,name));
function proposed(r){
 const {motion,components,margin,fixtures,missing}=r.data.contact;
 assert.equal(r.data.complex,false);
 assert.equal(r.data.display,false);
 assert.equal(fixtures,0);
 assert.deepEqual(missing,[]);
 assert.deepEqual(r.data.appearance,{material:'default',contrast:.6,lightAngle:315*Math.PI/180,lighting:'studio'});
 if(r.route==='face')return [];
 assert.deepEqual(components.map(c=>c.name),['cutter','shank','holder']);
 assert.deepEqual(motion.map(s=>s.kind),['dwell','plunge','cut']);
 const [dwell,...moves]=motion;
 assert.deepEqual(dwell.a,dwell.b);
 assert.equal(dwell.start,0);
 const [cutter,shank,holder]=components;
 assert.equal(cutter.high,shank.low);
 assert.equal(cutter.radius,r.data.cutter[2]/2);
 assert.equal(shank.high,holder.low);
 const data=[shank.low,shank.high,shank.radius,margin,dwell.end,...dwell.b];
 for(const s of moves){
  assert.equal(s.arc,false);
  assert.ok(Math.min(s.a[2],s.b[2])+holder.low>r.data.grid.top+margin);
  const m=s.profile;
  data.push(...s.a,...s.b,s.start,s.end,m.length,m.entrySpeed,m.exitSpeed,m.peakSpeed,
   m.acceleration,m.accelerationTime,m.cruiseTime,m.accelerationDistance);
 }
 return data;
}
function mounting(d){
 const {bounds,heights,transparent,origin,offset}=d.overlays;
 assert.equal(transparent,false);
 assert.equal(offset,'G54');
 assert.equal(d.view.showLimits,true);
 assert.deepEqual(origin,[0,0,0]);
 assert.ok(d.opts.find(([k])=>k==='sim-show-tool')[2]);
 assert.equal(d.opts.find(([k])=>k==='sim-show-paths')[2],false);
 assert.deepEqual(d.contact.components.map(c=>c.name),['cutter','shank','holder']);
 return [...d.contact.components.flatMap(c=>[c.low,c.high,c.radius]),...d.contact.motion[0].a,
   ...heights,bounds.height,bounds.radius];
}
function input(r){
 const d=r.data;
 const {x0,x1,y0,y1}=d.grid.region;
 const {W,H,yaw,pitch,roll,panX,panY,zoom}=d.camera;
 const {mx,my,top,bottom}=d.view;
 const [operation,tool,diameter,step]=d.cutter;
 assert.deepEqual([operation,tool],r.route==='face'?['face','flat']:['parallel','ball']);
 assert.equal(d.paused,r.route==='parallel');
 assert.equal(d.camera.frame.anchorY,0);
 const upper=Math.max(d.boundsTool??0,top,d.view.showLimits?d.safe:-Infinity);
 const words=[controls?3:overlays?2:Number(gpu),...d.size,mx,my,top,bottom,upper,x0,x1,y0,y1,W,H,yaw,pitch,roll,panX,panY,zoom,diameter,
   operation==='parallel'?step:0,...(controls?[d.duration]:[]),...(overlays?mounting(d):[]),...(gpu?proposed(r):d.spans.flat())];
 assert.ok(words.every(Number.isFinite));
 return Buffer.from(new Float64Array(words).buffer);
}
function prepare(){
 fs.mkdirSync(dir);
 for(const r of reference.runs){
  const key=nameOf(r);
  assert.ok(r.passed);
  assert.deepEqual(r.errors,[]);
  for(const kind of ['full','view'])assert.equal(hash(ref(key+'-'+kind+'.png')),r[kind]);
  if(gpu)assert.equal(hash(ref(key+'-layer.png')),r.layer);
  if(manual)require('./manual-check.cjs').prepare({r,hash,ref,put});
  else if(play)for(const series of r.series){
   const {frames,id,speed}=series;
   assert.equal(id,r.mode+'-'+speed);
   assert.ok([1,10,50,200].includes(speed));
   for(const k of ['reset','pause'])assert.equal(hash(ref(id+'-'+k+'.png')),series[k]);
   // The only temporal stimulus is the DOM's actual rAF schedule.
   const timestamps=frames.slice(2).map(f=>f.now);
   assert.ok(timestamps.every((v,i)=>Number.isFinite(v)&&v>(timestamps[i-1]??0)));
   put(id+'.clock',Buffer.from(new Float64Array(timestamps).buffer));
  }
  else if(timeline)for(const s of r.states.filter(s=>s.shot)){
   assert.equal(s.shot.file,r.mode+'-'+s.state+'.png');
   assert.equal(hash(ref(s.shot.file)),s.shot.hash);
  }
  if(controls&&!timeline)for(const item of r.states){
   assert.match(item.shot.file,/^(classic|landscape|portrait)-(parallel|face)-(ready|reset|pause|repeat)\.png$/);
   assert.equal(hash(ref(item.shot.file)),item.shot.hash);
  }
  put(key+'.input',input(r));
 }
 console.log('Inputs prepared',reference.runs.length);
}
const html='<!doctype html><style>html,body,canvas{margin:0;width:100%;height:100%;overflow:hidden;display:block}</style><canvas></canvas>';
async function browserRun(browser,r,route){
 const key=nameOf(r);
 const name=route+'-'+key;
 const url='http://127.0.0.1:18437';
 const source=get(key+'.input');
 assert.deepEqual(source,input(r));
 const assets=new Map([
  ['/',[html,'text/html']],
  ['/view',[source,'application/octet-stream']],
  ['/detail_web.js',[get('detail_web.js'),'text/javascript']],
  ['/detail_web_bg.wasm',[get('detail_web_bg.wasm'),'application/wasm']]
 ]);
 if(overlays)for(const font of ['arial','arialbd',...(controls?['seguisb']:[]),...(timeline?['segoeui','seguisym','consola','consolab','segoeuib','timesbd']:[])]){
  assets.set('/'+font,[fs.readFileSync(join(process.env.WINDIR,'Fonts',font+'.ttf')),'application/octet-stream']);
 }
 const width=Math.ceil(r.data.camera.W);
 const height=Math.ceil(r.data.camera.H);
 const context=await browser.newContext({viewport:{width,height},hasTouch:r.hasTouch,locale:'pt-BR',
   deviceScaleFactor:1,serviceWorkers:'block',offline:true,acceptDownloads:false});
 const errors=[];
 try{
  await context.route('**/*',req=>{
   const u=new URL(req.request().url());
   const file=assets.get(u.pathname);
   if(u.origin!==url||!file){errors.push('network');return req.abort()}
   return req.fulfill({body:file[0],contentType:file[1]});
  });
  const page=await context.newPage();
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(url);
  await page.evaluate(async ({route,timeline,tablet})=>{
   if(route==='gl')Object.defineProperty(navigator,'gpu',{value:undefined});
   if(route==='absent')Object.defineProperty(navigator.gpu,'requestAdapter',{value:()=>Promise.resolve(null)});
   const {default:init,DetailProbe,TimelineProbe}=await import('/detail_web.js');
   await init();
   const probe=window.detailProbe=timeline?new TimelineProbe():new DetailProbe();
   const input=new Float64Array(await (await fetch('/view')).arrayBuffer());
   const font=async name=>input[0]>=2?new Uint8Array(await (await fetch('/'+name)).arrayBuffer()):new Uint8Array();
   if(timeline){
    const names=['arial','arialbd','seguisb','segoeui','seguisym','consola','consolab','segoeuib','timesbd'];
    return await probe.start(document.querySelector('canvas'),input,tablet,await Promise.all(names.map(font)));
   }
   await probe.start(document.querySelector('canvas'),input,await font('arial'),await font('arialbd'),input[0]===3?await font('seguisb'):new Uint8Array());
  },{route,timeline,tablet:r.hasTouch});
  await page.waitForFunction(()=>!!window.detailProbe.backend());
  if(timeline){
   if(manual||play)await require('./play-check.cjs').exercise({page,r,route,put});
   else if(cube)await require('./cube-check.cjs').exercise({page,r,route,put});
   else if(legend)await require('./legend-check.cjs').exercise({page,r,route,put});
   else if(panel)await require('./panel-check.cjs').exercise({page,r,route,put});
   else if(camera)await require('./camera-check.cjs').exercise({page,r,route,put});
   else await require('./timeline-check.cjs').exercise({page,r,route,put,range});
   assert.deepEqual(errors,[]);
   return;
  }
  const data=await page.evaluate(async()=>{
   const p=window.detailProbe;
   const hex=async words=>{
    const bits=await crypto.subtle.digest('SHA-256',words);
    return Array.from(new Uint8Array(bits),n=>n.toString(16).padStart(2,'0')).join('');
   };
   const trace=p.trace();
   return {backend:p.backend(),readouts:p.readouts(),banner:Array.from(p.banner()),reset:await hex(p.reset_heights()),overlay:Array.from(p.overlays()),trace:await hex(trace),length:trace.length,
    heights:await hex(p.heights()),metrics:Array.from(p.metrics())};
  });
  assert.equal(data.backend,route==='gpu'?'BrowserWebGpu':'Gl');
  assert.deepEqual(errors,[]);
  put(name+'.json',JSON.stringify(data));
  put(name+'.png',await page.screenshot());
  console.log(name,data.backend,data.metrics);
 }finally{await context.close()}
}
const backends=gpu?['gpu','gl','absent']:['gpu','gl'];
async function web(){
 const browser=await chromium.launch({executablePath:process.env.CAM_BROWSER,headless:true});
 try{
  assert.equal(browser.version(),reference.browser);
  for(const r of reference.runs){
   if(process.argv.includes('--touch-probe')){
    assert.ok(range);
    if(r.mode==='landscape')await browserRun(browser,r,'gpu');
   }else for(const route of backends)await browserRun(browser,r,route);
  }
 }finally{await browser.close()}
}

function compareOverlays(r,name,actual){
 const a=r.data.overlays;
 const {texts,words,boxes}=a;
 const tip=r.route==='parallel'?'G1 · corte':'Ponta da fresa';
 assert.deepEqual(texts.map(t=>t[0]),[tip,'Superior · G54 Z0.000','Inferior · G54 Z-14.530',
  'Segurança · G54 Z10.000','X+','Y+','Z+','G54 · ZERO']);
 assert.equal(a.color,r.route==='parallel'?'#ff4856':'#66e7a1');
 const expected=[...words,...boxes.flat()];
 for(const [,x,y] of texts.slice(4,7))expected.push(x-5,y+5);
 expected.push(texts[7][1]-9,texts[7][2]-14);
 assert.equal(expected.length,actual.length,name);
 const diff=(first,last)=>{
  const fields=[];
  for(let i=first;i<last;i++){
   assert.ok(Number.isFinite(actual[i]));
   if(expected[i]!==actual[i])fields.push([i,expected[i],actual[i]]);
  }
  return {count:fields.length,max:Math.max(0,...fields.map(([,a,b])=>Math.abs(a-b))),fields};
 };
 const tool=diff(0,words.length);
 const labels=diff(words.length,words.length+12);
 const axes=diff(words.length+12,expected.length);
 console.log(name,'tool',tool.count,tool.max,'labels',labels.count,labels.max,'axes',axes.count,axes.max);
 return {tool,labels,axes};
}
function compare(r,backend){
 const key=nameOf(r);
 const name=backend+'-'+key;
 const meta=backend==='windows'?{
  backend:'Windows',trace:hash(get(name+'.trace')),heights:hash(get(name+'.heights')),
  length:fs.statSync(join(dir,name+'.trace')).size/8,metrics:[...new Float64Array(Uint8Array.from(get(name+'.metrics')).buffer)]
 }:JSON.parse(get(name+'.json'));
 const source=ref(key+'-view.png');
 assert.equal(hash(source),r.view);
 const image=get(name+'.png');
 const left=PNG.sync.read(source);
 const right=PNG.sync.read(image);
 const {width,height}=left;
 assert.deepEqual([right.width,right.height],[width,height]);
 let different=0;
 for(let i=0;i<left.data.length;i+=4){
  if(left.data.readUInt32LE(i)!==right.data.readUInt32LE(i))different++;
 }
 const pair=new PNG({width:width*2,height});
 PNG.bitblt(left,pair,0,0,width,height,0,0);
 PNG.bitblt(right,pair,0,0,width,height,width,0);
 const file='Oficina-CAM-131-'+(controls?'Pausa-':overlays?'Ferramenta-':gpu?'3D-':'')+name+'.png';
 put(file,PNG.sync.write(pair));
 const d=r.data;
 let trace;
 if(gpu){
  const a=d.layerStats;
  assert.deepEqual(meta.metrics.slice(2),[0,a.tileBuilds,a.vertices,a.triangles,a.gpuBytes],name);
  const hit=d.contact.hit;
  const expected=hit?[hit.fraction,hit.gap,d.time,...d.target]:[];
  trace=meta.trace===hash(new Float64Array(expected))&&meta.length===expected.length;
 }else{
  trace=meta.trace===d.commands&&meta.length===d.traceLength;
  assert.equal(meta.metrics[2],r.route==='face'?25990:27376);
 }
 assert.equal(meta.heights,d.heights,name);
 assert.deepEqual(meta.metrics.slice(0,2),[d.grid.removed,controls?r.states.at(-1).revision:d.grid.revision]);
 console.log(name,trace,meta.metrics,different,width*height);
 const overlay=overlays?compareOverlays(r,name,backend==='windows'?
  [...new Float64Array(Uint8Array.from(get(name+'.overlays')).buffer)]:meta.overlay):null;
 if(controls&&backend==='windows'){
  meta.readouts=get(name+'.readouts').toString('utf8');
  meta.banner=[...new Float64Array(Uint8Array.from(get(name+'.banner')).buffer)];
  meta.reset=hash(get(name+'.reset'));
 }
 const signals=controls?require('./detail-signals.cjs')(r,meta):null;
 delete meta.overlay;
 return {name,file,width,height,different,trace,overlay,signals,meta,source:r.view,candidate:hash(image)};
}
if(process.argv.includes('--prepare'))prepare();
else if(process.argv.includes('--web'))web().catch(e=>{console.error(e);process.exitCode=1});
else if(manual)require('./manual-check.cjs').measure({reference,sha,raw,hash,ref,get,put,backends,PNG});
else if(play)require('./play-check.cjs').measure({reference,sha,raw,hash,ref,get,put,backends,PNG});
else if(cube)require('./cube-check.cjs').measure({reference,sha,raw,hash,ref,get,put,backends,PNG});
else if(legend)require('./legend-check.cjs').measure({reference,sha,raw,hash,ref,get,put,backends,PNG});
else if(panel)require('./panel-check.cjs').measure({reference,sha,raw,hash,ref,get,put,backends,PNG});
else if(camera)require('./camera-check.cjs').measure({reference,sha,raw,hash,ref,get,put,backends,PNG});
else if(timeline)require('./timeline-check.cjs').measure({reference,sha,raw,hash,ref,get,put,backends,PNG,range});
else {
 const rows=reference.runs.flatMap(r=>['windows',...backends].map(b=>compare(r,b)));
 put('comparison.json',JSON.stringify({sha,reference:hash(raw),rows},null,2)+'\n');
 if(!rows.every(r=>r.trace))throw Error('different command sequence');
 assert.ok(rows.every(r=>!r.overlay||Object.values(r.overlay).every(d=>!d.count)),'overlay commands');
 assert.ok(rows.every(r=>!r.signals||r.signals.delta.every(d=>!d)),'contact bounds');
 if(!process.argv.includes('--measure'))assert.ok(rows.every(r=>r.different===0),'visual differences');
}
