import {dxfPaths,DXF_ARC_TOLERANCE} from '../../importers/dxf.js';
import {cutterProfile} from '../../tools/cutter.js';
import {createVCarveKernel} from './vcarve-kernel.js';

// All distances are in model millimetres. The normal of each oriented edge
// points into the material to engrave (CCW outer ring, CW holes).
const cache=new WeakMap(),eps=1e-8;
const invalid='Os contornos se cruzam, se tocam ou são ambíguos.';
const complex='O desenho excede o limite de cálculo do Entalhe em V.';
const inside=(p,ring)=>{
 let hit=false;
 for(let i=1;i<ring.length;i++){
  const a=ring[i-1],b=ring[i];
  if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<a[0]+(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1]))hit=!hit;
 }
 return hit;
};
function edge(a,b){
 const x=b[0]-a[0],y=b[1]-a[1],len=Math.hypot(x,y);
 return {a,b,x,y,len,nx:-y/len,ny:x/len,x0:Math.min(a[0],b[0]),x1:Math.max(a[0],b[0]),y0:Math.min(a[1],b[1]),y1:Math.max(a[1],b[1])};
}
function overlap(a,b,pad=0){return a.x0<=b.x1+pad&&a.x1>=b.x0-pad&&a.y0<=b.y1+pad&&a.y1>=b.y0-pad;}
function side(e,p){return e.x*(p[1]-e.a[1])-e.y*(p[0]-e.a[0]);}
function crosses(e,f){
 if(!overlap(e,f,eps))return false;
 const sign=n=>Math.abs(n)<eps?0:Math.sign(n);
 return sign(side(e,f.a))*sign(side(e,f.b))<=0&&sign(side(f,e.a))*sign(side(f,e.b))<=0;
}
function checkRings(rings,groups){
 const edges=[];
 for(const [ringId,sides] of groups.entries()){
  const ring=rings[ringId];
  for(const [i,e] of sides.entries()){
   if(e.len<eps)ring.invalid=true;
   const next=sides[(i+1)%sides.length];
   if(Math.abs(e.x*next.y-e.y*next.x)<eps&&e.x*next.x+e.y*next.y<0)ring.invalid=true;
   for(const f of edges){
    if(f.ring===ring&&(i===f.index+1||i===sides.length-1&&f.index===0))continue;
    const gap=(ring.curved ? DXF_ARC_TOLERANCE : 0)+(f.ring.curved ? DXF_ARC_TOLERANCE : 0);
    const uncertain=gap&&overlap(e,f,gap)&&Math.min(distanceSq(e,...f.a),distanceSq(e,...f.b),distanceSq(f,...e.a),distanceSq(f,...e.b))<=gap*gap;
    if(crosses(e,f)||uncertain){ring.invalid=true;f.ring.invalid=true;}
   }
   e.index=i;e.ring=ring;edges.push(e);
  }
 }
}
export const VCARVE_EDGE_LIMIT=5000;
export function vcarveTopology(drawing){
 if(cache.has(drawing))return cache.get(drawing);
 const rings=[],groups=[];let total=0;
 for(const path of dxfPaths(drawing)){
  if(path.kind!=='closed'||path.rule==='none')continue;
  const points=path.chains[0],sides=points.slice(1).map((p,i)=>edge(points[i],p));
  total+=sides.length;
  if(total>VCARVE_EDGE_LIMIT)throw Error(complex);
  const area=sides.reduce((sum,e)=>sum+e.a[0]*e.b[1]-e.b[0]*e.a[1],0)/2;
  const ring={id:path.id,group:path.group,rule:path.rule,circle:path.circle??path.drillCircle,points,area,parent:null,level:0,invalid:Math.abs(area)<eps,curved:path.approximated||path.segmentIds.some(id=>drawing.segments[id].c)};
  rings.push(ring);groups.push(sides);
 }
 const n=rings.length,flags=n?createVCarveKernel()?.topology(groups,rings,DXF_ARC_TOLERANCE):null;
 if(!flags)checkRings(rings,groups);
 for(const [i,r] of rings.entries()){
  // Diagonal entries mark ambiguous rings. Off-diagonal entries record
  // enclosing contours before application of the SVG fill rule.
  if(flags)r.invalid=!!flags[i*n+i];
  const parents=rings.filter((s,j)=>i!==j&&(flags?flags[i*n+j]:Math.abs(s.area)>Math.abs(r.area)&&inside(r.points[0],s.points))).sort((a,b)=>Math.abs(a.area)-Math.abs(b.area));
  r.ancestors=parents.map(p=>p.id);r.parent=r.ancestors[0]??null;r.level=parents.length;
 }
 let boundaries=rings;
 if(drawing.vectorPaths){
  const byId=new Map(rings.map(r=>[r.id,r]));
  function painted(contours){
   const winding=new Map();
   for(const r of contours)winding.set(r.group,(winding.get(r.group)??0)+Math.sign(r.area));
   return contours.some(r=>r.rule==='evenodd'?Math.abs(winding.get(r.group))%2!==0:winding.get(r.group)!==0);
  }
  boundaries=rings.filter(r=>{
   const outside=r.ancestors.map(id=>byId.get(id));
   return r.invalid||painted(outside)!==painted([...outside,r]);
  });
  const active=new Set(boundaries.map(r=>r.id));
  for(const r of boundaries){r.ancestors=r.ancestors.filter(id=>active.has(id));r.parent=r.ancestors[0]??null;r.level=r.ancestors.length;}
 }
 cache.set(drawing,boundaries);return boundaries;
}
export function vcarveRegions(drawing,ids){
 const rings=vcarveTopology(drawing);
 if(!Array.isArray(ids)||!ids.length)throw Error('Selecione uma região fechada do desenho.');
 const selected=new Set(ids);if(selected.size!==ids.length)throw Error('Selecione uma região fechada do desenho.');
 return ids.map(id=>{
  const root=rings.find(r=>r.id===id);
  if(!root)throw Error(drawing.vectorPaths?'Selecione uma borda preenchida. Use Trace para caminhos abertos ou sem preenchimento.':'O entalhe exige perfis fechados sem ramificações. Use Trace para caminhos abertos.');
  if(root.invalid)throw Error(invalid);
  if(root.level%2)throw Error('Este contorno é um furo preservado.');
  const holes=rings.filter(r=>r.parent===id);
  if(holes.some(r=>r.invalid))throw Error(invalid);
  const loops=[root,...holes].map((r,i)=>(r.area>0)===(i===0)?r.points:r.points.slice().reverse());
  const outer=root.circle,inner=holes[0]?.circle;
  const circular=outer&&(!holes.length||holes.length===1&&inner&&Math.hypot(outer.center[0]-inner.center[0],outer.center[1]-inner.center[1])<eps)
   ?{center:outer.center,outer:outer.radius,inner:inner?.radius??0}:null;
  const islands=rings.filter(r=>r.level%2===0&&!selected.has(r.id)&&r.ancestors.find(a=>selected.has(a))===id).map(r=>({id:r.id,points:r.points}));
  return {id,loops,circular,islands,holes:holes.map(r=>r.id),arcMargin:[root,...holes].some(r=>r.curved) ? DXF_ARC_TOLERANCE : 0};
 });
}
export function vcarvePick(drawing,xy){
 const ring=vcarveTopology(drawing).filter(r=>inside(xy,r.points)).sort((a,b)=>b.level-a.level)[0];
 if(!ring)throw Error('Selecione uma região fechada do desenho.');
 vcarveRegions(drawing,[ring.id]);return ring.id;
}
function distanceSq(e,x,y){
 const ax=x-e.a[0],ay=y-e.a[1],t=Math.min(1,Math.max(0,(ax*e.x+ay*e.y)/(e.len*e.len)));
 return (ax-t*e.x)**2+(ay-t*e.y)**2;
}
// The swept disk has a linearly varying radius. On each of the three
// projection intervals of a finite edge, distance² - radius² is quadratic.
function minimumGap(e,a,b,r,s){
 const dx=b[0]-a[0],dy=b[1]-a[1],dr=s-r,den=e.len*e.len;
 const u=((a[0]-e.a[0])*e.x+(a[1]-e.a[1])*e.y)/den,du=(dx*e.x+dy*e.y)/den;
 const ts=[0,1];
 if(du)for(const v of [0,1]){const t=(v-u)/du;if(t>0&&t<1)ts.push(t);}
 ts.sort((x,y)=>x-y);
 const gap=t=>distanceSq(e,a[0]+dx*t,a[1]+dy*t)-(r+dr*t)**2;
 let min=Infinity;
 for(let i=1;i<ts.length;i++){
  const l=ts[i-1],h=ts[i],f=gap(l),g=gap(h),m=gap((l+h)/2),A=2*(f+g-2*m),B=g-f-A;
  min=Math.min(min,f,g);
  if(A>0){const k=-B/(2*A);if(k>0&&k<1)min=Math.min(min,gap(l+(h-l)*k));}
 }
 return min;
}
function footprintContains(a,b,r,s,x,y){
 const dx=b[0]-a[0],dy=b[1]-a[1],ax=x-a[0],ay=y-a[1],dr=s-r,A=dx*dx+dy*dy-dr*dr;
 const at=t=>(ax-t*dx)**2+(ay-t*dy)**2-(r+t*dr)**2;
 const t=A>0?Math.min(1,Math.max(0,(ax*dx+ay*dy+r*dr)/A)):0;
 return Math.min(at(t),at(1))<=0;
}
function residualMap(loops,rows,profile,stockTop,maxDepth,native){
 const outer=loops[0],xs=outer.map(q=>q[0]),ys=outer.map(q=>q[1]),x0=Math.min(...xs),y0=Math.min(...ys),w=Math.max(...xs)-x0,h=Math.max(...ys)-y0;
 const cell=Math.max(.025,w/180,h/180),nx=Math.ceil(w/cell),ny=Math.ceil(h/cell);
 if(native){
  const map=native.residual(rows,x0,y0,cell,nx,ny);
  if(!map)throw Error(complex);
  return map;
 }
 const covered=new Uint8Array(nx*ny),floorCut=new Uint8Array(nx*ny),wallBand=new Uint8Array(nx*ny);
 let visits=0;
 function paint(mask,a,b,r,s){
  const R=Math.max(r,s);
  const lo=Math.max(0,Math.floor((Math.min(a[0],b[0])-R-x0)/cell)),hi=Math.min(nx-1,Math.floor((Math.max(a[0],b[0])+R-x0)/cell));
  const bot=Math.max(0,Math.floor((Math.min(a[1],b[1])-R-y0)/cell)),top=Math.min(ny-1,Math.floor((Math.max(a[1],b[1])+R-y0)/cell));
  visits+=(hi-lo+1)*(top-bot+1);if(visits>40000000)throw Error(complex);
  for(let j=bot;j<=top;j++)for(let k=lo;k<=hi;k++)if(!mask[j*nx+k]&&footprintContains(a,b,r,s,x0+(k+.5)*cell,y0+(j+.5)*cell))mask[j*nx+k]=1;
 }
 // Check stock at the surface and at the depth-limited floor (within two NC
 // increments). A wide region can be touched at the surface yet retain a ridge.
 const floorPlane=stockTop-maxDepth+.002,wallRadius=profile.radiusAtHeight(maxDepth);
 for(const loop of loops)for(let i=1;i<loop.length;i++)paint(wallBand,loop[i-1],loop[i],wallRadius,wallRadius);
 for(const row of rows)for(let i=1;i<row.length;i++){
  let a=row[i-1],b=row[i];
  paint(covered,a,b,profile.radiusAtHeight(stockTop-a[2]),profile.radiusAtHeight(stockTop-b[2]));
  if(a[2]>floorPlane&&b[2]>floorPlane)continue;
  if((a[2]>floorPlane)!==(b[2]>floorPlane)){
   const t=(floorPlane-a[2])/(b[2]-a[2]),q=a.map((v,k)=>v+(b[k]-v)*t);
   if(a[2]>floorPlane)a=q;else b=q;
  }
  paint(floorCut,a,b,profile.radiusAtHeight(floorPlane-a[2]),profile.radiusAtHeight(floorPlane-b[2]));
 }
 const spans=[];
 for(let j=0;j<ny;j++){
  const y=y0+(j+.5)*cell,intersections=[];
  for(const loop of loops)for(let i=1;i<loop.length;i++){
   const a=loop[i-1],b=loop[i];if((a[1]>y)!==(b[1]>y))intersections.push(a[0]+(y-a[1])*(b[0]-a[0])/(b[1]-a[1]));
  }
  intersections.sort((a,b)=>a-b);
  for(let i=1;i<intersections.length;i+=2){
   const end=Math.min(nx,Math.ceil((intersections[i]-x0)/cell-.5));let start=null;
   for(let k=Math.max(0,Math.ceil((intersections[i-1]-x0)/cell-.5));k<=end;k++){
    if(k<end&&(!covered[j*nx+k]||!wallBand[j*nx+k]&&!floorCut[j*nx+k])){if(start===null)start=k;}
    else if(start!==null){spans.push([x0+start*cell,y-cell/2,x0+k*cell,y+cell/2]);start=null;}
   }
  }
 }
 return {cell,spans};
}
const regionWorkLimit=30000000,ringSampleLimit=100000;
function edgeSamples(e,prev,cap,spacing){
 const n=Math.ceil(e.len/spacing);
 const turn=Math.atan2(prev.nx*e.ny-prev.ny*e.nx,prev.nx*e.nx+prev.ny*e.ny);
 return {n,turn,fan:turn<0?Math.ceil(-turn*cap/spacing):0};
}

