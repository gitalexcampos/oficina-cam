import assert from 'node:assert/strict';
import {expandModalNC} from '../../helpers/nc-test-parser.mjs';
import fs from 'node:fs';
import {generate,parseSTL,gcode,gcodeLines,toWork,fromWork,heightGrid} from '../../../src/cam/engine.js';
import {createStock,removeSweep} from '../../../src/simulation/simulation.js';

// A small stadium-shaped cavity in a large, otherwise solid plate. Its exact
// convex polygon is independent of both the planner raster and its BVH oracle.
function stadiumPocket(){
 const width=128,height=96,depth=6,cx=64.17,cy=47.77,radius=10,half=13,boundary=[];
 for(const [side,start] of [[1,-Math.PI/2],[-1,Math.PI/2]])for(let i=0;i<=32;i++){const a=start+i*Math.PI/32;boundary.push([cx+side*half+radius*Math.cos(a),cy+radius*Math.sin(a)]);}
 const planes=boundary.map((a,i)=>{const b=boundary[(i+1)%boundary.length],dx=b[0]-a[0],dy=b[1]-a[1],length=Math.hypot(dx,dy);return {x:dy/length,y:-dx/length,c:(dy*a[0]-dx*a[1])/length};});
 const angle=p=>((Math.atan2(p[1]-cy,p[0]-cx)%(2*Math.PI))+2*Math.PI)%(2*Math.PI),angles=[...boundary.map(angle),...[[0,0],[width,0],[width,height],[0,height]].map(angle)].sort((a,b)=>a-b).filter((v,i,all)=>!i||v-all[i-1]>1e-10);
 const inner=[],outer=[];
 for(const a of angles){const x=Math.cos(a),y=Math.sin(a);let reach=Infinity;for(const p of planes){const dot=p.x*x+p.y*y;if(dot>1e-12)reach=Math.min(reach,(p.c-p.x*cx-p.y*cy)/dot);}inner.push([cx+x*reach,cy+y*reach]);const edge=Math.min(Math.abs(x)>1e-12?(x>0?width-cx:-cx)/x:Infinity,Math.abs(y)>1e-12?(y>0?height-cy:-cy)/y:Infinity);outer.push([cx+x*edge,cy+y*edge]);}
 const triangles=[],point=(p,z)=>[p[0],p[1],z],quad=(a,b,c,d)=>triangles.push([...a,...b,...c],[...a,...c,...d]);
 for(let i=0;i<inner.length;i++)triangles.push([cx,cy,-depth,...point(inner[i],-depth),...point(inner[(i+1)%inner.length],-depth)]);
 for(let i=0;i<inner.length;i++){const j=(i+1)%inner.length;quad(point(inner[i],0),point(outer[i],0),point(outer[j],0),point(inner[j],0));quad(point(inner[i],-depth),point(inner[i],0),point(inner[j],0),point(inner[j],-depth));}
 return {model:{size:[width,height,depth],triangles},planes,cx,cy,radius,half};
}
function selectedAnnulus(){
 const triangles=[],rect=(x0,y0,x1,y1)=>triangles.push([x0,y0,-6,x1,y0,-6,x1,y1,-6],[x0,y0,-6,x1,y1,-6,x0,y1,-6]);
 rect(0,0,40,11);rect(0,21,40,32);rect(0,11,15,21);rect(25,11,40,21);rect(15,11,25,21);
 return {size:[40,32,6],triangles};
}
function steepWall(){
 const triangles=[],quad=(a,b,c,d)=>triangles.push([...a,...b,...c],[...a,...c,...d]);
 quad([0,0,0],[10,0,0],[10,30,0],[0,30,0]);
 quad([10,0,0],[10.6,0,-6],[10.6,30,-6],[10,30,0]);
 quad([10.6,0,-6],[40,0,-6],[40,30,-6],[10.6,30,-6]);
 return {size:[40,30,6],triangles};
}
const base={operation:'adaptive3d',tool:'flat',diameter:4,flute:20,step:1,resolution:1,feed:1000,plunge:333,rpm:12000,safe:10,depth:3,allowance:.2,marginX:0,marginY:0,top:0,direction:'x',areaMode:'stock',adaptiveLoad:1.6,adaptiveFineStep:1,adaptiveHelixDiameter:3,adaptiveRampAngle:2,originRef:'custom',originX:.1234,originY:-.2345,originZ:'custom',originZValue:.4567,originAxis:'y-'};

