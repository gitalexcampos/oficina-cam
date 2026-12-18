import assert from 'node:assert/strict';
import {createClosedContourGeometry} from '../../../src/cam/3d/cavity.js';
import {samplePlanarField,planarOffsets} from '../../../src/geometry/planar-kernel.js';

const prior=[process.env.OFICINA_PLANAR_JS,process.env.OFICINA_ROUGHING_JS];
try{
 delete process.env.OFICINA_PLANAR_JS;
 delete process.env.OFICINA_ROUGHING_JS;
 // Alternate interior and exterior profiles, including negative origins.
 // Retain every tree and revisit it after the scratch area has grown.
 const batch={},roots=[];
 for(let i=0;i<1024;i++){
  const x=i*16-4000,y=(i%3)*8-8,d=5+i%7;
  const geometry=createClosedContourGeometry([[x,y],[x+d,y],[x+d,y+6],[x,y+6]],[x+1,y+1],!!(i%2),batch);
  roots.push({geometry,x,y,d});
 }
 assert.equal(batch.count,roots.length);
 for(let i=0;i<roots.length;i++){
  const id=i*773%roots.length,{geometry:g,x,y,d}=roots[id],sign=id%2?-1:1;
  assert.equal(g.query(x+d/2,y+2).distance,sign*2);
  assert.equal(g.segmentClearance([x+1,y+1],[x+d-1,y+1]),sign>0?1:-1);
  if(i%31===0){
   const field=samplePlanarField(g,0,240,200,.1,x-3,y-3);
   assert.equal(field.buffer,batch.kernel.memory.buffer);
   assert.equal(field[240*40+40],sign);
   assert.equal(planarOffsets(g,field,240,200,.1,1).length,1);
  }
 }
 assert(batch.kernel.memory.buffer.byteLength<16*1024*1024);
 console.log('1024 independent closed profiles, shared Wasm heap',batch.kernel.memory.buffer.byteLength,'bytes');
}finally{
 for(const [i,key] of ['OFICINA_PLANAR_JS','OFICINA_ROUGHING_JS'].entries()){
  if(prior[i]===undefined)delete process.env[key];else process.env[key]=prior[i];
 }
}
