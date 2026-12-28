import {check,shape} from './plugin-package.js';

const WIRE=65*1024*1024;
const secretBytes=()=>crypto.getRandomValues(new Uint8Array(32));
const b64=bytes=>btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
export const nonce=()=>Array.from(secretBytes().subarray(0,16),v=>v.toString(16).padStart(2,'0')).join('');
export function segment(value){
 return typeof value==='string'&&/^[A-Za-z0-9][A-Za-z0-9_-]{0,47}$/.test(value);
}
export async function boundedBody(response,limit,signal){
 const reader=response.body?.getReader();check(reader,'invalid');
 const stop=()=>{void reader.cancel().catch(()=>{});};
 signal.addEventListener('abort',stop,{once:true});
 // Accumulate into fixed slabs, even when the server sends tiny chunks.
 const chunks=[];
 let used=0,total=0,reads=0;
 try{
  const length=response.headers.get('content-length');
  check(length===null||/^\d+$/.test(length)&&Number(length)<=limit,'limit');
  while(true){
   signal.throwIfAborted();
   const {value,done}=await reader.read();
   signal.throwIfAborted();
   if(done)break;
   check(++reads<=262144&&value instanceof Uint8Array&&value.length&&value.length<=limit-total,'limit');
   for(let i=0;i<value.length;){
    if(!used)chunks.push(new Uint8Array(Math.min(1024*1024,limit-total)));
    const chunk=chunks.at(-1),size=Math.min(chunk.length-used,value.length-i);
    chunk.set(value.subarray(i,i+size),used);used=(used+size)%chunk.length;
    i+=size;total+=size;
   }
  }
  check(total>0&&(!length||response.headers.has('content-encoding')||Number(length)===total),'invalid');
  if(used)chunks[chunks.length-1]=chunks.at(-1).subarray(0,used);
  if(chunks.length===1)return chunks[0];
  const bytes=new Uint8Array(total);
  let start=0;
  for(const chunk of chunks){bytes.set(chunk,start);start+=chunk.length;}
  return bytes;
 }catch(error){stop();throw error;}
 finally{signal.removeEventListener('abort',stop);reader.releaseLock();}
}
function discard(response){
 if(response?.body&&!response.body.locked&&!response.bodyUsed)void response.body.cancel().catch(()=>{});
}
async function https(fetch,url,init,signal){
 const result=await fetch(url,{...init,mode:'cors',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',cache:'no-store',signal});
 try{
  signal.throwIfAborted();
  check(result.url===url&&!result.redirected&&['basic','cors','default'].includes(result.type)&&
   !result.headers.has('location')&&!(result.status>=300&&result.status<400),'destination');
  return result;
 }catch(error){discard(result);throw error;}
}
async function desktop(invoke,object,body,signal){
 const attempt=nonce();
 const abort=()=>{void invoke('cancel_plugin_object',{attempt}).catch(()=>{});};
 signal.throwIfAborted();
 signal.addEventListener('abort',abort,{once:true});
 try{
  const data=await invoke('plugin_object',body??new Uint8Array(),{headers:{
   'x-ofcam-object':JSON.stringify(object),'x-ofcam-attempt':attempt
  }});
  check(data instanceof ArrayBuffer&&data.byteLength<=WIRE+1024,'limit');
  const bytes=new Uint8Array(data),end=bytes.subarray(0,1024).indexOf(10);
  check(end>0,'invalid');
  const meta=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes.subarray(0,end)));
  shape(meta,['status','account','etag','digest','request']);
  check(object.method==='GET'||end+1===bytes.length);
  return {...meta,body:bytes.subarray(end+1)};
 }finally{signal.removeEventListener('abort',abort);}
}
export async function sendObject(ports,edition,object,destination,body,bearer,signal){
 signal.throwIfAborted();
 let result,response;
 try{
 if(edition==='desktop'){
  check(!bearer,'unavailable');
  result=await desktop(ports.invoke,object,body,signal);
 }else{
  const {account,method,digest,request,match}=object;
  const headers={'X-Account':account};
  if(method==='PUT'){
   headers[match==='*'?'If-None-Match':'If-Match']=match;
   Object.assign(headers,{'X-Content-SHA256':digest,'X-Request-ID':request,'Content-Type':'application/octet-stream'});
  }
  if(bearer)headers.Authorization='Bearer '+bearer();
  response=await https(ports.fetch,destination,{method,headers,body},signal);
  const header=name=>response.headers.get(name)??'';
  const {status}=response;
  result={status,account:header('X-Account'),etag:header('ETag'),digest:header('X-Content-SHA256'),request:header('X-Request-ID')};
 }
 signal.throwIfAborted();
 check(result.account===object.account,'account');
 if(object.method==='HEAD'&&result.status===404)return null;
 if(object.method==='PUT'&&[409,412].includes(result.status))return {conflict:true};
 check(result.status===200||object.method==='PUT'&&result.status===201,'network');
 check(typeof result.etag==='string'&&/^"[A-Za-z0-9][A-Za-z0-9_-]{0,47}"$/.test(result.etag)&&
  typeof result.digest==='string'&&/^[a-f0-9]{64}$/.test(result.digest)&&
  typeof result.request==='string'&&/^[a-f0-9]{32}$/.test(result.request),'invalid');
 if(object.method==='GET'){
  if(response)result.body=await boundedBody(response,WIRE,signal);
  check(result.body.length>0&&result.body.length<=WIRE,'limit');
 }
 return result;
 }finally{discard(response);}
}

