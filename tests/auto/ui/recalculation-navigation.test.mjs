import assert from 'node:assert/strict';
import {test} from 'node:test';
import {recalculationNavigation} from '../../../src/ui/recalculation-navigation.js';

function fixture(){
 const win=new EventTarget();
 const doc={defaultView:win};
 function node(parentElement,tagName='DIV'){
  const el={tagName,parentElement,children:[],inert:false};
  parentElement?.children.push(el);return el;
 }
 doc.documentElement=node(null,'HTML');doc.body=node(doc.documentElement,'BODY');
 const main=node(doc.body),tabs=node(doc.body),viewport=node(main),setup=node(main);
 const view=node(viewport,'CANVAS'),other=node(main),review=node(doc.body,'DIALOG');
 other.inert=true;
 const dialog=node(doc.body,'DIALOG'),toggle=node(main,'BUTTON');
 dialog.ownerDocument=doc;dialog.setAttribute=()=>{};dialog.show=()=>{dialog.open=true;};
 doc.querySelectorAll=()=>[view,dialog,toggle];
 let escapes=0;
 const controls=recalculationNavigation(dialog,()=>escapes++);
 const send=(type,{key,ctrlKey,selector=''}={})=>{
  win.closest=rule=>selector&&rule.split(', ').includes(selector)?win:null;
  return win.dispatchEvent(Object.assign(new Event(type,{cancelable:true}),{key,ctrlKey}));
 };
 return {controls,view,dialog,toggle,other,review,setup,tabs,send,escapes:()=>escapes};
}

test('manual recalculation locks setup, tabs and mutations while preserving independent dialogs',()=>{
 const {controls,view,toggle,other,review,setup,tabs,send,escapes}=fixture();
 for(let i=1;i<=2;i++){
  assert.equal(controls.start(),true);
  assert.ok(setup.inert&&other.inert&&tabs.inert);
  assert.ok(!view.inert&&!toggle.inert&&!review.inert);
  for(const type of ['click','dragover','drop','submit','change','beforeinput','input'])assert.equal(send(type),false);
  for(const key of ['o','s','p'])assert.equal(send('keydown',{key,ctrlKey:true}),false);
  assert.equal(send('keydown',{key:'Escape'}),false);assert.equal(escapes(),i);
  for(const selector of ['#project-cancel','.ribbon-split-toggle','#view','dialog:modal'])assert.equal(send('click',{selector}),true);
  assert.equal(send('keydown',{key:'Escape',selector:'dialog:modal'}),true);
  assert.equal(escapes(),i,'a confirmation owns its own Escape key');
  controls.stop();controls.stop();
  assert.ok(!setup.inert&&!tabs.inert&&other.inert);
  assert.equal(send('click'),true);assert.equal(send('keydown',{key:'Escape'}),true);
 }
});

test('unsupported or failed nonmodal presentation leaves no guards, allowing native modal fallback',()=>{
 const {controls,dialog,setup,tabs,send}=fixture();
 dialog.show=()=>{throw Error('not supported');};
 assert.equal(controls.start(),false);
 assert.ok(!setup.inert&&!tabs.inert);assert.equal(send('click'),true);
 delete dialog.show;assert.equal(controls.start(),false);
});
