// Reproducible procedure, disposable identities. No secrets or public hosting.
import {generateKeyPairSync,sign,createHash} from 'node:crypto';
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs';
import {pack} from '../../sdk/plugins/package.mjs';

export const fixtures='tests/fixtures/official-catalog/';
export const sha=value=>createHash('sha256').update(value).digest('hex');
export function keys(){
 const {publicKey,privateKey}=generateKeyPairSync('ec',{namedCurve:'prime256v1'});
 return {
  privateKey,spki:publicKey.export({format:'der',type:'spki'}).toString('base64'),
  sign:(domain,data)=>sign('sha256',Buffer.from(domain+'\n'+JSON.stringify(data)),
   {key:privateKey,dsaEncoding:'ieee-p1363'}).toString('base64')
 };
}
export function issuer(purpose,name){
 const file='src/plugins/plugin-'+name+'-root.js';
 if(existsSync(file))throw Error('An existing root may not be replaced');
 const root=keys(),key=keys();
 const issued=Date.now()-60000,expires=issued+30*86400000;
 const delegation={purpose,key:key.spki,issued,expires};
 const certificate=root.sign('ofcatalog-key/1',delegation);
 writeFileSync(file,"// Disposable preview root\nexport const "+name+"Root=\n '"+root.spki+"';\n",{flag:'wx'});
 return (sequence,entries,suspensions=[])=>{
  const payload={format:'ofcatalog/1',sequence,issued,expires,entries,suspensions};
  const signature=key.sign('ofcatalog/1',payload);
  return JSON.stringify({delegation,certificate,payload,signature});
 };
}
export async function example(key,publisher,slug,version,name,dir,extra=false){
 mkdirSync(dir,{recursive:true});
 const actions=[{id:'show',name,version:1,entry:'main.js',input:'none',output:'message',scopes:[],requires:['js'],optional:false}];
 const author=publisher.startsWith('io.github.gitalexcampos.')?'Oficina CAM':'Workshop Demo';
 const m={id:publisher+'.'+slug,publisher,author,name,version,sdk:{min:1,max:1},editions:['web','desktop'],
  dependencies:[],capabilities:extra?['ribbon','workbench']:['ribbon'],files:['main.js'],actions,
  contributions:{ribbon:[{id:'demo',name,placement:'button',target:'inspect',priority:17,actions:['show']}],
   workbenches:[],operations:[],importers:[],modules:[]}};
 writeFileSync(dir+'/manifest.json',JSON.stringify(m,null,2));
 const text=name+' '+version+' · 1 in = 25.4 mm';
 writeFileSync(dir+'/main.js','function run(){return {kind:"message",text:'+JSON.stringify(text)+'};}\n');
 const {raw,report}=await pack(dir+'/manifest.json',key.privateKey);
 const file=slug+'-'+version+'.ofplugin';
 writeFileSync(dir+'/'+file,raw);
 const {fingerprint,identity}=report;
 return {manifest:JSON.parse(raw).manifest,fingerprint,identity,bytes:Buffer.byteLength(raw),sha256:sha(raw),file};
}
if(import.meta.main){
 const signer=issuer('community-free','community');
 const author=keys();
 const official=JSON.parse(readFileSync('tests/fixtures/official-catalog/index.json')).payload.entries[0];
 const dir=fixtures+'developer/';
 const rows=[];
 for(const n of [0,1,2]){
  const entry=await example(author,'org.example.workshop','inch','1.0.'+n,'Inch demo',dir+n,n===1);
  const revision=createHash('sha1').update('local fixture '+entry.sha256).digest('hex');
  rows.push({...entry,kind:'community',minApp:'0.100.2',repository:'workshop-demo/inch',revision,
   description:'1 in = 25.4 mm',license:'MIT'});
 }
 await example(author,'org.example.workshop','other','1.0.0','Other',dir+'other');
 const [a,b]=rows;
 const save=(file,text)=>writeFileSync(fixtures+file+'.json',text);
 save('community-first',signer(10,[official,a]));
 save('community',signer(11,[official,b]));
 save('community-withdrawn',signer(12,[official]));
 save('community-blocked',signer(13,[official],[a.manifest.publisher]));
 save('community-bad',signer(14,[{...a,repository:'owner/../x'}]));
 save('community-duplicate',signer(15,[a,b]));
 save('community-fake',signer(16,[{...a,fingerprint:official.fingerprint}]));
}
