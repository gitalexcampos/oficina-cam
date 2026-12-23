import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import initializeOCCT from 'occt-import-js';
import {CAD_TOLERANCE_MM,convertCADMesh,encodeSTEPSource} from '../../../src/importers/model-import.js';
import {stepProfilesForModel} from '../../../src/importers/step-profiles.js';
import {rotateModel} from '../../../src/cam/engine.js';
import {modelContourLines,pickModelContourLine,resolveModelContourLine} from '../../../src/cam/2d/model-lines.js';

const occt=await initializeOCCT();
function read(name){
 const file=fs.readFileSync(new URL('../../fixtures/'+name,import.meta.url));
 const {model,translationMM}=convertCADMesh(occt.ReadStepFile(file,{linearUnit:'millimeter',linearDeflectionType:'absolute_value',linearDeflection:CAD_TOLERANCE_MM,angularDeflection:.25}));
 const source={format:'step',step:encodeSTEPSource(Uint8Array.from(file).buffer,translationMM)};
 return {model,source};
}
const {model,source}=read('closed-profile-rounded.step');
const options={source,original:model,includeArcs:true};
const plain=modelContourLines(model,{source}),edges=modelContourLines(model,options);
const corner=edges.find(edge=>edge.id==='step-63');
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,a+' ≠ '+b);

test('only the opt-in STEP picker includes partial circular face edges, once per EDGE_CURVE',()=>{
 assert.equal(plain.length,8);
 assert.deepEqual(edges.filter(edge=>!edge.arc),plain);
 assert.equal(modelContourLines(model,{source}),plain);
 assert.equal(new Set(edges.map(edge=>edge.id)).size,16);
 assert.equal(edges.filter(edge=>edge.arc).length,8);
 assert.deepEqual(corner.a,[0,4,0]);assert.deepEqual(corner.b,[4,0,0]);
 assert.deepEqual(corner.arc,{center:[4,4],radius:4,sweep:Math.PI/2});
 for(const {a,b,arc,points} of edges.filter(edge=>edge.arc)){
  assert.equal(points[0],a);assert.equal(points.at(-1),b);
  assert.ok([arc,arc.center,points,...points].every(Object.isFrozen));
  const [cx,cy]=arc.center,alpha=Math.atan2(a[1]-cy,a[0]-cx);
  for(const [i,[x,y,z]] of points.entries()){
   const t=alpha+arc.sweep*i/(points.length-1);
   near(x,cx+arc.radius*Math.cos(t));near(y,cy+arc.radius*Math.sin(t));near(z,a[2]);
   if(i)assert.ok(arc.radius-Math.hypot((x+points[i-1][0])/2-cx,(y+points[i-1][1])/2-cy)<=.001);
  }
 }
 const hole=read('closed-profile-hole.step');
 assert.deepEqual(modelContourLines(hole.model,{...hole,includeArcs:true}),modelContourLines(hole.model,hole));
 assert.equal(stepProfilesForModel(hole.source,hole.model,hole.model).filter(p=>p.circle).length,2);
 assert.deepEqual(modelContourLines(model,{source:{format:'step'},includeArcs:true}),[]);
});

test('arc picks follow the curve at low and high zoom, resolve depth, and reject ambiguous vertices',()=>{
 const top=([x,y,z])=>[x*20,y*20,z],small=([x,y,z])=>[x*2,y*2,z];
 const xy=4-2*Math.SQRT2;
 assert.equal(pickModelContourLine(model,top,xy*20,xy*20,options),corner);
 assert.equal(pickModelContourLine(model,small,xy*2,xy*2,options),corner);
 assert.equal(pickModelContourLine(model,top,xy*20,xy*20,{source}),null);
 assert.equal(pickModelContourLine(model,top,40,40,options),null,'midpoint of the chord');
 assert.equal(pickModelContourLine(model,top,80,0,options),null,'tangent shared with a straight edge');
 const cover=[0,0,1,5,0,1,0,5,1];
 assert.equal(pickModelContourLine({triangles:[cover]},top,xy*20,xy*20,{lines:[corner]}),null);
});

test('arc descriptors and persisted samples must agree with the oriented CAD source',()=>{
 const {points,...compact}=corner;
 assert.equal(resolveModelContourLine(model,compact,options),corner);
 assert.equal(resolveModelContourLine(model,structuredClone(corner),options),corner);
 assert.equal(resolveModelContourLine(model,corner,{source}),null);
 const tampered=structuredClone(corner);tampered.points[2][0]+=.1;
 for(const saved of [tampered,{...compact,arc:undefined},{...compact,points:points.slice(1)},
  ...[{center:[5,4]},{radius:5},{sweep:-Math.PI/2}].map(change=>({...compact,arc:{...compact.arc,...change}}))])
  assert.equal(resolveModelContourLine(model,saved,options),null);
 const rotated=rotateModel(model,[0,0,90]),flipped=rotateModel(model,[180,0,0]);
 const find=view=>modelContourLines(view,options).find(edge=>edge.id===corner.id);
 assert.deepEqual(find(rotated).arc.center,[36,4]);
 assert.deepEqual(find(flipped).arc,{center:[4,36],radius:4,sweep:-Math.PI/2});
 const shifted={...rotated,size:[60,70,12],triangles:rotated.triangles.map(t=>t.map((n,i)=>n+[10,4,-2][i%3]))};
 assert.deepEqual(find(shifted).arc.center,[46,8]);
 assert.ok(find(shifted).points.every(q=>q[2]===-2));
 assert.equal(resolveModelContourLine(rotated,corner,options),null);
 assert.ok(!modelContourLines(rotateModel(model,[25,0,0]),options).some(edge=>edge.arc));
});

test('a new sweep on the same vertices is a different edge, and loose or tilted arcs are excluded',()=>{
 const changed=(from,to)=>{
  const data=Buffer.from(Buffer.from(source.step.data,'base64').toString().replace(from,to)).toString('base64');
  return {...options,source:{...source,step:{...source.step,data}}};
 };
 const edge="#63=EDGE_CURVE('',#52,#28,#62,.T.)";
 const major=changed(edge,edge.replace('.T.','.F.'));
 const other=modelContourLines(model,major).find(e=>e.id===corner.id);
 assert.deepEqual(other.a,corner.a);assert.deepEqual(other.b,corner.b);
 near(other.arc.sweep,-3*Math.PI/2);
 assert.equal(resolveModelContourLine(model,corner,major),null);
 const tilted=changed("#54=DIRECTION('',(-0.0,-0.0,-1.0))","#54=DIRECTION('',(1.E-6,1.E-6,-1.0))");
 assert.ok(!modelContourLines(model,tilted).some(e=>e.id===corner.id));
 const offRadius=changed("#56=CIRCLE('',#55,4.0)","#56=CIRCLE('',#55,4.0002)");
 assert.ok(!modelContourLines(model,offRadius).some(e=>e.id===corner.id));
 const loose=changed(edge,edge.replace('#63=','#900=')+';'+edge);
 assert.ok(!modelContourLines(model,loose).some(e=>e.id==='step-900'));
});
