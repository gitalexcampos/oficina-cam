import test from 'node:test';
import assert from 'node:assert/strict';
import {getEventListeners} from 'node:events';
import {pluginCatalog} from '../../../src/plugins/plugin-catalog.js';
import {connectPluginView} from '../../../src/plugins/plugin-service.js';
import {pluginStore} from '../../../src/plugins/plugin-store.js';
import {fixture,id,publisher} from '../../helpers/plugin-fixture.mjs';

const settle=()=>new Promise(resolve=>setImmediate(resolve));
function pageHarness(){
 const document=Object.assign(new EventTarget(),{hidden:false});
 const frames=[],queued=new Set();
 const page=Object.assign(new EventTarget(),{
  document,location:{search:''},localStorage:{setItem(){}},
  requestAnimationFrame(fn){const id=frames.push(fn)-1;queued.add(id);return id;},
  cancelAnimationFrame(id){queued.delete(id);}
 });
 function paint(){
  assert.equal(queued.size,1);
  const [id]=queued;queued.clear();frames[id]();
 }
 function freeze(){document.dispatchEvent(new Event('freeze'));}
 function restore(){
  document.dispatchEvent(new Event('resume'));
  page.dispatchEvent(Object.assign(new Event('pageshow'),{persisted:true}));
  document.dispatchEvent(new Event('visibilitychange'));
  page.dispatchEvent(new Event('focus'));
 }
 return {page,document,frames,queued,paint,freeze,restore};
}

test('suspension bursts read one presentation plus the authority check and focus check, preserving every commit',async()=>{
 const {page,document,queued,paint,freeze,restore}=pageHarness();
 let saved,reads=0;
 page.__TAURI__={core:{invoke(command,args){
  if(command==='read_plugin_catalog_bytes'){
   reads++;return new TextEncoder().encode(saved?JSON.stringify(saved):'').buffer;
  }
  assert.equal(command,'commit_plugin_catalog');assert.equal(args.expected,saved?.token??'');
  saved=structuredClone(args.next);
 }}};
 const catalog=pluginCatalog(pluginStore(page)),other=pluginCatalog({
  edition:'desktop',read:()=>structuredClone(saved),commit:(expected,next)=>{
   assert.equal(expected,saved.token);saved=structuredClone(next);
  }
 });
 const {pack,pin}=fixture();
 const release=version=>pack(version,m=>m.contributions.workbenches.push({id:'bench',name:'Inspection',actions:['inspect']}));
 let view=await catalog.install(release('1.0.0'),'',pin);
 const rendered=[],commits=[];
 const host={render(v){rendered.push(v.records[0]?.manifest.version);},suspend(){}};
 const ui=connectPluginView({},catalog,page,async()=>({pluginUI:()=>host}));
 catalog.watch(()=>commits.push(saved.generation));
 paint();await settle();assert.deepEqual(rendered,['1.0.0']);
 for(let i=0;i<12;i++){
  freeze();freeze();reads=0;restore();await settle();paint();await settle();
  assert.equal(queued.size,0);assert.equal(reads,3);assert.equal(rendered.length,i+2);
 }
 view=await catalog.change(view.token,'disable',id);
 view=await catalog.change(view.token,'enable',id);
 assert.deepEqual(commits,[2,3]);assert.equal(queued.size,1);
 freeze();assert.equal(queued.size,0);
 view=await other.install(release('2.0.0'),view.token);
 const updated=Promise.withResolvers();
 host.render=v=>{rendered.push(v.records[0]?.manifest.version);updated.resolve();};
 // No broadcast or focus. The restore itself must discover this release.
 document.dispatchEvent(new Event('resume'));paint();await updated.promise;
 assert.equal(rendered.at(-1),'2.0.0');assert.equal(queued.size,0);
 const lease=await catalog.lease(view.token,id,'inspect');
 freeze();await other.change(view.token,'revoke',publisher);
 restore();await settle();assert.equal(lease.signal.aborted,true);
 paint();await settle();
 assert.equal(rendered.at(-1),undefined);assert.deepEqual(commits,[2,3,4,5]);
 page.dispatchEvent(new Event('pagehide'));ui.dispose();
 for(const [target,events] of [[page,['storage','focus','pageshow','pagehide']],[document,['freeze','resume','visibilitychange']]]){
  for(const name of events)assert.equal(getEventListeners(target,name).length,0,name);
 }
});

test('late frame, presentation and module callbacks cannot reopen a suspended or disposed host',async()=>{
 const {page,frames,queued,paint,freeze,restore}=pageHarness();
 const pending=[],loading=Promise.withResolvers(),watchers=new Set();
 const catalog={
  watch(fn){watchers.add(fn);return ()=>watchers.delete(fn);},
  presentation(signal){
   const request=Promise.withResolvers();pending.push({...request,signal});return request.promise;
  }
 };
 const ui=connectPluginView({},catalog,page,()=>loading.promise);
 freeze();restore();frames[0]();assert.equal(pending.length,0);
 paint();freeze();assert.ok(pending[0].signal.aborted);
 restore();paint();pending[0].resolve({records:[{}]});
 pending[1].resolve({records:[{}]});await settle();
 for(let i=0;i<50;i++)ui.dispose();
 assert.ok(pending[1].signal.aborted);
 let opened=0;
 loading.resolve({pluginUI:()=>{opened++;}});await settle();restore();
 assert.equal(opened,0);assert.equal(watchers.size,0);assert.equal(queued.size,0);
});
