// @ts-check
// Offline comparison only. The two original operations and their oracle hashes
// are immutable. Never pass the answers or query list to a calculation job.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {generate} from '../../src/cam/engine.js';
import {adaptiveClearanceBound} from '../../src/cam/adaptive/adaptive-fronts.js';
import {updateSetupParameters} from '../../src/projects/setup-update.js';
import {cases} from './f5/surface.mjs';
import {initSync,inspect} from '../../artifacts/131/selection-geometry-09/selection_geometry_web.js';

const base='fe9df17bdc9875d3366f924650b79fb10d4da0c5';
const docs='docs/migracao-rust/inventario/fe9df17';
execFileSync('git',['diff','--quiet',base,'--','src','tests/fixtures','tests/helpers']);
execFileSync('git',['diff','--quiet','28a766e5','--','cam-core','native/src','native/project/src/machining/planar',
 'tests/parity/f5','tests/parity/f5-reference',docs+'/F5-*-DADOS.json']);
initSync({module:readFileSync('artifacts/131/selection-geometry-09/selection_geometry_web_bg.wasm')});
const hash=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');

function both(input){
 const raw=JSON.stringify(input);
 const answer=execFileSync('native/ui/target/debug/examples/selection_geometry.exe',{input:raw+'\n',encoding:'utf8',maxBuffer:16e6});
 const result=JSON.parse(answer);
 assert.deepEqual(JSON.parse(inspect(raw)),result,'WASM vs Windows');
 return result;
}

// Hash binary64 values and sorted field names. The WASM and Windows
// probes return no coordinates that could be loaded into an operation.
function digest(value){
 const h=createHash('sha256');
 function visit(v){
  assert(v!==null&&v!==undefined);
  if(typeof v==='number'){
   assert(Number.isFinite(v));
   const bytes=Buffer.alloc(8);
   bytes.writeDoubleLE(v===0?0:v);
   h.update('n').update(bytes);
  }else if(typeof v==='string'){
   h.update('s').update(v).update('\0');
  }else if(typeof v==='boolean'){
   h.update(v?'t':'f');
  }else if(Array.isArray(v)||ArrayBuffer.isView(v)){
   h.update('[');
   for(const item of v)visit(item);
   h.update(']');
  }else{
   h.update('{');
   for(const key of Object.keys(v).sort()){
    if(v[key]===undefined)continue;
    h.update(key).update('\0');
    visit(v[key]);
   }
   h.update('}');
  }
 }
 visit(value);
 return h.digest('hex');
}

function capture(run){
 const original=WebAssembly.Instance;
 const layers=[];
 let grid;
 let field;
 try{
  WebAssembly.Instance=new Proxy(original,{construct(target,args){
   const k=Reflect.construct(target,args).exports;
   const api={...k};
   let output;
   const after=(name,observe)=>{
    if(!k[name])return;
    api[name]=(...input)=>{
     const value=k[name](...input);
     observe(input,value);
     return value;
    };
   };
   const record=(args,value)=>{
    const layer=layers.at(-1);
    layer.inputs.push(args);
    layer.answers.push(value);
   };
   after('conventional_init',args=>{grid=args.slice(0,5);});
   after('conventional_selection',()=>{
    field=new Float64Array(k.memory.buffer,k.conventional_buffer(10),grid[0]*grid[1]).slice();
   });
   after('geometry_start',([cutoff])=>layers.push({cutoff,inputs:[],answers:[]}));
   after('geometry_finish',(_,ptr)=>{output=new Float64Array(k.memory.buffer,ptr,4);});
   after('geometry_point',([x,y])=>{
    record([x,y],[output[0],[output[1],output[2]],adaptiveClearanceBound(field,...grid,x,y)]);
   });
   after('geometry_segment',([x,y,u,v,_,stop])=>{
    assert.equal(stop,0);
    record([x,y,u,v],output[0]);
   });
   after('conventional_safe',([x,y,u,v,r,allowance,extra],ok)=>{
    assert.equal(r,2);
    assert.equal(allowance,.2);
    record([x,y,u,v,extra],!!ok);
   });
   return {exports:api};
  }});
  const plan=run();
  assert.equal(layers.length,2);
  return {plan,layers};
 }finally{
  WebAssembly.Instance=original;
 }
}

