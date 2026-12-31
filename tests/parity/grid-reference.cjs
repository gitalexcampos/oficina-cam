// Read the final 2D draw commands of #view in an isolated offline copy of the reference app.
'use strict';
const fs = require('node:fs');
const {createHash} = require('node:crypto');
const {execFileSync} = require('node:child_process');
const {join, resolve} = require('node:path');
const {pathToFileURL} = require('node:url');
const assert = require('node:assert/strict');
const {chromium} = require('playwright-core');
const sha = 'fe9df17bdc9875d3366f924650b79fb10d4da0c5';
const app = resolve('portable-output/Oficina-CAM.html');
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const bundle = digest(fs.readFileSync(app));
const label = process.argv[2] || 'reference';
assert.match(label, /^[A-Za-z0-9_-]+$/);
assert.equal(bundle, '39e525bd1a78416901a07609ec672aab43c4a3d38dc052c4bd66b210e4e03d49');
execFileSync('git', ['diff','--exit-code',sha,'--','src','scripts/build','package.json','package-lock.json']);
const scene = resolve('artifacts/131/scene-reference/reference');
const manifest = fs.readFileSync(join(scene,'report.json'));
assert.equal(digest(manifest),'8c986a818bf5da5e353805e45a04104713c6195f59ec0aca2c54a06d8ddf4fd4');
const output = resolve('artifacts/131/grid-reference',label);
assert.ok(!fs.existsSync(output),'Use a fresh label to keep previous evidence');
fs.mkdirSync(output,{recursive:true});
const write = (file,bytes)=>{
 fs.writeFileSync(join(output,file),bytes,{flag:'wx'});
 return digest(bytes);
};
const json = (name,d)=>write(name+'.json',JSON.stringify(d,null,2)+'\n');
const report = {sha,bundle,script:digest(fs.readFileSync(__filename)),sceneReport:digest(manifest),
 node:process.version,runs:[],failures:[]};

// No replays or substitute paths. Identify GPU sources from their actual uniform lookups.
// Keep only the prefix through the paths drawImage. Later overlays appear in the full view.
function observe(){
 const sources = new WeakMap(),failures = [];
 let calls = [],images = {},path = [],done = false;
 const tap = (proto,name,before,after)=>{
  if(!proto || !Object.hasOwn(proto,name))return;
  const fn = proto[name];
  proto[name] = function(...args){
   try{before?.(this,args);}catch(e){failures.push(name+' before '+e.message);}
   const value = Reflect.apply(fn,this,args);
   try{after?.(this,args,value);}catch(e){failures.push(name+' after '+e.message);}
   return value;
  };
 };
 for(const proto of [window.WebGLRenderingContext?.prototype,window.WebGL2RenderingContext?.prototype]){
  tap(proto,'getUniformLocation',null,(gl,[,key],loc)=>{
   if(loc && (key==='rowX' || key==='uX'))sources.set(gl.canvas,key==='rowX'?'paths':'model');
  });
 }
 const proto = CanvasRenderingContext2D.prototype;
 tap(proto,'clearRect',null,(ctx,args)=>{
  if(ctx.canvas.id!=='view')return;
  calls = [{kind:'clear',args}];images = {};path = [];done = false;
 });
 const active = ctx=>ctx.canvas.id==='view' && !done;
 const transform = ctx=>{
  const t = ctx.getTransform();
  return [t.a,t.b,t.c,t.d,t.e,t.f];
 };
 tap(proto,'beginPath',null,ctx=>{if(active(ctx))path = [];});
 for(const key of ['moveTo','lineTo','arc','arcTo','rect','roundRect','ellipse','closePath','bezierCurveTo','quadraticCurveTo']){
  tap(proto,key,null,(ctx,args)=>{if(active(ctx))path.push([key,...args]);});
 }
 for(const key of ['clip','fill','fillRect','fillText','strokeText','strokeRect','putImageData']){
  tap(proto,key,null,ctx=>{if(active(ctx))calls.push({kind:key});});
 }
 tap(proto,'stroke',null,(ctx,args)=>{
  if(!active(ctx))return;
  calls.push({kind:'stroke',explicitPath:args.length>0,path:path.slice(),style:ctx.strokeStyle,
   width:ctx.lineWidth,dash:ctx.getLineDash(),dashOffset:ctx.lineDashOffset,cap:ctx.lineCap,join:ctx.lineJoin,
   alpha:ctx.globalAlpha,composite:ctx.globalCompositeOperation,transform:transform(ctx)});
 });
 tap(proto,'drawImage',(ctx,[src])=>{
  if(!active(ctx))return;
  const kind = sources.get(src);
  if(kind)images[kind==='model'?'grid':'stock'] = ctx.canvas.toDataURL();
 },(ctx,[src,...dest])=>{
  if(!active(ctx))return;
  const kind = sources.get(src) || 'unrecognized';
  calls.push({kind,dest,transform:transform(ctx),size:[src.width,src.height]});
  images[kind] = ctx.canvas.toDataURL();
  if(kind==='paths')done = true;
 });
 Object.defineProperty(window,'__grid131',{value:()=>({calls,images,failures,done})});
}

