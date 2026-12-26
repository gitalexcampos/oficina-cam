import assert from 'node:assert/strict';
import {initI18n,getLanguage,setLanguage,subscribeLanguage,translateText,translateDOM,LANGUAGE_STORAGE_KEY,DEFAULT_LANGUAGE} from '../../../src/i18n/i18n.js';
import {operationNames} from '../../../src/postprocessors/program.js';
import {INTERFACE_LANGUAGES,selectedOperationsLabel,setDisplayWorkOffset} from '../../../src/i18n/i18n.js';
import {I18N_UI} from '../../../src/i18n/i18n-ui.js';
import {I18N_EXTRA} from '../../../src/i18n/i18n-extra.js';
import {I18N_HELP} from '../../../src/i18n/i18n-help.js';
import {I18N_GAPS} from '../../../src/i18n/i18n-gaps.js';
import {I18N_EUROPE} from '../../../src/i18n/i18n-europe.js';
import {I18N_TR} from '../../../src/i18n/i18n-tr.js';
import {I18N_PL} from '../../../src/i18n/i18n-pl.js';
import {I18N_RU} from '../../../src/i18n/i18n-ru.js';

const catalog={...I18N_UI,...I18N_EXTRA,...I18N_HELP,...I18N_GAPS};
assert.deepEqual(new Set(Object.keys(I18N_EUROPE)),new Set(Object.keys(catalog)));
assert.deepEqual(new Set(Object.keys(I18N_RU)),new Set(Object.keys(catalog)));
const technicalTokens=text=>(text.match(/\b[GMT]\d+(?:\.\d+)?\b|\{\w+\}|%[sd]/g)??[]).sort();
for(const [key,original] of Object.entries(catalog)){
 assert.deepEqual(technicalTokens(I18N_RU[key]),technicalTokens(key),'NC code or placeholder changed in '+key);
 const row={...original,...I18N_EUROPE[key],ru:I18N_RU[key],tr:I18N_TR[key],pl:I18N_PL[key]};
 for(const lang of INTERFACE_LANGUAGES){
  const expected=lang==='pt'?(row.pt??key):row[lang];
  assert.ok(expected?.trim(),lang+' translation missing for '+key);
  if(key===key.trim())assert.equal(translateText(key,lang),expected,lang+' lookup failed for '+key);
 }
}
for(const [lang,calculate] of Object.entries({de:'Werkzeugweg berechnen',it:'Calcola percorso',fr:'Calculer la trajectoire',ru:'Рассчитать траекторию'})){
 assert.equal(translateText('Calcular percurso',lang),calculate);
 for(const prefix of ['Superior: G54 Z','Inferior: G54 Z','Z seguro máximo: G0 Z']){
  for(const z of ['0.000','-1.200','10.000'])assert.equal(translateText(prefix+z,lang),(lang==='ru'?I18N_RU[prefix]:I18N_EUROPE[prefix][lang])+z);
 }
 assert.equal(translateText('“Madeira” · Calcular percurso',lang),'“Madeira” · '+calculate);
 for(const input of ['Madeira.step','G1 X2 Y3 F1800','C:\\Users\\Alex\\Madeira.stl'])assert.equal(translateText(input,lang),input);
}
assert.equal(translateText('“Деталь Madeira” · Calcular percurso','ru'),'“Деталь Madeira” · Рассчитать траекторию');
assert.equal(translateText('C:\\Проекты\\Madeira.step','ru'),'C:\\Проекты\\Madeira.step');
const diagnostic='Adaptive 2D requires a flat-end mill.';
assert.equal(translateText('Não foi possível calcular: '+diagnostic,'pt'),'Não foi possível calcular: '+I18N_GAPS[diagnostic].pt);
console.log('PASS: '+Object.keys(catalog).length+' shared messages across nine languages, coordinate labels, calculation errors and user data.');

