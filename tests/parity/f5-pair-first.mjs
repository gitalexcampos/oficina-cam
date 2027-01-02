// @ts-check
// Only the frozen multiple request and the projection of profile-extra.mjs.
// Transmit expected floating-point values as bits, before JSON can change -0.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {cases} from './f5/profile-extra.mjs';

const selected=cases().filter(row=>row.id==='profile-extra-multiple');
assert.equal(selected.length,1);
const {input,expected}=selected[0];
const request=JSON.stringify(input,(_,value)=>{
 if(typeof value==='number')assert(Number.isFinite(value)&&!Object.is(value,-0));
 assert.notEqual(value,undefined);
 return value;
});
const hash=createHash('sha256').update(request).digest('hex');
assert.equal(hash,'d6fb68e88f3da4e7caea51d164e9055c09988972415caba5d3ff10fc59fc0964');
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
