import {validateRetractReference} from '../machines/machine-profile.js';
import {validateFixtures} from '../safety/fixtures.js';
import {isUndercutTool,isLateralForm} from '../tools/cutter.js';
import {retractText} from '../i18n/retract-text.js';
import {ncOutputFormat} from './post-processors.js';

// Only native XYZ writers with documented, axis-specific machine moves.
// Do not infer G28 semantics from G53 support (or vice versa).
const g53=new Set(['mach3','mach4','grbl','linuxcnc','fluidnc','masso']);
const g28=new Set(['grbl','linuxcnc']);
export function nativeRetractMethods(id){
 return ['clearanceHeight',...(g53.has(id)?['G53']:[]),...(g28.has(id)?['G28']:[])];
}
export function extraPositioning(options){
 return options.machineReturn!=null||options.retractMethod!==undefined&&options.retractMethod!=='clearanceHeight';
}
export function requirePlannedRetract(options){
 if(extraPositioning(options))throw Error(retractText('unsupported',options.uiLanguage??options.language));
}
export function retractEligible(result){
 const p=result?.p;
 return !!p&&!result.rotaryNC&&!result.customRotary&&!result.tapping&&!result.dovetailTrace&&!result.formLateral&&
  !isUndercutTool(p)&&!isLateralForm(p)&&!p.cylinderTrace&&!p.rotaryFinish&&p.operation!=='tap'&&p.tool!=='tap';
}
// Keep the certified motion writer intact. A preflight checks the complete
// native stream before any additional positioning is exposed, including in
// previews truncated by the UI. Never wrap a custom post or splice CPS text.
export function* positionedNativeLines(makeLines,result,post,options,origin){
 const format=ncOutputFormat(options);
 const fail=key=>{throw Error(retractText(key,options.uiLanguage??options.language));};
 const method=options.retractMethod??'clearanceHeight',data=options.machineReturn;
 if(post.custom||post.id==='estlcam'||!nativeRetractMethods(post.id).includes(method)||options.retractMethod===null)fail('unsupported');
 const machine=method!=='clearanceHeight';
 if(!data||typeof data!=='object'||Array.isArray(data)||!['none','first','park'].includes(data.end)||
    data.end==='park'&&method!=='G53'||!machine&&data.end!=='first')fail('unsupported');
 const targets=result.operations?.map(entry=>entry.result)??[result];
 if(!targets.length||!targets.every(retractEligible)||(options.workOffset??'G54')!=='G54'||options.controllerTools||options.massoCycles||
    options.indexed||options.indexedPost||result.operations&&result.toolChanges!==0)fail('limited');
 const oz=origin?.position?.[2],safe=Number((result.p.safe-oz).toFixed(3));
 if(!Number.isFinite(safe)||!targets.every(item=>item.p.safe===result.p.safe&&
    safe+oz>=(item.fixtureAvoidance?.safeZ??-Infinity)-1e-8&&safe+oz>Math.max(0,item.p.top??0)))fail('motion');
 const fixtures=validateFixtures(options.fixtures);
 const fingerprint=JSON.stringify(fixtures);
 if(targets.some(item=>item.fixtureFingerprint&&item.fixtureFingerprint!==fingerprint))fail('motion');
 const measured=data.zeroZ!==undefined;
 let ref,parkZ;
 if(machine){
  // G53 commands a machine coordinate. G28 uses the controller's own
  // predefined Z. An optional local copy is only evidence for checks.
  if(options.machine&&Object.hasOwn(options.machine,'retractReference')){
   try{ref=validateRetractReference(options.machine.retractReference);}catch{fail('invalid');}
  }
  parkZ=method==='G53'?ref?.parkZ:ref?.storedZ;
  if((method==='G53'||measured)&&!Number.isFinite(parkZ))fail('invalid');
  if(data.end==='park'&&!ref?.parkXY)fail('invalid');
  if(data.confirmed!==true)fail('missing');
  if(measured){
   if(!Number.isFinite(data.zeroZ)||Math.abs(data.zeroZ)>1e6||Number(data.zeroZ.toFixed(3))!==data.zeroZ)fail('measurement');
   if(data.zeroZ<ref.minZ||data.zeroZ>ref.maxZ)fail('travel');
   if(parkZ-data.zeroZ<safe+.001-1e-8)fail('blocked');
  }
 }
 // The initial XY is not known. The machine return can be higher, but
 // even the lower, programmed plane must clear ALL padded fixtures on
 // the way back down. A local avoidance certificate is insufficient.
 if(fixtures.some(f=>safe+oz<=f.z+f.height+f.clearance+1e-8))fail('blocked');
 const end=post.id==='linuxcnc'?'M2':'M30',atSafe='G0 Z'+format.z(safe);
 const up=method==='G53'?['G53 G0 Z'+format.z(parkZ)]:method==='G28'?['G91','G28 Z0','G90']:[];
 // All setup, fixture and travel limits still use millimetres. Check the
 // actual encoded parking coordinates against both end stops.
 if(format.inch&&method==='G53'){
  const mm=Number(format.z(parkZ))*25.4;
  if(mm<ref.minZ-1e-8||mm>ref.maxZ+1e-8)fail('travel');
  if(data.end==='park')for(const axis of ['X','Y']){
   const target=Number(format.xyz(ref.parkXY[axis.toLowerCase()]))*25.4;
   if(target<ref.parkXY['min'+axis]-1e-8||target>ref.parkXY['max'+axis]+1e-8)fail('invalid');
  }
 }
 const pause=post.id==='grbl'||post.id==='linuxcnc'||post.id==='fluidnc'?'G4 P0.01':'G4 P1';
 const inner={...options,retractMethod:'clearanceHeight',machineReturn:undefined};
 // This only recognizes the closed vocabulary of the native generators.
 // A macro, a different origin, a canned cycle or an arc with Z extrema
 // would need additional machine state to prove the move.
 function* checked(){
  let firstXY,started=false,stopped=false,retracted=false,ended=false;
  // Intersect feasible positions of work Z0 for the entire file. When the
  // offset is unknown we can reject an impossible span, never certify a
  // real position. maxZ is only an upper bound for an unrecorded G28.
  let minZero=measured?data.zeroZ:ref?.minZ,maxZero=measured?data.zeroZ:ref?.maxZ;
  if(ref)maxZero=Math.min(maxZero,(parkZ??ref.maxZ)-safe-.001);
  for(const line of makeLines(inner)){
   if(ended)fail('motion');
   if(line.startsWith('(')){yield line;continue;}
   if(/(?:^| )(?:M0?[016]|G43|G9[12]|G5[5-9]|G28|G53|G8[123])(?: |$)/.test(line)||
      machine&&/^(G18|G19)(?: |$)/.test(line))fail('limited');
   if(line===end){
    if(!started||!retracted||!stopped||!firstXY)fail('motion');
    yield* up;
    if(data.end!=='none'){
     // Complete Z before enabling XY, even on a blending controller.
     yield pause;
     yield data.end==='first'?firstXY:'G53 G0 X'+format.xyz(ref.parkXY.x)+' Y'+format.xyz(ref.parkXY.y);
    }
    ended=true;
   }else if(line==='M5')stopped=true;
   else if(/^S\d+ M[34]$/.test(line))stopped=false;
   else if(/^(G[0123](?:[ XYZ]|$)|[XYZ])/.test(line)){
    if(!started){
     if(line!==atSafe)fail('motion');
     // GRBL 1.1 rejects even G28 axis words while G80 is active. Reset
     // the motion mode separately, without commanding any axis.
     if(method==='G28'&&post.id==='grbl')yield 'G0';
     yield* up;
     started=true;
    }
    if(machine&&line.includes('Z')){
     const z=Number(/(?:^| )Z(-?\d+(?:\.\d+)?)(?: |$)/.exec(line)?.[1])*(format.inch?25.4:1);
     if(!Number.isFinite(z))fail('motion');
     if(ref){
      minZero=Math.max(minZero,ref.minZ-z);
      maxZero=Math.min(maxZero,ref.maxZ-z);
      if(minZero>maxZero+1e-8)fail('travel');
     }
    }
    if(!firstXY&&/[XY]/.test(line)){
     if(!retracted||!(format.inch?/^G0 X-?\d+\.\d{8} Y-?\d+\.\d{8}$/:/^G0 X-?\d+\.\d{3} Y-?\d+\.\d{3}$/).test(line))fail('motion');
     firstXY=line;
    }
    retracted=line===atSafe;
   }
   yield line;
  }
  if(!ended)fail('motion');
 }
 for(const line of checked()){/* Check final stop and every Z before streaming. */}
 yield* checked();
}
