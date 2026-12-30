import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createMCPApplication,describeMCPProject,prepareLocalProgram} from '../../../src/desktop/mcp-app.js';
import {MCP_TOOLS,MCP_STRATEGIES,mcpOperationSchema,validateMCPInput} from '../../../src/desktop/mcp-schema.js';
import {genericProfile,customRevision} from '../../../src/postprocessors/custom-profiles.js';
import {normalize,parseSTL,rotateModel,generate} from '../../../src/cam/engine.js';
import {parseProject,serializeProject} from '../../../src/projects/project.js';
import {defaultDrillingTools,defaultLibraryTools} from '../../../src/tools/tool-library.js';
import {defaultPresetForTool,presetProposal} from '../../../src/tools/preset-library.js';
import {defaultMachineProfile} from '../../../src/machines/machine-profile.js';
import {createProgram,programGcode} from '../../../src/postprocessors/program.js';

// The native tools/list catalog and renderer validation must have one contract.
const catalog=JSON.parse(await readFile(new URL('../../../src/desktop/mcp-tools.json',import.meta.url),'utf8'));
assert.deepEqual(catalog.tools,MCP_TOOLS);
assert.equal(new Set(MCP_TOOLS.map(tool=>tool.name)).size,MCP_TOOLS.length);
for(const tool of MCP_TOOLS){assert.equal(tool.inputSchema.additionalProperties,false);assert.equal(tool.annotations.openWorldHint,false);}
for(const strategy of MCP_STRATEGIES){assert.equal(mcpOperationSchema(strategy).additionalProperties,false);assert.throws(()=>validateMCPInput({operation:strategy},mcpOperationSchema(strategy)),/unsupported field/);}
for(const strategy of MCP_STRATEGIES){validateMCPInput({taperAngle:45},mcpOperationSchema(strategy));assert.throws(()=>validateMCPInput({taperAngle:45.001},mcpOperationSchema(strategy)),/outside allowed range/);}
for(const bad of [{diameter:NaN},{diameter:Infinity},{flutes:1.5},{diameter:'4'},{step:-1},{feed:0},{areaFaces:[0,0]},JSON.parse('{"__proto__":{}}')])assert.throws(()=>validateMCPInput(bad,mcpOperationSchema('parallel')));
assert.throws(()=>validateMCPInput(Object.create({feed:100}),mcpOperationSchema('parallel')),/plain object/);

const model=normalize([[0,0,2,12,0,2,12,8,2],[0,0,2,12,8,2,0,8,2],[0,0,0,12,8,0,12,0,0],[0,0,0,0,8,0,12,8,0]]);
const setup={marginX:0,marginY:0,top:0,bottomMargin:0,originRef:'stock',originPoint:0,originZ:'stock-top',originAxis:'x+',originX:0,originY:0,originZValue:0};
const defaults={...setup,operation:'parallel',pathControl:'continuous',tool:'ball',diameter:4,flute:12,flutes:2,reach:40,step:1,resolution:1,feed:1800,plunge:300,rpm:15000,safe:5,depth:1,allowance:0,direction:'x',meshMode:'adaptive',meshTolerance:.05,limitTopRef:'stock-top',limitTopOffset:0,limitBottomRef:'model-bottom',limitBottomOffset:0,areaMode:'stock',areaFaces:[],adaptiveLoad:1,adaptiveFineStep:0,adaptiveHelixDiameter:2,adaptiveRampAngle:2};
const readContext={session:{},generation:1,allowChanges:false,isCurrent:()=>true,confirmProjectCopy:()=>true};
const writeContext={...readContext,allowChanges:true};
function deferred(){let resolve,reject;const promise=new Promise((yes,no)=>{resolve=yes;reject=no;});return {promise,resolve,reject};}
function harness(){
 let active='p1',serial=0,clock=1000,busyReason=null,createdPause=null;
 const states=new Map(),calls=[],runs=[],tools=defaultLibraryTools(),presets=tools.map(tool=>defaultPresetForTool(tool,'softwood')),machines=[{id:'machine-1',...defaultMachineProfile()}];
 function make(id,name=id){return {id,setupId:id,revision:0,active:id===active,name,modelName:'small.stl',model:structuredClone(model),originalModel:structuredClone(model),rotation:[0,0,0],setup:{...setup},defaults:{...defaults},machine:{...machines[0]},source:null,entries:[],nextOperationId:1,pendingEdits:false,simulation:null};}
 states.set('p1',make('p1','Peça ç 🛠'));states.set('p2',make('p2','Other project'));
 const state=id=>states.get(id),current=()=>state(active),bump=()=>current().revision++;
 const ports={state,activeProjectId:()=>active,projects:()=>[...states.values()].map(({id,revision,active,name})=>({projectId:id,revision,active,name})),libraries:()=>({tools,presets,machines}),busy:()=>busyReason,
  async newProject(name,isCurrent){if(createdPause)await createdPause.promise;if(!isCurrent())return false;for(const s of states.values())s.active=false;active='p'+(states.size+1);states.set(active,make(active,name));calls.push('new');return true;},
  async activate(id,isCurrent){if(!isCurrent())return false;for(const s of states.values())s.active=s.id===id;active=id;calls.push('activate');return true;},
  commitOperations(entries){calls.push('operations');current().entries=entries;current().nextOperationId=Math.max(0,...entries.map(entry=>entry.id))+1;bump();},
  commitSelection(ids){calls.push('selection');current().entries=current().entries.map(entry=>({...entry,selected:ids.includes(entry.id)}));bump();},
  commitSetup(change){calls.push('setup');Object.assign(current(),change);bump();},
  importModel(next,name,bytes,replacing){calls.push(['import',name,bytes,replacing]);Object.assign(current(),{model:next,originalModel:next,modelName:name,source:{name},rotation:[0,0,0]});bump();},
  calculate(operationId,control){
   const done=deferred(),s=current(),entry=s.entries[0];
   const ticket={projectId:s.id,setupId:s.setupId,expectedRevision:s.revision,draftId:'proposal',draftRevision:0};
   control.bind(ticket);
   const run={operationId,report:control.report,completion:done.promise,
    cancel(){this.cancelled=true;done.resolve();},
    resolve(){
     control.report(entry.id,1);control.record(entry.id,{});
     control.publish({...ticket,draftRevision:1,operations:[{id:entry.id,calculated:true}]},()=>++s.revision);
     done.resolve();
    },reject:done.reject};
   runs.push(run);calls.push('calculate');return run;
  },
  projectDocument(id){
   calls.push('export');const s=state(id);
   return {...s,draft:{parameters:defaults,toolNumber:2},operations:s.entries,tools:[]};
  },
  captureView:()=> 'data:image/png;base64,aGVsbG8=',setView(view){current().view=view;calls.push('view');},simulation(open,play){current().simulation=open?{playing:play}:null;calls.push('simulation');}
 };
 const app=createMCPApplication(ports,{uuid:()=>`test-${++serial}`,now:()=>clock});
 return {app,states,state,current,calls,runs,tools,presets,machines,ports,target:()=>({projectId:active,expectedRevision:current().revision}),setBusy(value){busyReason=value;},pauseCreate(){createdPause=deferred();return createdPause;},advance(ms){clock+=ms;},call:(name,args={},context=writeContext)=>app.call(name,args,context)};
}
{
 const h=harness(),client={...writeContext,owner:7,sessionExpiresAt:99999,signal:new AbortController().signal};
 const query=(name,args={})=>h.call(name,args,client).then(success);
 assert.equal((await query('get_capabilities')).liveWrite,true);
 assert.equal((await query('get_capabilities',{contractVersion:2,scope:'prepare'})).permissions.liveWrite,false);
 assert.ok((await query('get_libraries',{kind:'tools'})).tools.total);
 assert.equal((await query('get_operation_schema',{operation:'parallel'})).operation,'parallel');
 await query('create_project',{name:'Atlas'});
 assert.equal(h.current().name,'Atlas');
 error(await h.call('create_project',{name:'Denied'},readContext),'READ_ONLY');
}
{
 const h=harness();
 h.tools.push(...defaultDrillingTools());
 const blank={width:80,height:50,thickness:10,pockets:[{x:40,y:25,width:40,height:22,depth:4,radius:4}],
  holes:[10,70].flatMap(x=>[10,40].map(y=>({x,y,diameter:6})))};
 const query=(name,args={})=>h.call(name,{...h.target(),...args}).then(success);
 await query('receive_model',{format:'blank',name:'Atlas',blank});
 const features=await query('list_machining_features');
 assert.equal(features.openings.length,5);
 assert.equal(features.openings.filter(x=>x.estimatedDiameter).length,4);
 const settings={limitBottomRef:'custom',limitBottomOffset:-4,cavitySeeds:[{x:40,y:25}],step:1,depth:2,allowance:0};
 await query('add_operation',{operation:'contours2d',toolId:'default-flat-4-15',parameters:{...settings,contourMultiLayer:true}});
 await query('add_operation',{operation:'drill',toolId:'default-hss-drill-6-57',
  parameters:{centers:blank.holes.map(({x,y})=>({x,y})),limitBottomRef:'custom',limitBottomOffset:-10,
   drillCycle:'peck',drillPeck:4,feed:180,plunge:180,rpm:3800}});
 const [rough,drill]=h.current().entries;
 assert.equal(rough.parameters.areaCavities.length,1);
 assert.equal(drill.parameters.drillHoles.length,4);
 for(const e of [rough,drill]){
  const result=generate(h.current().model,e.parameters);
  assert.ok(result.paths.length);
 }
 await query('add_operation',{operation:'adaptive2d',toolId:'default-flat-4-15',parameters:{...settings,adaptiveLoad:1}});
 assert.equal(h.current().entries.at(-1).parameters.operation,'adaptive2d');
}
function success(result){assert.notEqual(result.isError,true,JSON.stringify(result.structuredContent));return result.structuredContent;}
function error(result,code){assert.equal(result.isError,true,JSON.stringify(result));assert.equal(result.structuredContent.error.code,code);return result.structuredContent.error;}
async function add(h,operation='parallel',extra={}){return success(await h.call('add_operation',{...h.target(),operation,...extra}));}
async function readAll(h,artifactId,length=4){let offset=0,text='';for(let i=0;i<10000;i++){const chunk=success(await h.call('read_artifact',{artifactId,offset,length},readContext));text+=chunk.text;if(chunk.eof)return text;assert.ok(chunk.nextOffset>offset,'UTF-8 chunks must always progress');offset=chunk.nextOffset;}throw Error('Artifact did not terminate.');}

