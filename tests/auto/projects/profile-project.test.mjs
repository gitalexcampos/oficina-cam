import assert from 'node:assert/strict';
import {serializeProject,parseProject} from '../../../src/projects/project.js';
import {generate,gcode} from '../../../src/cam/engine.js';
import {defaultLibraryTools,defaultToolForOperation} from '../../../src/tools/tool-library.js';
import {operationNames} from '../../../src/postprocessors/program.js';
import {PRESET_LIBRARY_KEY,PRESET_T3_DEFAULTS_KEY,presetOperationsForTool,defaultPresetForTool,parsePresetLibrary,serializePresetLibrary,syncToolPresets,presetProposal,savePreset} from '../../../src/tools/preset-library.js';

const model={size:[10,8,2],triangles:[[0,0,-2,10,0,0,10,8,0],[0,0,-2,10,8,0,0,8,-2]]};
const parameters={operation:'profile2d',tool:'flat',diameter:4,flute:15,reach:40,flutes:2,feed:1800,plunge:300,rpm:15000,step:1,depth:1,safe:10,resolution:.5,meshMode:'adaptive',meshTolerance:.05,pathControl:'continuous',direction:'x',allowance:0,top:0,bottomMargin:0,marginX:3,marginY:3,areaMode:'silhouette',profilePassMode:'multiple',profileWidth:2,profileRampAngle:2,profileTabs:true,profileTabShape:'rectangular',profileTabWidth:4,profileTabHeight:1,profileTabPosition:'manual',profileTabSpacing:32,profileTabCount:4,profileTabPoints:[[0,4],[10,4]]};
const state={name:'Perfil com guias',modelName:'Modelo.stl',originalModel:model,setup:{marginX:3,marginY:3,bottomMargin:0,top:0},draft:{parameters:{...parameters,profileTabShape:'triangular',profileTabPoints:[[5,0]],profileWidth:null},name:'Em edição',toolNumber:1,editingId:null},operations:[{id:1,name:'Perfil exterior',toolNumber:1,parameters},{id:2,name:'Sem guias',toolNumber:1,parameters:{...parameters,profilePassMode:'single',profileTabs:false,profileTabPosition:'count',profileTabCount:6,profileTabPoints:[]}}],tools:defaultLibraryTools()};
const raw=serializeProject(state),opened=parseProject(raw);
assert.equal(operationNames.profile2d,'Contorno 2D');
assert.equal(defaultToolForOperation(defaultLibraryTools(),'profile2d').toolNumber,1);
assert.deepEqual(opened.operations[0].parameters,parameters,'every profile parameter survives save/open without being applied from a library');
assert.equal(opened.draft.parameters.profileWidth,null,'an unfinished numeric draft remains unfinished');
assert.deepEqual(opened.draft.parameters.profileTabPoints,[[5,0]]);
assert.equal(opened.operations[1].parameters.profileTabs,false);
assert.equal(opened.operations[1].parameters.profilePassMode,'single');
assert.equal(opened.operations[0].parameters.silhouetteSide,undefined,'legacy projects retain their unspecified side for the strategy default');
// Saved operations and the in-progress editor have distinct ramp snapshots.
{
 const settings={...parameters,profilePassMode:'continuous',profileRampStep:.25,profileRampFeed:875,profileFinishTurns:2,profileRampAngle:1.5};
 const edited={...settings,profileRampStep:.125,profileRampFeed:null,profileFinishTurns:3};
 const project={...state,draft:{...state.draft,parameters:edited,editingId:1,editingDirty:true},operations:[{...state.operations[0],parameters:settings},state.operations[1]]};
 const restored=parseProject(serializeProject(project));
 assert.deepEqual(restored.operations[0].parameters,settings);
 const originalNC=gcode(generate(model,settings));
 assert.equal(gcode(generate(restored.originalModel,restored.operations[0].parameters)),originalNC,'saved ramp regenerates exactly the same code');
 assert.equal(restored.draft.editingId,1);
 assert.equal(restored.draft.editingDirty,true);
 assert.deepEqual(restored.draft.parameters,edited);
 assert.deepEqual(restored.operations[1].parameters,state.operations[1].parameters);
 restored.draft.parameters.profileRampFeed=620;
 restored.operations[0].parameters={...restored.draft.parameters};
 const reopened=parseProject(serializeProject(restored));
 assert.deepEqual(reopened.operations[0].parameters,{...edited,profileRampFeed:620});
 assert.notEqual(gcode(generate(reopened.originalModel,reopened.operations[0].parameters)),originalNC,'the edited ramp replaces the saved settings');
}
for(const operation of ['profile2d','contours2d'])for(const silhouetteSide of ['inside','outside']){
 const copy=JSON.parse(raw);copy.operations[0].parameters.operation=operation;copy.operations[0].parameters.silhouetteSide=silhouetteSide;copy.draft.parameters.operation=operation;copy.draft.parameters.silhouetteSide=silhouetteSide;
 const result=parseProject(serializeProject(parseProject(JSON.stringify(copy))));assert.equal(result.operations[0].parameters.silhouetteSide,silhouetteSide);assert.equal(result.draft.parameters.silhouetteSide,silhouetteSide);assert.equal(result.operations[1].parameters.silhouetteSide,undefined,'another operation is not rewritten');
}
for(const silhouetteSide of ['holes','',null,1]){const copy=JSON.parse(raw);copy.operations[0].parameters.silhouetteSide=silhouetteSide;assert.throws(()=>parseProject(JSON.stringify(copy)),/silhouetteSide.*inválido/);}
opened.operations[0].parameters.profileTabPoints[0][0]=123;
assert.deepEqual(state.operations[0].parameters.profileTabPoints,[[0,4],[10,4]],'manual positions are not shared with the original or another operation');
assert.deepEqual(opened.draft.parameters.profileTabPoints,[[5,0]]);
assert.deepEqual(opened.operations[1].parameters.profileTabPoints,[]);
for(const [key,value] of [['profileTabs',1],['profilePassMode','other'],['profileRampFeed','720'],['profileRampStep',false],['profileFinishTurns',{}],['profileTabShape','other'],['profileTabPosition','other'],['profileTabPoints',null],['profileTabPoints',[[0,1,2]]],['profileTabPoints',[[0,null]]],['profileTabPoints',[[0,'1']]],['profileTabPoints',Array.from({length:2001},()=>[0,0])]]){
 const document=JSON.parse(raw);document.operations[0].parameters[key]=value;
 assert.throws(()=>parseProject(JSON.stringify(document)),/inválid/,'malformed profile field '+key);
}

