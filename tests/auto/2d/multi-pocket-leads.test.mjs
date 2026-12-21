import test from 'node:test';
import assert from 'node:assert/strict';
import {generate,gcode,fromWork} from '../../../src/cam/engine.js';
import {motionPlan,createStock,removeSweep} from '../../../src/simulation/simulation.js';
import {readDXF,prepareDXFDrawing,dxfStockModel,dxfPaths} from '../../../src/importers/dxf.js';
import {detectCavity} from '../../../src/cam/3d/cavity.js';
import {ncMotionRecords} from '../../helpers/nc-test-parser.mjs';
import {leadErrors} from '../../../src/cam/leads/options.js';

const raw=[0,'SECTION',2,'ENTITIES',0,'CIRCLE',10,10,20,10,40,10,0,'LWPOLYLINE',90,4,70,1,
 ...[[50,0],[74,0],[74,20],[50,20]].flatMap(([x,y])=>[10,x,20,y]),0,'ENDSEC',0,'EOF',''].join('\n');
const drawing=dxfStockModel(prepareDXFDrawing(readDXF(raw),{unit:'mm',thickness:14,name:'two.dxf'}));
const common={operation:'contours2d',tool:'flat',diameter:4,flute:16,reach:25,step:1.3,resolution:.36,
 meshMode:'adaptive',meshTolerance:.05,feed:1100,plunge:250,rpm:15000,safe:6,depth:4,allowance:.2,
 marginX:0,marginY:0,top:0,bottomMargin:0,direction:'x',originRef:'stock',originPoint:0,
 originZ:'stock-top',limitTopRef:'stock-top',limitBottomRef:'model-bottom',contourMultiLayer:true};
const dxf={...common,areaMode:'dxf-profile',dxfProfileIds:dxfPaths(drawing.dxf).map(path=>path.id),
 contourDepthMode:'fixed',contourDepth:12};
const pick=(x,y,kind='point')=>({kind,x,y});
const required=(ref,...additional)=>({mode:'required',...ref,...(additional.length?{additional}:{})});
const entry=required(pick(61,10),pick(10,10,'center'));
const exit=required(pick(10,12),pick(64,14));
const leads={enabled:true,entry,exit};

// Synthetic STL geometry. By default the left pocket ends one layer earlier.
function plate(gap=30,leftDepth=8){
 const triangles=[];
 const quad=(a,b,c,d)=>triangles.push([...a,...b,...c],[...a,...c,...d]);
 function patch(x,y,X,Y,z){
  const row=[[x,y,z],[X,y,z],[X,Y,z],[x,Y,z]];
  quad(...row);
  if(z)for(const [i,a] of row.entries()){
   const b=row[(i+1)%4];
   quad(a,b,[b[0],b[1],0],[a[0],a[1],0]);
  }
 }
 const xs=[0,5,25,25+gap,45+gap,50+gap],ys=[0,5,25,30];
 for(let i=1;i<xs.length;i++)for(let j=1;j<ys.length;j++){
  patch(xs[i-1],ys[j-1],xs[i],ys[j],j===2?(i===2?-leftDepth:i===4?-12:0):0);
 }
 patch(0,0,xs.at(-1),30,-14);
 return {size:[xs.at(-1),30,14],triangles};
}
const model=plate();
const areaCavities=[15,65].map(x=>detectCavity(model,{x,y:15}));
const mesh={...common,allowance:0,areaMode:'cavity',areaCavities};
const meshLeads={enabled:true,entry:required(pick(65,15),pick(15,15)),exit:required(pick(15,14),pick(65,16))};

