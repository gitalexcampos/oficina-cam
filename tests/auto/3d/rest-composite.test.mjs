import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {generate,gcodeLines,toWork} from '../../../src/cam/engine.js';
import {motionPlan} from '../../../src/simulation/simulation.js';
import {ncDuration,ncMotionRecords} from '../../helpers/nc-test-parser.mjs';

// One part and one predecessor deliberately combine all three conditions:
// (1) a large open pocket already cleared by Ø6; (2) a 3 mm arm which Ø6
// cannot enter; (3) a 7 mm strip it could reach but the prior selection omits.
const model={size:[34,22,4],triangles:[]},areaFaces=[],xs=[0,2,19,26,32,34],ys=[0,2,9.5,12.5,20,22];
for(let j=0;j<ys.length-1;j++)for(let i=0;i<xs.length-1;i++){
 const x=xs[i],xx=xs[i+1],y=ys[j],yy=ys[j+1],inside=x>=2&&xx<=26&&y>=2&&yy<=20||x>=26&&xx<=32&&y>=9.5&&yy<=12.5,z=inside?-4:0;
 if(inside&&xx<=19)areaFaces.push(model.triangles.length,model.triangles.length+1);
 model.triangles.push([x,y,z,xx,y,z,xx,yy,z],[x,y,z,xx,yy,z,x,yy,z]);
}
const largeP={operation:'adaptive3d',tool:'flat',diameter:6,flute:20,reach:40,step:1,resolution:.25,feed:1800,plunge:300,rpm:15000,safe:8,depth:2,allowance:0,marginX:0,marginY:0,top:0,direction:'x',areaMode:'faces',areaFaces,adaptiveLoad:1.5,adaptiveFineStep:0,adaptiveHelixDiameter:2,adaptiveRampAngle:5,meshMode:'adaptive',meshTolerance:.05,originRef:'custom',originX:0,originY:0,originZ:'custom',originZValue:0,originAxis:'x+'};
const smallP={...largeP,diameter:2,adaptiveLoad:.5,adaptiveHelixDiameter:.8,areaMode:'stock',areaFaces:[]},beforeModel=structuredClone(model),previous=generate(model,largeP),beforePrevious=structuredClone(previous),full=generate(model,smallP),rest=generate(model,{...smallP,restMachining:true},()=>{},{previousOperations:[{id:'large-selected',name:'Ø6 — seleção esquerda',result:previous}]});
assert.deepEqual(model,beforeModel);assert.deepEqual(previous,beforePrevious);
assert.deepEqual(rest.restMachining.sourceOperationIds,['large-selected']);
const seed=rest.restStock,seedAt=(x,y)=>seed.heights[Math.floor((y-seed.y0)/seed.h)*seed.nx+Math.floor((x-seed.x0)/seed.h)];
assert.ok(seedAt(10,11)<-3.9,'the broad open pocket is already cleared');
assert.equal(seedAt(22.5,11),0,'the omitted, physically reachable strip starts with the full original stock');
assert.equal(seedAt(29,11),0,'the arm inaccessible to Ø6 also starts with full stock');
assert.ok(3<largeP.diameter&&3>smallP.diameter&&7>largeP.diameter,'the arm is inaccessible to Ø6, but the deliberately omitted strip is wide enough');

