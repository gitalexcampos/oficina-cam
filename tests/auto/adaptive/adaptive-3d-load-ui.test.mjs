import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {serializeProject,parseProject} from '../../../src/projects/project.js';
import {translateText} from '../../../src/i18n/i18n.js';

const source=fs.readFileSync('src/app/app.js','utf8');
const html=fs.readFileSync('src/index.html','utf8');
assert.doesNotMatch(html,/id="adaptiveEngagement"/);
const strategy=html.match(/<select id="adaptiveStrategy">(.*?)<\/select>/)[1];
assert.deepEqual([...strategy.matchAll(/<option value="([^"]+)"/g)].map(m=>m[1]),['contour','engagement','trochoidal','auto']);
assert.match(strategy,/<option value="contour" selected>Desbaste comum/);
assert.equal([...strategy.matchAll(/\(experimental\)/g)].length,3);
assert.match(translateText(strategy,'en'),/Standard roughing.*Adaptive.*Trochoidal.*automatic trochoidal/);
assert.match(translateText(strategy,'es'),/Desbaste convencional/);
assert.match(source.split('\n').find(line=>line.startsWith('function projectTabFields(')),/'adaptiveStrategy','adaptiveMotion'/);
assert.doesNotMatch(html,/id="adaptiveHybrid"/);
const select=html.match(/<select id="adaptiveMotion">(.*?)<\/select>/)[1];
assert.deepEqual([...select.matchAll(/<option value="([^"]+)"/g)].map(m=>m[1]),['continuous','hybrid','exact']);
assert.match(select,/<option value="continuous" selected>G64/);
const warning=html.match(/<p id="adaptive-continuous-hint"[^>]*>(.*?)<\/p>/)[1];
assert.match(translateText(warning,'en'),/exceed the radial engagement target and reduce precision/);
assert.match(translateText(warning,'es'),/superar la carga radial fijada y reducir la precisión/);
for(const [,label] of select.matchAll(/<option[^>]*>(.*?)<\/option>/g)){
 for(const lang of ['en','es'])assert.notEqual(translateText(label,lang),label);
}
const fields=new Map();
function field(id){
 if(!fields.has(id))fields.set(id,{checked:false,value:'',options:[],click(){},addEventListener(type,fn){this[type]=fn;}});
 return fields.get(id);
}
const editor=vm.createContext({
 $:field,document:{querySelector:()=>field('strategy')},operation:'adaptive3d',ids:['adaptiveLoad','diameter'],
 projectDefaultParameters:{adaptiveEngagement:true,adaptiveStrategy:'trochoidal'},selectedFaces:new Set(),selectedCavities:()=>[],
 invalidate(){editor.updateMeshUI();},structuredClone,status(){}
});
for(const name of ['readParameters','applyParameterInputs','updateMeshUI','resetDraft','changeRoughing3dStrategy','adaptiveStrategyName','adaptiveEngagementStatus']){
 const start=source.indexOf('function '+name+'(');
 assert.ok(start>=0,name);
 for(let end=source.indexOf('\n',start);end>=0;end=source.indexOf('\n',end+1)){
  const body=source.slice(start,end);
  try{new vm.Script(body);}catch{continue;}
  vm.runInContext(body,editor);
  break;
 }
 assert.equal(typeof editor[name],'function');
}
for(const id of ['adaptiveStrategy','adaptiveMotion']){
 vm.runInContext(source.split('\n').find(line=>line.startsWith("$('"+id+"').addEventListener")),editor);
}
const legacy={operation:'adaptive3d',diameter:4,adaptiveLoad:.8};
editor.applyParameterInputs(legacy);
assert.equal(field('adaptiveStrategy').value,'contour');
assert.equal(editor.readParameters().adaptiveStrategy,undefined);
assert.equal(editor.readParameters().adaptiveEngagement,undefined);
assert.equal(editor.readParameters().adaptiveMotion,undefined);
assert.equal(field('adaptiveMotion').value,'continuous');
field('adaptiveStrategy').value='engagement';
field('adaptiveStrategy').change();
assert.equal(field('restMachining').disabled,true);
assert.equal(field('adaptive-load-caption').textContent,'Carga radial · mm');
assert.equal(field('adaptiveLoad').max,'2');
assert.equal(field('adaptive-engagement-hint').hidden,false);
const saved=structuredClone(editor.readParameters());
assert.equal(saved.contourOrder,'layer','legacy roughing keeps its previous machining order');
assert.equal(saved.adaptiveEngagement,true);
assert.equal(saved.adaptiveStrategy,undefined);
assert.equal(saved.adaptiveLoad,.8);
assert.equal(saved.adaptiveHybrid,undefined);
assert.equal(saved.adaptiveMotion,'continuous');
assert.equal(field('adaptive-motion-field').hidden,false);
assert.equal(field('adaptive-continuous-hint').hidden,false);
assert.equal(field('adaptive-hybrid-hint').hidden,true);
field('adaptiveMotion').value='hybrid';
field('adaptiveMotion').change();
const hybrid=structuredClone(editor.readParameters());
assert.equal(hybrid.adaptiveMotion,'hybrid');
assert.equal(hybrid.adaptiveHybrid,undefined);
assert.equal(field('adaptive-continuous-hint').hidden,true);
assert.equal(field('adaptive-hybrid-hint').hidden,false);
field('adaptiveMotion').value='exact';
field('adaptiveMotion').change();
const exact=structuredClone(editor.readParameters());
assert.equal(exact.adaptiveMotion,'exact');
assert.equal(field('adaptive-continuous-hint').hidden,true);
assert.equal(field('adaptive-hybrid-hint').hidden,true);
editor.resetDraft();
assert.equal(field('adaptiveStrategy').value,'contour');
assert.equal(editor.readParameters().adaptiveStrategy,undefined);
assert.equal(editor.readParameters().adaptiveEngagement,undefined);
assert.equal(editor.readParameters().adaptiveMotion,undefined);
assert.equal(field('adaptiveMotion').value,'continuous');
assert.equal(field('adaptive-motion-field').hidden,true);
assert.equal(field('adaptive-continuous-hint').hidden,true);
assert.equal(field('restMachining').disabled,false);
editor.applyParameterInputs({...legacy,restMachining:true});
editor.updateMeshUI();
assert.equal(field('adaptiveStrategy').disabled,true);
editor.applyParameterInputs(saved);
editor.updateMeshUI();
assert.equal(field('adaptiveStrategy').disabled,false);
assert.equal(field('adaptiveStrategy').value,'engagement');
assert.equal(editor.readParameters().adaptiveEngagement,true);
assert.equal(field('restMachining').checked,false);

const state={originalModel:{size:[10,10,1],triangles:[[0,0,-1,10,0,0,0,10,0]]},tools:[],
 draft:{parameters:legacy,toolNumber:1,pending:true},
 operations:[{parameters:saved,id:1,name:'Teste',toolNumber:1}]};
const raw=serializeProject(state);
assert.equal(JSON.parse(raw).version,18);
const opened=parseProject(raw);
assert.equal(opened.operations[0].parameters.adaptiveEngagement,true);
assert.equal(opened.draft.parameters.adaptiveEngagement,undefined);
assert.equal(serializeProject(opened),raw);
for(const mode of ['trochoidal','auto']){
 for(const motion of ['continuous','hybrid','exact']){
  field('adaptiveStrategy').value=mode;
  field('adaptiveMotion').value=motion;
  field('adaptiveStrategy').change();
  assert.equal(field('adaptive-motion-field').hidden,false);
  assert.equal(field('adaptive-continuous-hint').hidden,motion!=='continuous');
  assert.equal(field('adaptive-hybrid-hint').hidden,motion!=='hybrid');
  assert.equal(field('adaptive-auto-hint').hidden,mode!=='auto');
  assert.equal(field('adaptive-trochoidal-hint').hidden,mode!=='trochoidal');
  assert.equal(field('restMachining').disabled,true);
  const params=structuredClone(editor.readParameters());
  assert.equal(params.adaptiveEngagement,true);
  assert.equal(params.adaptiveStrategy,mode);
  assert.equal(params.adaptiveMotion,motion);
  assert.equal(params.adaptiveHybrid,undefined);
  const snapshot=structuredClone(state);
  snapshot.operations[0].parameters=params;
  snapshot.draft.parameters=params;
  const serialized=serializeProject(snapshot);
  assert.equal(JSON.parse(serialized).version,19);
  const project=parseProject(serialized);
  assert.equal(project.draft.parameters.adaptiveStrategy,mode);
  editor.resetDraft();
  editor.applyParameterInputs(project.operations[0].parameters);
  assert.equal(field('adaptiveStrategy').value,mode);
  assert.equal(field('adaptiveMotion').value,motion);
  assert.equal(editor.readParameters().adaptiveStrategy,mode);
  for(const cycles of [0,11]){
   const message=editor.adaptiveEngagementStatus({p:params,adaptive3d:{mainLayers:1,fineLayers:0,
    trochoidal:{cycles},engagementLimitDegrees:53.13,residualPercent:3}});
   assert.ok(message.startsWith(mode==='auto'?'Adaptativo + trocoidal automático':'Trocoidal'));
   assert.ok(translateText(message,'en').includes('Trochoidal cycles · '+cycles));
   assert.ok(translateText(message,'es').includes('Ciclos trocoidales · '+cycles));
   assert.equal(translateText(message,'en').includes('adaptive clearing only'),cycles===0);
   assert.equal(translateText(message,'es').includes('solo usa desbaste adaptativo'),cycles===0);
  }
 }
}
field('adaptiveStrategy').value='contour';
field('adaptiveStrategy').change();
assert.equal(field('restMachining').disabled,false);
assert.equal(field('adaptive-auto-hint').hidden,true);
assert.equal(field('adaptive-motion-field').hidden,true);
for(const key of ['adaptiveStrategy','adaptiveEngagement','adaptiveMotion'])assert.equal(editor.readParameters()[key],undefined);
const previous={...legacy,adaptiveEngagement:true,pathControl:'continuous'};
for(const [params,mode] of [[saved,'continuous'],[hybrid,'hybrid'],[exact,'exact'],[previous,'exact'],[{...previous,adaptiveHybrid:true},'hybrid']]){
 opened.operations[0].parameters=params;
 const withMotion=parseProject(serializeProject(opened));
 editor.applyParameterInputs(withMotion.operations[0].parameters);
 assert.equal(field('adaptiveStrategy').value,'engagement');
 assert.equal(field('adaptiveMotion').value,mode);
 assert.equal(editor.readParameters().adaptiveMotion,mode);
 assert.equal(editor.readParameters().adaptiveHybrid,undefined);
 assert.equal(editor.readParameters().pathControl,'continuous','the engine resolves the actual motion');
}
for(const bad of [{adaptiveEngagement:false},{adaptiveHybrid:1},{adaptiveMotion:'unknown'}]){
 opened.operations[0].parameters={...hybrid,...bad};
 assert.throws(()=>serializeProject(opened),/Adaptativo 3D/);
}
opened.operations=[];
assert.equal(JSON.parse(serializeProject(opened)).version,2);
opened.draft.parameters={...saved,adaptiveLoad:null};
assert.equal(parseProject(serializeProject(opened)).draft.parameters.adaptiveEngagement,true);
// Isolate the invalid engagement mode when changing operations. Parallel has no pocket order.
for(const bad of [{operation:'parallel'},{restMachining:true},{adaptiveEngagement:'true'}]){
 opened.draft.parameters={...saved,...bad};
 if(bad.operation==='parallel')delete opened.draft.parameters.contourOrder;
 assert.throws(()=>serializeProject(opened),/Adaptativo 3D/);
}
const report=editor.adaptiveEngagementStatus({p:saved,adaptive3d:{mainLayers:2,fineLayers:3,
 engagementLimitDegrees:53.13,residualPercent:11.7,unreachableContours:1}});
assert.match(report,/53\.1° · Mach3 G64/);
for(const [p,mode] of [[{...previous,pathControl:'exact'},'G61'],[{...previous,pathControl:'continuous'},'G64'],[{...exact,pathControl:'exact'},'G61']]){
 assert.match(editor.adaptiveEngagementStatus({p,adaptive3d:{mainLayers:1,fineLayers:0,
  engagementLimitDegrees:53.13,residualPercent:1}}),new RegExp('Mach3 '+mode));
}
assert.match(translateText(report,'en'),/Some regions contain uncut material/);
assert.match(translateText(report,'es'),/Queda material sin cortar/);
const details=editor.adaptiveEngagementStatus({p:hybrid,adaptive3d:{mainLayers:1,fineLayers:0,
 engagementLimitDegrees:53.13,residualPercent:1,avoidedRetracts:5,hybrid:{blended:15,exact:4}}});
assert.match(translateText(details,'en'),/1 main layer/);
assert.match(translateText(details,'es'),/1 capa principal/);
assert.match(translateText(details,'en'),/Retracts avoided · 5 · G64 junctions · 15 · Internal stops · 4/);
assert.match(translateText(details,'es'),/Retracciones evitadas · 5/);
console.log('PASS: 3D adaptive draft, edit, persistence, isolation, controls and translated results.');