const tools=defaultLibraryTools(),flat=tools[0],initial=defaultPresetForTool(flat,'softwood');
assert.equal(Object.keys(initial.operations).length,6);
assert.deepEqual(Object.keys(initial.operations),presetOperationsForTool('flat'));
const oldPreset=structuredClone(initial);delete oldPreset.operations.profile2d;
oldPreset.operations.contours2d={stepPercent:17,depthPercent:120,feed:2100,plunge:240,rpm:17000};
oldPreset.operations.parallel.feed=1600;oldPreset.name='Ajustes próprios';oldPreset.notes='Preservar';
const legacy=JSON.stringify({format:'oficina-cam-tool-material-presets',version:2,presets:[oldPreset]});
const values=new Map([[PRESET_LIBRARY_KEY,legacy],[PRESET_T3_DEFAULTS_KEY,'[]']]);
const storage={getItem:key=>values.get(key)??null,setItem:(key,value)=>values.set(key,value)};
const migrated=syncToolPresets(storage,[flat]),profile=migrated.find(record=>record.id===oldPreset.id);
assert.equal(JSON.parse(storage.getItem(PRESET_LIBRARY_KEY)).version,3);
assert.deepEqual(profile.operations.profile2d,oldPreset.operations.contours2d,'old external profile starts from the existing contour recipe');
for(const [operation,settings] of Object.entries(oldPreset.operations))assert.deepEqual(profile.operations[operation],settings,'migration preserves '+operation);
assert.equal(profile.name,oldPreset.name);assert.equal(profile.notes,oldPreset.notes);
assert.notEqual(profile.operations.profile2d,profile.operations.contours2d);
const stable=storage.getItem(PRESET_LIBRARY_KEY);syncToolPresets(storage,[flat]);assert.equal(storage.getItem(PRESET_LIBRARY_KEY),stable,'migration is written only once');
const edited={...profile,operations:{...profile.operations,profile2d:{...profile.operations.profile2d,feed:2200}}};
savePreset(storage,edited,profile.id);const afterSave=storage.getItem(PRESET_LIBRARY_KEY);syncToolPresets(storage,[flat]);assert.equal(storage.getItem(PRESET_LIBRARY_KEY),afterSave);
const restored=parsePresetLibrary(serializePresetLibrary([edited]))[0];
assert.deepEqual(restored.operations.profile2d,edited.operations.profile2d);
assert.equal(restored.operations.contours2d.feed,2100,'editing the new profile never changes the existing contour operation');
const proposal=presetProposal(restored,{...parameters,libraryToolId:flat.id},{tools:[flat]});
assert.equal(proposal.blocked,undefined);
assert.deepEqual(proposal.changes,{feed:2200,rpm:17000,plunge:240,step:.68,depth:4.8});
assert.equal(Object.hasOwn(proposal.changes,'profileRampAngle'),false,'presets cannot rewrite entry geometry or holding tabs');
const corrupted=JSON.parse(serializePresetLibrary([edited]));delete corrupted.presets[0].operations.profile2d;
assert.throws(()=>parsePresetLibrary(JSON.stringify(corrupted)),/inválido/,'version 3 does not silently repair an incomplete saved profile');
const brokenLegacy=JSON.parse(legacy);delete brokenLegacy.presets[0].operations.parallel;
assert.throws(()=>parsePresetLibrary(JSON.stringify(brokenLegacy)),/inválido/,'migration only seeds the newly introduced strategy');
const denied={getItem:key=>key===PRESET_LIBRARY_KEY?legacy:'[]',setItem(){throw Error('Quota');}};
assert.throws(()=>syncToolPresets(denied,[flat]),/Quota/);
assert.equal(denied.getItem(PRESET_LIBRARY_KEY),legacy,'failed persistence cannot replace the previous library');
console.log('PASS: external-profile project settings and independent manual tabs roundtrip, malformed input rejection, T1 default, six preset strategies, v2-to-v3 recipe migration, isolated edits and current-profile application.');
