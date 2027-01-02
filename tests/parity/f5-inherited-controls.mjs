// @ts-check
// Historical controls on the approved editor. No lab executable, integration or postprocessor.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {generate,toWork} from '../../src/cam/engine.js';
import {cases} from './f5/profile-extra.mjs';
import {dxfPaths,dxfStockModel,readDXF,prepareDXFDrawing} from '../../src/importers/dxf.js';
execFileSync('git',['diff','--quiet','fe9df17bdc9875d3366f924650b79fb10d4da0c5','--','src']);
const samples=cases();
function inherited(tabs=false,control=false){
 const raw=[0,'SECTION',2,'HEADER',9,'$INSUNITS',70,4,0,'ENDSEC',0,'SECTION',2,'ENTITIES',
  0,'LWPOLYLINE',90,4,70,1,10,0,20,0,10,80,20,0,10,80,20,65,10,0,20,65,
  0,'CIRCLE',10,control?20.0002:20.0006,20,20,40,4,0,'CIRCLE',10,control?30.0058:30.0062,20,20,40,4,0,'ENDSEC',0,'EOF',''].join('\n');
 const model=dxfStockModel(prepareDXFDrawing(readDXF(raw),{unit:'mm',thickness:8,name:'pair.dxf'}));
 const p={...samples.find(r=>r.id==='profile-extra-'+(tabs?'tabs':'multiple')).input.p};
 p.dxfProfileIds=dxfPaths(model.dxf).filter(path=>path.circle).map(path=>path.id);
 if(tabs)p.profileTabCount=1;
 return {model,p};
}

const dir='artifacts/131/p24-diagnostic-01/';
function verified(path,hash){
 const data=readFileSync(path);
 assert.equal(createHash('sha256').update(data).digest('hex'),hash,path);
 return data;
}
const um=v=>Number(v.toFixed(3).replace('.',''));
const decimal=x=>Number(x.toFixed(9));

function control(request){
 const {model,p}=structuredClone(request);
 const {paths,origin,limits,profile2d}=generate(model,p);
 assert.deepEqual(origin.position,[0,0,0]);
 const [a,b]=profile2d.targetCircles;
 assert.equal(a.radius,4);
 assert.equal(b.radius,4);
 assert.equal(p.diameter,2);
 assert.equal(a.center[1],b.center[1]);
 assert.equal(decimal(b.center[0]-a.center[0]),10.0056);
 const tip=paths[3][0];
 assert.equal(tip[1],20);
 assert.equal(tip[2],-3);
 assert.equal(decimal(tip[0]-a.center[0]),5.004);
 const work=toWork(tip,origin).map(um);
 const raw=decimal((b.center[0]-tip[0]-5)*1000);
 const final=decimal((b.center[0]-5)*1000-work[0]);
 assert.equal(raw,1.6);
 if(p.profileTabs){
  const tab=profile2d.tabPositions[1];
  assert.deepEqual(tab.normal,[-1,-0]);
  assert.equal(tab.point[1],20);
  assert.equal(tab.height,.8);
  assert.equal(tab.width,1);
  // A witness strictly inside the rectangular strip, on its middle normal.
  const point=tab.point[0]-1;
  assert(point<b.center[0]-4&&point>b.center[0]-4-2.02);
  assert(Math.abs(tip[0]-point)<1&&Math.abs(work[0]/1000-point)<1);
  assert(tip[2]<limits.bottom+tab.height);
  assert(work[2]/1000<limits.bottom+tab.height);
 }
 return {request,reference:{paths,origin,limits},gap:{raw,final,tab:!!p.profileTabs,work}};
}

function slopes(name){
 const {input:{p},expected:plan}=samples.find(r=>r.id==='profile-extra-'+name);
 const slope=Math.tan(p.profileRampAngle*Math.PI/180);
 const above=[];
 for(const [i,row] of plan.paths.entries()){
  for(let j=1;j<=plan.pathRampEnds[i];j++){
   const a=toWork(row[j-1],plan.origin).map(um);
   const b=toWork(row[j],plan.origin).map(um);
   const length=Math.hypot(a[0]-b[0],a[1]-b[1]);
   const drop=a[2]-b[2];
   const excess=drop-slope*length;
   if(excess<=0)continue;
   const angle=Math.atan2(drop,length)*180/Math.PI;
   above.push({i,j,a,b,angle,excess});
  }
 }
 const high=above.filter(row=>row.excess>1.1);
 return {name,count:above.length,high:high.length,worst:high.sort((a,b)=>b.excess-a.excess)[0]};
}

