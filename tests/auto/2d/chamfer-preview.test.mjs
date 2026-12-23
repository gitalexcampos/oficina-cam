import test from 'node:test';
import {readFileSync} from 'node:fs';
import initializeOCCT from 'occt-import-js';
import {CAD_TOLERANCE_MM,convertCADMesh,encodeSTEPSource} from '../../../src/importers/model-import.js';
import {stepProfilesForModel} from '../../../src/importers/step-profiles.js';
import assert from 'node:assert/strict';
import {generate,gcode,resolveOrigin,resolveMachiningLimits} from '../../../src/cam/engine.js';
import {chamferEdges,chamferCADId} from '../../../src/cam/2d/chamfer-geometry.js';
import {generateChamfer,previewChamfer} from '../../../src/cam/2d/chamfer.js';
import {modelContourLines} from '../../../src/cam/2d/model-lines.js';
import {defaultMachineProfile} from '../../../src/machines/machine-profile.js';

const panel={size:[50,40,8],triangles:[[0,0,0,50,0,0,50,40,0],[0,0,0,50,40,0,0,40,0]]};
const lines=modelContourLines(panel);
const [front,right,back]=lines;
const base={operation:'chamfer',tool:'vbit',vAngle:90,tipDiameter:.2,diameter:6,flute:4,reach:10,
 shankDiameter:8,feed:600,plunge:110,rpm:12000,chamferMode:'sharp',chamferDimension:'width',
 chamferWidth:.5,chamferTipOffset:.2,chamferPasses:2,allowance:0,blankConfirmed:true,top:0,safe:5,
 meshTolerance:.01,silhouetteSide:'outside',profileLineSide:'left',millDirection:'climb',resolution:.3,
 marginX:0,marginY:0,bottomMargin:0,originRef:'stock',originPoint:0,originAxis:'x+',originZ:'model-top',
 limitTopRef:'model-top',limitBottomRef:'model-bottom',areaMode:'model-lines',profileLines:[front,back],
 chamferAutoChain:true,chamferAutoSide:true,chamferSides:[{id:front.id,side:'right'}]};
function setup(options={},job={}){
 const p=structuredClone({...base,...options});
 const context={origin:resolveOrigin(panel.size,p),limits:resolveMachiningLimits(panel.size,p),
  job:{profileLineSources:lines,...job}};
 return {p,context,edges:chamferEdges(panel,p,context)};
}

test('preview shares rounded XY across automatic and explicit sides without accepting the job',()=>{
 const {p,context,edges}=setup({blankConfirmed:false,profileLines:[right,front]});
 const before=structuredClone({p,edges,context});
 const preview=previewChamfer(panel,p,context,edges);
 assert.deepEqual({p,edges,context},before);
 assert.equal(preview.error,undefined);
 assert.equal(preview.chains.length,1);
 assert.equal(preview.chains[0].edge.members.length,2);
 assert.throws(()=>generateChamfer(panel,p,context,edges),/Confirme/);
 const result=generate(panel,{...p,blankConfirmed:true},undefined,context.job);
 for(const i of [1,3])assert.deepEqual(preview.chains[0].xy,result.paths[i].map(q=>q.slice(0,2)));
 assert.match(gcode(result),/G1\b/);
});

test('preview keeps other offsets and identifies all members when one chain fails',()=>{
 const {p,context,edges}=setup();
 const bad={id:'bad',closed:true,side:'inside',circle:{center:[60,20],radius:.1},
  members:[{id:'first'},{id:'last'}]};
 const picks=[edges[0],bad,edges[1]];
 const preview=previewChamfer(panel,p,context,picks);
 assert.match(preview.error.message,/compensação/);
 assert.deepEqual(preview.error.chamferIds,['first','last']);
 assert.deepEqual(preview.chains.map(c=>c.edge),edges);
 assert.throws(()=>generateChamfer(panel,p,context,picks),/compensação/);
 const intoStock=[{...edges[0],side:'left'},edges[1]];
 const blocked=previewChamfer(panel,p,context,intoStock);
 assert.match(blocked.error.message,/Sem folga/);
 assert.deepEqual(blocked.error.chamferIds,[front.id]);
 assert.equal(blocked.chains.length,2);
 assert.throws(()=>generateChamfer(panel,p,context,intoStock),/Sem folga/);
 const crossing=previewChamfer(panel,p,context,[edges[0],{id:'cross',points:[[20,-2],[20,2]],closed:false,side:'left'}]);
 assert.deepEqual(crossing.error.chamferIds.sort(),[front.id,'cross'].sort());
});

test('preview and generation block measured non-cutting shoulders at the material surface',()=>{
 for(const options of [{flute:.7},{flute:.7,reach:.7,shankDiameter:null,holderDiameter:24,holderLength:18}]){
  const {p,context,edges}=setup(options);
  const preview=previewChamfer(panel,p,context,edges);
  assert.match(preview.error.message,/compensação/);
  assert.deepEqual(preview.error.chamferIds,[front.id]);
  assert.throws(()=>generate(panel,p,undefined,context.job),/compensação/);
 }
});

