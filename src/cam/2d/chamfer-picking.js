import {assemblyCAD} from '../../assembly/assembly-cad.js';
import {assemblyChamferLines} from '../../assembly/assembly-chamfer.js';
import {chainSelectedEdges} from './edge-chains.js';
import {modelContourLines,pickModelContourLine} from './model-lines.js';
import {stepProfilesForModel} from '../../importers/step-profiles.js';

const invalid='Não foi possível identificar a aresta. Aproxime a vista e clique longe dos vértices.';
const open='A cadeia está aberta. Escolha Cadeia para selecionar um trecho aberto.';
const limit='Selecione no máximo 2.000 arestas por operação.';
const branch='Selecione arestas sem ramificações.';
const height='Escolha arestas horizontais válidas no mesmo nível do limite superior.';

// Flood only the component containing the clicked edge. Ambiguous junctions
// elsewhere on the same plane must not invalidate the user's selection.
export function connectedChamferLines(lines,seed,closedOnly=false){
 const ends=new Map(),seen=new Set([seed]),queue=[seed];
 const key=q=>Math.floor(q[0]*1e9)+','+Math.floor(q[1]*1e9);
 for(const edge of lines){
  if(Math.abs(edge.a[2]-seed.a[2])>1e-7)continue;
  for(const q of [edge.a,edge.b]){
   const k=key(q);
   if(!ends.has(k))ends.set(k,[]);
   ends.get(k).push({q,edge});
  }
 }
 for(const edge of queue){
  for(const p of [edge.a,edge.b]){
   const x=Math.floor(p[0]*1e9),y=Math.floor(p[1]*1e9);
   let next;
   for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++){
    for(const {q,edge:other} of ends.get((x+dx)+','+(y+dy))??[]){
     if(other===edge)continue;
     const scale=Math.max(1,Math.abs(p[0]),Math.abs(p[1]),Math.abs(q[0]),Math.abs(q[1]),edge.arc?.radius??0,other.arc?.radius??0);
     if(Math.hypot(q[0]-p[0],q[1]-p[1])>Math.min(1e-9,8*Number.EPSILON*scale))continue;
     if(next)throw Error(branch);
     next=other;
    }
   }
   if(next&&!seen.has(next)){
    if(queue.length===2000)throw Error(limit);
    seen.add(next);queue.push(next);
   }
  }
 }
 // Repeat the authoritative incidence check, including interior vertices,
 // duplicates, orientation and explicit closure. Never infer a gap filler.
 const groups=chainSelectedEdges(queue.map(({id,a,b,points,arc})=>({
  id,closed:false,arc,z:a[2],points:(points??[a,b]).map(q=>q.slice(0,2))
 })));
 if(groups.length!==1)throw Error(branch);
 if(closedOnly&&!groups[0].closed)throw Error(open);
 return queue;
}

export function toggleChamferLines(selected,picked,referenceZ){
 const ids=new Set(picked.map(e=>e.id)),before=new Set(selected.map(e=>e.id));
 if(picked.every(e=>before.has(e.id)))return selected.filter(e=>!ids.has(e.id));
 const extra=picked.filter(e=>!before.has(e.id));
 if(extra.length+selected.length>2000)throw Error(limit);
 if(Number.isFinite(referenceZ)&&extra.some(e=>Math.abs(e.a[2]-referenceZ)>.001001))throw Error(height);
 return [...selected,...extra];
}

const loopCache=new WeakMap();
function cadLoops(model,options){
 const {source,original,layout,ids}=options;
 const key=layout?JSON.stringify(ids):'';
 const old=loopCache.get(model);
 if(old&&old.layout===layout&&old.key===key&&old.original===original&&old.step===source?.step)return old.lines;
 const profiles=layout?assemblyCAD(layout,model).profiles(ids):stepProfilesForModel(source,original,model);
 const lines=profiles.map(profile=>{
  const points=profile.points.map(q=>[q[0],q[1],profile.z]);
  if(points.length<3)return null;
  points.push(points[0]);
  return {a:points[0],b:points.at(-1),points,profile,arc:profile.circle};
 }).filter(Boolean);
 loopCache.set(model,{layout,key,original,step:source?.step,lines});
 return lines;
}

// Drawing and hit testing share the same candidates. In a mixed assembly the
// STEP wires replace only their owner's mesh, leaving the STL rims selectable.
export function chamferPickTargets(model,options,kind){
 const {layout,ids}=options,closed=kind==='loop';
 const cad=layout?model.assemblyParts.some(part=>part.step&&ids.includes(part.id)):!!options.source?.step;
 const profiles=cad?cadLoops(model,options):[];
 let lines=layout?assemblyChamferLines(layout,model,ids):modelContourLines(model,options);
 if(cad&&closed)lines=layout?lines.filter(e=>e.id.includes(':mesh-')):[];
 return {lines,loops:closed?profiles:profiles.filter(e=>e.profile.circle)};
}

export function pickChamferGeometry(model,options,project,x,y,kind){
 const {lines,loops}=chamferPickTargets(model,options,kind);
 const closed=kind==='loop';
 let component;
 function expand(seed){
  const prefix=seed.id.slice(0,seed.id.indexOf(':')+1);
  const local=prefix?lines.filter(e=>e.id.startsWith(prefix)):lines;
  return connectedChamferLines(local,seed,closed);
 }
 const sameTarget=(first,other)=>{
  if(kind==='edge'||first.profile||other.profile)throw Error(invalid);
  component??=expand(first);
  if(!component.includes(other))throw Error(invalid);
  return true;
 };
 const seed=pickModelContourLine(model,project,x,y,{lines:closed?[...lines,...loops]:lines,tolerance:10,sameTarget});
 if(seed?.profile)return {profile:seed.profile};
 if(!seed&&!closed&&loops.length){
  // A full CAD circle has no separate endpoints to select as an open line.
  const match=pickModelContourLine(model,project,x,y,{lines:loops,tolerance:10});
  if(match)return {profile:match.profile};
 }
 if(!seed)throw Error(invalid);
 return {lines:kind==='edge'?[seed]:component??expand(seed)};
}
