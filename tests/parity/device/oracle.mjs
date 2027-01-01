// @ts-check
// P15. The controllers match fe9df17, with status and preference callbacks wired as in src/app/app.js:284-291.
// The driver, clocks, DOM, permission object and settings store are all in memory.
import assert from 'node:assert/strict';
import {initSpaceMouse} from '../../../src/ui/spacemouse.js';
import {initSpaceMouseAutoConnect,SPACEMOUSE_AUTO_KEY} from '../../../src/ui/spacemouse-auto.js';

function events(){
 const listeners=new Map();
 return {
  addEventListener(name,fn){
   if(!listeners.has(name))listeners.set(name,new Set());
   listeners.get(name).add(fn);
  },
  removeEventListener(name,fn){
   listeners.get(name)?.delete(fn);
  },
  fire(name){
   for(const fn of listeners.get(name)??[])fn();
  }
 };
}

function clock(){
 const timers=new Map();
 return {
  setTimeout(fn,ms){
   timers.set(fn,ms);
   return fn;
  },
  clearTimeout(fn){
   timers.delete(fn);
  },
  delay(){
   assert(timers.size<=1);
   return timers.values().next().value??null;
  },
  fire(){
   assert.equal(timers.size,1);
   const fn=timers.keys().next().value;
   timers.delete(fn);
   fn();
  }
 };
}

function harness(input){
 const viewport=events();
 const permission={...events(),state:input.permission};
 let focused=true;
 const doc={...events(),hasFocus:()=>focused,hidden:false};
 const win={...events(),navigator:{permissions:{
  async query({name}){
   assert.equal(name,'local-network-access');
   if(input.permission==='unsupported')throw Error('Unavailable');
   return permission;
  }
 }}};
 const clients=[];
 const calls={focus:0,blur:0,closed:0,created:0};
 class Driver {
  constructor(client){
   clients.push(client);
  }
  connect(){
   if(input.failure==='throw')throw Error('Unavailable');
   return input.failure==='zero'?0:1;
  }
  create3dmouse(view,name){
   assert.equal(view,viewport);
   assert.equal(name,'Oficina CAM');
   calls.created++;
   if(input.failure==='createFail')throw Error('Unavailable');
  }
  focus(){calls.focus++;}
  blur(){calls.blur++;}
  delete3dmouse(){}
  close(){calls.closed++;}
 }
 const connection=clock();
 const reconnect=clock();
 let ready=input.ready;
 let allowed=true;
 let stored=input.pref;
 let manual=false;
 let moves=0;
 let auto=null;
 const controller=initSpaceMouse({
  Driver:input.available?Driver:null,viewport,window:win,document:doc,canNavigate:()=>allowed,
  connectionTimeout:input.timeout,setTimeout:connection.setTimeout,clearTimeout:connection.clearTimeout,
  navigation:{
   getViewMatrix:()=>input.failure==='frame'?[]:[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],
   getViewExtents:()=>[-20,-15,-100,20,15,100],
   getModelExtents:()=>[0,0,-10,12,9,0],
   setViewMatrix(){},
   setViewExtents(){}
  },
  onStatus(status){
   if(status.message.startsWith('Movimento recebido do SpaceMouse.'))moves++;
   auto?.statusChanged(status);
  }
 });
 auto=initSpaceMouseAutoConnect({
  controller,win,desktop:input.desktop,isReady:()=>ready,
  setTimeout:reconnect.setTimeout,clearTimeout:reconnect.clearTimeout,
  storage:{
   getItem(key){
    assert.equal(key,SPACEMOUSE_AUTO_KEY);
    return stored;
   },
   setItem(key,value){
    assert.equal(key,SPACEMOUSE_AUTO_KEY);
    stored=value;
   }
  },
  onManualRequired(){manual=true;},
  onPreference(){manual=false;}
 });
 function snapshot(){
  const {state,message}=controller.getState();
  const retry=reconnect.delay();
  assert(retry===null||retry===1000);
  return {state,message,enabled:auto.getEnabled(),manual,stored,attempts:clients.length,
   timeout:connection.delay(),retry:retry!==null,moves,...calls};
 }
 function pagehide(){
  auto.destroy();
  controller.disconnect();
 }
 function dispatch(event){
  switch(event){
   case 'start':return auto.start();
   case 'startOff':
    auto.start();
    return auto.setEnabled(false);
   case 'startClose':
    auto.start();
    return pagehide();
   case 'connect':
    // Resolve only when the fake driver delivers created, failure or cancellation.
    void auto.connect();
    return;
   case 'disconnect':return auto.disconnect();
   case 'on':
   case 'off':return auto.setEnabled(event==='on');
   case 'focus':
   case 'blur':
   case 'online':return win.fire(event);
   case 'earlyFocus':
    focused=false;
    return win.fire('focus');
   case 'documentReady':
    focused=true;
    return controller.refreshFocus();
   case 'hide':
   case 'show':
    doc.hidden=event==='hide';
    return doc.fire('visibilitychange');
   case 'modal':
   case 'allow':
    allowed=event==='allow';
    return controller.refreshFocus();
   case 'ready':
    ready=true;
    return;
   case 'grant':
   case 'deny':
    permission.state=event==='grant'?'granted':'denied';
    return permission.fire('change');
   case 'opened':return clients.at(-1).onConnect();
   case 'created':return clients.at(-1).on3dmouseCreated();
   case 'move':return clients.at(-1).onStartMotion();
   case 'lost':return clients.at(-1).onDisconnect();
   case 'staleMove':return clients.at(-2).onStartMotion();
   case 'staleCreated':return clients.at(-2).on3dmouseCreated();
   case 'timeout':return connection.fire();
   case 'retry':return reconnect.fire();
   case 'pagehide':return pagehide();
   default:assert.fail(event);
  }
 }
 function destroy(){
  auto.destroy();
  controller.destroy();
  assert.equal(connection.delay(),null);
  assert.equal(reconnect.delay(),null);
 }
 return {dispatch,snapshot,destroy};
}

