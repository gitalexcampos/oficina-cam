import assert from 'node:assert/strict';
import test from 'node:test';
import {generate,gcode,fromWork} from '../../../src/cam/engine.js';
import {motionPlan} from '../../../src/simulation/simulation.js';
import {readDXF,prepareDXFDrawing,dxfStockModel,dxfPaths} from '../../../src/importers/dxf.js';
import {ncMotionRecords} from '../../helpers/nc-test-parser.mjs';
import {leadErrors,leadGeometryKey} from '../../../src/cam/leads/options.js';

function circles(...list){
 const raw=[0,'SECTION',2,'ENTITIES',...list.flatMap(([x,y,r])=>[0,'CIRCLE',10,x,20,y,40,r]),0,'ENDSEC',0,'EOF',''].join('\n');
 return dxfStockModel(prepareDXFDrawing(readDXF(raw),{unit:'mm',thickness:12,name:'roughing.dxf'}));
}
const model=circles([10,10,10],[510,10,10]);
const params=m=>({operation:'contours2d',tool:'flat',diameter:4,flute:16,reach:25,step:1.3,resolution:.36,
 meshMode:'adaptive',meshTolerance:.05,feed:1100,plunge:250,rpm:15000,safe:6,depth:4,allowance:.2,
 marginX:0,marginY:0,top:0,bottomMargin:0,direction:'x',originRef:'stock',originPoint:0,
 originZ:'stock-top',limitTopRef:'stock-top',limitBottomRef:'model-bottom',contourMultiLayer:true,
 areaMode:'dxf-profile',dxfProfileIds:dxfPaths(m.dxf).map(path=>path.id),
 contourDepthMode:'fixed',contourDepth:12,contourOrder:'cavity'});
