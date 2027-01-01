// @ts-check
// Raw editor requests only. No paths, samples, certificate or clearance values
// from the reference enter the Rust geometry build.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {runInNewContext} from 'node:vm';
import {generate} from '../../src/cam/engine.js';
import {createSurfaceOracle} from '../../src/cam/3d/surface-resolution.js';
import {resolveProfileGeometry} from '../../src/cam/2d/profile-2d.js';
import {cutterProfile,planarCutRadius} from '../../src/tools/cutter.js';
import {updateSetupParameters} from '../../src/projects/setup-update.js';
import {cases} from './f5/surface.mjs';
import {cases as pairs} from './f5/profile-extra.mjs';
import {measure} from './f5-reference/capture.mjs';

const base='fe9df17bdc9875d3366f924650b79fb10d4da0c5';
const entry='a24fa3beea5ee76beb27c8740373155c83fd126d';
const docs='docs/migracao-rust/inventario/fe9df17';
function guard(){
 execFileSync('git',['diff','--quiet',base,'--','src','tests/fixtures','tests/helpers']);
 execFileSync('git',['diff','--quiet',entry,'--','tests/parity/f5','tests/parity/f5-reference','cam-core','native/src',
  'native/ui/src','native/project/src/machining/planar','native/project/src/machining/editor.rs',
  'native/project/src/machining/surface/raster.rs',docs+'/F5-*-DADOS.json',
  ':(exclude)native/project/src/machining/planar/selection_rings.rs']);
}
guard();
const sha=()=>createHash('sha256');
const hash=value=>sha().update(JSON.stringify(value)).digest('hex');
const data=name=>JSON.parse(readFileSync(docs+'/F5-'+name+'-DADOS.json','utf8'));
const prior=data('CONSULTAS');
const pending=data('PAINEIS').pending;
const examples='native/ui/target/debug/examples/';
async function init(folder,moduleName){
 const root=resolve('artifacts/131/selection-geometry-'+folder,moduleName);
 const api=await import(pathToFileURL(root+'.js').href);
 api.initSync({module:readFileSync(root+'_bg.wasm')});
 return api;
}
const geometry=await init('04','selection_geometry_web');
const editor=await init('01','machining_web');
function native(name,raw){
 return JSON.parse(execFileSync(examples+name+'.exe',{input:raw+'\n',encoding:'utf8'}));
}
function both(input,mode){
 const raw=JSON.stringify({...input,geometry:mode});
 const actual=native('selection_geometry',raw);
 assert.deepEqual(JSON.parse(geometry.inspect(raw)),actual,mode+' WASM vs Windows');
 return actual;
}
function rawDoubles(values){
 const buf=Buffer.alloc(values.length*8);
 values.forEach((v,i)=>{
  assert(Number.isFinite(v));
  buf.writeDoubleLE(v,i*8);
 });
 return buf;
}
function frozen(path,start,end,expr){
 const source=readFileSync('src/cam/'+path,'utf8').replaceAll('\r\n','\n');
 const a=source.indexOf('function '+start+'(');
 const b=source.indexOf('function '+end+'(',a);
 assert(a>0&&b>a);
 return runInNewContext(source.slice(a,b)+'\n'+expr);
}
const facet=frozen('3d/surface-resolution.js','surfaceToolSupport','surfaceInside','surfaceFacet');
const shape=frozen('adaptive/adaptive-geometry.js','clipAbove','boxDistanceSquared','(t,z)=>primitive(clipAbove(t,z))');
const buildIndex=frozen('adaptive/adaptive-geometry.js','buildIndex','rustProjection','buildIndex');
const sample=frozen('2d/profile-2d.js','profileCirclePoints','profileRefinementStats','profileCirclePoints');

