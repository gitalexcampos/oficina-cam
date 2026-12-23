import test from 'node:test';
import assert from 'node:assert/strict';
import {importCpsProfile,runCpsSandbox} from '../../../src/postprocessors/cps-profile.js';
import {serializeProfile,parseProfile} from '../../../src/postprocessors/custom-profiles.js';
import {verifyCpsOutput} from '../../../src/postprocessors/cps-verify.js';
import {inchReplaySections} from '../../../src/postprocessors/cps-geometry.js';
import {cpsMachineNotice} from '../../../src/postprocessors/cps-editor.js';

const source=`
description="Unit probe";
properties={gap:{type:"spatial",value:6.35},speed:{type:"feed",value:254}};
const n=createFormat({decimals:9}),word=(axis,value)=>value===undefined?"":axis+n.format(value);
const minimumCircularRadius=spatial(2,MM),startupGap=getProperty("gap");
function onOpen(){writeWords(unit==IN?"G20":"G21","G90","G94","G17");}
function onSection(){
 const scale=unit==IN?25.4:1;
 const same=(x,y)=>Math.abs(x-y)<1e-9;
 validate(unit===getOutputUnit()&&unit===tool.unit,"unit");
 validate(same(toPreciseUnit(25.4,MM),25.4/scale)&&same(toUnit(25,MM),unit==IN?1:25),"unit API");
 validate(same(tool.diameter,6.35/scale)&&same(tool.fluteLength,25.4/scale)&&same(tool.cornerRadius,3.175/scale),"tool");
 validate(same(startupGap,6.35/scale)&&same(getProperty("gap"),6.35/scale)&&same(getProperty("speed"),254/scale),"property");
 validate(same(currentSection.getInitialPosition().z,6.35/scale)&&same(currentSection.getFinalPosition().x,38.1/scale),"position");
 validate(same(getParameter("operation:tolerance"),.0254/scale)&&same(getParameter("operation:tool_feedCutting"),1270/scale),"parameter");
 validate(tool.number===2&&spindleSpeed===12000&&tool.numberOfFlutes===4,"identity");
 writeWords(currentSection.wcs,"S"+spindleSpeed,"M3");
}
function onRapid(x,y,z){writeWords("G0",word("X",x),word("Y",y),word("Z",z));}
function onLinear(x,y,z,f){writeWords("G1",word("X",x),word("Y",y),word("Z",z),word("F",f));}
function onCircular(cw,cx,cy,cz,x,y,z,f){
 const pos=getCurrentPosition();
 writeWords(cw?"G2":"G3",word("X",x),word("Y",y),word("Z",z),word("I",cx-pos.x),word("J",cy-pos.y),word("F",f));
}
function onDwell(s){writeWords("G4","P"+s);}
function onClose(){writeln("M5");writeln("M30");}
`;
const section={toolType:'ball',operation:'parallel',flute:25.4,flutes:4,feed:1270,toleranceMM:.0254,
 values:{workOffset:'G55',tool:2,safeZ:6.35,diameter:6.35,rpm:12000},events:[
  {type:'retract',z:6.35},{type:'rapid',x:25.4,y:12.7},{type:'linear',z:-3.175,feed:254},
  {type:'dwell',dwell:.5},{type:'cw',plane:'xy',x:38.1,y:12.7,z:-3.175,i:6.35,j:0,feed:1270},
  {type:'retract',z:6.35}
 ]};
const emit=(profile,outputUnit,src=source)=>runCpsSandbox({source:src,config:{outputUnit,values:profile.cps.values,sections:[section]}});
const check=(text,p,unit='in')=>verifyCpsOutput(text.trimEnd().split('\n'),[section],p,{outputUnit:unit,warnings:[]});

