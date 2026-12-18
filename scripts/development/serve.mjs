import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const root=path.resolve('dist');
const cadRoot=path.resolve('node_modules/occt-import-js/dist');
const cadAssets=new Map(
 ['occt-import-js.js','occt-import-js.wasm','license.occt.txt','license.occt-import-js.txt']
  .map(name=>['/'+name,path.join(cadRoot,name)])
);
for(const name of ['CAD-LICENSE.txt','OCCT-LGPL-EXCEPTION.txt'])cadAssets.set('/'+name,path.resolve('licenses',name));
const contentTypes={'.html':'text/html','.css':'text/css','.js':'text/javascript','.wasm':'application/wasm','.txt':'text/plain'};

http.createServer((req,res)=>{
 let pathname;
 try{pathname=decodeURIComponent(req.url.split('?')[0]);}
 catch{res.writeHead(400).end();return;}
 const localFile=path.resolve(root,'.'+(pathname==='/'?'/index.html':pathname));
 if(!localFile.startsWith(root+path.sep)){res.writeHead(403).end();return;}
 const file=cadAssets.get(pathname)??localFile;
 fs.readFile(file,(error,data)=>{
  if(error){res.writeHead(404).end();return;}
  res.writeHead(200,{'Content-Type':contentTypes[path.extname(file)]??'application/octet-stream'});
  res.end(data);
 });
}).listen(4173,'127.0.0.1',()=>console.log('Local: http://127.0.0.1:4173'));
