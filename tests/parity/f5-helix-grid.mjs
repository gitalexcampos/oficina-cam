// @ts-check
// Compare only discrete fields and raw XY contours of the two P31 edits.
// The deployed JS runs normally. Copy its conventional-grid observations
// after each public kernel call, without writing back or supplying data to Rust.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {generate} from '../../src/cam/engine.js';
import {updateSetupParameters} from '../../src/projects/setup-update.js';
import {cases} from './f5/surface.mjs';
import {initSync,inspect} from '../../artifacts/131/selection-geometry-06/selection_geometry_web.js';

const base='fe9df17bdc9875d3366f924650b79fb10d4da0c5';
const before='d974de88eb170bcb2d60178af9382e4c1be0c78d';
const docs='docs/migracao-rust/inventario/fe9df17';
execFileSync('git',['diff','--quiet',base,'--','src','tests/fixtures','tests/helpers']);
execFileSync('git',['diff','--quiet',before,'--','cam-core','native/src','native/ui/src','native/project/src/machining/planar',
 'tests/parity/f5','tests/parity/f5-reference',docs+'/F5-*-DADOS.json']);
initSync({module:readFileSync('artifacts/131/selection-geometry-06/selection_geometry_web_bg.wasm')});
const sum=data=>createHash('sha256').update(data).digest('hex');
const hash=value=>sum(JSON.stringify(value));
const count=mask=>mask.reduce((n,v)=>n+v,0);
const examples='native/ui/target/debug/examples/';
const invoke=(name,raw)=>JSON.parse(execFileSync(examples+name+'.exe',{input:raw+'\n',encoding:'utf8'}));
function both(input){
 const raw=JSON.stringify({...input,geometry:'layer-grid'});
 const result=invoke('selection_geometry',raw);
 assert.deepEqual(JSON.parse(inspect(raw)),result,'WASM vs Windows');
 return result;
}

function capture(run){
 const original=WebAssembly.Instance;
 const layers=[];
 const data={layers};
 try{
  WebAssembly.Instance=new Proxy(original,{construct(target,args){
   const k=Reflect.construct(target,args).exports;
   if(!k.conventional_init)return {exports:k};
   const api={...k};
   let n=0;
   const read=(id,Type=Float64Array,size=n)=>new Type(k.memory.buffer,k.conventional_buffer(id),size).slice();
   const after=(name,observe)=>{
    api[name]=(...input)=>{
     const value=k[name](...input);
     observe(input,value);
     return value;
    };
   };
   after('conventional_init',([nx,ny,h,x,y,adaptive,selection],ok)=>{
    assert(ok&&adaptive&&selection);
    assert(!data.grid);
    n=nx*ny;
    data.grid=[nx,ny,h,x,y];
   });
   after('conventional_selection',()=>{
    const selected=read(3,Uint8Array);
    assert.deepEqual(read(2,Uint8Array),selected);
    data.initial=sum(read(0));
    data.selected=sum(selected);
    data.tiles=count(selected);
    data.heights=sum(read(1));
   });
   after('conventional_mask',([z])=>{
    const mask=read(4,Uint8Array);
    layers.push({z,mask:sum(mask),cells:count(mask),fronts:[]});
   });
   after('conventional_layer',(_,size)=>{
    assert.equal(size,4);
    const layer=layers.at(-1);
    layer.field=sum(read(6));
    layer.labels=sum(read(7,Int32Array));
    layer.component=Array.from(read(8,Float64Array,size));
   });
   after('conventional_fronts',([level],size)=>{
    const output=read(8,Float64Array,size);
    const points=output[0];
    assert(points>0&&size===1+2*points);
    layers.at(-1).fronts.push({level,points,ordered:sum(output)});
   });
   return {exports:api};
  }});
  const plan=run();
  assert.equal(layers.length,2);
  return {plan,data};
 }finally{
  WebAssembly.Instance=original;
 }
}

const rows=cases();
const request=rows.find(r=>r.id==='surface-slot-one-adaptive-true').input;
const pending=JSON.parse(readFileSync(docs+'/F5-PAINEIS-DADOS.json','utf8')).pending;
const proofs=[];
for(const {id,sha256,error} of pending.filter(r=>r.id.startsWith('stock-edit-adaptive3d-'))){
 const setup=id.endsWith('-2')
  ?{originRef:'custom',originX:.2512,originY:-.6472,originZ:'custom',originZValue:.1265}
  :{marginX:.127,marginY:.419};
 const input={probe:'editor',request,number:362,setup};
 const p=updateSetupParameters(request.p,setup);
 const {plan,data}=capture(()=>generate(structuredClone(request.model),structuredClone(p)));
 const {paths,limits,origin}=plan;
 const expected={id:1,number:362,operation:p.operation,paths,limits,origin,stale:false,eligible:false};
 assert.equal(hash({id,input,expected}),sha256,id);
 assert.equal(error,'UNSUPPORTED_OPERATION');
 assert.deepEqual(invoke('machining',JSON.stringify(input)),{error});
 const actual=both(input);
 assert.deepEqual(actual,data,id);
 assert.equal(data.tiles,3840);
 assert.deepEqual(data.layers.map(l=>l.cells),[3720,3720]);
 proofs.push(data);
 console.log(JSON.stringify({id,grid:data.grid,tiles:data.tiles,levels:data.layers.map(l=>({
  z:l.z,cells:l.cells,component:l.component,fronts:l.fronts.map(f=>f.points)
 })),sha256:hash(data)}));
 // The same rectangle, opposite face visitation order.
 const reversed=structuredClone(input);
 reversed.request.p.areaFaces.reverse();
 assert.deepEqual(both(reversed),actual);
 // The same four corners and sum of areas, but a common side instead of
 // a common diagonal. The triangles overlap and leave a triangular gap.
 const broken=structuredClone(input);
 broken.request.model.triangles[11]=[14,0,-3,14,30,-3,6,0,-3];
 assert.equal(both(broken),null);
 for(const delta of [-1e-10,1e-10]){
  const shifted=structuredClone(input);
  for(const face of shifted.request.model.triangles){
   for(const j of [0,3,6])if(face[j]===6)face[j]+=delta;
  }
  assert.equal(both(shifted),null);
 }
 const gap=structuredClone(input);
 gap.request.model.triangles.push([9,10,0,10,10,0,10,11,0]);
 assert.equal(both(gap),null);
}
assert.equal(proofs.length,2);
assert.notDeepEqual(proofs[0].grid,proofs[1].grid);
assert.notEqual(proofs[0].initial,proofs[1].initial);
console.log(JSON.stringify({cases:proofs.length,sha256:hash(proofs)}));
