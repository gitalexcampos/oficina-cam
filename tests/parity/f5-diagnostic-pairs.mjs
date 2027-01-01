// @ts-check
// P24 lot 1, production worker inputs. Same distributions as diag-cross.mjs
// (see p24-258d0364/ORIGEM.sha256). The worker receives neither JS verdicts
// nor precomputed rings. Compare successful output bytes within each target.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {dxfStockModel,readDXF,prepareDXFDrawing} from '../../src/importers/dxf.js';
import {closedProfileSeed,resolveProfileGeometry} from '../../src/cam/2d/profile-2d.js';
import {createClosedContourGeometry} from '../../src/cam/3d/cavity.js';
import {runEdge} from './f5-diagnostic-edge.mjs';

const root='artifacts/131/p24-diagnostic-01/';
const prior=root+'machining.before.exe';
const oldWasm='artifacts/131/profile-inclusion-02/machining_web_bg.wasm';
const sha=data=>createHash('sha256').update(data).digest('hex');
assert.equal(sha(readFileSync(prior)),'8a23fadad05f9987316d2352b646b165258be938dc873ca407833dd54c02dd8e');
assert.equal(sha(readFileSync(oldWasm)),'21b774dbee26661c20a3637d9f44aaf8df3d06108ff33f4758edee578e2097fe');
const generic='unsupported planar context';
const specific='O percurso externo invade outro contorno selecionado. Ajuste o offset, a largura ou a fresa.';
function request(centers,radii,rho,allowance,profileWidth){
 const raw=[0,'SECTION',2,'HEADER',9,'$INSUNITS',70,4,0,'ENDSEC',0,'SECTION',2,'ENTITIES',
  0,'LWPOLYLINE',90,4,70,1,10,0,20,0,10,100,20,0,10,100,20,90,10,0,20,90,
  ...centers.flatMap(([x,y],i)=>[0,'CIRCLE',10,x,20,y,40,radii[i]]),0,'ENDSEC',0,'EOF',''].join('\n');
 const model=dxfStockModel(prepareDXFDrawing(readDXF(raw),{unit:'mm',thickness:8,name:'test.dxf'}));
 const p={operation:'profile2d',profilePassMode:'multiple',tool:'flat',diameter:rho*2,flute:12,reach:25,flutes:2,
  feed:1200,plunge:300,rpm:12000,direction:'x',step:Math.min(1,rho),resolution:.15,depth:1.5,safe:10,allowance,
  top:0,marginX:0,marginY:0,bottomMargin:0,originRef:'stock',originZ:'stock-top',originPoint:0,
  areaMode:'dxf-profile',limitTopRef:'stock-top',limitBottomRef:'custom',limitBottomOffset:-3,
  profileWidth,profileRampAngle:5,silhouetteSide:'outside',dxfProfileIds:centers.map((_,i)=>4+i)};
 return {model,p};
}
function* samples(){
 for(let u=-12;u<=12;u++){
  yield request([[20,20],[20+(10+.0055+u*2**-49),20]],[4,4],1,0,0);
 }
 for(const seed of [5,11,23,47]){
  let state=seed;
  const rnd=()=>{
   state=(state*1664525+1013904223)%4294967296;
   return state/4294967296;
  };
  for(let n=0;n<1500;n++){
   const rho=[.5,1,1.5,3][n%4];
   const radii=[2+rnd()*9,2+rnd()*9];
   const angle=rnd()*2*Math.PI;
   const kind=n%10;
   const sum=radii[0]+radii[1];
   const d=kind===0?rnd()*sum:kind===1?Math.abs(radii[0]-radii[1])*rnd():
    sum+2*rho+(kind<8?.0025+rnd()*.004:rnd()*.4-.2);
   const x=n%5?32+rnd()*8:30;
   const y=30+rnd()*6;
   const dest=kind===9?[x+d,y]:[x+d*Math.cos(angle),y+d*Math.sin(angle)];
   yield request([[x,y],dest],radii,rho,n%7?0:.05,n%11?0:.1);
  }
 }
}

