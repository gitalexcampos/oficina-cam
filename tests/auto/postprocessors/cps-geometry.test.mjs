import {test} from 'node:test';
import assert from 'node:assert/strict';
import {fitMach3Arcs} from '../../../src/cam/arc-motion.js';
import {customMotion} from '../../../src/postprocessors/custom-motion.js';
import {genericProfile} from '../../../src/postprocessors/custom-profiles.js';
import {cpsArcEquivalent} from '../../../src/postprocessors/cps-geometry.js';
import {verifyCpsOutput} from '../../../src/postprocessors/cps-verify.js';

const start={x:17,y:10,z:-1};
const event={type:'ccw',plane:'xy',x:12,y:15,z:-1,i:-4.998409,j:.001591,feed:600};
const words={X:12,Y:15,I:-4.998,J:.002};
const origin={position:[0,0,0]};
const p={operation:'parallel',tool:'flat',diameter:4,flute:12,step:1,safe:5,top:0,feed:600,plunge:150,rpm:10000,meshTolerance:.1};
const paths=[1,-1].map(sign=>Array.from({length:33},(_,i)=>{
 const angle=(sign===1?i:32-i)*Math.PI/64;
 return [12+5*Math.cos(angle),10+5*Math.sin(angle),-1];
}));
const pathArcs=paths.map(row=>fitMach3Arcs(row,origin,.1,()=>true));
const result={origin,p,modelSize:[50,50,10],paths,pathArcs};
const arcs=(profile,r=result)=>[...customMotion(r,{...genericProfile(),...profile})].filter(m=>m.plane);

test('CPS XY · a CAM diameter with a half-micron midpoint keeps two validated UCCNC quadrants',()=>{
 const path=Array.from({length:65},(_,i)=>[-80-12.6625*Math.sin(i*Math.PI/64),-11.7125-12.6625*Math.cos(i*Math.PI/64),-1]);
 path[32]=[-92.65,-12.275,-1]; // exact point on the circle, on the CAM grid
 for(const row of [path,path.map(([x,y,z])=>[-x,y,z])]){
  const fit=fitMach3Arcs(row,origin,.1,()=>true);
  const sample={...result,paths:[row],pathArcs:[fit]};
  const halves=arcs({cps:{dialect:'estlcam'},maxSweep:180},sample);
  const quarters=arcs({cps:{dialect:'uccnc'},maxSweep:90},sample);
  assert.equal(halves.length,1);
  assert.equal(quarters.length,2);
  assert.equal(Math.abs(quarters[0].x),92.6625);
  assert.equal(quarters[0].y,-11.7125);
  assert.ok([...quarters,...halves].every(m=>m.cpsArcTolerance>0&&m.cpsArcTolerance<=fit[0].tolerance-fit[0].maxDeviation));
 }
 // In reverse, the first rounded J falls short of the split, exceeding
 // the 90° limit. The existing certified linear variant must be used.
 const back=path.slice().reverse(),fit=fitMach3Arcs(back,origin,.1,()=>true);
 const sample={...result,paths:[back],pathArcs:[fit]};
 assert.equal(arcs({cps:{dialect:'uccnc'},maxSweep:90},sample).length,0);
});

test('CPS XY · verify the original rounded diameter, modal continuation and coolant, without fixing NC',()=>{
 const values={tool:1,rpm:5000,safeZ:15,workOffset:'G54'};
 const arc={type:'cw',plane:'xy',x:-80,y:.949999988079071,z:-1,i:0,j:12.662500381469727,feed:1000,cpsArcTolerance:.01};
 const events=[{type:'retract',z:15},{type:'rapid',x:80,y:-24.375},{type:'rapid',z:5},
  {type:'linear',z:-1,feed:1000},{type:'linear',x:-80,feed:1000},arc,
  {type:'linear',x:80,y:arc.y,z:-1,feed:1000},{type:'retract',z:15}];
 const lines=['(UNITS : MM)','(Insert tool #1)','M00','M03 S5000','M08','G00 X80 Y-24.375','G00 Z15','G00 Z5',
  'G01 Z-1 F1000','G01 X-80','G02 X-80 Y0.95 I0 J12.663','G01 X80','G00 Z15','M09','M05'];
 const check=(nc,changes={},fixtures=false)=>verifyCpsOutput(nc,[{values,events:events.map(m=>m===arc?{...m,...changes}:m),coolant:'flood'}],
  {cps:{dialect:'estlcam'},arcs:true,maxSweep:180},{dialect:'estlcam',method:'clearanceHeight',requirements:new Set(),warnings:[],hasFixtures:fixtures});
 check(Object.freeze(lines));
 for(const change of [{cpsArcTolerance:.0005},{cpsArcTolerance:undefined},{j:12.6628},{type:'ccw'},{helical:true}])
  assert.throws(()=>check(lines,change),/CPS/);
 assert.throws(()=>check(lines,{},true),/CPS/);
 for(const [before,after] of [['J12.663','J12.662'],['Y0.95','Y0.951'],['G02','G03'],['I0','I0.001'],
  ['G01 X80','G01 X80 Y0.951'],['J12.663','J12.663 Z-1.001'],['M08','M07'],['M08',''],['M09',''],['F1000','F999']])
  assert.throws(()=>check(lines.map(l=>l.replace(before,after))),/CPS/);
});

