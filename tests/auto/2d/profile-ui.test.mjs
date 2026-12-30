import {bindContourAngle,syncContourPasses} from '../../../src/ui/profile-line-ui.js';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {showPocketSelection} from '../../../src/ui/pocket-selection.js';
import {pointOnFixturePlane} from '../../../src/safety/fixtures-view.js';
import {CAM_HELP} from '../../../src/ui/help-content.js';
import {INTERFACE_LANGUAGES,translateText} from '../../../src/i18n/i18n.js';
import vm from 'node:vm';
import {readAdaptivePasses} from '../../../src/ui/adaptive-finish-ui.js';
import {syncAppFunction as appFunction,appSource as source,appParameterIds,strategyBinding,controlBinding} from '../../helpers/app-source.mjs';
import {profileSilhouetteLoops,selectedCADProfiles,cadProfileParameters} from '../../../src/cam/2d/profile-2d.js';
import {selectedCavities} from '../../../src/cam/3d/cavity.js';
import {resolveOrigin,resolveMachiningLimits,fromWork,toWork} from '../../../src/cam/engine.js';
import {validateLibraryTool,defaultToolForOperation} from '../../../src/tools/tool-library.js';
import {syncCuttingParameters} from '../../../src/tools/feed-per-tooth.js';
import {isSpecialMill,isUndercutTool,isSlotTool} from '../../../src/tools/cutter.js';
import {drillCuttingProfile} from '../../../src/tools/drill-profile.js';
import {stepDrillCandidate} from '../../../src/application/selection-service.js';
import {drillKindForCycle,needsDrillPilot,validateDrillGeometry,suggestDrillingHeights,drillPointLength,pickDrillingProfile,DRILL_MAX_HOLES} from '../../../src/cam/2d/drilling.js';

// Run the real editor callbacks with lightweight DOM/rendering doubles. The
// silhouette and snap coordinates come from the production geometry helper.
const plain=value=>JSON.parse(JSON.stringify(value));
function element(){return {value:'0',addEventListener(){},get valueAsNumber(){return Number(this.value);},checked:false,disabled:false,hidden:false,textContent:'',style:{},dataset:{},children:[],attributes:{},options:[],classList:{toggle(){}},setAttribute(name,value){this.attributes[name]=value;},replaceChildren(){this.children=[];},append(...items){this.children.push(...items);},click(){if(!this.disabled)this.onclick?.();}};}
const nodes=new Map(),messages=[],listeners=new Map();
const $=id=>{if(!nodes.has(id))nodes.set(id,element());return nodes.get(id);};
const strategies=['parallel','rough','face','contours2d','adaptive2d','adaptive3d','profile2d'].map(op=>({...element(),dataset:{op}}));
const model={size:[40,30,6],triangles:[[0,0,0,40,0,0,40,30,0],[0,0,0,40,30,0,0,30,0],[0,0,-6,40,30,-6,40,0,-6],[0,0,-6,0,30,-6,40,30,-6]]};
const base={operation:'profile2d',libraryToolId:'tool-flat',profilePassMode:'multiple',profileWidth:2,profileRampAngle:3,profileTabShape:'rectangular',profileTabWidth:4,profileTabHeight:1,profileTabPosition:'manual',profileTabSpacing:32,profileTabCount:4,tool:'flat',diameter:4,flute:15,flutes:2,reach:40,feed:1750,plunge:300,rpm:15000,step:1,depth:2,top:0,allowance:0,areaMode:'silhouette'};
const c={$,model,showPocketSelection,pointOnFixturePlane,projectSource:null,cadProfileSelections:[],cadFaceLoops:[],operation:'profile2d',profileTabPoints:[],pickingProfileTabs:false,profileSilhouetteCache:new WeakMap(),selectedFaces:new Set(),cavitySelections:[],pickingArea:false,pickingZero:false,cavityWorker:null,worker:null,projectIOBusy:false,editingId:null,editingDirty:false,draftPending:false,draftNeedsAreaReview:false,selectedOperationId:null,projectDefaultParameters:base,
 readAdaptivePasses,syncContourPasses,
 ids:appParameterIds(),profileSilhouetteLoops,selectedCADProfiles,cadProfileParameters,selectedCavities,structuredClone,Math,Number,Array,Object,Map,Set,WeakMap,
 document:{createElement:element,querySelectorAll:()=>strategies,querySelector:selector=>strategies.find(button=>selector.includes('"'+button.dataset.op+'"')),addEventListener(type,handler){listeners.set(type,handler);}},
 faceProjection:([x,y,z])=>[x*10,y*10,z],pitch:Math.PI/2,yaw:0,roll:0,workAxisAngle:()=>0,
 status(message,kind){messages.push({message,kind});},clearSimulation(){},cancelCavityDetection(){},draw(){},setZeroPicking(value){c.pickingZero=value;},setAreaPicking(value){c.pickingArea=value;},applyNewOperationTool(){},
 invalidate(){c.invalidations++;c.result=null;c.updateProfileUI();},invalidations:0,updateAreaUI(){c.updateProfileUI();},result:{paths:[[[0,0,0],[1,1,0]]]},
};
for(const [key,value] of Object.entries(base))if(c.ids.includes(key))$(key).value=String(value);
$('profileTabs').checked=true;$('operation-library-select').options=[{value:'tool-flat'}];
vm.createContext(c);
const functions=['readParameters','captureProjectParameters','resetDraft','applyParameterInputs','profileGeometryLoops','facePickerMode','cadContourFacePrompt','updateProfileUI','setProfileTabPicking','profileNearestPoint','pickProfileTabAt','leaveGeometrySelection','drawProfileGeometry'];
vm.runInContext(functions.map(appFunction).join('\n'),c);
vm.runInContext(strategyBinding(),c);
const bindingStart=source.indexOf("$('pick-silhouette').onclick="),bindingEnd=source.indexOf('function updateAreaUI(){',bindingStart);
vm.runInContext(source.slice(bindingStart,bindingEnd),c);

