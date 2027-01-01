// @ts-check
// P27–29. Exercise prepared openings and tool/center limits through the same
// generate() entry point as the editor, including complete paths and refusals.
import assert from 'node:assert/strict';
import {generate} from '../../../src/cam/engine.js';
import {drillHoleFromProfile} from '../../../src/cam/2d/drilling.js';
import {defaultToolForOperation} from '../../../src/tools/tool-library.js';
import {dxfPaths,dxfStockModel,prepareDXFDrawing,readDXF} from '../../../src/importers/dxf.js';

const stock={size:[60,40,16],triangles:[]};
/** @param {number} x @param {number} [y] */
const manual=(x,y=20)=>({kind:'manual',xy:[x,y]});
const centers=[manual(11,12),manual(44.5,24.125)];
const base={top:0,safe:7,areaMode:'stock',originRef:'stock',limitBottomRef:'custom',limitBottomOffset:-4,
 resolution:.25,step:1,feed:440,rpm:6400,drillHoles:centers};
const offset={originRef:'custom',originX:24.0325,originY:7.5005,originAxis:'y-',originZ:'custom',originZValue:-.1135,
 top:.125,limitTopRef:'stock-top',limitTopOffset:.45,limitBottomOffset:-3.9252};
const mill={...base,meshTolerance:.025,depth:1.25,millDirection:'conventional',plunge:110,blankConfirmed:true};
const bore={...mill,operation:'bore',tool:'flat',diameter:4,flute:7,reach:10,boreMode:'helical',boreDiameter:8,
 pilotDiameter:5,radialCorrection:0,allowance:0,axialAllowance:0,finishPasses:1};
const seat={...mill,operation:'screwSeat',seatSize:'custom',seatType:'counterbore',tool:'flat',diameter:4,flute:7,reach:10,
 pilotDiameter:5,seatPilotDepth:4.01,seatDiameter:8,seatDepth:4};
const cone={...mill,operation:'screwSeat',seatSize:'custom',seatType:'countersink',tool:'vbit',diameter:10,flute:5,reach:7,
 tipDiameter:1,vAngle:90,seatAngle:90,pilotDiameter:5,seatPilotDepth:3,seatDiameter:8,seatTipOffset:.5};

/** @param {string} drillCycle */
function drill(drillCycle){
 const kind=drillCycle==='ream'?'reamer':['countersink','center'].includes(drillCycle)?drillCycle:'twist';
 return {...base,...defaultToolForOperation([],'drill',kind),operation:'drill',drillCycle,drillRetract:1.5};
}

