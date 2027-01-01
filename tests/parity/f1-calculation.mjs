// @ts-check
// src/application/calculation-jobs.js is the oracle. No live transport,
// worker or calculation runs in this decision-level comparison.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {mkdtempSync,readFileSync,writeFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {join, resolve} from 'node:path';
import {calculationStatus,createCalculationJobs} from '../../src/application/calculation-jobs.js';

const sha='fe9df17bdc9875d3366f924650b79fb10d4da0c5';
const command=(file,args,env=process.env)=>execFileSync(file,args,{encoding:'utf8',maxBuffer:8e6,windowsHide:true,env});
command('git',['diff','--quiet',sha,'--','src','tests/auto/core']);
const {chromium}=createRequire(import.meta.url)('playwright-core');
const inspect=(jobs,id,context)=>{
 try {
  const info=jobs.get(id,context);
  const p=info.progress;
  let text=[info.state,p.state,p.phase,info.attempt,p.heartbeat,p.completed,info.revision,!!info.warning,
   info.code??'-',p.operations.length].join('/');
  for (const row of p.operations) {
   text+=';'+[row.id,row.state,row.fraction??'-'].join('/');
   const e=row.evidence;
   if (e) text+='/'+[e.workerGeneration,e.executor,e.called,e.completed,e.pathBytes,e.elapsedMs,e.accepted,e.version??0].join('/');
  }
  return text;
 } catch (e) {
  if (!e.code) throw e;
  return e.code;
 }
};
function code(fn) {
 try {
  fn();
  return 'ok';
 } catch(e) {
  if (!e.code) throw e;
  return e.code;
 }
}
function bar(values) {
 const nodes={
  status:{dataset:{}},'calculation-status':{dataset:{}},
  'calculation-progress':{hidden:true,value:0,removeAttribute(){this.value=0;}},
 };
 const read=id=>nodes[id];
 return values.map(text=>{
  let progress={fraction:Number(text)};
  if (text==='clear') progress=null;
  if (text==='half') progress={current:1,total:2};
  if (text==='none') progress={};
  calculationStatus(read,'stage','busy',progress);
  const status=nodes['calculation-progress'];
  return !status.hidden+':'+status.value;
 }).join('|');
}

async function reference(line) {
 const [mode,...args]=line.split(' ');
 if (mode==='bar') return bar(args);
 const signal=new AbortController();
 if (mode==='aborted') signal.abort();
 let clock=100;
 let serial=0;
 let control,ack,settle,fail;
 const c={
  session:{},owner:mode==='default-owner'?undefined:{},signal:signal.signal,
  sessionExpiresAt:mode==='expired'?106:undefined,generation:mode==='bad-generation'?0:3,
  allowChanges:mode!=='blocked',onAcknowledgement(fn){ack=fn;},
 };
 const jobs=createCalculationJobs({
  limit:2,maxBytes:mode==='budget'?Number(args[0]):1024,maxMs:30000,now:()=>clock,uuid:()=>String(++serial),
 });
 const plunge=['plunge','filter'].includes(mode);
 const entries=[{id:17},{id:19,parameters:plunge?{operation:'drill',tool:'flat'}:{}}];
 const target={id:'tab',setupId:'setup',revision:9,entries};
 const only=mode==='filter'?17:mode==='empty'?66:null;
 const start=()=>jobs.start(target,only,c,lease=>{
  control=lease;
  return {cancel(){},completion:new Promise((resolve,reject)=>{
   settle=resolve;
   fail=reject;
  })};
 }).jobId;
 if (mode==='input') {
  let release;
  release=jobs.reserveInput(()=>release());
  const busy=code(start);
  const manual=jobs.beginWorker();
  const next=jobs.reserveInput(()=>{});
  release();
  const valid=code(start)==='APP_BUSY';
  next();
  return [busy,valid,manual.current()].join('|');
 }
 let id;
 try {
  id=start();
 } catch(error) {
  if (!error.code) throw error;
  return error.code;
 }
 if (mode==='preempt') jobs.beginWorker();
 if (mode==='ack-owner') c.owner={};
 ack(mode!=='deny');
 if (!control) return inspect(jobs,id,c);
 const log=[code(start)];
 if (mode==='retention') {
  jobs.cancel(id,c);
  const second=start();
  jobs.cancel(second,c);
  const third=start();
  log.push(inspect(jobs,id,c),inspect(jobs,second,c));
  clock+=1800000;
  log.push(inspect(jobs,second,c),inspect(jobs,third,c));
  return log.join('|');
 }
 const binding={projectId:'tab',setupId:'setup',expectedRevision:9,draftId:'proposal',draftRevision:0};
 log.push(code(()=>control.bind({...binding,expectedRevision:mode==='bind'?10:9})));
 if (mode==='twice') log.push(code(()=>control.bind(binding)));
 const result={paths:[[[0,0,0],[1,1,1]]]};
 const kernel={version:1,calls:5,completed:4,available:true};
 let w=jobs.beginWorker(control);
 for (const op of [17,19]) {
  if (op===19&&['filter','partial','empty'].includes(mode)) break;
  if (op===19) {
   const old=w;
   w=jobs.beginWorker(control);
   old.stop();
   log.push(code(()=>old.result(op,result,kernel)));
  }
  ++clock;
  if (mode!=='unreported') control.report(op,1.5);
  if (mode==='raw') control.report(op,.25);
  clock+=2;
  log.push(code(()=>w.result(op,result,kernel)));
  if (mode==='budget') {
   const model={triangles:{length:Number(args[1])}};
   const previousOperations=[{result:{paths:[{length:Number(args[2])}]}}];
   log.push(code(()=>control.checkInput(model,{previousOperations})));
  }
 }
 const saved={...c};
 const impact={...binding,draftRevision:1,operations:[17,19].map(id=>({id,calculated:true}))};
 if (mode==='owner') c.owner={};
 if (mode==='session') c.session={};
 if (mode==='generation') ++c.generation;
 if (mode==='permissions') c.allowChanges=false;
 if (mode==='timeout') clock=30100;
 if (mode==='revoke') signal.abort();
 if (mode==='cancel') jobs.cancel(id,c);
 if (mode==='draft') impact.draftId='other';
 if (mode==='draft-rev') ++impact.draftRevision;
 if (mode==='revision') ++impact.expectedRevision;
 if (mode==='project') impact.projectId='other';
 if (mode==='setup') impact.setupId='other';
 if (mode==='missing') impact.operations.pop();
 if (mode==='stop') w.stop();
 if (mode==='failure') fail({code:'REVISION_CONFLICT'});
 if (mode==='settled') settle();
 await Promise.resolve();
 log.push(inspect(jobs,id,c));
 let commits=0;
 log.push(code(()=>control.publish(impact,()=>{
  if (mode==='commit') throw Object.assign(Error(),{code:'REVISION_CONFLICT'});
  ++commits;
  return 10;
 })));
 if (mode==='warning') control.warn();
 log.push(inspect(jobs,id,saved));
 log.push(commits+'/'+w.current());
 return log.join('|');
}

