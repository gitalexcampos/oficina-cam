import assert from 'node:assert/strict';
import {detectCavity,createCavityGeometry} from '../../../src/cam/3d/cavity.js';
import {buildArea} from '../../../src/cam/2d/area.js';
import {generate,gcode,toWork,fromWork} from '../../../src/cam/engine.js';
import {Simulation} from '../../../src/simulation/simulation.js';
import {createProgram,snapshotOperationResult,programGcode} from '../../../src/postprocessors/program.js';

// Analytic fixtures: watertight horizontal terraces joined by vertical walls.
// An undefined height denotes a through opening, with neither roof nor floor.
function heightSolid(xs,ys,at,bottom=-8){
 const triangles=[],heights=ys.slice(1).map((_,j)=>xs.slice(1).map((_,i)=>at((xs[i]+xs[i+1])/2,(ys[j]+ys[j+1])/2)));
 const quad=(a,b,c,d)=>triangles.push([...a,...b,...c],[...a,...c,...d]),levels=[...new Set([bottom,...heights.flat().filter(Number.isFinite)])].sort((a,b)=>a-b);
 for(let j=0;j<ys.length-1;j++)for(let i=0;i<xs.length-1;i++){
  const z=heights[j][i],x0=xs[i],x1=xs[i+1],y0=ys[j],y1=ys[j+1];if(z===undefined)continue;
  quad([x0,y0,z],[x1,y0,z],[x1,y1,z],[x0,y1,z]);quad([x0,y0,bottom],[x0,y1,bottom],[x1,y1,bottom],[x1,y0,bottom]);
  for(const [a,b,neighbor] of [
   [[x0,y0],[x1,y0],heights[j-1]?.[i]],[[x1,y0],[x1,y1],heights[j]?.[i+1]],
   [[x1,y1],[x0,y1],heights[j+1]?.[i]],[[x0,y1],[x0,y0],heights[j]?.[i-1]]]){
   const low=neighbor??bottom;if(z<=low)continue;const sections=levels.filter(value=>value>=low&&value<=z);for(let k=1;k<sections.length;k++)quad([...a,sections[k-1]],[...b,sections[k-1]],[...b,sections[k]],[...a,sections[k]]);
  }
 }
 return {size:[xs.at(-1),ys.at(-1),-bottom],triangles};
}
function pocket(withIsland=true){return heightSolid([0,4,12,18,26,30],[0,4,12,18,26,30],(x,y)=>x>4&&x<26&&y>4&&y<26&&!(withIsland&&x>12&&x<18&&y>12&&y<18)?-6:0);}
function slopedPocket(){
 const triangles=[],quad=(a,b,c,d)=>triangles.push([...a,...b,...c],[...a,...c,...d]),rim=[[4,4],[26,4],[26,26],[4,26]],floor=[[7,7],[23,7],[23,23],[7,23]],outer=[[0,0],[30,0],[30,30],[0,30]];
 for(let i=0;i<4;i++){const j=(i+1)%4;quad([...rim[i],0],[...outer[i],0],[...outer[j],0],[...rim[j],0]);quad([...rim[i],0],[...rim[j],0],[...floor[j],-6],[...floor[i],-6]);quad([...outer[i],0],[...outer[i],-8],[...outer[j],-8],[...outer[j],0]);}
 quad(...floor.map(p=>[...p,-6]));quad(...outer.map(p=>[...p,-8]));return {size:[30,30,8],triangles};
}
function twoLevelPockets(){return heightSolid([0,3,12,16,20,29,32],[0,3,17,20],(x,y)=>y>3&&y<17?(x>3&&x<12?-6:x>20&&x<29?-9:x<16?0:-3):(x<16?0:-3),-11);}
const boundsNear=(selection,lo,hi)=>{for(let i=0;i<2;i++){assert.ok(Math.abs(selection.bounds.min[i]-lo[i])<1e-4);assert.ok(Math.abs(selection.bounds.max[i]-hi[i])<1e-4);}};
const signedArea=loop=>loop.reduce((sum,p,i)=>sum+p[0]*loop[(i+1)%loop.length][1]-p[1]*loop[(i+1)%loop.length][0],0)/2;
const model=pocket(),beforeModel=structuredClone(model),events=[],selection=detectCavity(model,{x:7,y:7},event=>events.push(event));
assert.equal(selection.loops.length,2,'selecting a pocket must keep its island as a separate excluded chain');boundsNear(selection,[4,4],[26,26]);
assert.ok(selection.planeZ<=0&&selection.planeZ>-.0001);assert.deepEqual(selection.seed,[7,7]);assert.deepEqual(model,beforeModel);
assert.ok(Math.abs(Math.abs(signedArea(selection.loops[0]))-484)<.001);assert.ok(Math.abs(Math.abs(signedArea(selection.loops[1]))-36)<.001);
for(const loop of selection.loops){assert.ok(loop.length>=4);assert.notDeepEqual(loop[0],loop.at(-1));assert.ok(loop.every(p=>p.length===2&&p.every(Number.isFinite)));}
const exact=createCavityGeometry(model,{areaMode:'cavity',areaCavity:selection});
assert.ok(exact.query(7,7).distance>2.99);assert.ok(exact.query(15,15).distance<0);assert.ok(exact.query(2,2).distance<0);
assert.ok(exact.segmentClearance([7,15],[23,15])<=0,'a straight link cannot cross the island');assert.ok(exact.segmentClearance([7,7],[23,7])>2.99);
for(const seed of [{x:2,y:2},{x:15,y:15},{x:4,y:8},{x:-2,y:8}])assert.throws(()=>detectCavity(model,seed),/cavidade|contorno|borda|ponto|fechad|material/i);
const through=heightSolid([0,4,26,30],[0,4,26,30],(x,y)=>x>4&&x<26&&y>4&&y<26?undefined:0);
const throughSelection=detectCavity(through,{x:15,y:15});boundsNear(throughSelection,[4,4],[26,26]);assert.equal(throughSelection.loops.length,1);
const levels=twoLevelPockets(),left=detectCavity(levels,{x:7,y:10}),right=detectCavity(levels,{x:24,y:10});
boundsNear(left,[3,3],[12,17]);boundsNear(right,[20,3],[29,17]);assert.ok(Math.abs(left.planeZ)<.0001);assert.ok(Math.abs(right.planeZ+3)<.0001,'auto detection reaches a lower opening rather than selecting the exterior');
const manual=detectCavity(levels,{x:24,y:10,z:-5});assert.ok(Math.abs(manual.planeZ+5)<.0001);boundsNear(manual,[20,3],[29,17]);
assert.throws(()=>detectCavity(levels,{x:24,y:10,z:0}),/cavidade|contorno|fechad|ponto/i);
const sloped=slopedPocket(),rim=detectCavity(sloped,{x:15,y:15});boundsNear(rim,[4,4],[26,26]);
const halfway=detectCavity(sloped,{x:15,y:15,z:-3});boundsNear(halfway,[5.5,5.5],[24.5,24.5]);
const reversed={...sloped,triangles:sloped.triangles.map((t,i)=>i%2?[...t.slice(0,3),...t.slice(6,9),...t.slice(3,6)]:t.slice())};boundsNear(detectCavity(reversed,{x:15,y:15}),[4,4],[26,26]);
const concave=heightSolid([0,4,7,9,12,26,30],[0,4,7,9,12,26,30],(x,y)=>((x>4&&x<26&&y>4&&y<12)||(x>4&&x<12&&y>4&&y<26))&&!(x>7&&x<9&&y>7&&y<9)?-6:0);
const concaveSelection=detectCavity(concave,{x:6,y:6}),concaveGeometry=createCavityGeometry(concave,{areaMode:'cavity',areaCavity:concaveSelection});
assert.equal(concaveSelection.loops.length,2);assert.ok(concaveGeometry.query(20,20).distance<0,'concave cavity must not become its convex hull');assert.ok(concaveGeometry.query(8,8).distance<0);
const opened={...sloped,triangles:sloped.triangles.filter(t=>!([0,3,6].every(i=>t[i]===4||t[i]===7)&&[1,4,7].some(i=>t[i]===4)&&[1,4,7].some(i=>t[i]===26)))};
assert.ok(opened.triangles.length<sloped.triangles.length);assert.throws(()=>detectCavity(opened,{x:15,y:15}),/cavidade|contorno|abert|cadeia|fechad/i,'a missing wall must not be bridged');

