import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {runtimeBytes, runtimeNames} from '../build/sources.mjs';

const cadRoot=path.resolve('node_modules/occt-import-js/dist');
const cadAssets=new Map(
 ['occt-import-js.js','occt-import-js.wasm','license.occt.txt','license.occt-import-js.txt']
  .map(name=>['/'+name,path.join(cadRoot,name)])
);
for(const name of ['CAD-LICENSE.txt','OCCT-LGPL-EXCEPTION.txt'])cadAssets.set('/'+name,path.resolve('licenses',name));
const contentTypes={'.html':'text/html','.css':'text/css','.js':'text/javascript','.wasm':'application/wasm','.txt':'text/plain'};

export function createDevServer(){
 return http.createServer((req,res)=>{
  let pathname;
  try{pathname=decodeURIComponent(req.url.split('?')[0]);}
  catch{res.writeHead(400).end();return;}
  const name=pathname==='/'?'index.html':pathname.slice(1);
  if(!pathname.startsWith('/')||/\\|(?:^|\/)\.\.(?:\/|$)/.test(name)){res.writeHead(403).end();return;}
  const cad=cadAssets.get(pathname);
  if(!cad&&!runtimeNames.includes(name)){res.writeHead(404).end();return;}
  try{
   const data=cad?fs.readFileSync(cad):runtimeBytes(name);
   res.writeHead(200,{'Content-Type':contentTypes[path.extname(name)]??'application/octet-stream'});
   res.end(data);
  }catch(error){console.error(error.message);res.writeHead(500).end();}
 });
}

if(import.meta.main)createDevServer().listen(4173,'127.0.0.1',()=>console.log('Local: http://127.0.0.1:4173'));
