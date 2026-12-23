import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import initializeOCCT from 'occt-import-js';
import {chamferCADId,chamferEdges,chamferResolvedSelections,chamferRimId,chamferSelections} from '../../../src/cam/2d/chamfer-geometry.js';
import {generateChamfer} from '../../../src/cam/2d/chamfer.js';
import {modelContourLines} from '../../../src/cam/2d/model-lines.js';
import {CAD_TOLERANCE_MM,convertCADMesh,encodeSTEPSource} from '../../../src/importers/model-import.js';
import {stepProfilesForModel} from '../../../src/importers/step-profiles.js';
import {dxfStockModel,prepareDXFDrawing,readDXF} from '../../../src/importers/dxf.js';

const context={origin:{position:[0,0,0]},limits:{top:0,bottom:-5}};
const base={operation:'chamfer',areaMode:'model-lines',chamferAutoSide:true,chamferAutoChain:true,
 tool:'vbit',diameter:6,tipDiameter:.2,vAngle:90,flute:2.9,reach:20,feed:500,plunge:180,rpm:12000,
 top:0,safe:5,meshTolerance:.01,allowance:0,millDirection:'climb',silhouetteSide:'outside',profileLineSide:'right',
 chamferMode:'sharp',chamferWidth:.6,chamferDimension:'width',chamferTipOffset:.2,chamferPasses:1,blankConfirmed:true};
const panel={size:[50,40,8],triangles:[[0,0,0,50,0,0,50,40,0],[0,0,0,50,40,0,0,40,0]]};
const lines=modelContourLines(panel),ctx={...context,job:{profileLineSources:lines}};
const choice=(id,side)=>({id,side});
function rejects(action,pattern,ids){
 assert.throws(action,error=>{
  assert.match(error.message,pattern);
  assert.deepEqual(new Set(error.chamferIds),new Set(ids));
  return true;
 });
}

test('manual and detected choices respect original pick directions, including a clockwise loop',()=>{
 const left=lines.find(e=>e.a[0]===0&&e.b[0]===0);
 const profileLines=[left,...lines.filter(e=>e!==left)],p={...base,profileLines};
 const raw=chamferSelections(panel,p,ctx),original=structuredClone(raw);
 const resolved=chamferResolvedSelections(panel,p,ctx,raw);
 const [loop]=chamferEdges(panel,p,ctx,raw,resolved);
 assert.deepEqual(loop.points.slice(0,2),[[0,0],[0,40]]);
 assert.equal(loop.side,'outside');
 const valid={...p,chamferSides:resolved.map(({id,side})=>choice(id,side))};
 assert.deepEqual(chamferEdges(panel,valid,ctx,raw),[loop]);
 const wrong={...p,chamferSides:[choice(left.id,'right')]};
 const preview=chamferResolvedSelections(panel,wrong,ctx,raw);
 assert.equal(preview[0].side,'right');
 assert.ok(preview.every(q=>q.error));
 rejects(()=>chamferEdges(panel,wrong,ctx,raw,preview),/mesma cadeia/,profileLines.map(q=>q.id));
 // A previously successful preview must not be reused after changing a side.
 rejects(()=>chamferEdges(panel,wrong,ctx,raw,resolved),/mesma cadeia/,profileLines.map(q=>q.id));
 assert.deepEqual(raw,original);
});

test('DXF IDs distinguish segments from contours, and one edit cannot flip untouched neighbors',()=>{
 const doc=readDXF([0,'SECTION',2,'ENTITIES',
  0,'LWPOLYLINE',90,4,70,1,10,0,20,0,10,40,20,0,10,40,20,30,10,0,20,30,
  0,'CIRCLE',10,20,20,15,40,6,0,'ENDSEC',0,'EOF',''].join('\n'));
 const model=dxfStockModel(prepareDXFDrawing(doc,{name:'manual.dxf',unit:'mm',thickness:8}));
 const p={...base,areaMode:'dxf-profile',chamferAutoSide:false,dxfProfileIds:['s0','s1','s2',4]};
 const raw=chamferSelections(model,p),ids=['dxf-s0','dxf-s1','dxf-s2'];
 assert.deepEqual(raw.map(q=>q.id),[...ids,'dxf-4']);
 const one={...p,chamferSides:[choice(ids[1],'left'),choice('dxf-4','inside')]};
 const preview=chamferResolvedSelections(model,one,context,raw);
 assert.deepEqual(preview.map(q=>q.side),['right','left','right','inside']);
 assert.equal(preview[3].error,undefined);
 rejects(()=>chamferEdges(model,one,context,raw,preview),/mesma cadeia/,ids);
 const all={...p,chamferSides:[...ids.map(id=>choice(id,'left')),choice('dxf-4','inside')]};
 const edges=chamferEdges(model,all);
 assert.deepEqual(edges.map(e=>e.side),['left','inside']);
 assert.deepEqual(chamferEdges(model,{...all,chamferAutoSide:true}),edges);
 rejects(()=>chamferEdges(model,{...p,chamferAutoSide:true,chamferSides:[choice('dxf-4','inside')]}),/lado livre/,ids);
 for(const [changes,id] of [[[choice('dxf-0','inside')],'dxf-0'],[[choice('dxf-4','right')],'dxf-4'],
  [[choice(ids[1],'left'),choice(ids[1],'left')],ids[1]],[[choice(ids[2],'auto')],ids[2]]]){
  rejects(()=>chamferEdges(model,{...p,chamferSides:changes}),/cada aresta/,[id]);
 }
});

