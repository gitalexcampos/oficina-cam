import {createProgram,programGcodeLines} from '../../../src/postprocessors/program.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {motionPlan} from '../../../src/simulation/simulation.js';
import {generateHoleMilling} from '../../../src/cam/2d/hole-milling.js';
import {defaultThreadMills} from '../../../src/tools/tool-library.js';
import {threadToolDefaults} from '../../../src/tools/thread-mill.js';
import {threadStandards,validateThreadSelection} from '../../../src/cam/2d/thread-standards.js';
import {generate,gcode,demo} from '../../../src/cam/engine.js';
import {parseProject,serializeProject} from '../../../src/projects/project.js';
import {drillHoleFromProfile} from '../../../src/cam/2d/drilling.js';
import {dxfPaths,dxfStockModel,readDXF,prepareDXFDrawing} from '../../../src/importers/dxf.js';
import {svgCircleData,svgTransform} from '../../../src/importers/svg-curves.js';

const bore={operation:'bore',tool:'flat',drillHoles:[{kind:'manual',xy:[15,15]}],areaMode:'stock',boreMode:'helical',boreDiameter:12,pilotDiameter:0,diameter:4,flute:12,reach:16,depth:1,step:1,allowance:0,axialAllowance:0,meshTolerance:.01,millDirection:'climb',radialCorrection:0,finishPasses:1,safe:5,top:0,feed:800,plunge:300,rpm:10000,resolution:.5,limitBottomRef:'custom',limitBottomOffset:-8};
const thread={...bore,...threadToolDefaults,operation:'thread',tool:'threadMill',threadSide:'internal',threadHand:'right',threadStarts:1,threadPasses:3,threadDiameter:8,threadPitch:1.25,pilotDiameter:6.8,blankConfirmed:true,holeClearance:.5,threadStandard:'custom'};
const doc=readDXF([0,'SECTION',2,'HEADER',9,'$INSUNITS',70,4,0,'ENDSEC',
 0,'SECTION',2,'ENTITIES',0,'LWPOLYLINE',90,4,70,1,10,0,20,0,10,50,20,0,10,50,20,40,10,0,20,40,
 ...[[10,10],[25,18],[40,30]].flatMap(([x,y])=>[0,'CIRCLE',10,x,20,y,40,3.4]),0,'ENDSEC',0,'EOF',''].join('\n'));
const drawing=dxfStockModel(prepareDXFDrawing(doc,{name:'bores.dxf',unit:'mm',thickness:12}));
const centers=dxfPaths(drawing.dxf).filter(item=>item.circle).map(item=>drillHoleFromProfile('dxf',item));
const bp={...bore,boreDiameter:0,drillHoles:centers};

test('Unified thread references retain exact TPI, including numbered and whole-inch sizes',()=>{
 for(const [standard,n] of [['unc',19],['unf',20]]){
  const sizes=threadStandards[standard];
  assert.equal(new Set(sizes.map(s=>s.key)).size,n);
  for(const {key,diameter,pitch,pilot} of sizes){
   assert.equal(pitch,25.4/Number(key.split('-').at(-1)));
   assert.ok(pilot>0&&pilot<diameter);
   const p={threadStandard:standard,threadSize:key,threadDiameter:diameter,threadPitch:pitch};
   assert.doesNotThrow(()=>validateThreadSelection(p));
   assert.throws(()=>validateThreadSelection({...p,threadPitch:pitch+.01}));
  }
 }
 for(const [s,key,d] of [['unf','#0-80',1.524],['unc','#10-24',4.826],['unc','1-8',25.4],['unf','3/4-16',19.05]]){
  assert.ok(Math.abs(threadStandards[s].find(row=>row.key===key).diameter-d)<1e-10);
 }
});

const tp={...thread,threadStandard:'iso',threadSize:'M8x1.25',drillHoles:centers};
const project={name:'Holes',modelName:'bores.dxf',originalModel:drawing,rotation:[0,0,0],setup:{},draft:{parameters:tp,toolNumber:2},
 operations:[{id:1,name:'Bore',toolNumber:1,parameters:bp},{id:2,name:'Thread',toolNumber:2,parameters:tp}],tools:[{id:'bore',name:'Flat',toolNumber:1,tool:'flat',diameter:4,flute:12,reach:16,shankDiameter:4,flutes:2,feed:800,plunge:300,rpm:10000},{...threadToolDefaults,id:'thread',name:'Thread mill',toolNumber:2}]};


const stock={size:[30,30,8]},origin={position:[0,0,0]},limits={top:0,bottom:-8},context={origin,limits,bounds:[0,0,30,30]};
const plan=(p,ctx=context)=>generateHoleMilling(stock,p,ctx);
const distance=([x,y])=>Math.hypot(x-15,y-15);
const near=(x,y,tol=1e-8)=>assert.ok(Math.abs(x-y)<=tol,x+' != '+y);

