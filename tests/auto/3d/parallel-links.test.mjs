import assert from 'node:assert/strict';
import {generate,gcodeLines,resolveOrigin,pathDirectLink,toWork,fromWork} from '../../../src/cam/engine.js';
import {applyLocalLinks} from '../../../src/cam/local-links.js';
import {motionPlan} from '../../../src/simulation/simulation.js';
import {createProgram,programGcodeLines,snapshotOperationResult} from '../../../src/postprocessors/program.js';
import {toolpathDisplay} from '../../../src/ui/path-display.js';
import {ncMotionRecords,ncDuration} from '../../helpers/nc-test-parser.mjs';

const model={size:[30,12,5],triangles:[[0,0,-5,30,0,-5,30,12,-5],[0,0,-5,30,12,-5,0,12,-5]]};
const base={operation:'parallel',tool:'ball',diameter:4,flute:20,reach:40,taperAngle:4.18,step:.5,resolution:.5,feed:1800,plunge:300,rpm:15000,safe:8,depth:2,allowance:0,marginX:0,marginY:0,top:0,direction:'x',areaMode:'stock',meshMode:'adaptive',meshTolerance:.02,originRef:'custom',originX:.1234,originY:-.2345,originZ:'custom',originZValue:.4567,originAxis:'x+'};
const verticalDistance=plan=>plan.segments.reduce((n,s)=>n+(s.kind==='cut'?0:Math.abs(s.b[2]-s.a[2])),0);
function linkGroups(plan){const groups=new Map();for(const segment of plan.segments)if(segment.link){const key=(segment.operationIndex??0)+':'+segment.pathIndex;if(!groups.has(key))groups.set(key,[]);groups.get(key).push(segment);}return [...groups.values()];}
function parity(result){
 const raw=[...gcodeLines(result)],records=ncMotionRecords(raw),plan=motionPlan(result);
 assert.equal(records.moves.length,plan.segments.length,'independently expanded NC arcs match the simulation intervals');
 for(let i=0;i<records.moves.length;i++){assert.ok(Math.hypot(...toWork(plan.segments[i].b,result.origin).map((v,k)=>v-records.moves[i][k+1]))<1e-8);assert.equal(records.moves[i][4],plan.segments[i].feed);assert.equal(records.moves[i][0]==='G0',plan.segments[i].kind==='rapid');}
 assert.ok(Math.abs(ncDuration(raw,toWork(plan.start,result.origin))-plan.duration)<1e-8);
 for(const segment of plan.segments.filter(s=>s.link)){
  assert.equal(segment.kind,'cut');assert.equal(segment.feed,result.p.feed);
  // Independent flat-plane contact: no part of any supported cutter may be
  // below its tip, and the tip remains above the source plane plus allowance.
  assert.ok(Math.min(segment.a[2],segment.b[2])>=-5+result.p.allowance-1e-8);
 }
 return plan;
}
const metrics=[];
for(const direction of ['x','y'])for(const originAxis of ['x+','y-'])for(const tool of ['flat','ball','tapered-ball']){
 const result=generate(model,{...base,direction,originAxis,tool,diameter:tool==='tapered-ball'?1:4});
 assert.equal(result.links.directLinks,result.paths.length-1,'every adjacent row on the flat fixture can cross-feed without a lift');
 assert.equal(result.pathDirectLinks[0],null,'first approach remains at safe Z');
 const plan=parity(result),oldPlan=motionPlan({...result,pathDirectLinks:undefined});
 assert.equal(linkGroups(plan).length,result.paths.length-1,'one connection per adjacent row, possibly containing several curved intervals');
 assert.ok(plan.segments.some(s=>s.smoothLoop&&s.arc),'flat fixture exercises circular turn playback');
 assert.equal(plan.segments.filter(s=>s.kind==='plunge').length,1,'one initial plunge instead of one per row');
 assert.ok(verticalDistance(plan)<verticalDistance(oldPlan));assert.ok(plan.duration<oldPlan.duration);
 assert.ok(Math.abs(plan.segments.at(-1).b[2]-(Number((base.safe-result.origin.position[2]).toFixed(3))+result.origin.position[2]))<1e-8);
 const display=toolpathDisplay(result,100000),visibleTurn=plan.segments.find(s=>s.link&&s.smoothLoop);assert.ok(display.segments.some(s=>s.kind==='cut'&&Math.hypot(...s.a.map((v,k)=>v-visibleTurn.a[k]))<1e-8&&Math.hypot(...s.b.map((v,k)=>v-visibleTurn.b[k]))<1e-8),'display preserves the actual curved-link intervals');
 const snapshot=snapshotOperationResult(result);assert.deepEqual(snapshot.pathDirectLinks,result.pathDirectLinks);assert.notEqual(snapshot.pathDirectLinks,result.pathDirectLinks);assert.deepEqual(snapshot.pathSmoothLinks,result.pathSmoothLinks);assert.notEqual(snapshot.pathSmoothLinks,result.pathSmoothLinks);
 if(tool==='ball'&&direction==='x'&&originAxis==='x+')metrics.push({rows:result.paths.length,links:result.links.directLinks,plungesBefore:oldPlan.segments.filter(s=>s.kind==='plunge').length,plungesAfter:plan.segments.filter(s=>s.kind==='plunge').length,verticalBefore:verticalDistance(oldPlan),verticalAfter:verticalDistance(plan),secondsBefore:oldPlan.duration,secondsAfter:plan.duration});
}

