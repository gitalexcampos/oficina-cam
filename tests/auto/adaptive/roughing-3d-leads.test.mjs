import {test} from 'node:test';
import assert from 'node:assert/strict';
import {detectCavity} from '../../../src/cam/3d/cavity.js';
import {demoAdaptive3D} from '../../../src/cam/adaptive/adaptive-3d.js';
import {generate,gcode,fromWork,validatedHybridStops} from '../../../src/cam/engine.js';
import {leadErrors,leadGeometryKey} from '../../../src/cam/leads/options.js';
import {createStock,motionPlan,removeSweep} from '../../../src/simulation/simulation.js';
import {ncMotionRecords} from '../../helpers/nc-test-parser.mjs';
import {plate} from '../../helpers/roughing-3d-lead-model.mjs';

const model=plate();
const base={operation:'adaptive3d',tool:'flat',diameter:4,flute:20,step:1,resolution:.5,
 feed:1000,plunge:333,rpm:12000,safe:10,depth:3,allowance:.2,marginX:0,marginY:0,top:0,
 direction:'x',areaMode:'stock',adaptiveLoad:.8,adaptiveFineStep:0,adaptiveHelixDiameter:2,
 adaptiveRampAngle:3,meshMode:'adaptive',meshTolerance:.1,originRef:'stock',originZ:'stock-top',
 originPoint:0,limitTopRef:'stock-top',limitBottomRef:'stock-top',limitBottomOffset:-6.202,
 contourOrder:'cavity'};
const leads={enabled:true,match:false,in:{length:.2,radius:.2,angle:90,vertical:.15},
 out:{length:.2,radius:.2,angle:60,vertical:.1}};
const settings=strategy=>strategy==='contour'?base:{...base,adaptiveEngagement:true,
 adaptiveMotion:'hybrid',...(strategy==='engagement'?{}:{adaptiveStrategy:strategy})};

// All cutting rows must survive in the original order. This includes the
// descending and level turns of every helix, arc data and corner slowdowns.
function unchanged(before,after){
 const rows=new Set(after.spatialLeads.rows);
 const groups=before.pathContinuations.filter((same,i)=>!same&&!before.pathMicroLifts[i].some(lift=>lift.start===-1));
 assert.equal(rows.size,2*groups.length);
 assert.equal(after.paths.length,before.paths.length+rows.size);
 let next=0;
 for(const {pathStart,pathEnd,pathCount} of after.adaptive3d.levels.filter(l=>l.pathCount)){
  assert.equal(pathStart,next);
  assert.equal(pathEnd-pathStart,pathCount);
  next=pathEnd;
 }
 assert.equal(next,after.paths.length);
 for(const key of ['paths','pathRampEnds','pathFeeds','pathSegmentFeeds','pathArcs','pathMicroLifts','pathExactStops']){
  if(before[key])assert.deepEqual(after[key].filter((_,i)=>!rows.has(i)),before[key],key);
 }
 for(const key of ['mainLayers','fineLayers','entries','strategy','residualVolume','engagementLimitDegrees','verifiedLength','trochoidal'])
  assert.deepEqual(after.adaptive3d[key],before.adaptive3d[key],key);
 if(before.pathExactStops)assert.equal(validatedHybridStops(after),after.pathExactStops);
 assert.equal(after.p.pathControl,before.p.pathControl);
 for(const i of rows){
  const row=after.paths[i],entering=!after.pathContinuations[i];
  assert.ok(row.length>1);
  if(entering){
   assert.ok(after.pathContinuations[i+1]);
   assert.deepEqual(row.at(-1),after.paths[i+1][0]);
   assert.ok(row[0][2]>row.at(-1)[2]);
   assert.equal(after.pathFeeds[i],after.p.plunge);
  }else{
   assert.deepEqual(after.paths[i-1].at(-1),row[0]);
   assert.ok(row.at(-1)[2]>row[0][2]);
   assert.equal(after.pathFeeds[i],after.p.feed);
  }
 }
 return rows;
}

function replay(result,rows,closed=true,stock=createStock(result)){
 const segments=motionPlan(result).segments.filter(s=>s.kind!=='dwell');
 let transfers=0;
 for(const {a,b,kind,pathIndex} of segments){
  const removed=stock.removed;
  removeSweep(stock,a,b,result.p);
  if(kind==='rapid'||kind==='plunge'||rows.has(pathIndex))
   assert.ok(stock.removed-removed<1e-7,'unexpected stock removal on approach/transfer at path '+pathIndex);
  if(!closed)continue;
  if((a[0]<36)!==(b[0]<36)){
   assert.equal(kind,'rapid');
   assert.ok(a[2]===b[2]&&b[2]>0,'clear the web before changing pockets');
   transfers++;
  }
  if(b[2]<0){
   const cx=b[0]<36?15:57;
   const radius=result.p.diameter/2-b[2]*Math.tan((result.p.taperAngle??0)*Math.PI/180);
   assert.ok(Math.max(Math.abs(b[0]-cx),Math.abs(b[1]-15))+radius+result.p.allowance<=10.001);
  }
 }
 assert.ok(stock.removed>0);
 if(closed)assert.equal(transfers,1);
 return segments;
}

