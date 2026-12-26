import assert from 'node:assert/strict';
import test from 'node:test';
import {createManualSession} from '../../../src/desktop/desktop-manual.js';
import {createDesktopBridge} from '../../../src/desktop/desktop.js';

const tick=()=>new Promise(resolve=>setImmediate(resolve));
function setup({cache=new Map(),online=true,download=async language=>language}={}){
 const timers=new Map(),events=new Map(),requests=[],reads=[],views=[];
 const win={
  navigator:{onLine:online},
  addEventListener:(name,fn)=>events.set(name,fn),
  setTimeout(fn,delay){timers.set(fn,delay);return fn;},
  clearTimeout(fn){timers.delete(fn);}
 };
 const desktop=createDesktopBridge({__TAURI__:{core:{async invoke(command,args){
  const {language}=args;
  if(command==='prepare_manual'){
   if(cache.has(language))return true;
   if(!args.online)return false;
   requests.push(language);
   const html=await download(language);
   if(!html)return false;
   cache.set(language,html);return true;
  }
  assert.equal(command,'read_manual');
  reads.push(language);
  if(!cache.has(language))throw Error('missing');
  return new TextEncoder().encode(cache.get(language)).buffer;
 }}}});
 const session=createManualSession(desktop,win);
 return {session,requests,reads,views,timers,cache,
  open:()=>session.open((language,html)=>views.push([language,html])),
  online(){win.navigator.onLine=true;events.get('online')();},
  retry(){assert.equal(timers.size,1);timers.keys().next().value();}
 };
}

test('startup, offline fallback, reconnection and reuse after restart',async()=>{
 const first=setup({online:false});
 first.session.setLanguage('pt');first.open();await tick();
 assert.deepEqual(first.views,[['en',null]]);
 assert.deepEqual(first.requests,[]);
 first.online();await tick();
 assert.deepEqual(first.views.at(-1),['pt','pt']);
 const next=setup({online:false,cache:first.cache});
 next.session.setLanguage('pt');await tick();
 assert.deepEqual(next.reads,[],'no manual bytes over IPC while closed');
 next.open();await tick();
 assert.deepEqual(next.views.at(-1),['pt','pt']);
 next.session.close();next.online();await tick();
 assert.deepEqual(next.requests,[]);
 next.session.setLanguage('ru');next.open();await tick();
 assert.deepEqual(next.views.at(-1),['en',null]);
 next.session.setLanguage('en');await tick();
 assert.deepEqual(next.requests,[]);
});

test('background preparation and switching reuse work, stale completions never change the dialog',async()=>{
 const tasks=new Map();
 const app=setup({download:language=>new Promise(resolve=>tasks.set(language,resolve))});
 app.session.setLanguage('tr');app.open();app.session.setLanguage('es');app.session.setLanguage('tr');
 assert.deepEqual(app.requests,['tr','es']);
 tasks.get('es')('Español');await tick();
 assert.deepEqual(app.reads,[]);
 tasks.get('tr')('Türkçe');await tick();
 assert.deepEqual(app.views.at(-1),['tr','Türkçe']);
 app.session.select('es');await tick();
 assert.deepEqual(app.views.at(-1),['es','Español']);
 app.session.close();app.open();await tick();
 assert.deepEqual(app.views.at(-1),['tr','Türkçe'],'picker is independent of the saved interface language');
 app.session.setLanguage('fr');app.session.close();tasks.get('fr')('Français');await tick();
 assert.equal(app.reads.includes('fr'),false);
 assert.equal(app.cache.get('fr'),'Français');
 assert.deepEqual(app.requests,['tr','es','fr']);
});

test('interrupted and rejected responses retry without blocking or overwriting the fallback',async()=>{
 let calls=0;
 const app=setup({download:async()=>{if(++calls===1)throw Error('interrupted');return calls===2?null:'Deutsch';}});
 app.session.setLanguage('de');app.open();await tick();
 assert.deepEqual([...app.timers.values()],[15000]);
 app.retry();await tick();
 assert.deepEqual([...app.timers.values()],[30000]);
 assert.deepEqual(app.views,[['en',null]]);
 app.retry();await tick();
 assert.deepEqual(app.views.at(-1),['de','Deutsch']);
 assert.equal(app.timers.size,0);
});

test('online notification can overtake an offline probe',async()=>{
 const app=setup({online:false});
 app.session.setLanguage('pl');app.open();app.online();await tick();
 assert.deepEqual(app.requests,['pl']);
 assert.deepEqual(app.views.at(-1),['pl','pl']);
 assert.equal(app.timers.size,0);
});
