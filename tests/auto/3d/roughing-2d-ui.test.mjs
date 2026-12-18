import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {parseProject,serializeProject} from '../../../src/projects/project.js';
import {translateText} from '../../../src/i18n/i18n.js';
import {operationNames} from '../../../src/postprocessors/program.js';
import {rotateModel} from '../../../src/cam/engine.js';
import {detectCavity,selectedCavities} from '../../../src/cam/3d/cavity.js';
import {demoContours2D} from '../../../src/cam/2d/contours-2d.js';
import {rotateOperationRegions} from '../../../src/projects/setup-update.js';

const source=fs.readFileSync('src/app/app.js','utf8');
const html=fs.readFileSync('src/index.html','utf8');
const strategy=html.match(/<select id="roughing2dStrategy">(.*?)<\/select>/)[1];
assert.match(strategy,/value="contour" selected>Desbaste comum/);
assert.deepEqual([...strategy.matchAll(/value="(\w+)"/g)].map(m=>m[1]),['contour','engagement','trochoidal','auto']);
assert.match(html,/<select id="roughing2dStrategy">[^]*?<\/select><\/label><div id="adaptive2d-motion-field" hidden><label>Movimento no Mach3/);
assert.match(html,/<select id="adaptive2dMotion"><option value="hybrid" selected>/);
assert.match(html,/<button data-op="adaptive2d" hidden>/);
assert.match(translateText(strategy,'en'),/Standard roughing.*Adaptive.*Trochoidal.*automatic trochoidal/);
assert.match(translateText(strategy,'es'),/Desbaste convencional/);
const fields=new Map();
function $(id){
 if(!fields.has(id))fields.set(id,{value:'',hidden:false,checked:false,options:[],style:{},dataset:{},setAttribute(k,v){this[k]=v;},
  addEventListener(type,fn){this[type]=fn;},click(){this.onclick?.();},classList:{toggle(){}}});
 return fields.get(id);
}
const buttons=['adaptive2d','contours2d','parallel'].map(op=>Object.assign($(op),{dataset:{op}}));
const editor=vm.createContext({$,operationNames,structuredClone,projectDefaultParameters:{},selectedFaces:new Set(),
 document:{querySelector:s=>buttons.find(b=>s.includes('"'+b.dataset.op+'"')),querySelectorAll:()=>buttons},
 operation:'contours2d',editingId:null,model:{},projectSource:null,projectIOBusy:false,cavityWorker:null,worker:null,recalculationRun:null,
 ids:['areaMode','step','diameter','depth','feed','tool','allowance','adaptive2dRampAngle','silhouetteSide'],
 invalidate(){editor.result=null;editor.updateMeshUI();},selectedCavities,status(){}});
for(const name of ['readParameters','applyParameterInputs','resetDraft','updateMeshUI','changeRoughing2dStrategy',
 'adaptiveStrategyName','adaptive2dStatus','adaptive2dWarning','startNewOperation','adaptiveCADJob']){
 const start=source.indexOf('function '+name+'(');
 assert.ok(start>=0,name);
 for(let end=source.indexOf('\n',start);end>=0;end=source.indexOf('\n',end+1)){
  const fn=source.slice(start,end);
  try{new vm.Script(fn);}catch{continue;}
  vm.runInContext(fn,editor);break;
 }
 assert.equal(typeof editor[name],'function');
}
for(const prefix of ["for(const b of document.querySelectorAll('[data-op]'))b.onclick=",
 "$('roughing2dStrategy').addEventListener","$('adaptive2dMotion').addEventListener","$('adaptive2dHelixDiameter').addEventListener"])
 vm.runInContext(source.split('\n').find(s=>s.startsWith(prefix)),editor);
function choose(v){$('roughing2dStrategy').value=v;$('roughing2dStrategy').change();}
const base={operation:'contours2d',step:2.7,diameter:4,feed:1234,depth:2,tool:'flat',allowance:.17,
 areaMode:'silhouette',silhouetteSide:'outside',contourMultiLayer:true};
