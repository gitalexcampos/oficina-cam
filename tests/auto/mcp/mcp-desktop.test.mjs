import assert from 'node:assert/strict';
import fs from 'node:fs';
import {reviewDraft} from '../../../src/desktop/mcp-plan-review.js';
import {createMCPController,installMCPUI,mcpClientConfiguration} from '../../../src/desktop/mcp-desktop.js';
import {createDesktopBridge} from '../../../src/desktop/desktop.js';
import {setLanguage} from '../../../src/i18n/i18n.js';

setLanguage('en',{persist:false});
const deferred=()=>{let resolve,reject;const promise=new Promise((yes,no)=>{resolve=yes;reject=no;});return {promise,resolve,reject};};
const settle=()=>new Promise(resolve=>setImmediate(resolve));
const status=patch=>({enabled:false,running:false,port:49731,allowChanges:false,url:'http://127.0.0.1:49731/mcp',token:'test-secret-token-not-a-real-key',...patch});
const result=value=>({content:[{type:'text',text:JSON.stringify(value)}],structuredContent:value});
const request=(id='r1',patch={})=>({requestId:id,name:'oficina_project_state',arguments:{projectId:'p1'},allowChanges:false,expiresAt:Date.now()+15000,...patch});
function harness(overrides={}){
 const calls=[],states=[];let native=status(),listener=null,unlistened=0;
 const dependencies={status:async()=>{calls.push(['status']);return {...native};},configure:async options=>{calls.push(['configure',options]);native={...native,...options,running:options.enabled,url:`http://127.0.0.1:${options.port}/mcp`};return {...native};},rotate:async()=>{calls.push(['rotate']);native={...native,token:'replacement-test-secret-access-key'};return {...native};},listen:async fn=>{calls.push(['listen']);listener=fn;return()=>{listener=null;unlistened++;};},claim:async id=>{calls.push(['claim',id]);return true;},complete:async(id,value)=>{calls.push(['complete',id,value]);return true;},call:async(name,args,context)=>{calls.push(['call',name,args,context]);return result({projectId:args.projectId});},onChange:value=>states.push(value),...overrides};
 const controller=createMCPController(dependencies);
 return {controller,calls,states,get native(){return native;},set native(value){native=value;},get unlistened(){return unlistened;},emit:value=>listener?.(value)};
}

// Listener registration precedes any server activation. A fresh install stays
// stopped, while a persisted opt-in resumes only after the listener is ready.
{
 const h=harness();assert.equal(await h.controller.start(),true);assert.deepEqual(h.calls.map(c=>c[0]),['listen','status']);assert.equal(h.controller.getState().native.allowChanges,false);assert.equal(h.controller.getState().native.enabled,false);assert.equal(await h.controller.start(),false);h.controller.destroy();assert.equal(h.unlistened,1);
}
{
 const h=harness();h.native=status({enabled:true,allowChanges:true,port:49732,url:'http://127.0.0.1:49732/mcp'});assert.equal(await h.controller.start(),true);assert.deepEqual(h.calls.map(c=>c[0]),['listen','status','configure']);assert.deepEqual(h.calls[2][1],{enabled:true,port:49732,allowChanges:true});assert.equal(h.controller.getState().native.running,true);h.controller.destroy();
}
{
 const gate=deferred(),calls=[];let released=0;const h=harness({listen:async()=>{calls.push('listen');await gate.promise;return()=>released++;},status:async()=>{calls.push('status');return status({enabled:true});}});const starting=h.controller.start();await settle();assert.deepEqual(calls,['listen']);h.controller.destroy();gate.resolve();assert.equal(await starting,false);assert.equal(released,1);assert.deepEqual(calls,['listen']);
}
for(const invalid of [null,status({port:1}),status({port:1.5}),status({url:'http://192.168.1.1:49731/mcp'}),status({token:'bad\r\ntoken-value-extra'}),status({running:true,enabled:false}),status({allowChanges:'true'})]){
 const h=harness({status:async()=>invalid});assert.equal(await h.controller.start(),false);assert.ok(h.controller.getState().error);assert.equal(h.controller.getState().native,null);assert.equal(h.calls.some(c=>c[0]==='configure'),false);h.controller.destroy();
}

