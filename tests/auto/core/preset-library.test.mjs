import assert from 'node:assert/strict';
import {getToolMaterialDefaults,materialPresetChanges} from '../../../src/tools/material-presets.js';
import {defaultLibraryTools,defaultDrillingTools} from '../../../src/tools/tool-library.js';
import {PRESET_LIBRARY_KEY,PRESET_T3_DEFAULTS_KEY,presetOperationsForTool,presetOperationSettings,validatePreset,readPresetLibrary,savePreset,serializePresetLibrary,parsePresetLibrary,importPresetLibrary,defaultPresetForTool,syncToolPresets,presetReferenceCutter,getPresetForTool,presetCompatible,presetProposal} from '../../../src/tools/preset-library.js';

function memory(){const data=new Map();return {getItem:key=>data.get(key)??null,setItem:(key,value)=>data.set(key,value)};}
function freeze(value){if(value&&typeof value==='object'){Object.freeze(value);for(const child of Object.values(value))freeze(child);}return value;}
const settingKeys=['stepPercent','depthPercent','feed','plunge','rpm'];
function uniform(record,patch){const values=Object.fromEntries(settingKeys.filter(key=>Object.hasOwn(patch,key)).map(key=>[key,patch[key]]));return {...record,...patch,operations:Object.fromEntries(Object.entries(record.operations).map(([operation,settings])=>[operation,{...settings,...values}]))};}
const tools=defaultLibraryTools(),materials=['softwood','plywood','hardwood','aluminum','graphite'];
const storage=memory(),records=syncToolPresets(storage,tools),flat=getPresetForTool(records,tools[0].id,'hardwood'),cone=getPresetForTool(records,tools[2].id,'softwood');
const target=(record,operation='adaptive3d')=>({...record.referenceCutter,libraryToolId:record.toolId,operation,feed:321,rpm:12345,plunge:99,step:.123,depth:1,adaptiveLoad:.5,adaptiveFineStep:1,adaptiveHelixDiameter:2,adaptiveRampAngle:3,safe:40,allowance:.2,areaMode:'faces',areaFaces:[2,8],toolNumber:15});

// Every registered cutter receives exactly five material recipes, independent
// of operation. Missing manufacturer data stays visible but never applicable.
assert.equal(records.length,15);assert.equal(new Set(records.map(item=>item.id)).size,15);
assert.equal(new Set(records.map(item=>item.toolId+':'+item.material)).size,15);
assert.equal(records.filter(item=>item.needsReview).length,0);
for(const tool of tools)for(const material of materials){
 const record=getPresetForTool(records,tool.id,material),reference=tool.toolNumber===3?{feed:1800,plunge:333,rpm:18000}:getToolMaterialDefaults(material,tool);
 assert.ok(record);assert.equal(record.depthPercent,150);assert.equal(record.stepPercent,25);assert.equal(Object.hasOwn(record,'operation'),false);
 for(const key of ['feed','rpm','plunge'])assert.equal(record[key],reference[key]);
 assert.deepEqual(record.referenceCutter,presetReferenceCutter(tool));
 assert.equal(record.needsReview,!!reference.blocked||!!reference.needsReview);
 if(record.needsReview){if(reference.blocked){assert.equal(record.feed,null);assert.equal(record.rpm,null);assert.equal(record.plunge,null);}else assert.ok(record.feed>0&&record.rpm>0&&record.plunge>0);assert.ok(record.reviewReason);assert.ok(presetProposal(record,target(record,'parallel'),{tools}).blocked);}
 else{assert.ok(record.feed<=3000&&record.rpm<=24000&&record.plunge<=3000);assert.deepEqual(presetCompatible(record,target(record,'parallel'),{tools}),{compatible:true,reason:''});}
}
assert.deepEqual(defaultLibraryTools(),tools,'creating recipes does not edit registered tool defaults');
const originalRaw=storage.getItem(PRESET_LIBRARY_KEY);syncToolPresets(storage,tools);assert.equal(storage.getItem(PRESET_LIBRARY_KEY),originalRaw,'unchanged sync does not rewrite storage');
const extraTool={...tools[0],id:'custom-6',toolNumber:9,name:'Reta6',diameter:6};
const expanded=syncToolPresets(storage,[...tools,extraTool]);assert.equal(expanded.length,20);assert.deepEqual(expanded.slice(0,15),records);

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
assert.equal(flagged.filter(record=>record.toolId===flat.toolId&&record.needsReview).length,5);
const pendingRaw=storage.getItem(PRESET_LIBRARY_KEY);syncToolPresets(storage,changedTools);assert.equal(storage.getItem(PRESET_LIBRARY_KEY),pendingRaw);
assert.ok(presetProposal(pending,{...target(pending),diameter:5},{tools:changedTools}).blocked);
const reviewed=savePreset(storage,{...pending,referenceCutter:presetReferenceCutter(changedTools[0])},pending.id);
assert.equal(reviewed.needsReview,false);assert.equal(reviewed.reviewReason,'');assert.equal(reviewed.feed,2222);
assert.equal(presetCompatible(reviewed,{...target(reviewed),diameter:5},{tools:changedTools}).compatible,true);
const unknown=defaultPresetForTool({...tools[2],toolNumber:8},'aluminum'),manualStore=memory();
const held=savePreset(manualStore,unknown);assert.equal(held.needsReview,true);assert.equal(held.feed,null);
const manual=savePreset(manualStore,uniform(held,{feed:450,rpm:15000,plunge:80}),held.id);assert.equal(manual.needsReview,false);
assert.equal(presetCompatible(manual,target(manual,'parallel'),{tools}).compatible,true,'explicit manufacturer/user rates can complete an unsupported automatic reference');

