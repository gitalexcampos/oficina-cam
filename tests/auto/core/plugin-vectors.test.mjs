import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {generateKeyPairSync} from 'node:crypto';
import {guest} from '../../helpers/plugin-guest.mjs';
import {pack} from '../../../sdk/plugins/package.mjs';
import {buildBoard} from '../../../sdk/plugins/pcb-example.mjs';
import {verifyPackage} from '../../../src/plugins/plugin-package.js';
import {installedPlugins,pluginSupervisor} from '../../../src/plugins/plugin-runtime.js';
import {pluginRegistry} from '../../../src/plugins/plugin-registry.js';
import {pathLayer,readPluginFiles,vectorProposal} from '../../../src/plugins/plugin-geometry.js';
import {resolveVectorEditor} from '../../../src/application/selection-service.js';
import {dxfStockModel,prepareDXFDrawing,dxfPaths,readDXF} from '../../../src/importers/dxf.js';
import {generate,gcode} from '../../../src/cam/engine.js';
import {motionPlan,Simulation} from '../../../src/simulation/simulation.js';
import {createProgram,programGcode} from '../../../src/postprocessors/program.js';
import {parseProject,serializeProject} from '../../../src/projects/project.js';
import {workers,live} from '../../helpers/plugin-harness.mjs';

const setup={marginX:0,marginY:0,top:0,bottomMargin:0,originRef:'stock',originPoint:0,originAxis:'x+',originZ:'stock-top'};
const cutter={...setup,tool:'flat',diameter:3,flute:8,flutes:2,feed:400,plunge:100,rpm:8000,safe:6,
 depth:1,allowance:0,step:1,resolution:.25,direction:'x',meshMode:'adaptive',meshTolerance:.03};
const heights={limitTopRef:'stock-top',limitTopOffset:0,limitBottomRef:'model-top',limitBottomOffset:-.8};
const manual=[
 {...heights,operation:'trace',areaMode:'dxf-profile',depth:.1,limitBottomOffset:-.1,dxfProfileIds:[4,7]},
 ...[1,2].map((diameter,i)=>({...heights,operation:'drill',areaMode:'stock',diameter,
  drillHoles:[5,55].map((x,j)=>({kind:'dxf',xy:[x,5+i*30],radius:diameter/2,profileId:10+i*2+j}))})),
 {...heights,operation:'profile2d',areaMode:'dxf-profile',silhouetteSide:'outside',dxfProfileIds:[0]},
 {...heights,operation:'contours2d',areaMode:'dxf-profile',contourDepthMode:'fixed',contourDepth:1,limitBottomOffset:-1,dxfProfileIds:[0]}
];
const settings=[
 {tool:'vbit',tipDiameter:0,vAngle:60},
 ...[1,2].map(()=>({tool:'drill',flute:5,feed:60,plunge:60,rpm:3000,drillCycle:'simple',drillRetract:2,drillKind:'twist',drillAngle:118,drillPeck:4})),
 {profilePassMode:'multiple',profileTabs:false,profileWidth:0,profileRampAngle:2},
 {contourMultiLayer:false,contourOrder:'cavity'}
];
function simulate(job){
 const sim=new Simulation(job);
 assert.ok(sim.advance(sim.plan.duration,Infinity,Infinity));assert.equal(sim.kind,'done');
 return {time:sim.time,removed:sim.stock.removed,heights:sim.stock.heights};
}
function parity(actual,ref){
 assert.deepEqual(actual.paths,ref.paths);
 assert.deepEqual(motionPlan(actual).segments,motionPlan(ref).segments);
 assert.deepEqual(simulate(actual),simulate(ref));
 assert.equal(gcode(actual),gcode(ref));
}
function select(request,model,patch){
 return resolveVectorEditor(request,{channel:'workbench',mode:'xyz',paths:dxfPaths(model.dxf),thickness:model.size[2],authorize:()=>true,...patch});
}
function pocketParity(model,request){
 const native={...cutter,...settings[4],...manual[4]},p={...cutter,...settings[4],...select(request,model)};
 assert.deepEqual(p,native);
 const Instance=WebAssembly.Instance,completed=new Map(),old={...process.env};
 try{
  delete process.env.OFICINA_CAM_CORE_JS;delete process.env.OFICINA_ROUGHING_JS;delete process.env.OFICINA_POCKET_JS;
  WebAssembly.Instance=class extends Instance{
   get exports(){
    const api={...super.exports};
    for(const name of ['pocket_field','pocket_level']){
     const fn=api[name];
     if(fn)api[name]=(...args)=>{
      const value=fn(...args);
      if(Number.isFinite(value)&&value>0)completed.set(name,1+(completed.get(name)??0));
      return value;
     };
    }
    return api;
   }
  };
  const job=generate(model,p);
  for(const name of ['pocket_field','pocket_level'])assert.ok(completed.get(name)>0,name);
  completed.clear();
  const ui=generate(model,native);
  for(const name of ['pocket_field','pocket_level'])assert.ok(completed.get(name)>0,name);
  parity(job,ui);
  completed.clear();process.env.OFICINA_POCKET_JS='1';
  const js=generate(model,native);assert.equal(completed.size,0);parity(job,js);
 }finally{
  WebAssembly.Instance=Instance;
  for(const key of ['OFICINA_CAM_CORE_JS','OFICINA_ROUGHING_JS','OFICINA_POCKET_JS']){
   if(old[key]===undefined)delete process.env[key];else process.env[key]=old[key];
  }
 }
}

