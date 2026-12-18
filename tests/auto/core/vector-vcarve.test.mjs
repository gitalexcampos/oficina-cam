import assert from 'node:assert/strict';
import fs from 'node:fs';
import {readDXF,prepareDXFDrawing,dxfStockModel,dxfPaths} from '../../../src/importers/dxf.js';
import {generate,gcode,fromWork} from '../../../src/cam/engine.js';
import {Simulation,motionPlan} from '../../../src/simulation/simulation.js';
import {cutterProfile} from '../../../src/tools/cutter.js';
import {vcarveRegions,vcarvePick} from '../../../src/cam/2d/vector-vcarve.js';
import {ncMotionRecords} from '../../helpers/nc-test-parser.mjs';
import {parseProject,serializeProject} from '../../../src/projects/project.js';
import {translateText} from '../../../src/i18n/i18n.js';

const tool={id:'vtest',name:'V60',toolNumber:21,tool:'vbit',diameter:8,flute:8,tipDiameter:0,vAngle:60,flutes:2,feed:600,plunge:120,rpm:12000,notes:''};
const setup={top:.3,marginX:0,marginY:0,bottomMargin:0,originRef:'model',originZ:'stock-top',originPoint:4,originAxis:'y+'};
const params={...setup,...tool,operation:'vcarve',dxfProfileIds:[0],areaMode:'dxf-profile',direction:'x',resolution:.1,depth:4,safe:6,allowance:0,step:1,limitTopRef:'stock-top',limitBottomRef:'stock-bottom'};
const load=name=>dxfStockModel(prepareDXFDrawing(readDXF(fs.readFileSync(new URL('../../fixtures/vcarve/'+name+'.dxf',import.meta.url),'utf8')),{unit:'mm',thickness:8,name:name+'.dxf'}));
const near=(v,t,tol=1e-7)=>assert.ok(Math.abs(v-t)<=tol,`${v} != ${t}`);
function within([x,y],loop){
 let count=0;
 for(let i=1;i<loop.length;i++){
  const [ax,ay]=loop[i-1],[bx,by]=loop[i];
  if((ay>y)!==(by>y)&&x<ax+(y-ay)*(bx-ax)/(by-ay))count++;
 }
 return count%2===1;
}
function clearance([x,y],loop){
 let dist=Infinity;
 for(let i=1;i<loop.length;i++){
  const [a,b]=loop[i-1],[c,d]=loop[i],dx=c-a,dy=d-b,t=Math.max(0,Math.min(1,((x-a)*dx+(y-b)*dy)/(dx*dx+dy*dy)));
  dist=Math.min(dist,Math.hypot(x-a-t*dx,y-b-t*dy));
 }
 return dist;
}
function checkNC(model,p,result,regions,annulus){
 const motions=motionPlan(result).segments,moves=ncMotionRecords(gcode(result).split('\n')).moves;
 assert.equal(moves.length,motions.length);
 for(const [i,{a,b,kind}] of motions.entries()){
  const [mode,x,y,z]=moves[i];assert.equal(mode==='G0',kind==='rapid');
  fromWork([x,y,z],result.origin).forEach((v,j)=>near(v,b[j],.00051));
  if(kind==='rapid'&&(a[0]!==b[0]||a[1]!==b[1]))near(Math.min(a[2],b[2]),p.safe);
  for(let j=0;j<=6;j++){
   const q=a.map((v,k)=>v+(b[k]-v)*j/6),depth=p.top-q[2];
   if(depth<1e-8)continue;
   const radius=p.tipDiameter/2+depth*Math.tan(p.vAngle*Math.PI/360);
   assert.ok(depth<=Math.min(p.flute,p.depth)+1e-8&&2*radius<=p.diameter+1e-8);
   if(annulus){const r=Math.hypot(q[0]-10,q[1]-10);assert.ok(r-radius>=7-1e-8&&r+radius<=10+1e-8);}
   else{
    const region=regions.find(r=>within(q,r.loops[0]));assert.ok(region);
    for(const loop of region.loops)assert.ok(clearance(q,loop)>=radius-1e-7);
   }
  }
 }
}
for(const name of ['Letra-O','Cunha','Logo','Duas-regioes']){
 const model=load(name),dxfProfileIds=name==='Duas-regioes'?[0,4]:[0],regions=vcarveRegions(model.dxf,dxfProfileIds);
 for(const [tipDiameter,depth] of [[0,4],[.8,4],[.8,.45]]){
  const p={...params,tipDiameter,depth,dxfProfileIds},r=generate(model,p),report=r.vcarve;
  checkNC(model,p,r,regions,name==='Letra-O');
  if(name==='Letra-O'){
   assert.equal(report.holes,1);assert.equal(r.paths.length,depth===.45?2:1);
   assert.throws(()=>vcarvePick(model.dxf,[10,10]),/furo/);
   const sim=new Simulation(r,{quality:'finish'});while(!sim.advance(sim.plan.duration,100000,Infinity)){}
   const {x0,y0,nx,dx,dy,heights}=sim.stock,z=(x,y)=>heights[Math.floor((y-y0)/dy)*nx+Math.floor((x-x0)/dx)];
   near(z(10,10),p.top,1e-6);
   if(r.paths.length===1){
    let columns=0;for(let i=0;i<nx;i++){const x=x0+(i+.5)*dx;if(x>10&&z(x,10)<p.top-1e-5)columns++;}
    near(columns*dx,2*cutterProfile(p).radiusAtHeight(report.peakDepth),2*dx+.003);
   }
   const mid=r.paths[0][0];assert.ok(z(mid[0],mid[1])<p.top-.25);
  }
  if(name==='Cunha'&&depth===4){
   const points=r.paths.flat(),wide=points.filter(([x])=>x<8),narrow=points.filter(([x])=>x>18);
   assert.ok(wide.length&&narrow.length);assert.ok(Math.min(...wide.map(q=>q[2]))<Math.min(...narrow.map(q=>q[2]))-.5);
   if(tipDiameter)assert.ok(Math.max(...points.map(q=>q[0]))<23);
  }
  if(depth===.45)assert.ok(report.residualArea>2);
  if(name==='Duas-regioes')assert.ok(r.paths.every(row=>row.every(q=>q[0]<9)||row.every(q=>q[0]>13)));
  console.log(name,'tip',tipDiameter,'limit',depth,'Z depth',report.minDepth.toFixed(3),report.peakDepth.toFixed(3),'residual mm²',report.residualArea.toFixed(2),'rejected',report.rejected);
 }
}
const model=load('Letra-O'),result=generate(model,params);
for(const restriction of [{flute:.3},{vAngle:130,diameter:2},{depth:.3}]){
 const p={...params,...restriction},r=generate(model,p);
 assert.ok(r.vcarve.peakDepth<=Math.min(p.depth,p.flute,cutterProfile(p).coneHeight)+1e-8);
 assert.ok(r.vcarve.residualArea>2);
}
const doc={name:'Ensaio',modelName:'O',originalModel:model,rotation:[0,0,0],setup,draft:{parameters:params,toolNumber:21},operations:[{id:1,name:'Entalhe em V',toolNumber:21,parameters:params}],tools:[tool]};
const raw=serializeProject(doc);assert.equal(JSON.parse(raw).version,14);
const parsed=parseProject(raw);assert.deepEqual(generate(parsed.originalModel,parsed.operations[0].parameters).paths,result.paths);
for(const changes of [{tool:'flat'},{vAngle:180},{tipDiameter:9},{dxfProfileIds:[1]},{dxfProfileIds:[]},{areaMode:'stock'}])assert.throws(()=>generate(model,{...params,...changes}));
const bad=JSON.parse(raw);bad.operations[0].parameters.dxfProfileIds=[1];assert.throws(()=>parseProject(JSON.stringify(bad)),/furo/);
const polygon=(pts,start=0)=>pts.map((a,i)=>({a,b:pts[(i+1)%pts.length],ring:start}));
const square=(lo,hi,start)=>polygon([[lo,lo],[hi,lo],[hi,hi],[lo,hi]],start);
const nested={segments:[...square(0,20,0),...square(3,17,4),...square(6,14,8)]};
assert.deepEqual(vcarveRegions(nested,[0])[0].holes,[4]);assert.deepEqual(vcarveRegions(nested,[0])[0].islands.map(r=>r.id),[8]);
assert.deepEqual(vcarveRegions(nested,[0,8])[0].islands,[]);
const islandModel=dxfStockModel({...nested,thickness:8});
const isIsland=q=>q[0]>=6&&q[0]<=14&&q[1]>=6&&q[1]<=14;
assert.ok(generate(islandModel,params).paths.every(row=>row.every(q=>!isIsland(q))));
assert.ok(generate(islandModel,{...params,dxfProfileIds:[0,8]}).paths.some(row=>row.every(isIsland)));
assert.equal(vcarvePick(nested,[8,8]),8);assert.throws(()=>vcarvePick(nested,[4,4]),/furo/);
for(const segments of [polygon([[0,0],[6,6],[0,6],[6,0]]),[...square(0,8,0),...square(4,12,4)],[...square(0,8,0),...square(8,12,4)]]){
 assert.throws(()=>vcarveRegions({segments},[0]),/ambíguos/);
}
assert.throws(()=>vcarveRegions({segments:[{a:[0,0],b:[1,0]}]},[0]),/fechados/);
assert.equal(translateText('Este contorno é um furo preservado.','en'),'This contour is a preserved hole.');
assert.equal(translateText('Entalhe em V','es'),'Tallado en V');
console.log('PASS V-Carve: independent swept cross-sections, real circle boundaries, islands, invalid topology, variable depth, safe links, NC parity, simulation and editable project.');
