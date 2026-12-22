import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {parseSTL} from '../../../src/cam/engine.js';
import {rotarySurfacePaths} from '../../../src/cam/rotary/rotary-surface.js';
import {applyRotaryRest} from '../../../src/cam/rotary/rotary-rest.js';
import {reliefMesh} from '../../../src/images/heightmap.js';

// Tapered test piece, with different minimum radii in the two axial bands.
const n=72,L=24,R=7,tau=Math.PI*2,deg=180/Math.PI,eps=1e-8;
const model={size:[L,2*R,2*R],triangles:[]};
function vertex(x,i){
 const r=R-3.5*x/L,a=tau*i/n;
 return [x,R+r*Math.sin(a),r*Math.cos(a)-R];
}
for(let i=0;i<n;i++){
 const a=vertex(0,i),b=vertex(0,i+1),c=vertex(L,i),d=vertex(L,i+1);
 model.triangles.push([...a,...b,...c],[...c,...b,...d],[0,R,-R,...b,...a],[L,R,-R,...c,...d]);
}
const setup={mode:'model',strategy:'circular',diameter:17,length:32,
 offsetX:.4,offsetY:0,offsetZ:0,angle:17,clearance:3,reverse:false,
 step:1.2,scallop:.04,tolerance:.035,depth:1,prepared:true};
const fields={roughing:true,prepared:false,stepDown:.95,allowance:.18,useRest:false};
function tool(options={},overrides={}){
 return {tool:'ball',diameter:2.5,flute:12,operation:'parallel',rotaryFinish:{...setup,...options},...overrides};
}
const band={x0:-11.5198,x1:-.7766,a0:310,span:100};
const other={x0:1.2003,x1:11.7862,a0:142,span:75};
const third={...band,a0:70,span:115};
const selected=[band,other,third];
let probes=0;
const between=(a,b,u)=>a+(b-a)*u;

// Inspect the rounded NC envelope independently of stats.regions.
// For this proof the flat cutter bounds a ball too. Every point in either
// tool lies in the X/A projection of the moving disk extended along Z.
function verify(result,p,shape=model){
 const {paths,stats}=result,f=p.rotaryFinish,regions=f.regions,r=p.diameter/2;
 assert.equal(stats.regions.length,regions.length);
 assert.equal(stats.passes,paths.length);
 assert.equal(stats.points,paths.reduce((sum,row)=>sum+row.length,0));
 assert(stats.step<=f.step+eps);
 const seen=new Set();
 for(const path of paths){
  assert(path.length>=2);
  const [x,a]=path[0];
  const id=regions.findIndex(w=>{
   const d=((a-w.a0)%360+360)%360;
   return x>=w.x0-eps&&x<=w.x1+eps&&d<=w.span+eps;
  });
  assert(id>=0,'path starts outside the selection');
  const w=regions[id],start=w.a0+360*Math.floor((a-w.a0)/360);
  seen.add(id);
  for(let i=1;i<path.length;i++){
   const b=path[i-1],c=path[i];
   assert.notDeepEqual(b,c);
   const angle=Math.atan2(r,Math.min(b[2],c[2]))*deg;
   if(w.span<360){
    assert(Math.min(b[1],c[1])-angle>=start-eps,'tool crosses the lower angular wall');
    assert(Math.max(b[1],c[1])+angle<=start+w.span+eps,'tool crosses the upper angular wall');
   }
   for(let k=0;k<=4;k++){
    const t=k/4,x=between(b[0],c[0],t),z=between(b[2],c[2],t);
    assert(x-r>=w.x0-eps&&x+r<=w.x1+eps,'tool crosses X wall');
    if(shape===model){
     const axial=x-f.offsetX+L/2;
     const inner=(R-3.5*axial/L)*Math.cos(Math.PI/n);
     assert(z>=inner+(f.allowance??0)-eps,'machined through tapered part');
    }
    probes++;
   }
  }
 }
 assert.equal(seen.size,regions.length);
}
for(const strategy of ['circular','longitudinal','spiral']){
 const regions=strategy==='spiral'?[band,other].map(w=>({...w,span:360})):selected;
 for(const options of [{},{...fields}])for(const cutter of options.roughing?['flat','ball']:['ball']){
  const p=tool({strategy,regions,...options},{tool:cutter}),before=structuredClone(p);
  let last=-1;
  const result=rotarySurfacePaths(model,p,value=>{assert(value>=last&&value<=1);last=value;});
  assert.equal(last,1);
  verify(result,p);
  assert.deepEqual(p,before);
  const reverse=structuredClone(p);
  reverse.rotaryFinish.reverse=true;
  assert.deepEqual(rotarySurfacePaths(model,reverse),result,'drive reversal belongs to the post');
  const [left,right]=result.stats.regions;
  assert.equal(left.centerX0,-10.269);
  assert.equal(left.centerX1,-2.027);
  if(strategy!=='spiral'){
   assert(left.centerA0<0&&left.centerA1>0,'crosses 0 degrees without unwinding');
   assert(right.angularMargin>left.angularMargin,'deeper window reserves a wider angle');
   const translated=structuredClone(p);
   translated.rotaryFinish.regions[0].a0-=360;
   assert.deepEqual(rotarySurfacePaths(model,translated).paths,result.paths);
  }else{
   assert.equal(left.angularMargin,0);
   if(!options.roughing)assert.equal(result.paths.length,2);
  }
  if(options.roughing){
   assert(result.stats.layers>=3);
   assert.equal(result.stats.layerStarts.length,result.stats.layers);
   assert.equal(result.stats.layerStarts[0],0);
  }
 }
}

