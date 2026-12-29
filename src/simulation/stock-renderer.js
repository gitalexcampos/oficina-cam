import {stockMaterialId,createStockMaps,stockSurfaceShader,stockSurfaceSample,stockContact} from './stock-materials.js';

// Height samples are retained at their exact cell centers. Interpolation adds
// vertices between samples; it never filters the stock or changes its volume.
function stockRendererValidate(stock){
 const {nx,ny,dx,dy,x0,y0,bottom,heights}=stock;
 if(!Number.isInteger(nx)||!Number.isInteger(ny)||nx<1||ny<1||nx*ny>1100000||!heights||heights.length!==nx*ny||![dx,dy,x0,y0,bottom].every(Number.isFinite)||dx<=0||dy<=0)throw Error('Malha de simulação inválida.');
}
function stockRendererFields(stock){
 stockRendererValidate(stock);const count=stock.nx*stock.ny;
 const fields={x:new Uint8Array(count),y:new Uint8Array(count),normals:new Float32Array(count*3),edges:0,maxHeight:stock.bottom};
 for(const height of stock.heights){if(!Number.isFinite(height)||height<stock.bottom-1e-6)throw Error('Altura de simulação inválida.');fields.maxHeight=Math.max(fields.maxHeight,height);}
 stockRendererUpdateFields(stock,fields,0,0,stock.nx-1,stock.ny-1);return fields;
}
function stockRendererUpdateFields(stock,fields,xlo,ylo,xhi,yhi){
 const {nx,ny,dx,dy,heights}=stock;xlo=Math.max(0,xlo);ylo=Math.max(0,ylo);xhi=Math.min(nx-1,xhi);yhi=Math.min(ny-1,yhi);
 // A large isolated jump is a ledge; a steep but consistent ramp is not.
 const steep=(delta,before,after,spacing)=>{const flank=Math.max(delta*before>0?Math.abs(before):0,delta*after>0?Math.abs(after):0);return Math.abs(delta)>Math.max(2*spacing,3*flank,1e-6)?1:0;};
 const separate=(k,q)=>heights[k]!==heights[q]&&(stock.formVoids?.has(k)||stock.formVoids?.has(q)||
  stock.undercut&&(heights[k]===stock.bottom||heights[q]===stock.bottom));
 for(let j=ylo;j<=yhi;j++)for(let i=Math.max(0,xlo-1);i<=Math.min(nx-2,xhi);i++){const k=j*nx+i,a=heights[k],b=heights[k+1],value=separate(k,k+1)?1:steep(b-a,i?a-heights[k-1]:0,i+2<nx?heights[k+2]-b:0,dx);fields.edges+=value-fields.x[k];fields.x[k]=value;}
 for(let j=Math.max(0,ylo-1);j<=Math.min(ny-2,yhi);j++)for(let i=xlo;i<=xhi;i++){const k=j*nx+i,a=heights[k],b=heights[k+nx],value=separate(k,k+nx)?1:steep(b-a,j?a-heights[k-nx]:0,j+2<ny?heights[k+2*nx]-b:0,dy);fields.edges+=value-fields.y[k];fields.y[k]=value;}
 for(let j=ylo;j<=yhi;j++)for(let i=xlo;i<=xhi;i++){
  const k=j*nx+i,z=heights[k],left=i>0&&!fields.x[k-1],right=i+1<nx&&!fields.x[k],down=j>0&&!fields.y[k-nx],up=j+1<ny&&!fields.y[k];
  const gx=left&&right?(heights[k+1]-heights[k-1])/(2*dx):right?(heights[k+1]-z)/dx:left?(z-heights[k-1])/dx:0;
  const gy=down&&up?(heights[k+nx]-heights[k-nx])/(2*dy):up?(heights[k+nx]-z)/dy:down?(z-heights[k-nx])/dy:0,length=Math.hypot(gx,gy,1);
  fields.normals[k*3]=-gx/length;fields.normals[k*3+1]=-gy/length;fields.normals[k*3+2]=1/length;
 }
}
// The top surface alone cannot describe an overhang. Add the floors and
// downward-facing ceilings of the sparse voids, then intersect the solid
// bands on each side with the air on the other side of the shared edge.
function stockUndercutTile(stock,vertex,triangle,wallSegment){
 const {formVoids,heights,nx,x0,y0,dx,dy,bottom}=stock,cache=new Map();
 const empty=[],edgeCorners=[[1,2],[3,2],[0,3],[0,1]];
 function column(k){
  if(!formVoids?.has(k))return empty;
  if(cache.has(k))return cache.get(k);
  const holes=formVoids.get(k),bands=[],x=k%nx;
  for(let n=0;n<holes.length;n+=2){
   const floor=holes[n],z=holes[n+1],limit=holes[n+2]??heights[k];
   // A dovetail shares a floor. A horizontal barrel flank instead has
   // two curved faces symmetric about the same equator. Interpolate those
   // together only for one unclipped band, never across a solid web.
   let mirror=false;
   const neighbor=index=>{
    const adjacent=formVoids.get(index);
    if(stock.barrelBands&&holes.length===2&&adjacent?.length===2&&floor>bottom&&adjacent[0]>bottom&&
       adjacent[0]!==floor&&Math.abs(adjacent[0]+adjacent[1]-floor-z)<1e-8){
     mirror=true;return adjacent[1];
    }
    if(adjacent)for(let j=0;j<adjacent.length;j+=2)if(adjacent[j]===floor)return adjacent[j+1];
   };
   const slope=(a,b)=>a===undefined?(b??z)-z:b===undefined?z-a:(b-a)/2;
   const gx=slope(x?neighbor(k-1):undefined,x+1<nx?neighbor(k+1):undefined);
   const gy=slope(neighbor(k-nx),neighbor(k+nx));
   const span=mirror?Math.min((z-floor)/2,limit-z,floor-bottom):0;
   const cap=value=>mirror?Math.min(z+span,Math.max(z-span,value)):Math.min(limit,Math.max(floor,value));
   const roof=[cap(z-(gx+gy)/2),cap(z+(gx-gy)/2),cap(z+(gx+gy)/2),cap(z+(gy-gx)/2)];
   bands.push({floor,roof,base:mirror?roof.map(h=>floor+z-h):null});
  }
  cache.set(k,bands);return bands;
 }
 function quad(x,y,width,h,z,down){
  const gx=(z[1]+z[2]-z[0]-z[3])/(2*width),gy=(z[2]+z[3]-z[0]-z[1])/(2*h);
  const nz=(down?-1:1)/Math.hypot(gx,gy,1),vx=(a,b,c)=>vertex(a,b,c,-gx*nz,-gy*nz,nz);
  const a=vx(x,y,z[0]),b=vx(x+width,y,z[1]),c=vx(x+width,y+h,z[2]),d=vx(x,y+h,z[3]);
  if(down){triangle(a,c,b);triangle(a,d,c);}else{triangle(a,b,c);triangle(a,c,d);}
 }
 function surfaces(i,j,k){
  const x=x0+i*dx,y=y0+j*dy;
  for(const {floor,roof,base} of column(k)){
   if(floor>bottom)quad(x,y,dx,dy,base??[floor,floor,floor,floor],false);
   quad(x,y,dx,dy,roof,true);
  }
 }
 function limits(k,side,a,b){
  const [u,v]=edgeCorners[side],levels=[bottom,bottom];
  for(const {floor,roof,base} of column(k))levels.push(base?.[u]??floor,base?.[v]??floor,roof[u],roof[v]);
  levels.push(a,b,Infinity,Infinity);return levels;
 }
 function edge(k,q,side,a,b,c,d,ax,ay){
  const left=limits(k,side,a[2],b[2]),right=limits(q,(side+2)%4,c[2],d[2]);
  const point=(t,z)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,z];
  function expose(solid,air,sign){
   for(let i=0;i+3<solid.length;i+=4)for(let j=2;j+3<air.length;j+=4){
    const la=Math.max(solid[i],air[j]),lb=Math.max(solid[i+1],air[j+1]);
    const ha=Math.min(solid[i+2],air[j+2]),hb=Math.min(solid[i+3],air[j+3]);
    const da=ha-la,db=hb-lb;
    if(da<=1e-8&&db<=1e-8)continue;
    const t0=da<0?da/(da-db):0,t1=db<0?da/(da-db):1;
    const high=t=>point(t,ha+(hb-ha)*t),low=t=>point(t,la+(lb-la)*t);
    wallSegment(high(t0),high(t1),low(t0),low(t1),ax*sign,ay*sign);
   }
  }
  expose(left,right,1);if(q>=0)expose(right,left,-1);
 }
 // Leave the underside open wherever a cut reaches the base.
 function underside(tx,ty,tw,th){
  const z=[bottom,bottom,bottom,bottom];
  for(let j=ty;j<ty+th;j++){
   let start=tx;
   for(let i=tx;i<=tx+tw;i++){
    const k=j*nx+i;
    if(i<tx+tw&&heights[k]>bottom&&formVoids?.get(k)?.[0]!==bottom)continue;
    if(i>start)quad(x0+start*dx,y0+j*dy,(i-start)*dx,dy,z,true);
    start=i+1;
   }
  }
 }
 return {edge,underside,surfaces};
}
function stockRendererTile(stock,fields,tx,ty,tw,th,bottomCap=false,workspace={}){
 const {nx,ny,dx,dy,x0,y0,bottom,heights}=stock,cellCount=tw*th,edgeBound=2*cellCount+2*tw+2*th,maxVertices=cellCount+4*(tw+1)*(th+1)+8*edgeBound+4,maxIndices=12*cellCount+12*edgeBound+6;
 if(!workspace.vertices||workspace.vertices.length<maxVertices*6)workspace.vertices=new Float32Array(maxVertices*6);
 if(!workspace.indices||workspace.indices.length<maxIndices)workspace.indices=new Uint32Array(maxIndices);
 if(!workspace.corners||workspace.corners.length<(tw+1)*(th+1)*4)workspace.corners=new Uint32Array((tw+1)*(th+1)*4);
 const corners=workspace.corners;let vertices=workspace.vertices,indices=workspace.indices,wallTriangles=0,vertexCount=0,indexCount=0;
 const grow=buffer=>{const next=new buffer.constructor(buffer.length*2);next.set(buffer);return next;};
 const vertex=(x,y,z,a,b,c)=>{const id=vertexCount++,offset=id*6;if(offset+6>vertices.length)vertices=workspace.vertices=grow(vertices);vertices[offset]=x;vertices[offset+1]=y;vertices[offset+2]=z;vertices[offset+3]=a;vertices[offset+4]=b;vertices[offset+5]=c;return id;};
 const triangle=(a,b,c)=>{if(indexCount+3>indices.length)indices=workspace.indices=grow(indices);indices[indexCount++]=a;indices[indexCount++]=b;indices[indexCount++]=c;};
 for(let j=ty;j<ty+th;j++)for(let i=tx;i<tx+tw;i++){const k=j*nx+i;vertex(x0+(i+.5)*dx,y0+(j+.5)*dy,heights[k],fields.normals[k*3],fields.normals[k*3+1],fields.normals[k*3+2]);}
 const adjacent=new Int32Array(4),parent=new Int8Array(4),ids=new Uint32Array(4),sums=new Float64Array(20);
 const root=index=>{while(parent[index]!==index)index=parent[index];return index;};
 for(let j=ty;j<=ty+th;j++)for(let i=tx;i<=tx+tw;i++){
  adjacent[0]=i&&j?(j-1)*nx+i-1:-1;adjacent[1]=i<nx&&j?(j-1)*nx+i:-1;adjacent[2]=i<nx&&j<ny?j*nx+i:-1;adjacent[3]=i&&j<ny?j*nx+i-1:-1;
  for(let q=0;q<4;q++)parent[q]=q;sums.fill(0);
  const join=(a,b,blocked)=>{if(adjacent[a]>=0&&adjacent[b]>=0&&!blocked)parent[root(b)]=root(a);};
  join(0,1,adjacent[0]>=0?fields.x[adjacent[0]]:1);join(1,2,adjacent[1]>=0?fields.y[adjacent[1]]:1);join(2,3,adjacent[3]>=0?fields.x[adjacent[3]]:1);join(3,0,adjacent[0]>=0?fields.y[adjacent[0]]:1);
  for(let q=0;q<4;q++)if(adjacent[q]>=0){const k=adjacent[q],r=root(q)*5;sums[r]+=heights[k];sums[r+1]+=fields.normals[k*3];sums[r+2]+=fields.normals[k*3+1];sums[r+3]+=fields.normals[k*3+2];sums[r+4]++;}
  for(let q=0;q<4;q++)if(sums[q*5+4]){const r=q*5,length=Math.hypot(sums[r+1],sums[r+2],sums[r+3])||1;ids[q]=vertex(x0+i*dx,y0+j*dy,sums[r]/sums[r+4],sums[r+1]/length,sums[r+2]/length,sums[r+3]/length);}
  const base=((j-ty)*(tw+1)+i-tx)*4;for(let q=0;q<4;q++)if(adjacent[q]>=0)corners[base+q]=ids[root(q)];
 }
 const corner=(i,j,slot)=>corners[((j-ty)*(tw+1)+i-tx)*4+slot],point=id=>[vertices[id*6],vertices[id*6+1],vertices[id*6+2]];
 const wallSegment=(a,b,c,d,ax,ay)=>{
  const delta=(a[2]-c[2]+b[2]-d[2])/2;if(Math.max(Math.abs(a[2]-c[2]),Math.abs(b[2]-d[2]))<1e-8)return;
  const sign=delta>=0?1:-1,va=vertex(...a,ax*sign,ay*sign,0),vb=vertex(...b,ax*sign,ay*sign,0),vc=vertex(...c,ax*sign,ay*sign,0),vd=vertex(...d,ax*sign,ay*sign,0);
  if(Math.abs(b[2]-d[2])>=1e-8){triangle(va,vb,vd);wallTriangles++;}
  if(Math.abs(a[2]-c[2])>=1e-8){triangle(va,vd,vc);wallTriangles++;}
 };
 const wall=(a,b,c,d,ax,ay)=>{
  const da=a[2]-c[2],db=b[2]-d[2];
  // Opposing edge heights meet at a real intersection. Splitting there
  // avoids a folded bow-tie wall at a saddle or one-cell pit.
  if(da*db<-1e-16){const t=da/(da-db),meet=a.map((value,k)=>value+t*(b[k]-value));wallSegment(a,meet,c,meet,ax,ay);wallSegment(meet,b,meet,d,ax,ay);}
  else wallSegment(a,b,c,d,ax,ay);
 };
 const holes=stock.formVoids,layered=stock.undercut||holes?.size?stockUndercutTile(stock,vertex,triangle,wallSegment):null;
 for(let j=ty;j<ty+th;j++)for(let i=tx;i<tx+tw;i++){
  const center=(j-ty)*tw+i-tx,ll=corner(i,j,2),lr=corner(i+1,j,3),ur=corner(i+1,j+1,0),ul=corner(i,j+1,1);
  const k=j*nx+i;
  if(!layered||heights[k]>bottom){
   triangle(center,ll,lr);triangle(center,lr,ur);triangle(center,ur,ul);triangle(center,ul,ll);
  }
  if(holes?.size&&(holes.has(k)||i+1<nx&&holes.has(k+1)||j+1<ny&&holes.has(k+nx))){
   if(holes.has(k))layered.surfaces(i,j,k);
   const side=(q,axis,u,v,s,t,ax,ay)=>{
    const a=point(u),b=point(v),c=q<0?[a[0],a[1],bottom]:point(s),d=q<0?[b[0],b[1],bottom]:point(t);
    if(holes.has(k)||holes.has(q))layered.edge(k,q,axis,a,b,c,d,ax,ay);
    else wall(a,b,c,d,ax,ay);
   };
   side(i+1<nx?k+1:-1,0,lr,ur,corner(i+1,j,2),corner(i+1,j+1,1),1,0);
   side(j+1<ny?k+nx:-1,1,ul,ur,corner(i,j+1,2),corner(i+1,j+1,3),0,1);
   if(!i)side(-1,2,ll,ul,0,0,-1,0);
   if(!j)side(-1,3,ll,lr,0,0,0,-1);
   continue;
  }
  if(i+1<nx){const a=corner(i+1,j,2),b=corner(i+1,j+1,1);if(lr!==a||ur!==b)wall(point(lr),point(ur),point(a),point(b),1,0);}
  if(j+1<ny){const a=corner(i,j+1,2),b=corner(i+1,j+1,3);if(ul!==a||ur!==b)wall(point(ul),point(ur),point(a),point(b),0,1);}
  if(!i){const a=point(ll),b=point(ul);wall(a,b,[a[0],a[1],bottom],[b[0],b[1],bottom],-1,0);}
  if(i===nx-1){const a=point(lr),b=point(ur);wall(a,b,[a[0],a[1],bottom],[b[0],b[1],bottom],1,0);}
  if(!j){const a=point(ll),b=point(lr);wall(a,b,[a[0],a[1],bottom],[b[0],b[1],bottom],0,-1);}
  if(j===ny-1){const a=point(ul),b=point(ur);wall(a,b,[a[0],a[1],bottom],[b[0],b[1],bottom],0,1);}
 }
 if(layered)layered.underside(tx,ty,tw,th);
 else if(bottomCap){const a=vertex(x0,y0,bottom,0,0,-1),b=vertex(x0+nx*dx,y0,bottom,0,0,-1),c=vertex(x0+nx*dx,y0+ny*dy,bottom,0,0,-1),d=vertex(x0,y0+ny*dy,bottom,0,0,-1);triangle(a,c,b);triangle(a,d,c);}
 let typedIndices=indices.subarray(0,indexCount);if(vertexCount<=65535){if(!workspace.smallIndices||workspace.smallIndices.length<indexCount)workspace.smallIndices=new Uint16Array(indexCount);workspace.smallIndices.set(typedIndices);typedIndices=workspace.smallIndices.subarray(0,indexCount);}
 return {vertices:vertices.subarray(0,vertexCount*6),indices:typedIndices,tx,ty,tw,th,centerCount:tw*th,wallTriangles};
}
// Pure geometry entry point used by focused tests and small offline inspection.
export function* stockRendererChunks(stock,tileSize=128){
 const fields=stockRendererFields(stock),workspace={};tileSize=Math.max(1,Math.min(128,Math.floor(tileSize)));
 for(let j=0;j<stock.ny;j+=tileSize)for(let i=0;i<stock.nx;i+=tileSize){const mesh=stockRendererTile(stock,fields,i,j,Math.min(tileSize,stock.nx-i),Math.min(tileSize,stock.ny-j),i===0&&j===0,workspace);yield {...mesh,vertices:mesh.vertices.slice(),indices:mesh.indices.slice()};}
}
// Bounded Canvas fallback: one shade per polygon, no GPU allocation. Pass
// defaultColor to preserve the established compatibility appearance exactly.
export function stockMaterialShade(material,vertices,options={}){
 if(!stockMaterialId(material)&&typeof options.defaultColor==='string')return options.defaultColor;
 if(!vertices?.length||vertices.some(p=>!p||p.length<3||!p.slice(0,3).every(Number.isFinite)))return options.defaultColor??'#9daab5';
 return 'rgb('+stockMaterialRGB(material,vertices,options).join(',')+')';
}
function stockMaterialRGB(material,vertices,options){
 const center=[0,0,0];for(const p of vertices)for(let i=0;i<3;i++)center[i]+=p[i]/vertices.length;
 const normalize=v=>{const length=Math.hypot(...v);return length>1e-12?v.map(x=>x/length):[0,0,1];};
 let normal=[0,0,1];
 if(vertices.length>=3){const a=vertices[0],b=vertices[1],c=vertices[2],u=b.map((v,i)=>v-a[i]),v=c.map((n,i)=>n-a[i]);normal=normalize([u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]]);}
 const raking=options.lighting==='raking'?1:0,angle=Number.isFinite(options.lightAngle)?options.lightAngle:-.8,elevation=raking?.22:.8,horizontal=Math.cos(elevation),light=[Math.cos(angle)*horizontal,Math.sin(angle)*horizontal,Math.sin(elevation)],view=normalize(options.view?.length===3&&options.view.every(Number.isFinite)?options.view:[0,-.7,1]);
 const dot=(a,b)=>a.reduce((sum,n,i)=>sum+n*b[i],0);
 // Compatibility polygons can have either winding; shade their visible side.
 if(dot(normal,view)<0)normal=normal.map(v=>-v);
 const id=stockMaterialId(material),visibility=id?stockContact(options.stock,center,normal):1;
 const sample=stockSurfaceSample(id,center,raking,options.stock),diffuse=Math.max(dot(normal,light),0),fill=Math.max(dot(normal,normalize([-light[0],-light[1],.65])),0),half=normalize(light.map((v,i)=>v+view[i])),specular=Math.pow(Math.max(dot(normal,half),0),sample.power),contrast=Math.max(0,Math.min(1,Number.isFinite(options.contrast)?options.contrast:.6));
 const rgb=sample.base.map(value=>{const linear=value*(.22-.07*raking+(.65+.13*raking)*diffuse+.12*fill)+sample.specular*specular,srgb=Math.pow(Math.max(0,linear*visibility),.454545);return Math.round(255*Math.max(0,Math.min(1,(srgb-.5)*(.8+.7*contrast)+.5)));});
 return rgb;
}
// The ordinary compatibility painter closes the stock with four unbroken
// sides. For undercuts, reuse the band mesh and depth-test its projections
// on a bounded software canvas so the near lip hides the correct surfaces.
export function drawUndercutCanvas(ctx,stock,project,W,H,options){
 const n=options.preview?104:224,scale=Math.min(1,n/Math.max(stock.nx,stock.ny));
 let grid=stock;
 if(scale<1){
  const nx=Math.max(1,Math.round(stock.nx*scale)),ny=Math.max(1,Math.round(stock.ny*scale));
  const heights=new Float64Array(nx*ny),formVoids=new Map();
  for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
   const src=Math.floor((j+.5)*stock.ny/ny)*stock.nx+Math.floor((i+.5)*stock.nx/nx),k=j*nx+i;
   heights[k]=stock.heights[src];
   if(stock.formVoids?.has(src))formVoids.set(k,stock.formVoids.get(src));
  }
  grid={...stock,nx,ny,heights,formVoids,dx:stock.dx*stock.nx/nx,dy:stock.dy*stock.ny/ny};
 }
 const ratio=Math.min(1,Math.sqrt((options.preview?320000:1400000)/(W*H)));
 const canvas=document.createElement('canvas'),w=canvas.width=Math.ceil(W*ratio),h=canvas.height=Math.ceil(H*ratio);
 const context=canvas.getContext('2d'),img=context.createImageData(w,h),depth=new Float32Array(w*h).fill(-Infinity);
 const o=project([0,0,0]),view=[[1,0,0],[0,1,0],[0,0,1]].map(axis=>project(axis)[2]-o[2]);
 const visual={...options,view,stock};
 for(const {vertices:v,indices} of stockRendererChunks(grid,64)){
  const point=k=>[v[k],v[k+1],v[k+2]],screen=new Float64Array(v.length/2);
  for(let k=0;k<v.length;k+=6){
   const [x,y,z]=project(point(k));screen[k/2]=x*ratio;screen[k/2+1]=y*ratio;screen[k/2+2]=z;
  }
  for(let t=0;t<indices.length;t+=3){
   const a=3*indices[t],b=3*indices[t+1],c=3*indices[t+2];
   const x=screen[a],y=screen[a+1],u=screen[b]-x,vv=screen[b+1]-y,s=screen[c]-x,r=screen[c+1]-y;
   const det=u*r-vv*s;if(Math.abs(det)<1e-8)continue;
   const x0=Math.max(0,Math.ceil(Math.min(x,screen[b],screen[c])-.5)),x1=Math.min(w-1,Math.floor(Math.max(x,screen[b],screen[c])-.5));
   const y0=Math.max(0,Math.ceil(Math.min(y,screen[b+1],screen[c+1])-.5)),y1=Math.min(h-1,Math.floor(Math.max(y,screen[b+1],screen[c+1])-.5));
   let rgb;
   for(let j=y0;j<=y1;j++)for(let i=x0;i<=x1;i++){
    const dx=i+.5-x,dy=j+.5-y,fb=(dx*r-dy*s)/det,fc=(dy*u-dx*vv)/det,fa=1-fb-fc;
    if(Math.min(fa,fb,fc)<-1e-7)continue;
    const k=j*w+i,z=fa*screen[a+2]+fb*screen[b+2]+fc*screen[c+2];if(z<=depth[k])continue;
    if(!rgb)rgb=stockMaterialRGB(options.material,[point(2*a),point(2*b),point(2*c)],visual);
    depth[k]=z;img.data[k*4]=rgb[0];img.data[k*4+1]=rgb[1];img.data[k*4+2]=rgb[2];img.data[k*4+3]=255;
   }
  }
 }
 context.putImageData(img,0,0);ctx.drawImage(canvas,0,0,W,H);
}
export function createStockRenderer(configuration={}){
 // A head-on photo needs only two triangles. Sample the swept groove heights
 // in the fragment shader so fine details do not require a full 3D mesh.
 const overhead=configuration.overhead===true;
 let canvas=configuration.canvas??null,gl=null,program=null,locations=null,lost=false,disposed=false,cache=null,webgl2=false,index32=false,derivatives=false,failed=null;
 const stats={builds:0,tileBuilds:0,draws:0,triangles:0,vertices:0,gpuBytes:0,buildMs:0,lastDirtyTiles:0,reason:null};
 const programs=new Map();
 const release=()=>{if(cache&&gl&&!lost){
  cache.maps?.dispose();
  for(const tile of cache.tiles){if(tile?.vertexBuffer)gl.deleteBuffer(tile.vertexBuffer);if(tile?.indexBuffer)gl.deleteBuffer(tile.indexBuffer);}
 }cache=null;stats.gpuBytes=0;stats.triangles=0;stats.vertices=0;};
 const shader=(type,source)=>{const value=gl.createShader(type);gl.shaderSource(value,source);gl.compileShader(value);if(!gl.getShaderParameter(value,gl.COMPILE_STATUS)){const message=gl.getShaderInfoLog(value);gl.deleteShader(value);throw Error(message||'Shader indisponível.');}return value;};
 const initialize=textured=>{
  if(disposed||lost)return false;
  if(programs.has(textured)){({program,locations}=programs.get(textured));return true;}
  program=null;
  if(!canvas){if(typeof document==='undefined')return false;canvas=document.createElement('canvas');}
  if(!gl){const options={alpha:true,antialias:true,depth:true,stencil:false,premultipliedAlpha:true,preserveDrawingBuffer:false};gl=canvas.getContext('webgl2',options);webgl2=!!gl;if(!gl)gl=canvas.getContext('webgl',options);if(!gl)return false;
   
   canvas.addEventListener?.('webglcontextlost',event=>{event.preventDefault();lost=true;cache=null;program=null;programs.clear();failed=null;stats.reason='context-lost';});
   canvas.addEventListener?.('webglcontextrestored',()=>{lost=false;program=null;cache=null;failed=null;stats.reason=null;});
  }
  index32=webgl2||!!gl.getExtension('OES_element_index_uint');derivatives=webgl2||!!gl.getExtension('OES_standard_derivatives');
  const header=webgl2?'#version 300 es\n':'',attribute=webgl2?'in':'attribute',varyingOut=webgl2?'out':'varying',varyingIn=webgl2?'in':'varying';
  let vertex=null,fragment=null;try{vertex=shader(gl.VERTEX_SHADER,header+`precision highp float;\n${attribute} vec3 aPosition;${attribute} vec3 aNormal;uniform vec4 uX;uniform vec4 uY;uniform vec4 uZ;${varyingOut} vec3 vNormal;${varyingOut} vec3 vPosition;void main(){vec4 p=vec4(aPosition,1.0);gl_Position=vec4(dot(uX,p),dot(uY,p),dot(uZ,p),1.0);vNormal=aNormal;vPosition=aPosition;}`);
  fragment=shader(gl.FRAGMENT_SHADER,header+(!webgl2&&derivatives?'#extension GL_OES_standard_derivatives : enable\n':'')+`precision highp float;${varyingIn} vec3 vNormal;${varyingIn} vec3 vPosition;uniform vec3 uLight;uniform vec3 uView;uniform float uContrast;uniform float uRaking;uniform float uMaterial;${webgl2?'out vec4 outColor;':''}
${textured?stockSurfaceShader(webgl2,derivatives):''}
${overhead&&textured?`uniform vec2 uBlank;
float grooveHeight(vec2 uv){
 vec2 rg=${webgl2?'texture':'texture2D'}(uSurface,uv).rg;
 return uGrid.z+dot(rg,vec2(256.0,1.0))*(uGrid.w/257.0);
}`:''}
void main(){
 vec3 n=normalize(vNormal);if(n.z< -0.99&&dot(n,uView)<=0.0)discard;vec3 face=n;
 ${derivatives?'face=normalize(cross(dFdx(vPosition),dFdy(vPosition)));if(dot(face,n)<0.0)face=-face;':''}
 vec3 detail=normalize(mix(n,face,0.35+0.2*uRaking));float diffuse=max(dot(normalize(mix(n,face,0.18)),uLight),0.0);vec3 halfVector=normalize(uLight+uView);
${textured?overhead?`
 vec2 uv=(vPosition.xy-uBoard.xy)/uBoard.zw;
 vec2 stepUV=uGrid.xy/uBoard.zw;
 vec2 ex=vec2(stepUV.x,0.0),ey=vec2(0.0,stepUV.y);
 float z=grooveHeight(uv);
 vec2 gradient=vec2(grooveHeight(uv+ex)-grooveHeight(uv-ex),
                    grooveHeight(uv+ey)-grooveHeight(uv-ey))/(2.0*uGrid.xy);
 n=normalize(n-vec3(gradient,0.0));
 vec3 color=finishedMaterial(vec3(vPosition.xy,z),vec4(0.0,0.0,uBlank),n,n,halfVector);
`:'vec3 color=finishedMaterial(vPosition,uBoard,n,detail,halfVector);':`
 vec3 base=vec3(0.57,0.59,0.61);float reflection=0.7;float power=72.0+56.0*uRaking;

 float specular=pow(max(dot(detail,halfVector),0.0),power);float fill=max(dot(n,normalize(vec3(-uLight.xy,0.65))),0.0);
 vec3 color=base*(0.22-0.07*uRaking+(0.65+0.13*uRaking)*diffuse+0.12*fill)+vec3(reflection)*specular;
`}
 color=pow(max(color,vec3(0.0)),vec3(0.454545));color=clamp((color-0.5)*(0.8+0.7*uContrast)+0.5,0.0,1.0);${webgl2?'outColor':'gl_FragColor'}=vec4(color,1.0);
}`);
  program=gl.createProgram();gl.attachShader(program,vertex);gl.attachShader(program,fragment);gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program)||'Renderização indisponível.');
  }catch(error){if(program)gl.deleteProgram(program);program=null;throw error;}finally{if(vertex)gl.deleteShader(vertex);if(fragment)gl.deleteShader(fragment);}
  locations={position:gl.getAttribLocation(program,'aPosition'),normal:gl.getAttribLocation(program,'aNormal')};
  for(const name of ['X','Y','Z','Light','View','Contrast','Raking','Material',...(textured?['Board','Grid','Surface','Grain','Preview']:[])])locations[name]=gl.getUniformLocation(program,'u'+name);
  if(overhead&&textured)locations.Blank=gl.getUniformLocation(program,'uBlank');
  programs.set(textured,{program,locations});return true;
 };
 const upload=(mesh,old)=>{
  if(mesh.indices instanceof Uint32Array&&!index32)throw Error('Índices da superfície indisponíveis.');const bytes=mesh.vertices.byteLength+mesh.indices.byteLength;
  if(stats.gpuBytes-(old?.bytes??0)+bytes>112*1024*1024)throw Error('Limite de memória da superfície.');
  const tile=old??{vertexBuffer:gl.createBuffer(),indexBuffer:gl.createBuffer(),bytes:0,triangles:0,vertices:0};
  try{gl.bindBuffer(gl.ARRAY_BUFFER,tile.vertexBuffer);gl.bufferData(gl.ARRAY_BUFFER,mesh.vertices,gl.DYNAMIC_DRAW);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,tile.indexBuffer);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,mesh.indices,gl.DYNAMIC_DRAW);if(gl.getError()!==gl.NO_ERROR)throw Error('Não foi possível carregar a superfície na GPU.');}
  catch(error){if(!old){gl.deleteBuffer(tile.vertexBuffer);gl.deleteBuffer(tile.indexBuffer);}throw error;}
  stats.gpuBytes+=bytes-tile.bytes;stats.triangles+=mesh.indices.length/3-tile.triangles;stats.vertices+=mesh.vertices.length/6-tile.vertices;
  Object.assign(tile,{bytes,triangles:mesh.indices.length/3,vertices:mesh.vertices.length/6,count:mesh.indices.length,type:mesh.indices instanceof Uint32Array?gl.UNSIGNED_INT:gl.UNSIGNED_SHORT});stats.tileBuilds++;return tile;
 };
 const synchronize=stock=>{
  if(overhead){
   if(cache?.stock===stock)return;
   release();
   const {x0,y0,nx,ny,dx,dy,top}=stock,x1=x0+nx*dx,y1=y0+ny*dy;
   const vertices=new Float32Array([x0,y0,top,0,0,1,x1,y0,top,0,0,1,x1,y1,top,0,0,1,x0,y1,top,0,0,1]);
   const tile=upload({vertices,indices:new Uint16Array([0,1,2,0,2,3])});
   cache={stock,tiles:[tile],fields:{maxHeight:top}};
   stats.builds++;
   return;
  }
  const revision=stock.revision??stock.removed,signature=[stock.nx,stock.ny,stock.dx,stock.dy,stock.x0,stock.y0,stock.bottom].join(','),started=performance.now();let dirty;
  if(!cache||cache.stock!==stock||cache.heights!==stock.heights||cache.signature!==signature){release();const tileSize=index32?128:48,fields=stockRendererFields(stock),columns=Math.ceil(stock.nx/tileSize),rows=Math.ceil(stock.ny/tileSize);
   if(stock.nx*stock.ny*96+fields.edges*256>112*1024*1024)throw Error('Superfície excede a memória disponível.');
   cache={stock,heights:stock.heights,signature,revision,tileSize,columns,rows,fields,workspace:{},snapshot:stock.heights.slice(),tiles:Array(columns*rows)};dirty=new Set(Array.from({length:columns*rows},(_,i)=>i));
  }else{
   if(cache.revision===revision)return;dirty=new Set();const {nx,heights}=stock,{snapshot,tileSize,columns}=cache;
   for(let k=0;k<heights.length;k++)if(snapshot[k]!==heights[k]||stock.voidChanges?.[k]>cache.revision){const value=heights[k];if(!Number.isFinite(value)||value<stock.bottom-1e-6)throw Error('Altura de simulação inválida.');snapshot[k]=value;cache.fields.maxHeight=Math.max(cache.fields.maxHeight,value);const i=k%nx,j=Math.floor(k/nx);
    for(let y=Math.max(0,Math.floor((j-3)/tileSize));y<=Math.min(cache.rows-1,Math.floor((j+3)/tileSize));y++)for(let x=Math.max(0,Math.floor((i-3)/tileSize));x<=Math.min(columns-1,Math.floor((i+3)/tileSize));x++)dirty.add(y*columns+x);
   }
   cache.revision=revision;for(const id of dirty){const tx=id%columns*tileSize,ty=Math.floor(id/columns)*tileSize;stockRendererUpdateFields(stock,cache.fields,tx-2,ty-2,tx+tileSize+1,ty+tileSize+1);}
  }
  for(const id of dirty){
   const {tileSize,columns}=cache,tx=id%columns*tileSize,ty=Math.floor(id/columns)*tileSize;
   const tw=Math.min(tileSize,stock.nx-tx),th=Math.min(tileSize,stock.ny-ty);
   cache.tiles[id]=upload(stockRendererTile(stock,cache.fields,tx,ty,tw,th,id===0,cache.workspace),cache.tiles[id]);
   cache.maps?.invalidate(tx,ty,tw,th);
  }
  if(dirty.size&&gl.getError()!==gl.NO_ERROR)throw Error('Não foi possível carregar a superfície na GPU.');
  stats.lastDirtyTiles=dirty.size;if(dirty.size)stats.builds++;stats.buildMs=performance.now()-started;
 };
 const draw=(ctx,stock,project,W,H,options={})=>{
  const material=stockMaterialId(options.material),textured=material!==0;
  try{
   if(failed&&failed.textured===textured&&failed.stock===stock&&failed.heights===stock?.heights&&failed.signature===[stock?.nx,stock?.ny,stock?.dx,stock?.dy,stock?.x0,stock?.y0,stock?.bottom].join(','))return false;
   if(!ctx||!stock||!Number.isFinite(W)||!Number.isFinite(H)||W<=0||H<=0||!initialize(textured))return false;synchronize(stock);
   // Limit shading work during playback/seeks, never the stock sample grid.
   const budget=textured&&options.preview?520000:4000000;
   const ratio=Math.max(.5,Math.min(2,options.pixelRatio??Math.max((ctx.canvas?.width??W)/W,(ctx.canvas?.height??H)/H))),pixelScale=Math.min(ratio,Math.sqrt(budget/(W*H))),width=Math.max(1,Math.round(W*pixelScale)),height=Math.max(1,Math.round(H*pixelScale));
   if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;}gl.viewport(0,0,width,height);gl.clearColor(0,0,0,0);gl.clearDepth(1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.disable(gl.CULL_FACE);gl.disable(gl.BLEND);gl.useProgram(program);
   const origin=project([0,0,0]),basis=[[1,0,0],[0,1,0],[0,0,1]].map(axis=>project(axis).map((value,i)=>value-origin[i]));if(![...origin,...basis.flat()].every(Number.isFinite))throw Error('Projeção da superfície inválida.');let lo=Infinity,hi=-Infinity;
   for(const x of [stock.x0,stock.x0+stock.nx*stock.dx])for(const y of [stock.y0,stock.y0+stock.ny*stock.dy])for(const z of [stock.bottom,cache.fields.maxHeight]){const value=project([x,y,z])[2];lo=Math.min(lo,value);hi=Math.max(hi,value);}
   if(options.scene) for(const p of options.scene.bounds){
    const depth=project(p)[2];
    lo=Math.min(lo,depth);
    hi=Math.max(hi,depth);
   }
   const middle=(lo+hi)/2,span=Math.max(1,(hi-lo)/2)*1.1,view=basis.map(axis=>axis[2]),viewLength=Math.hypot(...view)||1;
   gl.uniform4f(locations.X,2*basis[0][0]/W,2*basis[1][0]/W,2*basis[2][0]/W,2*origin[0]/W-1);gl.uniform4f(locations.Y,-2*basis[0][1]/H,-2*basis[1][1]/H,-2*basis[2][1]/H,1-2*origin[1]/H);gl.uniform4f(locations.Z,-basis[0][2]/span,-basis[1][2]/span,-basis[2][2]/span,(middle-origin[2])/span);
   const angle=Number.isFinite(options.lightAngle)?options.lightAngle:-.8,raking=options.lighting==='raking',elevation=raking?.22:.8,horizontal=Math.cos(elevation);gl.uniform3f(locations.Light,Math.cos(angle)*horizontal,Math.sin(angle)*horizontal,Math.sin(elevation));gl.uniform3f(locations.View,view[0]/viewLength,view[1]/viewLength,view[2]/viewLength);gl.uniform1f(locations.Contrast,Math.max(0,Math.min(1,options.contrast??.6)));gl.uniform1f(locations.Raking,raking?1:0);
   gl.uniform1f(locations.Material,material);
   if(textured){
    gl.uniform1f(locations.Preview,options.preview?1:0);
    if(!cache.maps){
     cache.maps=createStockMaps(gl,stock);
     stats.gpuBytes+=cache.maps.bytes;
     if(stats.gpuBytes>112*1024*1024)throw Error('Limite de memória da superfície.');
    }
    cache.maps.bind(locations,cache.fields.maxHeight);
    if(overhead)gl.uniform2f(locations.Blank,stock.blankWidth,stock.blankHeight);
    if(gl.getError()!==gl.NO_ERROR)throw Error('Não foi possível carregar a superfície na GPU.');
   }
   gl.enableVertexAttribArray(locations.position);gl.enableVertexAttribArray(locations.normal);for(const tile of cache.tiles){gl.bindBuffer(gl.ARRAY_BUFFER,tile.vertexBuffer);gl.vertexAttribPointer(locations.position,3,gl.FLOAT,false,24,0);gl.vertexAttribPointer(locations.normal,3,gl.FLOAT,false,24,12);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,tile.indexBuffer);gl.drawElements(gl.TRIANGLES,tile.count,tile.type,0);}
   options.scene?.draw(gl,project,W,H,middle,span);
   ctx.drawImage(canvas,0,0,W,H);stats.draws++;stats.reason=null;failed=null;return true;
  }catch(error){stats.reason=String(error?.message??error);failed={textured,stock,heights:stock?.heights,signature:[stock?.nx,stock?.ny,stock?.dx,stock?.dy,stock?.x0,stock?.y0,stock?.bottom].join(',')};release();return false;}
 };
 return {draw,clear(){release();failed=null;stats.reason=null;},getStats:()=>({...stats}),dispose(){release();if(gl&&!lost)for(const item of programs.values())gl.deleteProgram(item.program);programs.clear();program=null;disposed=true;}};
}