// Recover world endpoints by index from src/ui/viewport-layers.js:5-24. These are annotations,
// never the 2D oracle. Check every annotation against the real projector and actual stroke.
function capture(){
 const {calls,images,failures,done} = window.__grid131();
 const view = document.getElementById('view'),box = view.getBoundingClientRect();
 const field = key=>Number(document.getElementById(key).value);
 const [w,d,h] = model.size,span = 1.8*Math.max(w,d);
 const mx = field('marginX'),my = field('marginY'),top = field('top'),bottom = -h-Math.max(0,field('bottomMargin'));
 const {limits,origin,safeZ} = limitView();
 const form = {mx,my,top,bottomMargin:field('bottomMargin'),diameter:field('diameter'),faceExtension:field('faceExtension'),
  safe:field('safe'),showlimits:document.getElementById('showlimits').checked};
 const world = [];
 const add = (worldA,worldB)=>world.push({worldA,worldB,
  projected:[faceProjection(worldA).slice(0,2),faceProjection(worldB).slice(0,2)]});
 for(let k=-10;k<=10;k++){
  const t = k*span/20;
  add([w/2+t,d/2-span/2,-h],[w/2+t,d/2+span/2,-h]);
  add([w/2-span/2,d/2+t,-h],[w/2+span/2,d/2+t,-h]);
 }
 const corners = [[-mx,-my],[w+mx,-my],[w+mx,d+my],[-mx,d+my]];
 for(let i=0;i<4;i++){
  const a = corners[i],b = corners[(i+1)%4];
  add([...a,top],[...b,top]);add([...a,bottom],[...b,bottom]);add([...a,bottom],[...a,top]);
 }
 const [o,x,y,z] = [[0,0,0],[1,0,0],[0,1,0],[0,0,1]].map(p=>faceProjection(p));
 const row = i=>[x[i]-o[i],y[i]-o[i],z[i]-o[i],o[i]];
 return {calls,images,failures,done,world,viewport:[innerWidth,innerHeight],dpr:devicePixelRatio,offline:!navigator.onLine,
  layout:document.body.className,focus:document.activeElement.id,operation,diameter:field('diameter'),
  stats:['passes','points'].map(id=>document.getElementById(id).textContent),
  view:{box:[box.x,box.y,box.width,box.height],size:[view.width,view.height]},final:view.toDataURL(),
  modelSize:model.size,form,limits,origin:{position:origin.position},safeZ,stockBottom:bottom,projection:{yaw,pitch,roll,panX,panY,zoom,
   frame:cameraFrame,rowX:row(0),rowY:row(1)}};
}
function color(style){
 const m = /^rgba\((\d+), (\d+), (\d+), ([0-9.]+)\)$/.exec(style);
 assert.ok(m,'Expected a serialized translucent Canvas color, received '+style);
 return '#'+[+m[1],+m[2],+m[3],Math.round(255*m[4])].map(n=>n.toString(16).padStart(2,'0')).join('');
}
function classify(data,calls,world,base){
 const {projection:p} = data;
 assert.deepEqual(p.rowX,base.paths.draws[0].args.rowX);
 assert.deepEqual(p.rowY,base.paths.draws[0].args.rowY);
 assert.deepEqual(calls[0],{kind:'clear',args:[0,0,...data.view.box.slice(2)]});
 data.grid = [];data.stock = [];data.order = [];data.draws = [];
 let n = 0,maxAffineError = 0;
 for(const [index,call] of calls.entries()){
  if(!index)continue;
  if(call.kind!=='stroke'){
   assert.ok(['model','paths'].includes(call.kind),call.kind);
   const {dest,transform,size} = base[call.kind];
   assert.deepEqual(call,{kind:call.kind,dest,transform,size});
   data.order.push(call.kind);data.draws.push({...call,index});continue;
  }
  const {kind,explicitPath,path,style,...settings} = call;
  assert.equal(explicitPath,false);
  assert.deepEqual(path.map(q=>q[0]),['moveTo','lineTo']);
  const [a,b] = path.map(q=>q.slice(1));
  const {worldA,worldB,projected} = world[n++];
  assert.deepEqual([a,b],projected);
  for(const [point,screen] of [[worldA,a],[worldB,b]]){
   for(const [i,r] of [p.rowX,p.rowY].entries()){
    const prediction = r[0]*point[0]+r[1]*point[1]+r[2]*point[2]+r[3];
    maxAffineError = Math.max(maxAffineError,Math.abs(prediction-screen[i]));
   }
  }
  const layer = data.draws.length===0?'grid':'stock';
  if(data.order.at(-1)!==layer)data.order.push(layer);
  const line = {a,b,color:color(style),style,...settings,index,worldA,worldB};
  assert.deepEqual(settings,{width:1,dash:layer==='grid'?[]:[4,5],dashOffset:0,cap:'butt',join:'miter',
   alpha:1,composite:'source-over',transform:[1,0,0,1,0,0]});
  assert.equal(line.color,layer==='grid'?'#34454a55':data.stock.length%3===2?'#a3b8ac45':'#a3b8ac65');
  data[layer].push(line);
 }
 assert.deepEqual(data.order,['grid','model','stock','paths']);
 assert.equal(data.grid.length,42);assert.equal(data.stock.length,12);
 data.maxAffineError = maxAffineError;
}

