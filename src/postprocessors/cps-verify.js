import {cpsReturnBlock} from './cps-positioning.js';
import {cpsArcEquivalent,inchReplaySections} from './cps-geometry.js';

// The guest owns the NC syntax. Replay all recognized motion and state
// words against CAM events outside its runtime. An opaque auxiliary block
// is reported as unverified and can never consume a CAM event.
const motionNames={rapid:0,retract:0,linear:1,ramp:1,index:1,cw:2,ccw:3};
const stateEvents={exactOn:'exact',exactOff:'continuous',inverseOn:'inverse',inverseOff:'normal'};
const axes=['x','y','z','a'];
const close=(a,b)=>Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a-b)<1e-9;

// Match the entire instruction, not a prefix. In particular a vendor word
// must never swallow a coordinate, tool, spindle speed, feed or mode change.
// Unknown macros are not run or expanded by the host.
function auxiliaryBlock(body,checkCoolant){
 const code=body.replace(/^N\d{1,10} */,'');
 if(/^CALL +(?:O\d{1,9}|[A-Z_][A-Z0-9_]{0,63})(?:\(\))?$/.test(code))return {kind:'macro',code};
 if(/^(?:M0*98|G0*65) *P\d{1,9}(?: *L[1-9]\d{0,5})?$/.test(code))return {kind:'macro',code};
 const match=/^([MG])(\d{1,9}(?:\.\d{1,4})?)((?: *[PQLE][+-]?(?:\d{1,10}(?:\.\d{0,9})?|\.\d{1,9}))*)$/.exec(code);
 if(!match)return;
 const n=Number(match[2]);
 if(match[1]==='M'){
  if(checkCoolant&&(n===7||n===8))return;
  if(!Number.isInteger(n)||n===98||n===99||n===30||n===60||n<10&&![1,7,8].includes(n))return;
 }else if(n===700||n===710||n<100&&![5,5.1,5.2,5.3,8,9].includes(n))return;
 return {kind:'dialect',code};
}

