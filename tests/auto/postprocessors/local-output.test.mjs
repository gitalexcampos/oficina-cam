import {test} from 'node:test';
import assert from 'node:assert/strict';
import {stageLocalOutput} from '../../../src/application/local-output.js';
import {prepareLocalProgram} from '../../../src/desktop/mcp-app.js';
import {saveDownload,saveGcodeFiles} from '../../../src/desktop/desktop.js';
import {gcode,resolveOrigin} from '../../../src/cam/engine.js';
import {defaultMachineProfile} from '../../../src/machines/machine-profile.js';
import {createProgram,programGcode,programGcodeLines} from '../../../src/postprocessors/program.js';
import {withNcBatch} from '../../../src/postprocessors/nc-kernel.js';
import {markSetupResult,setupOutputJobs} from '../../../src/projects/configuration-work.js';
import {setupProgramLines} from '../../../src/postprocessors/setup-program.js';

function row(id,toolNumber=1){
 const modelSize=[32,24,8],p={operation:'parallel',tool:'flat',diameter:6,flute:20,feed:1450,plunge:456,
  rpm:14900,safe:5,depth:3,top:0,originRef:'stock',originAxis:'x+',originZ:'stock-top',direction:'x',resolution:.1};
 return {name:'Pass '+id,id,toolNumber,result:{p,modelSize,origin:resolveOrigin(modelSize,p),paths:[[[id,4,-1],[id+1,5,-1]]]}};
}
function project(entries=[row(1),row(2)]){
 return {id:'P',name:'test',setupId:'A',identity:{},revision:2,model:{triangles:[]},entries,fixtures:[],
  machine:defaultMachineProfile(),postProcessor:'mach3',options:{language:'en'},units:{display:'mm',output:'project'}};
}
const desktop=invoke=>({__TAURI__:{core:{invoke}}});

test('tree order and post settings agree for local reference, bounded preview and exact download',async()=>{
 const s=project(),read=()=>s;
 s.options.manualPause=true;s.workOffset='G58';s.units.output='in';
 const ref=prepareLocalProgram(s,{operationIds:[2,1]});
 const preview=await stageLocalOutput(read,{preview:true}),file=await stageLocalOutput(read);
 assert.equal(await file.blob.text(),ref.text);
 assert.equal(preview.text,ref.text);
 assert.match(ref.text,/G58/);assert.match(ref.text,/G20/);
 assert.deepEqual(file.report.request.sequence,[{setupId:'A',operationIds:[1,2]}]);
 assert.equal(file.report.items[0].bytes,file.blob.size);
 assert.equal(file.report.assistedRelease,false);
 assert.throws(()=>prepareLocalProgram(s,{projectId:'other'}),{code:'OUTPUT_CHANGED'});
 assert.throws(()=>prepareLocalProgram(s,{operationIds:[1,1]}),{code:'OPERATION_NOT_FOUND'});
 const single=project([]);single.result=row(1).result;
 const standalone=await stageLocalOutput(()=>single);
 assert.equal(await standalone.blob.text(),gcode(single.result,{language:'en'}));
});

test('strict review reports missing evidence without publishing NC, stale algorithms fail',async()=>{
 const s=project();
 await assert.rejects(stageLocalOutput(()=>s,{mode:'assisted'}),error=>{
  const {checks,assistedRelease}=error.outputReport;
  assert.equal(assistedRelease,false);
  assert.equal(error.code,'OUTPUT_INCOMPLETE');
  for(const control of ['holder','travel','algorithm','stockClearance','dialect'])
   assert.equal(checks.find(c=>c.control===control).status,'incomplete');
  assert.ok(checks.some(c=>c.control==='fixtures'&&c.status==='not_applicable'&&c.reason));
  assert.ok(!error.outputReport.items);
  return true;
 });
 s.entries[1].result.p.operation='face';s.entries[1].result.algorithmRevision=999;
 await assert.rejects(stageLocalOutput(()=>s),{code:'STALE_ALGORITHM'});
});

test('no bytes or preview escape a last-file failure',async()=>{
 const s=project([row(1),row(2,300)]);
 s.options.separateTools=true;
 for(const preview of [true,false]){
  let published=false;
  await assert.rejects(stageLocalOutput(()=>s,{preview}).then(()=>{published=true;}),error=>{
   assert.match(error.message,/255/);assert.ok(!error.outputReport.items);return true;
  });
  assert.equal(published,false);
 }
 s.entries[1].toolNumber=2;
 const files=(await stageLocalOutput(()=>s)).files;
 assert.equal(files.length,2);
 for(const [i,file] of files.entries())assert.equal(await file.blob.text(),programGcode(createProgram([s.entries[i]]),s.options));
});