const request=cases().find(r=>r.id==='surface-slot-one-adaptive-true').input;
const pending=JSON.parse(readFileSync(docs+'/F5-PAINEIS-DADOS.json','utf8')).pending;
const edits=pending.filter(r=>r.id.startsWith('stock-edit-adaptive3d-'));
assert.equal(edits.length,2);
for(const {id,sha256,error} of edits){
 const setup=id.endsWith('-2')
  ?{originRef:'custom',originX:.2512,originY:-.6472,originZ:'custom',originZValue:.1265}
  :{marginX:.127,marginY:.419};
 const input={probe:'editor',request,number:362,setup};
 const p=updateSetupParameters(request.p,setup);
 const {plan,layers}=capture(()=>generate(structuredClone(request.model),structuredClone(p)));
 const {paths,limits,origin}=plan;
 const expected={id:1,number:362,operation:p.operation,paths,limits,origin,stale:false,eligible:false};
 assert.equal(hash({id,input,expected}),sha256,id);
 assert.equal(error,'UNSUPPORTED_OPERATION');
 // Check the frozen grid report in its original field order (F5-GRADE-HELICES).
 const discrete=both({...input,geometry:'layer-grid'});
 const {grid,initial,selected,tiles,heights}=discrete;
 const ordered=discrete.layers.map(({z,mask,cells,fronts,field,labels,component})=>({z,mask,cells,fronts,field,labels,component}));
 const gridHash=id.endsWith('-2')
  ?'328ddcf36ca2194a0f6a1ec74b7c8f635e9969f467be0f76310f40827899017c'
  :'ca2658cbabbe7c20898cf261adf53cf0f08eb99ed5e5a7cdae836c48d865236e';
 assert.equal(hash({layers:ordered,grid,initial,selected,tiles,heights}),gridHash);
 const independent={...input,geometry:'floor-plan'};
 const report=both(independent);
 assert(report,id+' independent');
 const target={...plan,trace:layers.map(layer=>layer.inputs)};
 const proof=Object.fromEntries(Object.entries(target).filter(([,v])=>v!==undefined).map(([key,v])=>[key,digest(v)]));
 const {stats:measured,...actualDigests}=report;
 assert.deepEqual(measured,plan.adaptive3d);
 assert.deepEqual(actualDigests,proof);
 assert.equal(both({...independent,queries:[]}),null);
 console.log(JSON.stringify({id,fields:Object.keys(proof).length,points:paths.flat().length,sha256:hash(proof)}));
 const replay={...input,geometry:'floor-distances',queries:layers.map(layer=>layer.inputs)};
 const actual=both(replay);
 assert(actual,id);
 const stats=plan.adaptive3d.mesh.geometry;
 assert.equal(actual.layers.length,2);
 let selection=0;
 for(const [i,layer] of layers.entries()){
  const computed=actual.layers[i];
  assert.equal(computed.cutoff,layer.cutoff);
  assert.equal(computed.active,stats.activePrimitives);
  assert.equal(computed.nodes,stats.indexNodes);
  assert.equal(computed.leaves,stats.indexLeaves);
  assert.equal(computed.answers.length,layer.answers.length);
  for(const [j,value] of layer.answers.entries()){
   assert.deepEqual(computed.answers[j],value,id+' layer '+i+' call '+j+' '+layer.inputs[j]);
   if(layer.inputs[j].length===5)selection++;
  }
 }
 assert.equal(actual.queries,stats.queries);
 assert.equal(actual.segments,stats.segmentQueries);
 assert.equal(actual.checks,stats.primitiveChecks);
 assert(selection>0);
 for(const intrusion of [[9,0,0,11,0,0,10,0,-2],[3,3,0,18,2,0,4,2,0],[9,10,0,10,10,0,10,11,0]]){
  const bad=structuredClone(replay);
  bad.request.model.triangles.push(intrusion);
  assert.equal(both(bad),null);
  assert.equal(both({...independent,request:bad.request}),null);
 }
 for(const delta of [-1e-10,1e-10]){
  const shifted=structuredClone(independent);
  for(const face of shifted.request.model.triangles){
   for(const j of [0,3,6])if(face[j]===6)face[j]+=delta;
  }
  assert.equal(both(shifted),null);
 }
 const floorOnly=structuredClone(independent);
 floorOnly.request.model.triangles.push([9,10,-2.8,10,10,-2.8,10,11,-2.8]);
 assert.equal(both(floorOnly),null);
 const wrong=structuredClone(replay);
 wrong.queries[0][0]=[10,8,14,9];
 assert.equal(both(wrong),null);
 console.log(JSON.stringify({id,points:actual.queries,segments:actual.segments,selection,checks:actual.checks,sha256:hash(layers)}));
}
