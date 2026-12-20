import test from 'node:test';
import assert from 'node:assert/strict';
import {generateScrewSeat,screwSeatDimensions,validateScrewSeat} from '../../../src/cam/2d/screw-seat.js';
import {defaultVBits} from '../../../src/tools/tool-library.js';
import {validateHelixRow} from '../../../src/cam/helix.js';
import {generate as calculate,demo,gcode} from '../../../src/cam/engine.js';
import {motionPlan} from '../../../src/simulation/simulation.js';

const stock={size:[50,40,12]};
const ctx={origin:{position:[0,0,0]},limits:{top:0,bottom:-12,stockTop:0},bounds:[0,0,50,40]};
const centers=[[10,10],[25,20],[40,30]];
const cone={...defaultVBits()[2],operation:'screwSeat',seatType:'countersink',pilotDiameter:3.4,
 seatDiameter:6,seatAngle:90,seatPilotDepth:8,seatTipOffset:.1,blankConfirmed:true,areaMode:'stock',
 drillHoles:centers.map(xy=>({kind:'manual',xy})),depth:.5,top:0,safe:5,millDirection:'climb',meshTolerance:.01};
const flat={...cone,tool:'flat',seatType:'counterbore',diameter:4,shankDiameter:4,flute:9,reach:23,
 pilotDiameter:6.6,seatDiameter:11,seatDepth:6.5,step:1.3,depth:2};
const generate=(p,context=ctx,model=stock)=>generateScrewSeat(model,p,context);
const near=(a,b,tol=1e-8)=>assert.ok(Math.abs(a-b)<=tol,a+' != '+b);
const radial=([x,y],[u,v])=>Math.hypot(x-u,y-v);
const toWork=(point,o)=>point.map((v,k)=>v-o.position[k]);
const round=point=>point.map(n=>Number(n.toFixed(3)));

test('90° T10 follows the pilot, produces the specified cone, clears the floor and exits at each centre',()=>{
 const result=generate(cone);
 const {depth,tipDepth,orbit,bottom,layers,holes}=result.screwSeat;
 near(depth,1.3);near(tipDepth,1.4);near(orbit,1.55);near(bottom,-1.4);
 assert.equal(layers,3);assert.equal(holes,3);
 assert.equal(result.paths.length,3);
 for(const [i,row] of result.paths.entries()){
  const c=centers[i],arcs=result.pathArcs[i],feeds=result.pathSegmentFeeds[i];
  assert.equal(arcs.length,8);
  const verified=validateHelixRow(result,i,result.origin,toWork,round);
  assert.equal(verified.length,8);
  assert.ok(arcs.every(a=>!a.clockwise&&a.zStart>=a.zEnd&&(a.zStart-a.zEnd)*2<=cone.depth+1e-9));
  assert.equal(feeds.length,row.length);
  assert.ok(feeds.every(v=>v>0&&v<=cone.feed));
  near(radial(row[0],c),orbit);near(row[0][2],-.1);near(radial(row.at(-1),c),0);
  near(row.at(-1)[2],bottom);
  // Replay horizontal sections of the physical cutter, independently of
  // the planner's cone calculation. Every path stays inside the design,
  // with a complete finishing turn removing stock at each axial height.
  const finalTurn=row.slice(arcs.at(-2).start,arcs.at(-1).end+1);
  for(let level=0;level<=13;level++){
   const z=-level/10,designRadius=3+z;
   for(const point of row){
    if(point[2]>z)continue;
    const toolRadius=.05+z-point[2];
    assert.ok(radial(point,c)+toolRadius<=designRadius+1e-8);
   }
   for(let angle=0;angle<360;angle+=10){
    const angleRad=angle*Math.PI/180;
    const sample=[c[0]+(designRadius-.004)*Math.cos(angleRad),c[1]+(designRadius-.004)*Math.sin(angleRad)];
    let clearance=Infinity;
    for(let j=1;j<finalTurn.length;j++){
     const [x,y]=finalTurn[j-1],dx=finalTurn[j][0]-x,dy=finalTurn[j][1]-y;
     const t=Math.max(0,Math.min(1,((sample[0]-x)*dx+(sample[1]-y)*dy)/(dx*dx+dy*dy)));
     clearance=Math.min(clearance,radial([x+t*dx,y+t*dy],sample));
    }
    assert.ok(clearance<=.05+z-bottom+1e-9);
   }
  }
 }
});

