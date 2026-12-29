import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

// Inspect the actual Blob parts in a built or exported file. Only evaluate
// the URL declarations and their optional shared core, never app startup.
export async function readPortableWorkers(file=new URL('../../portable-output/Oficina-CAM.html',import.meta.url),{fixtures=false}={}){
 const html=fs.readFileSync(file,'utf8'),app=html.match(/<script>([\s\S]*)<\/script>/i)?.[1];
 const core=html.match(/<script id="cam-core">([\s\S]*?)<\/script>/i)?.[1];
 assert.ok(app&&core,'portable app scripts exist');
 // The page runs both scripts in one scope, the shared core first.
 const script=core+'\n'+app;
 new vm.Script(script,{filename:'portable-app.js'});
 const declarations=[...script.matchAll(/^const (?:workerCore|workerURL|fixturesWorkerURL)=[^\n]+/gm)];
 assert.ok(declarations[0]?.index>0,'embedded worker declarations exist');
 const prefix=script.slice(0,declarations[0].index);
 // Capture the Blob behind each URL, including its actual part order and MIME.
 const blobs=new Map();
 function createObjectURL(blob){
  const url='blob:test-'+blobs.size;
  blobs.set(url,blob);
  return url;
 }
 const code=declarations.map(match=>match[0]).join('\n');
 const {workerURL,fixturesWorkerURL}=vm.runInNewContext(code+'\n({workerURL,fixturesWorkerURL})',
  {Blob,URL:{createObjectURL},document:{getElementById:id=>id==='cam-core'?{textContent:core}:null}},{contextCodeGeneration:{strings:false,wasm:false}});
 assert.notEqual(workerURL,fixturesWorkerURL,'calculation and fixtures use independent URLs');
 const calculation=blobs.get(workerURL),fixture=blobs.get(fixturesWorkerURL);
 assert.notEqual(calculation,fixture,'calculation and fixtures use independent Blobs');
 for(const blob of [calculation,fixture]){
  assert.ok(blob instanceof Blob && blob.size>0,'embedded worker Blob exists');
  assert.equal(blob.type,'text/javascript');
 }
 return {html,script,core,prefix,calculationSource:await calculation.text(),fixtureSource:fixtures?await fixture.text():undefined};
}
