// @ts-check
import {execFileSync} from 'node:child_process';
import {existsSync,mkdirSync,mkdtempSync,readFileSync,renameSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {resolve} from 'node:path';
import {referenceCase,referenceHash,referenceIds} from '../tests/helpers/cam-reference.mjs';
import {calculate,engine,snapshot} from './reference/calculate.mjs';
import {compare,failure,strictPolicy,verdict} from './reference/rules.mjs';
import {markdown} from './reference/report.mjs';

const [mode,path,proposal='.']=process.argv.slice(2);
const started=performance.now();
const limits='benchmarks/reference/limits.json',inputs='tests/fixtures/cam-reference.json';
const baseline='benchmarks/reference/baseline.json';
const read=file=>JSON.parse(readFileSync(file,'utf8'));
const json=obj=>JSON.stringify(obj,(_,v)=>typeof v==='number'?Number(v.toFixed(9)):v,2)+'\n';

function checkInputs(root,expected){
 const file=resolve(root,inputs);
 if(!existsSync(file))return;
 for(const [id,entry] of Object.entries(read(file))){
  if(entry.sha256.input!==expected[id]?.sha256.input)throw Error('Missing or changed case input '+id);
 }
}

async function run(base,update){
 // A published tag cannot hold approvals merged after it. On merged code the current rules are the authority.
 const beforeFile=mode==='release'?resolve(limits):resolve(base,limits);
 const prior=existsSync(beforeFile)?read(beforeFile):undefined;
 const policy=strictPolicy(read(limits),prior);
 const expected=read(inputs);
 checkInputs(base,expected);
 for(const id of new Set([...referenceIds,...Object.keys(expected),...Object.keys(policy.cases)])){
  if(!referenceIds.includes(id)||!policy.cases[id]||!expected[id])throw Error('Missing case '+id);
 }
 const ids=referenceIds.filter(id=>mode!=='quick'||policy.cases[id].quick);
 const first=await engine(base),second=update?null:await engine(proposal);
 const cases=[],capture={};
 for(const id of ids){
  const start=performance.now();
  try{
   const input=await referenceCase(id),rules=policy.cases[id];
   if(referenceHash(input)!==expected[id].sha256.input)throw Error('Unexpected input '+id);
   const a=calculate(id,input,rules,first);
   if(update)capture[id]=snapshot(a);
   else{
    const b=calculate(id,input,rules,second);
    const item=compare(id,a,b,policy);
    cases.push({...item,ms:performance.now()-start});
    console.error(id,item.result,Math.round(performance.now()-start)+' ms');
   }
  }catch(error){
   if(update)throw error;
   cases.push(failure(id,error));
  }
 }
 if(update)return capture;
 return {mode,ids,cases,result:verdict(ids,cases),policy};
}

async function updateBaseline(){
 if(!/^v\d+\.\d+\.\d+$/.test(path))throw Error('Supply a published vX.Y.Z tag');
 const commit=execFileSync('git',['rev-parse','--verify','refs/tags/'+path+'^{commit}'],{encoding:'utf8'}).trim();
 const dir=mkdtempSync(resolve(tmpdir(),'cam-reference-'));
 try{
  const archive=resolve(dir,'source.tar');
  execFileSync('git',['archive','-o',archive,commit,'src','package.json']);
  execFileSync('tar',['-xf',archive,'-C',dir]);
  if('v'+read(resolve(dir,'package.json')).version!==path)throw Error('Version mismatch');
  const cases=await run(dir,true);
  const after={version:path,commit,cases};
  let before=null;
  try{before=read(baseline);}catch(error){if(error.code!=='ENOENT')throw error;}
  console.log(json({before,after}));
  const stage=mkdtempSync(baseline+'.');
  try{
   const output=resolve(stage,'baseline.json');
   writeFileSync(output,json(after),{flag:'wx'});
   renameSync(output,baseline);
  }finally{
   rmSync(stage,{recursive:true,force:true});
  }
 }finally{
  rmSync(dir,{recursive:true,force:true});
 }
}

async function check(){
 const output=resolve('artifacts','cam-'+mode);
 mkdirSync('artifacts',{recursive:true});
 let report={mode,result:'failed',cases:[failure('run','Interrupted run')]};
 function emit(){
  writeFileSync(output+'.json',json(report));
  writeFileSync(output+'.md',markdown(report));
 }
 emit();
 try{
  if(!path)throw Error('Supply the base source tree');
  if(mode==='complete'){
   const tests=resolve('tests/benchmarks/roughing-defects.test.mjs');
   execFileSync(process.execPath,['--test','--test-concurrency=1',tests],{stdio:['ignore',2,2]});
  }
  report=await run(resolve(path),false);
 }catch(error){
  report.cases=[failure('run',error)];
 }
 report.ms=performance.now()-started;
 emit();
 console.log(markdown(report));
 if(report.result==='failed')process.exitCode=1;
}

if(process.env.OFICINA_CAM_CORE_JS||process.env.OFICINA_ROUGHING_JS)throw Error('Clear JS kernel overrides');
if(mode==='update')await updateBaseline();
else if(['quick','complete','release'].includes(mode))await check();
else throw Error('Use quick, complete, release or update');
