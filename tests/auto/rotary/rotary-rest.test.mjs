import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {applyRotaryRest} from '../../../src/cam/rotary/rotary-rest.js';
import {rotarySurfacePaths} from '../../../src/cam/rotary/rotary-surface.js';
import {parseSTL} from '../../../src/cam/engine.js';

const setup={mode:'model',strategy:'longitudinal',diameter:20,length:44,offsetX:0,offsetY:0,offsetZ:0,angle:0,
 clearance:2,reverse:false,step:1,scallop:.03,tolerance:.04,depth:1,prepared:false,stepDown:1.5,allowance:.2};
function job(paths,diameter=1,tool='ball',options={},stats={}){
 const rotaryFinish={...setup,roughing:true,useRest:true,restLimit:1,...options};
 return {paths,stats,p:{operation:'parallel',tool,diameter,flute:14,rotaryFinish}};
}
const line=(a,z,start=-5,end=5)=>[[start,a,z],[end,a,z]];
const donor=job([line(0,7.8)],6,'flat',{useRest:false});
const cross=Array.from({length:17},(_,i)=>[2*i-16,0,8.6]);
const blank=line(0,8.7),separate=line(105,9),columns=[[0,0,8.5],[0,360,8.5]];
const rough=job([blank,cross,separate,columns],1,'ball',{},
 {points:23,layers:3,layerStarts:[0,1,3],turns:1,stepDown:1.5});
const saved=structuredClone([donor,rough]),progress=[];
const {paths,stats}=applyRotaryRest(rough,[donor],v=>progress.push(v));
assert.deepEqual([donor,rough],saved,'never edit the source or previous paths');
assert.equal(progress[0],0);assert.equal(progress.at(-1),1);
assert(progress.every((x,i)=>!i||x>=progress[i-1]));
assert.deepEqual(applyRotaryRest(donor,[]),{paths:donor.paths,stats:donor.stats});
assert.equal(paths.length,4);
assert.deepEqual(paths.slice(2),[separate,columns],'air at both ends does not prove an entire revolution is clear');
assert(paths[0].at(-1)[0]<0&&paths[1][0][0]>0,'gap must require a retract');
assert.deepEqual(stats.layerStarts,[0,3]);assert.equal(stats.layers,2);assert.equal(stats.restOriginalLayers,3);
assert.equal(stats.turns,1);assert.equal(stats.restOperations,1);assert(stats.restApplied);
assert.equal(stats.passes,paths.length);assert.equal(stats.points,paths.flat().length);
assert.equal(stats.restRemovedSegments,stats.restOriginalSegments-stats.points+paths.length);
assert(stats.restRemovedMM>15&&stats.restRemovedMM<stats.restOriginalMM);
assert(stats.restMaxMM>=1.5&&stats.restMaxMM<1.51);
assert(stats.restCellMM>0&&stats.restCellMM<=.081);
assert.throws(()=>applyRotaryRest(job([blank]),[donor]),/No material/);

// Independently sample the entire ball and cylindrical flank along each
// discarded block. All in-stock points must already be in the flat sweep.
const key=(a,b)=>JSON.stringify([a,b]),cut=new Set();
for(const path of paths)for(let i=1;i<path.length;i++)cut.add(key(path[i-1],path[i]));
let checked=0,discarded=0;
for(const path of rough.paths)for(let i=1;i<path.length;i++){
 const a=path[i-1],b=path[i];
 if(cut.has(key(a,b)))continue;
 discarded++;
 for(let t=0;t<=20;t++)for(let j=0;j<20;j++)for(let k=0;k<=12;k++){
  const z=a[2]+k/8,r=k>=4?.5:Math.sqrt((k/8)*(1-k/8)),phi=j*Math.PI/10;
  const x=a[0]+(b[0]-a[0])*t/20+r*Math.cos(phi),y=r*Math.sin(phi);
  if(y*y+z*z>100)continue;
  assert(z>=7.8&&Math.max(0,Math.abs(x)-5)**2+y*y<=9);
  checked++;
 }
}
assert.equal(stats.restRemovedSegments,discarded);assert(checked>10000);

