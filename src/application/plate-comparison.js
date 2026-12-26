import {requireInput} from './input-resources.js';
import {plateGrid} from './plate-target.js';

export const plateLimits=Object.freeze({maxReferences:1,maxAttempts:2,processingMs:600000,minGainPct:3});

// One meter belongs to the negotiated owner, across drafts, intent retries,
// reanalysis and recalculation. Normal CAM still works after the pilot ends.
export function createPlateBudget(){
 let used=false,spent=0;
 const charge=ms=>{spent+=ms;};
 return {charge,comparison(){
  requireInput(!used&&spent<plateLimits.processingMs,'LIMIT_REACHED');
  // The job table reserves its exclusive worker slot first. A busy rejection
  // spends nothing. A missing ACK, cancellation or worker failure ends the run.
  return {charge,remainingMs:plateLimits.processingMs-spent,reserve(){used=true;}};
 }};
}

// Both variants start from the original four independent through holes.
// First shorten links from the existing entry, then consider the transfer
// from the last pocket point. Canonical feature order breaks distance ties.
function drillOrder(holes,from){
 const available=holes.slice(),refs=[];
 while(available.length){
  const distance=({parameters:{entry:[x,y]}})=>Math.hypot(x-from[0],y-from[1]);
  const next=available.reduce((a,b)=>distance(b)<distance(a)?b:a);
  available.splice(available.indexOf(next),1);
  refs.push(next.selectionRef);
  from=next.parameters.entry;
 }
 return refs;
}

const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const finite=x=>Number.isFinite(x)&&x>=0;
function safe({complete,pending,checks,summary}){
 return complete===true&&pending?.length===0&&summary.contactCount===0&&summary.unexaminedSegments===0&&
  summary.examinedSegments===summary.segments&&summary.segments>0&&checks?.length===2&&
  checks.every((c,i)=>c.operationId===i+1&&c.status==='passed'&&c.contactCount===0&&c.missing?.length===0&&
   c.support===true&&finite(c.clearanceMm)&&(!i||finite(c.supportMarginMm))&&
   ['X','Y','Z'].every(axis=>c.travelAxes?.includes(axis))&&['cutter','shank','holder'].every(k=>c.components?.includes(k)));
}

// The current pilot has no qualified design tolerances, finish evidence or
// timing uncertainty. Require positive proof, including for the incumbent.
// No client field can provide these values or override the evidence schema.
function quality(row){
 return finite(row.requiredAreaMm2)&&row.requiredAreaMm2>0&&row.coveredAreaMm2===row.requiredAreaMm2&&
  row.coveragePct===100&&row.unknownAreaMm2===0&&row.inaccessibleAreaMm2===0&&
  row.remainingMm3===0&&row.maxRemainingMm===0&&row.gougeMm3===0&&row.maxGougeMm===0&&row.outsideGougeMm3===0;
}
function measured({summary,regions,operations}){
 return quality(summary)&&operations?.length===2&&operations.every(quality)&&regions?.length===5&&
  new Set(regions.map(r=>r.featureId)).size===5&&regions.every((r,i)=>r.featureId&&r.operationId===(i?2:1)&&
   r.kind===(i?'through-hole':'pocket')&&r.finishVerified===true&&quality(r));
}
function comparable(a,b){
 const fields=['requiredAreaMm2','nominalMm3','boundaryAreaMm2','boundaryUncertaintyMm3','coverageUncertaintyPct'];
 return same(a.summary.grid,plateGrid)&&same(b.summary.grid,plateGrid)&&
  a.summary.timingModel==='acceleration-lookahead'&&a.summary.timingModel===b.summary.timingModel&&
  ['airStepMm','removalThresholdMm3'].every(k=>finite(a.summary[k])&&a.summary[k]===b.summary[k])&&
  a.regions.every((r,i)=>r.featureId===b.regions[i].featureId&&fields.every(k=>finite(r[k])&&r[k]===b.regions[i][k]));
}

function evaluate(previous,next){
 if(next.summary.contactCount||previous.summary.contactCount)return {reason:'CONTACTS'};
 if(!safe(previous)||!safe(next))return {reason:'INCOMPLETE_EVIDENCE'};
 if(!measured(previous)||!measured(next))return {reason:'QUALITY_REQUIRED'};
 if(!comparable(previous,next))return {reason:'CONDITIONS_CHANGED'};
 const uncertainty=previous.timeUncertaintyPct;
 if(!finite(uncertainty)||uncertainty!==next.timeUncertaintyPct)return {reason:'UNCERTAINTY_REQUIRED'};
 const a=previous.summary,b=next.summary;
 if(![a,b].every(r=>finite(r.timeSeconds)&&r.timeSeconds>0&&finite(r.airCutMm)&&finite(r.rapidMm)&&
  Number.isSafeInteger(r.toolChanges)&&r.toolChanges>=0))return {reason:'INCOMPLETE_EVIDENCE'};
 if(b.toolChanges>a.toolChanges||b.airCutMm>a.airCutMm||b.rapidMm>a.rapidMm)return {reason:'MOTION_REGRESSION'};
 const gainPct=100*(a.timeSeconds-b.timeSeconds)/a.timeSeconds;
 return {reason:gainPct>Math.max(plateLimits.minGainPct,uncertainty)+1e-9?'IMPROVED':'NO_GAIN',gainPct};
}

// Read only validated I3 projections. The native P01 program validator
// requires exactly one tool change. A trial has no externally usable ID.
export function trialEvidence(evidence){
 const {receipt:{reportId,complete,pending}}=evidence;
 const page=section=>evidence.page({reportId,section}).items;
 return {complete,pending,summary:{...page('summary')[0],toolChanges:1},regions:page('regions'),
  operations:page('operations'),checks:page('checks'),timeUncertaintyPct:null};
}

export async function compareDrilling({reference,order,holes,exit,measure}){
 const attempts=[],seen=[order];
 let incumbent=reference,stopReason='ATTEMPT_LIMIT';
 if(reference.summary.contactCount)stopReason='CONTACTS';
 else for(let i=0;i<plateLimits.maxAttempts;i++){
  const from=i?exit:holes.find(h=>h.selectionRef===order[0]).parameters.entry;
  const refs=drillOrder(holes,from);
  if(seen.some(prior=>same(prior,refs))){stopReason='REPEATED_PLAN';break;}
  seen.push(refs);
  const trial=await measure(refs);
  const decision=evaluate(incumbent,trial);
  attempts.push({drillOrder:refs,...trial,...decision});
  if(decision.reason!=='IMPROVED'){stopReason=decision.reason;break;}
  incumbent=trial;
 }
 return {reference:{drillOrder:order,...reference},attempts,stopReason,
  analyticalOnly:true,actionable:false,nc:false,decision:'keep_reference'};
}