for(const [lang,singular,plural] of [
 ['pt','1 operação selecionada','2 operações selecionadas'],
 ['en','1 operation selected','2 operations selected'],
 ['es','1 operación seleccionada','2 operaciones seleccionadas'],
 ['de','1 Bearbeitung ausgewählt','2 Bearbeitungen ausgewählt'],
 ['it','1 operazione selezionata','2 operazioni selezionate'],
 ['fr','1 opération sélectionnée','2 opérations sélectionnées'],
 ['tr','1 işlem seçildi','2 işlem seçildi'],
 ['pl','1 operacja wybrana','2 operacje wybrane'],
 ['ru','1 операция выбрана','2 операции выбраны']
]){
 for(const suffix of ['',' · Mach3']){
  assert.equal(translateText(selectedOperationsLabel(1)+suffix,lang),singular+suffix);
  assert.equal(translateText(selectedOperationsLabel(2)+suffix,lang),plural+suffix);
 }
}
assert.equal(translateText(selectedOperationsLabel(1,1),'en'),'1 of 1 operation selected');
assert.equal(translateText(selectedOperationsLabel(1,2),'en'),'1 of 2 operations selected');
assert.equal(translateText('1 de 1 operação processada','en'),'1 of 1 operation processed');
assert.equal(translateText('1 de 1 operação processada','ru'),'Обработано операций · 1 из 1');
assert.equal(translateText(selectedOperationsLabel(1,2)+' · Calcular percurso','ru'),'Выбрано операций · 1 из 2 · Рассчитать траекторию');
assert.equal(translateText(selectedOperationsLabel(11),'ru'),'11 операций выбрано');
assert.equal(translateText(selectedOperationsLabel(21),'ru'),'21 операция выбрана');
assert.equal(translateText('Largura','en'),'Width');
assert.equal(translateText('Largura','es'),'Ancho');
assert.equal(translateText('V de referência do Trace · Ø 0 mm','en'),'Trace reference V-bit · Ø 0 mm');
assert.equal(translateText('V de referência do Trace · Ø 0 mm','es'),'Fresa en V de referencia de Trace · Ø 0 mm');

