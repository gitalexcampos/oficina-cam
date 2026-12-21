import assert from 'node:assert/strict';
import {test} from 'node:test';
import {detectCavity} from '../../../src/cam/3d/cavity.js';
import {generate,gcode,fromWork,validatedHybridStops} from '../../../src/cam/engine.js';
import {motionPlan,createStock,removeSweep} from '../../../src/simulation/simulation.js';
import {ncMotionRecords} from '../../helpers/nc-test-parser.mjs';

const base={operation:'adaptive3d',tool:'flat',diameter:4,flute:20,step:1,resolution:.5,
 feed:1000,plunge:333,rpm:12000,safe:10,depth:4,allowance:.2,marginX:0,marginY:0,top:0,
 direction:'x',areaMode:'stock',adaptiveLoad:1.6,adaptiveFineStep:0,adaptiveHelixDiameter:2,
 adaptiveRampAngle:6,meshMode:'adaptive',meshTolerance:.1,originRef:'stock',originZ:'stock-top',
 originPoint:0,limitTopRef:'stock-top',limitBottomRef:'model-bottom'};

// Same 20 mm pockets as the planar regression. Allow 0.5 mm below each
// last main pass for the axial allowance and 3D surface clearance.
function plate(pitch=500,depths=[12.5,12.5]){
 const triangles=[],areaFaces=[],width=pitch+30,thickness=Math.max(...depths)+2;
 const quad=(a,b,c,d)=>triangles.push([...a,...b,...c],[...a,...c,...d]);
 function rectangle(x,y,X,Y,z,walls=false){
  const corners=[[x,y,z],[X,y,z],[X,Y,z],[x,Y,z]];
  quad(...corners);
  if(walls)for(const [i,a] of corners.entries()){
   const b=corners[(i+1)%4];
   quad(a,b,[b[0],b[1],0],[a[0],a[1],0]);
  }
 }
 const xs=[0,5,25,pitch+5,pitch+25,width],ys=[0,5,25,30];
 for(let j=0;j<ys.length-1;j++)for(let i=0;i<xs.length-1;i++){
  const floor=j===1&&(i===1||i===3);
  if(floor)areaFaces.push(triangles.length,triangles.length+1);
  rectangle(xs[i],ys[j],xs[i+1],ys[j+1],floor?-depths[(i-1)/2]:0,floor);
 }
 rectangle(0,0,width,30,-thickness,true);
 const model={size:[width,30,thickness],triangles};
 const areaCavities=[15,15+pitch].map(x=>detectCavity(model,{x,y:15}));
 return {model,areaCavities,areaFaces};
}
function posted(r,postProcessor){
 const lines=gcode(r,{postProcessor}).split(/\r?\n/);
 if(postProcessor==='estlcam')lines.unshift('G91.1'); // decoder only: implicit incremental I/J
 const {start,moves}=ncMotionRecords(lines);
 let prev=fromWork(start,r.origin);
 return moves.map(([mode,x,y,z])=>{
  const a=prev,b=prev=fromWork([x,y,z],r.origin);
  return {a,b,kind:mode==='G0'?'rapid':'feed'};
 });
}

// Inspect the actual horizontal cuts, not the Z metadata or the ramp's
// intermediate heights. Every transfer across solid stock must clear it.
function audit(r,segments){
 const pitch=r.modelSize[0]-30,middle=r.modelSize[0]/2,sequence=[];
 const transfers=[];
 let below=false,shared=false;
 for(const {kind,a,b} of segments){
  if(kind==='rapid'){
   if(below&&(a[0]<middle)!==(b[0]<middle)){
    assert.ok(a[2]>0&&a[2]===b[2],'inter-pocket rapid crosses the web at a safe height');
    transfers.push([a,b]);
   }
   continue;
  }
  if(b[2]<0){
   below=true;
   const cx=b[0]<middle?15:15+pitch;
   assert.ok(Math.max(Math.abs(b[0]-cx),Math.abs(b[1]-15))<=10-r.p.diameter/2-r.p.allowance+.001);
   if(a[2]<0)assert.equal(a[0]<middle,b[0]<middle,'no cutting chord across the web');
  }
  if(a[2]!==b[2]||a[0]===b[0]&&a[1]===b[1])continue;
  if(b[2]>0&&(a[0]<middle)!==(b[0]<middle)){
   assert.ok(!below,'shared upper pass must precede both pockets');
   shared=true;
  }
  if(b[2]>=0)continue;
  const code=(b[0]<middle?'L':'R')+Number(b[2].toFixed(3));
  if(sequence.at(-1)!==code)sequence.push(code);
 }
 return {sequence,transfers,shared};
}
function verified(r){
 const result=audit(r,motionPlan(r).segments);
 for(const post of ['mach3','estlcam'])assert.deepEqual(audit(r,posted(r,post)),result,post);
 return result;
}
function finished(r,left,right=left){
 const {sequence,transfers,shared}=verified(r);
 assert.equal(transfers.length,1);
 const L=left.map(z=>'L'+z),R=right.map(z=>'R'+z);
 assert.deepEqual(sequence,sequence[0].startsWith('L')?[...L,...R]:[...R,...L]);
 return shared;
}

