// Read the post-toolpath draw commands of #view in an isolated offline copy of the reference app.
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
const label = process.argv[2] || 'verified';
assert.match(label, /^[A-Za-z0-9_-]+$/);
assert.equal(bundle, '39e525bd1a78416901a07609ec672aab43c4a3d38dc052c4bd66b210e4e03d49');
execFileSync('git', ['diff','--exit-code',sha,'--','src','scripts/build','package.json','package-lock.json']);
const scene = resolve('artifacts/131/grid-reference/reference');
const manifest = fs.readFileSync(join(scene,'report.json'));
assert.equal(digest(manifest),'2e5c7b0926a30e769590977e35937889a04d6cf55fd2b6e193d3877674ca9d1e');
const output = resolve('artifacts/131/overlay-reference',label);
assert.ok(!fs.existsSync(output),'Use a fresh label to keep previous evidence');
fs.mkdirSync(output,{recursive:true});
const write = (file,bytes)=>{
 fs.writeFileSync(join(output,file),bytes,{flag:'wx'});
 return digest(bytes);
};
const json = (name,d)=>write(name+'.json',JSON.stringify(d,null,2)+'\n');
const report = {sha,bundle,script:digest(fs.readFileSync(__filename)),gridReport:digest(manifest),
 node:process.version,runs:[],failures:[]};

// Only in this offline page. Keep the original call and arguments. Observe after the paths composite.
function observe(){
 const sources = new WeakSet(),failures = [];
 const proto = CanvasRenderingContext2D.prototype;
 const measure = proto.measureText;
 let active = false,ops = [],images = {},path = [],measurements = [];
 const tap = (p,name,before,after)=>{
  if(!p || !Object.hasOwn(p,name))return;
  const fn = p[name];
  p[name] = function(...args){
   let token;
   try{token = before?.(this,args);}catch(e){failures.push(name+' before '+e.message);}
   const value = Reflect.apply(fn,this,args);
   try{after?.(this,args,value,token);}catch(e){failures.push(name+' after '+e.message);}
   return value;
  };
 };
 for(const p of [window.WebGLRenderingContext?.prototype,window.WebGL2RenderingContext?.prototype]){
  tap(p,'getUniformLocation',null,(gl,[,key],loc)=>{if(loc && key==='rowX')sources.add(gl.canvas);});
 }
 tap(proto,'clearRect',null,ctx=>{
  if(ctx.canvas.id!=='view')return;
  active = false;ops = [];images = {};path = [];measurements = [];
 });
 tap(proto,'drawImage',null,(ctx,[src])=>{
  if(ctx.canvas.id!=='view')return;
  if(active)failures.push('additional drawImage');
  if(sources.has(src)){active = true;images.paths = ctx.canvas.toDataURL();}
 });
 const watching = ctx=>active && ctx.canvas.id==='view';
 tap(proto,'beginPath',null,ctx=>{if(watching(ctx))path = [];});
 for(const name of ['moveTo','lineTo','arc','arcTo','rect','roundRect','ellipse','closePath','bezierCurveTo','quadraticCurveTo']){
  tap(proto,name,null,(ctx,args)=>{if(watching(ctx))path.push([name,...args]);});
 }
 for(const name of ['clip','strokeText','strokeRect','putImageData']){
  tap(proto,name,null,ctx=>{if(watching(ctx))failures.push('unexpected '+name);});
 }
 const metrics = m=>{
  const values = {};
  for(const key of ['width','actualBoundingBoxLeft','actualBoundingBoxRight','actualBoundingBoxAscent',
   'actualBoundingBoxDescent','fontBoundingBoxAscent','fontBoundingBoxDescent','emHeightAscent',
   'emHeightDescent','alphabeticBaseline','hangingBaseline','ideographicBaseline']){
   if(Number.isFinite(m[key]))values[key] = m[key];
  }
  return values;
 };
 tap(proto,'measureText',null,(ctx,[text],m)=>{
  if(watching(ctx))measurements.push({text,font:ctx.font,metrics:metrics(m),beforeIndex:ops.length});
 });
 const beforeText = (ctx,[text,x,y])=>{
  if(!watching(ctx))return;
  const m = metrics(Reflect.apply(measure,ctx,[text]));
  const inkBox = [x-m.actualBoundingBoxLeft,y-m.actualBoundingBoxAscent,
   m.actualBoundingBoxLeft+m.actualBoundingBoxRight,m.actualBoundingBoxAscent+m.actualBoundingBoxDescent];
  return {m,inkBox};
 };
 for(const kind of ['fill','stroke','fillRect','fillText']){
  tap(proto,kind,kind==='fillText'?beforeText:null,(ctx,args,_,token)=>{
   if(!watching(ctx))return;
   const t = ctx.getTransform();
   const op = {index:ops.length,kind,style:kind==='stroke'?ctx.strokeStyle:ctx.fillStyle,
    alpha:ctx.globalAlpha,composite:ctx.globalCompositeOperation,transform:[t.a,t.b,t.c,t.d,t.e,t.f]};
   if(kind==='fillRect')op.rect = args;
   else if(kind==='fillText'){
    const [text,x,y,maxWidth] = args;
    Object.assign(op,{text,x,y,maxWidth:maxWidth??null,font:ctx.font,baseline:ctx.textBaseline,align:ctx.textAlign,
     direction:ctx.direction,kerning:ctx.fontKerning,letterSpacing:ctx.letterSpacing,wordSpacing:ctx.wordSpacing,
     rendering:ctx.textRendering,metrics:token.m,inkBox:token.inkBox});
   }else{
    if(args.length)failures.push('unexpected explicit path or winding');
    op.path = path.slice();
    if(kind==='stroke')Object.assign(op,{width:ctx.lineWidth,dash:ctx.getLineDash(),
     dashOffset:ctx.lineDashOffset,cap:ctx.lineCap,join:ctx.lineJoin,miter:ctx.miterLimit});
   }
   ops.push(op);
   // Reading the target between overlays can disturb antialiasing. Observe calls only.
  });
 }
 Object.defineProperty(window,'__overlay131',{value:()=>({active,failures,ops,images,measurements})});
}