test('CPS · isolated G20 scales the guest once and preserves host CAM data, tools, feeds, WCS and arc centres',async()=>{
 const p=parseProfile(serializeProfile(await importCpsProfile(source)));
 assert.equal(p.cps.inch,true);
 assert.equal(p.cps.source,source);
 assert.deepEqual(p.cps.properties.map(v=>v.measure),['spatial','feed']);
 const snapshot=structuredClone(section);
 const out=await emit(p,'in');
 assert.equal(out,'G20 G90 G94 G17\nG55 S12000 M3\nG0 Z0.25\nG0 X1 Y0.5\nG1 Z-0.125 F10\nG4 P0.5\nG2 X1.5 Y0.5 Z-0.125 I0.25 J0 F50\nG0 Z0.25\nM5\nM30\n');
 check(out,p);
 const old=await emit(p,undefined);
 assert.equal(await emit(p,'mm'),old);
 assert.match(old,/G21[\s\S]*G2 X38\.1 Y12\.7 Z-3\.175 I6\.35 J0 F1270/);
 check(old,p,'mm');
 assert.deepEqual(snapshot,section);
 assert.equal(p.cps.values.gap,6.35);
});
test('CPS · inch is opt-in, checked against executed G words, with no unit, coordinate or feed repairs',async()=>{
 const p=await importCpsProfile(source);
 const out=await emit(p,'in');
 for(const [old,value] of [['G20','(G20)\n'],['G20','G21'],['G20','G20 G21'],['G20','G20\nG710'],
  ['F50','F1270'],['X1 ','X25.4 '],['I0.25','I0.251'],['Z0.25','Z0.24999']]){
  assert.throws(()=>check(out.replace(old,value),p),/CPS/);
 }
 assert.throws(()=>check(out,p,'mm'),/G20/);
 await assert.rejects(emit(p,'in',source.replace('function onClose(){','function onClose(){unit=MM;')),/output unit/);
 const metric=await importCpsProfile('if(unit===IN)error("mm only");'+source);
 assert(!metric.cps.inch);
 assert.throws(()=>check(out,metric),/G20/);
 const legacy=structuredClone(p);
 delete legacy.cps.inch;
 assert(!parseProfile(serializeProfile(legacy)).cps.inch);
 assert.throws(()=>verifyCpsOutput(out.split('\n'),[{...section,rotary:true}],p,{outputUnit:'in'}),/XYZ/);
});
test('CPS · fixed inch grids reject collapsed moves, fixture drift, unsafe rapids and excessive rounding',()=>{
 const replay=(events,context={},toleranceMM=.0254)=>inchReplaySections([{...section,events,toleranceMM}],'grbl',context,180,m=>{throw Error(m);});
 const rapid={type:'rapid',x:1,y:2};
 const arc={type:'ccw',plane:'xy',x:0,y:5,z:0,i:-5,j:0,cpsArcTolerance:.01};
 assert.throws(()=>replay([{type:'rapid',z:2}]),/precision/);
 assert.throws(()=>replay([rapid],{hasFixtures:true}),/precision/);
 assert.throws(()=>replay([{type:'linear',z:-1}],{inchLimits:{minZ:-1,maxZ:10},zeroZ:0}),/travel/);
 assert.throws(()=>replay([{type:'linear',x:1,feed:800}],{maxFeed:800}),/precision/);
 assert.throws(()=>replay([rapid],{},.00001),/precision/);
 assert.throws(()=>replay([{type:'linear',x:0},{type:'linear',x:.001}]),/collapsed/);
 assert.throws(()=>replay([{type:'linear',x:0,feed:.01}]),/precision/);
 const start={type:'linear',x:5,y:0,z:0};
 assert.doesNotThrow(()=>replay([start,arc]));
 assert.throws(()=>replay([start,{...arc,cpsArcTolerance:.00001}]),/arc/);
 assert.throws(()=>replay([start,{...arc,helical:true}]),/arc/);
});
test('CPS · advisories identify the output unit in every language',()=>{
 const post={cps:{dialect:'mach3mill'}};
 for(const lang of ['pt','en','es','de','it','fr','ru','tr']){
  assert.match(cpsMachineNotice(post,lang,'mm'),/mm|мм/);
  assert.match(cpsMachineNotice(post,lang,'in'),/in\/(min|мин)/);
 }
});