// Independently decode modal G0/G1/G2/G3 and incremental I/J. Stock replay
// below uses analytic circular distances, never the simulator's arc chords.
function* actualMoves(lines){
 let position=[null,null,null],mode=null,plane=17,incremental=false,feed=null;
 for(const raw of lines){const words=[...raw.replace(/\([^)]*\)/g,'').matchAll(/([A-Z])([-+]?\d+(?:\.\d*)?)/g)],next=position.slice(),offset=[0,0,0];let axes=false;
  for(const [,key,text] of words){const value=+text;if(key==='G'){if([0,1,2,3].includes(value))mode=value;else if([17,18,19].includes(value))plane=value;else if(value===91.1)incremental=true;else if(value===90.1)incremental=false;}else if(key==='F')feed=value;else if('XYZ'.includes(key)){next['XYZ'.indexOf(key)]=value;axes=true;}else if('IJK'.includes(key))offset['IJK'.indexOf(key)]=value;}
  if(!axes)continue;
  if(position.every(Number.isFinite)&&next.every(Number.isFinite)){
   const move={a:position,b:next,rapid:mode===0,feed};
   if(mode===2||mode===3){assert.equal(plane,17);assert.equal(incremental,true);assert.equal(position[2],next[2]);const center=[position[0]+offset[0],position[1]+offset[1]],radius=Math.hypot(...offset.slice(0,2)),start=Math.atan2(position[1]-center[1],position[0]-center[0]),end=Math.atan2(next[1]-center[1],next[0]-center[0]),sign=mode===2?-1:1;let sweep=sign*(end-start);while(sweep<=0)sweep+=2*Math.PI;Object.assign(move,{center,radius,start,sign,sweep});}
   move.length=move.radius?move.radius*move.sweep:Math.hypot(...next.map((v,i)=>v-position[i]));if(move.length>1e-9)yield move;
  }
  position=next;
 }
}
function flatSweepAt(move,x,y,radius){
 const {a,b}=move;
 if(move.center){const theta=Math.atan2(y-move.center[1],x-move.center[0]);let delta=move.sign*(theta-move.start);while(delta<0)delta+=2*Math.PI;while(delta>=2*Math.PI)delta-=2*Math.PI;const distance=delta<=move.sweep+1e-10?Math.abs(Math.hypot(x-move.center[0],y-move.center[1])-move.radius):Math.min(Math.hypot(x-a[0],y-a[1]),Math.hypot(x-b[0],y-b[1]));return distance<=radius?a[2]:Infinity;}
 const ux=b[0]-a[0],uy=b[1]-a[1],q=ux*ux+uy*uy;if(q<1e-18)return Math.hypot(x-a[0],y-a[1])<=radius?Math.min(a[2],b[2]):Infinity;
 const t=((x-a[0])*ux+(y-a[1])*uy)/q,perp=(x-a[0]-t*ux)**2+(y-a[1]-t*uy)**2;if(perp>radius*radius)return Infinity;const span=Math.sqrt(Math.max(0,radius*radius-perp)/q),lo=Math.max(0,t-span),hi=Math.min(1,t+span);if(lo>hi)return Infinity;return a[2]+(b[2]-a[2])*(b[2]>=a[2]?lo:hi);
}
const decoded=result=>[...actualMoves(gcodeLines(result))];
// A control using the same Ø6 and the whole pocket separates a deliberately
// omitted region from a region physically unreachable by that tool diameter.
const unrestrictedLarge=generate(model,{...largeP,areaMode:'stock',areaFaces:[]}),largeControlMoves=decoded(unrestrictedLarge).filter(move=>!move.rapid);
assert.ok(Math.min(...largeControlMoves.map(move=>flatSweepAt(move,22.5,11,3)))<-3.9,'the same Ø6 really can cut the strip when its selection includes it');
assert.equal(Math.min(...largeControlMoves.map(move=>flatSweepAt(move,29,11,3))),Infinity,'the Ø6 still cannot cut the narrow arm even without a selection limit');
function parity(result){const lines=[...gcodeLines(result)],plan=motionPlan(result),records=ncMotionRecords(lines);assert.equal(records.moves.length,plan.segments.length);for(let i=0;i<records.moves.length;i++){assert.ok(toWork(plan.segments[i].b,result.origin).every((v,k)=>Math.abs(v-records.moves[i][k+1])<1e-8));assert.equal(records.moves[i][4],plan.segments[i].feed);}assert.ok(Math.abs(ncDuration(lines,toWork(plan.start,result.origin))-plan.duration)<1e-7);return plan;}
const fullPlan=parity(full),restPlan=parity(rest),fullNC=decoded(full),restNC=decoded(rest),priorNC=decoded(previous),feedLength=moves=>moves.filter(move=>!move.rapid).reduce((sum,move)=>sum+move.length,0),cutLength=plan=>plan.segments.filter(segment=>segment.kind==='cut').reduce((sum,segment)=>sum+(segment.end-segment.start)*segment.feed/60,0);
const fullCutMm=cutLength(fullPlan),restCutMm=cutLength(restPlan),fullFeedMm=feedLength(fullNC),restFeedMm=feedLength(restNC);
assert.ok(restCutMm<fullCutMm*.8,'composite REST reduces cutting distance with the same Ø2 operation');
assert.ok(restFeedMm<fullFeedMm*.8,'re-entry overhead must not erase the cutting-distance improvement');
assert.ok(rest.restMachining.stats.omittedSegments>0&&rest.restMachining.stats.fragments>0);
const centralCuts=restPlan.segments.filter(segment=>segment.kind==='cut'&&[segment.a,segment.b].every(point=>point[0]>8&&point[0]<14&&point[1]>7&&point[1]<15));
assert.equal(centralCuts.length,0,'the already cleared central open area does not receive another cutting contour');

