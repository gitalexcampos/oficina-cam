import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {initToolReachUI} from '../../../src/safety/tool-reach-ui.js';

function harness({machineAware=false}={}){
 const nodes=new Map(),workers=[],events=[];
 function element(tag='div'){
  return {tagName:tag.toUpperCase(),children:[],attributes:{},dataset:{},textContent:'',hidden:false,disabled:false,
   get value(){return this._value??'';},set value(value){this._value=String(value);},
   append(...items){this.children.push(...items);},prepend(...items){this.children.unshift(...items);},replaceChildren(...items){this.children=items;},
   setAttribute(key,value){this.attributes[key]=String(value);},removeAttribute(key){delete this.attributes[key];},
   querySelector(selector){return nodes.get(selector.replace(/^#/,''))??null;},
   get innerHTML(){return this.html??'';},set innerHTML(html){this.html=html;for(const match of html.matchAll(/<([a-z]+)\b([^>]*\bid="([^"]+)"[^>]*)>/g)){const node=element(match[1]);node.id=match[3];for(const attr of match[2].matchAll(/([\w-]+)="([^"]*)"/g))node.setAttribute(attr[1],attr[2]);node.hidden=/\bhidden(?:\s|$)/.test(match[2]);node.disabled=/\bdisabled(?:\s|$)/.test(match[2]);node.value=node.attributes.value??'';nodes.set(node.id,node);}},
   click(){if(!this.disabled)this.onclick?.();}
  };
 }
 globalThis.document={createElement:element,documentElement:{lang:'pt'}};
 let model={size:[10,10,2],triangles:[[0,0,0,10,0,-2,0,10,-1]]},current={tool:'flat',toolNumber:1,diameter:4,flute:15,reach:40,feed:1800},tools=[{...current,id:'tool-1',name:'Reta'},{tool:'ball',toolNumber:2,id:'tool-2',name:'Esférica',diameter:4,flute:12,reach:40}];
 let machine={name:'Fixture CNC',holderDiameter:20,holderLength:30};
 const ui=initToolReachUI({getModel:()=>model,getTools:()=>tools,getCurrentTool:()=>current,...(machineAware?{getMachine:()=>machine}:{}),onMapChange:()=>events.push('draw'),workerFactory(){const worker={sent:[],terminated:false,postMessage(value){this.sent.push(structuredClone(value));},terminate(){this.terminated=true;}};workers.push(worker);return worker;}});
 return {ui,nodes,workers,events,get machine(){return machine;},set machine(value){machine=value;},get model(){return model;},set model(value){model=value;},get current(){return current;},set current(value){current=value;},get tools(){return tools;},set tools(value){tools=value;}};
}
const complete={triangles:[[0,0,0,1,0,0,0,1,0],[1,0,0,1,1,0,0,1,0]],statuses:['reachable','unknown'],components:{cutter:{status:'included',message:'Perfil cortante.'},holder:{status:'conditional',message:'Dimensões incompletas.'}},warnings:['Geometria do porta-ferramenta não informada.'],stats:{samples:2,resolution:.5,totalArea:10,reachableArea:2.5,unreachableArea:0,unknownArea:7.5,certifiedAreaPercent:25}};
const done=(h,value=complete)=>h.workers.at(-1).onmessage({data:{reachAnalysis:structuredClone(value)}});
{
 const h=harness({machineAware:true}),n=h.nodes;
 h.current={...h.current,holderDiameter:99,holderLength:99};h.ui.analyze();
 assert.equal(h.workers.at(-1).sent[0].tool.holderDiameter,20,'current cutter uses selected machine holder');
 assert.equal(h.current.holderDiameter,99,'legacy cutter metadata is not mutated');done(h);
 const before=h.ui.getDisplayModel();h.machine={...h.machine,maxFeed:2000};h.ui.sync();assert.equal(h.ui.getDisplayModel(),before,'speed-only machine edits do not alter reach geometry');
 h.machine={...h.machine,holderDiameter:25};h.ui.sync();assert.equal(h.ui.getDisplayModel(),null,'machine holder changes invalidate the reach map');
 h.tools=h.tools.map(t=>({...t,holderDiameter:88,holderLength:88}));h.ui.refresh();n.get('reach-tool').value='tool-2';n.get('reach-tool').onchange();h.ui.analyze();
 assert.equal(h.workers.at(-1).sent[0].tool.holderDiameter,25);assert.equal(h.workers.at(-1).sent[0].tool.holderLength,30);done(h);
 h.machine={name:'Unknown holder'};h.ui.sync();h.ui.analyze();
 assert.equal(h.workers.at(-1).sent[0].tool.holderDiameter,null,'blank machine geometry never falls back to a legacy library holder');
 assert.equal(h.workers.at(-1).sent[0].tool.holderLength,null);
}
{
 const h=harness(),n=h.nodes,snapshot=structuredClone(h.current);
 assert.equal(n.get('reach-resolution').value,'0.5');assert.equal(n.get('reach-tool').value,'current');assert.equal(n.get('reach-map-toggle').disabled,true);
 h.ui.analyze();assert.equal(h.workers.length,1);assert.equal(n.get('reach-cancel').hidden,false);assert.equal(n.get('reach-analyze').disabled,true);
 assert.deepEqual(h.workers[0].sent[0],{task:'analyze-reach',model:h.model,tool:snapshot,options:{resolution:.5}});
 h.workers[0].onmessage({data:{progress:{message:'Verificando haste',percent:25}}});assert.equal(n.get('reach-message').textContent,'Verificando haste');assert.equal(n.get('reach-progress').value,'25');
 done(h);const display=h.ui.getDisplayModel();assert.deepEqual(display,{triangles:complete.triangles,reachStatuses:complete.statuses});assert.equal(n.get('reach-cancel').hidden,true);assert.equal(n.get('reach-map-toggle').disabled,false);assert.equal(h.workers[0].terminated,true);
 assert.deepEqual(h.ui.getMapLegend(),{toolLabel:'T1 · Topo reto · Ø 4 mm',coverageLabel:'Área conclusiva: 25,0% · resolução 0,5 mm'});
 for(const lang of ['en','de','it','fr','es','tr','pt']){
  document.documentElement.lang=lang;
  if(lang==='tr')assert.equal(h.ui.getMapLegend().toolLabel,'T1 · Düz uçlu parmak freze · Ø 4 mm');
  assert.equal(h.ui.getMapLegend().coverageLabel,lang==='en'?'Área conclusiva: 25.0% · resolução 0.5 mm':'Área conclusiva: 25,0% · resolução 0,5 mm');
 }
 assert.ok(n.get('reach-components').children.some(value=>value.textContent==='Área conclusiva: 25,0% · resolução 0,5 mm'),'report uses surface area rather than the 50% ratio of patch counts');
 h.ui.element.hidden=true;assert.match(h.ui.getMapLegend().toolLabel,/T1/,'closing inspector does not discard the fixed viewport legend');h.ui.element.hidden=false;
 assert.equal(h.ui.getMapLegend({simulation:true}),null);
 assert.equal(h.ui.getDisplayModel({simulation:true}),null,'analysis map never covers the material simulation');assert.equal(h.ui.getDisplayModel(),display,'hiding for simulation does not alter the original model');
 n.get('reach-map-toggle').click();assert.equal(h.ui.getDisplayModel(),null);assert.equal(h.ui.getMapLegend(),null);n.get('reach-map-toggle').click();assert.equal(h.ui.getDisplayModel(),display);
 assert.deepEqual(h.current,snapshot,'inspection never edits the operation tool');assert.deepEqual(h.model,h.workers[0].sent[0].model);
 h.current={...h.current,feed:2200};h.ui.sync();assert.equal(h.ui.getDisplayModel(),display,'cutting feed does not change inspected geometry');
 h.current={...h.current,shankDiameter:5};h.ui.sync();assert.equal(h.ui.getDisplayModel(),null);assert.equal(h.ui.getMapLegend(),null);assert.match(n.get('reach-message').textContent,/geometria.*alterado/);
}
{
 const h=harness(),n=h.nodes;h.ui.analyze();const old=h.workers[0];h.ui.cancel();old.onmessage({data:{reachAnalysis:complete}});assert.equal(h.ui.getDisplayModel(),null);assert.equal(old.terminated,true);assert.match(n.get('reach-message').textContent,/cancelada/);
 h.ui.analyze();const pending=h.workers.at(-1);h.model={...h.model,triangles:[[0,0,0,2,0,0,0,2,-2]]};pending.onmessage({data:{reachAnalysis:complete}});assert.equal(h.ui.getDisplayModel(),null);assert.equal(pending.terminated,true);
 h.ui.analyze();done(h);h.model={...h.model};assert.equal(h.ui.getDisplayModel(),null,'changed orientation/model is rejected even before the next draw');h.ui.sync(false);assert.equal(n.get('reach-map-toggle').disabled,true);
}
{
 const h=harness(),n=h.nodes;n.get('reach-tool').value='tool-2';n.get('reach-tool').onchange();h.ui.analyze();assert.equal(h.workers[0].sent[0].tool.tool,'ball');done(h);
 h.current={...h.current,diameter:9};h.ui.sync();assert.ok(h.ui.getDisplayModel(),'an unrelated current-operation edit does not invalidate the selected library cutter');
 h.tools=h.tools.map(t=>t.id==='tool-2'?{...t,holderLength:20}:t);h.ui.refresh();assert.equal(h.ui.getDisplayModel(),null,'editing selected library geometry invalidates its map');
 h.ui.analyze();const old=h.workers.at(-1);n.get('reach-tool').value='tool-1';n.get('reach-tool').onchange();old.onmessage({data:{reachAnalysis:complete}});assert.equal(h.ui.getDisplayModel(),null);assert.equal(old.terminated,true);
 h.ui.analyze();done(h);n.get('reach-resolution').value='0.2';n.get('reach-resolution').oninput();assert.equal(h.ui.getDisplayModel(),null);
 h.ui.analyze();assert.equal(h.workers.at(-1).sent[0].options.resolution,.2);done(h);
 h.tools=[];h.ui.refresh();assert.equal(n.get('reach-tool').value,'current');assert.equal(h.ui.getDisplayModel(),null,'deleting the selected tool cannot leave a stale map');
}
for(const invalid of ['',0,-1,'NaN']){const h=harness();h.nodes.get('reach-resolution').value=invalid;h.ui.analyze();assert.equal(h.workers.length,0);assert.match(h.nodes.get('reach-message').textContent,/resolução maior/);}
// Completed inspection maps belong to a model/tab, including its visibility,
// selected library cutter and resolution. Switching never shares map data.
{
 const h=harness(),n=h.nodes,modelA=h.model,toolA=h.current;
 assert.equal(h.ui.isBusy(),false);h.ui.analyze();assert.equal(h.ui.isBusy(),true);done(h);assert.equal(h.ui.isBusy(),false);
 const displayA=h.ui.getDisplayModel(),sessionA=h.ui.captureSession();
 const modelB={size:[6,6,3],triangles:[[0,0,0,6,0,-3,0,6,-1]]};h.model=modelB;h.ui.restoreSession(null);
 assert.equal(h.ui.getDisplayModel(),null);assert.equal(h.ui.getMapLegend(),null);assert.equal(n.get('reach-components').children.length,0);
 n.get('reach-tool').value='tool-2';n.get('reach-tool').onchange();n.get('reach-resolution').value='0.2';n.get('reach-resolution').oninput();
 h.ui.analyze();done(h,{...complete,statuses:['unreachable','unknown']});const displayB=h.ui.getDisplayModel();
 n.get('reach-map-toggle').click();const sessionB=h.ui.captureSession();assert.equal(h.ui.getDisplayModel(),null);
 h.model=modelA;h.current=toolA;h.ui.restoreSession(sessionA);
 assert.equal(h.ui.getDisplayModel(),displayA);assert.equal(n.get('reach-tool').value,'current');assert.equal(n.get('reach-resolution').value,'0.5');assert.match(h.ui.getMapLegend().toolLabel,/T1/);
 assert.equal(n.get('reach-warnings').children.length,complete.warnings.length,'restoring a report does not append the other project report');
 h.model=modelB;h.ui.restoreSession(sessionB);assert.equal(h.ui.getDisplayModel(),null,'hidden map remains hidden in its tab');
 assert.equal(n.get('reach-tool').value,'tool-2');assert.equal(n.get('reach-resolution').value,'0.2');n.get('reach-map-toggle').click();assert.equal(h.ui.getDisplayModel(),displayB);
 h.ui.restoreSession(sessionA);assert.equal(h.ui.getDisplayModel(),null,'a map from another model cannot be restored');assert.equal(n.get('reach-map-toggle').disabled,true);
 h.model=modelA;h.current={...toolA,diameter:6};h.ui.restoreSession(sessionA);assert.equal(h.ui.getDisplayModel(),null,'changed operation cutter geometry rejects its previous map');
 h.model=modelB;h.tools=h.tools.map(tool=>tool.id==='tool-2'?{...tool,diameter:6}:tool);h.ui.restoreSession(sessionB);assert.equal(h.ui.getDisplayModel(),null,'changed library geometry also rejects a saved map');assert.equal(n.get('reach-map-toggle').disabled,true);
}
// Restoring a tab invalidates any in-flight worker, even when switching back
// to the same model before its late result arrives. Busy state is never saved.
{
 const h=harness();h.ui.analyze();const pending=h.workers[0],session=h.ui.captureSession();assert.equal(h.ui.isBusy(),true);
 h.ui.restoreSession(null);assert.equal(pending.terminated,true);assert.equal(h.ui.isBusy(),false);h.ui.restoreSession(session);
 pending.onmessage({data:{reachAnalysis:complete}});assert.equal(h.ui.getDisplayModel(),null);assert.equal(h.ui.isBusy(),false);
 h.ui.analyze();const fresh=h.workers.at(-1);pending.onmessage({data:{reachAnalysis:complete}});assert.equal(h.ui.isBusy(),true,'stale worker cannot finish the current analysis');
 fresh.onmessage({data:{error:'Reference failure'}});assert.equal(h.ui.isBusy(),false);assert.equal(h.ui.getDisplayModel(),null);
 h.ui.analyze();assert.equal(h.ui.isBusy(),true);h.ui.cancel();assert.equal(h.ui.isBusy(),false);
}
{
 const h=harness();h.ui.analyze();h.workers[0].onmessage({data:{error:'Malha inválida'}});assert.equal(h.ui.getDisplayModel(),null);assert.match(h.nodes.get('reach-message').textContent,/Malha inválida/);assert.equal(h.nodes.get('reach-analyze').disabled,false);
 h.ui.analyze();done(h,{...complete,statuses:['reachable']});assert.equal(h.ui.getDisplayModel(),null);assert.match(h.nodes.get('reach-message').textContent,/mapa válido/);
}
// Inspection navigation keeps a failed/unfinished operation in memory and does
// not offer to add it just because the reach panel is opened or closed.
{
 const source=fs.readFileSync('src/app/app.js','utf8'),line=source.split('\n').find(line=>line.startsWith('function beforePanelChange('));
 const c={projectRestoring:false,editingId:7,editingDirty:true,draftPending:true,confirmOperationLeave(){throw Error('Inspection must not save/discard the draft');}};vm.createContext(c);vm.runInContext(line,c);
 for(const [current,next] of [['operation','reach'],['reach',null],['reach','operation']])assert.equal(c.beforePanelChange(next,{current,resume(){}}),true);
 assert.equal(c.editingDirty,true);assert.equal(c.editingId,7);
 assert.match(source,/displayModel=reachDisplay\?\?(?:zDisplay\?\.model\?\?)?model/);assert.match(source,/getDisplayModel\(\{simulation:simActive\|\|simulationPanelOpen\}\)/);
 const workspace=fs.readFileSync('src/ui/workspace.js','utf8');assert.match(workspace,/model-analyze-reach/);assert.match(workspace,/ribbon-analyze-reach/);assert.match(workspace,/reach-return-operation/);
 const worker=fs.readFileSync('src/workers/worker.js','utf8');assert.match(worker,/data\.task==='analyze-reach'/);assert.match(worker,/reachAnalysis:analyzeToolReach\(data\.model,data\.tool,data\.options,progress\)/);
}
console.log('PASS: independent reach UI worker, progress/cancel, stale model/tool/resolution rejection, simulation hiding, draft-safe navigation and unchanged model/tool snapshots.');
