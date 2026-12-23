import {validateRetractReference} from '../machines/machine-profile.js';
import {validateFixtures} from '../safety/fixtures.js';
import {resolveOrigin} from '../cam/engine.js';
import {retractEligible} from './safe-retract.js';
import {retractText} from '../i18n/retract-text.js';

// Run-local diagnostics. Only the axis values requested by the script enter
// QuickJS. Collecting a report never changes which programs are accepted.
export function cpsPositioning(entries,sections,p,options={}){
 const dialect=p.cps.dialect;
 const fail=key=>{throw Error(retractText(key,options.uiLanguage??options.language));};
 const method=p.cps.values.safePositionMethod??'original';
 const fixtures=validateFixtures(options.fixtures),fingerprint=JSON.stringify(fixtures);
 const tools=[...new Set(sections.map(s=>s.values.tool))],workOffset=sections[0].values.workOffset;
 const inch=options.outputUnit==='in';
 if(inch&&(!p.cps.inch||options.indexed||sections.some(s=>s.rotary)))throw Error('CPS · G20 · XYZ');
 // The two reference posts format inch positions to 4 places. Only the
 // clearance plane may be moved to the next higher grid point. Leave every
 // cutting point, reduced link and machine coordinate under normal replay.
 if(inch&&(dialect==='mach3mill'||dialect==='grbl')){
  for(const section of sections){
   const from=section.values.safeZ,to=Math.ceil(from/25.4*10000-1e-9)/10000*25.4;
   if(!Number.isFinite(to)||to<from-1e-10||to>from+.002540001)fail('motion');
   if(Math.abs(to-from)<1e-10)continue;
   section.values={...section.values,safeZ:to};
   section.events=section.events.map(e=>e.z===from&&(e.type==='rapid'||e.type==='retract')?{...e,z:to}:e);
  }
 }
 const safeZ=Math.max(...sections.map(s=>s.values.safeZ));
 const context={dialect,method,workOffset,tools,safeZ,outputUnit:options.outputUnit??'mm',hasFixtures:fixtures.length>0,requirements:new Set(),warnings:[]};
 // Keep these constraints on the host. Check the actual rounded travel
 // as well as the metric envelope of the incoming CAM records.
 if(inch){
  if(options.machine?.retractReference)context.inchLimits=validateRetractReference(options.machine.retractReference);
  if(method!=='clearanceHeight')context.zeroZ=options.machineReturn?.zeroZ;
  context.maxFeed=options.machine?.maxFeed;
 }
 // Generic scripts may have multiple setups or rotary sections. They
 // receive advisories without any of the four XYZ-specific exceptions.
 if(!dialect){
  context.originalReturns=tools.length===1&&sections.every(s=>!s.setupChange&&!s.rotary&&s.values.workOffset===workOffset)&&
   !options.indexed&&!fixtures.length&&method!=='clearanceHeight';
  if(context.originalReturns&&options.machine?.retractReference)
   context.limits=validateRetractReference(options.machine.retractReference);
  return context;
 }
 for(const {result,values} of entries){
  if(!retractEligible(result)||workOffset!==values.workOffset)fail('limited');
  const oz=(result.origin??resolveOrigin(result.modelSize,result.p)).position[2];
  const plane=values.safeZ+oz;
  if(!Number.isFinite(plane)||plane<=Math.max(0,result.p.top??0)||
     plane<(result.fixtureAvoidance?.safeZ??-Infinity)-1e-8||
     result.fixtureFingerprint&&result.fixtureFingerprint!==fingerprint||
     fixtures.length&&(!result.fixtureFingerprint||result.fixtureAvoidance?.version!==1))fail('motion');
  // The first traverse starts at unknown XY. Local detours around clamps
  // prove nothing for that traverse or the controller's home position.
  if(fixtures.some(f=>plane<=f.z+f.height+f.clearance+1e-8))fail('blocked');
 }
 if(method==='clearanceHeight')return context;
 const data=options.machineReturn;
 if(tools.length!==1||workOffset!=='G54'||options.indexed||options.controllerTools||options.massoCycles||
    !data||typeof data!=='object'||Array.isArray(data)||data.end!=='none')fail('limited');
 let ref;
 if(options.machine&&Object.hasOwn(options.machine,'retractReference')){
  try{ref=validateRetractReference(options.machine.retractReference);}catch{fail('invalid');}
 }
 const g53=method==='G53',target=g53?ref?.parkZ:ref?.storedZ;
 if(g53&&(!Number.isFinite(target)||dialect==='mach3mill'&&!ref.parkXY))fail('invalid');
 // G28 uses a zero incremental intermediate move. The saved absolute
 // destination on the control is never sent or initialized by this API.
 context.returnAxes=g53?{z:target}:{z:0};
 if(g53&&ref.parkXY){
  const {x,y}=ref.parkXY;
  Object.assign(context.returnAxes,{x,y});
 }
 if(Number.isFinite(target))context.parkZ=target;
 const measured=data.zeroZ!==undefined;
 if(measured){
  if(!Number.isFinite(target))fail('invalid');
  if(!Number.isFinite(data.zeroZ)||Math.abs(data.zeroZ)>1e6||Number(data.zeroZ.toFixed(3))!==data.zeroZ)fail('measurement');
  if(data.zeroZ<ref.minZ||data.zeroZ>ref.maxZ)fail('travel');
  if(target-data.zeroZ<safeZ+.001-1e-8)fail('blocked');
 }
 if(ref){
  let lo=measured?data.zeroZ:ref.minZ;
  let hi=Math.min(measured?data.zeroZ:ref.maxZ,(target??ref.maxZ)-safeZ-.001);
  for(const section of sections)for(const e of section.events)if(e.z!==undefined){
   lo=Math.max(lo,ref.minZ-e.z);hi=Math.min(hi,ref.maxZ-e.z);
   if(lo>hi+1e-8)fail('travel');
  }
 }
 return context;
}

