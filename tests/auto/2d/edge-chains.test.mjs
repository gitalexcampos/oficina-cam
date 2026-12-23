import test from 'node:test';
import assert from 'node:assert/strict';
import {chainSelectedEdges} from '../../../src/cam/2d/edge-chains.js';

const line=(id,a,b,extra={})=>({id,points:[a,b],closed:false,...extra});
const a=[0,0],b=[10,0],c=[10,10],d=[0,10];

test('grow both ends of an out-of-order stroke, retaining selection order and the first direction',()=>{
 const edges=[line('bc',b,c,{z:-2}),line('other',[40,0],[41,1]),
  line('dc',d,c,{z:-2}),line('ba',b,a,{z:-2})];
 const copy=structuredClone(edges),chains=chainSelectedEdges(edges);
 assert.deepEqual(edges,copy);
 assert.deepEqual(chains.map(q=>q.id),['bc','other']);
 assert.deepEqual(chains[0].points,[a,b,c,d]);
 assert.equal(chains[0].closed,false);
 assert.equal(chains[0].z,-2);
 assert.deepEqual(chains[0].members,[
  {id:'ba',reversed:true,from:0,to:1},{id:'bc',reversed:false,from:1,to:2},
  {id:'dc',reversed:true,from:2,to:3}]);
 assert.deepEqual(chainSelectedEdges(edges),chains);
});

test('sampled arcs and compound strokes keep their chords, source metadata and inclusive ranges',()=>{
 const arc={center:[10,5],radius:5,sweep:-Math.PI},samples=[c,[13,9],[15,5],[13,1],b];
 const edges=[line(0,a,b),{id:1,points:samples,closed:false,arc},
  {id:'tail',points:[c,d,[-5,11]],closed:false}];
 const [chain]=chainSelectedEdges(edges);
 assert.deepEqual(chain.points,[a,...samples.slice().reverse(),d,[-5,11]]);
 assert.equal(chain.arc,undefined);
 assert.deepEqual(chain.members,[{id:0,reversed:false,from:0,to:1},
  {id:1,reversed:true,from:1,to:5,arc},{id:'tail',reversed:false,from:5,to:7}]);
 assert.deepEqual(samples,[c,[13,9],[15,5],[13,1],b]);
});

test('only roundoff can disappear at a join, and explicit Z planes remain separate',()=>{
 const arcEnd=[10+Math.cos(1.5*Math.PI)*5,0];
 const [chain]=chainSelectedEdges([line(1,a,b),line(2,arcEnd,c)]);
 assert.deepEqual(chain.points,[a,b,c]);
 const arc={center:[0,100],radius:100,sweep:Math.PI/2};
 const row=[[100*Math.cos(1.5*Math.PI),0],[60,20],[100,100]];
 const joined=chainSelectedEdges([line(1,[-10,0],a),{id:2,closed:false,points:row,arc}]);
 assert.deepEqual(joined[0].points,[[-10,0],a,[60,20],[100,100]]);
 for(const gap of [1e-11,1e-7,.0001,.005]){
  const split=chainSelectedEdges([line(1,a,b),line(2,[10+gap,0],c)]);
  assert.equal(split.length,2);
  assert.deepEqual(split[1].points[0],[10+gap,0]);
 }
 const rows=chainSelectedEdges([line(1,a,b,{z:0}),line(2,b,c,{z:-.00001}),line(3,b,c),line(4,b,c,{z:0})]);
 assert.deepEqual(rows.map(q=>q.points),[[a,b,c],[b,c],[b,c]]);
});

test('closed paths and analytic circles stay independent, including when a line touches a vertex',()=>{
 const loop={id:'rim',closed:true,points:[a,b,c,d,a],side:'outside'};
 const circle={id:'hole',closed:true,circle:{center:[5,5],radius:2},side:'inside'};
 const result=chainSelectedEdges([loop,line(1,a,[-3,1]),circle]);
 assert.equal(result.length,3);
 assert.deepEqual(result[0],{...loop,members:[{id:'rim',reversed:false,from:0,to:4}]});
 assert.deepEqual(result[2],{...circle,members:[{id:'hole',reversed:false,from:0,to:0}]});
 assert.throws(()=>chainSelectedEdges([circle,{...circle,id:4}]),/distintas/);
 assert.throws(()=>chainSelectedEdges([loop,{...loop,id:5,points:[d,c,b,a]}]),/distintas/);
});

test('resolve sides relative to original traversal, then to loop winding when a chain closes',()=>{
 const stroke=[line(0,a,b,{side:'auto'}),line(1,c,b,{side:'right'})];
 assert.equal(chainSelectedEdges(stroke)[0].side,'left');
 assert.equal(chainSelectedEdges([line(0,a,b,{side:'auto'})])[0].side,'auto');
 const loop=[...stroke,line(2,d,a,{side:'inside'}),line(3,c,d,{side:'left'})];
 const [ccw]=chainSelectedEdges(loop);
 assert.equal(ccw.closed,true);
 assert.deepEqual(ccw.points,[a,b,c,d,a]);
 assert.equal(ccw.side,'inside');
 const [cw]=chainSelectedEdges([loop[1],loop[0],loop[3],loop[2]]);
 assert.deepEqual(cw.points,[c,b,a,d,c]);
 assert.equal(cw.side,'inside');
 assert.equal(chainSelectedEdges([line(1,a,b,{side:'right'}),line(2,b,c),line(3,a,c)])[0].side,'outside');
 assert.throws(()=>chainSelectedEdges([line(1,a,b,{side:'left'}),line(2,c,b,{side:'left'})]),/lado/);
 assert.throws(()=>chainSelectedEdges([line(1,a,b,{side:'inside'})]),/lado/);
 assert.throws(()=>chainSelectedEdges([...stroke,line(3,c,a,{side:'outside'})]),/lado/);
});

test('reject duplicate identities, retraced segments, ambiguous junctions and invalid geometry',()=>{
 assert.throws(()=>chainSelectedEdges([line('a',a,b),line('a',b,c)]),/distintas/);
 assert.throws(()=>chainSelectedEdges([line(1,a,b),line(2,b,a)]),/distintas/);
 assert.throws(()=>chainSelectedEdges([line(1,a,b),line(2,[10+2e-15,0],a)]),/distintas/);
 assert.throws(()=>chainSelectedEdges([{points:[a,b,c],closed:false},line(3,c,b)]),/distintas/);
 assert.throws(()=>chainSelectedEdges([line(1,a,b),line(2,b,c),line(3,b,d)]),/ramificações/);
 assert.throws(()=>chainSelectedEdges([{points:[a,b,c],closed:false},line(3,b,d)]),/ramificações/);
 for(const edge of [line(1,a,a),line(1,a,[NaN,0]),line(1,a,b,{z:Infinity}),{closed:false,points:[a]}]){
  assert.throws(()=>chainSelectedEdges([edge]),/horizontais/);
 }
 assert.deepEqual(chainSelectedEdges([]),[]);
});
