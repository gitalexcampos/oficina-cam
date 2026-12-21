import {contourIsolines} from '../2d/contours-2d.js';
import {sweptHeight} from '../../simulation/simulation.js';
import {createSurfaceOracle} from './surface-resolution.js';
import {finishingAssembly,zContourFacets,Z_CONTOUR_PRECLEAR_MESSAGE} from './z-contour.js';
import {createSelectionGeometry} from '../../geometry/selection-geometry.js';
import {scallopRefinement} from './scallop-refinement.js';

const epsilon=1e-8,gridBudget=260000;
const clamp=(v,lo,hi)=>Math.min(hi,Math.max(lo,v));
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);

export function validateScallop(p,model){
 if(p.scallopRefine!==undefined&&(p.operation!=='scallop'||typeof p.scallopRefine!=='boolean'))
  throw Error('Reforço de cobertura inválido para esta operação.');
 if(p.operation!=='scallop')return;
 if(model.dxf||p.tool!=='ball')throw Error('A Crista Constante exige um modelo 3D e uma fresa esférica.');
 if(!Number.isFinite(p.scallopHeight)||p.scallopHeight<.003||p.scallopHeight>Math.min(1,p.diameter/4))
  throw Error('Altura de crista inválida. Use de 0,003 a 1 mm, até um quarto do diâmetro da fresa.');
 if(!Number.isFinite(p.meshTolerance)||p.meshTolerance<.005||p.meshTolerance>1)
  throw Error('Use uma tolerância de percurso entre 0,005 e 1 mm para a Crista Constante.');
 const min=p.zSlopeMin??0,max=p.zSlopeMax??45;
 if(![min,max].every(Number.isFinite)||min<0||min>max||max>85)
  throw Error('Inclinação da Crista Constante inválida. Use limites de 0° a 85° em ordem crescente.');
}

function projectedGrid(model,facets,areas,limits,h,refine){
 let xmin=Infinity,ymin=Infinity,xmax=-Infinity,ymax=-Infinity;
 const identities=new Map();
 for(const facet of facets){
  identities.set(facet.index,facet.normal);
  for(const [x,y] of facet.vertices){xmin=Math.min(xmin,x);xmax=Math.max(xmax,x);ymin=Math.min(ymin,y);ymax=Math.max(ymax,y);}
 }
 const nx=Math.ceil((xmax-xmin)/h)+3,ny=Math.ceil((ymax-ymin)/h)+3;
 if(nx*ny>gridBudget)throw Error('A região excede a malha de amostragem da Crista Constante. Divida a seleção ou aumente a crista-alvo.');
 const x0=xmin-h,y0=ymin-h,n=nx*ny,z=new Float64Array(n).fill(-Infinity),normalZ=new Float32Array(n);
 const normalX=refine?new Float32Array(n):null,normalY=refine?new Float32Array(n):null;
 let cells=0;
 for(const [i,t] of model.triangles.entries()){
  const [x,y,height,bx,by,bz,cx,cy,cz]=t,ux=bx-x,uy=by-y,vx=cx-x,vy=cy-y,det=ux*vy-uy*vx;
  if(Math.abs(det)<1e-12)continue;
  const minX=Math.max(1,Math.ceil((Math.min(x,bx,cx)-x0)/h-epsilon)),maxX=Math.min(nx-2,Math.floor((Math.max(x,bx,cx)-x0)/h+epsilon));
  const minY=Math.max(1,Math.ceil((Math.min(y,by,cy)-y0)/h-epsilon)),maxY=Math.min(ny-2,Math.floor((Math.max(y,by,cy)-y0)/h+epsilon));
  cells+=Math.max(0,maxX-minX+1)*Math.max(0,maxY-minY+1);
  if(cells>24000000)throw Error('A região excede a malha de amostragem da Crista Constante. Divida a seleção ou aumente a crista-alvo.');
  const normal=identities.get(i),nz=normal?.[2]??0;
  for(let j=minY;j<=maxY;j++)for(let k=minX;k<=maxX;k++){
   const dx=x0+k*h-x,dy=y0+j*h-y,a=(dx*vy-dy*vx)/det,b=(ux*dy-uy*dx)/det;
   if(a<-epsilon||b<-epsilon||a+b>1+epsilon)continue;
   const at=j*nx+k,value=height+a*(bz-height)+b*(cz-height);
   const higher=value>z[at]+epsilon;
   if(higher||nz>normalZ[at]&&Math.abs(value-z[at])<=epsilon){
    if(higher)z[at]=value;
    normalZ[at]=nz;
    if(refine&&normal){normalX[at]=normal[0];normalY[at]=normal[1];}
   }
  }
 }
 const mask=new Uint8Array(n);
 const xy=i=>[x0+(i%nx)*h,y0+Math.floor(i/nx)*h];
 for(let i=0;i<n;i++)if(normalZ[i]&&z[i]>=limits.bottom-epsilon&&z[i]<=limits.top+epsilon){
  const [x,y]=xy(i);
  if(areas.every(area=>area.query(x,y).distance>=-epsilon))mask[i]=1;
 }
 return {nx,ny,n,x0,y0,h,z,normalX,normalY,normalZ,mask,xy};
}