// Configuration errors cannot be mistaken for a running listener. A failed
// rebind reads authoritative native status and leaves an explicit error.
{
 const h=harness({configure:async()=>{throw Error('Port already in use.');}});await h.controller.start();assert.equal(await h.controller.apply({enabled:true,allowChanges:false,port:49731}),false);assert.equal(h.controller.getState().native.running,false);assert.match(h.controller.getState().error,/Port already/);assert.equal(h.controller.getState().busy,false);h.controller.destroy();
}
for(const port of [NaN,0,1023,65536,49731.2,'49731']){
 const h=harness();await h.controller.start();assert.equal(await h.controller.apply({enabled:true,allowChanges:false,port}),false);assert.equal(h.calls.some(c=>c[0]==='configure'),false);h.controller.destroy();
}
{
 const gate=deferred(),h=harness({configure:async()=>{await gate.promise;return status({enabled:true,running:true});}});await h.controller.start();const changing=h.controller.apply({enabled:true,allowChanges:false,port:49731});assert.equal(h.controller.getState().busy,true);assert.equal(await h.controller.apply({enabled:false,allowChanges:false,port:49731}),false);assert.equal(await h.controller.refresh(),false);gate.resolve();assert.equal(await changing,true);assert.equal(h.controller.getState().busy,false);h.controller.destroy();
}

// Claims are native generation/deadline checks. Duplicate events, expired
// requests, malformed envelopes and app failures never repeat a mutation.
{
 const h=harness({claim:async id=>{h.calls.push(['claim',id]);return false;}});await h.controller.start();await h.emit(request());assert.deepEqual(h.calls.map(c=>c[0]),['listen','status','claim']);h.controller.destroy();
}
{
 const h=harness();await h.controller.start();await Promise.all([h.emit(request()),h.emit(request())]);const calls=h.calls.filter(c=>c[0]==='call'),completed=h.calls.filter(c=>c[0]==='complete');assert.equal(calls.length,1);assert.equal(completed.length,1);assert.deepEqual(calls[0].slice(1,3),['oficina_project_state',{projectId:'p1'}]);assert.equal(calls[0][3].allowChanges,false);assert.equal(calls[0][3].isCurrent(),true);assert.equal(completed[0][1],'r1');assert.deepEqual(completed[0][2],result({projectId:'p1'}));assert.equal(h.controller.getState().lastCall.state,'done');h.controller.destroy();assert.equal(calls[0][3].isCurrent(),false);
}
for(const patch of [{name:'bad\nname'},{arguments:[]},{allowChanges:'true'}]){
 const h=harness();await h.controller.start();await h.emit(request('malformed',patch));assert.equal(h.calls.some(c=>c[0]==='call'),false);assert.equal(h.calls.find(c=>c[0]==='complete')[2].isError,true);h.controller.destroy();
}
{
 const h=harness({call:async()=>{throw Error('Draft is pending');}});await h.controller.start();await h.emit(request());assert.equal(h.calls.filter(c=>c[0]==='complete').length,1);assert.match(h.calls.find(c=>c[0]==='complete')[2].content[0].text,/Draft/);assert.equal(h.controller.getState().lastCall.state,'failed');h.controller.destroy();
}
{
 const h=harness({complete:async()=>{h.calls.push(['complete']);throw Error('Request expired');}});await h.controller.start();await h.emit(request());await h.emit(request());assert.equal(h.calls.filter(c=>c[0]==='call').length,1);assert.equal(h.calls.filter(c=>c[0]==='complete').length,1);assert.match(h.controller.getState().error,/expired/);h.controller.destroy();
}
{
 const h=harness({complete:async()=>false});await h.controller.start();await h.emit(request());assert.equal(h.controller.getState().lastCall.state,'failed');assert.match(h.controller.getState().error,/no longer active/);assert.equal(h.calls.filter(c=>c[0]==='call').length,1);h.controller.destroy();
}
for(const phase of ['claim','call'])for(const action of ['disable','rotate','destroy']){
 const gate=deferred();let changes=0;
 const h=harness({claim:async()=>{if(phase==='claim')await gate.promise;return true;},call:async(_name,_args,context)=>{if(phase==='call')await gate.promise;if(context.isCurrent())changes++;return result({changed:changes>0});}});await h.controller.start();const pending=h.emit(request('pending',{allowChanges:true}));await settle();
 if(action==='disable')await h.controller.apply({enabled:false,port:49731,allowChanges:false});else if(action==='rotate')await h.controller.regenerate();else h.controller.destroy();
 gate.resolve();await pending;assert.equal(changes,0,`${phase}/${action} cannot apply after an MCP configuration generation change`);assert.equal(h.calls.some(c=>c[0]==='complete'),false);h.controller.destroy();
}
for(const phase of ['received','claim','call']){
 let now=1000,changes=0;const gate=deferred(),h=harness({now:()=>now,claim:async()=>{if(phase==='claim')await gate.promise;return true;},call:async(_name,_args,context)=>{assert.equal(context.expiresAt,1100);if(phase==='call')await gate.promise;if(context.isCurrent())changes++;return result({changed:changes>0});}});await h.controller.start();if(phase==='received')now=1100;const pending=h.emit(request('expires',{expiresAt:1100}));await settle();now=1100;gate.resolve();await pending;assert.equal(changes,0,`${phase}: expired deadline prevents a project commit even if native already claimed`);assert.equal(h.calls.some(c=>c[0]==='complete'),false);h.controller.destroy();
}