function verifyPost(result,segments,postProcessor){
 const {start,moves}=ncMotionRecords(gcode(result,{postProcessor}).split(/\r?\n/));
 assert.equal(moves.length,segments.length,postProcessor);
 assert.deepEqual(fromWork(start,result.origin),segments[0].a);
 for(const [i,[code,x,y,z,feed]] of moves.entries()){
  const s=segments[i],end=fromWork([x,y,z],result.origin);
  assert.ok(end.every((q,k)=>Math.abs(q-s.b[k])<1e-7),postProcessor+' #'+i);
  assert.equal(code,s.kind==='rapid'?'G0':'G1');
  if(code==='G1')assert.ok(Math.abs(s.feed-feed)<.001);
 }
}

for(const strategy of ['contour','engagement','trochoidal','auto']){
 test('3D Roughing · '+strategy+' · leads preserve both pockets, helices and cutting passes',()=>{
  const p=settings(strategy);
  const before=generate(model,p),after=generate(model,{...p,leads});
  assert.equal(before.adaptive3d.entries,4);
  if(p.adaptiveStrategy)assert.ok(before.adaptive3d.trochoidal.cycles>0);
  const rows=unchanged(before,after);
  assert.ok(rows.has(0)&&rows.has(after.paths.length-1));
  const segments=replay(after,rows);
  verifyPost(after,segments,'mach3');
  if(strategy==='engagement'||strategy==='contour'){
   verifyPost(after,segments,'grbl');
   verifyPost(after,segments,'linuxcnc');
  }
  if(strategy==='engagement'){
   const broken=structuredClone(after);
   broken.pathSegmentFeeds[0][1]++;
   assert.throws(()=>motionPlan(broken),{message:leadErrors.changed});
   assert.throws(()=>gcode(broken),{message:leadErrors.changed});
  }
 });
}

test('3D Roughing · disabled settings preserve existing output and unsafe lead dimensions fail closed',()=>{
 const areaCavities=[detectCavity(model,{x:15,y:15})],p={...base,areaMode:'cavity',areaCavities};
 const plain=generate(model,p),disabled=generate(model,{...p,leads:{enabled:false}});
 assert.ok(gcode(plain)===gcode(disabled));
 assert.ok(!disabled.spatialLeads);
 for(const forbidden of [{reverse:true},{entry:{mode:'required',x:15,y:15}},{exit:{mode:'preferred',kind:'edge',x:15,y:15}}])
  assert.throws(()=>generate(model,{...p,leads:{...leads,...forbidden}}),{message:leadErrors.unsupported});
 for(const invalid of [{in:{vertical:20}},{out:{vertical:20}},{in:{length:42}},{out:{length:42}}])
  assert.throws(()=>generate(model,{...p,leads:{...leads,...invalid}}),{message:leadErrors.unsafe});
});

test('3D Roughing · open stock and intermediate step-ups preserve residual and hybrid stops',()=>{
 const island=demoAdaptive3D();
 const p={...settings('engagement'),adaptiveFineStep:1,depth:2,resolution:.3,
  limitBottomRef:'model-bottom',limitBottomOffset:0};
 const before=generate(island,p),after=generate(island,{...p,leads});
 assert.ok(before.adaptive3d.fineLayers>0);
 const rows=unchanged(before,after);
 verifyPost(after,replay(after,rows,false),'mach3');
});

test('3D Roughing · face and silhouette limits keep automatic entries, even on a fixed grid',()=>{
 const areaFaces=model.triangles.flatMap((t,i)=>[t[2],t[5],t[8]].every(z=>z===-6.5)?[i]:[]);
 for(const options of [{areaMode:'faces',areaFaces},{areaMode:'silhouette',meshMode:'fixed'}]){
  const p={...base,...options},before=generate(model,p),after=generate(model,{...p,leads});
  const rows=unchanged(before,after);
  verifyPost(after,replay(after,rows),'mach3');
 }
});