function harness(){
 const events=new Map(),observers=[],data=new Map(),calls=[];
 const storage={getItem:key=>data.get(key)??null,setItem:(key,value)=>data.set(key,value)};
 const doc={nodeType:9,children:[],ownerDocument:null};
 function element(tag='div',id=''){const e={nodeType:1,tagName:tag.toUpperCase(),id,parentElement:null,ownerDocument:doc,children:[],attributes:new Map(),className:'',value:'',get nodeValue(){return null;},append(...nodes){for(const n of nodes){n.parentElement=this;this.children.push(n);}},hasAttribute(k){return this.attributes.has(k);},getAttribute(k){return this.attributes.get(k)??null;},setAttribute(k,v){this.attributes.set(k,String(v));},removeAttribute(k){this.attributes.delete(k);},closest(selector){let n=this;while(n){if(selector==='[data-i18n-skip],pre,code,script,style'&&(n.hasAttribute('data-i18n-skip')||['PRE','CODE','SCRIPT','STYLE'].includes(n.tagName)))return n;if(selector==='.program-row'&&n.className.split(' ').includes('program-row'))return n;n=n.parentElement;}return null;}};e.classList={contains:name=>e.className.split(' ').includes(name)};return e;}
 const text=value=>({nodeType:3,nodeValue:value,parentElement:null,ownerDocument:doc});
 doc.documentElement=element('html');doc.children.push(doc.documentElement);doc.body=element('body');doc.documentElement.append(doc.body);
 doc.createTreeWalker=root=>{const nodes=[];const visit=node=>{for(const child of node.children??[]){nodes.push(child);visit(child);}};visit(root);let i=0;return {nextNode:()=>nodes[i++]??null};};
 doc.defaultView={MutationObserver:class{constructor(callback){this.callback=callback;observers.push(this);}observe(){}disconnect(){this.disconnected=true;}},addEventListener:(k,fn)=>events.set(k,fn),removeEventListener:k=>events.delete(k),confirm:message=>{calls.push(message);return true;}};
 return {doc,element,text,storage,data,events,observers,calls,add:(tag,value,id='')=>{const e=element(tag,id),t=text(value);e.append(t);doc.body.append(e);return {e,t};}};
}
const h=harness(),button=h.add('button','Calcular percurso'),label=h.add('label','Passo lateral · mm'),status=h.add('p','Não foi possível calcular: Selecione uma ferramenta.'),input=h.add('input','');input.e.value='Projeto Madeira';input.e.setAttribute('placeholder','Nome do projeto');
const name=h.add('span','Madeira','filename'),code=h.add('pre','G1 X1 Y2 F1800\n(Operação atual)'),custom=h.add('span','Máquina');custom.e.setAttribute('data-i18n-skip','');
const row=h.element('li');row.className='program-row';const operation=h.element('button');operation.className='operation-node';operation.setAttribute('aria-label','Editar Madeira');const title=h.element('strong');title.append(h.text('Madeira'));operation.append(title);row.append(operation);h.doc.body.append(row);
const select=h.element('select','library-list'),option=h.element('option');option.value='tool-user';option.append(h.text('Madeira'));select.append(option);h.doc.body.append(select);
const builtinTool=h.element('option');builtinTool.value='default-ball-4-12';builtinTool.setAttribute('data-i18n-authored','');const toolLabel=h.text('T2 · Esférica Ø4 · corte 12 mm · Ø4');builtinTool.append(toolLabel);select.append(builtinTool);
const builtinOperation=h.element('strong'),operationLabel=h.text('Faceamento'),pending=h.element('span'),pendingLabel=h.text(' · alterações pendentes');builtinOperation.setAttribute('data-i18n-authored','');pending.setAttribute('data-i18n-authored','');pending.append(pendingLabel);builtinOperation.append(operationLabel,pending);operation.append(builtinOperation);
const documentTitle=h.add('span','Projeto Madeira · Ferramenta','document-heading');documentTitle.e.className='document-title';documentTitle.e.setAttribute('data-i18n-skip','');documentTitle.e.setAttribute('title','Projeto Madeira · Ferramenta');
const materialOptions=[];for(const id of ['preset-library-list','material-preset-select']){const select=h.element('select',id),custom=h.element('option'),builtin=h.element('option');custom.value='custom-wood';custom.setAttribute('title','Madeira');custom.append(h.text('Madeira'));builtin.value='graphite';builtin.setAttribute('data-i18n-authored','');builtin.append(h.text('Grafite'));select.append(custom,builtin);h.doc.body.append(select);materialOptions.push({custom,builtin});}
const machine=h.add('p','No projeto: Madeira','machine-current');machine.e.setAttribute('data-i18n-prefix','No projeto:');
const operationInput=h.add('input','','operation-name');operationInput.e.value='Madeira';operationInput.e.setAttribute('placeholder','Ex.: Acabamento final');
const prior=structuredClone(operationNames),changes=[],cleanup=initI18n({root:h.doc,storage:h.storage}),unsubscribe=subscribeLanguage(code=>changes.push(code));
const fixtureError='Não foi possível calcular: Os fixadores impedem todas as cadeias de Contorno 2D. Reposicione a fixação; as rampas não podem ser interrompidas com uma descida vertical.';
const fixtureStatus=h.add('p',fixtureError);
h.observers[0].callback([{type:'childList',addedNodes:[fixtureStatus.e]}]);
assert.equal(fixtureStatus.t.nodeValue,'Could not calculate: Fixtures block all 2D Contour chains. Reposition the fixtures; ramps cannot be interrupted with a vertical plunge.');
assert.equal(DEFAULT_LANGUAGE,'en');assert.equal(getLanguage(),'en');assert.equal(button.t.nodeValue,'Calculate toolpath');assert.equal(h.data.has(LANGUAGE_STORAGE_KEY),false,'the default is not written over an explicit preference');setLanguage('en');
assert.equal(toolLabel.nodeValue,'T2 · Ball end mill Ø4 · 12 mm flute · Ø4');assert.equal(operationLabel.nodeValue,'Face Milling');assert.equal(pendingLabel.nodeValue,' · pending changes');
assert.equal(button.t.nodeValue,'Calculate toolpath');assert.equal(label.t.nodeValue,'Stepover · mm');assert.equal(status.t.nodeValue,'Could not calculate: Select a tool.');assert.equal(input.e.getAttribute('placeholder'),'Project name');assert.equal(h.doc.documentElement.lang,'en');assert.equal(h.data.get(LANGUAGE_STORAGE_KEY),'en');
assert.equal(input.e.value,'Projeto Madeira');assert.equal(name.t.nodeValue,'Madeira');assert.equal(code.t.nodeValue,'G1 X1 Y2 F1800\n(Operação atual)');assert.equal(custom.t.nodeValue,'Máquina');assert.equal(title.children[0].nodeValue,'Madeira');assert.equal(option.children[0].nodeValue,'Madeira');assert.equal(operation.getAttribute('aria-label'),'Edit Madeira');assert.equal(machine.t.nodeValue,'In project: Madeira');
assert.equal(operationInput.e.value,'Madeira');assert.equal(operationInput.e.getAttribute('placeholder'),'E.g. Final finishing');assert.equal(translateText('G54 · ZERO','en'),'G54 · ORIGIN');
assert.equal(documentTitle.t.nodeValue,'Projeto Madeira · Ferramenta');assert.equal(documentTitle.e.getAttribute('title'),'Projeto Madeira · Ferramenta');for(const {custom,builtin} of materialOptions){assert.equal(custom.children[0].nodeValue,'Madeira');assert.equal(custom.getAttribute('title'),'Madeira');assert.equal(builtin.children[0].nodeValue,'Graphite');}
setLanguage('es');assert.equal(button.t.nodeValue,'Calcular trayectoria');assert.equal(input.e.getAttribute('placeholder'),'Nombre del proyecto');assert.equal(machine.t.nodeValue,'En el proyecto: Madeira');assert.deepEqual(changes,['es']);setLanguage('es');assert.equal(changes.length,1,'no duplicate notification');
assert.equal(toolLabel.nodeValue,'T2 · Fresa esférica Ø4 · filo de 12 mm · Ø4');assert.equal(operationLabel.nodeValue,'Planeado');assert.equal(pendingLabel.nodeValue,' · cambios pendientes');
assert.equal(operationInput.e.value,'Madeira');assert.equal(operationInput.e.getAttribute('placeholder'),'Ej.: Acabado final');assert.equal(translateText('G54 · ZERO','es'),'G54 · ORIGEN');
setLanguage('pt');assert.equal(button.t.nodeValue,'Calcular percurso');assert.equal(label.t.nodeValue,'Passo lateral · mm');assert.equal(operation.getAttribute('aria-label'),'Editar Madeira');assert.equal(input.e.getAttribute('placeholder'),'Nome do projeto');assert.equal(machine.t.nodeValue,'No projeto: Madeira');
assert.equal(fixtureStatus.t.nodeValue,fixtureError,'dynamic fixture errors restore the original Portuguese after language changes');
for(const [source,en,es] of [
 ["Photo V-Carve calculado. Confira os sulcos em Simular selecionadas.","Photo V-Carve toolpath calculated. Use Simulate selected to inspect the grooves.","Trayectoria de Photo V-Carve calculada. Usa Simular seleccionadas para revisar los surcos."],
 ['1 de 2 operações processadas','1 of 2 operations processed','1 de 2 operaciones procesadas'],
 ['Progresso','Progress','Progreso'],
 ['PREVISUALIZAÇÃO','PREVIEW','VISTA PREVIA'],
 ['Salvo automaticamente no arquivo','Autosaved to file','Guardado automáticamente en el archivo'],
 ['Não foi possível calcular: Malha muito grande. Aumente a resolução (mm).','Could not calculate: The grid is too large. Increase the grid spacing (mm).','No se pudo calcular: La malla es demasiado grande. Aumente el espaciado de la malla (mm).'],
 ['STEP salvo: Madeira Acabamento.step','STEP saved: Madeira Acabamento.step','STEP guardado: Madeira Acabamento.step'],
]){assert.equal(translateText(source,'en'),en);assert.equal(translateText(source,'es'),es);assert.equal(translateText(source,'pt'),source);}
setLanguage('en');status.t.nodeValue='Recalcular operações';h.observers[0].callback([{type:'characterData',target:status.t}]);assert.equal(status.t.nodeValue,'Recalculate operations');setLanguage('es');assert.equal(status.t.nodeValue,'Recalcular operaciones','new authored text replaces the original source');
const late=h.add('button','Aplicar ao projeto');h.observers[0].callback([{type:'childList',addedNodes:[late.e]}]);assert.equal(late.t.nodeValue,'Aplicar al proyecto','later panels are translated');late.e.setAttribute('title','Velocidade máxima · mm/min');h.observers[0].callback([{type:'attributes',target:late.e}]);assert.equal(late.e.getAttribute('title'),'Velocidad máxima · mm/min');translateDOM(h.doc);assert.equal(late.t.nodeValue,'Aplicar al proyecto','repeated sweeps never translate a translation again');
h.doc.defaultView.confirm('Descartar as alterações não salvas?');assert.equal(h.calls.at(-1),'¿Descartar los cambios sin guardar?');h.events.get('storage')({key:LANGUAGE_STORAGE_KEY,newValue:'en'});assert.equal(getLanguage(),'en');assert.equal(button.t.nodeValue,'Calculate toolpath');assert.deepEqual(operationNames,prior,'language switching does not mutate operation identifiers or NC names');
assert.equal(translateText('“Madeira” · Remover','en'),'“Madeira” · Remove');assert.equal(translateText('Madeira.stl','en'),'Madeira.stl');assert.equal(translateText('STL salvo: Madeira Acabamento.stl. Malha do projeto, antes da orientação CAM.','en'),'STL saved: Madeira Acabamento.stl. Project mesh, before CAM orientation.');assert.equal(translateText('C:\\Users\\Alex\\Madeira.stl','es'),'C:\\Users\\Alex\\Madeira.stl');assert.equal(translateText('G1 X2 Y3 F1800','es'),'G1 X2 Y3 F1800');assert.equal(translateText('Sobremetal · mm','pt'),'Sobremetal · mm');assert.throws(()=>setLanguage('xx'),/Unsupported/);
unsubscribe();cleanup();assert.ok(h.observers[0].disconnected);h.doc.defaultView.confirm('Texto original');assert.equal(h.calls.at(-1),'Texto original');
for(const language of INTERFACE_LANGUAGES){
 const reloaded=harness();reloaded.data.set(LANGUAGE_STORAGE_KEY,language);const restored=initI18n({root:reloaded.doc,storage:reloaded.storage});assert.equal(getLanguage(),language,'an explicit saved language remains selected');assert.equal(reloaded.doc.documentElement.lang,language);assert.equal(reloaded.data.get(LANGUAGE_STORAGE_KEY),language);restored();
}
for(const saved of [undefined,'xx','',null]){
 const fresh=harness();if(saved!==undefined)fresh.data.set(LANGUAGE_STORAGE_KEY,saved);const reset=initI18n({root:fresh.doc,storage:fresh.storage});assert.equal(getLanguage(),'en','missing or invalid saved language falls back to English');assert.equal(fresh.doc.documentElement.lang,'en');reset();
}
setLanguage('es',{persist:false});const blocked=initI18n({root:null,storage:{getItem(){throw Error('blocked');},setItem(){throw Error('blocked');}}});assert.equal(getLanguage(),'en','unavailable storage uses English instead of a previous context language');assert.doesNotThrow(()=>setLanguage('en'));blocked();setLanguage('pt');
console.log('PASS: English default, saved PT/EN/ES/DE/IT/FR/RU/TR preferences, invalid/blocked storage fallback, live dynamic text/attributes/dialogs, reversible source tracking and unchanged user names, inputs, file paths, G-code and operation data.');

