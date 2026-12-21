import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import initializeOCCT from 'occt-import-js';
import {createAssembly} from '../../../src/assembly/assembly.js';
import {detectCavity} from '../../../src/cam/3d/cavity.js';
import {generate,gcode,rotateModel} from '../../../src/cam/engine.js';
import {leadErrors,leadGeometryKey,leadPositionRefs,normalizeLeads} from '../../../src/cam/leads/options.js';
import {checkedLeadParameters} from '../../../src/cam/leads/lead-motion.js';
import {CAD_TOLERANCE_MM,convertCADMesh,encodeSTEPSource} from '../../../src/importers/model-import.js';
import {updateConfigurationCAD} from '../../../src/projects/configuration-cad-update.js';
import {loadConfigurationState,parseProject,serializeProject,validateOperationParameters} from '../../../src/projects/project.js';
import {remapProjectRegions} from '../../../src/projects/project-regions.js';
import {rotateOperationRegions,updateSetupParameters} from '../../../src/projects/setup-update.js';
import {defaultLibraryTools,defaultSpecialMills} from '../../../src/tools/tool-library.js';

function pockets(){
 const triangles=[],quad=(a,b,c,d)=>triangles.push([...a,...b,...c],[...a,...c,...d]);
 const ring=(x,w,y,z)=>[[x,y,z],[x+w,y,z],[x+w,20-y,z],[x,20-y,z]];
 function walls(first,last){
  for(let i=0;i<4;i++){
   const j=(i+1)%4;
   quad(first[i],first[j],last[j],last[i]);
  }
 }
 const bottom=ring(0,48,0,-6);
 quad(...bottom.slice().reverse());
 walls(bottom,ring(0,48,0,0));
 for(const x of [0,24]){
  const rim=ring(x+2,20,2,0),floor=ring(x+2,20,2,-4);
  walls(ring(x,24,0,0),rim);
  walls(rim,floor);
  quad(...floor);
 }
 return {size:[48,20,6],triangles};
}
const model=pockets(),flat=defaultLibraryTools()[0];
const common={operation:'adaptive3d',tool:'flat',diameter:4,flute:15,reach:40,libraryToolId:flat.id,
 feed:1200,plunge:180,rpm:15000,depth:2,safe:6,adaptiveLoad:.8,adaptiveFineStep:0,adaptiveHelixDiameter:1,adaptiveRampAngle:3,
 areaMode:'cavity',areaCavities:[12,36].map(x=>detectCavity(model,{x,y:10})),contourOrder:'cavity'};
const id=leadGeometryKey(common);
const automatic=normalizeLeads({enabled:true,match:false,in:{length:1,radius:.4,angle:75,vertical:.1},
 out:{length:.4,radius:.3,angle:120,vertical:.2,side:'right'}},'adaptive3d');
const picks=(x,kind)=>({mode:'preferred',kind,x,y:10,id,additional:[{kind,x:x+24,y:10,id}]});
const leads={...automatic,entry:picks(12,'center'),exit:picks(14,'point')};
const strategies=[{},...[undefined,'trochoidal','auto'].map(adaptiveStrategy=>({
 adaptiveEngagement:true,...(adaptiveStrategy?{adaptiveStrategy}:{}),adaptiveMotion:'hybrid'
}))];
function job(parameters){
 const item={name:'Roughing',toolNumber:1,parameters};
 return {name:'Two pockets',originalModel:model,modelName:'pockets.stl',setup:{},tools:[flat],
  draft:{...item,parameters:structuredClone(parameters),pending:true,editingDirty:true,editingId:1},operations:[{...item,id:1}]};
}
const restore=state=>parseProject(serializeProject(state));

test('3D Roughing · all four strategies preserve entry/exit, multi-pocket picks, tool and pending edits',()=>{
 for(const [i,options] of strategies.entries()){
  const params={...common,...options,leads},state=job(params);
  state.draft.parameters.contourOrder='layer';
  state.draft.parameters.leads.in.length=2.25;
  const raw=serializeProject(state),file=JSON.parse(raw),saved=parseProject(raw),p=saved.operations[0].parameters;
  assert.equal(file.version,41);
  assert.equal(file.leadBaseVersion,[2,18,19,19][i]);
  assert.equal(p.libraryToolId,flat.id);
  assert.equal(saved.tools[0].name,flat.name);
  assert.equal(saved.draft.editingId,1);
  assert.ok(saved.draft.editingDirty&&saved.draft.pending);
  assert.equal(saved.draft.parameters.contourOrder,'layer');
  assert.deepEqual(saved.draft.parameters.leads,state.draft.parameters.leads);
  assert.equal(p.contourOrder,'cavity');
  assert.deepEqual(p.leads,leads);
  for(const [k,v] of Object.entries(options))assert.equal(p[k],v);
  assert.equal(serializeProject(saved),raw);
  const draftOnly={...state,draft:{...state.draft,editingId:null},operations:[]};
  assert.deepEqual(restore(draftOnly).draft.parameters.leads,state.draft.parameters.leads);
  const legacy=serializeProject(job({...common,...options}));
  assert.equal(serializeProject(job({...params,leads:{enabled:false}})),legacy);
  assert.equal(JSON.parse(legacy).version,[2,18,19,19][i]);
  assert.equal(parseProject(legacy).operations[0].parameters.leads,undefined);
 }
});

