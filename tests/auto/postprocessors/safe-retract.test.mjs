import {test} from 'node:test';
import assert from 'node:assert/strict';
import {gcodeLines,resolveOrigin} from '../../../src/cam/engine.js';
import {defaultMachineProfile} from '../../../src/machines/machine-profile.js';
import {postProcessors,getPostProcessor,postRotaryLines} from '../../../src/postprocessors/post-processors.js';
import {createProgram,programGcodeLines} from '../../../src/postprocessors/program.js';
import {setupProgramLines} from '../../../src/postprocessors/setup-program.js';
import {nativeRetractMethods,positionedNativeLines} from '../../../src/postprocessors/safe-retract.js';
import {retractText} from '../../../src/i18n/retract-text.js';

// Shift and rotate the work frame. The first XY is neither machine zero nor
// the first model coordinate. The safe Z of the two operations is shared.
const p={operation:'parallel',tool:'flat',diameter:4,flute:20,resolution:.5,feed:1500,plunge:500,rpm:12000,
 safe:6,depth:5,allowance:0,marginX:0,marginY:0,top:0,direction:'x',originRef:'custom',originX:1,originY:2,
 originZ:'custom',originZValue:.5,originAxis:'y-'};
function entry(n,options={},toolNumber=1){
 const params={...p,...options},modelSize=[20,20,10];
 return {toolNumber,name:'Pass '+n,result:{p:params,modelSize,origin:resolveOrigin(modelSize,params),
  paths:[[[2*n,2,-1],[2*n+2,2,-1],[2*n+2,3,-n]]]}};
}
const single=entry(1).result,program=createProgram([entry(1),entry(2,{safe:8,feed:1050})]);
const job={name:'XYZ',workOffset:'G54',program};
const reference={minZ:-150,maxZ:0,parkZ:-10,storedZ:-15,parkXY:{minX:-300,maxX:300,minY:-50,maxY:300,x:-20,y:150}};
const config=(postProcessor='mach3',retractMethod='G53',end='none')=>({
 postProcessor,language:'en',workOffset:'G54',fixtures:[],machine:{...defaultMachineProfile(),retractReference:structuredClone(reference)},
 retractMethod,machineReturn:{end,zeroZ:-80,confirmed:true}
});
const clearance={retractMethod:'clearanceHeight'},first={...clearance,machineReturn:{end:'first'}};
const g53=['mach3','mach4','grbl','linuxcnc','fluidnc','masso'],g28=['linuxcnc','grbl'];
const startXY='G0 X0.000 Y1.000',parkXY='G53 G0 X-20.000 Y150.000';
function reject(lines,key){
 // A truncated preview must not expose even the first comment on failure.
 assert.throws(()=>lines.next(),error=>error instanceof Error&&(!key||error.message===retractText(key,'en')));
}
function withReturn(baseline,up,xy,initial=up){
 const i=baseline.findIndex(line=>/^G0 Z/.test(line));
 assert.ok(i>0);
 assert.equal(baseline.at(-2),'M5');
 assert.ok(['M2','M30'].includes(baseline.at(-1)));
 return [...baseline.slice(0,i),...initial,...baseline.slice(i,-1),...up,...xy,baseline.at(-1)];
}

test('Clearance Height leaves all ten native XYZ writers and legacy setups byte-stable',()=>{
 assert.equal(postProcessors.length,10);
 for(const {id:postProcessor} of postProcessors){
  const options={postProcessor,language:'en'},explicit={...options,...clearance};
  assert.deepEqual(nativeRetractMethods(postProcessor),['clearanceHeight',
   ...g53.includes(postProcessor)?['G53']:[],...g28.includes(postProcessor)?['G28']:[]]);
  for(const emit of [o=>gcodeLines(single,o),o=>programGcodeLines(program,o),o=>setupProgramLines([job],o)]){
   const baseline=[...emit(options)];
   assert.deepEqual([...emit(explicit)],baseline,postProcessor);
   assert(!baseline.some(line=>/^G(?:53|28)\b/.test(line)));
  }
 }
});

test('Optional end return uses the first programmed XY after full clearance and spindle stop',()=>{
 for(const {id:postProcessor} of postProcessors){
  const options={postProcessor,language:'en'};
  for(const emit of [o=>gcodeLines(single,o),o=>programGcodeLines(program,o)]){
   if(postProcessor==='estlcam'){reject(emit({...options,...first}),'unsupported');continue;}
   const before=[...emit(options)],lines=[...emit({...options,...first})];
   assert.equal(before.find(line=>line.startsWith('G0 X')),startXY);
   assert.match(lines.at(-3),/^G4 P[\d.]+$/);
   assert.deepEqual(lines,withReturn(before,[],[lines.at(-3),startXY]),postProcessor);
  }
 }
});