const cases=[
 'normal','default-owner','bad-generation','blocked','aborted','plunge','filter','empty','preempt','ack-owner','deny',
 'retention','input','bind','twice','partial','unreported','raw','owner','session','generation','revoke','permissions',
 'timeout','expired','cancel','draft','draft-rev','revision','project','setup','missing','stop','warning','commit','failure','settled',
 'bar none 0.2 0.8 0.6 half NaN 1.1 clear none','bar none 0.3 clear half 0.1 1','bar -0.1 none 0.2 NaN 0.5 0.4 clear',
];
for (const bytes of [0,47,48,95,96,119,120,143,144,168,192,1024]) {
 for (const triangles of [0,1,2,1e9]) {
  for (const previous of [0,1,2,4,1e9]) cases.push(['budget',bytes,triangles,previous].join(' '));
 }
}
const expected=await Promise.all(cases.map(reference));
const dir=mkdtempSync(resolve('artifacts/131/f1-calculation-'));
const save=(name,value)=>{
 const path=join(dir,name);
 writeFileSync(path,value,{flag:'wx'});
 return path;
};
const digest=data=>createHash('sha256').update(data).digest('hex');
const input=save('cases.txt',cases.join('\n'));
save('reference.txt',expected.join('\n'));
function compile(web) {
 const flags=web?['--target','wasm32-unknown-unknown']:[];
 const args=['build','--locked','--offline','--lib','--manifest-path','native/Cargo.toml','--message-format=json',...flags];
 const cargo=command('cargo',args).trim().split(/\r?\n/u).map(line=>JSON.parse(line));
 const library=cargo.find(row=>row.reason==='compiler-artifact'&&row.target.name==='oficina_parity');
 const file=library.filenames.find(name=>name.endsWith('.rlib'));
 const output=join(dir,web?'compare.wasm':process.platform==='win32'?'compare.exe':'compare');
 if (web) flags.push('--crate-type','cdylib');
 const probe='tests/parity/f1-calculation-probe.rs';
 command('rustc',['--edition=2021',probe,'--extern','oficina_parity='+file,'-o',output,...flags],
  {...process.env,OFICINA_CALCULATION_CASES:input});
 return output;
}
function compare(data,name) {
 save(name+'.txt',data);
 const result=data.split('\n');
 assert.equal(result.length,cases.length);
 for (const [i,key] of cases.entries()) assert.equal(result[i],expected[i],name+' '+key);
 return digest(data);
}
console.log(dir);
const native=compare(command(compile(false),[]),'native');
const wasm=readFileSync(compile(true));
const browser=await chromium.launch({executablePath:process.env.CAM_BROWSER,headless:true});
try {
 const page=await browser.newPage({offline:true});
 const web=compare(await page.evaluate(async bytes=>{
  const module=await WebAssembly.compile(Uint8Array.from(atob(bytes),s=>s.charCodeAt(0)));
  if (WebAssembly.Module.imports(module).length) throw Error('unexpected host import');
  const {exports:api}=await WebAssembly.instantiate(module);
  const pointer=api.pointer();
  return new TextDecoder().decode(new Uint8Array(api.memory.buffer,pointer,api.size()));
 },wasm.toString('base64')),'web');
 const report={sha,edge:browser.version(),cases:cases.length,reference:digest(expected.join('\n')),native,web};
 save('report.json',JSON.stringify(report,null,2)+'\n');
 console.log(report);
} finally {
 await browser.close();
}