// The bridge exposes explicit native commands, never generic arbitrary invoke
// or settings storage. Credential configuration cannot enter app export data.
{
 const calls=[],listeners=new Map(),host={__TAURI__:{core:{async invoke(name,args){calls.push([name,args]);if(name==='mcp_claim')return true;if(name==='mcp_status')return status();}},event:{async listen(name,fn){listeners.set(name,fn);return()=>listeners.delete(name);}}}},bridge=createDesktopBridge(host);
 const handlers={call(){}};bridge.setMCPHandlers(handlers);assert.equal(bridge.getMCPHandlers(),handlers);await bridge.mcpStatus();await bridge.mcpConfigure({enabled:true,port:49731,allowChanges:false,token:'ignored',host:'0.0.0.0'});await bridge.mcpRotateToken();assert.equal(await bridge.mcpClaim('native-1'),true);await bridge.mcpComplete('native-1',result({ok:true}));
 assert.deepEqual(calls[1],['mcp_configure',{enabled:true,port:49731,allowChanges:false}]);assert.deepEqual(calls[3],['mcp_claim',{requestId:'native-1'}]);assert.deepEqual(calls[4],['mcp_complete',{requestId:'native-1',result:result({ok:true})}]);assert.equal(calls.some(([name])=>name==='write_app_data'),false);assert.equal(bridge.storage.length,0);
 let received;const unlisten=await bridge.onMCPToolCall(value=>{received=value;});const envelope=request('native-1');listeners.get('mcp-tool-call')({payload:envelope});assert.equal(received,envelope);unlisten();assert.equal(listeners.has('mcp-tool-call'),false);
}