// Budget only. It cannot certify the medial path, tip clearance or residual maps.
export function estimateVCarveWork(drawing,p,depth){
 const profile=cutterProfile(p),limit=Math.min(depth,p.flute,profile.coneHeight);
 const regions=vcarveRegions(drawing,p.dxfProfileIds);
 const spacing=Math.max(.03,Math.min(.2,p.meshTolerance??.1));
 const kernel=createVCarveKernel();
 let work=0,largest=0;
 for(const region of regions){
  const loops=region.loops.map(loop=>loop.slice(1).map((b,i)=>edge(loop[i],b)));
  const edges=loops.flat(),cap=profile.radiusAtHeight(limit)+region.arcMargin+.0015;
  largest=Math.max(largest,edges.length);
  if(region.circular)continue; // analytic branch, no polygonal sampling
  const native=kernel?.region(loops,p,limit,region.arcMargin,cap)?kernel:null;
  let offset=0;
  for(const sides of loops){
   let samples=0;
   for(let i=0;i<sides.length;i++){
    const e=sides[i],{n,fan}=edgeSamples(e,sides[(i+sides.length-1)%sides.length],cap,spacing);
    let near=native?native.near(offset++):0;
    if(!native)for(const other of edges)if(overlap(e,other,2*cap+.002))near++;
    samples+=n+fan+1;
    work+=(n+fan+1)*(near+edges.length);
    if(samples>ringSampleLimit||work>regionWorkLimit)return {fits:false,work,largest};
   }
  }
 }
 return {fits:regions.length>0,work,largest};
}