test('Only supported native posts add machine Z twice per file and optional XY after a barrier',()=>{
 for(const {id} of postProcessors){
  for(const method of ['G53','G28']){
   const supported=(method==='G53'?g53:g28).includes(id);
   if(!supported){
    reject(gcodeLines(single,config(id,method)),'unsupported');
    reject(programGcodeLines(program,config(id,method)),'unsupported');
    continue;
   }
   const up=method==='G53'?['G53 G0 Z-10.000']:['G91','G28 Z0','G90'];
   for(const end of method==='G53'?['none','first','park']:['none','first']){
    const options=config(id,method,end);
    if(id==='linuxcnc'||id==='fluidnc')options.coolant='flood';
    const baseline={...options,...clearance,machineReturn:undefined};
    for(const [target,emit] of [[single,gcodeLines],[program,programGcodeLines]]){
     const normal=[...emit(target,baseline)],actual=[...emit(target,options)];
     const pause=actual.at(-3);
     if(end!=='none')assert.match(pause,/^G4 P[\d.]+$/);
     const initial=id==='grbl'&&method==='G28'?['G0',...up]:up;
     assert.deepEqual(actual,withReturn(normal,up,end==='none'?[]:[pause,end==='first'?startXY:parkXY],initial),id+' '+method+' '+end);
     assert.equal(actual.filter(s=>s===up[0]).length,2);
     // A measurement checks the file, it never defines the return or
     // alters a single CAM move. With no reading, don't assume Z0 = 0.
     const unmeasured={...options,machineReturn:{end,confirmed:true}};
     assert.deepEqual([...emit(target,unmeasured)],actual);
     if(target===program)assert.deepEqual([...setupProgramLines([job],unmeasured)],actual);
     if(target===program)assert.deepEqual([...setupProgramLines([job],options)],actual);
    }
   }
  }
 }
});

test('G28 uses the controller reference, including machines with no local copy',()=>{
 for(const id of g28){
  const options=config(id,'G28');
  const baseline=[...gcodeLines(single,options)];
  delete options.machineReturn.zeroZ;
  delete options.machine.retractReference.storedZ;
  assert.deepEqual([...gcodeLines(single,options)],baseline);
  options.machine=defaultMachineProfile();
  assert.deepEqual([...gcodeLines(single,options)],baseline);
  assert.ok(!baseline.some(line=>/G28\.1|G53|^G28(?! Z0$)/.test(line)));
  options.machineReturn.confirmed=false;
  reject(gcodeLines(single,options),'missing');
  options.machineReturn.confirmed=true;
  for(const ref of [null,{}, {...reference,storedZ:1}]){
   reject(gcodeLines(single,{...options,machine:{retractReference:ref}}),'invalid');
  }
 }
});

test('Without a reading, reject impossible Z spans even on the last cut and retain real zero targets',()=>{
 for(const method of ['G53','G28']){
  const options=config('linuxcnc',method),ref=options.machine.retractReference;
  delete options.machineReturn.zeroZ;
  const key=method==='G53'?'parkZ':'storedZ';
  ref[key]=0;
  delete ref[method==='G53'?'storedZ':'parkZ'];
  delete ref.parkXY;
  // Shared safe Z = 7.5. Only the last operation reaches -2.5.
  ref.minZ=-10;
  const lines=[...gcodeLines(single,options)];
  assert.ok(lines.includes(method==='G53'?'G53 G0 Z0.000':'G28 Z0'));
  reject(programGcodeLines(program,options),'travel');
  ref.minZ=-10.001;
  assert.ok([...programGcodeLines(program,options)].includes('G0 Z7.500'));
  ref[key]=-.001;
  reject(programGcodeLines(program,options),'travel');
  if(method==='G28'){
   delete ref.storedZ;ref.parkZ=0;ref.minZ=-9;
   reject(programGcodeLines(program,options),'travel');
  }
 }
});

test('Unconfirmed, missing, contradictory and out-of-range machine references block the first yield',()=>{
 const options=config(),data=options.machineReturn;
 for(const value of [null,'',NaN,Infinity,-80.0008,'-80']){
  reject(gcodeLines(single,{...options,machineReturn:{...data,zeroZ:value}}),'measurement');
 }
 reject(gcodeLines(single,{...options,machineReturn:{...data,zeroZ:0}}),'blocked');
 reject(gcodeLines(single,{...options,machineReturn:{end:'none',confirmed:true},machine:defaultMachineProfile()}),'invalid');
 for(const confirmed of [0,1,'true',false,undefined])reject(gcodeLines(single,{...options,machineReturn:{...data,confirmed}}),'missing');
 for(const ref of [undefined,{},null,{minZ:-150,maxZ:0,storedZ:-15},{...reference,parkZ:1},
   {...reference,parkZ:-10.0005},{...reference,parkXY:{...reference.parkXY,x:300.001}}]){
  reject(gcodeLines(single,{...options,machine:{retractReference:ref}}),'invalid');
 }
 const noXY=config('mach3','G53','park');
 delete noXY.machine.retractReference.parkXY;
 reject(gcodeLines(single,noXY),'invalid');
 const noStored=config('grbl','G28');
 delete noStored.machine.retractReference.storedZ;
 reject(gcodeLines(single,noStored),'invalid');
 for(const changes of [{retractMethod:'G30'},{retractMethod:null},{machineReturn:undefined},
   {machineReturn:{...data,end:'custom XY'}},{...clearance,machineReturn:{end:'park'}}]){
  reject(gcodeLines(single,{...options,...changes}),'unsupported');
 }
 reject(gcodeLines(single,config('linuxcnc','G28','park')),'unsupported');
});