const base=params(model);
const required=(x,y,kind='point')=>({mode:'required',kind,x,y});
const leads={enabled:true,entry:required(10,10,'center'),exit:required(520,10,'edge')};
const nc=(r,postProcessor='mach3')=>{
 const lines=gcode(r,{postProcessor}).split(/\r?\n/);
 // Estlcam's implicit incremental I/J mode is an input to the test decoder only.
 if(postProcessor==='estlcam')lines.unshift('G91.1');
 return ncMotionRecords(lines);
};
test('Roughing: automatic positions do not change legacy cutting, links or exports',()=>{
 const original=generate(model,base);
 assert.deepEqual(generate(model,{...base,leads:{enabled:false,reverse:true}}),original);
 const auto=generate(model,{...base,leads:{enabled:true}});
 assert.deepEqual(auto.paths,original.paths);
 assert.deepEqual(auto.pathDirectLinks,original.pathDirectLinks);
 assert.deepEqual(nc(auto),nc(original));
 assert.equal(auto.leadMarkers.length,12);
 assert.ok(auto.leadMarkers.every(m=>m.matched&&!m.requested));
});
test('Required center and compensated opposite wall bind to their respective pockets at every level',()=>{
 for(const contourOrder of ['cavity','layer']){
  const r=generate(model,{...base,leads,contourOrder});
  const picks=r.leadMarkers.filter(m=>m.requested);
  assert.equal(picks.length,6);
  for(const m of picks){
   assert.equal(m.matched,true);
   const [x,y]=m.actual;
   if(m.role==='entry')assert.deepEqual([x,y],[10,10]);
   else assert.ok(x>516&&x<517.8&&Math.abs(y-10)<.5);
  }
  assert.equal(r.contours.coverage.remainingCells,0);
  const moves=motionPlan(r).segments;
  const expected=contourOrder==='cavity'?1:3;
  assert.equal(moves.filter(s=>Math.abs(s.b[0]-s.a[0])>400).length,expected);
  for(const post of ['mach3','estlcam','grbl','linuxcnc']){
   const {start,moves}=nc(r,post);
   let prev=start,transfers=0;
   const centers=[];
   for(const [mode,x,y,z] of moves){
    if(Math.abs(x-prev[0])>400){
     assert.equal(mode,'G0');assert.ok(z>0&&z===prev[2]);transfers++;
    }
    if(mode==='G1'&&z<0){
     assert.ok(Math.hypot(x-(x<250?10:510),y-10)<=7.8+.001);
     if(x===10&&y===10&&prev[2]>z)centers.push(z);
    }
    prev=[x,y,z];
   }
   assert.equal(transfers,expected);
   assert.deepEqual(centers,[-4,-8,-12]);
  }
 }
});
test('Entry/exit fillets preserve existing arcs, downfeed and G54 transform in simulation and export',()=>{
 const shape={radius:.4,angle:90,length:.3,vertical:.25};
 const r=generate(model,{...base,originAxis:'y-',originRef:'custom',originX:7.1334,originY:-3.0268,
  leads:{enabled:true,entry:required(10,10),exit:required(511,10),in:shape,out:{length:.5},match:false}});
 assert.ok(r.pathArcs.some(row=>row.length));
 assert.match(gcode(r),/\bG[23]\b/);
 const {firstPath}=r.contours.sequence[0],ramp=r.pathRampEnds[firstPath];
 assert.ok(ramp>3);
 assert.deepEqual(r.paths[firstPath][ramp],[10,10,-4]);
 assert.equal(r.paths[firstPath][0][2],-3.75);
 const plan=motionPlan(r);
 assert.ok(plan.segments.some(s=>s.kind!=='rapid'&&s.b[2]<s.a[2]&&s.a[2]<-3.7&&s.feed===250));
 for(const post of ['mach3','estlcam','grbl','linuxcnc']){
  const moves=nc(r,post).moves;
  const atContact=moves.findIndex(([mode,x,y,z])=>{
   const q=fromWork([x,y,z],r.origin);
   return mode==='G1'&&Math.hypot(q[0]-10,q[1]-10,q[2]+4)<.001;
  });
  assert.ok(atContact>0);
  assert.equal(moves[atContact][4],250);assert.equal(moves[atContact+1][4],1100);
 }
});
test('Invalid point, excessive shape, stale picks, changed link or fixture never silently override a requirement',()=>{
 const blocked=required(.1,10);
 assert.throws(()=>generate(model,{...base,leads:{enabled:true,entry:blocked}}),{message:leadErrors.required});
 const fallback=generate(model,{...base,leads:{enabled:true,entry:{...blocked,mode:'preferred'}}});
 assert.ok(fallback.leadMarkers.some(m=>!m.matched&&m.requested?.[0]===.1));
 assert.throws(()=>generate(model,{...base,leads:{...leads,in:{vertical:90}}}),/folga/);
 assert.throws(()=>generate(model,{...base,dxfProfileIds:base.dxfProfileIds.slice(1),leads:{...leads,entry:{...leads.entry,id:leadGeometryKey(base)}}}),{message:leadErrors.stale});
 const r=generate(model,{...base,leads});
 r.pathDirectLinks[r.pathDirectLinks.findIndex(Boolean)]=null;
 assert.throws(()=>motionPlan(r),{message:leadErrors.changed});
 assert.throws(()=>gcode(r),{message:leadErrors.changed});
 const fixture={id:'a',name:'clamp',type:'cylinder',x:10,y:10,z:-12,height:16,diameter:3,clearance:.5};
 assert.throws(()=>generate(model,{...base,leads},()=>{},{fixtures:[fixture]}),/fixa|colis/i);
});
test('A selected wall starts on the compensated ring, a straight automatic lead fits without leaving either pocket',()=>{
 const wall=generate(model,{...base,leads:{enabled:true,entry:required(0,10,'edge')}});
 for(const {index,firstPath} of wall.contours.sequence)if(index===1){
  const row=wall.paths[firstPath];
  assert.deepEqual(row[0],row.at(-1));
  assert.ok(row[0][0]>=2.2&&row[0][0]<2.5&&Math.abs(row[0][1]-10)<.25);
 }
 const r=generate(model,{...base,leads:{enabled:true,entry:required(10,10,'center'),in:{length:.5},match:false}});
 for(const {index,firstPath,z} of r.contours.sequence){
  const [a,b]=r.paths[firstPath];
  assert.ok(Math.abs(Math.hypot(a[0]-b[0],a[1]-b[1])-.5)<1e-6);
  assert.ok(Math.hypot(a[0]-(index===1?10:510),a[1]-10)<7.8);
  assert.equal(a[2],z);
 }
});
test('Ring with an island: refuse a center on the island and route a valid point without crossing it',()=>{
 const circle=r=>Array.from({length:128},(_,i)=>[20+r*Math.cos(i*Math.PI/64),20+r*Math.sin(i*Math.PI/64)]);
 const areaCavity={planeZ:0,seed:[10,20],bounds:{min:[0,0],max:[40,40]},loops:[circle(20),circle(6)]};
 const m={size:[40,40,5],triangles:[[0,0,-5,40,0,-5,40,40,-5],[0,0,-5,40,40,-5,0,40,-5]]};
 const p={...base,areaMode:'cavity',areaCavity,dxfProfileIds:undefined,contourMultiLayer:false,contourHeight:'lower'};
 assert.throws(()=>generate(m,{...p,leads:{enabled:true,entry:required(20,20,'center')}}),/obrigatória|folga/);
 const result=generate(m,{...p,leads:{enabled:true,entry:required(8,20),exit:required(32,20),reverse:true}});
 assert.equal(result.contours.coverage.remainingCells,0);
 assert.ok(result.leadMarkers.every(m=>m.requested&&m.matched));
 let prev=nc(result).start;
 for(const [mode,x,y,z] of nc(result).moves){
  if(mode==='G1'&&z<0){
   const dx=x-prev[0],dy=y-prev[1],l=dx*dx+dy*dy;
   const t=l?Math.max(0,Math.min(1,((20-prev[0])*dx+(20-prev[1])*dy)/l)):0;
   assert.ok(Math.hypot(prev[0]+t*dx-20,prev[1]+t*dy-20)>8.18);
   assert.ok(Math.hypot(x-20,y-20)<17.81);
  }
  prev=[x,y,z];
 }
});
