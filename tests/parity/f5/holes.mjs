// @ts-check
// P27–29. Inputs follow tests/auto/2d/{drilling,drilling-cycles,flat-drilling,
// hole-milling,screw-seat,tapping}.test.mjs. Keep generate() as the oracle.
import assert from 'node:assert/strict';
import {generate} from '../../../src/cam/engine.js';
import {drillHoleFromProfile,pickDrillingProfile,suggestDrillingHeights} from '../../../src/cam/2d/drilling.js';
import {defaultToolForOperation} from '../../../src/tools/tool-library.js';
import {threadStandards} from '../../../src/cam/2d/thread-standards.js';
import {matchingHoleCenters} from '../../../src/ui/hole-milling-ui.js';
import {matchSTEPProfile} from '../../../src/importers/step-profiles.js';
import {postProcessors} from '../../../src/postprocessors/post-processors.js';
import {threadToolDefaults} from '../../../src/tools/thread-mill.js';
import {tapToolDefaults} from '../../../src/tools/tap-tool.js';
import {defaultMachineProfile} from '../../../src/machines/machine-profile.js';
import {dxfPaths,dxfStockModel,readDXF,prepareDXFDrawing} from '../../../src/importers/dxf.js';
import {screwSeatSuggestion} from '../../../src/cam/2d/screw-standards.js';

const model={size:[50,40,12],triangles:[]};
const centers=[[10,10],[30,20]].map(xy=>({kind:'manual',xy}));
const stock={top:0,safe:10,areaMode:'stock',originRef:'stock',limitBottomRef:'custom',limitBottomOffset:-10,
 resolution:.5,step:1,feed:300,rpm:3000,drillHoles:centers};
const base={...stock,operation:'drill',drillPeck:4,drillRetract:2};
const cycles={
 simple:{},peck:{},chipBreak:{drillChipLift:.25},dwell:{drillDwell:.125,drillDwellUnit:'milliseconds'},
 center:{limitBottomOffset:-4},
 ream:{pilotDiameter:5.8,drillPilotDepth:12,blankConfirmed:true},
 countersink:{limitBottomOffset:-3,pilotDiameter:5,drillPilotDepth:12,blankConfirmed:true}
};
/** @param {keyof typeof cycles} cycle */
function drill(cycle){
 const kind=cycle==='ream'?'reamer':cycle==='center'||cycle==='countersink'?cycle:'twist';
 return {...base,...defaultToolForOperation([],'drill',kind),drillCycle:cycle,...cycles[cycle]};
}
const one=[{kind:'manual',xy:[15,15]}];
const bore={...stock,operation:'bore',tool:'flat',drillHoles:one,boreMode:'helical',boreDiameter:8,pilotDiameter:0,diameter:4,
 flute:12,reach:16,depth:1,step:1,allowance:0,axialAllowance:0,meshTolerance:.01,millDirection:'climb',radialCorrection:0,
 finishPasses:1,safe:5,feed:800,plunge:300,rpm:10000,limitBottomOffset:-4};
const thread={...bore,...threadToolDefaults,operation:'thread',tool:'threadMill',threadSide:'internal',threadHand:'right',
 threadStarts:1,threadPasses:2,threadDiameter:8,threadPitch:1.25,pilotDiameter:6.8,blankConfirmed:true,holeClearance:.5,
 threadStandard:'custom',limitBottomOffset:-6};
const cone={...stock,operation:'screwSeat',seatType:'countersink',pilotDiameter:3.4,seatDiameter:6,seatAngle:90,
 seatPilotDepth:8,seatTipOffset:.1,blankConfirmed:true,depth:.5,safe:5,millDirection:'climb',meshTolerance:.01,
 tool:'vbit',diameter:10,tipDiameter:.2,vAngle:90,flute:9,plunge:100,reach:12};