// Permission, active-tab and revision checks happen before any mutating port.
{
 const h=harness(),before=structuredClone([...h.states]);
 assert.equal(success(await h.call('get_status',{},readContext)).softwareOnly,true);
 assert.equal(success(await h.call('list_projects',{},readContext)).projects.length,2);
 assert.equal(success(await h.call('get_project',{projectId:'p2'},readContext)).active,false);
 error(await h.call('add_operation',{...h.target(),operation:'parallel'},readContext),'READ_ONLY');
 error(await h.call('add_operation',{...h.target(),expectedRevision:99,operation:'parallel'}),'REVISION_CONFLICT');
 error(await h.call('add_operation',{projectId:'p2',expectedRevision:0,operation:'parallel'}),'PROJECT_NOT_ACTIVE');
 error(await h.call('get_project',{projectId:'missing'}),'PROJECT_NOT_FOUND');
 error(await h.call('run_shell',{command:'noop'}),'UNKNOWN_TOOL');
 error(await h.call('get_status',{unexpected:true}),'INVALID_ARGUMENT');
 error(await h.call('update_setup',{...h.target(),setup:{top:'1'}}),'INVALID_ARGUMENT');
 h.setBusy('Manual calculation in progress');error(await h.call('add_operation',{...h.target(),operation:'parallel'}),'APP_BUSY');h.setBusy(null);
 assert.deepEqual([...h.states],before);assert.deepEqual(h.calls,[]);
 success(await h.call('activate_project',{projectId:'p2',expectedRevision:0}));assert.equal(h.current().id,'p2');
}