// One stored tool recipe maps to each applicable strategy at application time.
// There are no stored Z limits, geometry changes, helix or ramp overrides.
const allowed={face:['feed','rpm','plunge','step'],rough:['feed','rpm','plunge','step','depth'],adaptive3d:['feed','rpm','plunge','adaptiveLoad','depth'],contours2d:['feed','rpm','plunge','step'],profile2d:['feed','rpm','plunge','step','depth'],parallel:['feed','rpm','plunge','step']};
for(const operation of Object.keys(allowed)){
 const p=target(flat,operation),before=structuredClone(p);freeze(p);freeze(flat);
 const proposal=presetProposal(flat,p,{tools});assert.equal(proposal.blocked,undefined);
 assert.deepEqual(Object.keys(proposal.changes).sort(),allowed[operation].sort());
 assert.deepEqual(proposal.changes,materialPresetChanges(flat,p).changes);
 assert.equal(proposal.changes[operation==='adaptive3d'?'adaptiveLoad':'step'],1);
 if(['rough','adaptive3d','profile2d'].includes(operation))assert.equal(proposal.changes.depth,6);else assert.equal(Object.hasOwn(proposal.changes,'depth'),false);
 assert.deepEqual(p,before);assert.equal(proposal.metrics.chipLoad,flat.feed/(flat.rpm*flat.referenceCutter.flutes));
 for(const key of ['tool','diameter','flutes','flute','reach','taperAngle','toolNumber','safe','allowance','top','bottom','areaFaces','areaMode','meshMode','resolution','pathControl','adaptiveHelixDiameter','adaptiveRampAngle'])assert.equal(Object.hasOwn(proposal.changes,key),false);
 proposal.changes.feed=1;assert.notEqual(flat.feed,1);
}
const shortTool={...tools[0],flute:1,reach:2},short=defaultPresetForTool(shortTool,'softwood'),shortTarget={...target(short),adaptiveFineStep:2};
const capped=presetProposal(short,shortTarget,{tools:[shortTool]});assert.equal(capped.changes.depth,1);assert.equal(capped.changes.adaptiveFineStep,1);assert.match(capped.notes.join(' '),/limitad|corte útil/);
const finishCone=presetProposal(cone,target(cone,'parallel'),{tools});assert.equal(finishCone.changes.step,.25,'cone stepover uses its 1mm tip');assert.equal(Object.hasOwn(finishCone.changes,'depth'),false);
for(const operation of ['face','contours2d','profile2d','adaptive3d'])assert.ok(presetProposal(cone,target(cone,operation),{tools}).blocked);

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
assert.deepEqual(importPresetLibrary(destination,backup),{added:20,updated:0,skipped:0});assert.deepEqual(importPresetLibrary(destination,backup),{added:0,updated:0,skipped:20});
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
for(const raw of ['{','[]',JSON.stringify({...doc,format:'other'}),JSON.stringify({...doc,version:5})]){assert.throws(()=>parsePresetLibrary(raw));assert.throws(()=>importPresetLibrary(destination,raw));assert.equal(destination.getItem(PRESET_LIBRARY_KEY),original);}
assert.throws(()=>parsePresetLibrary(' '.repeat(20*1024*1024+1)),/20 MB/);
const broken=memory();broken.setItem(PRESET_LIBRARY_KEY,'broken');assert.throws(()=>syncToolPresets(broken,tools),/JSON/);assert.equal(broken.getItem(PRESET_LIBRARY_KEY),'broken');
assert.throws(()=>readPresetLibrary({getItem(){throw Error('SecurityError');}}),/Security/);
const quota={getItem:destination.getItem,setItem(){throw Error('QuotaExceededError');}};assert.throws(()=>savePreset(quota,{...reviewed,feed:1234},reviewed.id),/Quota/);assert.equal(destination.getItem(PRESET_LIBRARY_KEY),original);
const denied=memory();assert.throws(()=>syncToolPresets({getItem:denied.getItem,setItem(){throw Error('Quota');}},tools),/Quota/);assert.equal(denied.getItem(PRESET_LIBRARY_KEY),null);
assert.throws(()=>syncToolPresets(destination,[...tools,tools[0]]),/repetido/);assert.equal(destination.getItem(PRESET_LIBRARY_KEY),original,'sync validates all tools before committing any new records');

