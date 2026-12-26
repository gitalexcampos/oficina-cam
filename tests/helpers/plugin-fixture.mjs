import {createHash,generateKeyPairSync,sign} from 'node:crypto';

const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
export const id='org.example.inspection',publisher='org.example';
export function fixture(){
 const keys=generateKeyPairSync('ec',{namedCurve:'P-256'});
 const key=keys.publicKey.export({type:'spki',format:'der'});
 function pack(version='1.0.0',edit=()=>{},source='globalThis.ofpluginInstallExecuted=true; throw Error("must never run");'){
  const bytes=Buffer.from(source);
  const manifest={
   id,publisher,author:'Example',name:'Inspection',version,sdk:{min:1,max:1},
   editions:['desktop','web'],dependencies:[],capabilities:[],
   files:[{path:'main.js',size:bytes.length,sha256:sha(bytes)}],
   actions:[{id:'inspect',name:'Inspect',entry:'main.js',version:1,input:'none',output:'message',scopes:[],requires:[],optional:false}],
   contributions:{workbenches:[],ribbon:[],importers:[],operations:[],modules:[]}
  };
  const files=[{path:'main.js',data:bytes.toString('base64')}];
  edit(manifest,files);
  const signature=sign('sha256',Buffer.from('ofplugin/1\n'+JSON.stringify(manifest)),{key:keys.privateKey,dsaEncoding:'ieee-p1363'});
  return JSON.stringify({format:'ofplugin/1',manifest,publicKey:key.toString('base64'),signature:signature.toString('base64'),files});
 }
 return {pack,pin:sha(key)};
}
