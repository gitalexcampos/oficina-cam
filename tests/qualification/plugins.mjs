// Offline qualification. Never rebuild a distribution from this entry point.
import {readRegularFile} from '../../scripts/security/read-regular-file.mjs';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash,generateKeyPairSync} from 'node:crypto';
import {lstatSync,mkdirSync,readFileSync,readdirSync,realpathSync,writeFileSync} from 'node:fs';
import {arch,release,type} from 'node:os';
import {basename,dirname,isAbsolute,join,relative,resolve,sep} from 'node:path';
import {verify} from '../../sdk/plugins/package.mjs';
import {buildBoard} from '../../sdk/plugins/pcb-example.mjs';
import {buildCrosshatch} from '../../sdk/plugins/crosshatch-example.mjs';
import {buildRotary} from '../../sdk/plugins/rotary-example.mjs';
import {connectors} from '../../sdk/plugins/connector-example.mjs';

const sha=value=>createHash('sha256').update(value).digest('hex');
const read=path=>readFileSync(path,'utf8');
const write=(path,value)=>writeFileSync(path,JSON.stringify(value,null,2)+'\n',{flag:'wx'});
const engines=['js','wasm','hybrid'];
const paths=['pcb/pcb',...engines.map(e=>'crosshatch/'+e),
 ...['indexed','cylinder'].flatMap(k=>engines.map(e=>'rotary/'+k+'-'+e)), 'connectors/plain','connectors/blocks'];
function inventory(root){
 const files=[];
 function visit(path){
  const info=lstatSync(path);
  if(info.isDirectory()){
   for(const name of readdirSync(path).sort())visit(join(path,name));
  }else{
   assert.ok(info.isFile(),'Only regular files in frozen builds');
   const bytes=readRegularFile(path,info.size);
   assert.equal(bytes.length,info.size);
   files.push({path:relative(root,path).split(sep).join('/')||basename(root),bytes:bytes.length,sha256:sha(bytes)});
  }
 }
 visit(root);
 assert.ok(files.length);
 return {root,files,digest:sha(JSON.stringify(files))};
}
async function packages(dir){
 const pin=read(join(dir,'fingerprint.txt')),reports=[];
 for(const name of paths){
  const path=name+'.ofplugin',raw=read(join(dir,path)),report=await verify(raw);
  assert.deepEqual(JSON.parse(raw).manifest.editions.sort(),['desktop','web']);
  assert.equal(report.fingerprint,pin);
  reports.push({path,sha256:sha(raw),...report});
 }
 assert.equal(new Set(reports.map(r=>r.id)).size,6);
 assert.equal(new Set(reports.map(r=>r.identity)).size,12);
 return reports;
}
async function author(dir){
 const {privateKey,publicKey}=generateKeyPairSync('ec',{namedCurve:'P-256'});
 const pin=sha(publicKey.export({type:'spki',format:'der'}));
 await buildBoard(join(dir,'pcb'),{helper:true,privateKey});
 await buildCrosshatch(join(dir,'crosshatch'),privateKey);
 await buildRotary(join(dir,'rotary'),privateKey);
 await connectors(join(dir,'connectors'),undefined,privateKey);
 writeFileSync(join(dir,'fingerprint.txt'),pin,{flag:'wx'});
 console.log('Test publisher SHA-256',pin);
}
async function freeze(out,desktop='desktop-dist',web='site',...other){
 const roots=[desktop,web,...other].map(p=>realpathSync(p));
 const dir=join(realpathSync(dirname(resolve(out))),basename(resolve(out)));
 for(const root of roots){
  const rel=relative(root,dir);
  assert.ok(rel&&(rel.startsWith('..'+sep)||rel==='..'||isAbsolute(rel)),'Keep the output outside frozen builds');
 }
 for(const [i,name] of ['desktop-bootstrap.js','index.html'].entries()){
  for(const asset of [name,'plugin-runtime.js','plugin-verifier-worker.js','plugin-object-worker.js','plugin-worker.js']){
   assert.ok(lstatSync(join(roots[i],asset)).isFile(),asset);
  }
 }
 assert.notEqual(roots[0],roots[1]);
 const payload=read(join(roots[0],'cam-bytes.js')).match(/export const camBase64='([A-Za-z0-9+/=]+)'/);
 assert.ok(payload&&read(join(roots[1],'index.html')).includes(payload[1]),'Different embedded CAM Core');
 const core=Buffer.from(payload[1],'base64'),mod=new WebAssembly.Module(core);
 assert.equal(WebAssembly.Module.imports(mod).length,0);
 assert.equal(new WebAssembly.Instance(mod).exports.kernel_version(),1);
 mkdirSync(dir);
 const frozen={date:new Date().toISOString(),system:[type(),release(),arch()],node:process.version,core:sha(core),
  rust:execFileSync('rustc',['-V'],{encoding:'utf8'}).trim(),builds:roots.map(inventory)};
 write(join(dir,'frozen.json'),frozen);
 await author(dir);
 const reports=await packages(dir);
 write(join(dir,'packages.json'),reports);
 await check(dir);
}
async function check(dir){
 const {builds}=JSON.parse(read(join(dir,'frozen.json')));
 assert.ok(builds.length>=2);
 for(const {root,digest,files} of builds){
  assert.equal(sha(JSON.stringify(files)),digest,'Bad inventory: '+root);
  assert.equal(inventory(root).digest,digest,'Distribution changed: '+root);
 }
 const reports=await packages(dir);
 assert.deepEqual(reports,JSON.parse(read(join(dir,'packages.json'))));
 console.log('Verified',reports.length,'signed packages and',builds.length,'unchanged distributions');
 return {builds,reports};
}
if(import.meta.main){
 const [mode,...args]=process.argv.slice(2);
 if(['--check','--test'].includes(mode)&&args.length===1){
  const dir=resolve(args[0]),{builds,reports}=await check(dir);
  if(mode==='--test'){
   const {exercise}=await import('./plugin-host.mjs');
   const results=await exercise(dir,builds,reports);
   await check(dir);
   const date=new Date().toISOString();
   const evidence={date,system:[type(),release(),arch()],node:process.version,profile:'Node, disposable adapters',
    builds:builds.map(b=>b.digest),packages:reports.map(r=>r.sha256),...results};
   write(join(dir,'results-'+Date.now()+'.json'),evidence);
   console.log(JSON.stringify(evidence));
  }
 }else if(mode&&!mode.startsWith('--'))await freeze(mode,...args);
 else throw Error('Usage: node tests/qualification/plugins.mjs directory [desktop-dist site ...artifacts] | --check directory | --test directory');
}