test('a centred matched countersink feeds vertically without spawning a zero-radius circle',()=>{
 const p={...cone,diameter:10,flute:5,seatTipOffset:1.65};
 const result=generate(p);
 for(const [i,row] of result.paths.entries()){
  assert.equal(result.pathArcs[i].length,0);
  near(row.at(-1)[2],-2.95);
  for(const [j,pt] of row.entries()){
   near(radial(pt,centers[i]),0);
   assert.ok(result.pathSegmentFeeds[i][j]<=p.plunge);
   if(j)assert.ok(row[j-1][2]-pt[2]<=p.depth+1e-8);
  }
 }
});

test('non-90° tip and G54 quantization use the physical tip, radial opening and same-handed finish',()=>{
 const p={...cone,tool:'vbit',tipDiameter:.4,diameter:6,flute:4,vAngle:82,seatAngle:82,
  seatTipOffset:.2,seatDiameter:8,pilotDiameter:4.5,millDirection:'conventional',top:.3,safe:4};
 const context={...ctx,origin:{position:[3,2.5,-.01255]},limits:{...ctx.limits,top:.301}};
 const result=generate(p,context);
 const {depth,tipDepth,bottom,orbit}=result.screwSeat;
 const slope=Math.tan(41*Math.PI/180);
 near(depth,1.75/slope);near(tipDepth,depth+.2);near(orbit,2.25-.2-.2*slope);
 assert.ok(bottom>=p.top-tipDepth-1e-9&&bottom<p.top-tipDepth+.001);
 near((bottom-context.origin.position[2])*1000,Math.round((bottom-context.origin.position[2])*1000));
 for(const [i,row] of result.paths.entries()){
  assert.ok(row.every(pt=>pt[2]>=bottom-1e-9));
  assert.ok(result.pathArcs[i].every(a=>a.clockwise));
  assert.ok(validateHelixRow(result,i,context.origin,toWork,round).length>0);
 }
});

for(const seatType of ['counterbore','spotface'])test(seatType+' clears the complete annulus without shifting the prepared pilot',()=>{
 const p={...flat,seatType,seatDepth:seatType==='spotface'?.25:flat.seatDepth,
  allowance:1,axialAllowance:1,radialCorrection:1,boreDiameter:30,finishPasses:4};
 const r=generate(p);
 assert.equal(r.p.operation,'screwSeat');
 near(r.screwSeat.depth,p.seatDepth);near(r.limits.bottom,-p.seatDepth);
 for(const [i,row] of r.paths.entries()){
  const c=centers[i];
  near(radial(row[0],c),0);near(radial(row.at(-1),c),0);
  near(row.at(-1)[2],-p.seatDepth);
  const floor=[];
  for(const [j,q] of row.entries()){
   if(j&&q[2]!==row[j-1][2]){
    near(radial(q,c),0);
    assert.ok(row[j-1][2]-q[2]<=p.depth+1e-8);
   }
   if(Math.abs(q[2]+p.seatDepth)<1e-8)floor.push(q);
   assert.ok(radial(q,c)+2<=5.5+1e-8);
  }
  for(let angle=0;angle<360;angle+=15){
   const a=angle*Math.PI/180;
   for(let radius=3.3;radius<=5.491;radius+=.05){
    const sample=[c[0]+radius*Math.cos(a),c[1]+radius*Math.sin(a)];
    assert.ok(floor.some(q=>radial(q,sample)<=2+1e-9));
   }
  }
  assert.ok(r.pathArcs[i].every(a=>a.zStart===a.zEnd));
  assert.ok(validateHelixRow(r,i,r.origin,toWork,round).length>0);
 }
});

