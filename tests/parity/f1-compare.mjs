// @ts-check
// From the worktree root, with the isolated Cargo, browser and wasm-bindgen tools.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {mkdtempSync,readFileSync,writeFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import path from 'node:path';

const {chromium}=createRequire(import.meta.url)('playwright-core');
const sha='fe9df17bdc9875d3366f924650b79fb10d4da0c5';
const command=(file,args,extra={})=>execFileSync(file,args,{encoding:'utf8',maxBuffer:32*1024*1024,windowsHide:true,...extra});
command('git',['diff','--quiet',sha,'--','src','tests/helpers/app-source.mjs']);
export async function compareProject(name,cases,reference){
const dir=mkdtempSync('artifacts/131/f1-'+name+'-');
console.log(dir);
const save=(name,data)=>{
 const target=path.join(dir,name);
 writeFileSync(target,JSON.stringify(data),{flag:'wx'});
 return path.resolve(target);
};
const hash=file=>createHash('sha256').update(readFileSync(file)).digest('hex');
const payload=save('input.json',cases);
const expected=cases.map(reference);
const ref=save('reference.json',expected);
const args=['test','--locked','--offline','--manifest-path','native/project/Cargo.toml','--target-dir','artifacts/131/project-target',
 '--features','host','--test',name,'-j','2'];
function compare(target,actual){
 assert.equal(actual.length,expected.length,target);
 for(const [i,value] of expected.entries()){
  assert.deepEqual(actual[i],value,target+' '+i+' '+cases[i].kind);
 }
 return hash(save(target+'.json',actual));
}
const native=command('cargo',[...args,'--','--nocapture','--test-threads=1'],{
 env:{...process.env,[name==='drafts'?'OFICINA_DRAFT_CASES':'OFICINA_PROGRAM_CASES']:payload}
});
const result=native.match(/F1_(?:DRAFT|PROGRAM)_RESULTS=(.*)/);
assert.ok(result,'native test relay');
const nativeSha=compare('native',JSON.parse(result[1]));
const build=command('cargo',[...args,'--target','wasm32-unknown-unknown','--no-run','--message-format=json']);
const wasm=build.trim().split(/\r?\n/).map(line=>JSON.parse(line))
 .find(row=>row.target?.name===name&&row.executable?.endsWith('.wasm'));
assert.ok(wasm,'WASM test binary');
const bindgen=process.env.WASM_BINDGEN??'artifacts/test-tools/wasm-bindgen-0.2.131-x86_64-pc-windows-msvc/wasm-bindgen.exe';
command(bindgen,['--target','web','--no-typescript','--out-dir',dir,'--out-name',name,wasm.executable]);
const browser=await chromium.launch({executablePath:process.env.CAM_BROWSER});
try{
 const page=await browser.newPage({offline:true});
 const web=await page.evaluate(async({js,bytes,data,method})=>{
  const relay=await import('data:text/javascript;base64,'+js);
  const module=Uint8Array.from(atob(bytes),c=>c.charCodeAt(0));
  await relay.default({module_or_path:module});
  return relay[method](data);
 },{
  js:readFileSync(path.join(dir,name+'.js'),'base64'),bytes:readFileSync(path.join(dir,name+'_bg.wasm'),'base64'),
  method:name==='drafts'?'run_draft_cases':'run_program_cases',data:readFileSync(payload,'utf8')
 });
 const wasmSha=compare('web',JSON.parse(web));
 const report={sha,browser:browser.version(),input:hash(payload),reference:hash(ref),native:nativeSha,web:wasmSha,
  total:cases.length,groups:Object.fromEntries(Object.entries(Object.groupBy(cases,c=>c.kind)).map(([k,v])=>[k,v.length]))};
 console.log(report,hash(save('report.json',report)));
}finally{
 await browser.close();
}
}
