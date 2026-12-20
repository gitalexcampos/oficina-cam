import {generate,gcode,toWork} from '../../../src/cam/engine.js';
import {createProgram,programGcodeLines} from '../../../src/postprocessors/program.js';
import {motionPlan} from '../../../src/simulation/simulation.js';
import {prepareDXFDrawing,dxfStockModel,dxfPaths,readDXF} from '../../../src/importers/dxf.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {chamferDimensions,validateChamfer,generateChamfer,mergeChamferResults,assertChamferMotion} from '../../../src/cam/2d/chamfer.js';

const p={operation:'chamfer',tool:'vbit',vAngle:90,tipDiameter:.2,diameter:6,flute:4,reach:20,feed:600,plunge:110,rpm:12000,
 chamferMode:'sharp',chamferDimension:'width',chamferWidth:1,chamferTipOffset:.4,chamferPasses:2,allowance:.1,
 blankConfirmed:true,top:0,safe:5,meshTolerance:.01,silhouetteSide:'outside',profileLineSide:'left',millDirection:'climb'};
const model={size:[100,60,10],dxf:{segments:[]}};
const context={origin:{position:[0,0,0]},limits:{top:0,bottom:-4}};
const open={points:[[10,10],[45,10]],closed:false};
const square={points:[[10,10],[45,10],[45,40],[10,40],[10,10]],closed:true};
const circle={closed:true,circle:{center:[25,20],radius:8}};
const close=(a,b,tol=1e-9)=>assert.ok(Math.abs(a-b)<=tol,a+' != '+b);
const plan=(options={},edges=[open],ctx=context)=>generateChamfer(model,{...p,...options},ctx,edges);
const winding=row=>Math.sign(row.slice(1).reduce((sum,[x,y],i)=>sum+row[i][0]*y-row[i][1]*x,0));

test('tip compensation, full angle, independent axial projection and radial stock to leave',()=>{
 const s=chamferDimensions(p);
 close(s.offset,.5);close(s.radius,1.4);close(s.cutWidth,.9);close(s.cutDepth,.9);close(s.depth,1);
 const t=chamferDimensions({...p,vAngle:60,chamferDimension:'depth',chamferDepth:1.5,allowance:0,chamferMode:'existing'});
 close(t.width,1.5/Math.sqrt(3));close(t.offset,.1+1.9/Math.sqrt(3));close(t.radius,t.offset);
 const tapered=chamferDimensions({...p,tool:'tapered-flat',diameter:2,taperAngle:15,flute:8});
 close(tapered.offset,1+.4*Math.tan(Math.PI/12));close(tapered.cutDepth,.9/Math.tan(Math.PI/12));
});

test('independent open strokes enter on their own edge with a ramp and no link at depth',()=>{
 const r=plan({},[open,{...open,points:[[20,20],[50,20]]}]);
 assert.deepEqual(r.chamfer.levels,[-.85,-1.3]);
 assert.deepEqual(r.pathContinuations,[false,true,false,true,false,true,false,true]);
 assert.deepEqual(r.pathFeeds,[110,600,110,600,110,600,110,600]);
 for(let i=0;i<r.paths.length;i+=2){
  const ramp=r.paths[i],cut=r.paths[i+1];
  assert.ok(ramp[0][2]>0);assert.deepEqual(ramp.at(-1),cut[0]);assert.equal(cut.length,2);
  assert.equal(r.pathRampEnds[i],ramp.length-1);
  for(const [j,[x,y,z]] of ramp.entries()){
   close(y,i<4?10.5:20.5);
   if(j){assert.ok(z<=ramp[j-1][2]);assert.notEqual(x,ramp[j-1][0]);}
  }
 }
 assert.deepEqual(plan({profileLineSide:'right'}).paths[1],[[45,9.5,-.85],[10,9.5,-.85]]);
 assert.deepEqual(plan({millDirection:'conventional'}).paths[1],[[45,10.5,-.85],[10,10.5,-.85]]);
 // The upper rim of the modelled bevel is one nominal width into the part.
 const rim={...open,points:[[10,9],[45,9]]};
 assert.deepEqual(plan({chamferMode:'existing'},[rim]).paths,plan().paths);
});