{
 const view=harness();
 const origin=view.add('button','Origem G54'),limits=view.add('p','Superior: G54 Z1.230\nInferior: G54 Z-2.500');
 origin.e.setAttribute('title','Ponto zero · G54');
 const file=view.add('span','G54 peça.step','filename'),skipped=view.add('div','G54');
 skipped.e.setAttribute('data-i18n-skip','');
 const pre=view.add('pre','G54 G64\nG0 X1'),inline=view.add('code','G54 G0 X1');
 const action=view.add('button','');action.e.className='operation-node';action.e.setAttribute('aria-label','Editar Teste G54');
 const machine=view.add('p','No projeto: CNC G54');machine.e.setAttribute('data-i18n-prefix','No projeto:');
 const saved=view.add('p','STEP salvo: G54 Madeira.step');
 const mixed=view.add('p','“Base G54” · G54 Z0 · G54.nc · G540 · G54.1');
 const rangeMessage='Esta origem exige LinuxCNC ou FluidNC compatível. Escolha uma origem de G54 a G59 para os demais pós-processadores.';
 const range=view.add('p',rangeMessage);
 const stop=initI18n({root:view.doc,storage:view.storage});
 setDisplayWorkOffset('G55');
 const late=view.add('button','Zero G54');view.observers[0].callback([{type:'childList',addedNodes:[late.e]}]);
 assert.equal(late.t.nodeValue,translateText('Zero G54','en').replace('G54','G55'));
 for(const lang of INTERFACE_LANGUAGES){
  setLanguage(lang,{persist:false});
  for(const code of ['G55','G59.1','G59.2','G59.3','G59','G54','G57']){
   setDisplayWorkOffset(code);
   assert.equal(origin.t.nodeValue,translateText('Origem G54',lang).replace('G54',code));
   assert.equal(origin.e.getAttribute('title'),translateText('Ponto zero · G54',lang).replace('G54',code));
   assert.equal(limits.t.nodeValue,translateText('Superior: G54 Z1.230\nInferior: G54 Z-2.500',lang).replaceAll('G54',code));
   assert.equal(pre.t.nodeValue,'G54 G64\nG0 X1');assert.equal(inline.t.nodeValue,'G54 G0 X1');
   assert.equal(file.t.nodeValue,'G54 peça.step');assert.equal(skipped.t.nodeValue,'G54');
   assert.ok(action.e.getAttribute('aria-label').endsWith(' Teste G54'));
   assert.ok(machine.t.nodeValue.endsWith(' CNC G54'));assert.ok(saved.t.nodeValue.endsWith('G54 Madeira.step'));
   assert.equal(mixed.t.nodeValue,'“Base G54” · '+code+' Z0 · G54.nc · G540 · G54.1');
   assert.equal(range.t.nodeValue,translateText(rangeMessage,lang));
   assert.ok(translateText('Origem G54',lang).includes('G54'));
  }
 }
 for(const bad of ['G54 G0 X10','G54.1','G59.0','G59.4']){
  setDisplayWorkOffset('G59.3');setDisplayWorkOffset(bad);assert.ok(origin.t.nodeValue.includes('G54'));
 }
 stop();
 console.log('PASS: Setup offset updates across languages, preserving protected names and NC text.');
}