function scallopDistance(grid,radius,spacing){
 const {nx,n,mask,z,h,normalZ}=grid;
 const field=new Float64Array(n).fill(Infinity),weight=new Float32Array(n).fill(1);
 const neighbors=[-1,1,-nx,nx,-nx-1,-nx+1,nx-1,nx+1];
 const heap=[];
 function enqueue(i,value){
  field[i]=value;
  let last=heap.length;heap.push([value,i]);
  while(last){
   const parent=(last-1)>>1;
   if(heap[parent][0]<=value)break;
   heap[last]=heap[parent];last=parent;
  }
  heap[last]=[value,i];
 }
 for(let i=0;i<n;i++){
  if(!mask[i]){field[i]=0;continue;}
  if(neighbors.slice(0,4).some(delta=>!mask[i+delta]))enqueue(i,.5*h/spacing);
  // Estimate curvature over a cutter-relevant neighborhood so that edges of
  // individual mesh facets do not determine the lateral spacing.
  const m=Math.max(2,Math.round(spacing/(2*h))),v=nx*m;
  if(i%nx>=m&&i%nx<nx-m&&[i-m,i+m,i-v,i+v].every(k=>mask[k])){
   const curvature=(4*z[i]-z[i-m]-z[i+m]-z[i-v]-z[i+v])*normalZ[i]**3/(2*(m*h)**2);
   weight[i]=Math.sqrt(clamp(1+radius*curvature,.72,2.4));
  }
 }
 let max=0;
 while(heap.length){
  const [value,i]=heap[0],last=heap.pop();
  if(heap.length){
   let parent=0;
   while(parent*2+1<heap.length){
    let child=parent*2+1;
    if(child+1<heap.length&&heap[child+1][0]<heap[child][0])child++;
    if(heap[child][0]>=last[0])break;
    heap[parent]=heap[child];parent=child;
   }
   heap[parent]=last;
  }
  if(value!==field[i])continue;
  max=Math.max(max,value);
  for(let j=0;j<neighbors.length;j++){
   const delta=neighbors[j],next=i+delta;
   if(!mask[next])continue;
   if(j>=4&&(!mask[i+Math.sign(j%2-.5)]||!mask[i+(j<6?-nx:nx)]))continue;
   const distance=value+Math.hypot(h*(j>=4?Math.SQRT2:1),z[next]-z[i])*(weight[i]+weight[next])/(2*spacing);
   if(distance<field[next])enqueue(next,distance);
  }
 }
 return {field,max};
}

