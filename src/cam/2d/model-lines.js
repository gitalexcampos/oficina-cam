import {stepLinesForModel} from '../../importers/step-profiles.js';

// All coordinates are in the oriented model frame (before G54). Drawing and
// picking must use the same projection as the rendered triangles.
const cache=new WeakMap(),epsilon=1e-7;
const point=q=>Array.isArray(q)&&q.length===3&&q.every(Number.isFinite);
const compare=(a,b)=>Math.abs(a[0]-b[0])>epsilon?a[0]-b[0]:a[1]-b[1];
const edgePoint=(t,i)=>[t[i*3],t[i*3+1],t[i*3+2]];

function normal(t){
 const x=t[3]-t[0],y=t[4]-t[1],z=t[5]-t[2],u=t[6]-t[0],v=t[7]-t[1],w=t[8]-t[2];
 const nx=y*w-z*v,ny=z*u-x*w,nz=x*v-y*u,length=Math.hypot(nx,ny,nz);
 return length?[nx/length,ny/length,nz/length]:null;
}

// Preserve each original mesh segment. No welding of near vertices, fitting
// of curves or extension across gaps. A lone boundary or a clear crease is
// selectable. Coplanar diagonals, smooth seams and non-manifold edges are not.
function meshLines(triangles){
 const edges=new Map(),crease=Math.cos(20*Math.PI/180);
 for(let i=0;i<triangles.length;i++){
  const t=triangles[i];
  let n;
  for(let j=0;j<3;j++){
   const k=(j+1)%3;
   if(Math.abs(t[3*j+2]-t[3*k+2])>epsilon)continue;
   const a=edgePoint(t,j),b=edgePoint(t,k);
   if(Math.hypot(b[0]-a[0],b[1]-a[1])<.001)continue;
   const key=compare(a,b)<0?a+'|'+b:b+'|'+a,previous=edges.get(key);
   if(n===undefined)n=normal(t);
   if(!n||previous<=0){edges.set(key,0);continue;}
   if(previous===undefined){edges.set(key,3*i+j+1);continue;}
   const other=normal(triangles[Math.floor((previous-1)/3)]);
   // The absolute dot product also rejects reversed coplanar triangles.
   const dot=n[0]*other[0]+n[1]*other[1]+n[2]*other[2];
   edges.set(key,Math.abs(dot)<crease?-previous:0);
  }
 }
 const lines=[];
 for(const value of edges.values())if(value){
  const index=Math.abs(value)-1,t=triangles[Math.floor(index/3)],j=index%3;
  lines.push({id:'mesh-'+index,a:edgePoint(t,j),b:edgePoint(t,(j+1)%3)});
 }
 return lines;
}

export function modelContourLines(model,{source,original=model}={}){
 if(!model?.triangles?.length||model.dxf||model.assemblyParts)return [];
 const step=source?.step,requiresCAD=!!(step||model.cadFaceRanges||source?.format==='step');
 if(requiresCAD&&!step)return [];
 const cached=cache.get(model);
 if(cached?.original===original&&cached.step===step&&cached.triangles===model.triangles)return cached.lines;
 let candidates;
 try{candidates=step?stepLinesForModel(source,original,model):meshLines(model.triangles);}
 catch{return [];} // An unreadable STEP is never replaced with mesh edges.
 const [w,d,h]=model.size;
 const inBounds=([x,y,z])=>x>=-.06&&x<=w+.06&&y>=-.06&&y<=d+.06&&z>=-h-.06&&z<=.06;
 const lines=[];
 for(let {id,a,b} of candidates){
  if(!point(a)||!point(b)||!inBounds(a)||!inBounds(b)||Math.abs(a[2]-b[2])>epsilon||
     Math.hypot(b[0]-a[0],b[1]-a[1])<.001)continue;
  if(compare(a,b)>0)[a,b]=[b,a];
  lines.push(Object.freeze({id,a:Object.freeze(a),b:Object.freeze(b)}));
 }
 const byId=new Map(lines.map(line=>[line.id,line]));
 cache.set(model,{original,step,triangles:model.triangles,lines:Object.freeze(lines),byId});
 return lines;
}

// A reused CAD number or triangle index is not enough to recover a selection.
export function resolveModelContourLine(model,saved,options){
 if(!point(saved?.a)||!point(saved?.b)||!modelContourLines(model,options).length)return null;
 const line=cache.get(model).byId.get(saved.id);
 const same=(a,b)=>a.every((n,i)=>Math.abs(n-b[i])<=epsilon);
 return line&&same(line.a,saved.a)&&same(line.b,saved.b)?line:null;
}

function occluded(triangles,project,x,y,depth){
 for(const t of triangles){
  const a=project(edgePoint(t,0)),b=project(edgePoint(t,1)),c=project(edgePoint(t,2));
  if(Math.max(a[2],b[2],c[2])<=depth+epsilon)continue;
  const det=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1]);
  if(Math.abs(det)<1e-9)continue;
  const u=((b[1]-c[1])*(x-c[0])+(c[0]-b[0])*(y-c[1]))/det;
  const v=((c[1]-a[1])*(x-c[0])+(a[0]-c[0])*(y-c[1]))/det;
  if(u< -1e-9||v< -1e-9||u+v>1+1e-9)continue;
  if(u*a[2]+v*b[2]+(1-u-v)*c[2]>depth+epsilon)return true;
 }
 return false;
}

export function pickModelContourLine(model,project,x,y,options={}){
 if(typeof project!=='function'||!Number.isFinite(x)||!Number.isFinite(y))return null;
 const {lines=modelContourLines(model,options),tolerance=10}=options,candidates=[];
 for(const line of lines){
  const a=project(line.a),b=project(line.b);
  const dx=b[0]-a[0],dy=b[1]-a[1],length2=dx*dx+dy*dy;
  if(length2<1)continue;
  const fraction=Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/length2));
  const px=a[0]+fraction*dx,py=a[1]+fraction*dy,distance=Math.hypot(x-px,y-py);
  if(distance<=tolerance)candidates.push({line,px,py,distance,depth:a[2]+fraction*(b[2]-a[2])});
 }
 candidates.sort((a,b)=>a.distance-b.distance||b.depth-a.depth);
 let hit=null,checked=0;
 for(const item of candidates){
  if(hit&&item.distance>hit.distance+.75)break;
  // A dense cluster needs a closer view. Bound expensive depth tests on
  // large meshes, and never choose a line when a competing one is unresolved.
  if(++checked>12)return null;
  if(!model.dxf&&occluded(model.triangles,project,item.px,item.py,item.depth))continue;
  if(hit)return null;
  hit=item;
 }
 return hit?.line??null;
}