// A ball reaches its lowest point on axis only. Unlike a flat mill with
// the same diameter it cannot clear the adjacent low axial strip.
const edge=[[2.0,-1,8.2],[2.0,1,8.2]],centre=[[0,-1,8.2],[0,1,8.2]];
for(const tool of ['flat','ball']){
 const old=job([[[0,-10,7.8],[0,10,7.8]]],6,tool,{useRest:false});
 const next=job([centre,edge,separate],.25,'flat');
 assert.deepEqual(applyRotaryRest(next,[old]).paths,tool==='ball'?[edge,separate]:[separate]);
}
const seam=job([[[0,350,7.8],[0,385,7.8]]],6,'flat',{useRest:false});
const wrap=job([[[0,-716,8.8],[0,-709,8.8]],separate],1);
assert.deepEqual(applyRotaryRest(wrap,[seam]).paths,[separate]);
assert.deepEqual(applyRotaryRest(wrap,[donor,seam]).paths,[separate]);
const multi=job([[[0,-540,8.0],[0,900,8.0]]],5,'flat',{useRest:false});
const finish=job([[[0,0,7.6],[0,720,7.6]]],2,'ball',{roughing:false,restLimit:.45});
const out=applyRotaryRest(finish,[multi]);
assert.equal(out.paths,finish.paths);assert.equal(out.stats.restRemovedSegments,0);
assert(out.stats.restMaxMM>=.4&&out.stats.restMaxMM<=.405);
// An interrupted previous operation leaves the second turn unprepared.
// Recheck the radial step at interior positions along every original NC
// segment against an independent, initially solid cylinder.
{
 const path=[[-7,90,9.7],[-6,96,6.4],[-5,120,6.6],[-4,142,9.9],[-3,173,5.6],[-2,179,6.7]];
 const f=job([path],2,'ball',{roughing:false,restLimit:.46,prepasses:true});
 const prev=job([line(-20,9)],2,'flat',{stepDown:.35,useRest:false});
 const saved=structuredClone(f);
 const result=applyRotaryRest(f,[prev],()=>{},'en',()=>false);
 assert.deepEqual(f,saved);
 assert.equal(result.stats.prepassStep,.35);
 assert(result.stats.restBeforeMM>4&&result.stats.restMaxMM<=.46);
 assert.deepEqual(result.paths.at(-1),path);
 assert.equal(result.paths.length,result.stats.prepasses+1);
 assert.equal(result.stats.points,result.paths.flat().length);
 const seen=new Map();
 for(const row of result.paths)for(let k=1;k<row.length;k++){
  const a=row[k-1],b=row[k],index=path.findIndex(q=>q[0]===a[0]);
  assert(index>=0);assert.equal(path[index+1][0],b[0]);
  assert.equal(a[1],path[index][1]);assert.equal(b[1],path[index+1][1]);
  for(let j=0;j<=10;j++){
   const at=(a,b)=>a[2]+(b[2]-a[2])*j/10;
   const z=at(a,b),key=index*11+j,last=seen.get(key)??10;
   assert(z>=at(path[index],path[index+1])-1e-8);
   assert(last-z<=.3500001&&last>=z-1e-8);
   seen.set(key,z);
  }
 }
 assert.throws(()=>applyRotaryRest(job([path],2,'ball',{roughing:false,restLimit:.46}),[prev]),/limit/);
 assert.throws(()=>applyRotaryRest(job([path],2,'ball',{roughing:false,prepasses:'yes'}),[prev]));
 const thin=structuredClone(finish);thin.p.rotaryFinish.prepasses=true;
 assert.deepEqual(applyRotaryRest(thin,[multi]),out);
}
// An uncovered side wall must block a wide tool even if the tip was clear.
const shallow=job([line(0,7.8,-1,1)],2,'ball',{roughing:false,restLimit:.6});
assert.throws(()=>applyRotaryRest(shallow,[job([line(0,7.9)],.6,'flat',{useRest:false})]),/limit/);
for(const lang of ['pt','en','es','it','fr','de']){
 assert.throws(()=>applyRotaryRest(finish,[donor],()=>{},lang),e=>e.message.includes('2.4')&&e.message.includes('0.45'));
}
for(const previous of [[],null,[finish],[job([],1)],[job([[[0,0,2],[1,5,NaN]]])],
 [job([line(0,7.8)],2,'vbit')],[job([line(0,7.8)],2,'ball',{offsetX:1})]]){
 assert.throws(()=>applyRotaryRest(finish,previous));
}
const tooShort=structuredClone(donor);tooShort.p.flute=1;
assert.throws(()=>applyRotaryRest(finish,[tooShort]));
assert.throws(()=>applyRotaryRest(job([blank],1,'ball',{roughing:false,restLimit:0}),[donor]));

// Exercise the complete geometric pipeline on the local example when
// available. The numerical and safety tests above require no external STL.
const fixture=new URL('../../../../surface-examples/Cabo-canelado.stl',import.meta.url);
if(existsSync(fixture)){
 const bytes=readFileSync(fixture);
 const model=parseSTL(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength));
 const previous=[];
 for(const [tool,diameter,step,allowance] of [['flat',10,3,.6],['ball',6,1.25,.2],['ball',4,.6,0]]){
  const roughing=diameter!==4;
  const {p}=job([],diameter,tool,{diameter:40,length:98,step,scallop:.025,clearance:3,
   strategy:roughing?'longitudinal':'spiral',roughing,allowance,useRest:previous.length>0,restLimit:2.5});
  p.flute=25;
  const result={p,...rotarySurfacePaths(model,p)};
  const {paths,stats}=applyRotaryRest(result,previous);
  if(diameter===6){
   assert(stats.restRemovedMM>100&&stats.restRemovedSegments>0);
   assert(stats.layerStarts.every((i,k)=>k?i>stats.layerStarts[k-1]:i===0));
   assert.equal(stats.passes,paths.length);
   console.log('Cabo: re-roughing travel',stats.restOriginalMM.toFixed(1),'mm, saved',stats.restRemovedMM.toFixed(1),'mm');
  }else if(diameter===4){
   assert.equal(paths,result.paths);assert.equal(stats.restOperations,2);
   assert(stats.restMaxMM>0&&stats.restMaxMM<=2.5);
   console.log('Cabo: maximum estimated finishing stock',stats.restMaxMM,'mm');
  }
  previous.push({p,paths});
 }
}
console.log('PASS: conservative XZA rest map,',checked,'air probes, flank engagement, A seam, layer bookkeeping and finishing limit.');
