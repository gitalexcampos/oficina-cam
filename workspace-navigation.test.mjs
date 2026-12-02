import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source=fs.readFileSync('dist/workspace.js','utf8');
function functionSource(name){
 const match=new RegExp('(?:^|\\n) (function '+name+'\\()').exec(source);assert.ok(match,name);
 const start=match.index+2;
 for(let end=source.indexOf('\n',start);end>=0;end=source.indexOf('\n',end+1)){
  const candidate=source.slice(start,end);try{new vm.Script(candidate);return candidate;}catch{}
 }
 throw Error('Cannot isolate '+name);
}
function element(){return {children:[],dataset:{},attributes:{},classList:{add(){},remove(){}},setAttribute(key,value){this.attributes[key]=value;},replaceChildren(){this.children=[];},append(child){this.children.push(child);},focus(){}};}
const nodes=new Map(),calls=[],guardCalls=[],main=element(),inspector={hidden:false},tabs=element(),content={scrollTop:52},operationFooter={hidden:false};
let decision=false;
const ctx={active:'operation',returnFocus:{focus(){calls.push('focus');}},main,inspector,tabs,content,operationFooter,
 sets:{operation:{title:'Operação',pages:['strategy','tool']},simulation:{title:'Simulação',pages:['simulation']},project:{title:'Projeto',pages:['project']}},
 pages:Object.fromEntries(['strategy','tool','simulation','project'].map(id=>[id,{label:id,node:{...element(),id:'panel-'+id}}])),
 $(id){if(!nodes.has(id))nodes.set(id,element());return nodes.get(id);},
 make(){return element();},ribbon:{querySelectorAll(){return [];}},document:{activeElement:null},
 pauseSimulation(){calls.push('pause');},onPanelChange(panel){calls.push(panel);},
 beforePanelChange(next,details){guardCalls.push({next,...details});return decision;},
};
vm.createContext(ctx);vm.runInContext(['selectTab','canLeave','close','open'].map(functionSource).join('\n'),ctx);

assert.equal(ctx.close(),false);assert.equal(ctx.active,'operation');assert.equal(inspector.hidden,false);assert.deepEqual(calls,[]);
assert.equal(guardCalls[0].next,null);assert.equal(guardCalls[0].reason,'close');assert.equal(guardCalls[0].current,'operation');
guardCalls[0].resume();assert.equal(ctx.active,null);assert.equal(inspector.hidden,true);assert.equal(guardCalls.length,1,'accepting the prompt resumes without asking again');

ctx.open('operation');calls.length=0;
assert.equal(ctx.open('simulation'),false);assert.equal(ctx.active,'operation');assert.equal(operationFooter.hidden,false);assert.deepEqual(calls,[]);
assert.equal(guardCalls[1].reason,'switch');assert.equal(guardCalls[1].next,'simulation');
guardCalls[1].resume();assert.equal(ctx.active,'simulation');assert.equal(operationFooter.hidden,true);assert.equal(ctx.$('inspector-title').textContent,'Simulação');

ctx.open('operation',undefined,{force:true});const count=guardCalls.length;
assert.equal(ctx.open('operation','tool'),true);assert.equal(guardCalls.length,count,'changing parameter tabs does not abandon the operation');assert.equal(ctx.pages.tool.node.hidden,false);
assert.equal(ctx.close({force:true,reason:'pick'}),true);assert.equal(guardCalls.length,count,'temporary geometry selection is not a request to discard the draft');
ctx.open('operation');assert.equal(ctx.close({force:true,reason:'saved'}),true);assert.equal(guardCalls.length,count,'successful save closes directly');
ctx.open('operation');decision=true;assert.equal(ctx.open('project'),true);assert.equal(ctx.active,'project');assert.equal(guardCalls.length,count+1);
decision=false;let replayedActions=0;
assert.equal(ctx.open('operation',undefined,{afterOpen:()=>replayedActions++}),false);assert.equal(replayedActions,0);
guardCalls.at(-1).resume();assert.equal(ctx.active,'operation');assert.equal(replayedActions,1,'deferred navigation resumes the intended action as well as opening its panel');

// Exercise the actual ribbon binding: a lock in the parameter panel propagates
// to its corresponding ribbon icon, and cannot be bypassed by invoking its handler.
const start=source.indexOf(" const ops=group('OPERAÇÕES');"),end=source.indexOf(" const actions=group('AÇÕES');",start);
assert.ok(start>0&&end>start);
const controls=new Map(),commands=[],observers=[];
const ribbonContext={
 group(){return {};},q(selector){if(!controls.has(selector))controls.set(selector,{disabled:false,clicks:0,click(){this.clicks++;}});return controls.get(selector);},
 command(parent,label,image,onclick){const node={label,onclick,dataset:{}};commands.push(node);return node;},
 open(which,tab,options){options?.afterOpen?.();return true;},MutationObserver:class{constructor(callback){this.callback=callback;observers.push(this);}observe(){}}
};
vm.createContext(ribbonContext);vm.runInContext(source.slice(start,end),ribbonContext);
const parallel=ribbonContext.q('[data-op="parallel"]'),button=commands.find(item=>item.dataset.camHelp==='parallel');
button.onclick();assert.equal(parallel.clicks,1);
parallel.disabled=true;observers.forEach(observer=>observer.callback());assert.equal(button.disabled,true);assert.match(button.title,/não pode ser alterado/);
button.onclick();assert.equal(parallel.clicks,1,'disabled strategy cannot be invoked through the ribbon');
parallel.disabled=false;observers.forEach(observer=>observer.callback());assert.equal(button.disabled,false);assert.equal(button.title,'');
ribbonContext.open=()=>false;button.onclick();assert.equal(parallel.clicks,1,'blocked navigation must not trigger a strategy change');
console.log('Workspace navigation: guarded close/switch, resumed decisions, picking, saved close and strategy locks OK.');
