import assert from 'node:assert/strict';
import {applyLocalLinks} from '../../../src/cam/local-links.js';
import {createParallelLoop,validatedParallelLoop} from '../../../src/cam/3d/parallel-loops.js';
import {parallelFrame} from '../../../src/cam/3d/parallel-frame.js';
import {cutterProfile} from '../../../src/tools/cutter.js';
import {mach3ArcSamples} from '../../../src/cam/arc-motion.js';
import {resolveOrigin} from '../../../src/cam/engine.js';

const model={size:[20,12,20],triangles:[[0,0,-20,20,0,-20,20,12,-20],[0,0,-20,20,12,-20,0,12,-20]]};
const base={operation:'parallel',tool:'ball',diameter:.1,flute:20,reach:40,taperAngle:4.18,step:.5,resolution:.1,feed:1800,plunge:300,rpm:18000,safe:8,depth:2,allowance:0,marginX:0,marginY:0,top:0,direction:'x',parallelAngle:0,areaMode:'stock',meshMode:'adaptive',meshTolerance:.02,originRef:'custom',originX:0,originY:0,originZ:'custom',originZValue:0,originAxis:'x+'};
const pair=[[[2,4,-3],[8,4,-3]],[[8,4.5,-3],[2,4.5,-3]]];
function synthetic(paths=pair,changes={},geometry=model,area=null){const p={...base,...changes},result={p,paths:structuredClone(paths),origin:resolveOrigin(geometry.size,p),modelSize:geometry.size,limits:{enabled:false,stockTop:0,top:0,bottom:-20},area};applyLocalLinks(geometry,result);return result;}
function samples(loop,origin){const output=[],arcs=new Map(loop.arcs.map(arc=>[arc.start,arc]));for(let i=1;i<loop.points.length;i++){const arc=arcs.get(i-1);if(arc){output.push(...mach3ArcSamples(arc,origin,.0001));i=arc.end;}else for(let k=0;k<=10;k++)output.push(loop.points[i-1].map((v,j)=>v+(loop.points[i][j]-v)*k/10));}return output;}

const nominal=synthetic(),loop=validatedParallelLoop(nominal,1);
assert.ok(loop?.arcs.length,'flat XY turn produces actual G17 arcs');
assert.equal(nominal.links.smoothLoops,1);assert.equal(nominal.links.loopArcs,loop.arcs.length);
assert.deepEqual(nominal.paths,pair,'finishing passes and their endpoints stay unchanged');
assert.deepEqual(loop.points[0],pair[0].at(-1));assert.deepEqual(loop.points.at(-1),pair[1][0]);
assert.ok(Math.max(...samples(loop,nominal.origin).map(p=>p[0]))>8.24,'turn extends tangentially beyond the pass endpoint');
assert.ok(samples(loop,nominal.origin).every(p=>p[2]===-3),'constant-height link does not introduce a lift');
const entry=loop.points[1].map((v,k)=>v-loop.points[0][k]),exit=loop.points.at(-1).map((v,k)=>v-loop.points.at(-2)[k]);
assert.ok(entry[0]>0&&Math.abs(entry[1]/entry[0])<.15);assert.ok(exit[0]<0&&Math.abs(exit[1]/exit[0])<.15);

// Rounded G54 origins and all four cardinal orientations must retain the same
// physical tangent turn, independently of the raster's angle in work space.
let rotated=0;
for(const originAxis of ['x+','y+','x-','y-'])for(const angle of [0,30,45,90,-37]){
 const p={...base,parallelAngle:angle,originAxis,originX:.1234,originY:-.2345,originZValue:.4567},origin=resolveOrigin(model.size,p),frame=parallelFrame(p,origin),center=[10,6,-3];
 const point=(u,v)=>[center[0]+u*frame.along[0]+v*frame.cross[0],center[1]+u*frame.along[1]+v*frame.cross[1],center[2]];
 const rows=[[point(-2,0),point(2,0)],[point(2,.5),point(-2,.5)]],result=synthetic(rows,p),turn=validatedParallelLoop(result,1);
 assert.ok(turn,`${originAxis} / ${angle}° has a certified turn`);
 for(const q of samples(turn,origin)){const relative=[q[0]-center[0],q[1]-center[1]],u=relative[0]*frame.along[0]+relative[1]*frame.along[1],v=relative[0]*frame.cross[0]+relative[1]*frame.cross[1];assert.ok(u>=1.997&&u<=2.253);assert.ok(v>=-.003&&v<=.503);}
 rotated++;
}

// Unequal row ends extend outward to a common tangent. Neither existing line
// gets shortened, which would leave an unmachined strip at the boundary.
const staggered=synthetic([pair[0],[[8.3,4.5,-3],[2,4.5,-3]]]),staggeredLoop=validatedParallelLoop(staggered,1);
assert.ok(staggeredLoop);assert.ok(staggeredLoop.points.some(q=>q[0]>8.54));assert.deepEqual(staggered.paths[0],pair[0]);
const sameDirection=synthetic([pair[0],[[2,4.5,-3],[8,4.5,-3]]]);assert.equal(sameDirection.links.smoothLoops,0);
assert.equal(synthetic([pair[0],[[8,5.1,-3],[2,5.1,-3]]]).links.smoothLoops,0,'no skipping a row');