// Replay the rounded exported commands. No planner "removed" certificate is
// trusted: every G0 is tested against only material cut by preceding G1 moves.
function replayNC(result,geometryCheck=()=>{}){
 const stock=createStock(result,{quality:'detail'}),work=toWork([result.paths[0][0][0],result.paths[0][0][1],result.p.safe],result.origin).map(v=>+v.toFixed(3));let at=fromWork(work,result.origin),rapids=0,cuts=0,deepDescents=0;
 for(const line of expandModalNC(gcodeLines(result))){
  if(!/^G[01] /.test(line))continue;const nextWork=work.slice();for(const [,axis,value] of line.matchAll(/\b([XYZ])(-?\d+(?:\.\d+)?)/g))nextWork['XYZ'.indexOf(axis)]=+value;
  const next=fromWork(nextWork,result.origin),length=Math.hypot(...next.map((v,i)=>v-at[i]));
  if(length>1e-9){const rapid=line.startsWith('G0 '),before=stock.removed;
   if(rapid){rapids++;if(Math.hypot(next[0]-at[0],next[1]-at[1])>1e-8)assert.ok(Math.abs(at[2]-next[2])<.0011&&next[2]<=result.p.safe+.0011,'rapid XY transfers remain horizontal below or at the safe plane');if(next[2]<at[2]&&next[2]<result.p.top-.01)deepDescents++;}
   else{cuts++;const count=Math.max(1,Math.ceil(length/.2));for(let i=0;i<=count;i++){const t=i/count;geometryCheck(at.map((v,k)=>v+(next[k]-v)*t));}}
   removeSweep(stock,at,next,result.p);if(rapid)assert.ok(stock.removed-before<1e-7,'rounded G0 entered material: '+line);
  }at=next;work.splice(0,3,...nextWork);
 }
 assert.ok(rapids>0&&cuts>0);return {stock,rapids,cuts,deepDescents};
}
function meshContract(result){
 const mesh=result.adaptive3d.mesh;assert.equal(result.adaptive3d.strategy,'contour');assert.equal(mesh?.mode,'adaptive');assert.equal(mesh.method,'exact-boundary-contours');
 assert.ok(Number.isFinite(mesh.tolerance)&&mesh.tolerance>0);assert.ok(Array.isArray(mesh.limitations)&&mesh.limitations.includes('coarse-region-discovery'));
 return mesh;
}
function assertScheduledGeometry(result){
 const {p}=result;let previousMain=p.top,main=null,previousFine=null,helices=0;
 for(const level of result.adaptive3d.levels){if(level.kind==='main'){assert.ok(level.z<previousMain&&previousMain-level.z<=p.depth+.002);previousMain=main=level.z;previousFine=null;}else{assert.ok(level.z>main&&(previousFine===null||level.z>previousFine));previousFine=level.z;}
  for(let index=level.pathStart;index<level.pathEnd;index++){const row=result.paths[index],ramp=row.some(point=>Math.abs(point[2]-row[0][2])>1e-8);if(ramp){helices++;assert.equal(result.pathFeeds[index],p.plunge);}for(let j=0;j<row.length;j++){const point=fromWork(toWork(row[j],result.origin).map(v=>+v.toFixed(3)),result.origin);assert.ok(point[2]>=result.limits.bottom-.000001&&point[2]<=result.limits.top+.000001);if(j&&ramp){const a=fromWork(toWork(row[j-1],result.origin).map(v=>+v.toFixed(3)),result.origin);assert.ok(point[2]<=a[2]+.0011&&a[2]-point[2]<=Math.hypot(point[0]-a[0],point[1]-a[1])*Math.tan(p.adaptiveRampAngle*Math.PI/180)+.0021);}}
  }
 }
 return helices;
}
function curvedWallGap(result,fixture){
 let gap=Infinity,longStraight=0,curvedSegments=0,maxCurvedLength=0;const radius=result.p.diameter/2,atWall=point=>Math.min(...fixture.planes.map(p=>p.c-p.x*point[0]-p.y*point[1]))-radius;
 for(let i=0;i<result.paths.length;i++){if(result.pathFeeds[i]!==result.p.feed)continue;const row=result.paths[i].map(point=>fromWork(toWork(point,result.origin).map(v=>+v.toFixed(3)),result.origin));
  for(let j=1;j<row.length;j++){const a=row[j-1],b=row[j];if(Math.abs(a[2]-result.adaptive3d.target)>.002||Math.abs(b[2]-a[2])>.001)continue;const length=Math.hypot(b[0]-a[0],b[1]-a[1]),mid=[(a[0]+b[0])/2,(a[1]+b[1])/2];if(mid[0]>fixture.cx+fixture.half+fixture.radius*.3)gap=Math.min(gap,atWall(a),atWall(b));if(Math.abs(mid[0]-fixture.cx)<fixture.half-1&&Math.abs(b[1]-a[1])<.002&&atWall(a)<1&&atWall(b)<1)longStraight=Math.max(longStraight,length);if(mid[0]>fixture.cx+fixture.half+fixture.radius*.3&&atWall(a)<1&&atWall(b)<1){curvedSegments++;maxCurvedLength=Math.max(maxCurvedLength,length);}}
 }
 return {gap,longStraight,curvedSegments,maxCurvedLength};
}

