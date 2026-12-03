import assert from 'node:assert/strict';
import {getToolMaterialDefaults,materialPresetChanges} from './dist/material-presets.js';
import {defaultLibraryTools} from './dist/tool-library.js';
import {PRESET_LIBRARY_KEY,validatePreset,readPresetLibrary,savePreset,serializePresetLibrary,parsePresetLibrary,importPresetLibrary,defaultPresetForTool,syncToolPresets,presetReferenceCutter,getPresetForTool,presetCompatible,presetProposal} from './dist/preset-library.js';

function memory(){const data=new Map();return {getItem:key=>data.get(key)??null,setItem:(key,value)=>data.set(key,value)};}
function freeze(value){if(value&&typeof value==='object'){Object.freeze(value);for(const child of Object.values(value))freeze(child);}return value;}
const tools=defaultLibraryTools(),materials=['softwood','plywood','hardwood','aluminum'];
const storage=memory(),records=syncToolPresets(storage,tools),flat=getPresetForTool(records,tools[0].id,'hardwood'),cone=getPresetForTool(records,tools[2].id,'softwood');
const target=(record,operation='adaptive3d')=>({...record.referenceCutter,libraryToolId:record.toolId,operation,feed:321,rpm:12345,plunge:99,step:.123,depth:1,adaptiveLoad:.5,adaptiveFineStep:1,adaptiveHelixDiameter:2,adaptiveRampAngle:3,safe:40,allowance:.2,areaMode:'faces',areaFaces:[2,8],toolNumber:15});

// Every registered cutter receives exactly four material recipes, independent
// of operation. Missing manufacturer data stays visible but never applicable.
assert.equal(records.length,12);assert.equal(new Set(records.map(item=>item.id)).size,12);
assert.equal(new Set(records.map(item=>item.toolId+':'+item.material)).size,12);
assert.equal(records.filter(item=>item.needsReview).length,1);
for(const tool of tools)for(const material of materials){
 const record=getPresetForTool(records,tool.id,material),reference=getToolMaterialDefaults(material,tool);
 assert.ok(record);assert.equal(record.depthPercent,150);assert.equal(record.stepPercent,25);assert.equal(Object.hasOwn(record,'operation'),false);
 for(const key of ['feed','rpm','plunge'])assert.equal(record[key],reference[key]);
 assert.deepEqual(record.referenceCutter,presetReferenceCutter(tool));
 assert.equal(record.needsReview,!!reference.blocked);
 if(record.needsReview){assert.equal(record.feed,null);assert.equal(record.rpm,null);assert.equal(record.plunge,null);assert.ok(record.reviewReason);assert.ok(presetProposal(record,target(record,'parallel'),{tools}).blocked);}
 else{assert.ok(record.feed<=3000&&record.rpm<=24000&&record.plunge<=3000);assert.deepEqual(presetCompatible(record,target(record,'parallel'),{tools}),{compatible:true,reason:''});}
}
assert.deepEqual(defaultLibraryTools(),tools,'creating recipes does not edit registered tool defaults');
const originalRaw=storage.getItem(PRESET_LIBRARY_KEY);syncToolPresets(storage,tools);assert.equal(storage.getItem(PRESET_LIBRARY_KEY),originalRaw,'unchanged sync does not rewrite storage');
const extraTool={...tools[0],id:'custom-6',toolNumber:9,name:'Reta6',diameter:6};
const expanded=syncToolPresets(storage,[...tools,extraTool]);assert.equal(expanded.length,16);assert.deepEqual(expanded.slice(0,12),records);

// Editing is explicit and limited to the recipe; an update to one material
// does not change another material, a cutter or a previously held copy.
const edited=savePreset(storage,{...flat,name:' Meu ajuste ',feed:2222,stepPercent:30,depthPercent:125},flat.id);
assert.equal(edited.name,'Meu ajuste');assert.equal(edited.feed,2222);assert.equal(flat.feed,1920);
const editedRaw=storage.getItem(PRESET_LIBRARY_KEY);syncToolPresets(storage,[...tools,extraTool]);assert.equal(storage.getItem(PRESET_LIBRARY_KEY),editedRaw);
const independent=readPresetLibrary(storage);independent[0].feed=1;assert.notEqual(readPresetLibrary(storage)[0].feed,1);
assert.throws(()=>savePreset(storage,edited),/Já existe/);
assert.throws(()=>savePreset(storage,{...edited,id:'different'},edited.id),/identificador/);
assert.throws(()=>savePreset(storage,{...edited,material:'plywood'},edited.id),/material/);
assert.throws(()=>savePreset(storage,{...edited,toolId:tools[1].id},edited.id),/ferramenta/);
assert.throws(()=>savePreset(storage,edited,'missing'),/não existe/);

