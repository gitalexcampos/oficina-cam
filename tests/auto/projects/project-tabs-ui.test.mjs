import assert from 'node:assert/strict';
import fs from 'node:fs';
import {initProjectTabsUI} from '../../../src/projects/project-tabs.js';
import {setLanguage} from '../../../src/i18n/i18n.js';

function fixture(){
 const all=[];const doc={activeElement:null};
 function node(tag){const value={tag,children:[],dataset:{},attributes:{},listeners:new Map(),textContent:'',hidden:false,open:false,
  setAttribute(key,value){this.attributes[key]=String(value);},append(...children){for(const item of children){item.parent=this;this.children.push(item);}},prepend(...children){this.children.unshift(...children);},after(child){doc.body.append(child);},
  addEventListener(type,fn){this.listeners.set(type,fn);},remove(){this.removed=true;this.parent&&(this.parent.children=this.parent.children.filter(child=>child!==this));},focus(){doc.activeElement=this;},scrollIntoView(){},
  showModal(){this.open=true;},close(){this.open=false;this.listeners.get('close')?.();}};all.push(value);return value;}
 doc.createElement=node;doc.body=node('body');const header=node('header');doc.body.append(header);doc.querySelector=selector=>selector==='header'?header:null;
 const calls=[],ui=initProjectTabsUI({doc,onNew:()=>calls.push('new'),onActivate:id=>calls.push(['activate',id]),onClose:id=>calls.push(['close',id])});
 return {ui,doc,calls,all,byId:id=>all.find(node=>node.id===id),byAction:action=>all.find(node=>node.dataset.action===action)};
}
setLanguage('en',{persist:false});
{
 const f=fixture();f.ui.render({tabs:[{id:'a',name:'Plate',dirty:true},{id:'b',name:'<img onerror=x>',dirty:false}],activeId:'a'});
 const first=f.byId('project-tab-a'),second=f.byId('project-tab-b');assert.equal(first.attributes['aria-selected'],'true');assert.equal(second.tabIndex,-1);assert.match(first.attributes['aria-label'],/Unsaved/);
 assert.equal(second.children[0].textContent,'<img onerror=x>','user project names remain plain text');
 first.onkeydown({key:'ArrowRight',preventDefault(){}});assert.deepEqual(f.calls.pop(),['activate','b']);assert.equal(f.doc.activeElement,second);
 f.ui.render({tabs:[{id:'a',name:'Plate saved',dirty:false},{id:'b',name:'Other',dirty:true}],activeId:'b'});assert.equal(f.byId('project-tab-a'),first,'renaming keeps the focused DOM controls stable');assert.equal(second.attributes['aria-selected'],'true');
 f.byId('project-tab-new').onclick();assert.equal(f.calls.pop(),'new');
 const pending=f.ui.askClose({name:'Plate saved'});assert.equal(f.ui.askClose({name:'duplicate'}),pending,'only one close decision can be pending');assert.equal(f.doc.activeElement,f.byAction('cancel'));
 f.byAction('save').onclick();assert.equal(await pending,'save');
 const cancelled=f.ui.askClose({name:'Other'});f.byId('project-tab-close-dialog').listeners.get('cancel')({preventDefault(){}});assert.equal(await cancelled,'cancel');
 const discarded=f.ui.askClose({name:'Other'});f.byAction('discard').onclick();assert.equal(await discarded,'discard');
 setLanguage('pt',{persist:false});assert.equal(f.byId('project-tab-new').attributes['aria-label'],'Novo projeto');
 const closing=f.ui.askClose({name:'Other'});f.ui.destroy();assert.equal(await closing,'cancel');
}
const workspace=fs.readFileSync('src/ui/workspace.js','utf8');
const fileRibbon=workspace.slice(workspace.indexOf('const fileCommands'),workspace.indexOf('const importButton'));
assert.match(fileRibbon,/'project-open'/);
assert.doesNotMatch(fileRibbon,/'project-new'/,'New remains in the project tabs');
assert.match(fs.readFileSync('scripts/build/portable.mjs','utf8'),/'project-tabs.js'/);assert.match(fs.readFileSync('scripts/build/portable.mjs','utf8'),/project-tabs\.css/);
console.log('PASS: project tab names, selection, keyboard navigation, stable controls, localized UI and explicit save/discard/cancel close choices.');
