import assert from 'node:assert/strict';
import {initDovetailJointUI} from '../../../src/ui/dovetail-joint-ui.js';
import {planDovetailMale} from '../../../src/cam/2d/dovetail-male.js';

const nodes=new Map();
function element(tag){
 return {
  tagName:tag.toUpperCase(),value:'',children:[],listeners:{},
  set id(v){nodes.set(v,this);},
  get valueAsNumber(){return this.value===''?NaN:Number(this.value);},
  set innerHTML(markup){
   for(const [,tag,id,attrs] of markup.matchAll(/<(\w+)[^>]*? id="([^"]+)"([^>]*)>/g)){
    const child=element(tag);child.id=id;
    child.value=attrs.match(/value="([^"]+)"/)?.[1]??'';
    child.hidden=attrs.includes('hidden');
   }
  },
  before(e){this.previous=e;},
  addEventListener(type,listener){this.listeners[type]=listener;},
  replaceChildren(...children){this.children=children;},
  append(child){this.children.push(child);}
 };
}
globalThis.document={createElement:element,documentElement:{lang:'en'},getElementById:id=>nodes.get(id)};
globalThis.Option=class{constructor(text,value){this.value=value;this.text=text;}setAttribute(){}};
const $=document.getElementById;
for(const id of ['dovetail-trace-hint','dovetail-strategy-hint'])element('p').id=id;
const trace={operation:'trace',tool:'dovetail',diameter:12,flute:8,reach:25,shankDiameter:8,
 neckLength:4,neckDiameter:6,dovetailAngle:14,depth:6,top:0,marginX:0,marginY:0,jointFinishNumber:42};
const flat={id:'t1',name:'My tool',tool:'flat',diameter:4,toolNumber:1,flute:15,reach:30,feed:1000,plunge:180,rpm:15000};
let library=[flat,{tool:'ball',id:'t2'},{tool:'dovetail',id:'t3'}],changes=0;
const ui=initDovetailJointUI({getTools:()=>library,onChange:()=>{changes++;ui.sync(trace);}});
const panel=$('dovetail-joint');
function edit(id,value){
 const target=$(id);target.value=value;
 panel.listeners[target.tagName==='INPUT'?'input':'change']({target});
}

ui.restore(trace);
assert.equal(panel.hidden,false);
assert.equal($('joint-male').hidden,true);
assert.deepEqual(ui.read(),{jointType:'female'});
edit('jointType','male');
assert.equal($('joint-male').hidden,false);
assert.equal($('dovetail-trace-hint').previous.hidden,false);
assert.equal($('dovetail-trace-hint').hidden,true);
assert.equal($('joint-roughing-fields').hidden,true);
assert.deepEqual(ui.read(),{jointType:'male',jointClearance:0,jointRoughing:'none'});
edit('jointRoughing','full');
assert.equal($('joint-band-field').hidden,true);
assert.equal($('joint-roughing-fields').hidden,false);
assert.equal(ui.read().jointRoughTool,null);
assert.deepEqual($('jointRoughTool').children.map(o=>o.value),['','tool-t1']);
edit('jointRoughTool','tool-t1');
edit('jointStepdown','2');
edit('jointStepover','1.2');
edit('jointClearance','0.05');
assert.equal('jointBand' in ui.read(),false);
edit('jointRoughing','limited');
assert.equal($('joint-band-field').hidden,false);
assert.equal(ui.read().jointBand,13);
assert.equal(changes,7);
const saved=JSON.parse(JSON.stringify({...trace,...ui.read()}));
const plan=planDovetailMale([[[0,26],[80,26]]],[80,60,18],saved,-6);
assert.equal($('joint-head').textContent,plan.section.topWidth+' mm');
assert.equal($('joint-foot').textContent,Number(plan.section.rootWidth.toFixed(3))+' mm');
library=[{...flat,feed:700}];ui.restore(saved);
assert.equal($('jointRoughTool').value,'saved');
assert.equal($('joint-project-tool').hidden,false);
assert.deepEqual(ui.read().jointRoughTool,flat);
library=[];ui.restore(saved);
assert.deepEqual({...trace,...ui.read()},saved);
library=[flat];ui.sync(saved);
assert.equal($('jointRoughTool').value,'tool-t1');
assert.equal($('joint-project-tool').hidden,true);
for(const patch of [{operation:'profile2d'},{tool:'flat'},{cylinderTrace:true},{rotaryAngle:0}]){
 ui.sync({...trace,...patch});assert.equal(panel.hidden,true);
}
ui.restore(trace);assert.deepEqual(ui.read(),{jointType:'female'});
assert.equal($('dovetail-trace-hint').hidden,false);
assert.equal($('dovetail-trace-hint').previous.hidden,true);
assert.equal(changes,7);
console.log('Dovetail Trace UI: modes, cutter snapshots, dimensions and visibility passed.');
