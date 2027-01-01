// @ts-check
// P29. Original engine.generate() only. No program, post output or hardware.
// Distinguish the selected controller from the machine's tapping declaration.
import assert from 'node:assert/strict';
import {generate} from '../../../src/cam/engine.js';
import {drillHoleFromProfile} from '../../../src/cam/2d/drilling.js';
import {postProcessors} from '../../../src/postprocessors/post-processors.js';
import {defaultMachineProfile,tappingMachineKey} from '../../../src/machines/machine-profile.js';
import {tapFeed,tapToolDefaults} from '../../../src/tools/tap-tool.js';
import {threadToolDefaults} from '../../../src/tools/thread-mill.js';
import {dxfPaths,dxfStockModel,readDXF,prepareDXFDrawing} from '../../../src/importers/dxf.js';

// Same mixed DXF/manual center arrangement as tests/auto/2d/tapping.test.mjs.
const raw=readDXF([0,'SECTION',2,'HEADER',9,'$INSUNITS',70,4,0,'ENDSEC',0,'SECTION',2,'ENTITIES',
 0,'LWPOLYLINE',90,4,70,1,10,0,20,0,10,52,20,0,10,52,20,28,10,0,20,28,
 0,'CIRCLE',10,12,20,14,40,2.5,0,'ENDSEC',0,'EOF',''].join('\n'));
const plate=dxfStockModel(prepareDXFDrawing(raw,{name:'Plate.dxf',unit:'mm',thickness:12}));
const circle=drillHoleFromProfile('dxf',dxfPaths(plate.dxf).find(path=>path.circle));
const manual={kind:'manual',xy:[40,14]};
const block={size:[52,28,12],triangles:[]};
const blank={top:0,safe:6,marginX:0,marginY:0,bottomMargin:0,areaMode:'stock',originRef:'stock',originPoint:4,
 originAxis:'x+',originZ:'model-top',limitBottomRef:'custom',limitBottomOffset:-8,resolution:.4,step:1,blankConfirmed:true};
const tap={...blank,...tapToolDefaults,operation:'tap',tapLeadLength:2,drillHoles:[circle,manual],drillRetract:3,
 drillPilotDepth:10,rpm:400,feed:400,plunge:400};
const thread={...blank,...threadToolDefaults,operation:'thread',depth:1,step:1,allowance:0,axialAllowance:0,meshTolerance:.01,
 millDirection:'climb',threadStandard:'custom',threadSide:'internal',threadHand:'right',threadDiameter:8,threadPitch:1.25,
 pilotDiameter:6.8,holeClearance:.5,threadStarts:1,threadPasses:1,finishPasses:0,radialCorrection:0,drillHoles:[manual]};
const rigid={controller:'linuxcnc',synchronized:true,positionFeedback:true,reversible:true,minRPM:100,maxRPM:800,overrun:.8};
const machine={...defaultMachineProfile(),name:' XYZ · Macho ',id:'rigid-29',tapping:rigid,holderDiameter:18,holderLength:24};
const setup={machine,postProcessor:'linuxcnc'};

function synchronized(rpm,pitch=1){
 const feed=tapFeed({rpm,threadPitch:pitch});
 return {rpm,threadPitch:pitch,feed,plunge:feed};
}