// Upgrading an existing four-material library appends only missing graphite.
// User names, notes, rates, percentages and acknowledged review states survive.
const oldRecords=records.filter(record=>record.material!=='graphite').map((record,index)=>uniform(record,{name:'Personalizado '+index,notes:'Observação '+index,feed:1000+index,rpm:14000+index,plunge:200+index,stepPercent:10+index,depthPercent:80+index,needsReview:false,reviewReason:''}));
const migrationStore=memory();migrationStore.setItem(PRESET_LIBRARY_KEY,serializePresetLibrary(oldRecords));
migrationStore.setItem(PRESET_T3_DEFAULTS_KEY,JSON.stringify([tools[2].id]));
const migrationBefore=structuredClone(oldRecords),upgraded=syncToolPresets(migrationStore,tools);
assert.equal(upgraded.length,15);assert.deepEqual(upgraded.slice(0,12),migrationBefore,'migration never regenerates the existing four recipes');
assert.deepEqual(upgraded.slice(12).map(record=>record.material),['graphite','graphite','graphite']);
assert.deepEqual(upgraded.slice(12).map(record=>record.needsReview),[false,false,false]);
const upgradedRaw=migrationStore.getItem(PRESET_LIBRARY_KEY);syncToolPresets(migrationStore,tools);assert.equal(migrationStore.getItem(PRESET_LIBRARY_KEY),upgradedRaw);
assert.deepEqual(parsePresetLibrary(upgradedRaw),upgraded);
const graphite=getPresetForTool(upgraded,tools[0].id,'graphite');assert.equal(graphite.feed,1080);assert.equal(graphite.rpm,18000);assert.equal(graphite.reviewReason,'');
assert.equal(presetProposal(graphite,target(graphite),{tools}).blocked,undefined,'complete graphite presets apply without saving them again');
const graphiteBackup=memory();importPresetLibrary(graphiteBackup,upgradedRaw);assert.equal(getPresetForTool(readPresetLibrary(graphiteBackup),tools[0].id,'graphite').needsReview,false,'backup import preserves the valid state');
const graphiteReviewed=savePreset(migrationStore,uniform(graphite,{stepPercent:5,depthPercent:50}),graphite.id);
assert.equal(graphiteReviewed.needsReview,false);assert.equal(graphiteReviewed.reviewReason,'');
const graphiteApplied=presetProposal(graphiteReviewed,target(graphiteReviewed),{tools});assert.equal(graphiteApplied.blocked,undefined);assert.equal(graphiteApplied.changes.depth,2);assert.equal(graphiteApplied.changes.adaptiveLoad,.2);
const reviewedSync=syncToolPresets(migrationStore,tools);assert.deepEqual(getPresetForTool(reviewedSync,tools[0].id,'graphite'),graphiteReviewed,'future sync preserves reviewed graphite values');
assert.deepEqual(reviewedSync.filter(record=>record.material!=='graphite'),migrationBefore);
const graphiteManual=getPresetForTool(upgraded,tools[2].id,'graphite');assert.equal(graphiteManual.feed,1800);assert.equal(graphiteManual.rpm,18000);
const graphiteManualReady=savePreset(migrationStore,uniform(graphiteManual,{feed:360,rpm:18000,plunge:60,depthPercent:10,stepPercent:10}),graphiteManual.id);
assert.equal(presetProposal(graphiteManualReady,target(graphiteManualReady,'parallel'),{tools}).changes.step,.1,'manual confirmed cone recipe remains available');

