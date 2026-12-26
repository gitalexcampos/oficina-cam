import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import initializeOCCT from 'occt-import-js';
import {createMCPApplication} from '../../../src/desktop/mcp-app.js';
import {MCP_TOOLS,validateMCPInput} from '../../../src/desktop/mcp-schema.js';
import {createInputDraftHost} from '../../../src/application/input-draft.js';
import {createCalculationJobs} from '../../../src/application/calculation-jobs.js';
import {importedGeometry,inspectGeometry} from '../../../src/application/input-geometry.js';
import {defaultProjectMachine} from '../../../src/machines/machine-profile.js';
import {generate} from '../../../src/cam/engine.js';
import {createProgram} from '../../../src/postprocessors/program.js';
import {simulationMotionSegments} from '../../../src/simulation/simulation.js';
import {verifyLocalPlate} from '../../../src/application/plate-output.js';
import {stageLocalOutput,localOutputReference} from '../../../src/application/local-output.js';
import {readConfigurationImport} from '../../../src/projects/configuration-import.js';
import {configurationDocument,createConfigurationBook,changeConfiguration} from '../../../src/projects/project-configurations.js';
import {simulatePlate} from '../../../src/simulation/plate-report.js';
import {parseProject,serializeProject} from '../../../src/projects/project.js';
import {calculateReference,postReference,plateProject,referenceHash} from '../../helpers/cam-reference.mjs';
import baseline from '../../fixtures/cam-reference.json' with {type:'json'};
import profile from '../../fixtures/p01-resources.json' with {type:'json'};

