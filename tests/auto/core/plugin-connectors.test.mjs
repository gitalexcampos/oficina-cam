import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {existsSync,mkdtempSync,readFileSync,rmSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {connectorManifest,connectors} from '../../../sdk/plugins/connector-example.mjs';
import {reviewConnector,privateJournal,exclusiveReceipt} from '../../../src/plugins/plugin-connectors.js';
import {processObject} from '../../../src/plugins/plugin-object-worker.js';
import {boundedBody,sendObject,authorize} from '../../../src/plugins/plugin-transport.js';
import {pluginCatalog} from '../../../src/plugins/plugin-catalog.js';
import {verifyPackage} from '../../../src/plugins/plugin-package.js';
import {installedPlugins,pluginSupervisor} from '../../../src/plugins/plugin-runtime.js';
import {pluginRegistry} from '../../../src/plugins/plugin-registry.js';
import {photoBlock} from '../../../src/images/photo-vcarve.js';
import {serializeProject,PROJECT_MAX_BYTES} from '../../../src/projects/project.js';
import {fixture} from '../../helpers/plugin-fixture.mjs';
import {distributedObject,objectService,profile} from '../../helpers/plugin-object-service.mjs';
import {live} from '../../helpers/plugin-harness.mjs';

const click=Symbol(),hash=value=>createHash('sha256').update(value).digest('hex');
const doc={name:'Peça',modelName:'Plate.stl',originalModel:photoBlock(40,25,7),rotation:[0,0,0],setup:{marginX:2},
 draft:{parameters:{operation:'parallel'},toolNumber:2},operations:[],tools:[]};
const raw=serializeProject(doc);
const publisher=fixture();
function plain(edit=()=>{},client){
 return publisher.pack('1.0.0',m=>{
  const manifest=connectorManifest('plain',client);
  for(const action of manifest.actions)action.entry='main.js';
  Object.assign(m,{id:manifest.id,actions:manifest.actions,contributions:manifest.contributions});
  edit(m,m.actions[1]);
 },readFileSync('sdk/plugins/example/policy.js','utf8'));
}
function catalogFor(edition){
 let data;
 return pluginCatalog({edition,read:()=>structuredClone(data),commit(expected,next){
  assert.equal(expected,data?.token??'');data=structuredClone(next);
 }});
}
async function harness(edition='web',release=plain(),pin=publisher.pin){
 const catalog=catalogFor(edition),view=await catalog.install(release,'',pin);
 const id=view.records[0].id;
 const state={tabId:'T',projectId:'P',setupId:'S',revision:1,authorization:'session'};
 const form=['demo','copies','project'],storage=profile(),network=objectService();
 const decisions=[],opened=[],messages=[];
 let captures=0;
 const ports={catalog,context:()=>state,title:()=>doc.name,selection:()=>form,gesture:e=>e===click,
  exclusive:(_,run)=>run(),
  hidden:()=>false,storage:()=>storage,fetch:network.fetch,invoke:network.invoke,
  capture:()=>{captures++;return structuredClone(doc);},process:processObject,
  decide:kind=>{decisions.push(kind);return click;},
  async open(project,name,guard){(await guard())();opened.push({project,name});return {ok:true};},
  supervisor:()=>({cancel(){},async run(command){
   messages.push(command);
   const {account,folder,name,purpose}=JSON.parse(command.input.text);
   assert.match(account,/^[0-9a-f]{32}$/);
   return {kind:'message',text:JSON.stringify({account,object:folder+'/'+name+'.ofcam',
    conflict:purpose==='save'?'confirm-version':'new-tab'})};
  }})
 };
 const request=(action='save')=>({id,token:view.token,action,account:form[0],folder:form[1],name:form[2]});
 const review=action=>reviewConnector(request(action),ports);
 async function run(action){const task=await review(action);return task.run(click,task.summary.scopes);}
 return {id,ports,state,view,form,storage,network,decisions,opened,messages,request,review,run,captures:()=>captures};
}

for(const edition of ['web','desktop']){
 test(edition+' · independent actions, exact receipts, new tab and conditional conflict',async()=>{
  const h=await harness(edition);
  const registry=pluginRegistry(await h.ports.catalog.presentation(),'en');
  assert.equal(registry.ribbon.length,2);
  const task=await h.review();
  assert.equal(task.summary.destination,'https://plain.test/v1/demo/copies/project.ofcam');
  assert.equal(h.captures(),0);assert.equal(h.messages.length,0);assert.equal(h.network.requests.length,0);
  assert.equal((await task.run(click,task.summary.scopes)).status,'saved');
  await assert.rejects(task.run(click,task.summary.scopes),/denied/);
  assert.equal(new TextDecoder().decode(h.network.objects.values().next().value.body),raw);
  assert.equal((await h.run('open')).status,'opened');
  assert.equal(h.opened.length,1);assert.equal(h.opened[0].project.name,doc.name);
  assert.equal(h.captures(),1);
  h.network.conflict=true;
  await assert.rejects(h.run(),/conflict/);
  assert.deepEqual(h.decisions,['open','overwrite']);
  assert.deepEqual(h.network.requests.map(o=>o.method),['HEAD','PUT','GET','HEAD','PUT','HEAD']);
  assert.equal(h.network.requests[1].match,'*');assert.equal(h.network.requests.at(-2).match,'"r1"');
  assert.equal(h.state.revision,1);
  h.form[0]='other';h.network.conflict=false;
  assert.equal((await h.run()).status,'saved');
  assert.equal(h.network.objects.size,2);
  assert.ok(!JSON.stringify(h.messages).includes('demo'));
  assert.ok(!JSON.stringify([...h.storage.map]).includes('Plate.stl'));
 });
 test(edition+' · transparent HTTP retry after a lost response reconciles a 412 without replacing twice',async()=>{
  const h=await harness(edition);h.network.replayed=true;
  assert.equal((await h.run()).status,'saved');
  assert.deepEqual(h.network.requests.map(o=>o.method),['HEAD','PUT','HEAD']);
  assert.deepEqual(h.decisions,[]);
  h.network.before=o=>{if(o.method==='HEAD'&&h.network.requests.length===6)throw Error('offline');};
  await assert.rejects(h.run(),/uncertain/);
  assert.equal((await h.run()).status,'reconciled');
  assert.equal(h.network.requests.filter(o=>o.method==='PUT').length,2);
 });
 test(edition+' · ambiguous writes survive the task, reconcile before retrying, preserve confirmed revision',async()=>{
  const h=await harness(edition);
  h.network.lost=true;
  await assert.rejects(h.run(),/uncertain/);
  h.state.revision++;
  const result=await h.run();
  assert.equal(result.status,'reconciled');assert.equal(result.revision,1);
  assert.deepEqual(h.network.requests.map(o=>o.method),['HEAD','PUT','HEAD']);
  h.network.lost=false;h.network.dropped=true;
  await assert.rejects(h.run(),/uncertain/);
  const request=h.network.requests.at(-1).request;
  h.ports.capture=()=>({...doc,name:'Changed'});
  await assert.rejects(h.run(),/unresolved/);
  assert.equal(h.network.requests.at(-1).method,'HEAD');
  h.network.dropped=false;h.ports.capture=()=>doc;
  await h.run();assert.equal(h.network.requests.at(-1).request,request);
  assert.equal(h.decisions.at(-1),'retry');
 });
 test(edition+' · stale context, account mismatch, wrong bytes, revocation and cancellation prevent publication',async()=>{
  for(const change of [h=>h.form[0]='other',h=>h.state.revision++,h=>h.state.tabId='B',
   h=>h.ports.catalog.change(h.view.token,'revokeAccess',h.id)]){
   const h=await harness(edition);
   h.network.before=()=>change(h);
   await assert.rejects(h.run());assert.equal(h.network.requests.length,1);
  }
  const h=await harness(edition);await h.run();
  const record=h.network.objects.values().next().value;
  record.account='wrong';await assert.rejects(h.run('open'),/account/);record.account='demo';
  record.body[1]^=1;await assert.rejects(h.run('open'));record.body[1]^=1;
  h.ports.decide=()=>null;await assert.rejects(h.run('open'),/gesture/);
  h.ports.decide=()=>click;
  h.ports.open=async(project,name,guard)=>{h.state.authorization='new';(await guard())();assert.fail();};
  await assert.rejects(h.run('open'));assert.equal(h.opened.length,0);
 });
}

test('approval is one user gesture for every requested scope and cannot be replayed by another caller',async()=>{
 for(const client of [undefined,'client']){
  const h=await harness('web',plain(undefined,client));
  for(const action of ['save','open']){
   const invalid=await h.review(action);
   await assert.rejects(invalid.run(null,invalid.summary.scopes),/gesture/);
   for(const scope of invalid.summary.scopes){
    const task=await h.review(action);
    await assert.rejects(task.run(click,task.summary.scopes.filter(s=>s!==scope)),/denied/);
   }
   await assert.rejects(reviewConnector({...h.request(action),caller:'mcp'},h.ports));
   await assert.rejects(h.review('plan'));
  }
  assert.equal(h.network.requests.length,0);assert.equal(h.captures(),0);
 }
 const disabled=await harness('desktop',plain(undefined,'client'));
 assert.deepEqual(disabled.view.records[0].unavailable,['save','open']);
 await assert.rejects(disabled.review());
});
test('consent is rechecked after the catalog wait and before accessing connector storage',async()=>{
 for(const change of [h=>h.state.revision++,h=>h.ports.title=()=> 'Renamed',h=>h.form[2]='other',(_,task)=>task.cancel()]){
  const h=await harness(),catalog=h.ports.catalog;
  const waiting=Promise.withResolvers(),resume=Promise.withResolvers();
  let storageReads=0;
  h.ports.storage=()=>{storageReads++;return h.storage;};
  h.ports.catalog={async lease(...args){
   const lease=await catalog.lease(...args);
   return {...lease,async assertCurrent(){
    waiting.resolve();
    await resume.promise;
    await lease.assertCurrent();
   }};
  }};
  const task=await h.review();
  const pending=assert.rejects(task.run(click,task.summary.scopes),{message:'stale'});
  await waiting.promise;
  try{change(h,task);}finally{resume.resolve();}
  await pending;
  assert.equal(h.messages.length,1);
  assert.equal(storageReads,0);
  assert.equal(h.network.requests.length,0);
  assert.equal(h.captures(),0);
  assert.equal(h.opened.length,0);
  await assert.rejects(task.run(click,task.summary.scopes),{message:'denied'});
 }
});
test('origin, policy, action, scope, storage and expansion constraints fail closed',async()=>{
 for(const origin of ['http://abc.test','https://127.0.0.1','https://x.local','https://[::1]','https://localhost',
  'https://user@a.test','https://a.test/','https://a.test:8443','https://a.test?x','https://a.test#x']){
  await assert.rejects(verifyPackage(plain((m,a)=>a.origins=[origin]),'web'));
 }
 for(const edit of [(m,a)=>a.scopes.push('project.open'),(m,a)=>a.connector.policy='save',
  (m,a)=>a.connector.secret='no',(m,a)=>a.connector.purpose='open',(m,a)=>a.scopes.pop()]){
  await assert.rejects(verifyPackage(plain(edit),'web'));
 }
 for(const folder of ['..','a/b','%2f','\\','a\nb','x'.repeat(49)]){
  const h=await harness();h.form[1]=folder;await assert.rejects(h.review(),/destination/);
 }
 const h=await harness();h.ports.supervisor=()=>({cancel(){},run:()=>({kind:'message',text:'{"url":"https://evil.test"}'})});
 await assert.rejects(h.run());assert.equal(h.network.requests.length,0);
 const limited=await harness();limited.storage.setItem=()=>{throw Error('quota');};
 await assert.rejects(limited.run(),/quota/);assert.deepEqual(limited.network.requests.map(o=>o.method),['HEAD']);
 const p=profile(),journal=privateJournal(p,'org.example.plain');
 const meta={request:'a'.repeat(32),digest:'f'.repeat(64),revision:1,pending:true,match:'*'};
 for(let i=0;i<64;i++)journal.write('account-'+i,meta);
 assert.throws(()=>journal.write('overflow',meta),/quota/);
 assert.equal(privateJournal(p,'org.example.other').find('account-1'),undefined);
 assert.equal(privateJournal(profile(),'org.example.plain').find('account-1'),undefined);
 const signal=new AbortController().signal;
 await assert.rejects(boundedBody(new Response('çç'),3,signal),/limit/);
 await assert.rejects(boundedBody(new Response('x',{headers:{'content-length':'99'}}),3,signal),/limit/);
});
test('CORS, unverifiable redirects and a cancelled native transport produce no effects',async()=>{
 for(const fetch of [()=>{throw Error('CORS');},()=>new Response(null,{status:302}),()=>({url:'https://other.test',status:200})]){
  const h=await harness();h.ports.fetch=fetch;await assert.rejects(h.run());
  assert.equal(h.network.objects.size,0);
 }
 const controller=new AbortController();
 let identifier;
 const ports={invoke(command,data,opts){
  if(command==='cancel_plugin_object'){assert.equal(data.attempt,identifier);return Promise.resolve();}
  identifier=opts.headers['x-ofcam-attempt'];controller.abort();return Promise.reject(Error('denied'));
 }};
 await assert.rejects(sendObject(ports,'desktop',{},null,null,null,controller.signal));
 assert.ok(identifier);
});
test('receipt locks protect the same object and unrelated destinations against concurrent profile writes',async t=>{
 if(!navigator.locks?.request)return t.skip('Web Locks unavailable');
 const a=await harness(),b=await harness();
 a.ports.exclusive=b.ports.exclusive=exclusiveReceipt;b.ports.storage=a.ports.storage;
 const started=Promise.withResolvers(),release=Promise.withResolvers();
 a.network.before=async o=>{if(o.method==='PUT'){started.resolve();await release.promise;}};
 a.network.lost=true;
 const first=a.run();await started.promise;
 try{
  await assert.rejects(b.run(),/busy/);
  b.form[2]='different';
  await assert.rejects(b.run(),/busy/);
  assert.equal(b.network.requests.length,0);
 }finally{release.resolve();}
 await assert.rejects(first,/uncertain/);
 assert.equal((await b.run()).status,'saved');
 assert.equal((await a.run()).status,'reconciled');
});
test('cancel unread HEAD, malformed, oversize, redirect and expired bodies, including a pending read',async()=>{
 const url='https://plain.test/v1/demo/copies/project.ofcam';
 for(const kind of ['HEAD','redirect','bad','large','abort']){
  let stopped=false;
  const controller=new AbortController();
  const headers={'x-account':'demo',etag:'"r1"','x-request-id':'a'.repeat(32),'x-content-sha256':'b'.repeat(64)};
  if(kind==='bad'||kind==='HEAD')headers.etag='invalid';
  if(kind==='large')headers['content-length']=String(80*1024*1024);
  const response=new Response(new ReadableStream({cancel(){stopped=true;}}),{headers});
  Object.defineProperty(response,'url',{value:kind==='redirect'?url+'x':url});
  const request=sendObject({fetch:()=>response},'web',{method:kind==='HEAD'?'HEAD':'GET',account:'demo'},url,null,null,controller.signal);
  if(kind==='abort')setImmediate(()=>controller.abort());
  await assert.rejects(request);
  assert.equal(stopped,true,kind);assert.equal(response.body.locked,false);
 }
});
test('expired popup replies are never exchanged',async t=>{
 let wall=1000;
 t.mock.method(Date,'now',()=>wall);
 const callback='https://editor.test/plugin-return.html';
 const popup={location:{href:'about:blank',replace(url){
  this.href=callback+'?code=late&state='+new URL(url).searchParams.get('state');
  setImmediate(()=>{wall+=61000;});
 }}};
 const opts={origin:'https://plain.test',client:'client',account:'demo'};
 await assert.rejects(authorize({callback,fetch:assert.fail},popup,opts,async()=>{},new AbortController().signal),/authorization/);
});
test('PKCE S256 binds the initiating window, redirect URI, state and account once, with no token passed to a guest',async()=>{
 const h=await harness('web',plain(undefined,'client')),secret='test_bearer';
 h.ports.callback='https://editor.test/plugin-return.html';
 let attempt,closed=false,reply;
 h.ports.popup=()=>({opener:{},closed:false,close(){closed=true;},location:{href:'about:blank',replace(url){
  attempt=new URL(url);this.href=h.ports.callback+'?code=once&state='+attempt.searchParams.get('state');
 }}});
 const normal=h.ports.fetch;
 h.ports.fetch=async(url,init)=>{
  if(!url.endsWith('/token')){
   assert.equal(init.headers.Authorization,'Bearer '+secret);return normal(url,init);
  }
  assert.ok(closed);assert.equal(attempt.searchParams.get('code_challenge_method'),'S256');
  assert.equal(attempt.searchParams.get('code_challenge'),createHash('sha256').update(init.body.get('code_verifier')).digest('base64url'));
  assert.equal(init.body.get('redirect_uri'),h.ports.callback);
  assert.equal(init.body.get('code'),'once');
  reply=new Response(JSON.stringify({account:'demo',access_token:secret,expires_in:120,token_type:'Bearer'}));
  Object.defineProperty(reply,'url',{value:url});return reply;
 };
 assert.equal((await h.run()).status,'saved');
 assert.ok(reply.bodyUsed);
 assert.ok(!JSON.stringify([h.messages,...h.storage.map]).includes(secret));
 h.ports.popup=()=>null;await assert.rejects(h.run(),/popup/);
 const opts={origin:'https://plain.test',client:'client',account:'demo'};
 for(const href of [h.ports.callback+'?state=wrong&code=test','https://wrong.test/plugin-return.html?code=test','https://editor.test/wrong']){
  const popup={location:{href,replace(){}},close(){}};
  await assert.rejects(authorize(h.ports,popup,opts,async()=>{},new AbortController().signal),/authorization/);
 }
});
test('same SDK releases and distributed isolated workers, binary equality through 64 MiB in both editions',async t=>{
 const target=spawnSync('rustc',['--target','wasm32-unknown-unknown','--print','target-libdir'],{encoding:'utf8'});
 if(target.status!==0||!existsSync(target.stdout.trim()))return t.skip('Install rustc and wasm32-unknown-unknown for SDK integration');
 const dir=mkdtempSync(join(tmpdir(),'ofplugin-connector-'));
 t.after(()=>rmSync(dir,{recursive:true,force:true}));
 const reports=await connectors(dir);
 assert.equal(reports[0].fingerprint,reports[1].fingerprint);
 const api=installedPlugins();let token='';
 const releases=reports.map(({id})=>readFileSync(join(dir,id.split('.').at(-1)+'.ofplugin'),'utf8'));
 for(const release of releases)({token}=await api.install(release,token,reports[0].fingerprint));
 for(const edition of ['web','desktop'])for(const [index,release] of releases.entries()){
  const report=reports[index],h=await harness(edition,release,report.fingerprint);
  h.ports.supervisor=()=>{
   const host=pluginSupervisor(()=>h.state);
   return {cancel:host.cancel,run:command=>host.run({...command,token})};
  };
  h.ports.process=distributedObject;
  const saved=await h.run();assert.equal(saved.calls,index);
  assert.equal((await h.run('open')).calls,index);assert.equal(h.opened[0].project.name,doc.name);
  assert.equal(live,0);
  await assert.rejects(pluginSupervisor(()=>h.state).run({id:report.id,token,action:'save',input:{text:'{}'}}),/denied/);
  const packet={raw:release,identity:report.identity,edition,action:'save'};
  const text=raw.padEnd(PROJECT_MAX_BYTES-1,' ');
  const packed=await processObject({...packet,input:text});
  assert.equal(packed.calls,index*1024);assert.equal(packed.digest,hash(text));
  const incoming={...packet,action:'open',input:packed.body,expected:packed.digest};
  assert.equal((await processObject(incoming)).project.name,doc.name);
  if(index){
   assert.ok(packed.body.length<PROJECT_MAX_BYTES/2);
   new DataView(packed.body.buffer).setUint32(4,PROJECT_MAX_BYTES+1,true);
   await assert.rejects(processObject(incoming));
  }else{
   await assert.rejects(processObject({...packet,input:text+'ç'}));
  }
 }
});
test('strict UTF-8, schema, embedded code and invalid project versions are rejected before tab creation',async()=>{
 const release=plain(),{identity}=await verifyPackage(release,'web');
 for(const text of ['{','{}',JSON.stringify({...JSON.parse(raw),postProfile:{source:'no'}}),
  JSON.stringify({...JSON.parse(raw),version:999}),new Uint8Array([255])]){
  const input=typeof text==='string'?new TextEncoder().encode(text):text;
  await assert.rejects(processObject({raw:release,edition:'web',identity,action:'open',input,expected:hash(input)}));
 }
});