// Observe the JS neighbor query independently. This is only a diagnostic
// oracle. It can never relax a refusal or validate a toolpath.
function reason({model,p}){
 const {profiles}=resolveProfileGeometry(model,p);
 const limit=p.diameter/2+.0015;
 for(const [i,profile] of profiles.entries()){
  const {center,radius}=profile.circle;
  const r=radius+(p.diameter/2+p.allowance+p.profileWidth+.004);
  const count=Math.max(48,Math.ceil(Math.PI/Math.acos(Math.max(-1,1-.001/r))));
  const x=Array.from({length:count},(_,j)=>{
   const angle=j*2*Math.PI/count;
   return [center[0]+r*Math.cos(angle),center[1]+r*Math.sin(angle)];
  });
  x.push(x[0]);
  const w=profiles[1-i].loop;
  const g=createClosedContourGeometry(w.slice(0,-1),closedProfileSeed(w),true,{});
  const {min,max}=g.bounds;
  const axes=[0,1].map(k=>x.map(q=>q[k]));
  if(axes.some((v,k)=>Math.min(...v)>max[k]+limit||Math.max(...v)<min[k]-limit))continue;
  for(let j=1;j<x.length;j++)if(g.segmentClearance(x[j-1],x[j])<limit)return specific;
 }
 return generic;
}
function windows(exe,batch){
 const lines=execFileSync(exe,{input:batch.join('\n')+'\n',encoding:'utf8',maxBuffer:32e6}).trim().split(/\r?\n/);
 assert.equal(lines.length,batch.length);
 return lines;
}

const stats={total:0,unchanged:0,explained:0,stillGeneric:0,boundaryJS:0};
const digest=createHash('sha256');
async function check(page,inputs){
 const batch=inputs.map(v=>JSON.stringify(v));
 const before=windows(prior,batch);
 const after=windows(root+'machining.exe',batch);
 const edge=await page.evaluate(items=>items.map(raw=>{
  const older=globalThis.runP24(raw,true);
  const current=globalThis.runP24(raw);
  if(older.expected!==current.expected)throw Error('WASM changed a result');
  return [older.error??null,current.error??null];
 }),batch);
 for(const [i,item] of inputs.entries()){
  const pos=stats.total++;
  const from=JSON.parse(before[i]);
  const to=JSON.parse(after[i]);
  const diagnostic=reason(item);
  if(pos<25&&diagnostic===specific)stats.boundaryJS++;
  if(from.error){
   assert.equal(from.error,generic,'prior '+pos);
   assert.deepEqual(to,{error:diagnostic},'diagnostic '+pos);
   if(diagnostic===specific)stats.explained++;
   else stats.stillGeneric++;
  }else{
   assert(from.expected.paths.length>0,'no paths '+pos);
   assert.equal(diagnostic,generic,'unexpected JS warning '+pos);
   assert(before[i]===after[i],'Windows changed a result '+pos);
   stats.unchanged++;
  }
  assert.deepEqual(edge[i],[from.error??null,to.error??null],'Edge '+pos);
  digest.update(batch[i]+'\n'+sha(before[i])+' '+sha(after[i])+'\n');
 }
 if(stats.total===25||stats.total%500===25)console.log(JSON.stringify(stats));
}
await runEdge(async page=>{
 let group=[];
 for(const input of samples()){
  group.push(input);
  if(group.length===25){
   await check(page,group);
   group=[];
  }
 }
 assert.equal(stats.total,6025);
 assert.equal(stats.boundaryJS,10);
 assert(stats.unchanged>0&&stats.explained>0&&stats.stillGeneric>0);
 const three=JSON.stringify(request([[20,20],[27,20],[49,20]],[4,4,4],1,0,0));
 for(const exe of [prior,root+'machining.exe'])assert.deepEqual(JSON.parse(windows(exe,[three])[0]),{error:generic});
 const third=await page.evaluate(raw=>[true,false].map(old=>globalThis.runP24(raw,old)),three);
 assert.deepEqual(third,[{error:generic},{error:generic}]);
 console.log('three profiles unchanged',digest.digest('hex'));
});
