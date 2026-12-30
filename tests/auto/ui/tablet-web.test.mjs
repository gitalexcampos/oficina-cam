import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {createHash,webcrypto} from 'node:crypto';
import {webManifest,webMarkup} from '../../../scripts/build/web-install.mjs';
import {tabletUpdateBlock} from '../../../src/ui/tablet-offline.js';
import {tabletLayout} from '../../../src/ui/tablet.js';
import {tabletShortcutIds,moveTabletShortcut} from '../../../src/ui/tablet-shortcuts.js';

test('tablet shortcuts keep order, reject stale identifiers and distinguish empty from unset',()=>{
 const known=new Set(['contours2d','parallel','face','trace','rotary-trace']);
 const defaults=['contours2d','parallel'];
 assert.deepEqual(tabletShortcutIds(null,known),defaults);
 assert.deepEqual(tabletShortcutIds({},known),defaults);
 assert.deepEqual(tabletShortcutIds([],known),[]);
 assert.deepEqual(tabletShortcutIds(['face',null,'face','stale','rotary-trace','trace'],known),['face','rotary-trace','trace']);
 const updated=moveTabletShortcut(defaults,'face',true,'parallel');
 assert.deepEqual(updated,['contours2d','face','parallel']);
 assert.deepEqual(moveTabletShortcut(updated,'parallel',true,'face'),['contours2d','parallel','face']);
 assert.deepEqual(moveTabletShortcut(updated,'face',true,'face'),updated);
 assert.deepEqual(moveTabletShortcut(updated,'face',false),defaults);
 assert.deepEqual(moveTabletShortcut(['face'],'face',false),[]);
});

test('automatic layout follows input or small windows and respects explicit device preferences',()=>{
 for(const width of [600,768,800,1024,1180,1280,1366,1376,2560]){
  assert.equal(tabletLayout(false,width,800).active,width<950);
  assert.equal(tabletLayout(false,width,559).active,true);
  assert.equal(tabletLayout(true,width,350,'classic').active,false);
  assert.equal(tabletLayout(false,width,800,'tablet').active,true);
  assert.equal(tabletLayout(false,width,800,'unknown').active,width<950);
  const normal=tabletLayout(true,width,800);
  assert.ok(normal.active&&!normal.short);
  assert.ok(width-normal.editor>=width-320);
  assert.ok(tabletLayout(true,width,350).short);
 }
});