// Remove only the historical 0.62 initial-review marker. Keep all user data,
// genuine review flags, manual/incomplete references and orphaned records.
const initial062Reason='Grafite: revise e salve este preset antes de aplicar. A indicação 55 HRC não identifica o revestimento nem valida os passos de 150%/25% para este material.';
const legacy062Records=upgraded.map((record,index)=>record.material==='graphite'&&record.referenceCutter.tool!=='tapered-ball'?{...record,name:'Meu grafite '+index,notes:'Minha anotação preservada',feed:1350+index,rpm:17000+index,plunge:120+index,depthPercent:77,stepPercent:17,needsReview:true,reviewReason:initial062Reason}:record),legacy062Store=memory();
legacy062Store.setItem(PRESET_LIBRARY_KEY,serializePresetLibrary(legacy062Records));
legacy062Store.setItem(PRESET_T3_DEFAULTS_KEY,JSON.stringify([tools[2].id]));
const unlocked062=syncToolPresets(legacy062Store,tools);
for(const previous of legacy062Records){
 const actual=unlocked062.find(record=>record.id===previous.id),unlocked=previous.material==='graphite'&&previous.referenceCutter.tool!=='tapered-ball';
 assert.deepEqual(actual,unlocked?{...previous,needsReview:false,reviewReason:''}:previous,'migration modifies only the historical review flags');
 if(unlocked)assert.equal(presetProposal(actual,target(actual,'parallel'),{tools}).blocked,undefined);
}
const stable062=legacy062Store.getItem(PRESET_LIBRARY_KEY);syncToolPresets(legacy062Store,tools);assert.equal(legacy062Store.getItem(PRESET_LIBRARY_KEY),stable062,'migration is idempotent');
const original062=legacy062Records.find(record=>record.toolId===tools[0].id&&record.material==='graphite');
for(const {patch={},linked=[tools[0]],changedGeometry=false} of [
 {patch:{id:'custom-graphite'}},
 {patch:{reviewReason:'A geometria ou a montagem da ferramenta cadastrada mudou. Confira os valores e salve o preset para esta ferramenta.'}},
 {patch:{material:'hardwood',id:'reference-'+tools[0].id+'-hardwood'}},
 {patch:{feed:null}},
 {patch:{rpm:null}},
 {patch:{plunge:null}},
 {linked:[]},
 {linked:[{...tools[0],diameter:6}],changedGeometry:true},
 {patch:{referenceCutter:{...original062.referenceCutter,diameter:9}},linked:[{...tools[0],diameter:9}]}
]){
 const input=validatePreset({...original062,...patch}),store=memory();store.setItem(PRESET_LIBRARY_KEY,serializePresetLibrary([input]));
 const after=syncToolPresets(store,linked).find(record=>record.id===input.id);
 assert.equal(after.needsReview,true,'unrelated or incomplete review states must remain pending');
 if(changedGeometry)assert.match(after.reviewReason,/geometria ou a montagem/);else assert.deepEqual(after,input);
 assert.ok(presetProposal(after,target(after,'parallel'),{tools:linked}).blocked);
}
const legacy062Raw=serializePresetLibrary(legacy062Records),migration062Denied={getItem:key=>key===PRESET_LIBRARY_KEY?legacy062Raw:null,setItem(){throw Error('Quota');}};
assert.throws(()=>syncToolPresets(migration062Denied,tools),/Quota/);assert.equal(migration062Denied.getItem(PRESET_LIBRARY_KEY),legacy062Raw,'failed migration preserves the stored library');

// Version 1 libraries preserve every saved number and seed each strategy with
// independent copies. A read is non-writing; synchronization persists version
// 3 once, without regenerating edited names, notes or values.
const legacyProfileRecords=records.map((record,index)=>{
 const copy={...record,name:'Material salvo '+index,notes:'Origem anterior '+index};delete copy.operations;return copy;
});
const legacyProfilesRaw=JSON.stringify({format:'oficina-cam-tool-material-presets',version:1,presets:legacyProfileRecords});
const legacyProfilesStore=memory();legacyProfilesStore.setItem(PRESET_LIBRARY_KEY,legacyProfilesRaw);
const parsedProfiles=readPresetLibrary(legacyProfilesStore);assert.equal(legacyProfilesStore.getItem(PRESET_LIBRARY_KEY),legacyProfilesRaw);
for(let index=0;index<parsedProfiles.length;index++){
 const record=parsedProfiles[index],legacy=legacyProfileRecords[index];
 assert.deepEqual(Object.keys(record.operations),presetOperationsForTool('flat'));
 for(const operation of presetOperationsForTool('flat'))assert.deepEqual(record.operations[operation],Object.fromEntries(settingKeys.map(key=>[key,legacy[key]])));
 assert.equal(record.name,legacy.name);assert.equal(record.notes,legacy.notes);
}
parsedProfiles[0].operations.parallel.feed=123;assert.notEqual(parsedProfiles[0].operations.rough.feed,123);assert.notEqual(parsedProfiles[0].feed,123);
const migratedProfiles=syncToolPresets(legacyProfilesStore,tools),profilesRaw=legacyProfilesStore.getItem(PRESET_LIBRARY_KEY);
assert.equal(JSON.parse(profilesRaw).version,3);assert.deepEqual(parsePresetLibrary(profilesRaw),migratedProfiles);
syncToolPresets(legacyProfilesStore,tools);assert.equal(legacyProfilesStore.getItem(PRESET_LIBRARY_KEY),profilesRaw);
const legacyProfilesDenied={getItem:key=>key===PRESET_LIBRARY_KEY?legacyProfilesRaw:null,setItem(){throw Error('Quota');}};
assert.throws(()=>syncToolPresets(legacyProfilesDenied,tools),/Quota/);assert.equal(legacyProfilesDenied.getItem(PRESET_LIBRARY_KEY),legacyProfilesRaw);
const legacyImported=memory();assert.deepEqual(importPresetLibrary(legacyImported,legacyProfilesRaw),{added:15,updated:0,skipped:0});assert.equal(JSON.parse(legacyImported.getItem(PRESET_LIBRARY_KEY)).version,3);