test('an explicitly chosen side can resolve missing orientation but cannot skip rim or stock checks',()=>{
 const step={id:'step-1',a:[0,0,0],b:[50,0,0]};
 const wall={size:[50,40,8],triangles:[[0,0,0,50,0,0,50,0,-8]]};
 const p={...base,profileLines:[step]},job={profileLineSources:[step]};
 rejects(()=>chamferEdges(wall,p,job),/lado livre/,[step.id]);
 const explicit={...p,chamferSides:[choice(step.id,'right')]};
 const edges=chamferEdges(wall,explicit,job);
 assert.equal(edges[0].side,'right');
 assert.doesNotThrow(()=>generateChamfer(wall,explicit,context,edges));
 const shifted={...wall,triangles:[[0,1,0,50,1,0,50,1,-8]]};
 rejects(()=>chamferEdges(shifted,explicit,job),/borda horizontal/,[step.id]);
 const front=lines.find(e=>e.a[1]===0&&e.b[1]===0);
 const unsafe={...base,profileLines:[front],chamferSides:[choice(front.id,'left')]};
 rejects(()=>generateChamfer(panel,unsafe,ctx,chamferEdges(panel,unsafe,ctx)),/Sem folga/,[front.id]);
});

test('rim identities survive changing the seam or winding, but not the shape or plane',()=>{
 const p={...base,areaMode:'silhouette'},[raw]=chamferSelections(panel,p);
 const [a,b,c,d]=raw.points;
 assert.match(raw.id,/^rim-\d+-\d+-\d+$/);
 assert.equal(raw.id,chamferRimId([b,a,d,c,b],0));
 assert.notEqual(raw.id,chamferRimId([a,b,c,d],-1));
 assert.notEqual(raw.id,chamferRimId([a,b,[30,20],d],0));
 assert.equal(chamferEdges(panel,{...p,chamferSides:[choice(raw.id,'outside')]})[0].side,'outside');
});

test('STEP permits a closed bore with individual outside lines, never a repeated wire, stale edge or other Z',async()=>{
 const occt=await initializeOCCT();
 const file=readFileSync(new URL('../../fixtures/closed-profile-hole.step',import.meta.url));
 const {model,translationMM}=convertCADMesh(occt.ReadStepFile(file,{linearUnit:'millimeter',
  linearDeflectionType:'absolute_value',linearDeflection:CAD_TOLERANCE_MM,angularDeflection:.25}));
 const source={format:'step',step:encodeSTEPSource(Uint8Array.from(file).buffer,translationMM)};
 const profiles=stepProfilesForModel(source,model,model).filter(q=>Math.abs(q.z)<1e-7);
 const hole=profiles.find(q=>q.circle),outer=profiles.find(q=>!q.circle);
 const profileLineSources=modelContourLines(model,{source,includeArcs:true}),job={profileLineSources};
 const top=profileLineSources.filter(line=>Math.abs(line.a[2])<1e-7),bottom=profileLineSources.find(line=>line.a[2]<-1);
 const id='cad-'+JSON.stringify([hole.matchKey,hole.z,hole.circle.radius]);
 const p={...base,areaMode:'cad-profile',cadProfile:hole,profileLines:top,chamferSides:[choice(id,'inside')]};
 const raw=chamferSelections(model,p,job);
 assert.deepEqual(raw.map(q=>q.id),[id,...top.map(q=>q.id)]);
 const edges=chamferEdges(model,p,job,raw);
 assert.deepEqual(edges.map(q=>q.side),['inside','outside']);
 assert.equal(generateChamfer(model,p,context,edges).paths.length,4);
 for(const chamferAutoChain of [true,false]){
  const repeated={...p,cadProfile:outer,profileLines:[top[0]],chamferSides:[],chamferAutoChain};
  rejects(()=>chamferEdges(model,repeated,job),/distintas/,[chamferCADId(outer),top[0].id]);
 }
 rejects(()=>chamferEdges(model,{...p,profileLines:[bottom]},job),/nível/,[bottom.id]);
 rejects(()=>chamferEdges(model,{...p,profileLines:[lines[0]]},ctx),/mudou/,[lines[0].id]);
 rejects(()=>chamferEdges(model,{...p,profileLines:[{...top[0],a:[1,1,0]}]},job),/mudou/,[top[0].id]);
});