// An independent modal NC decoder expands arcs and feeds in the work frame.
// Check actual landing/lift positions, including the movement between pockets.
function decode(r,postProcessor){
 const lines=gcode(r,{postProcessor}).split(/\r?\n/);
 if(postProcessor==='estlcam')lines.unshift('G91.1'); // implicit incremental I/J
 const {start,moves}=ncMotionRecords(lines);
 let last=fromWork(start,r.origin);
 return moves.map(([mode,x,y,z,feed])=>{
  const a=last,b=last=fromWork([x,y,z],r.origin);
  return {a,b,feed,kind:mode==='G0'?'rapid':'feed'};
 });
}
function audit(r,segments,isMesh=false,checkStock=false){
 const stock=checkStock&&createStock(r,{quality:'finish'});
 const transfers=[],landings=[],lifts=[];
 for(const {a,b,kind,feed} of segments){
  if(stock){
   const before=stock.removed;
   removeSweep(stock,a,b,r.p);
   if(kind==='rapid')assert.ok(stock.removed-before<1e-7,'rapid removed uncut stock');
  }
  if((a[0]<35)!==(b[0]<35)){
   assert.equal(kind,'rapid');
   assert.ok(a[2]>.001&&b[2]===a[2],'unsafe cross-pocket link');
   transfers.push(b[0]<35?'L':'R');
  }
  if(b[2]<0){
   const [x,y,z]=b,left=x<35;
   const distanceToWall=isMesh?10-Math.max(Math.abs(x-(left?15:65)),Math.abs(y-15)):
    left?10-Math.hypot(x-10,y-10):Math.min(x-50,74-x,y,20-y);
   assert.ok(distanceToWall>=r.p.diameter/2+r.p.allowance-.001,'tool enters a wall');
   assert.ok(z>=(isMesh&&left?-8:-12),'tool violates a floor');
   if(a[2]>z&&kind!=='rapid'){
    assert.equal(feed,r.p.plunge);
    landings.push(b);
   }
  }
  if(a[2]<0&&kind==='rapid'&&b[2]>a[2])lifts.push(a);
 }
 return {transfers,landings,lifts};
}
function checkProgram(r,isMesh=false){
 const ref=audit(r,motionPlan(r).segments,isMesh,true);
 for(const post of ['mach3','estlcam','grbl','linuxcnc']){
  assert.deepEqual(audit(r,decode(r,post),isMesh,post==='mach3'),ref,post);
 }
 assert.equal(r.contours.coverage.remainingCells,0);
 return ref;
}

for(const contourOrder of ['cavity','layer']){
 test('DXF multi-pick: pair opposite click orders by geometry, '+contourOrder,()=>{
  const r=generate(drawing,{...dxf,contourOrder,leads,
   originRef:'custom',originX:5,originY:3,originAxis:'y-'});
  const {transfers,landings,lifts}=checkProgram(r);
  assert.equal(r.leadMarkers.length,12);
  assert.ok(r.leadMarkers.every(m=>m.matched&&m.requested));
  assert.equal(transfers.length,contourOrder==='cavity'?1:3);
  assert.deepEqual(landings.map(q=>q[2]),contourOrder==='cavity'?[-4,-8,-12,-4,-8,-12]:[-4,-4,-8,-8,-12,-12]);
  for(const left of [true,false]){
   const sameSide=q=>(q[0]<35)===left;
   const zs=[-4,-8,-12];
   assert.deepEqual(landings.filter(sameSide),zs.map(z=>left?[10,10,z]:[61,10,z]));
   assert.deepEqual(lifts.filter(sameSide),zs.map(z=>left?[10,12,z]:[64,14,z]));
  }
 });

 test('STL multi-pick: keep the separate floor depths of the two openings, '+contourOrder,()=>{
  const r=generate(model,{...mesh,contourOrder,leads:meshLeads});
  const {landings,lifts}=checkProgram(r,true);
  assert.equal(r.leadMarkers.length,10);
  assert.ok(r.leadMarkers.every(m=>m.matched&&m.requested));
  for(const x of [15,65]){
   const zs=x===15?[-4,-8]:[-4,-8,-12];
   assert.deepEqual(landings.filter(q=>q[0]===x),zs.map(z=>[x,15,z]));
   assert.deepEqual(lifts.filter(q=>q[0]===x),zs.map(z=>[x,x===15?14:16,z]));
  }
 });

 test('DXF multi-pick: compensate each wall and preserve the exit opposite it, '+contourOrder,()=>{
  const edge=(x)=>pick(x,10,'edge');
  const r=generate(drawing,{...dxf,contourOrder,leads:{enabled:true,
   entry:required(edge(0),edge(50)),exit:required(edge(74),edge(20))}});
  const {landings,lifts}=checkProgram(r);
  assert.equal(landings.length,6);
  assert.equal(lifts.length,6);
  for(const [x,y] of landings)assert.ok(Math.abs(x-(x<35?2.2:52.2))<.2&&Math.abs(y-10)<.25);
  for(const [x,y] of lifts)assert.ok(Math.abs(x-(x<35?17.8:71.8))<.2&&Math.abs(y-10)<.25);
 });
}

