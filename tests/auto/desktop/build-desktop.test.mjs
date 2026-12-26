import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const root=path.resolve(import.meta.dirname,'../../..'),source=path.join(root,'src'),output=path.join(root,'desktop-dist');
const original=fs.readFileSync(path.join(source,'index.html'),'utf8');
const fixtures=['desktop-private-test.stl','desktop-private-test.tap','desktop-private-test.ofcam','desktop-private-test.json'];
const created=[];
try{
 for(const name of fixtures){
  const file=path.join(source,name);
  fs.writeFileSync(file,'PRIVATE TEST DATA — MUST NOT SHIP',{flag:'wx'});
  created.push(file);
 }
 // sources.mjs snapshots the public files on first import. The sentinels must already exist.
 const {runtimeBytes,runtimeNames}=await import('../../../scripts/build/sources.mjs');
 const {prepareDesktop}=await import('../../../scripts/build/build-desktop.mjs');
 for(const name of fixtures)assert.ok(!runtimeNames.includes(name),'Private file in the public asset list: '+name);
 const result=prepareDesktop();
 assert.equal(result.version,JSON.parse(fs.readFileSync(path.join(root,'package.json'),'utf8')).version);
 assert.equal(fs.readFileSync(path.join(source,'index.html'),'utf8'),original,'Packaging must not modify the browser entry');
 const html=fs.readFileSync(path.join(output,'index.html'),'utf8');
 assert.deepEqual(fs.readFileSync(path.join(output,'LICENSE.txt')),fs.readFileSync(path.join(root,'LICENSE')),'Desktop distribution must retain the application MIT license');
 assert.match(html,/<script type="module" src="desktop-bootstrap\.js"><\/script>/);
 assert.doesNotMatch(html,/<script type="module" src="app\.js"><\/script>/);
 for(const name of fixtures)assert.equal(fs.existsSync(path.join(output,name)),false,'Private fixtures must not enter installer: '+name);
 for(const name of ['engine.js','worker.js','cam-kernel.js','cam-bytes.js','parallel-kernel.js','parallel-grid.js','simulation.js','program.js','surface-resolution.js','cutter.js','3dconnexion-LICENSE.txt'])assert.deepEqual(fs.readFileSync(path.join(output,name)),runtimeBytes(name),'Shared CAM/runtime file changed during packaging: '+name);
 for(const name of fs.readdirSync(output).filter(name=>name.endsWith('.js'))){
  const text=fs.readFileSync(path.join(output,name),'utf8');
  for(const match of text.matchAll(/(?:from\s*|import\s*\()(['"])(\.\.?\/[^'"]+)\1/g))assert.ok(fs.existsSync(path.resolve(output,match[2])),'Missing runtime dependency: '+name+' → '+match[2]);
 }
 for(const name of ['opencv.js','LICENSE.txt']){
  const asset=path.join('vendor','opencv-4.10.0',name);
  assert.deepEqual(fs.readFileSync(path.join(output,asset)),fs.readFileSync(path.join(source,asset)));
 }
 const wasm=fs.readFileSync(path.join(output,'occt-import-js.wasm'));
 assert.ok(WebAssembly.validate(wasm),'desktop contains a valid local CAD binary');
 for(const name of ['cad-worker.js','occt-import-js.js','CAD-LICENSE.txt','OCCT-LGPL-EXCEPTION.txt','license.occt.txt','license.occt-import-js.txt'])assert.ok(fs.existsSync(path.join(output,name)),name);
 const config=JSON.parse(fs.readFileSync(path.join(root,'src-tauri','tauri.conf.json'),'utf8'));
 assert.match(config.app.security.csp,/script-src 'self' 'wasm-unsafe-eval';/);
 for(const lang of ['en','es','de','it','fr','tr','pl']){
  const stem='manual-'+lang;
  const guide=fs.readFileSync(path.join(output,stem+'.html'),'utf8');
  assert.ok(guide.includes('<html lang="'+lang+'">')&&guide.includes('src="'+stem+'-desktop.js"'));
  assert.ok(fs.existsSync(path.join(output,stem+'-desktop.js')));
 }
 const manual=fs.readFileSync(path.join(output,'manual.html'),'utf8');
 assert.match(manual,/Manual do Oficina CAM/);
 assert.match(manual,/<script src="manual-desktop\.js"><\/script>/);
 assert.doesNotMatch(manual,/<script>/,'Desktop CSP must not block inline manual code');
 assert.ok(fs.readFileSync(path.join(output,'manual-desktop.js'),'utf8').length>100,'Manual needs local navigation/search code');
 console.log('Desktop packaging: private files excluded, shared CAM unchanged, bootstrap and module dependencies present.');
}finally{
 for(const file of created)fs.rmSync(file,{force:true});
}