test('reference thread mills fit the M8 pilot, only the single form also supports M6 × 1',()=>{
 const [single,multi]=defaultThreadMills();
 for(const mill of [single,multi]){
  const result=plan({...thread,...mill});
  near(result.holeMilling.lead,1.25);
  near(result.holeMilling.firstTooth,mill.threadTeeth===1?.6:.625);
  assert.equal(result.paths.length,thread.threadPasses+thread.finishPasses);
 }
 const m6={...thread,threadDiameter:6,threadPitch:1,pilotDiameter:5};
 near(plan({...m6,...single}).holeMilling.lead,1);
 assert.throws(()=>plan({...m6,...multi}),/passo da rosca é incompatível/);
});

for(const boreMode of ['circular','helical'])test(boreMode+' bore removes the core of solid stock before expanding and preserves the corrected wall/floor',()=>{
 const p={...bore,boreMode,boreDiameter:20,step:1.35,depth:1.6,allowance:.35,radialCorrection:.1,axialAllowance:.275};
 const r=plan(p);
 const floor=-8+.275,target=10-.35+.1,toolR=p.diameter/2;
 const floorMoves=[];
 for(const [i,row] of r.paths.entries()){
  near(distance(row[0]),0);near(distance(row.at(-1)),0);
  assert.ok(r.pathSegmentFeeds[i].every(feed=>feed>0&&feed<=p.feed));
  assert.equal(r.pathSegmentFeeds[i].length,row.length);
  for(const pt of row){
   assert.ok(pt[2]>=floor-1e-8&&pt[2]<=1e-8);
   assert.ok(distance(pt)+toolR<=target+1e-8);
   if(Math.abs(pt[2]-floor)<1e-8)floorMoves.push(pt);
  }
  for(const arc of r.pathArcs[i]){
   assert.ok(!arc.clockwise);
   const descent=(arc.zStart-arc.zEnd)*2*Math.PI/arc.sweep;
   assert.ok(descent<=p.depth+1e-8&&descent>=0);
  }
 }
 assert.ok(r.pathArcs[0].find(a=>a.zStart>a.zEnd).radius<toolR);
 // Independent disk replay at the floor. Leave .01 mm for the inscribed
 // chord and discretization rather than relying on a planner "covered" flag.
 for(let a=0;a<360;a+=15){
  for(let radius=0;radius<=target-.01;radius+=.16){
   const x=15+radius*Math.cos(a*Math.PI/180),y=15+radius*Math.sin(a*Math.PI/180);
   assert.ok(floorMoves.some(q=>(x-q[0])**2+(y-q[1])**2<=toolR**2),'uncovered stock at '+x+','+y);
  }
 }
 near(Math.max(...floorMoves.map(distance))+toolR,target);
 assert.ok(r.pathArcs.flat().filter(a=>Math.abs(a.radius+toolR-target)<1e-8&&a.zStart===a.zEnd&&Math.abs(a.zStart-floor)<1e-8).length>=4);
});

test('a circular bore with a confirmed pilot descends at the axis and every layer closes at its specified Z',()=>{
 const p={...bore,boreMode:'circular',pilotDiameter:6,blankConfirmed:true,millDirection:'conventional',depth:2.5};
 const r=plan(p);
 assert.ok(r.pathArcs[0].every(a=>a.clockwise&&a.zStart===a.zEnd));
 assert.deepEqual([...new Set(r.pathArcs[0].map(a=>a.zStart))],[-2,-4,-6,-8]);
 for(const [i,q] of r.paths[0].entries()){
  if(i&&q[2]!==r.paths[0][i-1][2])near(distance(q),0);
 }
});

