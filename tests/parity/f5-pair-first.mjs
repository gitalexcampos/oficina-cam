// @ts-check
// Only the six frozen 2A requests and the projection of profile-extra.mjs.
// Transmit expected floating-point values as bits, before JSON can change -0.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {cases} from './f5/profile-extra.mjs';

const inputs=new Map([
 ['multiple','d6fb68e88f3da4e7caea51d164e9055c09988972415caba5d3ff10fc59fc0964'],
 ['single','79b57f3d782a2497da0c4c2a0b79b82aad50463ab2fc7edd9d41da5607131ea1'],
 ['steep','463e5ae5b0e1799ca39506a713b88217927fda973916750a93b86019d6b66013'],
 ['directed','ab1abe7c567f0b75d82b259e099c937986e3472e1c987d4fdd80ba63315fea99'],
 ['continuous','c0038d15d644422f025ba4b565d0edb7420781d370b98fed5752bd7b358dedf8'],
 ['tabs','120ae99ba7d6d1e9970288b2315d2bec6dceaa0d10924b6bac06e79317ed02f8']
]);
const name=process.argv[3]??'multiple';
assert(inputs.has(name));
const selected=cases().filter(row=>row.id==='profile-extra-'+name);
assert.equal(selected.length,1);
const {input,expected}=selected[0];
const request=JSON.stringify(input,(_,value)=>{
 if(typeof value==='number')assert(Number.isFinite(value)&&!Object.is(value,-0));
 assert.notEqual(value,undefined);
 return value;
});
const hash=createHash('sha256').update(request).digest('hex');
assert.equal(hash,inputs.get(name));
if(process.argv[2]==='request'){
 process.stdout.write(request);
}else{
 assert.equal(process.argv[2],'reference');
 assert.equal(Object.keys(expected).length,12);
 const encoded=JSON.stringify(expected,(_,value)=>{
  assert.notEqual(value,undefined);
  if(typeof value==='string')assert(!value.startsWith('@binary64:'));
  if(typeof value!=='number')return value;
  assert(Number.isFinite(value));
  const data=Buffer.alloc(8);
  data.writeDoubleBE(value);
  return '@binary64:'+data.toString('hex');
 });
 process.stdout.write(encoded);
}
