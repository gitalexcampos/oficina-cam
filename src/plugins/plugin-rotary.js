import {copyCuts,exact,requirePlugin as guard} from './plugin-protocol.js';
import {operationContract,cutterFields,independentSetup,prepareRecipe} from './plugin-cuts.js';

// Neither the calculation nor its native projection is a
// project operation. Keep the recipe separate from all calculated data.
const prepared=new WeakMap(),accepted=new WeakMap();
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const grid=n=>Number.isFinite(n)&&Math.abs(Math.round(n*1000)-n*1000)<1e-8;
const even=n=>grid(n)&&Math.round(n*1000)%2===0;
const near=(a,b)=>Math.abs(a-b)<1e-8;
const equal=(a,b)=>a.length===b.length&&a.every((v,i)=>near(v,b[i]));
export const rotaryFields={length:[100,60,300],stockDiameter:[38,20,80]};
export function rotaryContract(command,lease,context){
 const contract=operationContract(command,lease,context);
 const {operation:o}=contract;
 guard(o.mode==='rotary'&&o.unit==='mm'&&o.schema===1&&o.strategy.kind===({
  'rotary.indexed':'indexed-flutes/1','rotary.cylinder':'cylinder-band/1','rotary.native':'native-editor/1'
 })[o.family],'stale');
 return contract;
}
export function rotarySetup(engine,state,operation){
 const {machine,options:o,setupId}=state;
 guard(!state.assisted&&!state.pendingEdits&&!state.busy&&!state.result&&!state.entries.length&&
  !state.rotary&&!state.source&&!state.model?.dxf&&!state.assembly&&state.fixtures?.length===0&&
  independentSetup(state)&&
  setupId===state.activeSetupId&&state.workOffset==='G54','setup');
 const a=engine.validateMachineProfile(machine).rotaryA;
 guard(a?.chuck&&a.jaws&&a.tailstock&&machine.holderDiameter>0&&machine.holderLength>0,'fixtures');
 const orientation=a.orientation??'A',mount=orientation==='B'?'B/Y':'A/X',letter=a.outputAxis??orientation;
 guard(operation.mounts.includes(mount),'setup');
 guard(state.postProcessor==='mach3'&&o.postProcessor==='mach3'&&o.outputUnit==='mm'&&
  [undefined,'clearanceHeight'].includes(o.retractMethod)&&[undefined,'off'].includes(o.coolant)&&
  ['separateTools','manualPause','controllerTools','massoCycles','ddcsArcs'].every(k=>!o[k])&&
  Object.keys(o).every(k=>['postProcessor','language','outputUnit','uiLanguage','separateTools','manualPause',
   'controllerTools','massoCycles','ddcsArcs','retractMethod','coolant'].includes(k)),'post');
 const post=engine.getPostProcessor(state.postProcessor);
 guard(post.id==='mach3'&&!post.custom&&post.indexed&&
  (operation.family==='rotary.indexed'||post.inverseTime&&a.continuous===true),'post');
 return {orientation,mount,letter,axial:mount[2],example:a.exampleHardware===true};
}
function binding(s){
 const {id,setupId,revision,modelRevision,documentGeneration,machine,options,units,setup,rotation,uiLanguage}=s;
 return [s.tabId,s.projectId,s.identity,s.book,s.model,s.originalModel,s.model?.triangles,JSON.stringify({
  id,setupId,revision,modelRevision,documentGeneration,machine,options,units,setup,rotation,uiLanguage,
  operation:s.setups?.find(row=>row.id===setupId)?.externalOperation})];
}
function current(engine,job,state){
 const pin=prepared.get(job);
 guard(pin&&pin.stamp===JSON.stringify(job),'stale');
 if(state){
  rotarySetup(engine,state,job.contract.operation);
  guard(binding(state).every((item,i)=>item===pin.binding[i]),'stale');
 }
}
export function prepareRotary(engine,contract,state,values,approved=false){
 const {operation}=contract,frame=rotarySetup(engine,state,operation);
 const indexed=operation.family==='rotary.indexed';
 guard((indexed||operation.family==='rotary.cylinder')&&operation.strategy.compensation==='tool-center/1');
 exact(values,['span','depth','reverse',...indexed?[]:['quarters'],...Object.keys(rotaryFields),...Object.keys(cutterFields)]);
 const {diameter,span,depth,length,stockDiameter,feed,plunge,flute,reach,safe,reverse,quarters}=values;
 for(const [key,[,lo,hi]] of Object.entries({...rotaryFields,...cutterFields})){
  const n=values[key];
  guard(grid(n)&&n>=lo&&n<=hi&&(!['feed','plunge','rpm'].includes(key)||Number.isInteger(n)),'tool');
 }
 for(const [k,{min,max}] of Object.entries(operation.strategy.parameters))
  guard(grid(values[k])&&values[k]>=min&&values[k]<=max,'parameters');
 const machine=structuredClone(state.machine),axis=machine.rotaryA;
 guard([length,stockDiameter,span,diameter].every(even)&&typeof reverse==='boolean'&&
  (indexed||Number.isInteger(quarters)&&quarters>=1&&quarters<=4)&&span>diameter+10&&
  depth+.1<=flute&&flute+.1<=reach&&depth<=stockDiameter/8&&diameter<=stockDiameter/4&&
  feed<=Math.min(machine.maxFeed,machine.axes?.[frame.axial.toLowerCase()]?.maxFeed??Infinity)&&
  plunge<=Math.min(feed,machine.axes?.z?.maxFeed??Infinity),'tool');
 const reserve=axis.jaws.depth+(axis.safetyMargin??0)+1;
 guard(length-span>=2*reserve&&(frame.example||axis.jaws.gripDiameter===stockDiameter),'fixtures');
 const sign=reverse?-1:1,end=sign*(indexed?300:90*quarters);
 guard(end>=axis.minAngle&&end<=axis.maxAngle,'travel');
 const config={axis:'A',shape:'cylinder',length,width:stockDiameter,height:stockDiameter,offsetY:0,offsetZ:0,
  clearance:safe,fixtureRadius:0,degreesPerMinute:Math.min(360,axis.maxFeed),reverse};
 const p={operation:'external',tool:'flat',top:0,marginX:0,marginY:0,bottomMargin:0,allowance:0,resolution:.1,
  pathControl:'exact',step:diameter/2,depth,rotarySides:{left:reserve,right:reserve},
  holderDiameter:machine.holderDiameter,holderLength:machine.holderLength};
 for(const key of Object.keys(cutterFields))p[key]=values[key];
 const arc=indexed?0:Math.PI*stockDiameter*quarters/4;
 const input={unit:'mm',points:[[span,diameter,-depth],[length,stockDiameter,arc]]};
 const change=prepareRecipe(contract,values,state,null,frame,approved);
 const job={contract,change,values:{...values},input,config,machine,p,frame,indexed,end};
 prepared.set(job,{stamp:JSON.stringify(job),binding:binding(state)});
 return job;
}