for(const threadSide of ['internal','external'])for(const threadHand of ['right','left'])
 test(threadSide+' '+threadHand+' threads preserve phase through entry, cutting and exit in both directions',()=>{
  const internal=threadSide==='internal',right=threadHand==='right';
  for(const millDirection of ['climb','conventional']){
   const p={...thread,threadSide,threadHand,millDirection,pilotDiameter:internal?6.8:8,holeClearance:internal?.2:5,threadStarts:2};
   const r=plan(p),a=r.holeMilling;
   const clockwise=internal?millDirection==='conventional':millDirection==='climb';
   near(a.lead,2.5);near(a.firstTooth,.6);near(a.runout,.625);
   near(a.usableDepth,8-a.firstTooth-a.runout);
   assert.equal(r.paths.length,8);
   const low=-8+a.runout;
   for(const [i,row] of r.paths.entries()){
    const phase=(i%2)*Math.PI;
    // Vertical entries and exits always occur inside the pilot or clear
    // outside the full boss. No G0 is needed inside a thread.
    for(const point of [row[0],row.at(-1)]){
     if(internal)assert.ok(distance(point)+2<p.pilotDiameter/2);
     else assert.ok(distance(point)-2>p.pilotDiameter/2);
    }
    for(const [x,y,z] of row){
     assert.ok(z>=-8-1e-9&&z<=1e-9);
     const expect=phase+(right?1:-1)*(z-low)*2*Math.PI/a.lead;
     const angle=Math.atan2(y-15,x-15);
     near(Math.cos(angle-expect),1);
    }
    for(const arc of r.pathArcs[i]){
     assert.equal(arc.clockwise,clockwise);
     near((arc.zEnd-arc.zStart)*2*Math.PI/arc.sweep,clockwise!==right?a.lead:-a.lead);
    }
    const penetration=internal?.6:1.226869*p.threadPitch/2;
    const fraction=Math.min(1,(1+Math.floor(i/2))/p.threadPasses);
    near(r.pathArcs[i][0].radius,internal?1.4+fraction*penetration:6-fraction*penetration);
   }
   assert.deepEqual(r.paths[4],r.paths[6]);
   assert.deepEqual(r.paths[5],r.paths[7]);
  }
 });

test('multi-form cutters use the actual axial spacing and stop when the upper tooth clears the top',()=>{
 const p={...thread,threadTeeth:4,threadPitchMin:1.25,flute:4.95};
 const r=plan(p);
 near(r.holeMilling.firstTooth,.6);
 near(r.pathArcs[0].at(-1).zEnd,-(.6+3*1.25));
 assert.throws(()=>plan({...p,threadStarts:2}),/perfil único/);
 assert.throws(()=>plan({...p,threadPitch:1.125}),/incompatível/);
});

test('multi-form entries, full-depth passes and exits preserve tooth phase and cover the effective thread height',()=>{
 const pitch=1.25;
 for(const teeth of [2,4,7,10])for(const millDirection of ['climb','conventional']){
  const p={...thread,threadTeeth:teeth,threadPitchMin:pitch,flute:1.2+(teeth-1)*pitch,
   threadPasses:1,finishPasses:0,neckLength:10,millDirection};
  const r=plan(p),row=r.paths[0],arcs=r.pathArcs[0];
  const first=arcs[0].zStart,last=arcs.at(-1).zEnd;
  const low=Math.min(first,last),high=Math.max(first,last);
  near(Math.min(...row.map(q=>q[2])),-8);
  near(low,-8+.313);
  near(high,Math.max(low+pitch,-.6-(teeth-1)*pitch));
  near(r.holeMilling.usableDepth,8-.6-.313);
  // Each axial tooth sweeps the same thread, shifted by an integer turn.
  // The cutter must cover the full requested height without a gap, even
  // when upper teeth are already above the work and only one turn is used.
  let covered=-r.holeMilling.usableDepth;
  for(let tooth=0;tooth<teeth;tooth++){
   const offset=.6+tooth*pitch;
   assert.ok(low+offset<=covered+1e-8);
   covered=high+offset;
   for(const [x,y,z] of row){
    const toothPhase=(z+offset+r.holeMilling.usableDepth)*2*Math.PI/pitch;
    near(Math.cos(Math.atan2(y-15,x-15)-toothPhase),1);
   }
  }
  assert.ok(covered>=-1e-8);
  for(const q of [row[0],row.at(-1)])assert.ok(distance(q)+p.diameter/2<p.pilotDiameter/2-.01);
 }
});

test('unsafe stock, overlapping holes, insufficient reach, incompatible pitches and invalid dimensions are rejected',()=>{
 for(const patch of [{pilotDiameter:6},{boreDiameter:4},{pilotDiameter:4,blankConfirmed:true},{pilotDiameter:12,blankConfirmed:true},
   {axialAllowance:8},{allowance:-.1},{radialCorrection:-5},{tool:'ball'},{step:0},{depth:0},{flute:7.99},{rpm:0},
   {flute:8,shankDiameter:6},{flute:8,reach:8,holderDiameter:10},
   {boreMode:'other'},{meshTolerance:.0001},{safe:0},{drillHoles:[]},{drillHoles:[{kind:'manual',xy:[1,1]}]},
   {drillHoles:[...bore.drillHoles,{kind:'manual',xy:[17,15]}]}])
  assert.throws(()=>plan({...bore,...patch}),JSON.stringify(patch));
 for(const patch of [{threadPitch:0},{threadStarts:0},{threadPasses:-1},{threadAngle:55,threadStandard:'iso'},
   {blankConfirmed:false},{pilotDiameter:4.001},{pilotDiameter:8.2},{neckLength:2},{holeClearance:0},
   {threadSide:'external',pilotDiameter:8,holeClearance:3.99},{threadSide:'external',pilotDiameter:7,holeClearance:5},
   {threadSide:'external',pilotDiameter:8,holeClearance:5,threadMinorDiameter:8},
   {threadHand:'unknown'},{threadSide:'other'},{tool:'flat'},{threadPitch:2},{radialCorrection:.3}])
  assert.throws(()=>plan({...thread,...patch}),JSON.stringify(patch));
 assert.throws(()=>plan(thread,{...context,limits:{...limits,bottom:-1.5}}),/volta completa/);
});

