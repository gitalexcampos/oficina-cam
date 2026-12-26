import {cadFaceSelection} from '../../geometry/selection-geometry.js';
import {stockMargins} from '../../geometry/stock.js';
import {drillPointLength} from './drilling.js';

// Tolerance for comparing measured radii with nominal tool dimensions only.
// Topological joins below require identical mesh vertices, even across a seam.
const radialTolerance=1e-5;
const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
const sameXY=(a,b)=>a[0]===b[0]&&a[1]===b[1];
export function singlePartXYZ(p){return p.rotaryAngle===undefined&&!p.rotaryFinish&&!p.cylinderTrace&&p.assemblyIds===undefined;}
export function sameDrillSetup(p,d){
 const margins=stockMargins(p),ref=p.originRef??'model',z=p.originZ??'model-top';
 return p.setupId===d.setupId&&p.workOffset===d.workOffset&&p.top===d.top&&(p.bottomMargin??0)===(d.bottomMargin??0)&&stockMargins(d).every((v,i)=>v===margins[i])&&
  (p.originAxis??'x+')===(d.originAxis??'x+')&&ref===(d.originRef??'model')&&z===(d.originZ??'model-top')&&
  (ref==='custom'?p.originX===d.originX&&p.originY===d.originY:(p.originPoint??0)===(d.originPoint??0))&&
  (z!=='custom'||p.originZValue===d.originZValue);
}

function drillCandidates(p,plane,drills,check){
 const candidates=new Map();
 let centres=0;
 for(const drill of drills){
  if(drill?.operation!=='drill'||drill.tool!=='drill'||!singlePartXYZ(drill)||
     !['simple','peck'].includes(drill.drillCycle)||!sameDrillSetup(p,drill))continue;
  let limits;
  // A stale or unfinished downstream operation cannot change this selection.
  try{limits=check(drill);}catch{continue;}
  const r=drill.diameter/2;
  if(limits.top<plane||limits.bottom+drillPointLength(drill.diameter,drill.drillAngle)>=plane)continue;
  if((centres+=drill.drillHoles.length)>10000)return [];
  for(const {kind,xy,radius,z} of drill.drillHoles){
   if(kind==='step'&&(radius===undefined||z===undefined)||
      radius!==undefined&&(!Number.isFinite(radius)||Math.abs(radius-r)>radialTolerance)||z!==undefined&&z!==plane)continue;
   const key=[...xy,r].join(',');
   if(!candidates.has(key))candidates.set(key,{xy,r,bottoms:[],faces:[]});
   candidates.get(key).bottoms.push(limits.bottom);
  }
 }
 return [...candidates.values()];
}

// Index the usually small set of drill positions, not another copy of the
// whole model. Include every facet whose projection could enter a bore.
function candidateIndex(holes,budget){
 let left=Infinity,right=-Infinity,low=Infinity,high=-Infinity;
 for(const {xy:[x,y],r} of holes){
  left=Math.min(left,x-r);right=Math.max(right,x+r);low=Math.min(low,y-r);high=Math.max(high,y+r);
 }
 let children;
 if(holes.length>1){
  const axis=right-left>high-low?0:1,mid=holes.length>>1;
  holes.sort((a,b)=>a.xy[axis]-b.xy[axis]);
  children=[candidateIndex(holes.slice(0,mid),budget),candidateIndex(holes.slice(mid),budget)];
 }
 return (i,x0,x1,y0,y1)=>{
  if(--budget.visits<0)return false;
  if(x0>right||x1<left||y0>high||y1<low)return true;
  if(children)return children.every(visit=>visit(i,x0,x1,y0,y1));
  return --budget.facets>=0&&holes[0].faces.push(i)<=10000;
 };
}

// Separating axes of a convex clockwise rim and an arbitrary projected
// triangle. An internal boss, a crossing sliver or a vertical fin all block
// the proof, even if there is no mesh vertex near the drill centre.
function outsideRim(triangle,rim){
 if(rim.some(({a,b})=>triangle.every(v=>cross(a,b,v)>=0)))return true;
 return triangle.some((a,i)=>{
  const b=triangle[(i+1)%3],sign=Math.sign(cross(a,b,triangle[(i+2)%3]));
  return sign&&rim.every(edge=>sign*cross(a,b,edge.a)<=0);
 });
}