function uiHarness({initial=status(),writeText=async()=>{},handlers={call:async()=>result({ok:true})}}={}){
 const nodes=new Map(),created=[],doc={};
 const make=tag=>{const node={tag,children:[],attributes:{},dataset:{},hidden:false,disabled:false,checked:false,value:'',textContent:'',append(...children){this.children.push(...children);for(const child of children)if(child.id)nodes.set(child.id,child);},setAttribute(name,value){this.attributes[name]=String(value);},remove(){this.removed=true;}};created.push(node);return node;};
 doc.createElement=make;doc.getElementById=id=>nodes.get(id);const host=make('div');host.hidden=true;nodes.set('mcp-settings-host',host);const calls=[],copied=[];let native={...initial},listener=null,configureError=null;
 const desktop={getMCPHandlers:()=>handlers,mcpStatus:async()=>{calls.push(['status']);return {...native};},mcpConfigure:async options=>{calls.push(['configure',options]);if(configureError)throw configureError;native={...native,...options,running:options.enabled,url:`http://127.0.0.1:${options.port}/mcp`};return {...native};},mcpRotateToken:async()=>{calls.push(['rotate']);native={...native,token:'new-test-key-for-rotation-only',error:null};return {...native};},onMCPToolCall:async fn=>{calls.push(['listen']);listener=fn;return()=>{listener=null;calls.push(['unlisten']);};},mcpClaim:async id=>{calls.push(['claim',id]);return true;},mcpComplete:async(id,value)=>{calls.push(['complete',id,value]);return true;}};
 return {nodes,doc,host,calls,copied,created,desktop,install:()=>installMCPUI(desktop,{doc,clipboard:{async writeText(value){await writeText(value);copied.push(value);}}}),emit:value=>listener?.(value),get native(){return native;},set configureError(value){configureError=value;}};
}
// A plan request never supplies its own approval. The modal defaults to
// denial and a lost session closes it even if a late click follows.
for(const language of ['pt','en','es','de','it','fr','ru','tr','pl']){
 setLanguage(language,{persist:false});
 for(const mode of ['deny','revoke','cancel','accept']){
  const {doc,nodes}=uiHarness(),make=doc.createElement,session=new AbortController();
  doc.createElement=tag=>Object.assign(make(tag),{style:{},showModal(){this.open=true;},focus(){this.focused=true;}});
  doc.body=doc.createElement('body');
  const review={projectName:'Plate',baseRevision:31,draftRevision:5,stock:[80,50,10],diff:{resources:{materialId:'6061-T6',machineId:'xyz',postId:'mach3'}},
   operations:[{toolNumber:1,toolId:'T1',assemblyId:'A1',presetId:'R6',parameters:{diameter:6,feed:1100,rpm:15000}}],
   support:{id:'Support',top:-10,maxPenetration:2}};
  const waiting=reviewDraft(doc,review,session.signal),dialog=nodes.get('mcpPlanReview'),approve=nodes.get('mcpPlanAccept');
  assert.ok(dialog.open);assert.equal(nodes.get('mcpPlanDecline').focused,true);
  if(language==='pl'){
   assert.equal(dialog.attributes['aria-label'],'Sprawdź projekt P01');
   assert.equal(nodes.get('mcpPlanDecline').textContent,'Odrzuć');
   assert.equal(approve.textContent,'Zaakceptuj projekt');
   assert.ok(dialog.children.some(node=>node.textContent==='G54 w lewym dolnym rogu górnej powierzchni · +Z'));
   assert.ok(dialog.children.some(node=>node.textContent.includes('Wydanie programu NC pozostaje zablokowane.')));
  }
  approve.onclick({isTrusted:false});assert.ok(!dialog.removed);
  if(mode==='cancel')dialog.oncancel();
  if(mode==='revoke')session.abort();
  if(mode==='deny')nodes.get('mcpPlanDecline').onclick();
  approve.onclick({isTrusted:true});
  assert.equal(await waiting,mode==='accept');assert.ok(dialog.removed);
 }
}
setLanguage('en',{persist:false});

