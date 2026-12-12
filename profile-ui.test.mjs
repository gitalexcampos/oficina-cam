import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {profileSilhouetteLoops,selectedCADProfiles,cadProfileParameters} from './dist/profile-2d.js';
import {selectedCavities} from './dist/cavity.js';

// Run the real editor callbacks with lightweight DOM/rendering doubles. The
// silhouette and snap coordinates come from the production geometry helper.
const source=fs.readFileSync('dist/app.js','utf8');
function appFunction(name){
 const match=new RegExp('(?:^|\\n)(function '+name+'\\()').exec(source);assert.ok(match,name);
 const start=match.index+(source[match.index]==='\n'?1:0);
 for(let end=source.indexOf('\n',start);end>=0;end=source.indexOf('\n',end+1)){
  const candidate=source.slice(start,end);try{new vm.Script(candidate);return candidate;}catch{}
 }
 throw Error('Cannot isolate '+name);
}
const plain=value=>JSON.parse(JSON.stringify(value));
function element(){return {value:'0',checked:false,disabled:false,hidden:false,textContent:'',style:{},dataset:{},children:[],attributes:{},options:[],classList:{toggle(){}},setAttribute(name,value){this.attributes[name]=value;},replaceChildren(){this.children=[];},append(...items){this.children.push(...items);},click(){if(!this.disabled)this.onclick?.();}};}
const nodes=new Map(),messages=[],listeners=new Map();
const $=id=>{if(!nodes.has(id))nodes.set(id,element());return nodes.get(id);};
const strategies=['parallel','rough','face','contours2d','adaptive3d','profile2d'].map(op=>({...element(),dataset:{op}}));
const model={size:[40,30,6],triangles:[[0,0,0,40,0,0,40,30,0],[0,0,0,40,30,0,0,30,0],[0,0,-6,40,30,-6,40,0,-6],[0,0,-6,0,30,-6,40,30,-6]]};
const base={operation:'profile2d',libraryToolId:'tool-flat',profilePassMode:'multiple',profileWidth:2,profileRampAngle:3,profileTabShape:'rectangular',profileTabWidth:4,profileTabHeight:1,profileTabPosition:'manual',profileTabSpacing:32,profileTabCount:4,tool:'flat',diameter:4,flute:15,flutes:2,reach:40,feed:1750,plunge:300,rpm:15000,step:1,depth:2,top:0,allowance:0,areaMode:'silhouette'};
const c={$,model,projectSource:null,cadProfileSelections:[],operation:'profile2d',profileTabPoints:[],pickingProfileTabs:false,profileSilhouetteCache:new WeakMap(),selectedFaces:new Set(),cavitySelections:[],pickingArea:false,pickingZero:false,cavityWorker:null,worker:null,projectIOBusy:false,editingId:null,editingDirty:false,draftPending:false,draftNeedsAreaReview:false,selectedOperationId:null,projectDefaultParameters:base,
 ids:vm.runInNewContext(source.match(/,ids=(\[[^\n]*?\]);let model=/)[1]),profileSilhouetteLoops,selectedCADProfiles,cadProfileParameters,selectedCavities,structuredClone,Math,Number,Array,Object,Map,Set,WeakMap,
 document:{createElement:element,querySelectorAll:()=>strategies,querySelector:selector=>strategies.find(button=>selector.includes('"'+button.dataset.op+'"')),addEventListener(type,handler){listeners.set(type,handler);}},
 faceProjection:([x,y,z])=>[x*10,y*10,z],pitch:Math.PI/2,yaw:0,roll:0,workAxisAngle:()=>0,
 status(message,kind){messages.push({message,kind});},clearSimulation(){},cancelCavityDetection(){},draw(){},setZeroPicking(value){c.pickingZero=value;},setAreaPicking(value){c.pickingArea=value;},applyNewOperationTool(){},
 invalidate(){c.invalidations++;c.result=null;c.updateProfileUI();},invalidations:0,updateAreaUI(){c.updateProfileUI();},result:{paths:[[[0,0,0],[1,1,0]]]},
};
for(const [key,value] of Object.entries(base))if(c.ids.includes(key))$(key).value=String(value);
$('profileTabs').checked=true;$('operation-library-select').options=[{value:'tool-flat'}];
vm.createContext(c);
const functions=['readParameters','captureProjectParameters','resetDraft','applyParameterInputs','profileGeometryLoops','updateProfileUI','setProfileTabPicking','profileNearestPoint','pickProfileTabAt','leaveGeometrySelection','drawProfileGeometry'];
vm.runInContext(functions.map(appFunction).join('\n'),c);
vm.runInContext(source.split('\n').find(line=>line.startsWith("for(const b of document.querySelectorAll('[data-op]'))b.onclick=")),c);
const bindingStart=source.indexOf("$('profile-silhouette').onclick="),bindingEnd=source.indexOf('function updateAreaUI(){',bindingStart);
vm.runInContext(source.slice(bindingStart,bindingEnd),c);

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
assert.equal($('silhouette-side-field').hidden,true);assert.equal($('contours-silhouette').hidden,true);assert.equal(c.readParameters().silhouetteSide,undefined);
c.applyParameterInputs(base);assert.equal($('silhouetteSide').value,'outside');assert.equal(c.readParameters().silhouetteSide,'outside');c.updateProfileUI();assert.equal($('silhouette-side-field').hidden,false);
$('silhouetteSide').value='inside';const insideProfile=c.captureProjectParameters();assert.equal(insideProfile.silhouetteSide,'inside');c.resetDraft();assert.equal($('silhouetteSide').value,'outside');c.applyParameterInputs(insideProfile);assert.equal(c.readParameters().silhouetteSide,'inside');c.updateProfileUI();assert.match($('profile-silhouette-status').textContent,/lado interno/);
c.applyParameterInputs({...base,operation:'contours2d',areaMode:'faces',areaFaces:[0]});c.updateProfileUI();assert.equal($('silhouetteSide').value,'inside');assert.equal($('silhouette-side-field').hidden,true);assert.equal($('contours-silhouette').hidden,false);
c.selectedFaces=new Set([0]);c.cavitySelections=[{seed:[1,1]}];c.pickingArea=true;c.pickingProfileTabs=true;
const previousInvalidations=c.invalidations;$('contours-silhouette').click();assert.equal(c.invalidations,previousInvalidations+1);assert.equal($('areaMode').value,'silhouette');assert.equal(c.selectedFaces.size,0);assert.equal(c.cavitySelections.length,0);assert.equal(c.pickingArea,false);assert.equal(c.pickingProfileTabs,false);assert.equal($('silhouette-side-field').hidden,false);assert.equal(c.readParameters().silhouetteSide,'inside');
$('silhouetteSide').value='outside';const outsideFinish=c.captureProjectParameters();c.applyParameterInputs(insideProfile);assert.equal(c.readParameters().silhouetteSide,'inside');c.applyParameterInputs(outsideFinish);assert.equal(c.readParameters().silhouetteSide,'outside');assert.equal(c.readParameters().profileTabs,undefined);
const drawn=[];c.drawProfileGeometry(point=>point,(...line)=>drawn.push(line));assert.ok(drawn.length>=4,'the whole silhouette is visible for planar finishing');
c.resetDraft();assert.equal($('silhouetteSide').value,'inside','new planar finish cannot inherit another operation side');
console.log('PASS: profile editor restores independent guide snapshots, resets new drafts, toggles applicable controls, snaps manual guides to external chains and requires review after model changes.');

// Pick two original edge chains without leaving the picker, then remove one.
const cadA={matchKey:'wire:a',z:0,points:[[0,0],[10,0],[10,10],[0,10]]};
const cadB={matchKey:'wire:b',z:0,points:[[20,0],[30,0],[30,10],[20,10]]};
c.projectSource={step:{}};c.originalModel=model;c.stepProfilesForModel=()=>[cadA,cadB];
c.operation='profile2d';c.pickingArea=true;$('areaMode').value='cad-profile';
vm.runInContext(appFunction('pickCADProfileAt'),c);
c.pickCADProfileAt(50,0);c.pickCADProfileAt(250,0);
assert.equal(c.pickingArea,true);
assert.deepEqual(plain(c.readParameters().cadProfiles),[cadA,cadB]);
c.pickCADProfileAt(50,0);
assert.deepEqual(plain(c.readParameters().cadProfile),cadB);
