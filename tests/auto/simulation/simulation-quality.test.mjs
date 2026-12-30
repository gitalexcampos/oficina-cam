import assert from 'node:assert/strict';
import {createStock,removeSweep,Simulation,motionPlan} from '../../../src/simulation/simulation.js';
import {gcode} from '../../../src/cam/engine.js';
import {createProgram,programGcode} from '../../../src/postprocessors/program.js';

const p={operation:'parallel',tool:'ball',diameter:2,step:1,resolution:2,feed:1000,plunge:333,rpm:12000,safe:5,depth:1,flute:4,allowance:0,marginX:0,marginY:0,top:0,direction:'x'};
const result={modelSize:[12,4,3],p,paths:[[[-2,1,-1],[14,1,-1]],[[14,2,-1],[-2,2,-1]]]};
const source=structuredClone(result),ncBefore=gcode(result);
const advanceTo=(simulation,target)=>{let attempts=0;while(!simulation.advance(target,100000,Infinity))assert.ok(++attempts<100,'simulation must reach its requested time: '+JSON.stringify({time:simulation.time,target,index:simulation.index,segments:simulation.plan.segmentCount}));return simulation;};
const finish=simulation=>advanceTo(simulation,simulation.plan.duration);
const legacy=createStock(result),explicit=createStock(result,{quality:'standard'}),oldH=Math.max(p.resolution,12/100);
assert.equal(legacy.nx,Math.max(1,Math.ceil(12/oldH)));assert.equal(legacy.ny,Math.max(1,Math.ceil(4/oldH)));
assert.deepEqual(legacy,explicit,'omitting quality must preserve the legacy default');
const standard=finish(new Simulation(result)),detail=finish(new Simulation(result,{quality:'detail'})),options={quality:'finish'},fine=finish(new Simulation(result,options));
options.quality='standard';assert.equal(fine.options.quality,'finish','the simulation owns its option snapshot');
assert.ok(fine.stock.sampleCount>detail.stock.sampleCount&&detail.stock.sampleCount>standard.stock.sampleCount);
for(const sim of [standard,detail,fine]){assert.equal(sim.plan.duration,standard.plan.duration);assert.equal(sim.plan.segmentCount,standard.plan.segmentCount);assert.equal(sim.stock.sampleCount,sim.stock.heights.length);assert.equal(sim.stock.effectiveSpacing,Math.max(sim.stock.dx,sim.stock.dy));}
assert.equal(fine.stock.quality,'finish');assert.equal(fine.stock.maxAxisSamples,900);
const differentResolution=createStock({...result,p:{...p,resolution:.0001}},{quality:'finish'});
assert.equal(differentResolution.nx,fine.stock.nx);assert.equal(differentResolution.ny,fine.stock.ny,'preview quality must not depend on toolpath resolution');

// Independent analytic surface of two straight, constant-Z spherical sweeps.
// The coarse legacy grid samples the valley and misses the scallop between
// passes. The fine simulation must compute its true height from the paths.
const ballHeight=y=>Math.min(0,...[1,2].map(center=>{const distance=Math.abs(y-center);return distance<=1?-Math.sqrt(Math.max(0,1-distance*distance)):Infinity;}));
for(let j=0;j<fine.stock.ny;j++)for(let i=0;i<fine.stock.nx;i++)assert.ok(Math.abs(fine.stock.heights[j*fine.stock.nx+i]-ballHeight((j+.5)*fine.stock.dy))<1e-9,'fine material heights must be analytic cutter sweeps, not interpolated coarse stock');
const ridge=stock=>{let highest=-Infinity;for(let j=0;j<stock.ny;j++){const y=(j+.5)*stock.dy;if(y>=1&&y<=2)highest=Math.max(highest,stock.heights[j*stock.nx+Math.floor(stock.nx/2)]);}return highest;};
assert.ok(ridge(fine.stock)-ridge(standard.stock)>.12,'fine samples must reveal the real ball-tool scallop hidden by the coarse grid');
assert.ok(ridge(fine.stock)<=-Math.sqrt(.75)+1e-9,'sampling must not invent a ridge above the analytic cusp');

const chunks=new Simulation(result,{quality:'finish'});
for(let step=1;step<=17;step++)advanceTo(chunks,chunks.plan.duration*step/17);
for(let i=0;i<fine.stock.heights.length;i++)assert.ok(Math.abs(chunks.stock.heights[i]-fine.stock.heights[i])<1e-9,'quality must preserve frame-independent analytic sweeps');
chunks.advance(chunks.plan.duration*.3,100000,Infinity);finish(chunks);for(let i=0;i<fine.stock.heights.length;i++)assert.ok(Math.abs(chunks.stock.heights[i]-fine.stock.heights[i])<1e-9,'rewind must replay the source at the selected quality');
const revision=chunks.stock.revision;chunks.reset();assert.ok(chunks.stock.revision>revision);assert.deepEqual(chunks.stock.heights,chunks.stock.initialHeights);assert.equal(chunks.stock.removed,0);
const unchanged=chunks.stock.revision;removeSweep(chunks.stock,[0,0,5],[12,0,5],p);assert.equal(chunks.stock.revision,unchanged,'air motion must not dirty the stock mesh');
removeSweep(chunks.stock,[0,1,-1],[12,1,-1],p);assert.ok(chunks.stock.revision>unchanged,'actual material removal must dirty the stock mesh');

