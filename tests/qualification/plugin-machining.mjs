import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const sha=value=>createHash('sha256').update(value).digest('hex');

export async function machining({api,engine,kit,command,lease,context,host,region,projects}){
 const {id,token,action,operation}=command;
 const xyz=operation.family==='xyz',indexed=operation.family==='rotary.indexed';
 const contract=(xyz?api.cutContract:api.rotaryContract)(command,lease,context),out=[];
 const variant={'1.0.0':'js','1.1.0':'wasm','1.2.0':'hybrid'}[lease.version];
 for(const axis of xyz?[null]:['A','B']){
  const key=id+':'+(axis??'XYZ'),raw=variant==='hybrid'&&projects.get(key);
  const saved=raw&&engine.parseProject(raw).configurations[0];
  const machine=saved?saved.state.machine:engine.defaultProjectMachine(),postProcessor='mach3';
  const state={...context,id:'project',activeSetupId:'setup',model:{},entries:[],postProcessor,
   options:{postProcessor,language:'en',outputUnit:'mm'},workOffset:'G54',machine,fixtures:[]};
  const tool={diameter:4,shankDiameter:4,flute:8,reach:20,safe:5,feed:500,plunge:100,rpm:12000,depth:1};
  if(saved)Object.assign(state,{setupId:saved.id,activeSetupId:saved.id,setups:[saved],model:saved.state.originalModel});
  let job;
  if(xyz){
   if(!saved)state.model=engine.dxfStockModel(engine.prepareDXFDrawing(engine.readDXF(region),{unit:'mm',name:'region.dxf',thickness:5}));
   const drawing=state.model.dxf;
   state.setup=saved?saved.state.setup:{originRef:'stock',originPoint:0,originZ:'model-top',originAxis:'x+',marginX:0,marginY:0,top:0,bottomMargin:0};
   const view={drawing,size:state.model.size,paths:engine.dxfPaths(drawing)};
   job=api.prepareCuts(engine,contract,state,view,saved?saved.externalOperation.values:{...tool,outer:0,island:4,pitch:3});
  }else{
   if(!saved){
    delete machine.rotaryA.exampleHardware;
    machine.rotaryA.jaws.gripDiameter=38;
    machine.rotaryA.orientation=axis;
    state.model=engine.photoBlock(30,20,4);
   }
   job=api.prepareRotary(engine,contract,state,saved?saved.externalOperation.values:
    {...tool,span:40,length:100,stockDiameter:38,reverse:false,...indexed?{}:{quarters:1}});
  }
  if(saved)assert.deepEqual(job.change.recipe,saved.externalOperation);
  if(!saved&&variant==='hybrid'){
   const doc={name:'Test',modelName:xyz?'region.dxf':'Sample',originalModel:state.model,machine,setup:state.setup??{},
    draft:{parameters:xyz?{operation:'profile2d',areaMode:'dxf-profile'}:{operation:'parallel'},toolNumber:1},operations:[],tools:[]};
   const book=engine.stageExternalOperation(engine.createConfigurationBook(),undefined,job.change.recipe,doc,'Test',engine.serializeProject);
   projects.set(key,engine.serializeProject(engine.configurationDocument(book,doc)));
  }
  const batch=await host.run({id,token,action,input:job.input});
  const report=host.report();
  assert.equal(report.engine,variant);assert.equal(report.status,'accepted');
  assert.deepEqual(report.calls.map(c=>c.status),variant==='js'?[]:['completed']);
  assert.equal(batch.paths.length,xyz?25:indexed?6:1);
  const accept=data=>xyz?{result:api.acceptCuts(engine,job,data)}:api.acceptRotary(engine,kit,job,data);
  const bad=structuredClone(batch);
  if(xyz)bad.paths[2][1][0]=29.9;
  else if(indexed)bad.paths.pop();
  else bad.paths[0][1][2]-=.01;
  assert.throws(()=>accept(bad));
  const {result,sim=new engine.Simulation(result,{machine})}=accept(batch);
  const stage=(preview,consent,authorize=lease.assertCurrent)=>(xyz?api.stageCuts:api.stageRotary)(engine,{
   job,result,read:()=>state,authorize,preview,consent
  });
  await assert.rejects(stage(false));
  const {text}=await stage(true);
  const download=await stage(false,text);
  assert.equal(await download.blob.text(),text);
  if(!xyz){
   assert.ok(text.includes(axis+(indexed?'300.000':'90.00000')));
   assert.equal(text.includes('G93'),!indexed);
  }
  sim.advance(sim.plan.duration,100000,10000);
  assert.equal(sim.time,sim.plan.duration);assert.ok(sim.stock.removed>0);
  out.push({mount:job.frame?.mount??'XYZ',paths:sha(JSON.stringify(batch.paths)),duration:sim.time,
   removed:sim.stock.removed,nc:sha(text)});
  // Invalidate the setup at the final authorization, after the first
  // successful handoff. Neither the new nor the prior output may escape.
  const last=xyz?2:3;
  let checks=0;
  await assert.rejects(stage(false,text,async()=>{
   await lease.assertCurrent();
   if(++checks===last)state.setups=[{id:state.setupId,stockFrom:'missing'}];
  }),/setup|stale/);
  assert.equal(checks,last);assert.throws(download.check);
 }
 return out;
}
