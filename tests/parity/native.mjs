// @ts-check
// Compile the native port, compare to the actual functions, and replay measured layout breakpoints.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createRequire} from 'node:module';
import {execFileSync} from 'node:child_process';
import {tabletLayout} from '../../src/ui/tablet.js';
import {moveTabletShortcut,tabletShortcutIds} from '../../src/ui/tablet-shortcuts.js';
import {operationState} from '../../src/ui/operation-state.js';

const sha='fe9df17bdc9875d3366f924650b79fb10d4da0c5';
execFileSync('git',['diff','--exit-code',sha,'--','src/ui','src/app','src/plugins']);
const cases=[];
const add=(args,expected)=>cases.push({line:args.join('\t'),expected});
const booleans=[false,true];
const keys=['contours2d','parallel','face','trace','rotary-trace'];
function layout(coarse,width,height,pref){
 const state=tabletLayout(coarse,width,height,pref);
 const {active,narrow,short,editor}=state;
 add(['layout',+coarse,width,height,pref],[active,narrow,short,editor].join(' '));
 return state;
}
for(const width of [1,315,316,317,599,600,601,607,608,768,939,940,949,950,951,1024,1440,3450]){
 for(const height of [370,529,530,559,560,561,768,900,1024]){
  for(const coarse of booleans){
   for(const pref of ['auto','classic','tablet'])layout(coarse,width,height,pref);
  }
 }
}
if(process.argv.includes('--captures')){
 for(const mode of ['classic','landscape']){
  const dir='artifacts/131/boundary-'+mode;
  const sizes=['951x700','950x700','949x700','940x700','939x700','600x700','599x700',
   '1000x560','1000x559','800x530','800x529','1024x768','768x1024','768x370','1440x900'];
  const names=fs.readdirSync(dir).filter(n=>n.startsWith('size-')&&n.endsWith('.json')).sort();
  assert.deepEqual(names,sizes.map(s=>'size-'+s+'.json').sort());
  for(const name of names){
   const snap=JSON.parse(fs.readFileSync(dir+'/'+name,'utf8'));
   assert.equal(snap.sha,sha);
   assert.equal(name,'size-'+snap.size.join('x')+'.json');
   assert.equal(snap.input,mode==='landscape'?'touch-emulated+keyboard':'mouse+keyboard');
   const expected=layout(mode==='landscape',snap.size[0],snap.size[1],'auto');
   const classes=snap.layout.split(' ');
   assert.equal(classes.includes('tablet'),expected.active);
   if(expected.active){
    assert.equal(classes.includes('touch-short'),expected.short);
    assert.equal(classes.includes('touch-narrow'),expected.narrow);
   }
  }
 }
}
for(const known of [keys,[],['face','parallel']]){
 for(const saved of [null,[],['parallel','face','face','bad','trace'],['rotary-trace','face','contours2d']]){
  const ids=tabletShortcutIds(saved,new Set(known));
  add(['shortcuts',saved===null?'-':saved.join(','),known.join(',')],ids.join(','));
  for(const key of keys){
   for(const before of [null,...keys]){
    for(const pin of booleans){
     add(['move',ids.join(','),key,+pin,before??'-'],moveTabletShortcut(ids,key,pin,before).join(','));
    }
   }
  }
 }
}
const reasons=[undefined,'','stock','test'];
const states=new Set();
for(let mask=0;mask<128;mask++){
 const bits=Array.from({length:7},(_,i)=>(mask>>i)&1);
 const [running,collisionBlocked,needsAreaReview,reviewing,edited,paths,allow]=bits.map(Boolean);
 for(const staleReason of reasons){
  for(const calculationFailure of reasons){
   const entry={collisionBlocked,needsAreaReview,result:paths?{paths:[{}]}:null,staleReason,calculationFailure};
   let count=0;
   const approved=()=>{
    count++;
    return allow;
   };
   const state=operationState(entry,{running,reviewing,edited,approved});
   states.add(state);
   add(['state',...bits.slice(0,6),staleReason??'-',calculationFailure??'-',+allow],state+' '+count);
  }
 }
}
assert.equal(states.size,8);
const result=execFileSync('cargo',['run','--quiet','--locked','--offline','--manifest-path','native/Cargo.toml','--example','compare'],{
 input:cases.map(c=>c.line+'\n').join(''),encoding:'utf8',windowsHide:true,maxBuffer:8*1024*1024
}).replaceAll('\r','').split('\n');
assert.equal(result.pop(),'');
assert.equal(result.length,cases.length);
for(const [i,c] of cases.entries())assert.equal(result[i],c.expected,c.line);
for(const f of ['layout','shortcuts','move','state']){
 console.log(f,cases.filter(c=>c.line.startsWith(f+'\t')).length);
}
console.log('PASS native vs '+sha,cases.length,'distinct inputs',new Set(cases.map(c=>c.line)).size);
if(process.argv.includes('--web')){
 execFileSync('cargo',['build','--quiet','--locked','--offline','--manifest-path','native/Cargo.toml',
  '--target','wasm32-unknown-unknown','--example','web_compare'],{windowsHide:true});
 const wasm=fs.readFileSync('native/target/wasm32-unknown-unknown/debug/examples/web_compare.wasm');
 const {chromium}=createRequire(import.meta.url)('playwright-core');
 const browser=await chromium.launch({executablePath:process.env.CAM_BROWSER,headless:true});
 try{
  const page=await browser.newPage({offline:true});
  const actual=await page.evaluate(async({lines,bytes})=>{
   const module=await WebAssembly.compile(Uint8Array.from(atob(bytes),s=>s.charCodeAt(0)));
   if(WebAssembly.Module.imports(module).length)throw Error('unexpected host import');
   const {exports:api}=await WebAssembly.instantiate(module);
   const encoder=new TextEncoder();
   const decoder=new TextDecoder();
   return lines.map(line=>{
    api.reset_case();
    for(const byte of encoder.encode(line))api.append_byte(byte);
    const answer=new Uint8Array(api.compare_case());
    for(let i=0;i<answer.length;i++)answer[i]=api.read_byte(i);
    return decoder.decode(answer);
   });
  },{lines:cases.map(c=>c.line),bytes:wasm.toString('base64')});
  assert.equal(actual.length,cases.length);
  for(const [i,c] of cases.entries())assert.equal(actual[i],c.expected,c.line);
  console.log('PASS WebAssembly in Edge',browser.version(),actual.length);
 }finally{
  await browser.close();
 }
}