// Compare the two first-pass radial shapes independently, before the JS
// neighbor check. This includes geometry the reference may never visit.
const selected=pairs();
const observations=data('PARES').observations;
const outer=[];
let chords=0;
for(const {id,sha256,sampledEdges,rust} of observations){
 const original=selected.find(s=>s.id===id);
 assert.equal(hash(original),sha256);
 const {input}=original;
 const {model,p}=input;
 const raw=JSON.stringify(input);
 assert.equal(rust,'unsupported planar context');
 assert.deepEqual(native('machining',raw),{error:rust});
 assert.throws(()=>editor.calculate(raw,0),e=>e===rust);
 const {profiles}=resolveProfileGeometry(model,p);
 const compensation=planarCutRadius(p,-3)+p.allowance+p.profileWidth;
 const result=both(input,'outer-rings');
 assert.equal(result.length,2);
 for(const [i,{circle}] of profiles.entries()){
  const radius=circle.radius+(compensation+.004);
  const points=sample({center:circle.center,radius});
  assert.equal(result[i].id,p.dxfProfileIds[i]);
  const shape=result[i].shape;
  assert.equal(shape.radius,radius);
  assert.equal(shape.edges,sampledEdges[i]);
  assert.equal(shape.edges,points.length-1);
  assert.equal(shape.ordered,sha().update(rawDoubles(points.flat())).digest('hex'),id);
  chords+=shape.edges;
 }
 const reversed={model,p:{...p,dxfProfileIds:p.dxfProfileIds.toReversed()}};
 assert.deepEqual(both(reversed,'outer-rings'),result.toReversed());
 outer.push(result);
}
assert.deepEqual([outer.length,chords],[19,6086]);
const pair=selected.find(r=>r.id===observations[0].id).input;
for(const patch of [{diameter:0},{allowance:-1},{profileWidth:-1},{tool:'ball'},{profilePassMode:'vertical'}]){
 assert.equal(both({...pair,p:{...pair.p,...patch}},'outer-rings'),null);
}

function coefficients(faces){
 const planes=sha();
 for(const {det,plane} of faces){
  const values=[det];
  if(plane){
   const {gx,gy,c,roundoff,support:{dx,dy,height,offset}}=plane;
   values.push(gx,gy,c,roundoff,dx,dy,height,offset);
  }
  planes.update(Buffer.from([values.length])).update(rawDoubles(values));
 }
 return planes.digest('hex');
}

// Geometric counts alone do not identify certified intervals. Count undirected
// 3D source edges, independent of minimization, rounding or affine deduplication.
function predict(faces,rows,radius){
 const strips=sha();
 const counts=[];
 let nearby=0;
 let edges=0;
 const reach=radius+1e-9;
 for(const {input:[x,,,,cross]} of rows){
  const axis=x?1:0;
  const along=1-axis;
  strips.update(rawDoubles([cross]));
  const distinct=new Set();
  let spans=0;
  for(const {vertices,plane} of faces){
   const coords=vertices.map(v=>v[axis]);
   const lo=Math.min(...coords);
   const hi=Math.max(...coords);
   let mask=0;
   if(lo<=cross+reach&&hi>=cross-reach){
    nearby++;
    mask=1;
    if(plane){
     const at=cross+(x?plane.support.dy:plane.support.dx);
     if(at>=lo&&at<=hi)spans++;
    }
    vertices.forEach((a,i)=>{
     const b=vertices[(i+1)%3];
     if(Math.abs(a[axis]-b[axis])>1e-12||a[along]===b[along]||Math.abs(a[axis]-cross)>reach)return;
     mask|=2<<i;
     edges++;
     distinct.add(JSON.stringify([a,b].sort()));
    });
   }
   strips.update(Buffer.from([mask]));
  }
  counts.push([spans,distinct.size]);
 }
 return {nearby,edges,counts,strips:strips.digest('hex')};
}
function compare(input,rows){
 const {model,p}=input.request;
 const profile=cutterProfile(p);
 const faces=model.triangles.map(t=>facet(t,p,profile));
 const actual=both(input,'facet-inputs');
 assert.deepEqual(actual,{planar:faces.filter(f=>f.plane).length,planes:coefficients(faces),...predict(faces,rows,profile.radius)});
 const oracle=measure(true,()=>createSurfaceOracle(model,p)).result;
 const intervals=rows.map(({input:[x,,,,cross]})=>oracle.rowCertificates(!!x,cross).length);
 const forecast=actual.counts.map(([planes,edges])=>1+planes+edges);
 return {input,rows,faces,radius:profile.radius,actual,forecast,intervals};
}

