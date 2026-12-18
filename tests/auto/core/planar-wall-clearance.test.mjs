import assert from 'node:assert/strict';
import {generate, gcode, fromWork, resolveOrigin} from '../../../src/cam/engine.js';
import {motionPlan} from '../../../src/simulation/simulation.js';
import {ncMotionRecords} from '../../helpers/nc-test-parser.mjs';

const rectangle=(x,y,w,h,z)=>[[x,y,z,x+w,y,z,x+w,y+h,z],[x,y,z,x+w,y+h,z,x,y+h,z]];
const model={size:[32,24,8],triangles:[...rectangle(0,0,32,24,-8),...rectangle(12,8,8,8,0)]};
const island={x0:12,y0:8,x1:20,y1:16,top:0};
const base={operation:'contours2d',tool:'flat',diameter:4,flute:3,reach:40,shankDiameter:4,step:1,resolution:.25,feed:1800,plunge:300,rpm:15000,safe:5,depth:1,allowance:0,marginX:0,marginY:0,top:0,bottomMargin:0,direction:'x',areaMode:'faces',areaFaces:[0,1],contourHeight:'surface',meshMode:'adaptive',meshTolerance:.03,originRef:'custom',originX:0,originY:0,originZ:'custom',originZValue:0,originAxis:'x+'};
const expand=(box,a)=>({...box,x0:box.x0-a,y0:box.y0-a,x1:box.x1+a,y1:box.y1+a});
const distance=(p,box)=>Math.hypot(Math.max(box.x0-p[0],0,p[0]-box.x1),Math.max(box.y0-p[1],0,p[1]-box.y1));

// A real predecessor with independently known uncut wall stock. None of its
// cutter disks can intersect the expanded box. The closely spaced straight
// sweeps clear the open floor; an optional unprogrammed strip is also stock,
// even though it is completely reachable and absent from the model geometry.
function predecessor(params=base,wall=.6,leftUncut=0){
 const p={...params,operation:'rough',diameter:6,flute:12,shankDiameter:6,depth:2,allowance:wall},paths=[],r=p.diameter/2,box=expand(island,wall),pitch=.2;
 for(let j=0;j<=Math.ceil(model.size[1]/pitch);j++){
  const y=Math.min(model.size[1],j*pitch),intervals=y<box.y0-r||y>box.y1+r?[[leftUncut+r,model.size[0]]]:[[leftUncut+r,box.x0-r],[box.x1+r,model.size[0]]];
  for(const [a,b] of intervals)if(b>a+.001)paths.push(j%2?[[b,y,-8],[a,y,-8]]:[[a,y,-8],[b,y,-8]]);
 }
 const result={p,paths,origin:resolveOrigin(model.size,p),modelSize:model.size,limits:{enabled:false,top:0,bottom:-8,stockTop:0,assumesClearedAbove:false}};
 return {id:'rough-6mm',name:'Desbaste Ø6',result};
}

function exportedMotion(result){
 const nc=ncMotionRecords(gcode(result).split('\n')),segments=[],plan=motionPlan(result);let a=fromWork(nc.start,result.origin);
 assert.equal(nc.moves.length,plan.segments.length,'the stock preview and exported motion have the same sampled moves');
 for(let i=0;i<nc.moves.length;i++){
  const [mode,x,y,z]=nc.moves[i],b=fromWork([x,y,z],result.origin);
  assert(b.every((v,k)=>Math.abs(v-plan.segments[i].b[k])<1e-8),'simulation endpoint matches independently parsed G-code');
  segments.push({a,b,mode});a=b;
 }
 return segments;
}

function assertBodyAvoids(result,boxes,{radius=result.p.shankDiameter/2,start=result.p.flute}={}){
 let checked=0,minClearance=Infinity;
 for(const {a,b} of exportedMotion(result)){
  const n=Math.max(1,Math.ceil(Math.hypot(...b.map((v,k)=>v-a[k]))/.08));
  for(let i=0;i<=n;i++){
   const p=a.map((v,k)=>v+(b[k]-v)*i/n);
   for(const box of boxes)if(p[2]+start<box.top-.002&&p[2]+result.p.reach> -8){
    const clearance=distance(p,box)-radius;minClearance=Math.min(minClearance,clearance);checked++;
    assert(clearance>=-.002,`noncutting body collides with known remaining stock at ${p.map(v=>v.toFixed(4))}; clearance ${clearance}`);
   }
  }
 }
 assert(checked>100,'oracle must exercise actual low-Z cuts, links, and approaches');
 return {checked,minClearance};
}

