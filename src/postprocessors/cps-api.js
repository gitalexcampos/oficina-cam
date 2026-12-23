// Executed only *inside* the isolated CPS VM. Keep this function self-contained:
// the host passes plain data, never references to the app, storage or the OS.
// References: cam.autodesk.com/posts/reference/{entry_functions,classPostProcessor}.html
// This subset is for milling. Drills arrive as already expanded, checked moves.
export function installCpsApi(config){
 const g=globalThis,raw=config.sections??[],overrides=config.values??{},own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
 const fail=message=>{throw Error('CPS · '+message);};
 const unsupported=key=>fail('Unsupported: '+key);
 const number=n=>Number.isFinite(n)?n:fail('Invalid number');
 const units={MM:1,IN:2,X:0,Y:1,Z:2,A:3,B:4,C:5,DEG:180/Math.PI,RAD:Math.PI/180,SP:' ',EOL:'\n'};
 const inch=config.outputUnit==='in',outputUnit=inch?units.IN:units.MM;
 if(config.outputUnit!==undefined&&!inch&&config.outputUnit!=='mm')unsupported('unit');
 // This object exists only inside QuickJS. The verifier retains the original
 // metric records on the other side of the sandbox. Leave angles, identifiers,
 // dwell and RPM alone; never derive geometry by editing a guest's NC text.
 if(inch){
  const scale=(item,keys)=>{for(const key of keys)if(item?.[key]!==undefined)item[key]=number(item[key])/25.4;};
  scale(config.returnAxes,['x','y','z']);
  const dimensions=['x','y','z','i','j','k','radius','feed'];
  for(const section of raw){
   if(section.rotary)unsupported('G20 · XYZ');
   scale(section.values,['safeZ','diameter']);
   scale(section,['flute','feed','plunge','cornerRadius','shankDiameter','bodyLength','reach',
    'tipDiameter','drillTipDiameter','threadPitch','toleranceMM']);
   for(const event of section.events){
    if(event.type==='inverseOn'||event.type==='index'||event.a!==undefined)unsupported('G20 · XYZ');
    scale(event,dimensions);
   }
  }
 }
 const constants={
  CAPABILITY_MILLING:1,CAPABILITY_TURNING:2,CAPABILITY_JET:4,CAPABILITY_SETUP_SHEET:8,CAPABILITY_ADDITIVE:16,
  CAPABILITY_MACHINE_SIMULATION:32,CAPABILITY_INSPECTION:64,CAPABILITY_CASCADING:128,
  TYPE_MILLING:0,TYPE_TURNING:1,TYPE_JET:2,TYPE_ABSOLUTE:0,TYPE_INCREMENTAL:1,TYPE_DIRECTIONAL:2,
  CONTROL_CHANGED:0,CONTROL_FORCE:1,CONTROL_NONZERO:2,FORMAT_INTEGER:0,FORMAT_REAL:1,FORMAT_LZS:2,FORMAT_TZS:3,
  PLANE_XY:0,PLANE_ZX:1,PLANE_XZ:1,PLANE_YZ:2,FEED_PER_MINUTE:0,FEED_INVERSE_TIME:1,FEED_PER_REVOLUTION:2,
  COOLANT_OFF:0,COOLANT_FLOOD:1,COOLANT_MIST:2,COOLANT_THROUGH_TOOL:3,COOLANT_AIR:4,
  COOLANT_AIR_THROUGH_TOOL:5,COOLANT_SUCTION:6,COOLANT_FLOOD_MIST:7,COOLANT_FLOOD_THROUGH_TOOL:8,
  FEED_FPM:0,FEED_DPM:3,INVERSE_MINUTES:0,INVERSE_SECONDS:1,DPM_STANDARD:0,DPM_COMBINATION:1,
  HIGH_FEED_NO_MAPPING:0,HIGH_FEED_MAP_MULTI:1,HIGH_FEED_MAP_ANY:2,
  OPTIMIZE_NONE:0,OPTIMIZE_AXIS:1,OPTIMIZE_TABLES:2,OPTIMIZE_HEADS:3,OPTIMIZE_BOTH:4,
  EULER_XYZ_R:1,EULER_ZXZ_R:2,ABC:6,PREFER_PREFERENCE:1,ROTARY_DIRECTION_AS_PROGRAMMED:0,
  EXPAND_NONE:0,EXPAND_TCP:1,EXPAND_NON_TCP:2,EXPAND_ALL:3,ENABLE_ALL:3,FEATURE_MACHINE_ROTARY_ANGLES:1,
  RADIUS_COMPENSATION_OFF:0,RADIUS_COMPENSATION_LEFT:1,RADIUS_COMPENSATION_RIGHT:2,
  MOVEMENT_RAPID:0,MOVEMENT_CUTTING:1,MOVEMENT_PLUNGE:2,MOVEMENT_RAMP:3,MOVEMENT_RAMP_HELIX:4,
  MOVEMENT_RAMP_ZIG_ZAG:5,MOVEMENT_RAMP_PROFILE:6,
  // CPS numeric IDs also appear in switches and tool-table output.
  TOOL_UNSPECIFIED:0,TOOL_DRILL:1,TOOL_DRILL_CENTER:2,TOOL_DRILL_SPOT:3,TOOL_DRILL_BLOCK:4,
  TOOL_MILLING_END_FLAT:5,TOOL_MILLING_END_BALL:6,TOOL_MILLING_END_BULLNOSE:7,TOOL_MILLING_CHAMFER:8,
  TOOL_MILLING_FACE:9,TOOL_MILLING_SLOT:10,TOOL_MILLING_RADIUS:11,TOOL_MILLING_DOVETAIL:12,
  TOOL_MILLING_TAPERED:13,TOOL_MILLING_LOLLIPOP:14,TOOL_REAMER:17,TOOL_BORING_BAR:18,TOOL_COUNTER_BORE:19,
  TOOL_COUNTER_SINK:20,TOOL_PROBE:27,TOOL_MILLING_FORM:33,TOOL_MILLING_THREAD:38,TOOL_MILLING_CIRCLE_SEGMENT_BARREL:43
 };
 // These identifiers exist only for the script's own dispatch tables.
 // They do not authorize a command or introduce any additional moves.
 const commands=['STOP','OPTIONAL_STOP','END','SPINDLE_CLOCKWISE','SPINDLE_COUNTERCLOCKWISE',
  'START_SPINDLE','STOP_SPINDLE','ORIENTATE_SPINDLE','LOAD_TOOL','TOOL_MEASURE','BREAK_CONTROL',
  'COOLANT_ON','COOLANT_OFF','POWER_ON','POWER_OFF','LOCK_MULTI_AXIS','UNLOCK_MULTI_AXIS'];
 commands.forEach((value,index)=>{constants['COMMAND_'+value]=index;});
 const warnings=new Set();
 // Keep inspection warnings separate. The VM reads runtime notices only
 // after extracting the original NC string. This private array has no
 // prototype, so guest toJSON hooks cannot substitute its contents.
 const runtimeWarnings=Object.setPrototypeOf([],null);
 const toText=String,clip=Function.call.bind(String.prototype.slice);
 let posting=false;
 function warn(message){
  if(!posting){
   if(warnings.size<16)warnings.add(String(message).slice(0,200));
   return;
  }
  if(runtimeWarnings.length>=16)return;
  const text=clip(toText(message),0,200);
  for(let i=0;i<runtimeWarnings.length;i++)if(runtimeWarnings[i]===text)return;
  if(runtimeWarnings.length<16)runtimeWarnings[runtimeWarnings.length]=text;
 }
 function spatial(value,unit){
  if(unit===units.MM)return number(value);
  if(unit===units.IN)return number(value)*25.4;
  unsupported('unit');
 }
 // Fusion distinguishes approximate conversion of user settings from
 // dimensional conversion. Physical coordinates and feeds always use 25.4.
 function convert(value,from,scale){
  if(from!==units.MM&&from!==units.IN)unsupported('unit');
  if(from===outputUnit)return number(value);
  return inch?number(value)/scale:number(value)*scale;
 }
 const toRad=n=>number(n)*units.RAD,toDeg=n=>number(n)*units.DEG;
 // A format and an output variable are separate: two axes may legitimately
 // share one format without ever sharing the last printed coordinate.
 function createFormat(options={}){
  const f={...options.inherit?.specifiers,...options};
  const decimals=f.decimals??6,left=f.minDigitsLeft??1,right=f.minDigitsRight??(f.trim===false?decimals:0);
  for(const n of [decimals,left,right,f.width??0])if(!Number.isInteger(n)||n<0||n>24)fail('createFormat · digits');
  if(f.type!==undefined&&![0,1].includes(f.type)||f.cyclicLimit||f.base)unsupported('createFormat · type / cyclicLimit / base');
  const remap=v=>number(number(v)*(f.scale??1)+(f.offset??0));
  const rounded=v=>Number(Math.max(f.minimum??-Infinity,Math.min(f.maximum??Infinity,remap(v))).toFixed(decimals));
  const format=v=>{
   if(v===undefined)return '';
   const n=rounded(v),sign=n<0?'-':f.forceSign?'+':'';
   let [whole,part='']=Math.abs(n).toFixed(decimals).split('.');
   whole=whole.padStart(left,'0');
   part=part.replace(/0+$/,'').padEnd(right,'0');
   if(f.trimLeadZero&&whole==='0'&&part)whole='';
   let body=whole+(part||f.forceDecimal||f.type===constants.FORMAT_REAL?(f.separator??'.')+part:'');
   if(f.zeropad)body=body.padStart((f.width??0)-sign.length,'0');
   return (f.prefix??'')+(sign+body).padStart(f.width??0,' ')+(f.suffix??'');
  };
  return {specifiers:f,format,remap,getResultingValue:rounded,getScale:()=>f.scale??1,getNumberOfDecimals:()=>decimals,
   areDifferent:(a,b)=>format(a)!==format(b),isSignificant:n=>rounded(n)!==0,
   getError:n=>remap(n)-rounded(n),getMinimumValue:()=>10**-decimals};
 }
 function variable(spec={},fmt=createFormat(),reference=false){
  if(spec.type||spec.cyclicLimit)unsupported('output variable · type / cyclicLimit');
  let enabled=true,prefix=spec.prefix??'',suffix=spec.suffix??'',last=spec.current,control=spec.force?1:spec.control??0;
  return {
   format(v,ref){
    if(!enabled||v===undefined)return '';
    const prev=reference?ref:last;
    if(control===constants.CONTROL_NONZERO&&!fmt.isSignificant(v))return '';
    if(control!==constants.CONTROL_FORCE&&prev!==undefined&&(!fmt.areDifferent(v,prev)||Math.abs(prev-v)<=(spec.tolerance??0)))return '';
    last=v;spec.onchange?.();return prefix+fmt.format(v)+suffix;
   },
   reset(){last=undefined;},enable(){enabled=true;},disable(){enabled=false;},isEnabled:()=>enabled,
   getCurrent:()=>last,setCurrent(n){last=n;},getPrefix:()=>prefix,setPrefix(v){prefix=v;},
   getSuffix:()=>suffix,setSuffix(v){suffix=v;},getControl:()=>control,setControl(n){control=n;},
   getFormat:()=>fmt,setFormat(next){fmt=next;last=undefined;}
  };
 }
 class Table {
  constructor(items,options={},message){this.items=items;this.force=options.force;this.last=options.initial;this.message=message;}
  lookup(index){
   if(!Number.isInteger(index)||index<0||index>=this.items.length)fail(this.message??'Table · index');
   if(!this.force&&this.last===index)return '';
   this.last=index;return this.items[index];
  }
  reset(){this.last=undefined;}
 }
 let output=[],size=0,separator=' ';
 const write=value=>{
  const text=String(value);
  if((size+=text.length)>8388608)fail('Output > 8 MiB');
  output.push(text);
 };
 function writeln(text=''){write(text+'\n');}
 function words(args){
  const result=[];
  function append(v){
   if(Array.isArray(v)||Object.prototype.toString.call(v)==='[object Arguments]')for(const item of v)append(item);
   else if(v!==undefined&&v!==null&&v!==''&&v!==false)result.push(String(v));
  }
  append(args);return result.join(separator);
 }
 function writeWords(...args){const body=words(args);if(body)writeln(body);}
 function writeWords2(first,...args){const body=words(args);if(body)writeWords(first,body);}
 const message=(text,...args)=>String(text).replace(/%(\d+)/g,(_,n)=>String(args[+n-1]));
 // Legacy CPS properties are scalar values plus optional propertyDefinitions.
 // The modern form stores title, defaults and enum options together. Global
 // lexical declarations (let / const) are not properties of globalThis.
 const props=()=>typeof properties==='undefined'?{}:properties;
 const definitions=()=>typeof propertyDefinitions==='undefined'?{}:propertyDefinitions;
 const current=Object.create(null);
 // Some posts read settings at file scope before onOpen. Only properties
 // explicitly typed as a length or feed may be converted, never plain scalars.
 function propertyValue(id,value){
  if(!inch)return value;
  const item=props()[id],spec=item&&typeof item==='object'?item:definitions()[id];
  return spec?.type==='feed'||spec?.type==='spatial'?number(value)/25.4:value;
 }
 function getProperty(id,fallback){
  if(own(current,id))return current[id];
  if(own(overrides,id))return propertyValue(id,overrides[id]);
  const list=props();
  if(!own(list,id))return fallback;
  const item=list[id];
  return item&&typeof item==='object'?item.value:item;
 }
 function setProperty(id,val){
  if(!own(props(),id))fail('Property · '+id);
  current[id]=val;
  if(typeof props()[id]!=='object')props()[id]=val;
 }
 function readProperties(){
  const list=props(),defs=definitions();
  const rows=[];
  for(const [id,item] of Object.entries(list)){
   const modern=item!==null&&typeof item==='object';
   const spec=modern?item:defs[id]??{};
   const value=modern?spec.value:item;
   const rawType=spec.type??(spec.values?'enum':typeof value);
   const type=({real:'number',spatial:'number',angle:'number',feed:'number',float:'number',int:'integer'})[rawType]??rawType;
   if(!['number','integer','string','boolean','enum'].includes(type))unsupported('Property · '+id+' / '+rawType);
   const row={id,type,title:String(spec.title??id),description:String(spec.description??''),value};
   if(rawType==='feed'||rawType==='spatial')row.measure=rawType;
   if(type==='enum')row.values=(spec.values??[]).map(v=>{
    const key=typeof v==='object'?v.id:v;
    return {id:key,title:String(v.title??key)};
   });
   if(spec.scope&&spec.scope!=='post')unsupported('Property scope · '+id);
   rows.push(row);
  }
  return rows;
 }
 class Vector {
  constructor(x,y,z){this.x=x;this.y=y;this.z=z;}
  get coordinate(){return [this.x,this.y,this.z];}
  get length(){return Math.hypot(this.x,this.y,this.z);}
  static diff(a,b){return new Vector(a.x-b.x,a.y-b.y,a.z-b.z);}
  static sum(a,b){return new Vector(a.x+b.x,a.y+b.y,a.z+b.z);}
  static dot(a,b){return a.x*b.x+a.y*b.y+a.z*b.z;}
  static cross(a,b){return new Vector(a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x);}
  static areDifferent(a,b){return Vector.diff(a,b).length>1e-8;}
 }
 const vectorX=new Vector(1,0,0),vectorY=new Vector(0,1,0),vectorZ=new Vector(0,0,1);
 const copy=v=>new Vector(v.x,v.y,v.z);
 class Matrix {
  constructor(a=vectorX,b=vectorY,c=vectorZ){this.right=copy(a);this.up=copy(b);this.forward=copy(c);}
  isIdentity(){return !Vector.areDifferent(this.right,vectorX)&&!Vector.areDifferent(this.up,vectorY)&&!Vector.areDifferent(this.forward,vectorZ);}
 }
 class Range {
  constructor(min=Infinity,max=-Infinity){this.min=min;this.max=max;}
  expandToRange(range){this.min=Math.min(this.min,range.min);this.max=Math.max(this.max,range.max);}
  getMinimum(){return number(this.min);}
  getMaximum(){return number(this.max);}
 }
 const axes=['x','y','z'];
 const advance=(pos,e)=>new Vector(e.x??pos.x,e.y??pos.y,e.z??pos.z);
 let pos=new Vector(),sectionIndex=-1,event=null,inverse=false,exact=false;
 function movementType(e){
  if(e.type==='rapid'||e.type==='retract')return constants.MOVEMENT_RAPID;
  if(e.helical)return constants.MOVEMENT_RAMP_HELIX;
  if(e.type==='ramp')return constants.MOVEMENT_RAMP;
  return e.x===undefined&&e.y===undefined&&e.z!==undefined?constants.MOVEMENT_PLUNGE:constants.MOVEMENT_CUTTING;
 }
 const types={
  flat:constants.TOOL_MILLING_END_FLAT,ball:constants.TOOL_MILLING_END_BALL,bull:constants.TOOL_MILLING_END_BULLNOSE,
  'face-mill':constants.TOOL_MILLING_FACE,'tapered-ball':constants.TOOL_MILLING_TAPERED,'tapered-flat':constants.TOOL_MILLING_TAPERED,
  roundover:constants.TOOL_MILLING_RADIUS,barrel:constants.TOOL_MILLING_CIRCLE_SEGMENT_BARREL,form:constants.TOOL_MILLING_FORM,
  vbit:constants.TOOL_MILLING_CHAMFER,threadMill:constants.TOOL_MILLING_THREAD,dovetail:constants.TOOL_MILLING_DOVETAIL,
  't-slot':constants.TOOL_MILLING_SLOT,keyhole:constants.TOOL_MILLING_FORM
 };
 const drills={twist:constants.TOOL_DRILL,center:constants.TOOL_DRILL_CENTER,reamer:constants.TOOL_REAMER,
  boring:constants.TOOL_BORING_BAR,countersink:constants.TOOL_COUNTER_SINK};
 const typeName={
  0:'unknown tool type',1:'drill',2:'center drill',3:'spot drill',4:'block drill',5:'flat end mill',6:'ball end mill',
  7:'bullnose end mill',8:'chamfer mill',9:'face mill',10:'slot mill',11:'radius mill',12:'dovetail mill',
  13:'tapered mill',14:'lollipop mill',17:'reamer',18:'boring bar',19:'counterbore',20:'countersink',27:'probe',
  33:'form mill',38:'thread mill',43:'circle segment barrel'
 };
 function coolant(mode='off'){
  switch(mode){
   case 'off':return constants.COOLANT_OFF;
   case 'flood':return constants.COOLANT_FLOOD;
   case 'mist':return constants.COOLANT_MIST;
   default:unsupported('coolant');
  }
 }
 function toolText(value){
  if(typeof value!=='string'||value.length>160||/[\x00-\x1f\x7f-\x9f\u2028\u2029();%]/.test(value))fail('Invalid tool text');
  return value;
 }
 function sectionTool(s){
  const v=s.values,kind=s.toolType,map=kind==='drill'?drills:types,key=kind==='drill'?(s.drillKind??'twist'):kind;
  const type=typeof key==='string'&&own(map,key)?map[key]:constants.TOOL_UNSPECIFIED;
  // The Oficina diameter of a ball mill is its spherical tip diameter.
  // Never carry the previous tool's corner radius or taper into another type.
  let cornerRadius;
  if(kind==='ball'||kind==='tapered-ball')cornerRadius=number(v.diameter)/2;
  else if(['bull','barrel','roundover'].includes(kind))cornerRadius=s.cornerRadius;
  else if(type!==constants.TOOL_UNSPECIFIED&&type!==constants.TOOL_MILLING_FORM)cornerRadius=0;
  const halfAngle=kind==='vbit'?s.vAngle/2:kind==='tapered-ball'||kind==='tapered-flat'?s.taperAngle:0;
  const tipDiameter=kind==='drill'?s.drillTipDiameter:kind==='barrel'||kind==='vbit'?s.tipDiameter:0;
  return {
   type,unit:outputUnit,number:v.tool,toolId:String(v.tool),diameter:v.diameter,spindleRPM:v.rpm,rampingSpindleRPM:v.rpm,
   clockwise:true,coolant:coolant(s.coolant),cornerRadius,tipDiameter:tipDiameter??0,
   taperAngle:halfAngle===undefined?undefined:toRad(halfAngle),threadPitch:kind==='threadMill'?s.threadPitch:0,
   shaftDiameter:s.shankDiameter,bodyLength:s.reach,shoulderLength:kind==='face-mill'?s.bodyLength:undefined,
   // Only text deliberately supplied for the post belongs in NC comments.
   description:toolText(s.toolDescription??v.toolName??''),comment:toolText(s.toolComment??''),
   lengthOffset:v.lengthOffset??v.tool,diameterOffset:v.tool,fluteLength:s.flute,numberOfFlutes:s.flutes,
   getDescription(){return this.description;},getComment(){return this.comment;},getNumber(){return this.number;},
   getToolId(){return this.toolId;},getType(){return this.type;},getDiameter(){return this.diameter;},
   getCornerRadius(){return this.cornerRadius;},getTipDiameter(){return this.tipDiameter;},getTaperAngle(){return this.taperAngle;},
   getBodyLength(){return this.bodyLength;},getShoulderLength(){return this.shoulderLength;},getFluteLength(){return this.fluteLength;},
   getThreadPitch(){return this.threadPitch;},getNumberOfFlutes(){return this.numberOfFlutes;},
   getLengthOffset(){return this.lengthOffset;},getDiameterOffset(){return this.diameterOffset;},
   getCoolant(){return this.coolant;},getSpindleRPM(){return this.spindleRPM;},getRampingSpindleRPM(){return this.rampingSpindleRPM;},
   isClockwise(){return this.clockwise;},isDrill(){return this.type>=constants.TOOL_DRILL&&this.type<=constants.TOOL_DRILL_BLOCK;}
  };
 }
 const multiaxis=raw.some(s=>s.rotary);
 const sections=raw.map((s,id)=>{
  if(s.operation==='tap'||s.toolType==='tap'||s.tapping)unsupported('tapping cycle');
  const v=s.values,wcs=Number(v.workOffset.slice(1))-53;
  if(!Number.isInteger(wcs)||wcs<1||wcs>6)unsupported(v.workOffset);
  const tool=sectionTool(s);
  const params={
   'operation-comment':v.operationName,'operation-strategy':s.operation,'operation:tool_feedCutting':s.feed,
   'operation:tolerance':s.toleranceMM,'operation:tool_feedPlunge':s.plunge,'operation:tool_spindleSpeed':v.rpm
  };
  // In Oficina the initial Z-only retract and the following XY approach
  // are separate records. Never invent XY values for the first motion.
  function position(initial){
   let q=new Vector();
   for(const move of s.events){
    q=advance(q,move);
    if(initial&&axes.every(a=>q[a]!==undefined))break;
   }
   return q;
  }
  const has=k=>own(params,k)&&params[k]!==undefined;
  return {
   id,workOffset:wcs,wcs:v.workOffset,safeZ:v.safeZ,rotary:!!s.rotary,workOrigin:new Vector(0,0,0),workPlane:new Matrix(),
   setupChange:!!s.setupChange||id>0&&raw[id-1].values.workOffset!==v.workOffset,
   getMovements:()=>s.events.reduce((mask,e)=>!['rapid','retract','ramp','linear','cw','ccw','index'].includes(e.type)?mask:mask|(1<<movementType(e)),0),
   getMaximumSpindleSpeed:()=>v.rpm,getGlobalZRange(){
    const range=new Range();
    for(const e of s.events)if(e.z!==undefined){range.min=Math.min(range.min,e.z);range.max=Math.max(range.max,e.z);}
    return range;
   },
   getId:()=>id,getTool:()=>tool,getWorkOffset:()=>wcs,getWorkOrigin:()=>new Vector(0,0,0),
   getType:()=>constants.TYPE_MILLING,isMultiAxis:()=>!!s.rotary,isExactStop:()=>!!s.exact,
   getOptimizedTCPMode:()=>s.rotary?unsupported('rotary TCP'):constants.OPTIMIZE_NONE,
   getForceToolChange:()=>false,isOptional:()=>false,isToolChangeNeeded:(...keys)=>toolChangeNeeded(sections[id],...keys),
   getInitialPosition:()=>position(true),getFinalPosition:()=>position(false),
   getInitialToolAxis:()=>copy(vectorZ),getFinalToolAxis:()=>copy(vectorZ),
   hasParameter:has,getParameter(k,fallback){
    if(has(k))return params[k];
    if(arguments.length>1)return fallback;
    fail('Missing parameter · '+k);
   },getProperty
  };
 });
 const getSection=id=>sections[id]??fail('Section · '+id);
 const currentSectionData=()=>getSection(sectionIndex);
 const tools=Array.from(new Map(sections.map(s=>[s.getTool().number,s.getTool()])).values());
 function compareTools(a,b,keys){
  if(!keys.length)keys=['number'];
  let different=!b;
  for(const key of keys){
   for(const t of b?[a,b]:[a]){
    if(!own(t,key)||t[key]===undefined||typeof t[key]==='function'||key==='description'&&!t[key])
     fail('Unknown or unavailable tool property · '+key);
   }
   if(b&&a[key]!==b[key])different=true;
  }
  return different;
 }
 function targetSection(args){
  if(typeof args[0]!=='object')return currentSectionData();
  const section=args.shift();
  if(!section||sections[section.id]!==section)fail('Invalid section');
  return section;
 }
 function toolChangeNeeded(...args){
  const selected=targetSection(args);
  return compareTools(selected.getTool(),sections[selected.id-1]?.getTool(),args);
 }
 function getNextTool(...args){
  if(typeof args[0]==='number')return sections.slice(sectionIndex+1).find(s=>s.getTool().number!==args[0])?.getTool();
  const selected=targetSection(args),wrap=typeof args[0]==='boolean'&&args.shift();
  const next=sections.slice(selected.id+1).find(s=>compareTools(selected.getTool(),s.getTool(),args));
  return (next??(wrap?sections[0]:undefined))?.getTool();
 }
 function circular(){
  if(!event||!['cw','ccw'].includes(event.type))fail('No active arc');
  return event;
 }
 function center(){
  const e=circular();
  return new Vector(pos.x+e.i,pos.y+e.j,pos.z);
 }
 const angle=(v,c)=>Math.atan2(v.y-c.y,v.x-c.x);
 function sweep(){
  const arc=circular(),c=center(),delta=(angle(arc,c)-angle(pos,c))*(arc.type==='cw'?-1:1);
  return delta>0?delta:delta+Math.PI*2;
 }
 const feedMode=()=>inverse?constants.FEED_INVERSE_TIME:constants.FEED_PER_MINUTE;
 // Some CPS files declare rotary-limit preferences unconditionally during
 // onOpen, even for a pure XYZ job. Accept only that inert configuration.
 // It cannot define a machine home, issue an index or authorize any motion.
 let opening=false,rewindPreferences=false;
 function configureRewind(){
  if(!opening||multiaxis)unsupported('machine rewinds');
 }
 function rewindValue(v){
  configureRewind();
  if(!rewindPreferences||!(number(v)>0))unsupported('rewind parameter');
 }
 const machine={
  isReceived:()=>false,getMaximumSpindleSpeed:()=>0,isHeadConfiguration:()=>false,
  hasHomePositionX:()=>Number.isFinite(config.returnAxes?.x),hasHomePositionY:()=>Number.isFinite(config.returnAxes?.y),
  getHomePositionX:()=>number(config.returnAxes?.x),getHomePositionY:()=>number(config.returnAxes?.y),
  getRetractPlane:()=>Number.isFinite(config.returnAxes?.z)?config.returnAxes.z:unsupported('machine-coordinate retract plane'),
  setRetractPlane:()=>unsupported('machine-coordinate retract plane'),
  enableMachineRewinds(){configureRewind();rewindPreferences=true;},
  disableMachineRewinds(){configureRewind();rewindPreferences=false;},
  performRewinds:()=>false,
  setSafeRetractDistance:rewindValue,setSafeRetractFeedrate:rewindValue,setSafePlungeFeedrate:rewindValue,
  setRewindStockExpansion(v){
   configureRewind();
   if(!rewindPreferences||!(v instanceof Vector)||axes.some(a=>number(v[a])<0))unsupported('rewind stock expansion');
  },
  getVendor:()=>'',getModel:()=>'',getDescription:()=>'',isMultiAxisConfiguration:()=>multiaxis,
  isMachineCoordinate:n=>multiaxis&&n===0,
  getNumberOfAxes:()=>multiaxis?4:3,getSpindleAxis:()=>copy(vectorZ)
 };
 // Position continuity is limited to the last verified work-coordinate
 // retract on the same three-axis setup and tool. Never infer a new WCS
 // height, the location after a tool change, XY, or any machine coordinates.
 function sectionStart(i){
  const prior=raw[i-1],s=raw[i];
  if(!prior||multiaxis||s.setupChange||s.values.workOffset!==prior.values.workOffset)return new Vector();
  const end=prior.events.at(-1);
  if(end?.type!=='retract'||!Number.isFinite(end.z)||end.z!==prior.values.safeZ||end.z!==pos.z||
     !['tool','diameter','lengthOffset','cuttingEdge'].every(k=>s.values[k]===prior.values[k])||
     !['toolType','flute','flutes','cornerRadius'].every(k=>s[k]===prior[k]))return new Vector();
  return new Vector(undefined,undefined,end.z);
 }
 const noAccess=id=>()=>unsupported(id);
 // Deliberately no filesystem, host callbacks, network or script includes.
 Object.assign(g,units,constants,{
  unit:outputUnit,programName:String(config.programName??'OFICINA'),programNumber:config.programNumber??1001,
  programComment:'',spindleAxis:2,radiusCompensation:0,machineConfiguration:machine,spindleSpeed:0,
  highFeedMapping:constants.HIGH_FEED_NO_MAPPING,
  isSameDirection:(a,b)=>Vector.dot(a,b)>0&&Vector.cross(a,b).length<=1e-8*a.length*b.length,
  getSimulationStreamPath:()=>'',isRedirecting:()=>false,setRotation(matrix){if(!matrix?.isIdentity?.())unsupported('rotated work plane');},
  cancelTransformation(){},cancelRotation(){},getRotation:()=>new Matrix(),
  vectorX,vectorY,vectorZ,Vector,Matrix,Table,Range,spatial,toPreciseUnit:(value,from)=>convert(value,from,25.4),
  toUnit:(value,from)=>convert(value,from,25),getOutputUnit:()=>outputUnit,toRad,toDeg,
  getCommandString:id=>commands[id]??unsupported('Command · '+id),
  getCommandStringId:id=>commands[id]?'COMMAND_'+commands[id]:unsupported('Command · '+id),
  onUnsupportedCommand:id=>unsupported('Command · '+id),
  description:'',extension:'nc',vendor:'',vendorUrl:'',legal:'',certificationLevel:0,minimumRevision:0,revision:0,
  properties:{},propertyDefinitions:{},capabilities:constants.CAPABILITY_MILLING,
  getProperty,setProperty,hasProperty:id=>own(props(),id),
  createFormat,createVariable:variable,createOutputVariable:variable,createModal:variable,
  createReferenceVariable:(spec,f)=>variable(spec,f,true),createIncrementalVariable:noAccess('incremental output'),
  setCodePage(cp){
   if(!['ansi','ascii','us-ascii','utf-8','utf8','1252'].includes(String(cp).toLowerCase()))unsupported('Code page · '+cp);
  },
  write,writeln,writeWords,writeWords2,formatWords:(...args)=>words(args),
  setWordSeparator(value){if(!['',' ','\t'].includes(value))unsupported('Word separator');separator=value;},
  getWordSeparator:()=>separator,conditional:(condition,value)=>condition?value:'',
  localize:String,subst:message,format:message,warning:warn,warningOnce:warn,error:fail,validate:(ok,text)=>{if(!ok)fail(text);},
  formatNumber:(n,d)=>number(n).toFixed(d),filterText:(s,allowed)=>[...String(s)].filter(c=>allowed.includes(c)).join(''),
  isTextSupported:(s,allowed)=>[...String(s)].every(c=>allowed.includes(c)),clamp:(lo,x,hi)=>Math.min(hi,Math.max(lo,x)),
  getNumberOfSections:()=>sections.length,getSection,isFirstSection:()=>sectionIndex===0,
  isLastSection:()=>sectionIndex===sections.length-1,getPreviousSection:()=>getSection(sectionIndex-1),
  getNextSection:()=>getSection(sectionIndex+1),isToolChangeNeeded:toolChangeNeeded,
  getCurrentSectionId:()=>sectionIndex,isExactStop:()=>exact,
  isNewWorkOffset:(section=currentSectionData())=>section.id===0||section.setupChange,
  isNewWorkPlane:(section=currentSectionData())=>multiaxis?unsupported('rotary work plane'):section.id===0||section.setupChange,
  getToolTable:()=>({getNumberOfTools:()=>tools.length,getTool:i=>tools[i]??fail('Tool · '+i)}),
  getNextTool,
  getToolTypeName:n=>own(typeName,n)?typeName[n]:typeName[0],is3D:()=>!multiaxis,isTappingCycle:()=>false,
  getParameter:(...args)=>currentSectionData().getParameter(...args),hasParameter:k=>currentSectionData().hasParameter(k),
  getCurrentPosition:()=>copy(pos),getFramePosition:copy,getFeedMode:feedMode,
  getCurrentDirection:()=>copy(vectorZ),getCircularCenter: center,getCircularRadius:()=>Vector.diff(center(),pos).length,
  getCircularSweep:sweep,getCircularPlane:()=>{circular();return constants.PLANE_XY;},
  isFullCircle:()=>circular().x===pos.x&&event.y===pos.y,isHelical:()=>!!circular().helical,
  isIndexing:()=>event?.type==='index',isClockwise:()=>circular().type==='cw',
  linearize:noAccess('linearize() · disable arc output in the CPS profile'),
  include:noAccess('include'),loadText:noAccess('loadText'),execute:noAccess('execute'),redirectToFile:noAccess('redirectToFile')
 });
 function callbacks(){
  return {
   onOpen:typeof onOpen==='function'&&onOpen,
   onSection:typeof onSection==='function'&&onSection,
   onRapid:typeof onRapid==='function'&&onRapid,
   onLinear:typeof onLinear==='function'&&onLinear,
   onCircular:typeof onCircular==='function'&&onCircular,
   onDwell:typeof onDwell==='function'&&onDwell,
   onRapid5D:typeof onRapid5D==='function'&&onRapid5D,
   onLinear5D:typeof onLinear5D==='function'&&onLinear5D,
   onFeedMode:typeof onFeedMode==='function'&&onFeedMode,
   onExactStop:typeof onExactStop==='function'&&onExactStop,
   onSynchronize:typeof onSynchronize==='function'&&onSynchronize,
   onSectionEnd:typeof onSectionEnd==='function'&&onSectionEnd,
   onClose:typeof onClose==='function'&&onClose
  };
 }
 function inspect(){
  if(!(capabilities&constants.CAPABILITY_MILLING))unsupported('Only milling');
  if(g.unit!==outputUnit)unsupported('CPS changed the output unit');
  const handlers=Object.entries(callbacks()).filter(([,fn])=>fn).map(([id])=>id);
  for(const key of ['onOpen','onSection','onRapid','onLinear','onClose'])if(!handlers.includes(key))warn('Missing '+key+'()');
  if(typeof onCycle==='function'||typeof onCyclePoint==='function')warn('Drilling cycles expanded to motion records');
  return {description:String(description),extension:String(extension),vendor:String(vendor),properties:readProperties(),
   handlers,warnings:Array.from(warnings)};
 }
 function run(){
  if(!sections.length)fail('No sections');
  inspect();
  if(size)fail('Output outside callbacks');
  for(const [id,value] of Object.entries(overrides))setProperty(id,propertyValue(id,value));
  if(!['none',false,0].includes(getProperty('useSubroutines','none')))unsupported('subprograms');
  const handlers=callbacks();
  function call(id,...args){
   if(!handlers[id])fail('Missing '+id+'()');
   let result;
   try{result=handlers[id].apply(g,args);}
   catch(error){
    const site=String(error?.stack??'').split('\n').find(row=>row.includes('import.cps:'));
    fail(id+' · '+String(error?.message??error).slice(0,160)+(site?' · '+site.trim():''));
   }
   if(g.unit!==outputUnit)unsupported('CPS changed the output unit');
   if(result&&typeof result.then==='function')unsupported('Async '+id);
  }
  function motion(e){
   event=e;
   const {x,y,z,a,feed,type}=e;
   const rapid=type==='rapid'||type==='retract',arc=type==='cw'||type==='ccw';
   if(type==='inverseOn'||type==='inverseOff'){
    inverse=type==='inverseOn';call('onFeedMode',feedMode());return;
   }
   if(type==='exactOn'||type==='exactOff'){exact=type==='exactOn';call('onExactStop',exact);return;}
   if(type==='sync'){call('onSynchronize');return;}
   if(type==='dwell'){call('onDwell',number(e.dwell));return;}
   if(!rapid&&!arc&&!['ramp','linear','index'].includes(type))unsupported(type);
   g.movement=movementType(e);
   if(!rapid)number(feed);
   if(arc){
    if(e.plane!=='xy'||a!==undefined||e.radius!==undefined)unsupported('Only XY incremental I/J arcs');
    if(typeof allowedCircularPlanes==='number'&&!(allowedCircularPlanes&(1<<constants.PLANE_XY)))unsupported('XY arcs');
    if(e.helical&&typeof allowHelicalMoves!=='undefined'&&!allowHelicalMoves)unsupported('Helix');
    const c=center(),radius=Vector.diff(c,pos).length*(inch?25.4:1);
    if(typeof minimumCircularRadius==='number'&&radius<minimumCircularRadius-1e-7||
       typeof maximumCircularRadius==='number'&&radius>maximumCircularRadius+1e-7||
       typeof minimumCircularSweep==='number'&&sweep()<minimumCircularSweep-1e-7||
       typeof maximumCircularSweep==='number'&&sweep()>maximumCircularSweep+1e-7)unsupported('CPS arc limits · switch to linear moves');
    call('onCircular',type==='cw',number(c.x),number(c.y),number(c.z),x,y,z,feed);
   }else if(a!==undefined){
    if(!currentSectionData().rotary||!['index','linear','rapid'].includes(type))unsupported('Rotary event');
    if(rapid)call('onRapid5D',x,y,z,toRad(a),0,0);
    else call('onLinear5D',x,y,z,toRad(a),0,0,feed,feedMode());
   }else if(rapid)call('onRapid',x,y,z);
   else if(type==='linear'||type==='ramp')call('onLinear',x,y,z,feed);
   else unsupported(type);
   pos=advance(pos,e);
  }
  posting=true;
  opening=true;
  try{call('onOpen');}finally{opening=false;}
  for(const [i,s] of raw.entries()){
   sectionIndex=i;exact=!!s.exact;
   g.currentSection=sections[i];g.tool=sections[i].getTool();g.spindleSpeed=g.tool.spindleRPM;
   pos=sectionStart(i);
   call('onSection');
   for(const e of s.events)motion(e);
   event=null;
   if(inverse)fail('G93');
   if(handlers.onSectionEnd)call('onSectionEnd');
  }
  call('onClose');
  return output.join('');
 }
 return {inspect,run,runtimeWarnings};
}
