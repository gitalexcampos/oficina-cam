import assert from 'node:assert/strict';
import {resolveOrigin} from '../../../src/cam/engine.js';
import {createRestStock} from '../../../src/cam/3d/rest-stock.js';

const model={size:[12,12,8]};
const base={operation:'adaptive3d',tool:'flat',diameter:2,flute:7,feed:1400,plunge:260,safe:5,
 marginX:.3,marginY:.15,bottomMargin:.5,top:.3,originRef:'custom',originX:0,originY:0,
 originZ:'custom',originZValue:0,originAxis:'x+'};
const grid={x0:-.49,y0:-.64,h:.17,nx:78,ny:79};
function source(id,changes,paths,metadata={}){
 const p={...base,...changes};
 return {id,name:'Prior '+id,result:{p,paths,origin:resolveOrigin(model.size,p),modelSize:model.size,...metadata}};
}
const paths=[
 [[-1.4,1.3,-1.6],[13,1.6,-1.6]],
 [[.3921,4.0134,-1.11],[8.3125,6.1134,-3.98],[10.15,4.1415,-2.05]],
 [[10,11,-1],[10,11,-10],[3,11,-9]],
 [[4,9,-.333],[4.002,9.001,-5]],
 [[-9,-4,-2],[-7,-3,-2]]
];
const profiles=[
 {},{tool:'ball'},{tool:'tapered-ball',diameter:1,taperAngle:4.18},
 {tool:'drill',drillAngle:118},{tool:'drill',drillAngle:180},
 {tool:'vbit',diameter:6,tipDiameter:0,vAngle:60},{tool:'vbit',diameter:5,tipDiameter:.3,vAngle:38,flute:3},
 {flute:1,diameter:1}
];
const prior=profiles.map((tool,i)=>source(i+1,tool,paths));
const arc=Array.from({length:17},(_,i)=>{const a=-Math.PI/2+i*Math.PI/16;return [6+2*Math.cos(a),6+2*Math.sin(a),-2];});
const curved=source(9,{diameter:.6},[arc],{pathArcs:[[{start:0,end:16,center:[6,6],clockwise:false,tolerance:.02}]]});
const Instance=WebAssembly.Instance,flags=['OFICINA_CAM_CORE_JS','OFICINA_REST_JS'];
const env=flags.map(key=>process.env[key]);
let sweeps=0,checks=0;
function compare(entries,layout=grid){
 const messages=[],actualMessages=[];
 process.env.OFICINA_REST_JS='1';
 const expected=createRestStock(model,base,entries,layout,x=>messages.push(x));
 delete process.env.OFICINA_REST_JS;
 const before=sweeps;
 const actual=createRestStock(model,base,entries,layout,x=>actualMessages.push(x));
 assert.equal(sweeps-before,expected.stats.cutSegments,'every non-rapid segment must enter the Wasm kernel');
 assert.deepEqual(actualMessages,messages);
 assert.equal(actual.heights.buffer.byteLength,actual.heights.byteLength);
 // Ensure a native worker can transfer this result even after its kernel
 // has gone out of scope. Check every bit, including volume and counts.
 const received=structuredClone(actual,{transfer:[actual.heights.buffer]});
 assert.equal(actual.heights.byteLength,0);
 assert.deepEqual(received,expected);
 checks++;
 return received;
}
try{
 for(const key of flags)delete process.env[key];
 WebAssembly.Instance=class extends Instance {
  get exports(){
   const api=super.exports;
   return {...api,rest_sweep(...args){sweeps++;return api.rest_sweep(...args);}};
  }
 };
 for(const entry of prior)assert.ok(compare([entry]).stats.removedVolume>0);
 const rest=compare([curved]);
 assert.ok(rest.stats.arcSamples>0);
 assert.equal(rest.heights[Math.floor((6-grid.y0)/grid.h)*grid.nx+Math.floor((6-grid.x0)/grid.h)],base.top);
 compare([...prior,curved]);
 compare([prior[1],prior[0]],{x0:3.4,y0:1.13,h:.09,nx:49,ny:71});
 compare([prior[1]],{x0:30,y0:40,h:.11,nx:3,ny:2});
 const tiny=source(10,{diameter:.1},[[[1,6,-3],[11,6,-3]]]);
 assert.equal(compare([tiny],{x0:5.9,y0:5.9,h:.2,nx:1,ny:1}).heights[0],base.top);
 const bad={...prior[0],result:{...prior[0].result,modelSize:[9,9,3]}};
 assert.throws(()=>createRestStock(model,base,[curved,bad],grid),/incompatível/);
 compare([prior[0]]);
 assert.ok(sweeps>0);
 console.log('PASS:',checks,'rest stocks and',sweeps,'native sweeps, exact heights, stats and worker transfer.');
}finally{
 WebAssembly.Instance=Instance;
 for(const [i,key] of flags.entries()){
  if(env[i]===undefined)delete process.env[key];else process.env[key]=env[i];
 }
}
