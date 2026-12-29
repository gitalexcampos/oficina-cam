import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {manualLanguages,manualLanguageScript} from '../../docs/manual/shared/localization.mjs';
import {renderManual} from './build-manual.mjs';

const {version}=JSON.parse(fs.readFileSync(new URL('../../package.json',import.meta.url),'utf8'));

// Release workers and installers need identical bytes on LF and CRLF checkouts.
// The embedded examples are text files encoded before the HTML is assembled.
function canonicalHTML(html){
 return html.replaceAll('\r\n','\n').replace(/(data:application\/(?:dxf|json);base64,)([A-Za-z0-9+/=]+)/g,
  (_,prefix,encoded)=>prefix+Buffer.from(Buffer.from(encoded,'base64').toString('utf8').replaceAll('\r\n','\n')).toString('base64'));
}
export function buildDesktopManuals({desktop,release}){
 const editions={},readers=[];
 for(const directory of [desktop,release])if(directory)fs.mkdirSync(directory,{recursive:true});
 for(const language of Object.keys(manualLanguages)){
  const html=renderManual(language).html,scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/gi)];
  if(scripts.length!==1||!scripts[0][1].includes(manualLanguageScript))throw Error('Unexpected manual script');
  // Only the *installed* reader runs, in the parent. The sandbox receives no
  // code, and the picker goes through the same cache as the app language.
  readers.push(JSON.stringify(language)+':(document,window,location)=>{'+scripts[0][1].replace(manualLanguageScript,'')+'}');
  const content=canonicalHTML(html.replace(scripts[0][0],''));
  if(/<script\b|\son\w+\s*=|javascript\s*:/i.test(content))throw Error('Active manual content: '+language);
  const file='manual-'+language+'.html';
  if(language==='en'){
   if(desktop)fs.writeFileSync(path.join(desktop,file),content);
  }else{
   editions[language]={bytes:Buffer.byteLength(content),sha256:createHash('sha256').update(content).digest('hex')};
   if(release)fs.writeFileSync(path.join(release,file),content);
  }
 }
 if(desktop){
  fs.writeFileSync(path.join(desktop,'manual-reader.js'),'export const readers={\n'+readers.join(',\n')+'\n};\n');
  fs.writeFileSync(path.join(desktop,'manual-editions.json'),JSON.stringify({version,editions}));
 }
 return {version,editions};
}

if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 if(!process.argv[2])throw Error('Missing manual release directory');
 console.log(JSON.stringify(buildDesktopManuals({release:path.resolve(process.argv[2])})));
}
