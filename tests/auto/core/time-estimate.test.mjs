import assert from 'node:assert/strict';
import {operationTimeEstimate,formatMachiningHours,machiningTimeSummary,renderMachiningEstimate} from '../../../src/cam/time-estimate.js';
import {fitMach3Arcs} from '../../../src/cam/arc-motion.js';
import {resolveOrigin} from '../../../src/cam/engine.js';
import {createProgram} from '../../../src/postprocessors/program.js';
import {motionPlan} from '../../../src/simulation/simulation.js';

const p={operation:'parallel',tool:'flat',diameter:4,flute:20,reach:40,resolution:1,feed:60,plunge:30,rpm:15000,safe:10,depth:2,allowance:0,marginX:0,marginY:0,top:0,bottomMargin:0,originAxis:'x+',originRef:'custom',originX:0,originY:0,originZ:'custom',originZValue:0};
const origin=resolveOrigin([80,40,10],p),line={p,origin,modelSize:[80,40,10],paths:[[[0,0,-2],[60,0,-2]]],pathEntryHeights:[-1]};
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,`${a} ≈ ${b}`);
// Independent distance/rate arithmetic in seconds, including entry and retract.
near(operationTimeEstimate(line).duration,11/3000*60+1/30*60+60/60*60+12/3000*60);
assert.deepEqual(operationTimeEstimate(line).start,[0,0,10]);assert.deepEqual(operationTimeEstimate(line).end,[60,0,10]);
const slowEntry={...line,pathFeeds:[120]};near(operationTimeEstimate(slowEntry).duration,32.46);
const round=Array.from({length:91},(_,i)=>[20+10*Math.cos(i*Math.PI/180),20+10*Math.sin(i*Math.PI/180),-2]);
const arcs=fitMach3Arcs(round,origin,.1,()=>true);assert.ok(arcs.length);
const arcResult={...line,paths:[round],pathArcs:[arcs]};
assert.equal(arcs.length,1);assert.equal(arcs[0].start,0);assert.equal(arcs[0].end,90);
near(operationTimeEstimate(arcResult).duration,arcs[0].radius*arcs[0].sweep+2.46);

// Same rounding, nonzero G54 and shared clearance as the full simulation.
for(const axis of ['x+','x-','y+','y-']){
 const movedP={...p,originAxis:axis,originX:.2345,originY:-.1234,originZValue:.4567};
 const moved={...arcResult,p:movedP,origin:resolveOrigin(line.modelSize,movedP)};
 const another={...line,p:{...movedP,safe:27,feed:90},origin:moved.origin,paths:[[[5,15,-3],[11,20,-3]]],pathEntryHeights:[0]};
 const entries=[{id:1,name:'Curva',toolNumber:1,result:moved,selected:false},{id:2,name:'Linha',toolNumber:2,result:another,selected:true}];
 const before=structuredClone(entries),summary=machiningTimeSummary(entries);
 near(summary.duration,motionPlan(createProgram(entries)).duration);assert.equal(summary.computed,2);assert.equal(summary.pending,0);assert.deepEqual(entries,before);
 entries[1].selected=false;near(machiningTimeSummary(entries).duration,summary.duration);
}

// Re-rendering a tree must not walk every path point again. A different shared
// clearance gets its own estimate without modifying the original result.
let pointReads=0;
const counted={...line,paths:[new Proxy(line.paths[0],{get(row,key){if(/^\d+$/.test(String(key)))pointReads++;return Reflect.get(row,key);}})]};
const cached=operationTimeEstimate(counted),reads=pointReads;assert.ok(reads>0);
assert.equal(operationTimeEstimate(counted),cached);assert.equal(pointReads,reads);
operationTimeEstimate(counted,20);assert.ok(pointReads>reads);assert.equal(counted.p.safe,10);

const entries=[{id:1,result:line},{id:2,result:null},{id:3,result:arcResult}];
let summary=machiningTimeSummary(entries);assert.equal(summary.pending,1);assert.equal(summary.computed,2);
near(summary.duration,operationTimeEstimate(line).duration+operationTimeEstimate(arcResult).duration);
entries[2].needsAreaReview=true;summary=machiningTimeSummary(entries);assert.equal(summary.pending,2);near(summary.duration,operationTimeEstimate(line).duration);
assert.equal(operationTimeEstimate(null),null);assert.equal(operationTimeEstimate({...line,paths:[]}),null);
assert.equal(operationTimeEstimate({...line,p:{...p,feed:0}}),null);
assert.equal(formatMachiningHours(0),'0 h 00 min 00 s');assert.equal(formatMachiningHours(3599.6),'1 h 00 min 00 s');assert.equal(formatMachiningHours(3661),'1 h 01 min 01 s');assert.equal(formatMachiningHours(360000),'100 h 00 min 00 s');assert.equal(formatMachiningHours(NaN),'—');

const node={hidden:false,textContent:'',title:''};renderMachiningEstimate(node,[]);assert.equal(node.hidden,true);
renderMachiningEstimate(node,[],{draftResult:line});assert.equal(node.hidden,false);assert.match(node.textContent,/Operação atual: 0 h 01 min 02 s/);
renderMachiningEstimate(node,entries);assert.match(node.textContent,/Subtotal calculado:/);assert.match(node.textContent,/2 pendentes/);
renderMachiningEstimate(node,[{id:1,result:null}]);assert.match(node.textContent,/aguardando cálculo/);assert.doesNotMatch(node.textContent,/\d h/);
const saved=[{id:1,result:line}];
summary=renderMachiningEstimate(node,saved,{draftResult:arcResult,editingId:1,editingDirty:true});near(summary.duration,operationTimeEstimate(line).duration);assert.match(node.textContent,/Total salvo:/);assert.match(node.textContent,/Edição:/);
renderMachiningEstimate(node,saved,{draftResult:line,editingId:1,editingDirty:false});assert.doesNotMatch(node.textContent,/Edição:|Nova operação:/);
renderMachiningEstimate(node,saved,{draftResult:arcResult,editingId:null});assert.match(node.textContent,/Nova operação:/);assert.match(node.title,/aceleração, pausas/);
console.log('PASS: machining hours, exact motion rates/arcs, shared-clearance program parity, cached tree estimates, all-operation totals, pending subsets and separate unsaved drafts.');