const varying=synthetic([pair[0],[[8,4.5,-2.8],[2,4.5,-2.8]]]),varyingLoop=validatedParallelLoop(varying,1);
assert.ok(varyingLoop);assert.equal(varyingLoop.arcs.length,0,'varying Z uses certified XYZ lines, not a planar arc');
assert.ok(varyingLoop.points.every((q,i,arr)=>q[2]>=-3&&q[2]<=-2.8&&(!i||q[2]>=arr[i-1][2])));
assert.equal(new Set(varyingLoop.points.map(q=>q.slice(0,2).join(','))).size,varyingLoop.points.length,'no vertical-only reversal lift');

// A ridge only in the semicircle's bulge leaves the straight crossfeed clear.
// The curve must fail while preserving that existing certified fallback.
const rectangle=(x0,y0,x1,y1,z)=>[[x0,y0,z,x1,y0,z,x1,y1,z],[x0,y0,z,x1,y1,z,x0,y1,z]],obstacle={...model,triangles:model.triangles.concat(rectangle(8.22,4.22,8.28,4.28,0))};
const blocked=synthetic(pair,{},obstacle);assert.equal(blocked.links.directLinks,1);assert.equal(blocked.links.smoothLoops,0);assert.equal(validatedParallelLoop(blocked,1),null);
const coneRows=pair.map(row=>row.map(q=>[q[0],q[1],-10])),sidewall={...model,triangles:model.triangles.concat(rectangle(9.35,4.2,9.5,4.3,0))};
assert.equal(synthetic(coneRows,{tool:'ball',diameter:1},sidewall).links.smoothLoops,1);
const cone=synthetic(coneRows,{tool:'tapered-ball',diameter:1},sidewall);assert.equal(cone.links.directLinks,1);assert.equal(cone.links.smoothLoops,0,'complete conical sidewall blocks the curve even where its tip clears');

// Selection cells are already eroded for the whole cutter. A forbidden cell
// in the turn (but not in the direct chord) still rejects this optional loop.
const h=.1,nx=200,ny=120,mask=new Uint8Array(nx*ny).fill(1);mask[42*nx+82]=0;
const selected=synthetic(pair,{areaMode:'faces'},model,{mode:'faces',h,nx,ny,mask});assert.equal(selected.links.directLinks,1);assert.equal(selected.links.smoothLoops,0);
const mask2=new Uint8Array(nx*ny).fill(1),clearSelected=synthetic(pair,{areaMode:'cavity'},model,{mode:'cavity',h,nx,ny,mask:mask2});assert.ok(validatedParallelLoop(clearSelected,1));
mask2[42*nx+82]=0;assert.equal(validatedParallelLoop(clearSelected,1),null,'an edited selection invalidates the entire certificate');
const stockRows=[[[18,4,-3],[20,4,-3]],[[20,4.5,-3],[18,4.5,-3]]],stock=synthetic(stockRows);assert.ok(validatedParallelLoop(stock,1));
assert.ok(samples(validatedParallelLoop(stock,1),stock.origin).some(q=>q[0]>20),'a short turn in air outside stock is permitted');

// Numerically audit the analytic dilated profile over the entire cutting
// section, including the spherical/conical join and maximum flute radius.
const delta=.00102;
let envelopeChecks=0;
for(const tool of ['flat','ball','tapered-ball'])for(const taperAngle of [1,4.18,45]){
 const p={...base,tool,diameter:1,taperAngle},profile=cutterProfile(p),inflated=cutterProfile({...p,diameter:p.diameter+2*delta,flute:p.flute+delta}),lower=tool==='flat'?0:delta;
 assert.ok(inflated.radius>=profile.radius+delta-1e-10);
 for(let i=0;i<=10000;i++){const d=(profile.radius+delta)*i/10000;assert.ok(inflated.offset(d)-lower<=profile.offset(Math.max(0,d-delta))+1e-9,`${tool}: expanded profile encloses horizontal motion at ${d}`);envelopeChecks++;}
}

for(const mutate of [r=>r.p.diameter+=.1,r=>r.p.flute+=1,r=>r.p.taperAngle+=1,r=>r.p.allowance=.1,r=>r.p.parallelAngle=30,r=>r.origin.position[0]+=.01,r=>r.limits={...r.limits,enabled:true,bottom:-2},r=>r.paths[0].at(-1)[0]+=.01,r=>r.pathSmoothLinks[1].points[3][0]+=.01,r=>r.pathSmoothLinks[1].arcs[0].center[0]+=.01,r=>r.pathSmoothLinks[1].arcs.push({})]){
 const changed=structuredClone(nominal);mutate(changed);assert.equal(validatedParallelLoop(changed,1),null);
}
const clone=structuredClone(nominal);assert.ok(validatedParallelLoop(clone,1),'serializable certificate survives project snapshots');
let refused=0;assert.equal(createParallelLoop(nominal,1,()=>{refused++;return false;}),null);assert.equal(refused,1,'the first failed geometric proof ends the optional turn');
console.log('PASS: full-cutter smooth turns, G17 arcs, variable-Z fallback, rotated G54, untouched passes, stock excursion, cone/obstacle/selection rejection, stale certificates and dilated-profile envelope.',{rotated,envelopeChecks});
