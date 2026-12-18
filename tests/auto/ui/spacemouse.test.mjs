import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {initSpaceMouse,SPACEMOUSE_ATTRIBUTION} from '../../../src/ui/spacemouse.js';

const identity=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
class Events{
 constructor(){this.listeners=new Map();}
 addEventListener(name,fn){if(!this.listeners.has(name))this.listeners.set(name,new Set());this.listeners.get(name).add(fn);}
 removeEventListener(name,fn){this.listeners.get(name)?.delete(fn);}
 fire(name){for(const fn of [...(this.listeners.get(name)??[])])fn();}
 count(){return [...this.listeners.values()].reduce((n,set)=>n+set.size,0);}
}
function setup({throwConnect=false,zeroConnect=false,timeout=15000}={}){
 const viewport=new Events(),win=new Events(),doc=Object.assign(new Events(),{hidden:false,hasFocus:()=>documentFocused});
 const statuses=[],instances=[],changes=[],moving=[],pivots=[],timers=new Map();let documentFocused=true,allowed=true,nextTimer=1;
 let camera=identity.slice(),extents=[-20,-15,-100,20,15,100],model=[0,0,-10,12,9,0];
 const navigation={getViewMatrix:()=>camera,setViewMatrix:value=>{camera=value;changes.push(['matrix',value]);},getViewExtents:()=>extents,setViewExtents:value=>{extents=value;changes.push(['extents',value]);},getModelExtents:()=>model,getPivotPosition:()=>[6,4.5,-5],setPivotPosition:value=>changes.push(['pivot',value]),getViewTarget:()=>[6,4.5,-5],setTarget:value=>changes.push(['target',value]),setMoving:value=>moving.push(value),setPivotVisible:value=>pivots.push(value),setTransaction:value=>changes.push(['transaction',value]),fit:()=>changes.push(['fit'])};
 class Driver{
  constructor(client){this.client=client;this.calls=[];instances.push(this);}
  connect(){this.calls.push(['connect']);if(throwConnect)throw Error('Permission denied');return zeroConnect?0:1;}
  create3dmouse(...args){this.calls.push(['create',...args]);}
  focus(){this.calls.push(['focus']);}
  blur(){this.calls.push(['blur']);}
  delete3dmouse(){this.calls.push(['delete']);}
  close(){this.calls.push(['close']);}
 }
 const options={Driver,viewport,navigation,window:win,document:doc,onStatus:s=>statuses.push(s),canNavigate:()=>allowed,connectionTimeout:timeout,setTimeout:(fn,ms)=>{const id=nextTimer++;timers.set(id,{fn,ms});return id;},clearTimeout:id=>timers.delete(id)};
 const controller=initSpaceMouse(options);
 return {controller,options,viewport,win,doc,statuses,instances,changes,moving,pivots,timers,navigation,setAllowed:value=>{allowed=value;},setFocused:value=>{documentFocused=value;},setCamera:value=>{camera=value;},setExtents:value=>{extents=value;},getCamera:()=>camera,async connected(){const promise=controller.connect(),driver=instances.at(-1);driver.client.onConnect();driver.client.on3dmouseCreated();assert.equal(await promise,true);return driver;}};
}

// Initialization has no prompts, driver instance, socket, HID or device access.
{
 const h=setup();assert.equal(h.instances.length,0);assert.equal(h.timers.size,0);assert.equal(h.controller.getState().state,'disconnected');assert.equal(h.changes.length,0);
 const promise=h.controller.connect();assert.equal(h.controller.connect(),promise);assert.equal(h.instances.length,1);assert.equal(h.controller.getState().connecting,true);
 const d=h.instances[0];assert.deepEqual(d.calls,[['connect']]);d.client.onConnect();assert.deepEqual(d.calls[1],['create',h.viewport,'Oficina CAM']);d.client.on3dmouseCreated();assert.equal(await promise,true);assert.equal(h.timers.size,0);assert.equal(h.controller.getState().connected,true);
 assert.equal(await h.controller.connect(),true);assert.equal(h.instances.length,1);
 const state=h.controller.getState();state.connected=false;assert.equal(h.controller.getState().connected,true);
 h.controller.destroy();assert.equal(h.viewport.count()+h.win.count()+h.doc.count(),0);assert.equal(await h.controller.connect(),false);
}