function leftWallGap(result){
 let gap=Infinity;
 for(const {a,b,mode} of exportedMotion(result))if(mode!=='G0'&&Math.abs(a[2]+8)<.002&&Math.abs(b[2]+8)<.002){
  const n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.1));
  for(let i=0;i<=n;i++){const x=a[0]+(b[0]-a[0])*i/n,y=a[1]+(b[1]-a[1])*i/n;if(x<12&&y>10&&y<14)gap=Math.min(gap,12-x-result.p.diameter/2);}
 }
 assert(Number.isFinite(gap),'fixture must machine the open floor near the straight island wall');return gap;
}
function run(p,previous){return generate(model,p,undefined,{previousOperations:[previous]});}

const prior=predecessor(),snapshot=structuredClone(prior),short=run(base,prior);
assert.deepEqual(prior,snapshot,'reconstruction must not mutate prior toolpaths');
assert(short.paths.length>0,'safe floor area remains machinable');
const shortAudit=assertBodyAvoids(short,[expand(island,.6)]),shortGap=leftWallGap(short);
assert(short.contours.wallClearance?.active&&short.contours.wallClearance.adjusted,'a visible warning records the actual wall exclusion');
assert.equal(short.contours.wallClearance.source,'previous-operations');
assert(short.contours.wallClearance.sourceOperationIds.includes(prior.id));
assert(shortGap>=.598,'the noncutting shank cannot enter 0.6 mm of known lateral stock');
assert(short.pathDirectLinks.some(Boolean),'safe same-plane links remain available');
const pathEvidence=structuredClone(prior);pathEvidence.result.p.allowance=0;
assert.deepEqual(run(base,pathEvidence).paths,short.paths,'clearance follows actual predecessor cuts rather than its stored allowance number');

const long=run({...base,flute:12},prior),legacy=generate(model,{...base,flute:12});
assert.deepEqual(long.paths,legacy.paths,'sufficient flute preserves the original planar trajectory');
assert.deepEqual(long.pathArcs,legacy.pathArcs,'sufficient flute also preserves fitted arcs');
assert(!long.contours.wallClearance?.adjusted,'long cutting edges do not need the residual wall exclusion');
const longGap=leftWallGap(long);assert(shortGap>longGap+.3,'short flute visibly increases wall clearance only when needed');

const wideShank=run({...base,shankDiameter:6},prior),wideGap=leftWallGap(wideShank);
assertBodyAvoids(wideShank,[expand(island,.6)]);
assert(wideGap>shortGap+.6,'the actual larger shank must increase clearance independently of cutting diameter');

assert.throws(()=>run({...base,reach:6,holderDiameter:8,holderLength:10},prior),/Comprimento livre insuficiente/,'wall offsets do not waive the existing free-length requirement for the holder');

const cleared=run(base,predecessor(base,0)),clearedGap=leftWallGap(cleared);
assertBodyAvoids(cleared,[island]);
assert(clearedGap<shortGap-.25,'a genuinely cleared wall does not inherit the earlier 0.6 mm allowance');

const strip=run(base,predecessor(base,.6,8));
assertBodyAvoids(strip,[expand(island,.6),{x0:0,y0:0,x1:8,y1:24,top:0}]);
assert(strip.paths.length>0,'a prior selection gap trims the unsafe side without discarding the other safe region');

// All geometric assertions operate in model space after independently parsing
// rounded G54 coordinates, including when XY axes are exchanged and reversed.
const custom={...base,originX:.1234,originY:-.2345,originZValue:.4567,originAxis:'y-'};
const transformed=run(custom,predecessor(custom));assertBodyAvoids(transformed,[expand(island,.6)]);
assert(transformed.contours.wallClearance.adjusted);
const fixed=run({...base,meshMode:'fixed'},prior);assertBodyAvoids(fixed,[expand(island,.6)]);
assert(fixed.contours.wallClearance.adjusted,'fixed-resolution legacy projects receive the same stock protection');

