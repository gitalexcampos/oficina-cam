import assert from 'node:assert/strict';
import {sweepAlreadyClear,sweptStock} from '../../../src/cam/adaptive/adaptive-2d.js';
import {adaptiveLinkSweepIsClear,rectangleProof} from '../../../src/cam/adaptive/adaptive-2d-links.js';

function pair(radius){
 const bounds={min:[-8,-8],max:[18,12]};
 const make=()=>sweptStock(radius,{stockBounds:bounds},bounds);
 const old=process.env.OFICINA_ROUGHING_JS;
 try{
  process.env.OFICINA_ROUGHING_JS='1';
  const js=make();
  delete process.env.OFICINA_ROUGHING_JS;
  const rust=make();
  assert.ok(!js.kernel&&rust.kernel&&rust.passageKernel(radius,true)===rust.kernel);
  // Run the reference traversal on Rust stock too. This isolates the new
  // proofs from changes to the underlying stock query implementation.
  const wrapped={...rust,passageKernel:undefined};
  const add=(a,b,inset)=>{
   for(const s of [js,rust]){
    if(inset===undefined)s.accept(a,b);
    else s.acceptInset(a,b,inset);
   }
  };
  const check=(fn,a,b,extra)=>{
   const test=s=>fn(s,a,b,radius,extra),expected=test(js);
   const message=JSON.stringify({test:fn.name,a,b,radius,extra});
   assert.equal(test(wrapped),expected,message);
   assert.equal(test(rust),expected,message);
   return expected;
  };
  return {js,rust,add,check};
 }finally{
  if(old===undefined)delete process.env.OFICINA_ROUGHING_JS;
  else process.env.OFICINA_ROUGHING_JS=old;
 }
}

const a=[0,0],b=[10,0];
const proofs=[sweepAlreadyClear,rectangleProof,adaptiveLinkSweepIsClear];
{
 const {check,add,rust}=pair(2);
 assert.equal(check(adaptiveLinkSweepIsClear,a,b),false);
 assert.equal(check(sweepAlreadyClear,[-12,-12],[-12,12]),true);
 add(a,b,.02);
 assert.equal(check(adaptiveLinkSweepIsClear,a,b),false);
 add(a,b);
 assert.equal(check(rectangleProof,b,a),true);
 assert.equal(check(adaptiveLinkSweepIsClear,b,a),true);
 for(const delta of [-1e-8,-1e-9,0,1e-9,1e-8]){
  for(const fn of proofs)check(fn,[0,delta],[10,delta]);
 }
 // Preserve exact axis callbacks when a hybrid route supplies disk tests.
 const stop={...rust,coversAxis:()=>false};
 assert.equal(stop.passageKernel(2,true),null);
 assert.equal(rectangleProof(stop,a,b,2),false);
 assert.equal(adaptiveLinkSweepIsClear(stop,a,b,2),false);
 const customized={...rust,certifies:()=>false};
 assert.equal(customized.passageKernel(2),null);
 assert.equal(rust.passageKernel(1),null);
 const original=rust.clear;
 rust.clear=()=>false;
 assert.equal(rust.passageKernel(2),null);
 rust.clear=original;
 assert.equal(rust.passageKernel(2),rust.kernel);
}
{
 // Clear endpoints do not prove clearance in the middle of a link.
 const {check,add}=pair(2);
 add(a,a);add(b,b);
 assert.equal(check(adaptiveLinkSweepIsClear,a,b),false);
 add([-4,2.4],[14,2.4]);add([-4,-2.4],[14,-2.4]);
 assert.equal(check(sweepAlreadyClear,a,b),false);
 assert.equal(check(sweepAlreadyClear,a,b,[[-4,0],[14,0]]),true);
 // A speculative extra axis must never become accepted stock.
 assert.equal(check(adaptiveLinkSweepIsClear,a,b),false);
 add([-4,0],[14,0]);
 assert.equal(check(adaptiveLinkSweepIsClear,a,b),true);
}
{
 const {js,rust,add,check}=pair(2);
 for(const y of [-1,0,1,2,3])add([-4,y],[14,y]);
 const initial=rust.nearbySweeps(a);
 const witness=rust.diskWitness(0,0,.1);
 assert.equal(check(rectangleProof,[0,0],[10,2]),true);
 const disk=(stock)=>({...stock,coversAxis:(x,y)=>stock.coversAxis(x,y)||x===y&&sweepAlreadyClear(stock,x,y,2)});
 const lo=[0,.5],hi=[10,1.5];
 assert.equal(rectangleProof(rust,lo,hi,2),false);
 for(const stock of [js,rust])assert.equal(rectangleProof(disk(stock),lo,hi,2),true);
 // Rust may reuse its neighbor buffer, but the planner's WeakMap keys,
 // original JS endpoint references and public neighbor order must survive.
 const after=rust.nearbySweeps(a);
 assert.equal(after.length,initial.length);
 for(let i=0;i<initial.length;i++)assert.equal(after[i],initial[i]);
 assert.equal(rust.diskWitness(0,0,.1),witness);
 assert.equal(witness,js.diskWitness(0,0,.1));
}
let seed=1037;
const random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/2**32);
for(const radius of [1.37,2,3.5]){
 const {check,add,rust}=pair(radius);
 const p=()=>[random()*12-2,random()*10-5];
 const ends=[];
 for(let i=0;i<44;i++){
  const x=p(),y=i%9?p():x;
  add(x,y,i%7?undefined:.025);
  ends.push(x,y);
  if(i===17)rust.kernel.memory.grow(1);
  for(let j=0;j<4;j++){
   const from=ends[Math.floor(random()*ends.length)];
   const to=j===0?from:j===1?p():ends[Math.floor(random()*ends.length)];
   for(const fn of proofs)check(fn,from,to);
   check(sweepAlreadyClear,to,from,[x,y]);
  }
 }
}
console.log('PASS: continuous sweep, rectangle and combined link proofs agree with JavaScript.');
