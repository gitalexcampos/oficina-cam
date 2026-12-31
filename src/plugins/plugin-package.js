// ofplugin/1 has no archive extractor. Every byte belongs to one bounded,
// regular file in a virtual namespace. Package strings never become host URLs.
export const PACKAGE_LIMIT=3*1024*1024;
const encoder=new TextEncoder(), decoder=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true});
const scopes=['project.read','project.open','network.https','storage.private','credentials.secure','browser.external'];
const capabilities=['js','wasm','workbench','importer','ribbon','geometry','native','xyz','rotary.native','rotary.indexed','rotary.cylinder',...scopes];
const languages=['pt','en','es','de','it','fr','ru','tr'];
const identifier=/^[a-z][a-z0-9-]{0,39}$/;
const digest=/^[a-f0-9]{64}$/;
const qualified=/^[a-z][a-z0-9-]{0,39}(?:\.[a-z][a-z0-9-]{0,39}){1,5}$/;

export function check(value,code='manifest'){
 if(!value)throw Error(code);
}
export function shape(item,required,optional=[]){
 check(item&&typeof item==='object'&&!Array.isArray(item)&&Object.getPrototypeOf(item)===Object.prototype);
 check(required.every(key=>Object.hasOwn(item,key))&&Object.keys(item).every(key=>required.includes(key)||optional.includes(key)));
}
function match(value,pattern){check(typeof value==='string'&&pattern.test(value));}
function label(value){
 check(typeof value==='string'&&value.length<=96&&value.trim()!==''&&!/[\p{Cc}\p{Cf}\p{Cs}\p{Zl}\p{Zp}<>]/u.test(value));
}
function count(value,max,min=1){check(Number.isSafeInteger(value)&&value>=min&&value<=max);}
function list(items,max,min=0){check(Array.isArray(items));count(items.length,max,min);return items;}
function unique(items){check(new Set(items).size===items.length);return items;}
function choices(items,allowed,min=0){
 unique(list(items,allowed.length,min));check(items.every(item=>allowed.includes(item)));
}
export function versionParts(value){
 match(value,/^(?:0|[1-9]\d{0,5})\.(?:0|[1-9]\d{0,5})\.(?:0|[1-9]\d{0,5})$/);
 return value.split('.').map(Number);
}
export function compareVersion(a,b){
 const x=versionParts(a),y=versionParts(b);
 return x[0]-y[0]||x[1]-y[1]||x[2]-y[2];
}
export function checkPublisher(value){
 match(value,qualified);
 check(!/^(?:native|host|oficina|oficinacam|com\.alexcampos\.oficinacam)(?:\.|$)/.test(value));
}
export function checkIdentity(id,publisher){
 checkPublisher(publisher);match(id,qualified);
 check(id.startsWith(publisher+'.')&&identifier.test(id.slice(publisher.length+1)));
}
export function pathType(path){
 match(path,/^(?:[a-z0-9][a-z0-9_-]{0,39}\/){0,4}[a-z0-9][a-z0-9_-]{0,39}\.(js|wasm|png|json)$/);
 check(!/(^|\/)(?:aux|con|prn|nul|com\d|lpt\d)(?:\.|\/)/.test(path));
 return path.split('.').at(-1);
}
function validateInventory(files){
 const types=new Map();
 let total=0;
 for(const file of list(files,48,1)){
  shape(file,['path','size','sha256']);count(file.size,2*1024*1024);match(file.sha256,digest);
  check(!types.has(file.path));types.set(file.path,pathType(file.path));
  total+=file.size;check(total<=2*1024*1024,'limit');
 }
 return types;
}
function checkFile(type,bytes){
 if(type==='wasm'){
  check([0,97,115,109,1,0,0,0].every((n,i)=>bytes[i]===n),'file');
 }else if(type==='png'){
  check(bytes.length>=33&&bytes.length<=65536&&[137,80,78,71,13,10,26,10,0,0,0,13,73,72,68,82].every((n,i)=>bytes[i]===n),'file');
  const view=new DataView(bytes.buffer,bytes.byteOffset);
  count(view.getUint32(16),256);count(view.getUint32(20),256);
 }else{
  const text=decoder.decode(bytes);
  check(!text.includes('\0'),'file');
  if(type==='json'){
   count(bytes.length,32768);
   const translations=JSON.parse(text);
   check(translations&&Object.getPrototypeOf(translations)===Object.prototype&&JSON.stringify(translations)===text);
   for(const [key,value] of Object.entries(translations)){match(key,identifier);label(value);}
  }
 }
}
function checkSchema(value){
 check(['none','message','selection','files','geometry','operation','project','bytes','cuts','measurements','layers','region','faces','cylinder'].includes(value));
}
// The host owns layout, controls and navigation. Sections contain labels only.
function validateSections(sections){
 let left=256;
 function cell(text){check(--left>=0);label(text);}
 function tree(items,depth){
  check(depth<=4);
  for(const item of list(items,32,1)){
   shape(item,['name'],['children']);cell(item.name);
   if('children' in item)tree(item.children,depth+1);
  }
 }
 for(const section of list(sections,8)){
  const table=section.type==='table';
  shape(section,['type','name',...(table?['columns','rows']:['items'])]);label(section.name);
  if(table){
   const n=list(section.columns,8,1).length;
   section.columns.forEach(cell);
   for(const row of list(section.rows,32,1))list(row,n,n).forEach(cell);
  }else if(section.type==='tree')tree(section.items,1);
  else{check(section.type==='list');list(section.items,32,1).forEach(cell);}
 }
}
// Connector actions describe one conditional object. Only a separate
// scope-free policy entry runs in QuickJS. No URL, header or method is ever
// accepted from its output.
function connector(a,m,edition){
 const c=a.connector;
 shape(c,['purpose','policy'],['client']);
 check(['open','save'].includes(c.purpose)&&a.origins?.length===1&&a.input==='message'&&a.output==='message'&&!a.fields);
 const host=new URL(a.origins[0]).hostname;
 check(a.origins[0]==='https://'+host&&/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(host));
 check(!/\.(localhost|local|internal|home|lan|arpa|onion|invalid)$/.test(host));
 const policy=m.actions.find(p=>p.id===c.policy);
 check(policy&&policy.entry===a.entry&&policy.input==='message'&&policy.output==='message'&&
  !policy.connector&&!policy.scopes.length&&!policy.helpers&&!policy.fields&&policy.requires.length===1&&policy.requires[0]==='js');
 const needs=[c.purpose==='save'?'project.read':'project.open','network.https','storage.private'];
 if('client' in c){
  match(c.client,/^[a-zA-Z0-9_-]{1,64}$/);needs.push('credentials.secure','browser.external');
 }
 check(a.scopes.length===needs.length&&needs.every(s=>a.scopes.includes(s)));
 if(a.helpers){
  const [h]=a.helpers,mod=m.contributions.modules.find(v=>v.id===h.module),fn=mod.functions.find(v=>v.id===h.function);
  check(a.helpers.length===1&&h.required&&fn.id===(c.purpose==='save'?'pack':'unpack')&&
   fn.input==='bytes'&&fn.output==='bytes'&&mod.memoryPages<=16&&
   fn.maxInput<=131072&&fn.maxOutput<=131072);
 }
 return !c.client||edition==='web';
}
function validateManifest(m,edition,available){
 shape(m,['id','publisher','author','name','version','sdk','editions','dependencies','capabilities','files','actions','contributions'],['translations','icon']);
 checkIdentity(m.id,m.publisher);label(m.author);label(m.name);versionParts(m.version);
 shape(m.sdk,['min','max']);count(m.sdk.min,65535);count(m.sdk.max,65535);
 choices(m.editions,['web','desktop'],1);
 const reportSDK=m.sdk.min===2;
 check(m.editions.includes(edition)&&m.sdk.min<=2&&m.sdk.max>=m.sdk.min,'compatibility');
 // SDK 1 resolves dependencies only within the signed inventory.
 list(m.dependencies,0);
 const readSetup=reportScope;
 choices(m.capabilities,reportSDK?[...capabilities,readSetup]:capabilities);
 if(reportSDK){
  check(m.capabilities.includes(readSetup)&&m.capabilities.includes('js'),'compatibility');
  check(m.capabilities.every(k=>['js','ribbon','workbench',readSetup].includes(k)));
 }
 check(m.capabilities.every(item=>available.has(item)),'compatibility');
 const files=validateInventory(m.files),used=new Set(),ids=new Set(),actions=new Map(),modules=new Map(),unavailable=[];
 function file(path,type){check(files.get(path)===type);used.add(path);}
 function add(item,required,optional=[]){
  shape(item,['id',...required],optional);match(item.id,identifier);
  check(!ids.has(item.id));ids.add(item.id);
  if(Object.hasOwn(item,'name'))label(item.name);
  if(Object.hasOwn(item,'icon'))file(item.icon,'png');
 }
 if('icon' in m)file(m.icon,'png');
 if('translations' in m){
  shape(m.translations,[],reportSDK?[...languages,'pl','zh-TW']:languages);
  for(const path of Object.values(m.translations))file(path,'json');
 }
 const c=m.contributions;
 shape(c,['workbenches','ribbon','importers','operations','modules']);
 if(reportSDK)check(!c.importers.length&&!c.operations.length&&!c.modules.length);
 for(const mod of list(c.modules,12)){
  add(mod,['path','version','abi','memoryPages','functions']);
  file(mod.path,'wasm');versionParts(mod.version);
  check(['helper/1','planner/1'].includes(mod.abi));count(mod.memoryPages,1024);
  check(!modules.has(mod.path));modules.set(mod.path,mod);
  for(const fn of list(mod.functions,32,1)){
   shape(fn,['id','input','output','maxInput','maxOutput']);
   match(fn.id,identifier);checkSchema(fn.input);checkSchema(fn.output);
   count(fn.maxInput,16*1024*1024);count(fn.maxOutput,32*1024*1024);
  }
  unique(mod.functions.map(fn=>fn.id));
 }
 for(const a of list(m.actions,64,1)){
  add(a,['name','version','entry','input','output','scopes','requires','optional'],['icon','helpers','origins','fields','connector']);
  check(a.version===1&&typeof a.optional==='boolean');
  if(reportSDK){
   check(a.input==='setup-summary'&&a.output==='setup-report'&&!a.optional);
   check(!('connector' in a||'helpers' in a||'fields' in a||'origins' in a));
   check(files.get(a.entry)==='js');
   choices(a.scopes,[readSetup],1);
   choices(a.requires,['js'],1);
  }else{
   checkSchema(a.input);
   checkSchema(a.output);
  }
  if('fields' in a){
   check(a.input==='message'&&a.output==='message');
   unique(list(a.fields,8,1).map(field=>{
    shape(field,['id','name','type'],field.type==='select'?['options']:[]);
    match(field.id,identifier);label(field.name);
    check(['text','number','checkbox','select'].includes(field.type));
    if(field.type==='select')unique(list(field.options,16,1)).forEach(label);
    return field.id;
   }));
  }
  if(!reportSDK){
   choices(a.scopes,scopes);
   choices(a.requires,capabilities);
  }
  const type=files.get(a.entry);
  check(type==='js'||(type==='wasm'&&modules.get(a.entry)?.abi==='planner/1'));file(a.entry,type);
  const needsOrigin=a.scopes.some(scope=>['network.https','browser.external'].includes(scope));
  check(needsOrigin===('origins' in a));
  if(needsOrigin)for(const origin of unique(list(a.origins,8,1))){
   check(typeof origin==='string'&&origin.length<=200&&origin.startsWith('https://')&&new URL(origin).origin===origin);
  }
  if('helpers' in a){
   check(type==='js');
   for(const helper of list(a.helpers,24,1)){
    shape(helper,['module','function','required']);
    const mod=c.modules.find(item=>item.id===helper.module);
    check(mod?.abi==='helper/1'&&mod.functions.some(fn=>fn.id===helper.function)&&typeof helper.required==='boolean');
   }
   unique(a.helpers.map(h=>h.module+'.'+h.function));
  }
  const object='connector' in a,compatible=!object||connector(a,m,edition);
  const needs=[type,...a.requires,...(object?[]:a.scopes)];
  if(a.helpers?.some(h=>h.required))needs.push('wasm');
  // Rotary grants select a signed operation strategy, never a generic
  // action dependency. Old optional actions requiring them stay inactive.
  if(!compatible||!needs.every(item=>available.has(item)&&!item.startsWith('rotary.'))){
   check(a.optional,'compatibility');unavailable.push(a.id);
  }
  actions.set(a.id,a);
 }
 function action(id){check(actions.has(id));return actions.get(id);}
 function references(items){unique(list(items,32,1)).forEach(action);}
 for(const w of list(c.workbenches,8)){
  add(w,['name','actions'],['icon','sections']);references(w.actions);
  if('sections' in w)validateSections(w.sections);
 }
 for(const r of list(c.ribbon,64)){
  add(r,['name','placement','target','priority','actions'],['icon']);
  references(r.actions);count(r.priority,10000,0);
  check(['button','menu','group','split'].includes(r.placement));
  if(r.placement==='menu')check(['project.open','project.save'].includes(r.target));
  else check(['project','model','operations','inspect','tools'].includes(r.target)||c.workbenches.some(w=>w.id===r.target));
  if(['button','menu'].includes(r.placement))check(r.actions.length===1);
  if(r.placement==='split')check(r.actions.length>=2);
 }
 for(const imp of list(c.importers,16)){
  add(imp,['name','action','files','maxBytes']);
  check(action(imp.action).input==='files');count(imp.maxBytes,16*1024*1024);
  for(const f of list(imp.files,16,1)){
   shape(f,['role','extensions','maxBytes']);match(f.role,identifier);count(f.maxBytes,imp.maxBytes);
   for(const ext of unique(list(f.extensions,8,1)))match(ext,/^\.[a-z0-9]{1,10}$/);
  }
  unique(imp.files.map(f=>f.role));
 }
 // Only local workbench commands may propose vector input or a native
 // editor. Keep these adapters separate from scoped actions and planners.
 for(const a of m.actions){
  const importer=a.input==='files'&&a.output==='geometry';
  if(!importer&&!(a.input==='none'&&a.output==='operation'))continue;
  const caps=importer?['workbench','importer','geometry']:['workbench','native'];
  check(caps.every(key=>m.capabilities.includes(key))&&!a.scopes.length&&files.get(a.entry)==='js'&&
   a.requires.includes('js')&&a.requires.every(item=>item==='js'||item==='wasm'));
  // Reuse the per-action helper grants above. A vector command cannot
  // request a planner or a helper producing candidate toolpaths.
  for(const grant of a.helpers??[]){
   const fn=c.modules.find(mod=>mod.id===grant.module).functions.find(fn=>fn.id===grant.function);
   check(['bytes','measurements','region'].includes(fn.input)&&['bytes','measurements','region'].includes(fn.output));
  }
  const benches=c.workbenches.filter(w=>w.actions.includes(a.id));
  check(benches.length&&c.ribbon.every(r=>!r.actions.includes(a.id)||benches.some(w=>w.id===r.target)));
  if(importer){
   const rules=c.importers.filter(i=>i.action===a.id);
   check(rules.length===1&&rules[0].maxBytes<=3072);
   unique(rules[0].files.flatMap(f=>f.extensions));
  }
 }
 for(const op of list(c.operations,24)){
  add(op,['name','action','schema','algorithm','mode','family','mounts','unit','maxPoints'],['strategy']);
  const a=action(op.action);
  const editor=op.family==='rotary.native';
  check(a.scopes.length===0&&a.output===(editor?'message':'cuts')&&op.schema===1&&op.unit==='mm');
  versionParts(op.algorithm);count(op.maxPoints,500000);
  check(['xyz','rotary.indexed','rotary.cylinder','rotary.native'].includes(op.family));
  const xyz=op.family==='xyz';
  check(op.mode===(xyz?'xyz':'rotary')&&a.input===(xyz?'region':editor?'none':op.family==='rotary.indexed'?'faces':'cylinder'));
  choices(op.mounts,xyz?[]:['A/X','B/Y'],xyz?0:1);
  if(editor)check('strategy' in op);
  if(!xyz&&'strategy' in op)check(m.capabilities.includes('ribbon')&&c.ribbon.some(r=>r.actions.includes(a.id)));
  if('strategy' in op){
   const s=op.strategy;
   check(m.capabilities.includes(op.family)&&
    c.operations.filter(o=>o.action===op.action).length===1&&
    a.requires.includes(files.get(a.entry))&&a.requires.every(k=>['js','wasm'].includes(k))&&
    c.ribbon.every(r=>!r.actions.includes(a.id)||r.target==='operations')&&
    !c.workbenches.some(w=>w.actions.includes(a.id)));
   if(editor){
    shape(s,['kind']);
    check(s.kind==='native-editor/1'&&op.maxPoints===1&&files.get(a.entry)==='js'&&!a.helpers);
    continue;
   }
   shape(s,['kind','compensation','parameters']);
   const indexed=op.family==='rotary.indexed';
   check(s.kind===(xyz?'orthogonal-raster/1':indexed?'indexed-flutes/1':'cylinder-band/1')&&
    s.compensation==='tool-center/1'&&op.maxPoints>=(xyz?8:indexed?12:5)&&op.maxPoints<=96);
   shape(s.parameters,['depth',xyz?'pitch':'span']);
   for(const value of Object.values(s.parameters)){
    shape(value,['unit','min','max','initial']);
    check(value.unit==='mm'&&[value.min,value.initial,value.max].every(n=>Number.isFinite(n)&&n>=.01&&n<=50)&&
     value.min<=value.initial&&value.initial<=value.max);
   }
   for(const grant of a.helpers??[]){
    const fn=c.modules.find(mod=>mod.id===grant.module).functions.find(fn=>fn.id===grant.function);
    check(grant.required&&fn.input===a.input&&fn.output==='cuts');
   }
  }
  if(files.get(a.entry)==='wasm'){
   const mod=modules.get(a.entry);
   check(mod.functions.length===1&&mod.functions[0].input===a.input&&mod.functions[0].output===a.output);
  }
 }
 for(const cap of m.capabilities)if(cap.startsWith('rotary.'))
  check(c.operations.some(op=>op.family===cap&&op.strategy));
 check(m.actions.every(a=>(files.get(a.entry)!=='wasm'&&a.output!=='cuts')||c.operations.some(op=>op.action===a.id)));
 check(used.size===files.size);
 return {files,unavailable};
}
export function decode(value,max){
 check(typeof value==='string'&&value.length<=4*Math.ceil(max/3),'limit');
 const raw=atob(value);check(raw.length<=max&&btoa(raw)===value,'file');
 const bytes=new Uint8Array(raw.length);
 for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
 return bytes;
}
export async function hash(bytes){
 const result=new Uint8Array(await crypto.subtle.digest('SHA-256',bytes));
 return Array.from(result,n=>n.toString(16).padStart(2,'0')).join('');
}
// Recognition of a schema does not grant the capability. The host adds
// operational capabilities only as their mediators become available.
const reportScope='setup.summary.read';
function hostFeatures(){
 return new Set(['js','ribbon','workbench','importer','geometry','native','xyz',
  'rotary.indexed','rotary.cylinder','rotary.native',reportScope,...(typeof WebAssembly==='object'?['wasm']:[])]);
}
export function catalogCompatibility(manifest,edition){
 const {unavailable}=validateManifest(manifest,edition,hostFeatures());
 check(manifest.actions.length>unavailable.length,'compatibility');
 return unavailable;
}
export async function verifyPackage(raw,edition,available=hostFeatures()){
 check(typeof raw==='string'&&raw.length<=PACKAGE_LIMIT,'limit');
 const wireBytes=encoder.encode(raw).length;
 check(wireBytes<=PACKAGE_LIMIT,'limit');
 const p=JSON.parse(raw);
 shape(p,['format','manifest','publicKey','signature','files']);
 // A unique wire representation rejects duplicate or escaped object keys.
 check(p.format==='ofplugin/1'&&JSON.stringify(p)===raw,'format');
 const signed=encoder.encode('ofplugin/1\n'+JSON.stringify(p.manifest));
 check(signed.length<=128*1024,'limit');
 const {files,unavailable}=validateManifest(p.manifest,edition,available);
 const spki=decode(p.publicKey,91),signature=decode(p.signature,64);
 check(spki.length===91&&signature.length===64,'signature');
 const key=await crypto.subtle.importKey('spki',spki,{name:'ECDSA',namedCurve:'P-256'},true,['verify']);
 const normalized=new Uint8Array(await crypto.subtle.exportKey('spki',key));
 check(normalized.length===spki.length&&normalized.every((n,i)=>n===spki[i]),'signature');
 check(await crypto.subtle.verify({name:'ECDSA',hash:'SHA-256'},key,signature,signed),'signature');
 list(p.files,files.size,files.size);
 const icons=new Map(),translations=new Map();
 for(const [index,f] of p.files.entries()){
  shape(f,['path','data']);
  const declared=p.manifest.files[index];
  check(f.path===declared.path,'file');
  const bytes=decode(f.data,declared.size);
  check(bytes.length===declared.size&&await hash(bytes)===declared.sha256,'file');
  checkFile(files.get(f.path),bytes);
  if(files.get(f.path)==='png')icons.set(f.path,f.data);
  if(files.get(f.path)==='json'){
   const labels=JSON.parse(decoder.decode(bytes));
   for(const [language,path] of Object.entries(p.manifest.translations))if(path===f.path)translations.set(language,labels);
  }
 }
 return {manifest:p.manifest,fingerprint:await hash(spki),identity:await hash(signed),unavailable,wireBytes,
  icons:Object.fromEntries(icons),translations:Object.fromEntries(translations)};
}
