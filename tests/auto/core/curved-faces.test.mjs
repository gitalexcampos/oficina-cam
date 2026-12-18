import assert from 'node:assert/strict';
import {curvedFace} from '../../../src/geometry/curved-faces.js';
import {faceOutline} from '../../../src/cam/2d/area.js';
import {createSelectionGeometry} from '../../../src/geometry/selection-geometry.js';

const triangle=(a,b,c)=>[...a,...b,...c];
const quad=(a,b,c,d)=>[triangle(a,b,c),triangle(a,c,d)];
const reversed=t=>[...t.slice(0,3),...t.slice(6,9),...t.slice(3,6)];
function cylinder(x=10,segments=36){
 const triangles=[],ring=Array.from({length:segments},(_,i)=>{const a=i*2*Math.PI/segments;return [x+8*Math.cos(a),-10+8*Math.sin(a)];}),point=(i,y)=>[ring[i%segments][0],y,ring[i%segments][1]];
 for(let i=0;i<segments;i++)triangles.push(...quad(point(i,0),point(i+1,0),point(i+1,12),point(i,12)));
 const sideCount=triangles.length;
 for(let i=0;i<segments;i++)triangles.push(triangle([x,0,-10],point(i+1,0),point(i,0)),triangle([x,12,-10],point(i,12),point(i+1,12)));
 return {size:[x+8,12,18],triangles,sideCount};
}
const tube=cylinder(),side=Array.from({length:tube.sideCount},(_,i)=>i);
assert.deepEqual(curvedFace(tube,0),side,'follow a full 360-degree smooth surface, not only facets near the seed normal');
assert.deepEqual(curvedFace(tube,34),side,'result is independent of the seed on the same patch');
assert.deepEqual(curvedFace(tube,0,{angleDegrees:5}),[0,1],'small angle stops at each curved strip but keeps its planar diagonal');
assert.equal(faceOutline(tube,side).edges.length,72,'only two rim loops remain, without tessellation diagonals');
const scrambled={...tube,triangles:tube.triangles.map((t,i)=>i%3===0?reversed(t):t)};
assert.deepEqual(curvedFace(scrambled,0),side,'mixed winding does not split a smooth surface or admit its caps');
assert.deepEqual(curvedFace({...tube,triangles:tube.triangles.map(reversed)},0),side,'global winding does not change a patch');
assert.throws(()=>curvedFace(tube,tube.sideCount),/projeção XY/,'a vertical cap alone has no machinable XY area');

const second=cylinder(35),multiple={size:[43,12,18],triangles:[...tube.triangles,...second.triangles]},firstGroup=curvedFace(multiple,0),secondGroup=curvedFace(multiple,tube.triangles.length);
assert.deepEqual(firstGroup,side,'disconnected curved faces stay separate');
assert.deepEqual(secondGroup,side.map(i=>i+tube.triangles.length));
const selection=createSelectionGeometry(multiple,{areaMode:'faces',areaFaces:[...firstGroup,...secondGroup]});
for(const x of [5,10,15,30,35,40])assert(selection.query(x,6).distance>0,'both selected curved faces contribute their exact XY projection');
for(const x of [0,20,22,25,45])assert(selection.query(x,6).distance<0,'union must not bridge the gap or include exterior material');
assert(selection.segmentClearance([10,6],[35,6])<=0,'a cutting link cannot bridge two selected faces through the excluded gap');

const flat={triangles:quad([0,0,0],[2,0,0],[2,2,0],[0,2,0])};
assert.deepEqual(curvedFace(flat,0),[0,1]);
const touched={triangles:[...flat.triangles,...quad([2,2,0],[4,2,0],[4,4,0],[2,4,0])]};
assert.deepEqual(curvedFace(touched,0),[0,1],'touching at one vertex is not an edge-connected face');
const slit={triangles:[...flat.triangles,...quad([2.0000001,0,0],[4,0,0],[4,2,0],[2.0000001,2,0])]};
assert.deepEqual(curvedFace(slit,0),[0,1],'do not weld a narrow physical gap by coordinate rounding');

const a=[0,0,0],b=[2,0,0],one=triangle(a,b,[1,1,0]),two=triangle(b,a,[1,-1,0]),three=triangle(a,b,[1,0,1]);
for(const triangles of [[one,two,three],[one,three,two],[three,one,two]]){
 const seed=triangles.indexOf(one);
 assert.deepEqual(curvedFace({triangles},seed),[seed],'non-manifold edges are barriers regardless of facet order');
}
const folded={triangles:[one,triangle(b,a,[1,1,.01])]};
assert.deepEqual(curvedFace(folded,0),[0],'a nearly folded-back surface must not be mistaken for tangent by abs(dot)');
const degenerate={triangles:[one,triangle(a,b,[1,0,0]),two]};
assert.deepEqual(curvedFace(degenerate,0),[0],'collapsed non-manifold facets do not bridge regions');
assert.throws(()=>curvedFace(degenerate,1),/degenerado/);

// A vertical seed is valid if its smooth component has projected area.
const verticalSeed={triangles:[...quad([0,0,0],[0,2,0],[0,2,2],[0,0,2]),...quad([0,0,2],[0,2,2],[.2,2,4],[.2,0,4])]};
assert.deepEqual(curvedFace(verticalSeed,0),[0,1,2,3]);
assert.throws(()=>curvedFace({triangles:verticalSeed.triangles.slice(0,2)},0),/projeção XY/);

const returned=curvedFace(flat,0);returned.pop();assert.deepEqual(curvedFace(flat,0),[0,1],'selection arrays do not expose cached state');
flat.triangles=[flat.triangles[0]];assert.deepEqual(curvedFace(flat,0),[0],'replacing a model triangle array invalidates its topology cache');
for(const angleDegrees of [0,61,NaN,Infinity,'20'])assert.throws(()=>curvedFace(tube,0,{angleDegrees}),/ângulo/);
for(const seed of [-1,1.5,tube.triangles.length,NaN])assert.throws(()=>curvedFace(tube,seed),/válida/);
for(const model of [null,{}, {triangles:[]}, {triangles:[[0,0,0,1,0,0,1,1,NaN]]}, {triangles:[[0,0,0]]}])assert.throws(()=>curvedFace(model,0));
console.log('PASS: curved edge-connected selection, angular boundaries, winding correction, non-manifold barriers, disconnected multi-face XY union, exact gaps, vertical seed handling and cached topology.');
