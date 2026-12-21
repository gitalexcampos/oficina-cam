import {leadErrors,leadFingerprint,leadGeometryKey,normalizeLeads} from './options.js';
import {bindLeadPositions,leadMarkerPair,chooseLeadAccess} from './selection.js';

// Bind a pick to an unshifted end of the selected geometry. A point on
// the stock edge is a reference, never a new place to plunge or retract.
function slotAccess(channel,start,sameEnd,reverse){
 const first=reverse?1-start:start;
 return {entry:channel[first],exit:channel[sameEnd?first:1-first],reverse};
}

// Apply direction only to a proven row. Through cuts may be traversed
// either way, blind slots have a single opening. A hanging keyhole is the
// only exception where the tool can drill its own opening at either end.
// On male joints reverse BOTH shoulders at each Z, never the roughing tool.
export function lateralLeads(channels,paths,p){
 const options=normalizeLeads(p.leads);
 if(!options)return {paths};
 if([options.in,options.out].some(s=>s.length||s.radius||s.vertical||s.side!=='auto'))
  throw Error(leadErrors.unsupported);
 const bindings=bindLeadPositions(options,channels);
 const male=p.jointType==='male',hanger=p.slotMode==='hanger';
 const oriented=paths.slice(),leadMarkers=[];
 for(const [index,[a,b]] of channels.entries()){
  const row=paths[index],blind=row.length===3&&!hanger;
  const start=(row[1][0]-row[0][0])*(b[0]-a[0])+(row[1][1]-row[0][1])*(b[1]-a[1])<0?1:0;
  const sameEnd=blind||hanger||male;
  const optionsForRow=[false,true].map(reverse=>slotAccess(channels[index],start,sameEnd,reverse));
  const best=chooseLeadAccess(bindings[index],optionsForRow,{reverse:options.reverse,
   verify:c=>!blind||!c.reverse});
  if(best.reverse){
   if(male)for(const [i,pass] of paths.entries())oriented[i]=pass.slice().reverse();
   else if(hanger)oriented[index]=[row[1],row[0],row[1].slice()];
   else oriented[index]=row.slice().reverse();
  }
  const last=(male?oriented.at(-1):oriented[index]).at(-1);
  leadMarkers.push(...leadMarkerPair(bindings[index],oriented[index][0],last,best.entryMatched,best.exitMatched));
 }
 // Also invalidate a changed request that happens to pick the same end.
 // At simulation and NC time the lateral planners independently rebuild
 // and compare the full rows, including their physical clearance checks.
 return {paths:oriented,leadMarkers,lateralLeadProof:leadFingerprint([leadGeometryKey(p),options])};
}
