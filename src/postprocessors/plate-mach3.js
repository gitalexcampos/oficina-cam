import {pathContinues,pathDirectLink,pathEntryHeight,pathRetractHeight} from '../cam/engine.js';
import {simulationMotionSegments} from '../simulation/simulation.js';
import {holeCenters} from '../application/plate-target.js';
import {plateInstructions} from './plate-instructions.js';

const rounded=v=>Number(v.toFixed(3));
const near=(x,y)=>Math.abs(x-y)<1e-8;
const same=(a,b)=>a.length===b.length&&a.every((x,i)=>near(x,b[i]));
const axes=[[1,0,0],[0,1,0],[0,0,1]];
const maxSegments=50000;
function reject(code,line,operationId){
 throw Object.assign(Error(code),{code,line,operationId});
}

// Narrower than general Mach3: absolute XYZ at 1 µm, incremental XY
// centres at 1 nm, no cycles, no macros or configurable return sequence.
export function checkPlateProfile(program,machine,language){
 if(program.operations?.length!==2||program.toolChanges!==1||program.rotaryNC||
  ![undefined,'pt','en','es','de','it','fr','ru','tr'].includes(language)||
  program.operations[0].toolNumber===program.operations[1].toolNumber)reject('POST_PROFILE',1,1);
 for(const [i,{result:r,toolNumber,id,name}] of program.operations.entries()){
  const {p,origin}=r;
  if(id!==i+1||name!==(i?'Through holes':'Pocket')||!Number.isInteger(toolNumber)||toolNumber<1||toolNumber>255||
   p.operation!==(i?'drill':'contours2d')||p.tool!==(i?'drill':'flat')||p.diameter!==(i?5:6)||
   p.pathControl!=='continuous'||p.originRef!=='stock'||p.originZ!=='stock-top'||p.originPoint!==0||
   origin.axisX!=='x+'||!same(origin.position,[0,0,0])||JSON.stringify(origin.axes)!==JSON.stringify(axes)||
   !same(r.orientation,[0,0,0])||!same(r.modelSize,[80,50,10])||!r.limits.enabled||r.limits.top!==0||
   ![p.safe,p.feed,p.plunge,p.reach,p.flute,p.rpm].every(x=>Number.isFinite(x)&&x>0&&x<=1e6)||
   rounded(p.safe)<=0||Math.round(p.rpm)<=0||p.feed>machine.maxFeed||p.plunge>machine.maxFeed||
   r.pathSmoothLinks||r.pathMicroLifts||r.pathContinuations||r.pathRampEnds||r.pathFeeds||r.pathSegmentFeeds)
   reject('POST_PROFILE',1,i+1);
  if(!i){
   const pocket=p.cadPocket;
   if(p.areaMode!=='cad-pocket'||!p.contourMultiLayer||!near(pocket.planeZ,-4)||pocket.loops.length!==1||
    !same(pocket.bounds.min,[18,13])||!same(pocket.bounds.max,[62,37])||pocket.loops[0].length<8||
    !pocket.loops[0].every(([x,y])=>near(Math.hypot(Math.max(0,Math.abs(x-40)-16),Math.max(0,Math.abs(y-25)-6)),6))||
    r.mesh.method!=='exact-selection-contours'||!near(r.contours.z,-4)||!near(r.limits.bottom,-10))
    reject('POST_POCKET',1,1);
  }else{
   if(p.areaMode!=='stock'||p.drillCycle!=='simple'||!['twist',undefined].includes(p.drillKind)||
    p.drillHoles?.length!==4||r.paths.length!==4||r.drilling.holes!==4||r.drilling.plunges!==4||
    !(r.limits.bottom+r.drilling.pointLength< -10)||!holeCenters.every(point=>
     p.drillHoles.some(h=>h.kind==='step'&&same(h.xy,point)&&near(h.radius,2.5)&&near(h.z,0))&&
     r.paths.some(row=>row.length===2&&same(row[0],[...point,p.drillRetract])&&same(row[1],[...point,r.limits.bottom]))))
    reject('POST_HOLES',1,2);
  }
 }
}