// A tilted surface needs a short XYZ cross-feed, not a vertical reposition at
// either end. Independently maximize this plane minus a spherical profile:
// contact height = .1*y - 5 + r*(sqrt(1+.1²)-1).
const slope=.1,r=base.diameter/2,tilted={...model,triangles:[[0,0,-5,30,0,-5,30,12,-3.8],[0,0,-5,30,12,-3.8,0,12,-3.8]]},tiltedResult=generate(tilted,base),tiltedPlan=parity(tiltedResult);
assert.ok(tiltedResult.links.directLinks>=tiltedResult.paths.length-2,'interior rows connect; a clipped contact at the final edge may require retraction');
for(const group of linkGroups(tiltedPlan)){
 assert.ok(Math.abs(group.at(-1).b[2]-group[0].a[2])>.01,'the complete connection follows the tilted surface');
 for(const s of group)for(const point of [s.a,s.b])assert.ok(point[2]>=slope*point[1]-5+r*(Math.sqrt(1+slope*slope)-1)-1e-8);
}

function synthetic(paths,changes={},area=null,geometry=model){const p={...base,originX:0,originY:0,originZValue:0,...changes},result={paths:structuredClone(paths),p,modelSize:geometry.size,origin:resolveOrigin(geometry.size,p),limits:{enabled:false,stockTop:0,top:0,bottom:-5},area};applyLocalLinks(geometry,result);return result;}
const pair=[[[2,4,-3],[8,4,-3]],[[8,4.5,-3],[2,4.5,-3]]];
assert.equal(synthetic(pair).links.directLinks,1);
// A narrow raised ridge intersects the middle of the proposed cross-feed even
// though both ends themselves can be clear with this small cutter. No point-
// sampling approximation or lower machining band may hide the obstacle.
const ridge={...model,triangles:model.triangles.concat([[7.9,4.24,0,8.1,4.24,0,8.1,4.26,0],[7.9,4.24,0,8.1,4.26,0,7.9,4.26,0]])};
const blocked=synthetic(pair,{tool:'ball',diameter:.1},null,ridge);assert.equal(blocked.links.directLinks,0);assert.ok(blocked.pathRetractHeights[1]>=.5);
// A real XY gap between selected strips forbids a connecting cut even when
// the underlying STL is low enough. Both path endpoints are selected.
const h=.1,nx=300,ny=120,mask=new Uint8Array(nx*ny).fill(1);for(let y=42;y<=42;y++)for(let x=0;x<nx;x++)mask[y*nx+x]=0;
const gap=synthetic(pair,{}, {h,nx,ny,mask,mode:'faces'});assert.equal(gap.links.directLinks,0);
assert.equal(synthetic([pair[0],[[8,5,-3],[2,5,-3]]]).links.directLinks,0,'a skipped row requires a retract');
assert.equal(synthetic([pair[0],[[9.1,4.5,-3],[2,4.5,-3]]]).links.directLinks,0,'a diagonal longer than two stepovers requires a retract');
const diagonalPair=[pair[0],[[8.6,4.5,-3],[2,4.5,-3]]];
assert.equal(synthetic(diagonalPair).links.directLinks,1,'an adjacent diagonal inside two stepovers can connect');
const diagonalRidge={...model,triangles:model.triangles.concat([[8.28,4.24,0,8.32,4.24,0,8.32,4.26,0],[8.28,4.24,0,8.32,4.26,0,8.28,4.26,0]])};
assert.equal(synthetic(diagonalPair,{tool:'ball',diameter:.1},null,diagonalRidge).links.directLinks,0,'a tiny obstacle between clear diagonal endpoints forbids the shortcut');
assert.equal(synthetic([pair[0],[[8.1,4,-3],[12,4,-3]]]).links.directLinks,0,'separate fragments on the same row are not joined');
const limited=synthetic(pair);limited.limits={enabled:true,stockTop:0,top:-4,bottom:-5};assert.equal(pathDirectLink(limited,1),false,'modified Z band invalidates the link');
const stale=synthetic(pair);stale.paths[1][0][0]+=.01;assert.equal(pathDirectLink(stale,1),false,'altered endpoint invalidates the certificate');
const invalid=synthetic(pair);invalid.pathDirectLinks[1].from=[NaN,4,-3];assert.equal(pathDirectLink(invalid,1),false,'invalid metadata falls back to safe approach');