test('signed vector workbench to independent native XYZ operations, including after removal',async t=>{
 const dir=mkdtempSync(join(tmpdir(),'ofplugin-pcb-'));
 t.after(()=>rmSync(dir,{recursive:true,force:true}));
 const report=await buildBoard(dir),read=name=>readFileSync(join(dir,name),'utf8'),raw=read('pcb.ofplugin');
 for(const edition of ['desktop','web'])assert.equal((await verifyPackage(raw,edition)).identity,report.identity);
 const api=installedPlugins(),{token}=await api.install(raw,'',report.fingerprint);
 const {workbenches:[bench]}=pluginRegistry(await api.presentation(),'pt');
 assert.equal(bench.name,'Oficina PCB');assert.equal(workers,0);
 const context={tabId:'A',projectId:'A',setupId:'S',revision:1,authorization:'local'};
 const host=pluginSupervisor(()=>context);
 async function run(action,input=null){
  const result=await host.run({id:report.id,token,action,input});
  assert.equal(result.kind,'message');assert.equal(live,0);return result.text;
 }
 const {contributions}=await api.lease(token,report.id,'import'),rule=contributions.importers[0];
 const layout=read('board.pcbxy'),holes=read('board.pcbdr'),file=(text,name)=>new File([text],name);
 const picks=(a=file(layout,'a.pcbxy'),b=file(holes,'b.pcbdr'))=>new Map([['layout',a],['holes',b]]);
 const input=await readPluginFiles(rule,picks());
 assert.deepEqual(JSON.parse(input.text),{layout,holes});
 const text=await run('import',input),proposal=vectorProposal(text);
 const model=dxfStockModel(prepareDXFDrawing(proposal,{unit:'mm',thickness:proposal.thickness,name:'XY.dxf'}));
 assert.deepEqual(model.size,[60,40,1.6]);
 assert.deepEqual(dxfPaths(model.dxf).map(pathLayer).sort(),['circle','circle','circle','circle','closed','open','open']);
 await t.test('all file slots, byte budgets, encodings, pairing and role markers fail closed',async()=>{
  const one=file(layout,'a.pcbxy');
  for(const set of [new Map([['layout',one]]),picks(one,one),picks(file(layout,'a.pcbxy.exe')),
   picks(file(layout,'a.pcbxy'),file(layout,'b.pcbdr')),picks(file('a'.repeat(1025),'a.pcbxy')),
   picks(file('a'.repeat(1024),'a.pcbxy'),file('b'.repeat(513),'b.pcbdr')),picks(file(new Uint8Array([255]),'a.pcbxy'))])
   await assert.rejects(readPluginFiles(rule,set));
  for(const patch of [{holes:layout,layout:holes},{holes:holes.replace('sample-1','other')},
   {layout:JSON.stringify({...JSON.parse(layout),cutouts:[1]})},{layout:layout.replace('mm','in')}])
   await assert.rejects(run('import',{text:JSON.stringify({layout,holes,...patch})}));
 });
 await t.test('incomplete boundaries, crossings, lost islands, unsafe centers and extra coordinates',()=>{
  for(const edit of [p=>p.outline.pop(),p=>p.outline.reverse(),p=>p.axes='-X+Y',p=>p.unit='in',p=>p.thickness=0,
   p=>p.holes[0]=p.holes[1],p=>p.holes[0][0]=.1,p=>p.holes[0]=[25,12,1],p=>p.holes[1][2]='2',
   p=>p.traces[0][1].push(8),p=>p.traces[1]=[[12,5],[12,30]],p=>p.traces[0]=[[1,1],[2,2],[1,1]],p=>p.islands=[]]){
   const changed=JSON.parse(text);edit(changed);
   assert.throws(()=>vectorProposal(JSON.stringify(changed)));
  }
  assert.throws(()=>vectorProposal(text.replace('60','1e999')));
 });
 const requests=[];
 for(const command of ['trace','small','large','outline','pocket'])requests.push(JSON.parse(await run(command)));
 const pocket=dxfStockModel(prepareDXFDrawing(readDXF(read('pocket.dxf')),{unit:'mm',thickness:6,name:'pocket.dxf'}));
 await t.test('no foreign IDs, physical overrides, ambiguous pocket, rotary dispatch or MCP',()=>{
  const req=requests[0];
  for(const patch of [{operation:'face'},{version:2},{selection:'outline'},{dxfProfileIds:[4]},{diameter:3},{calculate:true}])
   assert.throws(()=>select({...req,...patch},model));
  assert.throws(()=>select(requests[4],model));
  for(const request of requests)for(const patch of [{channel:'mcp'},{authorize:()=>false},{mode:'indexed',mount:'A/X'},{mode:'continuous',mount:'B/Y'}])
   assert.throws(()=>select(request,model,patch),/DENIED/);
 });
 await t.test('conventional pocket, completed field and level calls and JS fallback',()=>pocketParity(pocket,requests[4]));
 const operations=requests.slice(0,4).map((req,i)=>{
  const plan=select(req,model);assert.deepEqual(plan,manual[i]);
  return {id:i+1,name:'Op '+(i+1),toolNumber:i+1,parameters:{...cutter,...settings[i],...plan}};
 });
 const doc={name:'XY',modelName:'XY.dxf',originalModel:model,rotation:[0,0,0],setup,draft:operations[0],operations,tools:[]};
 const bytes=serializeProject(doc);
 assert.ok(!bytes.includes(report.id));
 const ref=manual.slice(0,4).map((plan,i)=>generate(model,{...cutter,...settings[i],...plan}));
 const program=(rows,results)=>programGcode(createProgram(rows.map((row,i)=>({...row,result:results[i]}))),{language:'en'});
 const baseline=program(operations,ref);
 const accepted=await api.lease(token,report.id,'trace');
 await api.change(token,'remove',report.id);
 assert.equal(accepted.signal.aborted,true);await assert.rejects(accepted.assertCurrent());
 await assert.rejects(run('trace'));assert.equal(live,0);
 const restored=parseProject(bytes);
 assert.equal(restored.operations.length,4);
 const jobs=restored.operations.map(({parameters},i)=>{
  for(const key of Object.keys(manual[i]))assert.deepEqual(parameters[key],manual[i][key]);
  const result=generate(restored.originalModel,parameters);
  parity(result,ref[i]);return result;
 });
 assert.equal(program(restored.operations,jobs),baseline);
 const changed=structuredClone(doc);
 changed.operations[1].parameters.drillHoles[0].profileId=12;
 assert.throws(()=>parseProject(serializeProject(changed)));
});

