import assert from 'node:assert/strict';
import {createRestStock} from '../../../src/cam/3d/rest-stock.js';
import {resolveOrigin,generate,gcodeLines} from '../../../src/cam/engine.js';
import {applyLocalLinks} from '../../../src/cam/local-links.js';

const model={size:[12,12,8],triangles:[[0,0,-8,12,0,-8,12,12,-8],[0,0,-8,12,12,-8,0,12,-8]]};
const base={operation:'adaptive3d',restMachining:true,tool:'flat',diameter:2,flute:5,reach:40,taperAngle:4.18,step:.5,resolution:.2,feed:1800,plunge:300,rpm:15000,safe:5,depth:2,allowance:0,marginX:0,marginY:0,top:0,direction:'x',areaMode:'stock',meshMode:'adaptive',meshTolerance:.1,originRef:'custom',originX:0,originY:0,originZ:'custom',originZValue:0,originAxis:'x+'};
function source(paths,changes={},metadata={}){const p={...base,restMachining:false,...changes};return {p,paths,origin:resolveOrigin(model.size,p),modelSize:model.size,limits:{enabled:false,top:0,bottom:-8,stockTop:0,assumesClearedAbove:false},...metadata};}
const fullGrid={x0:0,y0:0,h:.2,nx:60,ny:60};
function stockOf(result,grid=fullGrid){return createRestStock(model,base,[{id:'prior',name:'Anterior',result}],grid);}
function heightAt(stock,x,y){const i=Math.floor((x-stock.x0)/stock.h),j=Math.floor((y-stock.y0)/stock.h);assert.ok(i>=0&&j>=0&&i<stock.nx&&j<stock.ny);return stock.heights[j*stock.nx+i];}
let checkedCorners=0;
function auditCells(stock,remaining){
 assert.equal(stock.heights.length,stock.nx*stock.ny);let lowered=0;
 for(let j=0;j<stock.ny;j++)for(let i=0;i<stock.nx;i++){
  const height=stock.heights[j*stock.nx+i];assert.ok(Number.isFinite(height)&&height<=base.top+1e-9,'rest heights are finite and never grow above the original stock');if(height<base.top-1e-8)lowered++;
  for(const tx of [0,.5,1])for(const ty of [0,.5,1]){const x=stock.x0+(i+tx)*stock.h,y=stock.y0+(j+ty)*stock.h,actual=remaining(x,y);assert.ok(height>=actual-1e-8,'cell upper bound erased material left by the real cutter: '+JSON.stringify({x,y,height,actual}));checkedCorners++;}
 }
 return lowered;
}
const distanceToLine=(x,y,a,b)=>{const ux=b[0]-a[0],uy=b[1]-a[1],q=ux*ux+uy*uy,t=q?Math.max(0,Math.min(1,((x-a[0])*ux+(y-a[1])*uy)/q)):0;return Math.hypot(x-a[0]-t*ux,y-a[1]-t*uy);};
// Analytic profiles, independent of cutter.js and the visual stock simulator.
function actualProfile(p,d){const r=p.diameter/2;if(p.tool==='flat')return d<=r?0:Infinity;if(p.tool==='ball')return d<=r?r-Math.sqrt(Math.max(0,r*r-d*d)):Infinity;const a=p.taperAngle*Math.PI/180,join=r*Math.cos(a),joinZ=r*(1-Math.sin(a)),radius=join+(p.flute-joinZ)*Math.tan(a);return d>radius?Infinity:d<=join?r-Math.sqrt(Math.max(0,r*r-d*d)):joinZ+(d-join)/Math.tan(a);}

for(const tool of ['flat','ball','tapered-ball']){
 const result=source([[[2,6,-2],[10,6,-2]]],{tool,diameter:tool==='tapered-ball'?1:2}),stock=stockOf(result),remaining=(x,y)=>Math.min(0,-2+actualProfile(result.p,distanceToLine(x,y,[2,6],[10,6])));
 assert.ok(auditCells(stock,remaining)>30,tool+' records a useful conservative subset of the real removal');
 assert.ok(heightAt(stock,6.05,6.05)<-1.5);assert.equal(heightAt(stock,6,9),0);
}

// The previous operation's selected top plane is not evidence that every other
// region of the project has already been faced down to that height.
const prepared=source([[[2,2,-3],[4,2,-3]]],{}, {limits:{enabled:true,top:-2,bottom:-4,stockTop:-2,assumesClearedAbove:true}}),preparedStock=stockOf(prepared);
assert.equal(heightAt(preparedStock,9,9),0,'untouched stock keeps the setup top, not the predecessor top limit');
auditCells(preparedStock,(x,y)=>distanceToLine(x,y,[2,2],[4,2])<=1?-3:0);

