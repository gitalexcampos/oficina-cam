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
import {plateProject} from '../../helpers/cam-reference.mjs';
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
function harness(options={}){
 let now=1000,serial=0,picks=0;
 const current={...plate,source:null,id:'P7',revision:31,identity:{},setupId:'S1',activeSetupId:'S1',active:true,
  workOffset:'G54',machine:defaultProjectMachine(),entries:[],fixtures:[],model:plate.originalModel};
 const machine={id:profile.machineId,...defaultProjectMachine()};
 const ports={busy:()=>null,state:()=>current,libraries:()=>({machines:[machine]}),
  pickModel:async()=>{picks++;return {file,profile};},
  importCAD:async buffer=>occt.ReadStepFile(new Uint8Array(buffer),{linearUnit:'millimeter',linearDeflectionType:'absolute_value',linearDeflection:.05,angularDeflection:.25}),
  runInput:async(task,input)=>task==='import'?importedGeometry(input):inspectGeometry(input),...options};
 const config={now:()=>now,uuid:()=>'id-'+(++serial)};
 const app=createMCPApplication(ports,config),context=origin();
 const call=async(name,args,c=context)=>{
  const response=await app.call(name,args,c);
  assert.doesNotMatch(JSON.stringify(response),/confidential|ISO-10303|dataBase64|bytesBase64|triangles"|M30|source\.step|[A-Z]:\\\\/);
  return response.structuredContent;
 };
 const ok=async(...args)=>{const value=await call(...args);assert.ok(!value.error||value.jobId,JSON.stringify(value.error));return value;};
 async function begin(){
  const capability=await ok('get_capabilities',negotiate);
  const first={...base,policyId:capability.policyId,intentId:'start',newProject:true};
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
 return {ports,context,config,current,machine,call,ok,begin,expire:()=>{now=810000;},picks:()=>picks};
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

test('Version, session, policy, replay and target checks precede mutation. No legacy fallback or forged approval',async()=>{
 const h=harness(),{call,context}=h;
 assert.equal((await call('get_capabilities',{...negotiate,contractVersion:3})).error.code,'UNSUPPORTED_VERSION');
 assert.equal((await call('get_capabilities',negotiate,{...context,owner:undefined})).error.code,'REQUEST_EXPIRED');
 const {edit,read}=await h.begin();
 const editArgs=edit(0,'new',importing);
 for(const extra of [{approved:true},{role:'editor'},{path:'C:/part.step'},{bytesBase64:'abc'},{owner:1},{sourceRef:'C:/part.step'}])
  assert.equal((await call('import_model',{...editArgs,...extra})).error.code,'INVALID_ARGUMENT');
 for(const c of [{...context,session:{}},{...context,owner:2},{...context,generation:3},{...context,allowChanges:false}])
  assert.equal((await call('import_model',editArgs,c)).error.code,'NEGOTIATION_REQUIRED');
 assert.equal((await call('import_model',{...editArgs,policyId:'guess'})).error.code,'POLICY_DENIED');
 assert.equal((await call('update_setup',{projectId:'P7',expectedRevision:31,setup:{marginX:1}})).error.code,'POLICY_DENIED');
 const other={...context,owner:2};await call('get_capabilities',negotiate,other);
 assert.equal((await call('get_project',read(0,{fields:['setup']}),other)).error.code,'DRAFT_NOT_FOUND');
 assert.equal((await call('get_project',read(0,{fields:['model'],setupId:'S2'}))).error.code,'DRAFT_NOT_FOUND');
 assert.equal(h.picks(),0);
 h.expire();assert.equal((await call('import_model',editArgs)).error.code,'REQUEST_EXPIRED');
});

test('Worker ACK, cross-owner cancellation, deadline, late completion and stale base never publish',async()=>{
 for(const mode of ['cancel','stale','revoke','nack']){
  let resolve,ack,signal;
  const ctl=new AbortController(),h=harness({pickModel:args=>{signal=args.signal;return new Promise(r=>{resolve=r;});}});
  h.context.signal=ctl.signal;
  const {edit,read,job}=await h.begin();
  const pending=await h.ok('import_model',edit(0,'load',importing),{...h.context,onAcknowledgement:f=>{ack=f;}});
  assert.equal(pending.state,'queued');assert.equal(resolve,undefined);
  ack(mode!=='nack');
  if(mode==='nack'){assert.equal((await job(0,pending)).state,'cancelled');continue;}
  const target={jobId:pending.jobId};
  assert.equal((await h.ok('get_job',read(0,target))).progress.phase,'local-consent');
  const other={...h.context,owner:2};await h.ok('get_capabilities',negotiate,other);
  assert.equal((await h.call('get_job',read(0,target),other)).error.code,'JOB_NOT_FOUND');
  assert.equal((await h.call('cancel_job',edit(0,'stop',target),other)).error.code,'POLICY_DENIED');
  if(mode==='stale')h.current.revision++;
  else if(mode==='revoke')ctl.abort();
  else assert.equal((await h.ok('cancel_job',edit(0,'stop',target))).state,'cancelled');
  resolve({file,profile});
  if(mode==='revoke')assert.equal((await h.call('get_job',read(0,target))).error.code,'REQUEST_EXPIRED');
  else assert.equal((await job(0,pending)).state,mode==='cancel'?'cancelled':'stale');
  assert.equal(signal.aborted,true);
  if(mode==='cancel')assert.equal((await h.ok('get_project',read(0,{fields:['model']}))).model,null);
  assert.equal(h.current.source,null);
 }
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
 const h=harness(),{ok,call}=h;
 const limited={...h.context,allowChanges:false,owner:15};
 const cap=await ok('get_capabilities',negotiate,limited);
 assert.equal(cap.scope,'read');assert.equal(cap.permissions.draft,false);
 assert.equal((await call('begin_draft',{...base,policyId:cap.policyId,intentId:'unapproved'},limited)).error.code,'POLICY_DENIED');
 const summary=await ok('get_project',{...base,fields:['model']},limited);
 assert.equal(summary.model.sourceKind,'example');
 assert.ok(!('setup' in summary));summary.model.size[0]=666;
 assert.equal(h.current.model.size[0],80);
 const {edit,job}=await h.begin();
 await job(0,await ok('import_model',edit(0,'load',importing)));
 const invalid={type:'box',id:'F1',x:0,y:0,z:0,height:10,clearance:2};
 assert.equal((await call('set_fixtures',edit(1,'box',{frame:'model',fixtures:[invalid]}))).error.code,'FIXTURE_INCOMPLETE');
 assert.equal((await call('set_fixtures',edit(1,'forge',{frame:'model',fixtures:[{...invalid,confirmed:true}]}))).error.code,'INVALID_ARGUMENT');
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
