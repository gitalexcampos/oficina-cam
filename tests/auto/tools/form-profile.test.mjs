import test from 'node:test';
import assert from 'node:assert/strict';
import {formMillProfile,normalizeFormProfile} from '../../../src/tools/form-profile.js';
import {importFormDxf} from '../../../src/tools/form-dxf.js';
import {cutterLabel,cutterProfile,formProfileFromTool,isMillCompatible,planarCutRadius,specialMillSections,validateTaper} from '../../../src/tools/cutter.js';

const q=Math.tan(Math.PI/8);
const close=(a,b,tol=1e-9)=>assert.ok(Math.abs(a-b)<tol,a+' vs '+b);
const ogee={points:[{r:1,z:0,bulge:q},{r:3,z:2,bulge:-q},{r:5,z:4},{r:5,z:8}],reference:'tip'};
const mill={tool:'form',diameter:10,flute:8,formProfile:ogee};

test('custom edge evaluates both arc orientations analytically, including tangent ends',()=>{
 const f=cutterProfile(mill);
 assert.equal(f.form,true);
 assert.equal(f.flatRadius,1);
 assert.equal(f.offset(.6),0);
 assert.equal(f.offset(5),4);
 assert.deepEqual(f.segments.slice(0,2).map(s=>s.center),[{r:1,z:2},{r:5,z:2}]);
 for(let i=0;i<=400;i++){
  const t=i/400*Math.PI/2;
  const r1=1+2*Math.sin(t),z1=2-2*Math.cos(t),r2=5-2*Math.cos(t),z2=2+2*Math.sin(t);
  close(f.radiusAtHeight(z1),r1);close(f.offset(r1),z1);
  close(f.radiusAtHeight(z2),r2);close(f.offset(r2),z2);
 }
 for(const [z,r] of f.sections)close(f.radiusAtHeight(z),r);
 const shallow=formMillProfile({reference:'tip',points:[{r:0,z:0,bulge:1e-7},{r:10,z:10}]});
 close(shallow.radiusAtHeight(5),5.000001,1e-10);
 close(shallow.offset(5),4.999999,1e-10);
});

test('custom profile handles flat tip, steps and cylindrical flanks with conservative shoulder contact',()=>{
 const points=[{r:0,z:0},{r:2,z:0},{r:2,z:2},{r:4,z:2},{r:5,z:4},{r:5,z:8}];
 const p={...mill,formProfile:{points,reference:'tip'},reach:22,shankDiameter:6};
 const f=cutterProfile(p);
 assert.equal(f.flatRadius,2);
 assert.equal(f.radiusAtHeight(2-1e-8),2);
 assert.equal(f.radiusAtHeight(2),4);
 assert.equal(f.radiusAtHeight(3),4.5);
 assert.equal(f.offset(2),0);
 assert.equal(f.offset(2+1e-8),2);
 assert.equal(f.offset(4),2);
 assert.equal(f.offset(4.5),3);
 assert.equal(f.offset(5),4);
 assert.deepEqual(specialMillSections(p),[[0,0],[0,2],[2,2],[2,4],[4,5],[8,5],[8,3],[22,3]]);
});

test('custom compensation registers on the tip, maximum, exact arc, cylinder or shoulder only',()=>{
 const middle={r:1+Math.SQRT2,z:2-Math.SQRT2};
 for(const [reference,r,z] of [['center',0,0],['tip',1,0],['max',5,4],['point',middle.r,middle.z],['point',5,6],['point',.5,0]]){
  const p={...mill,formProfile:{...ogee,reference,point:{r,z}}};
  assert.equal(planarCutRadius(p,-1),r);
  assert.equal(cutterProfile(p).referenceHeight,z);
 }
 for(const point of [{r:2,z:1},{r:1,z:4},{r:5.1,z:4},{r:2,z:-1},null,{r:5,z:9},{r:NaN,z:4}])
  assert.throws(()=>formMillProfile({...ogee,reference:'point',point}),/compensação/);
 assert.throws(()=>formMillProfile({...ogee,reference:'other'}),/compensação/);
 const copy=normalizeFormProfile({...ogee,reference:'point',point:{...middle,payload:1},extra:1});
 assert.deepEqual(copy,{...ogee,reference:'point',point:middle});
 copy.points[1].r=55;
 assert.equal(ogee.points[1].r,3);
});