// Geometry edits retain the user's values, but require a deliberate review of
// their reference. Neither previewing nor importing clears that requirement.
const changedTools=tools.map((tool,index)=>index===0?{...tool,diameter:5}:tool);
const flagged=syncToolPresets(storage,changedTools),pending=getPresetForTool(flagged,flat.toolId,flat.material);
assert.equal(pending.needsReview,true);assert.equal(pending.feed,2222);assert.equal(pending.stepPercent,30);assert.equal(pending.depthPercent,125);assert.equal(pending.referenceCutter.diameter,4);
assert.equal(flagged.filter(record=>record.toolId===flat.toolId&&record.needsReview).length,4);
const pendingRaw=storage.getItem(PRESET_LIBRARY_KEY);syncToolPresets(storage,changedTools);assert.equal(storage.getItem(PRESET_LIBRARY_KEY),pendingRaw);
assert.ok(presetProposal(pending,{...target(pending),diameter:5},{tools:changedTools}).blocked);
const reviewed=savePreset(storage,{...pending,referenceCutter:presetReferenceCutter(changedTools[0])},pending.id);
assert.equal(reviewed.needsReview,false);assert.equal(reviewed.reviewReason,'');assert.equal(reviewed.feed,2222);
assert.equal(presetCompatible(reviewed,{...target(reviewed),diameter:5},{tools:changedTools}).compatible,true);
const unknown=getPresetForTool(records,tools[2].id,'aluminum'),manualStore=memory();
const held=savePreset(manualStore,unknown);assert.equal(held.needsReview,true);assert.equal(held.feed,null);
const manual=savePreset(manualStore,{...held,feed:450,rpm:15000,plunge:80},held.id);assert.equal(manual.needsReview,false);
assert.equal(presetCompatible(manual,target(manual,'parallel'),{tools}).compatible,true,'explicit manufacturer/user rates can complete an unsupported automatic reference');

// One stored tool recipe maps to each applicable strategy at application time.
// There are no stored Z limits, geometry changes, helix or ramp overrides.
const allowed={face:['feed','rpm','plunge','step'],rough:['feed','rpm','plunge','step','depth'],adaptive3d:['feed','rpm','plunge','adaptiveLoad','depth'],contours2d:['feed','rpm','plunge','step'],parallel:['feed','rpm','plunge','step']};
for(const operation of Object.keys(allowed)){
 const p=target(flat,operation),before=structuredClone(p);freeze(p);freeze(flat);
 const proposal=presetProposal(flat,p,{tools});assert.equal(proposal.blocked,undefined);
 assert.deepEqual(Object.keys(proposal.changes).sort(),allowed[operation].sort());
 assert.deepEqual(proposal.changes,materialPresetChanges(flat,p).changes);
 assert.equal(proposal.changes[operation==='adaptive3d'?'adaptiveLoad':'step'],1);
 if(['rough','adaptive3d'].includes(operation))assert.equal(proposal.changes.depth,6);else assert.equal(Object.hasOwn(proposal.changes,'depth'),false);
 assert.deepEqual(p,before);assert.equal(proposal.metrics.chipLoad,flat.feed/(flat.rpm*flat.referenceCutter.flutes));
 for(const key of ['tool','diameter','flutes','flute','reach','taperAngle','toolNumber','safe','allowance','top','bottom','areaFaces','areaMode','meshMode','resolution','pathControl','adaptiveHelixDiameter','adaptiveRampAngle'])assert.equal(Object.hasOwn(proposal.changes,key),false);
 proposal.changes.feed=1;assert.notEqual(flat.feed,1);
}
const shortTool={...tools[0],flute:1,reach:2},short=defaultPresetForTool(shortTool,'softwood'),shortTarget={...target(short),adaptiveFineStep:2};
const capped=presetProposal(short,shortTarget,{tools:[shortTool]});assert.equal(capped.changes.depth,1);assert.equal(capped.changes.adaptiveFineStep,1);assert.match(capped.notes.join(' '),/limitad|corte útil/);
const finishCone=presetProposal(cone,target(cone,'parallel'),{tools});assert.equal(finishCone.changes.step,.25,'cone stepover uses its 1mm tip');assert.equal(Object.hasOwn(finishCone.changes,'depth'),false);
for(const operation of ['face','contours2d','adaptive3d'])assert.ok(presetProposal(cone,target(cone,operation),{tools}).blocked);

