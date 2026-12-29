import {changeProfileOption,genericProfile,validateProfile} from './custom-profiles.js';

// Only the explicitly invoked import, sample and output actions can start a
// guest. Project/library validation is data-only, including in the desktop.
const sourceLimit=512*1024;
const invalid=why=>{throw Error('CPS · '+why);};
function checkSource(source){
 if(typeof source!=='string'||!source.trim()||source.length>sourceLimit||new TextEncoder().encode(source).length>sourceLimit||
    /[\0\ufffd]/.test(source))invalid('UTF-8 · 512 KiB');
}
function text(s,size){
 if(typeof s!=='string'||s.length>size||/[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(s))invalid('invalid text');
 return s;
}
function checkKeys(object,allowed){
 if(!object||typeof object!=='object'||Array.isArray(object)||Object.keys(object).some(k=>!allowed.includes(k)))invalid('invalid fields');
}
// These presets request CPS properties (never patch script source). A name
// can suggest a preset, but never substitutes for the independent NC check.
export function cpsDialectSettings(dialect){
 const common={safePositionMethod:'clearanceHeight'};
 switch(dialect){
  case 'grbl':return {...common,splitFile:'none',useM06:false,useToolCall:true,separateWordsWithSpace:true};
  case 'estlcam':return {...common,splitFile:'none',useM06:false,separateWordsWithSpace:true};
  case 'uccnc':return {...common,fourthAxis:'none',useToolCall:true,useSmoothing:false,useInverseTime:false,useParametricFeed:false};
  case 'mach3mill':return {...common,fourthAxis:'none',useM06:true,optionalStop:false,preloadTool:false,useRadius:false,
    useSubroutines:'none',useFilesForSubprograms:false,dwellInSeconds:true};
  default:return {};
 }
}
export function matchesSettings(properties,dialect){
 return Object.entries(cpsDialectSettings(dialect)).every(([id,value])=>{
  const prop=properties.find(p=>p.id===id);
  return prop?.type==='enum'?prop.values?.some(item=>item.id===value):prop?.type===typeof value;
 });
}
// Only a declared, typed option can be bound to the export panel. Labels,
// post names and arbitrary properties are not evidence of this capability.
export function cpsSafeRetractMethods(profile){
 const data=profile?.cps,prop=data?.properties?.find(p=>p.id==='safePositionMethod');
 if(prop?.type!=='enum'||!Array.isArray(prop.values))return [];
 // The reference GRBL post overrides its Z method to G28 even when G53
 // is requested. Mach3 does not guarantee axis-isolated G28 on all builds.
 const methods=data.dialect==='grbl'?['clearanceHeight','G28']:
  data.dialect==='estlcam'?['clearanceHeight']:data.dialect?['clearanceHeight','G53']:['clearanceHeight','G53','G28'];
 return methods.filter(method=>prop.values.some(v=>v.id===method));
}
export function cpsRetractProfile(profile,method){
 if(method===undefined)return profile;
 // Only a transient run can request a machine return. Saved preset state
 // and the post's source stay immutable.
 if(method!=='clearanceHeight'&&(!profile.cps.dialect||!['G28','G53'].includes(method)))invalid('machine-coordinate retract plane');
 if(!cpsSafeRetractMethods(profile).includes(method))invalid('safePositionMethod · '+method);
 const temporary=structuredClone(profile);
 temporary.cps.values.safePositionMethod=method;
 return temporary;
}
export function configureCpsDialect(profile,dialect){
 if(!profile.cps||!['strict','grbl','estlcam','uccnc','mach3mill'].includes(dialect))invalid('XYZ profile settings');
 const p=structuredClone(profile),data=p.cps,strict=dialect==='strict',est=dialect==='estlcam',table=dialect==='mach3mill'||dialect==='uccnc';
 if(!matchesSettings(data.properties,dialect))invalid('XYZ profile settings');
 for(const key of Object.keys(cpsDialectSettings(data.dialect))){
  const prop=data.properties.find(o=>o.id===key);
  if(prop)data.values[key]=prop.value;
 }
 if(strict)delete data.dialect;
 else data.dialect=dialect;
 Object.assign(data.values,cpsDialectSettings(dialect));
 Object.assign(p,{indexed:false,simultaneous:false,inverseTime:false,arcs:false,helical:false,fullCircles:false,
  maxSweep:dialect==='uccnc'?90:180,exact:strict||table,continuous:true,dwellUnit:dialect==='uccnc'?'ms':'s',
  lengthComp:table,lengthOffset:0,offsets:est?'G54':'G54 G55 G56 G57 G58 G59'});
 p.templates.setupChange=strict?genericProfile().templates.setupChange:'';
 return changeProfileOption(p,'toolMode',table?'automatic':'single');
}
export function validateCpsData(data,p){
 checkKeys(data,['source','properties','values','warnings','dialect','inch']);
 if(data.inch!==undefined&&typeof data.inch!=='boolean')invalid('unit');
 checkSource(data.source);
 const {dialect}=data;
 const est=dialect==='estlcam',table=dialect==='mach3mill'||dialect==='uccnc';
 if(dialect!==undefined&&(!est&&!table&&dialect!=='grbl'||p.indexed||p.simultaneous||p.inverseTime||p.helical||p.fullCircles||
   !p.continuous||p.exact!==table||p.lengthOffset!==0||p.toolMode!==(table?'automatic':'single')||
   p.dwellUnit!==(dialect==='uccnc'?'ms':'s')||est&&(p.offsets!=='G54'||p.arcs&&p.maxSweep>180)||p.templates.setupChange))invalid('XYZ profile settings');
 if(!Array.isArray(data.properties)||data.properties.length>128||!Array.isArray(data.warnings)||data.warnings.length>64)invalid('metadata limit');
 if(!p.xyz||p.arcMode!=='incremental'||!p.xy||p.xz||p.yz||p.lengthComp!==table||p.preselect||p.toolBy!=='number'||
    p.spindle!=='cw'||p.coolantMode!=='off'||p.offsets.includes('.')||[p.axisX,p.axisY,p.axisZ,p.axisA].join('')!=='XYZA'||
    !/^(nc|ngc|tap|gcode|cnc|txt|mpf|iso|eia|min|ncc)$/i.test(p.extension))invalid('unsupported profile settings');
 const entries=new Map(),properties=[];
 for(const prop of data.properties){
  checkKeys(prop,['id','title','description','type','value','values','measure']);
  const {id,type,value}=prop;
  if(typeof id!=='string'||!/^[a-zA-Z_][\w.-]{0,79}$/.test(id)||
     Object.hasOwn(Object.prototype,id)||entries.has(id))invalid('invalid property id');
  const row={id,type,title:text(prop.title,256),description:text(prop.description,2048),value};
  if(prop.measure!==undefined){
   if(type!=='number'||!['feed','spatial'].includes(prop.measure))invalid('unit');
   row.measure=prop.measure;
  }
  const scalar=v=>typeof v==='string'?text(v,1024)===v:typeof v==='boolean'||Number.isFinite(v);
  if(type==='enum'){
   if(!Array.isArray(prop.values)||!prop.values.length||prop.values.length>256)invalid(id);
   const ids=new Set();
   row.values=prop.values.map(item=>{
    checkKeys(item,['id','title']);
    if(!scalar(item.id)||ids.has(item.id))invalid(id);
    ids.add(item.id);
    return {id:item.id,title:text(item.title,256)};
   });
  }
  function valid(v){
   if(type==='enum')return row.values.some(o=>o.id===v);
   if(type==='integer')return Number.isSafeInteger(v);
   return ['number','string','boolean'].includes(type)&&typeof v===type&&scalar(v);
  }
  const current=data.values?.[id];
  if(!valid(value)||!valid(current))invalid('property · '+id);
  entries.set(id,current);
  properties.push(row);
 }
 const values=Object.fromEntries(entries);
 checkKeys(data.values,Object.keys(values));
 const cps={source:data.source,properties,values,warnings:data.warnings.map(v=>text(v,1024))};
 if(dialect){
  if(!matchesSettings(properties,dialect)||Object.entries(cpsDialectSettings(dialect)).some(([key,value])=>values[key]!==value))
   invalid('XYZ profile settings');
  cps.dialect=dialect;
 }
 // The flag enables a *trial*, never a waiver of the NC replay. No import
 // callback is run when opening a saved project. Older snapshots stay metric.
 if(data.inch===true&&canRequestInch(data.source,dialect))cps.inch=true;
 if(JSON.stringify(cps).length>1000000)invalid('metadata limit');
 return cps;
}
export function freezeCpsData(data){
 for(const prop of data.properties){
  if(prop.values){prop.values.forEach(Object.freeze);Object.freeze(prop.values);}
  Object.freeze(prop);
 }
 Object.freeze(data.properties);Object.freeze(data.warnings);Object.freeze(data.values);Object.freeze(data);
}

// CLI users can explicitly initialize the synchronous engine once. In the
// UI every job gets its own worker and its own WebAssembly instance.
let cli,loading;
const commandLine=()=>typeof window==='undefined'&&typeof process!=='undefined'&&!!process.versions?.node;
export async function prepareCps(){
 if(commandLine()){
  const path='./cps-vm.js';
  loading??=import(path).then(async m=>{await m.loadCpsVM();cli=m;});
  await loading;
 }else if(typeof Worker==='undefined'||typeof WebAssembly==='undefined')invalid('WebAssembly worker unavailable');
}
export function runCpsLocal(task){
 if(!commandLine()||!cli)invalid('use asynchronous CPS preflight');
 return cli.runCpsVM(task);
}
export async function runCpsSandbox(task,signal){
 await prepareCps();
 signal?.throwIfAborted();
 if(commandLine())return runCpsLocal(task);
 const payload=document.getElementById('oficina-cps-worker');
 const url=payload?URL.createObjectURL(new Blob([payload.textContent],{type:'text/javascript'})):null;
 let worker,timer,abort;
 try{
  worker=new Worker(url||'./cps-worker.js');
  return await new Promise((resolve,reject)=>{
   abort=()=>reject(signal.reason);
   signal?.addEventListener('abort',abort,{once:true});
   timer=setTimeout(()=>reject(Error('CPS · worker timeout')),task.inspect?5000:10000);
   worker.onerror=()=>reject(Error('CPS · WebAssembly worker unavailable'));
   worker.onmessage=({data})=>data.error?reject(Error(data.error)):resolve(data.result);
   worker.postMessage(task);
  });
 }finally{
  clearTimeout(timer);worker?.terminate();
  if(abort)signal?.removeEventListener('abort',abort);
  if(url)URL.revokeObjectURL(url);
 }
}
function canRequestInch(source,dialect){
 // Estlcam 44253 prints a comment, UCCNC 44253 relies on machine state.
 // Neither selects the unit. Reject these profiles rather than inserting G20.
 return dialect!=='estlcam'&&dialect!=='uccnc'&&/\b(?:unit|getOutputUnit)\b/.test(source)&&/\b(?:MM|IN)\b/.test(source);
}
export async function importCpsProfile(source,filename='Post.cps'){
 checkSource(source);
 const meta=await runCpsSandbox({source,inspect:true,config:{sections:[],values:{}}});
 if(!Array.isArray(meta?.handlers)||!Array.isArray(meta.properties))invalid('invalid metadata');
 for(const key of ['onOpen','onSection','onRapid','onLinear','onClose'])if(!meta.handlers.includes(key))invalid('missing '+key+'()');
 const name=(text(meta.description,4096).trim()||filename.split(/[\\/]/).pop().replace(/\.cps$/i,'')||'CPS').replace(/\s+/g,' ').slice(0,110);
 const props=meta.properties,values=Object.fromEntries(props.map(o=>[o.id,o.value]));
 const base=validateProfile({...genericProfile(),name,manufacturer:text(meta.vendor,1024).replace(/\s+/g,' ').slice(0,120),
  extension:meta.extension||'nc',spinDelay:0,arcs:meta.handlers.includes('onCircular'),
  cps:{source,properties:props,values,warnings:meta.warnings}});
 // Apply a creation default only. Stored .ofpost and .ofcam revisions keep
 // their selected values, and the property metadata retains the CPS default.
 if(cpsSafeRetractMethods(base).includes('clearanceHeight'))base.cps.values.safePositionMethod='clearanceHeight';
 const dialect=name.toLowerCase();
 const result=['estlcam','uccnc','mach3mill','grbl'].includes(dialect)&&matchesSettings(props,dialect)
  ?validateProfile(configureCpsDialect(base,dialect)):base;
 if(canRequestInch(source,result.cps.dialect)){
  try{
   const alternate=await runCpsSandbox({source,inspect:true,config:{outputUnit:'in',sections:[],values:{}}});
   const signature=rows=>JSON.stringify(rows.map(({id,type,measure,values})=>[id,type,measure,values?.map(o=>o.id)]));
   if(alternate.extension===meta.extension&&meta.handlers.every(name=>alternate.handlers.includes(name))&&
      signature(meta.properties)===signature(alternate.properties))result.cps.inch=true;
  }catch{/* A post may reject inches explicitly. Keep its working metric profile. */}
 }
 return result;
}