const flat={...cone,tool:'flat',seatType:'counterbore',diameter:4,shankDiameter:4,flute:9,reach:23,
 pilotDiameter:6.6,seatDiameter:11,seatDepth:6.5,step:1.3,depth:2,drillHoles:one};
const tap={...stock,...tapToolDefaults,operation:'tap',tapLeadLength:2,blankConfirmed:true,drillRetract:3,
 drillPilotDepth:10,feed:400,plunge:400,rpm:400,safe:6,originPoint:4,originAxis:'x+',originZ:'model-top',limitBottomOffset:-8};
const tapping={controller:'linuxcnc',synchronized:true,positionFeedback:true,reversible:true,minRPM:100,maxRPM:800,overrun:.8};
const machine={...defaultMachineProfile(),id:'rigid-test',tapping};
const job={machine,postProcessor:'linuxcnc'};


export function cases(){
 /** @type {{id:string,input:object,expected?:any,error?:string}[]} */
 const results=[];
 /** @param {string} label @param {object} input @param {()=>any} evaluate */
 function record(label,input,evaluate){
  const id='holes-'+label;
  const refuse=label.startsWith('deny-');
  let expected;
  try{
   expected=evaluate();
  }catch(error){
   if(!refuse||!(error instanceof Error)||error.constructor!==Error)throw Error(id,{cause:error});
   results.push({id,input,error:error.message});
   return;
  }
  assert(!refuse,id);
  results.push({id,input,expected});
 }
 /** @param {string} label @param {object} p @param {object} context @param {any} piece */
 function plan(label,p,context={},piece=model){
  record(label,{model:piece,p,...context},()=>{
   const result=generate(piece,p,undefined,context);
   assert(result.paths.length>0);
   return result;
  });
 }
 /** @param {string} label @param {object} p @param {Record<string,object>} changes @param {object} context */
 function reject(label,p,changes,context={}){
  for(const [name,patch] of Object.entries(changes))plan('deny-'+label+'-'+name,{...p,...patch},context);
 }

 for(const cycle of /** @type {(keyof typeof cycles)[]} */ (Object.keys(cycles)))plan('drill-'+cycle,drill(cycle));
 plan('drill-offset',{...drill('peck'),originAxis:'y-',originZ:'custom',originZValue:-.1135,
  limitBottomOffset:-7.5332,top:1.0002,drillPeck:1.1111});
 plan('drill-dwell-min',{...drill('dwell'),drillDwell:.001,drillDwellUnit:'seconds'});
 plan('drill-flat-tip',{...drill('simple'),drillAngle:180});
 plan('drill-no-limits',{...drill('simple'),limitBottomOffset:undefined,limitBottomRef:undefined});
 const indexed={...drill('peck'),marginX:1,marginY:2,rotaryAngle:90,originZ:'custom',originZValue:-6,limitBottomOffset:-3};
 plan('drill-indexed',indexed,{}, {...model,orientation:[90,0,0]});
 plan('drill-indexed-explicit',{...indexed,indexedDepth:1,rotarySides:{left:2,right:3}});
 plan('deny-drill-range',indexed,{rotaryRange:{lo:-12,hi:10}});
 // The worker accepts the resolved context either directly or inside the
 // request. Pass only the corresponding job object to the JS engine.
 function nested(label,p,job,field='job'){
  record(label,{model,p,[field]:job},()=>generate(model,p,undefined,job));
 }
 nested('deny-range-low',indexed,{rotaryRange:{lo:-12}});
 nested('deny-range-high',indexed,{rotaryRange:{hi:4}},'jobContext');
 nested('deny-range-invalid',indexed,{rotaryRange:{lo:'invalid'}});
 nested('drill-indexed-range',indexed,{rotaryRange:{lo:-19,hi:14}});
 nested('drill-holder',drill('simple'),{machine:{...defaultMachineProfile(),holderDiameter:16,holderLength:20}});
 plan('drill-disabled-lead',{...drill('peck'),leads:{enabled:false}});
 reject('foreign',drill('peck'),{
  lead:{leads:{enabled:true}},invalid:{leads:{enabled:true,in:{radius:1,angle:0}}},
  position:{leads:{enabled:true,entry:{mode:'required',x:1}}},empty:{leads:{}},
  vertical:{profilePassMode:'vertical'},adaptive:{adaptiveMotion:'exact'},strategy:{adaptiveStrategy:'auto'},
  checkbox:{adaptiveHybrid:true},adaptive2d:{adaptive2dStrategy:'engagement'},motion:{adaptive2dMotion:'hybrid'},
  helix:{adaptive2dHelixDiameter:.05},finish:{adaptive2dFinish:true},finishFlag:{adaptive2dFinish:1},
 });
 reject('indexed',indexed,{side:{rotarySides:{left:.9,right:4}},narrow:{rotarySides:{left:26,right:26}},
  border:{drillHoles:[{kind:'manual',xy:[2,10]}]}});
 plan('drill-deep',{...drill('simple'),limitBottomOffset:-15});
 plan('drill-mount',{...drill('simple'),holderDiameter:26,holderLength:34},{machine:defaultMachineProfile()});
 plan('drill-center-no-tip',{...drill('center'),drillTipDiameter:0});
 plan('drill-dwell-unspecified',{...drill('dwell'),drillDwellUnit:undefined});
 for(const angle of [15,60,82,90,100,120,130,135,140,150,170,179.99999]){
  plan('drill-angle-'+angle,{...drill('simple'),drillAngle:angle,flute:30});
 }
 for(const cycle of /** @type {const} */ (['chipBreak','dwell','center','ream','countersink'])){
  reject(cycle,drill(cycle),{rotary:{rotaryAngle:45},wrongKind:{drillKind:'boring'},unsafe:{safe:1}});
 }
 reject('drill',drill('simple'),{
  empty:{drillHoles:[]},duplicate:{drillHoles:[centers[0],{kind:'manual',xy:[10.0004,10]}]},
  source:{drillHoles:[{kind:'dxf',profileId:0,xy:[15,15]}]},outside:{drillHoles:[{kind:'manual',xy:[-1,3]}]},
  angle:{drillAngle:181},flute:{flute:3},retract:{drillRetract:.0001},safe:{safe:1},
  tool:{tool:'ball'},cycle:{drillCycle:'unknown'},kind:{drillCycle:'ream'},diameter:{diameter:0},
  flat:{tool:'flat',flatDrillAuthorized:true,drillAngle:180,plunge:300}
 });
 reject('peck',drill('peck'),{tiny:{drillPeck:.0009},budget:{drillPeck:.001,drillHoles:
  Array.from({length:11},(_,i)=>({kind:'manual',xy:[i+2,20]}))}});
 reject('chip',drill('chipBreak'),{lift:{drillChipLift:4},rounding:{drillChipLift:.00101}});
 reject('dwell',drill('dwell'),{unit:{drillDwellUnit:'minutes'},time:{drillDwell:60.001},fraction:{drillDwell:.00101}});
 reject('center',drill('center'),{pilot:{drillPilotLength:.001},cone:{limitBottomOffset:-8}});
 reject('ream',drill('ream'),{blank:{blankConfirmed:false},pilot:{drillPilotDepth:10},diameter:{pilotDiameter:6}});
 reject('sink',drill('countersink'),{rim:{limitBottomOffset:-.1},border:{drillHoles:[{kind:'manual',xy:[.1,5]}]},
  overlap:{drillHoles:[centers[0],{kind:'manual',xy:[10,11]}]}});

 const doc=readDXF([0,'SECTION',2,'HEADER',9,'$INSUNITS',70,4,0,'ENDSEC',0,'SECTION',2,'ENTITIES',
  0,'LWPOLYLINE',90,4,70,1,10,0,20,0,10,50,20,0,10,50,20,40,10,0,20,40,
  ...[[10,10],[25,18],[40,30]].flatMap(([x,y])=>[0,'CIRCLE',10,x,20,y,40,3.4]),0,'ENDSEC',0,'EOF',''].join('\n'));
 const drawing=dxfStockModel(prepareDXFDrawing(doc,{name:'bores.dxf',unit:'mm',thickness:12}));
 const circles=dxfPaths(drawing.dxf).filter(path=>path.circle).map(item=>drillHoleFromProfile('dxf',item));
 plan('drill-dxf',{...drill('peck'),drillHoles:circles},{},drawing);
 plan('bore-dxf',{...bore,boreDiameter:0,drillHoles:circles},{},drawing);
 plan('bore-helical',bore);
 plan('bore-circular',{...bore,boreMode:'circular',millDirection:'conventional',step:.25,finishPasses:0});
 plan('bore-pilot',{...bore,boreMode:'circular',pilotDiameter:5,blankConfirmed:true,depth:1.5,boreDiameter:11});
 plan('bore-compensated',{...bore,allowance:.05,axialAllowance:.1,radialCorrection:.02,originZ:'custom',originZValue:.1234});
 reject('bore',bore,{equal:{boreDiameter:4},pilot:{pilotDiameter:4,blankConfirmed:true},blank:{pilotDiameter:5},
  overlap:{drillHoles:[...one,...one]},border:{drillHoles:[{kind:'manual',xy:[1,1]}]},step:{step:4},feed:{feed:.001},
  length:{shankDiameter:5,flute:4},mode:{boreMode:'axial'},passes:{finishPasses:6},tolerance:{meshTolerance:.00099},
  budget:{depth:.001,boreDiameter:20,step:.001},noCircle:{boreDiameter:0},limit:{limitBottomOffset:-15}});
 // Test every declared thread, including numbered gauges and exact TPI.
 for(const [threadStandard,sizes] of Object.entries(threadStandards)){
  for(const {key,diameter,pitch,pilot} of sizes){
   const t={...thread,threadStandard,threadSize:key,threadDiameter:diameter,threadPitch:pitch,pilotDiameter:pilot,
    threadPitchMin:pitch,threadPitchMax:pitch,diameter:pitch*2,neckDiameter:pitch*.6,flute:pitch,
    threadPasses:1,finishPasses:0,limitBottomOffset:-pitch*2,drillHoles:[{kind:'manual',xy:[25,20]}]};
   plan('thread-'+threadStandard+'-'+key,t);
   plan('deny-thread-'+threadStandard+'-'+key,{...t,threadPitch:pitch+.01});
  }
 }
 for(const millDirection of ['climb','conventional']){
  for(const threadTeeth of [2,4,7,10]){
   plan('thread-'+millDirection+'-'+threadTeeth,{...thread,millDirection,threadTeeth,threadPitchMin:1.25,
    flute:1.2+(threadTeeth-1)*1.25,threadPasses:1,finishPasses:0,neckLength:10,limitBottomOffset:-8});
  }
 }
 plan('thread-iso',{...thread,threadStandard:'iso',threadSize:'M8x1.25'});
 plan('thread-left',{...thread,threadHand:'left',millDirection:'conventional',threadStarts:2});
 plan('thread-external',{...thread,threadSide:'external',pilotDiameter:8,holeClearance:5,threadMinorDiameter:6.7});
 plan('thread-multi',{...thread,threadTeeth:2,threadPitchMin:1.25,flute:2.5,threadPasses:1});
 reject('thread',thread,{pitch:{threadPitch:1.5},standard:{threadStandard:'iso',threadSize:'M6x1'},
  teeth:{threadTeeth:2},neck:{neckDiameter:3.9},clearance:{holeClearance:0},depth:{limitBottomOffset:-2},
  starts:{threadStarts:5},boss:{threadSide:'external',holeClearance:5},external:{threadSide:'external'},
  pass:{threadPasses:0},tool:{tool:'flat'},pilot:{pilotDiameter:8},angle:{threadAngle:180}});

 plan('seat-counterbore',flat);
 plan('seat-g54',{...cone,tipDiameter:.4,diameter:6,flute:4,vAngle:82,seatAngle:82,seatTipOffset:.2,seatDiameter:8,
  pilotDiameter:4.5,millDirection:'conventional',top:.3,safe:4,originZ:'custom',originZValue:-.01255});
 for(const seatSize of ['M3','M4','M5','M6','M8','M10','M12']){
  for(const seatType of ['counterbore','spotface','countersink']){
   const isCone=seatType==='countersink';
   const size=screwSeatSuggestion(seatType,seatSize);
   const diameter=isCone?20:size.pilotDiameter-.5;
   plan('seat-'+seatType+'-'+seatSize,{...isCone?cone:flat,...size,seatType,seatSize,diameter,flute:18,reach:24,
    seatPilotDepth:16,depth:4,step:diameter*.6,drillHoles:[{kind:'manual',xy:[25,20]}],limitBottomOffset:-14},
    {},{...model,size:[50,40,20]});
  }
 }
 plan('seat-spotface',{...flat,seatType:'spotface',seatSize:'M6',...screwSeatSuggestion('spotface','M6')});
 plan('seat-cone',cone);
 plan('seat-center',{...cone,seatTipOffset:1.6});
 plan('seat-m3',{...cone,seatSize:'M3',...screwSeatSuggestion('countersink','M3'),millDirection:'conventional'});
 reject('seat',cone,{angle:{seatAngle:82},offset:{seatTipOffset:0},depth:{seatPilotDepth:1},
  standard:{seatSize:'M6'},tip:{tipDiameter:10},diameter:{seatDiameter:3},limit:{limitBottomOffset:-1},
  overlap:{drillHoles:[...one,...one]},border:{drillHoles:[{kind:'manual',xy:[1,1]}]}});
 reject('seat-flat',flat,{tool:{diameter:7},pilot:{blankConfirmed:false},height:{seatDepth:0}});

 plan('tap-right',tap,job);
 plan('tap-left',{...tap,tapKind:'form',threadHand:'left',pilotDiameter:5.5,threadPitch:.75,feed:300,plunge:300},job);
 plan('tap-precision',{...tap,threadPitch:.752345,feed:300.938,plunge:300.938},
  {...job,machine:{...machine,axes:{z:{maxFeed:500,acceleration:120}},holderDiameter:24,holderLength:36}});
 reject('tap',tap,{lead:{tapLeadLength:9},pitch:{threadPitch:0},rpm:{rpm:400.5},feed:{plunge:300},precision:{threadPitch:1.0000001},
  shallow:{drillPilotDepth:8.8},overshoot:{safe:3.2},stock:{drillPilotDepth:13},start:{drillRetract:.01},
  limit:{rpm:900,feed:900,plunge:900},multiple:{threadStarts:2},blank:{blankConfirmed:false},hand:{threadHand:'unknown'}},job);
 plan('tap-stock-bottom',{...tap,originZ:'stock-bottom',limitBottomOffset:4,threadStarts:1,threadSide:'internal'},job);
 const rotated={...tap,originAxis:'y+',top:1,limitTopRef:'stock-top',drillPilotDepth:9.802,drillRetract:3.0003};
 const mount={...job,machine:{...machine,tapping:{...tapping,overrun:.8004}}};
 plan('tap-rotated',rotated,mount);
 reject('tap-rotated',rotated,{pilot:{drillPilotDepth:9.801},safe:{safe:4.801}},mount);
 for(const {id:postProcessor} of postProcessors){
  if(postProcessor!=='linuxcnc')plan('deny-tap-post-'+postProcessor,tap,{...job,postProcessor});
 }
 plan('deny-tap-machine',tap,{postProcessor:'linuxcnc'});
 nested('tap-nested',tap,job);
 nested('deny-tap-nested-post',tap,{...job,postProcessor:'mach3'},'jobContext');
 nested('deny-tap-nested-rpm',tap,{...job,machine:{...machine,tapping:{...tapping,maxRPM:350}}});
 // JS Math.round ties point to +infinity even when work zero is above safe.
 const negative={...tap,originZ:'custom',originZValue:8,limitBottomOffset:-16,safe:3.7995};
 assert.equal((negative.safe-negative.originZValue)*1000,-4200.5);
 plan('tap-negative-half',negative,job);
 plan('deny-tap-negative-half',{...negative,safe:3.79949},job);
 plan('deny-tap-axis',tap,{...job,machine:{...machine,axes:{z:{maxFeed:399}}}});
 plan('deny-tap-feedback',tap,{...job,machine:{...machine,tapping:{...tapping,positionFeedback:false}}});
 plan('deny-tap-overrun',tap,{...job,machine:{...machine,tapping:{...tapping,overrun:0}}});

 const step=centers.map(({xy},i)=>({circle:{center:xy,radius:2},matchKey:'step-'+i,z:0,
  drilling:{type:'blind',entryZ:0,bottomZ:-6}}));
 const lower={...step[0],z:-6,matchKey:'bottom'};
 const stepHoles=step.map(p=>drillHoleFromProfile('step',p));
 plan('drill-step',{...drill('simple'),drillHoles:stepHoles,limitBottomOffset:-6});
 /** @param {string} label @param {any[]} hits */
 function pick(label,hits){
  record(label,{probe:'holes',action:'pick',hits},()=>pickDrillingProfile(hits));
 }
 const first={distance:2,kind:'step',profile:lower};
 pick('step-rims',[first,{...first,profile:step[0],distance:2.49}]);
 pick('step-distinct',[first,{...first,profile:step[1],distance:2.5}]);
 pick('deny-step-ambiguous',[first,{...first,profile:step[1]}]);
 pick('deny-step-distant',[{...first,distance:10.1}]);
 pick('dxf-circle',[{kind:'dxf',distance:2,profile:{kind:'closed',id:42,drillCircle:step[0].circle}}]);
 /** @param {string} label @param {any[]} profiles */
 function suggest(label,profiles){
  record(label,{probe:'holes',action:'suggest',holes:stepHoles,profiles,stockTop:1,originZ:-12},
   ()=>suggestDrillingHeights(stepHoles,profiles,1,-12));
 }
 suggest('step-match',step);
 suggest('deny-step-stale',[lower,step[1]]);
 suggest('deny-step-duplicate',[...step,step[0]]);
 suggest('deny-step-depth',[step[0],{...step[1],drilling:{...step[1].drilling,bottomZ:-5}}]);
 /** @param {string} label @param {any[]} holes @param {string} kind @param {any[]} profiles @param {number} maxHoles */
 function match(label,holes,kind,profiles,maxHoles=1000){
  record(label,{probe:'holes',action:'matching',kind,holes,profiles,maxHoles},
   ()=>matchingHoleCenters(holes,kind,profiles,maxHoles));
 }
 match('match-step',[stepHoles[1]],'step',[lower,...step]);
 match('deny-match-step',[],'step',step);
 match('deny-match-limit',[stepHoles[0]],'step',step,1);
 match('match-dxf',[circles[2]],'dxf',dxfPaths(drawing.dxf));
 const previous={...step[0],matchKey:'circle:hole:reference'};
 const resized={...previous,circle:{...previous.circle,radius:1.5}};
 /** @param {string} label @param {any} before @param {any[]} profiles */
 function rematch(label,before,profiles){
  record(label,{probe:'holes',action:'rematch',previous:before,profiles},()=>matchSTEPProfile(before,profiles));
 }
 rematch('rematch-radius',previous,[resized]);
 rematch('rematch-exact',previous,[resized,previous]);
 rematch('rematch-ambiguous',previous,[previous,previous]);
 rematch('rematch-unknown',step[0],[{...step[0],circle:resized.circle}]);
 return results;
}