// Only the desktop adapter can provide the copy prompt. A synthetic event,
// dismissal or key rotation must never approve an outstanding request.
for(const [language,question,revision,denyLabel,shareLabel] of [
 ['en',/MCP.*CAD.*all setups/,'Revision','Deny','Share copy'],
 ['pl',/MCP.*pełną kopię pliku \.ofcam.*CAD i wszystkie konfiguracje.*zapisać dane lub przekazać je dalej/,'Rewizja','Odmów','Udostępnij kopię']
]){
 setLanguage(language,{persist:false});
 const answers=[];
 const h=uiHarness({initial:status({enabled:true,running:true}),handlers:{async call(name,args,context){
  const ok=await context.confirmProjectCopy({projectId:'tab-a',name:'Plate',expectedRevision:31});
  answers.push(ok);return result({ok});
 }}});
 const make=h.doc.createElement;h.doc.body=make('body');
 h.doc.createElement=tag=>Object.assign(make(tag),{style:{},showModal(){this.open=true;},focus(){this.focused=true;}});
 const ui=await h.install();
 for(const mode of ['synthetic','cancel','deny','accept','rotate']){
  const pending=h.emit(request('copy-'+mode,{name:'export_project',generation:1}));
  await settle();
  const dialog=h.nodes.get('mcp-project-copy');
  assert.ok(dialog.open);assert.match(dialog.attributes['aria-label'],question);
  const [,details,actions]=dialog.children;
  assert.deepEqual(details.children.map(node=>node.textContent),['Plate','ID · tab-a',revision+' 31']);
  const [remaining,deny,share]=actions.children;
  assert.deepEqual([deny.textContent,share.textContent],[denyLabel,shareLabel]);
  assert.match(remaining.textContent,/^\d+ s$/);assert.equal(deny.focused,true);
  if(mode==='rotate')await ui.controller.regenerate();
  if(mode==='cancel')dialog.oncancel();
  else if(mode==='deny')deny.onclick();
  else share.onclick({isTrusted:mode!=='synthetic'});
  await pending;
  assert.equal(dialog.removed,true);assert.equal(answers.at(-1),mode==='accept');
 }
 ui.destroy();
}
setLanguage('en',{persist:false});