// A new custom material starts with the first complete profile replicated.
// Subsequent edits are per strategy, with no references shared among them.
const customStore=memory(),customInput={...flat,id:'custom-nylon-preset',material:'custom-nylon',name:'Nylon',feed:1800,rpm:16000,plunge:200,stepPercent:20,depthPercent:100};delete customInput.operations;
const customInitial=savePreset(customStore,customInput);
for(const profile of Object.values(customInitial.operations))assert.deepEqual(profile,{stepPercent:20,depthPercent:100,feed:1800,plunge:200,rpm:16000});
const customEdited=structuredClone(customInitial);
for(const [index,operation] of presetOperationsForTool('flat').entries())customEdited.operations[operation]={stepPercent:10+index,depthPercent:50+index*10,feed:1000+index*200,plunge:100+index*20,rpm:12000+index*1000};
const customSaved=savePreset(customStore,customEdited,customInitial.id),customSnapshot=structuredClone(customSaved);
for(const operation of presetOperationsForTool('flat')){
 const p=target(customSaved,operation),settings=customSaved.operations[operation],proposal=presetProposal(customSaved,p,{tools});
 assert.equal(proposal.blocked,undefined);assert.equal(proposal.changes.feed,settings.feed);assert.equal(proposal.changes.plunge,settings.plunge);assert.equal(proposal.changes.rpm,settings.rpm);
 assert.equal(proposal.changes[operation==='adaptive3d'?'adaptiveLoad':'step'],Math.round(settings.stepPercent*.04*1e4)/1e4);
 if(['rough','adaptive3d','profile2d'].includes(operation))assert.equal(proposal.changes.depth,Math.round(settings.depthPercent*.04*1e4)/1e4);else assert.equal(Object.hasOwn(proposal.changes,'depth'),false);
 assert.equal(proposal.metrics.chipLoad,settings.feed/(settings.rpm*2));
 const copy=presetOperationSettings(customSaved,operation);copy.feed=1;assert.equal(customSaved.operations[operation].feed,settings.feed);
}
assert.deepEqual(customSaved,customSnapshot);assert.equal(customSaved.feed,1800,'baseline is independent of per-operation edits');
const oneChanged=structuredClone(customSaved);oneChanged.operations.parallel.stepPercent=2.5;oneChanged.operations.parallel.feed=2300;
const onlyParallel=savePreset(customStore,oneChanged,customSaved.id);
for(const operation of presetOperationsForTool('flat').filter(value=>value!=='parallel'))assert.deepEqual(onlyParallel.operations[operation],customSaved.operations[operation]);
assert.deepEqual(customSaved,customSnapshot,'save never mutates the prior record');
const customBackup=serializePresetLibrary([onlyParallel]),customDestination=memory();importPresetLibrary(customDestination,customBackup);assert.deepEqual(readPresetLibrary(customDestination),[onlyParallel]);
const customBefore=customDestination.getItem(PRESET_LIBRARY_KEY),profileConflict=structuredClone(onlyParallel);profileConflict.operations.rough.feed=2800;
assert.throws(()=>importPresetLibrary(customDestination,serializePresetLibrary([profileConflict])),/Nenhum preset/);assert.equal(customDestination.getItem(PRESET_LIBRARY_KEY),customBefore);
importPresetLibrary(customDestination,serializePresetLibrary([profileConflict]),{replaceExisting:true});assert.deepEqual(readPresetLibrary(customDestination)[0].operations,profileConflict.operations);
const customFlagged=syncToolPresets(customStore,changedTools).find(record=>record.material==='custom-nylon');assert.equal(customFlagged.needsReview,true);assert.deepEqual(customFlagged.operations,onlyParallel.operations);
const customReviewed=savePreset(customStore,{...customFlagged,referenceCutter:presetReferenceCutter(changedTools[0])},customFlagged.id);assert.equal(customReviewed.needsReview,false);assert.deepEqual(customReviewed.operations,onlyParallel.operations);