test('a combined file preserves setup order, repeated local IDs and inactive ownership through handoff',async()=>{
 const s=project([row(1)]),a=project([row(1)]),ids=['B','A'];
 const items=[{id:'A',name:'First',state:a,session:{entries:a.entries}},{id:'B',name:'Second',workOffset:'G57'}];
 const live=()=>({document:s,entries:s.entries}),book={activeId:'B',items};
 Object.assign(s,{setupId:'B',identity:book,book,setups:items,workOffset:'G57',live});
 const output=await stageLocalOutput(()=>s,{setupIds:ids});
 const expected=setupOutputJobs(book,live(),ids,s.postProcessor,s.machine);
 assert.equal(await output.blob.text(),[...setupProgramLines(expected,{postProcessor:s.postProcessor,...s.options})].join('\n'));
 assert.deepEqual(output.report.request.sequence,[{setupId:'A',operationIds:[1]},{setupId:'B',operationIds:[1]}]);
 items[0].workOffset='G56';
 assert.throws(output.check,{code:'OUTPUT_CHANGED'});
 s.entries[0].result=null;
 await assert.rejects(stageLocalOutput(()=>s,{setupIds:ids}),{code:'stockRecalculate'});
});

test('a late validation failure in a long stream is observed by the bounded preview',async()=>{
 const s=project([row(1)]);
 s.rotary={};s.entries[0].result.p.rotaryAngle=0;
 let passes=0;
 const rotaryTarget={operations:s.entries,rotaryNC:{postProcessor:'mach3',*lines(){
  passes++;
  yield 'X'.repeat(200000);
  throw Error('last retract');
 }}};
 await assert.rejects(stageLocalOutput(()=>s,{preview:true,rotaryTarget,confirmRotary:()=>true}),/last retract/);
 assert.equal(passes,1);
});

test('the snapshot detects ownership, geometry, post, setup, tool, selection and dependency edits',async()=>{
 for(const edit of [
  s=>s.id='other',s=>s.identity={},s=>s.model.triangles=[],s=>s.setupId='other',s=>s.entries.reverse(),
  s=>s.machine.holderLength=10,s=>s.workOffset='G56',s=>s.options.coolant='flood',s=>s.units.output='in',
  s=>s.entries[1].toolNumber++,s=>s.entries[1].selected=false,s=>s.entries[0].result.p.feed++,
  s=>s.entries[1].result.paths=s.entries[1].result.paths.slice(),s=>s.entries[0].result.localStockStamp='new'
 ]){
  const s=project(),output=await stageLocalOutput(()=>s);
  output.check();edit(s);
  assert.throws(output.check,{code:'OUTPUT_CHANGED'});
 }
 const s=project();
 await assert.rejects(stageLocalOutput(()=>s,{assertFixtures:async()=>{s.revision++;}}),{code:'OUTPUT_CHANGED'});
});

test('travel span includes the move between individually feasible operations',async()=>{
 const s=project([row(1),row(20)]);
 s.machine.retractReference={minZ:-20,maxZ:10,parkZ:8,parkXY:{minX:0,maxX:10,minY:0,maxY:10,x:0,y:0}};
 for(const entry of s.entries)await stageLocalOutput(()=>({...s,entries:[entry]}));
 await assert.rejects(stageLocalOutput(()=>s),{code:'TRAVEL_EXCEEDED',axis:'X'});
});

test('initial manual REST assumes only a current prefix, never a stale or later missing cut',async()=>{
 const s=project([row(1),row(2),row(3),row(4)]);
 for(const i of [1,3]){
  const r=s.entries[i].result;
  Object.assign(r.p,{operation:'adaptive3d',restMachining:true});
  r.restMachining={sourceOperationIds:s.entries.slice(0,i).map(e=>e.id)};
  r.restStock={nx:1,ny:1,h:1,heights:[0]};
  markSetupResult(r,null,s.entries,s.entries[i].id);
 }
 s.entries[0].selected=false;
 const output=await stageLocalOutput(()=>s);
 assert.equal(output.report.checks.find(c=>c.control==='stock').status,'incomplete');
 s.entries[2].selected=false;
 await assert.rejects(stageLocalOutput(()=>s),/omite|stockMissing/);
 s.entries[2].selected=true;
 const rest=s.entries[1].result;
 rest.restStock.heights=[];
 await assert.rejects(stageLocalOutput(()=>s),{code:'stockMissing'});
 rest.restStock.heights=[0];rest.localStockStamp='stale';
 await assert.rejects(stageLocalOutput(()=>s),{code:'stockMissing'});
});

