// Public index policy. Only the host can select a publisher or a transport.
import {check,shape,decode,hash,versionParts,compareVersion,catalogCompatibility,PACKAGE_LIMIT} from './plugin-package.js';
import {previewPin} from './plugin-official.js';
import {directoryRoot} from './plugin-directory-root.js';
import {communityRoot} from './plugin-community-root.js';
import {marketRoot,paidPin} from './plugin-market-root.js';
import {checkPublisher,checkIdentity} from './plugin-package.js';

export const directoryLimit=1024*1024;
const utf8=new TextEncoder();
const bytes=value=>utf8.encode(value);
const id=previewPin.id+'.setup-sheet';
const digest=value=>typeof value==='string'&&/^[a-f0-9]{64}$/.test(value);
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
async function signed(spki,domain,data,signature){
 const key=await crypto.subtle.importKey('spki',decode(spki,91),{name:'ECDSA',namedCurve:'P-256'},false,['verify']);
 const ok=await crypto.subtle.verify({name:'ECDSA',hash:'SHA-256'},key,decode(signature,64),
  bytes(domain+'\n'+JSON.stringify(data)));
 check(ok,'signature');
}
export function repositoryPath(repository,revision,file){
 check(typeof repository==='string'&&/^[A-Za-z0-9][A-Za-z0-9-]{0,38}\/[A-Za-z0-9][A-Za-z0-9_.-]{0,99}$/.test(repository));
 check(!repository.includes('..')&&repository.toLowerCase()!=='gitalexcampos/oficina-cam');
 check(typeof revision==='string'&&/^[0-9a-f]{40}$/.test(revision));
 check(typeof file==='string'&&/^[A-Za-z0-9][A-Za-z0-9_.-]{0,95}\.ofplugin$/.test(file)&&!file.includes('..'));
 return repository+'/'+revision+'/plugins/'+file;
}
function plain(text,max=160){
 check(typeof text==='string'&&text.trim()&&text.length<=max&&!/[\p{C}<>\p{Zl}\p{Zp}]/u.test(text));
}
function externalOwner(entry){
 const m=entry.manifest;
 checkIdentity(m.id,m.publisher);
 check(!/^io\.github\.gitalexcampos\.plugins(?:\.|$)/.test(m.id)&&entry.fingerprint!==previewPin.fingerprint,'publisher');
 check(!/^oficina(?:cam)?(?:\b|\s)/i.test(m.author)&&!/^oficina(?:cam)?(?:\b|\s)/i.test(m.name),'publisher');
 plain(m.author,96);
 plain(m.name,96);
 plain(entry.description);
}
export function sellerAddress(value){
 check(typeof value==='string'&&value.length<=300&&/^https:\/\/[a-z0-9.-]+\/[a-zA-Z0-9_/-]*$/.test(value));
 const url=new URL(value);
 const host=url.hostname;
 check(url.href===value&&host.length<=253&&host.split('.').every(label=>
  /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(label)&&!label.startsWith('xn--')));
 check(/\.[a-z]{2,}$/.test(host)&&!/\.(local|localhost|internal|lan|home|arpa)$/.test(host));
 check(!/^(?:www\.)?(?:bit\.ly|t\.co|tinyurl\.com|goo\.gl|is\.gd)$/.test(host));
 return url.href;
}
export function offerPrice(entry,locale){
 const {priceMinor,currency}=entry;
 if(!('priceMinor' in entry||'currency' in entry))return '';
 check(Number.isSafeInteger(priceMinor)&&priceMinor>0&&priceMinor<=1e12);
 check(typeof currency==='string'&&Intl.supportedValuesOf('currency').includes(currency));
 const fmt=new Intl.NumberFormat(locale,{style:'currency',currency,currencyDisplay:'code'});
 return fmt.format(priceMinor/10**fmt.resolvedOptions().maximumFractionDigits);
}
export function entryShape(entry){
 const fields=['manifest','fingerprint','identity','sha256','bytes','minApp','revision','file'];
 const m=entry.manifest;
 check(digest(entry.fingerprint));
 if(entry.kind==='paid'){
  shape(entry,['manifest','fingerprint','identity','sha256','bytes','minApp','kind','buyUrl','description'],['priceMinor','currency']);
  checkIdentity(m.id,m.publisher);
  if(m.publisher===paidPin.id){
   check(entry.fingerprint===paidPin.fingerprint&&m.author==='Oficina CAM','publisher');
   plain(m.name,96);
   plain(entry.description);
  }else externalOwner(entry);
  sellerAddress(entry.buyUrl);
  offerPrice(entry,'en');
  check(!m.actions.some(a=>a.connector),'compatibility');
 }else if(entry.kind==='community'){
  shape(entry,[...fields,'kind','repository','description','license']);
  externalOwner(entry);
  plain(entry.license,64);
  repositoryPath(entry.repository,entry.revision,entry.file);
  check(!m.actions.some(a=>a.connector),'compatibility');
 }else{
  shape(entry,fields);
  check(m.id===id&&m.publisher===previewPin.id&&entry.fingerprint===previewPin.fingerprint);
  check(m.name==='Oficina Setup Sheet'&&m.author==='Oficina CAM');
  check(entry.file==='Oficina-Setup-Sheet-'+m.version+'.ofplugin');
  check(entry.revision==='preview'||typeof entry.revision==='string'&&/^[a-f0-9]{40}$/.test(entry.revision));
 }
 versionParts(m.version);
 versionParts(entry.minApp);
 check(digest(entry.sha256)&&digest(entry.identity)&&Number.isSafeInteger(entry.bytes)&&entry.bytes>0&&entry.bytes<=PACKAGE_LIMIT);
}
export function blocked(directory,m){
 return !!directory?.suspensions.some(key=>key===m.publisher||key===m.id||key===m.id+'@'+m.version);
}
export function compatible(entry,edition,version){
 try{
  check(compareVersion(version,entry.minApp)>=0);
  catalogCompatibility(entry.manifest,edition);
  return true;
 }catch{return false;}
}
export function fresh(index,now=Date.now()){
 check(index.issued<=now&&index.expires>now,'expired');
}
export async function verifyDirectory(raw){
 check(typeof raw==='string'&&raw.length<=directoryLimit&&bytes(raw).length<=directoryLimit,'limit');
 const envelope=JSON.parse(raw);
 shape(envelope,['delegation','certificate','payload','signature']);
 const {delegation:d,certificate,payload:p,signature}=envelope;
 check(JSON.stringify({delegation:d,certificate,payload:p,signature})===raw);
 shape(d,['purpose','key','issued','expires']);
 const root=d.purpose==='market'?marketRoot:d.purpose==='community-free'?communityRoot:directoryRoot;
 check(['market','community-free','official-free'].includes(d.purpose)&&d.key!==root);
 await signed(root,'ofcatalog-key/1',d,certificate);
 await signed(d.key,'ofcatalog/1',p,signature);
 shape(p,['format','sequence','issued','expires','entries','suspensions']);
 check(p.format==='ofcatalog/1'&&Number.isSafeInteger(p.sequence)&&p.sequence>=1);
 check([d.issued,d.expires,p.issued,p.expires].every(Number.isSafeInteger));
 check(d.issued<=p.issued&&p.issued<p.expires&&p.expires<=d.expires&&p.expires-p.issued<=30*86400000);
 check(Array.isArray(p.entries)&&p.entries.length<=32);
 check(Array.isArray(p.suspensions)&&p.suspensions.length<=256);
 check(new Set(p.suspensions).size===p.suspensions.length);
 for(const item of p.suspensions){
  check(typeof item==='string');
  const parts=item.split('@');
  check(parts.length<=2);
  checkPublisher(parts[0]);
  if(root===directoryRoot)check(parts[0]===previewPin.id||parts[0]===id);
  if(parts.length===2)versionParts(parts[1]);
 }
 const ids=new Set(),authors=new Map(),keys=new Map();
 for(const entry of p.entries){
  if(root===directoryRoot)check(entry.kind===undefined);
  if(entry.kind==='paid')check(root===marketRoot);
  if(entry.fingerprint===paidPin.fingerprint)check(entry.manifest.publisher===paidPin.id);
  entryShape(entry);
  const author=entry.manifest.publisher;
  check(!authors.has(author)||authors.get(author)===entry.fingerprint,'publisher');
  check(!keys.has(entry.fingerprint)||keys.get(entry.fingerprint)===author,'publisher');
  authors.set(author,entry.fingerprint);
  keys.set(entry.fingerprint,author);
  check(await hash(bytes('ofplugin/1\n'+JSON.stringify(entry.manifest)))===entry.identity,'signature');
  check(!ids.has(entry.manifest.id)&&!blocked(p,entry.manifest));
  ids.add(entry.manifest.id);
 }
 return p;
}
export async function matchPackage(entry,raw,verified){
 const data=bytes(raw);
 check(entry&&data.length===entry.bytes&&await hash(data)===entry.sha256,'signature');
 check(entry.fingerprint===verified.fingerprint&&entry.identity===verified.identity&&same(entry.manifest,verified.manifest),'signature');
}
export function advance(previous,current,identical){
 fresh(current);
 if(previous)check(current.sequence>previous.sequence||current.sequence===previous.sequence&&identical,'downgrade');
}