// Incomplete or malformed strategy maps fail atomically instead of applying
// another strategy's values. Unknown operation names and hidden extras fail.
for(const map of [null,[],{}, {...customSaved.operations,parallel:undefined},{...customSaved.operations,spiral:customSaved.operations.parallel},{...customSaved.operations,parallel:{...customSaved.operations.parallel,feed:3001}},{...customSaved.operations,parallel:{...customSaved.operations.parallel,feed:null}},{...customSaved.operations,parallel:{...customSaved.operations.parallel,safe:40}}]){
 assert.throws(()=>validatePreset({...customSaved,operations:map}));
 const before=customDestination.getItem(PRESET_LIBRARY_KEY);assert.throws(()=>savePreset(customDestination,{...customSaved,operations:map},customSaved.id));assert.equal(customDestination.getItem(PRESET_LIBRARY_KEY),before);
}
for(const operation of ['constructor','__proto__','spiral',undefined])assert.throws(()=>presetOperationSettings(customSaved,operation),/operação válida/);
for(const material of ['custom-','custom-<script>','custom-'+ 'x'.repeat(80),'nylon','__proto__'])assert.throws(()=>validatePreset({...customSaved,material}),/material válido/);
const missingProfileBackup=JSON.parse(customBackup);delete missingProfileBackup.presets[0].operations;assert.throws(()=>parsePresetLibrary(JSON.stringify(missingProfileBackup)),/todas as operações/);
const unfinished=structuredClone(customSaved);unfinished.needsReview=true;unfinished.reviewReason='Preencher perfil';unfinished.operations.parallel.feed=null;
const unfinishedStore=memory(),stillPending=savePreset(unfinishedStore,unfinished);assert.equal(stillPending.needsReview,true);assert.ok(presetProposal(stillPending,target(stillPending),{tools}).blocked);
const completed=structuredClone(stillPending);completed.operations.parallel.feed=1400;const completedSaved=savePreset(unfinishedStore,completed,stillPending.id);assert.equal(completedSaved.needsReview,false);
const graphiteIncompleteProfile=structuredClone(original062);graphiteIncompleteProfile.operations.parallel.feed=null;const graphiteProfileStore=memory();graphiteProfileStore.setItem(PRESET_LIBRARY_KEY,serializePresetLibrary([graphiteIncompleteProfile]));
assert.equal(syncToolPresets(graphiteProfileStore,[tools[0]]).find(record=>record.id===graphiteIncompleteProfile.id).needsReview,true,'legacy graphite unlock never masks an incomplete strategy profile');

// Five records for each of the existing maximum 500 tools remain supported.
const fullTools=Array.from({length:500},(_,index)=>({...tools[0],id:'max-'+index})),full=memory();
const fullRecords=syncToolPresets(full,fullTools);assert.equal(fullRecords.length,2500);assert.equal(parsePresetLibrary(full.getItem(PRESET_LIBRARY_KEY)).length,2500);
assert.throws(()=>serializePresetLibrary([...fullRecords,{...flat,id:'overflow',toolId:'overflow'}]),/2500/);
const migrationDenied={getItem:key=>key===PRESET_LIBRARY_KEY?serializePresetLibrary(oldRecords):null,setItem(){throw Error('Quota');}};
assert.throws(()=>syncToolPresets(migrationDenied,tools),/Quota/);assert.deepEqual(parsePresetLibrary(migrationDenied.getItem(PRESET_LIBRARY_KEY)),oldRecords,'a failed migration does not overwrite the previous backup');