async function run(browser,mode){
 const prefix = mode+'-preview';
 const baseBytes = fs.readFileSync(join(scene,prefix+'.json'));
 const hash = digest(baseBytes);
 assert.equal(hash,JSON.parse(manifest).runs.find(r=>r.file===prefix+'.json').hash);
 const base = JSON.parse(baseBytes);
 assert.equal(base.sha,sha);assert.equal(base.bundle,bundle);
 assert.equal(browser.version(),base.browser);
 const [width,height] = base.viewport,touch = mode!=='classic';
 const ctx = await browser.newContext({viewport:{width,height},locale:'pt-BR',offline:true,deviceScaleFactor:1,hasTouch:touch});
 try{
  const page = await ctx.newPage(),errors = [];
  page.setDefaultTimeout(15000);
  page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(observe);
  const click = async selector=>{
   const el = page.locator(selector).first();
   if(touch)await el.tap();else await el.click();
  };
  await page.goto(pathToFileURL(app).href);
  await click('#startup-continue');
  await page.locator('#cam-boot').waitFor({state:'detached'});
  if(touch)await click('.touch-ops .touch-trigger');
  await click('#workbench-operations [data-cam-help="face"]');
  await click('#tab-tool');await click('#diameter');
  const field = page.locator('#diameter');
  for(const text of ['1/0','1/4 in','6.5','6,5']){
   await field.press('Control+a');await page.keyboard.type(text);await field.press('Tab');
  }
  assert.equal(Number(await field.inputValue()),6.5);
  await click('#generate');
  await page.waitForFunction(()=>!!result||document.getElementById('calculation-status').dataset.kind==='error');
  await page.waitForFunction(()=>document.getElementById('passes').textContent==='73');
  const {calls,images,final,world,done,...captured} = await page.evaluate(capture);
  const screen = await page.screenshot({animations:'disabled'});
  const data = {sha,bundle,mode,stage:'preview',browser:browser.version(),reference:hash,...captured,errors};
  assert.deepEqual(errors,[]);assert.deepEqual(data.failures,[]);
  assert.equal(done,true);assert.equal(data.offline,true);assert.equal(data.dpr,1);
  assert.equal(data.operation,'face');assert.equal(data.diameter,6.5);
  assert.deepEqual(data.stats,['73','146']);
  for(const key of ['box','size'])assert.deepEqual(data.view[key],base.view[key]);
  classify(data,calls,world,base);
  data.frames = {};
  for(const [key,url] of Object.entries({...images,final})){
   const file = prefix+'-'+key+'.png';
   data.frames[key] = {file,hash:write(file,Buffer.from(url.split(',')[1],'base64'))};
  }
  data.screen = {file:prefix+'-screen.png',hash:write(prefix+'-screen.png',screen)};
  assert.equal(data.frames.final.hash,base.view.hash);
  assert.equal(data.screen.hash,base.reference.hash);
  const summary = {mode,file:prefix+'.json',hash:json(prefix,data),grid:data.grid.length,stock:data.stock.length,
   maxAffineError:data.maxAffineError,viewHash:data.frames.final.hash,screenHash:data.screen.hash};
  report.runs.push(summary);
  console.log(JSON.stringify(summary));
 }finally{await ctx.close();}
}
(async()=>{
 const browser = await chromium.launch({headless:true,executablePath:process.env.CAM_BROWSER});
 report.browser = browser.version();
 try{
  for(const mode of ['classic','landscape','portrait']){
   try{await run(browser,mode);}catch(e){
    report.failures.push({mode,message:e.message.split('\n')[0].slice(0,160)});
    console.error(mode,e.stack.slice(0,700));process.exitCode=1;
   }
  }
 }finally{await browser.close();console.log('report',json('report',report));}
})().catch(e=>{console.error(e);process.exitCode=1;});