// Defaults and operation-specific presets use the same public CAM validators.
{
 const h=harness(),libraryBefore=structuredClone({tools:h.tools,presets:h.presets});
 for(const strategy of MCP_STRATEGIES){
  const schema=success(await h.call('get_operation_schema',{operation:strategy},readContext));
  const expected=strategy==='parallel'?h.tools[1]:h.tools[0];assert.equal(schema.defaultToolNumber,expected.toolNumber);assert.equal(schema.defaultToolId,expected.id);
  validateMCPInput(schema.defaults,schema.parameters,'returned defaults');
  for(const key of ['operation','libraryToolId','geometry','marginX','originRef','pathControl','meshMode'])assert.equal(Object.hasOwn(schema.defaults,key),false,'discovery must not mix internal/setup keys with operation parameters');
  assert.equal(schema.defaults.feedPerTooth,undefined);assert.equal(schema.defaults.cuttingSpeed,undefined,'derived aliases must not conflict with feed/rpm on replay');
  // Clients can replay the complete published defaults without knowing which
  // internal project fields to remove. Identity is passed separately.
  const added=await add(h,strategy,{toolId:schema.defaultToolId,toolNumber:schema.defaultToolNumber,parameters:schema.defaults}),entry=h.current().entries.find(item=>item.id===added.operationId);
  assert.equal(entry.parameters.libraryToolId,expected.id);assert.equal(entry.parameters.tool,expected.tool);assert.equal(entry.toolNumber,expected.toolNumber);
  assert.equal(entry.parameters.pathControl,'continuous');assert.equal(entry.parameters.meshMode,'adaptive');assert.equal(entry.result,null);
  assert.equal(entry.parameters.allowance,['parallel','contours2d','profile2d','face'].includes(strategy)?0:.4);
 }
 const t3=h.tools[2],preset=h.presets[2];preset.operations.parallel={stepPercent:10,depthPercent:100,feed:1234,plunge:222,rpm:17000};
 const created=await add(h,'parallel',{toolId:t3.id,presetMaterial:'softwood',parameters:{feed:1400}}),entry=h.current().entries.find(item=>item.id===created.operationId),p=entry.parameters;
 const expected=presetProposal(preset,{...defaults,operation:'parallel',...t3,libraryToolId:t3.id},{tools:h.tools}).changes;
 for(const key of ['step','plunge','rpm'])assert.equal(p[key],expected[key]);
 assert.equal(p.feed,1400,'explicit parameters override only the selected strategy preset');assert.equal(p.tool,'tapered-ball');assert.equal(entry.toolNumber,3);
 assert.deepEqual(h.tools,libraryBefore.tools,'applying a library tool cannot edit its registration');
 const prior=h.current().entries[0],oldType=prior.parameters.operation;
 success(await h.call('update_operation',{...h.target(),operationId:prior.id,name:'Renamed',parameters:{feed:1600}}));
 assert.equal(h.current().entries[0].parameters.operation,oldType);
 const snapshot=structuredClone(h.current()),count=h.calls.length;
 error(await h.call('update_operation',{...h.target(),operationId:prior.id,operation:'parallel'}),'INVALID_ARGUMENT');
 error(await h.call('update_operation',{...h.target(),operationId:prior.id,parameters:{operation:'parallel'}}),'INVALID_ARGUMENT');
 error(await h.call('update_operation',{...h.target(),operationId:prior.id,parameters:{parallelAngle:45}}),'INVALID_ARGUMENT');
 error(await h.call('add_operation',{...h.target(),operation:'parallel',toolId:'absent'}),'TOOL_NOT_FOUND');
 error(await h.call('add_operation',{...h.target(),operation:'parallel',presetMaterial:'custom-missing'}),'PRESET_NOT_FOUND');
 error(await h.call('add_operation',{...h.target(),operation:'rough',parameters:{depth:100}}),'INVALID_ARGUMENT');
 error(await h.call('add_operation',{...h.target(),operation:'parallel',parameters:{step:99}}),'INVALID_ARGUMENT');
 error(await h.call('add_operation',{...h.target(),operation:'parallel',parameters:{feed:100,feedPerTooth:.1}}),'INVALID_ARGUMENT');
 error(await h.call('add_operation',{...h.target(),operation:'parallel',parameters:{rpm:1000,cuttingSpeed:100}}),'INVALID_ARGUMENT');
 error(await h.call('add_operation',{...h.target(),operation:'parallel',parameters:{areaMode:'faces',areaFaces:[]}}),'GEOMETRY_REQUIRED');
 assert.deepEqual(h.current(),snapshot,'invalid candidate changes are atomic');assert.equal(h.calls.length,count);
 const libs=success(await h.call('get_libraries',{kind:'tools',offset:1,limit:1},readContext));assert.equal(libs.tools.total,3);assert.equal(libs.tools.items[0].id,h.tools[1].id);assert.equal(libs.presets,undefined);libs.tools.items[0].feed=1;assert.notEqual(h.tools[1].feed,1);
}

// Linked cutting parameters preserve chip load exactly as in manual editing.
{
 const h=harness(),{operationId}=await add(h),entry=()=>h.current().entries[0];
 success(await h.call('update_operation',{...h.target(),operationId,parameters:{feedPerTooth:.04}}));assert.equal(entry().parameters.feed,1200);
 success(await h.call('update_operation',{...h.target(),operationId,parameters:{rpm:10000,flutes:3}}));assert.equal(entry().parameters.feed,1200);
 success(await h.call('update_operation',{...h.target(),operationId,parameters:{cuttingSpeed:Math.PI*4*5000/1000}}));assert.ok(Math.abs(entry().parameters.rpm-5000)<1e-9);assert.ok(Math.abs(entry().parameters.feed-600)<1e-9);
 assert.equal(entry().parameters.feedPerTooth,undefined);assert.equal(entry().parameters.cuttingSpeed,undefined);
}

// An MCP ramp edit reuses the selected contour, resets the path and keeps the tool's plunge separate.
{
 const h=harness(),{operationId}=await add(h,'profile2d',{parameters:{plunge:250}});
 const entry=()=>h.current().entries[0];
 assert.equal(entry().parameters.profilePassMode,'multiple');
 assert.equal(entry().parameters.profileRampFeed,undefined);
 Object.assign(entry().parameters,{areaMode:'faces',areaFaces:[0,1]});
 entry().result={paths:[[[0,0,0],[1,1,0]]]};
 const update=parameters=>h.call('update_operation',{...h.target(),operationId,parameters});
 success(await update({profilePassMode:'continuous',plunge:220}));
 assert.equal(entry().result,null);
 assert.equal(entry().parameters.areaMode,'faces');
 assert.deepEqual(entry().parameters.areaFaces,[0,1]);
 assert.equal(entry().parameters.profileRampStep,.5);
 assert.equal(entry().parameters.profileFinishTurns,1);
 assert.equal(entry().parameters.profileRampFeed,220);
 const params={profileRampFeed:730,profileRampStep:.2,profileFinishTurns:2,profileRampAngle:1.4};
 success(await update(params));
 for(const [key,value] of Object.entries(params))assert.equal(entry().parameters[key],value);
 assert.equal(entry().parameters.plunge,220);
 const before=structuredClone(entry());
 for(const invalid of [{profileRampStep:0},{profileRampFeed:0},{profileFinishTurns:1.5},{profileFinishTurns:0},{profileFinishTurns:11}])error(await update(invalid),'INVALID_ARGUMENT');
 assert.deepEqual(entry(),before);
 const selected=await add(h,'profile2d',{parameters:{profilePassMode:'continuous',areaMode:'faces',areaFaces:[0,1]}});
 const created=h.current().entries.find(e=>e.id===selected.operationId);
 assert.equal(created.parameters.areaMode,'faces');
 assert.deepEqual(created.parameters.areaFaces,[0,1]);
}