for(const areaMode of ['stock','faces','cavity','silhouette']){
 test('3D Roughing '+areaMode+': finish each pocket before crossing the 500 mm gap',()=>{
  const {model,areaFaces,areaCavities}=plate();
  const p={...base,areaMode,...(areaMode==='faces'?{areaFaces}:areaMode==='cavity'?{areaCavities}:{})};
  const old=generate(model,p),layer=generate(model,{...p,contourOrder:'layer'});
  assert.ok(gcode(layer)===gcode(old),'old projects keep their original NC program');
  const before=verified(layer);
  assert.equal(before.transfers.length,3);
  assert.deepEqual(before.sequence.map(s=>Number(s.slice(1))),[-4,-4,-8,-8,-12,-12]);
  const result=generate(model,{...p,contourOrder:'cavity'});
  finished(result,[-4,-8,-12]);
  assert.ok(result.adaptive3d.residualVolume<=layer.adaptive3d.residualVolume+1e-5);
 });
}

test('3D Roughing: common top is cleared before the two branches separate',()=>{
 const {model}=plate(48);
 const p={...base,contourOrder:'cavity',top:5,areaMode:'silhouette'};
 assert.ok(finished(generate(model,p),[-3,-7,-11]));
});

test('3D Roughing: different floors retain their own depths, no low rapid removes stock',()=>{
 const {model}=plate(60,[8.5,12.5]);
 const p={...base,contourOrder:'cavity',meshMode:'fixed',originRef:'custom',originX:3.771,originY:1.221,originAxis:'y-'};
 const r=generate(model,p);
 finished(r,[-4,-8],[-4,-8,-12]);
 const stock=createStock(r,{quality:'finish'});
 for(const {a,b,kind} of posted(r,'mach3')){
  const before=stock.removed;
  removeSweep(stock,a,b,r.p);
  if(kind==='rapid')assert.ok(stock.removed-before<1e-7,'rapid crosses previously uncut stock');
 }
 assert.ok(stock.removed>0);
 assert.throws(()=>generate(model,{...p,contourOrder:'unknown'}),/Ordem/);
});

test('3D Roughing: the transfer between completed pockets respects a clamp above the original safe Z',()=>{
 const {model}=plate(60);
 const p={...base,contourOrder:'cavity',flute:16,reach:23,shankDiameter:4,holderDiameter:12,holderLength:24};
 const fixtures=[{id:'web',name:'Web clamp',type:'box',x:45,y:15,z:0,width:12,depth:32,height:13,clearance:.5}];
 const r=generate(model,p,undefined,{fixtures}),{transfers}=verified(r);
 assert.equal(r.fixtureReport.status,'clear');
 assert.equal(transfers.length,1);
 assert.ok(transfers[0][0][2]>13.5);
});

test('3D Roughing: intermediate wall passes are owned by the correct pocket even when a main level is empty',()=>{
 const {model}=plate(45,[6,10]);
 const r=generate(model,{...base,adaptiveFineStep:1,contourOrder:'cavity'});
 finished(r,[-4,-5],[-4,-8,-9.798]);
 const scheduled=r.adaptive3d.levels.filter(l=>l.pathCount);
 assert.ok(scheduled.some(l=>l.kind==='fine'));
 let next=0;
 for(const {z,pathStart,pathEnd,pathCount} of scheduled){
  assert.equal(pathStart,next);assert.equal(pathEnd-pathStart,pathCount);
  for(let i=pathStart;i<pathEnd;i++)assert.ok(Math.abs(r.paths[i].at(-1)[2]-z)<1e-8);
  next=pathEnd;
 }
 assert.equal(next,r.paths.length);
});

test('3D Roughing: rest stock and previously cleared entry columns survive cavity ordering',()=>{
 const {model,areaCavities}=plate(48);
 const prior=generate(model,{...base,areaMode:'cavity',areaCavities:[areaCavities[0]],
  limitBottomRef:'stock-top',limitBottomOffset:-8.202});
 const previousOperations=[{id:'prior',name:'Left pocket to Z-8',result:prior}];
 const r=generate(model,{...base,restMachining:true,contourOrder:'cavity'},undefined,{previousOperations});
 finished(r,[-4,-8,-12]);
 assert.ok(r.restMachining.stats.omittedSegments>0);
 assert.ok(r.restMachining.stats.entriesFromPrevious>0);
 const stock=createStock(prior,{quality:'finish'});
 for(const part of [prior,r])for(const {a,b,kind} of posted(part,'mach3')){
  const before=stock.removed;
  removeSweep(stock,a,b,part.p);
  if(kind==='rapid'||a[0]===b[0]&&a[1]===b[1])assert.ok(stock.removed-before<1e-7,'rapid or vertical approach encountered material');
 }
});