// Sample the spherical sweep along the same linear segments that the post emits.
// Multiplying vertical stock error by the local normal's Z component estimates
// normal height; this is a simulation metric, not a bound on surface roughness.
export function scallopResidual(samples,segments,radius,allowance,target,prior=null){
 const pitch=Math.max(.25,radius),bins=new Map(),key=(x,y)=>x+65536*y;
 for(const {a,b} of segments){
  for(let y=Math.floor((Math.min(a[1],b[1])-radius)/pitch);y<=Math.floor((Math.max(a[1],b[1])+radius)/pitch);y++)
   for(let x=Math.floor((Math.min(a[0],b[0])-radius)/pitch);x<=Math.floor((Math.max(a[0],b[0])+radius)/pitch);x++){
    const k=key(x,y);
    if(!bins.has(k))bins.set(k,[]);
    bins.get(k).push({a,b});
   }
 }
 const values=[],residuals=[];let atTarget=0,above=0;
 for(const [x,y,z,nz] of samples){
  let height=Infinity;
  for(const {a,b} of bins.get(key(Math.floor(x/pitch),Math.floor(y/pitch)))??[])height=Math.min(height,sweptHeight(x,y,a,b,radius,true));
  // All original rows are retained. Replaying just the new sweep against
  // their pointwise residual is equivalent to taking the full lower envelope.
  const previous=prior?.[residuals.length]??Infinity;
  const remaining=Math.min(previous,Math.max(0,(height-z)*nz-allowance));
  const value=Number.isFinite(remaining)?remaining:null;
  residuals.push(value);
  if(value===null)continue;
  values.push(value);
  if(value<=target+1e-8)atTarget++;else above++;
 }
 values.sort((a,b)=>a-b);
 return {samples:samples.length,covered:values.length,above,atTarget,
  p95:values[Math.max(0,Math.ceil(values.length*.95)-1)]??null,max:values.at(-1)??null,residuals};
}