test('native picker, blob conversion and final batch handoff each recheck before publication',async()=>{
 for(const phase of ['pick_save','decode','begin_gcode_batch','last_chunk']){
  const s=project([row(1),row(2,2)]),batch=phase!=='pick_save'&&phase!=='decode',calls=[];
  s.options.separateTools=batch;
  const {blob,files,check}=await stageLocalOutput(()=>s);
  const environment=desktop((cmd,args)=>{
   calls.push([cmd,args.commit]);
   if(phase===cmd||phase==='last_chunk'&&cmd==='write_gcode_chunk'&&args.index===1)s.revision++;
   if(cmd==='pick_save')return {path:'out.nc'};
   if(cmd==='begin_gcode_batch')return 'ticket';
   if(cmd==='end_gcode_batch')return 'folder';
  });
  if(phase==='decode')blob.arrayBuffer=async()=>{s.options.language='pt';return new ArrayBuffer(1);};
  await assert.rejects(batch?saveGcodeFiles(files,{environment,check}):saveDownload(blob,'out.nc',{kind:'gcode',environment,check}),{code:'OUTPUT_CHANGED'});
  assert.ok(!calls.some(([cmd,commit])=>cmd==='write_file'||commit===true));
  if(batch)assert.deepEqual(calls.at(-1),['end_gcode_batch',false]);
 }
});

test('only completed Mach3 writers share an instance inside a synchronous private stage',async()=>{
 const Native=WebAssembly.Instance,uses=[];
 const flags=['OFICINA_NC_JS','OFICINA_CAM_CORE_JS','OFICINA_ROUGHING_JS'].map(key=>[key,process.env[key]]);
 let instances=0,writes=0,interrupt=0;
 WebAssembly.Instance=new Proxy(Native,{construct(target,args){
  const instance=Reflect.construct(target,args),k=instance.exports;
  if(!k.nc_init)return instance;
  const id=++instances;
  return {exports:{...k,nc_init(...args){uses.push(id);return k.nc_init(...args);},nc_write(n){
   if(++writes===interrupt)throw Error('interrupted during motion');
   return k.nc_write(n);
  }}};
 }});
 try{
  const s=project([row(1),row(2,2),row(3,1)]),options={postProcessor:'mach3',language:'en'};
  s.entries[0].result.paths=[Array.from({length:2300},(_,i)=>[i/100,4,-1])];
  const program=createProgram(s.entries),first=createProgram([s.entries[0]]);
  const shifted=row(4);shifted.result.origin.position=[4,1,2];shifted.result.p.safe=8;
  const other=createProgram([shifted]);
  process.env.OFICINA_NC_JS='1';
  const expected=programGcode(program,options),a=programGcode(first,options),b=programGcode(other,options);
  assert.equal((await stageLocalOutput(()=>s,{preview:true})).text,expected);
  s.options.separateTools=true;
  const parts=(await stageLocalOutput(()=>s,{preview:true})).files.map(f=>f.text);
  assert.equal(uses.length,0);
  for(const [key] of flags)delete process.env[key];
  const split=await stageLocalOutput(()=>s);
  assert.deepEqual(await Promise.all(split.files.map(f=>f.blob.text())),parts);
  assert.equal(uses.length,3);assert.equal(new Set(uses).size,1);
  s.options.separateTools=false;
  assert.equal(await (await stageLocalOutput(()=>s)).blob.text(),expected);
  assert.equal(uses.length,6);assert.equal(new Set(uses).size,2);
  const render=(program,token)=>[...programGcodeLines(program,options,token)].join('\n');
  withNcBatch(token=>{
   const stream=programGcodeLines(first,options,token),prefix=[],before=writes;
   while(writes===before){const step=stream.next();assert.ok(!step.done);prefix.push(step.value);}
   assert.equal(render(other,token),b);
   assert.notEqual(uses.at(-1),uses.at(-2),'a suspended writer stays private');
   assert.equal([...prefix,...stream].join('\n'),a);
   assert.equal(render(other,token),b);
   assert.equal(uses.at(-1),uses.at(-3),'a completed writer can restart with another origin');
   interrupt=writes+2;
   assert.throws(()=>render(first,token),/interrupted during motion/);
   assert.equal(render(first,token),a);
   assert.notEqual(uses.at(-1),uses.at(-2),'discard a partially written instance');
   assert.equal(programGcode(program,{...options,ncBatch:token}),expected);
   assert.equal(new Set(uses.slice(-3)).size,3,'public option fields cannot enable sharing');
  });
  await withNcBatch(async token=>{
   render(first,token);await Promise.resolve();render(first,token);
   assert.notEqual(uses.at(-1),uses.at(-2),'never retain idle memory over an await');
  });
 }finally{
  WebAssembly.Instance=Native;
  for(const [key,value] of flags)if(value===undefined)delete process.env[key];else process.env[key]=value;
 }
});