// Revocation fences both synchronous validation and deferred tab creation.
{
 const h=harness();error(await h.call('add_operation',{...h.target(),operation:'parallel'},{allowChanges:true,isCurrent:()=>false}),'REQUEST_EXPIRED');assert.equal(h.calls.length,0);
 let checks=0;error(await h.call('add_operation',{...h.target(),operation:'parallel'},{allowChanges:true,isCurrent:()=>++checks<3}),'REQUEST_EXPIRED');assert.equal(h.current().entries.length,0);
 const pause=h.pauseCreate();let current=true;const creating=h.call('create_project',{name:'Deferred'},{allowChanges:true,isCurrent:()=>current});
 error(await h.call('add_operation',{...h.target(),operation:'parallel'}),'APP_BUSY');assert.equal(success(await h.call('get_status',{},readContext)).ready,true,'read-only access remains available during a deferred mutation');
 current=false;pause.resolve();error(await creating,'REQUEST_EXPIRED');assert.equal(h.states.size,2);assert.equal(h.calls.length,0);
 success(await h.call('create_project',{name:'New project'}));assert.equal(h.states.size,3);assert.equal(h.current().name,'New project');
}

// Real ports can perform expensive prevalidation; receive a final lease fence.
{
 const h=harness();let current=true,guard;
 h.ports.commitOperations=(entries,isCurrent)=>{current=false;guard=isCurrent;};
 error(await h.call('add_operation',{...h.target(),operation:'parallel'},{allowChanges:true,isCurrent:()=>current}),'REQUEST_EXPIRED');
 assert.equal(typeof guard,'function');assert.equal(guard(),false);assert.equal(h.current().entries.length,0);
 const stl='solid small\nfacet normal 0 0 1\nouter loop\nvertex 0 0 0\nvertex 4 0 0\nvertex 0 4 1\nendloop\nendfacet\nendsolid small';
 current=true;guard=null;h.ports.importModel=(model,name,size,replacing,isCurrent)=>{current=false;guard=isCurrent;};
 error(await h.call('import_stl',{...h.target(),name:'small.stl',dataBase64:Buffer.from(stl).toString('base64')},{allowChanges:true,isCurrent:()=>current}),'REQUEST_EXPIRED');
 assert.equal(typeof guard,'function');assert.equal(guard(),false);assert.equal(h.current().source,null);
}

// Stock/setup changes invalidate previous paths, preserving other tab snapshots.
{
 const h=harness();await add(h);const other=structuredClone(h.state('p2'));h.current().entries[0].result={paths:[[[0,0,0],[1,1,0]]]};
 success(await h.call('update_setup',{...h.target(),setup:{marginX:2}}));assert.equal(h.current().setup.marginX,2);assert.equal(h.current().entries[0].parameters.marginX,2);assert.equal(h.current().entries[0].result,null);assert.deepEqual(h.state('p2'),other);
 const before=structuredClone(h.current());error(await h.call('update_setup',{...h.target(),setup:{marginY:3},machineId:'not-found'}),'MACHINE_NOT_FOUND');assert.deepEqual(h.current(),before);
 const described=describeMCPProject({...h.current(),source:{path:'PRIVATE',solidcraftOrigin:{}},entries:[{...h.current().entries[0],parameters:{...h.current().entries[0].parameters,areaFaces:[0,1],areaCavities:[{loops:[]}],profileTabPoints:[[1,2]]}}]});
 assert.equal(described.model.source,'solidcraft');assert.equal(JSON.stringify(described).includes('PRIVATE'),false);assert.deepEqual(described.operations[0].parameters.geometry,{faceCount:2,cavityCount:1,manualTabCount:1});assert.equal(described.operations[0].parameters.areaFaces,undefined);
}

// Portable STL import is byte based; paths and implicit model replacement fail.
{
 const h=harness(),stl='solid small\nfacet normal 0 0 1\nouter loop\nvertex 0 0 0\nvertex 4 0 0\nvertex 0 4 1\nendloop\nendfacet\nendsolid small',dataBase64=Buffer.from(stl).toString('base64');
 error(await h.call('import_stl',{...h.target(),name:'C:\\secret.stl',dataBase64}),'INVALID_ARGUMENT');
 success(await h.call('import_stl',{...h.target(),name:'small.stl',dataBase64}));assert.equal(h.current().model.triangles.length,1);
 error(await h.call('import_stl',{...h.target(),name:'small.stl',dataBase64}),'MODEL_EXISTS');
 const snapshot=structuredClone(h.current());error(await h.call('import_stl',{...h.target(),name:'small.stl',replaceExisting:true,dataBase64:'bad!!'}),'INVALID_ARGUMENT');assert.deepEqual(h.current(),snapshot);
}

// The legacy HTTP tool keeps its 25 MiB transport ceiling, independent of the local STL budget.
{
 const h=harness();
 const size=25*1024*1024;
 const bytes=Buffer.alloc(size);
 bytes.set(new Uint8Array(boxSTL([12,8,4])));
 const upload=dataBase64=>h.call('import_stl',{...h.target(),name:'large.stl',dataBase64,replaceExisting:true});
 assert.equal(success(await upload(bytes.toString('base64'))).model.triangleCount,12);
 const before=h.current().model;
 for(const length of [size+1,size+3]){
  const rejection=error(await upload(Buffer.alloc(length).toString('base64')),'MODEL_TOO_LARGE');
  assert.match(rejection.message,/25 MiB.*locally/);
 }
 for(const malformed of ['A===','AA=A','AA A','AA','AAAA=','AAA\n']){
  error(await upload(malformed),'INVALID_ARGUMENT');
 }
 assert.equal(h.current().model,before);
}

// A 12-triangle binary STL at its original dimensions through the regular
// parser, the MCP command, rotation and the portable project format.
function boxSTL([x,y,z]){
 const vertices=[[0,0,0],[x,0,0],[x,y,0],[0,y,0],[0,0,z],[x,0,z],[x,y,z],[0,y,z]];
 const faces=[[0,3,2,1],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]];
 const stl=new DataView(new ArrayBuffer(84+12*50));
 stl.setUint32(80,12,true);
 let offset=84;
 for(const [a,b,c,d] of faces)for(const indices of [[a,b,c],[a,c,d]]){
  indices.flatMap(i=>vertices[i]).forEach((v,i)=>stl.setFloat32(offset+12+i*4,v,true));
  offset+=50;
 }
 return stl.buffer;
}
for(const size of [[2000,1220,18],[2001,1220,18],[2440,1220,18],[3000,1220,18]]){
 const h=harness(),buffer=boxSTL(size),model=parseSTL(buffer),name='sheet.stl';
 assert.deepEqual(model.size,size);
 assert.equal(model.triangles.length,12);
 const imported=success(await h.call('import_stl',{...h.target(),name,dataBase64:Buffer.from(buffer).toString('base64')}));
 assert.deepEqual(imported.model.size,size);
 assert.deepEqual(h.current().originalModel,model);
 const rotation=[0,0,90],turnedSize=[size[1],size[0],size[2]];
 assert.deepEqual(rotateModel(model,rotation).size,turnedSize);
 success(await h.call('update_setup',{...h.target(),rotation}));
 assert.deepEqual(h.current().model.size,turnedSize);
 const opened=parseProject(serializeProject({name:'Sheet',modelName:name,originalModel:h.current().originalModel,rotation:h.current().rotation,setup:h.current().setup,draft:{parameters:defaults,toolNumber:2},operations:[],tools:[]}));
 assert.deepEqual(opened.originalModel,model);
 assert.deepEqual(opened.rotation,rotation);
 assert.deepEqual(rotateModel(opened.originalModel,opened.rotation).size,turnedSize);
}
for(const size of [[3001,1220,18],[1220,3001,18],[1220,18,3001],[2440,1220,0]]){
 assert.throws(()=>parseSTL(boxSTL(size)),/Dimensões inválidas/);
}

