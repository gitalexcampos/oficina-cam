import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {verifyManuals} from './check-manuals.mjs';

const required={
 'windows-x64':{target:'x86_64-pc-windows-msvc',files:{'.exe':'windows-x86_64-nsis','.msi':'windows-x86_64-msi'}},
 'linux-x64':{target:'x86_64-unknown-linux-gnu',files:{'.deb':'linux-x86_64-deb','.AppImage':'linux-x86_64-appimage'}},
 'macos-arm64':{target:'aarch64-apple-darwin',files:{'.dmg':null,'.app.tar.gz':'darwin-aarch64'}},
 'macos-x64':{target:'x86_64-apple-darwin',files:{'.dmg':null,'.app.tar.gz':'darwin-x86_64'}}
};
const repo='https://github.com/gitalexcampos/oficina-cam';

export function signatureText(encoded,version){
 if(typeof encoded!=='string'||encoded.length>16_384||!/^[A-Za-z0-9+/=\r\n]+$/.test(encoded.trim()))throw Error('Assinatura inválida.');
 const decoded=Buffer.from(encoded.trim(),'base64').toString('utf8'),lines=decoded.trim().split(/\r?\n/);
 if(lines.length!==4||!lines[0].startsWith('untrusted comment: ')||!lines[2].startsWith('trusted comment: ')||!lines[2].split('\t').includes('version:'+version))throw Error('Assinatura sem versão correspondente.');
 return decoded;
}

// Use the maintained Minisign verifier, not a reimplementation of signature
// cryptography. Its global signature also authenticates the version comment.
export function verifyReleaseSignature({file,signature,pubkey,version}){
 const folder=fs.mkdtempSync(path.join(os.tmpdir(),'oficina-signature-'));
 try{
  fs.writeFileSync(path.join(folder,'public.key'),Buffer.from(pubkey,'base64'));
  fs.writeFileSync(path.join(folder,'artifact.minisig'),signatureText(signature,version));
  execFileSync('minisign',['-V','-m',file,'-p',path.join(folder,'public.key'),'-x',path.join(folder,'artifact.minisig')],{stdio:['ignore','pipe','pipe']});
 }finally{
  if(path.dirname(folder)!==path.resolve(os.tmpdir())||!path.basename(folder).startsWith('oficina-signature-'))throw Error('Pasta temporária inválida.');
  fs.rmSync(folder,{recursive:true,force:true});
 }
}

export function createDesktopReleaseManifest({directory,version,commit,pubkey,manuals,verifySignature=verifyReleaseSignature,date=new Date().toISOString()}){
 if(!/^\d+\.\d+\.\d+$/.test(version)||!commit||!pubkey)throw Error('Versão, commit ou chave pública ausentes.');
 const platforms={},checks=[],allowed=new Set(['latest.json','SHA256SUMS.txt']);let installerCount=0,verified=0;
 for(const [id,expected] of Object.entries(required)){
  const manifestName=`manifest-${id}.json`;allowed.add(manifestName);
  const manifest=JSON.parse(fs.readFileSync(path.join(directory,manifestName),'utf8'));
  if(manifest.platform!==id||manifest.target!==expected.target||manifest.version!==version||manifest.commit!==commit)throw Error('Manifesto divergente: '+id);
  const expectedNames=new Set();
  for(const [extension,updaterTarget] of Object.entries(expected.files)){
   const name=`Oficina-CAM_${version}_${id}${extension}`;
   expectedNames.add(name);if(updaterTarget)expectedNames.add(name+'.sig');
  }
  if(manifest.files.length!==expectedNames.size||new Set(manifest.files.map(f=>f.name)).size!==expectedNames.size)throw Error('Arquivos ausentes ou duplicados: '+id);
  for(const entry of manifest.files){
   if(!expectedNames.has(entry.name))throw Error('Arquivo inesperado: '+entry.name);
   const file=path.join(directory,entry.name),info=fs.lstatSync(file);
   if(!info.isFile()||info.isSymbolicLink())throw Error('Artefato inválido: '+entry.name);
   const bytes=fs.readFileSync(file),hash=crypto.createHash('sha256').update(bytes).digest('hex');
   if(hash!==entry.sha256||bytes.length!==entry.bytes)throw Error('Checksum divergente: '+entry.name);
   allowed.add(entry.name);checks.push(`${hash}  ${entry.name}`);
  }
  for(const [extension,updaterTarget] of Object.entries(expected.files)){
   const name=`Oficina-CAM_${version}_${id}${extension}`,entry=manifest.files.find(file=>file.name===name);
   const kind=extension==='.app.tar.gz'?'updater':'installer';
   if(entry.kind!==kind||(entry.updaterTarget??null)!==updaterTarget)throw Error('Destino de atualização divergente: '+name);
   if(kind==='installer')installerCount++;
   if(!updaterTarget)continue;
   const signature=fs.readFileSync(path.join(directory,name+'.sig'),'utf8').trim();
   signatureText(signature,version);
   verifySignature({file:path.join(directory,name),signature,pubkey,version});verified++;
   platforms[updaterTarget]={signature,url:`${repo}/releases/download/v${version}/${name}`};
  }
 }
 if(installerCount!==6||verified!==6||Object.keys(platforms).length!==6)throw Error('Esperados seis instaladores e seis destinos assinados.');
 if(manuals){
  for(const {name,sha256} of verifyManuals(manuals,manuals,version,directory)){
   allowed.add(name);
   checks.push(sha256+'  '+name);
  }
 }
 for(const name of fs.readdirSync(directory))if(!allowed.has(name))throw Error('Arquivo fora da lista pública: '+name);
 const releaseNotes=path.resolve(directory,'..','docs','releases','release-notes-'+version+'.md');
 const summary=fs.existsSync(releaseNotes)?fs.readFileSync(releaseNotes,'utf8').trim().split(/\r?\n\s*\r?\n/,1)[0]:'';
 const update={version,notes:summary||'Oficina CAM '+version,pub_date:date,platforms};
 fs.writeFileSync(path.join(directory,'latest.json'),JSON.stringify(update,null,2)+'\n');
 fs.writeFileSync(path.join(directory,'SHA256SUMS.txt'),checks.sort().join('\n')+'\n');
 return {installers:installerCount,signedTargets:verified,artifacts:checks.length,version};
}

if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const config=JSON.parse(fs.readFileSync('src-tauri/tauri.conf.json','utf8'));
 const manuals=JSON.parse(fs.readFileSync('manual-editions.json','utf8'));
 console.log(JSON.stringify(createDesktopReleaseManifest({directory:path.resolve('release-assets'),version:process.env.RELEASE_VERSION,commit:process.env.RELEASE_SHA,pubkey:config.plugins?.updater?.pubkey,manuals})));
}
