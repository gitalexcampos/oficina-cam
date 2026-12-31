import assert from 'node:assert/strict';
import {initSpaceMouseAutoConnect,SPACEMOUSE_AUTO_KEY} from '../../../src/ui/spacemouse-auto.js';
const tick=async()=>{for(let i=0;i<8;i++)await Promise.resolve();};
function setup({desktop=true,pref=null,permission='granted',result=true,ready=true}={}){
 let state={connected:false,connecting:false},calls=0,disconnects=0,notices=0;const data=new Map(pref===null?[]:[[SPACEMOUSE_AUTO_KEY,String(pref)]]),events=new Map(),timers=new Map(),changes=new Map();
 const access={state:permission,addEventListener:(k,fn)=>changes.set(k,fn),removeEventListener:k=>changes.delete(k)};
 const controller={getState:()=>state,async connect(){calls++;state.connecting=true;const ok=await result;state={connected:ok,connecting:false};return ok;},disconnect(){disconnects++;state={connected:false,connecting:false};}};
 const win={navigator:{permissions:{async query(){if(permission==='unsupported')throw Error();return access;}}},addEventListener:(k,fn)=>events.set(k,fn),removeEventListener:k=>events.delete(k)};
 const auto=initSpaceMouseAutoConnect({controller,win,desktop,storage:{getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)},isReady:()=>ready,onManualRequired:()=>notices++,setTimeout:fn=>{timers.set(fn,fn);return fn;},clearTimeout:fn=>timers.delete(fn)});
 return {auto,access,events,timers,data,changes,controller,calls:()=>calls,disconnects:()=>disconnects,notices:()=>notices,setReady:v=>ready=v};
}
{
 const h=setup();assert.equal(h.auto.getEnabled(),true);assert.equal(h.calls(),0);h.auto.start();h.auto.start();h.events.get('focus')();await tick();assert.equal(h.calls(),1);h.events.get('online')();await tick();assert.equal(h.calls(),1);h.auto.disconnect();assert.equal(h.data.get(SPACEMOUSE_AUTO_KEY),'false');h.events.get('focus')();await tick();assert.equal(h.calls(),1);h.auto.setEnabled(true);await tick();assert.equal(h.calls(),2);h.auto.destroy();assert.equal(h.events.size,0);
}
{
 const h=setup({pref:false});h.auto.start();await tick();assert.equal(h.calls(),0);assert.equal(await h.auto.connect(),true);assert.equal(h.auto.getEnabled(),false);h.auto.destroy();
}
for(const permission of ['prompt','denied','unsupported']){
 const h=setup({desktop:false,permission});h.auto.start();await tick();assert.equal(h.calls(),0);assert.equal(h.notices(),1);assert.equal(await h.auto.connect(),true);h.auto.disconnect();h.auto.destroy();
}
{
 const h=setup({desktop:false,permission:'prompt'});h.auto.start();await tick();h.access.state='granted';h.changes.get('change')();await tick();assert.equal(h.calls(),1);h.auto.destroy();
}
{
 const h=setup({result:false});h.auto.start();await tick();assert.equal(h.calls(),1);assert.equal(h.timers.size,0,'absent driver does not cause retry storm');h.events.get('focus')();await tick();assert.equal(h.calls(),2);h.auto.destroy();
}
{
 const h=setup({ready:false});h.auto.start();await tick();assert.equal(h.calls(),0);h.setReady(true);h.events.get('focus')();await tick();assert.equal(h.calls(),1);h.controller.disconnect();h.auto.statusChanged({state:'error',connected:false});assert.equal(h.timers.size,1);h.auto.disconnect();assert.equal(h.timers.size,0);h.auto.destroy();
}
{
 const h=setup({desktop:false});h.auto.start();h.auto.setEnabled(false);await tick();assert.equal(h.calls(),0,'disable wins over pending permission lookup');h.auto.destroy();
}
console.log('PASS: default/persisted preference, one non-blocking startup, deduplication, browser permission gating/manual fallback, late permission, absent driver, viewport readiness, disconnect/retry cancellation and teardown. No physical device claim.');

// The actual driver controller + camera bridge, with only the transport doubled.
// Startup establishes the session and subsequent driver motion updates the view
// without a manual Connect action. No claim about a physical USB device.
{
 const {initSpaceMouse}=await import('../../../src/ui/spacemouse.js');
 const {createSpaceMouseCamera}=await import('../../../src/ui/spacemouse-camera.js');
 const events=()=>({addEventListener(){},removeEventListener(){}});
 let view={yaw:.2,pitch:.8,roll:0,zoom:1,panX:0,panY:0},changes=0,allowed=false,auto=null;
 const instances=[],timers=new Map(),states=[];
 class Driver{constructor(client){this.client=client;instances.push(this);}connect(){return 1;}create3dmouse(){}focus(){}blur(){}delete3dmouse(){}close(){}}
 const camera=createSpaceMouseCamera({getFrame:()=>({width:800,height:600,padding:[80,65],center:[10,10,-5],points:[[-10,-10,-5],[10,10,5]],model:[[-10,-10,-5],[10,10,5]]}),getView:()=>view,setView:next=>view={...view,...next},onChange(){changes++;}});
 const controller=initSpaceMouse({Driver,viewport:events(),navigation:camera,window:events(),document:{...events(),hasFocus:()=>true,hidden:false},canNavigate:()=>allowed,onStatus:s=>{states.push(s);auto?.statusChanged(s);},setTimeout:fn=>{timers.set(fn,fn);return fn;},clearTimeout:fn=>timers.delete(fn)});
 auto=initSpaceMouseAutoConnect({controller,desktop:true,win:events()});auto.start();await tick();assert.equal(instances.length,1);
 const driver=instances[0];driver.client.onConnect();driver.client.on3dmouseCreated();await tick();assert.equal(controller.getState().connected,true);assert.match(controller.getState().message,/presença física ainda não/);
 const matrix=camera.getViewMatrix();matrix[12]+=3;driver.client.setViewMatrix(matrix);assert.equal(changes,0,'startup/modal focus guard');
 allowed=true;controller.refreshFocus();driver.client.onStartMotion();driver.client.setViewMatrix(matrix);assert.ok(changes>0);assert.match(controller.getState().message,/Movimento recebido/);
 auto.disconnect();const saved=changes;driver.client.setViewMatrix(matrix);assert.equal(changes,saved,'manual disconnect rejects stale motion');auto.destroy();controller.destroy();assert.equal(timers.size,0);
}
console.log('PASS: automatic desktop session drives the real camera adapter without Connect; modal gating and manual-disconnect stale-motion protection. Synthetic transport only.');