// NC output never reaches the artifact cache, including through legacy calls,
// writable sessions, client assertions of consent or an inactive tab.
for(const context of [readContext,writeContext]){
 const h=harness(),before=structuredClone([...h.states]);
 for(const args of [{projectId:'p1'},{projectId:'p2',operationIds:[1],postProcessor:'grbl'},{projectId:'p1',approved:true,role:'operator'}]){
  const denied=await h.call('export_gcode',args,context);
  error(denied,'NC_ACCESS_DENIED');
  assert.deepEqual(JSON.parse(denied.content[0].text),denied.structuredContent);
  assert.deepEqual(Object.keys(denied.structuredContent),['error']);
  assert.doesNotMatch(JSON.stringify(denied),/artifactId|M30|G21/);
 }
 assert.deepEqual(h.calls,[]);assert.deepEqual([...h.states],before);
 error(await h.call('read_artifact',{artifactId:'legacy-nc',offset:4},context),'ARTIFACT_NOT_FOUND');
 error(await h.call('read_artifact',{artifactId:'legacy-nc',approved:true},context),'INVALID_ARGUMENT');
 const fresh=success(await h.call('export_project',{projectId:'p1'},context));
 assert.equal(fresh.artifactId,'test-1');assert.equal(fresh.kind,'ofcam');
 const ref={artifactId:fresh.artifactId};
 error(await h.call('read_artifact',ref,{...context,generation:2}),'ARTIFACT_NOT_FOUND');
 error(await h.call('read_artifact',ref,context),'REQUEST_EXPIRED');
 error(await h.call('export_project',{projectId:'p1'},{allowChanges:true}),'REQUEST_EXPIRED');
}
{
 const h=harness(),{artifactId}=success(await h.call('export_project',{projectId:'p1'},readContext));
 error(await h.call('read_artifact',{artifactId},writeContext),'ARTIFACT_NOT_FOUND');
 error(await h.call('read_artifact',{artifactId},readContext),'ARTIFACT_NOT_FOUND');
 error(await harness().call('read_artifact',{artifactId},readContext),'ARTIFACT_NOT_FOUND');
}
// The host grants one copy. Neither the editing preference nor client
// assertions are evidence. Reject stale targets before collecting a document.
for(const context of [readContext,writeContext]){
 const h=harness(),target={...h.target(),setupId:'p1'};
 const denied={...context,confirmProjectCopy:undefined};
 error(await h.call('export_project',target,denied),'PROJECT_ACCESS_DENIED');
 error(await h.call('export_project',target,{...context,confirmProjectCopy:()=>false}),'PROJECT_ACCESS_DENIED');
 for(const field of ['role','caller','allowChanges','approved','grant','confirmProjectCopy'])
  error(await h.call('export_project',{...target,[field]:true},context),'INVALID_ARGUMENT');
 error(await h.call('export_project',{...target,expectedRevision:1},context),'REVISION_CONFLICT');
 error(await h.call('export_project',{...target,setupId:'p2'},context),'SETUP_NOT_FOUND');
 assert.deepEqual(h.calls,[]);
 const pause=deferred(),pending=h.call('export_project',target,{...context,confirmProjectCopy:request=>{
  assert.equal(request.name,h.current().name);assert.equal(request.caller,'mcp');
  assert.equal(request.scope,'project.read');assert.ok(Object.isFrozen(request));return pause.promise;
 }});
 error(await h.call('export_project',target,context),'APP_BUSY');
 target.projectId='p2';h.current().revision++;pause.resolve(true);
 error(await pending,'REVISION_CONFLICT');assert.deepEqual(h.calls,[]);
 const copy=success(await h.call('export_project',h.target(),context));
 const ref={artifactId:copy.artifactId};
 success(await h.call('read_artifact',ref,context));
 h.current().revision++;error(await h.call('read_artifact',ref,context),'ARTIFACT_NOT_FOUND');
 h.current().revision--;error(await h.call('read_artifact',ref,context),'ARTIFACT_NOT_FOUND');
 const other=success(await h.call('export_project',h.target(),context));
 error(await h.call('read_artifact',{artifactId:other.artifactId},{...context,session:{}}),'ARTIFACT_NOT_FOUND');
}

{
 const h=harness(),gate=deferred();let current=true;
 const pending=h.call('export_project',h.target(),{...readContext,isCurrent:()=>current,confirmProjectCopy:()=>gate.promise});
 current=false;gate.resolve(true);error(await pending,'REQUEST_EXPIRED');
 assert.deepEqual(h.calls,[]);
}

// Custom post templates can contain literal machine instructions, even in an
// inactive, compressed setup. Local persistence remains available.
{
 const h=harness(),doc=h.ports.projectDocument('p1'),id='custom-'+'a'.repeat(32);
 const custom={...doc,postProcessor:id,postProfile:customRevision({...genericProfile(),id},id)};
 assert.match(serializeProject(custom),/M30/);
 const a=crypto.randomUUID(),b=crypto.randomUUID();
 const packed=serializeProject({...doc,activeConfigurationId:a,configurations:[{id:a,name:'A',state:doc},{id:b,name:'B',state:custom}]});
 const lazy=parseProject(packed,{lazyConfigurations:true});
 h.current().setupId=a;
 const ordinary=serializeProject({...doc,activeConfigurationId:a,configurations:[{id:a,name:'A',state:doc},{id:b,name:'B',state:doc}]});
 h.ports.projectDocument=()=>parseProject(ordinary,{lazyConfigurations:true});
 const project=success(await h.call('export_project',{projectId:'p1'},readContext));
 assert.equal(parseProject(await readAll(h,project.artifactId,65536)).configurations.length,2);
 for(const document of [custom,lazy]){
  h.ports.projectDocument=()=>document;
  const denied=await h.call('export_project',{projectId:'p1'},writeContext);
  error(denied,'NC_ACCESS_DENIED');assert.doesNotMatch(JSON.stringify(denied),/artifactId|M30|G21/);
 }
}

{
 const h=harness();
 h.ports.projectDocument=()=>({get configurations(){throw Object.assign(Error('G1 X32 M30'),{code:'G1 X32 M30'});}});
 const denied=await h.call('export_project',{projectId:'p1'},readContext);
 error(denied,'INVALID_ARGUMENT');
 assert.doesNotMatch(JSON.stringify(denied),/G1 X32|M30|artifactId/);
}

