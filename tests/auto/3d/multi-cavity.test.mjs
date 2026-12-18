import assert from 'node:assert/strict';
import {detectCavity,createCavityGeometry,selectedCavities} from '../../../src/cam/3d/cavity.js';
import {buildArea} from '../../../src/cam/2d/area.js';
import {generate,gcode,toWork,fromWork} from '../../../src/cam/engine.js';
import {Simulation,motionPlan,createStock,removeSweep} from '../../../src/simulation/simulation.js';
import {createProgram,snapshotOperationResult,programGcode} from '../../../src/postprocessors/program.js';

// Independent analytic solids: flat terraces, rectangular pockets and islands.
function multiHeightSolid(xs,ys,at,bottom=-11){
 const triangles=[],heights=ys.slice(1).map((_,j)=>xs.slice(1).map((_,i)=>at((xs[i]+xs[i+1])/2,(ys[j]+ys[j+1])/2)));
 const quad=(a,b,c,d)=>triangles.push([...a,...b,...c],[...a,...c,...d]),levels=[...new Set([bottom,...heights.flat().filter(Number.isFinite)])].sort((a,b)=>a-b);
 for(let j=0;j<ys.length-1;j++)for(let i=0;i<xs.length-1;i++){
  const z=heights[j][i],x0=xs[i],x1=xs[i+1],y0=ys[j],y1=ys[j+1];if(z===undefined)continue;
  quad([x0,y0,z],[x1,y0,z],[x1,y1,z],[x0,y1,z]);quad([x0,y0,bottom],[x0,y1,bottom],[x1,y1,bottom],[x1,y0,bottom]);
  for(const [a,b,neighbor] of [
   [[x0,y0],[x1,y0],heights[j-1]?.[i]],[[x1,y0],[x1,y1],heights[j]?.[i+1]],
   [[x1,y1],[x0,y1],heights[j+1]?.[i]],[[x0,y1],[x0,y0],heights[j]?.[i-1]]]){
   const low=neighbor??bottom;if(z<=low)continue;const sections=levels.filter(value=>value>=low&&value<=z);
   for(let k=1;k<sections.length;k++)quad([...a,sections[k-1]],[...b,sections[k-1]],[...b,sections[k]],[...a,sections[k]]);
  }
 }
 return {size:[xs.at(-1),ys.at(-1),-bottom],triangles};
}
function multiPocketModel(){
 return multiHeightSolid([0,3,6,9,12,16,20,23,26,29,32,36,44,48],[0,3,8,12,17,20],(x,y)=>{
  const roof=x>=16&&x<32?-3:0;
  if(y>3&&y<17){
   if(x>3&&x<12)return x>6&&x<9&&y>8&&y<12?0:-6;
   if(x>20&&x<29)return x>23&&x<26&&y>8&&y<12?-3:-9;
   if(x>36&&x<44)return -5;
  }
  return roof;
 });
}
// Fixtures end.
const model=multiPocketModel(),originalModel=structuredClone(model),left=detectCavity(model,{x:4.5,y:5}),right=detectCavity(model,{x:21.5,y:5}),areaCavities=[left,right];
assert.equal(left.loops.length,2);assert.equal(right.loops.length,2);
assert.ok(Math.abs(left.planeZ)<.0001);assert.ok(Math.abs(right.planeZ+3)<.0001);
assert.deepEqual(selectedCavities({areaCavities}),areaCavities);
assert.deepEqual(selectedCavities({areaCavity:left}),[left]);
assert.deepEqual(selectedCavities({areaCavities:[],areaCavity:left}),[],'an explicitly cleared selection cannot revive a legacy region');
const exact=createCavityGeometry(model,{areaCavities});
for(const [x,y] of [[4.5,5],[10,15],[21.5,5],[27,15]])assert.ok(exact.query(x,y).distance>0,'both selected interiors must remain active');
for(const [x,y] of [[15,10],[7.5,10],[24.5,10],[40,10],[1,1]])assert.ok(exact.query(x,y).distance<0,'bridge, islands, third pocket and exterior stay excluded');
assert.ok(exact.segmentClearance([5,5],[27,5])<=0,'a cut cannot bridge the separate cavities');
assert.ok(exact.segmentClearance([4.5,10],[10.5,10])<=0,'a cut cannot cross a preserved island');
assert.ok(exact.segmentClearance([4.5,5],[10.5,5])>1.4);
const duplicate=createCavityGeometry(model,{areaCavities:[left,left]});
assert.ok(duplicate.query(4.5,5).distance>0,'overlapping selections use a union, never parity cancellation');
assert.ok(duplicate.query(7.5,10).distance<0,'duplicate selection still preserves the island');
const base={tool:'flat',diameter:1,flute:12,step:.6,resolution:.5,feed:800,plunge:150,rpm:12000,safe:5,depth:3,allowance:0,marginX:0,marginY:0,bottomMargin:0,top:0,direction:'x',areaMode:'cavity',areaCavities,areaFaces:[],meshTolerance:.1,faceZ:-2,faceExtension:1,facePattern:'zigzag',contourPasses:2,contourHeight:'surface',adaptiveLoad:.4,adaptiveFineStep:0,adaptiveHelixDiameter:.6,adaptiveRampAngle:3,originRef:'custom',originX:.1234,originY:-.2345,originZ:'custom',originZValue:.4567,originAxis:'y-'};
// Check each rounded full-cutter stroke analytically against the rectangles,
// without relying on the implementation's masks or distance oracle.
const regions=[{outer:[3,3,12,17],island:[6,8,9,12]},{outer:[20,3,29,17],island:[23,8,26,12]}];
function pointSegmentDistance(p,a,b){const dx=b[0]-a[0],dy=b[1]-a[1],q=dx*dx+dy*dy,t=q?Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/q)):0;return Math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dy);}
function cross(a,b,c){return(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);}
function segmentDistance(a,b,c,d){
 const abC=cross(a,b,c),abD=cross(a,b,d),cdA=cross(c,d,a),cdB=cross(c,d,b);
 if(abC*abD<0&&cdA*cdB<0)return 0;
 return Math.min(pointSegmentDistance(a,c,d),pointSegmentDistance(b,c,d),pointSegmentDistance(c,a,b),pointSegmentDistance(d,a,b));
}
function strokeInside(a,b,r=.5){
 return regions.findIndex(({outer:o,island:i})=>{
  if([a,b].some(p=>p[0]<o[0]+r-1e-8||p[0]>o[2]-r+1e-8||p[1]<o[1]+r-1e-8||p[1]>o[3]-r+1e-8))return false;
  if([a,b].some(p=>p[0]>i[0]&&p[0]<i[2]&&p[1]>i[1]&&p[1]<i[3]))return false;
  const corners=[[i[0],i[1]],[i[2],i[1]],[i[2],i[3]],[i[0],i[3]]];
  return corners.every((p,k)=>segmentDistance(a,b,p,corners[(k+1)%4])>=r-1e-8);
 });
}
const outputs=[];
for(const meshMode of ['fixed','adaptive'])for(const operation of ['parallel','rough','face','contours2d','adaptive3d']){
 const p={...base,meshMode,operation},before=structuredClone(p),result=generate(model,p),seen=new Set();
 assert.deepEqual(p,before,'generation must not mutate the selected cavities');assert.ok(result.paths.length);
 const round=point=>fromWork(toWork(point,result.origin).map(v=>+v.toFixed(3)),result.origin);
 for(const row of result.paths)for(let k=1;k<row.length;k++){
  const region=strokeInside(round(row[k-1]),round(row[k]));assert.ok(region>=0,`${operation}/${meshMode}: rounded cutter crosses outside selected union`);seen.add(region);
 }
 assert.deepEqual([...seen].sort(),[0,1],operation+'/'+meshMode+' must machine both selected cavities');
 const replay=createStock(result,{quality:'detail'});
 for(const motion of motionPlan(result).segments){
  const xy=Math.hypot(motion.b[0]-motion.a[0],motion.b[1]-motion.a[1]);
  if(motion.kind==='rapid'&&xy>1e-8&&strokeInside(motion.a,motion.b)<0)assert.ok(motion.a[2]>=p.top+.49&&motion.b[2]>=p.top+.49,'transfers between disconnected pockets clear the untouched separating stock');
  const removedBefore=replay.removed;removeSweep(replay,motion.a,motion.b,p);if(motion.kind==='rapid')assert.ok(replay.removed-removedBefore<1e-7,'every rapid must traverse material already clear; inter-pocket transfers cannot mill the bridge');
  if(motion.kind!=='rapid')assert.ok(strokeInside(motion.a,motion.b)>=0,'entry and cutting moves must respect the same selected union');
 }
 if(operation==='contours2d'){
  for(const row of result.paths){const region=strokeInside(row[0],row[1]);assert.ok(row.every(p=>Math.abs(p[2]-(region===0?0:-3))<.0011),'each automatic contour must use its own opening height');}
  assert.equal(result.contours.zs.length,2);assert.equal(result.contours.cavities.length,2);
 }
 assert.match(gcode(result),/AREA XY: CAVIDADE/);outputs.push({operation,meshMode,result});
}
// 2D Contour follows each selected opening independently with a new ramp.
const profile=generate(model,{...base,operation:'profile2d',silhouetteSide:'inside',profileOffsetEnabled:true,profileOffset:.2});
assert.equal(profile.profile2d.targetContours.length,2);
assert.equal(profile.pathContinuations.filter(continued=>!continued).length,2);
const transfers=motionPlan(profile).segments.filter(move=>Math.min(move.a[0],move.b[0])<12&&Math.max(move.a[0],move.b[0])>20);
assert.ok(transfers.length);
for(const move of transfers){
 assert.equal(move.kind,'rapid');
 assert.ok(Math.abs(move.a[2]-base.safe)<.00051);
 assert.ok(Math.abs(move.b[2]-base.safe)<.00051);
}
assert.deepEqual(model,originalModel,'all generation paths leave the input solid unchanged');
for(const meshMode of ['fixed','adaptive']){
 const a=generate(model,{...base,areaCavities:[left],operation:'parallel',meshMode}),b=generate(model,{...base,areaCavities:undefined,areaCavity:left,operation:'parallel',meshMode});
 assert.deepEqual(a.paths,b.paths,'legacy single-cavity and one-element collection paths remain equal');
 const lower=generate(model,{...base,operation:'contours2d',meshMode,contourHeight:'lower',limitBottomRef:'custom',limitBottomOffset:-4-base.originZValue});
 assert.ok(lower.paths.every(row=>row.every(p=>Math.abs(p[2]+4)<.0011)),'explicit lower line gives all cavities the same Z');
}
assert.throws(()=>generate(model,{...base,operation:'contours2d',meshMode:'adaptive',limitBottomRef:'custom',limitBottomOffset:-1-base.originZValue}),/Cavidade 2:/,'a second opening outside the shared Z band must fail explicitly instead of being silently skipped');
assert.throws(()=>buildArea(model,{...base,areaCavities:[],areaCavity:left}),/cavidade|selecion/i,'explicit empty selection takes precedence over legacy data');
const rough=outputs.find(x=>x.operation==='rough'&&x.meshMode==='fixed').result,parallel=outputs.find(x=>x.operation==='parallel'&&x.meshMode==='adaptive').result;
const saved=snapshotOperationResult(rough);assert.notEqual(saved.p.areaCavities,rough.p.areaCavities);assert.notEqual(saved.p.areaCavities[0].loops,rough.p.areaCavities[0].loops);
const savedBefore=structuredClone(saved.p.areaCavities),edited=structuredClone(saved.p.areaCavities);edited.pop();assert.deepEqual(saved.p.areaCavities,savedBefore,'editing the form cannot remove a region from the saved operation');
const program=createProgram([{result:saved,toolNumber:1,name:'Duas cavidades'},{result:snapshotOperationResult(parallel),toolNumber:1,name:'Acabamento das duas'}]);
assert.deepEqual(program.operations[1].result.p.areaCavities,areaCavities);assert.equal((programGcode(program).match(/^M30$/gm)??[]).length,1);
const sim=new Simulation(program);while(!sim.advance(sim.plan.duration,100000,Infinity)){};
const stockAt=(x,y)=>{const s=sim.stock;return s.heights[Math.floor((y-s.y0)/s.dy)*s.nx+Math.floor((x-s.x0)/s.dx)];};
for(const [x,y] of [[7.5,10],[24.5,10],[15,10],[40,10],[1,1]])assert.equal(stockAt(x,y),sim.stock.top,'islands, separating material and unselected cavity remain uncut');
assert.ok(stockAt(4.5,5)<-5.9);assert.ok(stockAt(21.5,5)<-8.9);assert.ok(sim.stock.removed>0);sim.reset();assert.deepEqual(sim.stock.heights,sim.stock.initialHeights);
for(const areaCavities of [[],[left,{...right,planeZ:NaN}],[left,{...right,loops:[]}],[left,null]])assert.throws(()=>buildArea(model,{...base,areaCavities}),/cavidade|contorno|dados|selecion/i,'one invalid selection must not silently disappear');
console.log('PASS: multiple disconnected cavities with islands, distinct automatic contour heights, ten fixed/tolerance variants, independent rounded-cutter containment, safe inter-pocket transfers, legacy fallback, selected-region snapshots and cumulative simulation. '+JSON.stringify(outputs.map(x=>({operation:x.operation,mode:x.meshMode,points:x.result.paths.reduce((n,row)=>n+row.length,0)}))));