const fixture=stadiumPocket(),source=structuredClone(base),legacy=generate(fixture.model,base),fixed=generate(fixture.model,{...base,meshMode:'fixed',meshTolerance:.08});
assert.deepEqual(base,source);assert.deepEqual(fixed.paths,legacy.paths,'missing meshMode must retain the fixed legacy path');assert.deepEqual(fixed.pathEntryHeights,legacy.pathEntryHeights);assert.equal(gcode(fixed),gcode(legacy));
const adaptiveParameters={...base,meshMode:'adaptive',meshTolerance:.08},adaptiveBefore=structuredClone(adaptiveParameters),adaptive=generate(fixture.model,adaptiveParameters),mesh=meshContract(adaptive);
assert.deepEqual(adaptiveParameters,adaptiveBefore);assert.deepEqual(adaptive.p,adaptiveBefore);
assert.ok(mesh.coarseResolution>=legacy.adaptive3d.resolution*.99,'detail must not be obtained merely by globally refining the old raster');assert.ok(mesh.projectedPoints>0);
const coarseDetail=curvedWallGap(legacy,fixture),fineDetail=curvedWallGap(adaptive,fixture);
assert.ok(fineDetail.gap<coarseDetail.gap-.05,'adaptive geometry must reduce the actual retained curved-wall band: '+JSON.stringify({coarseDetail,fineDetail,mesh}));
assert.ok(fineDetail.longStraight>5&&fineDetail.curvedSegments>8&&fineDetail.maxCurvedLength<fineDetail.longStraight/2,'actual NC must use longer straight spans and finer curved spans: '+JSON.stringify(fineDetail));
assert.ok(assertScheduledGeometry(adaptive)>0,'the closed pocket must retain a real helical entry');
assert.ok(adaptive.adaptive3d.levels.filter(level=>level.kind==='fine').every(level=>level.pathCount===0),'unchanged vertical pocket walls must not repeat fine passes');
const rounded=replayNC(adaptive,point=>{if(point[2]<base.allowance-.002)for(const p of fixture.planes)assert.ok(p.x*point[0]+p.y*point[1]+base.diameter/2<=p.c-base.allowance+.002,'rounded full cutter must stay inside the exact polygon wall');assert.ok(point[2]>=-6+base.allowance-.003,'pocket floor must remain protected');});
const attainableVolume=(4*fixture.half*(fixture.radius-base.allowance)+Math.PI*(fixture.radius-base.allowance)**2)*(6-base.allowance-.002);
assert.ok(rounded.stock.removed>attainableVolume*.88,'adaptive detail must retain bulk removal, not only a near-wall trace');
const restricted=generate(selectedAnnulus(),{...base,diameter:2,adaptiveLoad:.8,adaptiveHelixDiameter:1.5,areaMode:'faces',areaFaces:[0,1,2,3,4,5,6,7],meshMode:'adaptive',meshTolerance:.08}),restrictedMesh=meshContract(restricted);
assert.ok(restrictedMesh.limitations.includes('selection-grid'));assertScheduledGeometry(restricted);
replayNC(restricted,([x,y,z])=>{if(z>=base.top+.001)return;const radius=restricted.p.diameter/2;assert.ok(x>=radius-.001&&x<=40-radius+.001&&y>=radius-.001&&y<=32-radius+.001,'full cutter must remain inside selected outer bounds');assert.ok(Math.hypot(Math.max(15-x,0,x-25),Math.max(11-y,0,y-21))>=radius-.001,'the unselected hole must stay protected even though its STL floor has the same height');});
// The exact wall moves 0.1 mm for each 1 mm rise, below the 0.25 mm
// discovery grid. Equal raster masks must not erase these real fine passes.
const slopeModel=steepWall(),slope=generate(slopeModel,{...base,meshMode:'adaptive',meshTolerance:.03}),slopeGrid=heightGrid(slopeModel,slope.adaptive3d.resolution),slopeStock=createStock(slope,{quality:'finish'});let previousMask=null,subcellFinePasses=0,subcellFineRemoval=0;
for(const level of slope.adaptive3d.levels){const mask=slopeGrid.cells.map(value=>+(value+slope.p.allowance+.002<=level.z+1e-8)),same=previousMask&&mask.every((value,i)=>value===previousMask[i]);previousMask=mask;const before=slopeStock.removed;
 for(let index=level.pathStart;index<level.pathEnd;index++){const row=slope.paths[index].map(point=>fromWork(toWork(point,slope.origin).map(v=>+v.toFixed(3)),slope.origin));for(let i=1;i<row.length;i++)removeSweep(slopeStock,row[i-1],row[i],slope.p);}
 if(level.kind==='fine'&&same){assert.ok(level.pathCount>0,'fine pass must follow an exact wall shift even when coarse masks match');assert.ok(slopeStock.removed-before>.1,'sub-cell fine pass must remove actual remaining stock');subcellFinePasses++;subcellFineRemoval+=slopeStock.removed-before;}
}
assert.ok(subcellFinePasses>=2);assertScheduledGeometry(slope);
replayNC(slope,([x,y,z])=>{if(z>=slope.p.allowance||x<0||x>40||y<0||y>30)return;const left=x-slope.p.diameter/2,surface=left<=10?0:left<10.6?-10*(left-10):-6;assert.ok(z>=surface+slope.p.allowance-.003,'rounded full cutter must preserve the exact steep wall');});
for(const invalid of [{meshMode:'other'},{meshMode:'adaptive',meshTolerance:0},{meshMode:'adaptive',meshTolerance:NaN}])assert.throws(()=>generate(fixture.model,{...base,...invalid}));
console.log('PASS: genuine local contour detail and variable chord spacing, fixed legacy equivalence, rounded cutter/model/selection protection, sub-cell upward fine removal, Z/helix order, and rapid material replay. '+JSON.stringify({coarseDetail,fineDetail,mesh,removedMm3:rounded.stock.removed,subcellFinePasses,subcellFineRemoval}));

