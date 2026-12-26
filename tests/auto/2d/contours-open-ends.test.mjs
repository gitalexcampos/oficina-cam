import test from 'node:test';
import assert from 'node:assert/strict';
import {generate,gcode,fromWork} from '../../../src/cam/engine.js';
import {validatedPathArcs} from '../../../src/cam/arc-motion.js';
import {motionPlan,createStock,removeSweep} from '../../../src/simulation/simulation.js';
import {ncMotionRecords} from '../../helpers/nc-test-parser.mjs';

// Extrude a section along X. The lower two triangles are the selected floor.
const triangles=[],quad=(a,b,c,d)=>triangles.push([...a,...b,...c],[...a,...c,...d]);
const yz=[[6,-3],[14,-3],[14,0],[20,0],[20,-10],[0,-10],[0,0],[6,0]];
for(let i=0;i<yz.length;i++){
 const a=yz[i],b=yz[(i+1)%yz.length];
 quad([0,...a],[30,...a],[30,...b],[0,...b]);
}
for(const x of [0,30])for(const section of [
 [[0,-10],[0,0],[6,0],[6,-3]],[[20,-10],[14,-3],[14,0],[20,0]],[[0,-10],[6,-3],[14,-3],[20,-10]]
]){
 const points=section.map(q=>[x,...q]);
 quad(...(x?points.reverse():points));
}
const model={size:[30,20,10],triangles};
const common={operation:'contours2d',tool:'flat',diameter:6.35,flute:12,reach:25,step:2,depth:1.5,safe:10,
 meshMode:'adaptive',meshTolerance:.1,resolution:.15,feed:1200,plunge:300,rpm:15000,
 allowance:0,marginX:0,marginY:0,top:0,direction:'x',originRef:'stock',originZ:'stock-top',
 limitTopRef:'stock-top',limitBottomRef:'custom',limitBottomOffset:-3,contourMultiLayer:true};
const faces={...common,areaMode:'faces',areaFaces:[0,1]};
const cad={...common,areaMode:'cad-pocket',cadPocket:{planeZ:-3,matchKey:'slot',
 bounds:{min:[0,6],max:[30,14]},seed:[15,10],loops:[[[0,6],[30,6],[30,14],[0,14]]]}};
const radius=common.diameter/2;

function decode(result,postProcessor){
 const lines=gcode(result,{postProcessor}).split(/\r?\n/);
 if(postProcessor==='estlcam')lines.unshift('G91.1');
 const {start,moves}=ncMotionRecords(lines);
 let last=fromWork(start,result.origin);
 return moves.map(([mode,x,y,z])=>{
  const a=last,b=last=fromWork([x,y,z],result.origin);
  return {a,b,kind:mode==='G0'?'rapid':'feed'};
 });
}
function audit(result,segments,axis=0){
 const side=1-axis,allowance=result.p.allowance;
 const layers=result.contours.zs,cornerChecks=new Set(),stock=createStock(result,{quality:'finish'});
 let plunges=0;
 for(const {a,b,kind} of segments){
  const before=stock.removed;
  removeSweep(stock,a,b,result.p);
  if(kind==='rapid')assert.ok(stock.removed-before<1e-7,'rapid traverses uncut stock');
  assert.ok(Math.min(a[2],b[2])>=-3+allowance-1e-8);
  if(Math.min(a[2],b[2])>=0)continue;
  for(const q of [a,b])assert.ok(Math.min(q[side]-6,14-q[side])>=radius+allowance-1e-8);
  if(a[2]>b[2]+1e-8){plunges++;assert.ok(b[axis]>=radius&&b[axis]<=30-radius);}
  if(Math.abs(a[axis]-b[axis])<1e-8)continue;
  for(const [end,sign] of [[0,-1],[30,1]]){
   if(sign*(b[axis]-end)<radius||sign*(a[axis]-end)>=0)continue;
   assert.notEqual(kind,'rapid');
   assert.equal(a[2],b[2]);
   const level=layers.findIndex(z=>Math.abs(z-b[2])<1e-8);
   assert.ok(level>=0);
   const y=a[side]+(b[side]-a[side])*(end-a[axis])/(b[axis]-a[axis]);
   for(const wall of [6+allowance,14-allowance])if(Math.abs(y-wall)<=radius+common.meshTolerance)
    cornerChecks.add([level,end,wall].join(','));
  }
 }
 assert.equal(cornerChecks.size,layers.length*4);
 assert.equal(plunges,layers.length,'the extension has no independent plunge');
}