// Never turn an existing G54 coordinate into a depth below the stock.
{
 const fields=new Map(),get=id=>{if(!fields.has(id))fields.set(id,element());return fields.get(id);};
 get('limits-summary').classList={add(){},remove(){}};
 const ref=get('limitBottomRef'),offset=get('limitBottomOffset');
 const board=get('limit-bottom-spoilboard'),note=get('spoilboard-note');
 const ui=vm.createContext({$:get,operation:'profile2d',model,resolveMachiningLimits,currentOrigin:()=>({position:[0,0,0]}),
  readParameters:()=>({...base,safe:5,originRef:'stock',originPoint:0,originZ:'stock-top',limitBottomRef:ref.value,limitBottomOffset:offset.value===''?NaN:Number(offset.value)}),
  invalidate(){},status(){},camWorkspace:{currentWorkbench:()=>'xyz'}});
 vm.runInContext(['updateLimitsPreview','changeBottomReference','resetDraft'].map(appFunction).join('\n'),ui);
 const choose=value=>{ref.value=value;ui.changeBottomReference();ui.updateLimitsPreview();};
 ref.value='custom';offset.value='4';ui.updateLimitsPreview();
 assert.ok(note.hidden&&!board.disabled);
 choose('spoilboard');assert.equal(offset.value,'');assert.ok(!note.hidden&&get('limits-hint').hidden);
 assert.match(get('limits-summary').textContent,/0,001/);
 offset.value='0.2';ui.updateLimitsPreview();
 assert.equal(get('limitBottomLabel').textContent,'Penetração · mm');
 assert.match(get('limits-summary').textContent,/Z-6\.200/);
 choose('model-bottom');assert.equal(offset.value,'0');assert.ok(note.hidden);
 choose('spoilboard');offset.value='0.2';ui.resetDraft();
 assert.equal(ref.value,'model-bottom');assert.equal(offset.value,'0');
 for(const [op,bench] of [['profile2d','indexed'],['profile2d','continuous'],['parallel','xyz'],['drill','xyz']]){
  ui.operation=op;ui.camWorkspace.currentWorkbench=()=>bench;
  ref.value='spoilboard';offset.value='2';ui.updateLimitsPreview();
  assert.ok(board.hidden&&board.disabled&&note.hidden);assert.equal(offset.value,'0');
 }
}

// A saved operation restores its own guide geometry and tool data. Its array
// must never alias the editable selection or an unrelated operation snapshot.
c.profileTabPoints=[[0,10],[40,20]];const saved=c.captureProjectParameters();
assert.equal(saved.profileTabs,true);assert.equal(saved.areaMode,'silhouette');assert.equal(saved.feed,1750);
c.profileTabPoints[0][1]=11;assert.equal(saved.profileTabPoints[0][1],10);
c.resetDraft();assert.deepEqual(plain(c.profileTabPoints),[]);assert.equal($('profileTabs').checked,false);assert.equal(c.pickingProfileTabs,false);assert.equal($('profilePassMode').value,'multiple');assert.equal($('profileWidth').value,'0');
c.applyParameterInputs(saved);assert.deepEqual(plain(c.profileTabPoints),[[0,10],[40,20]]);assert.equal($('profileTabs').checked,true);assert.equal($('feed').value,'1750');assert.equal($('profileWidth').value,'2');assert.equal(c.operation,'profile2d');
saved.profileTabPoints[0][1]=29;assert.equal(c.profileTabPoints[0][1],10);
c.operation='parallel';const other=c.readParameters();assert.equal(other.profileTabs,undefined);assert.equal(other.profileTabPoints,undefined,'other operations never acquire the profile guide selection');
c.operation='profile2d';

// The form exposes only controls used by the active profile mode.
c.updateProfileUI();assert.equal($('profile-geometry').hidden,false);assert.equal($('common-area-fields').hidden,false);assert.equal($('profile-tab-manual').hidden,false);assert.equal($('profile-tab-count-field').hidden,true);
$('profilePassMode').value='single';$('profileWidth').value='0';c.updateProfileUI();assert.equal($('depthlabel').style.display,'none');assert.equal($('step-field').hidden,true);
$('profilePassMode').value='multiple';$('profileWidth').value='3';$('profileTabPosition').value='count';c.updateProfileUI();assert.equal($('depthlabel').style.display,'block');assert.equal($('step-field').hidden,false);assert.equal($('profile-tab-count-field').hidden,false);assert.equal($('profile-tab-manual').hidden,true);

// Editing a ramp restores its own values. Old profiles never inherit the
// preceding operation's ramp mode, even when saved without an explicit mode.
{
 const ramp={...saved,profilePassMode:'continuous',profileRampStep:.4,profileRampFeed:750,profileFinishTurns:2};
 c.applyParameterInputs(ramp);c.updateProfileUI();
 assert.equal($('profile-ramp-fields').hidden,false);
 assert.equal($('depthlabel').style.display,'none');
 assert.equal($('profile-ramp-option').disabled,false);
 const snapshot=c.captureProjectParameters();
 assert.equal($('profileDirection').value,'legacy');
 assert.ok(!('profileDirection' in snapshot));
 for(const direction of ['auto','climb','conventional']){
  $('profileDirection').value=direction;
  assert.equal(c.captureProjectParameters().profileDirection,direction);
 }
 for(const k of ['profilePassMode','profileRampStep','profileRampFeed','profileFinishTurns'])assert.equal(snapshot[k],ramp[k]);
 $('areaMode').value='model-lines';c.updateProfileUI();
 assert.ok($('profile-ramp-option').disabled&&$('profile-ramp-fields').hidden);
 const legacy={...saved};delete legacy.profilePassMode;
 c.applyParameterInputs(legacy);c.updateProfileUI();
 assert.equal($('profilePassMode').value,'multiple');
 assert.ok($('profile-ramp-fields').hidden);
 for(const key of ['profileRampStep','profileRampFeed','profileFinishTurns'])assert.ok(!(key in c.readParameters()));
}