/** @typedef {{id:string,input:object,error?:string,expected?:any}} Case */
export function cases(){
 /** @type {Case[]} */
 const rows=[];
 /** @param {string} name @param {any} p @param {any} [context] */
 function sample(name,p,context=setup,denied=false,wrapper=''){
  const id='compatibility-'+p.operation+'-'+name;
  const model=p.operation==='tap'?plate:block;
  const input=structuredClone({model,p,...(wrapper?{[wrapper]:context}:context)});
  let expected;
  try{
   expected=generate(structuredClone(model),structuredClone(p),undefined,structuredClone(context));
  }catch(error){
   if(!denied||!(error instanceof Error)||error.constructor!==Error)throw Error(id,{cause:error});
   rows.push({id,input,error:error.message});
   return;
  }
  assert(!denied,id+' should have been refused by the reference');
  assert(expected.paths.length,id);
  if(p.operation==='tap'){
   assert.equal(expected.tapping.key,tappingMachineKey(context.machine),id);
   assert.equal(expected.p.feed,tapFeed(p),id);
   assert.equal(expected.p.plunge,expected.p.feed,id);
   assert.equal(expected.paths.length,p.drillHoles.length,id);
   for(const path of expected.paths){
    assert.equal(path.length,3,id);
    assert.deepEqual(path[0],path[2],id);
    assert(path[0][2]<expected.tapping.upper&&path[1][2]>expected.tapping.lower,id);
   }
  }
  rows.push({id,input,expected});
  return expected;
 }
 /** @param {string} name @param {object} changes @param {boolean} [denied] @param {any} [params] */
 function rig(name,changes,denied=true,params=tap){
  return sample(name,params,{...setup,machine:{...machine,...changes}},denied);
 }
 /** @param {string} name @param {object} changes @param {boolean} [denied] @param {any} [params] */
 function capability(name,changes,denied=true,params=tap){
  return rig(name,{tapping:{...rigid,...changes}},denied,params);
 }
 const left={...tap,tapKind:'form',threadHand:'left',pilotDiameter:5.5,...synchronized(480,.75)};
 const outside={...thread,threadSide:'external',pilotDiameter:8,holeClearance:4.25,threadMinorDiameter:6.7};
 // A selected post constrains rigid tapping. The thread mill has XYZ paths
 // in generate() for every catalog entry. This makes no assertion about NC.
 for(const {id} of postProcessors){
  const other=id!=='linuxcnc';
  const context={machine,postProcessor:id};
  sample('post-'+id,left,context,other,'jobContext');
  sample('post-'+id,{...outside,threadHand:'left'},context,false,'job');
  if(other)capability('profile-'+id,{controller:id});
 }
 sample('implicit-post',tap,{machine});
 sample('no-post-no-capability',tap,{machine:defaultMachineProfile()},true);
 sample('post-without-machine',left,{postProcessor:'linuxcnc'},true);
 sample('unregistered-post',left,{machine,postProcessor:'custom-unresolved'},true);
 sample('no-sync-needed',thread,{machine:defaultMachineProfile(),postProcessor:'grbl'});
 for(const key of Object.keys(rigid)){
  const incomplete={...rigid};
  Reflect.deleteProperty(incomplete,key);
  rig('missing-'+key,{tapping:incomplete});
 }
 for(const [name,changes] of Object.entries({
  unsynchronized:{synchronized:false},irreversible:{reversible:false},feedback:{positionFeedback:1},
  unknown:{other:true},inverted:{minRPM:501,maxRPM:500},zero:{minRPM:0},fraction:{minRPM:100.25},
  fractionalMaximum:{maxRPM:800.5},excess:{maxRPM:1000001},undershoot:{overrun:.000999},excessOverrun:{overrun:10000.001},
  stringOverrun:{overrun:'0.8'},stringRPM:{minRPM:'100'}
 }))capability(name,changes);
 capability('single-speed',{minRPM:400,maxRPM:400},false);
 capability('overrun-minimum',{overrun:.001},false);
 capability('overrun-maximum',{overrun:10000});
 for(const rpm of [99,100,800,801]){
  sample('range-'+rpm,{...tap,...synchronized(rpm)},setup,rpm<100||rpm>800);
 }
 const exact={...tap,...synchronized(481,.752345)};
 const speed=exact.feed;
 for(const [name,reduction] of Object.entries({at:0,below:.000001})){
  const maxFeed=speed-reduction;
  rig('machine-feed-'+name,{maxFeed},reduction>0,exact);
  rig('axis-feed-'+name,{axes:{x:{maxFeed:1},y:{maxFeed:2},z:{maxFeed}}},reduction>0,exact);
 }
 const testDepth={...tap,drillPilotDepth:8.802,drillRetract:3.001,safe:3.802};
 capability('overshoot-rounded',{overrun:.8004},false,testDepth);
 capability('overshoot-low',{overrun:.8004},true,{...testDepth,drillPilotDepth:8.80199});
 capability('overshoot-high',{overrun:.8004},true,{...testDepth,safe:3.80149});
 for(const axis of [false,true]){
  const override=axis?{axes:{z:{acceleration:20}}}:{acceleration:20,axes:{z:{acceleration:100}}};
  for(const retract of [1.112,1.113]){
   rig('acceleration-'+Number(axis)+'-'+retract,override,retract===1.112,{...tap,drillRetract:retract});
  }
 }
 // The normalized machine name, axis limits and declaration identify the
 // tapping setup independently from empty or previously saved holder fields.
 const first=rig('trim-name',{name:'  Bancada Ω   ',axes:{x:{},y:{maxFeed:450},z:{acceleration:140}}},false);
 const second=rig('distinct-id',{id:'rigid-30',name:'Bancada Ω',axes:{z:{acceleration:140}}},false);
 assert(first&&second);
 assert.notEqual(first.tapping.key,second.tapping.key);
 rig('holder-cleared',{holderDiameter:'',holderLength:null},false,{...tap,holderDiameter:42,holderLength:60});
 // Multiple faults must report the first field in the reference order.
 const notRigid={...rigid,synchronized:false};
 rig('name-before-id',{name:' ',id:'bad id',tapping:notRigid});
 rig('id-before-capability',{id:'bad id',tapping:notRigid});
 rig('feed-before-capability',{maxFeed:0,tapping:notRigid});
 rig('axes-before-capability',{axes:{z:{maxFeed:'450'}},tapping:notRigid});
 rig('axis-order',{axes:{z:{maxFeed:0},x:{acceleration:-1}}});
 rig('axis-fields',{axes:{z:{acceleration:-1,maxFeed:0}}});
 rig('missing-limits',{axes:null});
 rig('name-length',{name:'á'.repeat(81)});
 rig('thread-holder-order',{holderDiameter:'',holderLength:0,tapping:notRigid},true,thread);
 rig('thread-global-axis',{maxFeed:3000,axes:{z:{maxFeed:-1}}},true,thread);
 rig('thread-no-feedback',{tapping:{...rigid,positionFeedback:false}},true,thread);
 rig('machine-maxima',{rapidFeed:1e6,maxFeed:1e6,acceleration:1e5,junctionDeviation:100,toolChangeSeconds:86400},false);
 rig('machine-minima',{junctionDeviation:0,toolChangeSeconds:0,holderLength:null,holderDiameter:null},false);
 rig('bad-name',{name:'  '});
 rig('bad-id',{id:'fora da faixa'});
 for(const [name,changes] of Object.entries({
  acceleration:{acceleration:0},rapid:{rapidFeed:1000001},feed:{maxFeed:-1},deviation:{junctionDeviation:-1},
  changeTime:{toolChangeSeconds:86401},holder:{holderLength:-2},holderWidth:{holderDiameter:0},
  axisUnknown:{axes:{a:{maxFeed:500}}},axisMissing:{axes:{z:null}},axisExtra:{axes:{y:{speed:4}}},
  axisFeed:{axes:{z:{maxFeed:0}}},axisAcceleration:{axes:{x:{acceleration:100001}}}
 }))rig('invalid-'+name,changes);

 for(const [name,changes] of Object.entries({
  lead:{tapLeadLength:15},pilot:{pilotDiameter:6},pitch:{threadPitch:6},thread:{threadSide:'external'},
  form:{tapKind:'spiral'},tool:{shankDiameter:0},reach:{flute:26},clearance:{drillRetract:.00099},
  synchronized:{feed:400.0000001},depth:{flute:8.799},entry:{limitTopRef:'custom',limitTopOffset:-1},
  noCenters:{drillHoles:[]},duplicate:{drillHoles:[manual,manual]},boundary:{drillHoles:[{kind:'manual',xy:[2.9,9]}]}
 }))sample('invalid-'+name,{...tap,...changes},setup,true);
 for(const originAxis of ['x+','y+','x-','y-']){
  sample('mixed-'+originAxis,{...left,originAxis,originZ:'custom',originZValue:-.01255,limitBottomOffset:-7.9753});
 }

 // Combine hand, direction, internal/boss geometry and the actual start count.
 for(const stock of [thread,outside]){
  for(const threadHand of ['left','right']){
   for(const millDirection of ['conventional','climb']){
    for(const threadStarts of [1,3,4]){
     const id=[stock.threadSide,threadHand,millDirection,threadStarts].join('-');
     sample(id,{...stock,threadHand,millDirection,threadStarts,originAxis:'y-',radialCorrection:.0125});
    }
   }
  }
 }
 for(const threadTeeth of [2,4,6]){
  for(const stock of [thread,outside]){
   const tool={...stock,threadTeeth,threadPitchMin:1.25,flute:1.2+(threadTeeth-1)*1.25,neckLength:10};
   sample('multiform-'+stock.threadSide+'-'+threadTeeth,tool);
   sample('multi-start-'+stock.threadSide+'-'+threadTeeth,{...tool,threadStarts:2},setup,true);
  }
 }
 sample('external-rim',{...outside,drillHoles:[{kind:'manual',xy:[7,14]}]});
 sample('external-auto-minor',{...outside,threadMinorDiameter:0,finishPasses:1});
 sample('custom-55',{...thread,threadAngle:55,finishPasses:1,threadPasses:3});
 sample('offset',{...thread,originZ:'custom',originZValue:.12345,limitBottomOffset:-6.12345,meshTolerance:.003});
 sample('two-centers',{...thread,drillHoles:[{kind:'manual',xy:[12.375,13.625]},manual],threadStarts:2});
 for(const [name,changes] of Object.entries({
  teeth:{threadTeeth:65},fractional:{threadTeeth:1.2},pitchMin:{threadPitchMin:1.26},neck:{neckLength:0},
  toothSpan:{threadTeeth:4,threadPitchMin:1.25},angle:{threadStandard:'iso',threadSize:'M8x1.25',threadAngle:55},
  reach:{neckLength:28},length:{neckLength:5},helix:{threadStarts:4,limitBottomOffset:-5},
  starts:{threadStarts:1.5},passes:{threadPasses:21},pitchRange:{threadPitchMax:1.2},
  overlap:{drillHoles:[manual,{kind:'manual',xy:[42,14]}]},tolerance:{meshTolerance:.0008}
 }))sample('invalid-'+name,{...thread,...changes},setup,true);
 for(const [name,changes] of Object.entries({
  radial:{holeClearance:4.2499},blank:{pilotDiameter:8.002},minor:{threadMinorDiameter:8},
  profile:{threadAngle:55,threadMinorDiameter:0},neck:{threadMinorDiameter:6},crossing:{drillHoles:[{kind:'manual',xy:[3.999,14]}]}
 }))sample('external-'+name,{...outside,...changes},setup,true);
 return rows;
}