for(const p of [faces,cad])test('two open ends on every layer of a '+p.areaMode+' floor, after G54 rounding',()=>{
 const options={...p,originRef:'custom',originX:.1234,originY:-.2345,originAxis:'y-',allowance:.2};
 const result=generate(model,options);
 assert.deepEqual(result.contours.zs,[-1.5,-2.8]);
 assert.equal(result.paths.length,2);
 audit(result,motionPlan(result).segments);
 for(const post of ['mach3','grbl','estlcam','linuxcnc'])audit(result,decode(result,post));
 for(const [i,row] of result.pathArcs.entries())assert.equal(validatedPathArcs(result,i,result.origin).length,row.length);
});

test('the Y direction and required lead contacts keep their own references',()=>{
 const rotate=t=>[0,3,6].flatMap(k=>[20-t[k+1],t[k],t[k+2]]);
 const turned=generate({size:[20,30,10],triangles:triangles.map(rotate)},faces);
 audit(turned,motionPlan(turned).segments,1);
 const point=x=>({mode:'required',kind:'point',x,y:10});
 const result=generate(model,{...faces,leads:{enabled:true,entry:point(15),exit:point(18)}});
 assert.equal(result.leadMarkers.length,4);
 assert.ok(result.leadMarkers.every(m=>m.matched));
 audit(result,decode(result,'mach3'));
 assert.throws(()=>generate(model,{...faces,leads:{enabled:true,entry:point(-1),exit:point(18)}}));
});

test('stock margin, missing descending faces and a blind end do not authorize travel',()=>{
 const contained=result=>assert.ok(result.paths.flat().every(([x])=>x>=radius&&x<=30-radius));
 contained(generate(model,{...faces,marginX:.01}));
 const missing={...model,triangles:triangles.slice(0,16)},messages=[];
 contained(generate(missing,faces,event=>messages.push(event.message)));
 contained(generate(missing,cad));
 assert.ok(messages.some(message=>message.includes('Abertura do rasgo não confirmada')));
 const blind={size:[35,20,10],triangles:[...triangles,[30,6,-3,30,14,-3,30,14,0],[30,6,-3,30,14,0,30,6,0]]};
 for(const row of generate(blind,faces).paths){
  assert.ok(row.some(([x])=>x<=-radius));
  assert.ok(row.every(([x])=>x<=30-radius));
 }
});

test('obstructions, short flutes and a clamp outside the stock block unsafe extensions',()=>{
 const fixture={id:'clamp',type:'cylinder',name:'Clamp',x:-2.5,y:10,z:-4,height:5,diameter:1,clearance:.1};
 assert.throws(()=>generate(model,faces,undefined,{fixtures:[fixture]}),/extremidade aberta/);
 const boss={...model,triangles:[...triangles,[1,8,0,2,8,0,2,12,0],[1,8,0,2,12,0,1,12,0]]};
 assert.throws(()=>generate(boss,faces),/extremidade aberta/);
 assert.throws(()=>generate(model,{...faces,flute:1.5,shankDiameter:8}),/haste|corte útil/);
});

test('a rounded obstacle retains its fitted arcs after both ends are extended',()=>{
 const scaled=triangles.map(t=>t.map((n,i)=>i%3===2?n:2*n));
 const rim=i=>[30+1.2*Math.cos(2*Math.PI*i/48),15+1.2*Math.sin(2*Math.PI*i/48),0];
 const boss=Array.from({length:48},(_,i)=>[30,15,0,...rim(i),...rim(i+1)]);
 const result=generate({size:[60,40,10],triangles:[...scaled,...boss]},{...faces,depth:3,meshTolerance:.03});
 assert.ok(result.pathArcs[0].length>0);
 for(const [i,arcs] of result.pathArcs.entries())assert.equal(validatedPathArcs(result,i,result.origin).length,arcs.length);
 assert.ok(result.paths[0].some(([x])=>x<=-radius)&&result.paths[0].some(([x])=>x>=60+radius));
 for(const {b} of decode(result,'mach3'))if(b[2]<0)assert.ok(Math.hypot(b[0]-30,b[1]-15)>=radius+1.2*Math.cos(Math.PI/48));
});