// Manual clicks snap onto an external chain, reject distant/side-view clicks,
// and toggle an existing guide without ever rotating or changing the model.
c.profileTabPoints=[];c.pickingArea=true;c.pickingZero=true;c.setProfileTabPicking(true);
assert.equal(c.pickingArea,false);assert.equal(c.pickingZero,false);assert.equal(c.pickingProfileTabs,true);assert.equal(c.pitch,Math.PI/2);assert.equal($('profileTabPosition').value,'manual');
c.pickProfileTabAt(5,100);assert.deepEqual(plain(c.profileTabPoints),[[0,10]]);assert.equal(c.result,null);
c.pickProfileTabAt(200,150);assert.equal(c.profileTabPoints.length,1,'interior clicks do not create a guide far from the silhouette');
c.pitch=0;c.pickProfileTabAt(400,200);assert.equal(c.profileTabPoints.length,1,'side-view clicks are rejected');c.pitch=Math.PI/2;
c.pickProfileTabAt(400,200);assert.deepEqual(plain(c.profileTabPoints),[[0,10],[40,20]]);
c.pickProfileTabAt(0,100);assert.deepEqual(plain(c.profileTabPoints),[[40,20]],'clicking a marker removes that guide');
c.leaveGeometrySelection();assert.equal(c.pickingProfileTabs,false);assert.deepEqual(plain(c.profileTabPoints),[[40,20]],'leaving Geometry ends picking but retains operation-owned guides');
$('profile-clear-tabs').click();assert.deepEqual(plain(c.profileTabPoints),[]);

// After a model update, an empty required manual selection cannot be confirmed.
const review=$('project-area-confirm');c.review=review;c.draftNeedsAreaReview=true;
vm.runInContext(source.split('\n').find(line=>line.startsWith(' review.onclick=')),c);
review.click();assert.equal(c.draftNeedsAreaReview,true);assert.match(messages.at(-1).message,/Selecione as guias manuais/);
c.profileTabPoints=[[40,20]];review.click();assert.equal(c.draftNeedsAreaReview,false);

c.resetDraft();c.operation='parallel';c.updateProfileUI();assert.equal($('profile-geometry').hidden,true);assert.equal($('common-area-fields').hidden,false);assert.equal($('profileTabs').checked,false);assert.deepEqual(plain(c.profileTabPoints),[]);

// Silhouette side is local to the two contour strategies, not a global setup.
// Old projects keep their previous geometry: planar finish inside, profile outside.
assert.equal($('silhouette-side-field').hidden,true);assert.equal($('pick-silhouette').hidden,false);assert.equal(c.readParameters().silhouetteSide,undefined);
c.applyParameterInputs(base);assert.equal($('silhouetteSide').value,'outside');assert.equal(c.readParameters().silhouetteSide,'outside');c.updateProfileUI();assert.equal($('silhouette-side-field').hidden,false);
$('silhouetteSide').value='inside';const insideProfile=c.captureProjectParameters();assert.equal(insideProfile.silhouetteSide,'inside');c.resetDraft();assert.equal($('silhouetteSide').value,'outside');c.applyParameterInputs(insideProfile);assert.equal(c.readParameters().silhouetteSide,'inside');c.updateProfileUI();assert.match($('profile-silhouette-status').textContent,/lado interno/);
c.applyParameterInputs({...base,operation:'contours2d',areaMode:'faces',areaFaces:[0]});c.updateProfileUI();assert.equal($('silhouetteSide').value,'inside');assert.equal($('silhouette-side-field').hidden,true);assert.equal($('pick-silhouette').hidden,false);
assert.equal($('contour-order-field').hidden,false,'mesh face selections can contain several pockets');
assert.equal($('contourOrder').value,'layer','older operations keep their original order');
$('contourOrder').value='cavity';$('contourMultiLayer').checked=true;
const byPocketFaces=c.captureProjectParameters();
c.resetDraft();c.applyParameterInputs(byPocketFaces);c.updateProfileUI();
assert.equal(c.readParameters().contourOrder,'cavity');
assert.equal(c.readParameters().contourMultiLayer,true);
c.selectedFaces=new Set([0]);c.cavitySelections=[{seed:[1,1]}];c.pickingArea=true;c.pickingProfileTabs=true;
const previousInvalidations=c.invalidations;$('pick-silhouette').click();assert.equal(c.invalidations,previousInvalidations+1);assert.equal($('areaMode').value,'silhouette');assert.equal(c.selectedFaces.size,0);assert.equal(c.cavitySelections.length,0);assert.equal(c.pickingArea,false);assert.equal(c.pickingProfileTabs,false);assert.equal($('silhouette-side-field').hidden,false);assert.equal(c.readParameters().silhouetteSide,'inside');
$('silhouetteSide').value='outside';const outsideFinish=c.captureProjectParameters();c.applyParameterInputs(insideProfile);assert.equal(c.readParameters().silhouetteSide,'inside');c.applyParameterInputs(outsideFinish);assert.equal(c.readParameters().silhouetteSide,'outside');assert.equal(c.readParameters().profileTabs,undefined);
const drawn=[];c.drawProfileGeometry(point=>point,(...line)=>drawn.push(line));assert.ok(drawn.length>=4,'the whole silhouette is visible for planar finishing');
assert.equal($('contour-order-field').hidden,false,'outside silhouette');
$('contourOrder').value='layer';
c.resetDraft();assert.equal($('silhouetteSide').value,'inside','new planar finish cannot inherit another operation side');
assert.equal($('contourOrder').value,'cavity','new 2D roughing resets to by pocket');
for(const mode of ['faces','silhouette','cavity']){
 $('areaMode').value=mode;c.updateProfileUI();
 assert.equal($('contour-order-field').hidden,false,mode);
 assert.equal(c.readParameters().contourOrder,'cavity',mode);
}
const html=fs.readFileSync(new URL('../../../src/index.html',import.meta.url),'utf8');
// The same select must be available outside both operation-specific panels.
assert.equal(html.match(/id="contourOrder"/g)?.length,1);
assert.ok(html.indexOf('id="contour-order-field"')<html.indexOf('id="contour-fields"'));
for(const language of INTERFACE_LANGUAGES.filter(lang=>lang!=='pt')){
 for(const text of ['Ordem de usinagem','Por cavidade','Por camada',CAM_HELP.contourOrder.text])
  assert.notEqual(translateText(text,language),text,language+' machining order');
}
for(const strategy of ['contour','engagement','trochoidal','auto']){
 const legacy={...base,operation:'adaptive3d',areaMode:'stock',adaptiveEngagement:strategy!=='contour',adaptiveStrategy:strategy};
 c.applyParameterInputs(legacy);c.updateProfileUI();
 assert.equal($('contour-order-field').hidden,false);
 assert.equal(c.readParameters().contourOrder,'layer',strategy+' legacy order');
 c.resetDraft();
 assert.equal(c.readParameters().contourOrder,'cavity',strategy+' new default');
 for(const contourOrder of ['layer','cavity']){
  c.applyParameterInputs({...legacy,contourOrder});
  const saved3d=c.captureProjectParameters();
  assert.equal(saved3d.contourOrder,contourOrder);
  assert.equal(saved3d.contourMultiLayer,undefined);
  c.resetDraft();c.applyParameterInputs(saved3d);
  assert.equal(c.readParameters().contourOrder,contourOrder);
 }
}
c.applyParameterInputs({...base,operation:'adaptive3d',areaMode:'cavity',restMachining:true,contourOrder:'cavity'});
assert.equal(c.readParameters().restMachining,true);
assert.equal(c.readParameters().contourOrder,'cavity');
c.applyParameterInputs(base);
assert.equal(c.readParameters().contourOrder,undefined,'profile operation must not receive a roughing order');
const geometryActions=html.match(/<div class="geometry-selection-actions">([\s\S]*?)<\/div>/)[1];
assert.deepEqual([...geometryActions.matchAll(/<button id="([^"]+)"/g)].map(match=>match[1]),
 ['pick-stock','pick-curved-boundary','pick-cavity','pick-silhouette','pick-model-lines','pick-dxf-profile','area-clear']);