// One signed face slot per local XYZ path. The 1 mm shortening at either
// end identifies each face independently. Developed arc is never modulo 360.
function complete(job,paths){
 const {indexed,values:{span,diameter,depth},input}=job;
 const h=Math.round((span-diameter)*500);
 guard(paths.length===(indexed?6:1),'order');
 for(const [i,path] of paths.entries()){
  guard(path.length===(indexed?2:5),'order');
  const direction=path[0][0]>0?-1:1;
  for(const [j,[x,y,z]] of path.entries()){
   const u=indexed?(j?1:-1)*(h-1000*i):[-h,0,h,0,-h][j];
   guard(x===direction*u/1000&&Math.abs(y-input.points[1][2]*j/4)<1e-10&&z===-depth,'order');
  }
 }
}
function plan(engine,kit,job,paths,external){
 const {p,config,machine,indexed,values:{reverse,depth}}=job;
 const {length,width:d,clearance}=config,r=d/2;
 const safety=kit.guardRotarySetup(config,machine,kit,k=>k);
 const modelSize=indexed?[length,d,d]:[length,Math.PI*d,depth];
 const operations=paths.map((path,i)=>{
  const angle=(reverse?-1:1)*60*i;
  const params=indexed?{...p,rotaryAngle:angle,originRef:'custom',originX:length/2,originY:r,
   originZ:'custom',originZValue:-r,originAxis:'x+'}:{...p,operation:'trace',
   cylinderTrace:{length,diameter:d,clearance,reverse,offsetX:0,angle:0}};
  const result={external,p:params,modelSize,paths:[path.map(([x,y,z])=>[x+length/2,y+modelSize[1]/2,z])]};
  if(indexed)result.origin=engine.resolveOrigin(modelSize,params);
  return {id:i+1,toolNumber:1,name:indexed?'Groove':'Band',result,...indexed?{angle}:{}};
 });
 const rotaryNC=indexed?kit.createRotaryProgram(operations,{...config,postProcessor:'mach3',guard:safety,
  rotaryA:machine.rotaryA,sweepRadius:safety.sweepRadius,acceleration:safety.acceleration},engine):
  kit.createCylindricalProgram(operations,machine,kit,engine,'en','mach3');
 return {external,operations,rotaryNC};
}
export function acceptRotary(engine,kit,job,batch){
 current(engine,job);
 const {paths}=copyCuts(batch,job.contract.operation.maxPoints);
 complete(job,paths);
 // Snap representational noise only, before converting the signed seam.
 for(const path of paths)for(const [j,q] of path.entries())q[1]=job.input.points[1][2]*j/4;
 const {contract,values,config,machine,frame}=job;
 const external={contract,values,config,frame,paths};
 const result=plan(engine,kit,job,paths,external);
 auditRotary(engine,job,result);
 const simulate=job.indexed?kit.createIndexedSimulation:kit.createCylindricalSimulation;
 const sim=simulate(result,config,{machine,quality:'standard'},kit,engine);
 guard(Number.isFinite(sim.plan.duration)&&sim.plan.duration>0,'motion');
 accepted.set(result,{kit,job,stamp:JSON.stringify(result),lines:result.rotaryNC.lines});
 return {result,sim};
}

