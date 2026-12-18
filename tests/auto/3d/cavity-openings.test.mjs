import assert from 'node:assert/strict';
import {detectCavity,createCavityGeometry} from '../../../src/cam/3d/cavity.js';
import {generate,toWork,fromWork,gcode} from '../../../src/cam/engine.js';
import {Simulation} from '../../../src/simulation/simulation.js';

// Independent, watertight terrace solid. Both the pocket floor and channels
// are modeled surfaces; removing a wall is a separate malformed-STL case.
function openingSolid(xs,ys,at,bottom=-10){
 const triangles=[],heights=ys.slice(1).map((_,j)=>xs.slice(1).map((_,i)=>at((xs[i]+xs[i+1])/2,(ys[j]+ys[j+1])/2))),quad=(a,b,c,d)=>triangles.push([...a,...b,...c],[...a,...c,...d]),levels=[...new Set([bottom,...heights.flat()])].sort((a,b)=>a-b);
 for(let j=0;j<ys.length-1;j++)for(let i=0;i<xs.length-1;i++){
  const z=heights[j][i],x0=xs[i],x1=xs[i+1],y0=ys[j],y1=ys[j+1];
  quad([x0,y0,z],[x1,y0,z],[x1,y1,z],[x0,y1,z]);quad([x0,y0,bottom],[x0,y1,bottom],[x1,y1,bottom],[x1,y0,bottom]);
  for(const [a,b,neighbor] of [[[x0,y0],[x1,y0],heights[j-1]?.[i]],[[x1,y0],[x1,y1],heights[j]?.[i+1]],[[x1,y1],[x0,y1],heights[j+1]?.[i]],[[x0,y1],[x0,y0],heights[j]?.[i-1]]]){
   const low=neighbor??bottom;if(z<=low)continue;const sections=levels.filter(value=>value>=low&&value<=z);
   for(let k=1;k<sections.length;k++)quad([...a,sections[k-1]],[...b,sections[k-1]],[...b,sections[k]],[...a,sections[k]]);
  }
 }
 return {size:[xs.at(-1),ys.at(-1),-bottom],triangles};
}
function openPocket(twoChannels=false){
 return openingSolid([0,2,6,8,14,18,22,32,40],[0,3,6,8,12,18,22,30],(x,y)=>{
  if(x>8&&x<32&&y>8&&y<22)return x>14&&x<18&&y>12&&y<18?0:-8;
  if(x>18&&x<22&&(y<8||(twoChannels&&y>22)))return -3;
  if(x>2&&x<6&&y>3&&y<6)return -4;
  return 0;
 });
}
function terracePocket(){return openingSolid([0,3,12,16,20,29,32],[0,3,17,20],(x,y)=>y>3&&y<17?(x>3&&x<12?-6:x>20&&x<29?-9:x<16?0:-3):(x<16?0:-3),-11);}
// Fixtures end.
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-4,`${a} should be near ${b}`),inside=(x,y,two=false)=>((x>=8&&x<=32&&y>=8&&y<=22)||(x>=18&&x<=22&&(y>=0&&y<=8||two&&y>=22&&y<=30)))&&!(x>14&&x<18&&y>12&&y<18);
const cases=[];
for(const twoChannels of [false,true]){
 const model=openPocket(twoChannels),original=structuredClone(model),selection=detectCavity(model,{x:25,y:15});
 near(selection.planeZ,0);assert.equal(selection.clippedToModelBounds,true,'open channels are explicitly marked as bounded by the model extent');
 near(selection.bounds.min[0],8);near(selection.bounds.min[1],0);near(selection.bounds.max[0],32);near(selection.bounds.max[1],twoChannels?30:22);
 assert.equal(selection.loops.length,2,'the independent island is preserved');
 const geometry=createCavityGeometry(model,{areaCavities:[selection]});
 const upper=detectCavity(model,{x:25,y:15,z:0});assert.deepEqual(upper,selection,'manual top selection matches the automatic complete opening');
 for(let y=.29;y<30;y+=.5)for(let x=.37;x<40;x+=.5)assert.equal(geometry.query(x,y).distance>0,inside(x,y,twoChannels),'whole selected region matches the analytic pocket and its channels');
 for(const [x,y] of [[25,15],[10,10],[20,4]])assert.ok(geometry.query(x,y).distance>0,'the complete top opening includes the real connecting channel');
 for(const [x,y] of [[16,15],[4,4],[5,20],[35,15],[20,-1]])assert.ok(geometry.query(x,y).distance<0,'islands, unrelated pocket and exterior stay excluded');
 assert.ok(geometry.segmentClearance([10,15],[25,15])<=0,'no link may cross the island');
 assert.ok(geometry.segmentClearance([20,1],[20,10])>.9,'real channel remains connected to the pocket');
 if(twoChannels)assert.ok(geometry.query(20,28).distance>0);else assert.ok(geometry.query(20,28).distance<0);
 const lower=detectCavity(model,{x:25,y:15,z:-4});near(lower.planeZ,-4);near(lower.bounds.min[1],8);near(lower.bounds.max[1],22);assert.equal(lower.clippedToModelBounds??false,false,'a manual section below channel floors is an ordinary closed pocket');
 assert.deepEqual(model,original);cases.push({model,selection,twoChannels});
}
const terrace=terracePocket(),right=detectCavity(terrace,{x:24,y:10});near(right.planeZ,-3);near(right.bounds.min[0],20);near(right.bounds.max[0],29);
assert.equal(right.clippedToModelBounds??false,false,'a lower terrace is not mistaken for an open cavity at the global top');
assert.throws(()=>detectCavity(terrace,{x:24,y:10,z:0}),/cavidade|contorno|fechad|ponto|abert/i);
for(const {model} of cases){
 const broken={...model,triangles:model.triangles.filter(t=>!([0,3,6].every(i=>t[i]===8)&&[1,4,7].every(i=>t[i]>=8&&t[i]<=22)))};
 assert.ok(broken.triangles.length<model.triangles.length);assert.throws(()=>detectCavity(broken,{x:25,y:15}),/cadeia|malha|contorno|cavidade|abert/i,'a missing triangle wall must not become an artificial open channel');
}
const {model,selection}=cases[0],base={tool:'flat',diameter:1,flute:12,step:.6,resolution:.4,feed:800,plunge:150,rpm:12000,safe:5,depth:2,allowance:0,marginX:0,marginY:0,bottomMargin:0,top:0,direction:'x',areaMode:'cavity',areaCavities:[selection],areaFaces:[],meshMode:'adaptive',meshTolerance:.1,faceZ:-2,faceExtension:1,facePattern:'zigzag',contourPasses:2,contourHeight:'surface',adaptiveLoad:.4,adaptiveFineStep:0,adaptiveHelixDiameter:.6,adaptiveRampAngle:3,originRef:'custom',originX:.1234,originY:-.2345,originZ:'custom',originZValue:.4567,originAxis:'y-'};
const results=[];
for(const operation of ['parallel','rough','face','contours2d','adaptive3d','profile2d']){
 const result=generate(model,{...base,operation,...(operation==='profile2d'?{silhouetteSide:'inside',limitBottomRef:'custom',limitBottomOffset:-2-base.originZValue}:{})});let channel=false,pocket=false;
 const round=point=>fromWork(toWork(point,result.origin).map(v=>+v.toFixed(3)),result.origin);
 for(const row of result.paths)for(let k=1;k<row.length;k++){
  const a=round(row[k-1]),b=round(row[k]);
  for(const t of [0,.25,.5,.75,1])for(let angle=0;angle<2*Math.PI;angle+=Math.PI/8){const x=a[0]+t*(b[0]-a[0])+.5*Math.cos(angle),y=a[1]+t*(b[1]-a[1])+.5*Math.sin(angle);assert.ok(inside(x,y),operation+' cutter footprint stays inside the bounded open pocket');}
  if(Math.min(a[1],b[1])<7)channel=true;if(Math.max(a[1],b[1])>9)pocket=true;
 }
 assert.ok(channel&&pocket,operation+' machines the channel and the main pocket in one selected area');assert.match(gcode(result),operation==='profile2d'?/CONTORNO 2D/:/AREA XY: CAVIDADE/);results.push(result);
}
const sim=new Simulation(results.find(result=>result.p.operation==='rough'));while(!sim.advance(sim.plan.duration,100000,Infinity)){};
const at=(x,y)=>{const s=sim.stock;return s.heights[Math.floor((y-s.y0)/s.dy)*s.nx+Math.floor((x-s.x0)/s.dx)];};
for(const [x,y] of [[16,15],[4,4],[5,20],[35,15]])assert.equal(at(x,y),sim.stock.top,'unselected stock and island stay intact');
assert.ok(at(20,4)<-2.9&&at(25,15)<-7.9);console.log('PASS: complete top openings with one/two real exterior channels, interior islands, bounded region, lower terrace rejection, manual closed section, malformed-wall rejection, six machining strategies and simulated removal.');
