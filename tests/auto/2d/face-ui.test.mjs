import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {resolveFacePasses,resolveMachiningLimits,resolveOrigin} from '../../../src/cam/engine.js';
import {selectedCavities} from '../../../src/cam/3d/cavity.js';

// Execute the operation editor callbacks; the geometry summary uses the real
// planner so its pass count, depth and G54 values agree with exported paths.
const source=fs.readFileSync('src/app/app.js','utf8');
function appFunction(name){
 const match=new RegExp('(?:^|\\n)(function '+name+'\\()').exec(source);assert.ok(match,name);
 const start=match.index+(source[match.index]==='\n'?1:0);
 for(let end=source.indexOf('\n',start);end>=0;end=source.indexOf('\n',end+1)){
  const candidate=source.slice(start,end);try{new vm.Script(candidate);return candidate;}catch{}
 }
 throw Error('Cannot isolate '+name);
}
function element(){return {value:'0',checked:false,disabled:false,hidden:false,textContent:'',style:{},dataset:{},options:[],listeners:{},classList:{toggle(){}},addEventListener(type,handler){this.listeners[type]=handler;},change(){this.listeners.change?.({target:this});},click(){if(!this.disabled)this.onclick?.();}};}
const nodes=new Map(),$=id=>{if(!nodes.has(id))nodes.set(id,element());return nodes.get(id);};
const strategies=['parallel','rough','face','contours2d','adaptive3d','profile2d'].map(op=>({...element(),dataset:{op}}));
const model={size:[40,30,10],triangles:[]};
const base={operation:'face',libraryToolId:'tool-flat',tool:'flat',diameter:4,flute:15,flutes:2,reach:40,feed:1800,plunge:300,rpm:15000,step:1,depth:.5,top:2.5,safe:10,allowance:0,marginX:1,marginY:2,bottomMargin:0,faceZ:0,faceExtension:2,facePattern:'zigzag',faceMarginX:0,faceMarginY:0,faceExtraPasses:1,faceMultiPass:false,areaMode:'stock',originRef:'stock',originPoint:4,originZ:'stock-top',originAxis:'x+',limitTopRef:'stock-top',limitTopOffset:0,limitBottomRef:'model-bottom',limitBottomOffset:0};
const c={$,model,operation:'face',projectDefaultParameters:base,projectIOBusy:false,selectedFaces:new Set(),cavitySelections:[],profileTabPoints:[],pickingProfileTabs:false,pickingArea:false,editingId:null,editingDirty:false,draftPending:false,draftNeedsAreaReview:false,selectedOperationId:null,
 ids:vm.runInNewContext(source.match(/,ids=(\[[^\n]*?\]);let model=/)[1]),selectedCavities,resolveFacePasses,resolveMachiningLimits,resolveOrigin,structuredClone,
 document:{querySelectorAll:()=>strategies,querySelector:selector=>strategies.find(button=>selector.includes('"'+button.dataset.op+'"'))},
 status(){},applyNewOperationTool(){},invalidations:0,result:{paths:[[[0,0,0],[1,1,0]]]},invalidate(){c.invalidations++;c.result=null;c.updateFacePreview();}
};
for(const [key,value] of Object.entries(base))if(c.ids.includes(key))$(key).value=String(value);
$('operation-library-select').options=[{value:'tool-flat'}];
vm.createContext(c);vm.runInContext(['readParameters','captureProjectParameters','resetDraft','applyParameterInputs','currentLimits','currentOrigin','updateFacePreview'].map(appFunction).join('\n'),c);
vm.runInContext(source.split('\n').find(line=>line.startsWith("for(const b of document.querySelectorAll('[data-op]'))b.onclick=")),c);
vm.runInContext(source.split('\n').find(line=>line.startsWith("$('faceMultiPass').addEventListener")),c);
c.updateFacePreview();
assert.equal(c.readParameters().faceMultiPass,false);
assert.equal($('face-extra-passes-field').hidden,true);assert.equal($('depthlabel').style.display,'none');
assert.match($('face-summary').textContent,/Sem descida/);
$('faceExtraPasses').value='';assert.equal(c.captureProjectParameters().faceExtraPasses,1,'inactive unfinished pass count does not block a top-only operation');

$('faceMarginX').value='4';$('faceMarginY').value='7';$('faceExtraPasses').value='3';$('faceMultiPass').checked=true;
$('faceMultiPass').change();
assert.equal(c.invalidations,1);assert.equal(c.result,null);
assert.equal($('face-extra-passes-field').hidden,false);assert.equal($('depthlabel').style.display,'block');
assert.equal($('depth-caption').textContent,'Descida máxima por camada · mm');
assert.match($('face-summary').textContent,/4 passagens: topo \+ 3 extras/);
assert.match($('face-summary').textContent,/Remoção total: 1\.500 mm/);
assert.match($('face-summary').textContent,/Plano final: G54 Z-1\.500 mm/);
const saved=c.captureProjectParameters();
assert.equal(saved.faceMarginX,4);assert.equal(saved.faceMarginY,7);assert.equal(saved.faceExtraPasses,3);assert.equal(saved.faceMultiPass,true);
assert.equal(saved.marginX,1);assert.equal(saved.marginY,2,'extra facing coverage does not change setup margins');

$('areaMode').value='silhouette';c.updateFacePreview();
assert.equal($('faceMarginX').disabled,true);assert.equal($('faceMarginY').disabled,true);assert.equal($('face-margin-note').hidden,false);
assert.equal($('faceMarginX').value,'4','changing the selected area retains the operation values');
$('areaMode').value='stock';c.updateFacePreview();assert.equal($('faceMarginX').disabled,false);
$('faceExtraPasses').value='100';c.updateFacePreview();assert.match($('face-summary').textContent,/limite|base|profundidade/i);

c.resetDraft();assert.equal($('faceMultiPass').checked,false);assert.equal($('faceMarginX').value,'0');assert.equal($('faceMarginY').value,'0');assert.equal($('faceExtraPasses').value,'1');
c.applyParameterInputs(saved);c.updateFacePreview();assert.equal($('faceMultiPass').checked,true);assert.equal($('faceMarginX').value,'4');assert.equal($('faceMarginY').value,'7');assert.equal($('faceExtraPasses').value,'3');
const legacy={...saved};for(const key of ['faceMultiPass','faceMarginX','faceMarginY','faceExtraPasses'])delete legacy[key];
c.applyParameterInputs(legacy);c.updateFacePreview();assert.equal($('faceMultiPass').checked,false);assert.equal($('faceMarginX').value,'0');assert.equal($('faceExtraPasses').value,'1');
c.operation='parallel';const other=c.readParameters();for(const key of ['faceMultiPass','faceMarginX','faceMarginY','faceExtraPasses'])assert.equal(other[key],undefined);

console.log('PASS: facing editor defaults, independent XY margins, multi-pass summary from real planner, change invalidation, selected-area restrictions, saved-operation restore and legacy/new-draft reset.');
