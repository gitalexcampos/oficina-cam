import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {existsSync,mkdtempSync,readdirSync,readFileSync,rmSync} from 'node:fs';
import {homedir,tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {buildBoard} from '../../../sdk/plugins/pcb-example.mjs';
import {buildCrosshatch} from '../../../sdk/plugins/crosshatch-example.mjs';
import {buildRotary} from '../../../sdk/plugins/rotary-example.mjs';
import {connectors} from '../../../sdk/plugins/connector-example.mjs';
import {buildExample} from '../../../sdk/plugins/example.mjs';

test('signed guest bytes are independent of the build root and omit private source paths',async t=>{
 const target=spawnSync('rustc',['--target','wasm32-unknown-unknown','--print','target-libdir'],{encoding:'utf8'});
 if(target.status!==0||!existsSync(target.stdout.trim()))return t.skip('Install rustc and wasm32-unknown-unknown');
 const checkout=resolve(import.meta.dirname,'../../..');
 async function build(prefix){
  const dir=mkdtempSync(join(tmpdir(),prefix));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  await buildBoard(join(dir,'pcb'),{helper:true});
  await buildCrosshatch(join(dir,'crosshatch'));
  await buildRotary(join(dir,'rotary'));
  await connectors(join(dir,'connectors'));
  await buildExample(join(dir,'demo'),true);
  const modules=new Map();
  for(const path of readdirSync(dir,{recursive:true}).filter(p=>p.endsWith('.ofplugin'))){
   const {files}=JSON.parse(readFileSync(join(dir,path),'utf8'));
   for(const file of files.filter(f=>f.path.endsWith('.wasm'))){
    const bytes=Buffer.from(file.data,'base64');
    const text=bytes.toString('utf8').replaceAll('\\','/').toLowerCase();
    for(const root of [dir,homedir(),checkout]){
     const normalized=root.replaceAll('\\','/').toLowerCase();
     if(normalized.length>3)assert.ok(!text.includes(normalized),path+' embeds a private build path');
    }
    modules.set(path+'/'+file.path,bytes);
   }
  }
  assert.equal(modules.size,11);
  return modules;
 }
 const first=await build('ofplugin-a-'),second=await build('ofplugin second root-');
 assert.deepEqual([...first.keys()].sort(),[...second.keys()].sort());
 for(const [path,bytes] of first)assert.ok(bytes.equals(second.get(path)),path);
});
