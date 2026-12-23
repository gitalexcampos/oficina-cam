import assert from 'node:assert/strict';
import {certifyTransferEngagement,sweptStock} from '../../../src/cam/adaptive/adaptive-2d.js';
import {trochoidalPasses} from '../../../src/cam/adaptive/adaptive-trochoidal.js';

function pair(radius,bounds){
 const create=()=>sweptStock(radius,{stockBounds:bounds},bounds);
 const old=process.env.OFICINA_CAM_CORE_JS;
 try{
  process.env.OFICINA_CAM_CORE_JS='1';
  const js=create();
  delete process.env.OFICINA_CAM_CORE_JS;
  const rust=create();
  assert.ok(!js.kernel&&rust.kernel,'Expected independent JS and Rust stocks');
  return {js,rust};
 }finally{
  if(old===undefined)delete process.env.OFICINA_CAM_CORE_JS;
  else process.env.OFICINA_CAM_CORE_JS=old;
 }
}

// The exterior of a blank is only certified when the whole disk is
// strictly outside. Here a one-ULP difference in hypot changes the decision.
{
 const {js,rust}=pair(2,{min:[0,0],max:[12,12]});
 for(const x of [.001,.23,.31])for(const y of [.006,.01,.012,.29]){
  const margin=Math.hypot(x,y);
  assert.equal(rust.certifies(-x,-y,margin),js.certifies(-x,-y,margin));
 }
 const a=[0,0];
 for(const stock of [js,rust])stock.accept(a,a);
 for(let i=0;i<64;i++){
  const b=[Math.cos(i)*1e-9,Math.sin(i)*1e-9];
  assert.equal(rust.coversAxis(a,b),js.coversAxis(a,b),'Axis tolerance at angle '+i);
 }
}

const bounds={min:[-12,-8],max:[14,10]};
for(const radius of [2,1.37]){
 const {js,rust}=pair(radius,bounds);
 function compare(method,...args){
  const expected=js[method](...args),actual=rust[method](...args);
  assert.deepEqual(actual,expected,method+' '+JSON.stringify(args));
 }
 function add(a,b,inset){
  for(const stock of [js,rust]){
   if(inset===undefined)stock.accept(a,b);
   else stock.acceptInset(a,b,inset);
  }
  compare('coversAxis',a,b);
  compare('coversAxis',b,a);
  compare('coversAxis',a,a);
 }
 function probe(x,y,m){
  compare('clear',x,y);
  compare('certifies',x,y,m);
  compare('clearDisk',x,y,m);
  // Link memoization keys off the exact accepted point, not its coordinates.
  assert.equal(rust.diskWitness(x,y,m),js.diskWitness(x,y,m));
 }
 // A full-radius sweep and an inset have different axis and disk permissions.
 // Exercise the point epsilon, strict disk boundary and tile edges separately.
 add([-4,-0],[4,0]);
 add([-4,5],[4,5],.02);
 add([6,7],[6,7]);
 add([3,-5],[6,-5],0);
 add([3,-5],[6,-5],radius);
 for(const delta of [-2e-9,-1e-9,-1e-12,0,1e-12,1e-9,2e-9,6e-9]){
  compare('coversAxis',[-2,delta],[2,delta]);
  compare('coversAxis',[4+delta,0],[-2,0]);
  probe(0,radius+delta,0);
  probe(0,5+radius-.02+delta,.02);
  probe(6,7,radius+delta);
  probe(14+delta,3,0);
  probe(-12.75,-9,1.25+delta);
 }
 // Revisit dense cells as more sweeps arrive. Duplicate segments have
 // independent identities, while the same sweep in adjacent bins must not
 // appear twice when a route collects candidates from both neighborhoods.
 for(let i=0;i<72;i++){
  const a=[i%6*.1-1,Math.sin(i)*.4],b=i%7?[a[0]+1.2,a[1]+.3]:a;
  add(a,b,i%4===0?.015:undefined);
  if(i%11===0)add(a,b);
  for(let j=0;j<20;j++){
   const x=radius*Math.cos(j*2.3),y=radius*Math.sin(j*1.7)+.1;
   probe(x,y,[0,.001,radius*.2,.8,radius+.01][j%5]);
  }
 }
 add([-20,0],[-19,1]);
 for(const p of [[-20,0],[-1,-1],[0,0],[radius,0],[6,7]]){
  const neighbors=stock=>[...new Set([...stock.nearbySweeps(p),...stock.nearbySweeps([p[0]+radius,p[1]])])];
  assert.deepEqual(neighbors(rust),neighbors(js),'Candidate identity and traversal order at '+p);
 }
 // Compare the complete interval certificates, including split intervals,
 // rounded headings, unlimited projection and a tight radial constraint.
 const answers=new Set();
 for(const l of [0,.026999,.027,.027001,.216,.217,1.01]){
  // Growing the linear memory detaches cached angle-table views.
  if(l===.027)rust.kernel.memory.grow(1);
  for(const [a,b] of [[[0,0],[l,0]],[[4,0],[4+l,0]],[[.1,0],[.1+l,l]],[[14,0],[14+l,-l]]]){
   for(const limit of [Infinity,.3,radius*.4]){
    const check=stock=>certifyTransferEngagement(stock,a,b,radius,60,limit);
    const expected=check(js);
    answers.add(expected);
    assert.equal(check(rust),expected,'Contact '+JSON.stringify({a,b,radius,limit}));
   }
  }
 }
 assert.equal(answers.size,2,'Exercise both accepted and rejected moves');
}

// Reject a turn after eight proved chords. The retry starts at a smaller
// pitch, so any leaked tentative stock could change subsequent permissions.
function turns(stock){
 const radius=2,orbit=1.5,radialEngagement=1.8;
 const angle=Math.acos(1-radialEngagement/radius)*180/Math.PI;
 const ring=Array.from({length:24},(_,i)=>[orbit*Math.cos(i*Math.PI/12),-orbit*Math.sin(i*Math.PI/12)]);
 for(let i=0;i<ring.length;i++)stock.accept(ring[i],ring[(i+1)%ring.length]);
 const stats={cycles:0,lanes:0,advance:0,cutLength:0,returnLength:0};
 const checks=[],paths=[];
 trochoidalPasses({center:[0,0],ring,radius,orbit,radialEngagement,stock,stats,
  clearance:2.204,room:(x,y)=>x>0&&x<6&&Math.abs(y)<1e-5?5:0,snap:v=>Math.round(v*1000)/1000,
  safe:()=>true,complete:()=>false,certifiedAir:()=>false,
  check(trial,a,b){
   const ok=s=>certifyTransferEngagement(s,a,b,radius,angle,radialEngagement);
   const pass=ok(trial),committed=ok(stock);
   checks.push({a,b,pass,committed});
   return pass&&checks.length!==9;
  },
  accept:(a,b)=>stock.accept(a,b),finish:path=>paths.push(path)
 });
 assert.ok(checks[8].pass&&stats.cycles>0);
 assert.ok(checks.some(c=>c.pass&&!c.committed),'A chord must actually need tentative stock');
 return {checks,paths,stats};
}
const {js,rust}=pair(2,bounds);
assert.deepEqual(turns(rust),turns(js));
console.log('Rust and JS agree on disk boundaries, axis and route order, contact and tentative turns.');
