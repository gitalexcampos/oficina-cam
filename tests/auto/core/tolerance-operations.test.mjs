import {expandModalNC,ncMotionRecords,ncDuration} from '../../helpers/nc-test-parser.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {generate,gcodeLines,gcode,toWork,fromWork,parseSTL} from '../../../src/cam/engine.js';
import {cutterProfile} from '../../../src/tools/cutter.js';
import {demoContours2D} from '../../../src/cam/2d/contours-2d.js';
import {createProgram,programGcodeLines} from '../../../src/postprocessors/program.js';
import {Simulation,createStock,removeSweep,motionPlan} from '../../../src/simulation/simulation.js';
import {createSurfaceOracle} from '../../../src/cam/3d/surface-resolution.js';

const base={operation:'parallel',tool:'flat',diameter:2,flute:20,step:1.4,resolution:1,feed:900,plunge:180,rpm:12000,safe:10,depth:2,allowance:.1,marginX:0,marginY:0,top:1,direction:'x',areaMode:'stock',originRef:'custom',originX:.1234,originY:-.4321,originZ:'custom',originZValue:.3456,originAxis:'y+'};
const adaptive={meshMode:'adaptive',meshTolerance:.08};
const round=(point,result)=>fromWork(toWork(point,result.origin).map(v=>+v.toFixed(3)),result.origin);
const count=result=>result.paths.reduce((n,row)=>n+row.length,0);
function profileModel(xs,zs,width=20){
 const triangles=[];for(let i=1;i<xs.length;i++){const a=[xs[i-1],0,zs[i-1]],b=[xs[i],0,zs[i]],c=[xs[i],width,zs[i]],d=[xs[i-1],width,zs[i-1]];triangles.push([...a,...b,...c],[...a,...c,...d]);}
 return {size:[xs.at(-1),width,8],triangles,xs,zs};
}
const plane=profileModel([0,32],[-8,0]),spike=profileModel([0,9.31,9.47,9.63,32],[-8,-8,-1,-8,-8]),verticalWall=profileModel([0,9.47,9.47,9.47,32],[-8,-8,-1,-8,-8]);
const curveX=[0,8,...Array.from({length:47},(_,i)=>8+(i+1)/48*16),24,32],curveZ=curveX.map(x=>x<=8||x>=24?-8:-8+6*Math.sin(Math.PI*(x-8)/16)**2),curve=profileModel(curveX,curveZ);