export function planVectorCarve(drawing,p,maxDepth,quantize){
 const profile=cutterProfile(p),radius=q=>profile.radiusAtHeight(p.top-q[2]),regions=vcarveRegions(drawing,p.dxfProfileIds);
 const kernel=createVCarveKernel();
 const paths=[],maps=[];let work=0,holes=0,rejected=0,tipLimited=false;
 for(const region of regions){
  const loops=region.loops,groups=loops.map(loop=>loop.slice(1).map((b,i)=>edge(loop[i],b))),edges=groups.flat();
  const margin=region.arcMargin+.0015,cap=profile.radiusAtHeight(maxDepth)+margin,rows=[],seen=new Set();
  const native=kernel?.region(groups,p,maxDepth,region.arcMargin,cap)?kernel:null;
  let offset=0;
  holes+=region.holes.length;
  // Largest tangent disk along the inward normal, stopping at a second edge
  // or the active depth cap. Tangent disks on this ray are nested.
  function sample(x,y,nx,ny,near){
   if(native){
    const point=native.sample(x,y,nx,ny);
    if(point===1)tipLimited=true;
    if(point===0||point===1)return null;
    const q=quantize(point);
    return q[2]<p.top-1e-9?q:null;
   }
   const fits=r=>near.every(e=>distanceSq(e,x+r*nx,y+r*ny)>=(r-1e-9)**2);
   let r=cap;
   if(!fits(cap)){let lo=0,hi=cap;for(let k=0;k<25;k++){const m=(lo+hi)/2;if(fits(m))lo=m;else hi=m;}r=lo;}
   const depth=Math.min(maxDepth,profile.offset(Math.max(0,r-margin)));
   if(depth<.001){if(p.tipDiameter>0&&r-margin<p.tipDiameter/2)tipLimited=true;return null;}
   const q=quantize([x+nx*r,y+ny*r,p.top-depth]);
   return q[2]<p.top-1e-9?q:null;
  }
  function safe(a,b){
   if(native)return native.safe(a,b);
   const R=radius(a)+region.arcMargin,S=radius(b)+region.arcMargin,pad=Math.max(R,S);
   const box={x0:Math.min(a[0],b[0]),x1:Math.max(a[0],b[0]),y0:Math.min(a[1],b[1]),y1:Math.max(a[1],b[1])};
   return edges.every(e=>!overlap(e,box,pad)||minimumGap(e,a,b,R,S)>=-1e-10);
  }
  function emit(samples){
   let row=[],previous=null;
   function end(){if(row.length){rows.push(row);row=[];}}
   for(const q of samples){
    if(!q){end();previous=null;continue;}
    if(native?!native.safe(q,q,true):!inside(q,loops[0])||loops.slice(1).some(hole=>inside(q,hole))||!safe(q,q)){rejected++;end();previous=null;continue;}
    if(previous){
     const u=previous.join(','),v=q.join(',');
     if(u===v)continue;
     const key=u<v?u+';'+v:v+';'+u;
     if(seen.has(key))end();
     else if(safe(previous,q)){
      if(!row.length)row.push(previous);
      row.push(q);seen.add(key);
     }else{rejected++;end();}
    }
    previous=q;
   }
   end();
   // A fully converged medial locus can be a single plunge, as in a disk.
   if(!rows.length&&previous&&samples.every(q=>!q||q.every((v,i)=>v===previous[i])))rows.push([previous,previous]);
  }
  if(region.circular){
   // For concentric DXF circles the medial locus and both limiting offsets
   // are analytic. Keep one continuous pass around each required radius.
   const {center,outer,inner}=region.circular,clearance=inner?(outer-inner)/2:outer;
   const guard=2*region.arcMargin+.002,reach=Math.min(profile.radiusAtHeight(maxDepth)+guard,clearance);
   const depth=Math.min(maxDepth,profile.offset(Math.max(0,reach-guard)));
   if(depth<.001&&p.tipDiameter>0)tipLimited=true;
   if(depth>=.001){
    const radii=[outer-reach];
    if(inner&&outer-inner>2*reach+eps)radii.push(inner+reach);
    for(const r of radii){
     const n=r<eps?1:Math.max(24,Math.ceil(Math.PI/Math.acos(Math.max(-1,1-.0005/r))));
     if(n*edges.length>regionWorkLimit)throw Error(complex);
     const row=Array.from({length:n},(_,i)=>quantize([center[0]+r*Math.cos(2*Math.PI*i/n),center[1]+r*Math.sin(2*Math.PI*i/n),p.top-depth]));
     row.push(row[0]);
     for(let i=1;i<row.length;i++)if(!safe(row[i-1],row[i]))throw Error('A varredura do V não passou na verificação de borda.');
     rows.push(row);
    }
   }
  }else for(const sides of groups){
   // One chain per boundary. Breaks and unverified chords always retract.
   const samples=[];
   for(let i=0;i<sides.length;i++){
    const e=sides[i],prev=sides[(i+sides.length-1)%sides.length],near=native?null:edges.filter(f=>overlap(e,f,2*cap+.002));
    const nearCount=native?native.near(offset++):near.length;
    const spacing=Math.max(.03,Math.min(.2,p.meshTolerance??.1)),{n,turn,fan}=edgeSamples(e,prev,cap,spacing);
    work+=(fan+n+1)*(nearCount+edges.length);
    if(work>regionWorkLimit||samples.length+n+fan>ringSampleLimit)throw Error(complex);
    for(let j=0;j<fan;j++){
     const a=Math.atan2(prev.ny,prev.nx)+turn*j/fan;
     samples.push(sample(e.a[0],e.a[1],Math.cos(a),Math.sin(a),near));
    }
    const along=t=>sample(e.a[0]+e.x*t,e.a[1]+e.y*t,e.nx,e.ny,near);
    let last=along(0);samples.push(last);
    for(let j=1;j<=n;j++){
     const next=along(j/n);
     if(Boolean(last)!==Boolean(next)){
      // Locate the last fitting tip near a corner, independently of the
      // nominal spacing along the edge. Keep a break on the non-cut side.
      let lo=(j-1)/n,hi=j/n,limit=last??next;
      while((hi-lo)*e.len>.0005){
       const mid=(lo+hi)/2,q=along(mid);
       if(q)limit=q;
       if(Boolean(q)===Boolean(last))lo=mid;else hi=mid;
      }
      samples.push(limit);
     }
     samples.push(next);last=next;
    }
   }
   emit(samples);
  }
  paths.push(...rows);maps.push(residualMap(loops,rows,profile,p.top,maxDepth,native));
 }
 if(!paths.length)throw Error('A ponta não cabe nas regiões selecionadas na profundidade disponível.');
 let minDepth=Infinity,peakDepth=0;
 for(const row of paths)for(const q of row){minDepth=Math.min(minDepth,p.top-q[2]);peakDepth=Math.max(peakDepth,p.top-q[2]);}
 const residualArea=maps.reduce((area,m)=>area+m.spans.reduce((sum,[x,y,X,Y])=>sum+(X-x)*(Y-y),0),0);
 return {paths,vcarve:{holes,maps,minDepth,peakDepth,peakWidth:2*profile.radiusAtHeight(peakDepth),residualArea,rejected,tipLimited}};
}
