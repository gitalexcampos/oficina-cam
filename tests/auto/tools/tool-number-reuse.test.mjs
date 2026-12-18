import assert from 'node:assert/strict';
import {generate,normalize} from '../../../src/cam/engine.js';
import {createProgram,programGcode,requiresToolChange} from '../../../src/postprocessors/program.js';
import {Simulation,motionPlan,createStock,removeSweep} from '../../../src/simulation/simulation.js';
import {ncMotionRecords} from '../../helpers/nc-test-parser.mjs';

const model=normalize([[0,0,0,12,0,4,12,8,4],[0,0,0,12,8,4,0,8,0]]);
const p={operation:'parallel',tool:'flat',diameter:2,flute:12,step:1.5,resolution:1,feed:800,plunge:150,rpm:12000,safe:10,depth:2,allowance:0,marginX:0,marginY:0,top:1,bottomMargin:0,direction:'x',originRef:'custom',originX:.1234,originY:.2345,originZ:'custom',originZValue:.3456,originAxis:'x+',meshMode:'fixed',areaMode:'stock'};
const entry=(name,overrides={},toolNumber=7)=>({name,toolNumber,result:generate(model,{...p,...overrides})});
const flat=entry('Reta'),ball=entry('Esférica',{tool:'ball'}),cone=entry('Cônica',{tool:'tapered-ball',taperAngle:4.18}),otherAngle=entry('Outro ângulo',{tool:'tapered-ball',taperAngle:6}),longer=entry('Maior corte',{flute:15}),wider=entry('Maior diâmetro',{diameter:3}),feedOnly=entry('Mesmo corpo outro avanço',{feed:1000,plunge:200,rpm:16000});
const all=[flat,ball,cone,otherAngle,longer,wider,feedOnly];
const snapshots=structuredClone(all),program=createProgram(all),code=programGcode(program),lines=code.split('\n');
assert.equal(program.toolChanges,6);
assert.deepEqual(lines.filter(line=>/^T\d+ M6$/.test(line)),Array(6).fill('T7 M6'));
assert.ok(!/^M0$/m.test(code),'manual changes use the Mach3 tool-change cycle, not a program stop');
assert.equal(lines.filter(line=>line==='M30').length,1);
assert.equal(lines.filter(line=>line==='(MESMO NUMERO T7 - FRESA DIFERENTE - TROCA OBRIGATORIA)').length,6);
assert.ok(code.includes('CONICA ESFERICA / D2.000 / CORTE 12.000 / ANGULO POR LADO 4.180'));
assert.ok(code.includes('CONICA ESFERICA / D2.000 / CORTE 12.000 / ANGULO POR LADO 6.000'));
assert.ok(code.includes('PLANA / D2.000 / CORTE 15.000'));
assert.ok(code.includes('PLANA / D3.000 / CORTE 12.000'));
assert.deepEqual(all,snapshots,'combining never rewrites operation-local cutters or paths');
const commands=lines.filter(line=>line.trim()&&!line.startsWith('('));
assert.equal(commands[0],'T7','the first mounted cutter is selected without an extra change pause');
for(let i=0;i<commands.length;i++)if(/^T\d+ M6$/.test(commands[i])){
 assert.equal(commands[i-1],'M5','spindle is stopped before each physical cutter replacement');
 assert.equal(commands[i-2],'G0 Z9.654','previous operation retracts to shared safe Z in G54 before pause');
}
assert.equal(requiresToolChange(null,flat),false);
assert.equal(requiresToolChange(flat,feedOnly),false,'feed/rpm changes do not change physical tool geometry');
assert.equal(requiresToolChange(flat,{...flat,toolNumber:8}),true,'different T still asks for manual change');
assert.equal(requiresToolChange({toolNumber:7,parameters:flat.result.p},{toolNumber:7,parameters:ball.result.p}),true,'pending tree entries use saved parameters');
assert.equal(requiresToolChange(flat,ball),true);
assert.equal(requiresToolChange(cone,otherAngle),true);
assert.equal(requiresToolChange(flat,longer),true);
assert.equal(requiresToolChange(flat,wider),true);
const extended=entry('Outra montagem',{reach:25}),sameReach=entry('Mesmo alcance',{reach:p.flute});
assert.equal(requiresToolChange(flat,sameReach),false,'explicit conservative reach matches the legacy default');
assert.equal(requiresToolChange(flat,extended),true,'different protrusion requires a mounting change even with the same T');
const reachProgram=createProgram([flat,extended]);assert.equal(reachProgram.toolChanges,1);assert.deepEqual(programGcode(reachProgram).split('\n').filter(line=>/^T\d+ M6$/.test(line)),['T7 M6']);assert.match(programGcode(reachProgram),/LIVRE 25\.000/);assert.deepEqual(motionPlan(reachProgram).boundaries.map(b=>b.toolChange),[false,true]);

// Selection is applied by the app. Pause counts must use actual neighboring
// selected entries, not the skipped tool that originally sat between them.
const selected=createProgram([flat,feedOnly]);
assert.equal(selected.toolChanges,0);assert.ok(!/^T\d+ M6$/m.test(programGcode(selected)));
const differentSelected=createProgram([flat,cone]);
assert.equal(differentSelected.toolChanges,1);assert.deepEqual(programGcode(differentSelected).split('\n').filter(line=>/^T\d+ M6$/.test(line)),['T7 M6']);

const sim=new Simulation(program);
assert.deepEqual(sim.plan.boundaries.map(boundary=>boundary.toolChange),[false,true,true,true,true,true,true]);
assert.deepEqual(new Simulation(selected).plan.boundaries.map(boundary=>boundary.toolChange),[false,false]);
// The NC interpreter is independent of the simulator. Same-number changes
// preserve each operation's trajectory, G54 and feed instead of looking up T.
const actual=ncMotionRecords(lines),plan=sim.plan.segments;
assert.equal(actual.moves.length,plan.length);
for(let i=0;i<plan.length;i++){
 const move=actual.moves[i],segment=plan[i];
 assert.equal(move[0]==='G0',segment.kind==='rapid');
 assert.equal(move[4],segment.feed);
 for(let axis=0;axis<3;axis++)assert.ok(Math.abs(move[axis+1]+program.origin.position[axis]-segment.b[axis])<1e-8);
}
for(const boundary of sim.plan.boundaries){
 sim.advance(Math.min(sim.plan.duration,boundary.time+.001),1000000,Infinity);
 assert.equal(sim.currentParameters.tool,program.operations[sim.operationIndex].result.p.tool);
 assert.equal(sim.currentParameters.flute,program.operations[sim.operationIndex].result.p.flute);
 assert.equal(sim.currentParameters.taperAngle,program.operations[sim.operationIndex].result.p.taperAngle);
}
while(!sim.advance(sim.plan.duration,1000000,Infinity)){}
const expected=createStock(program);
for(const item of program.operations)for(const segment of motionPlan(item.result).segments)if(segment.kind!=='rapid')removeSweep(expected,segment.a,segment.b,item.result.p);
expected.heights.forEach((height,index)=>assert.ok(Math.abs(height-sim.stock.heights[index])<1e-8,'stock removal uses each saved cutter, even when every T number is equal'));
console.log('PASS: operation-local reused T numbers, physical-cutter change detection, mandatory T/M6 after safe Z/M5, selected-neighbor changes, taper metadata, NC/simulation motion and per-tool cumulative removal.');
