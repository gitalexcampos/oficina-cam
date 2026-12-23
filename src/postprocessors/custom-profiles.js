import {appStorage} from '../desktop/desktop.js';
import {postProcessors} from './post-processors.js';
import {validateCpsData,freezeCpsData} from './cps-profile.js';

// Recipes contain data only. Keys never name functions or object properties
// to be evaluated. Every edit gets a new identity so an open project owns
// its exact revision even after a library change in another window.
export const CUSTOM_POST_KEY='oficina-cam.custom-posts.v1';
export const CUSTOM_POST_DEFAULTS_KEY='oficina-cam.custom-posts.defaults.v1';
const MAX_CUSTOM_POSTS=100;
const fields={
 name:'Generic XYZ',manufacturer:'',model:'',description:'',version:'1.0',extension:'nc',
 xyz:true,arcs:true,arcMode:'incremental',fullCircles:false,maxSweep:180,helical:false,
 xy:true,xz:false,yz:false,linearize:true,modal:false,repeat:true,exact:true,continuous:true,
 indexed:false,simultaneous:false,inverseTime:false,axisX:'X',axisY:'Y',axisZ:'Z',axisA:'A',
 angleDecimals:5,toolMode:'single',toolBy:'number',toolNames:'',preselect:false,lengthComp:false,lengthOffset:0,cuttingEdge:1,
 spindle:'cw',coolantMode:'off',spinDelay:1,dwellUnit:'s',positioning:'absolute',offsets:'G54 G55 G56 G57 G58 G59',
 programNumber:1001,programName:'OFICINA',lineNumbers:false,lineStart:10,lineStep:10,
 decimals:3,feedDecimals:3,leading:1,trailing:true,separator:'space',comments:'parentheses',maxLength:120
};
const defaults={
 fileStart:'',fileEnd:'',programStart:'G21 G90 G40 G49 G80',programEnd:'M30',
 operationStart:'',operationEnd:'',setupChange:'M0',beforeTool:'',toolChange:'T{tool} M6',afterTool:'',
 preselect:'T{nextTool}',compOn:'G43 H{lengthOffset} Z{safeZ}',compOff:'G49',cutStart:'',
 beforeIndex:'',index:'G1 A{a} F{feed}',afterIndex:'',
 rapid:'G0 X{x} Y{y} Z{z}',linear:'G1 X{x} Y{y} Z{z} A{a} F{feed}',ramp:'G1 X{x} Y{y} Z{z} A{a} F{feed}',
 retract:'G0 Z{z}',cw:'G2 X{x} Y{y} Z{z} I{i} J{j} K{k} F{feed}',ccw:'G3 X{x} Y{y} Z{z} I{i} J{j} K{k} F{feed}',
 dwell:'G4 P{dwell}',continuous:'G64',exact:'G61',sync:'G4 P0',feedOn:'G94',inverseOn:'G93',
 speed:'S{rpm}',spindleCW:'M3',spindleCCW:'M4',stop:'M5',flood:'M8',mist:'M7',coolantOff:'M9',
 origin:'{workOffset}',planeXY:'G17',planeXZ:'G18',planeYZ:'G19'
};
// Version 1 recipes remain metric-only, byte-for-byte, until the user opts in.
// Adapt the *template* just once in the editor. No generated NC is rewritten.
const unitSlots=['programStart','afterTool','setupChange','operationStart'];
export function profileUnitDefaults(p){
 const siemens=/(?:^|\s)G0*710(?=\s|$)/i.test(p.templates.programStart);
 return {metric:true,inch:false,mmCode:siemens?'G710':'G21',inchCode:siemens?'G700':'G20',
  inchDecimals:8,inchFeedDecimals:8,...p.units};
}
export function configureProfileUnits(p,patch){
 if(p.cps)fail('CPS');
 const original=profileUnitDefaults(p),units={...original,...patch},templates={...p.templates};
 if(!p.units){
  // Map only a known metric word in an allowed event. An ambiguous start
  // must be fixed by the author and will not pass validation or export.
  for(const key of unitSlots)templates[key]=templates[key].replace(/(^|\s)G0*(21|710)(?=\s|$)/gi,
    (match,space,code)=>'G'+code===original.mmCode?space+'{unit}':match);
  if(!templates.programStart.includes('{unit}'))templates.programStart+='\n{unit}';
 }
 return {...p,units,templates};
}
function checkedUnits(value){
 const keys=['metric','inch','mmCode','inchCode','inchDecimals','inchFeedDecimals'];
 shape(value,keys,'units');
 const {metric,inch,mmCode,inchCode,inchDecimals,inchFeedDecimals}=value;
 if(typeof metric!=='boolean'||typeof inch!=='boolean'||!(metric||inch))fail('units','selectUnit');
 if(!(mmCode==='G21'&&inchCode==='G20'||mmCode==='G710'&&inchCode==='G700'))fail('units','unitPair');
 for(const n of [inchDecimals,inchFeedDecimals])if(!Number.isInteger(n)||n<4||n>9)fail('units','4 – 9');
 return {metric,inch,mmCode,inchCode,inchDecimals,inchFeedDecimals};
}
const rootVars=['programName','programNumber'],common=[...rootVars,'rpm','tool','toolName','diameter','lengthOffset','cuttingEdge','safeZ','workOffset','operationName'];
const coords=['x','y','z'],moves=['rapid','linear','ramp','retract','cw','ccw','index'];
export const templateVariables=Object.fromEntries(Object.keys(defaults).map(key=>{
 const extra=({index:['a','feed'],rapid:[...coords,'a'],linear:[...coords,'a','feed'],ramp:[...coords,'a','feed'],
  retract:['z'],cw:[...coords,'i','j','k','radius','feed'],ccw:[...coords,'i','j','k','radius','feed'],
  dwell:['dwell'],preselect:['nextTool','nextToolName']})[key]??[];
 const frame=['fileStart','fileEnd','programStart','programEnd'].includes(key);
 const vars=frame?rootVars:moves.includes(key)?extra:[...common,...extra,...(['operationStart','beforeTool','toolChange','afterTool','operationEnd'].includes(key)?['nextTool','nextToolName']:[])];
 return [key,unitSlots.includes(key)?[...vars,'unit']:vars];
}));
export function genericProfile(){return {...fields,templates:{...defaults}};}
function toolPattern(p){
 const t=p.toolBy==='name'?'T="{toolName}"':'T{tool}';
 return p.toolMode==='manual'?t+'\nM0':t+' M6';
}
function arcPattern(p,key){return p.arcMode==='radius'?defaults[key].replace('I{i} J{j} K{k}','R{radius}'):defaults[key];}
export function changeProfileOption(p,key,value){
 if(!Object.hasOwn(fields,key))throw Error('Unknown setting');
 const q={...p,[key]:value,templates:{...p.templates}};
 if(key==='toolBy'||key==='toolMode'){
  if(p.templates.toolChange===toolPattern(p))q.templates.toolChange=toolPattern(q);
  const select=a=>a.toolBy==='name'?'T="{nextToolName}"':defaults.preselect;
  if(p.templates.preselect===select(p))q.templates.preselect=select(q);
 }
 if(key==='arcMode')for(const k of ['cw','ccw'])if(p.templates[k]===arcPattern(p,k))q.templates[k]=arcPattern(q,k);
 if(key==='simultaneous'&&value)q.inverseTime=true;
 return q;
}
const choices={arcMode:['incremental','absolute','radius'],toolMode:['single','manual','automatic'],toolBy:['number','name'],
 spindle:['cw','ccw'],coolantMode:['off','mist','flood'],dwellUnit:['s','ms'],positioning:['absolute'],
 separator:['space','none'],comments:['parentheses','semicolon','none']};