// A cell crossed at its center only must remain at the top if a corner is
// untouched. A point-sampled visualization would incorrectly lower this cell.
const partial=source([[[1,6,-2],[11,6,-2]]],{diameter:.15}),partialGrid={x0:5.9,y0:5.9,h:.2,nx:1,ny:1},partialStock=stockOf(partial,partialGrid);
assert.equal(partialStock.heights[0],0);auditCells(partialStock,(x,y)=>Math.abs(y-6)<=.075?-2:0);

// Retraction across separated paths is G0: its chord does not remove the gap.
const split=source([[[1,3,-2],[3,3,-2]],[[9,3,-2],[11,3,-2]]],{diameter:1}),splitStock=stockOf(split);
assert.equal(heightAt(splitStock,6,3),0);assert.ok(heightAt(splitStock,2,3)<-1.9);
auditCells(splitStock,(x,y)=>Math.min(distanceToLine(x,y,[1,3],[3,3]),distanceToLine(x,y,[9,3],[11,3]))<=.5?-2:0);

// A short flute cutting sideways deep below an intact cap cannot certify an
// empty column. The first real plunge does remove its own continuous column.
const shortFlute=source([[[2,6,-6],[10,6,-6]]],{diameter:1,flute:1}),shortStock=stockOf(shortFlute);
assert.equal(heightAt(shortStock,7,6),0,'sideways undercut with short flute leaves its upper column intact');
assert.ok(heightAt(shortStock,2,6)<-5.9,'vertical entry is a real continuous sweep, not only its lowest disk');

// The raw row contains this long chord, but its certified motion is a raised
// rapid. Even deliberately unsafe input must not invent removal from G0.
const microRow=[[2,6,-2],[4,6,-2],[8,6,-2],[10,6,-2]],micro=source([microRow],{diameter:1},{pathFeeds:[1800],pathRampEnds:[0],pathMicroLifts:[[{start:1,end:2,from:microRow[1],to:microRow[2],z:-1.7,diameter:1,allowance:0}]],pathSegmentFeeds:[[1800,1800,1800,1800]]}),microStock=stockOf(micro);
assert.equal(heightAt(microStock,6,6),0,'micro-rapid is not replayed as the original cutting chord');

// A semicircle in G17 must not be replaced by its internal diameter/chords.
// All oracle distances below are analytic distances to the actual circle.
const circle=Array.from({length:17},(_,i)=>{const a=-Math.PI/2+i*Math.PI/16;return [6+2*Math.cos(a),6+2*Math.sin(a),-2];}),arc=source([circle],{diameter:.5},{pathArcs:[[{start:0,end:16,center:[6,6],clockwise:false,tolerance:.02}]]}),arcStock=stockOf(arc);
assert.ok([...gcodeLines(arc)].some(line=>/\bG[23](?:\s|$)/.test(line.replace(/\([^)]*\)/g,''))),'G17 fixture really exports circular interpolation');
const arcDistance=(x,y)=>x>=6?Math.abs(Math.hypot(x-6,y-6)-2):Math.min(Math.hypot(x-6,y-4),Math.hypot(x-6,y-8));
assert.equal(heightAt(arcStock,6,6),0);assert.ok(auditCells(arcStock,(x,y)=>arcDistance(x,y)<=.25?-2:0)>0);
// A tiny focused grid catches material just inside an arc's true inner edge,
// precisely where replaying the original coarse polyline could over-clear.
const angle=-Math.PI/2+Math.PI/32,point=[6+1.749*Math.cos(angle),6+1.749*Math.sin(angle)],edgeStock=stockOf(arc,{x0:point[0]-.003,y0:point[1]-.003,h:.002,nx:3,ny:3});
auditCells(edgeStock,(x,y)=>arcDistance(x,y)<=.25?-2:0);

// Vertical-plane arcs keep their changing true Z. At the high middle of the
// cap, a linear diameter at Z=-4 would erase roughly two extra millimeters.
for(const plane of ['G18','G19']){
 const along=plane==='G18'?0:1,row=Array.from({length:17},(_,i)=>{const a=-Math.PI/2+i*Math.PI/16,point=[6,6,-4+2*Math.cos(a)];point[along]=6+2*Math.sin(a);return point;}),result=source([row],{diameter:.5},{pathArcs:[[{start:0,end:16,center:plane==='G18'?[-4,6]:[6,-4],clockwise:plane==='G19',plane,tolerance:.02}]]}),stock=stockOf(result);
 assert.ok([...gcodeLines(result)].some(line=>/\bG[23](?:\s|$)/.test(line.replace(/\([^)]*\)/g,''))),plane+' fixture really exports circular interpolation');
 const remaining=(x,y)=>{const u=along===0?x:y,v=along===0?y:x,dy=Math.abs(v-6);if(dy>.25)return 0;const span=Math.sqrt(.25**2-dy**2),lo=Math.max(4,u-span),hi=Math.min(8,u+span);if(lo>hi)return 0;const d=Math.max(Math.abs(lo-6),Math.abs(hi-6));return -4+Math.sqrt(Math.max(0,4-d*d));};
 assert.ok(auditCells(stock,remaining)>0);assert.ok(heightAt(stock,6,6)>-2.1,plane+' retains the top of the arc');
}