{
 const view=harness(),field=view.add('input','').e;
 const stop=initI18n({root:view.doc,storage:view.storage});
 const notify=()=>view.observers[0].callback([{type:'attributes',target:field}]);
 const attributes=['title','aria-label','aria-description','placeholder','data-tooltip'];
 for(const name of attributes){
  field.setAttribute(name,'Calcular percurso');notify();
  assert.equal(field.getAttribute(name),'Calculate toolpath',name+' added after initialization');
 }
 for(const name of attributes){
  field.removeAttribute(name);notify();
  assert.equal(field.getAttribute(name),null);
  // The new source is identical to the old English output.
  field.setAttribute(name,'Calculate toolpath');notify();
  setLanguage('pt',{persist:false});
  assert.equal(field.getAttribute(name),'Calculate toolpath',name+' must forget the removed source');
  for(const other of attributes)if(other!==name)assert.equal(field.getAttribute(other),'Calcular percurso',other+' retains its source');
  field.setAttribute(name,'Calcular percurso');notify();setLanguage('en',{persist:false});
 }
 for(const name of attributes)field.removeAttribute(name);
 notify();setLanguage('pt',{persist:false});
 for(const name of attributes)assert.equal(field.getAttribute(name),null);
 stop();
 console.log('PASS: Adding, removing and replacing translated attributes preserves independent sources.');
}
