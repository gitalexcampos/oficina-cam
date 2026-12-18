import assert from 'node:assert/strict';
import {sweptStock} from '../../../src/cam/adaptive/adaptive-2d.js';

// At r=2 this blank has 256 columns of 0.25 mm tiles. Three different
// boundary cells 256 rows apart collide even with the original 65,536 slots.
const r=2,bounds={min:[-12,-8],max:[47.75,144]},rows=[-2,62,126];
const create=()=>sweptStock(r,{stockBounds:bounds},bounds);
const previous=process.env.OFICINA_ROUGHING_JS;
let js,rust,nominal;
try{
 process.env.OFICINA_ROUGHING_JS='1';
 js=create();nominal=create();
 delete process.env.OFICINA_ROUGHING_JS;
 rust=create();
}finally{
 if(previous===undefined)delete process.env.OFICINA_ROUGHING_JS;
 else process.env.OFICINA_ROUGHING_JS=previous;
}
assert.ok(!js.kernel&&rust.kernel);
function add(a,b,inset=0){
 for(const stock of [js,rust]){
  if(inset)stock.acceptInset(a,b,inset);
  else stock.accept(a,b);
 }
}
function probe(x,y,m){
 // All probes are inside stock. diskWitness checks the full ordered bin
 // independently of the pruned tile cache and the previous disk hint.
 const witness=js.diskWitness(x,y,m);
 const certified=rust.certifies(x,y,m);
 assert.equal(certified,witness!==null,`disk at ${x},${y} margin ${m}`);
 assert.equal(certified,js.certifies(x,y,m));
 assert.equal(rust.clear(x,y),js.clear(x,y));
 assert.equal(rust.diskWitness(x,y,m),witness);
}
// A negative subnormal can divide to -0 at the coarse bin scale, but
// to a strictly negative value at the fine tile scale.
const edge=create();
edge.accept([2,0],[2,0]);
for(let i=0;i<3;i++){
 assert.equal(edge.certifies(-.1,0,0),false);
 assert.equal(edge.clear(-Number.MIN_VALUE,0),true);
 assert.equal(edge.certifies(-Number.MIN_VALUE,0,0),true);
}
const d=1e-12,limit=r*.2;
const margins=[0,.02,r/16-d,r/16,r/16+d,limit-d,limit,limit+d,.8,r,r+d];
function visit(){
 for(const m of margins){
  for(const i of [0,1,2,1,0]){
   const y=rows[i];
   // Edges of both a coarse bin and a fine tile, including negative Y.
   for(const delta of [-d,0,d]){
    probe(2+delta,y+delta,m);
    probe(2.25+delta,y+.125,m);
    probe(2.125,y+.25+delta,m);
   }
   // A successful small disk cannot certify a larger one on the same tile.
   probe(2.125,y+.0625,0);
   probe(2.125,y+.0625,m);
  }
 }
}

// Populate dense bins in stages, probing both sides of the cache threshold.
// These bands have different clearances, despite identical local coordinates.
for(let j=1;j<=96;j++){
 for(const [i,y] of rows.entries()){
  const top=y+[.025,.16,.33][i]-.003*(j%7);
  const inset=j%3===0?.0125:0;
  add([.25,top-r+inset],[3.75,top-r+inset],inset);
 }
 if([1,15,16,17,32,64,96].includes(j))visit();
}
assert.deepEqual(rows.map(y=>rust.clear(2.125,y+.125)),[false,true,true]);
assert.deepEqual(rows.map(y=>rust.certifies(2.125,y+.125,.1)),[false,false,true]);

// Append a stronger witness after warming each slot. Insets may certify a
// disk, but must never enter the full-axis list used to construct links.
for(const y of rows){
 const p=[2.125,y+.125],a=[1,y+.125],b=[3,y+.125];
 assert.equal(rust.certifies(...p,.8),false);
 add(a,b,.1);
 assert.equal(rust.certifies(...p,.8),true);
 assert.equal(rust.diskWitness(...p,.8),a);
 assert.equal(rust.coversAxis(a,b),false);
 visit();
 const one=a.slice(),two=a.slice();
 add(one,b);add(two,b);
 assert.equal(rust.coversAxis(b,a),true);
 assert.equal(rust.diskWitness(...p,r),two);
 const before=rust.nearbySweeps(p);
 assert.deepEqual(before,js.nearbySweeps(p));
 assert.equal(before.at(-2).a,one);
 assert.equal(before.at(-1).a,two);
 visit();
 const after=rust.nearbySweeps(p);
 assert.equal(after.length,before.length);
 after.forEach((s,i)=>assert.equal(s,before[i]));
 assert.equal(rust.diskWitness(...p,r),two);
}

// A point allows squared-distance epsilon. A zero-margin disk does not.
// Interleaving queries must not leak the point decision into the disk proof.
for(let i=0;i<24;i++)add([22,.125],[26,.125]);
for(let i=0;i<4;i++){
 const x=24,y=.125+r+1e-10;
 assert.equal(rust.clear(x,y),true);
 probe(x,y,0);
 assert.equal(rust.certifies(x,y,0),false);
}
// Nominal hybrid cuts are not clearance evidence. Preserve the newest
// witness and its point identity, including zero-length and exterior moves.
const k=rust.kernel,starts=[null],repeated=[30,12];
k.nominal_init();
assert.equal(k.nominal_witness(24,.125,0),0);
for(const [a,b] of [[repeated,[38,12]],[[30,12],[38,12]],[repeated,repeated],[[-20,2],[-14,2]]]){
 nominal.accept(a,b);starts.push(a);
 k.nominal_add(...a,...b);
 for(const p of [[30,12],[31.99,12],[34,12],[37,14],[-18,2],[-20,4],[0,0]]){
  for(const m of margins)assert.equal(starts[k.nominal_witness(...p,m)],nominal.diskWitness(...p,m));
 }
 assert.equal(rust.certifies(30,12,0),false);
}
k.nominal_init();
assert.equal(k.nominal_witness(30,12,0),0);
assert.equal(rust.certifies(24,.125,0),true);
// At sector 144 the clear count just meets the angular requirement. Charge
// one earlier sector and every remaining one. A one-ULP smaller projection
// budget must still reject the cut even though its angle is acceptable.
const offsets=new Float64Array(k.memory.buffer,k.offsets_ptr(),360);
const widths=new Float64Array(k.memory.buffer,k.widths_ptr(),180);
let worst=0;
for(let i=0;i<180;i++){
 const uncut=i===1||i>=144;
 offsets[i*2]=uncut?30:24;
 offsets[i*2+1]=uncut?12:.125;
 if(uncut)worst+=r*widths[i];
}
const check=(angle,radial)=>!!k.check_cut(0,0,0,0,1,0,0,angle,radial,false);
const threshold=worst-1e-10;
assert.equal(check(37,threshold),true);
assert.equal(check(37,threshold-Number.EPSILON*threshold),false);
assert.equal(check(36,Infinity),false);
console.log('PASS: stock cache collisions, margins, ordered witnesses and radial budget at a rounding tie.');