test('custom family rejects malformed edges, concealed undercuts, stale dimensions and unsupported operations',()=>{
 assert.equal(cutterLabel(mill),'Perfil personalizado');
 for(const op of ['trace','profile2d'])assert.equal(isMillCompatible(mill,op),true);
 for(const op of ['face','rough','parallel','zContour','adaptive2d','adaptive3d','scallop','drill','contours2d','vcarve','photo',null])
  assert.equal(isMillCompatible(mill,op),false);
 validateTaper(mill);
 for(const points of [[],null,Array(257).fill({r:1,z:0}),[{r:1,z:1},{r:3,z:4}],
   [{r:0,z:0},{r:0,z:1},{r:3,z:3}],[{r:2,z:0},{r:1,z:3}],[{r:1,z:0},{r:2,z:4},{r:3,z:3}],
   [{r:-1,z:0},{r:3,z:4}],[{r:1,z:0},{r:1,z:0},{r:2,z:3}],[{r:NaN,z:0},{r:3,z:4}],
   [{r:1,z:0,bulge:Infinity},{r:3,z:4}],[{r:1,z:0,bulge:1},{r:3,z:4}],
   [{r:1,z:0},{r:3,z:4,bulge:q}],[{r:1,z:0,bulge:q},{r:3,z:1}],[{r:1,z:0,bulge:-q},{r:2,z:3}]])
  assert.throws(()=>formMillProfile({points,reference:'tip'}));
 for(const patch of [{diameter:12},{flute:7},{diameter:NaN},{formProfile:null}]){
  assert.throws(()=>cutterProfile({...mill,...patch}));
  assert.throws(()=>validateTaper({...mill,...patch}));
 }
});

test('editable seeds from real cutter families reproduce the original analytical profile',()=>{
 const tools=[{tool:'flat'},{tool:'ball'},{tool:'tapered-flat',taperAngle:9},{tool:'tapered-ball',taperAngle:4.18},
  {tool:'vbit',tipDiameter:.3,vAngle:90},{tool:'vbit',tipDiameter:0,vAngle:15},
  {tool:'bull',cornerRadius:1.5},{tool:'roundover',cornerRadius:4},mill];
 for(const spec of tools){
  const p={diameter:8,flute:16,...spec},seed=formProfileFromTool(p);
  assert.ok(seed,p.tool);
  const source=cutterProfile(p),actual=formMillProfile(seed);
  close(actual.radius,source.radius);
  for(let i=0;i<=200;i++){
   const d=source.radius*i/200;
   close(actual.offset(d),source.offset(d));
   if(source.radiusAtHeight)close(actual.radiusAtHeight(i/200*p.flute),source.radiusAtHeight(i/200*p.flute));
  }
 }
 for(const tool of ['barrel','dovetail','t-slot','keyhole','face-mill','drill'])assert.equal(formProfileFromTool({tool}),null);
});

const dxf=(entities,unit=4)=>[0,'SECTION',2,'HEADER',9,'$INSUNITS',70,unit,0,'ENDSEC',0,'SECTION',2,'ENTITIES',
 ...entities,0,'ENDSEC',0,'EOF'].join('\n');
const line=(x,y,X,Y)=>[0,'LINE',10,x,20,y,11,X,21,Y];
const arc=[0,'ARC',10,6,20,20,40,5,50,90,51,180];

test('profile DXF uses declared units and original X radius, orders and reverses exact lines/arcs',()=>{
 const tool=importFormDxf(dxf([...line(6,28,6,25),...arc]),'in');
 const f=formMillProfile(tool);
 close(f.flatRadius,1);close(f.radius,6);close(f.height,8);
 close(f.radiusAtHeight(3),2);close(f.offset(2),3);
 close(tool.points[0].bulge,-q);
 const lw=[0,'LWPOLYLINE',90,3,70,0,10,.125,20,-1,42,q,10,.25,20,-.875,10,.25,20,-.6];
 const inch=importFormDxf(dxf(lw,1));
 close(inch.points[0].r,3.175);
 close(inch.points[0].bulge,q);
 close(inch.points[2].z,10.16);
 assert.throws(()=>importFormDxf(dxf(lw,0)),/unidade/);
 assert.deepEqual(importFormDxf(dxf(lw,0),'in'),inch);
});

test('profile DXF fails closed on gaps, branches, closed paths, unknown entities and invalid rotation axis',()=>{
 for(const entities of [[...line(0,0,2,2),...line(2,2.001,4,4)],
   [...line(1,0,2,2),...line(2,2,3,4),...line(2,2,4,5)],
   [...line(1,0,2,2),...line(2,2,1,0)],[0,'CIRCLE',10,0,20,0,40,1],
   [...line(1,0,2,2),0,'SPLINE'],line(-2,0,-1,2),line(2,0,1,2)])
  assert.throws(()=>importFormDxf(dxf(entities)));
});