test('Travel preflight uses the actual work origin, highest shared safe Z and last operation depth',()=>{
 for(const method of ['G53','G28']){
  const options=config('linuxcnc',method),ref=options.machine.retractReference;
  // Machine Z at the first retract is -74.5. Equality is not safe.
  const key=method==='G53'?'parkZ':'storedZ';
  ref[key]=-74.5;
  reject(gcodeLines(single,options),'blocked');
  ref[key]=-74.499;
  assert.ok([...gcodeLines(single,options)].includes('G0 Z5.500'));
  reject(programGcodeLines(program,options),'blocked');
  ref[key]=-10;ref.minZ=-82;
  assert.ok([...gcodeLines(single,options)].includes('G0 Z5.500'));
  // Only the last cut of the second operation reaches machine Z -82.500.
  reject(programGcodeLines(program,options),'travel');
  reject(setupProgramLines([job],options),'travel');
 }
});

test('A padded fixture touching the travel plane blocks new positioning even far from the old path',()=>{
 for(const type of ['box','cylinder']){
  const f={id:'clamp',name:'Clamp',type,x:90,y:30,z:0,height:4,clearance:2};
  const options={...first,language:'en',fixtures:[f]};
  reject(gcodeLines(single,options),'blocked');
  const parking={...config('grbl','G53','park'),fixtures:[f]};
  // Even a high parking point doesn't authorize descending at unknown
  // initial XY when the lower approach plane can touch this clamp.
  reject(gcodeLines(single,parking),'blocked');
  reject(gcodeLines(single,{...parking,machineReturn:{end:'park',confirmed:true}}),'blocked');
  reject(gcodeLines(single,{...parking,machine:defaultMachineProfile(),retractMethod:'G28',machineReturn:{end:'none',confirmed:true}}),'blocked');
  f.height=68.5;
  reject(gcodeLines(single,parking),'blocked');
  f.height=3.999;
  assert.ok([...gcodeLines(single,parking)].includes(parkXY));
  reject(gcodeLines({...single,fixtureFingerprint:JSON.stringify([f])},config()),'motion');
 }
 reject(gcodeLines({...single,fixtureAvoidance:{safeZ:6.001}},config()),'motion');
});

test('Extra positioning cannot leak into other offsets, tool changes, protected cuts or a rotary program',()=>{
 const options=config();
 for(const change of [{workOffset:'G55'},{indexed:true},{indexedPost:'linuxcnc'},{controllerTools:true},{massoCycles:true}]){
  reject(gcodeLines(single,{...options,...change}));
 }
 for(const target of [{rotaryNC:{}},{customRotary:{}},{tapping:{}},{formLateral:{}},{dovetailTrace:{}},
    ...['dovetail','t-slot','keyhole','tap'].map(tool=>({p:{...p,tool}}))]){
  reject(gcodeLines({...single,...target},options),'limited');
  reject(gcodeLines({...single,...target},{...options,machineReturn:{end:'none',confirmed:true}}),'limited');
 }
 const tools=createProgram([entry(1),entry(2,{diameter:3},2)]);
 reject(programGcodeLines(tools,options),'limited');
 reject(programGcodeLines({...tools,toolChanges:0},options),'limited');
 reject(setupProgramLines([{...job,workOffset:'G55'}],options));
 reject(setupProgramLines([job,job],options));
 reject(setupProgramLines([job,{...job,workOffset:'G55'}],{...options,...first}));
 reject(postRotaryLines(()=>[],getPostProcessor('mach3'),[],{},options),'unsupported');
});

test('A damaged final stop, retract or end marker cannot escape in a partial preview',()=>{
 const post=getPostProcessor('mach3'),options=config();
 const prefix=['G21 G17 G90 G94 G40 G49 G80','G54 G64','G0 Z5.500','S12000 M3',startXY,'G1 Z-1.500 F500'];
 for(const tail of [['M5','M30'],['G0 Z5.500','M30'],['G0 Z5.500','M5'],['G0 Z5.500','M5','M30','G0 X0']]){
  reject(positionedNativeLines(()=>[...prefix,...tail],single,post,options,single.origin),'motion');
 }
 for(const command of ['G18','G19','T2 M6','G43 H2','G91','G53 G0 Z0','G28 Z0','G55','G81 Z-3 R1 F150']){
  reject(positionedNativeLines(()=>[...prefix,command,'G0 Z5.500','M5','M30'],single,post,options,single.origin),'limited');
 }
});
