// ARQ-FAB521FA2229. Resolve cutter profiles and translations in the frozen
// reference. Compare only the selector update and the XY window with Rust.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createRequire} from 'node:module';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {assemblySimulationRegion, syncAssemblySimulation} from '../../src/assembly/assembly-simulation.js';
import {assemblyText} from '../../src/assembly/assembly-i18n.js';
import {setLanguage} from '../../src/i18n/i18n.js';
import {cutterProfile} from '../../src/tools/cutter.js';

const sha='fe9df17bdc9875d3366f924650b79fb10d4da0c5';
execFileSync('git',['diff','--exit-code',sha,'--','src','tests/auto/assembly/assembly-simulation.test.mjs']);
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const cases=[];
function add(group,args,expected){
  assert.ok(args.every(x=>!/[\r\n\t]/.test(String(x))));
  cases.push({group,line:args.join('\t'),expected});
}
const size = [400,200,20];
const parts = [
  {id:'first',name:'Peça 1',min:[0,0,-20],max:[20,20,0]},
  {id:'second',name:'Peça 2',min:[251,81,-20],max:[271,101,-1]}
];
const flat = {tool:'flat',diameter:4};
const ball = {tool:'ball',diameter:2};
const model = {size,assemblyParts:parts};
function geometry(id,tools,dimensions=size,single=false){
  const result=single ? {p:tools[0],modelSize:dimensions} :
    {modelSize:dimensions,operations:tools.map(p=>({result:{p}}))};
  let expected;
  try{
    const r=assemblySimulationRegion(model,result,id);
    expected=r?[r.id,r.x0,r.x1,r.y0,r.y1].join('\t'):'whole';
  }catch(error){
    assert.equal(error.message,assemblyText('assembly.invalidLayout'));
    expected='assembly.invalidLayout';
  }
  const radii=tools.map(t=>cutterProfile(t).radius);
  add('geometry',['region',id,size,dimensions,radii,...parts.flatMap(p=>[p.id,p.min,p.max])],expected);
}
for(const id of ['second','first','','missing'])geometry(id,[flat,ball]);
geometry('second',[flat,ball],[401,200,20]);
geometry('second',[flat,ball],[400,200,21]);
geometry('second',[]);
geometry('second',[{tool:'flat',diameter:0.2}],size,true);
geometry('second',[{tool:'flat',diameter:12,assemblyIds:['first']},ball]);
geometry('first',[{tool:'vbit',diameter:10,tipDiameter:0.2,vAngle:60,flute:2}],size,true);
geometry('second',[{tool:'tapered-ball',diameter:3,taperAngle:2.5,flute:16}],size,true);

function presentation(group,present,pieces,simulation,observed){
  const nodes=new Map();
  const get=id=>{
    if(id==='sim-region-field'&&!present)return null;
    if(!nodes.has(id))nodes.set(id,{replaceChildren(...options){this.options=options;}});
    return nodes.get(id);
  };
  const doc={getElementById:get,createElement:()=>({})};
  syncAssemblySimulation(doc,{assemblyParts:pieces},simulation);
  const field=get('sim-region-field');
  const region=simulation?.stock.region;
  const kind=!simulation?'none':region?'detail':'whole';
  const args=['selector',+present,kind,region?.id??'',assemblyText('simRegion'),
    assemblyText('simEntire'),assemblyText('simRegionHint'),...pieces.flatMap(p=>[p.id,p.name])];
  if(!present){
    assert.equal(nodes.size,0);
    return add(group,args,'untouched');
  }
  const output=[get('sim-quality-field').hidden,field.hidden];
  if(observed)assert.equal(output[0],observed.snapshot.qualityHidden);
  if(field.hidden){
    assert.ok(!nodes.has('sim-region'));
    assert.ok(!nodes.has('sim-region-hint'));
  }else{
    const select=get('sim-region'),hint=get('sim-region-hint');
    const options=select.options.map(o=>[o.value,o.textContent]);
    output.push(get('sim-region-title').textContent,hint.hidden,hint.textContent,select.value,...options.flat());
    if(observed){
      assert.deepEqual(options,observed.fields[0].options);
      assert.equal(select.value,observed.fields[0].value);
      assert.equal(hint.hidden,observed.snapshot.hintHidden);
    }
  }
  add(group,args,output.join('\t'));
}
const whole={stock:{}},detail={stock:{region:{id:'second'}}};
for(const locale of ['en','pt','es','fr','de','it','ru','tr','pl','zh-TW']){
  setLanguage(locale,{persist:false});
  assert.notEqual(assemblyText('simRegionHint'),assemblyText('invalid'));
  for(const state of [null,whole,detail])presentation('language',true,parts,state);
  presentation('language',false,parts,detail);
  presentation('language',true,[],detail);
  presentation('language',true,[],whole);
}
setLanguage('pt',{persist:false});
const report=fs.readFileSync('artifacts/131/stock-region/reference/report.json');
assert.equal(hash(report),'164763911479b755041d6a937a919dc1e597b510c4dadd1755ab22f19623bd32');
const ref=JSON.parse(report);
assert.equal(ref.sha,sha);
for(const run of ref.runs){
  for(const state of run.states){
    const pieces=state.parts.map(([id,name])=>({id,name}));
    const sim=state.sim?{stock:{region:state.snapshot.bounds}}:null;
    presentation('measured',true,pieces,sim,state);
  }
}
for(const key of ['geometry','language','measured'])console.log(key,cases.filter(c=>c.group===key).length);
console.log('reference cases',hash(JSON.stringify(cases)));
if(process.argv.includes('--parts')){
 const {compareParts}=await import('./region-parts.mjs');
 compareParts({sha,hash,add,presentation});
 for(const group of ['windows','choices','switches'])console.log(group,cases.filter(c=>c.group===group).length);
 console.log('combined cases',hash(JSON.stringify(cases)));
}
if(process.argv.includes('--grid')){
 const {compareGrid}=await import('./region-grid.mjs');
 compareGrid({sha,hash,add});
 for(const group of ['rejections','grid','keyboard'])console.log(group,cases.filter(c=>c.group===group).length);
 console.log('with grid',hash(JSON.stringify(cases)));
}
if(process.argv.includes('--whole')){
 const {compareWhole}=await import('./whole-grid.mjs');
 compareWhole({sha,hash,add});
 for(const group of ['whole','region-switch','whole-scope'])console.log(group,cases.filter(c=>c.group===group).length);
 console.log('with whole',hash(JSON.stringify(cases)));
}
const result=execFileSync('cargo',['run','--quiet','--locked','--offline','--manifest-path','native/Cargo.toml','--example','compare'],{
 input:cases.map(c=>c.line+'\n').join(''),encoding:'utf8',windowsHide:true,maxBuffer:8*1024*1024
}).replaceAll('\r','').split('\n');
assert.equal(result.pop(),'');
assert.equal(result.length,cases.length);
for(const [i,c] of cases.entries())assert.equal(result[i],c.expected,c.line);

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
