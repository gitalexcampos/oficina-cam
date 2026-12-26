import test from 'node:test';
import assert from 'node:assert/strict';
import {createProjectAccess} from '../../../src/application/project-access.js';
import {serializeProject,parseProject,loadConfigurationState,PROJECT_MAX_BYTES} from '../../../src/projects/project.js';
import {compressProjectText} from '../../../src/projects/project-compression.js';
import {photoBlock} from '../../../src/images/photo-vcarve.js';
import {genericProfile,getProfile} from '../../../src/postprocessors/custom-profiles.js';

const target={projectId:'tab-1',setupId:crypto.randomUUID(),expectedRevision:3};
function harness(){
 const model=photoBlock(40,25,7);
 const doc={name:'Plate',modelName:'Plate.stl',originalModel:model,rotation:[0,0,0],setup:{marginX:2},
  draft:{parameters:{operation:'parallel'},toolNumber:2},operations:[],tools:[]};
 const state={...doc,id:target.projectId,setupId:target.setupId,revision:3,identity:{},model,entries:[]};
 let captures=0;
 const ports={state:id=>id===state.id?state:null,projectDocument:()=>{captures++;return doc;}};
 function access(scope,valid=()=>true,caller='connector',action='preview'){
  return createProjectAccess(ports,{caller,action,grant:r=>
   r.caller==='connector'&&r.action==='preview'&&r.scope===scope?valid:null});
 }
 return {doc,ports,state,access,captures:()=>captures};
}
test('The host grants each effect separately, for one caller and action',async()=>{
 const h=harness(),raw=serializeProject(h.doc);
 const denied={code:'PROJECT_ACCESS_DENIED'};
 for(const service of [createProjectAccess(h.ports),h.access('project.read',undefined,'mcp'),h.access('project.read',undefined,'connector','planner')]){
  assert.throws(()=>service.summary(target),denied);
  await assert.rejects(service.copy({...target,caller:'connector',approved:true,scope:'project.read'}),denied);
  assert.throws(()=>service.validateOpen(raw),denied);
 }
 const summary=h.access('project.summary'),reader=h.access('project.read'),incoming=h.access('project.open');
 assert.equal(summary.summary(target).model.triangleCount,12);
 await assert.rejects(summary.copy(target),denied);
 assert.throws(()=>summary.validateOpen(raw),denied);
 assert.throws(()=>reader.validateOpen(raw),denied);
 await assert.rejects(incoming.copy(target),denied);
 assert.equal(h.captures(),0);
 const copy=await reader.copy(target);
 assert.equal(copy.text,raw);
 assert.deepEqual(incoming.validateOpen(copy.text),{name:'Plate',operations:0,setups:1});
 assert.equal(h.captures(),1);
});

test('A read grant cannot follow a replaced tab, model, setup, revision or revoked caller',async()=>{
 const h=harness();let allowed=true;
 const reader=h.access('project.read',()=>allowed);
 const copy=await reader.copy(target);
 allowed=false;
 assert.throws(copy.recheck,{code:'PROJECT_ACCESS_DENIED'});
 allowed=true;
 for(const [key,value,code] of [
  ['identity',{},'REVISION_CONFLICT'],['originalModel',structuredClone(h.state.originalModel),'REVISION_CONFLICT'],
  ['setupId','new','SETUP_NOT_FOUND'],['activeSetupId','new','REVISION_CONFLICT'],['revision',4,'REVISION_CONFLICT'],
  ['stockStamp','new upstream result','REVISION_CONFLICT'],['documentGeneration',2,'REVISION_CONFLICT'],
  ['pendingEdits',true,'APP_BUSY'],['projectPending',true,'APP_BUSY']
 ]){
  const before=h.state[key];h.state[key]=value;
  assert.throws(copy.recheck,{code},key);
  h.state[key]=before;
  assert.doesNotThrow(copy.recheck,key);
 }
 await assert.rejects(reader.copy({...target,expectedRevision:0}),{code:'REVISION_CONFLICT'});
 await assert.rejects(reader.copy({...target,setupId:'unknown'}),{code:'SETUP_NOT_FOUND'});
 assert.equal(h.captures(),1);
});

test('External validation checks all setups, references and versions without opening or registering posts',()=>{
 const h=harness(),access=h.access('project.open'),before=structuredClone(h.state);
 const doc={...h.doc,activeConfigurationId:target.setupId,configurations:[
  {id:target.setupId,name:'A',state:h.doc},{id:crypto.randomUUID(),name:'B',state:h.doc}]};
 const raw=serializeProject(doc),input=JSON.parse(raw);
 assert.equal(access.validateOpen(raw).setups,2);
 const id='custom-'+'b'.repeat(32),custom={...input.configurations[1].state,postProcessor:id,postProfile:{...genericProfile(),id}};
 const invalid={code:'INVALID_PROJECT'};
 for(const value of [null,'{','{}',JSON.stringify({...input,version:500}),JSON.stringify({...input,activeConfigurationId:'bad'}),
  JSON.stringify({...input,configurationAssets:[]})])assert.throws(()=>access.validateOpen(value),invalid);
 input.version=35;
 input.configurations[1].state={packedState:compressProjectText(JSON.stringify(custom))};
 assert.throws(()=>access.validateOpen(JSON.stringify(input)),invalid);
 const deferred=parseProject(JSON.stringify(input),{lazyConfigurations:true}).configurations[1];
 assert.throws(()=>loadConfigurationState(deferred.state,{externalTransfer:true}),{code:'NC_ACCESS_DENIED'});
 assert.throws(()=>getProfile(id));
 assert.deepEqual(h.state,before);assert.equal(h.captures(),0);
});

test('UTF-8 and restored configuration budgets include the outer document',()=>{
 const h=harness(),access=h.access('project.open'),raw=serializeProject(h.doc);
 const atLimit=raw.padEnd(PROJECT_MAX_BYTES,' ');
 assert.equal(access.validateOpen(atLimit).name,'Plate');
 assert.throws(()=>access.validateOpen(atLimit.slice(0,-1)+'ç'),{code:'INVALID_PROJECT'});
 const doc=JSON.parse(serializeProject({...h.doc,activeConfigurationId:target.setupId,
  configurations:[{id:target.setupId,name:'A',state:h.doc},{id:crypto.randomUUID(),name:'B',state:h.doc}]}));
 doc.version=35;
 // Each declaration fits alone. Their sum plus the envelope must be
 // rejected before trying to decode even the first malformed stream.
 for(const row of doc.configurations)row.state={packedState:{...compressProjectText('{}'),bytes:PROJECT_MAX_BYTES/2}};
 const packed=JSON.stringify(doc);
 assert.throws(()=>parseProject(packed,{externalTransfer:true}),/limite de memória/);
 assert.throws(()=>access.validateOpen(packed),{code:'INVALID_PROJECT'});
});