// Camera-only data: finite rigid matrices and ordered orthographic extents.
// Returned/input arrays are copied so neither SDK nor caller shares them.
{
 const h=setup(),d=await h.connected(),c=d.client;
 assert.deepEqual(c.getViewMatrix(),identity);const read=c.getViewMatrix();read[12]=999;assert.equal(h.getCamera()[12],0);
 assert.deepEqual(c.getModelExtents(),[0,0,-10,12,9,0]);assert.equal(c.getUnitsToMeters(),.001);assert.equal(c.getPerspective(),false);assert.equal(c.getSelectionEmpty(),true);
 const camera=identity.slice();camera[12]=15;camera[14]=250;c.setViewMatrix(camera);camera[12]=999;assert.equal(h.getCamera()[12],15);
 const typed=Float64Array.from([-30,-20,-200,30,20,200]);c.setViewExtents(typed);typed[0]=999;assert.equal(c.getViewExtents()[0],-30);
 const accepted=h.changes.length;
 for(const invalid of [null,[],Array(16).fill(0),identity.map((v,i)=>i===1?NaN:v),identity.map((v,i)=>i===12?Infinity:v),identity.map((v,i)=>i===12?1e20:v),identity.map((v,i)=>i===0?2:v),identity.map((v,i)=>i===0?-1:v),identity.map((v,i)=>i===15?0:v),identity.map(String)])c.setViewMatrix(invalid);
 for(const invalid of [null,[],[0,0,0,0,1,1],[1,0,0,0,1,1],[0,0,0,1,1,Infinity],[0,0,0,1,1,1e20]])c.setViewExtents(invalid);
 c.setPivotPosition([1,2,NaN]);c.setTarget(['1',2,3]);c.setTransaction(-1);c.setTransaction(Infinity);
 assert.equal(h.changes.length,accepted);
 c.setPivotPosition([1,2,3]);c.setTarget([4,5,6]);c.setTransaction(0);c.fit();assert.deepEqual(h.changes.slice(-4),[['pivot',[1,2,3]],['target',[4,5,6]],['transaction',0],['fit']]);
 assert.equal(c.getLookAt(),null);h.navigation.getLookAt=()=>[1,2,3];assert.deepEqual(c.getLookAt(),[1,2,3]);h.navigation.getLookAt=()=>[NaN,2,3];assert.equal(c.getLookAt(),null);
 // Transient invalid reads retain the last good camera rather than leak NaN.
 c.getViewMatrix();h.setCamera([NaN]);assert.equal(c.getViewMatrix()[12],15);
 h.controller.destroy();
}

// Blur, hidden pages, guarded actions and physical driver loss stop updates.
{
 const h=setup(),d=await h.connected(),c=d.client;
 c.onStartMotion();assert.deepEqual(h.moving,[true]);c.setPivotVisible(true);h.win.fire('blur');assert.equal(h.moving.at(-1),false);assert.equal(h.pivots.at(-1),false);
 const n=h.changes.length;c.setViewMatrix(identity);c.fit();c.setTransaction(0);assert.equal(h.changes.length,n);
 h.win.fire('focus');c.setViewMatrix(identity);assert.equal(h.changes.length,n+1);
 h.doc.hidden=true;h.doc.fire('visibilitychange');c.setViewExtents([-1,-1,-1,1,1,1]);assert.equal(h.changes.length,n+1);
 h.doc.hidden=false;h.doc.fire('visibilitychange');h.setAllowed(false);h.controller.refreshFocus();c.fit();assert.equal(h.changes.length,n+1);
 h.setAllowed(true);h.setFocused(false);c.fit();assert.equal(h.changes.length,n+1);h.setFocused(true);h.viewport.fire('focus');c.fit();assert.equal(h.changes.length,n+2);
 d.client.onDisconnect();assert.equal(h.controller.getState().state,'error');c.fit();assert.equal(h.changes.length,n+2);assert.ok(d.calls.some(x=>x[0]==='close'));
 h.controller.destroy();
}

