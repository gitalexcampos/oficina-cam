// @ts-check
// Drive the same Rust panels through a real canvas. Only input snapshots
// and pointer/keyboard events enter the application. The oracle stays here.
import {createRequire} from 'node:module';
import {join} from 'node:path';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {cases as setup} from './setup.mjs';

const {chromium}=createRequire(import.meta.url)('playwright-core');
const root=process.env.OFICINA_REGION_FIELDS;
assert(root);
const origin='http://127.0.0.1:18453';
const html='<!doctype html><meta charset="utf-8"><style>*{margin:0}canvas{width:100vw;height:100vh}</style>';
const assets=new Map([
 ['/', ['text/html',html]],
 ['/cjk',['application/octet-stream',readFileSync(join(process.env.WINDIR,'Fonts','msjh.ttc'))]]
]);
const threads=process.argv.slice(2).includes('threads');
if(threads)assert.deepEqual(process.argv.slice(2),['threads']);
const compact=process.argv.slice(2).includes('compact');
if(compact)assert.deepEqual(process.argv.slice(2),['compact']);
const viewport=compact?{width:860,height:570}:{width:1180,height:820};
const panel=process.env.OFICINA_F5_PANEL??(threads?join(root,'..','f5-pitch'):root);
for(const id of ['operation_web','machining_web']){
 const folder=id==='operation_web'?panel:root;
 assets.set('/'+id+'.js',['text/javascript',readFileSync(join(folder,id+'.js'))]);
 assets.set('/'+id+'_bg.wasm',['application/wasm',readFileSync(join(folder,id+'_bg.wasm'))]);
}
const worker=readFileSync('native/ui/examples/operation_worker.js','utf8');
// A deterministic observation point inside cancellation polling. The real
// worker remains blocked here until the panel terminates it or timeout fails.
const barrierAt=point=>`
const emit=postMessage.bind(self);
self.postMessage=value=>{
 emit(value);
 if(value===${point}){
  const flag=new Int32Array(new SharedArrayBuffer(4));
  Atomics.wait(flag,0,0,15000);
  emit('!TIMEOUT');
 }
};
`;
let blocks=0;
let free=0;
let pollPoint=80;
let unexpectedFaceReply=false;
let changedOrigin='';
const browser=await chromium.launch({executablePath:process.env.CAM_BROWSER,headless:true,args:['--enable-unsafe-swiftshader']});
try{
 const context=await browser.newContext({serviceWorkers:'block',viewport});
 await context.route('**/*',route=>{
  const url=new URL(route.request().url());
  if(url.origin!==origin)return route.abort();
  const headers={'Cross-Origin-Opener-Policy':'same-origin','Cross-Origin-Embedder-Policy':'require-corp'};
  if(url.pathname==='/operation_worker.js'){
   if(unexpectedFaceReply){
    unexpectedFaceReply=false;
    const body=`self.onmessage=()=>self.postMessage('={"paths":[[[0,0,0],[1,1,1]]]}');`;
    return route.fulfill({body,headers,contentType:'text/javascript'});
   }
   if(changedOrigin){
    const field=changedOrigin;
    changedOrigin='';
    // Run the real calculator. Alter only one coordinate of the returned
    // work zero to verify the gate on receipt of a stale successful reply.
    const body=`const emit=self.postMessage.bind(self);
self.postMessage=value=>{
 if(typeof value==='string'&&value.startsWith('=')){
  const result=JSON.parse(value.slice(1));
  ${field==='position'?'result.origin.position[0]+=0.001':'result.p.originY+=0.001'};
  value='='+JSON.stringify(result);
 }
 emit(value);
};\n`+worker;
    return route.fulfill({body,headers,contentType:'text/javascript'});
   }
   const held=free===0&&blocks>0;
   const body=held?barrierAt(pollPoint)+worker:worker;
   if(free>0)free--;
   else if(held)blocks--;
   return route.fulfill({body,headers,contentType:'text/javascript'});
  }
  const asset=assets.get(url.pathname);
  if(!asset)return route.abort();
  return route.fulfill({contentType:asset[0],body:asset[1],headers});
 });
 const page=await context.newPage();
 const pageErrors=[];
 page.on('pageerror',e=>pageErrors.push(String(e).slice(0,300)));
 await page.goto(origin);
 await page.evaluate(async()=>{
  const mod=await import('/operation_web.js');
  await mod.default();
  globalThis.Open=mod.BrowserOperation;
 });
 const settle=()=>page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true)))));
 const start=async(request,locale,saved=undefined,number=3)=>{
  await page.evaluate(async({request,locale,saved,number})=>{
   const canvas=document.createElement('canvas');
   document.body.replaceChildren(canvas);
   globalThis.app=new globalThis.Open(new TextEncoder().encode(JSON.stringify(request)),locale,saved,number);
   const font=locale==='zh-TW'?new Uint8Array(await (await fetch('/cjk')).arrayBuffer()):undefined;
   await globalThis.app.start(canvas,font);
  },{request,locale,saved,number});
  await settle();
  await settle();
 };
 const stop=()=>page.evaluate(()=>{
  globalThis.app.stop();
  globalThis.app.free();
 });
 const action=async key=>{
  await page.waitForFunction(k=>globalThis.app.action(k).length===2,key,{timeout:3000});
  const [x,y]=await page.evaluate(k=>Array.from(globalThis.app.action(k)),key);
  assert(x>=0&&x<viewport.width&&y>=0&&y<viewport.height,key+' offscreen');
  await page.mouse.click(x,y);
  await settle();
 };
 const input=async(key,text,enter=false,leaveVia=undefined)=>{
  await action(key);
  await page.keyboard.press('Control+a');
  if(text)await page.keyboard.insertText(text);
  else await page.keyboard.press('Backspace');
  await settle();
  if(leaveVia)await action(leaveVia);
  else await page.keyboard.press(enter?'Enter':'Tab');
  await settle();
 };
 const output=async()=>JSON.parse(await page.evaluate(()=>new TextDecoder().decode(globalThis.app.output())));
 const deep=(a,b,at,within=0)=>{
  if(a!==null&&b!==null&&typeof a==='object'&&typeof b==='object'){
   assert.equal(Array.isArray(a),Array.isArray(b),at);
   assert.deepEqual(Object.keys(a).sort(),Object.keys(b).sort(),at);
   for(const k of Object.keys(b))deep(a[k],b[k],at+'.'+k,within);
  }else if(!(within>0&&typeof a==='number'&&typeof b==='number'&&Math.abs(a-b)<=within))assert.equal(a,b,at);
 };
 const modules=process.argv.slice(2);
 for(const name of modules.length?modules:['interrupt','assembly','rotary','centers','cycles']){
  if(name==='interrupt'){
   // A field absent in the reference is undefined there and has no JSON.
   const sample=setup().find(c=>!c.input.probe&&c.expected?.paths?.length);
   const {input:request,expected}=JSON.parse(JSON.stringify(sample));
   await start(request,'pt');
   try{
    blocks=2;
    await input('step','0.001');
    for(const i of [1,2]){
     await action('calculate');
     await page.waitForFunction(()=>globalThis.app.polls()===80,null,{timeout:5000});
     if(i===1)await action('cancel');
     else await input('step',String(request.p.step));
     await page.waitForFunction(n=>globalThis.app.cancelled()===n,i,{timeout:3000});
     assert.equal(await page.evaluate(()=>globalThis.app.output().length),0);
     assert.equal(await page.evaluate(()=>globalThis.app.action('save').length),0);
    }
    assert.equal(blocks,0);
    await action('calculate');
    await page.waitForFunction(()=>globalThis.app.action('save').length||globalThis.app.error(),null,{timeout:5000});
    assert.equal(await page.evaluate(()=>globalThis.app.error()),'');
    const result=await output();
    for(const k of Object.keys(expected))deep(JSON.parse(JSON.stringify(result[k])),expected[k],k);
    console.log(JSON.stringify({name,interruptions:2,poll:80,retry:result.paths.length,edge:browser.version()}));
   }finally{await stop()}
   continue;
  }
  const editors=['pass-angle','face-limits','stock-face','setup-clearance','setup-post','setup-centers','setup-library','setup-number','setup-paths','setup-tools',
   'tool-pilot','flat-cycles','tools','tool-entry','centers','cycles','choices','threads','compact','origins','ramps','blocked',
   'step-edges','step-edge-links','step-sides','step-zero','step-mesh','step-turn','step-mark','step-faces','step-holes','step-matching','step-canvas'];
  const placements=['assembly','assembly-step','assembly-matching','assembly-centers','assembly-heights','assembly-canvas',
   'assembly-targets','assembly-copies','assembly-links','assembly-pick','rotary','rotary-sequence'];
  assert([...placements,...editors].includes(name));
  const rows=JSON.parse(JSON.stringify(await (await import('./'+name+'-panel.mjs')).scenarios()));
  const counts={cases:rows.length,clicks:0,edits:0,fields:0,refusals:0,outputs:0,interruptions:0};
  const languages=new Set();
  for(const {id,request,locale,steps,saved,reopen,number,openError} of rows){
   languages.add(locale);
   if(openError){
    const reason=await page.evaluate(({request,locale,saved,number})=>{
     try{
      const app=new globalThis.Open(new TextEncoder().encode(JSON.stringify(request)),locale,saved,number??3);
      app.free();
      return null;
     }catch(error){
      return String(error);
     }
    },{request,locale,saved,number});
    assert.equal(reason,openError,id);
    counts.refusals++;
    continue;
   }
   const point=async([x,y,w,d])=>{
    const corners=await page.evaluate(()=>['min','max'].map(k=>Array.from(globalThis.app.action('step-canvas-'+k))));
    const [[l,t],[r,b]]=corners;
    const scale=Math.min((r-l-80)/w,(b-t-65)/d);
    const u=(l+r)/2+x*scale;
    const v=(t+b)/2+y*scale;
    assert(u>=l&&u<r&&v>=t&&v<b,id+' off canvas '+JSON.stringify(corners));
    return [u,v];
   };
   if(reopen){
    await start(reopen.request,locale);
    try{
     await action('pick-drill-holes');
     await page.mouse.move(...await point(reopen.held));
     await page.mouse.down();
     await settle();
     counts.clicks++;
    }finally{await stop()}
   }
   await start(request,locale,saved,number);
   let at=id;
   try{
    if(reopen){
     await page.mouse.up();
     await settle();
     assert.equal(await page.evaluate(()=>globalThis.app.error()),'');
    }
    for(const [i,s] of steps.entries()){
     at=id+'.'+i;
     if(s.click){
      at+='.'+s.click;
      if(id.startsWith('rotary-panel-batch-twenty-')&&s.click==='calculate'){
       blocks=1;
       await action('calculate');
       await page.waitForFunction(()=>globalThis.app.polls()===80,null,{timeout:5000});
       await action('cancel-calculation');
       await page.waitForFunction(()=>globalThis.app.cancelled()===1,null,{timeout:3000});
       assert.equal(await page.evaluate(()=>globalThis.app.text('positions')),'',at);
       assert.equal((await output()).results,undefined,at);
       assert.equal(blocks,0);
       counts.interruptions++;
      }
      await action(s.click);
      if(editors.includes(name)&&s.click==='calculate'){
       await page.waitForFunction(()=>globalThis.app.action('save').length||globalThis.app.error(),null,{timeout:5000});
      }
      if(name.startsWith('rotary')&&['calculate','recalculate'].includes(s.click)){
       await page.waitForFunction(()=>globalThis.app.action('calculate').length>0&&!globalThis.app.action('cancel-calculation').length&&
        !globalThis.app.action('cancel-recalculation').length,null,{timeout:s.click==='recalculate'?20000:5000});
       await settle();
      }
      counts.clicks++;
     }else if(s.escape){
      await page.keyboard.press('Escape');
      await settle();
     }else if(s.canvas){
      const [u,v]=await point(s.canvas);
      if(s.wheelWhileHeld){
       await page.mouse.move(u,v);
       await page.mouse.down();
       await settle();
       await page.mouse.wheel(0,-s.wheelWhileHeld);
       await settle();
       await page.mouse.up();
      }else{
       await page.mouse.click(u,v);
      }
      await settle();
      counts.clicks++;
     }else if(s.scroll){
      await page.mouse.move(150,250);
      await page.mouse.wheel(0,800);
      await page.evaluate(()=>new Promise(done=>{
       let frames=18;
       const next=()=>frames--?requestAnimationFrame(next):done(true);
       requestAnimationFrame(next);
      }));
     }else if(s.visible){
      const [x,y]=await page.evaluate(key=>Array.from(globalThis.app.action(key)),s.visible);
      assert(x>=0&&x<viewport.width&&y>=0&&y<viewport.height,at+'.'+s.visible+' '+[x,y]);
     }else if(s.key){
      at+='.'+s.key;
      await input(s.key,s.type,s.enter,s.leaveVia);
      if(s.leaveVia)counts.clicks++;
      counts.edits++;
     }else if(s.field){
      assert.equal(await page.evaluate(k=>globalThis.app.text(k),s.field),s.text,at+'.'+s.field);
      counts.fields++;
     }else if(s.noError){
      assert.equal(await page.evaluate(()=>globalThis.app.error()),'',at)
     }else if('error' in s){
      assert.equal(await page.evaluate(()=>globalThis.app.error()),s.error,at);
      counts.refusals++;
     }else if(s.interrupted){
      // The saved position stays blocked in its worker until Cancel drops it.
      const {after,disabled,machine,refusal,label,status}=s.interrupted;
      const before=await page.evaluate(()=>globalThis.app.cancelled());
      free=after;
      blocks=1;
      pollPoint=2;
      await action('recalculate');
      const limit=Date.now()+8000;
      while(blocks>0&&Date.now()<limit)await settle();
      assert.equal(blocks,0,at);
      await page.waitForFunction(()=>globalThis.app.polls()===2,null,{timeout:5000});
      assert.equal((await output()).rows.filter(row=>row.result).length,after,at);
      for(const key of disabled)assert.equal(await page.evaluate(key=>globalThis.app.action(key).length,key),0,at+'.'+key);
      assert.equal(await page.evaluate(command=>globalThis.app.host(command),JSON.stringify({machine})),true,at);
      assert.equal(await page.evaluate(()=>globalThis.app.text('message')),refusal,at);
      assert.equal(await page.evaluate(()=>globalThis.app.text('label.ui.cancelRecalculation')),label,at);
      await action('cancel-recalculation');
      await page.waitForFunction(n=>globalThis.app.cancelled()===n,before+1,{timeout:3000});
      assert.equal(await page.evaluate(()=>globalThis.app.text('status')),status,at);
      pollPoint=80;
      counts.interruptions++;
     }else if(s.host){
      const refused=await page.evaluate(command=>globalThis.app.host(command),JSON.stringify(s.host));
      assert.equal(refused,s.refusal===true,at);
      await settle();
     }else if(s.enabled){
      const coords=await page.evaluate(key=>Array.from(globalThis.app.action(key)),s.enabled);
      assert.equal(coords.length,2,at+'.'+s.enabled);
      assert(coords[0]>=0&&coords[0]<viewport.width&&coords[1]>=0&&coords[1]<viewport.height,at+'.'+s.enabled);
     }else if(s.disabled){
      assert.equal(await page.evaluate(key=>globalThis.app.action(key).length,s.disabled),0,at+'.'+s.disabled);
     }else if(s.edgeSelection){
      deep(await page.evaluate(()=>JSON.parse(globalThis.app.edge_selection())),s.edgeSelection,at+'.edges')
      counts.fields++
     }else if(s.faceSelection){
      deep(await page.evaluate(()=>JSON.parse(globalThis.app.face_selection())),s.faceSelection,at+'.cad')
      counts.fields++
     }else if(s.program){
      deep(await page.evaluate(()=>JSON.parse(globalThis.app.program_rows())),s.program,at+'.program')
      counts.fields++
     }else if(s.invalidated){
      assert.equal(await page.evaluate(()=>globalThis.app.action('save').length),0,at);
      assert.equal(await page.evaluate(()=>globalThis.app.output().length),0,at);
     }else if(s.result){
      assert.equal(await page.evaluate(()=>globalThis.app.error()),'',at);
      const value=JSON.parse(JSON.stringify(await output()));
      for(const [key,want] of Object.entries(s.result))deep(value[key],want,at+'.'+key);
      counts.outputs++;
     }else{
      deep(JSON.parse(JSON.stringify(await output())),s.expected,at,s.within);
      counts.outputs++;
     }
    }
    if(['step-faces','pass-angle','step-edges'].includes(name)&&id===rows[0].id){
     // Negative control after the genuine worker refusal. A plausible but
     // unsupported success must never enable a preview.
     unexpectedFaceReply=true;
     await action('calculate');
     await page.waitForFunction(()=>globalThis.app.error()==='INVALID_PATH',null,{timeout:5000});
     assert.equal(unexpectedFaceReply,false);
     assert.equal(await page.evaluate(()=>globalThis.app.action('save').length),0,id);
     assert.equal(await page.evaluate(()=>globalThis.app.output().length),0,id);
     const negative=name==='step-edges'?'chamfer-step-unexpected-success':
       name==='step-faces'?'parallel-cad-unexpected-success':'parallel-adaptive-unexpected-success';
     console.log(JSON.stringify({negative,error:'INVALID_PATH',outputs:0}));
    }
    if((name==='step-zero'&&['step-zero-ok-pt','step-zero-ok-en'].includes(id))||
       (name==='step-mesh'&&['step-mesh-ok-stl-pt','step-mesh-ok-turn-en'].includes(id))||
       (name==='step-turn'&&['step-turn-ok-pt','step-turn-ok-en'].includes(id))||
       (name==='step-mark'&&['step-mark-ok-pt','step-mark-ok-en'].includes(id))){
     const field=locale==='pt'?'position':'parameters';
     changedOrigin=field;
     await action('calculate');
     await page.waitForFunction(()=>globalThis.app.error()==='INVALID_PATH',null,{timeout:5000});
     assert.equal(changedOrigin,'');
     assert.equal(await page.evaluate(()=>globalThis.app.action('save').length),0,id);
     assert.equal(await page.evaluate(()=>globalThis.app.output().length),0,id);
     console.log(JSON.stringify({negative:name+'-'+field,error:'INVALID_PATH',outputs:0}));
    }
    if(name==='flat-cycles')assert.equal(await page.evaluate(()=>globalThis.app.polls()),0,id);
   }catch(e){
    console.error(at,await page.evaluate(()=>globalThis.app.error()),pageErrors);
    throw e;
   }finally{await stop()}
  }
  assert.equal(languages.size,10);
  if(name==='rotary')assert.equal(counts.interruptions,2);
  if(name==='rotary-sequence')assert.equal(counts.interruptions,4);
  const sha256=createHash('sha256').update(JSON.stringify(rows)).digest('hex');
  console.log(JSON.stringify({name,...counts,languages:Array.from(languages),sha256}));
 }
 assert.deepEqual(pageErrors,[]);
}finally{await browser.close()}