test('Three pockets: shuffled ramps enter at plunge feed and leave via the right exit on every level',()=>{
 const circles=[10,45,80];
 const source=[0,'SECTION',2,'ENTITIES',...circles.flatMap(x=>[0,'CIRCLE',10,x,20,10,40,10]),0,'ENDSEC',0,'EOF',''].join('\n');
 const three=dxfStockModel(prepareDXFDrawing(readDXF(source),{unit:'mm',thickness:14,name:'three.dxf'}));
 const params={...dxf,dxfProfileIds:dxfPaths(three.dxf).map(path=>path.id),contourOrder:'cavity',
  leads:{enabled:true,entry:required(pick(80,10),pick(10,10),pick(45,10)),exit:required(pick(45,11),pick(80,11),pick(10,11)),
  in:{radius:.4,angle:90,length:.3,vertical:.25},match:false,out:{length:.4}}};
 const r=generate(three,params);
 assert.equal(r.contours.sequence.length,9);
 for(const {index,z,firstPath,paths} of r.contours.sequence){
  const x=circles[index-1],end=r.paths[firstPath+paths-1];
  assert.deepEqual(r.paths[firstPath][r.pathRampEnds[firstPath]],[x,10,z]);
  assert.deepEqual(end.at(-2),[x,11,z]);
 }
 for(const moves of [motionPlan(r).segments,decode(r,'mach3'),decode(r,'estlcam')]){
  const contacts=[];
  for(const [i,{b:[x,y,z],feed,kind}] of moves.entries()){
   if(kind==='rapid'||z>=0)continue;
   if(!circles.includes(x)||y!==10)continue;
   assert.equal(feed,common.plunge);
   assert.equal(moves[i+1].feed,common.feed);
   contacts.push([x,z]);
  }
  assert.deepEqual(contacts,circles.flatMap(x=>[-4,-8,-12].map(z=>[x,z])));
 }
});

test('Multiple entries with only one explicit exit do not assign it to both openings',()=>{
 const r=generate(drawing,{...dxf,contourOrder:'cavity',leads:{enabled:true,entry,exit:required(pick(10,12))}});
 const {landings,lifts}=checkProgram(r);
 assert.deepEqual(landings.map(q=>q[0]),[10,10,10,61,61,61]);
 assert.deepEqual(lifts.slice(0,3),[-4,-8,-12].map(z=>[10,12,z]));
 assert.equal(r.leadMarkers.filter(m=>!m.requested&&m.role==='exit'&&m.actual[0]>35).length,3);
});

test('Preferred alternatives use the first feasible location in each pocket',()=>{
 const preferred={...required(pick(.1,10),pick(10,11),pick(11,10),pick(61,10)),mode:'preferred'};
 const r=generate(drawing,{...dxf,contourOrder:'cavity',leads:{enabled:true,entry:preferred}});
 const {landings}=checkProgram(r);
 assert.deepEqual(landings.map(q=>q.slice(0,2)),[[10,11],[10,11],[10,11],[61,10],[61,10],[61,10]]);
});

test('Conflicting or inaccessible extra required points never degrade to automatic motion',()=>{
 for(const role of ['entry','exit']){
  const attempt=ref=>generate(drawing,{...dxf,contourOrder:'cavity',leads:{enabled:true,[role]:required(pick(10,11),ref)}});
  assert.throws(()=>attempt(pick(11,10)),/obrigatória.*cavidade/);
  assert.throws(()=>attempt(pick(52,10)),/obrigatória|folga/);
 }
 const fixture={id:'pin',name:'Pin',type:'cylinder',x:10,y:10,z:-12,height:16,diameter:3,clearance:.5};
 assert.throws(()=>generate(drawing,{...dxf,leads,contourOrder:'cavity'},()=>{},{fixtures:[fixture]}),/fixa|colis/i);
});

test('An additional point on a protected island cannot be covered by a valid pick in another opening',()=>{
 const circle=(x,r)=>Array.from({length:96},(_,i)=>[x+r*Math.cos(i*Math.PI/48),20+r*Math.sin(i*Math.PI/48)]);
 const openings=[20,70].map(x=>({planeZ:0,seed:[x-11,20],bounds:{min:[x-20,0],max:[x+20,40]},loops:[circle(x,20),circle(x,6)]}));
 const m={size:[90,40,5],triangles:[[0,0,-5,90,0,-5,90,40,-5],[0,0,-5,90,40,-5,0,40,-5]]};
 const p={...common,areaMode:'cavity',areaCavities:openings,contourOrder:'cavity',contourMultiLayer:false,contourHeight:'lower'};
 const make=x=>generate(m,{...p,leads:{enabled:true,entry:required(pick(9,20),pick(x,20)),exit:required(pick(81,20),pick(31,20))}});
 assert.throws(()=>make(70),/obrigatória|folga/);
 const r=make(59);
 assert.ok(r.leadMarkers.length===4&&r.leadMarkers.every(m=>m.matched&&m.requested));
 for(const moves of [motionPlan(r).segments,decode(r,'mach3')]){
  for(const {a,b,kind} of moves){
   if(kind==='rapid'||b[2]>=0)continue;
   const cx=b[0]<45?20:70;
   assert.equal(a[0]<45,b[0]<45,'no chord between openings');
   const dx=b[0]-a[0],dy=b[1]-a[1],l=dx*dx+dy*dy;
   const t=l?Math.max(0,Math.min(1,((cx-a[0])*dx+(20-a[1])*dy)/l)):0;
   // Bound the complete closing segment against the inscribed 96-gon.
   assert.ok(Math.hypot(a[0]+t*dx-cx,a[1]+t*dy-20)>=6*Math.cos(Math.PI/96)+2.2-.001);
  }
 }
});

