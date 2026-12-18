import assert from 'node:assert/strict';
import {generate,gcode,validate,demo} from '../../../src/cam/engine.js';
import {getToolReach,validateToolReachParameters,cutterProfile} from '../../../src/tools/cutter.js';
import {ncMotionRecords} from '../../helpers/nc-test-parser.mjs';
import {simulationMotionSegments,sweptHeight} from '../../../src/simulation/simulation.js';
import {fixture} from '../../helpers/adaptive-2d-benchmark-fixtures.mjs';
import {translateText} from '../../../src/i18n/i18n.js';

const rect=(x0,y0,x1,y1,z)=>[[x0,y0,z,x1,y0,z,x1,y1,z],[x0,y0,z,x1,y1,z,x0,y1,z]];
const model={size:[20,16,15.436],triangles:[...rect(0,0,20,16,-15.436),...rect(8,6,12,10,0)]};
const base={operation:'adaptive3d',tool:'flat',diameter:4,flute:15,reach:20,step:1,resolution:.5,feed:1000,plunge:333,rpm:12000,safe:10,depth:10,allowance:0,marginX:0,marginY:0,top:0,direction:'x',areaMode:'stock',adaptiveLoad:1.6,adaptiveFineStep:0,adaptiveHelixDiameter:2,adaptiveRampAngle:3};
const near=(a,b,label)=>assert.ok(Math.abs(a-b)<1e-8,`${label}: ${a} != ${b}`);

// Flutes can be shorter than the total machined depth when each roughing
// layer fits the cutting edges and the mounted tool has enough free length.
const result=generate(model,base);
const minPathZ=Math.min(...result.paths.flat().map(point=>point[2]));
near(-minPathZ,15.434,'user regression depth');
assert.equal(result.p.flute,15);assert.equal(result.p.reach,20);
assert.ok(result.adaptive3d.mainLayers>=2);
assert.throws(()=>generate(model,{...base,reach:15}),/Comprimento livre insuficiente.*15\.434/);
for(const reach of [undefined,null,''])assert.throws(()=>generate(model,{...base,reach}),/Comprimento livre não informado.*Informe o Comprimento livre real/);
assert.throws(()=>generate(model,{...base,depth:15.1}),/camada principal.*comprimento de corte/);

// The 2D preflight reports the same useful dimensions before making the
// engagement grid. A missing stickout still falls back to the flute length.
{
 const pocket=fixture(false),parameters={...pocket.p,top:40,reach:40,flute:15,safe:45};
 assert.throws(()=>generate(pocket.model,parameters),error=>{
  assert.match(error.message,/Alcance disponível de 40\.000 mm.*Alcance necessário de 42\.000 mm/);
  assert.match(translateText(error.message,'en'),/Available reach is 40\.000 mm.*Required reach is 42\.000 mm/);
  assert.match(translateText(error.message,'es'),/Alcance disponible de 40\.000 mm.*Alcance necesario de 42\.000 mm/);
  return true;
 });
 assert.throws(()=>generate(pocket.model,{...parameters,reach:null}),/Comprimento livre não informado.*42\.000 mm.*15\.000 mm/);
}

// Reach is independent of the programmed work origin and of Z-safe. Compare
// the physical rounded NC endpoints, including a fractional G54 origin.
for(const originZValue of [0,.45678,20.00049]){
 const parameters={...base,originRef:'custom',originX:1.23456,originY:-2.34567,originZ:'custom',originZValue};
 const computed=generate(model,parameters),nc=ncMotionRecords(gcode(computed).split('\n'));
 const minimum=Math.min(nc.start[2],...nc.moves.map(move=>move[3]))+originZValue;
 const expected=Math.max(0,-minimum);
 assert.ok(expected>15&&expected<15.435);
 assert.doesNotThrow(()=>generate(model,{...parameters,reach:expected}),'exact required mounted reach is sufficient after NC rounding');
 assert.throws(()=>generate(model,{...parameters,reach:expected-.0001}),/Comprimento livre insuficiente/,'comparison uses the real rounded depth rather than the displayed 3 decimals');
}

