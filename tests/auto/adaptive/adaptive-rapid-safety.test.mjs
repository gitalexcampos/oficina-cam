import assert from 'node:assert/strict';
import {expandModalNC} from '../../helpers/nc-test-parser.mjs';
import fs from 'node:fs';
import {generate,parseSTL,gcodeLines,toWork,fromWork} from '../../../src/cam/engine.js';
import {createStock,removeSweep} from '../../../src/simulation/simulation.js';

// Inspect the emitted NC, not the planner's approach certificates. Every rapid
// is replayed against material removed only by earlier G1 commands. In addition
// to the independent stock grid, descending approaches probe their full cutter
// footprint against exact prior linear flat-cutter sweeps at 144 sample points.
function auditRapidStock(result){
 assert.equal(result.adaptive3d.strategy,'contour');
 const {p}=result,r=p.diameter/2,stock=createStock(result),bins=new Map(),bin=p.diameter;
 const key=(x,y)=>Math.floor(x/bin)+','+Math.floor(y/bin);
 const work=toWork([result.paths[0][0][0],result.paths[0][0][1],p.safe],result.origin).map(n=>+n.toFixed(3));
 let position=fromWork(work,result.origin),rapids=0,descents=0,deepDescents=0,landings=0,cuts=0,peakRapidRemoval=0;
 const cutHeight=(x,y,a,b)=>{
  const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],vx=x-a[0],vy=y-a[1],length2=dx*dx+dy*dy;
  if(length2<1e-18)return vx*vx+vy*vy<=r*r+1e-10?Math.min(a[2],b[2]):Infinity;
  const center=(vx*dx+vy*dy)/length2,perpendicular=Math.max(0,vx*vx+vy*vy-center*center*length2),remaining=r*r-perpendicular;
  // The footprint probes include the exact cutter perimeter. Subtraction at a
  // shared rounded vertex can put an exact tangency ~1e-15 outside the circle.
  if(remaining< -1e-10)return Infinity;
  const span=Math.sqrt(Math.max(0,remaining)/length2),lo=Math.max(0,center-span),hi=Math.min(1,center+span);
  return lo<=hi+1e-12?a[2]+dz*(dz<0?Math.min(1,hi):Math.max(0,lo)):Infinity;
 };
 const addCut=(a,b)=>{
  const segment=[a,b];
  for(let j=Math.floor((Math.min(a[1],b[1])-r)/bin);j<=Math.floor((Math.max(a[1],b[1])+r)/bin);j++)for(let i=Math.floor((Math.min(a[0],b[0])-r)/bin);i<=Math.floor((Math.max(a[0],b[0])+r)/bin);i++){
   const k=i+','+j;if(!bins.has(k))bins.set(k,[]);bins.get(k).push(segment);
  }
 };
 for(const line of expandModalNC(gcodeLines(result))){
  if(!/^G[01] /.test(line))continue;
  const nextWork=work.slice();for(const [,axis,value] of line.matchAll(/\b([XYZ])(-?\d+(?:\.\d+)?)/g))nextWork['XYZ'.indexOf(axis)]=+value;
  const next=fromWork(nextWork,result.origin),length=Math.hypot(...next.map((v,i)=>v-position[i]));
  if(length>1e-9){
   const rapid=line.startsWith('G0 '),xy=Math.hypot(next[0]-position[0],next[1]-position[1]);
   if(rapid){
    rapids++;
    if(xy>1e-8){
     assert.ok(Math.abs(position[2]-next[2])<.001,'rapid XY transfer remains horizontal');
     assert.ok(next[2]<=p.safe+.001,'local transfers never exceed the safe plane');
     // Probe the full swept cutter below the original stock top, independent
     // of the planner's remaining-material grid and link metadata.
     if(next[2]<p.top-.001){const steps=Math.max(1,Math.ceil(xy/.25));
      for(let step=0;step<=steps;step++)for(const fraction of [0,.5,1])for(let angle=0;angle<48;angle++){
       const t=step/steps,x=position[0]+t*(next[0]-position[0])+r*fraction*Math.cos(angle*Math.PI/24),y=position[1]+t*(next[1]-position[1])+r*fraction*Math.sin(angle*Math.PI/24);
       if(x<stock.x0||y<stock.y0||x>stock.x0+stock.dx*stock.nx||y>stock.y0+stock.dy*stock.ny)continue;
       const previous=bins.get(key(x,y))??[];
       assert.ok(previous.some(([a,b])=>cutHeight(x,y,a,b)<=next[2]+.001),'local XY rapid would cross uncut material at '+JSON.stringify({x,y,z:next[2],command:line}));
      }
     }
    }
    if(next[2]<position[2]-1e-8){
     descents++;if(next[2]<p.top-.01)deepDescents++;
     for(const fraction of [0,.5,1])for(let angle=0;angle<48;angle++){
      const x=next[0]+r*fraction*Math.cos(angle*Math.PI/24),y=next[1]+r*fraction*Math.sin(angle*Math.PI/24);
      if(x<stock.x0||y<stock.y0||x>stock.x0+stock.dx*stock.nx||y>stock.y0+stock.dy*stock.ny||next[2]>=p.top-.001)continue;
      const previous=bins.get(key(x,y))??[];
      let clear=false;for(let k=previous.length-1;k>=0;k--){const [a,b]=previous[k];if(cutHeight(x,y,a,b)<=next[2]+.001){clear=true;break;}}
      assert.ok(clear,'rapid landing would enter uncut material at '+JSON.stringify({x,y,z:next[2],command:line}));
      landings++;
     }
    }
   }else{cuts++;addCut(position,next);}
   const before=stock.removed;removeSweep(stock,position,next,p);
   if(rapid){const removed=stock.removed-before;peakRapidRemoval=Math.max(peakRapidRemoval,removed);assert.ok(removed<1e-7,'rapid motion must never remove stock: '+JSON.stringify({position,next,removed}));}
  }
  position=next;work.splice(0,3,...nextWork);
 }
 assert.ok(rapids>0&&cuts>0&&descents>0&&deepDescents>0&&landings>0,'fixture must exercise certified rapid approaches below the original stock top');
 return {rapids,descents,deepDescents,landingSamples:landings,cuts,peakRapidRemoval,removedVolume:stock.removed};
}

