import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {isSpecialMill} from '../../../src/tools/cutter.js';
import {selectedCavities} from '../../../src/cam/3d/cavity.js';
import {defaultLibraryTools,defaultToolForOperation,validateLibraryTool} from '../../../src/tools/tool-library.js';
import {CAM_HELP} from '../../../src/ui/help-content.js';

// Execute the production form handlers. Only DOM/rendering and invalidation
// side effects are doubled; no copied migration or parameter-reading logic.
const source=fs.readFileSync('src/app/app.js','utf8');
function appFunction(name){
 const match=new RegExp('(?:^|\\n)((?:async )?function '+name+'\\()').exec(source);assert.ok(match,name);
 const start=match.index+(source[match.index]==='\n'?1:0);
 for(let end=source.indexOf('\n',start);end>=0;end=source.indexOf('\n',end+1)){
  const candidate=source.slice(start,end);try{new vm.Script(candidate);return candidate;}catch{}
 }
 throw Error('Cannot isolate '+name);
}
function element(){return {get value(){return this._value??'';},set value(v){this._value=String(v);},hidden:false,checked:false,disabled:false,style:{},dataset:{},classList:{toggle(){}},click(){if(!this.disabled)this.onclick?.();}};}
const defaults={operation:'parallel',parallelAngle:0,direction:'x',tool:'ball',diameter:4,flute:15,flutes:2,reach:40,depth:2,step:.5,feed:1800,plunge:300,rpm:15000,areaMode:'stock'};
function harness(extraStrategies=[]){
 const nodes=new Map(),strategies=['parallel','face','rough','adaptive3d','contours2d','profile2d',...extraStrategies].map(op=>({...element(),dataset:{op}}));
 const c={operation:'parallel',editingId:null,editingDirty:false,draftPending:false,projectDefaultParameters:defaults,selectedFaces:new Set(),cavitySelections:[],profileTabPoints:[],projectIOBusy:false,worker:null,cavityWorker:null,recalculationRun:null,rotationPending:false,
  ids:vm.runInNewContext(source.match(/,ids=(\[[^\n]*?\]);let model=/)[1]),structuredClone,Set,isSpecialMill,selectedCavities,validateLibraryTool,
  $(id){if(!nodes.has(id))nodes.set(id,element());return nodes.get(id);},
  document:{querySelectorAll(){return strategies;},querySelector(selector){return strategies.find(b=>selector.includes('"'+b.dataset.op+'"'));}},
  toolLibrary:{getDefaultForOperation:op=>defaultToolForOperation(defaultLibraryTools(),op)},
  camWorkspace:{open(){}},updateToolNumberWarning(){return '';},status(){},invalidate(){c.invalidations++;},invalidations:0,
 };
 for(const id of c.ids)c.$(id).value=Object.hasOwn(defaults,id)?defaults[id]:0;
 vm.createContext(c);
 vm.runInContext(['readParameters','captureProjectParameters','applyParameterInputs','resetDraft','applyMaterialPreset','applyNewOperationTool','applyLibraryTool','operationOptimizationText'].map(appFunction).join('\n'),c);
 vm.runInContext(source.split('\n').find(line=>line.startsWith("for(const b of document.querySelectorAll('[data-op]'))b.onclick=")),c);
 return {c,strategies};
}
const html=fs.readFileSync('src/index.html','utf8'),workspace=fs.readFileSync('src/ui/workspace.js','utf8');
assert.match(html,/<label id="parallel-angle-field">Ângulo dos passes · °<input id="parallelAngle" type="number" value="0" step="any">/);
assert.doesNotMatch(html.match(/<input id="parallelAngle"[^>]*>/)[0],/\b(?:min|max)=/,'signed angles and full turns remain editable');
assert.match(workspace,/\$\('parallelAngle'\)\.closest\('section'\);page\('strategy','Passadas'/);
assert.match(CAM_HELP.parallelAngle.text,/0°.*90°.*45°/);assert.match(CAM_HELP.parallelAngle.text,/G54/);
{
 const {c,strategies}=harness();
 for(const b of strategies){b.click();assert.equal(c.$('parallel-angle-field').hidden,b.dataset.op!=='parallel');assert.equal(c.$('direction-field').hidden,!['face','rough'].includes(b.dataset.op));}
 c.operation='parallel';
 for(const value of [-450,-22.5,0,45,90,450]){c.$('parallelAngle').value=value;assert.equal(c.readParameters().parallelAngle,value);assert.equal(c.captureProjectParameters().parallelAngle,value);}
 c.operation='face';c.$('direction').value='y';assert.equal(c.readParameters().direction,'y');assert.equal(Object.hasOwn(c.readParameters(),'parallelAngle'),false,'hidden angle does not become another operation parameter');
}
{
 const {c}=harness();
 for(const [input,expected] of [[{direction:'y'},90],[{direction:'x'},0],[{},0],[{direction:'y',parallelAngle:0},0],[{direction:'x',parallelAngle:-37.5},-37.5],[{parallelAngle:450},450]]){
  c.$('parallelAngle').value=123;c.applyParameterInputs({...defaults,parallelAngle:undefined,...input});
  assert.equal(c.readParameters().parallelAngle,expected,'restore snapshot independently from prior editor/default');
 }
 c.applyParameterInputs({...defaults,parallelAngle:null});assert.equal(c.$('parallelAngle').value,'');assert.equal(c.captureProjectParameters().parallelAngle,null,'unfinished autosave field remains blank');
 c.applyParameterInputs({...defaults,parallelAngle:-37.5});const before=c.readParameters().parallelAngle;
 c.applyMaterialPreset({feed:2000,plunge:333,rpm:18000,step:.1});assert.equal(c.readParameters().parallelAngle,before,'material changes never change pass direction');
 c.applyLibraryTool(defaultLibraryTools()[1]);assert.equal(c.readParameters().parallelAngle,before,'applying a cutter never changes pass direction');
 c.applyNewOperationTool('parallel');assert.equal(c.readParameters().parallelAngle,before,'tool defaults do not silently reset a restored direction');
 c.resetDraft();assert.equal(c.readParameters().parallelAngle,0,'a genuinely new operation starts along X');
 c.applyParameterInputs({...defaults,operation:'parallel',parallelMultiLayer:true,depth:2});
 assert.equal(c.$('depthlabel').style.display,'block');
 assert.equal(c.readParameters().parallelMultiLayer,true);
 c.applyParameterInputs({...defaults,operation:'parallel'});
 assert.equal(c.$('depthlabel').style.display,'none');
 assert.equal(c.readParameters().parallelMultiLayer,undefined);
 assert.ok(c.invalidations>0);
}
{
 const {c}=harness();
 const text=c.operationOptimizationText({p:{operation:'parallel',parallelAngle:-315},links:{smoothLoops:8,loopArcs:6,directLinks:2,localRetracts:1},pathArcs:[[{plane:'G17'},{plane:'G18'}]]});
 for(const term of ['Ângulo 45° em G54','8 viradas suaves (6 em arco XY)','2 arcos XY/XZ','2 ligações sem retração','1 ligações com retração reduzida'])assert.ok(text.includes(term),term);
 assert.match(c.operationOptimizationText({p:{operation:'parallel',direction:'y'}}),/Ângulo 90° em G54/);
 assert.equal(c.operationOptimizationText({p:{operation:'face',parallelAngle:45}}),'');
}
// The same pass form owns the experimental cavity-link opt-in.
{
 const {c}=harness(['adaptive2d']);
 c.operation='adaptive2d';
 assert.equal(c.readParameters().optimizeAdaptiveLinks,undefined);
 c.$('optimizeAdaptiveLinks').checked=true;
 assert.equal(c.captureProjectParameters().optimizeAdaptiveLinks,true);
 c.operation='parallel';
 assert.equal(c.readParameters().optimizeAdaptiveLinks,undefined);
 c.applyParameterInputs({...defaults,operation:'adaptive2d',optimizeAdaptiveLinks:true});
 assert.equal(c.$('optimizeAdaptiveLinks').checked,true);
 c.applyParameterInputs({...defaults,operation:'adaptive2d'});
 assert.equal(c.$('optimizeAdaptiveLinks').checked,false);
 c.$('optimizeAdaptiveLinks').checked=true;
 c.resetDraft();
 assert.equal(c.$('optimizeAdaptiveLinks').checked,false);
}
console.log('Parallel angle UI: signed input, visibility, legacy migration, snapshots, preset/tool isolation and result summary passed.');