// Fine sampling also retains the exact tapered-ball cutter surface.
const taperP={...p,tool:'tapered-ball',taperAngle:6},taper=finish(new Simulation({...result,p:taperP},{quality:'finish'}));
const angle=6*Math.PI/180,tangentRadius=Math.cos(angle),tangentHeight=1-Math.sin(angle),taperOffset=d=>d<=tangentRadius?1-Math.sqrt(1-d*d):tangentHeight+(d-tangentRadius)/Math.tan(angle),taperRadius=tangentRadius+(p.flute-tangentHeight)*Math.tan(angle);
for(let j=0;j<taper.stock.ny;j++){const y=(j+.5)*taper.stock.dy,expected=Math.min(0,...[1,2].map(center=>{const distance=Math.abs(y-center);return distance<=taperRadius?-1+taperOffset(distance):Infinity;}));assert.ok(Math.abs(taper.stock.heights[j*taper.stock.nx+Math.floor(taper.stock.nx/2)]-expected)<1e-8);}

const small={...result,p:{...p,diameter:.8,step:.1,resolution:1},paths:[[[0,1.5,-1.5],[12,1.5,-1.5]]]},rough={...result,p:{...p,operation:'rough',tool:'flat',diameter:8},paths:[[[0,2,-.5],[12,2,-.5]]]},program=createProgram([{result:rough,toolNumber:1},{result:small,toolNumber:2}]),programBefore=programGcode(program),programStock=createStock(program,{quality:'finish'});
assert.equal(programStock.requestedSpacing,.1/8,'all program operations, including the later small finishing tool, must set the target spacing');
assert.ok(programStock.nx>createStock(rough,{quality:'finish'}).nx);
const cumulative=finish(new Simulation(program,{quality:'detail'})),expected=createStock(program,{quality:'detail'});
for(const entry of program.operations)for(const segment of motionPlan(entry.result).segments)if(segment.kind!=='rapid')removeSweep(expected,segment.a,segment.b,entry.result.p);
assert.deepEqual(cumulative.displayStock.heights,expected.heights,'visual removal remains cumulative across tools');
const safety=createStock(program,{quality:'detail'},true);
for(const entry of program.operations)for(const segment of motionPlan(entry.result).segments)if(segment.kind!=='rapid')removeSweep(safety,segment.a,segment.b,entry.result.p);
assert.deepEqual(cumulative.stock.heights,safety.heights,'program removal remains cumulative across tools');assert.equal(cumulative.operationIndex,1);assert.equal(programGcode(program),programBefore);

const huge=createStock({...small,modelSize:[2000,2000,3],p:{...small.p,diameter:.01,step:.001}},{quality:'finish'});
assert.equal(huge.nx,900);assert.equal(huge.ny,900);assert.ok(huge.sampleCount<=1000000);assert.ok(huge.heights.byteLength+huge.initialHeights.byteLength<=16000000);assert.ok(huge.samplingLimited);assert.ok(huge.effectiveSpacing>huge.requestedSpacing);
assert.throws(()=>createStock(result,{quality:'unknown'}),/Qualidade/);
assert.throws(()=>createStock(result,{quality:'constructor'}),/Qualidade/);

// An isolated operation may start below stock top. Its prepared envelope must
// still preserve protected STL peaks at every quality and after reset.
const envelope={h:1,nx:4,ny:4,cells:Float64Array.from({length:16},(_,i)=>i===5||i===6||i===9||i===10?-.2:-3)},prepared={...result,modelSize:[4,4,3],p:{...p,top:1,allowance:.2},limits:{stockTop:-2},stockEnvelope:envelope};
for(const quality of ['standard','detail','finish']){const stock=createStock(prepared,{quality});assert.ok(stock.heights.some(z=>z===0));assert.ok(stock.heights.every(z=>z>=-2));if(quality!=='standard')assert.ok(stock.heights.some(z=>z===-2));assert.deepEqual(stock.heights,stock.initialHeights);}
const peakStock=createStock({...prepared,p:{...prepared.p,tool:'tapered-ball',taperAngle:6}},{quality:'detail'}),manualStock={...peakStock,heights:peakStock.heights.slice(),initialHeights:peakStock.initialHeights.slice()};delete manualStock.maxInitialHeight;
const peakParameters={...prepared.p,tool:'tapered-ball',taperAngle:6};
for(const stock of [peakStock,manualStock])removeSweep(stock,[0,1.5,-.5],[4,1.5,-.5],peakParameters);
assert.equal(peakStock.maxInitialHeight,0);assert.ok(peakStock.removed>0,'taper footprint bounds must preserve peaks above prepared stock.top');assert.deepEqual(peakStock.heights,manualStock.heights,'manual stock without the cached maximum must retain the same exact sweep');
assert.deepEqual(result,source);assert.equal(gcode(result),ncBefore,'quality must never change machining parameters, toolpaths or NC');
console.log('PASS: legacy default, analytic ball/taper finish detail, bounded sampling, smallest program tool, prepared peaks, revision/reset, rewind and frame-independent cumulative simulation; identical NC/timing. '+JSON.stringify({standardSamples:standard.stock.sampleCount,detailSamples:detail.stock.sampleCount,finishSamples:fine.stock.sampleCount,finishSpacing:fine.stock.effectiveSpacing}));
