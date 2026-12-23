import test from 'node:test';
import assert from 'node:assert/strict';
import {connectedChamferLines,toggleChamferLines,pickChamferGeometry} from '../../../src/cam/2d/chamfer-picking.js';

const edge=(id,a,b,z=0)=>({id,a:[...a,z],b:[...b,z]});
const outline=[
 edge('S',[0,0],[40,0]),edge('E',[40,20],[40,0]),
 edge('N',[40,20],[0,20]),edge('W',[0,0],[0,20])
];
const separate=edge('X',[41,0],[55,0]);
const lower=edge('L',[0,0],[40,0],-1);
test('Chamfer picker expands only the clicked component at the original height',()=>{
 const pool=[...outline,separate,lower,edge('Y',[55,0],[58,3]),edge('Z',[55,0],[58,8])];
 const loop=connectedChamferLines(pool,outline[2],true);
 assert.deepEqual(new Set(loop),new Set(outline));
 assert.deepEqual(connectedChamferLines(pool,lower),[lower]);
 assert.throws(()=>connectedChamferLines(pool,separate),/ramifica/);
 assert.throws(()=>connectedChamferLines([...outline,edge('spur',[40,0],[60,0])],outline[1]),/ramifica/);
});
test('Open chains stay open and toggling a chain retains disconnected selections',()=>{
 const lines=[...outline.slice(0,3),edge('gap',[0,.00001],[0,20])];
 assert.throws(()=>connectedChamferLines(lines,outline[0],true),/aberta/);
 const branch=connectedChamferLines(lines,outline[0]);
 assert.equal(branch.length,4);
 const picked=toggleChamferLines([separate,outline[0]],branch,0);
 assert.equal(picked.length,5);
 assert.deepEqual(toggleChamferLines(picked,branch,0),[separate]);
 assert.throws(()=>toggleChamferLines(picked,[lower],0),/nível/);
 assert.equal(picked.length,5);
});

test('A rim vertex is one target for a whole loop but not for individual edges or distinct rims',()=>{
 const square=x=>[[x,0,0,x+10,0,0,x+10,10,0],[x,0,0,x+10,10,0,x,10,0]];
 const model={size:[21,10,5],triangles:[...square(0),...square(11)]};
 const pick=(x,y,mode)=>pickChamferGeometry(model,{},q=>q,x,y,mode);
 assert.equal(pick(0,0,'loop').lines.length,4);
 assert.equal(pick(0,0,'chain').lines.length,4);
 assert.throws(()=>pick(0,0,'edge'),/aresta/);
 assert.throws(()=>pick(10.5,5,'loop'),/aresta/);
});