const plate=await plateProject(),occt=await initializeOCCT();
const source=await readFile(new URL('../../fixtures/p01.step',import.meta.url));
const file=new File([source],'confidential.step');
const base={contractVersion:2,projectId:'P7',setupId:'S1',expectedRevision:31};
const importing={format:'step',sourceRef:'local-picker',mode:'insert'};
const setup={setup:plate.setup,rotation:[0,0,0],stockSize:[80,50,10],workOffset:'G54'};
const bind={machineId:profile.machineId,materialId:profile.stock.material,postId:'mach3',toolIds:['T1','T2'],assemblyIds:['A1','A2']};
const origin=()=>({session:{},owner:1,generation:2,allowChanges:true,signal:new AbortController().signal,sessionExpiresAt:810000,isCurrent:()=>true});
const negotiate={contractVersion:2,scope:'prepare'};
const renegotiate='Negotiate capabilities again.';
const reviewField='Review the indicated field with the local operator.';
function harness(options={}){
 let now=1000,serial=0,picks=0;
 const current={...plate,source:null,id:'P7',revision:31,identity:{},setupId:'S1',activeSetupId:'S1',active:true,
  workOffset:'G54',machine:defaultProjectMachine(),entries:[],fixtures:[],model:plate.originalModel};
 const machine={id:profile.machineId,...defaultProjectMachine()};
 const ports={busy:()=>null,state:()=>current,libraries:()=>({machines:[machine]}),
  pickModel:async()=>{picks++;return {file,profile};},
  importCAD:async buffer=>occt.ReadStepFile(new Uint8Array(buffer),{linearUnit:'millimeter',linearDeflectionType:'absolute_value',linearDeflection:.05,angularDeflection:.25}),
  runInput:async(task,input)=>task==='import'?importedGeometry(input):task==='simulate'?simulatePlate(input):inspectGeometry(input),...options};
 const config={now:()=>now,uuid:()=>'id-'+(++serial)};
 const app=createMCPApplication(ports,config),context=origin();
 const reply=async(name,args,c=context)=>{
  const response=await app.call(name,args,c);
  assert.doesNotMatch(JSON.stringify(response),/confidential|ISO-10303|dataBase64|bytesBase64|triangles"|M30|source\.step|[A-Z]:\\\\/);
  assert.deepEqual(response.content,[{type:'text',text:JSON.stringify(response.structuredContent)}]);
  return response;
 };
 const call=async(...args)=>(await reply(...args)).structuredContent;
 async function denied(name,args,{code,field,action=reviewField,revision=null,protocolError=false},c){
  const error={code,field,entityId:null,revision,retryable:false,evidenceRef:null,action};
  const structuredContent={error};
  const response=await reply(name,args,c);
  assert.deepEqual(response,{content:[{type:'text',text:JSON.stringify(structuredContent)}],
   structuredContent,isError:true,...(protocolError?{protocolError:true}:{})});
  return response;
 }
 const ok=async(...args)=>{const value=await call(...args);assert.ok(!value.error||value.jobId,JSON.stringify(value.error));return value;};
 async function begin(newProject=true){
  const capability=await ok('get_capabilities',negotiate);
  const first={...base,policyId:capability.policyId,intentId:'start',newProject};
  const d=await ok('begin_draft',first);
  assert.deepEqual(await ok('begin_draft',first),d);
  const read=(expectedRevision,extra={})=>({...base,draftId:d.draftId,expectedRevision,...extra});
  const edit=(n,intentId,extra={})=>({...read(n),policyId:capability.policyId,intentId,...extra});
  const job=async(n,{jobId})=>{
   for(let i=0;i<50;i++){
    const info=await ok('get_job',read(n,{jobId}));
    if(!['queued','running'].includes(info.state))return info;
    await new Promise(resolve=>setImmediate(resolve));
   }
   throw Error('job did not finish');
  };
  return {d,read,edit,job};
 }
 return {ports,context,config,current,machine,call,denied,ok,begin,advance:ms=>{now+=ms;},expire:()=>{now=810000;},picks:()=>picks};
}

test('P01 through the adapter, private import, measured G54, resource versions and five stable typed selections',async()=>{
 const h=harness(),{ok,call,current}=h,before=structuredClone(current);
 const {d,read,edit,job}=await h.begin();
 assert.equal(d.draftRevision,0);
 const args=edit(0,'load',importing);
 const pending=await ok('import_model',args);
 const imported=await job(0,pending);
 assert.equal(imported.state,'succeeded',JSON.stringify(imported.error));
 assert.deepEqual(imported.result.model.size,[80,50,10]);
 assert.equal(imported.result.model.quality.closed,true);
 assert.equal(imported.result.model.bodyId,'#485');
 const modelId=imported.result.model.modelId;
 assert.deepEqual(await ok('import_model',Object.fromEntries(Object.entries(args).reverse())),pending);
 assert.equal(h.picks(),1);
 assert.equal((await call('import_model',{...args,mode:'replace'})).error.code,'INTENT_CONFLICT');
 assert.equal((await call('get_project',read(0,{fields:['model']}))).error.code,'REVISION_CONFLICT');
 const tools=await ok('get_libraries',read(1,{kind:'tools',limit:1}));
 assert.equal(tools.total,2);assert.equal(tools.items.length,1);
 assert.equal((await ok('get_libraries',read(1,{kind:'tools',machineId:'missing'}))).total,0);
 const resources={...bind,catalogVersion:tools.catalogVersion};
 assert.equal((await call('set_resources',edit(1,'wrong',{...resources,assemblyIds:['A2']}))).error.code,'RESOURCE_MISMATCH');
 assert.equal((await ok('set_resources',edit(1,'tools',resources))).draftRevision,2);
 assert.equal((await call('update_setup',edit(2,'small',{...setup,stockSize:[79,50,10]}))).error.code,'STOCK_REQUIRED');
 const setupResult=await ok('update_setup',edit(2,'setup',setup));
 assert.deepEqual(setupResult.stock.bounds,{min:[0,0,-10],max:[80,50,0]});
 assert.deepEqual(setupResult.pending,['FIXTURE_INCOMPLETE']);
 const fixtures=await ok('set_fixtures',edit(3,'fixtures',{fixtures:[],frame:'model'}));
 assert.deepEqual(fixtures.pending,[]);
 const started=await ok('analyze_geometry',edit(4,'analysis',{modelId,access:'+Z'}));
 const analyzed=await job(4,started);assert.equal(analyzed.state,'succeeded',JSON.stringify(analyzed.error));
 const first=await ok('list_features',read(4,{modelId,limit:2}));
 const next=await ok('list_features',read(4,{modelId,cursor:first.nextCursor}));
 const all=[...first.items,...next.items];
 assert.equal(new Set(all.map(r=>r.selectionRef)).size,5);
 assert.equal(new Set(all.map(r=>r.featureId)).size,5);
 assert.deepEqual(all[0].parameters.floor,[40,25,-4]);
 assert.deepEqual(all[0].parameters.dimensions,[44,24,4]);
 assert.deepEqual(all[0].parameters.bounds,{min:[18,13,-4],max:[62,37,0]});
 assert.ok(Math.abs(all[0].target.nominalVolumeMm3-4*(44*24-36*(4-Math.PI)))<1e-6);
 assert.ok(Math.abs(all[1].target.nominalVolumeMm3-10*Math.PI*2.5**2)<1e-6);
 assert.ok(all.every(row=>row.status==='identified'&&row.parameters.faces.length&&row.sourceRef.bodyId==='#485'&&row.measuredResidualMm===null));
 assert.deepEqual(all.slice(1).map(r=>r.parameters.entry),[[10,10,0],[70,10,0],[70,40,0],[10,40,0]]);
 assert.equal((await ok('list_features',read(4,{modelId,kind:'through-hole'}))).total,4);
 all[0].parameters.floor[0]=555;
 assert.equal((await ok('list_features',read(4,{modelId}))).items[0].parameters.floor[0],40);
 const summary=await ok('get_project',read(4,{fields:['model']}));
 assert.ok(!('setup' in summary));assert.equal(summary.model.receivedKind,'step');
 await ok('set_fixtures',edit(4,'invalidate',{frame:'model',fixtures:[{type:'box',id:'F1',x:-10,y:5,z:0,width:2,depth:2,height:5,clearance:1}]}));
 assert.equal((await call('list_features',read(5,{modelId}))).error.code,'ANALYSIS_REQUIRED');
 assert.deepEqual(current,before);
});

test('V2 error envelopes stay identical before negotiation and after another owner or this owner negotiates',async()=>{
 const h=harness(),{context,denied}=h,before=structuredClone(h.current);
 const read={contractVersion:2,scope:'read'};
 const expired={code:'REQUEST_EXPIRED',field:'policyId',action:renegotiate};
 const invalid={code:'INVALID_ARGUMENT',field:'arguments'};
 async function failures(){
  const responses=[
   await denied('get_capabilities',read,expired,{...context,isCurrent:()=>false}),
   await denied('get_capabilities',{...read,contractVersion:3},
    {code:'UNSUPPORTED_VERSION',field:'contractVersion',action:renegotiate}),
   await denied('get_capabilities',{...read,scope:'C:/confidential.step'},{...invalid,protocolError:true}),
   await denied('import_model',{...base,...importing,draftId:'d',policyId:'p',intentId:'i'},
    {...expired,revision:31},{...context,sessionExpiresAt:h.config.now()})
  ];
  for(const code of ['UNKNOWN_PRIVATE_CODE',['APP_BUSY']]){
   const isCurrent=()=>{throw Object.assign(Error('C:/confidential.step'),{code});};
   responses.push(await denied('get_capabilities',read,invalid,{...context,isCurrent}));
  }
  return responses;
 }
 const cold=await failures();
 for(const owner of [2,context.owner]){
  const cap=await h.ok('get_capabilities',read,{...context,owner});
  assert.equal(cap.scope,'read');
  assert.deepEqual(await failures(),cold);
 }
 assert.equal(h.picks(),0);assert.deepEqual(h.current,before);
});

test('Version, session, policy, replay and target checks precede mutation. No legacy fallback or forged approval',async()=>{
 const h=harness(),{call,context,denied}=h,before=structuredClone(h.current);
 assert.equal((await call('get_capabilities',{...negotiate,contractVersion:3})).error.code,'UNSUPPORTED_VERSION');
 const expired={code:'REQUEST_EXPIRED',field:'policyId',action:renegotiate};
 const policy={code:'POLICY_DENIED',field:'policyId',action:renegotiate};
 await denied('get_capabilities',negotiate,expired,{...context,owner:undefined});
 const {edit,read}=await h.begin();
 const editArgs=edit(0,'new',importing);
 const invalid={code:'INVALID_ARGUMENT',field:'arguments',protocolError:true};
 for(const extra of [{approved:true},{role:'editor'},{path:'C:/part.step'},{bytesBase64:'abc'},{owner:1},{sourceRef:'C:/part.step'}])
  await denied('import_model',{...editArgs,...extra},invalid);
 for(const c of [{...context,session:{}},{...context,owner:2},{...context,generation:3},{...context,allowChanges:false}])
  await denied('import_model',editArgs,{code:'NEGOTIATION_REQUIRED',field:'contractVersion',revision:0,action:renegotiate},c);
 await denied('import_model',{...editArgs,policyId:'guess'},{...policy,revision:0});
 await denied('update_setup',{projectId:'P7',expectedRevision:31,setup:{marginX:1}},policy);
 const other={...context,owner:2};await h.ok('get_capabilities',negotiate,other);
 await denied('import_model',{...editArgs,approved:true},invalid);
 await denied('import_model',{...editArgs,policyId:'guess'},{...policy,revision:0});
 const missing={code:'DRAFT_NOT_FOUND',field:'draftId',revision:0};
 await denied('get_project',read(0,{fields:['setup']}),missing,other);
 await denied('get_project',read(0,{fields:['model'],setupId:'S2'}),missing);
 h.expire();await denied('import_model',editArgs,{...expired,revision:0});
 assert.equal(h.picks(),0);assert.deepEqual(h.current,before);
});

test('A positive ACK cannot restart a rejected or cancelled import before consent',async()=>{
 for(const mode of ['nack','cancel']){
  let ack;
  const h=harness(),{edit,read,job}=await h.begin();
  const pending=await h.ok('import_model',edit(0,'load',importing),{...h.context,onAcknowledgement:f=>{ack=f;}});
  assert.equal(pending.state,'queued');assert.equal(h.picks(),0);
  if(mode==='nack')await ack(false);
  else assert.equal((await h.ok('cancel_job',edit(0,'stop',{jobId:pending.jobId}))).state,'cancelled');
  const stopped=await job(0,pending);
  assert.equal(stopped.state,'cancelled');assert.ok(!('result' in stopped));
  await ack(true);
  assert.deepEqual(await job(0,pending),stopped);assert.equal(h.picks(),0);
  assert.equal((await h.ok('get_project',read(0,{fields:['model']}))).model,null);
  assert.equal(h.current.source,null);
 }
});

test('Only the owner can cancel a running import. Cancellation, revocation and a stale base prevent late publication',async()=>{
 for(const mode of ['cancel','stale','revoke']){
  let ack;
  const consent=Promise.withResolvers(),signals=[];
  const ctl=new AbortController(),h=harness({pickModel:({signal})=>{signals.push(signal);return consent.promise;}});
  h.context.signal=ctl.signal;
  const before=structuredClone(h.current),{edit,read,job}=await h.begin();
  const pending=await h.ok('import_model',edit(0,'load',importing),{...h.context,onAcknowledgement:f=>{ack=f;}});
  assert.equal(pending.state,'queued');assert.equal(signals.length,0);
  const completion=ack(true);
  const target={jobId:pending.jobId};
  const running=await h.ok('get_job',read(0,target));
  assert.equal(running.state,'running');assert.equal(running.progress.phase,'local-consent');
  const other={...h.context,owner:2},{policyId}=await h.ok('get_capabilities',negotiate,other);
  const missing={code:'JOB_NOT_FOUND',field:'jobId',revision:0};
  await h.denied('get_job',read(0,target),missing,other);
  await h.denied('cancel_job',edit(0,'stop',target),{code:'POLICY_DENIED',field:'policyId',revision:0,action:renegotiate},other);
  await h.denied('cancel_job',edit(0,'foreign',{...target,policyId}),{code:'DRAFT_NOT_FOUND',field:'draftId',revision:0},other);
  const {draftId}=await h.ok('begin_draft',{...base,policyId,intentId:'own',newProject:true},other);
  await h.denied('cancel_job',edit(0,'own-stop',{...target,policyId,draftId}),missing,other);
  assert.equal(signals[0].aborted,false);
  assert.equal((await h.ok('get_job',read(0,target))).state,'running');
  assert.deepEqual(h.current,before);
  if(mode==='stale'){h.current.revision++;before.revision++;}
  else if(mode==='revoke')ctl.abort();
  else{
   assert.equal((await h.ok('cancel_job',edit(0,'stop',target))).state,'cancelled');
   assert.equal(signals[0].aborted,true);
   await ack(true);
  }
  consent.resolve({file,profile});await completion;
  if(mode==='revoke')assert.equal((await h.call('get_job',read(0,target))).error.code,'REQUEST_EXPIRED');
  else{
   const info=await job(0,pending);
   assert.equal(info.state,mode==='cancel'?'cancelled':'stale');
   if(mode==='stale')assert.equal(info.error.code,'REVISION_CONFLICT');
   assert.ok(!('result' in info));
   await h.denied('get_job',read(0,target),missing,other);
  }
  assert.equal(signals.length,1);assert.equal(signals[0].aborted,true);
  if(mode==='cancel')assert.equal((await h.ok('get_project',read(0,{fields:['model']}))).model,null);
  assert.deepEqual(h.current,before);
 }
});

test('Import at the consent deadline frees its slot before the late response and leaves the retry intact',async t=>{
 t.mock.timers.enable({apis:['setTimeout']});
 const first=Promise.withResolvers(),retry=Promise.withResolvers(),signals=[];
 const h=harness({pickModel:({signal})=>{signals.push(signal);return signals.length===1?first.promise:retry.promise;}});
 const {edit,read,job}=await h.begin();
 let ack;
 const pending=await h.ok('import_model',edit(0,'load',importing),{...h.context,onAcknowledgement:f=>{ack=f;}});
 const completion=ack(true),target=read(0,{jobId:pending.jobId});
 h.advance(119999);t.mock.timers.tick(119999);
 assert.equal((await h.ok('get_job',target)).progress.phase,'local-consent');
 assert.equal(signals[0].aborted,false);
 h.advance(1);t.mock.timers.tick(1);
 const expired=await h.ok('get_job',target);
 assert.equal(expired.state,'failed');assert.equal(expired.error.code,'TIME_LIMIT');
 assert.equal(signals[0].aborted,true);assert.ok(!('result' in expired));
 const next=await h.ok('import_model',edit(0,'retry',importing));
 assert.notEqual(next.jobId,pending.jobId);
 first.resolve({file,profile});await completion;
 assert.deepEqual(await h.ok('get_job',target),expired);
 assert.equal((await h.ok('get_project',read(0,{fields:['model']}))).model,null);
 assert.equal((await h.ok('get_job',read(0,{jobId:next.jobId}))).state,'running');
 assert.equal(signals[1].aborted,false);
 retry.resolve({file,profile});
 assert.equal((await job(0,next)).state,'succeeded');
 assert.equal(h.current.source,null);
});

test('STL requires explicit units. An open mesh stays diagnostic and cannot issue a selection',async()=>{
 const mesh=new File(['solid private\nvertex 0 0 0\nvertex 1 0 0\nvertex 0 1 1\nendsolid'],'private.stl');
 const h=harness({pickModel:()=>({file:mesh})}),{edit,read,job}=await h.begin();
 const stl={...importing,format:'stl'};
 const noUnit=await h.call('import_model',edit(0,'missing',stl));
 assert.equal(noUnit.error.code,'SCALE_MISMATCH');
 const received=await job(0,await h.ok('import_model',edit(0,'inch',{...stl,unit:'in'})));
 assert.equal(received.state,'needs_input');
 const {model}=received.result;assert.deepEqual(model.size,[25.4,25.4,25.4]);assert.equal(model.quality.openEdges,3);
 const {modelId}=model;
 assert.equal((await job(1,await h.ok('analyze_geometry',edit(1,'analysis',{modelId,access:'+Z'})))).state,'needs_input');
 const list=await h.ok('list_features',read(1,{modelId}));assert.equal(list.items[0].selectionRef,null);
});

test('A stale SolidCraft revision invalidates a body even when the mesh is unchanged',async()=>{
 const h=harness();
 const link={bodyId:'B1',documentId:'D1',revision:42};
 h.current.source={...plate.source,solidcraft:link,solidcraftOrigin:true};
 const {edit,read,job}=await h.begin();
 const reply=await job(0,await h.ok('import_model',edit(0,'link',{...importing,sourceRef:'linked-body',bodyId:'B1'})));
 assert.equal(reply.result.model.sourceKind,'solidcraft');assert.equal(reply.result.model.receivedKind,'step');
 assert.equal(reply.result.model.sourceRevision,42);
 link.revision++;
 assert.equal((await h.call('get_project',read(1,{fields:['model']}))).error.code,'REVISION_CONFLICT');
});

test('Legacy and draft branches validate independently, including the published schema properties',()=>{
 for(const [name,args] of [['get_libraries',{kind:'all'}],['update_setup',{projectId:'P7',expectedRevision:1,setup:{marginX:1}}],
  ['get_job',{jobId:'a'.repeat(91)}],['cancel_job',{jobId:'a'.repeat(91)}]]){
  const {inputSchema:schema}=MCP_TOOLS.find(tool=>tool.name===name);
  validateMCPInput(args,schema);
  for(const [key,value] of Object.entries(args)){
   const prop=schema.properties[key];
   assert.ok((prop.anyOf??[prop]).some(branch=>{try{validateMCPInput(value,branch);return true;}catch{return false;}}));
  }
  assert.throws(()=>validateMCPInput({...args,draftId:'d'},schema));
 }
});

test('Host-only handoff resolves the unchanged B5 P01 selections and expires after a local machine edit',async()=>{
 const h=harness(),api=createInputDraftHost(h.ports,{...h.config,jobs:createCalculationJobs(h.config)});
 const dispatch=(name,args)=>api.dispatch(name,args,h.context);
 const {policyId}=dispatch('get_capabilities',negotiate);
 const {draftId}=dispatch('begin_draft',{...base,policyId,intentId:'new',newProject:true});
 const target=expectedRevision=>({...base,draftId,expectedRevision});
 const write=(name,n,extra)=>dispatch(name,{...target(n),policyId,intentId:name,...extra});
 async function wait(n,{jobId}){
  for(let i=0;i<40;i++){
   const info=dispatch('get_job',{...target(n),jobId});
   if(info.state==='succeeded')return info.result;
   await new Promise(resolve=>setImmediate(resolve));
  }
  assert.fail('No successful job');
 }
 const {model:{modelId}}=await wait(0,write('import_model',0,importing));
 const {catalogVersion}=dispatch('get_libraries',{...target(1),kind:'tools'});
 write('set_resources',1,{...bind,catalogVersion});write('update_setup',2,setup);write('set_fixtures',3,{frame:'model',fixtures:[]});
 await wait(4,write('analyze_geometry',4,{modelId,access:'+Z'}));
 const {items}=dispatch('list_features',{...target(4),modelId});
 const handoff=fn=>api.handoff({...target(4),policyId},h.context,fn);
 handoff((copy,{resolve})=>{
  assert.deepEqual(Buffer.from(copy.source.step.data,'base64'),source);
  copy.source.step.data='private mutation';
  for(const [i,preset] of profile.presets.entries()){
   const {toolId,id:presetId,operation}=preset;
   const selectionRefs=items.filter(item=>item.strategy===operation).map(row=>row.selectionRef);
   assert.deepEqual(resolve(operation,{toolId,presetId,selectionRefs}).parameters,plate.operations[i].parameters);
  }
 });
 handoff(copy=>assert.deepEqual(Buffer.from(copy.source.step.data,'base64'),source));
 h.machine.maxFeed=2999;
 assert.throws(()=>handoff(()=>assert.fail()),{code:'REVISION_CONFLICT'});
});

test('Declined files, missing local approval and ambiguous solids fail closed',async()=>{
 for(const [pick,code] of [[()=>null,'FILE_NOT_APPROVED'],[()=>({file}),'LOCAL_PROFILE_REQUIRED'],
  [()=>({file:new File([source.toString().replace('#485=MANIFOLD_SOLID_BREP',"#999=MANIFOLD_SOLID_BREP('',#484);#485=MANIFOLD_SOLID_BREP")],'multi.step')}),'UNSUPPORTED_BODY']]){
  const h=harness({pickModel:pick}),{edit,read,job}=await h.begin();
  const info=await job(0,await h.ok('import_model',edit(0,'load',importing)));
  if(code!=='LOCAL_PROFILE_REQUIRED'){
   assert.equal(info.state,'needs_input');assert.equal(info.error.code,code);
   assert.equal((await h.ok('get_project',read(0,{fields:['model']}))).model,null);
  }else{
   const {modelId}=info.result.model;
   const diag=await job(1,await h.ok('analyze_geometry',edit(1,'diag',{modelId,access:'+Z'})));
   assert.equal(diag.state,'needs_input');assert.equal(diag.error.code,code);
   assert.ok((await h.ok('list_features',read(1,{modelId}))).items.every(item=>item.selectionRef===null));
  }
 }
});

test('Read-only negotiation, selected fields, malformed fixtures and resource grants do not expose host state',async()=>{
 const h=harness(),{ok,denied}=h;
 const limited={...h.context,allowChanges:false,owner:15};
 const cap=await ok('get_capabilities',negotiate,limited);
 assert.equal(cap.scope,'read');assert.equal(cap.permissions.draft,false);
 await denied('begin_draft',{...base,policyId:cap.policyId,intentId:'unapproved'},
  {code:'POLICY_DENIED',field:'policyId',revision:31,action:renegotiate},limited);
 const summary=await ok('get_project',{...base,fields:['model']},limited);
 assert.equal(summary.model.sourceKind,'example');
 assert.ok(!('setup' in summary));summary.model.size[0]=666;
 assert.equal(h.current.model.size[0],80);
 const {edit,job}=await h.begin();
 await job(0,await ok('import_model',edit(0,'load',importing)));
 const invalid={type:'box',id:'F1',x:0,y:0,z:0,height:10,clearance:2};
 await denied('set_fixtures',edit(1,'box',{frame:'model',fixtures:[invalid]}),
  {code:'FIXTURE_INCOMPLETE',field:'fixtures',revision:1});
 await denied('set_fixtures',edit(1,'forge',{frame:'model',fixtures:[{...invalid,confirmed:true}]}),
  {code:'INVALID_ARGUMENT',field:'arguments',protocolError:true});
 const rotated=await ok('update_setup',edit(1,'rotate',{...setup,rotation:[0,0,90],stockSize:[50,80,10]}));
 assert.deepEqual(rotated.stock.size,[50,80,10]);
 assert.equal(rotated.setup.modelToSetup[0][1],-1);assert.ok(rotated.pending.includes('STOCK_REQUIRED'));
});

test('Intent capacity fails closed without losing old results or allowing aliases',async()=>{
 const h=harness(),{edit}=await h.begin();
 const trial=edit(0,'0',{frame:'model',fixtures:[]});
 for(let i=0;i<127;i++)assert.equal((await h.call('set_fixtures',{...trial,intentId:String(i)})).error.code,'MODEL_REQUIRED');
 assert.equal((await h.call('set_fixtures',{...trial,intentId:'overflow'})).error.code,'LIMIT_REACHED');
 assert.equal((await h.call('set_fixtures',trial)).error.code,'MODEL_REQUIRED');
 assert.equal((await h.call('import_model',edit(0,'0',importing))).error.code,'INTENT_CONFLICT');
 assert.equal(h.picks(),0);
});

test('Edited draft or local machine while a worker is pending discards even a late valid result',async()=>{
 for(const kind of ['machine','draft']){
  let ready,finish;
  const started=new Promise(r=>{ready=r;});
  const h=harness({runInput:async(task,input)=>{
   if((kind==='machine')===(task==='import')){ready();await new Promise(r=>{finish=r;});}
   return task==='import'?importedGeometry(input):inspectGeometry(input);
  }});
  const {edit,read,job}=await h.begin();
  let ticket=await h.ok('import_model',edit(0,'load',importing));
  if(kind==='draft'){
   const {modelId}=(await job(0,ticket)).result.model;
   ticket=await h.ok('analyze_geometry',edit(1,'inspect',{modelId,access:'+Z'}));
  }
  await started;
  if(kind==='machine')h.machine.maxFeed--;
  else await h.ok('update_setup',edit(1,'revise',setup));
  finish();
  assert.equal((await job(kind==='machine'?0:1,ticket)).state,'stale');
  const result=await h.ok('get_project',read(kind==='machine'?0:2,{fields:['model']}));
  if(kind==='machine')assert.equal(result.model,null);
  else assert.equal((await h.call('list_features',read(2,{modelId:result.model.modelId}))).error.code,'ANALYSIS_REQUIRED');
 }
});

test('SolidCraft fallback is STL evidence even if the previous project was STEP',async()=>{
 const h=harness(),link={bodyId:'B1',documentId:'D1',revision:43};
 h.current.source={solidcraft:link,solidcraftOrigin:true,key:'local',name:'confidential.stl'};
 const {edit,read,job}=await h.begin();
 const args={sourceRef:'linked-body',bodyId:'B1',mode:'insert'};
 assert.equal((await h.call('import_model',edit(0,'wrong',{...args,format:'step'}))).error.code,'UNSUPPORTED_BODY');
 const received=await job(0,await h.ok('import_model',edit(0,'mesh',{...args,format:'stl',unit:'mm'})));
 assert.equal(received.state,'needs_input');
 const {model}=await h.ok('get_project',read(1,{fields:['model']}));
 assert.deepEqual([model.sourceKind,model.receivedKind,model.sourceRevision],['solidcraft','stl',43]);
 assert.equal(model.sourceToModel,null);
});

async function pilot(options={},newProject=true){
 const reviews=[],commits=[];
 const h=harness({
  calculateDraft:({model,p,context})=>({result:generate(model,p,()=>{},context)}),
  reviewDraft:value=>{reviews.push(value);return true;},flushDraft:()=>true,
  publishDraft:value=>{value.guard();commits.push(value);return {projectId:value.newProject?'P8':'P7',setupId:'S1',revision:value.newProject?1:32};},
  ...options
 });
 const {call,ok}=h;
 const {edit,read,job}=await h.begin(newProject);
 const {modelId}=(await job(0,await ok('import_model',edit(0,'load',importing)))).result.model;
 const {catalogVersion}=await ok('get_libraries',read(1,{kind:'tools'}));
 await ok('set_resources',edit(1,'tools',{...bind,catalogVersion}));
 await ok('update_setup',edit(2,'setup',setup));
 await ok('set_fixtures',edit(3,'fixtures',{fixtures:[],frame:'model'}));
 await job(4,await ok('analyze_geometry',edit(4,'analysis',{modelId,access:'+Z'})));
 const {items}=await ok('list_features',read(4,{modelId}));
 const operations=profile.presets.map(({operation,toolId,id:presetId})=>({operation,toolId,presetId,
  selectionRefs:items.filter(f=>f.strategy===operation).map(f=>f.selectionRef)}));
 const proposal=edit(4,'proposal',{operations,catalogVersion});
 async function apply(){
  const {planId,operationIds}=await ok('propose_plan',proposal);
  const target={planId,operationIds};
  const apply=edit(4,'apply',target);
  const checked=await ok('validate_plan',read(4,{planId}));
  assert.equal(checked.valid,true);
  const result=await ok('apply_plan',apply);
  assert.equal(result.draftRevision,5);
  assert.deepEqual(await ok('apply_plan',apply),result);
  return {planId,calc:edit(5,'calculate',target),commit:edit(5,'commit',{planId,baseRevision:31})};
 }
 return {...h,call,ok,read,edit,job,apply,items,reviews,commits,proposal};
}

async function calculatedPilot(options){
 const h=await pilot(options),{calc,planId}=await h.apply();
 const work=await h.job(5,await h.ok('calculate_operations',calc));
 const toolpathIds=work.result.operations.map(row=>row.toolpathId);
 const request={...calc,toolpathIds,intentId:'simulate'};
 return {...h,calc,planId,request};
}

test('P01 comparison measures the frozen manual sequence and one detached trial without replacing any draft data',async()=>{
 const calls=[],runs=[];
 const h=await calculatedPilot({
  calculateDraft:({model,p,context})=>{
   calls.push(structuredClone(p));
   return {result:generate(model,p,()=>{},context)};
  },
  runInput:(task,input)=>{
   if(task!=='simulate')return task==='import'?importedGeometry(input):inspectGeometry(input);
   runs.push(referenceHash(createProgram(input.entries).paths));
   return simulatePlate(input);
  }
 });
 const {ok,call,job,request,planId,read,items}=h;
 const cap=await ok('get_capabilities',negotiate);
 assert.deepEqual(cap.pilot.comparison,{maxReferences:1,maxAttempts:2,processingMs:600000,minGainPct:3,parameter:'drillOrder',analyticalOnly:true});
 const {reportId}=(await job(5,await ok('simulate_plan',request))).result;
 const query=read(5,{planId,reportId,section:'summary'});
 const before=await ok('get_report',query);
 const args={...request,intentId:'compare',compareToReportId:reportId};
 for(const extra of [{timeUncertaintyPct:0},{maxAttempts:3},{drillOrder:[]},{machine:{}},{complete:true},{grid:{}},{allowance:1}]){
  assert.equal((await call('simulate_plan',{...args,...extra})).error.code,'INVALID_ARGUMENT');
 }
 assert.equal((await call('simulate_plan',{...args,intentId:'bad',compareToReportId:'foreign'})).error.code,'REPORT_NOT_FOUND');
 const other={...h.context,owner:3},policy=await ok('get_capabilities',negotiate,other);
 assert.equal((await call('simulate_plan',{...args,policyId:policy.policyId},other)).error.code,'DRAFT_NOT_FOUND');
 const ticket=await ok('simulate_plan',args);
 assert.deepEqual(await ok('simulate_plan',args),ticket);
 const info=await job(5,ticket);
 assert.equal(info.state,'succeeded',JSON.stringify(info.error));
 const {reference,attempts,stopReason,complete,actionable,analyticalOnly,nc,decision}=info.result;
 assert.deepEqual([stopReason,complete,actionable,analyticalOnly,nc,decision],
  ['INCOMPLETE_EVIDENCE',false,false,true,false,'keep_reference']);
 assert.equal(attempts.length,1);
 const [trial]=attempts;
 assert.ok(!('gainPct' in trial)&&!('reportId' in trial)&&!('toolpathId' in trial));
 assert.equal(trial.timeUncertaintyPct,null);
 assert.deepEqual(reference.drillOrder,items.slice(1).map(f=>f.selectionRef));
 assert.deepEqual(trial.drillOrder,[1,4,3,2].map(i=>items[i].selectionRef));
 assert.deepEqual(calls.map(p=>p.operation),['contours2d','drill','contours2d','drill']);
 assert.deepEqual(calls[0],calls[2]);
 assert.deepEqual(calls[3],{...calls[1],drillHoles:[0,3,2,1].map(i=>calls[1].drillHoles[i])});
 assert.deepEqual(runs,[baseline.p01.sha256.paths,'e810d9e63e7339ed499bd7a2937b9aede3b4fe45b8d2a90052e51275a3334b0c']);
 const manual=calculateReference({model:plate.originalModel,operations:plate.operations});
 const manualRun=simulatePlate({entries:manual.operations,machine:defaultProjectMachine(),fixtures:[],support:{...profile.support,confirmed:true}});
 assert.deepEqual(reference.summary,{...manualRun.summary[0],toolChanges:1});
 assert.deepEqual(trial.regions,reference.regions);
 assert.equal(trial.regions.length,5);
 assert.ok(Math.abs(trial.summary.timeSeconds-88.32015436)<1e-6);
 assert.ok(Math.abs(trial.summary.rapidMm-269.02368041)<1e-6);
 assert.equal(trial.summary.examinedSegments,688);
 assert.equal(trial.summary.airCutMm,reference.summary.airCutMm);
 assert.deepEqual(await ok('get_report',query),before);
 assert.deepEqual(h.current.entries,[]);assert.deepEqual(h.commits,[]);assert.deepEqual(h.reviews,[]);
 await ok('get_capabilities',negotiate);
 assert.equal((await call('simulate_plan',{...args,intentId:'another'})).error.code,'LIMIT_REACHED');
 assert.equal((await job(5,await ok('commit_draft',h.edit(5,'commit',{planId,baseRevision:31})))).state,'succeeded');
 assert.equal(referenceHash(createProgram(h.commits[0].entries).paths),baseline.p01.sha256.paths);
});

test('Cancellation, deadline, machine change and revocation discard late comparison work and cannot replenish attempts',async()=>{
 let saved;
 for(const mode of ['cancel','deadline','machine','revoke','forged']){
  const gate=Promise.withResolvers(),started=Promise.withResolvers();
  let sim=0;
  const h=await calculatedPilot({runInput:(task,input,signal)=>{
   if(task!=='simulate')return task==='import'?importedGeometry(input):inspectGeometry(input);
   if(!sim++)return saved??=simulatePlate(input);
   started.resolve(signal);return gate.promise;
  }});
  const {request,ok,call,read,job,edit}=h;
  const {reportId}=(await job(5,await ok('simulate_plan',request))).result;
  const args={...request,intentId:'compare',compareToReportId:reportId};
  const ticket=await ok('simulate_plan',args);
  const signal=await started.promise;
  if(mode==='machine')h.machine.maxFeed--;
  if(mode==='deadline')h.advance(120000);
  if(mode==='revoke')h.expire();
  if(mode==='cancel')await ok('cancel_job',edit(5,'cancel',{jobId:ticket.jobId}));
  gate.resolve(mode==='forged'?{...saved,complete:true}:saved);
  await new Promise(resolve=>setImmediate(resolve));
  if(mode==='revoke'){
   assert.equal((await call('get_job',read(5,{jobId:ticket.jobId}))).error.code,'REQUEST_EXPIRED');
  }else{
   const info=await job(5,ticket);
   assert.equal(info.state,mode==='machine'?'stale':mode==='cancel'?'cancelled':'failed');
   if(mode==='deadline')assert.equal(info.error.code,'TIME_LIMIT');
   if(mode==='forged')assert.equal(info.error.code,'SIMULATION_FAILED');
   assert.ok(!info.result);
   if(mode!=='machine'){
    assert.equal((await call('simulate_plan',{...args,intentId:'again'})).error.code,'LIMIT_REACHED');
    assert.equal((await ok('get_report',read(5,{reportId,planId:h.planId,section:'summary'}))).reportId,reportId);
   }
  }
  assert.ok(signal.aborted);
  assert.deepEqual(h.current.entries,[]);
 }
});

test('P01 report is private, closed, paged and bound to a single calculation',async()=>{
 const h=await calculatedPilot(),{request,ok,job,call,planId,read,calc}=h;
 for(const extra of [{grid:1},{tolerance:.1},{toolpathIds:['x']},{toolpathIds:['x','x']},{operationIds:[1]}]){
  assert.equal((await call('simulate_plan',{...request,...extra})).error.code,'INVALID_ARGUMENT');
 }
 assert.equal((await call('simulate_plan',{...request,intentId:'reverse',toolpathIds:request.toolpathIds.toReversed()})).error.code,'TOOLPATH_MISMATCH');
 const ticket=await ok('simulate_plan',request);
 assert.deepEqual(await ok('simulate_plan',request),ticket);
 const info=await job(5,ticket);
 assert.equal(info.state,'succeeded',JSON.stringify(info.error));
 const {reportId,complete,nc,pending}=info.result;
 assert.ok(reportId&&!complete&&!nc&&pending.includes('MACHINE_ZERO')&&pending.includes('MISSING_SHANK'));
 const query=read(5,{planId,reportId,section:'regions',limit:2});
 const page=await ok('get_report',query);
 assert.deepEqual([page.total,page.nextOffset,page.items.length],[5,2,2]);
 assert.equal(page.items[0].featureId,h.items[0].featureId);
 assert.equal((await ok('get_report',{...query,offset:4})).nextOffset,null);
 const copy=structuredClone(page);page.items[0].remainingMm3=999;page.pending.length=0;
 assert.deepEqual(await ok('get_report',query),copy);
 for(const section of ['summary','operations','checks','contacts']){
  const result=await ok('get_report',{...query,section});
  assert.doesNotMatch(JSON.stringify(result),/paths"|cadPocket|drillHoles|toolpath"|fileName|mesh"|source"/);
  assert.equal(result.complete,false);
  assert.equal(result.total,{summary:1,operations:2,checks:2,contacts:0}[section]);
 }
 for(const extra of [{offset:-1},{limit:101},{section:'paths'},{raw:true},{offset:6}]){
  assert.equal((await call('get_report',{...query,...extra})).error.code,'INVALID_ARGUMENT');
 }
 const other={...h.context,owner:2};await ok('get_capabilities',negotiate,other);
 assert.equal((await call('get_report',query,other)).error.code,'DRAFT_NOT_FOUND');
 assert.equal((await call('get_report',{...query,reportId:'stale'})).error.code,'REPORT_NOT_FOUND');
 assert.equal((await call('get_report',{...query,expectedRevision:4})).error.code,'REVISION_CONFLICT');
 const recalculated=await job(5,await ok('calculate_operations',{...calc,intentId:'recalculate'}));
 assert.equal(recalculated.state,'succeeded');
 assert.equal((await call('get_report',query)).error.code,'REPORT_NOT_FOUND');
 assert.equal((await call('simulate_plan',{...request,intentId:'stale'})).error.code,'TOOLPATH_MISMATCH');
});

test('Late, cancelled and malformed simulations cannot publish evidence',async()=>{
 for(const mode of ['cancel','machine','revoke','invalid']){
  const started=Promise.withResolvers(),gate=Promise.withResolvers();
  let ack;
  const h=await calculatedPilot({runInput:(task,input,signal)=>{
   if(task!=='simulate')return task==='import'?importedGeometry(input):inspectGeometry(input);
   started.resolve(signal);return gate.promise;
  }}),{request,ok,job,edit}=h;
  const ticket=await ok('simulate_plan',request,{...h.context,onAcknowledgement:f=>{ack=f;}});
  ack(true);
  const signal=await started.promise;
  if(mode==='machine')h.machine.maxFeed--;
  if(mode==='cancel')await ok('cancel_job',edit(5,'cancel',{jobId:ticket.jobId}));
  if(mode==='revoke')h.expire();
  gate.resolve({complete:true,summary:[{name:'confidential.step'}]});
  await new Promise(resolve=>setImmediate(resolve));
  if(mode==='revoke'){
   assert.equal((await h.call('get_job',h.read(5,{jobId:ticket.jobId}))).error.code,'REQUEST_EXPIRED');
  }else{
   const info=await job(5,ticket);
   assert.equal(info.state,mode==='cancel'?'cancelled':mode==='machine'?'stale':'failed');
   assert.ok(!info.result);
  }
  assert.ok(signal.aborted);
 }
});

test('P01 native plan, local acceptance, deterministic simulation, Mach3 and editable OFCAM reopen',async()=>{
 const h=await pilot(),{ok,proposal,items,job,read,commits,reviews}=h;
 for(const {operation,toolId} of proposal.operations){
  const featureId=items.find(f=>f.strategy===operation).featureId;
  const schema=await ok('get_operation_schema',read(4,{operation,toolId,featureId,catalogVersion:proposal.catalogVersion}));
  assert.equal(schema.selectionCount,operation==='drill'?4:1);
 }
 const {calc,commit}=await h.apply();
 assert.equal((await h.call('commit_draft',{...commit,intentId:'tooSoon'})).error.code,'CALCULATION_REQUIRED');
 const work=await job(5,await ok('calculate_operations',calc));
 assert.equal(work.state,'succeeded',JSON.stringify(work.error));
 assert.equal(work.result.operations.length,2);
 assert.ok(work.result.operations.every(row=>row.toolpathId&&row.pathsCount>0));
 assert.deepEqual(h.current.entries,[]);
 const ticket=await ok('commit_draft',commit);
 const result=await job(5,ticket);
 assert.equal(result.state,'succeeded',JSON.stringify(result.error));
 assert.equal(result.result.projectId,'P8');assert.equal(result.result.nc,false);
 assert.deepEqual(await ok('commit_draft',commit),ticket);
 assert.equal(commits.length,1);assert.equal(reviews.length,1);assert.ok(reviews[0].risks.includes('NO_NC_RELEASE'));
 const actual=createProgram(commits[0].entries);
 const reference=calculateReference({model:plate.originalModel,operations:plate.operations});
 assert.deepEqual(actual.paths,reference.paths);
 assert.equal(postReference(actual),postReference(reference));
 const motions=program=>Array.from(simulationMotionSegments(program),({a,b,kind,feed,operationIndex})=>[a,b,kind,feed,operationIndex]);
 assert.deepEqual(motions(actual),motions(reference));
 const reopened=parseProject(serializeProject(commits[0].document));
 assert.ok(reopened.operations.every(entry=>!entry.result));
 assert.deepEqual(reopened.operations.map(e=>e.parameters),plate.operations.map(e=>e.parameters));
 assert.equal(postReference(calculateReference({model:reopened.originalModel,operations:reopened.operations})),postReference(reference));
 assert.equal((await h.call('get_project',read(5,{fields:['operations']}))).error.code,'DRAFT_NOT_FOUND');
});

test('A plan requires all five current native selections, correct order and exact resources',async()=>{
 const {proposal,call,ok,edit,read}=await pilot();
 const [pocket,drill]=proposal.operations;
 const variants=[
  [{catalogVersion:'old'},'RESOURCE_MISMATCH'],
  [{operations:[drill,pocket]},'INVALID_SEQUENCE'],
  [{operations:[pocket,{...drill,selectionRefs:drill.selectionRefs.slice(1)}]},'INVALID_SELECTION'],
  [{operations:[pocket,{...drill,selectionRefs:[...drill.selectionRefs.slice(1),...pocket.selectionRefs]}]},'INVALID_SELECTION'],
  [{operations:[pocket,{...drill,selectionRefs:[...drill.selectionRefs.slice(1),'forged']}]},'INVALID_SELECTION'],
  [{operations:[pocket,{...drill,presetId:pocket.presetId}]},'PRESET_REQUIRED'],
  [{operations:[{...pocket,toolId:drill.toolId},drill]},'TOOL_MISMATCH'],
  [{operations:[{...pocket,parameters:{depth:50}},drill]},'INVALID_ARGUMENT'],
  [{operations:[{...pocket,cadPocket:{}},drill]},'INVALID_ARGUMENT'],
  [{operations:[pocket,{...drill,selectionRefs:drill.selectionRefs.map(()=>drill.selectionRefs[0])}]},'INVALID_ARGUMENT']
 ];
 for(const [i,[extra,code]] of variants.entries()){
  const reply=await call('propose_plan',{...proposal,intentId:'bad'+i,...extra});
  assert.equal(reply.error.code,code);
 }
 const {planId,operationIds}=await ok('propose_plan',proposal);
 const apply=edit(4,'apply',{planId,operationIds});
 assert.equal((await call('apply_plan',apply)).error.code,'VALIDATION_REQUIRED');
 await ok('validate_plan',read(4,{planId}));
 assert.equal((await call('apply_plan',{...apply,intentId:'badOrder',operationIds:operationIds.toReversed()})).error.code,'INVALID_SEQUENCE');
 await ok('propose_plan',{...proposal,intentId:'replace'});
 assert.equal((await call('apply_plan',{...apply,intentId:'oldPlan'})).error.code,'PLAN_NOT_FOUND');
 assert.deepEqual((await ok('get_project',read(4,{fields:['operations']}))).operations,[]);
});

test('Local denial, caller-forged consent, late changes and failed flush never publish. Explicit discard is replayable',async()=>{
 for(const mode of ['deny','stale','failed','discard','busy']){
  const gate=Promise.withResolvers(),seen=Promise.withResolvers();
  const h=await pilot({reviewDraft:(review,signal)=>{seen.resolve(signal);return gate.promise;},
   flushDraft:()=>{if(mode==='stale')h.machine.maxFeed--;return mode!=='failed';}});
  const {commit,calc}=await h.apply(),{ok,job,call,edit,read}=h;
  assert.equal((await job(5,await ok('calculate_operations',calc))).state,'succeeded');
  for(const key of ['approved','accept','path','send','reviewDraft'])
   assert.equal((await call('commit_draft',{...commit,[key]:true})).error.code,'INVALID_ARGUMENT');
  assert.equal((await call('commit_draft',{...commit,intentId:'bad',baseRevision:32})).error.code,'REVISION_CONFLICT');
  const ticket=await ok('commit_draft',commit),signal=await seen.promise;
  assert.deepEqual(await ok('commit_draft',commit),ticket);
  const discard=edit(5,'discard',{baseRevision:31});
  if(mode==='discard')await ok('discard_draft',discard);
  if(mode==='busy')h.current.pendingEdits=true;
  gate.resolve(mode!=='deny');
  const result=await job(5,ticket);
  assert.equal(result.state,mode==='discard'?'cancelled':['stale','busy'].includes(mode)?'stale':'failed');
  if(mode==='deny')assert.equal(result.error.code,'COMMIT_DECLINED');
  assert.ok(signal.aborted);
  assert.deepEqual(h.commits,[]);assert.deepEqual(h.current.entries,[]);
  if(mode==='busy')assert.ok(h.current.pendingEdits);
  if(mode==='deny')assert.ok((await ok('get_project',read(5,{fields:['operations']}))).operations.every(row=>row.calculated));
  assert.ok((await ok('discard_draft',discard)).discarded);
  assert.equal((await call('get_project',read(5,{fields:['operations']}))).error.code,'DRAFT_NOT_FOUND');
 }
});

test('Second worker failure, edit, preemption or negative ACK discards the entire calculated batch',async()=>{
 for(const mode of ['failure','edit','manual','nack']){
  const jobs=createCalculationJobs(),ready=Promise.withResolvers(),gate=Promise.withResolvers();
  let calls=0,ack;
  const h=await pilot({jobs,calculateDraft:async({model,p,context},signal)=>{
   const result=generate(model,p,()=>{},context);
   if(++calls===2){ready.resolve(signal);await gate.promise;if(mode==='failure')result.p.feed++;}
   return {result};
  }});
  const {calc}=await h.apply(),{ok,job,edit,read}=h;
  const ticket=await ok('calculate_operations',calc,{...h.context,onAcknowledgement:fn=>{ack=fn;}});
  assert.equal(calls,0);ack(mode!=='nack');
  if(mode!=='nack'){
   const signal=await ready.promise;
   if(mode==='manual'){jobs.beginWorker().stop();assert.ok(signal.aborted);}
   if(mode==='edit')await ok('set_fixtures',edit(5,'revise',{fixtures:[],frame:'model'}));
   gate.resolve();
  }
  const info=await job(5,ticket);
  assert.equal(info.state,mode==='failure'?'failed':mode==='edit'?'stale':'cancelled');
  assert.ok(!(await ok('get_project',read(mode==='edit'?6:5,{fields:['operations']}))).operations.some(row=>row.calculated));
  assert.equal(h.current.revision,31);
 }
});

test('Only a clean empty XYZ target supports in-place incorporation. Negotiated sessions cannot export or send',async()=>{
 const h=await pilot({},false),{ok,call,job}=h;
 h.current.hasWork=true;
 assert.equal((await call('propose_plan',{...h.proposal,intentId:'busy'})).error.code,'UNSUPPORTED_BASE');
 h.current.hasWork=false;
 const {calc,commit}=await h.apply();
 assert.equal((await job(5,await ok('calculate_operations',calc))).state,'succeeded');
 const value=await job(5,await ok('commit_draft',commit));
 assert.equal(value.result.projectId,'P7');assert.equal(value.result.revision,32);
 assert.equal(h.commits[0].newProject,false);
 assert.equal((await call('export_project',{projectId:'P7'})).error.code,'POLICY_DENIED');
 assert.equal((await call('export_gcode',{projectId:'P7'})).error.code,'NC_ACCESS_DENIED');
 assert.equal((await call('prepare_release',{})).error.code,'INVALID_ARGUMENT');
 for(const name of ['approve_release','send_to_cnc'])assert.equal((await call(name,{})).error.code,'UNKNOWN_TOOL');
});

test('Only the incorporating owner may request a checked P01 review. The live pilot cannot save or downgrade',async()=>{
 let live,attempt=0,local,mode='real';
 const pending=Promise.withResolvers(),started=Promise.withResolvers();
 const records=[],phases=[],visible=Promise.withResolvers();
 const h=await calculatedPilot({
  publishDraft({guard,model,document,entries}){
   guard();
   live={...document,id:'P8',setupId:'S2',activeSetupId:'S2',revision:1,identity:{},model,entries,
    workOffset:'G54',setups:[{id:'S2'}],options:{language:'en'},units:{display:'mm',output:'project'}};
   return {projectId:live.id,setupId:live.setupId,revision:live.revision};
  },
  releaseState:()=>live,
  runInput:async(task,input,signal,phase)=>{
   if(task==='import')return importedGeometry(input);
   if(task==='simulate')return simulatePlate(input);
   if(task!=='release')return inspectGeometry(input);
   attempt++;
   assert.equal(input.source.step,true);
   assert.ok(!input.model.triangles&&!input.live&&!input.signal);
   if(mode==='delayed'){started.resolve(signal);return pending.promise;}
   if(mode==='bad')return {complete:true,report:{matched:false,issues:[{line:5,operationId:1,code:'secret.nc'}]}};
   return verifyLocalPlate(()=>input,(name,n)=>{phase(name,n,5);phases.push(name);});
  },
  reviewRelease:(details,signal)=>{local={details,signal};visible.resolve();return new Promise(resolve=>signal.addEventListener('abort',()=>resolve(null)));},
  recordRelease:row=>records.push(row),
  pickRelease:()=>assert.fail('incomplete physical evidence')
 });
 const {request,ok,job,call,read,edit,planId}=h;
 const {reportId}=(await job(5,await ok('simulate_plan',request))).result;
 const commit=edit(5,'commit',{planId,baseRevision:31});
 const committed=(await job(5,await ok('commit_draft',commit))).result;
 const target={...read(committed.revision),projectId:committed.projectId,setupId:committed.setupId};
 const posts={...target,planId};
 assert.deepEqual((await ok('list_posts',posts)).items.map(p=>p.postId),['mach3']);
 assert.equal((await call('list_posts',{...posts,expectedRevision:2})).error.code,'REVISION_CONFLICT');
 const other={...h.context,owner:4};
 await ok('get_capabilities',negotiate,other);
 assert.equal((await call('list_posts',posts,other)).error.code,'RELEASE_UNAVAILABLE');
 const args={...posts,policyId:commit.policyId,intentId:'release',reportId,postId:'mach3',operationIds:[1,2]};
 for(const extra of [{postId:'linuxcnc'},{program:'M30'},{approved:true},{options:{}},{path:'out'},{token:'t'},{operationIds:[1]}])
  assert.equal((await call('prepare_release',{...args,...extra})).error.code,'INVALID_ARGUMENT');
 for(const [intentId,extra] of [['INVALID_SEQUENCE',{operationIds:[2,1]}],['REPORT_NOT_FOUND',{reportId:'old'}]])
  assert.equal((await call('prepare_release',{...args,intentId,...extra})).error.code,intentId);
 const ticket=await ok('prepare_release',args);
 assert.deepEqual(await ok('prepare_release',args),ticket);
 const poll=jobId=>ok('get_job',{...target,jobId});
 assert.equal((await call('get_job',{...target,jobId:ticket.jobId},other)).error.code,'JOB_NOT_FOUND');
 let info;
 for(let i=0;i<100;i++){
  info=await poll(ticket.jobId);
  if(!['queued','running'].includes(info.state))break;
  await new Promise(resolve=>setTimeout(resolve,2));
 }
 assert.equal(info.state,'succeeded',JSON.stringify(info.error));
 assert.equal(info.result.status,'blocked');
 assert.ok(info.result.releaseId&&info.result.blockers.includes('MACHINE_ZERO')&&info.result.findings.some(f=>f.code==='FINAL_RETURN'));
 assert.equal(info.result.nc,false);
 assert.deepEqual(phases,['checking_motion','posting','replaying','checking_replay']);
 assert.equal(attempt,1);
 await visible.promise;
 assert.equal(local.details.blocked,true);
 assert.match(local.details.program,/M30/);
 assert.doesNotMatch(JSON.stringify(info),/sha256|G21|G90|program|assemblyId|secret|\.tap/i);
 const raw=serializeProject(live),reopened=parseProject(raw);
 assert.ok(reopened.assisted);
 assert.doesNotMatch(raw,/releaseId|sha256|policyId|approved|M30/);
 const book=createConfigurationBook(reopened);
 assert.ok(book.assisted);
 const clone=changeConfiguration(book,{action:'duplicate',id:book.activeId,name:'copy'},{document:reopened},null,'A');
 const multi=serializeProject(configurationDocument(clone.next,clone.state));
 const imported=readConfigurationImport(multi,'A');
 assert.ok(imported.items.every(i=>i.state.assisted));
 for(const options of [{},{preview:true},{setupIds:['S2']},{mode:'manual'}])
  await assert.rejects(stageLocalOutput(()=>live,options),{code:'NC_ACCESS_DENIED'});
 assert.throws(()=>localOutputReference(live,{},50000),{code:'NC_ACCESS_DENIED'});
 mode='bad';
 const bad=await ok('prepare_release',{...args,intentId:'bad'});
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal((await poll(bad.jobId)).state,'failed');
 mode='delayed';
 const late=await ok('prepare_release',{...args,intentId:'delay'});
 const abort=await started.promise;
 await ok('cancel_job',{...target,jobId:late.jobId,policyId:commit.policyId,intentId:'cancel'});
 assert.equal(abort.aborted,true);
 pending.resolve({text:'secret',complete:true});
 assert.equal((await poll(late.jobId)).state,'cancelled');
 live.options.outputUnit='in';
 assert.equal((await poll(ticket.jobId)).result.status,'revoked');
 assert.ok(local.signal.aborted);
 assert.equal(records.at(-1).status,'revoked');
 assert.equal((await call('prepare_release',{...args,intentId:'new'})).error.code,'REVISION_CONFLICT');
});