// A physical mismatch or a missing local link is not repaired by silently
// changing the cutter or scaling saved feed rates during selection.
for(const patch of [{libraryToolId:'other'},{tool:'ball'},{diameter:6},{flutes:3},{flute:10},{reach:41},{flutes:null},{diameter:NaN},{reach:10},{operation:'constructor'}]){
 const p={...target(flat),...patch},before=structuredClone(p);freeze(p);const compatibility=presetCompatible(flat,p,{tools});assert.equal(compatibility.compatible,false);assert.ok(compatibility.reason);
 assert.deepEqual(presetProposal(flat,p,{tools}),{blocked:compatibility.reason,changes:{}});assert.deepEqual(p,before);
}
assert.equal(presetCompatible(flat,target(flat),{tools:[]}).compatible,false);
assert.equal(presetCompatible(flat,target(flat),{tools:changedTools}).compatible,false);
const legacyTarget={...target(flat)};delete legacyTarget.libraryToolId;delete legacyTarget.flutes;assert.equal(presetCompatible(flat,legacyTarget,{tools}).compatible,true,'a physically matching legacy operation can use the local tool recipe');
assert.equal(presetCompatible(cone,{...target(cone,'parallel'),taperAngle:5},{tools}).compatible,false);

// Import/export preserves edits and pending review without applying anything.
// Conflicting IDs or tool/material pairs reject the complete import atomically.
const backup=serializePresetLibrary(readPresetLibrary(storage)),destination=memory();
assert.deepEqual(parsePresetLibrary('\uFEFF'+backup),readPresetLibrary(storage));
assert.deepEqual(importPresetLibrary(destination,backup),{added:16,updated:0,skipped:0});assert.deepEqual(importPresetLibrary(destination,backup),{added:0,updated:0,skipped:16});
assert.equal(getPresetForTool(readPresetLibrary(destination),tools[0].id,'softwood').needsReview,true);
const original=destination.getItem(PRESET_LIBRARY_KEY),laterConflict=serializePresetLibrary([{...reviewed,id:'brand-new',toolId:'brand-new-tool'}, {...reviewed,feed:2000}]);
assert.throws(()=>importPresetLibrary(destination,laterConflict),/Nenhum preset/);assert.equal(destination.getItem(PRESET_LIBRARY_KEY),original);
const pairConflict=serializePresetLibrary([{...reviewed,id:'different-id',feed:1999}]);assert.throws(()=>importPresetLibrary(destination,pairConflict),/Nenhum preset/);assert.equal(destination.getItem(PRESET_LIBRARY_KEY),original);
// A fresh computer may seed reference records before a backup is restored.
// Explicit replacement imports the edited values, preserving its local IDs.
const newComputer=memory();syncToolPresets(newComputer,tools);
const restore=serializePresetLibrary([{...flat,id:'backup-different-id',feed:2444,stepPercent:33},{...flat,id:'orphan-backup',toolId:'not-installed-yet',feed:1999}]);
assert.throws(()=>importPresetLibrary(newComputer,restore),/Nenhum preset/);
assert.deepEqual(importPresetLibrary(newComputer,restore,{replaceExisting:true}),{added:1,updated:1,skipped:0});
const restored=getPresetForTool(readPresetLibrary(newComputer),flat.toolId,flat.material);
assert.equal(restored.id,flat.id);assert.equal(restored.feed,2444);assert.equal(restored.stepPercent,33);
assert.equal(getPresetForTool(readPresetLibrary(newComputer),'not-installed-yet',flat.material).feed,1999);
assert.deepEqual(importPresetLibrary(newComputer,restore,{replaceExisting:true}),{added:0,updated:0,skipped:2});
const restoreBefore=newComputer.getItem(PRESET_LIBRARY_KEY);
const lateIdentityConflict=serializePresetLibrary([{...restored,id:'earlier-update',feed:2555},{...cone,id:flat.id,material:'aluminum'}]);
assert.throws(()=>importPresetLibrary(newComputer,lateIdentityConflict,{replaceExisting:true}),/outra ferramenta ou material/);
assert.equal(newComputer.getItem(PRESET_LIBRARY_KEY),restoreBefore,'a later identity collision rolls back all replacements');
assert.throws(()=>importPresetLibrary(newComputer,restore,{replaceExisting:'yes'}),/substituição/);
assert.throws(()=>serializePresetLibrary([reviewed,{...reviewed,id:'different-id'}]),/apenas um/);
assert.throws(()=>serializePresetLibrary([reviewed,reviewed]),/repetidos/);