assert.match(html,/<button id="area-clear"[^>]*>[^<]*<\/button><\/div><div id="silhouette-side-field"/);
assert.doesNotMatch(html,/<div id="profile-geometry" hidden><h3>Seleção de contorno<\/h3>/);
c.draftFaceOutline=()=>({bounds:{min:[0,0],max:[40,30]}});
c.selectedFaces=new Set([0]);c.operation='profile2d';$('areaMode').value='faces';
vm.runInContext(appFunction('updateAreaUI'),c);
c.updateAreaUI();assert.equal($('area-summary').hidden,true);assert.equal($('area-summary').textContent,'');
c.operation='contours2d';c.updateAreaUI();assert.equal($('area-summary').hidden,false);assert.match($('area-summary').textContent,/Contorno da seleção/);
for(const {dataset:{op}} of strategies){
 c.operation=op;c.projectSource={step:{}};c.updateProfileUI();
 assert.equal($('contour-order-field').hidden,!['contours2d','adaptive3d'].includes(op),op);
 assert.equal($('pick-silhouette').hidden,false,op);
 assert.equal($('pick-curved-boundary').hidden,false,op);
 assert.equal($('pick-cavity').hidden,false,op);
 assert.equal(c.facePickerMode(),op==='profile2d'?'cad-profile':['contours2d','adaptive2d'].includes(op)?'cad-pocket':'faces',op);
}
const sharedFaceButton=source.split('\n').find(line=>line.trim().startsWith("$('pick-curved-boundary').onclick="));
vm.runInContext(sharedFaceButton,c);
const togglePicking=c.setAreaPicking;
for(const [operation,step,mode] of [['profile2d',true,'cad-profile'],['contours2d',true,'cad-pocket'],['adaptive2d',true,'cad-pocket'],['adaptive3d',true,'faces'],['contours2d',false,'faces'],['adaptive2d',false,'faces'],['profile2d',false,'faces']]){
 c.operation=operation;c.projectSource=step?{step:{}}:null;c.pickingArea=false;
 c.setAreaPicking=(active,selected)=>{assert.equal(selected,mode);$('areaMode').value=selected;c.pickingArea=active;};
 $('pick-curved-boundary').click();assert.equal(c.pickingArea,true);
 $('pick-curved-boundary').click();assert.equal(c.pickingArea,false);
}
c.setAreaPicking=togglePicking;
c.projectSource=null;c.updateProfileUI();assert.equal(c.facePickerMode(),'faces');
c.operation='profile2d';c.model={...model,dxf:{}};
c.updateProfileUI();assert.equal($('areaMode').value,'dxf-profile');
for(const id of ['pick-curved-boundary','pick-cavity','pick-silhouette'])assert.equal($(id).hidden,true,id);
assert.equal($('pick-dxf-profile').hidden,false);
c.applyParameterInputs({...base,operation:'contours2d',areaMode:'dxf-profile',dxfProfileIds:['closed-circle'],contourOrder:'cavity'});
c.updateProfileUI();assert.equal($('contour-order-field').hidden,false);
c.applyParameterInputs({...base,operation:'adaptive2d',areaMode:'dxf-profile',dxfProfileIds:['closed-circle'],contourDepthMode:'fixed',contourDepth:2.5});
c.updateProfileUI();
assert.equal($('contour-order-field').hidden,true);
assert.equal(c.readParameters().contourOrder,undefined);
assert.equal($('pick-dxf-profile').hidden,false);
assert.equal($('contour-depth-fields').hidden,false);
assert.equal($('contour-depth-fixed').hidden,false);
assert.deepEqual(plain(c.readParameters().dxfProfileIds),['closed-circle']);
assert.equal(c.readParameters().contourDepth,2.5);
assert.equal(c.readParameters().contourMultiLayer,undefined);
c.model=model;
c.applyParameterInputs({...base,operation:'adaptive2d',areaMode:'silhouette',silhouetteSide:'outside'});
c.updateProfileUI();
assert.equal($('silhouette-side-field').hidden,false);
assert.equal(c.readParameters().silhouetteSide,'outside');
console.log('PASS: profile editor restores independent guide snapshots, resets new drafts, toggles applicable controls, snaps manual guides to external chains and requires review after model changes.');

// Pick two original edge chains without leaving the picker, then remove one.
const cadA={matchKey:'wire:a',z:0,points:[[0,0],[10,0],[10,10],[0,10]]};
const cadB={matchKey:'wire:b',z:0,points:[[20,0],[30,0],[30,10],[20,10]]};
c.projectSource={step:{}};c.originalModel=model;
Object.assign(c,{stepContourFacesForModel:()=>[],visibleMeshHitAt:(x,y)=>y===50?{x}:null,
 stepContourFaceAt:(_,hit)=>hit?{loops:[cadA,cadB]}:{reason:'miss'}});