// Exact one-dimensional contact against every linear source-facet section.
// The cutter profile is convex, so each affine-minus-profile section is
// concave. Endpoints plus bounded ternary maximization are independent of
// the planner's triangle/BVH/continuous-certification implementation.
function sectionHeight(model,p,x){
 const profile=cutterProfile(p),radius=profile.radius;let best=-model.size[2];
 for(let i=1;i<model.xs.length;i++){
  let lo=Math.max(model.xs[i-1],x-radius),hi=Math.min(model.xs[i],x+radius);if(lo>hi)continue;
  if(model.xs[i]===model.xs[i-1]){best=Math.max(best,Math.max(model.zs[i-1],model.zs[i])-profile.offset(Math.min(radius,Math.abs(model.xs[i]-x))));continue;}
  const slope=(model.zs[i]-model.zs[i-1])/(model.xs[i]-model.xs[i-1]),at=q=>model.zs[i-1]+slope*(q-model.xs[i-1])-profile.offset(Math.min(radius,Math.abs(q-x)));
  best=Math.max(best,at(lo),at(hi));
  for(let k=0;k<60;k++){const a=(2*lo+hi)/3,b=(lo+2*hi)/3;if(at(a)<at(b))lo=a;else hi=b;}
  best=Math.max(best,at((lo+hi)/2));
 }
 return best+p.allowance;
}
function assertProfileProtection(result,model){
 const radius=cutterProfile(result.p).radius;let checked=0,maxGap=0;
 for(const row of result.paths)for(let i=1;i<row.length;i++){
  const a=round(row[i-1],result),b=round(row[i],result),length=Math.hypot(...b.map((v,k)=>v-a[k])),parts=Math.max(1,Math.ceil(length/.3));
  for(let n=0;n<=parts;n++){
   const t=n/parts,x=a[0]+(b[0]-a[0])*t,y=a[1]+(b[1]-a[1])*t,z=a[2]+(b[2]-a[2])*t;
   if(y<radius||y>model.size[1]-radius||x<radius||x>model.size[0]-radius)continue;
   const protectedZ=sectionHeight(model,result.p,x);assert.ok(z>=protectedZ-.0001,`rounded ${result.p.tool}/${result.p.operation} cutter invaded source section by ${protectedZ-z} at ${x},${y},${z}`);checked++;maxGap=Math.max(maxGap,z-protectedZ);
  }
 }
 assert.ok(checked>10);return {checked,maxGap};
}
function lengths(result){let min=Infinity,max=0;for(const row of result.paths)for(let i=1;i<row.length;i++){const d=Math.hypot(...row[i].map((v,k)=>v-row[i-1][k]));if(d>1e-7){min=Math.min(min,d);max=Math.max(max,d);}}return {min,max};}
function meshContract(result){assert.equal(result.mesh?.mode,'adaptive');assert.equal(result.mesh.tolerance,result.p.meshTolerance??.1);assert.ok(result.paths.length&&count(result)>1);assert.ok(result.paths.every(row=>row.length>1&&row.every(point=>point.every(Number.isFinite))));}
function checkNCAndSimulation(result){
 const sim=new Simulation(result),commands=[...gcodeLines(result)];assert.equal(commands.filter(line=>line==='M30').length,1);assert.ok(!commands.some(line=>/NaN|Infinity/.test(line)));
 const decoded=ncMotionRecords(commands),plan=motionPlan(result),stock=createStock(result,{quality:'finish'}),safeWork=+(result.p.safe-result.origin.position[2]).toFixed(3);
 assert.equal(decoded.start[2],safeWork,'first approach retains setup clearance');assert.equal(decoded.moves.at(-1)[3],safeWork,'final retract retains setup clearance');
 assert.ok(Math.abs(ncDuration(commands)-plan.duration)<1e-7,'actual circular/linear NC duration matches simulation');assert.equal(decoded.moves.length,plan.segments.length);
 let previous=fromWork(decoded.start,result.origin);
 for(let i=0;i<decoded.moves.length;i++){
  const [mode,x,y,z,feed]=decoded.moves[i],point=fromWork([x,y,z],result.origin),segment=plan.segments[i],before=stock.removed;
  assert.equal(mode,segment.kind==='rapid'?'G0':'G1');assert.equal(feed,segment.feed);assert.ok(point.every((v,k)=>Math.abs(v-segment.b[k])<1e-8),'independent NC interpolation matches the simulated cutter');
  removeSweep(stock,previous,point,result.p);
  if(mode==='G0'){assert.ok(stock.removed-before<1e-7,'exported rapid removes no remaining material');if(Math.hypot(point[0]-previous[0],point[1]-previous[1])>1e-9)assert.ok(Math.abs(point[2]-previous[2])<1e-9&&point[2]<=result.p.safe+.0011,'XY rapid is horizontal within setup clearance');}
  previous=point;
 }
 while(!sim.advance(sim.plan.duration,200000,Infinity)){}if(result.p.operation==='face')assert.ok(Math.abs(sim.stock.removed)<1e-8,'top-only facing must preserve the modeled stock');else assert.ok(sim.stock.removed>0);return sim;
}
function flatSelectedFrame(){
 const triangles=[],rect=(x0,y0,x1,y1)=>triangles.push([x0,y0,0,x1,y0,0,x1,y1,0],[x0,y0,0,x1,y1,0,x0,y1,0]);
 rect(0,0,32,5);rect(0,15,32,20);rect(0,5,8,15);rect(24,5,32,15);rect(8,5,24,15);
 return {size:[32,20,8],triangles};
}
const frame=flatSelectedFrame(),faceP={...base,operation:'face',faceZ:-base.top,faceExtension:2,facePattern:'zigzag',allowance:0},contourP={...base,operation:'contours2d',areaMode:'silhouette',contourPasses:2,contourHeight:'surface',allowance:0};
const legacyFixtures=[['parallel',plane,base],['rough',plane,{...base,operation:'rough'}],['face',frame,faceP],['contours2d',demoContours2D(),contourP]];
const legacyHashes={};
for(const [name,model,p] of legacyFixtures){
 const r=generate(model,p),fixed=generate(model,{...p,meshMode:'fixed'}),tightTurns=generate(model,{...p,meshMode:'fixed',meshTolerance:.00001});
 assert.deepEqual(fixed.paths,r.paths,'explicit fixed mode must retain legacy points');assert.equal(gcode(fixed),gcode(r),'explicit fixed mode with the same settings retains legacy NC byte for byte');
 // Fixed raster spacing is still independent of tolerance. Optional smooth
 // turns now use it to bound arc fitting and may retain more G1 vertices;
 // requiring byte identity would prohibit that intentional refinement.
 assert.deepEqual(tightTurns.paths,r.paths,'turn tolerance cannot change fixed-mode cutting passes');
 if(name==='parallel'){
  checkNCAndSimulation(tightTurns);
  const actualCuts=motionPlan(tightTurns).segments.filter(segment=>segment.kind!=='rapid').map(segment=>[segment.a,segment.b]);
  assertProfileProtection({...tightTurns,paths:actualCuts},model);
 }
 legacyHashes[name]=createHash('sha256').update(JSON.stringify(ncMotionRecords(gcodeLines(r)))).digest('hex');
}
if(process.argv.includes('--baseline'))console.log(JSON.stringify(legacyHashes));
else{
 // Old whole-NC hashes also froze rapid heights, contour seams and redundant
 // collinear vertices. Those are deliberately optimized now. Keep the physical
 // contracts with independent NC replay, coverage and analytic fixture geometry.
 for(const [name,model,p] of legacyFixtures){
  const result=generate(model,p);checkNCAndSimulation(result);
  if(name==='parallel'||name==='rough'){
   const alongX=(p.direction==='x')!==['y+','y-'].includes(result.origin.axisX),axis=alongX?0:1,cross=1-axis,lanes=Math.ceil(model.size[cross]/p.step)+1,levels=name==='rough'?Math.ceil((p.top+model.size[2])/p.depth):1;
   assert.equal(result.paths.length,lanes*levels,'every requested fixed-mode lane/layer remains present');
   for(let layer=0;layer<levels;layer++)for(let lane=0;lane<lanes;lane++){
    const row=result.paths[layer*lanes+lane];assert.ok(Math.abs(row[0][axis]-row.at(-1)[axis])>=model.size[axis]-.001,'each lane still covers its complete span');
    assert.ok(row.every(point=>Math.abs(point[cross]-model.size[cross]*lane/(lanes-1))<.001),'lane spacing/order is preserved');
   }
   assertProfileProtection(result,model);
  }else if(name==='face')assert.ok(result.paths.every(row=>row.every(point=>point[2]>=p.top&&point[2]<=p.top+.0011)),'face remains at nominal stock top');
  else{
   assert.equal(result.contours.automaticPasses,true);assert.ok(result.contours.passes>=p.contourPasses);assert.equal(result.contours.coverage.remainingCells,0,'automatic offsets and residual strokes cover every checked cell');
   const nc=ncMotionRecords(gcodeLines(result));let previous=fromWork(nc.start,result.origin);
   for(const [mode,x,y,z] of nc.moves){const next=fromWork([x,y,z],result.origin);if(mode==='G1'&&Math.hypot(next[0]-previous[0],next[1]-previous[1])>1e-9)for(const t of [0,.5,1])for(let n=0;n<32;n++){
    const xx=previous[0]+(next[0]-previous[0])*t+p.diameter/2*Math.cos(n*Math.PI/16)-32,yy=previous[1]+(next[1]-previous[1])*t+p.diameter/2*Math.sin(n*Math.PI/16)-24;
    assert.ok((xx/32)**2+(yy/24)**2<=1+1e-6,'actual NC cutter remains within outer ellipse');assert.ok((xx/14)**2+(yy/10)**2>=1-1e-6,'actual NC cutter preserves the central hole');
   }previous=next;}
  }
 }
 // Squared-distance cancellation on a long stroke must not turn exact cutter
 // tangency into "outside the footprint" and miss an entire vertical wall.
 for(const x of [62.9974,102.91740000000001,172.77740000000003,182.75740000000002,222.67740000000003])for(const swap of [false,true]){
  const point=swap?[1,x]:[x,1],model={size:[2000,2000,8],triangles:[[...point,0,...point,-2,...point,-5]]},oracle=createSurfaceOracle(model,{tool:'flat',diameter:2,flute:10,allowance:0}),end=swap?[0,2000,-5]:[2000,0,-5];
  assert.ok(oracle.violation([0,0,-5],end)>=5.0039,'continuous sweep must retain exact tangency at large model coordinates');
 }
 for(const [,model,p] of legacyFixtures){assert.throws(()=>generate(model,{...p,meshMode:'invalid'}),/resolu|Modo/i);assert.throws(()=>generate(model,{...p,meshMode:'adaptive',meshTolerance:0}),/Tolerância/i);}
 // A small ridge with cutter-tangent rows at both outside edges must keep
 // long certified spans instead of subdividing the whole edge to 1 micron.
 // Check the actual rounded sweep too, including those outside tangent rows.
 const ridgeX=Array.from({length:13},(_,x)=>x),simpleRidge=profileModel(ridgeX,ridgeX.map(x=>-4+4*Math.max(0,1-Math.abs(x-6)/4)),8);simpleRidge.size[2]=4;
 const ridgeBase={operation:'parallel',tool:'flat',diameter:2,flute:20,taperAngle:5,step:1,resolution:.5,feed:1000,plunge:333,rpm:12000,safe:10,depth:2,allowance:.1,marginX:1,marginY:1,top:1,direction:'x',areaMode:'stock',meshMode:'adaptive',meshTolerance:.1},ridgeCounts={};
 for(const [operation,tool,budget] of [['parallel','flat',2000],['parallel','ball',2000],['rough','flat',5000]]){
  const p={...ridgeBase,operation,tool},result=generate(simpleRidge,p),profile=cutterProfile(p),radius=profile.radius;meshContract(result);ridgeCounts[operation+'/'+tool]=count(result);
  assert.ok(count(result)<budget,`${operation}/${tool}: simple ridge must stay below ${budget} points, got ${count(result)}`);
  for(const row of result.paths)for(let k=1;k<row.length;k++){
   const a=round(row[k-1],result),b=round(row[k],result),parts=Math.max(1,Math.ceil(Math.hypot(...b.map((v,i)=>v-a[i]))/.15));
   for(let n=0;n<=parts;n++){
    const t=n/parts,x=a[0]+(b[0]-a[0])*t,y=a[1]+(b[1]-a[1])*t,z=a[2]+(b[2]-a[2])*t,dy=Math.max(0,-y,y-8);if(dy>radius)continue;
    const reach=Math.sqrt(Math.max(0,radius*radius-dy*dy));let required=-4;
    for(let i=1;i<ridgeX.length;i++){
     let lo=Math.max(ridgeX[i-1],x-reach),hi=Math.min(ridgeX[i],x+reach);if(lo>hi)continue;
     const slope=simpleRidge.zs[i]-simpleRidge.zs[i-1],at=q=>simpleRidge.zs[i-1]+slope*(q-ridgeX[i-1])-profile.offset(Math.min(radius,Math.hypot(q-x,dy)));
     required=Math.max(required,at(lo),at(hi));for(let j=0;j<60;j++){const u=(2*lo+hi)/3,v=(lo+2*hi)/3;if(at(u)<at(v))lo=u;else hi=v;}required=Math.max(required,at((lo+hi)/2));
    }
    assert.ok(z>=required+p.allowance-.0001,`rounded ${operation}/${tool} invaded ridge at ${x},${y} by ${required+p.allowance-z}`);
   }
  }
 }
 console.log('PASS: efficient simple-ridge paths and independently checked tangent-edge cutter protection. '+JSON.stringify(ridgeCounts));
 const summary={};
 for(const tool of ['flat','ball','tapered-ball']){
  const p={...base,...adaptive,tool,...(tool==='tapered-ball'?{diameter:1,taperAngle:20,step:.7}:{}),originAxis:'x+'};
  const before=structuredClone(p),fixed=generate(plane,{...p,meshMode:'fixed'}),result=generate(plane,p);meshContract(result);assert.deepEqual(p,before);assert.deepEqual(result.p,before,'tolerance must not silently change requested step, depth, feeds or resolution');
  const fine=assertProfileProtection(result,plane),coarse=assertProfileProtection(fixed,plane);
  assert.ok(fine.maxGap<coarse.maxGap-.015,'tolerance must improve actual planar height, not only remove points');
  assert.ok(lengths(result).max>3,'a planar region should retain long certified spans');
  summary[tool]={points:count(result),fixedPoints:count(fixed),fineGap:fine.maxGap,coarseGap:coarse.maxGap};
  const ridge=generate(spike,{...p,meshTolerance:.06});meshContract(ridge);assertProfileProtection(ridge,spike);
  const wall=generate(verticalWall,{...p,meshTolerance:.06});meshContract(wall);assertProfileProtection(wall,verticalWall);
 }
 const curved=generate(curve,{...base,...adaptive,tool:'ball',originAxis:'x+'}),spacing=lengths(curved);meshContract(curved);assertProfileProtection(curved,curve);
 assert.ok(spacing.max>3&&spacing.min<1&&spacing.max/spacing.min>4,'curved/detail regions need finer spacing than planar runs');
 const rough=generate(curve,{...base,...adaptive,operation:'rough',tool:'ball',originAxis:'x+'});meshContract(rough);assertProfileProtection(rough,curve);
 assert.ok(rough.paths.length>=curved.paths.length,'requested roughing layers must remain represented');
 const lanes=Math.ceil(curve.size[1]/base.step)+1,levels=Math.ceil((base.top+curve.size[2])/base.depth);assert.equal(rough.paths.length,lanes*levels);
 for(let layer=0;layer<levels;layer++)for(let lane=1;lane<lanes;lane++)assert.ok(rough.paths[layer*lanes+lane][0][1]>rough.paths[layer*lanes+lane-1][0][1],'roughing must finish the current depth across all rows before descending to the next layer');
 for(const row of rough.paths)for(const point of row)assert.ok(point[2]>=-curve.size[2]-.001);
 const limited=generate(plane,{...base,...adaptive,tool:'ball',originAxis:'x+',limitTopRef:'model-top',limitTopOffset:0,limitBottomRef:'model-bottom',limitBottomOffset:4});meshContract(limited);assertProfileProtection(limited,plane);
 for(const row of limited.paths)for(const point of row){const at=round(point,limited);assert.ok(at[2]>=limited.limits.bottom-1e-9&&at[2]<=limited.limits.top+1e-9,'rounded adaptive surface segments must stay inside enabled Z limits');}
 checkNCAndSimulation(curved);checkNCAndSimulation(rough);
 console.log('PASS: source-surface tolerance, planar improvement, flat/ball/taper protection, narrow/vertical walls, variable spacing, rough-layer order and rounded Z limits. '+JSON.stringify({summary,spacing}));

 const oval=demoContours2D(),fixedOval=generate(oval,contourP),adaptiveOval=generate(oval,{...contourP,...adaptive});meshContract(adaptiveOval);
 const extremeX=result=>Math.max(...result.paths.filter((_,i)=>!result.contours.residualPathIndices.includes(i)).flat().map(point=>point[0]));
 assert.ok(extremeX(adaptiveOval)>extremeX(fixedOval)+.2,'adaptive Contornos2D must actually approach the outer wall more closely');
 for(const [index,row] of adaptiveOval.paths.entries()){if(!adaptiveOval.contours.residualPathIndices.includes(index))assert.deepEqual(row[0],row.at(-1));for(let i=1;i<row.length;i++){
  const a=round(row[i-1],adaptiveOval),b=round(row[i],adaptiveOval),parts=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.15));
  for(let k=0;k<=parts;k++){const t=k/parts;for(let n=0;n<32;n++){const x=a[0]+(b[0]-a[0])*t+Math.cos(n*Math.PI/16)-32,y=a[1]+(b[1]-a[1])*t+Math.sin(n*Math.PI/16)-24;assert.ok((x/32)**2+(y/24)**2<=1+1e-6);assert.ok((x/14)**2+(y/10)**2>=1-1e-6);}}
 }}
 const islandModel={size:[32,20,8],triangles:[[0,0,-6,32,0,-6,32,20,-6],[0,0,-6,32,20,-6,0,20,-6],[13,7,0,19,7,0,19,13,0],[13,7,0,19,13,0,13,13,0]]},
 island=generate(islandModel,{...contourP,...adaptive,areaMode:'faces',areaFaces:[0,1],contourPasses:3});meshContract(island);
 for(const row of island.paths)for(let i=1;i<row.length;i++){const a=round(row[i-1],island),b=round(row[i],island),parts=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.1));for(let n=0;n<=parts;n++){const t=n/parts,x=a[0]+(b[0]-a[0])*t,y=a[1]+(b[1]-a[1])*t;assert.ok(Math.hypot(Math.max(13-x,0,x-19),Math.max(7-y,0,y-13))>=.999,'source-model island must stay protected even when the selected floor covers it');}}
 const face=generate(frame,{...faceP,...adaptive});meshContract(face);assert.deepEqual(face.paths,generate(frame,faceP).paths,'unrestricted straight facing is already exact and must not gain decorative subdivision');
 const selected=generate(frame,{...faceP,...adaptive,areaMode:'faces',areaFaces:[0,1,2,3,4,5,6,7]});meshContract(selected);
 for(const row of selected.paths)for(let i=1;i<row.length;i++){const a=round(row[i-1],selected),b=round(row[i],selected),parts=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.1));for(let n=0;n<=parts;n++){const t=n/parts,x=a[0]+(b[0]-a[0])*t,y=a[1]+(b[1]-a[1])*t;assert.ok(x>=.999&&x<=31.001&&y>=.999&&y<=19.001);assert.ok(Math.hypot(Math.max(8-x,0,x-24),Math.max(5-y,0,y-15))>=.999,'selected flat-STL hole must protect whole facing cutter');}}
 checkNCAndSimulation(face);checkNCAndSimulation(selected);checkNCAndSimulation(adaptiveOval);
 const mixed=createProgram([{result:face,toolNumber:1},{result:generate(frame,{...base,...adaptive,tool:'ball'}),toolNumber:2}]),mixedLines=[...programGcodeLines(mixed)];assert.equal(mixedLines.filter(line=>line==='M30').length,1);assert.deepEqual(mixedLines.filter(line=>/^T\d+ M6$/.test(line)),['T2 M6']);const mixedSim=new Simulation(mixed);while(!mixedSim.advance(mixedSim.plan.duration,200000,Infinity)){}assert.ok(mixedSim.stock.removed>0);
 console.log('PASS: all-operation tolerance, genuine surface/contour detail, flat/ball/tapered cutter protection, off-midpoint spikes, variable spacing, fixed-mode coverage and NC replay, selected-hole facing, roughing heights and combined simulation. '+JSON.stringify({summary,spacing,contourPoints:count(adaptiveOval),fixedContourPoints:count(fixedOval)}));

 // Optional personal STL/report audit. Reconstruct material from rounded NC
 // and compute source heights by independent barycentric triangle sampling;
 // neither the adaptive contact oracle nor its certificates are trusted.
 if(process.argv[2]&&!process.argv[2].startsWith('--')){
  assert.ok(process.argv[3],'supply an independently generated source result/report');
  const data=fs.readFileSync(process.argv[2]),model=parseSTL(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength)),saved=JSON.parse(fs.readFileSync(process.argv[3],'utf8')),result=saved.result??saved;
  assert.deepEqual(result.modelSize,model.size);meshContract(result);
  const stock=createStock(result,{quality:'finish'}),sourceHeights=new Float64Array(stock.heights.length).fill(-model.size[2]),work=toWork([result.paths[0][0][0],result.paths[0][0][1],result.p.safe],result.origin).map(v=>+v.toFixed(3));let at=fromWork(work,result.origin),rapids=0,cuts=0,peakRapidRemoval=0;
  for(const line of expandModalNC(gcodeLines(result))){
   if(!/^G[01] /.test(line))continue;const nextWork=work.slice();for(const [,axis,value] of line.matchAll(/\b([XYZ])(-?\d+(?:\.\d+)?)/g))nextWork['XYZ'.indexOf(axis)]=+value;const next=fromWork(nextWork,result.origin),length=Math.hypot(...next.map((v,i)=>v-at[i]));
   if(length>1e-9){const rapid=line.startsWith('G0 '),before=stock.removed;removeSweep(stock,at,next,result.p);if(rapid){rapids++;peakRapidRemoval=Math.max(peakRapidRemoval,stock.removed-before);assert.ok(stock.removed-before<1e-7,'rounded rapid removed material');if(Math.hypot(next[0]-at[0],next[1]-at[1])>1e-9)assert.ok(Math.abs(at[2]-next[2])<.0011&&next[2]<=result.p.safe+.0011,'XY rapid stays horizontal and its independent stock replay above proves clearance');}else cuts++;}
   at=next;work.splice(0,3,...nextWork);
  }
  for(const triangle of model.triangles){const [ax,ay,az,bx,by,bz,cx,cy,cz]=triangle,den=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy);if(Math.abs(den)<1e-14)continue;const i0=Math.max(0,Math.ceil((Math.min(ax,bx,cx)-stock.x0)/stock.dx-.5)),i1=Math.min(stock.nx-1,Math.floor((Math.max(ax,bx,cx)-stock.x0)/stock.dx-.5)),j0=Math.max(0,Math.ceil((Math.min(ay,by,cy)-stock.y0)/stock.dy-.5)),j1=Math.min(stock.ny-1,Math.floor((Math.max(ay,by,cy)-stock.y0)/stock.dy-.5));for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const x=stock.x0+(i+.5)*stock.dx,y=stock.y0+(j+.5)*stock.dy,u=((by-cy)*(x-cx)+(cx-bx)*(y-cy))/den,v=((cy-ay)*(x-cx)+(ax-cx)*(y-cy))/den,w=1-u-v;if(u>=-1e-10&&v>=-1e-10&&w>=-1e-10)sourceHeights[j*stock.nx+i]=Math.max(sourceHeights[j*stock.nx+i],u*az+v*bz+w*cz);}}
  let minimumAllowance=Infinity;for(let i=0;i<stock.heights.length;i++){minimumAllowance=Math.min(minimumAllowance,stock.heights[i]-sourceHeights[i]);assert.ok(stock.heights[i]>=Math.min(stock.initialHeights[i],sourceHeights[i]+result.p.allowance)-.001,'rounded NC removed protected original STL material');}
  const audit={sampledPoints:stock.heights.length,removedMm3:stock.removed,rapids,cuts,peakRapidRemoval,minimumAllowance,points:count(result)};
  console.log('PASS: optional user STL source-triangle/rounded-NC audit. '+JSON.stringify(audit));
 }
}