// The requested T3 rates fill all materials and every strategy once. Existing
// percentages, labels, custom materials and non-T3 tools remain independent.
{
 const store=memory(),third=tools[2],legacy=materials.map(material=>{
  const input=defaultPresetForTool({...third,toolNumber:9},material);
  for(const [index,operation] of presetOperationsForTool('flat').entries())Object.assign(input.operations[operation],{stepPercent:10+index,depthPercent:60+index*10});
  return {...input,name:'Meu '+material,notes:'Nota preservada'};
 });
 const custom=uniform({...legacy[0],id:'third-custom',material:'custom-bronze',name:'Material particular'},{feed:777,plunge:88,rpm:12300});
 const untouched=uniform({...flat,id:'another-tool-material'},{feed:1400,plunge:140,rpm:14000});
 const originals=[...legacy,custom,untouched];store.setItem(PRESET_LIBRARY_KEY,serializePresetLibrary(originals));
 const result=syncToolPresets(store,tools);
 assert.deepEqual(JSON.parse(store.getItem(PRESET_T3_DEFAULTS_KEY)),[third.id]);
 for(const previous of originals){
  const actual=result.find(item=>item.id===previous.id);
  if(previous.toolId!==third.id){assert.deepEqual(actual,previous);continue;}
  const expected=uniform(previous,{feed:1800,plunge:333,rpm:18000,needsReview:false,reviewReason:''});assert.deepEqual(actual,expected);
  for(const operation of presetOperationsForTool('flat'))assert.deepEqual(presetOperationSettings(actual,operation),{...previous.operations[operation],feed:1800,plunge:333,rpm:18000});
  for(const operation of ['rough','parallel']){const proposed=presetProposal(actual,target(actual,operation),{tools});assert.equal(proposed.blocked,undefined);for(const [key,value] of Object.entries({feed:1800,plunge:333,rpm:18000}))assert.equal(proposed.changes[key],value);}
 }
 const customAfter=result.find(item=>item.id===custom.id),edited=structuredClone(customAfter);edited.operations.parallel.feed=2200;edited.operations.parallel.plunge=250;
 savePreset(store,edited,edited.id);const beforeRepeat=store.getItem(PRESET_LIBRARY_KEY);syncToolPresets(store,tools);assert.equal(store.getItem(PRESET_LIBRARY_KEY),beforeRepeat,'later per-operation edits survive repeated synchronization');
 const imported=structuredClone(edited);imported.operations.rough.rpm=16000;importPresetLibrary(store,serializePresetLibrary([imported]),{replaceExisting:true});const afterImport=store.getItem(PRESET_LIBRARY_KEY);syncToolPresets(store,tools);assert.equal(store.getItem(PRESET_LIBRARY_KEY),afterImport,'an explicit backup replacement remains authoritative after migration');
 const added=defaultPresetForTool(third,'hardwood');delete added.operations;Object.assign(added,{id:'third-new-custom',material:'custom-new',name:'Novo material'});
 const savedNew=savePreset(store,added);for(const settings of Object.values(savedNew.operations))assert.deepEqual(settings,{stepPercent:25,depthPercent:150,feed:1800,plunge:333,rpm:18000});
}
{
 // Number T3, not a historical factory ID, determines the requested defaults.
 const renamed={...tools[2],toolNumber:9},thirdFlat={...tools[0],id:'my-third-tool',toolNumber:3};
 assert.equal(defaultPresetForTool(renamed,'aluminum').feed,null);
 const store=memory(),result=syncToolPresets(store,[renamed,thirdFlat]);
 assert.deepEqual(JSON.parse(store.getItem(PRESET_T3_DEFAULTS_KEY)),[thirdFlat.id]);
 for(const record of result.filter(item=>item.toolId===thirdFlat.id))for(const operation of presetOperationsForTool('flat')){
  const proposed=presetProposal(record,target(record,operation),{tools:[renamed,thirdFlat]});assert.equal(proposed.blocked,undefined);assert.equal(proposed.changes.feed,1800);assert.equal(proposed.changes.plunge,333);assert.equal(proposed.changes.rpm,18000);
 }
 // Rate migration cannot acknowledge a different cutter geometry or mounting.
 const original=defaultPresetForTool({...tools[2],toolNumber:9},'aluminum'),changed={...tools[2],reach:45},pendingStore=memory();pendingStore.setItem(PRESET_LIBRARY_KEY,serializePresetLibrary([original]));
 const pending=syncToolPresets(pendingStore,[changed]).find(item=>item.id===original.id);assert.equal(pending.feed,1800);assert.equal(pending.needsReview,true);assert.match(pending.reviewReason,/geometria ou a montagem/);assert.deepEqual(pending.referenceCutter,original.referenceCutter);assert.ok(presetProposal(pending,target(pending,'parallel'),{tools:[changed]}).blocked);
 const deniedStore=memory();deniedStore.setItem(PRESET_LIBRARY_KEY,serializePresetLibrary([original]));const originalRaw=deniedStore.getItem(PRESET_LIBRARY_KEY);
 assert.throws(()=>syncToolPresets({getItem:deniedStore.getItem,setItem(){throw Error('Quota');}},[tools[2]]),/Quota/);assert.equal(deniedStore.getItem(PRESET_T3_DEFAULTS_KEY),null);assert.equal(deniedStore.getItem(PRESET_LIBRARY_KEY),originalRaw);
 assert.equal(syncToolPresets(deniedStore,[tools[2]]).find(item=>item.id===original.id).feed,1800,'a failed update retries without a premature migration marker');
}

console.log('Tool material preset library: five records per cutter, editable percentages/rates, explicit review, persistent isolation, atomic imports, machine caps and operation-time mapping OK.');
console.log('PASS: per-operation preset values, v1-to-v3 migration, independent initial copies, custom materials, exact strategy mapping, backup roundtrip and atomic profile validation.');
console.log('PASS: T3 rates across all materials/strategies, one-time existing/custom migration, later edit/import preservation, number-based selection, cutter review and failed-write retry.');

