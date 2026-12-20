import test from 'node:test';
import assert from 'node:assert/strict';
import {initWebVersionUI,installEbookLink} from '../../../src/app/web-version.js';
import {installDesktopLinks} from '../../../src/desktop/desktop-ui.js';
import {INTERFACE_LANGUAGES,setLanguage} from '../../../src/i18n/i18n.js';

function page(){
 const listeners=new Map();
 const element=tag=>({
  tag,attributes:{},children:[],classList:{contains:()=>false},
  setAttribute(key,value){this.attributes[key]=value;},
  after(node){this.next=node;},
  append(...nodes){this.children.push(...nodes);},
  prepend(node){this.children.unshift(node);},
  addEventListener(){},remove(){this.removed=true;}
 });
 const credit=element('div');
 return {
  body:element('body'),createElement:element,
  getElementById:id=>id==='header-credit'?credit:null,
  querySelector:selector=>selector==='meta[name="application-version"]'?{content:'0.95.0'}:null,
  addEventListener:(type,handler)=>listeners.set(type,handler),
  click(link){
   let prevented=false;
   listeners.get('click')({target:{closest:()=>link},preventDefault(){prevented=true;}});
   return prevented;
  }
 };
}

test('Web and portable version link follows the interface language and leaves the download action intact',()=>{
 setLanguage('en',{persist:false});
 const doc=page(),anchor=doc.createElement('span'),ui=initWebVersionUI(anchor,doc);
 const link=anchor.next.next;
 assert.equal(anchor.next,ui.button);
 assert.equal(link.id,'ebook-link');
 assert.equal(link.tag,'a');
 assert.equal(link.target,'_blank');
 assert.equal(link.rel,'noopener noreferrer');
 assert.match(link.innerHTML,/aria-hidden="true"/);
 assert.equal(link.attributes['data-i18n-skip'],'');
 const titles=new Set();
 for(const lang of INTERFACE_LANGUAGES){
  setLanguage(lang,{persist:false});
  assert.equal(link.href,'https://www.oficinacam.com/'+(lang==='pt'?'ebook-pt.html':'ebook.html'));
  assert.equal(link.attributes['aria-label'],link.title);
  assert.ok(link.children[0].textContent.length>0&&link.title.startsWith(link.children[0].textContent));
  titles.add(link.title);
  assert.match(doc.getElementById('header-credit').children[0].href,/#downloads$/);
 }
 assert.equal(titles.size,INTERFACE_LANGUAGES.length);
 ui.destroy();assert.ok(link.removed);
 const previous=link.title;
 setLanguage('en',{persist:false});
 assert.equal(link.title,previous,'detached link no longer subscribes to language changes');
});

test('Desktop opens the ebook in the system browser only on click, independently of the updater',()=>{
 const doc=page(),calls=[],version=doc.createElement('button'),check=()=>{};
 version.id='desktop-update';version.onclick=check;
 installDesktopLinks({openExternal:async url=>calls.push(url)},doc);
 const ebook=installEbookLink(version,doc);
 setLanguage('pt',{persist:false});
 assert.equal(version.onclick,check);
 assert.deepEqual(calls,[]);
 assert.equal(doc.click(version.next),true);
 assert.deepEqual(calls,['https://www.oficinacam.com/ebook-pt.html']);
 setLanguage('es',{persist:false});
 assert.equal(doc.click(version.next),true);
 assert.deepEqual(calls,['https://www.oficinacam.com/ebook-pt.html','https://www.oficinacam.com/ebook.html']);
 ebook.destroy();
 setLanguage('en',{persist:false});
});