test('simulated XY rapids stay above every opening and post output preserves the orbital or centred motion',()=>{
 const model=demo();
 for(const p of [cone,{...cone,diameter:10,flute:5,seatTipOffset:1.65},flat,{...flat,seatType:'spotface',seatDepth:.3}]){
  const result=calculate(model,{...p,resolution:.3});
  const plan=motionPlan(result);
  const xyMoves=plan.segments.filter(s=>s.kind==='rapid'&&radial(s.a,s.b)>1e-9);
  assert.equal(xyMoves.length,centers.length-1);
  for(const {a,b} of xyMoves){near(a[2],p.safe);near(b[2],p.safe);}
  near(Math.min(...plan.segments.map(s=>s.b[2])),result.screwSeat.bottom,.001);
  for(const postProcessor of ['mach3','linuxcnc','grbl','estlcam']){
   const nc=gcode(result,{postProcessor});
   assert.ok(nc.includes('G1'));
   assert.equal(/^G[23] [XY]/m.test(nc),result.screwSeat.orbit>0&&postProcessor!=='estlcam');
  }
  result.paths[0][0][0]+=.1;
  assert.throws(()=>gcode(result),/alterado/);
 }
 assert.throws(()=>calculate(model,{...cone,resolution:.3},undefined,{fixtures:[
  {id:'clamp',name:'Clamp',type:'box',x:10,y:10,z:0,width:4,depth:4,height:4}
 ]}),/fixador|colis/i);
});

test('a DXF stock bottom includes its real lower margin and does not move with the assumed pilot depth',()=>{
 const model={size:[50,40,1],dxf:{}};
 const p={...cone,drillHoles:[{kind:'dxf',xy:[10,10],radius:1.7,profileId:2}],seatPilotDepth:20};
 assert.throws(()=>generate(p,ctx,model),/limites de altura/);
 near(generate({...p,bottomMargin:1},ctx,model).screwSeat.bottom,-1.4);
 assert.throws(()=>generate({...p,bottomMargin:1},{...ctx,limits:{top:0,bottom:-1}},model),/limites de altura/);
});

test('the prepared pilot and selected circles are mandatory and must be clear at the actual tip depth',()=>{
 for(const p of [flat,cone]){
  for(const patch of [{blankConfirmed:false},{seatPilotDepth:screwSeatDimensions(p).tipDepth},
    {seatPilotDepth:NaN},{pilotDiameter:0},{seatDiameter:p.pilotDiameter},{seatType:'other'},
    {safe:0},{depth:0},{feed:0},{plunge:0},{rpm:0},{meshTolerance:0},{millDirection:'other'},
    {areaMode:'cavity'},{rotaryAngle:0},{drillHoles:[]},{drillHoles:[{kind:'manual',xy:[1,1]}]},
    {drillHoles:[p.drillHoles[0],{kind:'manual',xy:[12,11]}]},
    {drillHoles:[{kind:'dxf',xy:[10,10],radius:2}]},{drillHoles:[{kind:'step',xy:[10,10]}]},
    {reach:.1},{flute:.12}])
   assert.throws(()=>validateScrewSeat(stock,{...p,...patch},ctx),JSON.stringify(patch));
  for(const limits of [{top:0,bottom:-1},{top:0,bottom:-10,assumesClearedAbove:true}]){
   assert.throws(()=>generate(p,{...ctx,limits}),/limites de altura/);
  }
 }
 for(const patch of [{step:0},{step:4},{diameter:6.6},{tool:'ball'},{seatDepth:0},{seatDepth:9.1}])
  assert.throws(()=>generate({...flat,...patch}),JSON.stringify(patch));
 for(const patch of [{tool:'flat'},{seatAngle:60},{seatAngle:0},{seatTipOffset:0},{seatTipOffset:-.2},
    {seatTipOffset:1.66,flute:7,diameter:9},{seatDiameter:7},{seatTipOffset:NaN}])
  assert.throws(()=>generate({...cone,...patch}),JSON.stringify(patch));
});