test('DXF circles, tool data and thread standards survive a project round trip and produce identical NC motion',()=>{
 const opened=parseProject(serializeProject(project));
 assert.deepEqual(opened.operations.map(o=>o.parameters.operation),['bore','thread']);
 assert.deepEqual(opened.tools.map(t=>t.tool),['flat','threadMill']);
 for(const [i,op] of opened.operations.entries()){
  const p=op.parameters;
  assert.deepEqual(p.drillHoles.map(h=>h.xy),[[10,10],[25,18],[40,30]]);
  assert.deepEqual(p.drillHoles,centers);
  const initial=generate(drawing,project.operations[i].parameters);
  const again=generate(opened.originalModel,p);
  assert.deepEqual(again.paths,initial.paths);
  assert.deepEqual(again.pathArcs,initial.pathArcs);
  assert.equal(again.holeMilling.holes,3);
  assert.equal(gcode(again),gcode(initial));
  const motion=motionPlan(again);
  for(const s of motion.segments.filter(s=>s.kind==='rapid'&&(s.a[0]!==s.b[0]||s.a[1]!==s.b[1]))){
   near(s.a[2],p.safe);near(s.b[2],p.safe);
  }
  assert.throws(()=>generate(opened.originalModel,p,undefined,{fixtures:[
   {id:'clamp',name:'Clamp',type:'box',x:10,y:10,z:0,width:4,depth:4,height:4}
  ]}),/fixador|colis/i);
 }
 const restored=opened.operations[1].parameters;
 assert.equal(restored.threadSize,'M8x1.25');
 assert.equal(restored.blankConfirmed,true);
 assert.throws(()=>generate(opened.originalModel,{...restored,threadPitch:1}),/selecionada/);
 assert.equal(generate(opened.originalModel,{...restored,threadPasses:2}).paths.length,9);
});

test('native SVG circles retain their exact centre in a reflected setup and unequal scales cannot supply a drill centre',()=>{
 const matrix=svgTransform('translate(40 10) rotate(30) scale(-2 2)');
 const circle=svgCircleData(20,10,1.7,matrix);
 assert.equal(circle.edges.length,2);
 for(const edge of circle.edges){
  near(edge.r,3.4);near(edge.s,-Math.PI);
  near(edge.c[0],40-40*Math.cos(Math.PI/6)-10);
  near(edge.c[1],10-20+20*Math.cos(Math.PI/6));
 }
 const vectorPaths=[{first:0,count:2,closed:true,group:0,rule:'nonzero'}];
 const [path]=dxfPaths({segments:circle.edges,vectorPaths});
 const hole=drillHoleFromProfile('dxf',path);
 assert.deepEqual(hole.xy,circle.edges[0].c);
 near(hole.radius,3.4);
 for(const transform of ['scale(1.05 1)','scale(1 1.0000000001)','skewY(10)'])
  assert.equal(svgCircleData(0,0,3.4,svgTransform(transform)),null);
});

test('an altered lead, feed or pilot authorization blocks export',()=>{
 for(const change of [r=>{r.paths[0][0][0]+=2;},r=>{r.pathSegmentFeeds[0][3]*=2;},r=>{r.p.blankConfirmed=false;}]){
  const result=generate(demo(),structuredClone(thread));
  change(result);
  assert.throws(()=>gcode(result),/alterado|pré-furo/);
 }
});

test('An explicit pilot must match the next operation before emitting even the first program block',()=>{
 const issue=(patch={})=>{
  const parameters=[{...bp,limitBottomOffset:-9,...patch},tp];
  const program=createProgram(parameters.map((p,i)=>({name:p.operation,id:i+1,toolNumber:i+1,result:generate(drawing,p)})));
  return programGcodeLines(program,{postProcessor:'mach3'});
 };
 assert.ok([...issue()].length>20);
 for(const change of [{boreDiameter:5.2},{boreDiameter:7.5},{allowance:.2},{limitBottomOffset:-8.2},{axialAllowance:.6}]){
  assert.throws(()=>issue(change).next(),/pré-furo programado/);
 }
});