// Check every native segment and every transfer against the signed recipe.
// A fixed radial plunge followed by a full lift excludes below-stock links.
export function auditRotary(engine,job,result){
 current(engine,job);
 const {rotaryNC:s,external:{paths}}=result;
 complete(job,paths);
 const {values:v,frame:f,machine,config}=job,r=config.width/2;
 const axis=machine.rotaryA,safe=s.safeZ,z=r-v.depth;
 guard(s.rotaryFrame.orientation===f.orientation&&s.rotaryFrame.letter===f.letter&&
  s.rotaryFrame.explicit===(axis.outputAxis!==undefined)&&safe>=r+v.safe-1e-8&&s.toolChanges===0,'motion');
 let count=0;
 const min=[0,0,Infinity],max=[0,0,-Infinity];
 function point([x,y,h,a]){
  guard([x,y,h,a].every(Number.isFinite)&&a>=axis.minAngle&&a<=axis.maxAngle&&
   y===0&&Math.abs(x)+v.diameter/2<=v.span/2+1e-8&&(near(h,z)||near(h,safe)),'motion');
  const xyz=f.orientation==='B'?[0,x,h]:[x,0,h];
  xyz.forEach((n,i)=>{min[i]=Math.min(n,min[i]);max[i]=Math.max(n,max[i]);});
 }
 if(job.indexed){
  guard(s.groups.length===6&&!s.cylindrical&&s.rate>0&&s.rate<=axis.maxFeed,'motion');
  for(const [i,g] of s.groups.entries()){
   const a=(v.reverse?-1:1)*60*i;
   guard(g.angle===a&&g.program.operations.length===1&&Number.isFinite(g.indexSeconds)&&
    g.indexSeconds>=Math.abs(a-(i?s.groups[i-1].angle:0))*60/s.rate-1e-8,'motion');
   const [lo,hi]=paths[i].map(q=>q[0]);
   const expected=[[lo,0,safe],[lo,0,z],[hi,0,z],[hi,0,safe]];
   const cursor=engine.simulationMotionSegments(g.program);
   for(const [j,kind] of ['plunge','cut','rapid'].entries()){
    const m=cursor.next().value;
    guard(m?.kind===kind&&!m.arc,'motion');
    for(const [k,q] of [m.a,m.b].entries()){
     const work=engine.toWork(q,g.program.origin);
     guard(equal(work,expected[j+k]),'motion');point([...work,a]);
    }
    count++;
   }
   guard(cursor.next().done,'motion');
   count+=2; // Stopped index and XY transfer, both at the common lift.
  }
 }else{
  guard(s.cylindrical&&!s.rotaryFinish&&s.moves.length<=500000,'limit');
  const expected=[[0,0,safe,0],[0,0,safe,0]];
  const cut=paths[0].map(([x],j)=>[x,0,z,job.end*j/4]);
  expected.push([cut[0][0],0,safe,0],...cut,[cut.at(-1)[0],0,safe,job.end]);
  const kinds=['dwell','rapid','plunge','cut','cut','cut','cut','rapid'];
  guard(s.moves.length===kinds.length&&s.operations.length===1,'motion');
  let time=0;
  for(const [i,m] of s.moves.entries()){
   guard(m.kind===kinds[i]&&equal(m.a,expected[i])&&equal(m.b,expected[i+1])&&
    m.start===time&&Number.isFinite(m.end)&&m.end>time&&m.operationIndex===0,'motion');
   point(m.a);point(m.b);
   if(m.kind==='cut'){
    const dx=Math.abs(m.b[0]-m.a[0]),da=Math.abs(m.b[3]-m.a[3]);
    guard(m.feed>0&&near(60/m.feed,m.end-time)&&da*m.feed<=axis.maxFeed+1e-8&&
     Math.hypot(dx,r*da*Math.PI/180)*m.feed<=v.feed+1e-8,'motion');
   }
   time=m.end;count++;
  }
  guard(time===s.duration,'motion');
 }
 guard(count<=500000,'limit');
 const ref=machine.retractReference;
 for(const [i,k] of ['X','Y','Z'].entries()){
  const limits=i===2?ref:ref?.parkXY;
  if(limits)guard(max[i]-min[i]<=limits['max'+k]-limits['min'+k]+1e-8,'travel');
 }
}