export function cases(){
 /** @type {{id:string,input:object,expected?:any,error?:string}[]} */
 const rows=[];
 /** @param {string} name @param {object} tool @param {Record<string,object>} accepted
  * @param {Record<string,object>} refused @param {any} [model] */
 function group(name,tool,accepted,refused,model=stock){
  for(const [deny,patches] of [accepted,refused].entries())for(const [key,patch] of Object.entries(patches)){
   const id='preparation-'+(deny?'deny-':'')+name+'-'+key;
   const p={...tool,...patch};
   const input={model,p};
   let expected;
   try{expected=generate(model,p);}
   catch(error){
    if(!deny||!(error instanceof Error)||error.constructor!==Error)throw Error(id,{cause:error});
    rows.push({id,input,error:error.message});
    continue;
   }
   assert(!deny&&expected.paths.length>0,id);
   rows.push({id,input,expected});
  }
 }

 // Test the first free orbit against both the pilot and the corrected wall.
 group('bore',bore,{
  clearance:{pilotDiameter:4.02,step:3.99,finishPasses:5},
  wall:{boreDiameter:5.0201,depth:4,finishPasses:0},
  corrected:{...offset,radialCorrection:-.0175,allowance:.125,axialAllowance:.35,step:.635,plunge:5},
  circular:{...offset,boreMode:'circular',radialCorrection:.065,allowance:.1,axialAllowance:.237,step:.95},
  solid:{boreMode:'circular',pilotDiameter:0,blankConfirmed:false,boreDiameter:4.1,depth:4},
  shoulder:{flute:4.01,reach:4.01,shankDiameter:6,holderDiameter:8},
  reach:{flute:4,reach:null,holderDiameter:4},
  edge:{marginX:2,drillHoles:[manual(2),manual(58)]},
  separation:{drillHoles:[manual(11),manual(19.010001)]}
 },{
  clearance:{pilotDiameter:4.01999},wall:{boreDiameter:5.02},
  correction:{boreDiameter:5.25,radialCorrection:-.03,allowance:.1},
  axial:{axialAllowance:4},negative:{allowance:-.001},
  shoulder:{shankDiameter:6,flute:4.00999},holder:{holderDiameter:8,flute:4,reach:4.00999},
  reach:{reach:6.999},emptyReach:{reach:''},tool:{tool:'ball'},direction:{millDirection:'forward'},
  fractional:{finishPasses:1.5},nonBoolean:{blankConfirmed:1},
  edge:{marginX:2,drillHoles:[manual(2),manual(58.00001)]},
  separation:{drillHoles:[manual(11),manual(19.009999)]},
  unknown:{drillHoles:[centers[0],{kind:'arc',xy:[40,10]}]}
 });

 // Resolve unequal diameters per imported circle, in selected order.
 const doc=readDXF([0,'SECTION',2,'HEADER',9,'$INSUNITS',70,4,0,'ENDSEC',0,'SECTION',2,'ENTITIES',
  0,'LWPOLYLINE',90,4,70,1,10,0,20,0,10,60,20,0,10,60,20,40,10,0,20,40,
  ...[[11,12,3.25],[29,26,4.625],[48,19,3.25]].flatMap(([x,y,r])=>[0,'CIRCLE',10,x,20,y,40,r]),
  0,'ENDSEC',0,'EOF',''].join('\n'));
 const drawing=dxfStockModel(prepareDXFDrawing(doc,{name:'pilots.dxf',unit:'mm',thickness:16}));
 const circles=dxfPaths(drawing.dxf).filter(p=>p.circle).map(p=>drillHoleFromProfile('dxf',p)).reverse();
 assert.equal(circles.length,3);
 const step=circles.map(({xy,radius},i)=>drillHoleFromProfile('step',{circle:{center:xy,radius},matchKey:'circle-'+i,z:0}));
 group('bore-dxf',{...bore,boreDiameter:0,drillHoles:circles},{
  vary:{...offset,step:1.5,depth:2,finishPasses:0},
  mixed:{boreDiameter:8,boreMode:'circular',step:2,depth:4,drillHoles:[circles[0],manual(12)]}
 },{
  pilot:{pilotDiameter:6.49},manual:{drillHoles:[circles[0],manual(12)]},
  source:{drillHoles:[circles[0],step[1]]},radius:{drillHoles:[circles[0],{...circles[1],radius:0}]}
 },drawing);
 group('bore-step',{...bore,boreDiameter:0,drillHoles:step},{
  clearance:{boreMode:'circular',allowance:.15,depth:2,millDirection:'climb'}
 },{
  source:{drillHoles:[step[0],circles[1]]},last:{drillHoles:[step[1],step[2]],allowance:.8}
 });

 // Flat seats reuse circular boring. Conical seats can cut exactly on axis,
 // but a positive orbit smaller than the specified clearance is invalid.
 group('seat',seat,{
  pilot:{diameter:4.98,flute:4.01,reach:4.01,holderDiameter:20,shankDiameter:5},
  bottom:{seatDepth:3.1256,seatPilotDepth:3.136,depth:.7819},
  spot:{...offset,seatType:'spotface',seatDepth:.3517,depth:2.25,drillHoles:[step[0],manual(12)]},
  centered:{seatType:'spotface',seatDepth:.25,originPoint:4,originAxis:'x-',drillHoles:step},
  boundary:{seatDepth:1.25,drillHoles:[manual(4),manual(56)]}
 },{
  small:{seatDiameter:5.01999},narrow:{diameter:4.98001},equal:{seatDiameter:5.02},
  depth:{seatPilotDepth:4.009999},bottom:{seatDepth:4.001,seatPilotDepth:5},
  shank:{shankDiameter:6,flute:4.00999},holder:{holderDiameter:8,flute:4,reach:4.00999},
  height:{seatDepth:16.1,limitBottomOffset:-16,seatPilotDepth:18,flute:20,reach:21},
  spot:{seatType:'spotface',seatSize:'M4'},type:{seatType:'pocket'},tool:{tool:'vbit'},
  step:{step:3.991},absent:{drillHoles:[]},source:{drillHoles:[step[0],circles[2]]}
 });
 group('cone',cone,{
  pilot:{seatPilotDepth:2.01},offset:{seatTipOffset:.01},point:{tipDiameter:0,seatTipOffset:.125},
  axis:{seatTipOffset:2,seatPilotDepth:3.51,depth:.31,drillHoles:[manual(4),manual(56)]},
  shoulder:{flute:2.01,reach:2.01,shankDiameter:12,holderDiameter:14},
  transition:{seatTipOffset:1.9899,seatPilotDepth:3.51,feed:55.5},
  taper:{...offset,vAngle:100,seatAngle:100,step:.25,depth:.4129,plunge:4,drillHoles:step},
  angle:{vAngle:90.000000009},separation:{drillHoles:[manual(11),manual(19.010001)]}
 },{
  depth:{seatPilotDepth:2.009999},offset:{seatTipOffset:.00999},missing:{blankConfirmed:false},
  orbit:{seatTipOffset:1.9901,seatPilotDepth:4},axis:{seatTipOffset:2.000001,seatPilotDepth:4},
  taper:{diameter:4.99},length:{flute:1.99},angle:{vAngle:90.000000011},
  shoulder:{flute:2.00999,shankDiameter:12},holder:{flute:2,reach:2.00999,holderDiameter:14},
  lowFeed:{feed:.001},tool:{tool:'flat'},separation:{drillHoles:[manual(11),manual(19.009999)]},
  empty:{drillHoles:[]},source:{drillHoles:[step[0],circles[2]]}
 });
 for(const [name,p] of Object.entries({counterbore:seat,spotface:{...seat,seatType:'spotface',seatDepth:.3},countersink:cone})){
  group('seat-dxf-'+name,p,{
   circles:{pilotDiameter:6.5,seatDiameter:9,drillHoles:[circles[0],circles[2]],millDirection:'climb'}
  },{
   mixed:{drillHoles:[circles[0],step[2]]},invalid:{drillHoles:[circles[0],{...circles[2],radius:null}]}
  },drawing);
 }

 // Combined center drill. The opening passes through the end of the pilot
 // point, its cylindrical part, and finally the main cone.
 const center={...drill('center'),drillPilotAngle:90,drillAngle:90};
 group('center',center,{
  pilotPoint:{limitBottomOffset:-.5,drillHoles:[manual(.50101)]},
  cylinder:{limitBottomOffset:-1.2,drillHoles:[manual(1.00101)]},
  shoulder:{limitBottomOffset:-2.5,drillHoles:[manual(1.00101)]},
  cone:{limitBottomOffset:-3,drillHoles:[manual(1.50101)]},
  full:{limitBottomOffset:-4.5,drillHoles:[manual(3.00101)]},
  flatPilot:{drillPilotAngle:180,limitBottomOffset:-.125,drillHoles:[manual(1.00101)]},
  shortPilot:{drillPilotLength:1,limitBottomOffset:-3}
 },{
  pilotPoint:{limitBottomOffset:-.5,drillHoles:[manual(.50099)]},
  cylinder:{limitBottomOffset:-1.2,drillHoles:[manual(1.00099)]},
  cone:{limitBottomOffset:-3,drillHoles:[manual(1.50099)]},
  full:{limitBottomOffset:-4.501},flatPilot:{drillPilotAngle:180,limitBottomOffset:-.125,drillHoles:[manual(1)]},
  shortPilot:{drillPilotLength:.99999},angle:{drillPilotAngle:0},tip:{drillTipDiameter:6},
  pilot:{drillPilotLength:null},length:{flute:4.49},profile:{drillAngle:180}
 });

 const ream={...drill('ream'),pilotDiameter:5.8,drillPilotDepth:4.001,blankConfirmed:true};
 const sink={...drill('countersink'),pilotDiameter:5,drillPilotDepth:3.001,blankConfirmed:true,limitBottomOffset:-3};
 group('ream',ream,{
  short:{limitBottomOffset:-.201},edge:{drillHoles:[manual(3.001),manual(56.99899)]},
  depth:{...offset,drillPilotDepth:5,drillHoles:step},tip:{pilotDiameter:5.60001},
  separation:{drillHoles:[manual(11),manual(17.002001)]}
 },{
  short:{limitBottomOffset:-.2},farEdge:{drillHoles:[manual(56.999)]},edge:{drillHoles:[manual(3.00099)]},depth:{drillPilotDepth:4.00099},
  tip:{pilotDiameter:5.6},point:{drillTipDiameter:0},source:{drillHoles:[step[0],circles[1]]},
  separation:{drillHoles:[manual(11),manual(17.001999)]}
 });
 group('sink',sink,{
  contact:{limitBottomOffset:-2.001},cone:{limitBottomOffset:-5.5,drillPilotDepth:5.501},
  offset:{...offset,drillPilotDepth:5,drillHoles:step},point:{drillTipDiameter:0},
  edge:{drillHoles:[manual(3.50101)]}
 },{
  contact:{limitBottomOffset:-2},cone:{limitBottomOffset:-5.501,drillPilotDepth:6},
  depth:{drillPilotDepth:3.00099},tip:{pilotDiameter:1},tool:{pilotDiameter:12},pilot:{blankConfirmed:false},
  point:{drillTipDiameter:null},edge:{drillHoles:[manual(3.50099)]}
 });
 for(const [name,p] of Object.entries({center,ream,sink})){
  group('drill-dxf-'+name,p,{
   mixed:{drillHoles:[circles[0],manual(20),circles[2]]}
  },{
   source:{drillHoles:[circles[0],step[1]]},overlap:{drillHoles:[circles[0],manual(circles[0].xy[0],circles[0].xy[1])]}
  },drawing);
 }

 // Twist drill G54 rounding at both signs, including exact half ties.
 const twist={...drill('simple'),originRef:'custom',originX:20,originY:20};
 group('twist',twist,{
  positive:{drillHoles:[manual(20.0625),manual(20.06249)]},
  negative:{drillHoles:[manual(19.9375),manual(19.93751)]},
  margins:{marginX:1,marginY:2,drillHoles:[manual(-1,-2),manual(61,42)]},
  retract:{drillRetract:.001,safe:.001},tip:{drillAngle:90,flute:4,reach:4},
  count:{drillHoles:Array.from({length:1000},(_,i)=>manual(i%50,Math.floor(i/50)))}
 },{
  positive:{drillHoles:[manual(20.0625),manual(20.06251)]},
  negative:{drillHoles:[manual(19.9375),manual(19.93749)]},
  zero:{drillHoles:[manual(19.99951),manual(20.00049)]},retract:{drillRetract:.00101,safe:.001},
  count:{drillHoles:Array.from({length:1001},(_,i)=>manual(i%50,Math.floor(i/50)))}
 });
 group('peck',{...drill('peck'),...offset},{
  shortened:{drillPeck:1.2509,drillRetract:1.5002,drillHoles:step},single:{drillPeck:20,drillHoles:[manual(12)]}
 },{
  reach:{reach:14.9},safe:{drillPeck:2,safe:2}
 });
 group('chip',{...drill('chipBreak'),...offset,drillPeck:1.2509},{
  short:{drillChipLift:.001},long:{drillChipLift:1.249}
 },{
  rounded:{drillChipLift:1.25},absent:{drillChipLift:null}
 });
 group('dwell',{...drill('dwell'),...offset,drillDwell:60},{
  seconds:{drillDwellUnit:'seconds'},milliseconds:{drillDwellUnit:'milliseconds'},unspecified:{drillDwellUnit:null}
 },{
  short:{drillDwell:.00099},precision:{drillDwell:59.999999}
 });
 return rows;
}