const risks=[control(inherited()),control(inherited(true)),control(inherited(false,true))];
assert.deepEqual(risks.map(row=>row.gap.final),[1.2,1.2,1.8]);
const ramps=['multiple','single','steep','directed','continuous','tabs','boundary','diagonal-above','oblique-above','y-axis'].map(slopes);
assert.deepEqual(ramps.map(r=>r.high),[0,0,2,0,0,4,0,0,0,0]);
const binary=dir+'machining.exe';
verified(binary,'55e4f0ebcea3ba545e1562fc7b0090e153539f5f443c336be3ced50f0d25aa89');
const lines=risks.map(({request})=>JSON.stringify({probe:'editor',number:3,request}));
const replies=execFileSync(binary,{input:lines.join('\n')+'\n',encoding:'utf8',maxBuffer:4e6}).trim().split(/\r?\n/);
assert.equal(replies.length,risks.length);
function check(data,reference){
 for(const [k,value] of Object.entries(reference))assert.deepEqual(data[k],JSON.parse(JSON.stringify(value)),k);
}
for(const [i,line] of replies.entries()){
 const {expected}=JSON.parse(line);
 assert.equal(expected.eligible,false);
 assert.equal(expected.stale,false);
 check(expected,risks[i].reference);
}
console.log(JSON.stringify({windows:risks.map(item=>item.gap),ramps}));

// Exercise the archived egui canvas with its real single-use worker, isolated from the network.
async function edge(){
 const {chromium}=createRequire(import.meta.url)('playwright-core');
 const files=new Map();
 const asset=(file,hash,type)=>files.set('/'+file,{contentType:type,body:verified(dir+file,hash)});
 asset('machining_web.js','505b92810d6ac68e7f23a972da3c2e8beeae5e3bdfb5ad5d8395b871a77f73e1','text/javascript');
 asset('machining_web_bg.wasm','5182507491dae92d0a280c163a7ead4101fa6e5669bad085752750dc290b2ac4','application/wasm');
 asset('operation_web.js','70668bfd2284564bd4b6fc2914e806951810b670d393ffc4afc20d3027170dac','text/javascript');
 asset('operation_web_bg.wasm','eb8ad11fc171d3f63a50fe1484b3bb4b7c52e67fb6b3455cb5bfb512960c2585','application/wasm');
 const worker=verified('native/ui/examples/operation_worker.js','fab09b2c8c3ef101fbc44cf93f2184dafb3f124a382d71ab08185a41e8b79c4c');
 files.set('/operation_worker.js',{contentType:'text/javascript',body:worker});
 files.set('/',{contentType:'text/html',body:'<!doctype html><style>*{margin:0}canvas{width:100vw;height:100vh}</style>'});
 const origin='http://127.0.0.1:18455';
 const viewport={width:1180,height:820};
 assert(process.env.CAM_BROWSER);
 const browser=await chromium.launch({executablePath:process.env.CAM_BROWSER,headless:true});
 try{
  const context=await browser.newContext({serviceWorkers:'block',viewport});
  await context.route('**/*',route=>{
   const url=new URL(route.request().url());
   const asset=files.get(url.pathname);
   if(url.origin!==origin||!asset)return route.abort();
   return route.fulfill(asset);
  });
  const page=await context.newPage();
  const errors=[];
  page.on('pageerror',err=>errors.push(String(err)));
  await page.goto(origin);
  await page.evaluate(async()=>{
   const mod=await import('/operation_web.js');
   await mod.default();
   globalThis.Open=mod.BrowserOperation;
  });
  const archive=verified('artifacts/131/p31-reference-9c409485/reference.json',
   '36ed5bd71a47154824a27d4f35ec95f149e6b5ab8f3689e313cfd691001099e7');
  const refusals=JSON.parse(archive.toString('utf8')).map(row=>({request:row.input.request,id:6,error:'UNSUPPORTED_OPERATION'}));
  assert.equal(refusals.length,12);
  const group=[...risks,...refusals];
  for(const item of group){
   await page.evaluate(async({request,id})=>{
    const canvas=document.createElement('canvas');
    document.body.replaceChildren(canvas);
    globalThis.app=new globalThis.Open(new TextEncoder().encode(JSON.stringify(request)),'pt',id,3);
    await globalThis.app.start(canvas);
   },{request:item.request,id:item.id});
   try{
    const wait=()=>page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true)))));
    await page.waitForFunction(()=>globalThis.app.action('calculate').length===2);
    await wait();
    const [x,y]=await page.evaluate(()=>Array.from(globalThis.app.action('calculate')));
    assert(x>=0&&y>=0&&x<viewport.width&&y<viewport.height);
    await page.mouse.click(x,y);
    await page.waitForFunction(()=>globalThis.app.error()||globalThis.app.action('save').length,null,{timeout:6000});
    await wait();
    const seen=await page.evaluate(()=>({
     data:new TextDecoder().decode(globalThis.app.output()),save:globalThis.app.action('save').length,error:globalThis.app.error()
    }));
    assert.equal(seen.error,item.error??'');
    if(item.error){
     assert.equal(seen.data,'');
     assert.equal(seen.save,0);
    }else{
     assert.equal(seen.save,2);
     check(JSON.parse(seen.data),item.reference);
    }
   }finally{
    await page.evaluate(()=>{
     globalThis.app.stop();
     globalThis.app.free();
    });
   }
  }
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({edge:browser.version(),controls:risks.length,refused:refusals.length}));
 }finally{
  await browser.close();
 }
}
if(process.argv.includes('--edge'))await edge();