test('internal and external profiles use the declared side independently of source winding',()=>{
 for(const side of ['inside','outside'])for(const direction of ['climb','conventional']){
  const options={silhouetteSide:side,millDirection:direction};
  const inside=side==='inside',sign=inside===(direction==='climb')?1:-1;
  for(const points of [square.points,square.points.slice().reverse()]){
   const row=plan(options,[{closed:true,points}]).paths[1];
   assert.deepEqual(row[0],row.at(-1));assert.equal(winding(row),sign);
   close(Math.min(...row.map(q=>q[0])),inside?10.5:9.5);
   close(Math.max(...row.map(q=>q[1])),inside?39.5:40.5);
   if(inside)assert.equal(row.length,5);
   else assert.ok(row.length>20);
  }
  const row=plan(options,[circle]).paths[1];
  assert.equal(winding(row),sign);
  for(const [x,y] of row)close(Math.hypot(x-25,y-20),inside?7.5:8.5,.00071);
 }
});

test('inward NC rounding, lower edge reference, tip travel and invalid setup guards',()=>{
 const ctx={...context,origin:{position:[.0034,.0034,.0004]},limits:{top:-1,bottom:-5}};
 const r=plan({},[{...open,z:-1}],ctx);
 for(const [i,z] of r.chamfer.levels.entries()){
  const target=-1.4-.45*(i+1);assert.ok(z>=target-1e-8&&z<target+.001);
  close((z-.0004)*1000,Math.round((z-.0004)*1000));
 }
 for(const bad of [{blankConfirmed:false},{chamferDimension:'invalid'},{chamferTipOffset:-1},{chamferPasses:0},
    {chamferPasses:1.1},{chamferWidth:3},{allowance:1},{chamferWidth:Infinity},{tool:'flat'},{safe:0},{rpm:0},
    {millDirection:'none'},{rotaryAngle:90}])assert.throws(()=>validateChamfer({...p,...bad},context));
 assert.throws(()=>plan({},[{...open,z:-2}],ctx),/arestas horizontais/);
 assert.throws(()=>plan({},[open],{...context,limits:{top:0,bottom:-1.25}}),/curso da ponta/);
 assert.throws(()=>plan({profileLineSide:'center'}),/lado/);
 assert.throws(()=>plan({},[]),/arestas horizontais/);
});

test('reject collapsing and crossing offsets, neighboring edges and ambiguous open chains',()=>{
 const inside={silhouetteSide:'inside'};
 assert.throws(()=>plan(inside,[{closed:true,circle:{center:[30,30],radius:.5}}]),/compensação/);
 assert.throws(()=>plan(inside,[{closed:true,points:[[2,2],[8,2],[8,2.5],[2,2.5],[2,2]]}]),/compensação/);
 assert.throws(()=>plan({},[{closed:false,points:[[2,2],[6,6],[2,6],[6,2]]}]),/compensação/);
 assert.throws(()=>plan({},[open,{...open,points:[[20,11],[25,11]]}]),/compensação/);
 assert.throws(()=>plan({},[{...open,points:[[2,2],[2,2]]}]),/arestas horizontais/);
});

test('assembly retains independent retracts and export preflight rejects stale geometry, entries or altered feed',()=>{
 const children=[plan(),plan({},[{...open,points:[[10,45],[45,45]]}])];
 const merged=mergeChamferResults(children,p);
 assert.equal(merged.chamfer.edges.length,2);
 assert.equal(merged.pathContinuations[children[0].paths.length],false);
 assertChamferMotion(merged,context);
 for(const change of [r=>r.paths[1][0][0]++,r=>r.pathContinuations[4]=true,r=>r.pathFeeds[1]++,
    r=>r.pathArcs=[{}],r=>r.chamfer.edges[1].points[0][0]++,r=>r.p.chamferTipOffset=.2]){
  const invalid=structuredClone(merged);change(invalid);
  assert.throws(()=>assertChamferMotion(invalid,context));
 }
});

