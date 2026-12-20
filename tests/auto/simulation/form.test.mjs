import {test} from 'node:test';
import assert from 'node:assert/strict';
import {cutterProfile} from '../../../src/tools/cutter.js';
import {sweptTaperHeight,removeSweep} from '../../../src/simulation/simulation.js';
import {drawSimulationTool,simulationToolBounds} from '../../../src/simulation/simulation-tool-view.js';
import {createRestStock} from '../../../src/cam/3d/rest-stock.js';
import {resolveOrigin} from '../../../src/cam/engine.js';

const q=Math.tan(Math.PI/8);
const formProfile={reference:'tip',points:[{r:.6,z:0},{r:.6,z:.5},{r:.8,z:.5,bulge:-q},
 {r:1.8,z:1.5,bulge:q},{r:2.8,z:2.5},{r:2.8,z:3.5},{r:4,z:3.5},{r:4.8,z:5.1},{r:4.8,z:6}]};
const tool={tool:'form',diameter:9.6,flute:6,reach:18,shankDiameter:10,holderDiameter:32,holderLength:20,formProfile};
const close=(a,b,eps=1e-8)=>assert.ok(Math.abs(a-b)<eps,a+' != '+b);
const cell=(x,y,top)=>({x0:x-.5,y0:y-.5,dx:1,dy:1,nx:1,ny:1,heights:[top],top,bottom:-12,removed:0});

// Independent quadrant and shoulder formulas, measured from the tip.
function edge(r){
 if(r<=.6)return 0;
 if(r<=.8)return .5;
 if(r===2.8)return 2.5;
 if(r<2.8)return (r<=1.8?.5:2.5)+(r<=1.8?1:-1)*Math.sqrt(Math.max(0,1-(1.8-r)**2));
 if(r<=4)return 3.5;
 return r<=4.8?3.5+2*(r-4):Infinity;
}

test('Form tool · stock includes both shoulders, the ogee and the straight bevel',()=>{
 for(const y of [.01,.6,.61,.8,.9,1.5,1.8,2.3,2.79,2.8,2.81,3.9,4,4.34,4.8,4.9]){
  for(const z of [-1,-5.5])for(const [a,b] of [[[-5,0,z],[5,0,z]],[[0,0,1],[0,0,z]]]){
   const stock=cell(0,y,0);
   removeSweep(stock,a,b,tool);
   close(stock.heights[0],Math.min(0,z+edge(y)));
   close(stock.removed,-stock.heights[0]);
  }
 }
});

test('Form tool · ramp envelope agrees with an independent fine replay in both directions',()=>{
 const p=cutterProfile(tool);
 for(const [x,y,dx,end] of [[.45,.59,3,-5],[2.6,.7,3.2,-4],[1,.81,4,-5.8],[-1.7,1.6,4,-2.6],
  [1,1.7,4,-3],[2.5,2.3,3.5,-5.8],[-1,2.799,2.4,-5],[-3,3.1,2,-4.1],[1,4.3,4,-3.2]]){
  const a=[0,0,0],b=[dx,0,end];
  let best=Infinity;
  for(let i=0;i<=60000;i++){
   const t=i/60000;
   best=Math.min(best,end*t+edge(Math.hypot(dx*t-x,y)));
  }
  // Include exact exit from every cylindrical shoulder: the next sample
  // beyond a step can belong to an entirely different piece of the profile.
  for(const r of [.6,.8,1.8,2.8,4,4.8]){
   const t=(x+Math.sqrt(r*r-y*y))/dx;
   if(t>=0&&t<=1)best=Math.min(best,t*end+edge(r));
  }
  for(const [u,v] of [[a,b],[b,a]]){
   close(sweptTaperHeight(x,y,u,v,p),best,.00001);
   const stock=cell(x,y,0);
   removeSweep(stock,u,v,tool);
   close(stock.heights[0],Math.min(0,best),.00001);
  }
 }
});

test('Form tool · earlier stock for a rest operation retains the far side of each cell',()=>{
 const model={size:[14,10,10],triangles:[]},grid={x0:0,y0:0,h:.1,nx:140,ny:100};
 const p={...tool,operation:'trace',top:0,safe:4,depth:5.5,marginX:0,marginY:0,feed:900,plunge:160,rpm:12000,resolution:.2,step:.5,direction:'x'};
 const result={p,origin:resolveOrigin(model.size,p),modelSize:model.size,paths:[[[1,5,-5.5],[13,5,-5.5]]]};
 const stock=createRestStock(model,p,[{result}],grid);
 for(let j=50;j<100;j++){
  const r=(j+.5)*.1-5+.1*Math.SQRT2/2+.004;
  close(stock.heights[j*140+70],Math.min(0,-5.5+edge(r)+1e-9));
 }
});

function silhouette(p,angle){
 let path;
 const outlines=[],ctx={save(){},restore(){},translate(){},rotate(){},closePath(){},stroke(){},ellipse(){},
  beginPath(){path=[];},lineTo(x,y){path.push([x,-y]);},fill(){outlines.push(path);},
  createLinearGradient(){return {addColorStop(){}};}};
 const up=Math.cos(angle),tilt=Math.sin(angle);
 drawSimulationTool(ctx,([x,y,z])=>[x,y*tilt-z*up,y*up+z*tilt],[0,0,0],p);
 if(!angle)assert.equal(outlines.length,3);
 return outlines[0];
}
test('Form tool · display keeps same-height shoulders, updates on profile edits and projects the ogee',()=>{
 assert.deepEqual(simulationToolBounds(tool),{height:38,radius:16});
 const p=structuredClone(tool);
 const outline=silhouette(p,0);
 for(const {r,z} of formProfile.points)assert.ok(outline.some(([x,h])=>x===r&&h===z));
 p.formProfile.points[6].r=3.3;
 assert.ok(silhouette(p,0).some(([r,z])=>r===3.3&&z===3.5));
 for(const angle of [.35,1,Math.PI/2]){
  const up=Math.cos(angle),tilt=Math.sin(angle);
  for(const [x,z] of silhouette(tool,angle)){
   const r=Math.min(4.8,Math.abs(x)),limit=Math.sqrt(4.8**2-r*r);
   let min=Infinity;
   for(let i=0;i<=12000;i++){
    const y=limit*i/12000;
    min=Math.min(min,up*edge(Math.min(4.8,Math.hypot(r,y)))-tilt*y);
   }
   close(z,min,.001);
  }
 }
});