// Whole-block grammar. No token search, ignored suffixes, implicit units,
// arbitrary whitespace or duplicate words. Only G1 and F may be omitted.
const xy=/^G0 X(-?\d{1,6}\.\d{3}) Y(-?\d{1,6}\.\d{3})$/;
const z=/^G0 Z(-?\d{1,6}\.\d{3})$/;
const feed=/^(?:(G[123]) )?(?:X(-?\d{1,6}\.\d{3}) Y(-?\d{1,6}\.\d{3}) )?Z(-?\d{1,6}\.\d{3})(?: I(-?\d{1,7}\.\d{6}) J(-?\d{1,7}\.\d{6}))?(?: F(\d{1,7}\.\d{3}))?$/;

// Independently solve the arc from the actual emitted incremental offsets.
// Radius equality alone cannot establish direction, sweep or the centre.
function arcPoints(a,b,i,j,clockwise,check){
 const x=a[0]+i,y=a[1]+j,u=b[0]-x,v=b[1]-y,r=Math.hypot(i,j);
 const angle=Math.atan2(-j,-i),turn=Math.atan2(j*u-i*v,-i*u-j*v);
 const sweep=Math.abs(turn);
 check(a[2]===b[2]&&r>=.05&&r<=1e6&&Math.abs(Math.hypot(u,v)-r)<=.000002&&
  Math.sign(turn)===(clockwise?-1:1)&&sweep>=Math.PI/360&&Math.hypot(b[0]-a[0],b[1]-a[1])>=.002,'POST_ARC');
 const count=Math.max(2,Math.ceil(sweep/(2*Math.acos(1-.001/r))));
 check(count<=maxSegments,'POST_LIMIT');
 return {r,count,length:sweep*r/count,point(k){
  const theta=angle+turn*k/count;
  return k===count?b:[x+r*Math.cos(theta),y+r*Math.sin(theta),a[2]];
 }};
}

