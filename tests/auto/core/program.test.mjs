import {expandModalNC} from '../../helpers/nc-test-parser.mjs';
import assert from 'node:assert/strict';
import {generate} from '../../../src/cam/engine.js';
import {demoFaces} from '../../../src/cam/2d/area.js';
import {createProgram,programGcode,snapshotOperationResult,toolSignature} from '../../../src/postprocessors/program.js';
import {Simulation,motionPlan,createStock,removeSweep} from '../../../src/simulation/simulation.js';
const model=demoFaces(),p={operation:'face',diameter:6,step:3,resolution:1,feed:800,plunge:150,rpm:10000,safe:10,depth:2,flute:25,allowance:0,margin:1,top:1,tool:'flat',direction:'x',faceZ:0,faceExtension:1,facePattern:'zigzag',originRef:'custom',originX:.1234,originY:-.2345,originZ:'custom',originZValue:.4567};
const entries=[{name:'Face inicial',toolNumber:1,result:generate(model,p)},
 {name:'Desbaste',toolNumber:1,result:generate(model,{...p,operation:'rough',allowance:.5,limitTopRef:'model-top',limitTopOffset:0,limitBottomRef:'model-bottom',limitBottomOffset:0})},
 {name:'Acabamento (teste)\nM30',toolNumber:2,result:generate(model,{...p,operation:'parallel',tool:'ball',diameter:4,step:1,safe:15,feed:1200,rpm:14000,areaMode:'silhouette'})}];
const program=createProgram(entries),code=programGcode(program),lines=code.split('\n');
assert.equal(program.toolChanges,1);assert.deepEqual(lines.filter(l=>/^T\d+ M6$/.test(l)),['T2 M6']);assert.equal(lines.filter(l=>l==='M30').length,1);assert.equal(lines.at(-1),'M30');assert(!/^M0$/m.test(code));
assert(code.indexOf('(OPERACAO 1: Face inicial)')<code.indexOf('(OPERACAO 2: Desbaste)'));assert(code.includes('S14000 M3'));
const commands=lines.filter(l=>!l.startsWith('(')),pause=commands.indexOf('T2 M6');assert.equal(commands[0],'T1');assert.equal(commands[pause-1],'M5');assert.equal(commands[pause-2],'G0 Z14.543');assert.equal(entries[0].result.p.safe,10,'combining must not mutate saved settings');
assert.equal(program.p.safe,15);assert(program.operations.every(e=>e.result.p.safe===15));
assert.equal(program.p.flutes,2);assert(program.operations.every(e=>e.result.p.flutes===2));assert.equal(Object.hasOwn(entries[0].result.p,'flutes'),false,'legacy migration does not mutate a saved result');
const edgeEntries=[1,2,3].map(flutes=>({...entries[0],result:{...entries[0].result,p:{...entries[0].result.p,flutes}}})),edgeProgram=createProgram(edgeEntries);
assert.deepEqual(edgeProgram.operations.map(entry=>entry.result.p.flutes),[1,2,3]);assert.equal(edgeProgram.toolChanges,2,'same number and dimensions with different cutting edges require manual cutter changes');
assert.deepEqual(programGcode(edgeProgram).split('\n').filter(line=>/^T\d+ M6$/.test(line)),['T1 M6','T1 M6']);
assert.equal(toolSignature(entries[0].result.p),toolSignature({...entries[0].result.p,flutes:2}),'legacy and explicit two-edge cutters are equivalent');
const edgeSnapshot=snapshotOperationResult(edgeEntries[2].result);assert.equal(edgeSnapshot.p.flutes,3);edgeSnapshot.p.flutes=1;assert.equal(edgeEntries[2].result.p.flutes,3,'editing a cutting-edge snapshot leaves the saved operation untouched');
for(const flutes of [0,13,-1,1.5,null,'2',true,NaN,Infinity])assert.throws(()=>createProgram([{...entries[0],result:{...entries[0].result,p:{...entries[0].result.p,flutes}}}]),/Número de cortes/);
const simulation=new Simulation(program),plan=simulation.plan;assert.equal(plan.boundaries.length,3);assert.equal(plan.boundaries[2].toolChange,true);
// Parse exported XYZ motion independently and compare every physical move.
let pos=plan.start.map((v,i)=>v-program.origin.position[i]),feed=0,parsed=[];
for(const line of expandModalNC(commands)){const match=line.match(/^(G0|G1)\s/);if(!match)continue;const to=pos.slice();for(const m of line.matchAll(/([XYZF])(-?\d+(?:\.\d+)?)/g)){if(m[1]==='F')feed=Number(m[2]);else to['XYZ'.indexOf(m[1])]=Number(m[2]);}if(Math.hypot(...to.map((v,i)=>v-pos[i]))>1e-8)parsed.push({to:to.map((v,i)=>v+program.origin.position[i]),rapid:match[1]==='G0',feed:match[1]==='G0'?3000:feed});pos=to;}
assert.equal(parsed.length,plan.segments.length);for(let i=0;i<parsed.length;i++){const s=plan.segments[i];assert.equal(parsed[i].rapid,s.kind==='rapid');assert.equal(parsed[i].feed,s.feed);parsed[i].to.forEach((v,k)=>assert(Math.abs(v-s.b[k])<1e-8));}
// Material is never replaced with a fresh block at an operation boundary.
simulation.advance(plan.boundaries[1].time,1000000,Infinity);const before=simulation.stock.heights.slice(),removed=simulation.stock.removed;assert.equal(removed,0,'initial face skim preserves all stock before the roughing operation');simulation.advance(plan.boundaries[1].time+.01,1000000,Infinity);assert(simulation.stock.removed>=removed);simulation.stock.heights.forEach((v,i)=>assert(v<=before[i]+1e-9));
while(!simulation.advance(plan.duration,1000000,Infinity)){}assert.equal(simulation.operationIndex,2);assert.equal(simulation.currentParameters.tool,'ball');
const expected=createStock(program);for(const entry of program.operations){for(const s of motionPlan(entry.result).segments)if(s.kind!=='rapid')removeSweep(expected,s.a,s.b,entry.result.p);}expected.heights.forEach((v,i)=>assert(Math.abs(v-simulation.stock.heights[i])<1e-8));
const final=simulation.stock.heights.slice();simulation.advance(plan.duration*.2,1000000,Infinity);while(!simulation.advance(plan.duration,1000000,Infinity)){}assert.deepEqual(simulation.stock.heights,final);simulation.reset();assert(simulation.stock.heights.every(v=>v===p.top));assert.equal(simulation.operationIndex,0);
const reversed=createProgram([entries[2],entries[0]]);assert.equal(reversed.operations[0].name,entries[2].name);assert(programGcode(reversed).indexOf('Acabamento')<programGcode(reversed).indexOf('Face inicial'));
assert.throws(()=>createProgram([]),/Adicione/);assert.equal(createProgram([...entries,{...entries[2],toolNumber:1}]).toolChanges,2,'reused number is allowed and still pauses for the changed tool');
for(const override of [{toolNumber:0},{toolNumber:1.5},{result:null},{result:{...entries[1].result,p:{...p,margin:2}}},{result:{...entries[1].result,origin:{position:[0,0,0]}}}])assert.throws(()=>createProgram([entries[0],{...entries[1],...override}]));
console.log('PASS: ordered combined Mach3 program, one M30, manual tool pause after retract/M5, shared clearance/G54, complete exported-motion agreement, cumulative stock, per-tool removal, rewind/reset and invalid setups.');