// Independent, deliberately narrow Mach3 G21 grammar. No additional modal
// changes, macros, arbitrary words, or omitted inverse-time feeds.
export function replayRotary(engine,job,result,text,options){
 const proof=accepted.get(result),s=result.rotaryNC;
 guard(proof?.job===job&&proof.stamp===JSON.stringify(result)&&proof.lines===s.lines,'stale');
 auditRotary(engine,job,result);
 guard(options.postProcessor==='mach3'&&options.workOffset==='G54'&&options.outputUnit==='mm'&&
  text.length<=65536&&!/[^\x20-\x7e\r\n]/.test(text)&&text===Array.from(s.lines(options)).join('\n'),'post');
 const blocks=text.split(/\r?\n/).filter(line=>!/^\([^()]*\)$/.test(line));
 let index=0;
 const block=expected=>guard(blocks[index++]===expected,'post');
 const mm=n=>n.toFixed(3),{letter,axial}=job.frame,{rpm,feed,plunge,depth}=job.values;
 const lift='G0 Z'+mm(s.safeZ),down='G1 Z'+mm(job.config.width/2-depth)+' F'+mm(plunge);
 function setup(){block('G21 G17 G90 G94 G40 G49 G80');block('G54 G61');}
 function spindle(){block('S'+rpm+' M3');block('G4 P3');}
 if(job.indexed){
  const xy=x=>axial==='X'?'X'+mm(x)+' Y0.000':'X0.000 Y'+mm(x);
  block('T1');
  for(const [i,g] of s.groups.entries()){
   setup();block('M5');block(lift);block('G1 '+letter+mm(g.angle)+' F'+mm(s.rate));
   setup();block(lift);spindle();block(lift);
   const [a,b]=result.external.paths[i];
   block('G0 '+xy(a[0]));block(down);
   block(xy(b[0])+' Z'+mm(job.config.width/2-depth)+' F'+mm(feed));
   block(lift);block('M5');
  }
 }else{
  setup();block('M5');block(lift);block('G0 X0.000 Y0.000');
  block('G1 '+letter+'0.00000 F'+mm(s.rate));block('T1');spindle();
  block('G0 '+axial+mm(result.external.paths[0][0][0]));block(down);block('G93');
  for(const m of s.moves.filter(m=>m.kind==='cut'))
   block('G1 '+axial+mm(m.b[0])+' '+letter+m.b[3].toFixed(5)+' F'+m.feed.toFixed(6));
  block('G94');block(lift);block('G94');block('M5');
 }
 block('M30');guard(index===blocks.length,'post');
}
export async function stageRotary(engine,{job,result,read,authorize,preview,consent}){
 const proof=accepted.get(result);
 guard(proof?.job===job&&(preview||proof.preview!==undefined&&!job.change.update&&consent===proof.preview&&!job.frame.example),'stale');
 function active(){
  const state=read();
  current(engine,job,state);
  guard(proof.stamp===JSON.stringify(result)&&proof.lines===result.rotaryNC.lines,'stale');
  const verdict=proof.kit.rotaryOutputReview(state.machine,k=>proof.kit.rotaryGuardText(k,state.uiLanguage??'en'));
  guard(!verdict.blocked&&(!verdict.warning||preview&&job.frame.example),'fixtures');
  return {...state,rotary:job.config};
 }
 active();await authorize();active();
 return engine.stageLocalOutput(active,{preview,rotaryTarget:result,confirmRotary:async sequence=>{
  await authorize();active();
  return sequence===result.rotaryNC&&(preview||consent===proof.preview);
 },
  candidate:{result,rotary:result.rotaryNC,async verify(text,options){
   await authorize();active();
   replayRotary(engine,job,result,text,options);
   if(proof.preview!==undefined)guard(text===proof.preview,'stale');
   else proof.preview=text;
  }}});
}