// Validate machine caps, all percentages, identity, snapshot and payload shape.
for(const patch of [{id:'<script>'},{toolId:''},{name:''},{name:'x'.repeat(121)},{notes:null},{material:'__proto__'},{operation:'parallel'},{changes:{feed:1}},{needsReview:'yes'},{reviewReason:9}])assert.throws(()=>validatePreset({...flat,...patch}));
for(const key of ['feed','rpm','plunge','stepPercent','depthPercent'])for(const value of [0,-1,null,NaN,Infinity,'1'])assert.throws(()=>validatePreset({...flat,[key]:value}));
for(const patch of [{feed:3001},{rpm:24001},{plunge:3001},{stepPercent:80.001},{depthPercent:1001}])assert.throws(()=>validatePreset({...flat,...patch}));
for(const key of ['feed','rpm','plunge'])assert.equal(validatePreset({...flat,needsReview:true,[key]:null})[key],null);
for(const flutes of [null,0,1.5,13,'2'])assert.throws(()=>validatePreset({...flat,referenceCutter:{...flat.referenceCutter,flutes}}));
assert.throws(()=>validatePreset({...flat,referenceCutter:{...flat.referenceCutter,reach:10}}));
assert.throws(()=>validatePreset({...cone,referenceCutter:{...cone.referenceCutter,flute:.1}}));
assert.throws(()=>validatePreset({...flat,referenceCutter:{...flat.referenceCutter,allowance:1}}));
const doc=JSON.parse(backup);
for(const raw of ['{','[]',JSON.stringify({...doc,format:'other'}),JSON.stringify({...doc,version:2})]){assert.throws(()=>parsePresetLibrary(raw));assert.throws(()=>importPresetLibrary(destination,raw));assert.equal(destination.getItem(PRESET_LIBRARY_KEY),original);}
assert.throws(()=>parsePresetLibrary(' '.repeat(20*1024*1024+1)),/20 MB/);
const broken=memory();broken.setItem(PRESET_LIBRARY_KEY,'broken');assert.throws(()=>syncToolPresets(broken,tools),/JSON/);assert.equal(broken.getItem(PRESET_LIBRARY_KEY),'broken');
assert.throws(()=>readPresetLibrary({getItem(){throw Error('SecurityError');}}),/Security/);
const quota={getItem:destination.getItem,setItem(){throw Error('QuotaExceededError');}};assert.throws(()=>savePreset(quota,{...reviewed,feed:1234},reviewed.id),/Quota/);assert.equal(destination.getItem(PRESET_LIBRARY_KEY),original);
const denied=memory();assert.throws(()=>syncToolPresets({getItem:denied.getItem,setItem(){throw Error('Quota');}},tools),/Quota/);assert.equal(denied.getItem(PRESET_LIBRARY_KEY),null);
assert.throws(()=>syncToolPresets(destination,[...tools,tools[0]]),/repetido/);assert.equal(destination.getItem(PRESET_LIBRARY_KEY),original,'sync validates all tools before committing any new records');

console.log('Tool material preset library: four records per cutter, editable percentages/rates, explicit review, persistent isolation, atomic imports, machine caps and operation-time mapping OK.');
