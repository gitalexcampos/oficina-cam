import test from 'node:test';
import assert from 'node:assert/strict';
import {planFormPrerough,validateFormPrerough} from '../../../src/cam/3d/form-prerough.js';
import {gcode,resolveOrigin,resolveMachiningLimits,toWork} from '../../../src/cam/engine.js';
import {ncMotionRecords} from '../../helpers/nc-test-parser.mjs';

const model={size:[60,40,12]};
const endMill={id:'straight',tool:'flat',diameter:3,flutes:2,flute:9,reach:22,shankDiameter:6,
 feed:550,plunge:110,rpm:11500,toolNumber:3};
const params={
 tool:'form',operation:'parallel',diameter:8,flute:9,reach:25,shankDiameter:6,feed:1200,plunge:250,rpm:17000,
 formProfile:{reference:'center',points:[{r:0,z:0,bulge:Math.SQRT2-1},{r:4,z:4},{r:4,z:9}]},
 formFinishNumber:24,formRoughTool:endMill,formRoughAllowance:.25,formRoughStepdown:1.2502,
 pathControl:'continuous',parallelAngle:32,direction:'x',step:.4,depth:1,meshTolerance:.025,resolution:.1,
 originAxis:'y+',originRef:'custom',originX:1.9234,originY:2.0018,originZ:'custom',originZValue:-.20345,
 marginX:0,marginY:0,top:.1,bottomMargin:0,safe:6,allowance:.15,holderDiameter:36,holderLength:25
};
const straight=[[2.128,8,-5.3007],[5.128,10,-3.0584],[8.128,12,-6.0102]];
function result(paths=[straight],changes={}){
 const p={...params,...changes},origin=resolveOrigin(model.size,p);
 return {p,paths,origin,limits:resolveMachiningLimits(model.size,p),modelSize:model.size};
}
const generate=(paths,changes)=>planFormPrerough(model,result(paths,changes));
const nc=(pt,o)=>toWork(pt,o).map(d=>Number(d.toFixed(3)));

test('form relief follows G54-quantized contact at both ends and along each chord, never exceeding stepdown',()=>{
 const finish=result(),snapshot=structuredClone(finish),updates=[],r=planFormPrerough(model,finish,m=>updates.push(m.current));
 assert.deepEqual(finish,snapshot);
 assert.equal(r.formPrerough.layers,5);
 assert.deepEqual(updates,[1,2,3,4,5]);
 const delta=4-Math.sqrt(16-1.75**2)+.25;
 assert.ok(r.formPrerough.lift>=delta&&r.formPrerough.lift<delta+.001);
 const top=params.top-r.origin.position[2],prior=[top,top,top];
 for(const row of r.paths){
  const points=row.map(pt=>nc(pt,r.origin)),base=straight.map(pt=>nc(pt,r.origin));
  for(const [i,point] of points.entries()){
   const k=base.findIndex(([x,y])=>x===point[0]&&y===point[1]);
   assert.ok(k>=0);
   assert.ok(prior[k]-point[2]<=params.formRoughStepdown+1e-9);
   prior[k]=point[2];
   if(!i)continue;
   assert.deepEqual(points[i-1].slice(0,2),base[k-1].slice(0,2));
   for(let j=0;j<=16;j++){
    const t=j/16,linear=(a,b)=>a[2]*(1-t)+b[2]*t;
    assert.ok(linear(points[i-1],point)>=linear(base[k-1],base[k])+delta-1e-9);
   }
  }
 }
 for(const [i,z] of prior.entries())assert.ok(z-nc(straight[i],r.origin)[2]-delta<.002);
});