// Cancellation/timeout wins against late SDK callbacks. Reconnect uses a new
// generation, and stale sessions can never move the camera or steal focus.
{
 const h=setup(),promise=h.controller.connect(),old=h.instances[0];h.controller.disconnect();assert.equal(await promise,false);old.client.onConnect();old.client.on3dmouseCreated();old.client.setViewMatrix(identity);assert.equal(h.controller.getState().connected,false);assert.equal(h.changes.length,0);
 const d=await h.connected();old.client.onDisconnect();assert.equal(h.controller.getState().connected,true);d.client.fit();assert.equal(h.changes.length,1);h.win.fire('pagehide');d.client.fit();assert.equal(h.changes.length,1);h.controller.destroy();
}
{
 const h=setup(),promise=h.controller.connect(),d=h.instances[0];assert.equal([...h.timers.values()][0].ms,15000);[...h.timers.values()][0].fn();assert.equal(await promise,false);assert.equal(h.controller.getState().state,'error');assert.match(h.controller.getState().message,/3DxWare|rede local/);assert.equal(h.timers.size,0);d.client.onConnect();d.client.on3dmouseCreated();assert.equal(h.controller.getState().connected,false);h.controller.destroy();
}
for(const options of [{throwConnect:true},{zeroConnect:true}]){const h=setup(options);assert.equal(await h.controller.connect(),false);assert.equal(h.controller.getState().state,'error');assert.equal(h.timers.size,0);h.controller.destroy();}
{
 const h=setup();h.setCamera([NaN]);assert.equal(await h.controller.connect(),false);assert.equal(h.instances.length,0);h.controller.destroy();
 const states=[],unsupported=initSpaceMouse({Driver:null,onStatus:s=>states.push(s)});assert.equal(unsupported.getState().state,'unsupported');assert.equal(await unsupported.connect(),false);unsupported.destroy();assert.ok(states.length);
}

// Exercise the actual bundled SDK constructor/transport with browser doubles.
// No real socket or hardware is used; the request must stay on driver loopback.
{
 const vendor=fs.readFileSync('src/vendor/3dconnexion.min.js','utf8'),requests=[];
 assert.match(vendor,/export\{n as _3Dconnexion\};\s*$/);
 class XHR{open(...args){requests.push(args);}setRequestHeader(){}send(){}}
 const sandbox={console,XMLHttpRequest:XHR,navigator:{userAgent:'Mozilla/5.0 Chrome/131.0'},location:{href:'file:///Oficina-CAM.html'},setTimeout(){return 1;},clearTimeout(){}};sandbox.window=sandbox;vm.createContext(sandbox);
 vm.runInContext(vendor.replace('export default n;','').replace(/export\{n as _3Dconnexion\};\s*$/,'globalThis.OfficialDriver=n;'),sandbox);
 const h=setup(),fake=await h.connected(),sdk=new sandbox.OfficialDriver(fake.client);assert.equal(sdk.version,'0.8.1');
 assert.deepEqual(sdk.clientFnRead['view.affine'](),identity);assert.equal(sdk.clientFnRead['view.perspective'](),false);assert.deepEqual(sdk.clientFnRead['model.extents'](),[0,0,-10,12,9,0]);
 const camera=identity.slice();camera[13]=22;sdk.clientFnUpdate['view.affine'](camera);assert.equal(h.getCamera()[13],22);
 sdk.connect();assert.equal(requests.length,1);assert.deepEqual(requests[0],['GET','https://127.51.68.120:8181/3dconnexion/nlproxy',true]);h.controller.destroy();
 const license=fs.readFileSync('src/vendor/3dconnexion-LICENSE.txt','utf8');assert.match(license,/Revision: 25262A/);assert.match(license,/Tavendo GmbH/);assert.match(license,/Evan Vosberg/);assert.match(license,/Zenovations/);assert.match(SPACEMOUSE_ATTRIBUTION,/© 3Dconnexion 1992 - 2025/);
}
console.log('PASS: SpaceMouse official driver lifecycle, validated camera callbacks, focus/visibility gating, stale-session isolation, local SDK transport and bundled licenses; no hardware claim.');