// Immutable export snapshots use byte offsets and do not split UTF-8 characters.
{
 const h=harness(),original=serializeProject(h.ports.projectDocument('p1')),artifact=success(await h.call('export_project',{projectId:'p1'},readContext));
 assert.equal(artifact.byteLength,Buffer.byteLength(original));assert.equal(artifact.mimeType,'application/json');h.current().name='Modified after export';
 assert.equal(await readAll(h,artifact.artifactId),original);
 const byteOffset=Buffer.from(original).indexOf(Buffer.from('ç'))+1;error(await h.call('read_artifact',{artifactId:artifact.artifactId,offset:byteOffset,length:4},readContext),'INVALID_OFFSET');
 error(await h.call('read_artifact',{artifactId:artifact.artifactId,offset:artifact.byteLength+1},readContext),'INVALID_OFFSET');
 assert.equal(success(await h.call('read_artifact',{artifactId:artifact.artifactId,offset:artifact.byteLength},readContext)).eof,true);
 for(let i=0;i<4;i++)success(await h.call('export_project',{projectId:'p1'},readContext));error(await h.call('read_artifact',{artifactId:artifact.artifactId},readContext),'ARTIFACT_NOT_FOUND');
 const expires=success(await h.call('export_project',{projectId:'p1'},readContext));h.advance(30*60*1000+1);error(await h.call('read_artifact',{artifactId:expires.artifactId},readContext),'ARTIFACT_NOT_FOUND');
}

// Unit selection belongs to the requested project, including inactive tabs.
{
 const h=harness();
 await add(h,'parallel',{parameters:{step:2,resolution:1,meshTolerance:.1,limitTopOffset:1}});
 const target=h.current(),entry=target.entries[0];
 entry.result=generate(target.model,entry.parameters);
 target.units={display:'mm',output:'in'};
 const info=describeMCPProject(target);
 assert.equal(info.measurementUnit,'mm');assert.equal(info.outputUnit,'in');
 await h.ports.activate('p2',()=>true);
 h.current().units={display:'in',output:'mm'};
 const imperial=prepareLocalProgram(h.state('p1'),{},h.ports.getLanguage?.());
 assert.equal(imperial.outputUnit,'in');
 assert.equal(imperial.text,programGcode(createProgram([entry]),{outputUnit:'in'}));
 target.units={display:'in',output:'mm'};
 const metric=prepareLocalProgram(h.state('p1'),{},h.ports.getLanguage?.());
 assert.equal(metric.outputUnit,'mm');
 assert.equal(metric.text,programGcode(createProgram([entry])));
}

// Use actual engine output and shared posts, not hand-made NC fixtures.
{
 const h=harness();await add(h,'parallel',{parameters:{step:2,resolution:1,meshTolerance:.1,limitTopOffset:1}});await add(h,'parallel',{parameters:{step:2,resolution:1,meshTolerance:.1,limitTopOffset:1}});
 for(const entry of h.current().entries)entry.result=generate(h.current().model,entry.parameters);
 success(await h.call('select_operations',{...h.target(),operationIds:[2]}));
 const preflight=success(await h.call('check_machining',h.target(),readContext));
 assert.equal(preflight.preflightPassed,true);
 assert.equal(preflight.stockSimulationVerified,false);
 assert.deepEqual(preflight.operations,[2]);
 assert.equal('text' in preflight,false);
 const exported=prepareLocalProgram(h.state('p1'),{},h.ports.getLanguage?.()),gcode=exported.text;
 assert.deepEqual(exported.operationIds,[2]);assert.equal(exported.postProcessor,'Mach3');assert.equal(exported.postProcessorId,'mach3');assert.ok(exported.name.endsWith('.tap'));assert.equal(exported.softwareOnly,true);assert.match(gcode,/G64/);assert.match(gcode,/M30/);assert.match(gcode,/G1/);
 assert.equal(gcode,programGcode(createProgram([h.current().entries[1]])),'legacy default output remains identical to the manual Mach3 export');
 assert.equal(exported.outputUnit,'mm');
 for(const language of ['fr','ru']){
  h.ports.getLanguage=()=>language;
  const localized=prepareLocalProgram(h.state('p1'),{},h.ports.getLanguage?.());
  const expected=programGcode(createProgram([h.current().entries[1]]),{language:language==='ru'?'en':language});
  assert.equal(localized.text,expected);
 }
 assert.equal(success(await h.call('get_project',{projectId:'p1'},readContext)).postProcessor,'mach3','older projects without a selection default to Mach3');
 const snapshot=success(await h.call('export_project',{projectId:'p1'},readContext));
 const projectText=await readAll(h,snapshot.artifactId,65536);
 assert.equal(parseProject(projectText).operations.length,2);
 assert.doesNotMatch(projectText,/M30|"paths"|"result"|"gcode"/,'OFCAM omits calculated motion and generated NC');
 const both=prepareLocalProgram(h.current(),{operationIds:[2,1]});assert.deepEqual(both.operationIds,[1,2],'explicit export IDs still follow tree execution order');
 h.current().pendingEdits=true;assert.throws(()=>prepareLocalProgram(h.current()),{code:'APP_BUSY'});h.current().pendingEdits=false;
 h.current().entries[1].result=null;assert.throws(()=>prepareLocalProgram(h.current()),{code:'PATHS_REQUIRED'});
 assert.equal(exported.text,gcode);
 assert.equal(exported.artifactId,undefined);
 assert.equal(await readAll(h,snapshot.artifactId,65536),projectText);
}