// A trusted, inert popup is reserved during the actual consent click. Clear
// opener *before* navigation. Poll only this window, never accept messages
// broadcast to the application or a code supplied by the package.
export async function authorize(ports,popup,{origin,client,account},guard,signal){
 check(popup&&ports.callback?.startsWith('https://'),'popup');
 popup.opener=null;
 const verifier=b64(secretBytes()),state=nonce(),callback=ports.callback;
 const challenge=b64(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(verifier))));
 const params=new URLSearchParams({response_type:'code',client_id:client,redirect_uri:callback,state,
  code_challenge:challenge,code_challenge_method:'S256',login_hint:account});
 await guard('browser.external');
 signal.throwIfAborted();
 popup.location.replace(origin+'/authorize?'+params);
 const code=await new Promise((resolve,reject)=>{
  const end=Date.now()+60000,started=performance.now();
  function finish(code){
   clearInterval(timer);signal.removeEventListener('abort',abort);
   if(code)resolve(code);else reject(Error('authorization'));
  }
  function abort(){finish();}
  const timer=setInterval(()=>{
   if(popup.closed||Date.now()>=end||performance.now()-started>=60000)return abort();
   let href;
   try{href=popup.location.href;}catch{return;} // different origin
   if(href==='about:blank')return;
   try{
    const url=new URL(href),params=url.searchParams;
    if(url.origin+url.pathname!==callback||url.hash||params.size!==2||
     params.get('state')!==state||!/^[-A-Za-z0-9._~]{1,512}$/.test(params.get('code')??''))return abort();
    finish(params.get('code'));
   }catch{abort();}
  },100);
  signal.addEventListener('abort',abort,{once:true});
 });
 popup.close();
 await guard('credentials.secure','network.https');
 signal.throwIfAborted();
 const deadline=AbortSignal.any([signal,AbortSignal.timeout(20000)]);
 const response=await https(ports.fetch,origin+'/token',{method:'POST',body:new URLSearchParams({
  grant_type:'authorization_code',code,code_verifier:verifier,client_id:client,redirect_uri:callback
 })},deadline);
 if(response.status!==200){discard(response);throw Error('authorization');}
 const data=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(await boundedBody(response,4096,deadline)));
 shape(data,['account','access_token','expires_in','token_type']);
 check(data.account===account&&data.token_type==='Bearer'&&Number.isSafeInteger(data.expires_in)&&data.expires_in>0&&
  typeof data.access_token==='string'&&/^[a-zA-Z0-9._~-]{1,2048}$/.test(data.access_token),'authorization');
 const until=Date.now()+Math.min(120,data.expires_in)*1000;
 return ()=>{check(Date.now()<until&&!signal.aborted,'authorization');return data.access_token;};
}