function boreRim(model,selected,plane,{xy,r,bottoms,faces},budget,checkDepth){
 const onRim=v=>v[2]===plane&&Math.abs(Math.hypot(v[0]-xy[0],v[1]-xy[1])-r)<=radialTolerance;
 const edges=new Map(),rim=[],nearby=[];
 const key=(a,b)=>[a.join(','),b.join(',')].sort().join('|');
 for(const i of faces){
  const t=model.triangles[i],vertices=[t.slice(0,3),t.slice(3,6),t.slice(6,9)];
  nearby.push(vertices);
  for(let j=0;j<3;j++){
   const a=vertices[j],b=vertices[(j+1)%3],c=vertices[(j+2)%3],k=key(a,b);
   if(!edges.has(k))edges.set(k,[]);
   edges.get(k).push({i,a,c});
   if(selected.has(i)&&onRim(a)&&onRim(b)){
    // Material must be on the outside of each chord. A circular top,
    // partial selection or a rim with inward triangles is not an opening.
    if(cross(a,b,c)<=0||cross(a,b,xy)>=0)return;
    rim.push({a,b,i});
   }
  }
 }
 // A closed convex ring with no missing sectors, backtracking or branches.
 if(rim.length<16)return;
 if((budget.tests-=rim.length*nearby.length)<0)return;
 const next=new Map(rim.map(edge=>[edge.a.join(','),edge]));
 if(next.size!==rim.length||new Set(rim.map(edge=>edge.b.join(','))).size!==rim.length)return;
 let angle=0;
 for(const {a,b} of rim){
  const following=next.get(b.join(','));
  if(!following||cross(a,b,following.b)>=0)return;
  const turn=Math.atan2(-cross(a,b,xy),(a[0]-xy[0])*(b[0]-xy[0])+(a[1]-xy[1])*(b[1]-xy[1]));
  if(turn>Math.PI/8+1e-5)return;
  angle+=turn;
 }
 if(Math.abs(angle-2*Math.PI)>1e-7)return;

 // Follow the unique neighbour across each lip, then its diagonal, then
 // its lower edge. Both triangles must form one complete vertical panel.
 function pairAt(a,b){
  const pair=edges.get(key(a,b));
  if(pair?.length===2&&pair[0].a.join(',')!==pair[1].a.join(','))return pair;
 }
 const across=(a,b,index)=>pairAt(a,b)?.find(other=>other.i!==index);
 let bottom,through;
 for(const {a,b,i} of rim){
  const wall=across(a,b,i),c=wall?.c;
  if(!c||c[2]>=plane||!sameXY(c,a)&&!sameXY(c,b))return;
  const opposite=sameXY(c,a)?b:a,other=across(c,opposite,wall.i),d=other?.c;
  if(!d||d[2]!==c[2]||!sameXY(d,opposite)||!pairAt(a,sameXY(c,a)?c:d))return;
  const base=across(c,d,other.i)?.c;
  if(!base||base[2]!==c[2]||cross(a,b,base)===0)return;
  bottom??=c[2];through??=cross(a,b,base)>0;
  if(bottom!==c[2]||through!==(cross(a,b,base)>0))return;
 }
 if(!checkDepth(bottoms,through,bottom))return;
 let floorArea=0;
 for(const triangle of nearby){
  if(outsideRim(triangle,rim))continue;
  if(through||triangle.some(v=>v[2]>bottom))return;
  if(triangle.every(v=>v[2]<bottom))continue;
  // A blind bottom must be one filled planar disk, without a smaller
  // continuation, missing facets or an unpaired inner edge.
  if(!triangle.every((v,i)=>v[2]===bottom&&pairAt(v,triangle[(i+1)%3])&&rim.every(({a,b})=>cross(a,b,v)<=0)))return;
  const area=cross(...triangle);
  if(area<=0)return;
  floorArea+=area;
 }
 if(!through&&Math.abs(floorArea+rim.reduce((sum,{a,b})=>sum+cross(a,b,xy),0))>r*r*1e-8)return;
 return rim;
}

// Only the projected selection receives these triangles. Stock replay,
// model collision checks and later operations always see the original mesh.
export function futureDrillCaps(model,p,limits,drills,check){
 if(!Array.isArray(drills)||!drills.length||!['contours2d','adaptive3d'].includes(p.operation)||
    p.areaMode!=='faces'||model.dxf||!singlePartXYZ(p))return;
 const indices=p.cadFaces!==undefined?cadFaceSelection(model,p.cadFaces).indices:p.areaFaces;
 if(!Array.isArray(indices)||!indices.length)return;
 const selected=new Set(indices),plane=model.triangles[indices[0]]?.[2];
 if(!Number.isFinite(plane)||plane+p.allowance>=limits.stockTop)return;
 for(const i of selected){
  const t=model.triangles[i];
  if(!Number.isInteger(i)||!t||t[2]!==plane||t[5]!==plane||t[8]!==plane)return;
 }
 const holes=drillCandidates(p,plane,drills,check);
 const matchDepth=(bottoms,through,bottom)=>bottoms.some(z=>through?z<=bottom+.001:Math.abs(z-bottom)<=.001);
 const triangles=[];
 for(const {xy,rim} of verifiedMeshBores(model,selected,plane,holes,matchDepth)){
  for(const {a,b} of rim)triangles.push([...xy,plane,...b,...a]);
 }
 if(triangles.length)return {plane,triangles};
}

// Origin picking needs the same geometric proof, without a future operation.
// Each candidate owns a fresh faces array for this bounded query.
export function verifiedMeshBores(model,selected,plane,holes,checkDepth=()=>true){
 if(!holes.length)return [];
 // Limit both index fan-out and the subsequent facet × edge proof. On
 // exhaustion discard the whole result, including any earlier matches.
 const budget={visits:25000000,facets:250000,tests:25000000};
 const visit=candidateIndex(holes,budget),e=radialTolerance;
 for(const [i,t] of model.triangles.entries()){
  if(!visit(i,Math.min(t[0],t[3],t[6])-e,Math.max(t[0],t[3],t[6])+e,
    Math.min(t[1],t[4],t[7])-e,Math.max(t[1],t[4],t[7])+e))return [];
 }
 const verified=[];
 for(const hole of holes){
  const rim=boreRim(model,selected,plane,hole,budget,checkDepth);
  if(budget.tests<0)return [];
  if(rim)verified.push({xy:hole.xy,r:hole.r,rim});
 }
 return verified;
}
