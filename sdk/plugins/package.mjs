// Offline author tools. The app never reads a private key or requires Node.
import {readRegularFile} from '../../scripts/security/read-regular-file.mjs';
import {createHash,createPrivateKey,createPublicKey,sign} from 'node:crypto';
import {lstatSync,writeFileSync} from 'node:fs';
import {dirname,join} from 'node:path';
import {verifyPackage,PACKAGE_LIMIT,pathType,check} from '../../src/plugins/plugin-package.js';
import {compileGuest} from '../../src/plugins/plugin-abi.js';

const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
function read(path,max){
 try{return readRegularFile(path,max);}
 catch{throw Error('file');}
}
function text(path,max){
 return new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(read(path,max));
}
export async function verify(raw){
 check(typeof raw==='string'&&raw.length<=PACKAGE_LIMIT,'limit');
 const parsed=JSON.parse(raw);
 const edition=parsed.manifest.editions[0];
 const {manifest,identity,fingerprint}=await verifyPackage(raw,edition);
 if(manifest.editions.length===2)await verifyPackage(raw,manifest.editions[1]);
 const files=parsed.files;
 for(const mod of manifest.contributions.modules){
  const bytes=Buffer.from(files.find(f=>f.path===mod.path).data,'base64');
  compileGuest(bytes,mod);
 }
 return {id:manifest.id,version:manifest.version,identity,fingerprint};
}
export async function pack(manifestPath,privateKey){
 const manifest=JSON.parse(text(manifestPath,128*1024)),files=[];
 check(Array.isArray(manifest.files)&&manifest.files.length<=48);
 let left=2*1024*1024;
 manifest.files=manifest.files.map(path=>{
  pathType(path);
  const parts=path.split('/');
  let dir=dirname(manifestPath);
  for(const name of parts.slice(0,-1)){
   dir=join(dir,name);
   check(lstatSync(dir).isDirectory(),'file');
  }
  const bytes=read(join(dir,parts.at(-1)),left);
  left-=bytes.length;
  files.push({path,data:bytes.toString('base64')});
  return {path,size:bytes.length,sha256:sha(bytes)};
 });
 check(privateKey.asymmetricKeyType==='ec'&&privateKey.asymmetricKeyDetails.namedCurve==='prime256v1','key');
 const publicKey=createPublicKey(privateKey).export({type:'spki',format:'der'}).toString('base64');
 const signature=sign('sha256',Buffer.from('ofplugin/1\n'+JSON.stringify(manifest)),
  {key:privateKey,dsaEncoding:'ieee-p1363'}).toString('base64');
 const raw=JSON.stringify({format:'ofplugin/1',manifest,publicKey,signature,files});
 const report=await verify(raw);
 return {raw,report};
}

if(import.meta.main){
 const [command,path,key,output]=process.argv.slice(2);
 if(command==='verify'&&process.argv.length===4){
  console.log(JSON.stringify(await verify(text(path,PACKAGE_LIMIT))));
 }else if(command==='pack'&&process.argv.length===6){
  const {raw,report}=await pack(path,createPrivateKey(read(key,16384)));
  writeFileSync(output,raw,{flag:'wx'});
  console.log(JSON.stringify(report));
 }else throw Error('Usage: node sdk/plugins/package.mjs pack manifest.json private.pem output.ofplugin | verify input.ofplugin');
}