c.operation='profile2d';c.pickingArea=true;$('areaMode').value='cad-profile';
vm.runInContext(appFunction('sameCADContourProfile')+'\n'+appFunction('pickCADProfileAt'),c);
c.pickCADProfileAt(50,0);
assert.equal(c.cadProfileSelections.length,0,'a click without an identified face selects nothing');
assert.equal(messages.at(-1).kind,'error');
c.pickCADProfileAt(50,50);
assert.equal(c.cadProfileSelections.length,0,'no implicit outer or all-loop selection');
assert.deepEqual(plain(c.cadFaceLoops),[cadA,cadB]);
c.pickCADProfileAt(250,0);c.pickCADProfileAt(50,0);
assert.equal(c.pickingArea,true);
assert.deepEqual(plain(c.readParameters().cadProfiles),[cadB,cadA]);
c.pickCADProfileAt(50,0);
assert.deepEqual(plain(c.readParameters().cadProfile),cadB);
c.cadFaceLoops=[cadA,{...cadA,matchKey:'duplicate'}];
c.pickCADProfileAt(50,0);
assert.equal(messages.at(-1).kind,'error');
assert.deepEqual(plain(c.readParameters().cadProfile),cadB,'ambiguous wires preserve the existing selection');
c.cadFaceLoops=[];


// Drill editing uses the same canvas and project editor, with its own selection.
const drillOptions=['flat','ball','tapered-ball','drill'].map(value=>({value}));
$('tool').options=drillOptions;c.document.body={dataset:{}};c.drillHoles=[];
c.document.getElementById=$;
Object.assign(c,{camWorkspace:{currentWorkbench:()=> 'xyz',open(){}},recalculationRun:null,rotationPending:false,rotary:null,hasAssemblySTEP:()=>false,validateLibraryTool,syncCuttingParameters,isSpecialMill,isUndercutTool,isSlotTool,slotToolUI:null,updateToolNumberWarning:()=>'',drillKindForCycle,needsDrillPilot,drillCuttingProfile,validateDrillGeometry,currentLimits:()=>null});
vm.runInContext(fs.readFileSync('src/ui/drill-cycles-ui.js','utf8').replace(/^import .*$/gm,'').replace(/^export /gm,''),c);
Object.assign(c,{fromWork,toWork,drillPointLength,pickDrillingProfile,DRILL_MAX_HOLES,
 currentOrigin:()=>resolveOrigin(model.size,{top:0,originRef:'custom',originX:5,originY:7,originAxis:'y+'})});
vm.runInContext(['allowsFlatDrilling','updateDrillingUI','applyLibraryTool','applyMaterialPreset','updateToolUI','addDrillHole','pickDrillAt','initDrillingControls'].map(appFunction).join('\n'),c);
strategies.push({...element(),dataset:{op:'drill'},onclick(){c.operation='drill';c.updateProfileUI();}});
const drill={...base,operation:'drill',tool:'drill',areaMode:'stock',libraryToolId:'drill-4',drillCycle:'peck',drillPeck:4,drillRetract:2,drillAngle:118,safe:10};
c.model=model;c.projectSource=null;c.applyParameterInputs(drill);c.initDrillingControls();
assert.equal($('common-area-fields').hidden,true);assert.equal($('drill-geometry').hidden,false);
assert.equal($('pick-drill-holes').hidden,true);
const visibleTools=()=>drillOptions.filter(option=>!option.hidden&&!option.disabled).map(option=>option.value);
assert.deepEqual(visibleTools(),['flat','drill']);assert.equal($('tool').value,'drill');

