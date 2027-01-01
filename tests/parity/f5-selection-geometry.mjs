// @ts-check
// Raw selections only. JS and the normal editor are independent comparators.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {generate} from '../../src/cam/engine.js';
import {resolveProfileGeometry} from '../../src/cam/2d/profile-2d.js';
import {cases as pairs} from './f5/profile-extra.mjs';
import {cases as surfaces} from './f5/surface.mjs';
import {missing,observations} from './f5/stock-edit.mjs';
import {measure} from './f5-reference/capture.mjs';
import {inspect} from './f5/inspect-blocks.mjs';

const base='fe9df17bdc9875d3366f924650b79fb10d4da0c5';
const entry='fbc1fe28128e1b2cf1dff388834e77e2fa04b251';
const docs='docs/migracao-rust/inventario/fe9df17';
const data=name=>JSON.parse(readFileSync(docs+'/F5-'+name+'-DADOS.json','utf8'));
const digest=value=>createHash('sha256').update(value).digest('hex');
const hash=value=>digest(JSON.stringify(value));
const guard=()=>{
 execFileSync('git',['diff','--quiet',base,'--','src','tests/fixtures','tests/helpers']);
 execFileSync('git',['diff','--quiet',entry,'--','tests/parity/f5','tests/parity/f5-reference','cam-core','native/src',
  'native/ui/src','native/project/src/machining/planar/circle.rs','native/project/src/machining/planar/vertical.rs',
  'native/project/src/machining/editor.rs','native/project/src/machining/surface/raster.rs',docs+'/F5-*-DADOS.json']);
};
guard();
const directory=resolve('artifacts/131/selection-geometry-02');
const binding=resolve(directory,'selection_geometry_web.js');
const api=await import(pathToFileURL(binding).href);
api.initSync({module:readFileSync(resolve(directory,'selection_geometry_web_bg.wasm'))});
const exe='native/ui/target/debug/examples/selection_geometry.exe';
function both(input,label){
 const raw=JSON.stringify(input);
 const native=JSON.parse(execFileSync(exe,{input:raw+'\n',encoding:'utf8'}));
 const web=JSON.parse(api.inspect(raw));
 assert.deepEqual(web,native,label+' WASM vs Windows');
 return native;
}

// Include closure and signed zero, in original order, in the binary comparison.
function ordered(values){
 const buf=Buffer.alloc(8*values.length);
 values.forEach((value,i)=>{
  assert(Number.isFinite(value));
  buf.writeDoubleLE(value,i*8);
 });
 return digest(buf);
}
const profile=data('PREPARACAO').profile;
const saved=data('PAINEIS').pending;
const original=pairs();
assert.equal(hash(original),profile.sha256);
const selections=profile.pending.map(({id,sha256})=>{
 const source=original.find(item=>item.id===id);
 assert.equal(hash(source),sha256);
 const input=source.input;
 return {id,input,rings:both(input,id)};
});
const rough=surfaces().filter(item=>item.id.startsWith('surface-rough-')&&item.expected);
const rows=rough.map(({id,input:request})=>{
 const input={probe:'editor',request,number:3,id:6};
 return {id,input,report:both(input,id)};
});
const edits=(await observations()).filter(item=>missing.includes(item.id)).map(item=>{
 const {id,input}=item;
 assert.equal(hash(item),saved.find(r=>r.id===id).sha256);
 return {...item,report:both(input,id)};
});
assert.deepEqual([selections.length,rows.length,edits.length],[19,12,2]);
const fingerprint=hash([selections.map(s=>s.rings),rows.map(r=>r.report)]);
assert.equal(fingerprint,'bc9545ab53bec7e61863c20ef6c4f6a8084d80913ef469def8d301b723494cac');

function ring(points,center,radius){
 assert.deepEqual(points[0],points.at(-1));
 assert.deepEqual(points[0],[center[0]+radius,center[1]]);
 const distance=([x,y])=>Math.hypot(x-center[0],y-center[1]);
 const radialError=Math.max(...points.map(v=>Math.abs(distance(v)-radius)));
 const sagitta=Math.max(...points.slice(1).map(([x,y],i)=>radius-distance([(x+points[i][0])/2,(y+points[i][1])/2])));
 assert(sagitta<=.001);
 return {radius,edges:points.length-1,ordered:ordered(points.flat()),sagitta,radialError};
}
let originalEdges=0;
let selectedEdges=0;
let changed=0;
for(const {id,input,rings} of selections){
 const {model,p}=input;
 const source=resolveProfileGeometry(model,{...p,profileOffsetEnabled:false}).profiles;
 const resolved=resolveProfileGeometry(model,p).profiles;
 const expected=resolved.map(({circle,loop},i)=>({
  id:p.dxfProfileIds[i],center:circle.center,original:ring(source[i].loop,source[i].circle.center,source[i].circle.radius),
  target:ring(loop,circle.center,circle.radius)
 }));
 assert.deepEqual(rings,expected,id);
 for(const r of rings){
  originalEdges+=r.original.edges;
  selectedEdges+=r.target.edges;
  if(r.original.ordered!==r.target.ordered)changed++;
 }
 const reversed={model,p:{...p,dxfProfileIds:p.dxfProfileIds.toReversed()}};
 assert.deepEqual(both(reversed,id+' reversed'),rings.toReversed(),id+' reversed');
}
assert.equal(changed,2);

