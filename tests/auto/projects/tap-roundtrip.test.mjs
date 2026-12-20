import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import initializeOCCT from 'occt-import-js';
import {convertCADMesh,CAD_TOLERANCE_MM,encodeSTEPSource} from '../../../src/importers/model-import.js';
import {stepProfilesForModel} from '../../../src/importers/step-profiles.js';
import {updateConfigurationCAD} from '../../../src/projects/configuration-cad-update.js';
import {generate,gcode,rotateModel} from '../../../src/cam/engine.js';
import {drillHoleFromProfile} from '../../../src/cam/2d/drilling.js';
import {dxfPaths,dxfStockModel,prepareDXFDrawing,readDXF} from '../../../src/importers/dxf.js';
import {parseProject,serializeProject} from '../../../src/projects/project.js';
import {rotateOperationRegions} from '../../../src/projects/setup-update.js';
import {tapToolDefaults,tapFeed} from '../../../src/tools/tap-tool.js';
import {validateLibraryTool,readToolLibrary} from '../../../src/tools/tool-library.js';
import {defaultPresetForTool,presetProposal,readPresetLibrary} from '../../../src/tools/preset-library.js';
import {defaultMachineProfile,tappingMachineKey} from '../../../src/machines/machine-profile.js';
import {readMachineLibrary} from '../../../src/machines/machine-library.js';
import {captureAppSettings,serializeAppSettings,importAppSettings} from '../../../src/app/app-settings.js';

const machine={...defaultMachineProfile(),id:'abc123',name:'Rigid tapping test',
 axes:{z:{maxFeed:650,acceleration:90}},
 tapping:{controller:'linuxcnc',synchronized:true,positionFeedback:true,reversible:true,minRPM:100,maxRPM:600,overrun:.8}};
const doc=readDXF([0,'SECTION',2,'HEADER',9,'$INSUNITS',70,4,0,'ENDSEC',0,'SECTION',2,'ENTITIES',
 0,'LWPOLYLINE',90,4,70,1,10,0,20,0,10,52,20,0,10,52,20,28,10,0,20,28,
 0,'CIRCLE',10,12,20,14,40,2.5,0,'ENDSEC',0,'EOF',''].join('\n'));
const model=dxfStockModel(prepareDXFDrawing(doc,{name:'Plate.dxf',unit:'mm',thickness:14}));
const drillHoles=[drillHoleFromProfile('dxf',dxfPaths(model.dxf).find(path=>path.circle)),{kind:'manual',xy:[40,14]}];
const setup={top:0,marginX:0,marginY:0,bottomMargin:0,originRef:'stock',originPoint:4,originAxis:'x+',originZ:'model-top'};
const profile=(tapKind,threadHand)=>({id:'test-tap',...validateLibraryTool({...tapToolDefaults,tapKind,threadHand,name:'Tap fixture',toolNumber:27,rpm:315})});
const project=(tapKind='cut',threadHand='right')=>{
 const tool=profile(tapKind,threadHand);
 const {id:libraryToolId,name,toolNumber,notes,...fields}=tool;
 const parameters={...setup,...fields,operation:'tap',libraryToolId,areaMode:'stock',drillHoles,resolution:.4,
  meshTolerance:.01,depth:1,step:1,safe:5,blankConfirmed:true,drillPilotDepth:12,drillRetract:2,
  limitTopRef:'model-top',limitBottomRef:'custom',limitTopOffset:0,limitBottomOffset:-9};
 const op={id:1,name,parameters,toolNumber,selected:true};
 return {name:'Tapping',originalModel:model,modelName:'Plate.dxf',rotation:[0,0,0],postProcessor:'linuxcnc',
  machine,setup,draft:{...op,editingId:1,pending:false},operations:[op],tools:[tool]};
};
const solve=state=>generate(state.originalModel,state.operations[0].parameters,undefined,{machine:state.machine,postProcessor:state.postProcessor});

const roundtrip=state=>parseProject(serializeProject(state));
const exportTap=result=>gcode(result,{postProcessor:'linuxcnc'});

test('tap operation, edited draft, machine and project tool survive reopen and regenerate identical LinuxCNC blocks',()=>{
 for(const [kind,hand] of [['cut','right'],['form','left']]){
  const state=project(kind,hand);
  state.draft={...state.draft,editingDirty:true,parameters:{...state.draft.parameters,rpm:225,feed:225,plunge:225}};
  const raw=serializeProject(state),saved=parseProject(raw),p=saved.operations[0].parameters;
  assert.equal(serializeProject(saved),raw);
  assert.deepEqual(saved.machine,machine);assert.deepEqual(saved.tools,state.tools);
  assert.equal(saved.postProcessor,'linuxcnc');
  assert.equal(saved.draft.editingId,1);assert.equal(saved.draft.editingDirty,true);
  assert.equal(saved.draft.parameters.rpm,225);assert.equal(saved.draft.parameters.feed,225);
  for(const [key,value] of Object.entries(state.operations[0].parameters))assert.deepEqual(p[key],value,key);
  const before=solve(state),after=solve(saved);
  assert.deepEqual(after.tapping,before.tapping);
  assert.equal(after.tapping.key,tappingMachineKey(saved.machine));
  assert.equal(p.feed,tapFeed(p));
  const code=exportTap(after);
  assert.equal(code,exportTap(before));
  assert.match(code,hand==='right'?/S315 M3\b/:/S315 M4\b/);
  assert.equal(code.match(/^G33\.1 Z-9\.000 K1$/gm)?.length,2);
  saved.machine.tapping.maxRPM=250;
  assert.throws(()=>solve(saved),/rotação/);
  assert.equal(state.machine.tapping.maxRPM,600);
 }
});

