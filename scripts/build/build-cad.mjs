import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const occtDist=path.join(root,'node_modules','occt-import-js','dist');
const occtAssets=['occt-import-js.js','occt-import-js.wasm','license.occt-import-js.txt','license.occt.txt'];

export function copyCADAssets(output) {
 for(const asset of occtAssets)fs.copyFileSync(path.join(occtDist,asset),path.join(output,asset));
 for(const notice of ['CAD-LICENSE.txt','OCCT-LGPL-EXCEPTION.txt'])fs.copyFileSync(path.join(root,'licenses',notice),path.join(output,notice));
}

export function createPortableCADPayload(){
 const worker=fs.readFileSync(path.join(root,'src/workers/cad-worker.js'),'utf8')
  .replace("importScripts('occt-import-js.js');",'')
  .replace('await occtimportjs()', "await occtimportjs({wasmBinary:Uint8Array.from(atob(portableCADWasm),c=>c.charCodeAt(0))})");
 const loader=fs.readFileSync(path.join(occtDist,'occt-import-js.js'),'utf8');
 const wasm=fs.readFileSync(path.join(occtDist,'occt-import-js.wasm')).toString('base64');
 const notices=[...['CAD-LICENSE.txt','OCCT-LGPL-EXCEPTION.txt'].map(name=>path.join(root,'licenses',name)),...occtAssets.filter(name=>name.endsWith('.txt')).map(name=>path.join(occtDist,name))]
  .map(file=>fs.readFileSync(file,'utf8')).join('\n\n');
 return '<script type="text/plain" id="portable-cad-worker">'+
  (loader+'\nconst portableCADWasm='+JSON.stringify(wasm)+';\n'+worker).replace(/<\/script/gi,'<\\/script')+
  '</script><script type="text/plain" id="portable-cad-licenses">'+notices.replace(/<\/script/gi,'<\\/script')+'</script>';
}