assert.equal(await installMCPUI(null,{doc:{getElementById(){throw Error('web must not touch the host');}}}),null);
assert.equal(await installMCPUI({},{doc:{getElementById(){return null;}}}),null);
{
 const h=uiHarness(),ui=await h.install(),node=id=>h.nodes.get(id);assert.equal(h.host.hidden,false);assert.equal(ui.element.attributes['data-i18n-skip'],'');assert.equal(node('mcp-enabled').checked,false);assert.equal(node('mcp-allow-changes').checked,false);assert.equal(node('mcp-allow-changes').disabled,true);assert.equal(node('mcp-token').type,'password');assert.equal(node('mcp-token').value,h.native.token);assert.equal(node('mcp-status').textContent,'Disabled');assert.equal(h.calls.some(c=>c[0]==='configure'),false);
 node('mcp-enabled').checked=true;node('mcp-enabled').onchange();assert.equal(node('mcp-allow-changes').disabled,false);node('mcp-allow-changes').checked=true;node('mcp-allow-changes').onchange();node('mcp-port').value='49735';node('mcp-port').oninput();assert.equal(node('mcp-status').textContent,'Disabled','draft checkbox does not pretend the server is already running');assert.equal(h.calls.some(c=>c[0]==='configure'),false);assert.equal(await node('mcp-apply').onclick(),true);assert.deepEqual(h.calls.find(c=>c[0]==='configure')[1],{enabled:true,allowChanges:true,port:49735});assert.equal(node('mcp-status').textContent,'Active · changes allowed');assert.equal(node('mcp-url').value,'http://127.0.0.1:49735/mcp');
 node('mcp-show-token').onclick();assert.equal(node('mcp-token').type,'text');assert.equal(node('mcp-show-token').attributes['aria-pressed'],'true');await node('mcp-copy-token').onclick();assert.equal(h.copied.at(-1),h.native.token);await node('mcp-copy-config').onclick();const config=JSON.parse(h.copied.at(-1));assert.deepEqual(config,{mcpServers:{'oficina-cam':{type:'http',url:h.native.url,headers:{Authorization:'Bearer '+h.native.token}}}});
 node('mcp-port').value='49736';node('mcp-port').oninput();await node('mcp-refresh').onclick();assert.equal(node('mcp-port').value,'49736','status refresh preserves uncommitted port');await node('mcp-rotate-token').onclick();assert.equal(node('mcp-token').type,'password');assert.equal(node('mcp-token').value,'new-test-key-for-rotation-only');assert.equal(node('mcp-port').value,'49736','key rotation does not discard pending configuration');assert.match(node('mcp-detail').textContent,/New key/);
 for(const [lang,apply] of [['de','Übernehmen'],['it','Applica'],['fr','Appliquer'],['ru','Применить'],['tr','Uygula']]){
  setLanguage(lang,{persist:false});assert.equal(node('mcp-apply').textContent,apply);
  assert.equal(node('mcp-token').value,h.native.token);assert.equal(node('mcp-port').value,'49736');
 }
 setLanguage('pt',{persist:false});assert.equal(node('mcp-title').textContent,'MCP · Assistentes de IA');assert.equal(node('mcp-apply').textContent,'Aplicar');setLanguage('es',{persist:false});assert.equal(node('mcp-copy-config').textContent,'Copiar configuración HTTP');setLanguage('en',{persist:false});assert.equal(node('mcp-token').value,h.native.token);assert.equal(node('mcp-port').value,'49736');await h.emit(request('ui-call',{allowChanges:true}));assert.match(node('mcp-last-call').textContent,/oficina_project_state · completed/);
 node('mcp-enabled').checked=false;node('mcp-enabled').onchange();await node('mcp-apply').onclick();assert.equal(node('mcp-status').textContent,'Disabled');ui.destroy();assert.equal(h.host.hidden,true);assert.equal(ui.element.removed,true);assert.ok(h.calls.some(c=>c[0]==='unlisten'));
}
{
 const h=uiHarness({writeText:async()=>{throw Error('Clipboard permission denied');}}),ui=await h.install();assert.equal(await h.nodes.get('mcp-copy-config').onclick(),false);assert.match(h.nodes.get('mcp-detail').textContent,/Could not copy/);assert.equal(h.nodes.get('mcp-detail').textContent.includes(h.native.token),false);assert.equal(h.nodes.get('mcp-copy-config').disabled,false);ui.destroy();
}
{
 const h=uiHarness({handlers:null}),ui=await h.install();assert.equal(h.calls.length,0);assert.equal(h.nodes.get('mcp-apply').disabled,true);assert.equal(h.nodes.get('mcp-enabled').disabled,true);assert.match(h.nodes.get('mcp-detail').textContent,/not available/);ui.destroy();
}
{
 const h=uiHarness(),ui=await h.install();h.configureError=Error('Could not bind '+h.native.token);h.nodes.get('mcp-enabled').checked=true;h.nodes.get('mcp-enabled').onchange();assert.equal(await h.nodes.get('mcp-apply').onclick(),false);assert.equal(h.nodes.get('mcp-status').textContent,'Disabled');assert.equal(h.nodes.get('mcp-detail').textContent.includes(h.native.token),false);assert.match(h.nodes.get('mcp-detail').textContent,/\[access key\]/);ui.destroy();
}
assert.throws(()=>mcpClientConfiguration(status({url:'https://evil.invalid/mcp'})),/invalid/);
{
 const h=uiHarness({initial:status({token:'',error:'Credential file could not be read.'})}),ui=await h.install();assert.equal(ui.controller.getState().native.token,'');assert.equal(h.nodes.get('mcp-rotate-token').disabled,false,'a local credential error must remain recoverable');for(const id of ['mcp-copy-config','mcp-copy-token','mcp-show-token'])assert.equal(h.nodes.get(id).disabled,true);assert.equal(await h.nodes.get('mcp-rotate-token').onclick(),true);assert.equal(h.nodes.get('mcp-copy-config').disabled,false);assert.equal(h.nodes.get('mcp-token').type,'password');assert.throws(()=>mcpClientConfiguration(status({token:'',error:'Credential error'})),/not available/);ui.destroy();
}
const bootstrap=fs.readFileSync('src/app/desktop-bootstrap.js','utf8'),workspace=fs.readFileSync('src/ui/workspace.js','utf8');assert.match(bootstrap,/if\(desktop\)await installMCPUI\(desktop\)/);assert.ok(bootstrap.indexOf("await import('./app.js')")<bootstrap.indexOf('await installMCPUI(desktop)'));assert.match(workspace,/mcpHost\.id='mcp-settings-host';mcpHost\.hidden=true/);
console.log('PASS: desktop-only MCP settings, persisted opt-in startup ordering, native claim leases, revoked/stale request fencing, exactly-once dispatch, permission context, local-only client config, masked/rotated credentials, copy failures, PT/EN/ES UI and separate native bridge commands.');
