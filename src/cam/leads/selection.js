import {leadErrors} from './options.js';

const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const closed=points=>distance(points[0],points.at(-1))<1e-7;
function project(points,point){
 let best={distance:Infinity};
 for(let i=1;i<points.length;i++){
  const a=points[i-1],b=points[i],dx=b[0]-a[0],dy=b[1]-a[1],l=dx*dx+dy*dy;
  if(!l)continue;
  const t=Math.max(0,Math.min(1,((point[0]-a[0])*dx+(point[1]-a[1])*dy)/l));
  const pos=a.map((x,k)=>x+(b[k]-x)*t),d=distance(point,pos);
  if(d<best.distance)best={distance:d,pos,i};
 }
 if(!best.pos)throw Error(leadErrors.unsafe);
 return best;
}

// A location belongs to one original chain, not to every layer or offset.
// The strategy then maps that location to its actual compensated tool axis.
// Pocket strategies supply their own candidates, including valid
// tool centres, without conflating them with points on the pocket wall.
export function bindLeadPositions(leads,chains){
 const bindings=chains.map(()=>({}));
 for(const role of ['entry','exit']){
  const ref=leads[role];
  if(ref.mode==='auto')continue;
  const point=[ref.x,ref.y];
  const candidates=chains.map((chain,index)=>{
   if(closed(chain))return {...project(chain,point),index};
   const start=distance(point,chain[0]),end=distance(point,chain.at(-1));
   return {index,end:end<start?1:0,distance:Math.min(start,end)};
  }).sort((a,b)=>a.distance-b.distance);
  const best=candidates[0];
  if(!best)throw Error(leadErrors.required);
  const ambiguous=candidates.length>1&&Math.abs(candidates[1].distance-best.distance)<1e-7;
  // DXF and STEP curves have already been chorded by the importer.
  const valid=best.distance<=.01&&!ambiguous;
  if(!valid&&ref.mode==='required')throw Error(leadErrors.required);
  bindings[best.index][role]={...ref,point,valid,end:best.end};
 }
 return bindings;
}

export function leadMarkerPair(binding,start,end,entryMatched=true,exitMatched=true){
 return ['entry','exit'].map((role,i)=>{
  const ref=binding[role],matched=!ref||ref.valid&&(i?exitMatched:entryMatched);
  if(!matched&&ref.mode==='required')throw Error(leadErrors.required);
  return {role,requested:ref?.point??null,actual:(i?end:start).slice(),matched};
 });
}

// Split a segment at the seam, preserving both pieces. Never close an
// open chain or use a chord to return across the material.
export function closedLeadSeam(points,binding,reverse){
 const row=reverse?points.slice().reverse():points;
 const ref=binding.entry?.valid?binding.entry:binding.exit;
 if(!ref?.valid)return row;
 const {pos,i}=project(row,ref.point);
 const result=[pos];
 for(let j=0;j<row.length-1;j++){
  const next=row[(i+j)%(row.length-1)];
  if(distance(result.at(-1),next)>1e-8&&distance(pos,next)>1e-8)result.push(next);
 }
 result.push(pos.slice());
 return result;
}
export function closedLeadExit(row,binding){
 if(!binding.exit?.valid)return [];
 const {pos,i}=project(row,binding.exit.point);
 if(distance(pos,row[0])<1e-7)return [];
 const extra=row.slice(0,i);
 if(distance(extra.at(-1),pos)>1e-8)extra.push(pos);
 return extra;
}

// Only a strategy knows which accesses are legal. A slot supplies its
// air-side openings, an open trace its ends, and a pocket supplies
// safe approaches and independent exit positions per region.
// References are matched in source XY, never against the extended air moves.
export function chooseLeadAccess(binding,candidates,{reverse=false,tolerance=.001,verify}){
 const matches=(ref,q)=>!ref||ref.mode==='auto'||ref.valid!==false&&q&&distance([ref.x,ref.y],q)<=tolerance;
 let best=null,safe=false;
 for(const candidate of candidates){
  if(verify(candidate)!==true)continue;
  safe=true;
  const entryMatched=!!matches(binding.entry,candidate.entry),exitMatched=!!matches(binding.exit,candidate.exit);
  if(!entryMatched&&binding.entry.mode==='required'||!exitMatched&&binding.exit.mode==='required')continue;
  const score=4*entryMatched+2*exitMatched+(!!candidate.reverse===reverse);
  if(!best||score>best.score)best={...candidate,score,entryMatched,exitMatched};
  if(score===7)break;
 }
 if(!best)throw Error(safe?leadErrors.required:leadErrors.unsafe);
 return best;
}

// Open traces must visit both ends. A contour with a ramp returns to its
// start, so it may finish at either end by retracing the proven last pass.
export function orientLeadChains(chains,leads,returns=false){
 const bindings=bindLeadPositions(leads,chains);
 return chains.map((points,index)=>{
  const binding=bindings[index];
  if(closed(points)){
   const row=closedLeadSeam(points,binding,leads.reverse);
   return {row,binding,extra:closedLeadExit(row,binding),entryMatched:true,exitMatched:true};
  }
  const {exit}=binding;
  const ends=[points[0],points.at(-1)];
  const choices=[0,1].map(start=>{
   const end=returns?(exit?.valid?exit.end:start):1-start;
   return {start,end,entry:ends[start],exit:ends[end],reverse:!!start};
  });
  const choice=chooseLeadAccess(binding,choices,{reverse:leads.reverse,tolerance:.01,
   verify:c=>returns||c.start!==c.end});
  const row=choice.start?points.slice().reverse():points;
  return {...choice,row,binding,extra:returns&&choice.start!==choice.end?row:[]};
 });
}