export function verifyPlateMach3(text,program,machine,language){
 let line=0,operationId=1;
 function check(ok,code='POST_MOTION'){
  if(!ok)reject(code,line||1,operationId);
 }
 function expect(value,code='POST_SEQUENCE'){
  check(lines[line++]===value,code);
 }
 checkPlateProfile(program,machine,language);
 check(typeof text==='string'&&text.length<=8*1024*1024,'POST_LIMIT');
 const lines=text.split('\n');
 check(lines.length<=250000,'POST_LIMIT');
 const instructions=plateInstructions(language,expect);
 const cursor=simulationMotionSegments({...program,motionPost:'mach3'},machine);
 let planned=cursor.next(),position=null,mode,modalFeed;
 const segments=[],operations=[];
 let arcCount=0,transfers=0;
 function take(b,kind,rate,arc=false){
  const s=planned.value;
  check(!planned.done&&s.operationIndex===operationId-1&&s.kind===kind&&s.feed===rate&&
   Boolean(s.arc)===Boolean(arc)&&same(position,s.a)&&same(b,s.b),'POST_DIVERGENCE');
  if(arc)check(near(arc.r,s.motionGeometry.radius)&&near(arc.length,s.motion.length),'POST_ARC');
  if(s.motionGeometry?.commandId==='connector')transfers++;
  // Timing and the CAM path indices are valid only after comparing every
  // sampled chord and the interpolated length against the timing model.
  check(segments.length<maxSegments,'POST_LIMIT');
  segments.push({...s,a:position,b,feed:rate,line});
  position=b;
  planned=cursor.next();
 }
 function pause(reason,seconds){
  check(planned.value?.pauseReason===reason&&planned.value?.pauseSeconds===seconds,'POST_DWELL');
  take(position,'dwell',0);
 }
 function rapid(target,lateral=false){
  const match=(lateral?xy:z).exec(lines[line++]);
  check(match,'POST_RAPID');
  const b=lateral?[+match[1],+match[2],position[2]]:[position[0],position[1],+match[1]];
  check(same(b,target.map(rounded)),'POST_RAPID');
  mode='G0';
  if(!same(position,b))take(b,'rapid',machine.rapidFeed);
 }
 function cut(centres){
  const match=feed.exec(lines[line++]);
  check(match,'POST_BLOCK');
  const [,word,x,y,z,i,j,f]=match;
  const s=planned.value;
  const arc=word==='G2'||word==='G3';
  check(word!==undefined||mode==='G1','POST_MODAL');
  check(!(mode==='G1'&&word==='G1')&&arc===(i!==undefined)&&
   (x===undefined)===(operationId===2||s.kind==='plunge'),'POST_BLOCK');
  mode=word??mode;
  if(f!==undefined){
   check(+f>0&&+f!==modalFeed&&+f<=machine.maxFeed,'POST_FEED');
   modalFeed=+f;
  }
  check(modalFeed===s.feed,'POST_FEED');
  const b=x===undefined?[position[0],position[1],+z]:[+x,+y,+z];
  if(!arc){take(b,s.kind,modalFeed);return;}
  check(centres&&s.arc,'POST_ARC');
  const solved=arcPoints(position,b,+i,+j,word==='G2',check);
  const command=s.motionGeometry.commandId;
  for(let k=1;k<=solved.count;k++){
   check(planned.value?.motionGeometry?.commandId===command,'POST_ARC');
   take(solved.point(k),'cut',modalFeed,solved);
  }
  check(planned.value?.motionGeometry?.commandId!==command,'POST_ARC');
  arcCount++;
 }

 instructions.start();
 for(const entry of program.operations){
  const {id,toolNumber,result:r}=entry,{p}=r;
  operationId=id;
  const ref={operationId,firstLine:line+1};
  operations.push(ref);
  instructions.tool(entry);
  expect('T'+toolNumber+(id===2?' M6':''),'POST_TOOL');
  ref.toolLine=line;
  if(id===2&&machine.toolChangeSeconds>0)pause('tool-change',machine.toolChangeSeconds);
  instructions.setup(entry);
  // Every operation must re-establish this entire modal state, including
  // after M6. G54 and both compensation cancellations are mandatory.
  expect('G21 G17 G90 G94 G40 G49 G80','POST_MODAL');
  const centres=r.pathArcs?.some(row=>row?.length);
  if(centres)expect('G91.1','POST_MODAL');
  instructions.axes(centres);
  expect('G54 G64','POST_OFFSET');
  ref.offsetLine=line;
  instructions.blend();
  const safe=rounded(p.safe);
  expect('G0 Z'+p.safe.toFixed(3),'POST_RETRACT');
  ref.approachLine=line;
  expect('S'+Math.round(p.rpm)+' M3','POST_SPINDLE');
  ref.spindleLine=line;
  expect('G4 P3','POST_DWELL');
  ref.dwellLine=line;
  // I3 models the first known position and assumes M6 returns to the
  // previous safe point. Neither unobserved physical leg is proved here.
  if(id===1)position=[...r.paths[0][0].slice(0,2).map(rounded),safe];
  check(position[2]===safe,'POST_RETRACT');
  pause('spindle',3);
  modalFeed=undefined;
  for(const [k,row] of r.paths.entries()){
   if(!pathDirectLink(r,k)&&!pathContinues(r,k)){
    // The writer emits even zero-distance rapid blocks. They are absent
    // from the timing stream, so validate them at their exact boundaries.
    const retract=pathRetractHeight(r,k),entryHeight=pathEntryHeight(r,k);
    rapid([position[0],position[1],retract]);
    rapid([row[0][0],row[0][1],retract],true);
    if(k===0)ref.positionLine=line;
    if(entryHeight<p.safe&&(entryHeight!==retract||id===1))rapid([position[0],position[1],entryHeight]);
   }
   while(!planned.done&&planned.value.operationIndex===id-1&&planned.value.localPathIndex===k){
    check(['cut','plunge'].includes(planned.value.kind));
    cut(centres);
   }
  }
  rapid([position[0],position[1],safe]);
  ref.retractLine=line;
  expect('M5','POST_SPINDLE');
  ref.stopLine=line;
 }
 expect('M30','POST_END');
 if(line!==lines.length)reject('POST_END',line+1,operationId);
 check(planned.done&&planned.value.segmentCount===segments.length&&transfers===1,'POST_DIVERGENCE');
 return {operations,segments,arcCount,transfers,lineCount:line,timing:planned.value};
}
