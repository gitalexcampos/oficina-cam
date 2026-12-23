import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {reportMillimeters} from '../../../src/ui/unit-display.js';
import {isSpecialMill} from '../../../src/tools/cutter.js';
import {selectedCavities} from '../../../src/cam/3d/cavity.js';
import {defaultLibraryTools,defaultToolForOperation,validateLibraryTool} from '../../../src/tools/tool-library.js';

const source=fs.readFileSync('src/app/app.js','utf8');
function appFunction(name){
 const match=new RegExp('(?:^|\\n)((?:async )?function '+name+'\\()').exec(source);assert.ok(match,name);
 const start=match.index+(source[match.index]==='\n'?1:0);
 for(let end=source.indexOf('\n',start);end>=0;end=source.indexOf('\n',end+1)){
  const candidate=source.slice(start,end);try{new vm.Script(candidate);return candidate;}catch{}
 }
 throw Error('Cannot isolate '+name);
}
function element(){return {get value(){return this._value??'';},set value(v){this._value=String(v);},hidden:false,checked:false,disabled:false,style:{},dataset:{},classList:{toggle(){}},listeners:{},addEventListener(type,fn){this.listeners[type]=fn;},dispatch(type){this.listeners[type]?.();},click(){if(!this.disabled)this.onclick?.();}};}
const defaults={operation:'parallel',parallelAngle:45,smoothPath:false,smoothingTolerance:.01,direction:'x',tool:'ball',diameter:4,flute:15,flutes:2,reach:40,depth:2,step:.5,feed:1800,plunge:300,rpm:15000,areaMode:'stock'};
function harness(){
 const nodes=new Map(),strategies=['parallel','face','rough','adaptive3d','contours2d','profile2d'].map(op=>({...element(),dataset:{op}}));
 const c={operation:'parallel',editingId:null,editingDirty:false,draftPending:false,projectDefaultParameters:{...defaults,smoothPath:true,smoothingTolerance:.5},selectedFaces:new Set(),cavitySelections:[],profileTabPoints:[],projectIOBusy:false,worker:null,cavityWorker:null,recalculationRun:null,rotationPending:false,
  ids:vm.runInNewContext(source.match(/,ids=(\[[^\n]*?\]);let model=/)[1]),structuredClone,Set,isSpecialMill,selectedCavities,validateLibraryTool,
  $(id){if(!nodes.has(id))nodes.set(id,element());return nodes.get(id);},
  document:{querySelectorAll(){return strategies;},querySelector(selector){return strategies.find(b=>selector.includes('"'+b.dataset.op+'"'));}},
  toolLibrary:{getDefaultForOperation:op=>defaultToolForOperation(defaultLibraryTools(),op)},camWorkspace:{open(){}},updateToolNumberWarning(){return '';},status(){},invalidate(){c.invalidations++;c.result=null;},invalidations:0,
 };
 for(const id of c.ids)c.$(id).value=Object.hasOwn(defaults,id)?defaults[id]:0;
 c.reportMillimeters=reportMillimeters;vm.createContext(c);vm.runInContext(['readParameters','captureProjectParameters','applyParameterInputs','resetDraft','applyMaterialPreset','applyNewOperationTool','applyLibraryTool','operationOptimizationText'].map(appFunction).join('\n'),c);
 vm.runInContext(source.split('\n').find(line=>line.startsWith("for(const b of document.querySelectorAll('[data-op]'))b.onclick=")),c);
 vm.runInContext(source.split('\n').find(line=>line.startsWith("$('smoothPath').addEventListener")),c);
 // Attach the actual numeric field input handler to verify recalculation.
 const eventLine=source.split('\n').find(line=>line.startsWith('for(const id of ids)$(id).addEventListener'));c.setupIds=[];c.setupChanged=()=>{};vm.runInContext(eventLine,c);
 return {c,strategies};
}
const html=fs.readFileSync('src/index.html','utf8'),panel=html.slice(html.indexOf('<div id="parallel-smoothing-fields"'),html.indexOf('<div id="contour-fields"'));
assert.match(panel,/<input id="smoothPath" type="checkbox"> Suavizar percurso/);assert.match(panel,/<label id="smoothing-tolerance-field" hidden>/);
assert.match(panel,/<input id="smoothingTolerance" type="number" value="0.01" min="0" step="any">/);
{
 const {c,strategies}=harness();strategies[0].click();assert.equal(c.readParameters().smoothPath,false);assert.equal(c.readParameters().smoothingTolerance,.01);assert.equal(c.$('smoothing-tolerance-field').hidden,true);
 c.result={};c.$('smoothPath').checked=true;c.$('smoothPath').dispatch('change');assert.equal(c.result,null);assert.equal(c.$('smoothing-tolerance-field').hidden,false);
 c.result={};c.$('smoothingTolerance').value='.025';c.$('smoothingTolerance').dispatch('input');assert.equal(c.result,null);assert.equal(c.readParameters().smoothingTolerance,.025);
 for(const b of strategies){b.click();assert.equal(c.$('parallel-smoothing-fields').hidden,b.dataset.op!=='parallel');for(const field of ['smoothPath','smoothingTolerance'])assert.equal(Object.hasOwn(c.readParameters(),field),b.dataset.op==='parallel');}
}
{
 const {c}=harness();
 c.applyParameterInputs({...defaults,smoothPath:true,smoothingTolerance:.02});assert.equal(c.$('smoothPath').checked,true);assert.equal(c.$('smoothingTolerance').value,'0.02');assert.equal(c.$('smoothing-tolerance-field').hidden,false);
 c.applyMaterialPreset({feed:2000,plunge:333,rpm:18000,step:.1});c.applyLibraryTool(defaultLibraryTools()[1]);c.applyNewOperationTool('parallel');
 assert.equal(c.readParameters().smoothPath,true);assert.equal(c.readParameters().smoothingTolerance,.02,'presets and cutter changes preserve both smoothing controls');assert.equal(c.readParameters().parallelAngle,45);
 const legacy={...defaults};delete legacy.smoothPath;delete legacy.smoothingTolerance;c.applyParameterInputs(legacy);
 assert.equal(c.$('smoothPath').checked,false);assert.equal(c.$('smoothingTolerance').value,'0.01','missing legacy values do not inherit current editor or project defaults');assert.equal(c.$('smoothing-tolerance-field').hidden,true);
 c.applyParameterInputs({...defaults,smoothPath:false,smoothingTolerance:.03});assert.equal(c.readParameters().smoothingTolerance,.03,'explicit saved tolerance wins even when disabled');
 c.applyParameterInputs({...defaults,smoothPath:true,smoothingTolerance:null});assert.equal(c.$('smoothingTolerance').value,'');assert.equal(c.captureProjectParameters().smoothingTolerance,null,'autosaved blank draft stays blank');
 c.resetDraft();assert.equal(c.$('smoothPath').checked,false);assert.equal(c.readParameters().smoothingTolerance,.01);assert.equal(c.$('smoothing-tolerance-field').hidden,true);
}
{
 const {c}=harness(),pathSmoothing={removedPoints:24,effectiveTolerance:.01,maxDeviation:.008};
 const text=c.operationOptimizationText({p:{operation:'parallel',smoothPath:true},pathSmoothing});
 for(const term of ['24 pontos removidos','tolerância 0.010 mm','desvio máximo 0.008 mm'])assert.ok(text.includes(term));
 assert.doesNotMatch(c.operationOptimizationText({p:{operation:'parallel',smoothPath:false},pathSmoothing}),/Suavização:/);
}
console.log('Smoothing UI: optional visibility, input invalidation, defaults, legacy/draft restoration, cutter/preset isolation and result summary passed.');