test('3D Roughing · regenerate the same posted motions from two saved cavity selections',()=>{
 const state=job({...common,leads,step:.8,resolution:.3,allowance:.2,marginX:0,marginY:0,top:0,bottomMargin:0,
  direction:'x',meshMode:'adaptive',meshTolerance:.12,originRef:'stock',originPoint:0,originZ:'stock-top',
  limitTopRef:'stock-top',limitBottomRef:'custom',limitBottomOffset:-4});
 const run=job=>generate(job.originalModel,job.operations[0].parameters);
 const before=run(state),after=run(restore(state));
 assert.equal(before.leadMarkers.filter(m=>m.role==='entry'&&m.requested&&m.matched).length,2);
 assert.deepEqual(after.leadMarkers,before.leadMarkers);
 assert.ok(gcode(before)===gcode(after),'Reopened leads must produce the same machining program');
});

test('3D Roughing · ordinary special mills preserve their profiles, incompatible combinations never downgrade',()=>{
 for(const tool of defaultSpecialMills().slice(0,2)){
  const state=job({...common,...tool,libraryToolId:tool.id,leads});
  state.tools=[tool];
  for(const item of [state.draft,...state.operations])item.toolNumber=tool.toolNumber;
  const saved=restore(state),p=saved.operations[0].parameters;
  assert.equal(saved.tools[0].name,tool.name);
  assert.equal(p.tool,tool.tool);
  assert.equal(p.cornerRadius??p.taperAngle,tool.cornerRadius??tool.taperAngle);
  assert.deepEqual(p.leads,leads);
  for(const options of strategies.slice(1))assert.throws(()=>serializeProject(job({...p,...options})),{message:leadErrors.unsupported});
 }
 const reject=parameters=>assert.throws(()=>validateOperationParameters(parameters,model.triangles.length),{message:leadErrors.unsupported});
 for(const tool of ['ball','tapered-ball'])reject({...common,tool,leads});
 for(const areaMode of ['stock','faces','silhouette'])reject({...common,areaMode,leads});
 for(const invalid of [{reverse:true},{exit:{...leads.exit,mode:'required'}},{entry:{...leads.entry,additional:[{kind:'vertex',x:38,y:9}]}}])
  reject({...common,leads:{...leads,...invalid}});
 const assembly=createAssembly({model,name:'pockets.stl',size:[60,30,8],position:[0,0,0]});
 assert.throws(()=>serializeProject({...job({...common,leads}),assembly}),{message:leadErrors.unsupported});
 const rotary={axis:'A',shape:'box',length:50,width:24,height:10,offsetY:0,offsetZ:0,clearance:6,fixtureRadius:21,degreesPerMinute:4200,reverse:false};
 const indexed={...job({...common,rotaryAngle:0}),rotary,postProcessor:'mach3'};
 assert.equal(restore(indexed).operations[0].parameters.rotaryAngle,0);
 indexed.operations[0].parameters.leads=leads;
 assert.throws(()=>serializeProject(indexed),{message:leadErrors.unsupported});
});

