import assert from 'node:assert/strict';
import {createAdaptiveGeometry} from '../../../src/cam/adaptive/adaptive-geometry.js';

const p={operation:'adaptive3d',adaptiveEngagement:true,meshMode:'adaptive',meshTolerance:.1,allowance:.2};
function pair(triangles){
 const model={size:[100,100,12],triangles},snapshot=structuredClone(model);
 const previous=process.env.OFICINA_GEOMETRY_JS;
 try{
  process.env.OFICINA_GEOMETRY_JS='1';
  const js=createAdaptiveGeometry(model,p);
  delete process.env.OFICINA_GEOMETRY_JS;
  const rust=createAdaptiveGeometry(model,p);
  const verify=()=>{
   assert.deepEqual(rust.stats,js.stats,'BVH shape, traversal budget and cache accounting');
   assert.deepEqual(model,snapshot,'Do not mutate source geometry');
  };
  return {js,rust,verify,level(z){
   const a=js.level(z),b=rust.level(z);
   assert.ok(!a.kernel&&b.kernel,'Compare reference JS and an actual Wasm level');
   assert.ok(!Object.keys(b).includes('kernel'),'Wasm state must stay out of project data');
   assert.equal(b.cutoff,a.cutoff);
   assert.equal(b.primitiveCount,a.primitiveCount);
   assert.equal(js.level(z),a);
   assert.equal(rust.level(z),b);
   verify();
   return {query(x,y){
    const actual=b.query(x,y);
    assert.deepEqual(actual,a.query(x,y),JSON.stringify({z,x,y}));
    return actual;
   },segment(from,to){
    const actual=b.segmentClearance(from,to);
    assert.equal(actual,a.segmentClearance(from,to),JSON.stringify({z,from,to}));
    return actual;
   }};
  }};
 }finally{
  if(previous===undefined)delete process.env.OFICINA_GEOMETRY_JS;
  else process.env.OFICINA_GEOMETRY_JS=previous;
 }
}

// Vertical facets collapse to a segment or point. A horizontal floor is
// excluded at equality, and a sloping facet clips to a quadrilateral.
{
 const g=pair([[5,0,-10,5,10,-10,5,5,0],[20,3,-10,20,3,0,20,3,-2],
  [30,0,0,40,0,0,30,10,-10],[50,0,-5,60,0,-5,50,10,-5]]);
 const empty=g.level(1);
 assert.deepEqual(empty.query(0,0),{distance:Infinity,nearest:null});
 assert.equal(empty.segment([0,0],[100,100]),Infinity);
 const wall=g.level(-4.798);
 assert.deepEqual(wall.query(7,5),{distance:2,nearest:[5,5]});
 assert.deepEqual(wall.query(23,7),{distance:5,nearest:[20,3]});
 assert.deepEqual(wall.query(32,7),{distance:2,nearest:[32,5]});
 assert.equal(wall.segment([0,5],[10,5]),0);
 assert.equal(wall.segment([5,2.5],[5,2.5]),0);
 assert.equal(wall.segment([5,1],[5,3]),0);
 for(const dy of [-1e-10,0,1e-10])wall.segment([29,5+dy],[41,5+dy]);
 const deeper=g.level(-4.798000002);
 assert.equal(deeper.query(51,1).distance,0);
 // Fine layers may still query a previous projection after a new build.
 assert.ok(wall.query(51,1).distance>0);
 assert.equal(empty.segment([0,0],[100,100]),Infinity);
 assert.throws(()=>wall.query(NaN,0),/Ponto/);
 assert.throws(()=>wall.segment([0,0],[Infinity,0]),/Segmento/);
 for(const engine of [g.js,g.rust])assert.throws(()=>engine.level(NaN),/Altura/);
 g.verify();
}

// Ties across leaves must keep the same witness, including identical
// sort keys. Returning another equidistant point changes contour refinement.
{
 const g=pair(Array.from({length:32},(_,i)=>{
  const x=i%2?2:4;
  return [x,1,0,x,3,-1,x,2,-2];
 }));
 const l=g.level(-3);
 assert.deepEqual(l.query(3,2),{distance:1,nearest:[4,2]});
 assert.equal(l.segment([3,1],[3,3]),1);
 g.verify();
}

let seed=19521;
const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
const xy=()=>[random()*110-5,random()*110-5];
const facets=Array.from({length:219},()=>{
 const x=random()*90,y=random()*90;
 return Array.from({length:3},()=>[x+random()*10,y+random()*10,-random()*12]).flat();
});
const scene=pair(facets);
for(const z of [-.5,-4.1,-9.8,-2.7]){
 const level=scene.level(z);
 for(let i=0;i<200;i++){
  const a=xy(),b=i%10?xy():a;
  level.query(...a);
  level.segment(a,b);
  level.segment(b,a);
 }
 scene.verify();
}

// Hybrid safety requests only a yes/no answer. Compare its fast rejection
// against the full JS minimum at equality and on both sides of contact.
{
 const {js,rust}=pair(facets);
 const a=js.level(-5),b=rust.level(-5);
 for(let i=0;i<700;i++){
  const from=xy(),to=i%7?xy():from;
  assert.equal(b.distanceAt(...from),a.query(...from).distance);
  const distance=a.segmentClearance(from,to);
  for(const required of [8.204,0,distance,distance-1e-12,distance+1e-12])
   assert.equal(b.collides(from,to,required),distance<required);
 }
 assert.equal(b.collides([-10,0],[110,0],Infinity),true);
 assert.throws(()=>b.collides([NaN,0],[1,1],2),/Segmento/);
}

// At maximum model span, reconstructing the short residual from t = 1
// can round it below the distance between the bounding boxes.
{
 const {js,rust}=pair([[0,0,0,0,1,0,0,0,-1]]);
 const a=js.level(-2),b=rust.level(-2),from=[3000,0],to=[.129000000000066,0];
 assert.ok(a.segmentClearance(from,to)<.129);
 assert.equal(b.collides(from,to,.129),true);
 assert.equal(b.collides([.129,0],[.129,1],.129),false);
}

// Keep a single primitive budget across levels and fail closed. Coincident
// faces exercise the staging buffer and growth of the Wasm index.
{
 const face=[0,0,0,10,0,0,0,10,0];
 const {rust}=pair(Array(2049).fill(face));
 const first=rust.level(-1),second=rust.level(-2);
 assert.equal(second.primitiveCount,2049);
 rust.stats.primitiveChecks=249999999;
 assert.equal(first.distanceAt(1,1),0);
 assert.equal(rust.stats.primitiveChecks,250000000);
 assert.throws(()=>second.collides([-1,1],[11,1],1),/limite/);
 const huge=createAdaptiveGeometry({triangles:Array(200001).fill(face)},p);
 assert.throws(()=>huge.level(-1),/200 mil faces/);
 assert.equal(huge.level(1).primitiveCount,0);
}
console.log('PASS: JS/Wasm clipping, nearest witnesses, continuous collisions, retained levels, tangencies and BVH limits.');