// Per-export overrides and inactive-tab defaults never mutate or activate a
// project. Returned names, metadata and NC use the same controller dialect.
{
 const h=harness();await add(h,'parallel',{parameters:{step:2,resolution:1,meshTolerance:.1,limitTopOffset:1}});
 const entry=h.current().entries[0];entry.result=generate(h.current().model,entry.parameters);
 h.state('p1').postProcessor='grbl';h.state('p2').postProcessor='linuxcnc';h.state('p2').entries=structuredClone(h.current().entries);
 const before=structuredClone([...h.states]),beforeCalls=h.calls.slice();
 for(const [projectId,override,id,label,ext] of [
  ['p1',undefined,'grbl','GRBL 1.1','nc'],['p1','mach3','mach3','Mach3','tap'],
  ['p1','linuxcnc','linuxcnc','LinuxCNC','ngc'],['p2',undefined,'linuxcnc','LinuxCNC','ngc'],
  ['p2','grbl','grbl','GRBL 1.1','nc'],
  ['p1','mach4','mach4','Mach4','tap'],['p1','fluidnc','fluidnc','FluidNC','nc'],
  ['p1','ddcs31','ddcs31','DDCS 3.1','nc'],['p1','ddcs41','ddcs41','DDCS 4.1','nc'],
  ['p1','ddcsexpert','ddcsexpert','DDCS Expert','nc'],['p1','estlcam','estlcam','Estlcam','nc'],['p1','masso','masso','MASSO G3','nc']
 ]){
  const args={projectId,...(override?{postProcessor:override}:{})},exported=prepareLocalProgram(h.state(projectId),args),text=exported.text;
  assert.equal(exported.postProcessor,label);assert.equal(exported.postProcessorId,id);assert.ok(exported.name.endsWith('.'+ext));assert.equal(exported.projectId,projectId);
  assert.equal(text,programGcode(createProgram(h.state(projectId).entries),{postProcessor:id}));
  const described=success(await h.call('get_project',{projectId},readContext));assert.equal(described.postProcessor,h.state(projectId).postProcessor);assert.equal(described.active,projectId==='p1');
 }
 h.state('p2').workOffset='G58';
 const second=prepareLocalProgram(h.state('p2'));
 const nc=second.text;
 assert.match(nc,/\bG58\b/);assert.doesNotMatch(nc,/\bG54\b/);
 assert.equal(success(await h.call('get_project',{projectId:'p2'},readContext)).workOffset,'G58');
 delete h.state('p2').workOffset;
 const schema=MCP_TOOLS.find(tool=>tool.name==='export_gcode').inputSchema;
 for(const postProcessor of ['unknown','Mach3',null,5])assert.throws(()=>validateMCPInput({projectId:'p2',postProcessor},schema));
 assert.deepEqual([...h.states],before);assert.deepEqual(h.calls,beforeCalls);assert.equal(h.current().id,'p1');
}

// Native Option::None arrives as null on uninitialized legacy clients.
// Initialized clients own independent artifacts, including after another read.
{
 const h=harness(),first={...readContext,owner:1,sessionExpiresAt:5000},second={...first,owner:2};
 const legacy={...readContext,sessionExpiresAt:null};
 const issued=[];
 for(const context of [first,second,legacy])issued.push(success(await h.call('export_project',{projectId:'p1'},context)).artifactId);
 for(const [i,context] of [first,second,legacy].entries()){
  error(await h.call('read_artifact',{artifactId:issued[(i+1)%3]},context),'ARTIFACT_NOT_FOUND');
  success(await h.call('read_artifact',{artifactId:issued[i]},context));
 }
 h.advance(4001);
 error(await h.call('read_artifact',{artifactId:issued[0]},first),'REQUEST_EXPIRED');
 success(await h.call('read_artifact',{artifactId:issued[2]},legacy));
}

// Calculation ownership and async outcomes: no synchronous fake success.
{
 const h=harness();error(await h.call('calculate_operations',h.target()),'NO_OPERATIONS');await add(h);
 const job=success(await h.call('calculate_operations',h.target()));assert.equal(job.state,'running');assert.equal(h.runs.length,1);
 h.runs[0].report(1,.4);assert.equal(success(await h.call('get_job',{jobId:job.jobId},readContext)).progress.operations[0].fraction,.4);
 h.runs[0].resolve();await Promise.resolve();const finished=success(await h.call('get_job',{jobId:job.jobId},readContext));assert.equal(finished.state,'completed');assert.equal(finished.revision,h.current().revision);
 const cancelled=success(await h.call('calculate_operations',{...h.target(),operationId:1}));error(await h.call('cancel_job',{jobId:cancelled.jobId},readContext),'READ_ONLY');
 success(await h.call('cancel_job',{jobId:cancelled.jobId}));await Promise.resolve();assert.equal(h.runs[1].cancelled,true);assert.equal(success(await h.call('get_job',{jobId:cancelled.jobId},readContext)).state,'cancelled');
 error(await h.call('cancel_job',{jobId:'manual-job'}),'JOB_NOT_FOUND');error(await h.call('get_job',{jobId:'manual-job'},readContext),'JOB_NOT_FOUND');
 const failed=success(await h.call('calculate_operations',h.target()));h.runs[2].reject(Error('Synthetic CAM failure'));await Promise.resolve();const failedInfo=success(await h.call('get_job',{jobId:failed.jobId},readContext));assert.equal(failedInfo.state,'failed');assert.equal(failedInfo.code,'CALCULATION_FAILED');assert.doesNotMatch(failedInfo.error,/Synthetic CAM failure/);
 const closed=success(await h.call('calculate_operations',h.target()));h.runs[3].resolve();h.states.delete('p1');await Promise.resolve();assert.equal(success(await h.call('get_job',{jobId:closed.jobId},readContext)).state,'completed','closing a completed tab cannot produce an unhandled job callback rejection');
}


// A project opened in the native editor can contain plunge strategies which
// MCP does not offer. A label remains editable, a physical tool assignment does not.
for(const strategy of [{operation:'profile2d',profilePassMode:'vertical',tool:'flat'},{operation:'drill',drillCycle:'simple',tool:'flat'}]){
 const h=harness(),s=h.current(),parameters={...defaults,...strategy,feed:125,plunge:125};
 const entry={id:1,name:'Local',toolNumber:1,selected:true,parameters,result:null};
 s.entries=[entry];
 const update=patch=>h.call('update_operation',{...h.target(),operationId:1,...patch});
 for(const patch of [{parameters:{plunge:220}},{parameters:{profilePassMode:'multiple'}},{parameters:{tool:'ball'}},
  {toolNumber:2},{toolId:h.tools[0].id},{presetMaterial:'softwood'}])
  error(await update(patch),'UNSUPPORTED_OPERATION');
 for(const key of ['flatDrillAuthorized','verticalProfileAuthorized']){
  error(await update({parameters:{[key]:true}}),'INVALID_ARGUMENT');
  error(await update({[key]:true}),'INVALID_ARGUMENT');
 }
 for(const operationId of [undefined,1])
  error(await h.call('calculate_operations',{...h.target(),...(operationId?{operationId}:{})}),'UNSUPPORTED_OPERATION');
 assert.deepEqual(h.calls,[]);assert.equal(s.entries[0],entry);assert.equal(s.revision,0);
 success(await update({name:'Local label'}));
 assert.equal(s.entries[0].name,'Local label');assert.equal(s.entries[0].parameters,parameters);assert.equal(s.entries[0].toolNumber,1);
}
{
 const h=harness(),{operationId}=await add(h,'profile2d'),before=h.current().entries;
 error(await h.call('update_operation',{...h.target(),operationId,parameters:{profilePassMode:'vertical'}}),'INVALID_ARGUMENT');
 assert.equal(h.current().entries,before);
}
console.log('MCP application: catalog, permissions, revisions, validation, atomic edits, tool/preset defaults, setup, OFCAM-only UTF-8 artifacts, NC denial, local Mach3/GRBL/LinuxCNC parity with immutable inactive-project overrides and async jobs passed.');