const pitch=.1,nx=340,ny=220,heights=new Float64Array(nx*ny).fill(0),witness=(x,y)=>heights[Math.floor(y/pitch)*nx+Math.floor(x/pitch)];let rapidChecks=0,cutChecks=0;
function replay(result,moves){for(const move of moves){const radius=result.p.diameter/2,minX=move.center?move.center[0]-move.radius:Math.min(move.a[0],move.b[0]),maxX=move.center?move.center[0]+move.radius:Math.max(move.a[0],move.b[0]),minY=move.center?move.center[1]-move.radius:Math.min(move.a[1],move.b[1]),maxY=move.center?move.center[1]+move.radius:Math.max(move.a[1],move.b[1]);
 for(let j=Math.max(0,Math.floor((minY-radius)/pitch));j<=Math.min(ny-1,Math.floor((maxY+radius)/pitch));j++)for(let i=Math.max(0,Math.floor((minX-radius)/pitch));i<=Math.min(nx-1,Math.floor((maxX+radius)/pitch));i++){const x=(i+.5)*pitch,y=(j+.5)*pitch,z=flatSweepAt(move,x,y,radius),k=j*nx+i;if(!Number.isFinite(z))continue;if(move.rapid){rapidChecks++;assert.ok(z>=heights[k]-1e-7,'composite NC rapid crossed untouched stock: '+JSON.stringify({a:move.a,b:move.b,x,y,z,stock:heights[k]}));}else{cutChecks++;const protectedTop=!((x>=2&&x<=26&&y>=2&&y<=20)||(x>=26&&x<=32&&y>=9.5&&y<=12.5));assert.ok(z>=(protectedTop?0:-4)-1e-8,'actual cutting sweep gouged the protected model');heights[k]=Math.min(heights[k],z);}}
}}
replay(previous,priorNC);assert.ok(witness(10,11)<-3.9);assert.equal(witness(22.5,11),0);assert.equal(witness(29,11),0);
replay(rest,restNC);assert.ok(witness(22.5,11)<-3.9,'REST cuts the intentionally omitted strip through full depth');assert.ok(witness(29,11)<-3.9,'REST also reaches the arm inaccessible to the preceding Ø6');assert.ok(witness(10,11)<-3.9);
assert.ok(rapidChecks>1000&&cutChecks>10000);
const metrics={fullCutMm,restCutMm,fullFeedMm,restFeedMm,fullSeconds:fullPlan.duration,restSeconds:restPlan.duration,rapidChecks,cutChecks,omittedSegments:rest.restMachining.stats.omittedSegments,fragments:rest.restMachining.stats.fragments};
const artifactArgument=process.argv.indexOf('--artifacts');
if(artifactArgument!==-1){
 const target=process.argv[artifactArgument+1];assert.ok(target&&!target.startsWith('--'),'--artifacts requires an output directory');const directory=path.resolve(target);fs.mkdirSync(directory,{recursive:true});
 for(const [name,value] of [['prior-6mm',previous],['current-2mm-full',full],['current-2mm-rest',rest]])fs.writeFileSync(path.join(directory,name+'.tap'),[...gcodeLines(value)].join('\n'));
 fs.writeFileSync(path.join(directory,'metrics.json'),JSON.stringify({description:'Public synthetic composite 34 × 22 × 4 mm; one Ø6 predecessor, same Ø2 parameters with REST off/on. Simulation only.',...metrics},null,2)+'\n');
}
console.log('PASS: one composite Ø6→Ø2 setup preserves an already cleared open area, cuts a deliberately omitted reachable strip and an inaccessible narrow arm, reduces real NC cutting/feed length, and matches simulation without rapid stock entry.',metrics);
