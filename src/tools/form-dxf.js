import {DXF_JOIN_TOLERANCE,DXF_UNITS,readDXF} from '../importers/dxf.js';
import {normalizeFormProfile} from './form-profile.js';

const formDxfError=()=>Error('Use uma única cadeia aberta de linhas e arcos, com o eixo em X0 e o raio em X positivo.');

// Use the native DXF entities, not the discretized drawing or its bounding
// box. Subtracting min X would silently change the tool's tip diameter.
export function importFormDxf(text,unit,allowUndercut=false){
 let parsed;
 try{parsed=readDXF(text);}catch{throw formDxfError();}
 const source=parsed.unit||unit;
 if(!Object.hasOwn(DXF_UNITS,source))throw Error('Escolha a unidade do DXF.');
 if(Object.keys(parsed.skipped).length||parsed.segments.length>255)throw formDxfError();
 const scale=DXF_UNITS[source],epsilon=DXF_JOIN_TOLERANCE,nodes=[];
 function endpoint([x,y]){
  const r=Math.abs(x*scale)<1e-12?0:x*scale,z=y*scale;
  if(!Number.isFinite(r)||!Number.isFinite(z)||r<0)throw formDxfError();
  const matches=nodes.filter(n=>Math.hypot(n.r-r,n.z-z)<=epsilon);
  if(matches.length>1)throw formDxfError();
  if(matches.length)return matches[0];
  const node={r,z,edges:[]};nodes.push(node);return node;
 }
 // Undercuts invalidate a radial sort. Trace an unbranched chain from
 // its low end, reversing the signed bulge with the edge when necessary.
 for(const edge of parsed.segments){
  if(edge.full||edge.ring!==undefined)throw formDxfError();
  const a=endpoint(edge.a),b=endpoint(edge.b);
  if(a===b||a.edges.length>=2||b.edges.length>=2)throw formDxfError();
  const bulge=edge.c?Math.tan(edge.s/4):0;
  a.edges.push({to:b,bulge});b.edges.push({to:a,bulge:-bulge});
 }
 const ends=nodes.filter(n=>n.edges.length===1).sort((a,b)=>a.z-b.z);
 if(ends.length!==2||ends[1].z-ends[0].z<=epsilon)throw formDxfError();
 const points=[],base=ends[0].z;
 let current=ends[0],previous=null;
 while(current){
  const next=current.edges.find(e=>e.to!==previous),last=points.at(-1);
  const point={r:current.r,z:current.z-base};
  if(last)for(const key of ['r','z'])if(Math.abs(point[key]-last[key])<1e-12)point[key]=last[key];
  if(next?.bulge)point.bulge=next.bulge;
  points.push(point);previous=current;current=next?.to;
 }
 if(points.length!==parsed.segments.length+1)throw formDxfError();
 return normalizeFormProfile({points,reference:'tip',allowUndercut});
}
