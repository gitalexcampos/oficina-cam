import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {copyCADAssets} from './build-cad.mjs';
import {manualLanguages} from '../../docs/manual/shared/localization.mjs';
import {renderManual} from './build-manual.mjs';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const allowedExtensions=new Set(['.html','.js','.css','.txt','.svg','.png','.jpg','.jpeg','.webp','.ico','.wasm']);

export function prepareDesktop(){
 const source=path.join(root,'dist'),output=path.resolve(root,'desktop-dist');
 // This is generated output only. Never delete a caller-provided directory.
 if(output!==path.join(root,'desktop-dist')||path.dirname(output)!==root)throw Error('Destino desktop inválido.');
 const pkg=JSON.parse(fs.readFileSync(path.join(root,'package.json'),'utf8'));
 if(!/^\d+\.\d+\.\d+$/.test(pkg.version))throw Error('Versão inválida.');
 if(!fs.existsSync(path.join(source,'desktop-bootstrap.js')))throw Error('Bootstrap desktop ausente.');
 const names=fs.readdirSync(source).sort();
 const files=names.filter(name=>fs.lstatSync(path.join(source,name)).isFile()&&allowedExtensions.has(path.extname(name)));
 for(const required of ['index.html','app.js','worker.js','engine.js','desktop-bootstrap.js','3dconnexion-LICENSE.txt'])if(!files.includes(required))throw Error('Arquivo desktop obrigatório ausente: '+required);
 const original=fs.readFileSync(path.join(source,'index.html'),'utf8');
 const script='<script type="module" src="app.js"></script>';
 if(original.split(script).length!==2)throw Error('Ponto de entrada HTML inesperado.');
 const html=original.replace(script,'<script type="module" src="desktop-bootstrap.js"></script>');
 fs.rmSync(output,{recursive:true,force:true});
 fs.mkdirSync(output,{recursive:true});
 for(const name of files)fs.copyFileSync(path.join(source,name),path.join(output,name));
 const vendor='vendor/opencv-4.10.0';
 fs.mkdirSync(path.join(output,vendor),{recursive:true});
 for(const name of ['opencv.js','LICENSE.txt'])fs.copyFileSync(path.join(source,vendor,name),path.join(output,vendor,name));
 copyCADAssets(output);
 fs.copyFileSync(path.join(root,'LICENSE'),path.join(output,'LICENSE.txt'));
 fs.writeFileSync(path.join(output,'index.html'),html);
 for(const language of Object.keys(manualLanguages)){
  const manual=renderManual(language).html,scripts=[...manual.matchAll(/<script>([\s\S]*?)<\/script>/g)],stem=language==='pt'?'manual':'manual-'+language;
  if(scripts.length!==1)throw Error('Script do manual inesperado.');
  // The desktop CSP permits local scripts only; no installer is built here.
  fs.writeFileSync(path.join(output,stem+'-desktop.js'),scripts[0][1]);
  fs.writeFileSync(path.join(output,stem+'.html'),manual.replace(scripts[0][0],'<script src="'+stem+'-desktop.js"></script>'));
 }
 const result={version:pkg.version,files:files.length+13,output};
 console.log('Desktop preparado: '+JSON.stringify(result));
 return result;
}

if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url))prepareDesktop();
