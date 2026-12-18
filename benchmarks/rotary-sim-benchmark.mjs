// node benchmarks/rotary-sim-benchmark.mjs ../rotary-xyz-base [pairs]
// Same stored XYZ motions in both processes. Generation and hashing are outside
// the timed section. Peak RSS covers the fresh Node process, not the browser.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync,existsSync} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {deserialize,serialize} from 'node:v8';

async function moduleAt(root,name){
 const catalog=resolve(root,'scripts/build/sources.mjs');
 const file=existsSync(catalog)?(await import(pathToFileURL(catalog))).sourcePath(name+'.js'):resolve(root,'dist',name+'.js');
 return import(pathToFileURL(file));
}

async function prepare(root){
 const {generate,demo}=await moduleAt(root,'engine');
 const {createProgram}=await moduleAt(root,'program');
 const model=demo();
 const shared={diameter:4,step:.45,resolution:.3,feed:1200,plunge:240,rpm:12000,safe:8,
  depth:1,flute:32,allowance:0,marginX:2,marginY:2,top:1,direction:'x',areaMode:'stock',
  meshMode:'adaptive',meshTolerance:.025};
 const passes=[
  {...shared,operation:'face',tool:'flat',diameter:8,step:4,faceZ:0,faceExtension:1,facePattern:'zigzag'},
  {...shared,operation:'parallel',tool:'ball'}
 ];
 const program=createProgram(passes.map((p,i)=>({id:i+1,toolNumber:i+1,result:generate(model,p)})));
 assert(program.paths.length>1&&program.operations.every(e=>e.result.paths.length>0&&e.result.p.rotaryAngle===undefined));
 return program;
}

async function sample(){
 const {Simulation}=await moduleAt(process.cwd(),'simulation');
 const {defaultMachineProfile}=await moduleAt(process.cwd(),'machine-profile');
 const program=deserialize(readFileSync(0));
 const options={machine:defaultMachineProfile(),quality:'detail'};
 const start=performance.now();
 const sim=new Simulation(program,options);
 while(!sim.advance(sim.plan.duration,1000,Infinity)){}
 const ms=performance.now()-start;
 const peakMiB=process.resourceUsage().maxRSS/1024;
 const {heights,removed,nx,ny}=sim.stock;
 assert.equal(sim.kind,'done');
 assert.equal(sim.operationIndex,program.operations.length-1);
 assert(removed>0&&sim.index===sim.plan.segmentCount);
 const sha256=createHash('sha256').update(heights).digest('hex');
 const state={nx,ny,segments:sim.index,simulatedSeconds:sim.time,removedMM3:removed,sha256};
 console.log(JSON.stringify({ms,peakMiB,state}));
}

function summarize(rows,field){
 const vals=rows.map(r=>r[field]).sort((a,b)=>a-b);
 const mid=vals.length>>1,median=vals.length%2?vals[mid]:(vals[mid-1]+vals[mid])/2;
 return {median,range:[vals[0],vals.at(-1)]};
}

async function compare(base,runs){
 if(!base)throw Error('Provide the path to the baseline checkout.');
 assert(Number.isInteger(runs)&&runs>0);
 const roots=[resolve(base),process.cwd()];
 const program=await prepare(roots[0]),input=serialize(program);
 const rows=[[],[]];
 let reference;
 for(let i=0;i<runs;i++){
  for(const side of [i%2,1-i%2]){
   const stdout=execFileSync(process.execPath,[fileURLToPath(import.meta.url),'--sample'],
    {cwd:roots[side],input,encoding:'utf8'});
   const row=JSON.parse(stdout.trim().split(/\r?\n/).at(-1));
   reference??=row.state;
   assert.deepEqual(row.state,reference,'3-axis stock, volume or motion timing changed');
   rows[side].push(row);
  }
 }
 const results=rows.map((series,i)=>({root:roots[i],ms:summarize(series,'ms'),peakMiB:summarize(series,'peakMiB')}));
 console.log(JSON.stringify({runs,paths:program.paths.length,points:program.paths.reduce((sum,p)=>sum+p.length,0),
  ...reference,results},null,2));
}

if(process.argv[2]==='--sample')await sample();
else await compare(process.argv[2],Number(process.argv[3]??9));