// Match just the documented start/end envelopes. Returning to machine
// coordinates never consumes a planned CAM event. A G28 incremental block
// requires its own G90 reset before any further executable instruction.
export function cpsReturnBlock(ctx,g,w,state,fail){
 const g28=g.includes(28),g53=g.includes(53);
 if(ctx?.restoreAbsolute){
  if(g.length!==1||g[0]!==90||Object.keys(w).length)fail('machine-coordinate retract plane');
  ctx.restoreAbsolute=false;
  return false;
 }
 if(!g28&&!g53)return false;
 const reject=()=>fail('machine-coordinate retract plane');
 if(!ctx||g.length!==2||
    !g.includes(g28?91:0)||!state.absolute||!state.metric||state.inverse)reject();
 const keys=Object.keys(w),zOnly=keys.length===1&&w.Z!==undefined;
 // A generic post may specify its own destination instead of requesting
 // one from machineConfiguration. Only accept an isolated Z return at a
 // program boundary and optional XY parking after the final Z return.
 // The controller's stored position is never populated by the CAM.
 if(ctx.originalReturns){
  const method=g28?'G28':'G53',ref=ctx.limits;
  if(ctx.method!=='original'&&ctx.method!==method||state.spindle||!state.initial&&!state.finished)reject();
  if(zOnly){
   if(ctx.finalReturn||state.initial&&ctx.initialReturn||g28&&w.Z!==0||
      g53&&ref&&(w.Z<ref.minZ||w.Z>ref.maxZ||ref.parkZ!=null&&w.Z!==ref.parkZ))reject();
   if(state.initial)ctx.initialReturn=true;
   else ctx.finalReturn=true;
   ctx.parkZ=g53?w.Z:ref?.storedZ;
   ctx.requirements.add('reference');
  }else{
   if(!state.finished||!ctx.finalReturn||ctx.parked||keys.length!==2||w.X===undefined||w.Y===undefined||
      g28&&(w.X!==0||w.Y!==0)||g53&&ref?.parkXY&&(w.X!==ref.parkXY.x||w.Y!==ref.parkXY.y))reject();
   ctx.parked=true;
   if(g53)ctx.parkXY={x:w.X,y:w.Y};
   ctx.requirements.add('parking');
  }
  ctx.method=method;
  ctx.restoreAbsolute=g28;
  return true;
 }
 if(ctx.method!==(g28?'G28':'G53')||!ctx.returnAxes)reject();
 if(zOnly){
  const atStart=state.initial&&!ctx.initialReturn&&!state.spindle;
  const atEnd=state.finished&&ctx.initialReturn&&!ctx.finalReturn;
  if(!atStart&&!atEnd||w.Z!==ctx.returnAxes.z||atEnd&&!g28&&!state.stopped)reject();
  if(atStart){
   ctx.initialReturn=true;
   if(!state.stopped)ctx.requirements.add('spindle');
  }
  else ctx.finalReturn=true;
  ctx.requirements.add('reference');
 }else{
  if(!state.finished||!ctx.finalReturn||ctx.parked||keys.length!==2||w.X===undefined||w.Y===undefined)reject();
  if(g28){
   if(ctx.dialect!=='grbl'||w.X!==0||w.Y!==0||!state.spindle)reject();
  }else{
   if(!state.stopped||w.X!==ctx.returnAxes.x||w.Y!==ctx.returnAxes.y)reject();
   ctx.parkXY={x:w.X,y:w.Y};
  }
  ctx.parked=true;
  ctx.requirements.add('parking');
 }
 ctx.restoreAbsolute=g28;
 return true;
}