function clipped(model,cutoff){
 const digest=sha();
 const sizes=[0,0,0,0,0];
 const shapes=[];
 for(const [id,t] of model.triangles.entries()){
  const active=Math.max(t[2],t[5],t[8])>cutoff+1e-9;
  const face=active?shape(t,cutoff):null;
  const n=face?.vertices.length??0;
  sizes[n]++;
  digest.update(Buffer.from([n]));
  if(face){
   digest.update(rawDoubles([...face.vertices.flat(),face.area2]));
   shapes.push({...face,id});
  }
 }
 const order=sha();
 const stats={indexNodes:0,indexLeaves:0};
 function visit(node){
  if(!node)return;
  order.update(rawDoubles([node.minX,node.minY,node.maxX,node.maxY]));
  order.update(Buffer.from([node.shapes?.length??0]));
  if(node.shapes){
   const ids=Buffer.alloc(node.shapes.length*4);
   node.shapes.forEach(({id},i)=>ids.writeUInt32LE(id,4*i));
   order.update(ids);
  }else{
   visit(node.left);
   visit(node.right);
  }
 }
 visit(buildIndex(shapes,stats));
 return {sizes,ordered:digest.digest('hex'),nodes:stats.indexNodes,leaves:stats.indexLeaves,index:order.digest('hex')};
}

const sources=cases();
const reports=new Map();
const layers=[];
const floorChecks=[];
const sum=list=>list.reduce((a,b)=>a+b,0);
for(const {id,sha256,error} of pending){
 const rough=id.startsWith('surface-rough-');
 const request=sources.find(r=>r.id===(rough?id:'surface-slot-one-adaptive-true')).input;
 const setup=id.endsWith('-2')
  ?{originRef:'custom',originX:.2512,originY:-.6472,originZ:'custom',originZValue:.1265}
  :{marginX:.127,marginY:.419};
 const input=rough?{probe:'editor',request,number:3,id:6}:{probe:'editor',request,number:362,setup};
 const p=rough?{...request.p,meshMode:'adaptive',pathControl:'continuous'}:updateSetupParameters(request.p,setup);
 const {calls,result}=measure(false,()=>generate(structuredClone(request.model),structuredClone(p)));
 const {paths,origin,limits}=result;
 const expected=rough?{paths,origin,limits}:{id:1,number:362,operation:p.operation,paths,limits,origin,stale:false,eligible:false};
 assert.equal(hash({id,input,expected}),sha256,id);
 // The ordinary build receives the original editor request with no test selector.
 const raw=JSON.stringify(input);
 assert.equal(error,'UNSUPPORTED_OPERATION');
 assert.deepEqual(native('machining',raw),{error});
 assert.throws(()=>editor.calculate(raw,0),e=>e===error);
 if(rough){
  const rows=calls.filter(c=>c.name==='parallel_row');
  const r=compare(input,rows);
  const {counts}=prior.rough.find(s=>s.id===id);
  assert.equal(r.actual.nearby,counts.facets);
  assert.equal(sum(r.intervals),counts.intervals);
  assert.deepEqual(r.forecast,r.intervals,id+' per row');
  reports.set(id.replace('surface-rough-',''),r);
 }else{
  assert.equal(both(input,'facet-inputs'),null);
  const report=both(input,'layer-shapes');
  const saved=prior.adaptive.find(s=>s.id===id);
  const levels=report.levels;
  assert.equal(levels.length,2);
  for(const [i,{z,cutoff,shapes}] of levels.entries()){
   assert.equal(z,saved.levels[i].z);
   assert.equal(cutoff,saved.levels[i].cutoff);
   assert.deepEqual(shapes,clipped(request.model,cutoff));
   assert.equal(sum(shapes.sizes.slice(1)),saved.levels[i].active);
   layers.push({id,z,cutoff,shapes});
  }
  if(levels[1].cutoff===-3){
   // Vary only the heights of a new horizontal triangle in a copy of the
   // input. No cut height or other value is injected into the Rust probe.
   for(const h of [-3,-3+.5e-9,-3+1e-9,-3+2e-9]){
    const t=[1,1,h, 2,1,h, 1,2,h];
    const model={...request.model,triangles:[...request.model.triangles,t]};
    const edited=both({...input,request:{...request,model}},'layer-shapes');
    const bottom=edited.levels[1];
    assert.equal(bottom.cutoff,-3);
    assert.deepEqual(bottom.shapes,clipped(model,-3));
    floorChecks.push(bottom.candidates);
   }
  }
 }
}
assert.equal(reports.size,12);
assert.equal(layers.length,4);
assert.deepEqual(floorChecks,[34,34,34,35]);