const base={operation:'parallel',tool:'flat',diameter:1,flute:12,step:.6,resolution:.5,feed:800,plunge:150,rpm:12000,safe:5,depth:3,allowance:0,marginX:0,marginY:0,bottomMargin:0,top:0,direction:'x',areaMode:'cavity',areaCavity:selection,areaFaces:[],meshTolerance:.1,faceZ:-2,faceExtension:1,facePattern:'zigzag',contourPasses:2,contourHeight:'surface',adaptiveLoad:.4,adaptiveFineStep:0,adaptiveHelixDiameter:.6,adaptiveRampAngle:3,originRef:'custom',originX:.1234,originY:-.2345,originZ:'custom',originZValue:.4567,originAxis:'y-'};
const inside=(x,y)=>x>=4-1e-8&&x<=26+1e-8&&y>=4-1e-8&&y<=26+1e-8&&!(x>12+1e-8&&x<18-1e-8&&y>12+1e-8&&y<18-1e-8);
const outputs=[];
for(const meshMode of ['fixed','adaptive'])for(const operation of ['parallel','rough','face','contours2d','adaptive3d']){
 const p={...base,meshMode,operation},original=structuredClone(p),result=generate(model,p);assert.deepEqual(p,original);assert.ok(result.paths.length);
 for(const row of result.paths)for(let k=1;k<row.length;k++){
  const rounded=point=>fromWork(toWork(point,result.origin).map(v=>+v.toFixed(3)),result.origin),a=rounded(row[k-1]),b=rounded(row[k]);
  for(const t of [0,.25,.5,.75,1])for(let angle=0;angle<Math.PI*2;angle+=Math.PI/8){const x=a[0]+t*(b[0]-a[0])+.5*Math.cos(angle),y=a[1]+t*(b[1]-a[1])+.5*Math.sin(angle);assert.ok(inside(x,y),operation+'/'+meshMode+' rounded full-cutter sweep leaves the selected cavity');}
 }
 assert.match(gcode(result),/AREA XY: CAVIDADE/);if(operation==='contours2d')assert.ok(Math.abs(result.contours.z-selection.planeZ)<.0011);
 outputs.push({operation,meshMode,result});
}
const lowerContour=generate(levels,{...base,meshMode:'fixed',operation:'contours2d',areaCavity:right});assert.ok(Math.abs(lowerContour.contours.z+3)<.0011,'automatic contour height uses the chosen lower opening');
const rough=outputs.find(x=>x.operation==='rough'&&x.meshMode==='fixed').result,parallel=outputs.find(x=>x.operation==='parallel'&&x.meshMode==='adaptive').result;
const saved=snapshotOperationResult(rough);assert.notEqual(saved.p.areaCavity,rough.p.areaCavity);assert.deepEqual(saved.p.areaCavity,selection);
const program=createProgram([{result:saved,toolNumber:1,name:'Cavidade'},{result:snapshotOperationResult(parallel),toolNumber:1,name:'Acabamento da cavidade'}]);
assert.deepEqual(program.operations[1].result.p.areaCavity,selection);assert.equal((programGcode(program).match(/AREA XY: CAVIDADE/g)??[]).length,2);
const sim=new Simulation(program);while(!sim.advance(sim.plan.duration,100000,Infinity)){};
for(const [x,y] of [[15,15],[2,2],[28,28]]){const s=sim.stock,i=Math.floor((x-s.x0)/s.dx),j=Math.floor((y-s.y0)/s.dy);assert.equal(s.heights[j*s.nx+i],s.top,'island and unrelated stock stay unmachined');}
assert.ok(sim.stock.removed>0);sim.reset();assert.deepEqual(sim.stock.heights,sim.stock.initialHeights);
const none={...selection,loops:[]};assert.throws(()=>createCavityGeometry(model,{areaMode:'cavity',areaCavity:none}));
assert.throws(()=>buildArea(model,{...base,areaCavity:null}));
for(const invalid of [
 {...selection,seed:[15,15]},
 {...selection,loops:[[[4,4],[26,26],[4,26],[26,4]]]},
 {...selection,loops:[selection.loops[0],[[0,0],[1,0],[1,1],[0,1]]]},
 {...selection,planeZ:NaN}
])assert.throws(()=>createCavityGeometry(model,{areaMode:'cavity',areaCavity:invalid}),'invalid stored chains cannot widen the machining area');
console.log('PASS: chained cavity openings, islands, concavity, through holes, lower rims, sloped walls, winding/open-chain rejection, ten fixed/tolerance operation variants, rounded G54 cutter containment, stored selection and cumulative simulation. '+JSON.stringify({operations:outputs.map(x=>({operation:x.operation,mode:x.meshMode,points:x.result.paths.reduce((n,row)=>n+row.length,0)}))}));
