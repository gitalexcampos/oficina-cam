// @ts-check
import {createHash} from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {ROTARY_ASSETS} from '../../src/cam/rotary/rotary-loader.js';
import {applyWebPolicy} from './web-policy.mjs';

const root=fileURLToPath(new URL('../../',import.meta.url));
const icons=['192','512','maskable','apple'];
const hash=data=>createHash('sha256').update(data).digest('hex');

export function webManifest(){
 return {
  name:'Oficina CAM',short_name:'Oficina CAM',id:'./',start_url:'./',scope:'./',display:'standalone',
  background_color:'#142638',theme_color:'#2e3745',
  icons:icons.slice(0,3).map(key=>({
   src:'icon-'+key+'.png',type:'image/png',sizes:key==='192'?'192x192':'512x512',purpose:key==='maskable'?'maskable':'any'
  }))
 };
}

export function webMarkup(html){
 const tags=[
  '<meta name="oficina-web" content="tablet">',
  '<meta name="theme-color" content="#2e3745" media="(pointer: coarse)">',
  '<link rel="manifest" href="./manifest.webmanifest">',
  '<link rel="apple-touch-icon" href="./icon-apple.png">'
 ];
 return applyWebPolicy(html.replace('width=device-width,initial-scale=1','width=device-width,initial-scale=1,viewport-fit=cover')
  .replace('</head>',tags.join('')+'</head>'));
}

export function writeOfflineApp(output,plugins){
 const write=(name,data)=>fs.writeFileSync(path.join(output,name),data);
 const read=name=>fs.readFileSync(path.join(output,name));
 const source=name=>fs.readFileSync(path.join(root,name));
 write('manifest.webmanifest',JSON.stringify(webManifest()));
 const pngs=icons.map(key=>'icon-'+key+'.png');
 for(const file of pngs)write(file,source('assets/tablet/'+file));
 // Explicit application assets only. Never cache projects, requests to third parties or plugin downloads.
 const assets=[
  'index.html','manifest.webmanifest',...pngs,...ROTARY_ASSETS,...plugins,
  'cad-worker.js','photo-contrast-worker.js','vendor/opencv-4.10.0/opencv.js',
  'occt-import-js.js','occt-import-js.wasm','cps-worker.js',
  ...fs.readdirSync(output).filter(name=>/^language-[\w-]+\.js$/.test(name)).sort()
 ];
 const files=Object.fromEntries(assets.map(name=>[name,hash(read(name))]));
 const worker=source('scripts/build/offline-worker.js').toString();
 const revision=hash(JSON.stringify(files)+worker);
 const version=read('index.html').toString().match(/<meta name="application-version" content="([^"]+)"/)?.[1];
 if(!version)throw Error('Metadado da versão ausente.');
 const preamble='const revision="'+revision+'", buildVersion='+JSON.stringify(version)+', files='+JSON.stringify(files);
 write('oficina-sw.js',preamble+';\n'+worker);
}
