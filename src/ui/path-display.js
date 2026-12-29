import {simulationMotionSegments} from '../simulation/simulation.js';
import {cutterProfile} from '../tools/cutter.js';
import {stockMargins,stockBottom} from '../geometry/stock.js';

export const PATH_COLORS={entry:'#ff5656',cut:'#35d66f',travel:'#f5d64b'};

// These colors describe motion categories, not a second stock-removal solver.
// A conservative cutter envelope clips feed moves to the original stock box;
// an in-stock G1 can pass through material cleared by an earlier operation.
// Coordinates come from the same rounded stream as NC playback. Splitting a
// displayed segment changes neither the actual motion nor its feed/duration.
export function motionDisplayParts(segment,result){
 const {a,b}=segment;
 if(!a||!b||Math.hypot(...b.map((v,i)=>v-a[i]))<1e-10)return [];
 if(segment.kind==='rapid')return [{a,b,kind:'travel'}];
 const operation=result.operations?.[segment.operationIndex??0]?.result??result,p=operation.p;
 const [mx,my]=stockMargins(p),radius=cutterProfile(p).radius,[w,d]=operation.modelSize;
 const low=[-mx-radius,-my-radius,stockBottom(operation.modelSize,p)-(p.flute??0)],high=[w+mx+radius,d+my+radius,p.top??0];
 let begin=0,end=1;
 for(let axis=0;axis<3;axis++){
  const delta=b[axis]-a[axis];
  if(Math.abs(delta)<1e-14){if(a[axis]<low[axis]-1e-9||a[axis]>high[axis]+1e-9)return [{a,b,kind:'travel'}];continue;}
  const first=(low[axis]-a[axis])/delta,last=(high[axis]-a[axis])/delta;
  begin=Math.max(begin,Math.min(first,last));end=Math.min(end,Math.max(first,last));
  if(begin>=end-1e-12)return [{a,b,kind:'travel'}];
 }
 const pathIndex=segment.localPathIndex??segment.pathIndex,rampEnd=operation.pathRampEnds?.[pathIndex]??0;
 const entry=segment.kind==='plunge'||(segment.kind==='cut'&&Number.isInteger(segment.pointIndex)&&segment.pointIndex>0&&segment.pointIndex<=rampEnd);
 const at=t=>t<=0?a:t>=1?b:a.map((v,i)=>v+t*(b[i]-v)),parts=[];
 if(begin>1e-12)parts.push({a,b:at(begin),kind:'travel'});
 parts.push({a:at(begin),b:at(end),kind:entry?'entry':'cut'});
 if(end<1-1e-12)parts.push({a:at(end),b,kind:'travel'});
 return parts;
}

// Bound the display only. Keep complete original segment fragments rather than
// joining sampled vertices, which would invent chords across skipped curves.
// Reserve visible examples of each category, preferentially retaining the less
// numerous entries and transfers. The caller can cache this immutable result.
export function toolpathDisplay(result,maxSegments=40000,refs=null){
 if(!Number.isFinite(maxSegments)||maxSegments<0)throw Error('Limite de segmentos da visualização inválido.');
 maxSegments=Math.floor(maxSegments);
 function category(kind){
  switch(kind){
   case 'entry':return 'entry';
   case 'travel':return 'travel';
   case 'cut':return 'cut';
   default:throw Error('Limite de segmentos da visualização inválido.');
  }
 }
 const kinds=['entry','travel','cut'],counts={entry:0,travel:0,cut:0};
 for(const segment of simulationMotionSegments(result))for(const part of motionDisplayParts(segment,result))counts[category(part.kind)]++;
 const count=counts.entry+counts.travel+counts.cut,segments=[],budgets={entry:0,travel:0,cut:0};
 if(count<=maxSegments)Object.assign(budgets,counts);
 else{
  let remaining=maxSegments;
  for(const kind of kinds)if(counts[kind]&&remaining){budgets[kind]++;remaining--;}
  for(const kind of ['entry','travel']){const extra=Math.min(remaining,Math.max(0,Math.min(counts[kind],Math.floor(maxSegments/4))-budgets[kind]));budgets[kind]+=extra;remaining-=extra;}
  for(const kind of ['cut','entry','travel']){const extra=Math.min(remaining,counts[kind]-budgets[kind]);budgets[kind]+=extra;remaining-=extra;}
 }
 const seen={entry:0,travel:0,cut:0},taken={entry:0,travel:0,cut:0};
 let motionIndex=-1;
 for(const segment of simulationMotionSegments(result)){
  motionIndex++;
  for(const part of motionDisplayParts(segment,result)){
   const kind=category(part.kind),index=seen[kind]++,budget=budgets[kind];
   if(!budget)continue;
   const wanted=budget===1?0:Math.floor(taken[kind]*(counts[kind]-1)/(budget-1));
   if(taken[kind]<budget&&index===wanted){segments.push(part);refs?.indices.push(motionIndex);taken[kind]++;}
  }
 }
 if(refs)refs.motionCount=motionIndex+1;
 return {segments,count,simplified:segments.length<count};
}