function drawingFixture(){
 const m=dxfStockModel(prepareDXFDrawing(readDXF([0,'SECTION',2,'HEADER',9,'$INSUNITS',70,4,0,'ENDSEC',0,'SECTION',2,'ENTITIES',
  0,'LWPOLYLINE',90,4,70,1,10,0,20,0,10,60,20,0,10,60,20,30,10,0,20,30,
  ...[15,45].flatMap(x=>[0,'CIRCLE',10,x,20,15,40,4]),0,'ENDSEC',0,'EOF',''].join('\n')),{name:'chamfer.dxf',thickness:8,unit:'mm'}));
 const params={...p,areaMode:'dxf-profile',dxfProfileIds:dxfPaths(m.dxf).filter(q=>q.circle).map(q=>q.id),silhouetteSide:'inside',
  originRef:'custom',originX:1.00025,originY:6.00015,originZ:'custom',originZValue:.00025,originAxis:'y+',resolution:.3,
  limitTopRef:'model-top',limitBottomRef:'model-bottom'};
 return {m,params};
}

test('Mach3 moves and feeds match simulation after G54, XY rotation and 0.001 mm rounding',()=>{
 const {m,params}=drawingFixture();
 const r=generate(m,params),nc=gcode(r),sim=motionPlan(r);
 assert.match(nc,/G54 G64/);assert.ok(sim.duration>0);
 assert.equal(r.chamfer.edges.length,2);
 const pos=[null,null,null];
 let mode,feed,index=0,transfers=0;
 for(const line of nc.split('\n')){
  if(!/^(?:G[01] |[XYZ])/.test(line))continue;
  if(line.startsWith('G'))mode=line.slice(0,2);
  const old=pos.slice();
  for(const [,key,value] of line.matchAll(/([XYZF])(-?[\d.]+)/g)){
   if(key==='F')feed=Number(value);
   else pos['XYZ'.indexOf(key)]=Number(value);
  }
  if(old.includes(null)||old.every((v,i)=>v===pos[i]))continue;
  const move=sim.segments[index++];
  assert.equal(mode,move.kind==='rapid'?'G0':'G1');
  if(mode==='G1')close(feed,move.feed);
  else if(old[0]!==pos[0]||old[1]!==pos[1]){
   transfers++;close(old[2],params.safe);close(pos[2],params.safe);
  }
  for(const [point,work] of [[move.a,old],[move.b,pos]]){
   toWork(point,r.origin).forEach((v,i)=>close(v,work[i]));
  }
  if(move.kind==='cut'&&move.pathIndex%2===1){
   const [x,y]=move.b;
   close(Math.hypot(x-(move.pathIndex<4?15:45),y-15),3.5,.00071);
  }
 }
 assert.equal(transfers,3);
 assert.equal(index,sim.segments.length);
 for(const change of [q=>q.paths[1][1][0]+=.01,q=>q.pathContinuations[2]=true,q=>q.pathFeeds[1]++,
    q=>q.p.chamferWidth+=.1,q=>q.p.blankConfirmed=false,q=>q.p.safe--]){
  const invalid=structuredClone(r);change(invalid);
  assert.throws(()=>gcode(invalid),/alterado|preparação/);
 }
});

test('fixtures block a chamfer instead of clipping it and raise the clearance of unobstructed transfers',()=>{
 const {m,params}=drawingFixture();
 const clamp={id:'clamp',name:'Clamp',type:'box',x:11.5,y:15,z:0,width:3,depth:3,height:7};
 assert.throws(()=>generate(m,params,undefined,{fixtures:[clamp]}),/fixador|colis/i);
 const safe=generate(m,params,undefined,{fixtures:[{...clamp,x:30,y:15}]});
 assert.ok(safe.p.safe>clamp.height);assert.equal(safe.fixtureReport.collisions.length,0);
 assert.deepEqual(safe.paths,generate(m,params).paths);
 assert.doesNotThrow(()=>gcode(safe));
 const children=params.dxfProfileIds.map(id=>generate(m,{...params,dxfProfileIds:[id]},undefined,{fixtures:[{...clamp,x:30,y:15}]}));
 const combined=mergeChamferResults(children,params,[{...clamp,x:30,y:15}]);
 assert.equal(combined.p.safe,safe.p.safe);
 assert.equal(combined.fixtureReport.collisions.length,0);
 assert.doesNotThrow(()=>gcode(combined));
 const program=createProgram([5,12].map((safe,i)=>({id:i+1,name:'Bevel',toolNumber:1,
  result:generate(m,{...params,safe,dxfProfileIds:[params.dxfProfileIds[i]]})})));
 assert.equal(program.operations[0].result.p.safe,12);
 assert.ok([...programGcodeLines(program,{postProcessor:'mach3'})].some(s=>/G0 Z12/.test(s)));
});