function readBlock(raw,fail,toolTable=false,advisories=false,checkCoolant=false){
 if(typeof raw!=='string'||raw.length>1024||/[^\x20-\x7e\t]/.test(raw))fail('invalid line');
 raw=raw.replaceAll('\t',' ');
 // Only trailing/standalone comments. Do not accept nested comments,
 // executable controller directives or splitting a numeric token in two.
 const at=raw.indexOf('(');
 if(at>=0){
  const comment=raw.slice(at);
  if(!/^\([^()#$%[\]{}\\]*\) *$/.test(comment)||/^\( *(?:DEBUG|MSG|ABORT|PRINT|LOG|PY|PROBE)/i.test(comment))fail('comment');
  raw=raw.slice(0,at);
 }
 // Only plain annotations after ';'. Never accept a second block hidden
 // behind the terminator on a controller with a different comment syntax.
 const semi=raw.indexOf(';');
 if(semi>=0){
  const note=raw.slice(semi+1);
  if(at>=0||!/^[a-z0-9 _.,:+-]*$/i.test(note)||/[a-z][+-]?(?:\d|\.\d)/i.test(note.replaceAll(' ','')))fail('comment');
  raw=raw.slice(0,semi);
 }
 const body=raw.trim().toUpperCase();
 if(!body||body==='%')return body;
 if(advisories){
  const auxiliary=auxiliaryBlock(body,checkCoolant);
  if(auxiliary)return {auxiliary};
 }
 const values={},groups=new Set(),g=[];
 const pattern=/([NGMSTOXYZAIJFPH])([+-]?(?:\d{1,10}(?:\.\d{0,9})?|\.\d{1,9})) */y;
 let offset=0;
 while(offset<body.length){
  const word=pattern.exec(body);
  if(!word)fail('unsupported word');
  const [,key,token]=word,n=Number(token);
  if(key==='H'&&!toolTable||('NMTOH'.includes(key)&&!/^\d+$/.test(token))||
     key==='G'&&!/^\d+(?:\.1)?$/.test(token))fail('invalid command');
  if(key==='G'){
   const group=n<=4?'motion':n===93||n===94?'feed':n===61||n===64?'path':n>=54&&n<=59?'offset':n;
   if(groups.has(group))fail('conflicting modal words');
   groups.add(group);g.push(n);
  }else{
   if(Object.hasOwn(values,key)||key==='N'&&offset)fail('duplicate or misplaced word');
   values[key]=n;
  }
  offset=pattern.lastIndex;
 }
 delete values.N;
 return {g,values};
}

// Read-only replay. All commands, including the initial approach, stops,
// tool compensation and modal resets, must come from the post itself.
export function verifyCpsOutput(lines,sections,settings={},context){
 let line=0;
 function fail(reason){throw Error('CPS · L'+line+' · '+reason);}
 const {toolMode='single',dwellUnit='s',spinDelay=0}=settings;
 if(!Array.isArray(lines)||!Array.isArray(sections)||!sections.length||
   !['single','automatic','manual'].includes(toolMode)||!['s','ms'].includes(dwellUnit)||
   !Number.isFinite(spinDelay)||spinDelay<0||spinDelay>600)fail('settings');
 const dialect=settings.cps?.dialect;
 const est=dialect==='estlcam',mach3=dialect==='mach3mill',uccnc=dialect==='uccnc',table=uccnc||mach3,grbl=dialect==='grbl';
 if(dialect&&(!est&&!table&&!grbl||sections.some(s=>s.rotary||s.setupChange||s.values?.workOffset!==sections[0].values?.workOffset)||
    table&&(toolMode!=='automatic'||!settings.lengthComp)||(est||grbl)&&(toolMode!=='single'||settings.lengthComp)))
  fail('XYZ profile settings');
 // Only a fresh host context can describe the actual setup and fixtures.
 const advisory=Array.isArray(context?.warnings);
 const warn=(kind,code)=>{
  if(advisory&&context.warnings.length<64)context.warnings.push({kind,line,code:code.slice(0,160)});
 };
 const ctx=dialect&&context?.dialect===dialect&&context.requirements instanceof Set?context:undefined;
 const inch=context?.outputUnit==='in';
 let declared=false;
 if(inch){
  if(est||uccnc||!settings.cps?.inch||sections.some(s=>s.rotary))fail('G20 · XYZ');
  sections=inchReplaySections(sections,dialect,context,settings.maxSweep??180,fail);
 }
 const machine=ctx&&ctx.method!=='clearanceHeight';
 let pendingZ=false,toolCalled=false,everStarted=false,initialTool,repeatPause=false,restart=false;
 function initialStop(){
  if(stopped)return true;
  if(!ctx||sectionIndex!==0||started||spindle||everStarted||toolCalled)return false;
  ctx.requirements.add('spindle');
  return true;
 }
 function externalModes(){
  if(!ctx||!table||!absolute||!perMinute||!origin||!ready)return;
  // Neither an active exact stop nor a missing exact stop can be waived.
  if(!radiusOff||!cycleOff||!plane||!unitSet||!relativeIJ||!control&&!expectedExact&&!exact){
   ctx.requirements.add('modes');
   radiusOff=cycleOff=plane=unitSet=relativeIJ=true;
   if(!expectedExact&&!exact)control=true;
  }
 }
 // UCCNC and Estlcam take metric units from the machine. Only the explicit
 // compatibility modes allow this contract. The UI reports the assumptions.
 let estMetric=false,estPrompt=false,register,plane=false,perMinute=false,origin=false,control=false,relativeIJ=false;
 let radiusOff=false,cycleOff=false;
 let sectionIndex=0,section,values,cursor,expectedExact,expectedInverse,started,ready,setupPause;
 let xyz={},planned={},modal,feed,work='G54',exact=false,inverse=false,unitSet=false,absolute=false,coolant='off';
 let spindle=false,stopped=false,rpm,selected,spinWait=0,starting=false;
 let beforeIndex=false,afterIndex=false,framed=false,closed=false,began=false,programId=false,ended=false;
 function begin(){
  section=sections[sectionIndex];
  if(!section){
   if(sectionIndex!==sections.length)fail('invalid CAM section');
   return;
  }
  const prev=values;values=section.values;
  if(dialect&&!['off','flood',...(table?['mist']:[])].includes(section.coolant??'off'))fail('coolant');
  if(!values||!Number.isFinite(values.safeZ)||!Number.isInteger(values.tool)||values.tool<=0||
    !Number.isInteger(values.rpm)||values.rpm<=0||!/^G5[4-9]$/.test(values.workOffset)||
    !Array.isArray(section.events)||!section.events.length)fail('invalid CAM section');
  const final=section.events.at(-1);
  if(!section.rotary&&(final?.type!=='retract'||!close(final.z,values.safeZ)))fail('final CAM retract');
  if(est&&(values.workOffset!=='G54'||section.exact)||grbl&&section.exact)fail('current work zero');
  if(grbl&&values.tool>255)fail('GRBL · T1–255');
  if(table&&values.lengthOffset!==values.tool)fail('length compensation');
  if(table&&values.tool>(uccnc?96:255))fail('length compensation · T/H 1–'+(uccnc?96:255));
  ready=!est&&(prev?values.tool===prev.tool:toolMode==='single');
  if(!ctx||!prev||!ready)control=false;
  setupPause=!!section.setupChange||!!prev&&prev.workOffset!==values.workOffset;
  if(toolMode==='single'&&(est?prev&&prev.tool!==values.tool:!ready))fail('multiple tools');
  cursor=0;expectedExact=!!section.exact;expectedInverse=false;started=false;toolCalled=false;
  xyz={};planned={};modal=undefined;feed=undefined;
 }
 function next(){
  while(section&&cursor<section.events.length){
   const ev=section.events[cursor];
   if(!Object.hasOwn(stateEvents,ev.type))return ev;
   if(ev.type==='exactOn'||ev.type==='exactOff')expectedExact=ev.type==='exactOn';
   else expectedInverse=ev.type==='inverseOn';
   cursor++;
  }
  return null;
 }
 function advance(){
  cursor++;
  if(cursor!==section.events.length)return;
  if(!started||!close(xyz.z,values.safeZ)||inverse||expectedInverse||selected!==undefined||afterIndex||beforeIndex)
   fail('final safe Z / mode');
  sectionIndex++;begin();
 }
 function wait(p,ev){
  if(!Number.isFinite(p)||p<0)fail('G4');
  if(afterIndex){
   if(p!==0)fail('index synchronization');
   afterIndex=false;return;
  }
  if(!ev)fail('unexpected G4');
  if(ev.type==='index'&&p===0&&!spindle&&stopped&&close(xyz.z,values.safeZ)){
   beforeIndex=true;return;
  }
  if(ev.type==='sync'&&p===0){advance();return;}
  const seconds=dwellUnit==='ms'?p/1000:p;
  if(ev.type==='dwell'&&spindle&&close(seconds,ev.dwell)){advance();return;}
  if(!starting||!spindle||spinWait+seconds>600)fail('unexpected dwell');
  spinWait+=seconds;
 }
 function move(code,w,ev){
  if(inch&&!declared)fail('missing G20');
  // Match a split first approach, and only that pair. XY must equal
  // the planned first rapid. The very next command must reach clearance
  // in Z alone, including the correct H if compensation was deferred.
  if(ctx&&!started&&ev?.type==='retract'&&close(ev.z,values.safeZ)){
   const xy=section.events[cursor+1];
   if(!pendingZ&&code===0&&(w.X!==undefined||w.Y!==undefined)){
    if(xy?.type!=='rapid'||xy.z!==undefined||xy.a!==undefined||
       !close(w.X,xy.x)||!close(w.Y,xy.y)||w.Z!==undefined||w.A!==undefined||
       w.I!==undefined||w.J!==undefined||w.F!==undefined||!spindle||rpm!==values.rpm||
       !ready||setupPause||selected!==undefined||inverse||expectedInverse||
       work!==values.workOffset||!est&&(!absolute||!perMinute||!origin)||
       grbl&&(!unitSet||!plane||initialTool!==values.tool)||est&&!estMetric||
       uccnc&&register!==values.tool||mach3&&!plane)fail('initial safe Z');
    if(!sectionIndex||toolCalled)ctx.requirements.add('clearance');
    else if(sections[sectionIndex-1].values.safeZ<values.safeZ)fail('initial safe Z');
    pendingZ=true;modal=0;
    return;
   }
  }
  if((ctx||grbl)&&!started){
   externalModes();
   if(grbl&&(!origin||!plane||!perMinute||initialTool!==values.tool)||mach3&&!plane)fail('length compensation / modes');
  }
  // A modal post may omit a zero-distance rapid before a feed move.
  // On a reduced retract, the lift AND its XY traverse must have already
  // replayed. Only the repeated approach at that exact Z may be absent.
  if(code===1&&started&&ev?.type==='rapid'&&ev.a===undefined&&
     ['linear','ramp'].includes(section.events[cursor+1]?.type)){
   const duplicateXY=ev.z===undefined&&close(xyz.z,values.safeZ)&&close(ev.x,xyz.x)&&close(ev.y,xyz.y);
   const transfer=section.events[cursor-1],lift=section.events[cursor-2];
   const duplicateZ=dialect&&ev.x===undefined&&ev.y===undefined&&close(ev.z,xyz.z)&&
    lift?.type==='retract'&&close(lift.z,xyz.z)&&transfer?.type==='rapid'&&transfer.z===undefined&&
    close(transfer.x,xyz.x)&&close(transfer.y,xyz.y);
   if(duplicateXY||duplicateZ){cursor++;ev=section.events[cursor];}
  }
  if(!section||!ev||!Object.hasOwn(motionNames,ev.type)||code!==motionNames[ev.type])fail('unexpected motion');
  if(!(unitSet||uccnc||est&&estMetric)||!(absolute||est)||work!==values.workOffset||!ready||setupPause||selected!==undefined)fail('units, origin or tool');
  if(!started&&(code!==0||!close(w.Z,values.safeZ)||w.X!==undefined||w.Y!==undefined||w.A!==undefined))fail('initial safe Z');
  if(table&&!control)fail('missing path control');
  if(table&&(!radiusOff||!cycleOff||!plane||!perMinute||!origin||register!==values.tool||code>=2&&mach3&&!relativeIJ))fail('length compensation / modes');
  if(exact!==expectedExact||inverse!==expectedInverse)fail('G61/G64 or G93/G94');
  if(code===0&&w.F!==undefined)fail('rapid feed');
  if(ev.type==='index'){
   if(!section.rotary||spindle||!stopped||!beforeIndex||inverse||!close(xyz.z,values.safeZ)||
      w.A===undefined||w.X!==undefined||w.Y!==undefined||w.Z!==undefined)fail('unsafe index');
   beforeIndex=false;afterIndex=true;
  }else if(code!==0){
   if(dialect&&coolant!==(section.coolant??'off'))fail('coolant');
   if(!spindle||rpm!==values.rpm||spinWait+1e-9<spinDelay)fail('spindle / delay');
   starting=false;
  }
  if(code!==0){
   if(inverse&&w.F===undefined)fail('inverse F');
   feed=w.F??feed;
   if(!(feed>0)||!close(feed,ev.feed))fail('feed');
  }
  if(w.A!==undefined&&!section.rotary)fail('unexpected A');
  let roundedArc=false;
  if(code>=2){
   const sameCenter=close(w.I??0,ev.i)&&close(w.J??0,ev.j);
   const sameEnds=['x','y'].every(k=>close(xyz[k],planned[k])&&close(w[k.toUpperCase()]??xyz[k],ev[k]??planned[k]));
   if(dialect&&settings.arcs===false||ev.plane!=='xy'||ev.i===undefined||ev.j===undefined||
      w.I===undefined&&w.J===undefined||
      xyz.x===undefined||xyz.y===undefined)fail('arc centre or plane');
   if(!sameCenter||!sameEnds){
    if(inch||!ctx||ctx.hasFixtures||!cpsArcEquivalent(xyz,ev,w,ev.cpsArcTolerance,planned,settings.maxSweep??(uccnc?90:180)))
     fail('arc centre or plane');
    roundedArc=true;
   }
  }else if(w.I!==undefined||w.J!==undefined)fail('unexpected arc centre');
  for(const axis of axes){
   const old=xyz[axis],actual=w[axis.toUpperCase()]??old,target=ev[axis]??old;
   if(actual===undefined&&target===undefined)continue;
   // Simultaneous A moves are certified to five decimal places in degrees.
   // Only an unchanged axis may carry an already verified endpoint into
   // a following line. A new target must match the CAM event as usual.
   const carry=(axis==='x'||axis==='y')&&(roundedArc||target===planned[axis]&&old===actual);
   if(!carry&&(axis==='a'?!(Math.abs(actual-target)<=.000005000001):!close(actual,target)))fail('motion '+axis.toUpperCase());
   planned[axis]=ev[axis]??planned[axis]??old;
   xyz[axis]=actual;
  }
  if(pendingZ){
   const xy=section.events[cursor+1];
   planned.x=xyz.x=xy.x;planned.y=xyz.y=xy.y;cursor++;pendingZ=false;
  }
  started=true;modal=code;advance();
 }
 begin();
 for(let idx=0;idx<lines.length;idx++){
  line++;
  const raw=lines[idx];
  if(typeof raw!=='string'||raw.length>1024)fail('invalid line');
  const prompt=est&&/^ *\(Insert tool #([1-9]\d{0,2})\) *$/i.exec(raw);
  if(prompt){
   // Estlcam 44253 repeats the prompt on a fresh section with the same
   // cutter. Only a completed safe retract permits this restart. M00 is
   // not evidence of an M5, nor permission to actually change the tool.
   repeatPause=!!ctx&&sectionIndex>0&&section&&sections[sectionIndex-1].values.tool===values.tool&&spindle;
   if(!section||started||ready||estPrompt||!estMetric||+prompt[1]!==values.tool||!repeatPause&&(!initialStop()||spindle)||
     !/^ *M0+ *$/i.test(lines[idx+1]))fail('Estlcam tool pause');
   estPrompt=true;continue;
  }
  if(est&&/^ *\(UNITS *: *MM\) *$/i.test(raw)){
   if(estMetric||began)fail('units');
   estMetric=true;continue;
  }
  const block=readBlock(raw,fail,table,advisory,!!dialect);
  if(!block)continue;
  if(block==='%'){
   if(!began&&!framed){framed=true;continue;}
   if(ended&&framed&&!closed){closed=true;continue;}
   fail('unexpected %');
  }
  if(ended)fail('after program end');
  if(block.auxiliary){
   if(pendingZ||restart||estPrompt||beforeIndex||afterIndex||context.restoreAbsolute||context.finalReturn||
      block.auxiliary.kind==='macro'&&section&&started&&!close(xyz.z,values.safeZ))fail('unsafe auxiliary block');
   warn(block.auxiliary.kind,block.auxiliary.code);
   continue;
  }
  const {g,values:w}=block,ev=next();
  // Parse a local copy in the same units as the CAM. Never edit NC lines.
  if(inch){
   if(!declared&&(g.includes(28)||g.includes(53)))fail('missing G20');
   for(const key of ['X','Y','Z','I','J','F'])if(w[key]!==undefined)w[key]=Number((w[key]*25.4).toPrecision(15));
  }
  if(restart&&(w.M!==3||w.S!==values.rpm||g.length||Object.keys(w).length!==2))fail('Estlcam tool pause');
  if(pendingZ&&(w.Z===undefined||g.some(n=>n!==0&&n!==43)))fail('initial safe Z');
  if(cpsReturnBlock(ctx??(advisory?context:undefined),g,w,{initial:!sectionIndex&&!started&&!toolCalled&&!everStarted&&selected===undefined,
     finished:!section,absolute,metric:unitSet||uccnc,inverse,spindle,stopped},fail)){
   if(!ctx)warn('return',raw);
   else if(w.Z!==undefined&&section)ctx.requirements.add('modes');
   modal=undefined;continue;
  }
  if(machine&&!ctx.initialReturn&&(w.M===3||w.M===6||w.T!==undefined||axes.some(a=>w[a.toUpperCase()]!==undefined)))
   fail('machine-coordinate retract plane');
  if(context?.finalReturn&&!(w.M===5||w.M===30||w.M===2||g.length===1&&g[0]===90))fail('machine-coordinate retract plane');
  if(dialect&&[7,8,9].includes(w.M)){
   const mode=w.M===8?'flood':w.M===7?'mist':'off';
   if(g.length||Object.keys(w).length!==1||pendingZ||beforeIndex||afterIndex||estPrompt||
     section&&started&&!close(xyz.z,values.safeZ)||
     mode!=='off'&&(!section||!ready||mode!==section.coolant||!spindle))fail('coolant');
   coolant=mode;continue;
  }
  if(grbl&&g.some(n=>n===61||n===64))fail('unsupported path control');
  if(grbl&&w.M!==undefined&&![3,5,9,30].includes(w.M))fail('unsupported M'+w.M);
  if(est&&(w.O!==undefined||w.T!==undefined||w.A!==undefined||w.M!==undefined&&![0,3,5].includes(w.M)||
    g.length>1||g.some(n=>n!==0&&n!==1&&!(settings.arcs===true&&(n===2||n===3)))||/[;]/.test(raw)))fail('Estlcam block');
  if(table&&(g.includes(43)||w.H!==undefined)){
   const withZ=w.Z!==undefined;
   if(ctx&&mach3&&!plane)fail('length compensation / modes');
   externalModes();
   const modalRapid=pendingZ&&mach3&&modal===0&&g.length===1;
   if(!section||started||!ready||!spindle||register!==undefined||w.H!==values.tool||
      !absolute||!perMinute||!origin||!radiusOff||!cycleOff||mach3&&!unitSet||
      !g.includes(43)||g.length!==(withZ&&!modalRapid?2:1)||withZ&&(!g.includes(0)&&!modalRapid||!close(w.Z,values.safeZ))||
      Object.keys(w).some(key=>key!=='Z'&&key!=='H'))fail('length compensation');
   register=w.H;
  }
  if(w.O!==undefined){
   if(began||programId||w.O!==values.programNumber||g.length||Object.keys(w).length!==1)fail('program number');
   programId=true;continue;
  }
  began=true;
  let code;
  for(const n of g){
   if(Number.isInteger(n)&&n<=4)code=n;
   else if(n===(inch?20:21)){unitSet=true;declared=true;}
   else if(n===90)absolute=true;
   else if(n===17)plane=true;
   else if(n===91.1)relativeIJ=true;
   else if(n===43&&table){/* The complete activation block was checked above. */}
   else if([40,49,80].includes(n)){
    if(started&&section)fail('unsafe modal reset');
    if(n===49&&table&&register!==undefined){
     if(!ctx||!stopped||spindle||section&&ready)fail('length compensation');
     register=undefined;
    }
    if(n===40)radiusOff=true;
    if(n===80)cycleOff=true;
    modal=undefined;
   }else if(Number.isInteger(n)&&n>=54&&n<=59){
    if(!section||setupPause||'G'+n!==values.workOffset||started&&work!==values.workOffset)fail('work offset');
    work='G'+n;origin=true;
   }else if(n===61||n===64){
    if(n===64&&expectedExact&&section&&started)fail('exact stop required');
    if(table&&(!section||expectedExact!==(n===61)))fail('G61/G64 or G93/G94');
    exact=n===61;control=true;
   }else if(n===93||n===94){
    if(n===93&&(!section?.rotary||!expectedInverse))fail('unexpected inverse feed');
    if(inverse!==(n===93))feed=undefined;
    inverse=n===93;perMinute=n===94;
   }else fail('unsupported G'+n);
  }
  const coords=axes.some(axis=>w[axis.toUpperCase()]!==undefined);
  if(est&&coords&&code===undefined)fail('Estlcam explicit motion');
  if(code===4){
   if(g.length!==1||Object.keys(w).length!==1||w.P===undefined)fail('G4 block');
   wait(w.P,ev);modal=undefined;continue;
  }
  if(afterIndex)fail('missing index synchronization');
  if(w.P!==undefined)fail('unexpected P');
  if(code!==undefined||coords){
   if(w.S!==undefined||w.M!==undefined||w.T!==undefined||!coords||g.some(n=>n===40||n===49||n===80))fail('mixed motion');
   move(code??modal,w,ev);continue;
  }
  if(w.I!==undefined||w.J!==undefined||w.F!==undefined)fail('motion words without move');
  if(w.T!==undefined){
   if(!section||started||setupPause||w.T!==values.tool||selected!==undefined||w.M!==undefined&&![0,6].includes(w.M))fail('tool');
   if(grbl){
    if(w.M!==undefined||initialTool!==undefined||spindle)fail('tool');
    initialTool=w.T;
   }
   if(toolMode!=='single')selected=w.T;
  }
  if(w.S!==undefined){
   if(!section||!ready||w.S!==values.rpm||spindle&&!restart&&rpm!==w.S||w.M!==undefined&&w.M!==3)fail('speed');
   rpm=w.S;
  }
  if(w.M===undefined)continue;
  switch(w.M){
   case 3:
    if(!section||setupPause||!ready||rpm!==values.rpm||beforeIndex||spindle&&!restart||started&&!close(xyz.z,values.safeZ))fail('spindle start');
    if(grbl&&!everStarted&&!initialStop())fail('spindle start');
    everStarted=true;restart=false;
    spindle=true;stopped=false;spinWait=0;starting=true;break;
   case 5:
    if(section&&started&&!close(xyz.z,values.safeZ))fail('unsafe spindle stop');
    spindle=false;stopped=true;rpm=undefined;starting=false;break;
   case 9: break;
   case 6:case 0:
    if(dialect&&coolant!=='off'&&!repeatPause)fail('coolant');
    if(est){
     if(!section||!estPrompt||!repeatPause&&(!initialStop()||spindle)||w.M!==0||ready||started)fail('Estlcam tool pause');
     if(repeatPause){
      warn('tool','T'+values.tool+' · M00');
      restart=true;repeatPause=false;
     }else toolCalled=true;
     ready=true;estPrompt=false;break;
    }
    if(setupPause){
     if(w.M!==0||spindle||!stopped||started||g.length||Object.keys(w).length!==1)fail('setup pause');
     setupPause=false;break;
    }
    if(!section||started||spindle||!initialStop()||ready||selected!==values.tool||
       toolMode!==(w.M===6?'automatic':'manual'))fail('unsafe tool change');
    if(table){
     const split=ctx&&w.T===undefined&&selected===values.tool;
     if(w.M!==6||!split&&w.T!==values.tool||g.length||Object.keys(w).length!==(split?1:2))fail('unsafe tool change');
     if(split)warn('tool','T'+values.tool+' / M6');
     if(mach3&&!unitSet)fail('units');
     toolCalled=true;
     register=undefined;origin=false;perMinute=false;absolute=false;plane=false;control=false;
     // Do not assume a machine macro preserved these modes.
     radiusOff=cycleOff=relativeIJ=unitSet=false;
    }
    ready=true;selected=undefined;break;
   case 2:case 30:
    if(section||spindle||!stopped||inverse||g.length||Object.keys(w).length!==1)fail('unsafe program end');
    ended=true;break;
   default:fail('unsupported M'+w.M);
  }
 }
 if(dialect&&coolant!=='off')fail('coolant');
 if(inch&&!declared)fail('missing G20');
 if(context?.restoreAbsolute||machine&&(!ctx.initialReturn||!ctx.finalReturn||
    (grbl||mach3)&&!ctx.parked))fail('machine-coordinate retract plane');
 if(ctx?.requirements.size){
  ctx.requirements.add('modes');
  if(table)ctx.requirements.add('table');
 }
 if(est){
  if(section||!stopped||spindle||estPrompt||framed||!estMetric)fail('incomplete program');
 }else if(!ended||framed!==closed||section||afterIndex)fail('incomplete program');
}
