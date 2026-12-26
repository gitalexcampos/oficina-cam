import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {tmpdir} from 'node:os';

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
 const languages=['pt','es','de','it','fr','tr','pl'];
 assert.deepEqual(fs.readdirSync(output).filter(name=>/^manual.*\.html$/.test(name)),['manual-en.html']);
 const english=fs.readFileSync(path.join(output,'manual-en.html'),'utf8');
 assert.match(english,/<html lang="en">/);
 assert.doesNotMatch(english,/<script\b/i);
 assert.ok(english.includes('id="manual-search"')&&english.includes('data:image/jpeg;base64,'));
 const {readers}=await import(pathToFileURL(path.join(output,'manual-reader.js')));
 const manifest=JSON.parse(fs.readFileSync(path.join(output,'manual-editions.json'),'utf8'));
 assert.equal(manifest.version,result.version);
 assert.deepEqual(Object.keys(manifest.editions).sort(),languages.toSorted());
 const release=fs.mkdtempSync(path.join(tmpdir(),'oficina-manual-release-'));
 try{
  const {buildDesktopManuals}=await import('../../../scripts/build/build-desktop-manuals.mjs');
  assert.deepEqual(buildDesktopManuals({release}),manifest);
  assert.deepEqual(fs.readdirSync(release).sort(),languages.map(language=>'manual-'+language+'.html').sort());
  for(const language of ['en',...languages]){
   assert.equal(typeof readers[language],'function');
   assert.doesNotMatch(String(readers[language]),/location\.href/);
   if(language==='en')continue;
   const content=fs.readFileSync(path.join(release,'manual-'+language+'.html'));
   const edition=manifest.editions[language];
   assert.equal(content.length,edition.bytes);
   assert.equal(createHash('sha256').update(content).digest('hex'),edition.sha256);
   assert.ok(content.includes('<html lang="'+(language==='pt'?'pt-BR':language)+'">'));
   assert.doesNotMatch(content.toString(),/<script\b/i);
  }
 }finally{fs.rmSync(release,{recursive:true,force:true});}
 console.log('Desktop packaging: private files excluded, shared CAM unchanged, bootstrap and module dependencies present.');
}finally{
 for(const file of created)fs.rmSync(file,{force:true});
}
