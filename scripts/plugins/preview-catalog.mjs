// Generate an isolated set of review fixtures. Never rotate an existing installation root.
import {createHash,generateKeyPairSync,sign} from 'node:crypto';
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs';

function pair(){
 const {privateKey,publicKey}=generateKeyPairSync('ec',{namedCurve:'prime256v1'});
 return {
  spki:publicKey.export({format:'der',type:'spki'}).toString('base64'),
  sign:(purpose,value)=>sign('sha256',Buffer.from(purpose+'\n'+JSON.stringify(value)),
   {key:privateKey,dsaEncoding:'ieee-p1363'}).toString('base64')
 };
}
const sha=data=>createHash('sha256').update(data).digest('hex');
const rootFile='src/plugins/plugin-directory-root.js';
if(existsSync(rootFile))throw Error('Preview root already exists');
const fixtures='tests/fixtures/official-catalog/';
mkdirSync(fixtures,{recursive:true});
const root=pair(),issuer=pair();
const issued=Date.now()-3600000,expires=issued+30*86400000;
const delegation={purpose:'official-free',key:issuer.spki,issued,expires};
const certificate=root.sign('ofcatalog-key/1',delegation);
function entry(version){
 const file='Oficina-Setup-Sheet-'+version+'.ofplugin';
 const raw=readFileSync('plugins/official/setup-sheet/'+file);
 const {manifest,publicKey}=JSON.parse(raw);
 return {manifest,fingerprint:sha(Buffer.from(publicKey,'base64')),identity:sha('ofplugin/1\n'+JSON.stringify(manifest)),
  sha256:sha(raw),bytes:raw.length,minApp:'0.100.2',revision:'preview',file};
}
function issue(name,sequence,entries,suspensions=[]){
 const payload={format:'ofcatalog/1',sequence,issued,expires,entries,suspensions};
 const signature=issuer.sign('ofcatalog/1',payload);
 const directory=fixtures;
 writeFileSync(directory+name+'.json',JSON.stringify({delegation,certificate,payload,signature}),{flag:'wx'});
}
const a=entry('1.0.0'),b=entry('1.0.1');
issue('first',1,[a]);
issue('index',2,[b]);
issue('fork',2,[a]);
issue('blocked',3,[],[b.manifest.id+'@1.0.1']);
issue('withdrawn',4,[]);
issue('suspended',5,[],[b.manifest.id]);
issue('revoked',6,[],[b.manifest.publisher]);
issue('restored',7,[b]);
issue('newer',8,[{...b,minApp:'99.0.0'}]);
issue('unsupported',9,[{...b,manifest:{...b.manifest,editions:['desktop']}}]);
writeFileSync(rootFile,"// Isolated preview. No signing keys in the distribution.\nexport const directoryRoot=\n '"+root.spki+"';\n",{flag:'wx'});
