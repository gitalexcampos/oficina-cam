import assert from 'node:assert/strict';
import test from 'node:test';
import {generate,gcode,resolveMachiningLimits,validate} from '../../../src/cam/engine.js';
import {futureDrillCaps} from '../../../src/cam/2d/future-drill-caps.js';
import {measureCamKernel} from '../../../src/cam/cam-kernel.js';
import {motionPlan,createStock,removeSweep} from '../../../src/simulation/simulation.js';

// Three square patches share exact edge vertices. The central ring bounds a
// raised island, the others descend to the underside of the plate.
const plane=-3,base=-8,centres=[[8,8],[24,8],[40,8]],n=32;
function plate({blind=false,oval=false}={}){
 const triangles=[],areaFaces=[],wall=[];
 function quad(a,b,c,d){triangles.push([...a,...b,...c],[...a,...c,...d]);}
 for(const [j,[x,y]] of centres.entries()){
  const boss=j===1,z=boss?0:blind?-6:base;
  const corner=[[-8,-8],[8,-8],[8,8],[-8,8]];
  function outside(i,h){
   const k=Math.floor(i/8)%4,a=corner[k],b=corner[(k+1)%4],f=i%8/8;
   return [x+a[0]+f*(b[0]-a[0]),y+a[1]+f*(b[1]-a[1]),h];
  }
  function ring(i,h){
   const angle=2*Math.PI*(i%n)/n-3*Math.PI/4;
   return [x+3*Math.cos(angle),y+(oval?3.1:3)*Math.sin(angle),h];
  }
  for(let i=0;i<n;i++){
   const a=ring(i,plane),b=ring(i+1,plane),c=ring(i,z),d=ring(i+1,z);
   areaFaces.push(triangles.length,triangles.length+1);
   quad(a,outside(i,plane),outside(i+1,plane),b);
   if(!j)wall.push(triangles.length);
   quad(b,d,c,a);
   if(boss||blind)triangles.push([x,y,z,...c,...d],[x,y,base,...outside(i+1,base),...outside(i,base)]);
   else quad(d,outside(i+1,base),outside(i,base),c);
   const u=outside(i,plane),v=outside(i+1,plane);
   if(u[1]===v[1]||u[0]===v[0]&&[0,48].includes(u[0]))quad(u,outside(i,base),outside(i+1,base),v);
  }
 }
 return {model:{size:[48,16,-base],triangles},areaFaces,wall};
}
const setup={marginX:1,marginY:1,top:0,bottomMargin:0,originRef:'stock',originPoint:4,originZ:'custom',originZValue:.3214,originAxis:'y+',
 limitTopRef:'stock-top',limitBottomRef:'model-bottom',resolution:.4,feed:700,plunge:200,rpm:8000,safe:7,flute:14};
const drill={...setup,operation:'drill',areaMode:'stock',tool:'drill',diameter:6,drillCycle:'peck',drillPeck:2,drillRetract:1,
 drillAngle:118,drillHoles:[{kind:'manual',xy:centres[0]}]};
const fixture=plate();
const rough={...setup,operation:'contours2d',tool:'flat',diameter:3,depth:2,step:1,allowance:.2,direction:'x',areaMode:'faces',
 areaFaces:fixture.areaFaces,meshMode:'adaptive',meshTolerance:.1,contourMultiLayer:true};
const adaptive={...rough,operation:'adaptive3d',adaptiveLoad:1,adaptiveHelixDiameter:1.5,adaptiveRampAngle:3,adaptiveFineStep:0};
const context={futureDrills:[drill]};
function caps({model,areaFaces}=fixture,d=drill,p=rough){
 return futureDrillCaps(model,{...p,areaFaces},resolveMachiningLimits(model.size,p),[d],parameters=>{
  validate(parameters,model);
  return resolveMachiningLimits(model.size,parameters);
 });
}

test('only complete matching downward cylindrical openings are eligible',()=>{
 assert.equal(caps().triangles.length,n);
 assert.equal(caps(fixture,{...drill,drillCycle:'simple',drillHoles:centres.map(xy=>({xy,kind:'manual'}))}).triangles.length,2*n);
 assert.equal(caps(plate({blind:true}),{...drill,limitBottomOffset:2}).triangles.length,n);
 assert.equal(caps(plate({blind:true})),undefined);
 assert.equal(caps(plate({oval:true})),undefined);
 for(const patch of [{originAxis:'x+'},{originPoint:3},{marginY:2},{top:1},{bottomMargin:1},{rotaryAngle:0},{assemblyIds:[1]},
  {setupId:'another'},{workOffset:'G55'},{originZValue:.3215},
  {operation:'tap'},{tool:'flat'},{drillCycle:'center'},{feed:0},{drillPeck:0},{diameter:6.01},{limitBottomOffset:3},
  {drillAngle:45},{drillHoles:[{kind:'manual',xy:[8.01,8]}]},{drillHoles:[{kind:'manual',xy:centres[1]}]},
  {drillHoles:[{kind:'step',xy:centres[0],radius:3,z:0}]},{drillHoles:[{kind:'step',xy:centres[0],radius:2,z:plane}]}])
  assert.equal(caps(fixture,{...drill,...patch}),undefined,JSON.stringify(patch));
 for(const change of [
  ({areaFaces})=>areaFaces.splice(1,1),
  ({areaFaces,wall})=>areaFaces.push(wall[0]),
  ({model,wall})=>model.triangles[wall[2]][3]+=.03,
  ({model,wall})=>model.triangles.push(model.triangles[wall[2]]),
  ({model,wall})=>model.triangles[wall[1]+1]=model.triangles[wall[2]],
  ({model})=>model.triangles.push([4,8,-5,12,8,-5,12,8,-6]),
  ({model})=>model.triangles.push([7,8,0,8,7,0,9,9,0])
 ]){
  const f=plate();change(f);
  assert.equal(caps(f),undefined,String(change));
 }
 const partial=plate({blind:true});
 partial.model.triangles[partial.wall.at(-1)+2]=partial.model.triangles[partial.wall.at(-1)+3];
 assert.equal(caps(partial,{...drill,limitBottomOffset:2}),undefined);
 const crowded=plate(),buried=[6,6,-8,8,8,-8,7,8,-8];
 crowded.model.triangles.push(...Array(10000).fill(buried));
 assert.equal(caps(crowded),undefined,'overlapping-facet budget fails closed');
});