test('fixture collisions name the affected chain and component, including the machine holder',()=>{
 const machine={...defaultMachineProfile(),holderDiameter:24,holderLength:18};
 const clamp={id:'clamp',name:'Clamp',type:'box',x:25,width:1,depth:1,height:1,clearance:.1};
 for(const [component,y,z] of [['cutter',-.3,0],['shank',-3.8,5],['holder',-9,11]]){
  const {p,context,edges}=setup({holderDiameter:2,holderLength:2},{machine,fixtures:[{...clamp,y,z}]});
  const preview=previewChamfer(panel,p,context,edges);
  assert.equal(preview.error?.code,'FIXTURE_COLLISION',component);
  assert.equal(preview.error.fixtureReport.collisions[0].component,component);
  assert.deepEqual(preview.error.chamferIds,[front.id]);
  assert.equal(preview.chains.length,2);
  assert.throws(()=>generate(panel,p,undefined,context.job),error=>error.code==='FIXTURE_COLLISION');
 }
 const {p,context,edges}=setup({},{machine,fixtures:[{...clamp,y:20,z:11}]});
 assert.equal(previewChamfer(panel,p,context,edges).error,undefined);
 const safe=generate(panel,p,undefined,context.job);
 assert.ok(safe.p.safe>12);
 assert.match(gcode(safe),/G1\b/);
 for(const change of [r=>delete r.fixtureFingerprint,r=>delete r.fixtureReport,r=>r.p.holderDiameter++]){
  const stale=structuredClone(safe);change(stale);assert.throws(()=>gcode(stale));
 }
});

test('preflight binds individual sides, source geometry and ordering even if cached XY is unchanged',()=>{
 const {p,context}=setup();
 const valid=generate(panel,p,undefined,context.job);
 assert.match(gcode(valid),/G1\b/);
 for(const change of [r=>r.p.chamferSides[0].side='left',r=>r.p.chamferSides[0].id=back.id,
  r=>delete r.p.chamferSides,r=>r.p.profileLines.reverse(),r=>r.p.profileLines[0].a[0]++,
  r=>r.p.profileLines[0].id='missing',r=>r.chamfer.edges[0].members[0].id='other']){
  const stale=structuredClone(valid);change(stale);assert.throws(()=>gcode(stale),/alterado/);
 }
 const rim={matchKey:'outer',points:[[0,0],[50,0],[50,40],[0,40]],z:0};
 for(const key of ['cadProfile','cadProfiles']){
  const q={...p,areaMode:'cad-profile',profileLines:undefined,chamferSides:undefined,[key]:key==='cadProfile'?rim:[rim]};
  const result=generate(panel,q);
  assert.match(gcode(result),/G1\b/);
  const source=result.p.cadProfile??result.p.cadProfiles[0];
  source.points[1][0]--;
  assert.throws(()=>gcode(result),/alterado/);
  source.points[1][0]++;
 }
});

test('mixed STEP selection binds the bore, outer chain and manual override to one export',async()=>{
 const file=readFileSync(new URL('../../fixtures/closed-profile-hole.step',import.meta.url));
 const occt=await initializeOCCT();
 const {model,translationMM}=convertCADMesh(occt.ReadStepFile(file,{linearUnit:'millimeter',
  linearDeflectionType:'absolute_value',linearDeflection:CAD_TOLERANCE_MM,angularDeflection:.25}));
 const source={format:'step',step:encodeSTEPSource(Uint8Array.from(file).buffer,translationMM)};
 const cadProfile=stepProfilesForModel(source,model,model).find(q=>q.circle&&Math.abs(q.z)<1e-7);
 const profileLines=modelContourLines(model,{source,includeArcs:true}).filter(line=>Math.abs(line.a[2])<1e-7);
 const p={...base,areaMode:'cad-profile',cadProfile,profileLines,chamferSides:[{id:chamferCADId(cadProfile),side:'inside'}]};
 const job={profileLineSources:profileLines},result=generate(model,p,undefined,job);
 const context={origin:result.origin,limits:result.limits,job};
 const preview=previewChamfer(model,p,context,chamferEdges(model,p,context));
 assert.equal(preview.error,undefined);
 assert.deepEqual(preview.chains.map(c=>c.edge.side),['inside','outside']);
 assert.match(gcode(result),/G1\b/);
 for(const change of [r=>r.p.cadProfile.circle.radius++,r=>r.p.profileLines.pop(),r=>r.p.chamferSides=[]]){
  const stale=structuredClone(result);change(stale);assert.throws(()=>gcode(stale),/alterado/);
 }
});
