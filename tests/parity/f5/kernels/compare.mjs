// @ts-check
// Record the calls of the application's WebAssembly and repeat them through
// cam-core/src/kernels.rs, on Windows and in WebAssembly. See record.mjs.
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {createHash} from 'node:crypto';
import {existsSync,mkdirSync,readFileSync} from 'node:fs';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';

// The JavaScript that makes the calls, and the module that answers them.
execFileSync('git',['diff','--exit-code','fe9df17bdc9875d3366f924650b79fb10d4da0c5','--','src','tests/auto','tests/helpers','tests/fixtures']);
const [folder,native,web]=process.argv.slice(2);
assert.ok(folder&&native&&web,'usage: compare.mjs <trace folder> <replay.exe> <replay_web.wasm>');
mkdirSync(folder,{recursive:true});
const scripts=['kernel/rest-kernel-parity','kernel/pocket-kernel-parity','kernel/conventional-kernel-parity',
 'kernel/planar-kernel-parity','kernel/reach-kernel-parity','kernel/vcarve-kernel-parity',
 'kernel/z-contour-kernel-parity','kernel/assembly-kernel','kernel/link-kernel-parity',
 '3d/roughing-hybrid-parity','3d/roughing-passage-parity','3d/roughing-ranking-parity','3d/roughing-stock-parity',
 '3d/roughing-stock-cache','3d/parallel-grid-parity','3d/parallel-surface-parity','3d/parallel-grid-batch',
 'geometry/roughing-geometry-parity','adaptive/adaptive-calculation-parity','adaptive/adaptive-hybrid','core/planar-batch'];
const jobs=[['generated','tests/parity/f5/kernels/generate.mjs'],
 ...scripts.map(s=>[s.split('/')[1],'tests/auto/'+s+'.test.mjs'])];

function run(command,args,env={}){
 return new Promise((done,fail)=>{
  const child=spawn(command,args,{env:{...process.env,...env}});
  let text='';
  child.stdout.on('data',d=>{text+=d;});
  child.stderr.on('data',d=>{text+=d;});
  child.on('error',fail);
  child.on('close',code=>code===0?done(text):fail(Error(args.join(' ')+'\n'+text.slice(-2000))));
 });
}
const traces=[];
async function worker(){
 for(let job=jobs.shift();job;job=jobs.shift()){
  const [name,script]=job;
  const file=join(folder,name+'.bin');
  const text=await run(process.execPath,['--import','./tests/parity/f5/kernels/record.mjs',script],
   {OFICINA_TRACE:file,OFICINA_TRACE_BYTES:name==='generated'?'400000000':'40000000'});
  const line=/^TRACE (.*)$/m.exec(text);
  assert.ok(line,name);
  traces.push({name,file,...JSON.parse(line[1])});
 }
}
if(!process.env.OFICINA_TRACE_KEEP)await Promise.all([worker(),worker(),worker(),worker()]);
else for(const [name] of jobs){
 const file=join(folder,name+'.bin');
 if(existsSync(file))traces.push({name,file,counts:{},returned:{},untraced:{}});
}
traces.sort((a,b)=>a.name.localeCompare(b.name));

const windows=(await run(native,traces.map(t=>t.file))).trim().split(/\r?\n/).map(s=>JSON.parse(s));
const module=new WebAssembly.Module(readFileSync(web));
assert.deepEqual(WebAssembly.Module.imports(module),[]);
// A new module per trace, so that its memory does not add up.
function inside(trace){
 const k=/** @type {any} */(new WebAssembly.Instance(module).exports);
 const at=k.replay_buffer(trace.length);
 new Uint8Array(k.memory.buffer,at,trace.length).set(trace);
 const size=k.replay_run();
 const text=new TextDecoder().decode(new Uint8Array(k.memory.buffer,k.replay_text(),Math.abs(size)));
 assert.ok(size>0,text);
 return JSON.parse(text);
}
const lengths={windows:windows.shift(),wasm:inside(new Uint8Array(0))};
assert.equal(lengths.windows.lengths,lengths.wasm.lengths);
const totals={rows:0,instances:0,switches:0};
const counts={};
const returned={};
const digest=createHash('sha256');
for(const [i,trace] of traces.entries()){
 const bytes=readFileSync(trace.file);
 digest.update(bytes);
 assert.deepEqual(inside(bytes),windows[i],trace.name);
 for(const key of Object.keys(totals))totals[key]+=windows[i][key];
 for(const [name,n] of Object.entries(windows[i].counts))counts[name]=(counts[name]??0)+n;
 for(const [name,seen] of Object.entries(trace.returned))for(const v of seen)(returned[name]??=new Set()).add(v);
}
// Nothing in scope may be called without a row. Link grid: LinkReplay. Rest: F6.
const outside=/^(link_(init|cut|plan|stats)|nc_|timing_|simulation_|fixture_)/;
for(const trace of traces)assert.deepEqual(Object.keys(trace.untraced).filter(name=>!outside.test(name)),[],trace.name);
// Every row that the recorder can write must have been written.
const source=readFileSync(new URL('record.mjs',import.meta.url),'utf8');
const plain=/const plain=\[([^\]]*)\]/.exec(source);
assert.ok(plain);
const all=[...source.matchAll(/row\(s,\s*'(\w+)'/g),...plain[1].matchAll(/'(\w+)'/g),
 ...source.matchAll(/table\('(\w+)'/g)].map(m=>m[1]).concat('conventional_seed','transfer_seed','conventional_cleared','pocket_cells');
assert.deepEqual([...new Set(all)].filter(name=>!counts[name]),[]);
const constant=Object.keys(returned).filter(name=>returned[name].size<2);
console.log(JSON.stringify({...totals,traces:traces.length,functions:Object.keys(counts).length,
 lengths,sha256:digest.digest('hex'),constant,counts}));
