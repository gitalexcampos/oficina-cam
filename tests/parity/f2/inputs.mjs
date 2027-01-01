// @ts-check
import assert from 'node:assert/strict';
import {createMCPApplication} from '../../../src/desktop/mcp-app.js';
import {buildBlank} from '../../../src/desktop/mcp-geometry.js';
import {defaultMachineProfile} from '../../../src/machines/machine-profile.js';
import {defaultLibraryTools} from '../../../src/tools/tool-library.js';
import {generate} from '../../../src/cam/engine.js';
import {toolpathDisplay} from '../../../src/ui/path-display.js';
import {fingerprint,postReference} from '../../helpers/cam-reference.mjs';

export function verify(input,result){
 const proof=fingerprint(input,result,postReference(result),toolpathDisplay(result));
 assert.ok(proof.points>0 && proof.ncBytes>0 && proof.segments>0);
 const a=result.adaptive2d;
 const requested=input.p.adaptive2dStrategy??'legacy';
 const cycles=a.trochoidal?.cycles??0;
 const effective=a.selectedStrategy??(a.flowCuts>0?'flow':null);
 assert.equal(effective,requested==='legacy'?'flow':cycles?'auto':'engagement');
 assert.equal(cycles,requested==='auto'?52:0);
 if(requested!=='legacy')assert.equal(a.remainingBeyondTolerance,0);
 return {...proof,requested,effective,cycles,flowCuts:a.flowCuts??0};
}

// The ports only expose the synthetic blank. No service or machine connection.
export async function inputs(){
 const model=buildBlank({width:42,height:18,thickness:6,pockets:[{x:21,y:9,width:35,height:9,depth:2}]});
 const setup={marginX:0,marginY:0,top:0,bottomMargin:0,originRef:'stock',originPoint:0,
  originZ:'stock-top',originAxis:'x+',originX:0,originY:0,originZValue:0};
 const defaults={...setup,step:1,resolution:.2,safe:5,depth:2,direction:'x',meshTolerance:.2,
  limitTopRef:'stock-top',limitTopOffset:0,limitBottomRef:'model-bottom',limitBottomOffset:0,
  adaptiveLoad:1,adaptiveFineStep:0,adaptiveHelixDiameter:2,adaptiveRampAngle:2,adaptive2dRampAngle:4};
 const machine=defaultMachineProfile();
 const state={id:'f2',setupId:'f2',revision:0,active:true,name:'F2',modelName:'F2.stl',model,originalModel:model,
  setup,defaults,machine,rotation:[0,0,0],entries:[],nextOperationId:1,pendingEdits:false};
 const app=createMCPApplication({
  state:id=>id===state.id?state:null,activeProjectId:()=>state.id,busy:()=>null,
  libraries:()=>({tools:defaultLibraryTools(),presets:[],machines:[machine]}),
  commitOperations(entries){
   state.entries=entries;
   state.revision++;
  }
 });
 const args={projectId:state.id,expectedRevision:0,operation:'adaptive2d',toolId:'default-flat-4-15',
  parameters:{limitBottomRef:'custom',limitBottomOffset:-2,cavitySeeds:[{x:21,y:9}],step:1.5,
   adaptive2dHelixDiameter:3,depth:2,allowance:0}};
 const context={session:{},generation:1,isCurrent:()=>true};
 const denied=await app.call('add_operation',args,{...context,allowChanges:false});
 assert.ok(denied.isError && !state.entries.length);
 const reply=await app.call('add_operation',args,{...context,allowChanges:true});
 assert.ok(!reply.isError,JSON.stringify(reply.structuredContent));
 const p=state.entries[0].parameters;
 assert.deepEqual([p.adaptive2dStrategy,p.adaptive2dMotion,p.adaptive2dHelixDiameter],['auto','hybrid',3]);
 const legacy={...p};
 for(const k of ['adaptive2dStrategy','adaptive2dMotion','adaptive2dHelixDiameter'])delete legacy[k];
 const cases={legacy,engagement:{...p,adaptive2dStrategy:'engagement'},auto:p};
 return Object.entries(cases).map(([id,p])=>{
  const input={model,p};
  return {id,input,proof:verify(input,generate(model,p))};
 });
}