export function generateScallop(model,p,{origin,limits,leadProof,fixtureObstacles},progress=()=>{}){
 if(!p.zPrecleared)throw Error(Z_CONTOUR_PRECLEAR_MESSAGE);
 const {areas,facets}=zContourFacets(model,p,limits);
 if(!facets.length)throw Error('A seleção não contém superfícies na faixa de inclinação e alturas da Crista Constante.');
 const projected=createSelectionGeometry(model,{areaMode:'faces',areaFaces:facets.map(facet=>facet.index)});
 const radius=p.diameter/2,cadError=model.cadTessellationToleranceMM??0,target=p.scallopHeight;
 const spacing=2*Math.sqrt(target*(2*radius-target));
 const h=Math.max(.023,Math.min(.24,spacing/4,Math.sqrt(radius*p.meshTolerance)));
 const grid=projectedGrid(model,facets,areas,limits,h,p.scallopRefine),{nx,ny,x0,y0,mask,z,normalZ}=grid;
 const {field,max}=scallopDistance(grid,radius,spacing);
 if(max>340)throw Error('A região excede a malha de amostragem da Crista Constante. Divida a seleção ou aumente a crista-alvo.');
 const shell=p.allowance+cadError,assembly=finishingAssembly(model,p,cadError);
 const oracle=createSurfaceOracle(model,{...p,diameter:p.diameter+2*shell,allowance:0});
 const [ox,oy,oz]=origin.position,paths=[];
 let omitted=0,checks=0;
 const allowed=(x,y)=>{
  const i=Math.floor((x-x0)/h),j=Math.floor((y-y0)/h),a=j*nx+i;
  if(i<0||j<0||i>=nx-1||j>=ny-1)return false;
  return mask[a]+mask[a+1]+mask[a+nx]+mask[a+nx+1]===4;
 };
 const tip=([x,y])=>{
  x=ox+Number((x-ox).toFixed(3));y=oy+Number((y-oy).toFixed(3));
  if(!allowed(x,y))return null;
  const z=oz+Math.ceil((Math.max(limits.bottom,oracle.height(x,y)+shell+.001)-oz)*1000)/1000;
  return z<=limits.top+epsilon?[x,y,z]:null;
 };
 const clear=(a,b,cut)=>{
  if(++checks>280000)throw Error('A verificação da Crista Constante excedeu o limite. Divida a seleção.');
  const m=mix(a,b,.5);
  if(!allowed(m[0],m[1])||areas.some(area=>area.segmentClearance(a,b)<=epsilon)||projected.segmentClearance(a,b)<=epsilon)return false;
  if(cut&&m[2]-Math.max(limits.bottom,oracle.height(m[0],m[1])+shell)>p.meshTolerance)return false;
  if(oracle.violation([a[0],a[1],a[2]-shell],[b[0],b[1],b[2]-shell],true)>0)return false;
  return assembly.every(({height,oracle})=>oracle.violation([a[0],a[1],a[2]+height],[b[0],b[1],b[2]+height],true)<=0);
 };
 const certified=(a,b)=>clear(a,b,true);
 if(leadProof)leadProof.clear=(a,b)=>clear(a,b,false);
 if(leadProof?.fragments)leadProof.surfaceTip=tip;
 const checkedSpan=(a,b,fromTip=false)=>{
  // A join may cross several mask cells. Check every interval bounded by
  // grid crossings, including short slivers at the corners of trimmed faces.
  if(checks>=280000||!fromTip&&[a,b].some(([x,y,z])=>!allowed(x,y)||
    z-Math.max(limits.bottom,oracle.height(x,y)+shell)>p.meshTolerance+.001))return false;
  const cuts=[0,1];
  for(const [axis,start] of [[0,x0],[1,y0]]){
   const u=(a[axis]-start)/h,v=(b[axis]-start)/h;
   for(let k=Math.floor(Math.min(u,v))+1;k<Math.max(u,v);k++)cuts.push((k-u)/(v-u));
  }
  cuts.sort((u,v)=>u-v);
  for(let i=1;i<cuts.length;i++){
   const m=mix(a,b,(cuts[i-1]+cuts[i])/2);
   if(!allowed(m[0],m[1]))return false;
  }
  return certified(a,b);
 };
 if(leadProof?.fragments)leadProof.bridge=(a,b)=>checkedSpan(a,b);
 function cutLevel(level){
  for(const loop of contourIsolines(field,nx,ny,h,level)){
   let row=[];
   const flush=()=>{if(row.length>1)paths.push(row);row=[];};
   const add=(a,b,remaining)=>{
    if(!a||!b){flush();omitted++;return;}
    const gap=Math.hypot(a[0]-b[0],a[1]-b[1]);
    if(gap<epsilon)return;
    if(certified(a,b)){
     if(!row.length)row.push(a);
     row.push(b);return;
    }
    const mid=remaining>0&&gap>.009?tip(mix(a,b,.5)):null;
    if(mid){add(a,mid,remaining-1);add(mid,b,remaining-1);}
    else{flush();omitted++;}
   };
   let previous=tip([loop[0][0]+x0+h/2,loop[0][1]+y0+h/2]);
   for(let i=1;i<loop.length;i++){
    const next=tip([loop[i][0]+x0+h/2,loop[i][1]+y0+h/2]);
    add(previous,next,3);previous=next;
   }
   flush();
  }
 }
 // Start inside a complete band of selected grid cells. The metric then
 // varies each offset with the surface slope and estimated curvature.
 const first=Math.min(max*.95,Math.max(.34,h/spacing*1.34)),positions=[];
 for(let level=first;level<max;level+=.84)positions.push(level);
 if(max-(positions.at(-1)??0)>.46)positions.push(max-.19);
 for(const level of positions){
  progress({message:'Calculando passadas e verificando folga da Crista Constante…'});
  cutLevel(level);
 }
 const samples=[];
 for(let i=0;i<mask.length;i++)if(mask[i])samples.push([...grid.xy(i),z[i],normalZ[i]]);
 progress({message:'Estimando a crista pela varredura da fresa esférica…'});
 const segments=[];
 for(const row of paths)for(let i=1;i<row.length;i++)segments.push({a:row[i-1],b:row[i]});
 let {residuals,...audit}=scallopResidual(samples,segments,radius,p.allowance,target);
 if(p.scallopRefine){
  progress({message:'Verificando passadas adicionais da Crista Constante…'});
  const before=audit;
  let passes=0;
  if(before.atTarget<before.samples&&checks<245000){
   const extra=scallopRefinement({grid,field,positions,paths,p,radius,shell,limits,residuals,tip,fixtureObstacles,
    // The new endpoints come directly from tip(). Recheck every contact
    // between them but avoid two duplicate oracle queries per segment.
    certified:(a,b)=>checkedSpan(a,b,true),available:()=>checks<260000&&oracle.stats.facetChecks<12000000&&
     assembly.every(component=>component.oracle.stats.facetChecks<12000000)});
   if(extra.length){
    const additional=[];
    for(const row of extra)for(let i=1;i<row.length;i++)additional.push({a:row[i-1],b:row[i]});
    const revised=scallopResidual(samples,additional,radius,p.allowance,target,residuals);
    if(revised.covered>=before.covered&&revised.atTarget>before.atTarget){
     ({residuals,...audit}=revised);
     passes=extra.length;
     paths.splice(Math.max(1,paths.length-1),0,...extra);
    }
   }
  }
  // Never silently raise the requested top or remove a sample from the
  // denominator just because direct contact with this flat is out of range.
  let topLimited=0;
  for(let i=0;i<samples.length;i++)if(residuals[i]===null&&samples[i][3]>.999999&&
    samples[i][2]+shell+oracle.guard>limits.top+epsilon)topLimited++;
  audit.refinement={passes,beforeCovered:before.covered,beforeAtTarget:before.atTarget,topLimited};
 }
 if(!paths.length)throw Error('Nenhuma passada da Crista Constante pôde ser validada. Confira a região, as alturas e a fresa.');
 // Keep the target/coverage map conservative: a lead is not an additional
 // finishing pass. Audit its effect on all previously covered sample points
 // separately, without crediting a near miss as intentional coverage.
 if(leadProof)leadProof.audit=(rows,added)=>{
  const extras=[];
  for(const i of added)for(let j=1;j<rows[i].length;j++){
   const a=rows[i][j-1],b=rows[i][j];
   if(Math.min(a[2],b[2])<=limits.top+target)extras.push({a,b});
  }
  if(!extras.length)return {...audit,improved:0};
  const after=scallopResidual(samples,extras,radius,p.allowance,target).residuals;
  const values=[];let improved=0,atTarget=0;
  for(let i=0;i<residuals.length;i++){
   if(residuals[i]===null)continue;
   const value=Math.min(residuals[i],after[i]??Infinity);
   if(value<residuals[i]-epsilon)improved++;
   if(value<=target+epsilon)atTarget++;
   values.push(value);
  }
  values.sort((a,b)=>a-b);
  return {...audit,improved,atTarget,above:values.length-atTarget,
   p95:values[Math.max(0,Math.ceil(values.length*.95)-1)]??null,max:values.at(-1)??null};
 };
 const missed=[];let unresolved=0;
 for(let i=0;i<samples.length;i++)if(residuals[i]===null||residuals[i]>target+epsilon){
  unresolved++;
  if(unresolved%Math.max(1,Math.ceil((samples.length-audit.atTarget)/900))===0)missed.push(samples[i].slice(0,3));
 }
 return {paths,p,origin,limits,modelSize:model.size,scallop:{...audit,target,h,omitted,checkedShank:p.shankDiameter>0,
  checkedHolder:p.holderDiameter>0,cadError,missed}};
}
