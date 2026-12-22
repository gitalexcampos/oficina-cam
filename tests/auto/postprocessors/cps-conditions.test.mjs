import {test} from 'node:test';
import assert from 'node:assert/strict';
import {verifyCpsOutput} from '../../../src/postprocessors/cps-verify.js';
import {cpsPositioning} from '../../../src/postprocessors/cps-positioning.js';
import {validateFixtures} from '../../../src/safety/fixtures.js';

// Synthetic programs only. Original third-party CPS files are tested separately.
const section={values:{tool:2,lengthOffset:2,workOffset:'G54',safeZ:5,rpm:10000,diameter:4},events:[
 {type:'retract',z:5},{type:'rapid',x:5,y:4},{type:'linear',z:-1,feed:150},
 {type:'linear',x:18,y:4,z:-1,feed:600},{type:'retract',z:5}
]};
const next={...section,values:{...section.values,tool:3,lengthOffset:3}};
const table=d=>d==='uccnc'||d==='mach3mill';
const settings=(dialect,method='clearanceHeight')=>({cps:{dialect,values:{safePositionMethod:method}},
 toolMode:table(dialect)?'automatic':'single',lengthComp:table(dialect)});
const config={machine:{retractReference:{minZ:-100,maxZ:0,parkZ:-4,
 parkXY:{minX:-100,maxX:0,minY:0,maxY:45,x:-55,y:43}}},machineReturn:{end:'none'}};
function context(p,sections=[section],options=config,overrides={}){
 const result={p:{tool:'flat',top:0},origin:{position:[0,0,0]},...overrides};
 return cpsPositioning(sections.map(({values})=>({values,result})),sections,p,options);
}
const cut=['G1 Z-1 F150','X18 F600','G0 Z5'];
const grbl=['G90 G94 G21 G17','T2','S10000 M3','G54','G0 X5 Y4','Z5',...cut,'M5','M30'];
const g28=[grbl[0],'G28 G91 Z0','G90',...grbl.slice(1,-2),'G28 G91 Z0','G90','G28 G91 X0 Y0','G90','M5','M30'];
const uccnc=['G90','T2 M6','S10000 M3','G90 G94','G54','G43 H2','G0 X5 Y4','Z5',...cut,'M5','M30'];
const mach=['G90 G94 G91.1 G40 G49 G17','G21','T2 M6','S10000 M3','G17 G90 G94','G54','G0 X5 Y4','G43 Z5 H2',...cut,'M5','M30'];
const est=['(UNITS : MM)','(Insert tool #2)','M00','M03 S10000','G00 X5 Y4','G00 Z5','G01 Z-1 F150','G01 X18 F600','G00 Z5','M05'];
const g53=[...mach.slice(0,2),'G53 G0 Z-4',...mach.slice(2,-1),'G53 G0 Z-4','G53 G0 X-55 Y43','M30'];
function check(nc,dialect,method,sections=[section]){
 const p=settings(dialect,method),ctx=context(p,sections);
 verifyCpsOutput(Object.freeze(nc),sections,p,ctx);
 return ctx.requirements;
}
function mutations(lines,bad,dialect,method,sections){
 for(const [index,...alternatives] of bad){
  assert(lines.at(index));
  for(const alt of alternatives){
   const copy=lines.slice();
   copy.splice(index,1,...(Array.isArray(alt)?alt:[alt]));
   assert.throws(()=>check(copy,dialect,method,sections),/CPS/,'L'+index+' '+alt);
  }
 }
}