function pocket(){
 const n=64,triangles=[],point=(radius,i,z)=>[40+radius*Math.cos(i*2*Math.PI/n),40+radius*Math.sin(i*2*Math.PI/n),z];
 const quad=(a,b,c,d)=>triangles.push([...a,...b,...c],[...a,...c,...d]);
 for(let i=0;i<n;i++)triangles.push([40,40,-20,...point(30,i,-20),...point(30,i+1,-20)]);
 for(let i=0;i<n;i++){quad(point(30,i,0),point(40,i,0),point(40,i+1,0),point(30,i+1,0));quad(point(30,i,-20),point(30,i,0),point(30,i+1,0),point(30,i+1,-20));}
 return {size:[80,80,20],triangles};
}
const base={operation:'adaptive3d',tool:'flat',diameter:4,flute:60,step:1,resolution:.5,feed:1000,plunge:333,rpm:12000,safe:10,depth:10,allowance:.2,marginX:0,marginY:0,top:0,direction:'x',areaMode:'faces',areaFaces:Array.from({length:64},(_,i)=>i),adaptiveLoad:1.6,adaptiveFineStep:0,adaptiveHelixDiameter:3,adaptiveRampAngle:2,originRef:'custom',originX:.1234,originY:-.2345,originZ:'custom',originZValue:.4567,originAxis:'y-'};
const result=generate(pocket(),base),small=auditRapidStock(result);
assert.ok(result.paths.some(row=>row.some(point=>Math.abs(point[2]-row[0][2])>1e-8)),'closed-pocket fixture must enter material through a real descending helix');
assert.ok(result.pathContinuations.some(Boolean),'fixture should continue directly from at least one completed entry');
console.log('PASS: actual rounded NC rapid moves remain in previously cut material, safe-height XY transfers, custom G54 and descending approach footprint. '+JSON.stringify(small));

if(process.argv[2]){
 const bytes=fs.readFileSync(process.argv[2]),model=parseSTL(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength));
 const p={...base,marginX:3,marginY:3,top:1,adaptiveFineStep:1,areaMode:'stock',areaFaces:[],originRef:'model',originPoint:0,originZ:'model-top',originAxis:'x+'};
 const real=process.argv[3]?JSON.parse(fs.readFileSync(process.argv[3],'utf8')).result:generate(model,p);assert.deepEqual(real.modelSize,model.size);const metrics=auditRapidStock(real);
 console.log('PASS: collector STL rapid-removal replay. '+JSON.stringify(metrics));
}
