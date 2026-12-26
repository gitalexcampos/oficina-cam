import test from 'node:test';
import assert from 'node:assert/strict';
import {createCalculationJobs} from '../../../src/application/calculation-jobs.js';
import {createInputJobs} from '../../../src/application/input-jobs.js';
import {compareDrilling,createPlateBudget} from '../../../src/application/plate-comparison.js';
import {holeCenters,plateGrid} from '../../../src/application/plate-target.js';

// Synthetic future evidence exercises only the policy. The actual I3 schema
// rejects complete:true and never takes finish or timing limits from a client.
function proof(timeSeconds=600,timeUncertaintyPct=2){
 const balance={requiredAreaMm2:1,coveredAreaMm2:1,coveragePct:100,unknownAreaMm2:0,inaccessibleAreaMm2:0,
  remainingMm3:0,gougeMm3:0,maxRemainingMm:0,maxGougeMm:0,outsideGougeMm3:0,nominalMm3:1,
  boundaryAreaMm2:0,boundaryUncertaintyMm3:0,coverageUncertaintyPct:0};
 return {complete:true,pending:[],timeUncertaintyPct,
  summary:{...balance,requiredAreaMm2:5,coveredAreaMm2:5,nominalMm3:5,grid:{...plateGrid},airStepMm:.5,removalThresholdMm3:1e-9,
   contactCount:0,segments:20,examinedSegments:20,unexaminedSegments:0,timingModel:'acceleration-lookahead',
   timeSeconds,toolChanges:1,rapidMm:150,airCutMm:5},
  operations:[{...balance,operationId:1},{...balance,operationId:2,requiredAreaMm2:4,coveredAreaMm2:4,nominalMm3:4}],
  regions:Array.from({length:5},(_,i)=>({...balance,featureId:'F'+i,kind:i?'through-hole':'pocket',operationId:i?2:1,finishVerified:true})),
  checks:[1,2].map(operationId=>({operationId,status:'passed',segments:10,contactCount:0,missing:[],support:true,
   clearanceMm:5,supportMarginMm:.3,travelAxes:['X','Y','Z'],components:['cutter','shank','holder']}))};
}
const holes=holeCenters.map((entry,i)=>({selectionRef:'H'+i,parameters:{entry}}));
const inputs={holes,order:holes.map(h=>h.selectionRef),exit:[70,40,-4]};

test('Only a strict gain above both 3% and qualified uncertainty continues, using the latest incumbent',async()=>{
 for(const [uncertainty,seconds,reason] of [[2,600,'NO_GAIN'],[2,582,'NO_GAIN'],[6,570,'NO_GAIN'],[5,570,'NO_GAIN'],
  [2,570,'IMPROVED'],[3,581.99,'IMPROVED']]){
  const reference=proof(600,uncertainty),before=structuredClone(reference);
  let count=0;
  const result=await compareDrilling({...inputs,reference,measure:()=>proof(count++?seconds-1:seconds,uncertainty)});
  assert.equal(result.attempts[0].reason,reason);
  assert.equal(count,reason==='IMPROVED'?2:1);
  assert.equal(result.stopReason,'NO_GAIN');
  assert.deepEqual(reference,before);
  assert.ok(!result.actionable&&!result.nc);
 }
 let count=0;
 const run=await compareDrilling({...inputs,reference:proof(),measure:()=>proof(600-50*++count)});
 assert.equal(run.stopReason,'ATTEMPT_LIMIT');
 assert.equal(count,2);
 assert.deepEqual(run.attempts.map(t=>t.drillOrder),[['H0','H3','H2','H1'],['H2','H1','H0','H3']]);
});