editor.applyParameterInputs(base);
assert.equal($('roughing2dStrategy').value,'contour');
assert.equal($('adaptive2d-motion-field').hidden,true);
assert.equal(editor.readParameters().adaptive2dStrategy,undefined);
editor.editingId=6;editor.result={paths:[1]};$('operation-name').value='Minha operação';
choose('engagement');
assert.equal(editor.result,null);assert.equal(editor.editingId,6);
assert.equal($('operation-name').value,'Minha operação');
const first=editor.readParameters();
assert.equal(first.operation,'adaptive2d');assert.equal(first.adaptive2dMotion,'hybrid');
assert.equal(first.adaptive2dHelixDiameter,undefined);assert.equal(first.adaptive2dRampAngle,4);
assert.equal(first.contourMultiLayer,undefined);assert.equal(first.step,1);
assert.equal($('step').max,'2');assert.equal($('adaptive2dHelixDiameter').max,'3.2');
$('step').value='0.48';$('adaptive2dHelixDiameter').value='2.1';$('adaptive2dHelixDiameter').input();
$('adaptive2dRampAngle').value='3.5';
for(const mode of ['engagement','auto','trochoidal']){
 for(const motion of ['hybrid','exact','continuous']){
  choose(mode);$('adaptive2dMotion').value=motion;$('adaptive2dMotion').change();
  const p=structuredClone(editor.readParameters());
  assert.equal($('adaptive2d-motion-field').hidden,false);
  assert.equal(p.adaptive2dStrategy,mode);assert.equal(p.adaptive2dMotion,motion);
  assert.equal(p.adaptive2dHelixDiameter,2.1);assert.equal(p.adaptive2dRampAngle,3.5);
  assert.equal(p.step,.48);assert.equal(p.optimizeAdaptiveLinks,undefined);
  for(const key of ['areaMode','silhouetteSide','feed','diameter','allowance','depth','tool'])assert.equal(p[key],base[key]);
  assert.equal($('adaptive2d-continuous-hint').hidden,motion!=='continuous');
  const doc={originalModel:{size:[10,10,1],triangles:[[0,0,-1,10,0,0,0,10,0]]},tools:[],
   draft:{parameters:p,toolNumber:1,pending:true},operations:[{parameters:p,id:1,name:'Ensaio',toolNumber:1}]};
  const raw=serializeProject(doc),opened=parseProject(raw);
  assert.equal(serializeProject(opened),raw);
  assert.equal(opened.operations[0].parameters.adaptive2dStrategy,mode);
  assert.equal(opened.draft.parameters.adaptive2dMotion,motion);
 }
}
choose('contour');
assert.equal(editor.readParameters().step,2.7);assert.equal(editor.readParameters().contourMultiLayer,true);
assert.equal(editor.readParameters().adaptive2dMotion,undefined);
choose('auto');assert.equal(editor.readParameters().step,.48);
const saved=structuredClone(editor.readParameters());
editor.resetDraft();editor.applyParameterInputs(saved);
assert.equal($('roughing2dStrategy').value,'auto');assert.equal($('adaptive2dMotion').value,'continuous');
assert.equal(editor.readParameters().adaptive2dHelixDiameter,2.1);
editor.draftPending=true;let resumed=false;
editor.startNewOperation('contours2d',()=>{resumed=true;});assert.ok(resumed);
const status=editor.adaptive2dStatus({p:saved,adaptive2d:{trochoidal:{cycles:0,bounded:true}}});
assert.match(status,/G64.*Ciclos trocoidais · 0.*Somente adaptativo.*limite/);
assert.match(translateText(status,'en'),/Trochoidal cycles.*adaptive clearing only/);
assert.match(translateText(status,'es'),/Ciclos trocoidales.*desbaste adaptativo/);
const auto=editor.adaptive2dStatus({p:saved,adaptive2d:{selectedStrategy:'engagement',trochoidal:{cycles:0}}});
assert.match(translateText(auto,'en'),/Trochoidal cycles · 0.*Automatic mode chose adaptive clearing/);
assert.match(translateText(auto,'es'),/modo automático eligió el desbaste adaptativo/);
const residual=editor.adaptive2dWarning({adaptive2d:{remainingBeyondTolerance:1.21}});
assert.match(translateText(residual,'en'),/Stock left beyond tolerance.*1.210 mm² per layer. Check the simulation/);
assert.match(translateText(residual,'es'),/Material restante fuera de tolerancia.*1.210 mm² por capa. Compruebe la simulación/);
assert.equal(editor.adaptive2dWarning({adaptive2d:{remainingBeyondTolerance:0}}),'');
assert.equal(editor.adaptive2dWarning(null),'');
editor.applyParameterInputs({...base,operation:'adaptive2d',optimizeAdaptiveLinks:true,adaptive2dCircular:true});
assert.equal($('roughing2dStrategy').value,'engagement');assert.equal($('adaptive2dMotion').value,'exact');
assert.equal(editor.readParameters().adaptive2dStrategy,undefined);
assert.equal(editor.readParameters().optimizeAdaptiveLinks,true);
assert.equal(editor.readParameters().adaptive2dCircular,true);
$('adaptive2dMotion').value='hybrid';$('adaptive2dMotion').change();
assert.equal(editor.readParameters().adaptive2dStrategy,'engagement');
assert.equal(editor.readParameters().optimizeAdaptiveLinks,undefined);
// Mesh cavities imported from operations such as 3D roughing already carry
// oriented loops. Keep the CAD checks for any selection based on STEP faces.
const mesh=demoContours2D(),cavity=detectCavity(mesh,{x:28,y:23});
const params={...saved,areaMode:'cavity',areaCavities:[cavity]};
editor.originalModel=mesh;editor.projectSource={format:'step',step:{}};
editor.model=rotateModel(mesh,[0,0,90]);editor.resolveMachiningLimits=()=>({bottom:-4});
const rotated=rotateOperationRegions(mesh,editor.model,params);
assert.equal(rotated.needsAreaReview,false);
assert.deepEqual(rotated.parameters.areaCavities[0].seed,[25,28]);
assert.equal(editor.adaptiveCADJob(rotated.parameters),undefined);
editor.applyParameterInputs(rotated.parameters);
choose('contour');choose('trochoidal');
assert.deepEqual(structuredClone(editor.readParameters().areaCavities),rotated.parameters.areaCavities);
const tilted=rotateOperationRegions(mesh,rotateModel(mesh,[90,0,0]),params);
assert.equal(tilted.needsAreaReview,true);
assert.throws(()=>editor.adaptiveCADJob(tilted.parameters),/STEP original/);
assert.throws(()=>editor.adaptiveCADJob({...params,areaMode:'faces'}),/STEP original/);
assert.throws(()=>editor.adaptiveCADJob({...params,adaptive2dStrategy:undefined}),/STEP original/);
editor.adaptive2DSTEPFloor=()=>{throw Error('verify the original floor');};
assert.throws(()=>editor.adaptiveCADJob({...params,areaMode:'cad-pocket'}),/verify the original floor/);
console.log('2D roughing editor: strategy, motion, legacy, project round trips and tool/area preservation OK.');
