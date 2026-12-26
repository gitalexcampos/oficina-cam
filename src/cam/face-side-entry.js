import {stockMargins} from '../geometry/stock.js';
import {cadFaceSelection,createSelectionGeometry} from '../geometry/selection-geometry.js';
import {singlePartXYZ} from './2d/future-drill-caps.js';

// A naked triangle edge is not an opening. Match each selected floor edge
// with exactly one oppositely oriented outside wall descending from it.
// Only exact shared vertices can join consecutive spans.
function openings(model,faces,floor,axis,edge,sign){
 const across=1-axis,pairs=new Map();
 for(let id=0;id<model.triangles.length;id++){
  const t=model.triangles[id];
  for(let a=0;a<9;a+=3){
   const b=(a+3)%9,c=(a+6)%9;
   if(t[a+axis]!==edge||t[b+axis]!==edge||t[a+2]!==floor||t[b+2]!==floor)continue;
   const u=t[a+across],v=t[b+across];
   if(u===v)continue;
   const lo=Math.min(u,v),hi=Math.max(u,v),key=lo+','+hi;
   const pair=pairs.get(key)??{lo,hi,count:0};
   pair.count++;
   if(faces.has(id)&&t[c+2]===floor&&sign*(t[c+axis]-edge)<0)pair.base=Math.sign(v-u);
   if(t[c+axis]===edge&&t[c+2]<floor)pair.wall=Math.sign(v-u);
   pairs.set(key,pair);
  }
 }
 const spans=[];
 for(const {lo,hi,count,base,wall} of [...pairs.values()].sort((a,b)=>a.lo-b.lo)){
  if(count!==2||!base||base!==-wall||lo<spans.at(-1)?.hi)return [];
  if(lo===spans.at(-1)?.hi)spans.at(-1).hi=hi;
  else spans.push({lo,hi});
 }
 return spans.map(span=>({...span,axis,across,edge,sign}));
}

// The face still bounds all material removal. Only air on the other side
// of a proven stock edge may lie outside the selected projection.
export function createFaceSideEntry(model,p,limits,round,fixtures,selection){
 if(p.areaMode!=='faces'||p.tool!=='flat'||model.dxf||model.assemblyParts||!singlePartXYZ(p)||
    p.leads?.enabled||p.restMachining||p.adaptiveEngagement||limits.assumesClearedAbove)return null;
 const spatial=p.operation==='adaptive3d',step=spatial?p.adaptiveLoad:p.step;
 if(!(step>=.001))return null;
 const indices=p.cadFaces!==undefined?cadFaceSelection(model,p.cadFaces).indices:p.areaFaces;
 if(!indices?.length)return null;
 const floor=model.triangles[indices[0]][2],faces=new Set(indices);
 if(!(floor<0))return null;
 for(const id of faces)if([2,5,8].some(k=>model.triangles[id][k]!==floor))return null;
 const margins=stockMargins(p),sides=[];
 for(const axis of [0,1])if(margins[axis]===0)for(const sign of [-1,1]){
  const edge=sign<0?0:model.size[axis];
  for(const side of openings(model,faces,floor,axis,edge,sign))sides.push(side);
 }
 if(!sides.length)return null;
 const cadGuard=p.cadFaces!==undefined?(model.cadTessellationToleranceMM??0):0;
 if(!Number.isFinite(cadGuard)||cadGuard<0)return null;
 const selected=selection??createSelectionGeometry(model,p),r=p.diameter/2,guard=r+p.allowance+.004+cadGuard;
 const depth=spatial||p.contourMultiLayer?p.depth:p.flute,opened=new Map();
 // Round each stepover down to whole NC increments. The transverse strokes
 // advance into the blank by at most one programmed stepover at a time.
 const pitch=Math.floor(step*1000)/1000;
 // Optional searches and cuts share one allowance across all layers. On
 // exhaustion keep the existing planner's entry, without truncating a cut.
 let budget=32768;
 return (vertex,level)=>{
  if((budget-=sides.length)<0)return null;
  const target=round(vertex),z=target[2];
  if(Math.abs(z-vertex[2])>1e-8||z<floor+p.allowance-1e-9||p.top-z+.004>Math.min(p.flute,p.reach??p.flute))return null;
  const distance=s=>s.sign*(s.edge-target[s.axis]);
  for(const s of sides.slice().sort((a,b)=>distance(a)-distance(b))){
   const {axis,across,edge,sign,lo,hi}=s;
   if(distance(s)<guard||target[across]<lo+guard||target[across]>hi-guard)continue;
   const start=target.slice();start[axis]=edge+sign*(r+.01);
   const air=round(start);
   if(sign*(air[axis]-edge)<r+.004)continue;
   const length=sign*(air[axis]-target[axis]),count=Math.ceil(length/pitch-1e-9);
   if(!Number.isSafeInteger(count)||count<1||2*count>budget)continue;
   for(const direction of [1,-1]){
    const key=[axis,sign,direction,target[0],target[1]].join(',');
    // A deeper pass may use only its own preceding, identical NC corridor.
    if((opened.get(key)??p.top)-z>depth+1e-8)continue;
    const q=target.slice();q[across]+=direction*r;
    const other=round(q)[across],left=Math.min(target[across],other)-guard,right=Math.max(target[across],other)+guard;
    if(left<lo||right>hi)continue;
    const inner=target[axis]-sign*guard,min=Math.min(inner,edge),max=Math.max(inner,edge);
    if(selected.cellClearance(...(axis===0?[min,left,max,right]:[left,min,right,max]))<0)continue;
    if(2*count>budget)continue;
    budget-=2*count;
    const row=[];
    let v=count%2?other:target[across],clear=true;
    for(let i=0;i<=count;i++){
     const point=air.slice();
     point[axis]-=sign*Math.min(length,i*pitch);point[across]=v;
     const a=round(point);
     if(i){
      v=v===other?target[across]:other;
      const b=a.slice();b[across]=v;
      if(Math.abs(a[axis]-row.at(-1)[axis])>step+1e-9||
         level.segmentClearance(row.at(-1),a)<guard||level.segmentClearance(a,b)<guard||
         fixtures&&(!fixtures.segmentClear(row.at(-1),a)||!fixtures.segmentClear(a,b))){clear=false;break;}
      row.push(a,b);
     }else row.push(a);
    }
    if(!clear||Math.hypot(row.at(-1)[0]-target[0],row.at(-1)[1]-target[1])>1e-9)continue;
    opened.set(key,z);
    row.pop(); // The original contour owns its first vertex and all arcs.
    return row;
   }
  }
  return null;
 };
}
