// 3DxWare integration. The caller supplies the unmodified, locally bundled
// 3DconnexionJS constructor. There is no device access or network connection
// until connect() is called by the user or the opt-out auto-connect policy. No CAM or project state is owned here.
export const SPACEMOUSE_ATTRIBUTION='3D input device development tools and related technology are provided under license from 3Dconnexion. © 3Dconnexion 1992 - 2025. All rights reserved.';

// The SDK uses camera-to-world affine matrices, column-major, and orthographic
// extents [xmin,ymin,zmin,xmax,ymax,zmax]. All world coordinates are millimetres.
// API: https://www.npmjs.com/package/@3dconnexion/3dconnexionjs (0.8.1).
export function initSpaceMouse({Driver=globalThis._3Dconnexion,viewport,navigation={},onStatus=()=>{},canNavigate=()=>true,window:win=globalThis.window,document:doc=globalThis.document,setTimeout:setTimer=globalThis.setTimeout,clearTimeout:clearTimer=globalThis.clearTimeout,connectionTimeout=15000}={}){
 const identity=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],defaultBox=[-50,-50,-50,50,50,50];
 const required=['getViewMatrix','setViewMatrix','getViewExtents','setViewExtents','getModelExtents'];
 const available=typeof Driver==='function'&&viewport?.addEventListener&&required.every(key=>typeof navigation[key]==='function');
 let driver=null,serial=0,disposed=false,ready=false,focused=doc?.hasFocus?.()!==false,moving=false,timer=null,pending=null,finishPending=null;
 let state={state:available?'disconnected':'unsupported',message:available?'SpaceMouse desconectado. Clique em Conectar para usar o 3DxWare.':'SpaceMouse indisponível nesta página.',connected:false,connecting:false};
 const last={getViewMatrix:identity,getViewExtents:defaultBox,getModelExtents:defaultBox,getPivotPosition:[0,0,0],getViewTarget:[0,0,0],getCoordinateSystem:[1,0,0,0,0,0,-1,0,0,1,0,0,0,0,0,1],getFrontView:identity};
 function array(value,length){if(!(Array.isArray(value)||ArrayBuffer.isView(value))||value.length!==length)return null;const out=Array.from(value);return out.every(n=>typeof n==='number'&&Number.isFinite(n)&&Math.abs(n)<=1e9)?out:null;}
 function matrix(value){
  const a=array(value,16);if(!a||Math.abs(a[3])+Math.abs(a[7])+Math.abs(a[11])+Math.abs(a[15]-1)>1e-5)return null;
  const x=a.slice(0,3),y=a.slice(4,7),z=a.slice(8,11),dot=(u,v)=>u.reduce((sum,n,i)=>sum+n*v[i],0),det=x[0]*(y[1]*z[2]-y[2]*z[1])-y[0]*(x[1]*z[2]-x[2]*z[1])+z[0]*(x[1]*y[2]-x[2]*y[1]);
  return [dot(x,x)-1,dot(y,y)-1,dot(z,z)-1,dot(x,y),dot(x,z),dot(y,z),det-1].every(n=>Math.abs(n)<=.005)?a:null;
 }
 function box(value,strict=false){const a=array(value,6);return a&&a.slice(0,3).every((n,i)=>strict?a[i+3]>n:a[i+3]>=n)?a:null;}
 function announce(kind,message){state={state:kind,message,connected:kind==='connected',connecting:kind==='connecting'};try{onStatus({...state});}catch{}}
 function permitted(){try{return !disposed&&ready&&focused&&doc?.hidden!==true&&doc?.hasFocus?.()!==false&&canNavigate()!==false;}catch{return false;}}
 function stopMoving(){if(moving){moving=false;try{navigation.setMoving?.(false);}catch{}}try{navigation.setPivotVisible?.(false);}catch{}}
 function invoke(name,value){try{return navigation[name]?.(value);}catch{return undefined;}}
 function read(name,validator,fallback){let value;try{value=validator(navigation[name]?.());}catch{}if(value)last[name]=value;return (last[name]??fallback).slice();}
 function settled(result){if(timer!==null){clearTimer(timer);timer=null;}const resolve=finishPending;finishPending=null;pending=null;resolve?.(result);}
 function close(instance){if(!instance)return;try{instance.blur?.();}catch{}try{instance.delete3dmouse?.();}catch{}try{instance.close?.();}catch{}}
 function fail(message){serial++;ready=false;stopMoving();const old=driver;driver=null;settled(false);close(old);announce('error',message);}
 function refreshFocus(){
  if(!driver||!ready)return;
  if(permitted()){try{driver.focus?.();}catch{}}
  else{stopMoving();try{driver.blur?.();}catch{}}
 }
 function blur(){focused=false;refreshFocus();}
 function focus(){focused=doc?.hasFocus?.()!==false;refreshFocus();}
 function visibility(){if(doc?.hidden)blur();else focus();}
 function disconnect(){serial++;ready=false;stopMoving();const old=driver;driver=null;settled(false);close(old);announce(available?'disconnected':'unsupported',available?'SpaceMouse desconectado.':'SpaceMouse indisponível nesta página.');}
 function connect(){
  if(disposed||!available)return Promise.resolve(false);
  if(ready)return Promise.resolve(true);if(pending)return pending;
  for(const [key,validator] of [['getViewMatrix',matrix],['getViewExtents',v=>box(v,true)],['getModelExtents',box]]){let valid;try{valid=validator(navigation[key]());}catch{}if(!valid){announce('error','A vista 3D ainda não está pronta para o SpaceMouse.');return Promise.resolve(false);}}
  const generation=++serial;let instance;
  pending=new Promise(resolve=>{finishPending=resolve;});const answer=pending;
  const current=()=>!disposed&&generation===serial&&driver===instance;
  const update=(name,validator,value)=>{if(!current()||!permitted())return;const valid=validator(value);if(valid)invoke(name,valid);};
  const client={
   onConnect(){if(!current()){close(instance);return;}try{instance.create3dmouse(viewport,'Oficina CAM');}catch{fail('Não foi possível iniciar a navegação do 3DxWare. Atualize o driver e tente novamente.');}},
   on3dmouseCreated(){if(!current()){close(instance);return;}ready=true;focused=doc?.hasFocus?.()!==false;settled(true);announce('connected','Serviço 3DxWare conectado. Aguardando movimento do dispositivo; a presença física ainda não foi confirmada.');refreshFocus();},
   onDisconnect(){if(current())fail('A conexão com o 3DxWare foi encerrada. Clique em Conectar para tentar novamente.');},
   getViewMatrix:()=>read('getViewMatrix',matrix,identity),
   setViewMatrix:value=>update('setViewMatrix',matrix,value),
   getViewExtents:()=>read('getViewExtents',v=>box(v,true),defaultBox),
   setViewExtents:value=>update('setViewExtents',v=>box(v,true),value),
   getModelExtents:()=>read('getModelExtents',box,defaultBox),
   getPerspective:()=>false,getViewRotatable:()=>true,getUnitsToMeters:()=>.001,
   getCoordinateSystem:()=>read('getCoordinateSystem',matrix,last.getCoordinateSystem),
   getFrontView:()=>read('getFrontView',matrix,identity),
   getPivotPosition:()=>read('getPivotPosition',v=>array(v,3),[0,0,0]),
   setPivotPosition:value=>update('setPivotPosition',v=>array(v,3),value),
   getViewTarget:()=>read('getViewTarget',v=>array(v,3),[0,0,0]),
   setTarget:value=>update('setTarget',v=>array(v,3),value),
   getSelectionEmpty:()=>true,
   getSelectionExtents:()=>read('getModelExtents',box,defaultBox),
   setLookFrom:value=>update('setLookFrom',v=>array(v,3),value),
   setLookDirection:value=>update('setLookDirection',v=>array(v,3),value),
   setLookAperture(value){if(current()&&permitted()&&Number.isFinite(value)&&value>=0&&value<=1e9)invoke('setLookAperture',value);},
   setSelectionOnly(value){if(current()&&permitted()&&typeof value==='boolean')invoke('setSelectionOnly',value);},
   getLookAt(){if(!current()||!permitted())return null;try{return array(navigation.getLookAt?.(),3);}catch{return null;}},
   setPivotVisible(value){if(current()&&typeof value==='boolean')invoke('setPivotVisible',value&&permitted());},
   onStartMotion(){if(current()&&permitted()){announce('connected','Movimento recebido do SpaceMouse. Velocidade e eixos seguem as configurações do driver.');moving=true;invoke('setMoving',true);}},
   onStopMotion(){if(current())stopMoving();},
   setMoving(value){if(!current()||typeof value!=='boolean')return;if(value&&permitted()){moving=true;invoke('setMoving',true);}else stopMoving();},
   setTransaction(value){if(current()&&permitted()&&Number.isSafeInteger(value)&&value>=0)invoke('setTransaction',value);},
   fit(){if(current()&&permitted())invoke('fit');}
  };
  announce('connecting','Conectando ao 3DxWare local… Autorize o acesso à rede local se o navegador solicitar.');
  try{
   instance=new Driver(client);driver=instance;
   timer=setTimer(()=>{if(current())fail('Não foi possível conectar ao 3DxWare. Verifique se o driver 10.8.12 ou superior está em execução e se o navegador permite acesso à rede local.');},Number.isFinite(connectionTimeout)?Math.max(1000,Math.min(60000,connectionTimeout)):15000);
   if(instance.connect()===0)fail('O navegador não conseguiu iniciar a conexão local com o 3DxWare. Confira as permissões e tente novamente.');
  }catch{fail('Não foi possível conectar ao 3DxWare. Verifique o driver e a permissão de acesso à rede local.');}
  return answer;
 }
 const listeners=[[win,'blur',blur],[win,'focus',focus],[win,'pagehide',disconnect],[doc,'visibilitychange',visibility],[viewport,'blur',blur],[viewport,'focus',focus]];
 for(const [target,event,handler] of listeners)target?.addEventListener?.(event,handler);
 try{onStatus({...state});}catch{}
 return {connect,disconnect,refreshFocus,getState:()=>({...state}),destroy(){if(disposed)return;disconnect();disposed=true;for(const [target,event,handler] of listeners)target?.removeEventListener?.(event,handler);}};
}