test('Z contours deduplicate identical passes, retain separate gaps and feed each new entry from safe Z',()=>{
 const row=[[4,8,-3],[4,12,-3]],other=[[10,8,-3],[10,12,-3]];
 const finish=result([row,row,other],{operation:'zContour',zRegion:[[1,1],[16,16]],zPrecleared:false,
  formRoughTool:{...endMill,top:80,safe:-8,originAxis:'x+',holderDiameter:1,fixtures:['untrusted']}});
 finish.pathDirectLinks=[null,{},{}];
 finish.pathEntryHeights=[1,1,1];
 const r=planFormPrerough(model,finish);
 assert.equal(r.paths.length,r.formPrerough.layers*2);
 assert.equal(r.p.operation,'rough');assert.equal(r.p.tool,'flat');
 assert.equal(r.p.feed,endMill.feed);assert.equal(r.p.allowance,.4);assert.equal(r.p.libraryToolId,endMill.id);
 assert.equal(r.p.safe,params.safe);assert.equal(r.p.holderDiameter,params.holderDiameter);
 assert.equal(r.p.originAxis,params.originAxis);
 for(const key of ['zRegion','formProfile','formRoughTool','parallelAngle','fixtures'])assert.ok(!(key in r.p));
 assert.ok(!r.pathEntryHeights&&!r.pathDirectLinks);
 const {moves,start}=ncMotionRecords(gcode(r).split('\n'));
 const safe=Number((r.p.safe-r.origin.position[2]).toFixed(3));
 let previous=start,entries=0,cuts=0;
 for(const [mode,x,y,z,feed] of moves){
  const xy=x!==previous[0]||y!==previous[1];
  if(mode==='G0'&&xy){assert.equal(previous[2],safe);assert.equal(z,safe);}
  else if(mode==='G1'&&!xy){assert.equal(previous[2],safe);assert.equal(feed,endMill.plunge);entries++;}
  else if(mode==='G1'){assert.equal(feed,endMill.feed);assert.equal(z,previous[2]);assert.equal(y,previous[1]);cuts++;}
  previous=[x,y,z];
 }
 assert.equal(entries,r.paths.length);assert.equal(cuts,r.paths.length);
});

test('air spans and completed segments are split without inventing XY links',()=>{
 const r=generate([[[1,6,-4],[2,6,-4],[3,6,0],[7,6,0],[8,6,-4],[9,6,-4]]]);
 assert.equal(r.paths.length,r.formPrerough.layers*2);
 assert.ok(r.paths.every(row=>row.every(pt=>pt[0]<=3)||row.every(pt=>pt[0]>=7)));
});

test('a near-vertical span collapsed by NC rounding uses a fresh plunge, including on CAD selections',()=>{
 const row=[[1,6,-2],[3,6,-2],[3.0001,6,-4],[5,6,-4]];
 const r=generate([row],{areaMode:'faces',cadFaces:[{id:'surface-a'}]});
 assert.equal(r.p.cadFaces,undefined);
 assert.deepEqual(nc(row[1],r.origin).slice(0,2),nc(row[2],r.origin).slice(0,2));
 assert.ok(r.paths.some(path=>path[0][0]===row[2][0]));
 assert.ok(r.paths.every(path=>path.length===2&&path[0][2]===path[1][2]));
});

test('invalid tool, diameter, cutter engagement, unusable clearance and unsafe or excessive paths are refused',()=>{
 for(const data of [{tool:'ball'},{toolNumber:24},{feed:NaN},{plunge:0},{rpm:Infinity},{diameter:0},{reach:6},{flutes:2.2}]){
  assert.throws(()=>validateFormPrerough({...params,formRoughTool:{...endMill,...data}}));
 }
 for(const key of ['formRoughStepdown','formRoughAllowance'])for(const bad of [NaN,Infinity,0,-1])
  assert.throws(()=>generate(undefined,{[key]:bad}),/passo vertical/);
 assert.throws(()=>generate(undefined,{formRoughStepdown:.0001}),/passo vertical/);
 assert.throws(()=>generate(undefined,{formRoughStepdown:10}),/passo vertical/);
 assert.throws(()=>generate(undefined,{formRoughAllowance:2.51}),/diâmetro do perfil/);
 assert.throws(()=>generate(undefined,{formRoughTool:{...endMill,flute:4}}),/comprimento livre/);
 assert.throws(()=>generate([[[1,2,-.05],[5,2,-.1]]]),/Não há material/);
 assert.throws(()=>generate(undefined,{formRoughStepdown:.001}),/limite de passadas/);
 assert.throws(()=>generate([new Array(350001).fill(straight[0])]),/limite de passadas/);
 assert.throws(()=>generate(undefined,{safe:.10002}),/Z seguro/);
 assert.throws(()=>generate([[[1,2,-3],[5,2,5.9]]]),/Z seguro/);
 assert.throws(()=>planFormPrerough(model,{...result(),pathArcs:[[{start:0,end:2}]]}),/lineares/);
 assert.throws(()=>generate([[[1,2,-3],[NaN,2,-3]]]),/lineares/);
});