{
 const storage=memory(),tool={id:'wood-bit',toolNumber:3,tool:'drill',diameter:5,drillAngle:118,flute:52,flutes:2};
 const records=syncToolPresets(storage,[tool]),preset=records.find(record=>record.material==='softwood');
 assert.equal(records.length,6);assert.equal(preset.needsReview,true);assert.deepEqual(Object.keys(preset.operations),['drill']);
 const p={...tool,operation:'drill',drillCycle:'peck',libraryToolId:tool.id,limitBottomOffset:-13,drillRetract:2};
 assert.match(presetProposal(preset,p,{tools:[tool]}).blocked,/Preencha/);
 const values={feed:350,rpm:3500,drillPeck:4};
 const saved=savePreset(storage,{...preset,...values,operations:{drill:values}},preset.id);
 assert.equal(saved.needsReview,false);
 assert.deepEqual(presetProposal(saved,p,{tools:[tool]}).changes,values);
 assert.deepEqual(presetProposal(saved,{...p,drillCycle:'simple'},{tools:[tool]}).changes,{feed:350,rpm:3500});
 assert.ok(presetProposal(saved,{...p,operation:'parallel'}).blocked);
 assert.ok(presetProposal(flat,p).blocked);
 assert.ok(presetProposal(saved,{...p,drillAngle:135},{tools:[tool]}).blocked);
 assert.throws(()=>validatePreset({...saved,operations:{drill:{...values,drillPeck:53}}}),/comprimento útil/);
 assert.throws(()=>validatePreset({...saved,operations:{drill:{...values,rpm:.5}}}),/1 RPM/);
 assert.equal(JSON.parse(storage.getItem(PRESET_LIBRARY_KEY)).version,4);
 assert.deepEqual(syncToolPresets(storage,[tool]).find(record=>record.id===preset.id),saved,'a drill in T3 never receives the old milling rates');
 const restored=memory();importPresetLibrary(restored,storage.getItem(PRESET_LIBRARY_KEY));
 assert.deepEqual(readPresetLibrary(restored),readPresetLibrary(storage));
}
console.log('PASS: drill material profiles, pending default values, angle mismatch, isolated simple and peck settings, versioned backup and T3 exclusion.');

{
 const bits=defaultDrillingTools(),bit=bits[0],storage=memory();
 const empty=defaultPresetForTool({...bit,shankDiameter:undefined},'softwood');
 const customized=defaultPresetForTool(bit,'plywood');
 const rates={feed:181,rpm:1950,drillPeck:3};
 const userPreset={...customized,...rates,operations:{drill:rates}};
 storage.setItem(PRESET_LIBRARY_KEY,serializePresetLibrary([empty,userPreset]));
 const synced=syncToolPresets(storage,bits);
 assert.equal(synced.length,24);
 assert.equal(getPresetForTool(synced,bit.id,'softwood').needsReview,false);
 assert.deepEqual(getPresetForTool(synced,bit.id,'plywood'),userPreset);
 for(const tool of bits)for(const material of ['softwood','plywood','hardwood','aluminum','steel','graphite']){
  const record=getPresetForTool(synced,tool.id,material),proposal=presetProposal(record,{...tool,operation:'drill',drillCycle:'peck'});
  assert.equal(proposal.blocked,undefined);
  assert.ok(record.feed>=1&&record.feed<=3000&&record.rpm>=1&&record.rpm<=24000);
  assert.ok(record.drillPeck>0&&record.drillPeck<=tool.diameter);
  assert.match(record.notes,/https:\/\//);
  assert.deepEqual(proposal.changes,record.operations.drill);
 }
 const expected={softwood:[3000,240,5],plywood:[2600,156,3.75],hardwood:[2500,125,2.5],aluminum:[3500,280,3.75],steel:[1750,158,2.5],graphite:[2200,110,2.5]};
 for(const [material,values] of Object.entries(expected)){
  const record=defaultPresetForTool(bit,material);assert.deepEqual([record.rpm,record.feed,record.drillPeck],values);
 }
 assert.equal(defaultPresetForTool({...bit,diameter:6},'aluminum').needsReview,true);
 assert.equal(defaultPresetForTool({...bit,id:'unverified'},'aluminum').needsReview,true);
 assert.throws(()=>defaultPresetForTool(tools[0],'steel'));
 const written=storage.getItem(PRESET_LIBRARY_KEY);syncToolPresets(storage,bits);assert.equal(storage.getItem(PRESET_LIBRARY_KEY),written);
}
console.log('PASS: four HSS drill geometries, six applied material references, empty-preset migration and preservation of edited values.');