const ranges={decimals:[3,6],feedDecimals:[0,6],angleDecimals:[3,8],leading:[1,8],maxSweep:[1,360],
 lineStart:[0,99999999],lineStep:[1,100000],maxLength:[16,1024],cuttingEdge:[1,9999],lengthOffset:[0,9999],
 spinDelay:[0,600],programNumber:[1,99999999]};
function fail(key,why='invalid value'){throw Error('OFPOST · '+key+' · '+why);}
function shape(obj,keys,label){
 if(!obj||typeof obj!=='object'||Array.isArray(obj)||![Object.prototype,null].includes(Object.getPrototypeOf(obj)))fail(label);
 for(const k of Object.keys(obj))if(!keys.includes(k))fail(label+'.'+k,'unknown field');
}
export function customToolAliases(p){
 const names=new Map(),unique=new Set();
 for(const row of p.toolNames.trim().split(/\r?\n/)){
  if(!row.trim())continue;
  const m=/^\s*([1-9]\d{0,2})\s*=\s*([a-zA-Z0-9_][a-zA-Z0-9_.-]{0,47})\s*$/.exec(row);
  if(!m||names.has(+m[1])||unique.has(m[2].toUpperCase()))fail('toolNames','1=END_MILL_4');
  names.set(+m[1],m[2]);unique.add(m[2].toUpperCase());
 }
 return names;
}
function validateBlock(key,source,p){
 if(typeof source!=='string'||source.length>2048||/[^\x20-\x7e\n\r]/.test(source)||/\r(?!\n)/.test(source))fail(key);
 const text=source.replaceAll('\r\n','\n').trim();
 // No arbitrary expressions, executable macros, escape sequences, comments
 // hiding motion words, file access or substituted instructions.
 if(/[<>\\\x60#$\[\]]|(?:javascript|function|eval|import|require|exec|while|goto|call|m98|m99)\b/i.test(text))fail(key,'unsupported expression');
 const literal=text.replace(/\{([A-Za-z]+)\}/g,(_,v)=>{
  if(!templateVariables[key].includes(v)||v==='unit'&&!p.units)fail(key,'{'+v+'} unavailable');
  return '@';
 });
 if(/[{}]/.test(literal))fail(key,'invalid variable');
 if(/[\n();]/.test(text)&&moves.includes(key))fail(key,'one motion per line');
 if(/[();]/.test(text))fail(key,'use the comment format selector');
 if(/(?:^|[^A-Z])G0*(?:20|91|53|28|30|92|10|41|42)(?![0-9.])/i.test(literal))fail(key,'unsafe mode or coordinate override');
 if(/(?:^|[^A-Z])[XYZAIJK]\s*=?\s*[-+]?(?:\d|\.)/i.test(literal))fail(key,'literal axis or center');
 // Reject contradictions in familiar numeric words, including compact
 // forms such as G1X{x}F{feed}M30. Other dialects can still use named
 // instructions (STOPRE, L, CR=, etc.) and reordered template words.
 const numericWords=Array.from(literal.matchAll(/([GM])(\d+(?:\.\d+)?)/gi),m=>m[1].toUpperCase()+Number(m[2]));
 const has=(...codes)=>numericWords.some(c=>codes.includes(c));
 // Unit mode is a state transition. A literal in a later sequence must
 // never override the selected units (including compact or padded codes).
 const normalized=literal.replace(/\s+/g,'');
 const unitWords=[...normalized.matchAll(/G=?[+]?(\d+(?:\.\d+)?)/ig)].map(m=>Number(m[1]));
 if(unitWords.some(n=>[20,700,70].includes(n)||p.units&&[21,710,71].includes(n)))fail(key,'unitPair');
 if(p.units){
  if(/G\s*=?\s*[+\-]?[.\d]*@/i.test(literal))fail(key,'unitPair');
  if(text.includes('{unit}')&&!/(?:^|\s)\{unit\}(?=\s|$)/.test(text)||text.split('{unit}').length>2)fail(key,'unitPair');
  // A literal blend distance or feed would be interpreted at two scales.
  if(p.units.inch&&(/G0*64(?:[PQ][=+\-.\d])/i.test(normalized)||key!=='dwell'&&/F=?[+\-]?[.\d]/i.test(normalized)))fail(key,'unitLiteral');
 }
 if(has('G20','G91','G53','G28','G30','G92','G10','G41','G42','M98','M99','G95','G96','G52','G68','G51','G81','G82','G83','G84','G33','G33.1'))fail(key,'unsafe mode or coordinate override');
 if(has('G54','G55','G56','G57','G58','G59','G59.1','G59.2','G59.3'))fail(key,'{workOffset}');
 if(has('G90.1')&&p.arcMode!=='absolute'||has('G91.1')&&p.arcMode!=='incremental')fail(key,'arcMode');
 if(has('M3')&&key!=='spindleCW'||has('M4')&&key!=='spindleCCW'||has('M6')&&key!=='toolChange'||
    has('M30','M2')&&key!=='programEnd'||has('G93')&&key!=='inverseOn'||has('G64')&&key!=='continuous'||
    has('G61','G60')&&key!=='exact'||has('G43')&&key!=='compOn')fail(key,'motion mode');
 if(has('M7','M8')&&!['flood','mist'].includes(key)||has('M5')&&['spindleCW','spindleCCW','cutStart'].includes(key))fail(key,'motion mode');
 if(!moves.includes(key)){
  if(has('G0','G1','G2','G3')&&!(key==='compOn'&&has('G0')&&!has('G1','G2','G3')&&text.includes('Z{safeZ}')))fail(key,'motion command');
  const noZ=key==='compOn'?text.replace('Z{safeZ}',''):text;
  if(/(?:^|[^a-zA-Z])[XYZAIJK]=?\{/i.test(noZ))fail(key,'motion command');
 }
 if(moves.includes(key)){
  if(!text&&['cw','ccw','index'].includes(key))return '';
  if(numericWords.length>1||numericWords.some(n=>n.startsWith('M'))||/[FS]\s*=?\s*[-+]?\d/i.test(literal))fail(key,'motion command');
  if(!/^[A-Za-z][A-Za-z0-9_.]*(?:\s*[A-Za-z]+=?\{[A-Za-z]+\})+$/i.test(text))fail(key,'motion command');
  for(const m of text.matchAll(/([A-Z])=?\{([a-z]+)\}/gi)){
   const a=m[1].toLowerCase(),v=m[2];
   if('xyzaijkf'.includes(a)&&v!==(a==='f'?'feed':a)&&m[0]!=='R{radius}')fail(key,m[0]);
  }
  const numeric=/^G0*(\d+)(?=\s|[a-z]|$)/i.exec(text);
  const allowed={rapid:[0],retract:[0],linear:[1],ramp:[1],cw:[2],ccw:[3],index:[1]};
  if(numeric&&!allowed[key].includes(+numeric[1]))fail(key,'motion mode');
  if(numeric){
   for(const v of ['x','y','z','a','i','j','k','feed']){
    if(!text.includes('{'+v+'}'))continue;
    const letter=v==='feed'?'F':v.toUpperCase();
    if(![letter+'{'+v+'}',letter+'={'+v+'}'].some(word=>text.includes(word)))fail(key,'{'+v+'}');
   }
  }
  if(!/^[A-Za-z]/.test(text)||/[\s]G\d|(?:^|\s)M\d/i.test(text))fail(key,'motion command');
  for(const v of templateVariables[key]){
   if(!text.includes('{'+v+'}'))continue;
   if(!['x','y','z','a','i','j','k','radius','feed'].includes(v))fail(key,'{'+v+'}');
   if(text.split('{'+v+'}').length!==2)fail(key,'duplicate {'+v+'}');
  }
  for(const m of text.matchAll(/([XYZAIJK])=?\{([a-z])\}/gi))if(m[1].toLowerCase()!==m[2])fail(key,m[0]);
  if(/[+\-*/]\s*\{|\}\s*[+\-*/\d]/.test(text))fail(key,'motion expression');
 }
 return text;
}
export function validateProfile(input){
 shape(input,[...Object.keys(fields),'id','templates','cps','units'],'profile');
 const p={};
 for(const [key,value] of Object.entries(fields)){
  const v=input[key];
  if(typeof v!==typeof value||choices[key]&&!choices[key].includes(v))fail(key);
  if(typeof v==='number'){
   const [min,max]=ranges[key];
   if(!Number.isFinite(v)||v<min||v>max||!['maxSweep','spinDelay'].includes(key)&&!Number.isInteger(v))fail(key,min+' – '+max);
  }
  if(typeof v==='string'&&(v.length>(key==='toolNames'?16384:key==='description'?1500:120)||/[\x00-\x09\x0b\x0c\x0e-\x1f]/.test(v)||(!['toolNames','description'].includes(key)&&/[\r\n]/.test(v))))fail(key);
  p[key]=v;
 }
 if(input.id!==undefined){if(typeof input.id!=='string'||!/^custom-[a-f0-9]{32}$/.test(input.id))fail('id');p.id=input.id;}
 if(p.spinDelay>0&&p.spinDelay<.001)fail('spinDelay');
 if(!p.name.trim()||!p.version.trim())fail('name / version');
 if(!/^[A-Za-z][A-Za-z0-9_-]{0,30}$/.test(p.programName))fail('programName');
 if(!/^[a-z0-9]{1,8}$/i.test(p.extension)||/^(?:exe|cmd|bat|ps1|com|sh|js|vbs|hta|html?|app|msi|scr|lnk|url|svg|reg|dll|jar|py|php|cpl|wsf|jse|vbe|scf|pif|desktop|zip|chm|mjs|iso|xml)$/i.test(p.extension))fail('extension');
 const axes=[p.axisX,p.axisY,p.axisZ,p.axisA];
 if(axes.some(a=>!/^[A-Z]$/.test(a)||'GMNFSTIJKR'.includes(a))||new Set(axes).size!==4)fail('XYZ/A');
 const offsets=p.offsets.split(/\s+/);
 if(!offsets.every(o=>/^G5[4-9]$|^G59\.[123]$/.test(o))||new Set(offsets).size!==offsets.length)fail('offsets');
 if(!(p.xyz||p.indexed||p.simultaneous))fail('XYZ / A');
 if(p.simultaneous&&(!p.inverseTime||p.angleDecimals<5)||(p.indexed||p.simultaneous)&&p.feedDecimals<3)fail('G93 / A / F');
 if((p.simultaneous||p.indexed)&&(!p.exact||!offsets.includes('G54')))fail('G54 / exact');
 if(!p.exact&&!p.continuous)fail('exact / continuous');
 if(p.preselect&&p.toolMode!=='automatic')fail('preselect');
 if(p.arcMode==='radius'&&p.maxSweep>180||p.fullCircles&&(p.arcMode==='radius'||p.maxSweep<360))fail('maxSweep / fullCircles');
 if(p.arcs&&!(p.xy||p.xz||p.yz))fail('XY / XZ / YZ');
 if(Object.hasOwn(input,'units')){
  if(Object.hasOwn(input,'cps'))fail('units','CPS');
  p.units=checkedUnits(input.units);
 }
 customToolAliases(p);
 shape(input.templates,Object.keys(defaults),'templates');
 const t=p.templates={};
 for(const key of Object.keys(defaults))t[key]=validateBlock(key,input.templates[key],p);
 function need(key,...vars){
  if(!t[key])fail(key,'required');
  for(const v of vars)if(!t[key].includes('{'+v+'}'))fail(key,'missing {'+v+'}');
 }
 for(const k of ['programStart','programEnd','feedOn','stop','planeXY',p.spindle==='cw'?'spindleCW':'spindleCCW'])need(k);
 if(p.units)need('programStart','unit');
 need('origin','workOffset');need('speed','rpm');need('dwell','dwell');
 need('rapid',...coords);need('retract','z');
 for(const k of ['ramp','linear'])need(k,...coords,'feed',...(p.simultaneous?['a']:[]));
 if(p.exact)need('exact');
 if(p.continuous)need('continuous');
 if(t.stop===t.spindleCW||t.stop===t.spindleCCW||t.spindleCW===t.spindleCCW&&t.spindleCW)fail('stop','motion mode');
 if(p.exact&&p.continuous&&t.exact===t.continuous)fail('exact / continuous');
 if(p.coolantMode!=='off'){need(p.coolantMode);need('coolantOff');}
 if(p.indexed||p.simultaneous){need('index','a','feed');need('sync');}
 if(p.simultaneous){need('inverseOn');need('sync');if(t.inverseOn===t.feedOn)fail('G93 / G94');}
 if(p.toolMode!=='single'){
  need('toolChange',p.toolBy==='name'?'toolName':'tool');
  if(/^T(?:\{tool\}|="\{toolName\}")$/i.test(t.toolChange))fail('toolChange','required');
  if(p.toolMode==='manual'&&/\bM0*6\b/i.test(t.toolChange)&&!/\bM0+\b/.test(t.toolChange))fail('toolChange','M0');
 }
 if(p.preselect)need('preselect',p.toolBy==='name'?'nextToolName':'nextTool');
 if(p.lengthComp){need('compOn');need('compOff');if(!/\{(?:lengthOffset|cuttingEdge)\}/.test(t.compOn))fail('compOn','{lengthOffset} / {cuttingEdge}');}
 if(p.arcs){
  if(p.xz)need('planeXZ');if(p.yz)need('planeYZ');
  if(t.cw===t.ccw)fail('cw / ccw');
  for(const k of ['cw','ccw']){
   const planes=[...(p.xy?['x','y']:[]),...(p.xz?['x','z']:[]),...(p.yz?['y','z']:[])];
   need(k,...(p.helical?coords:planes),'feed',...(p.arcMode==='radius'?['radius']:planes.map(v=>({x:'i',y:'j',z:'k'})[v])));
   if(p.arcMode==='radius'?/\{[ijk]\}/.test(t[k]):t[k].includes('{radius}'))fail(k,'arcMode');
  }
 }
 if(Object.hasOwn(input,'cps'))p.cps=validateCpsData(input.cps,p);
 return p;
}
export function serializeProfile(input){
 const {id,...profile}=validateProfile(input);
 return JSON.stringify({format:'oficina-cam-post',version:profile.cps?2:profile.units?3:1,profile},null,2);
}
export function parseProfile(raw){
 if(typeof raw!=='string'||raw.length>2097152)fail('.ofpost');
 const data=JSON.parse(raw.replace(/^\ufeff/,''));
 shape(data,['format','version','profile'],'.ofpost');
 if(data.format!=='oficina-cam-post'||data.version!==(data.profile?.cps?2:data.profile?.units?3:1)||data.version!==2&&raw.length>131072||data.profile?.id!==undefined)fail('.ofpost','format / version');
 return validateProfile(data.profile);
}
const revisions=new Map();
function remember(p){
 if(!p.id)fail('id');
 const cached=revisions.get(p.id);
 if(cached&&JSON.stringify(cached)!==JSON.stringify(p))fail('id','revision conflict');
 if(!cached){if(p.cps)freezeCpsData(p.cps);if(p.units)Object.freeze(p.units);Object.freeze(p.templates);revisions.set(p.id,Object.freeze(p));}
 return revisions.get(p.id);
}
export function customRevision(profile,id){
 const p=validateProfile(profile);
 if(id!==p.id)fail('id','project revision');
 return remember(p);
}
export function validatePostCollection(data){
 if(!Array.isArray(data)||data.length>MAX_CUSTOM_POSTS)fail('library');
 const seen=new Set();
 return data.map(item=>{
  const p=validateProfile(item);
  if(!p.id||seen.has(p.id))fail('id');
  const cached=revisions.get(p.id);
  if(cached&&JSON.stringify(cached)!==JSON.stringify(p))fail('id','revision conflict');
  seen.add(p.id);return p;
 });
}
// These revision IDs are shared with the two sample .ofcam projects.
// A changed recipe must receive a new ID, just like a user edit.
function referenceProfiles(){
 const base={...fields,toolMode:'automatic',lengthComp:true};
 return [
  {...base,id:'custom-1c64302d3c23b4d7a058098a8dfe50f2',
   name:'FANUC 0i-MF Plus · XYZ',manufacturer:'FANUC',model:'0i-MF Plus',dwellUnit:'ms',
   description:'Mill, IS-B • automatic M6, offset H = T, G54–G59. Check the tool changer, spindle and offset table with the machine builder. Simulation example only.',
   templates:{...defaults,fileStart:'%',fileEnd:'%',programStart:'O{programNumber}\nG21 G17 G90 G94 G40 G49 G80',
    setupChange:'M00',toolChange:'T{tool} M06',afterTool:'G21 G90 G40 G80',compOn:'G00 G43 H{lengthOffset} Z{safeZ}',
    rapid:'G00 X{x} Y{y} Z{z}',linear:'G01 X{x} Y{y} Z{z} F{feed}',ramp:'G01 X{x} Y{y} Z{z} F{feed}',retract:'G00 Z{z}',
    cw:'G02 X{x} Y{y} Z{z} I{i} J{j} K{k} F{feed}',ccw:'G03 X{x} Y{y} Z{z} I{i} J{j} K{k} F{feed}',
    dwell:'G04 P{dwell}',sync:'G04',spindleCW:'M03',spindleCCW:'M04',stop:'M05',flood:'M08',mist:'M07',coolantOff:'M09'}},
  {...base,id:'custom-67d9a082843d7bb287b0823c2014a77c',
   name:'SINUMERIK 828D · XYZ',manufacturer:'Siemens',model:'SINUMERIK 828D',
   description:'Native Siemens mode, milling • named tools M6 and D1, G54–G59. Check tool names, edge, offsets and machine PLC. Simulation example only.',
   extension:'mpf',arcMode:'radius',maxSweep:120,toolBy:'name',toolNames:'1=END_MILL_4\n2=BALL_4',lineNumbers:true,comments:'semicolon',
   templates:{...defaults,programStart:'G710 G17 G90 G94 G40',toolChange:'T="{toolName}"\nM6',afterTool:'G710 G90 G40',
    preselect:'T="{nextToolName}"',compOn:'D{cuttingEdge}',compOff:'D0',linear:'G1 X{x} Y{y} Z{z} F{feed}',ramp:'G1 X{x} Y{y} Z{z} F{feed}',
    cw:'G2 X{x} Y{y} Z{z} CR={radius} F{feed}',ccw:'G3 X{x} Y{y} Z{z} CR={radius} F{feed}',dwell:'G4 F{dwell}',exact:'G60 G601',sync:'STOPRE'}}
 ];
}
export function seedDefaultPosts(storage=appStorage()){
 if(!storage||storage.getItem(CUSTOM_POST_DEFAULTS_KEY)==='1')return;
 const items=listProfiles(storage),count=items.length;
 const norm=value=>value.trim().toLowerCase().replace(/\s+/g,' ');
 for(const ref of referenceProfiles()){
  if(items.length>=MAX_CUSTOM_POSTS)break;
  // Older builds distributed these as .ofpost imports with random IDs.
  // Respect any existing copies, including renamed or edited versions.
  if(items.some(p=>p.id===ref.id||norm(p.name)===norm(ref.name)||
   norm(p.manufacturer)===norm(ref.manufacturer)&&norm(p.model)===norm(ref.model)))continue;
  items.push(ref);
 }
 if(items.length>count)storage.setItem(CUSTOM_POST_KEY,JSON.stringify(validatePostCollection(items)));
 storage.setItem(CUSTOM_POST_DEFAULTS_KEY,'1');
}
export function listProfiles(storage=appStorage()){
 const items=validatePostCollection(JSON.parse(storage?.getItem(CUSTOM_POST_KEY)??'[]'));
 return items.map(remember);
}
export function getProfile(id){
 const profile=revisions.get(id)??listProfiles().find(p=>p.id===id);
 if(!profile)fail('id','missing profile');
 return profile;
}
export function saveProfile(profile,replaceId,storage=appStorage()){
 const items=listProfiles(storage),i=replaceId?items.findIndex(o=>o.id===replaceId):items.length;
 if(i<0)fail('id','stale revision');
 const id='custom-'+Array.from(crypto.getRandomValues(new Uint8Array(16)),v=>v.toString(16).padStart(2,'0')).join('');
 const next=validateProfile({...profile,id});
 items[i]=next;
 storage.setItem(CUSTOM_POST_KEY,JSON.stringify(validatePostCollection(items)));
 return remember(next);
}
export function deleteProfile(id,storage=appStorage()){
 const items=listProfiles(storage),filtered=items.filter(p=>p.id!==id);
 if(items.length===filtered.length)fail('id');
 storage.setItem(CUSTOM_POST_KEY,JSON.stringify(filtered));
}
export function nativeTemplates(){return postProcessors.map(({id,name})=>({id,name}));}
export function duplicateProfile(id){
 const native=postProcessors.find(o=>o.id===id);
 if(!native){const {id:old,...copy}=structuredClone(getProfile(id));copy.name+=' (2)';return copy;}
 // Editable starting points only. Firmware-specific macros and guarded
 // native cycles stay in the original writers.
 const p=genericProfile(),t=p.templates;
 p.name=native.name+' · XYZ';p.model=native.name;p.extension=native.extension;
 p.exact=['mach3','mach4','linuxcnc'].includes(id);
 if(native.extendedOffsets)p.offsets+=' G59.1 G59.2 G59.3';
 if(native.ddcs||id==='masso')p.dwellUnit='ms';
 if(native.ddcs||id==='fluidnc'||id==='masso'||id==='grbl'||id==='estlcam'){p.arcs=false;p.continuous=true;t.continuous=t.feedOn;}
 if(id==='linuxcnc'){t.programEnd='M2';t.continuous='G64 P0.01 Q0';}
 if(id==='grbl')p.maxLength=79;
 if(id==='estlcam'){p.offsets='G54';p.spinDelay=0;}
 return p;
}
