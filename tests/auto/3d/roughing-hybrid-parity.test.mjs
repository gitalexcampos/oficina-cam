import assert from 'node:assert/strict';
import {sweptStock} from '../../../src/cam/adaptive/adaptive-2d.js';
import {createHybridProofs} from '../../../src/cam/adaptive/adaptive-hybrid.js';

let state=21521;
const random=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
const deg=Math.PI/180;
const calls={turn:0,ring:0};
for(const radius of [.25,2,8]){
 const bounds={min:[-5*radius,-5*radius],max:[5*radius,5*radius]};
 const make=()=>sweptStock(radius,{stockBounds:bounds},bounds);
 const prior=process.env.OFICINA_CAM_CORE_JS;
 let js,rust;
 try{
  process.env.OFICINA_CAM_CORE_JS='1';js=make();
  delete process.env.OFICINA_CAM_CORE_JS;rust=make();
 }finally{
  if(prior===undefined)delete process.env.OFICINA_CAM_CORE_JS;
  else process.env.OFICINA_CAM_CORE_JS=prior;
 }
 assert.ok(!js.kernel&&rust.kernel);
 const k=rust.kernel,spy={...k,
  hybrid_turn(...args){calls.turn++;return k.hybrid_turn(...args);},
  hybrid_preserved(...args){calls.ring++;return k.hybrid_preserved(...args);}
 };
 const ref=createHybridProofs(js,radius);
 const wrapped=createHybridProofs({...rust,passageKernel:undefined},radius);
 const fast=createHybridProofs({...rust,passageKernel:()=>spy},radius);
 const check=(method,...args)=>{
  const answer=ref[method](...args);
  assert.equal(wrapped[method](...args),answer);
  assert.equal(fast[method](...args),answer,JSON.stringify([method,radius,args]));
  return answer;
 };
 const sweep=(a,b,inset=0)=>{
  for(const stock of [js,rust])inset?stock.acceptInset(a,b,inset):stock.accept(a,b);
 };
 const c=[0,0],inner=radius*.99,outer=radius*1.01;
 const turn=(at,heading,angle,trim=.04*radius,limit=53.13,load=.4*radius)=>
  check('turnClear',at,heading,angle,trim,limit,load);
 // No swept stock. A failed quarter-turn must try half and then quarter spans.
 let before=calls.turn;
 assert.equal(turn(c,0,Math.PI/2),false);
 assert.equal(calls.turn-before,3);
 assert.equal(check('preserved',c,inner,outer),false);
 before=calls.ring;
 assert.equal(check('preserved',c,inner,outer,()=>false),true);
 assert.equal(calls.ring,before,'Custom overlap predicates stay in JS');
 // A 181-sector window charges both endpoints in the original summation order.
 let width=0;
 for(let i=0;i<=180;i++)width+=Math.cos(Math.max(0,Math.abs(i-90)-1)*deg)*deg*radius;
 assert.equal(turn(c,0,deg,.01*radius,181,width),true);
 assert.equal(turn(c,0,deg,.01*radius,180,width),false);
 assert.equal(turn(c,0,deg,.01*radius,181,width*(1-Number.EPSILON)),false);

 // Two facades over one stock share one direction buffer. Alternating
 // headings must invalidate the cached offsets even across facades.
 const other=createHybridProofs(rust,radius),edge=[-5*radius,0];
 assert.equal(turn(edge,Math.PI,deg,.0001*radius),true);
 assert.equal(other.turnClear(edge,0,deg,.0001*radius,53.13,.4*radius),false);
 assert.equal(turn(edge,Math.PI,deg,.0001*radius),true);
 const xy=()=>[(random()-.5)*7*radius,(random()-.5)*7*radius];
 for(let layer=0;layer<12;layer++){
  const a=xy(),b=xy();
  sweep(a,b,layer%2?radius*.01:0);
  if(layer===3)k.memory.grow(1);
  for(let j=0;j<24;j++){
   const at=j%4===0?b:xy(),sign=j%2?1:-1;
   const angle=sign*[1e-8,deg,Math.PI*.95,deg*45,deg*90,deg*90+1e-12,deg*90-1e-12,random()*Math.PI*.9][j%8];
   turn(at,(random()*2-1)*Math.PI,angle,(.002+.1*random())*radius,30+60*random(),(.1+random())*radius);
   check('preserved',at,inner,outer);
   check('preserved',at,radius*.93,radius*1.4);
   if(j%5===0)check('preserved',at,inner,outer,(x,y,m)=>x-y<=m);
  }
 }
 // The same heading can have different spans and stock after each call.
 for(let i=-4;i<=4;i++)sweep([-3*radius,i*radius/2],[3*radius,i*radius/2]);
 for(const angle of [deg,deg*150,deg*3,-deg*90])assert.equal(turn(c,0,angle),true);
 assert.equal(check('preserved',c,inner,outer),true);
}
assert.ok(calls.turn>850&&calls.ring>1700);
console.log('PASS: hybrid sectors, half/quarter retries, annuli, overlap fallback and Wasm growth.',calls);