test('3D Roughing · invalid preferences cannot send a link across the web or authorize a wide shank',()=>{
 const areaCavities=[15,57].map(x=>detectCavity(model,{x,y:15}));
 const p={...base,areaMode:'cavity',areaCavities};
 const miss={mode:'preferred',kind:'point',x:36,y:15};
 const after=generate(model,{...p,leads:{...leads,entry:miss,exit:miss}});
 assert.deepEqual(after.leadMarkers.filter(m=>m.requested).map(m=>m.matched),[false,false]);
 const rows=unchanged(generate(model,p),after);
 replay(after,rows);
 assert.throws(()=>generate(model,{...p,leads,flute:4,reach:16,shankDiameter:8}),/comprimento de corte/);
});

test('3D Roughing · a separate helix center per cavity, with continuous control',()=>{
 const areaCavities=[15,57].map(x=>detectCavity(model,{x,y:15}));
 const p={...settings('engagement'),adaptiveMotion:'continuous',areaMode:'cavity',areaCavities,
  limitBottomOffset:-3.202};
 const id=leadGeometryKey(p);
 const entry={mode:'preferred',kind:'point',x:14,y:15,id,additional:[{kind:'point',x:56,y:15,id}]};
 const result=generate(model,{...p,leads:{...leads,entry,exit:entry}});
 assert.equal(result.p.pathControl,'continuous');
 const helices=result.paths.filter((_,i)=>result.pathRampEnds[i]>0&&!result.spatialLeads.rows.includes(i));
 const centers=helices.map(row=>[row[0][0]-p.adaptiveHelixDiameter/2,row[0][1]]).sort((a,b)=>a[0]-b[0]);
 assert.deepEqual(centers,[[14,15],[56,15]]);
 const exits=result.leadMarkers.filter(m=>m.role==='exit'&&m.requested);
 assert.deepEqual(exits.map(m=>m.actual.slice(0,2)).sort((a,b)=>a[0]-b[0]),centers);
 assert.ok(exits.every(m=>m.matched));
 verifyPost(result,replay(result,new Set(result.spatialLeads.rows)),'mach3');
 assert.throws(()=>generate(model,{...p,areaCavities:areaCavities.slice(0,1),leads:{...leads,entry}}),{message:leadErrors.stale});
});

test('3D Roughing · the transfer remains above the clamp with a mounted holder',()=>{
 const fixtures=[{id:'web',name:'Clamp',type:'box',x:36,y:15,z:0,width:8,depth:32,height:13,clearance:.5}];
 const p={...base,flute:16,reach:23,shankDiameter:4,holderDiameter:12,holderLength:24};
 const before=generate(model,p,undefined,{fixtures}),after=generate(model,{...p,leads},undefined,{fixtures});
 assert.equal(after.fixtureReport.status,'clear');
 const segments=replay(after,unchanged(before,after));
 const transfer=segments.find(s=>(s.a[0]<36)!==(s.b[0]<36));
 assert.ok(transfer.a[2]>13.5);
 verifyPost(after,segments,'mach3');
});

test('3D Roughing · rest machining keeps original sweeps, including previously cleared columns',()=>{
 const prior=generate(model,{...base,areaMode:'cavity',areaCavities:[detectCavity(model,{x:15,y:15})],
  limitBottomOffset:-3.202});
 const context={previousOperations:[{id:'prior',name:'Left pocket to Z-3',result:prior}]};
 for(const meshMode of ['adaptive','fixed']){
  const p={...base,meshMode,restMachining:true};
  const before=generate(model,p,undefined,context),after=generate(model,{...p,leads},undefined,context);
  assert.ok(after.restMachining.stats.omittedSegments>0);
  if(meshMode==='adaptive')assert.ok(after.restMachining.stats.entriesFromPrevious>0);
  // Replay the preceding operation on the same grid as this operation,
  // avoiding any extrapolation from a resampled rest-stock seed.
  const stock=createStock(prior,{quality:'finish'});
  for(const {a,b} of motionPlan(prior).segments)removeSweep(stock,a,b,prior.p);
  const rows=unchanged(before,after);
  verifyPost(after,replay(after,rows,true,stock),'mach3');
 }
});

for(const cutter of [{tool:'bull',cornerRadius:.6},{tool:'tapered-flat',diameter:2,taperAngle:10}]){
 test('3D Roughing · '+cutter.tool+' · validate the full cutter on conventional leads only',()=>{
  const p={...base,...cutter,adaptiveLoad:.7,adaptiveHelixDiameter:1.4};
  const before=generate(model,p),after=generate(model,{...p,leads});
  const rows=unchanged(before,after);
  verifyPost(after,replay(after,rows),'mach3');
  for(const strategy of ['engagement','trochoidal','auto'])
   assert.throws(()=>generate(model,{...settings(strategy),...p,leads}),/fresa|ferramenta/i);
 });
}
