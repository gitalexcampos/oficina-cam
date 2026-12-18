import assert from 'node:assert/strict';
import fs from 'node:fs';
import {helpFormURL,initHelpMenu} from '../../../src/ui/help-menu.js';
import {INTERFACE_LANGUAGES,getLanguage,setLanguage,translateText} from '../../../src/i18n/i18n.js';
class Node {
 constructor(tag,doc){this.tagName=tag;this.doc=doc;this.children=[];this.attrs={};this.events={};this.hidden=false;}
 append(...nodes){for(const node of nodes){node.remove();node.parent=this;this.children.push(node);}}
 before(node){const parent=this.parent;node.remove();node.parent=parent;parent.children.splice(parent.children.indexOf(this),0,node);}
 remove(){if(this.parent){this.parent.children.splice(this.parent.children.indexOf(this),1);this.parent=null;}}
 contains(node){return this===node||this.children.some(c=>c.contains(node));}
 querySelector(){return null;}
 setAttribute(k,v){this.attrs[k]=v;}
 addEventListener(k,v){(this.events[k]??=[]).push(v);}
 fire(k,e={}){for(const fn of this.events[k]??[])fn({preventDefault(){},stopPropagation(){},...e});}
 focus(){this.doc.activeElement=this;}
 showModal(){this.open=true;}
 close(){this.open=false;this.fire('close');}
}
function harness(desktop=false,canEmbedRemoteForms=true){
 const nodes=[],timers=new Map(),events=new Map(),doc={activeElement:null,createElement(tag){const n=new Node(tag,this);nodes.push(n);return n;},getElementById(id){return nodes.find(n=>n.id===id);},querySelector(){return {content:'0.87.0'};},addEventListener(){}};
 doc.body=doc.createElement('body');const header=doc.createElement('header'),documentation=doc.createElement('a');documentation.id='documentation';documentation.href='https://gitalexcampos.github.io/oficina-cam/manual-en.html';documentation.target='_blank';doc.body.append(header);header.append(documentation);
 const win={navigator:{onLine:true},location:{href:'http://localhost/?feedback_probe=exemplo&private_path=C:/secret'},setTimeout(fn){timers.set(fn,fn);return fn;},clearTimeout(fn){timers.delete(fn);},addEventListener(k,fn){events.set(k,fn);},removeEventListener(k){events.delete(k);}};
 const ui=initHelpMenu({doc,win,desktop:desktop?{getUpdateInfo:async()=>({currentVersion:'0.87.1',canEmbedRemoteForms})}:null}),attached=tag=>nodes.filter(n=>n.tagName===tag&&doc.body.contains(n));
 return {ui,doc,win,nodes,timers,events,attached,documentation};
}
const englishForms={problem:'e5Azzk',project:'Qor44G'};
const initialLanguage=getLanguage();
for(const language of INTERFACE_LANGUAGES){
 setLanguage(language,{persist:false});
 for(const [kind,id] of Object.entries(englishForms)){
  const url=new URL(helpFormURL(kind,'0.93.0'));
  assert.equal(url.origin,'https://tally.so');
  assert.equal(url.pathname,'/embed/'+id);
  assert.equal(url.searchParams.get('_lang'),'en');
  assert.notEqual(url.searchParams.get('transparentBackground'),'1');
 }
}
setLanguage(initialLanguage,{persist:false});
for(const desktop of [false,true]){
 const h=harness(desktop);assert.equal(h.attached('iframe').length,0,'no iframe/network before click');assert.equal(h.documentation.parent.id,'app-help-menu');assert.equal(h.documentation.href,'https://gitalexcampos.github.io/oficina-cam/manual-en.html');
 const toggle=h.doc.getElementById('app-help-button'),menu=h.doc.getElementById('app-help-menu');assert.equal(menu.children.length,3);
 toggle.fire('keydown',{key:'ArrowDown'});assert.equal(menu.hidden,false);assert.equal(h.doc.activeElement,h.documentation);menu.fire('keydown',{key:'End'});assert.equal(h.doc.activeElement,menu.children[2]);menu.fire('keydown',{key:'Escape'});assert.equal(menu.hidden,true);assert.equal(h.doc.activeElement,toggle);
 for(const kind of ['problem','project']){
  await h.ui.open(kind);assert.equal(h.attached('iframe').length,1);await h.ui.open(kind);assert.equal(h.attached('iframe').length,1,'no duplicate dialogs');
  const frame=h.attached('iframe')[0],url=new URL(frame.src),fallback=h.attached('a').find(n=>n!==h.documentation);
  assert.equal(url.pathname,'/embed/'+englishForms[kind]);
  assert.equal(url.searchParams.get('_lang'),'en');
  const status=h.attached('p').find(node=>node.attrs.role==='status');
  assert.equal(frame.parent.className,'help-form-frame');assert.equal(frame.parent.hidden,false);
  assert.equal(fallback.parent.className,'help-form-actions');
  assert.match(status.textContent,/Carregando/);frame.onload();assert.equal(status.textContent,'');
  assert.equal(url.searchParams.get('app_version'),desktop?'0.87.1':'0.87.0');assert.equal(url.searchParams.get('app_platform'),desktop?'desktop':'web');assert.equal(url.searchParams.has('feedback_probe'),false);assert.equal(url.searchParams.has('private_path'),false);assert.equal(url.searchParams.size,6);
  assert.equal(frame.referrerPolicy,'no-referrer');assert.equal(frame.attrs.sandbox,'allow-scripts allow-same-origin allow-forms');assert.equal(fallback.href,frame.src);assert.equal(fallback.rel,'noopener noreferrer');
  h.ui.close();assert.equal(h.attached('iframe').length,0);assert.equal(h.timers.size,0);assert.equal(h.events.size,0);assert.equal(h.doc.activeElement,toggle);
 }
 h.win.navigator.onLine=false;await h.ui.open('problem');assert.equal(h.attached('iframe').length,0);assert.equal(h.attached('div').find(n=>n.className==='help-form-frame').hidden,true);assert.ok(h.attached('p').some(n=>n.textContent.includes('offline')));assert.ok(h.attached('a').some(n=>n.textContent==='Abrir no navegador'));h.ui.close();
}
assert.throws(()=>helpFormURL('evil','0.87.0'));assert.throws(()=>helpFormURL('problem','bad'));
const config=JSON.parse(fs.readFileSync('src-tauri/tauri.conf.json')),csp=config.app.security.csp.split(';');assert.equal(csp.filter(x=>x.includes('tally.so')).length,1);assert.ok(csp.find(x=>x.includes('tally.so')).trim().startsWith('frame-src '));
const app=fs.readFileSync('src/app/app.js','utf8');assert.ok(!app.includes("button.id='spacemouse-options'"));assert.ok(app.includes("$('settings-backup').before(panel)"));
for(const phrase of ['Ajuda','Relatar um problema','Enviar um projeto feito','Mouse espacial','Conectar automaticamente'])for(const lang of ['en','es'])assert.notEqual(translateText(phrase,lang),phrase);
console.log('PASS: Help keyboard disclosure, existing Documentation node, lazy form lifetime, both metadata/platforms, query isolation, referrer/sandbox/fallback, offline notice, CSP and EN/ES labels.');

{
 const h=harness(true,false);await h.ui.open('problem');assert.equal(h.attached('iframe').length,0,'Linux/unknown shell never embeds a remote document with ambiguous IPC origin');const fallback=h.attached('a').find(n=>n!==h.documentation);assert.equal(new URL(fallback.href).searchParams.get('app_platform'),'desktop');assert.ok(h.attached('p').some(n=>n.textContent.includes('APIs do desktop')));h.ui.close();
 const capabilities=JSON.parse(fs.readFileSync('src-tauri/capabilities/main.json'));assert.equal(capabilities.remote,undefined,'no new remote API grants');
}
console.log('PASS: native runtime version overrides HTML metadata; Linux/unknown desktop uses external fallback with no remote iframe or API grants.');