// Layer depth is a cutting-edge constraint in both roughing generators.
// Finishing strategies do not use the hidden roughing-layer setting.
for(const operation of ['rough','adaptive3d'])assert.throws(()=>generate(model,{...base,operation,depth:16}),/camada.*(?:Corte útil|comprimento de corte)/);
for(const meshMode of ['fixed','adaptive']){
 const rough=generate(model,{...base,operation:'rough',meshMode,meshTolerance:.1});assert.ok(rough.paths.length);
 const parallel=generate(model,{...base,operation:'parallel',depth:100,meshMode,meshTolerance:.1});assert.ok(parallel.paths.length);
 assert.throws(()=>generate(model,{...base,operation:'parallel',meshMode,meshTolerance:.1,reach:15}),/Comprimento livre insuficiente/);
}

// Lowering the machining top must not hide a retained tall model island from
// the conservative vertical reach check. Prepared stock includes that island.
const band={...base,operation:'parallel',limitTopRef:'model-top',limitTopOffset:-5,limitBottomRef:'model-bottom',limitBottomOffset:0,flute:10,reach:20};
const lower=generate(model,band);assert.equal(lower.limits.assumesClearedAbove,true);assert.equal(lower.limits.stockTop,-5);
assert.throws(()=>generate(model,{...band,reach:12}),/Comprimento livre insuficiente.*15\.434/);

for(const reach of [0,-1,NaN,Infinity,'20',[],{},2000.1,14.999])assert.throws(()=>validateToolReachParameters({...base,reach}),/Comprimento livre/);
for(const reach of [undefined,null,'']){validateToolReachParameters({...base,reach});assert.equal(getToolReach({...base,reach}),15);}
assert.equal(getToolReach({...base,reach:25}),25);
assert.doesNotThrow(()=>validate({...base,reach:null},{size:[20,16,15.436]}));
const tapered={tool:'tapered-ball',diameter:1,taperAngle:4.18,flute:20};
const original=cutterProfile(tapered),longer=cutterProfile({...tapered,reach:40});
near(original.radius,longer.radius,'reach must not widen the modeled conical cutting edges');
near(original.offset(1),longer.offset(1),'cutting envelope still comes from flute geometry');

// A cap above the highest model point has no protected XY islands. Its final
// inward rectangle must not collapse into a point/line used as a new entry.
// Replay the actual rounded motion to verify the center remains machined for
// square and narrow blocks, including loads larger than the cutter radius.
for(const [width,height] of [[24,24],[24,5],[5,24]])for(const meshMode of ['fixed','adaptive'])for(const adaptiveLoad of [1.6,3.2]){
 const cap={size:[width,height,1],triangles:[...rect(0,0,width,height,0),[0,0,0,width,0,0,width,0,-1],[0,0,0,width,0,-1,0,0,-1]]};
 const parameters={...base,top:2,depth:10,allowance:.2,meshMode,meshTolerance:.1,adaptiveLoad,adaptiveHelixDiameter:3,adaptiveRampAngle:2,limitTopRef:'stock-top',limitTopOffset:0,limitBottomRef:'model-top',limitBottomOffset:.5};
 const cut=generate(cap,parameters),samples=[];
 for(let y=1;y<16;y++)for(let x=1;x<16;x++)samples.push({x:width*x/16,y:height*y/16,z:2});
 for(const motion of simulationMotionSegments(cut))for(const sample of samples){const height=sweptHeight(sample.x,sample.y,motion.a,motion.b,parameters.diameter/2,false);if(motion.kind==='cut')sample.z=Math.min(sample.z,height);else if(motion.kind==='rapid')assert.ok(height>=sample.z-1e-8,'cap core never introduces a rapid through uncleared material');}
 assert.ok(samples.every(sample=>sample.z<=cut.adaptive3d.target+.003),`cap center coverage ${width}x${height}, ${meshMode}, load ${adaptiveLoad}`);
 assert.ok(cut.paths.every(row=>row.length>0&&row.every(point=>point.every(Number.isFinite))));
}
const browserParameters={...base,reach:null,feed:800,plunge:150,top:2,adaptiveFineStep:1,adaptiveHelixDiameter:3,adaptiveRampAngle:2,allowance:.2,meshMode:'adaptive',meshTolerance:.1,originRef:'model',originZ:'model-top'};
assert.throws(()=>generate(demo(),browserParameters),/Comprimento livre não informado/,'browser regression must report missing reach, not crash on a collapsed contour');
assert.ok(generate(demo(),{...browserParameters,reach:20}).paths.length,'same browser job completes with measured adequate reach');

console.log('Tool reach: mounted free length versus cutting edges, layered roughing, deep finishing, legacy fallback, retained islands, rounded G54 depth and nondegenerate cap coverage OK.');