// Optional user STL: every stock sample is checked independently against the
// original triangles after replaying all rounded motions, including G0.
if(process.argv[2]){
 const bytes=fs.readFileSync(process.argv[2]),model=parseSTL(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength));
 const requested={...base,flute:60,resolution:.5,depth:10,marginX:3,marginY:3,top:1,meshMode:'adaptive',meshTolerance:.1,originRef:'model',originPoint:0,originZ:'model-top',originAxis:'x+'};
 const report=process.argv[3]?JSON.parse(fs.readFileSync(process.argv[3],'utf8')):null,result=report?report.result:generate(model,requested),p=result.p;meshContract(result);assert.deepEqual(result.modelSize,model.size);assert.equal(p.diameter,4);assert.equal(p.adaptiveLoad,1.6);assert.equal(p.depth,10);assert.equal(p.adaptiveFineStep,1);assert.equal(result.adaptive3d.levels.length,46);assert.equal(result.adaptive3d.mainLayers,5);assertScheduledGeometry(result);
 const replay=replayNC(result),stock=replay.stock,protectedHeight=new Float64Array(stock.heights.length).fill(-model.size[2]);
 for(const t of model.triangles){const [ax,ay,az,bx,by,bz,cx,cy,cz]=t,den=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy);if(Math.abs(den)<1e-14)continue;const i0=Math.max(0,Math.ceil((Math.min(ax,bx,cx)-stock.x0)/stock.dx-.5)),i1=Math.min(stock.nx-1,Math.floor((Math.max(ax,bx,cx)-stock.x0)/stock.dx-.5)),j0=Math.max(0,Math.ceil((Math.min(ay,by,cy)-stock.y0)/stock.dy-.5)),j1=Math.min(stock.ny-1,Math.floor((Math.max(ay,by,cy)-stock.y0)/stock.dy-.5));
  for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const x=stock.x0+(i+.5)*stock.dx,y=stock.y0+(j+.5)*stock.dy,u=((by-cy)*(x-cx)+(cx-bx)*(y-cy))/den,v=((cy-ay)*(x-cx)+(ax-cx)*(y-cy))/den,w=1-u-v;if(u>=-1e-10&&v>=-1e-10&&w>=-1e-10)protectedHeight[j*stock.nx+i]=Math.max(protectedHeight[j*stock.nx+i],u*az+v*bz+w*cz);}
 }
 for(let i=0;i<stock.heights.length;i++)assert.ok(stock.heights[i]>=Math.min(p.top,protectedHeight[i]+p.allowance)-.003,'actual replay must preserve every sampled original STL wall/floor');
 assert.ok(stock.removed>=389699.94381286745*.97,'adaptive geometry must preserve the existing collector removal volume');
 assert.ok(replay.deepDescents>0);console.log('PASS: adaptive user STL, all46heights, original-triangle stock protection, bulk coverage and rapid clearing. '+JSON.stringify({sampledSTLPoints:stock.heights.length,removedMm3:stock.removed,rapids:replay.rapids,deepDescents:replay.deepDescents,mesh:result.adaptive3d.mesh}));
}
