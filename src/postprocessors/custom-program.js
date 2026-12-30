import {validateProfile,customToolAliases} from './custom-profiles.js';
import {customMotion,customRotaryEntries,customRotarySample,profileInchWord} from './custom-motion.js';
import {toolSignature,assertProgramMotion} from './program.js';
import {verifyContourSpindle} from '../cam/2d/profile-entry.js';
import {fitMach3Arcs} from '../cam/arc-motion.js';
import {resolveOrigin,generate,demo} from '../cam/engine.js';
import {cpsRetractProfile,runCpsLocal,runCpsSandbox} from './cps-profile.js';
import {verifyCpsOutput} from './cps-verify.js';
import {cpsPositioning} from './cps-positioning.js';
import {resolveOperationCoolant,checkCpsCoolant,assertNcUnits} from './post-processors.js';
import {isLateralForm} from '../tools/cutter.js';

function problem(text){throw Error('OFPOST · '+text);}
function identifier(text){
 return String(text??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-zA-Z0-9_]/g,'_').slice(0,40)||'OP';
}
function fixed(p,value,digits){
 if(!Number.isFinite(value)||Math.abs(value)>1e9)problem('invalid numeric value');
 let [integer,decimal]=Math.abs(value).toFixed(digits).split('.');
 if(!p.trailing)decimal=decimal?.replace(/0+$/,'');
 return (value<0&&Number(Math.abs(value).toFixed(digits))?'-':'')+integer.padStart(p.leading,'0')+(decimal?'.'+decimal:'');
}
function format(p,k,v,inverse,index=false){
 if(k==='unit')return p.outputUnit==='in'?p.units.inchCode:p.units.mmCode;
 if(v===undefined||v===null)problem('{'+k+'} unavailable');
 if(['tool','nextTool','lengthOffset','cuttingEdge','rpm','programNumber'].includes(k))return String(v);
 if(['toolName','nextToolName','programName','operationName','workOffset'].includes(k))return v;
 if(k==='dwell')return p.dwellUnit==='ms'?String(Math.round(v*1000)):v.toFixed(3);
 const a=k==='a',feed=k==='feed',d=feed?(inverse?Math.max(6,p.feedDecimals):p.feedDecimals):a?p.angleDecimals:['radius','i','j','k'].includes(k)?6:p.decimals;
 // Only linear dimensions and G94 linear feeds change. G93 and
 // single-axis indexing are inverse minutes and degrees/min respectively.
 if(p.outputUnit==='in'&&!a&&!(feed&&(inverse||index))){
  const [value,digits]=profileInchWord(p,k,v);
  return fixed(p,value,digits);
 }
 const s=fixed(p,v,d);
 if(feed&&(!(Number(s)>0)||Number(s)>v+1e-6))problem('F · increase feed precision');
 return s;
}
// Only coordinate *words* are optional. Removing X from a pure Z approach
// removes its entire word. Any other unbound token is an error.
function renderer(p){
 const t=p.templates,join=p.separator==='space'?' ':'';
 let number=p.lineStart,previous='',axes={};
 function line(body,numbered=true){
  if(numbered&&p.lineNumbers){
   if(number>99999999)problem('N > 99999999');
   body='N'+number+join+body;number+=p.lineStep;
  }
  if(body.length>p.maxLength)problem('line > '+p.maxLength+' · '+body.slice(0,32));
  return body;
 }
 function* block(key,v,inverse=false){
  const motion=['rapid','linear','ramp','cw','ccw','retract','index'].includes(key);
  const arc=key==='cw'||key==='ccw',canOmit=key==='linear'||key==='ramp';
  if(!motion){previous='';axes={};}
  if(!t[key])return;
  for(const template of t[key].split('\n')){
   if(!template.trim())continue;
   let text=template;
   if(motion){
    let emitted=0;
    const normal=arc&&!v.helical?({xy:'z',xz:'y',yz:'x'})[v.plane]:null;
    for(const a of 'xyzaijk')if(a!==normal&&v[a]!==undefined&&!text.includes('{'+a+'}'))problem(key+' · missing {'+a+'}');
    text=text.replace(/([A-Za-z]+=?|)\{([xyzaijk])\}/g,(_,prefix,a)=>{
     if(v[a]===undefined)return '';
     const s=format(p,a,v[a],inverse);
     if(!p.repeat&&!arc&&canOmit&&previous===key&&axes[a]===s&&a!=='a')return '';
     axes[a]=s;emitted++;
     const letter=a.toUpperCase(),custom=p['axis'+letter];
     return (custom&&(prefix===letter||prefix===letter+'=')?custom+prefix.slice(1):prefix)+s;
    });
    if(!emitted)problem(key+' · empty move');
   }
   if(!motion&&key==='compOn')text=text.replace('Z{safeZ}',p.axisZ+'{safeZ}');
   text=text.replace(/\{([a-zA-Z]+)\}/g,(_,k)=>format(p,k,v[k],inverse,key==='index')).trim();
   if(motion){
    if(p.modal&&canOmit&&previous===key&&!inverse)text=text.replace(/^G0?1\s+/i,'');
    // Only a certified full turn can inherit G2/G3. Always restate IJ, Z and feed.
    if(p.modal&&arc&&v.fullTurn&&previous===key&&!inverse)
     text=text.replace(key==='cw'?/^G0?2\s+/i:/^G0?3\s+/i,'');
    previous=key;
   }
   if(!text||/[{}\r\n]/.test(text))problem(key+' · invalid block');
   if(motion||!join&&/^(?:[A-Z][+-]?[\d.]+\s*)+$/.test(text))text=text.split(/\s+/).join(join);
   yield line(text,!['fileStart','fileEnd'].includes(key)&&!/^O\d+$/.test(text));
  }
 }
 function* comment(value){
  if(p.comments==='none')return;
  const label=value.replace(/[^a-zA-Z0-9 ._+-]/g,'_').slice(0,p.maxLength-2);
  yield line(p.comments==='semicolon'?'; '+label:'('+label+')',false);
 }
 return {block,comment};
}
function entriesFor(jobs,p,options){
 if(p.cps)checkCpsCoolant(p,options.coolant);
 if(!Array.isArray(jobs)||!jobs.length)problem('empty program');
 const aliases=customToolAliases(p),keys=new Map(),names=new Map(),all=[];
 for(const [index,job] of jobs.entries()){
  const {program,workOffset='G54'}=job;
  if(job.postProcessor&&job.postProcessor!==p.id)problem('mixed post revisions');
  if(!p.offsets.split(/\s+/).includes(workOffset))problem('WCS · '+workOffset);
  if(index&&!p.templates.setupChange)problem('setupChange');
  if(!program?.operations?.length)problem('empty setup');
  const rotary=!!program.operations[0].result?.customRotary;
  if(rotary&&(workOffset!=='G54'||jobs.length!==1)||!rotary&&!p.xyz)problem('XYZ / A · G54');
  if(!rotary)assertProgramMotion(program);
  for(const [i,e] of program.operations.entries()){
   const r=e.result,q=r?.p,n=e.toolNumber;
   verifyContourSpindle(r,p.spindle);
   if(!q||!r.paths?.length||e.needsAreaReview||!!r.customRotary!==rotary)problem('recalculate operation');
   if(!Number.isInteger(n)||n<1||n>999)problem('T1 – T999');
   if(!Number.isInteger(q.rpm)||q.rpm<1||q.rpm>1000000||!(q.diameter>0)||!Number.isFinite(q.diameter))problem('rpm / diameter');
   if(q.operation==='tap'||r.tapping||q.tool==='tap')problem('G33.1');
   const signature=JSON.stringify([toolSignature(q),q.shankDiameter,q.holderDiameter,q.holderLength]);
   if(keys.has(n)&&keys.get(n)!==signature)problem('T'+n+' · conflicting tool definitions');
   keys.set(n,signature);
   if(keys.size>1&&(p.toolMode==='single'||rotary))problem('one tool per file');
   if(keys.size>1&&p.lengthComp&&p.lengthOffset&&p.templates.compOn.includes('{lengthOffset}'))problem('H · use a unique offset per tool');
   const toolName=aliases.get(n)??e.controllerToolName;
   if(toolName!==undefined&&(!/^[A-Za-z0-9_][A-Za-z0-9_.-]{0,47}$/.test(toolName)||names.has(toolName.toUpperCase())&&names.get(toolName.toUpperCase())!==n))problem('toolName');
   if(toolName)names.set(toolName.toUpperCase(),n);
   if(p.toolBy==='name'&&p.toolMode!=='single'&&!toolName)problem('T'+n+' · {toolName}');
   const safeZ=r.customRotary?.safeZ??Number((q.safe-(r.origin??resolveOrigin(r.modelSize,q)).position[2]).toFixed(3));
   if(!Number.isFinite(safeZ))problem('safeZ');
   const coolant=resolveOperationCoolant({profile:p},e,options);
   all.push({result:r,coolant,setupChange:!!index&&!i,inProgram:!options.single,values:{
    programNumber:p.programNumber,programName:p.programName,operationName:identifier(e.name??q.operation),tool:n,toolName,
    diameter:q.diameter,rpm:q.rpm,lengthOffset:p.lengthOffset||n,cuttingEdge:p.cuttingEdge,safeZ,workOffset
   }});
  }
 }
 if(all.length>20&&!all[0].result.customRotary)problem('> 20 operations');
 for(let i=0;i<all.length;i++){
  const v=all[i].values,next=all.slice(i+1).find(item=>item.values.tool!==v.tool)?.values;
  if(next){v.nextTool=next.tool;v.nextToolName=next.toolName;}
 }
 return all;
}
function* emit(entries,p){
 const {block,comment}=renderer(p),start=entries[0].values;
 yield* block('fileStart',start);yield* block('programStart',start);
 yield* block('stop',start);
 let prior;
 for(const {result:r,coolant,values:v,setupChange,inProgram} of entries){
  const changed=v.tool!==prior?.tool;
  if(setupChange)yield* block('setupChange',v);
  if(r.customRotary?.warning)yield* comment(r.customRotary.warning);
  yield* comment('T'+v.tool+' '+v.operationName+' '+v.workOffset);
  yield* block('operationStart',v);
  if(changed&&p.toolMode!=='single'){
   yield* block('beforeTool',v);yield* block('toolChange',v);yield* block('afterTool',v);
   yield* block('stop',v);
  }
  yield* block('origin',v);yield* block('planeXY',v);yield* block('feedOn',v);
  if(p.lengthComp)yield* block('compOn',v);
  if(changed&&p.preselect&&v.nextTool!==undefined)yield* block('preselect',v);
  let running=false,plane='xy',inverse=false,lastZ,moved=false;
  function* control(exact){
   if(exact&&!p.exact)problem('exact stop required');
   yield* block(exact||!p.continuous?'exact':'continuous',v);
  }
  function* stop(){
   if(!running)return;
   if(coolant!=='off')yield* block('coolantOff',v);
   yield* block('stop',v);running=false;
  }
  yield* control(r.p.pathControl==='exact');
  for(const event of customMotion(r,p,{inProgram})){
   const key=event.type;
   if(key==='inverseOn'||key==='inverseOff'){
    inverse=key==='inverseOn';yield* block(inverse?'inverseOn':'feedOn',v);continue;
   }
   if(key==='exactOn'||key==='exactOff'){yield* control(key==='exactOn');continue;}
   if(key==='sync'){yield* block('sync',v);continue;}
   if(key==='dwell'){yield* block('dwell',{...v,dwell:event.dwell});continue;}
   if(!moved&&(event.z!==v.safeZ||event.x!==undefined||event.y!==undefined||event.a!==undefined))problem('initial safe Z');
   if(key==='index'){
    if(inverse||lastZ!==v.safeZ)problem('unsafe index');
    yield* stop();yield* block('sync',v);yield* block('beforeIndex',v);
    yield* block('index',{...v,...event});yield* block('sync',v);yield* block('afterIndex',v);
    continue;
   }
   if(!running&&!['rapid','retract'].includes(key)){
    yield* block('speed',v);yield* block(p.spindle==='cw'?'spindleCW':'spindleCCW',v);
    if(p.spinDelay>0)yield* block('dwell',{...v,dwell:p.spinDelay});
    if(coolant!=='off')yield* block(coolant,v);
    yield* block('cutStart',v);running=true;
   }
   if((event.plane??'xy')!==plane){plane=event.plane??'xy';yield* block('plane'+plane.toUpperCase(),v);}
   yield* block(key,{...v,...event},inverse);
   moved=true;if(event.z!==undefined)lastZ=event.z;
  }
  if(!moved||inverse||lastZ!==v.safeZ)problem('final safe Z');
  yield* stop();
  if(p.lengthComp)yield* block('compOff',v);
  yield* block('operationEnd',v);prior=v;
 }
 yield* block('programEnd',prior);yield* block('fileEnd',prior);
}
// Build the authoritative motion stream once. The isolated engine gets only
// a serialized copy, never the CAM results, project, or machine handles.
function cpsTask(entries,p){
 if(!p.cps)problem('CPS');
 let count=0;
 const sections=entries.map(({result,coolant,values,setupChange,inProgram})=>{
  const q=result.p,events=[];
  if(p.cps.dialect&&(setupChange||result.customRotary))throw Error('CPS · XYZ single setup');
  if(result.dovetailTrace||result.formLateral||isLateralForm(q)||['dovetail','t-slot','keyhole'].includes(q.tool))
   throw Error('CPS · protected lateral exit requires a native post');
  for(const move of customMotion(result,p,{inProgram})){
   if(++count>100000)throw Error('CPS · 100000 motion records');
   if(move.type==='exactOn'&&!p.exact)problem('exact stop required');
   if(move.type==='exactOff'&&!p.continuous)continue;
   for(const value of Object.values(move))if(typeof value==='number'&&!Number.isFinite(value))problem('invalid numeric value');
   events.push(move);
  }
  // Send only machining properties. Never expose a library record (notes,
  // project paths or other local data) to an imported post.
  const geometry={};
  for(const key of ['cornerRadius','shankDiameter','bodyLength','reach','taperAngle','tipDiameter',
    'vAngle','drillTipDiameter','threadPitch']){
   if(Number.isFinite(q[key]))geometry[key]=q[key];
  }
  for(const key of ['drillKind','toolDescription','toolComment']){
   if(typeof q[key]==='string'&&/^[A-Za-z0-9 _.,+-]{1,80}$/.test(q[key]))geometry[key]=q[key];
  }
  return {...geometry,values,events,setupChange,coolant,exact:q.pathControl==='exact'||!p.continuous,rotary:!!result.customRotary,
   operation:q.operation,toolType:q.tool,flute:q.flute,flutes:q.flutes,feed:q.feed,plunge:q.plunge,toleranceMM:q.meshTolerance??q.resolution};
 });
 return {source:p.cps.source,config:{sections,values:p.cps.values,programName:p.programName,programNumber:p.programNumber}};
}
function prepareCpsJob(entries,p,options){
 // Only pass the requested state to the script. The native M-code wrapper
 // must never be applied to a CPS stream, even for a multi-operation job.
 const task=cpsTask(entries,p);
 const context=cpsPositioning(entries,task.config.sections,p,options);
 if(context.returnAxes)task.config.returnAxes={...context.returnAxes};
 task.config.outputUnit=options.outputUnit??'mm';
 task.diagnostics=true;
 return {task,context};
}
function checkedCps({text,warnings},task,p,context,options){
 if(typeof text!=='string'||!text||text.length>8388608||/\r(?!\n)/.test(text))throw Error('CPS · invalid output');
 // Only the verifier sees normalized records. All consumers of the public
 // lines API join with LF, so retain CRs, empty records and the final empty
 // item when (and only when) the post actually emitted a final newline.
 const records=text.replace(/\r?\n$/,'').split(/\r?\n/,250001);
 if(records.length>250000)throw Error('CPS · output limit');
 verifyCpsOutput(Object.freeze(records),task.config.sections,p,context);
 options.signal?.throwIfAborted();
 if(typeof options.onCpsReport==='function'){
  const {dialect,method,workOffset,tools,safeZ,parkZ,parkXY,requirements}=context;
  options.onCpsReport({dialect,method,workOffset,tools,safeZ,parkZ,parkXY,outputUnit:context.outputUnit,requirements:[...requirements],
   warnings:[...context.warnings,...warnings.map(code=>({kind:'script',code,line:0}))]});
 }
 return text.split('\n');
}
function outputProfile(profile,options,jobs){
 const rotary=!!jobs?.[0]?.program?.operations?.[0]?.result?.customRotary;
 assertNcUnits({custom:true,profile},options,rotary);
 const {retractMethod,machineReturn}=options;
 const p=validateProfile(profile);
 const outputUnit=options.outputUnit??'mm';
 // Validate again on normalized data, including detected CPS capabilities.
 assertNcUnits({custom:true,profile:p},{...options,outputUnit},rotary);
 // Unlike native posts, CPS scripts must emit every return themselves.
 // Never insert a machine command, not even for a known post name.
 if(machineReturn!=null||['G28','G53'].includes(retractMethod)){
  if(!p.cps?.dialect||!['G28','G53'].includes(retractMethod)||!machineReturn)problem('G28 / G53');
 }
 if(p.cps)return cpsRetractProfile(p,retractMethod);
 if(retractMethod!==undefined&&retractMethod!=='clearanceHeight')problem('G28 / G53');
 return {...p,outputUnit};
}
export async function cpsJobLines(jobs,profile,options={}){
 const p=outputProfile(profile,options,jobs),entries=entriesFor(jobs,p,options);
 const {task,context}=prepareCpsJob(entries,p,options);
 return checkedCps(await runCpsSandbox(task,options.signal),task,p,context,options);
}
export async function cpsTargetLines(r,profile,options={}){
 if(r.rotaryNC&&r.rotaryNC.postProcessor!==profile.id)problem('mixed post revisions');
 let operations=r.rotaryNC?customRotaryEntries(r.rotaryNC,profile):r.operations??[
  {result:r,coolant:options.operationCoolant,toolNumber:options.toolNumber,name:options.operationName}
 ];
 if((r.jointProgram||r.formProgram)&&options.operationCoolant!==undefined)
  operations=operations.map(e=>({...e,coolant:options.operationCoolant}));
 return cpsJobLines([{program:{operations},workOffset:options.workOffset}],profile,{...options,single:!r.operations&&!r.rotaryNC});
}
export function* customProgramLines(jobs,profile,options={}){
 const p=outputProfile(profile,options,jobs),entries=entriesFor(jobs,p,options);
 if(p.cps){
  const {task,context}=prepareCpsJob(entries,p,options);
  yield* checkedCps(runCpsLocal(task),task,p,context,options);
  return;
 }
 // Fully preflight before allowing even a truncated preview to escape.
 for(const line of emit(entries,p)){/* no buffering */}
 yield* emit(entries,p);
}
export function customRotaryLines(seq,profile,options={}){
 seq.preflight?.();
 const operations=customRotaryEntries(seq,profile);
 return customProgramLines([{program:{operations},workOffset:'G54'}],profile,options);
}
export function previewCustom(profile,kind='linear',options={}){
 const p=validateProfile(profile);
 const preview=jobs=>cpsJobLines(jobs,p,options).then(lines=>lines.join('\n'));
 if(p.cps&&['indexed','simultaneous'].includes(kind)){
  const operations=customRotaryEntries(customRotarySample(kind),p);
  return preview([{program:{operations},workOffset:'G54'}]);
 }
 if(p.cps&&kind==='drill'){
  const result=generate(demo(),{operation:'drill',tool:'drill',diameter:4,drillAngle:118,flute:15,drillCycle:'peck',
   drillPeck:4,drillRetract:options.outputUnit==='in'?2.54:2,top:0,safe:10,areaMode:'stock',originRef:'stock',limitBottomRef:'custom',
   limitBottomOffset:-10,resolution:.5,meshTolerance:.1,step:1,feed:300,plunge:150,rpm:3000,drillHoles:[{kind:'manual',xy:[8,6]}]});
  return preview([{program:{operations:[{result,toolNumber:1,name:'Drill'}]},workOffset:'G54'}]);
 }
 if(['indexed','simultaneous'].includes(kind))return [...customRotaryLines(customRotarySample(kind),p,options)].join('\n')+'\n';
 if(!['linear','arcs','tools','origins'].includes(kind))problem('sample');
 function entry(n){
  const origin={position:[0,0,0]},params={operation:'parallel',tool:n===1?'flat':'ball',diameter:4,flute:12,step:1,safe:5,top:0,feed:600,plunge:150,rpm:10000,meshTolerance:.1,pathControl:'continuous'};
  const paths=kind==='arcs'?[1,-1].map(sign=>Array.from({length:33},(_,i)=>{
   const angle=(sign===1?i:32-i)*Math.PI/64;
   return [12+5*Math.cos(angle),10+5*Math.sin(angle),-1];
  })):[[[5,4,-1],[18,4,-1],[18,14,-1],[5,14,-1],[5,4,-1]]];
  const result={origin,p:params,modelSize:[50,50,10],paths};
  if(kind==='arcs')result.pathArcs=paths.map(row=>fitMach3Arcs(row,origin,.1,()=>true));
  return {result,toolNumber:n,name:n===1?'Pocket':'Finish'};
 }
 const jobs=[{workOffset:'G54',program:{operations:kind==='tools'?[entry(1),entry(2)]:[entry(1)]}}];
 if(kind==='origins')jobs.push({workOffset:'G55',program:{operations:[entry(1)]}});
 if(p.cps)return preview(jobs);
 return [...customProgramLines(jobs,p,options)].join('\n')+'\n';
}