export async function scenarios(){
 const rows=[];
 async function sample(id,sequence,options={},last={}){
  const input={desktop:true,pref:null,permission:'granted',ready:true,available:true,timeout:15000,
   failure:null,...options,events:sequence.split(' ')};
  const h=harness(input);
  try{
   const expected=[h.snapshot()];
   for(const event of input.events){
    h.dispatch(event);
    // Match the microtask boundary in tests/auto/ui/spacemouse-auto.test.mjs.
    for(let i=0;i<8;i++)await Promise.resolve();
    expected.push(h.snapshot());
   }
   const final=expected.at(-1);
   for(const [key,value] of Object.entries(last))assert.equal(final[key],value,id+' '+key);
   rows.push({id,input,expected});
  }finally{
   h.destroy();
  }
 }
 const web={desktop:false};
 const complete='opened created move';
 const cycle='start '+complete;
 const manual='start connect '+complete;
 const stopped={enabled:false,stored:'false',timeout:null,retry:false,state:'disconnected'};
 await sample('desktop-first',cycle+' disconnect',{}, {...stopped,attempts:1,moves:1});
 await sample('desktop-duplicate','start start online focus connect opened created connect focus online',{}, {attempts:1,focus:2});
 await sample('desktop-opt-out','start online focus connect opened created move',{pref:'false'}, {attempts:1,moves:1,enabled:false});
 await sample('desktop-opt-in','start on opened created move off move',{pref:'false'}, {enabled:false,moves:2,state:'connected'});
 await sample('desktop-not-ready','start start focus ready online '+complete,{ready:false}, {attempts:1,moves:1});
 await sample('desktop-no-driver','start connect online disconnect',{available:false},{attempts:0,state:'unsupported'});
 await sample('invalid-frame','start connect online',{failure:'frame'}, {attempts:0,state:'error',created:0,timeout:null});
 await sample('desktop-disconnect',cycle+' disconnect online focus move created',{}, {...stopped,moves:1,attempts:1,closed:2});
 await sample('desktop-abort-connect','start opened disconnect created move',{}, {...stopped,moves:0,closed:2});
 await sample('desktop-reconnect',cycle+' lost retry opened created staleMove staleCreated move',{}, {attempts:2,moves:2,closed:2});
 await sample('desktop-retry-cancel',cycle+' lost disconnect online focus',{}, {...stopped,attempts:1});
 await sample('desktop-retry-focus',cycle+' lost focus opened created retry move',{}, {attempts:2,moves:2,retry:false});
 await sample('focus',cycle+' blur move focus move hide move show move modal move allow move',{}, {moves:4,focus:4,blur:3});
 await sample('early-focus',cycle+' earlyFocus move documentReady move focus move',{}, {moves:2,focus:2,blur:2});
 await sample('modal-at-start','modal start opened created move allow move',{}, {moves:1,focus:1,blur:1});
 await sample('hidden-at-start','hide start opened created move show move',{}, {moves:1,focus:1,blur:1});
 await sample('disabled-then-lost',cycle+' off lost online focus',{}, {state:'error',retry:false,attempts:1});
 await sample('timeout-lower','start timeout opened created move',{timeout:50},{state:'error',closed:3,moves:0});
 await sample('timeout-upper','start opened timeout online opened created staleMove staleCreated move',
  {timeout:70000},{moves:1,attempts:2});
 await sample('lost-while-connecting','start lost move online opened created move',{}, {attempts:2,moves:1});
 await sample('pagehide-active',cycle+' pagehide move lost focus online',{}, {attempts:1,moves:1,closed:1,enabled:true});
 await sample('pagehide-retry',cycle+' lost pagehide focus online',{}, {attempts:1,retry:false});
 for(const failure of ['zero','throw','createFail']){
  const sequence=failure==='createFail'?'start opened focus opened':'start focus';
  await sample('driver-'+failure,sequence,{failure},{state:'error',attempts:2,closed:2,timeout:null,retry:false});
 }
 for(const permission of ['prompt','denied','unsupported']){
  await sample('web-'+permission,manual+' disconnect',{...web,permission},{...stopped,attempts:1,moves:1,manual:false});
 }
 await sample('web-panel',manual+' disconnect on off',{...web,permission:'prompt'},{...stopped,attempts:1,moves:1,manual:false});
 await sample('web-granted',cycle+' disconnect connect '+complete,web,{enabled:false,attempts:2,moves:2});
 await sample('web-late-grant','start deny grant opened created move',{...web,permission:'prompt'},{manual:true,moves:1});
 await sample('web-opt-out','start grant focus online on '+complete,{...web,pref:'false'},{attempts:1,moves:1,stored:'true'});
 await sample('web-preference','off start online on '+complete,{...web,pref:'true'},{attempts:1,moves:1});
 await sample('web-revoked',cycle+' deny lost retry focus',web,{manual:true,attempts:1,state:'error'});
 await sample('web-manual','start connect opened created move lost retry',{...web,permission:'denied'},{attempts:1,manual:true});
 await sample('web-disabled-during-query','startOff grant focus online',web,{enabled:false,attempts:0,manual:false});
 await sample('web-hide-during-query','startClose grant focus online',web,{attempts:0,manual:false,enabled:true});
 await sample('web-pagehide-connecting','start pagehide opened created move',web,{attempts:1,moves:0,closed:3,timeout:null});
 await sample('web-start-before-ready','start ready online grant '+complete,{...web,permission:'prompt',ready:false},{moves:1});
 assert.equal(new Set(rows.map(row=>row.id)).size,rows.length);
 return rows;
}