// Adjacent half-open windows are allowed. A positive overlap, including
// across 0° and the 360° equivalent of a negative angle, must be rejected.
const run=(regions,params={},cutter={})=>rotarySurfacePaths(model,tool({regions,...params},cutter));
{
 const p=tool({regions:[band,other]},{rotarySides:{left:6.3001,right:7.1024}});
 const original=structuredClone(p),result=rotarySurfacePaths(model,p);
 assert.deepEqual(p,original);
 assert.equal(result.stats.regions[0].centerX0,-8.449);
 assert.equal(result.stats.regions[1].centerX1,7.647);
 verify(result,p);
 // Intersect a stricter left clamp and a stricter right manual boundary.
 const restricted=rotarySurfacePaths(model,p,()=>{},'en',{lo:-7.3,hi:8.0,failure:'fixture'});
 assert.equal(restricted.stats.regions[0].centerX0,-7.3);
 assert.equal(restricted.stats.regions[1].centerX1,7.647);
 for(const sides of [{left:-1,right:0},{left:0,right:NaN},{left:14,right:5},{left:20,right:0},null,{}]){
  assert.throws(()=>rotarySurfacePaths(model,{...p,rotarySides:sides}),/left and right/);
 }
}
const adjacent=[band,{...band,a0:50,span:70},{...band,x0:band.x1,x1:other.x1}];
assert.doesNotThrow(()=>run(adjacent));
const all={...band,a0:-360,span:360};
for(const bad of [[],null,{},[undefined],Array(17).fill(band),[{...band,x0:-11.6001}],
 [{...band,x1:12.4001}],[{...band,x0:1}],[{...band,a0:361}],[{...band,a0:-361}],
 [{...band,a0:NaN}],[{...band,x1:Infinity}],[{...band,span:360.001}],[{...band,span:0}]]){
 assert.throws(()=>run(bad),/region/);
}
for(const pair of [[band,{...third,a0:49.9}],[band,{...third,a0:-360}],[all,band],[band,all]]){
 assert.throws(()=>run(pair),/overlap/);
}
assert.throws(()=>run([{...band,x1:band.x0+2.5001}]),/fit/);
assert.throws(()=>run([{...band,span:10}]),/fit/);
assert.throws(()=>run([{...other,span:30}]),/fit/);
assert.throws(()=>run([band],{strategy:'spiral'}),/360/);
assert.throws(()=>run([band],{step:.00001}),/large/);
assert.doesNotThrow(()=>run([band],{},{flute:3.6}));
assert.throws(()=>run([other],{},{flute:3.6}),/cutting length/);
for(const lang of ['pt','en','es','de','it','fr','ru','tr']){
 assert.throws(()=>rotarySurfacePaths(model,tool({regions:[band],strategy:'spiral'}),()=>{},lang),
  e=>e.message.includes('360')&&e.message.length>35);
}

// A periodic relief has the same physical X/A limits as a solid, including
// when its selected region crosses the original image seam.
const field=reliefMesh({width:9,height:9,tones:Uint8Array.from({length:81},(_,i)=>
 Math.round(127+120*Math.cos(i%9*Math.PI/4))),alpha:new Uint8Array(81).fill(255)},1,
 {widthMM:24,baseMM:3,reliefMM:1.5,samples:65,invert:false});
const photo=tool({regions:selected,mode:'relief',depth:2,angle:0,reverse:true});
verify(rotarySurfacePaths(field,photo),photo,field);

// Optional local replay using the same 64 mm fluted handle as rotary roughing.
const handleURL=new URL('../../../../surface-examples/Cabo-canelado.stl',import.meta.url);
if(existsSync(handleURL)){
 const input=readFileSync(handleURL),part=parseSTL(input.buffer.slice(input.byteOffset,input.byteOffset+input.byteLength));
 const prior=[],area={x0:-22,x1:22,a0:300,span:120};
 for(const [i,diameter] of [10,6,4].entries()){
  const region=i===2?{x0:-19,x1:19,a0:314,span:92}:area;
  const p=tool({regions:[region],strategy:'circular',diameter:40,length:98,angle:0,offsetX:0,clearance:5,
   step:[3,1.25,.6][i],scallop:.025,tolerance:.04,prepared:false,useRest:i>0,restLimit:2.5,
   ...(i<2?{roughing:true,allowance:i ? .2 : .6,stepDown:1.5}:{})},{tool:i?'ball':'flat',diameter,flute:16});
  const result=applyRotaryRest({p,...rotarySurfacePaths(part,p)},prior);
  verify(result,p,part);
  if(i===1)assert(result.stats.restRemovedMM>0);
  if(i===2){
   assert(result.stats.restMaxMM<.7);
   const wider=structuredClone(p);
   wider.rotaryFinish.regions=[area];
   assert.throws(()=>applyRotaryRest({p:wider,...rotarySurfacePaths(part,wider)},prior),/exceeds/);
  }
  prior.push({p,paths:result.paths});
 }
}
console.log('PASS: strict radial regions, compensated boundaries, multiple windows, seam, drive reversal, relief, rest and '+probes+' independent probes.');