test('Invalid evidence and any regional degradation stop before timing can be ranked',async()=>{
 for(const [reason,mutations] of Object.entries({
  CONTACTS:[t=>t.summary.contactCount++],
  INCOMPLETE_EVIDENCE:[t=>t.complete=false,t=>t.pending.push('MACHINE_ZERO'),t=>t.checks.pop(),
   t=>t.checks[1].travelAxes.pop(),t=>t.checks[0].missing.push('holder'),t=>t.checks[0].support=false,
   t=>t.checks[1].supportMarginMm=-.1,t=>t.summary.unexaminedSegments++,t=>t.summary.timeSeconds=NaN],
  QUALITY_REQUIRED:[t=>t.regions[2].remainingMm3++,t=>t.regions[1].gougeMm3++,t=>t.operations[0].outsideGougeMm3++,
   t=>t.regions[2].finishVerified=false,t=>t.regions[3].coveragePct--,t=>t.regions[4].unknownAreaMm2++,
   t=>t.regions[0].inaccessibleAreaMm2++,t=>t.regions.pop(),t=>t.regions[2].featureId='F1'],
  CONDITIONS_CHANGED:[t=>t.summary.airStepMm++,t=>t.summary.grid.spacingMm++,t=>t.summary.timingModel='other',
   t=>t.regions[1].boundaryUncertaintyMm3++,t=>t.regions[3].featureId='alien',
   t=>{t.regions[4].requiredAreaMm2++;t.regions[4].coveredAreaMm2++;}],
  UNCERTAINTY_REQUIRED:[t=>t.timeUncertaintyPct=0,t=>t.timeUncertaintyPct=null],
  MOTION_REGRESSION:[t=>t.summary.toolChanges++,t=>t.summary.rapidMm++,t=>t.summary.airCutMm++]
 })){
  for(const mutate of mutations){
   const trial=proof(300);
   mutate(trial);
   const result=await compareDrilling({...inputs,reference:proof(),measure:()=>trial});
   assert.equal(result.stopReason,reason,String(mutate));
   assert.equal(result.attempts.length,1);
   assert.equal(result.attempts[0].gainPct,undefined);
  }
 }
 const repeated=await compareDrilling({...inputs,order:['H0','H3','H2','H1'],reference:proof(),measure:assert.fail});
 assert.equal(repeated.stopReason,'REPEATED_PLAN');
 const contact=proof();contact.summary.contactCount=1;
 const unsafe=await compareDrilling({...inputs,reference:contact,measure:assert.fail});
 assert.equal(unsafe.stopReason,'CONTACTS');
 const again=await compareDrilling({...inputs,exit:[10,10,-4],reference:proof(),measure:()=>proof(500)});
 assert.equal(again.stopReason,'REPEATED_PLAN');
 assert.equal(again.attempts.length,1);
});

test('Owner meter counts earlier CAM jobs across drafts, enforces 600 seconds during a trial and rejects a second run',async()=>{
 let clock=5000,id=0;
 const cfg={now:()=>clock,uuid:()=>String(++id),signal:new AbortController().signal,expiresAt:2000000};
 const jobs=createInputJobs({...cfg,jobs:createCalculationJobs(cfg)}),meter=createPlateBudget();
 async function run(draftId,duration,budget){
  const target={draftId,projectId:'P',setupId:'S',expectedRevision:1};
  let ack;
  const job=jobs.start(target,{onAcknowledgement:f=>{ack=f;}},()=>{},()=>{
   clock+=duration;
   return {};
  },()=>({ok:true}),budget);
  await ack(true);
  return jobs.get(job);
 }
 for(let i=0;i<5;i++)assert.equal((await run('D'+i,119000,meter)).state,'succeeded');
 const budget=meter.comparison();
 assert.equal(budget.remainingMs,5000);
 const expired=await run('last',5000,budget);
 assert.equal(expired.error.code,'TIME_LIMIT');
 assert.equal(expired.result,undefined);
 assert.throws(()=>meter.comparison(),{code:'LIMIT_REACHED'});
 const exhausted=createPlateBudget();
 exhausted.charge(600000);
 assert.throws(()=>exhausted.comparison(),{code:'LIMIT_REACHED'});
});
