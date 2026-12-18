import assert from 'node:assert/strict';
import {generate} from '../../../src/cam/engine.js';
import {Simulation} from '../../../src/simulation/simulation.js';

// Repeated descending levels must preserve stock history and finish in bounded
// time. Check actual sweeps, not the obsolete adaptive planner's disk index.
const model={size:[24,24,8],triangles:[
 [0,0,-8,24,0,-8,24,24,-8],
 [0,0,-8,24,24,-8,0,24,-8]
]};
const p={operation:'adaptive3d',tool:'flat',diameter:4,flute:20,step:1,resolution:.25,feed:800,plunge:120,rpm:12000,safe:10,depth:1,allowance:.2,marginX:0,marginY:0,top:0,direction:'x',areaMode:'stock',adaptiveLoad:.8,adaptiveFineStep:0,adaptiveHelixDiameter:2,adaptiveRampAngle:3};
const started=performance.now(),result=generate(model,p),meta=result.adaptive3d;
const generationMs=performance.now()-started;
assert.ok(result.paths.length>0);
assert.equal(meta.strategy,'contour');
assert.equal(meta.mainLayers,8);
assert.deepEqual(meta.levels.map(level=>level.z),[-1,-2,-3,-4,-5,-6,-7,-7.798]);
assert.ok(generationMs<60000,'the eight-level open floor must finish in bounded time');
assert.ok(meta.levels.every(level=>level.removedVolume>0),'every descending layer must actually remove material');
assert.ok(meta.residualPercent<.5,'bounded search must preserve nearly complete open-floor coverage');
const sim=new Simulation(result);while(!sim.advance(sim.plan.duration,100000,Infinity)){}
const expected=24*24*7.798;assert.ok(sim.stock.removed/expected>.995,'replay actual sweeps instead of relying on planner certificates');
for(const row of result.paths)for(const point of row)assert.ok(point[2]>=-7.798-1e-8,'the floor remains protected');
assert.ok(sim.stock.heights.every(z=>z>=-7.799));
console.log('PASS: preserved contour depths/stock removal and bounded generation. '+JSON.stringify({generationMs,elapsedMs:performance.now()-started,removed:sim.stock.removed}));