let bands=0;
let seeds=0;
const previous=data('CONSULTAS').rough;
for(const {id,input,report} of rows){
 const {model,p:source}=input.request;
 const p={...source,meshMode:'adaptive',pathControl:'continuous'};
 const {calls,result}=measure(false,()=>generate(structuredClone(model),structuredClone(p)));
 const {paths,origin,limits}=result;
 assert.equal(hash({id,input,expected:{paths,origin,limits}}),saved.find(s=>s.id===id).sha256,id);
 const prior=previous.find(r=>r.id===id);
 const startup=calls.filter(c=>c.name==='parallel_start').map(c=>c.input);
 assert.deepEqual(startup,[[6,prior.kind,...prior.tool]],id);
 assert.ok(report,id);
 assert.deepEqual(startup,[[report.faces,report.kind,...report.profile,report.base,report.guard]],id);
 const initial=[];
 for(const [pos,call] of calls.entries()){
  if(call.name!=='parallel_row')continue;
  const [x,y,u,v,cross,cardinal]=call.input;
  assert.equal(cardinal,true);
  assert.deepEqual([x,y,u,v],report.crossAxis===1?[1,0,0,1]:[0,1,1,0]);
  initial.push(cross);
  bands++;
  for(let j=1;j<=3;j++){
   const query=calls[pos+j];
   assert.equal(query.name,'parallel_query');
   assert.equal(query.input[6],0);
   assert.equal(query.input[report.crossAxis],cross);
   initial.push(query.input[0],query.input[1]);
   seeds++;
  }
 }
 assert.equal(report.rows,prior.counts.rows);
 assert.equal(report.rows*7,initial.length);
 assert.equal(report.layers,Math.ceil((limits.stockTop-limits.bottom)/p.depth));
 assert.equal(report.ordered,ordered(initial),id+' ordered XY');
}
assert.deepEqual([bands,seeds],[222,666]);

const levels=data('CONSULTAS').adaptive;
let masks=0;
for(const {id,input,expected,report} of edits){
 const {model}=input.request;
 const prior=levels.find(r=>r.id===id);
 assert.equal(hash(expected.paths),prior.paths);
 const expectedLevels=prior.levels.map(({z,cutoff,active})=>{
  const mask=model.triangles.map(t=>Number(Math.max(t[2],t[5],t[8])>cutoff+1e-9));
  const candidates=mask.filter(Boolean).length;
  assert.equal(candidates,active,id+' archived primitive count');
  masks+=mask.length;
  return {z,cutoff,candidates,ordered:digest(Buffer.from(mask))};
 });
 assert.deepEqual(report,{origin:expected.origin.position,limits:expected.limits,levels:expectedLevels},id);
}
assert.equal(masks,200);
const levelDigest=hash(edits.map(s=>s.report));

const {model,p}=selections[0].input;
const [a]=p.dxfProfileIds;
const invalid=[
 null,{},...[{dxfProfileIds:[a,a]},{dxfProfileIds:[a,999999]},{dxfProfileIds:[a,0]},
  {dxfProfileIds:[a]},{profileOffsetEnabled:true,profileOffset:0},{profileOffsetEnabled:'true'},
  {silhouetteSide:'inside'},{areaMode:'stock'}].map(patch=>({model,p:{...p,...patch}}))
];
const draft=rows.find(r=>r.input.request.p.tool==='tapered-ball').input;
for(const patch of [{step:1e-15},{depth:1e-14},{taperAngle:0},{areaMode:'faces'},{direction:'z'}]){
 const request={model:draft.request.model,p:{...draft.request.p,...patch}};
 invalid.push({...draft,request});
}
invalid.push({...draft,request:{...draft.request,paths:[]}}, {...draft,setup:{}});
const edit=edits[0].input;
invalid.push({...edit,setup:{badField:true}},{...edit,id:6});
for(const patch of [{adaptiveFineStep:0.1},{areaFaces:[10,10]},{areaFaces:[9999]}]){
 const request={model:edit.request.model,p:{...edit.request.p,...patch}};
 invalid.push({...edit,request});
}
for(const [i,item] of invalid.entries())assert.equal(both(item,'domain '+i),null,'domain '+i);

// Separate build without geometry-review: inspect the normal editor and P24
// requests, including the stale-result and B20 controls in the archived suite.
const editorWeb=resolve('artifacts/131/selection-geometry-01/machining_web.js');
const blocked=await inspect('native/ui/target/debug/examples/machining.exe',editorWeb,saved,profile);
assert.deepEqual(blocked,data('REVISAO').blocked);
guard();
console.log({fingerprint,originalEdges,selectedEdges,changed,bands,seeds,masks,levelDigest,invalid:invalid.length,
 refused:blocked.refused,diagnostics:blocked.diagnostics,b20:blocked.b20.errors.length});