function distance([x,y],a,b){
 const dx=b[0]-a[0],dy=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy||1)));
 return Math.hypot(a[0]+t*dx-x,a[1]+t*dy-y);
}
for(const p of [rough,adaptive])test(p.operation+' keeps the floor, island, stock and unplanned hole in both kernels',()=>{
 const {model}=fixture,original=structuredClone([model,p,context]);
 const previous=process.env.OFICINA_CAM_CORE_JS;
 let code;
 try{
  for(const js of [false,true]){
   if(js)process.env.OFICINA_CAM_CORE_JS='1';else delete process.env.OFICINA_CAM_CORE_JS;
   const measurement=measureCamKernel(),result=generate(model,p,undefined,context);
   assert.equal(measurement.completed>0,!js);
   assert.deepEqual(result.p.areaFaces,p.areaFaces);
   assert.equal(result.area.selected,p.areaFaces.length);
   assert.deepEqual([model,p,context],original);
   const stock=createStock(result,{quality:'finish'}),near=centres.map(()=>Infinity);
   let minimum=Infinity;
   for(const {kind,a,b} of motionPlan(result).segments){
    const before=stock.removed;
    removeSweep(stock,a,b,result.p);
    if(kind==='rapid')assert.ok(stock.removed-before<1e-7,'rapid enters stock');
    if(Math.min(a[2],b[2])>=0)continue;
    minimum=Math.min(minimum,a[2],b[2]);
    centres.forEach((xy,i)=>near[i]=Math.min(near[i],distance(xy,a,b)));
   }
   assert.ok(stock.removed>0);
   assert.ok(minimum>=plane+p.allowance-1e-8&&minimum<plane+p.allowance+.004);
   assert.ok(near[0]<p.diameter/2,'rough across the future drill');
   assert.ok(near[1]>4.6&&near[2]>4.6,'retain island and unplanned bore');
   if(code===undefined)code=gcode(result);else assert.equal(gcode(result),code);
  }
 }finally{
  measureCamKernel(false);
  if(previous===undefined)delete process.env.OFICINA_CAM_CORE_JS;else process.env.OFICINA_CAM_CORE_JS=previous;
 }
});

test('unproven intent is inert, previous heights and shallower limits remain binding',()=>{
 const {model}=fixture;
 const p={...rough,contourMultiLayer:false,contourHeight:'previous',contourPreviousZ:-7};
 const result=generate(model,p,undefined,context);
 assert.ok(result.contours.z>=plane+p.allowance&&result.contours.z<plane+p.allowance+.001);
 const shallow=generate(model,{...rough,limitBottomOffset:6,contourOrder:'cavity'},undefined,context);
 assert.ok(shallow.contours.z>=-2+p.allowance);
 const unchanged=generate(model,rough);
 const invalid=generate(model,rough,undefined,{futureDrills:[null,{}, {...drill,flute:1},{...drill,workOffset:'G55'}]});
 assert.equal(gcode(unchanged),gcode(invalid));
 assert.deepEqual(unchanged.area,invalid.area);
 const actual=generate(model,drill,undefined,context);
 assert.deepEqual(actual.paths,generate(model,drill).paths);
});

test('adaptive engagement uses the same face mask and axial stop',()=>{
 const result=generate(fixture.model,{...adaptive,adaptiveEngagement:true},undefined,context);
 const {h,nx,rawMask}=result.area;
 assert.deepEqual(centres.map(([x,y])=>rawMask[Math.floor(y/h)*nx+Math.floor(x/h)]),[1,0,0]);
 assert.ok(result.paths.every(row=>row.every(point=>point[2]>=plane+adaptive.allowance)));
});

test('CAD face counts and tolerances survive a virtual cap, fixture checks still run',()=>{
 const {model,areaFaces}=fixture;
 const ids=new Set(areaFaces),ordered=[...areaFaces.map(i=>model.triangles[i]),...model.triangles.filter((_,i)=>!ids.has(i))];
 const cad={...model,triangles:ordered,cadFaceRanges:[{id:'floor',first:0,last:areaFaces.length-1}],cadTessellationToleranceMM:.02};
 const p={...adaptive,cadFaces:['floor'],areaFaces:[]};
 const fixturePin={type:'cylinder',id:'pin',name:'Pin',x:8,y:8,z:-5,diameter:2,height:14,clearance:.1};
 const result=generate(cad,p,undefined,{...context,fixtures:[fixturePin]});
 assert.equal(result.area.selected,1);
 assert.equal(result.area.cad,true);
 assert.equal(result.area.rawMask[Math.floor(8/result.area.h)*(result.area.nx+1)],1);
 assert.deepEqual(result.p.cadFaces,['floor']);
 assert.ok(result.fixtureAvoidance.raisedSafeZ);
 for(const {a,b} of motionPlan(result).segments)if(Math.min(a[2],b[2])<0)assert.ok(distance(centres[0],a,b)>2.5);
});
