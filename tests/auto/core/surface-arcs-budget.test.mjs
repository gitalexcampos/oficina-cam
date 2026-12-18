import assert from 'node:assert/strict';
import {fitSurfaceArcs} from '../../../src/cam/3d/surface-arcs.js';

// Concave circular sections require actual swept-cutter certification: an arc
// passes below its source chords, so the "already above the line" fast path
// cannot hide a budget error from this regression.
const row=y=>Array.from({length:33},(_,i)=>{const angle=-Math.asin(.6)+2*Math.asin(.6)*i/32;return [10+5*Math.sin(angle),y,-5*Math.cos(angle)];});
const paths=[row(1),row(2),row(3)],snapshot=JSON.stringify(paths),p={direction:'x',meshTolerance:.1},origin={position:[0,0,0],axes:[[1,0,0],[0,1,0],[0,0,1]],axisX:'x+'},limits={enabled:false};
const exhausted=()=>Object.assign(new Error('Resolução por tolerância excedeu o limite geométrico.'),{code:'SURFACE_GEOMETRY_LIMIT'});

let firstCalls=0;
const first=fitSurfaceArcs(paths,p,origin,{violation(){firstCalls++;throw exhausted();}},limits);
assert.equal(firstCalls,1,'remaining rows stop requesting work after the budget is exhausted');
assert.equal(first.stats.budgetExhausted,true);assert.equal(first.stats.arcs,0);assert.equal(first.stats.replacedSegments,0);assert.deepEqual(first.pathArcs,[[],[],[]]);
assert.equal(JSON.stringify(paths),snapshot,'all original line vertices remain available for G1 fallback');

let acceptedCalls=0;
const reference=fitSurfaceArcs([paths[0]],p,origin,{violation(){acceptedCalls++;return -1e-5;}},limits);
assert.ok(reference.pathArcs[0].length>0&&acceptedCalls>0,'fixture genuinely creates certified arcs');
let partialCalls=0,stoppedAtY=null;
const partial=fitSurfaceArcs(paths,p,origin,{violation(a){partialCalls++;if(a[1]>1){stoppedAtY=a[1];throw exhausted();}return -1e-5;}},limits);
assert.deepEqual(partial.pathArcs[0],reference.pathArcs[0],'earlier fully accepted rows retain their certified arcs');
assert.deepEqual(partial.pathArcs.slice(1),[[],[]],'the interrupted row and all remaining rows fall back to G1');
assert.equal(partialCalls,acceptedCalls+1);assert.equal(stoppedAtY,2);assert.equal(partial.stats.budgetExhausted,true);assert.equal(partial.stats.arcs,reference.stats.arcs);assert.equal(JSON.stringify(paths),snapshot);

// Only the dedicated optimization-budget signal is recoverable. Similar text
// and unrelated error codes must remain visible rather than hiding defects.
const ambiguous=new Error('Resolução por tolerância excedeu o limite geométrico.');
assert.throws(()=>fitSurfaceArcs(paths,p,origin,{violation(){throw ambiguous;}},limits),error=>error===ambiguous);
const unrelated=Object.assign(new RangeError('Invalid geometry state'),{code:'OTHER_GEOMETRY_FAILURE'});
assert.throws(()=>fitSurfaceArcs(paths,p,origin,{violation(){throw unrelated;}},limits),error=>error===unrelated);
assert.equal(JSON.stringify(paths),snapshot);
console.log('PASS: optional surface-arc budget falls back to unchanged G1 rows, stops further certificate work, preserves prior certified arcs and propagates unrelated errors.');