test('the same signed helper exposes a different function to each vector action',async t=>{
 const dir=mkdtempSync(join(tmpdir(),'ofplugin-private-'));
 t.after(()=>rmSync(dir,{recursive:true,force:true}));
 await buildBoard(dir);
 const read=name=>readFileSync(join(dir,name),'utf8');
 const write=(name,value)=>writeFileSync(join(dir,name),value);
 const m=JSON.parse(read('manifest.json'));
 m.publisher='org.vectors';m.id='org.vectors.demo';
 m.files.push('geometry.wasm','inspect.js','denied.js');
 write('geometry.wasm',guest({reader:true}));
 const module={id:'util',path:'geometry.wasm',version:'1.0.0',abi:'helper/1',memoryPages:2,
  functions:['read','measure'].map(id=>({id,input:'measurements',output:'measurements',maxInput:20,maxOutput:12}))};
 m.contributions.modules.push(module);
 const grant=name=>[{module:'util',function:name,required:true}];
 const reader=m.actions[0];
 reader.helpers=grant('read');reader.requires.push('wasm');
 const call=id=>"wasm.call('util."+id+"',{unit:'mm',values:[3,4]}).values[0]";
 write('board.js',read('board.js').replace('function run({input}){',
  "function run({input}){if(wasm.hasFunction('util.measure')||"+call('read')+"!==5)throw Error();"));
 for(const id of ['inspect','denied']){
  m.actions.push({...reader,id,entry:id+'.js',name:id,input:'none',output:'message',helpers:grant('measure')});
  m.contributions.workbenches[0].actions.push(id);
  write(id+'.js',`function run(){
   if(wasm.hasFunction('util.read'))throw Error();
   const size=${call('measure')};
   ${id==='denied'?'try{'+call('read')+'}catch{}':''}
   return {kind:"message",text:String(size)};
  }`);
 }
 const {privateKey}=generateKeyPairSync('ec',{namedCurve:'P-256'});
 const sign=()=>{write('manifest.json',JSON.stringify(m));return pack(join(dir,'manifest.json'),privateKey);};
 const {raw,report}=await sign();
 module.functions[0].output='cuts';await assert.rejects(sign(),/manifest/);
 module.functions[0].output='measurements';
 reader.optional=true;reader.scopes=['project.read'];await assert.rejects(sign(),/manifest/);
 const api=installedPlugins(),{token}=await api.install(raw,(await api.snapshot()).token,report.fingerprint);
 const host=pluginSupervisor(()=>({tabId:'t',projectId:'p',setupId:'s',revision:1,authorization:'test'}));
 const run=(action,input=null)=>host.run({token,id:m.id,action,input});
 const input={text:JSON.stringify({layout:read('board.pcbxy'),holes:read('board.pcbdr')})};
 assert.deepEqual(vectorProposal((await run('import',input)).text).counts,[1,2,4]);
 assert.deepEqual(host.report().calls.map(c=>[c.function,c.status]),[['read','completed']]);
 await assert.rejects(run('denied'),/denied|invalid|guest/);
 assert.ok(!host.report().calls.some(c=>c.function==='read'));
 assert.equal((await run('inspect')).text,'5');
 assert.deepEqual(host.report().calls.map(c=>[c.function,c.status]),[['measure','completed']]);
 assert.equal(live,0);
});