test('CPS XY · split turns use the prior printed endpoint and never exceed a quadrant',()=>{
 const a={x:-80,y:-24.375,z:-1},b={type:'cw',plane:'xy',x:-92.66249999403954,y:-11.71249961853027,z:-1,i:0,j:12.662500381469727};
 const c={...b,x:-80,y:.949999988079071,i:-80-b.x,j:-11.712499618530273-b.y};
 const printed={x:-92.662,y:-11.712,z:-1},last={X:-80,Y:.95,I:12.662,J:0};
 assert.ok(cpsArcEquivalent(a,b,{X:printed.x,Y:printed.y,I:0,J:12.663},.01,a,90));
 assert.ok(cpsArcEquivalent(printed,c,last,.01,b,90));
 assert.equal(cpsArcEquivalent(printed,c,last,.01,b,89),false);
 assert.equal(cpsArcEquivalent({...printed,x:-92.663},c,last,.01,b,90),false);
 assert.equal(cpsArcEquivalent(printed,c,{...last,I:12.663},.01,b,90),false);
});

test('CPS XY · both directions and split arcs use only the spare CAM tolerance',()=>{
 const spare=pathArcs[0][0].tolerance-pathArcs[0][0].maxDeviation;
 for(const dialect of ['mach3mill','grbl','uccnc','estlcam']){
  const split=dialect==='uccnc',out=arcs({cps:{dialect},maxSweep:split?90:180});
  assert.deepEqual(out.map(m=>m.type),split?['ccw','ccw','cw','cw']:['ccw','cw']);
  let previous=start;
  for(const m of out){
   const nc={X:m.x,Y:m.y,I:Number(m.i.toFixed(3)),J:Number(m.j.toFixed(3))};
   assert.ok(m.cpsArcTolerance>0&&m.cpsArcTolerance<=spare+1e-14);
   if(split)assert.ok(m.cpsArcTolerance<spare-1e-7,'charge drift at either end of a split');
   assert.equal(cpsArcEquivalent(previous,m,nc,m.cpsArcTolerance),true);
   previous=m;
  }
 }
 // A stored claim of zero fit error cannot enlarge the replay allowance.
 const tight={...result,pathArcs:pathArcs.map(([a])=>[{...a,tolerance:a.maxDeviation+.0001,maxDeviation:0}])};
 const [first]=arcs({cps:{dialect:'mach3mill'}},tight);
 assert.ok(first.cpsArcTolerance>0&&first.cpsArcTolerance<=.0001);
 assert.equal(cpsArcEquivalent(start,first,words,first.cpsArcTolerance),false);
});

test('CPS XY · generic, strict, unknown and absolute IJ profiles never get this allowance',()=>{
 for(const profile of [{},{cps:{}},{cps:{dialect:'custom'}},
  {cps:{dialect:'uccnc'},arcMode:'absolute'}]){
  const out=arcs(profile);
  assert.equal(out.length,2);
  assert.ok(out.every(m=>!Object.hasOwn(m,'cpsArcTolerance')));
 }
});

test('CPS XY · rounding must not exceed the selected maximum sweep',()=>{
 // CAM turn 90.0365°, rounded turn 90.0459°.
 const limited=arcs({cps:{dialect:'mach3mill'},maxSweep:90.04});
 assert.equal(limited.length,2);
 assert.ok(limited.every(m=>!Object.hasOwn(m,'cpsArcTolerance')));
});

test('CPS XY · equal endpoints and radii alone do not bound the interior of a turn',()=>{
 assert.equal(cpsArcEquivalent(start,event,words,.001),true);
 // The two centres lie on the perpendicular bisector. Each circle closes
 // exactly, yet their midpoints on that bisector differ by over 0.0001 mm.
 const sag=(i,j)=>Math.hypot(i,j)-Math.hypot(i+2.5,j-2.5);
 assert.ok(Math.abs(sag(event.i,event.j)-sag(words.I,words.J))>.0001);
 for(const budget of [undefined,null,'0.01',NaN,Infinity,-1,0,.0001])
  assert.equal(cpsArcEquivalent(start,event,words,budget),false);
 // The conservative whole-turn bound must also fit in one micron, even
 // for a large CAM tolerance and nearest-micron centre coordinates.
 assert.equal(cpsArcEquivalent(start,{...event,i:-4.99951,j:.00049},{...words,I:-5,J:0},.02),false);
});

test('CPS XY · reject off-grid centres, excessive radial mismatch, changed axes and ambiguous sweeps',()=>{
 const check=(changes,block=words,from=start)=>cpsArcEquivalent(from,{...event,...changes},block,.02);
 for(const edit of [{I:-4.9981,J:.0019},{I:-4.999,J:.001},{I:undefined,J:undefined},{I:NaN},{J:null},
  {X:12.000000001},{X:undefined},{Y:14.999},{Z:-1.001},{A:0},{K:0},{R:5}])
  assert.equal(check({},{...words,...edit}),false);
 for(const edit of [{type:'cw'},{type:'linear'},{plane:'xz'},{helical:true},{z:-2},{i:Infinity},{j:NaN},
  {radius:5},{a:0},{i:-4.9984}])
  assert.equal(check(edit),false);
 assert.equal(check({z:-2},{...words,Z:-2}),false);
 assert.equal(check({},words,{...start,z:undefined}),false);
 const zero={x:0,y:0,z:-1};
 assert.equal(check({x:0,y:0,i:1.0001,j:0},{X:0,Y:0,I:1},zero),false);
 assert.equal(check({x:2,y:0,i:1,j:.00049},{X:2,I:1},zero),false);
 assert.equal(check({x:.01,y:.01,i:.0001,j:.0099},{X:.01,Y:.01,J:.01},zero),false);
 // Correct rounding of a consistent CAM centre can still leave a radial
 // mismatch larger than half a micron in the emitted block.
 assert.equal(check({x:3,y:4,i:-1.64336,j:4.35752},{X:3,Y:4,I:-1.643,J:4.358},zero),false);
 assert.equal(check({x:5,y:5,i:.0002,j:4.9998},{X:5,Y:5,J:5},zero),true);
});