test('missing authorization, invalid geometry, stale feeds or post cannot silently enable tapping after reopen',()=>{
 const fresh=()=>roundtrip(project());
 for(const field of ['positionFeedback','reversible','synchronized','overrun']){
  const data=JSON.parse(serializeProject(project()));delete data.machine.tapping[field];
  assert.throws(()=>parseProject(JSON.stringify(data)));
 }
 for(const patch of [{tapKind:'mill'},{tool:'drill'},{threadPitch:0},{tapLeadLength:15},{pilotDiameter:6}]){
  const state=fresh();Object.assign(state.operations[0].parameters,patch);
  assert.throws(()=>serializeProject(state));
 }
 for(const mutate of [state=>delete state.machine.tapping,
  state=>state.postProcessor='mach3',state=>state.machine.axes.z.maxFeed=300,
  state=>state.operations[0].parameters.feed=999,state=>state.operations[0].parameters.blankConfirmed=false,
  state=>state.operations[0].parameters.drillPilotDepth=9.5]){
  const state=fresh();mutate(state);assert.throws(()=>solve(roundtrip(state)));
 }
 const result=solve(fresh());result.tapping.machine.tapping.overrun=.9;
 assert.throws(()=>exportTap(result),/Recalcule/);
});

test('system settings transfer preserves machine, tap and RPM-only preset independently of project snapshots',()=>{
 const state=roundtrip(project()),[tool]=state.tools;
 const store=new Map(),storage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)};
 const preset={...defaultPresetForTool(tool,'steel'),rpm:200,operations:{tap:{rpm:200}},needsReview:false,reviewReason:''};
 const raw=serializeAppSettings({...captureAppSettings(storage),machines:[machine],tools:[tool],presets:[preset]});
 importAppSettings(storage,raw);
 assert.deepEqual(readMachineLibrary(storage),[state.machine]);assert.deepEqual(readToolLibrary(storage),[tool]);
 assert.deepEqual(presetProposal(readPresetLibrary(storage)[0],state.operations[0].parameters).changes,{rpm:200});
 const damaged=JSON.parse(raw);damaged.machines[0].tapping.overrun=0;
 assert.throws(()=>importAppSettings(storage,JSON.stringify(damaged)));
 assert.deepEqual(readMachineLibrary(storage),[state.machine]);assert.equal(solve(state).p.rpm,315);
});

test('rotating or replacing a STEP model revokes pilot confirmation and revalidates linked centers',async()=>{
 const occt=await initializeOCCT();
 function revision(name){
  const data=readFileSync(new URL('../../fixtures/'+name+'.step',import.meta.url));
  const part=occt.ReadStepFile(data,{linearUnit:'millimeter',linearDeflectionType:'absolute_value',linearDeflection:CAD_TOLERANCE_MM,angularDeflection:.25});
  const {model,translationMM}=convertCADMesh(part,{cadTessellationToleranceMM:CAD_TOLERANCE_MM});
  return {model,source:{key:'fixture',name:name+'.step',lastModified:0,format:'step',size:data.length,step:encodeSTEPSource(Uint8Array.from(data).buffer,translationMM)}};
 }
 const {model,source}=revision('closed-profile-hole');
 const profile=stepProfilesForModel(source,model,model).find(p=>p.circle&&p.z===0);
 const state={...project(),originalModel:model,modelName:source.name,source};
 const manual={kind:'manual',xy:[7,8]},p=state.operations[0].parameters;
 p.limitBottomOffset=-3;p.drillPilotDepth=4;
 p.drillHoles=[drillHoleFromProfile('step',profile),manual];
 const rotated=rotateOperationRegions(model,rotateModel(model,[0,0,90]),p);
 assert.equal(rotated.keptCount,2);assert.equal(rotated.parameters.blankConfirmed,false);
 const tilted=rotateOperationRegions(model,rotateModel(model,[90,0,0]),p);
 assert.equal(tilted.needsAreaReview,true);assert.equal(tilted.lostCount,2);
 const original=roundtrip(state);
 for(const suffix of ['edited','removed']){
  const next=revision('closed-profile-hole-'+suffix);
  const updated=roundtrip(updateConfigurationCAD(original,null,next.model,next.source));
  for(const item of [updated.draft,updated.operations[0]]){
   assert.equal(item.needsAreaReview,true);
   assert.equal(item.parameters.blankConfirmed,false);
   assert.deepEqual(item.parameters.drillHoles.at(-1),manual);
   assert.equal(item.parameters.drillHoles.length,suffix==='removed'?1:2);
  }
  assert.throws(()=>solve(updated),/pré-furo/);
 }
});
