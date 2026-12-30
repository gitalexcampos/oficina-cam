// Local web/PWA and desktop preview. Only app assets, signed listings and free fixtures are served.
import {createServer} from 'node:http';
import {createReadStream} from 'node:fs';
import {join,extname,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

export const origin='http://127.0.0.1:19109';
export function previewServer(root,intercept){
 const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.wasm':'application/wasm',
  '.css':'text/css','.webmanifest':'application/manifest+json','.png':'image/png','.json':'application/json'};
 return createServer((req,res)=>{
  res.setHeader('Cache-Control','no-store');
  res.setHeader('X-Content-Type-Options','nosniff');
  function fail(){res.writeHead(404).end();}
  if(req.headers.host!=='127.0.0.1:19109'||req.method!=='GET')return fail();
  const path=req.url.split('?')[0];
  const catalog=path==='/plugins/catalog/index.json';
  const pkg=/^\/plugins\/official\/setup-sheet\/Oficina-Setup-Sheet-1\.0\.[01]\.ofplugin$/.test(path);
  const asset=/^\/(vendor\/opencv-4\.10\.0\/)?[a-zA-Z0-9_-][a-zA-Z0-9_.-]*$/.test(path);
  const external=/^\/mirror\/workshop-demo\/inch\/[a-f0-9]{40}\/plugins\/inch-1\.0\.([01])\.ofplugin$/.exec(path);
  if(!catalog&&!pkg&&!external&&!asset&&path!=='/')return fail();
  let file=pkg?join(root,path):join(root,'site',path==='/'?'index.html':path);
  if(catalog)file=join(root,'tests/fixtures/official-catalog/index.json');
  if(external)file=join(root,'tests/fixtures/official-catalog/developer',external[1],'inch-1.0.'+external[1]+'.ofplugin');
  res.setHeader('Content-Type',types[extname(file)]??'application/octet-stream');
  if(intercept?.({catalog,pkg,path,file,res}))return;
  const stream=createReadStream(file);
  stream.on('error',fail);
  res.on('close',()=>stream.destroy());
  stream.pipe(res);
 });
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const root=fileURLToPath(new URL('../../',import.meta.url));
 previewServer(root).listen(19109,'127.0.0.1',()=>console.log(origin));
}
