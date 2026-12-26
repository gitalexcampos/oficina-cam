import {runtimeNames, runtimeBytes, runtimeSource} from './sources.mjs';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {copyCADAssets} from './build-cad.mjs';
import {buildDesktopManuals} from './build-desktop-manuals.mjs';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

export function prepareDesktop(){
 const output=path.resolve(root,'desktop-dist');
 // This is generated output only. Never delete a caller-provided directory.
 if(output!==path.join(root,'desktop-dist')||path.dirname(output)!==root)throw Error('Destino desktop inválido.');
 const pkg=JSON.parse(fs.readFileSync(path.join(root,'package.json'),'utf8'));
 if(!/^\d+\.\d+\.\d+$/.test(pkg.version))throw Error('Versão inválida.');
 const files=runtimeNames;
 for(const required of ['index.html','app.js','worker.js','engine.js','desktop-bootstrap.js','3dconnexion-LICENSE.txt'])if(!files.includes(required))throw Error('Arquivo desktop obrigatório ausente: '+required);
 const original=runtimeSource('index.html');
 const script='<script type="module" src="app.js"></script>';
 if(original.split(script).length!==2)throw Error('Ponto de entrada HTML inesperado.');
 const html=original.replace(script,'<script type="module" src="desktop-bootstrap.js"></script>');
 fs.rmSync(output,{recursive:true,force:true});
 fs.mkdirSync(output,{recursive:true});
 for(const name of files){
  const destination=path.join(output,name);
  fs.mkdirSync(path.dirname(destination),{recursive:true});
  fs.writeFileSync(destination,runtimeBytes(name));
 }
 copyCADAssets(output);
 fs.copyFileSync(path.join(root,'LICENSE'),path.join(output,'LICENSE.txt'));
 fs.writeFileSync(path.join(output,'index.html'),html);
 buildDesktopManuals({desktop:output});
 const result={version:pkg.version,files:fs.readdirSync(output,{recursive:true,withFileTypes:true}).filter(entry=>entry.isFile()).length,output};
 console.log('Desktop preparado: '+JSON.stringify(result));
 return result;
}

if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url))prepareDesktop();