test('3D Roughing · nested setups, mixed 2D/3D leads and strategy guards',()=>{
 const state=job({...common,...strategies[2],leads});
 state.operations.push({id:2,name:'Adaptive 2D',toolNumber:1,parameters:{operation:'adaptive2d',tool:'flat',
  areaMode:'cavity',areaCavities:common.areaCavities,adaptive2dStrategy:'auto',adaptive2dMotion:'hybrid',leads:automatic}});
 const file=JSON.parse(serializeProject(state));
 assert.equal(file.version,41);
 assert.equal(file.leadBaseVersion,20);
 for(const version of [2,18,19,20,38,39,40])assert.throws(()=>parseProject(JSON.stringify({...file,version})),/versão/);
 for(const patch of [{leadBaseVersion:2},{leadBaseVersion:19},{baseVersion:undefined}])
  assert.throws(()=>parseProject(JSON.stringify({...file,...patch})),/versão/);
 const legacy=JSON.parse(serializeProject(job(common)));
 const [operation]=legacy.operations;
 operation.result={p:{...operation.parameters,leads}};
 delete operation.parameters;
 assert.throws(()=>parseProject(JSON.stringify(legacy)),/versão/);
 const configurations=[job(common),state].map((state,i)=>({
  id:'47c6eb47-3696-4bab-9b2b-3d0113430db'+i,name:'Setup '+i,state
 }));
 const raw=serializeProject({...configurations[0].state,activeConfigurationId:configurations[0].id,configurations});
 const lazy=parseProject(raw,{lazyConfigurations:true});
 for(const project of [restore(lazy),lazy]){
  const [first,second]=project.configurations.map(c=>loadConfigurationState(c.state));
  assert.equal(first.operations[0].parameters.leads,undefined);
  assert.deepEqual(second.operations.map(o=>o.parameters.leads),[leads,automatic]);
 }
});

test('3D Roughing · verified rotation moves every preference, lost cavities and stale secondary picks require review',()=>{
 const p=restore(job({...common,leads})).operations[0].parameters;
 assert.deepEqual(updateSetupParameters(p,{originPoint:3,marginX:5}).leads,leads);
 const moved=rotateOperationRegions(model,rotateModel(model,[0,0,90]),p);
 assert.equal(moved.needsAreaReview,false);
 const points=leadPositionRefs(moved.parameters.leads);
 assert.deepEqual(points.map(ref=>Math.round(ref.y)),[12,36,14,38]);
 assert.ok(points.every(ref=>ref.id===leadGeometryKey(moved.parameters)));
 const clone=structuredClone(model);
 clone.triangles.reverse();
 const identical=remapProjectRegions(model,clone,p);
 assert.equal(identical.needsAreaReview,false);
 assert.ok(leadPositionRefs(identical.parameters.leads).every(ref=>ref.id===leadGeometryKey(identical.parameters)));
 const stale=structuredClone(p);
 stale.leads.exit.additional[0].id='review';
 const lost=structuredClone(model);
 for(const t of lost.triangles)for(let i=0;i<9;i+=3)if(t[i]===46)t[i]=45;
 for(const mapped of [remapProjectRegions(model,clone,stale),remapProjectRegions(model,lost,p),
  rotateOperationRegions(model,rotateModel(model,[90,0,0]),p)]){
  assert.ok(mapped.needsAreaReview);
  const state=job(mapped.parameters);
  state.operations[0].needsAreaReview=true;
  const item=restore(state).operations[0];
  assert.ok(item.needsAreaReview);
  assert.ok(leadPositionRefs(item.parameters.leads).every(ref=>ref.id==='review'));
  assert.throws(()=>checkedLeadParameters(item.parameters,model),{message:leadErrors.stale});
 }
});

test('3D Roughing · automatic shaping preserves STEP faces and flags a lost CAD mapping',async()=>{
 const bytes=Uint8Array.from(readFileSync(new URL('../../fixtures/adaptive-rounded-island.step',import.meta.url)));
 const occt=await initializeOCCT(),raw=occt.ReadStepFile(bytes,{linearUnit:'millimeter',linearDeflectionType:'absolute_value',
  linearDeflection:CAD_TOLERANCE_MM,angularDeflection:.25});
 const {model:cad,translationMM}=convertCADMesh(raw,{cadTessellationToleranceMM:CAD_TOLERANCE_MM});
 const source={key:'island',name:'island.step',lastModified:0,format:'step',size:bytes.length,step:encodeSTEPSource(bytes.buffer,translationMM)};
 const cadFaces=[cad.cadFaceRanges[0].id];
 const state={...job({...common,areaMode:'faces',areaCavities:[],cadFaces,leads:automatic}),originalModel:cad,modelName:source.name,source};
 const saved=restore(state);
 assert.deepEqual(saved.operations[0].parameters.cadFaces,cadFaces);
 assert.deepEqual(saved.operations[0].parameters.leads,automatic);
 const changed=restore(updateConfigurationCAD(saved,null,model,{key:'mesh',name:'pockets.stl',size:684,lastModified:1}));
 for(const item of [changed.draft,...changed.operations]){
  assert.equal(item.needsAreaReview,true);
  assert.deepEqual(item.parameters.cadFaces,[]);
  assert.deepEqual(item.parameters.leads,automatic);
 }
});