export function paintStockFallback(ctx,s,project,W,H,visual){
 if(s.undercut||s.formVoids?.size){drawUndercutCanvas(ctx,s,project,W,H,visual);return;}
 // Bounded compatibility preview. Sample actual heights; never blur away ridges.
 const {nx,ny,dx,dy,x0,y0,heights,bottom}=s,step=Math.max(1,Math.ceil(Math.max(nx,ny)/120)),polys=[];
 const v=(i,j)=>[x0+i*dx,y0+j*dy,heights[Math.min(ny-1,j)*nx+Math.min(nx-1,i)]];
 const add=(vs,shade)=>{const pts=vs.map(project);polys.push({pts,depth:pts.reduce((n,p)=>n+p[2],0)/pts.length,shade:stockMaterialShade(visual.material,vs,{...visual,stock:s,defaultColor:shade})});};
 for(let j=0;j<ny;j+=step)for(let i=0;i<nx;i+=step){const i1=Math.min(nx,i+step),j1=Math.min(ny,j+step),a=v(i,j),b=v(i1,j),c=v(i1,j1),d=v(i,j1);add([a,b,c],'#9daab5');add([a,c,d],'#a6b3bd');}
 for(let i=0;i<nx;i+=step)for(const j of [0,ny]){const a=v(i,j),b=v(Math.min(nx,i+step),j);add([a,b,[b[0],b[1],bottom],[a[0],a[1],bottom]],'#647583');}
 for(let j=0;j<ny;j+=step)for(const i of [0,nx]){const a=v(i,j),b=v(i,Math.min(ny,j+step));add([a,b,[b[0],b[1],bottom],[a[0],a[1],bottom]],'#738594');}
 polys.sort((a,b)=>a.depth-b.depth);for(const {pts,shade} of polys){ctx.beginPath();pts.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.closePath();ctx.fillStyle=shade;ctx.fill();}
}