for(const contourOrder of ['cavity','layer']){
 test('Opposing DXF circle edges closer than the wall tolerance stay distinct, '+contourOrder,()=>{
  const centers=[10,30.06];
  const source=[0,'SECTION',2,'ENTITIES',...centers.flatMap(x=>[0,'CIRCLE',10,x,20,10,40,10]),0,'ENDSEC',0,'EOF',''].join('\n');
  const sheet=dxfStockModel(prepareDXFDrawing(readDXF(source),{unit:'mm',thickness:14,name:'close.dxf'}));
  const p={...dxf,contourOrder,contourDepth:8,dxfProfileIds:dxfPaths(sheet.dxf).map(path=>path.id),
   leads:{enabled:true,entry:required(pick(20,10,'edge'),pick(20.06,10,'edge')),
    exit:required(pick(30.06,10,'center'),pick(10,10,'center'))}};
  const r=generate(sheet,p);
  assert.equal(r.leadMarkers.length,8);
  assert.ok(r.leadMarkers.every(m=>m.matched&&m.requested));
  for(const m of r.leadMarkers.filter(m=>m.role==='entry')){
   const cx=m.requested[0]===20?10:30.06;
   const [x,y]=m.actual;
   assert.ok(Math.abs(x-m.requested[0])<2.4&&Math.hypot(x-cx,y-10)<7.801);
  }
  for(const segments of [motionPlan(r).segments,decode(r,'mach3')]){
   for(const {a,b,kind} of segments){
    if((a[0]<20.03)!==(b[0]<20.03))assert.ok(kind==='rapid'&&a[2]>0&&a[2]===b[2]);
    if(b[2]<0)assert.ok(Math.hypot(b[0]-(b[0]<20.03?10:30.06),b[1]-10)<7.801);
   }
  }
 });

 test('Opposite sides of a 1 mm STL partition belong to different openings, '+contourOrder,()=>{
  const m=plate(1,12);
  const areaFaces=m.triangles.flatMap((t,i)=>t[2]===-12&&t[5]===-12&&t[8]===-12?[i]:[]);
  for(const selection of [{areaMode:'faces',areaFaces},{areaMode:'silhouette',silhouetteSide:'inside'}]){
   // With a 3 mm stepover, both free XY points are also close enough to
   // the opposite finishing pass to be mistaken for exits in that pocket.
   const p={...common,...selection,contourOrder,allowance:0,step:3,leads:{enabled:true,
    entry:required(pick(26,15,'edge'),pick(25,15,'edge')),exit:required(pick(22.95,15),pick(28.05,15))}};
   const r=generate(m,p);
   assert.equal(r.leadMarkers.length,12);
   assert.ok(r.leadMarkers.every(m=>m.matched&&m.requested));
   for(const m of r.leadMarkers.filter(m=>m.role==='entry')){
    const x=m.actual[0];
    assert.ok(m.requested[0]===25?x>22.8&&x<=23:x>=28&&x<28.2);
   }
   for(const m of r.leadMarkers.filter(m=>m.role==='exit'))assert.deepEqual(m.actual.slice(0,2),m.requested);
   for(const segments of [motionPlan(r).segments,decode(r,'mach3')]){
    for(const {a,b,kind} of segments){
     if((a[0]<25.5)!==(b[0]<25.5))assert.ok(kind==='rapid'&&a[2]>0&&a[2]===b[2]);
     if(b[2]<0)assert.ok(b[0]<=23||b[0]>=28);
    }
   }
  }
 });
}

test('Changing only an extra point after calculation invalidates simulation and posted motion',()=>{
 const r=generate(drawing,{...dxf,leads,contourOrder:'cavity'});
 r.p.leads.exit.additional[0].x+=1;
 assert.throws(()=>motionPlan(r),{message:leadErrors.changed});
 assert.throws(()=>gcode(r),{message:leadErrors.changed});
});