const results=[];
for(const key of ['x+','y+','x-','y-']){
 const ball=reports.get(key+'ball');
 const cone=reports.get(key+'tapered-ball');
 const flat=reports.get(key+'flat');
 assert.equal(ball.actual.planes,cone.actual.planes);
 assert.notEqual(flat.actual.planes,cone.actual.planes);
 assert.deepEqual(ball.rows,cone.rows);
 for(const [source,other] of [[ball,cone],[cone,ball]]){
  const swapped=predict(source.faces,source.rows,other.radius);
  assert.equal(swapped.strips,other.actual.strips);
  assert.deepEqual(swapped.counts,other.actual.counts);
 }
 const byEdge=r=>sum(r.actual.counts.map(c=>c[1]));
 const byPlane=r=>sum(r.actual.counts.map(c=>c[0]));
 assert.equal(byPlane(ball),byPlane(cone));
 results.push({key,edges:[byEdge(ball),byEdge(cone)],intervals:[sum(ball.intervals),sum(cone.intervals)]});
}

const ball=reports.get('x+ball');
const cone=reports.get('x+tapered-ball');
assert.equal(both(ball.input,'layer-shapes'),null);
function variant(source,triangles,patch={}){
 const {request,...editor}=source.input;
 const model={...request.model,triangles};
 return {...editor,request:{model,p:{...request.p,...patch}}};
}
const source=cone.input.request.model.triangles;
const angle=compare(variant(cone,source,{taperAngle:7}),cone.rows);
assert.equal(angle.actual.planes,cone.actual.planes);
assert.notEqual(angle.actual.strips,cone.actual.strips);
const controls=[];
for(const slope of [1.75,16]){
 for(const axis of [0,1]){
  const width=2/slope;
  const t=[0,0,-3, width,0,axis?-3:-1, 0,width,axis?-1:-3];
  const model=[t,[...t.slice(0,3),...t.slice(6),...t.slice(3,6)]];
  const a=compare(variant(ball,model),ball.rows);
  const b=compare(variant(cone,model),cone.rows);
  assert.equal(a.actual.planes===b.actual.planes,slope===1.75);
  controls.push([a.actual,b.actual]);
 }
}
// Distinct parallel edges can give the same JS interval. The projected count
// must fail on this negative control and must never authorize a toolpath.
const center=ball.rows.find(({input})=>input[4]>5&&input[4]<7).input[4];
const symmetric=[-.5,.5].map(d=>[center+d,0,-4, center+d,8,-4, center,4,-4]);
const mirror=compare(variant(ball,symmetric),ball.rows);
const index=ball.rows.findIndex(({input})=>input[4]===center);
assert.equal(mirror.forecast[index],mirror.intervals[index]+1);
for(const invalid of [[],[...source,...source],[[0,0,1]],[...source,Array(9).fill(null)]]){
 assert.equal(both(variant(cone,invalid),'facet-inputs'),null);
}
guard();
const original=[...reports.values()].map(r=>r.actual);
const totals={rows:sum(original.map(r=>r.counts.length)),nearby:sum(original.map(r=>r.nearby)),
 intervals:sum([...reports.values()].map(r=>sum(r.intervals))),shapes:sum(layers.map(l=>sum(l.shapes.sizes.slice(1))))};
assert.deepEqual(totals,{rows:222,nearby:924,intervals:1130,shapes:136});
console.log({outer:hash(outer),chords,results:JSON.stringify(results),totals,floorChecks,
 negative:[mirror.forecast[index],mirror.intervals[index]],
 original:hash(original),controls:hash([controls,angle.actual,mirror.actual]),layers:hash(layers),
 sizes:layers.map(l=>l.shapes.sizes),trees:layers.map(l=>[l.shapes.nodes,l.shapes.leaves]),blockedInEditor:pending.length+outer.length});