test('3D Roughing: the fixed-mesh JS fallback also groups selected pockets without the native grid',()=>{
 const old=process.env.OFICINA_ROUGHING_JS;
 try{
  process.env.OFICINA_ROUGHING_JS='1';
  const {model,areaCavities}=plate(48);
  const r=generate(model,{...base,contourOrder:'cavity',meshMode:'fixed',areaMode:'cavity',areaCavities});
  finished(r,[-4,-8,-12]);
 }finally{
  if(old===undefined)delete process.env.OFICINA_ROUGHING_JS;
  else process.env.OFICINA_ROUGHING_JS=old;
 }
});

test('3D Roughing: hybrid stops, air links and per-segment feeds move with the original strokes',()=>{
 const {model}=plate(42,[6.5,6.5]);
 const p={...base,adaptiveEngagement:true,adaptiveMotion:'hybrid',adaptiveLoad:.8,depth:3,adaptiveFineStep:0,
  adaptiveRampAngle:3,limitBottomRef:'stock-top',limitBottomOffset:-6.202};
 const layer=generate(model,{...p,contourOrder:'layer'});
 const pocket=generate(model,{...p,contourOrder:'cavity'});
 const checked=audit(pocket,motionPlan(pocket).segments);
 assert.equal(checked.transfers.length,1);
 assert.deepEqual(audit(pocket,posted(pocket,'mach3')),checked);
 assert.throws(()=>gcode(pocket,{postProcessor:'estlcam'}),/parada exata/);
 assert.ok(pocket.adaptive3d.hybrid.blended>0);
 assert.equal(validatedHybridStops(pocket),pocket.pathExactStops);
 function strokes(r){
  const links=new Map();
  for(const [i,j] of r.hybridLinks){
   if(!links.has(i))links.set(i,[]);
   links.get(i).push(j);
  }
  return r.paths.map((row,i)=>JSON.stringify([row,r.pathRampEnds[i],r.pathSegmentFeeds[i],r.pathArcs[i],
   r.pathExactStops[i],r.pathMicroLifts[i],r.pathFeeds[i],r.pathEntryHeights[i],links.get(i)])).sort();
 }
 assert.deepEqual(strokes(pocket),strokes(layer));
 assert.equal(pocket.adaptive3d.residualVolume,layer.adaptive3d.residualVolume);
 assert.equal(pocket.adaptive3d.verifiedLength,layer.adaptive3d.verifiedLength);
});

test('3D Roughing: a single selected pocket needs no reordering',()=>{
 const {model,areaCavities}=plate(42,[6.5,6.5]);
 const p={...base,areaMode:'cavity',areaCavities:areaCavities.slice(0,1),depth:3};
 assert.ok(gcode(generate(model,{...p,contourOrder:'cavity'}))===gcode(generate(model,{...p,contourOrder:'layer'})));
});

for(const adaptiveStrategy of ['trochoidal','auto']){
 test('3D Roughing: keep '+adaptiveStrategy+' cycles inside the current pocket',()=>{
  const {model}=plate(42,[6.5,6.5]);
  const p={...base,adaptiveStrategy,adaptiveEngagement:true,adaptiveMotion:'continuous',adaptiveLoad:.8,depth:3,
   adaptiveFineStep:0,adaptiveRampAngle:3,limitBottomRef:'stock-top',limitBottomOffset:-6.202,contourOrder:'cavity'};
  const r=generate(model,p);
  assert.ok(r.adaptive3d.trochoidal.cycles>0);
  finished(r,[-3,-6]);
 });
}

test('3D Roughing: engagement-controlled cuts also finish the current pocket first',()=>{
 const {model}=plate(42,[6.5,6.5]);
 const p={...base,adaptiveEngagement:true,adaptiveMotion:'continuous',adaptiveLoad:.8,depth:3,adaptiveFineStep:1,adaptiveRampAngle:3,
  limitBottomRef:'stock-top',limitBottomOffset:-6.202,contourOrder:'cavity'};
 const r=generate(model,p);
 assert.equal(r.adaptive3d.strategy,'engagement');
 assert.ok(r.adaptive3d.cuts>0);
 assert.ok(Math.abs(r.adaptive3d.engagementLimitDegrees-Math.acos(.6)*180/Math.PI)<1e-8);
 finished(r,[-3,-6]);
});