// Only a deliberate change of the existing pass selector can enter vertical mode.
// An earlier preset's plunge is not evidence of a suitable axial rate.
{
 const select=$('profilePassMode'),option=$('profile-vertical-option');
 const markup=html.split('<select id="profilePassMode">')[1].split('</select>')[0];
 assert.deepEqual([...markup.matchAll(/<option value="([^"]+)"/g)].map(m=>m[1]),['multiple','single','continuous','vertical']);
 assert.match(markup,/<option value="multiple" selected>/);
 const listeners=[];
 select.addEventListener=(type,fn)=>{if(type==='input')listeners.push(fn);};
 const onMode=()=>listeners.forEach(fn=>fn());
 $('profileRampAngle').defaultValue='2';
 bindContourAngle($,()=>{});
 vm.runInContext(controlBinding('profilePassMode','addEventListener'),c);
 const choose=mode=>{select.value=mode;onMode();c.invalidate();};
 const defaults={...base,profileWidth:0,profileTabs:false,profileTabPoints:[]};
 c.applyParameterInputs(defaults);c.updateProfileUI();
 for(const state of [{bench:'indexed'},{bench:'continuous'},{rotary:{}},{assemblyParts:[]},{width:'1'},{lead:true},{tool:'bull'},{area:'model-lines'}]){
  c.camWorkspace.currentWorkbench=()=>state.bench??'xyz';c.rotary=state.rotary;c.model={...model,assemblyParts:state.assemblyParts};
  $('profileWidth').value=state.width??'0';$('lead-enabled').checked=!!state.lead;
  $('tool').value=state.tool??'flat';$('areaMode').value=state.area??'silhouette';
  c.updateProfileUI();assert.ok(option.disabled,JSON.stringify(state));assert.equal(select.value,'multiple');
 }
 c.camWorkspace.currentWorkbench=()=> 'xyz';c.model=model;c.rotary=null;
 c.applyParameterInputs(defaults);c.updateProfileUI();assert.equal(option.disabled,false);
 c.applyMaterialPreset({feed:1800,plunge:270});assert.equal($('plunge').value,'270');
 choose('vertical');assert.equal($('plunge').value,'');assert.equal($('feed').value,'1800');
 assert.equal($('profile-vertical-note').hidden,false);assert.equal($('profile-vertical-feed-note').hidden,false);
 assert.equal($('profile-angle-field').hidden,false);
 assert.equal($('profileRampAngle').value,'90');
 assert.ok($('profile-ramp-fields').hidden&&$('step-field').hidden);
 assert.equal($('depthlabel').style.display,'block');assert.equal($('material-presets').hidden,true);
 assert.deepEqual(visibleTools(),['flat']);assert.ok($('profileWidth').readOnly);
 assert.throws(()=>c.applyMaterialPreset({feed:1700,plunge:260}),/preset/);
 assert.throws(()=>c.applyLibraryTool({tool:'form'}),/incompatível/);assert.equal(select.value,'vertical');
 const mill={id:'mill-1',name:'Topo reto',tool:'flat',toolNumber:1,flute:12,diameter:4,feed:1450,plunge:53,rpm:9500};
 c.applyLibraryTool(mill);assert.equal(select.value,'vertical');
 assert.equal($('profile-vertical-feed-note').hidden,true);assert.equal($('plunge').value,'53');
 $('depth').value='0.65';$('feed').value='1600';
 const vertical=c.captureProjectParameters();
 assert.equal(vertical.profilePassMode,'vertical');assert.equal(vertical.plunge,53);assert.equal(vertical.feed,1600);assert.equal(vertical.depth,.65);
 for(const key of ['profileRampAngle','profileRampStep','profileRampFeed','profileFinishTurns'])assert.ok(!(key in vertical));
 choose('multiple');assert.equal($('profile-angle-field').hidden,false);assert.equal($('profileWidth').readOnly,false);
 assert.equal($('profileRampAngle').value,'3');assert.equal($('profile-vertical-note').hidden,true);
 c.applyParameterInputs({...vertical,plunge:undefined});assert.equal($('plunge').value,'');
 c.applyParameterInputs(vertical);assert.equal($('plunge').value,'53');assert.equal(select.value,'vertical');
 c.applyParameterInputs({...defaults,profilePassMode:'continuous',profileRampStep:.41,profileRampFeed:250,profileFinishTurns:3});
 assert.equal(select.value,'continuous');assert.equal($('profile-ramp-fields').hidden,false);
 assert.equal($('depthlabel').style.display,'none');assert.equal($('profileRampFeed').value,'250');
 assert.throws(()=>c.applyLibraryTool(defaultToolForOperation([],'drill')),/incompatível/);
 c.applyParameterInputs(drill);c.updateProfileUI();
 assert.throws(()=>c.applyLibraryTool({...mill,tool:'ball'}),/compatível com o ciclo de furação/);
}
{
 const mill={id:'flat-77',name:'Corn teeth',tool:'flat',diameter:4,flute:12,flutes:2,feed:1730,plunge:85,rpm:12000,toolNumber:77};
 const previousLibrary=c.toolLibrary;
 let refreshes=0;
 c.toolLibrary={refreshPicker(){refreshes++;},getDefaultForOperation:()=>({...defaultToolForOperation([],'drill'),id:'test-drill'})};
 for(const state of [{bench:'indexed'},{bench:'continuous'},{rotary:{}},{assemblyParts:[]}]){
  c.camWorkspace.currentWorkbench=()=>state.bench??'xyz';c.rotary=state.rotary;c.model={...model,assemblyParts:state.assemblyParts};
  c.updateDrillingUI();assert.deepEqual(visibleTools(),['drill']);assert.throws(()=>c.applyLibraryTool(mill),/incompatível/);
 }
 c.camWorkspace.currentWorkbench=()=> 'xyz';c.rotary=null;c.model=model;
 let changeGeometry;
 $('tool').addEventListener=(type,fn)=>{if(type==='input')changeGeometry=fn;};
 c.formFinishUI=null;vm.runInContext(controlBinding('tool','addEventListener'),c);
 $('tool').value='flat';changeGeometry();
 for(const key of ['feed','plunge','diameter','libraryToolId','rpm'])assert.equal($(key).value,'',key);
 assert.equal(c.captureProjectParameters().feed,null);
 c.applyLibraryTool(mill);
 assert.equal($('tool-number').value,'77');assert.equal($('feed').value,'85');assert.equal(mill.feed,1730);
 assert.equal($('drill-angle-field').hidden,true);assert.equal($('material-presets').hidden,true);
 assert.equal($('drill-point-length').textContent,'0.000 mm');
 const snapshot=c.captureProjectParameters();
 assert.equal(snapshot.tool,'flat');assert.equal(snapshot.libraryToolId,mill.id);
 assert.equal(snapshot.drillAngle,180);assert.equal(snapshot.feed,85);assert.equal(snapshot.plunge,85);
 assert.throws(()=>c.applyMaterialPreset({feed:1730}),/preset/);
 assert.throws(()=>c.applyLibraryTool({...mill,plunge:undefined}),/Mergulho/);
 $('smoothPath').parentElement={};c.updateToolUI();assert.equal($('feedPerTooth').readOnly,true);
 $('feed').value='1730';c.updateToolUI();assert.equal(c.readParameters().plunge,85,'a stale lateral feed must not overwrite the axial rate');
 $('feed').value='60';c.updateToolUI('feed');$('rpm').value='6000';c.updateToolUI('rpm');
 $('flutes').value='3';c.updateToolUI('flutes');$('cuttingSpeed').value='180';c.updateToolUI('vc');
 assert.equal($('feed').value,'60');assert.equal(c.readParameters().plunge,60);
 for(const plunge of [null,undefined,0,42]){
  c.applyParameterInputs({...snapshot,plunge});assert.equal($('feed').value,'');assert.equal(c.captureProjectParameters().plunge,null);
 }
 c.applyParameterInputs(snapshot);assert.equal($('feed').value,'85');
 $('drillCycle').value='simple';$('drillCycle').oninput();assert.equal($('tool').value,'flat');assert.ok(refreshes>0);
 for(const cycle of ['chipBreak','dwell']){
  $('drillCycle').value=cycle;$('drillCycle').oninput();
  assert.deepEqual(visibleTools(),['drill']);assert.equal($('tool').value,'drill');assert.equal($('feed').value,'');
  assert.throws(()=>c.applyLibraryTool(mill),/incompatível/);
  $('drillCycle').value='peck';$('drillCycle').oninput();assert.deepEqual(visibleTools(),['flat','drill']);c.applyLibraryTool(mill);
 }
 c.toolLibrary=previousLibrary;c.applyParameterInputs(drill);c.updateToolUI();assert.equal($('feedPerTooth').readOnly,false);
}
$('drill-x').value='5';$('drill-y').value='-5';$('add-drill-point').click();
assert.deepEqual(plain(c.drillHoles),[{kind:'manual',xy:[10,12]}]);
assert.match($('drill-hole-list').children[0].children[0].textContent,/X 5.000 · Y -5.000/);
$('add-drill-point').click();assert.match(messages.at(-1).message,/repetidos/);
const savedDrill=c.captureProjectParameters();assert.equal(savedDrill.drillCycle,'peck');assert.equal(savedDrill.safe,10);
$('drill-hole-list').children[0].children[1].click();assert.equal(c.drillHoles.length,0);
c.applyParameterInputs(savedDrill);assert.deepEqual(plain(c.drillHoles),plain(savedDrill.drillHoles));
const round={matchKey:'wire:drill',z:0,circle:{center:[20,20],radius:3},points:[[23,20],[20,23],[17,20],[20,17]]};
c.projectSource={step:{}};c.stepProfilesForModel=()=>[round];c.updateProfileUI();assert.equal($('pick-drill-holes').hidden,false);
$('pick-drill-holes').click();c.pickDrillAt(230,200);assert.deepEqual(plain(c.drillHoles.at(-1).xy),[20,20]);
c.pickDrillAt(230,200);assert.equal(c.drillHoles.length,1);
c.applyParameterInputs(base);assert.equal(c.drillHoles.length,0);assert.equal($('drill-geometry').hidden,true);
assert.deepEqual(drillOptions.filter(option=>!option.hidden).map(option=>option.value),['flat','ball','tapered-ball']);
console.log('PASS: drilling Geometry, rotated G54 manual centers, removal, exact STEP circle picking, separate tool types and restored operation inputs.');

c.applyParameterInputs(drill);c.projectSource={step:{}};c.model=model;
const detected={...round,drilling:{type:'blind',entryZ:0,bottomZ:-4}};
c.stepHolesForModel=()=>[detected];
Object.assign(c,{resolveOrigin,resolveMachiningLimits,suggestDrillingHeights,stepDrillCandidate});
vm.runInContext(['updateSTEPDrillingUI','reviewSTEPDrillingHeights'].map(appFunction).join('\n'),c);
const confirm=$('step-drill-confirm'),tip=$('step-drill-tip');
confirm.showModal=()=>{confirm.open=true;};confirm.close=()=>{confirm.open=false;};
Object.defineProperty(tip,'valueAsNumber',{get(){return this.value===''?NaN:Number(this.value);}});
$('step-drill-detection').open=true;c.updateDrillingUI();assert.equal($('step-drill-list').children.length,1);
$('step-drill-list').children[0].children[1].click();
assert.deepEqual(plain(c.drillHoles[0].xy),[20,20]);
$('limitBottomRef').value='custom';$('limitBottomOffset').value='-3';
$('limitTopRef').value='stock-top';$('limitTopOffset').value='0';$('top').value='0';$('originRef').value='stock';$('originAxis').value='x+';$('originPoint').value='0';$('originZ').value='stock-top';$('marginX').value='0';$('marginY').value='0';
c.reviewSTEPDrillingHeights();assert.equal(confirm.open,true,messages.at(-1)?.message);assert.equal(tip.value,'-4');
assert.equal($('limitBottomOffset').value,'-3');
$('step-drill-cancel').click();assert.equal(confirm.open,false);assert.equal($('limitBottomOffset').value,'-3');
c.reviewSTEPDrillingHeights();tip.value='0';$('step-drill-form').onsubmit({preventDefault(){}});
assert.equal(confirm.open,true);assert.equal($('step-drill-confirm-error').hidden,false);assert.equal($('limitBottomOffset').value,'-3');
tip.value='-4';$('step-drill-form').onsubmit({preventDefault(){}});
assert.equal(confirm.open,false);assert.equal($('limitBottomOffset').value,'-4');
c.reviewSTEPDrillingHeights();c.projectSource={step:{}};tip.value='-5';$('step-drill-form').onsubmit({preventDefault(){}});
assert.equal(confirm.open,true);assert.equal($('limitBottomOffset').value,'-4');assert.match($('step-drill-confirm-error').textContent,/mudou/);
console.log('PASS: STEP drilling detection list, explicit height confirmation, cancel, invalid Z and changed-source guard.');

c.cadPocketSelection=null;c.projectSource={step:{}};c.pitch=Math.PI/2;
const floor={matchKey:'pocket1',planeZ:-2,loops:[[[0,0],[15,0],[15,15],[0,15]]],bounds:{min:[0,0],max:[15,15]},seed:[5,5]};
Object.assign(c,{stepPocketFloorsForModel:()=>[floor],stepPocketFloorAt:(floors,model,xy)=>floors.length&&xy[0]===5&&xy[1]===5?{...floors[0],seed:xy}:null});
c.visibleMeshHitAt=(x,y)=>({point:[5,5,-2],vertices:x===30?[[0,0,0],[0,0,-2],[0,1,-2]]:[[0,0,-2],[1,0,-2],[0,1,-2]]});
vm.runInContext(['pickCADPocketAt','clearAreaSelection'].map(appFunction).join('\n'),c);
c.applyParameterInputs({...base,operation:'contours2d',areaMode:'cad-pocket'});c.pickingArea=true;
assert.equal($('contour-order-field').hidden,false);
assert.equal($('contour-height-field').hidden,true);
c.pickCADPocketAt(50,50);assert.equal(c.pickingArea,true);assert.deepEqual(plain(c.readParameters().cadPocket),floor);
assert.equal(c.readParameters().contourOrder,'layer','saved 2D roughing without an order retains its per-layer behavior');
$('contourOrder').value='cavity';
const secondFloor={...floor,matchKey:'pocket2'};
c.stepPocketFloorsForModel=()=>[secondFloor];
c.pickCADPocketAt(50,50);c.updateAreaUI();
assert.deepEqual(plain(c.readParameters().cadPockets),[floor,secondFloor]);
const multipleFloors=plain(c.readParameters());
c.operation='adaptive2d';
c.updateAreaUI();
assert.deepEqual(plain(c.readParameters().cadPocket),floor);
assert.equal(c.readParameters().cadPockets,undefined);
assert.match($('area-summary').textContent,/Bolsões selecionados · 1/);
$('pick-cavity').dataset.cadPicking='true';
c.updateAreaUI();
assert.match($('pick-cavity').textContent,/Concluir \(1\)/);
$('pick-cavity').dataset.cadPicking='false';
c.operation='contours2d';
c.updateAreaUI();
assert.deepEqual(plain(c.readParameters().cadPockets),[floor,secondFloor]);
assert.match($('area-summary').textContent,/Bolsões selecionados · 2/);
c.pickCADPocketAt(50,50);
assert.equal(c.readParameters().cadPockets,undefined);
assert.deepEqual(plain(c.readParameters().cadPocket),floor);
c.applyParameterInputs(multipleFloors);c.updateAreaUI();
assert.equal(c.readParameters().contourOrder,'cavity');
assert.deepEqual(plain(c.readParameters().cadPockets),[floor,secondFloor]);
$('cavity-list').children[1].children[1].click();
assert.equal(c.readParameters().cadPockets,undefined);
assert.deepEqual(plain(c.readParameters().cadPocket),floor);
c.stepPocketFloorsForModel=()=>[floor];
c.updateAreaUI();assert.equal($('area-clear').disabled,false);
c.clearAreaSelection();assert.equal(c.readParameters().cadPocket,undefined);
c.projectSource=null;c.applyParameterInputs({...base,operation:'contours2d',areaMode:'silhouette'});c.updateAreaUI();
assert.equal(c.facePickerMode(),'faces');assert.equal($('contour-height-field').hidden,false);
console.log('PASS: shared CAD face picker, explicit/multiple profile clicks, ambiguous and invalid picks, floor Z, clearing selections and untouched STL controls.');

const cavityBindingStart=source.indexOf("$('pick-cavity').onclick=");
const cavityBindingEnd=source.indexOf("$('area-clear').onclick=",cavityBindingStart);
vm.runInContext(source.slice(cavityBindingStart,cavityBindingEnd),c);
vm.runInContext(appFunction('setAreaPicking'),c);
c.projectSource={step:{}};
c.applyParameterInputs({...base,areaMode:'silhouette'});
[c.yaw,c.pitch,c.roll]=[.2,.8,-.1];
$('pick-curved-boundary').click();
assert.equal($('areaMode').value,'cad-profile');
assert.equal(c.pickingArea,true);
c.updateAreaUI();
assert.equal($('pick-curved-boundary').attributes['aria-pressed'],'true');
assert.deepEqual([c.yaw,c.pitch,c.roll],[.2,.8,-.1],'the STEP contour picker keeps the current camera');
$('pick-curved-boundary').click();
assert.equal(c.pickingArea,false);
c.applyParameterInputs({...base,operation:'adaptive2d',areaMode:'cad-pocket'});
$('pick-cavity').click();
assert.equal(c.pitch,Math.PI/2,'cavity picking still opens in Top view');
assert.equal(c.pickingArea,true);
assert.equal($('pick-cavity').attributes['aria-pressed'],'true');
assert.equal($('pick-curved-boundary').attributes['aria-pressed'],'false');
c.pitch=-Math.PI/2;
c.pickCADPocketAt(50,50);
assert.equal(c.readParameters().cadPocket,undefined,'the bottom view cannot select a STEP opening');
c.pitch=Math.PI/2;
c.pickCADPocketAt(30,30);
assert.equal(c.readParameters().cadPocket,undefined,'invalid STEP floors do not turn into a mesh cavity');
c.pickCADPocketAt(50,50);
assert.deepEqual(plain(c.readParameters().cadPocket),floor);
assert.equal(c.pickingArea,false);
for(const operation of ['contours2d','adaptive2d']){
 c.applyParameterInputs({...base,operation,areaMode:'cad-pocket'});
 [c.yaw,c.pitch,c.roll]=[.2,.8,-.1];
 $('pick-curved-boundary').click();
 assert.deepEqual([c.yaw,c.pitch,c.roll],[.2,.8,-.1],operation+' keeps the current camera');
 assert.equal($('pick-curved-boundary').attributes['aria-pressed'],'true');
 assert.equal($('pick-cavity').attributes['aria-pressed'],'false');
 assert.equal($('area-message').textContent,operation==='contours2d'?'Clique nos fundos planos para adicionar ou remover bolsões. Conclua a seleção quando terminar.':'Clique no fundo plano visível do bolsão.');
 c.pickCADPocketAt(30,30);
 assert.equal(c.pickingArea,true,'a wall click is not accepted as a floor in an angled view');
 assert.equal(c.readParameters().cadPocket,undefined);
 c.pickCADPocketAt(50,50);
 assert.deepEqual(plain(c.readParameters().cadPocket),floor);
 if(operation==='contours2d'){
  assert.equal(c.pickingArea,true);
  $('pick-curved-boundary').click();
  assert.deepEqual(plain(c.readParameters().cadPocket),floor);
 }
 assert.equal(c.pickingArea,false);
}
c.adaptive2DSTEPFootprint=()=>({boundarySegments:[[[1,1],[2,2]]]});
$('pick-silhouette').click();
const cadSilhouette=[];
c.drawProfileGeometry(point=>point,(...line)=>cadSilhouette.push(line));
assert.equal(cadSilhouette.length,1,'only the original CAD outline is rendered');
assert.deepEqual(plain(cadSilhouette[0].slice(0,2)),[[1,1,0],[2,2,0]]);
c.toolLibrary={getDefaultForOperation:()=>({id:'tool-flat',tool:'flat',toolNumber:1,diameter:4,flute:15,feed:1750,plunge:300,rpm:15000})};
vm.runInContext(appFunction('applyNewOperationTool'),c);
for(const [drawing,step,mode] of [[null,false,'cavity'],[null,true,'cad-pocket'],[{},false,'dxf-profile']]){
 c.model={...model,dxf:drawing};c.projectSource=step?{step:{}}:null;
 $('adaptive2dRampAngle').value='7';
 c.applyNewOperationTool('adaptive2d');
 assert.equal(c.readParameters().adaptive2dRampAngle,4,'a new operation restores the numeric helix angle');
 assert.equal(c.readParameters().areaMode,mode,'a new operation starts in the appropriate geometry mode');
}
console.log('PASS: 2D Adaptive shares mesh face, silhouette and DXF controls and picks the original STEP floor from the face or cavity button.');

for(const language of INTERFACE_LANGUAGES){
 const help=translateText(CAM_HELP.profileRampAngle.text,language);
 assert.match(help,/45°/);
 assert.match(help,/90°/);
 if(language==='pt')continue;
 assert.notEqual(help,CAM_HELP.profileRampAngle.text,language);
 const error='A rampa é curta demais para a precisão de saída. Reduza o ângulo ou aumente a descida.';
 assert.notEqual(translateText(error,language),error,language);
}