// Clipping a tilted plane at the lower Z limit creates a diagonal XY boundary.
// Its adjacent row ends shift .6 mm along X for each .5 mm in Y. These links
// exceed one stepover in XY but stay inside the new two-step limit. Independent
// spherical contact against the plane verifies the complete straight segment:
// the clearance is affine along it, so its minimum occurs at an endpoint.
const clippedModel={size:[20,10,8],triangles:[[0,0,-8,20,0,-3,20,10,0],[0,0,-8,20,10,0,0,10,-5]]};
const clipped=generate(clippedModel,{...base,limitTopRef:'model-top',limitTopOffset:0,limitBottomRef:'model-top',limitBottomOffset:-4});
const clippedPlan=motionPlan(clipped),wideLinks=clippedPlan.segments.filter(s=>s.link&&Math.hypot(s.b[0]-s.a[0],s.b[1]-s.a[1])>base.step+.004);
assert.ok(wideLinks.length>=5,'real Z-clipped inclined boundary exercises diagonal connections');
const support=r*(Math.sqrt(1+.25**2+.3**2)-1);
for(const s of wideLinks)for(const point of [s.a,s.b]){
 assert.ok(point[2]>=-4-1e-8&&point[2]<=0+1e-8,'cutting link stays inside the lower/upper Z planes');
 assert.ok(point[2]-(.25*point[0]+.3*point[1]-8+support)>=-1e-8,'diagonal has independent full-sphere clearance');
}
const clippedNc=[...gcodeLines(clipped)];assert.ok(Math.abs(ncDuration(clippedNc,toWork(clippedPlan.start,clipped.origin))-clippedPlan.duration)<1e-8);

// Shared-safe programs keep the first approach and final retract per operation;
// direct links survive metadata snapshots and remain internal to each operation.
const first=generate(model,base),second=generate(model,{...base,safe:12}),program=createProgram([{id:1,name:'Primeira',toolNumber:1,result:first},{id:2,name:'Segunda',toolNumber:1,result:second}]);
const programPlan=motionPlan(program),nc=[...programGcodeLines(program)];
assert.equal(linkGroups(programPlan).length,first.links.directLinks+second.links.directLinks);
assert.ok(Math.abs(ncDuration(nc,toWork(programPlan.start,program.origin))-programPlan.duration)<1e-8);
for(const i of [0,1]){const initial=programPlan.segments.find(s=>s.operationIndex===i);assert.ok(initial.a[2]>11.999,'each operation starts from shared safe Z');}
console.log('PASS: certified adjacent parallel cross-feeds, full-surface obstacle and selection-gap rejection, rounded endpoints, all tools/XY directions/G54, stale-certificate fallback, NC/simulation/display and multi-operation parity. '+JSON.stringify(metrics));