// The machine owns the holder. Tool reach decides whether its position is known.
// Check both the factory assembly and a tool whose shank has not been measured.
for(const hasShank of [true,false]){
 const h=harness();
 if(!hasShank)for(const tool of h.tools)delete tool.shankDiameter;
 Object.assign(h.current().machine,{holderDiameter:28,holderLength:35});
 await add(h,'parallel',{parameters:{step:2,resolution:1,meshTolerance:.1,limitTopOffset:1}});
 const tool=h.current().entries[0];
 tool.result=generate(h.current().model,{...tool.parameters,holderDiameter:28,holderLength:35});
 const result=success(await h.call('check_machining',h.target(),readContext));
 assert.equal(tool.parameters.shankDiameter??null,hasShank?4:null);
 assert.deepEqual(result.incomplete,hasShank?[]:[{operationId:1,missing:['shank']}]);
 assert.equal(result.mounting[0].holderPositionKnown,true);
 assert.equal(result.mounting[0].holderDiameter,28);
 assert.equal(result.stockSimulationVerified,false);
}
{
 const h=harness();
 const fixture=(id,x,y)=>({id,name:id,type:'box',x,y,z:-2,width:5,depth:3,height:2,clearance:1});
 const fixtures=[fixture('plate-1',-6,3),fixture('plate-2',18,3),fixture('jaw-1',4,-7),fixture('jaw-2',4,15)];
 const original=structuredClone(h.state('p2'));
 await add(h,'parallel',{parameters:{step:2,resolution:1,meshTolerance:.1,limitTopOffset:1}});
 const live=h.current();
 live.entries[0].result=generate(live.model,live.entries[0].parameters);
 const request={...h.target(),frame:'model',fixtures,holderDiameter:28,holderLength:35};
 const change=args=>h.call('update_workholding',args);
 error(await h.call('update_workholding',request,readContext),'READ_ONLY');
 error(await change({...request,expectedRevision:0}),'REVISION_CONFLICT');
 error(await change({...request,frame:'G54'}),'INVALID_ARGUMENT');
 const before=structuredClone(live);
 for(const args of [
  {holderLength:35},{holderLength:0,holderDiameter:28},{fixtures},{},
  {frame:'model',fixtures:[fixtures[0],{...fixtures[1],width:0}]},
  {frame:'model',fixtures:[{...fixtures[0],depth:undefined}]},
  {frame:'model',fixtures:[fixtures[0],{...fixtures[1],id:fixtures[0].id}]},
  {frame:'model',fixtures:[{...fixtures[0],type:'cylinder'}]},
 ]){
  assert.equal((await change({...h.target(),...args})).isError,true);
  assert.deepEqual(live,before);
 }
 const after=success(await change(request));
 assert.equal(after.fixtures.length,4);
 assert.equal(after.machine.holderDiameter,28);
 assert.equal(h.machines[0].holderDiameter,undefined);
 assert.equal(live.entries[0].result,null);
 assert.equal(live.entries[0].parameters.operation,'parallel');
 assert.equal(after.operations[0].calculated,false);
 error(await change({...h.target(),frame:'model',fixtures:[fixtures[0]]}),'FIXTURE_EXISTS');
 const updated=success(await change({...h.target(),mode:'edit',frame:'model',fixtures:[{...fixtures[1],x:25}]}));
 assert.equal(updated.fixtures.length,4);
 assert.equal(updated.fixtures[1].x,25);
 assert.deepEqual(h.state('p2'),original);
 const noChange=h.target();
 success(await change({...noChange,holderDiameter:28,holderLength:35}));
 assert.deepEqual(h.target(),noChange);
 const copy=success(await h.call('export_project',h.target(),readContext));
 const reopened=parseProject(await readAll(h,copy.artifactId,32768));
 assert.deepEqual(reopened.fixtures,live.fixtures);
 assert.equal(reopened.machine.holderDiameter,28);
 assert.equal(reopened.machine.holderLength,35);
 assert.equal(reopened.operations[0].parameters.operation,'parallel');
}
{
 const h=harness();
 const save=(args={},context=writeContext)=>h.call('save_project_as',{...h.target(),...args},context);
 let count=0;
 h.ports.saveAs=async valid=>{
  assert.equal(valid(),true);
  count++;
  return {ok:true,fileSaved:true,path:'private'};
 };
 error(await save({path:'drive'}),'INVALID_ARGUMENT');
 error(await save({},readContext),'READ_ONLY');
 error(await save({expectedRevision:99}),'REVISION_CONFLICT');
 assert.equal(count,0);
 const result=success(await save());
 assert.deepEqual(result,{projectId:'p1',revision:0,saved:true});
 assert.equal(count,1);
 h.ports.saveAs=async()=>({ok:false,cancelled:true});
 error(await save(),'SAVE_CANCELLED');
 h.ports.saveAs=async()=>({ok:true,fileSaved:false,downloaded:true});
 error(await save(),'SAVE_FAILED');
 h.ports.saveAs=async valid=>{
  h.current().revision++;
  assert.equal(valid(),false);
  return {ok:false};
 };
 error(await save(),'REVISION_CONFLICT');
}

{
 const h=harness();
 await add(h,'parallel',{parameters:{step:2,resolution:1,meshTolerance:.1,limitTopOffset:1,reach:40,shankDiameter:4}});
 const holder={holderDiameter:28,holderLength:35};
 const jaw={id:'jaw',name:'Jaw',x:35,y:4,z:-2,type:'box',width:4,depth:4,height:4,clearance:1};
 const update=(mode,x)=>h.call('update_workholding',{...h.target(),...holder,frame:'model',mode,fixtures:[{...jaw,x}]});
 success(await update('add',35));
 const s=h.current();
 const p={...s.entries[0].parameters,...holder};
 const path=generate(s.model,p,undefined,{fixtures:s.fixtures});
 s.entries[0].result=path;
 let observed;
 h.ports.acceptFixtureReview=value=>{observed=value;};
 const clear=success(await h.call('check_machining',h.target(),readContext));
 assert.equal(clear.fixtureStatus,'clear');
 assert.equal(observed.fixtureFingerprint,JSON.stringify(s.fixtures));
 assert.equal(observed.fixtureReport.status,'clear');
 assert.ok(observed.fixtureReport.checkedSegments>0);
 assert.deepEqual(clear.incomplete,[]);
 assert.equal(clear.fixtures,1);
 success(await update('edit',6));
 assert.equal(s.entries[0].result,null);
 s.entries[0].result=path;
 error(await h.call('check_machining',h.target(),readContext),'STALE_FIXTURE_PATH');
 // Force a matching stamp on the old path solely to exercise the independent collision replay.
 s.entries[0].result={...path,fixtureFingerprint:JSON.stringify(s.fixtures)};
 error(await h.call('check_machining',h.target(),readContext),'FIXTURE_COLLISION');
}