// Smooth Parallel turns are additional real cuts outside the original rows.
// This witness is reached only by the exported turn, not either finishing row.
const smooth=source([[[2,4,-2],[8,4,-2]],[[8,4.5,-2],[2,4.5,-2]]],{operation:'parallel',diameter:.1,flute:5,step:.5});applyLocalLinks(model,smooth);assert.equal(smooth.links.smoothLoops,1);
const smoothStock=stockOf(smooth,{x0:8.2,y0:4.2,h:.01,nx:10,ny:10});assert.ok(heightAt(smoothStock,8.25,4.25)<-1.9,'actual smooth-loop sweep contributes to the remaining stock');

// Independent modal NC reader for this final flat-tool integration fixture.
// Circular distance is analytic: do not borrow simulation chords, its removal
// grid, or REST certificates to decide whether a rapid hits remaining material.
function* actualMoves(lines){
 let position=[null,null,null],mode=null,plane=17,incremental=false;
 for(const raw of lines){const words=[...raw.replace(/\([^)]*\)/g,'').matchAll(/([A-Z])([-+]?\d+(?:\.\d*)?)/g)],next=position.slice(),offset=[0,0,0];let axes=false;
  for(const [,key,text] of words){const value=+text;if(key==='G'){if([0,1,2,3].includes(value))mode=value;else if([17,18,19].includes(value))plane=value;else if(value===91.1)incremental=true;else if(value===90.1)incremental=false;}else if('XYZ'.includes(key)){next['XYZ'.indexOf(key)]=value;axes=true;}else if('IJK'.includes(key))offset['IJK'.indexOf(key)]=value;}
  if(!axes)continue;
  if(position.every(Number.isFinite)&&next.every(Number.isFinite)){
   const move={a:position,b:next,rapid:mode===0};
   if(mode===2||mode===3){assert.equal(plane,17);assert.equal(incremental,true);assert.equal(position[2],next[2]);const center=[position[0]+offset[0],position[1]+offset[1]],radius=Math.hypot(...offset.slice(0,2)),start=Math.atan2(position[1]-center[1],position[0]-center[0]),end=Math.atan2(next[1]-center[1],next[0]-center[0]),sign=mode===2?-1:1;let sweep=sign*(end-start);while(sweep<=0)sweep+=2*Math.PI;Object.assign(move,{center,radius,start,sign,sweep});}
   yield move;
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
const pocketTriangles=[],xs=[0,4,16,21,24],ys=[0,4,7,10,14,18];
for(let j=0;j<ys.length-1;j++)for(let i=0;i<xs.length-1;i++){const x=xs[i],xx=xs[i+1],y=ys[j],yy=ys[j+1],inside=(x>=4&&xx<=16&&y>=4&&yy<=14)||(x>=16&&xx<=21&&y>=7&&yy<=10),z=inside?-4:0;pocketTriangles.push([x,y,z,xx,y,z,xx,yy,z],[x,y,z,xx,yy,z,x,yy,z]);}
const pocket={size:[24,18,4],triangles:pocketTriangles},rough={...base,restMachining:false,diameter:4,flute:6,resolution:.25,meshTolerance:.05,adaptiveLoad:1,adaptiveFineStep:0,adaptiveHelixDiameter:1.5,adaptiveRampAngle:5},prior=generate(pocket,rough),small={...rough,diameter:2,adaptiveLoad:.5,adaptiveHelixDiameter:.8,restMachining:true};
const rest=generate(pocket,small,()=>{},{previousOperations:[{id:'large',name:'Desbaste Ø4',result:prior}]});
assert.deepEqual(rest.restMachining.sourceOperationIds,['large'],'result retains the ordered source IDs used by program validation');
assert.ok(rest.paths.flat().some(point=>point[0]>18&&point[1]>8&&point[1]<9&&point[2]<-1.5),'Ø2 REST reaches the narrow arm missed by Ø4');
const fullSmall=generate(pocket,{...small,restMachining:false}),feedLength=result=>[...actualMoves(gcodeLines(result))].filter(move=>!move.rapid).reduce((sum,move)=>sum+(move.radius?move.radius*move.sweep:Math.hypot(...move.b.map((v,i)=>v-move.a[i]))),0),fullFeedLength=feedLength(fullSmall),restFeedLength=feedLength(rest);
assert.ok(restFeedLength<fullFeedLength*.6,'REST substantially reduces actual NC feed distance while retaining the narrow residual arm');
const pitch=.08,nxx=300,nyy=225,remaining=new Float64Array(nxx*nyy).fill(0);let rapidChecks=0,feedMoves=0;
function replay(result){for(const move of actualMoves(gcodeLines(result))){const radius=result.p.diameter/2,minX=move.center?move.center[0]-move.radius:Math.min(move.a[0],move.b[0]),maxX=move.center?move.center[0]+move.radius:Math.max(move.a[0],move.b[0]),minY=move.center?move.center[1]-move.radius:Math.min(move.a[1],move.b[1]),maxY=move.center?move.center[1]+move.radius:Math.max(move.a[1],move.b[1]);
 for(let j=Math.max(0,Math.floor((minY-radius)/pitch));j<=Math.min(nyy-1,Math.floor((maxY+radius)/pitch));j++)for(let i=Math.max(0,Math.floor((minX-radius)/pitch));i<=Math.min(nxx-1,Math.floor((maxX+radius)/pitch));i++){const x=(i+.5)*pitch,y=(j+.5)*pitch,z=flatSweepAt(move,x,y,radius),k=j*nxx+i;if(!Number.isFinite(z))continue;if(move.rapid){rapidChecks++;assert.ok(z>=remaining[k]-1e-7,'real NC rapid crossed unremoved stock after REST clipping: '+JSON.stringify({a:move.a,b:move.b,x,y,z,remaining:remaining[k]}));}else remaining[k]=Math.min(remaining[k],z);}
 if(!move.rapid)feedMoves++;
}}
const armIndex=Math.floor(8.5/pitch)*nxx+Math.floor(18/pitch);replay(prior);assert.equal(remaining[armIndex],0,'large tool leaves the narrow arm uncut');replay(rest);assert.ok(remaining[armIndex]<-3.9,'smaller REST tool removes that material through the complete depth');assert.ok(rapidChecks>1000&&feedMoves>10);

// The last 0.12 mm of this stock is a partial support cell. Prior cuts clear
// EVERY fully contained cell, while leaving its outermost 0.06 mm untouched.
// Considering only whole stock cells would discard all REST paths here.
const edgeModel={size:[13.12,8,2],triangles:[[0,0,-2,13.12,0,-2,13.12,8,-2],[0,0,-2,13.12,8,-2,0,8,-2]]},edgeParameters={...small,restMachining:false,flute:5},columns=[];
for(let x=-.5;x<12.06;x+=.2)columns.push(x);columns.push(12.06);
const edgePrior={p:{...edgeParameters,operation:'parallel'},paths:columns.map(x=>[[x,-2,-1.998],[x,10,-1.998]]),origin:resolveOrigin(edgeModel.size,edgeParameters),modelSize:edgeModel.size,limits:{enabled:false,top:0,bottom:-2,stockTop:0,assumesClearedAbove:false}};
const edgeRest=generate(edgeModel,{...edgeParameters,restMachining:true},()=>{},{previousOperations:[{id:'edge',name:'Faixa externa omitida',result:edgePrior}]}),seed=edgeRest.restStock;let completeCells=0,uncutPartialCells=0;
for(let j=0;j<seed.ny;j++)for(let i=0;i<seed.nx;i++){const xa=seed.x0+i*seed.h,xb=xa+seed.h,ya=seed.y0+j*seed.h,yb=ya+seed.h;if(xa>=0&&xb<=13.12&&ya>=0&&yb<=8){assert.ok(seed.heights[j*seed.nx+i]<=-1.998+1e-8);completeCells++;}if(xa<13.12&&xb>13.12&&ya>=0&&yb<=8&&seed.heights[j*seed.nx+i]>-.001)uncutPartialCells++;}
assert.ok(completeCells>100&&uncutPartialCells>0,'fixture isolates remaining material in a partial boundary cell');
const beforeEdge=Math.min(...[...actualMoves(gcodeLines(edgePrior))].filter(move=>!move.rapid).map(move=>flatSweepAt(move,13.1,4,1))),afterEdge=Math.min(...[...actualMoves(gcodeLines(edgeRest))].filter(move=>!move.rapid).map(move=>flatSweepAt(move,13.1,4,1)));
assert.equal(beforeEdge,Infinity,'earlier tool never reaches the outer strip');assert.ok(afterEdge<=-1.998+1e-8,'REST covers material in the partially intersecting stock cell');

console.log('PASS: independent remaining-stock cell envelopes, flat/ball/cone, prior limits, partial cells/stock edge, rapid gaps, short flutes, real G17/G18/G19/loop replay, Ø4→Ø2 narrow-pocket coverage and analytic NC rapid audit.',{checkedCorners,rapidChecks,feedMoves,completeCells,uncutPartialCells,fullFeedLength,restFeedLength});