function capture(){
 const {active,failures,ops,images,measurements} = window.__overlay131();
 const view = document.getElementById('view'),box = view.getBoundingClientRect();
 const dom = [...view.parentElement.children].filter(el=>el!==view).map(el=>{
  const bounds = el.getBoundingClientRect(),css = getComputedStyle(el);
  return {id:el.id,classes:[...el.classList],box:[bounds.x-box.x,bounds.y-box.y,bounds.width,bounds.height],
   display:css.display,visibility:css.visibility};
 });
 const field = key=>Number(document.getElementById(key).value);
 const {limits,origin,safeZ,config} = limitView();
 const form = {mx:field('marginX'),my:field('marginY'),top:field('top'),bottomMargin:field('bottomMargin'),
  diameter:field('diameter'),faceExtension:field('faceExtension'),safe:field('safe'),
  showlimits:document.getElementById('showlimits').checked};
 const [o,x,y,z] = [[0,0,0],[1,0,0],[0,1,0],[0,0,1]].map(p=>faceProjection(p));
 const row = i=>[x[i]-o[i],y[i]-o[i],z[i]-o[i],o[i]];
 return {active,failures,ops,images,measurements,dom,viewport:[innerWidth,innerHeight],dpr:devicePixelRatio,
  offline:!navigator.onLine,layout:document.body.className,focus:document.activeElement.id,operation,
  stats:['passes','points'].map(id=>document.getElementById(id).textContent),
  view:{box:[box.x,box.y,box.width,box.height],size:[view.width,view.height]},final:view.toDataURL(),
  modelSize:model.size,form,limits,origin:{position:origin.position,axes:workAxes(origin)},safeZ,
  simulation:!!simActive,rotaryConfig:!!config,projection:{yaw,pitch,roll,panX,panY,zoom,
   frame:cameraFrame,rowX:row(0),rowY:row(1)}};
}
function color(style){
 if(/^#[a-f0-9]{6}$/.test(style))return style+'ff';
 const m = /^rgba\((\d+), (\d+), (\d+), ([0-9.]+)\)$/.exec(style);
 assert.ok(m,'Expected a serialized translucent Canvas color, received '+style);
 return '#'+[+m[1],+m[2],+m[3],Math.round(255*m[4])].map(n=>n.toString(16).padStart(2,'0')).join('');
}

// Reconstruct only the XYZ slot search at app.js:2828-2863. Rejections are inferred from
// the source and the observed measurements, never obtained from the Canvas2D API itself.
function search(data,key,[ax,ay],width){
 const {width:W,height:H} = data.projection.frame;
 const x0 = Math.max(5,Math.min(W-width-5,ax+(key==='safe'?-width/2:8)));
 const dir = key==='bottom'?1:-1,base = Math.max(5,Math.min(H-23,ay+dir*21-9));
 const attempts = [];
 for(let i=0;i<23;i++){
  const y = base+dir*(i%2?1:-1)*Math.ceil(i/2)*21;
  if(y<5 || y>H-23){attempts.push({y,reasons:['y-margin']});continue;}
  for(const x of [x0,x0+width*.5,x0-width*.5,x0+width,x0-width]){
   const reasons = [];
   if(x<5 || x+width>W-5)reasons.push('x-margin');
   if(y<88 && x<222)reasons.push('upper-left');
   if(y<52 && x+width>W-285)reasons.push('upper-right');
   if(y>H-210 && x<190)reasons.push('lower-left');
   if(y>H-210 && x+width>W-155)reasons.push('lower-right');
   for(const label of data.labels){
    const [lx,ly,lw] = label.rect;
    if(x<lx+lw+4 && x+width+4>lx && Math.abs(y-ly)<20)reasons.push('label-'+label.key);
   }
   attempts.push({x,y,reasons});
   if(!reasons.length)return {x0,base,dir,attempts,fallback:false,slot:[x,y]};
  }
 }
 return {x0,base,dir,attempts,fallback:true,slot:[x0,base]};
}
function classify(data,base){
 const {ops,measurements} = data;
 for(const key of ['modelSize','form','limits','safeZ','projection','viewport','view']){
  assert.deepEqual(data[key],base[key],key);
 }
 assert.deepEqual(data.origin.position,base.origin.position);
 assert.equal(data.simulation,false);assert.equal(data.rotaryConfig,false);
 const kinds = ['fill','stroke','fill','stroke','fill','stroke','stroke','stroke','stroke',
  'fillRect','fillText','fillRect','fillText','fillRect','fillText',
  'stroke','fill','fillText','stroke','fill','fillText','stroke','fill','fillText','fill','stroke','fillText'];
 assert.deepEqual(ops.map(op=>op.kind),kinds);
 assert.equal(measurements.length,3);
 for(const op of ops){
  op.color = color(op.style);
  assert.equal(op.alpha,1);assert.equal(op.composite,'source-over');
  assert.deepEqual(op.transform,[1,0,0,1,0,0]);
  if(op.kind==='fillText'){
   assert.equal(op.baseline,'alphabetic');assert.equal(op.align,'start');
   assert.equal(op.maxWidth,null);
  }
 }
 data.labels = [];
 const {width:W,height:H} = data.projection.frame;
 data.exclusions = {rightTop:W-285,rightBottom:W-155,bottom:H-210,topLeft:[222,88],topRightHeight:52,
  lowerLeftWidth:190,margin:5,lastY:H-23,labelGapX:4,labelGapY:20};
 for(const [i,key] of ['top','bottom','safe'].entries()){
  const fill = ops[i*2],stroke = ops[i*2+1],leader = ops[6+i],rect = ops[9+2*i].rect,text = ops[10+2*i];
  assert.deepEqual(fill.path,stroke.path);
  assert.deepEqual(fill.path.map(p=>p[0]),['moveTo','lineTo','lineTo','lineTo','closePath']);
  const vertices = fill.path.slice(0,4).map(p=>p.slice(1));
  const anchor = leader.path[0].slice(1),end = leader.path[1].slice(1);
  assert.deepEqual(anchor,vertices.reduce((a,b)=>(key==='safe'?b[1]<a[1]:b[0]>a[0])?b:a));
  assert.deepEqual(text.metrics,measurements[i].metrics);
  assert.equal(text.text,measurements[i].text);
  const width = Math.ceil(text.metrics.width)+12;
  const placement = search(data,key,anchor,width);
  assert.deepEqual(rect,[...placement.slot,width,18]);
  const [x,y] = rect;
  assert.deepEqual([text.x,text.y],[x+6,y+13]);
  assert.deepEqual(end,[Math.max(x,Math.min(x+width,anchor[0])),Math.max(y,Math.min(y+18,anchor[1]))]);
  data.labels.push({key,vertices,anchor,end,rect,fillIndex:fill.index,strokeIndex:stroke.index,
   leaderIndex:leader.index,textIndex:text.index,search:placement});
 }
 data.axes = [];
 for(const [i,key] of ['X','Y','Z'].entries()){
  const index = 15+i*3,[line,arrow,text] = ops.slice(index,index+3);
  const [a,b] = line.path.map(p=>p.slice(1));
  assert.deepEqual(arrow.path[0].slice(1),b);
  assert.deepEqual([text.x,text.y],[b[0]+5,b[1]-5]);
  data.axes.push({key,a,b,index,arrowIndex:index+1,textIndex:index+2});
 }
 assert.deepEqual(ops[24].path,ops[25].path);
 const [[kind,x,y,r]] = ops[24].path;
 assert.equal(kind,'arc');
 for(const axis of data.axes)assert.deepEqual(axis.a,[x,y]);
 assert.deepEqual([ops[26].x,ops[26].y],[x+9,y+14]);
 Object.assign(data.origin,{center:[x,y],radius:r,fillIndex:24,strokeIndex:25,textIndex:26});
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
  const {images,final,active,...captured} = await page.evaluate(capture);
  const screen = await page.screenshot({animations:'disabled'});
  const data = {sha,bundle,mode,stage:'preview',browser:browser.version(),reference:hash,...captured,errors};
  assert.deepEqual(errors,[]);assert.deepEqual(data.failures,[]);
  assert.equal(active,true);assert.equal(data.offline,true);assert.equal(data.dpr,1);
  assert.equal(data.operation,'face');assert.equal(data.form.diameter,6.5);
  assert.deepEqual(data.stats,['73','146']);
  for(const key of ['box','size'])assert.deepEqual(data.view[key],base.view[key]);
  classify(data,base);
  data.frames = {};
  for(const [key,url] of Object.entries({...images,final})){
   const file = prefix+'-'+key+'.png';
   data.frames[key] = {file,hash:write(file,Buffer.from(url.split(',')[1],'base64'))};
  }
  data.screen = {file:prefix+'-screen.png',hash:write(prefix+'-screen.png',screen)};
  assert.equal(data.frames.paths.hash,base.frames.paths.hash);
  assert.equal(data.frames.final.hash,base.frames.final.hash);
  assert.equal(data.screen.hash,base.screen.hash);
  const summary = {mode,file:prefix+'.json',hash:json(prefix,data),ops:data.ops.length,labels:data.labels.length,
   texts:data.ops.filter(o=>o.kind==='fillText').length,viewHash:data.frames.final.hash,screenHash:data.screen.hash};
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
