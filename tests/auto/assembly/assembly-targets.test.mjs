import assert from 'node:assert/strict';
import {createAssemblyTargets} from '../../../src/assembly/assembly-targets.js';
import {assemblyText} from '../../../src/assembly/assembly-i18n.js';
import {setLanguage,INTERFACE_LANGUAGES} from '../../../src/i18n/i18n.js';

// Exercise the same list and canvas handler as the web and desktop panels.
class Node {
 constructor(tag){
  this.tagName=tag;this.children=[];this.dataset={};this.attributes={};
  this.classList={toggle:(k,value)=>this[k]=value};
 }
 setAttribute(key,value){this.attributes[key]=value;}
 append(...children){this.children.push(...children);}
 prepend(node){this.children.unshift(node);}
 replaceChildren(...children){this.children=children;}
 remove(){this.removed=true;}
 *nodes(){yield this;for(const child of this.children)yield* child.nodes();}
}
const panel=new Node('div'),mode=new Node('select');
panel.id='panel-area';mode.id='areaMode';mode.value='stock';
panel.append(mode);
const find=fn=>[...panel.nodes()].find(fn);
const byId=id=>find(n=>n.id===id);
const doc={createElement:tag=>new Node(tag),getElementById:byId};
const check=id=>find(n=>n.dataset.targetId===id);
const copies=sourceId=>find(n=>n.dataset.targetSource===sourceId);
const hand={id:'i1',sourceId:'s1',name:'Mãozinha'},cross={id:'i2',sourceId:'s2',name:'Cruz'};
const twin={...hand,id:'i3',name:'<b>Original</b>'};
let a=null,operation='adaptive3d';
const changes=[],events=[];
const ui=createAssemblyTargets({doc,getAssembly:()=>a,getOperation:()=>operation,
 onChange:ids=>changes.push(ids),onPicking:active=>events.push(active)});
const group=byId('asm-targets'),all=byId('asm-target-all'),view=byId('asm-pick-parts'),hint=byId('asm-target-hint');
assert.equal(group.hidden,true);
assert.deepEqual(ui.read(),[]);
a={instances:[hand,cross,twin],selectedId:hand.id};
ui.sync();
assert.equal(group.hidden,false);
assert.equal(panel.children[0],group);
assert.equal(check('i1').checked,true);assert.equal(check('i2').checked,false);
assert.equal(check('i3').checked,false);
assert.ok(find(n=>n.textContent===twin.name),'instance names stay literal text');
assert.deepEqual(ui.read(),['i1']);
assert.equal(all.indeterminate,true);
assert.equal(hint.textContent,assemblyText('stockParts'));
assert.equal(copies('s2'),undefined);
copies('s1').onclick();
assert.deepEqual(changes,[['i1','i3']]);
assert.equal(copies('s1').disabled,true);
a.selectedId='i2';ui.sync();
assert.deepEqual(ui.read(),['i1','i3'],'placement selection must not redirect a saved operation');
const prior=ui.read();
a.instances.push({...hand,id:'i4'});ui.sync();
assert.equal(copies('s1').disabled,false);
assert.deepEqual(ui.read(),prior,'new duplicates require explicit approval');
ui.reset();
assert.deepEqual(ui.read(),['i2']);
assert.equal(changes.length,1,'loading/resetting must not dirty the draft');
assert.equal(ui.pick('i1'),false);
view.onclick();
assert.equal(ui.picking(),true);
assert.equal(view.attributes['aria-pressed'],'true');
assert.equal(ui.pick('missing'),false);
assert.equal(ui.pick('i2'),true);
assert.deepEqual(ui.read(),[]);
assert.equal(ui.pick('i1'),true);
assert.equal(ui.pick('i3'),true);
ui.stop();
assert.deepEqual(events,[true,false]);
assert.deepEqual(ui.read(),prior);
assert.equal(check('i3').checked,true);
assert.equal(view.attributes['aria-pressed'],'false');
all.checked=true;all.onchange();
assert.deepEqual(ui.read(),['i1','i2','i3','i4']);
assert.equal(all.indeterminate,false);
all.checked=false;all.onchange();
assert.deepEqual(ui.read(),[]);
assert.equal(hint.textContent,assemblyText('pickParts'));
check('i2').checked=true;check('i2').onchange();
assert.deepEqual(ui.read(),['i2']);
ui.restore(['i3','i1','i3']);
assert.deepEqual(ui.read(),prior);
a.instances=[cross];ui.sync();
assert.deepEqual(ui.read(),[],'no fallback to cross when both hands were deleted');
a.instances.push({...cross,id:'i1'});ui.sync();
assert.deepEqual(ui.read(),[],'a reused ID cannot reactivate a dropped target');
ui.restore(undefined);
assert.deepEqual(ui.read(),[]);
ui.reset();
assert.deepEqual(ui.read(),['i2']);
mode.value='cavity';ui.sync();
assert.equal(hint.hidden,true);
view.onclick();operation='face';ui.sync();
assert.equal(ui.picking(),false);
assert.equal(byId('asm-target-list').hidden,true);
assert.deepEqual(ui.read(),['i2','i1']);
assert.equal(hint.textContent,assemblyText('wholeStock'));
a.instances.push(twin);
assert.deepEqual(ui.read(),['i2','i1','i3'],'facing always addresses the stock');
operation='parallel';ui.sync();
assert.deepEqual(ui.read(),['i2']);
const n=changes.length;
for(const language of INTERFACE_LANGUAGES){
 setLanguage(language,{persist:false});
 assert.equal(view.textContent,assemblyText('pickPartView'));
 assert.equal(byId('asm-target-title').textContent,assemblyText('targets'));
 assert.ok(find(node=>node.textContent===twin.name));
 for(const key of ('stage targets allParts allCopies copyHint pickPartView doneParts pickPartHint wholeStock stockParts pickParts outsideParts reviewParts returnParts meshParts savedModels downloadedModels mixedFaces assembly.cadUnavailable '+
    'assembly.capacity assembly.targets assembly.selectParts assembly.invalidLayout assembly.wrongArea assembly.partCollision assembly.facingDepth assembly.externalArea assembly.unsupportedArea assembly.noCuts').split(' ')){
  assert.ok(assemblyText(key).length&&assemblyText(key)!==assemblyText('invalid'),language+' '+key);
 }
}
assert.equal(changes.length,n,'translations and sync are not user edits');
a=null;ui.sync();
assert.equal(group.hidden,true);
ui.destroy();
assert.equal(group.removed,true);
console.log('PASS: assembly targets, same-source copies, 3D pick, removed/renamed parts, operation changes, stock-wide facing and localization.');