const pocket=(x0,x1)=>({planeZ:-8,seed:[(x0+x1)/2,12],bounds:{min:[x0,0],max:[x1,24]},loops:[[[x0,0],[x1,0],[x1,24],[x0,24]]]});
const pockets=run({...base,areaMode:'cavity',areaCavities:[pocket(0,12),pocket(20,32)]},prior);
assertBodyAvoids(pockets,[expand(island,.6)]);
assert(pockets.contours.wallClearance?.adjusted,'multi-cavity aggregation retains the wall-clearance warning');
assert(pockets.paths.some(row=>row[0][0]<12)&&pockets.paths.some(row=>row[0][0]>20),'both selected pockets retain safe passes');
for(let i=1;i<pockets.paths.length;i++)if((pockets.paths[i][0][0]<16)!==(pockets.paths[i-1].at(-1)[0]<16))assert(!pockets.pathDirectLinks[i],'a link between isolated cavities cannot cross their remaining wall stock');

// The external-silhouette selection has a stock grid starting at negative XY.
// It must use actual stock coordinates, not the interior selection's indices.
const externalModel={size:[32,24,8],triangles:rectangle(0,0,32,24,0)},externalP={...base,areaMode:'silhouette',silhouetteSide:'outside',contourHeight:'lower',marginX:8,marginY:8};
const externalTool={...externalP,operation:'rough',diameter:6,flute:12,shankDiameter:6},externalPaths=[];
for(let j=0;j<=200;j++){
 const y=-8+j*.2,intervals=y< -3.6||y>27.6?[[-5,40]]:[[-5,-3.6],[35.6,40]];
 for(const [x0,x1] of intervals)externalPaths.push([[x0,y,-8],[x1,y,-8]]);
}
const externalPrior={id:'outside-rough',name:'Desbaste externo',result:{p:externalTool,paths:externalPaths,modelSize:externalModel.size,origin:resolveOrigin(externalModel.size,externalTool),limits:{enabled:false,top:0,bottom:-8,stockTop:0,assumesClearedAbove:false}}};
const external=generate(externalModel,externalP,undefined,{previousOperations:[externalPrior]});
assertBodyAvoids(external,[{x0:-.6,y0:-.6,x1:32.6,y1:24.6,top:0}]);
assert(external.contours.wallClearance.adjusted);assert(external.paths.some(row=>row.some(p=>p[0]<0)),'external fixture must exercise negative stock coordinates');

for(const field of ['shankDiameter','holderDiameter','holderLength'])for(const invalid of [0,-1,Infinity,'invalid']){
 assert.throws(()=>run({...base,holderDiameter:8,holderLength:10,[field]:invalid},prior),/haste|porta|ferramenta|diâmetro|comprimento|inválid/i,'invalid noncutting geometry must not silently fall back to the cutting diameter');
}
assert.throws(()=>run({...base,holderDiameter:8},prior),/porta|comprimento|complete/i,'an incomplete registered holder requires its missing measurement');

assert.throws(()=>generate(model,base),/estoque|corte útil|haste|fresa não cabe|pared/i,'without predecessor evidence a deep short-flute tool cannot assume the stock is already cleared');
assert.throws(()=>generate(model,base,undefined,{previousOperations:[{id:'pending',name:'Desbaste pendente'}]}),/calcul|anterior|pendente/i,'a missing required trajectory is not treated as empty stock');

console.log('PASS: planar wall clearance against analytic remaining stock, full exported paths/arcs/links/approaches, long-flute legacy parity, actual wall removal, unmachined prior strip, custom G54 and missing history.');
console.log(JSON.stringify({shortFluteWallGapMm:shortGap,longFluteWallGapMm:longGap,clearedWallGapMm:clearedGap,minimumNoncuttingClearanceMm:shortAudit.minClearance,verifiedSamples:shortAudit.checked,shortPaths:short.paths.length,longPaths:long.paths.length,shortArcs:short.pathArcs.flat().length}));