test('installation assets are web-only, rotate freely and retain the page policy',()=>{
 const manifest=webManifest();
 assert.equal(manifest.orientation,undefined);
 assert.equal(manifest.display,'standalone');
 assert.deepEqual(manifest.icons.map(icon=>icon.sizes),['192x192','512x512','512x512']);
 assert.equal(manifest.icons[2].purpose,'maskable');
 const original=fs.readFileSync('src/index.html','utf8');
 assert.doesNotMatch(original,/oficina-web"|manifest\.webmanifest/);
 const site=webMarkup(original);
 assert.match(site,/viewport-fit=cover/);
 assert.match(site,/manifest-src 'self'/);
 assert.match(site,/apple-touch-icon/);
 assert.ok(original.includes('href="tablet.css"'),'all editions can switch layout');
 assert.ok(!site.includes('<style media="(pointer: coarse)">'),'mouse-only devices can opt in');
 assert.ok(!site.includes('href="./tablet.css"'));
 for(const [file,size] of [['192',192],['512',512],['maskable',512],['apple',180]]){
  const bytes=fs.readFileSync('assets/tablet/icon-'+file+'.png');
  assert.equal(bytes.readUInt32BE(16),size);
  assert.equal(bytes.readUInt32BE(20),size);
 }
});

function fakeOrigin(){
 const scope='https://example.test/app/';
 const prefix='oficina-web:'+scope+':';
 const stored=new Map([[prefix+'old',new Map()],['other',new Map()]]);
 const content={'index.html':'index','language-tr.js':'Turkish','cps-worker.js':'cps','occt-import-js.wasm':'step'};
 const files=Object.fromEntries(Object.entries(content).map(([k,v])=>[k,createHash('sha256').update(v).digest('hex')]));
 const warnings=[];
 const windows=[{type:'window',url:scope+'?project=1#local',id:1,postMessage:m=>warnings.push(m.name)}];
 let activations=0;
 const handlers={};
 const source=fs.readFileSync('scripts/build/offline-worker.js','utf8');
 vm.runInNewContext(source,{
  revision:'new',buildVersion:'test',files,URL,Response,crypto:webcrypto,setTimeout,clearTimeout,
  self:{location:new URL('oficina-sw.js',scope),registration:{scope,waiting:{}},addEventListener:(event,fn)=>{handlers[event]=fn;},
   skipWaiting:()=>{activations++;},clients:{matchAll:()=>windows}},
  caches:{
   keys:()=>[...stored.keys()],
   delete:k=>stored.delete(k),
   open:k=>{
    if(!stored.has(k))stored.set(k,new Map());
    const entries=stored.get(k);
    return {put:(url,response)=>entries.set(url,response),match:url=>entries.get(url)?.clone()};
   }
  },
  fetch:async url=>new Response(content[url.slice(scope.length)]??'missing')
 });
 function event(type,url=scope,method='GET'){
  let result;
  const take=job=>{result=job;};
  handlers[type]({request:{url,method},waitUntil:take,respondWith:take});
  return result;
 }
 async function message(data,source=windows[0],confirmUntil=Date.now()+5000,origin=new URL(scope).origin){
  let result,job;
  const port={postMessage(value){
   if(value.state==='verified')port.onmessage({data:{confirmUntil}});
   else result=value;
  }};
  handlers.message({data,origin,source,ports:[port],waitUntil:value=>{job=value;}});
  await job;
  return result;
 }
 return {content,warnings,stored,event,scope,prefix,windows,message,activationCount:()=>activations};
}

test('tablet updates wait for idle activity and all open, unsaved or pending projects',()=>{
 const clear=()=>false;
 const idle={projectTabNavigationBusy:clear,toolLibrary:{hasUnsavedChanges:clear},anyProjectTabUnsaved:clear,
  projectTabHasWork:clear,projectTabs:[{}]};
 assert.equal(tabletUpdateBlock(idle),'');
 assert.ok(tabletUpdateBlock(null));
 for(const activity of [{projectTabsBusy:true},{projectRestoring:true},{projectTabNavigationBusy:()=>true},
  {pickingArea:true},{pickingProfileTabs:true},{pickingZero:true},{leadUI:{picking:()=>true}},
  {startupUI:{isBusy:()=>true}},{fixtureManager:{isBusy:()=>true}},{simPlaying:true},
  {toolLibrary:{hasUnsavedChanges:()=>true}},{presetLibraryUI:{hasUnsavedChanges:()=>true}},
  {machineLibraryUI:{hasUnsavedChanges:()=>true}},{settingsBackupUI:{hasPendingImport:()=>true}},
  {projectAutosave:{getState:()=>({pending:true})}},{projectAutosave:{getState:()=>({busy:true})}},
  {anyProjectTabUnsaved:()=>true},{projectTabHasWork:()=>true},{projectTabs:[{},{}]}]){
  assert.ok(tabletUpdateBlock({...idle,...activity}),Object.keys(activity)[0]);
 }
});

test('offline commands require the worker origin as well as a matching app window',async()=>{
 const {event,windows,message,activationCount}=fakeOrigin();
 await event('install');
 for(const origin of ['https://other.test','https://example.test:8443','http://example.test','null','']){
  assert.equal(await message({type:'oficina-version'},windows[0],undefined,origin),undefined);
  assert.equal(await message({type:'oficina-apply',revision:'new'},windows[0],undefined,origin),undefined);
 }
 assert.equal(activationCount(),0);
 assert.equal((await message({type:'oficina-version'})).version,'test');
});

test('only one Oficina window can apply a verified revision and an evicted file must match before repair',async()=>{
 const {event,windows,stored,prefix,scope,content,activationCount,message}=fakeOrigin();
 await event('install');
 const apply={type:'oficina-apply',revision:'new'};
 assert.equal((await message({type:'oficina-version'})).version,'test');
 assert.equal(await message(apply,{type:'window',url:scope+'other.html',id:1}),undefined);
 assert.equal(await message({...apply,revision:'wrong'}),undefined);
 windows.push({type:'window',url:scope+'index.html?v=5',id:2});
 assert.equal((await message(apply)).state,'windows');
 windows[1].url=scope+'unrelated/';
 assert.equal((await message(apply,windows[0],Date.now()-1)).state,'cancelled');
 assert.equal((await message(apply,windows[0],0)).state,'cancelled');
 const cache=stored.get(prefix+'new');
 cache.delete(scope+'language-tr.js');
 content['language-tr.js']='wrong';
 assert.equal((await message(apply)).state,'missing');
 cache.set(scope+'language-tr.js',new Response('truncated'));
 assert.equal((await message(apply)).state,'missing');
 assert.equal(activationCount(),0);
 assert.ok(stored.has(prefix+'old'));
 content['language-tr.js']='Turkish';
 assert.equal((await message(apply)).state,'accepted');
 assert.equal(activationCount(),1);
 assert.equal(await cache.get(scope+'language-tr.js').clone().text(),'Turkish');
});

test('a partial release cannot replace a complete cache, including fixed-name lazy assets',async()=>{
 const {content,warnings,stored,event,prefix}=fakeOrigin();
 content['language-tr.js']='different release';
 await assert.rejects(event('install'),/language-tr/);
 assert.equal(stored.has(prefix+'old'),true);
 assert.equal(stored.has(prefix+'new'),false);
 assert.deepEqual(warnings,['language-tr.js']);
});

test('an update waits for activation and never combines online and installed revisions',async()=>{
 const {stored,event,scope,prefix,content,warnings}=fakeOrigin();
 await event('install');
 assert.ok(stored.has(prefix+'old'));
 await event('activate');
 assert.ok(!stored.has(prefix+'old')&&stored.has('other'));
 content['cps-worker.js']='later';
 assert.equal(await (await event('fetch',scope+'cps-worker.js?v=2')).text(),'cps');
 assert.equal(await (await event('fetch')).text(),'index');
 stored.get(prefix+'new').delete(scope+'cps-worker.js');
 assert.equal((await event('fetch',scope+'cps-worker.js')).status,503);
 assert.deepEqual(warnings,['cps-worker.js']);
 assert.equal(event('fetch',scope+'file.ofcam'),undefined);
 assert.equal(event('fetch','https://elsewhere.example/index.html'),undefined);
 assert.equal(event('fetch',scope,'POST'),undefined);
});