for(const [dialect,lines] of Object.entries({grbl,estlcam:est,uccnc,mach3mill:mach})){
 test('CPS · '+dialect+' · an external fact only explains startup, never a missing move or a later unsafe rapid',()=>{
  const facts=check(lines,dialect);
  assert.deepEqual(facts,new Set(['spindle','modes','clearance',...(table(dialect)?['table']:[])]));
  const p=settings(dialect);
  for(const bypass of [undefined,true,{confirmed:true},{dialect,requirements:[]}]){
   assert.throws(()=>verifyCpsOutput(lines,[section],p,bypass),/CPS/);
  }
  const xy=lines.findIndex(s=>s.includes('X5 Y4'));
  mutations(lines,[
   [xy,'G0 X5.001 Y4','G0 X5 Y4 Z5','G1 X5 Y4 F150','G0 X5 Y4 I2'],
   [xy+1,'G0 Z4.999',[],['M5',lines[xy+1]],['G0 X1',lines[xy+1]]],
   [xy+2,'G1 Z-1 F151','G0 Z-1','G1 Z-1.001 F150'],
   [xy+3,'G1 X17.99 F600',[]],[xy+4,'G0 Z4.9',[]],[xy+5,[]]
  ],dialect);
 });
}
test('CPS · Grbl T is identification only, including strict calls without a host',()=>{
 const zFirst=[grbl[0],'M5',...grbl.slice(1,4),'G0 Z5','G0 X5 Y4',...grbl.slice(6)];
 const strict=lines=>verifyCpsOutput(lines,[section],settings('grbl'));
 strict(zFirst);
 assert.throws(()=>check(grbl.map(s=>s==='T2'?'T256':s),'grbl','clearanceHeight',
  [{...section,values:{...section.values,tool:256}}]),/T1–255/);
 for(const index of [1,2,4])assert.throws(()=>strict(zFirst.filter((_,i)=>i!==index)),/CPS/);
 mutations(grbl,[[0,'G90 G21 G17','G94 G21 G17','G90 G94 G17','G90 G94 G21','G90 G94 G21 G17 G64'],
  [1,'T2 M6','T3',[]],[3,'G55',[]]],'grbl');
});
test('CPS · M6 requires a safe stop between sections, matching G43 and a re-established WCS',()=>{
 const change=[...mach.slice(0,-1),'G49','T3 M6',...mach.slice(3,7),'G43 H3 Z5',...cut,'M5','M30'];
 const sections=[section,next];
 check(change,'mach3mill','clearanceHeight',sections);
 const stop=change.indexOf('M5');
 mutations(change,[[stop,[]],[stop+2,'M6','T2 M6'],[stop+4,'G17 G94','G90 G94'],
  [stop+5,[]],[stop+7,'G43 H2 Z5','G0 Z5','G43 H3 Z4'],[stop+8,['G49',cut[0]]]],
  'mach3mill','clearanceHeight',sections);
 mutations(uccnc,[[5,'G43 H3','G43 H2 X5',[]],[6,['G49',uccnc[6]]]],'uccnc');
 const higher={...section,values:{...section.values,safeZ:6},events:[{type:'retract',z:6},...section.events.slice(1,-1),{type:'retract',z:6}]};
 const lowerStart=[...uccnc.slice(0,-2),'G0 X5 Y4','Z6',...cut.slice(0,-1),'G0 Z6','M5','M30'];
 assert.throws(()=>check(lowerStart,'uccnc','clearanceHeight',[section,higher]),/initial safe Z/);
 assert.throws(()=>check(mach,'mach3mill','clearanceHeight',[{...section,exact:true}]),/path control/);
});
test('CPS · original Estlcam repeated pause requires a matching tool, a complete retract and a new M3 at CAM rpm',()=>{
 const pair=[...est.slice(0,-1),...est.slice(1)],sections=[section,section],p=settings('estlcam');
 const ctx=context(p,sections);
 verifyCpsOutput(Object.freeze(pair),sections,p,ctx);
 assert.deepEqual(ctx.warnings,[{kind:'tool',line:11,code:'T2 · M00'}]);
 mutations(pair,[[8,[], 'G00 Z4.9'],[9,[], '(Insert tool #3)'],[10,[],'M06','M05'],
  [11,[], 'M03 S9999','M03',['M123',pair[11]]],[13,[], 'G00 Z4.9']], 'estlcam','clearanceHeight',sections);
 assert.throws(()=>check(pair,'estlcam','clearanceHeight',[section,next]),/CPS/);
 const higher={...section,values:{...section.values,safeZ:6},events:[{type:'retract',z:6},...section.events.slice(1,-1),{type:'retract',z:6}]};
 const raised=pair.map((s,i)=>i>10&&s==='G00 Z5'?'G00 Z6':s);
 assert.throws(()=>check(raised,'estlcam','clearanceHeight',[section,higher]),/initial safe Z/);
});
test('CPS · selection and M6 on separate lines are reported without bypassing T/H or spindle checks',()=>{
 for(const [name,base] of [['uccnc',uccnc],['mach3mill',mach]]){
  const split=base.flatMap(s=>s==='T2 M6'?['T2','M6']:[s]),index=split.indexOf('T2');
  const p=settings(name),ctx=context(p);
  verifyCpsOutput(Object.freeze(split),[section],p,ctx);
  assert.deepEqual(ctx.warnings,[{kind:'tool',line:index+2,code:'T2 / M6'}]);
  mutations(split,[[index,'T4',[]],[index+1,[],'M00',['S10000 M3','M6']],
   [split.findIndex(s=>s.includes('H2')),'G43 H3']],name);
 }
});
test('CPS · G53 only on the configured axes and in the start/end envelope',()=>{
 const facts=check(g53,'mach3mill','G53');
 assert(facts.has('parking')&&facts.has('reference'));
 mutations(g53,[[2,'G53 G0 Z0','G53 G0 Z-4 X0','G53 G1 Z-4',[]],
  [7,['G53 G0 Z-4',g53[7]]],[-4,[]],[-3,[],g53.at(-2)],[-2,[],'G53 G0 X-54 Y43','G53 G0 X-55']],
  'mach3mill','G53');
 assert.throws(()=>check(g53,'mach3mill'),/retract plane/);
});
test('CPS · G28 requires isolated axial return, zero intermediate displacement, G90 and a visible live parking warning',()=>{
 const facts=check(g28,'grbl','G28');
 for(const key of ['reference','spindle','parking','clearance'])assert(facts.has(key));
 mutations(g28,[[1,'G28','G28 G91 Z1','G28 G91 X0 Z0','G28.1','G53 G0 Z0',[]],
  [2,[],'G90 G0 Z5'],[-6,[],'G28 G91 X0 Y0'],[-4,'G28 G91 X1 Y0','G28 G91 Z0'],
  [-3,[]],[-2,[]]],'grbl','G28');
 assert.throws(()=>check([...g28.slice(0,-4),'M5','M30'],'grbl','G28'),/retract plane/);
 assert.throws(()=>check(g28,'grbl'),/retract plane/);
});
test('CPS · travel, measured clearance, fixtures, tool changes and optional G28 reference',()=>{
 const p=settings('mach3mill','G53'),g=settings('grbl','G28');
 assert.throws(()=>context(p,[section],{}));
 assert.equal(context(settings('grbl'),[section],{}).method,'clearanceHeight');
 assert.deepEqual(context(g,[section],{...config,machine:undefined}).returnAxes,{z:0});
 for(const machine of [undefined,{retractReference:{minZ:-100,maxZ:0,parkZ:-4}},{retractReference:{minZ:-1,maxZ:0,parkZ:-4}}]){
  assert.throws(()=>context(p,[section],{...config,machine}));
 }
 for(const zeroZ of [-9,-101,-20.0001,1,NaN,-100]){
  assert.throws(()=>context(p,[section],{...config,machineReturn:{end:'none',zeroZ}}));
 }
 assert.deepEqual(context(p,[section],{...config,machineReturn:{end:'none',zeroZ:-10}}).returnAxes,{x:-55,y:43,z:-4});
 assert.throws(()=>context(p,[section,next]));
 const fixtures=validateFixtures([{id:'clamp',name:'Clamp',type:'box',x:10,y:4,z:0,height:4,clearance:1}]);
 const result={fixtureFingerprint:JSON.stringify(fixtures),fixtureAvoidance:{version:1,safeZ:5}};
 for(const profile of [settings('grbl'),p,g]){
  assert.throws(()=>context(profile,[section],{...config,fixtures},result));
  assert.throws(()=>context(profile,[section],config,result));
  assert.throws(()=>context(profile,[section],{...config,fixtures}));
 }
});
