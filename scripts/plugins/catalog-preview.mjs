// Local web/PWA and desktop preview. Only app assets, signed listings and free fixtures are served.
import {createServer} from 'node:http';
import {readdirSync} from 'node:fs';
import {readRegularFile} from '../security/read-regular-file.mjs';
import {join,extname,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

export const origin='http://127.0.0.1:19109';
// Build routes from the local build and known fixtures before accepting requests.
// A URL is only a lookup key. No request data forms any part of a filesystem path.
function previewAssets(root){
 const files=new Map();
 const add=(url,file,kind='asset')=>files.set(url,{file,kind});
 for(const folder of ['','vendor/opencv-4.10.0/']){
  const dir=join(root,'site',folder);
  for(const item of readdirSync(dir,{withFileTypes:true})){
   if(item.isFile()&&/^[a-zA-Z0-9_-][a-zA-Z0-9_.-]*$/.test(item.name)){
    add('/'+folder+item.name,join(dir,item.name));
   }
  }
 }
 add('/',join(root,'site/index.html'));
 const fixtures=join(root,'tests/fixtures/official-catalog');
 add('/plugins/catalog/index.json',join(fixtures,'index.json'),'catalog');
 for(const version of ['0','1']){
  const name='Oficina-Setup-Sheet-1.0.'+version+'.ofplugin';
  add('/plugins/official/setup-sheet/'+name,join(root,'plugins/official/setup-sheet',name),'package');
  const demo='inch-1.0.'+version+'.ofplugin';
  add('/demo/'+demo,join(fixtures,'developer',version,demo),'demo');
 }
 return files;
}

export function previewServer(root,intercept){
 const files=previewAssets(root);
 const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.wasm':'application/wasm',
  '.css':'text/css','.webmanifest':'application/manifest+json','.png':'image/png','.json':'application/json'};
 return createServer((req,res)=>{
  res.setHeader('Cache-Control','no-store');
  res.setHeader('X-Content-Type-Options','nosniff');
  function fail(){res.writeHead(404).end();}
  if(req.headers.host!=='127.0.0.1:19109'||req.method!=='GET')return fail();
  const path=req.url.split('?')[0];
  const mirror=/^\/mirror\/workshop-demo\/inch\/[a-f0-9]{40}\/plugins\/(inch-1\.0\.[01]\.ofplugin)$/.exec(path);
  const record=files.get(mirror?'/demo/'+mirror[1]:path);
  if(!record||record.kind==='demo'&&!mirror)return fail();
  const {file,kind}=record;
  const catalog=kind==='catalog',pkg=kind==='package';
  res.setHeader('Content-Type',types[extname(file)]??'application/octet-stream');
  if(intercept?.({catalog,pkg,path,file,res}))return;
  try{res.end(readRegularFile(file,64*1024*1024));}
  catch{fail();}
 });
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const root=fileURLToPath(new URL('../../',import.meta.url));
 previewServer(root).listen(19109,'127.0.0.1',()=>console.log(origin));
}
