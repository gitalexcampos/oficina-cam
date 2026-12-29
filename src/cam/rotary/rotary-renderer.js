// A volume stays in the workpiece's coordinates. Invert the orthographic
// camera once per draw; rotating A changes rays, never the material samples.
function unit(v){
 const d=Math.hypot(...v)||1;
 return v.map(x=>x/d);
}
function camera(v,project,w,h,visual){
 const origin=project([0,0,0]),step=[v.dx,v.dy,v.dz],low=[v.x0,v.y0,v.z0];
 const columns=[[1,0,0],[0,1,0],[0,0,1]].map(axis=>project(axis).map((x,j)=>x-origin[j]));
 const view=unit(columns.map(c=>c[2]));
 const inverse=i=>{
  const length2=columns.reduce((sum,c)=>sum+c[i]*c[i],0);
  return columns.map((c,k)=>c[i]/(length2*step[k]));
 };
 const right=inverse(0),down=inverse(1);
 const corner=low.map((x,i)=>-x/step[i]-right[i]*origin[0]-down[i]*origin[1]);
 // Parallel rays are valid on a silhouette. A tiny direction also prevents
 // 0 * infinity at an exact cell boundary, in both JS and GLSL.
 const dir=unit(view.map((c,i)=>-c/step[i])).map(c=>Math.abs(c)<1e-9?1e-12:c);
 const a=visual.rotation??0,b=visual.lightAngle??-.8,raking=visual.lighting==='raking'?1:0,e=raking?.22:.8;
 const y=Math.sin(b)*Math.cos(e),z=Math.sin(e);
 const light=[Math.cos(b)*Math.cos(e),y*Math.cos(a)+z*Math.sin(a),z*Math.cos(a)-y*Math.sin(a)];
 let x0=w,y0=h,x1=0,y1=0;
 for(const x of [v.x0,v.x0+v.nx*v.dx])for(const y of [v.y0,v.y0+v.ny*v.dy])for(const z of [v.z0,v.z0+v.nz*v.dz]){
  const [u,t]=project([x,y,z]);x0=Math.min(x0,u);x1=Math.max(x1,u);y0=Math.min(y0,t);y1=Math.max(y1,t);
 }
 return {right,down,corner,dir,view,light,low,step,raking,contrast:.8+.7*(visual.contrast??.6),
  x0:Math.max(0,Math.floor(x0)-1),x1:Math.min(w,Math.ceil(x1)+1),
  y0:Math.max(0,Math.floor(y0)-1),y1:Math.min(h,Math.ceil(y1)+1)};
}

const vertex=`#version 300 es
uniform vec3 uCorner,uAcross,uDown;
out vec3 origin;
void main(){
 vec2 uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
 origin=uCorner+uv.x*uAcross+(1.0-uv.y)*uDown;
 gl_Position=vec4(2.0*uv-1.0,0,1);
}`;

// The planar stock shader samples a top height map for shadows. Here every
// surface can be a wall, floor or underside, so query the real solid instead.
const shadows=`
float stockVisibility(vec3 p,vec3 n,vec2 jitter){
 vec3 q=(p-uLow)/uPitch;
 vec3 base=q+n*1.1;
 vec3 t=normalize(cross(n,abs(n.z)<0.8?vec3(0,0,1):vec3(1,0,0)));
 vec3 b=cross(t,n);
 float occ=0.0;
 for(int i=0;i<4;i++){
  vec3 d=(i==0?t:i==1?-t:i==2?b:-b);
  occ+=density(base+2.0*d);
  if(uPreview<0.5)occ+=0.52*density(base+6.0*d+0.9*n);
 }
 // An enclosed bore also sees the opposite wall, often many cells
 // away. Probe in millimetres so a quality change does not brighten it.
 float shortAO=max(0.4,1.0-0.12*occ);
 vec3 border=min(q,uSize-q);
 if(min(border.x,min(border.y,border.z))<0.05)return shortAO;
 float reach=min(8.0,0.30*max(uSize.y*uPitch.y,uSize.z*uPitch.z));
 float dark=0.0;
 for(int i=0;i<6;i++){
  float phi=float(i)*1.04719755;
  vec3 ray=(cos(phi)*t+sin(phi)*b+n*0.57)/uPitch;
  float shade=density(base+ray*(reach*0.68));
  shade=max(shade,0.85*density(base+ray*reach));
  if(uPreview<0.5)shade=max(shade,density(base+ray*(reach*0.32)));
  dark+=shade;
 }
 return shortAO*max(0.23,1.0-0.139*dark);
}
float stockBlocker(vec3 p,vec2 jitter){
 vec3 q=(p-uLow)/uPitch;
 vec3 d=normalize(uLight/uPitch+vec3(jitter*0.32,0));
 float result=0.0;
 float stepMM=length(d*uPitch);
 for(float t=1.8;t<150.;t*=1.65){
  if(t*stepMM>16.)break;
  result=max(result,density(q+d*t)/(1.+0.056*t*stepMM));
 }
 return result;
}
`;

function fragment(materialShader){
 return `#version 300 es
precision highp float;
precision highp int;
uniform highp sampler3D uStock;
uniform vec2 uDepth;
uniform vec3 uDir,uView,uLight,uLow,uPitch,uSize;
uniform float uRaking,uContrast,uMaterial;
in vec3 origin;
out vec4 outColor;
vec3 vPosition;

// Interpolate occupancy for lighting only. R8 stores the same 0/1 bytes as
// the accumulator. Zero extension prevents clamping grain over the blank.
float density(vec3 q){
 vec3 border=min(q,uSize-q);
 float mask=clamp(min(border.x,min(border.y,border.z))+0.5,0.0,1.0);
 return mask*255.0*textureLod(uStock,q/uSize,0.0).r;
}
${materialShader(true,true,shadows)}
void main(){
 // Exact cell traversal including rays entering from below. No fixed
 // step marching: even a single remaining cell can obstruct the view.
 vec3 a=-origin/uDir,b=(uSize-origin)/uDir,entry=min(a,b),exitT=max(a,b);
 float nearT=max(entry.x,max(entry.y,entry.z)),farT=min(exitT.x,min(exitT.y,exitT.z));
 if(nearT>=farT)discard;
 vec3 q=origin+uDir*nearT;
 ivec3 cell=ivec3(clamp(floor(q+0.0001*uDir),vec3(0),uSize-1.0));
 ivec3 inc=ivec3(sign(uDir));
 vec3 delta=abs(1.0/uDir);
 vec3 next=(vec3(cell)+max(sign(uDir),0.0)-q)/uDir;
 vec3 side=step(vec3(nearT),entry);
 float t=0.;
 // A discard inside a dynamic loop can fail ANGLE's D3D11 compiler.
 bool found=false;
 int limit=int(uSize.x+uSize.y+uSize.z);
 for(int i=0;i<limit;i++){
  if(texelFetch(uStock,cell,0).r>0.0){found=true;break;}
  t=min(next.x,min(next.y,next.z));
  side=step(next,vec3(t));
  cell+=ivec3(side)*inc;
  if(any(lessThan(cell,ivec3(0)))||any(greaterThanEqual(cell,ivec3(uSize))))break;
  next+=side*delta;
 }
 if(!found)discard;
 vec3 hit=q+t*uDir,face=normalize(-side*sign(uDir));
 vPosition=uLow+hit*uPitch;
 gl_FragDepth=.5+.5*(uDepth.x-dot(vPosition,uView))/uDepth.y;
 vec3 x=vec3(1.25,0,0),y=x.yxz,z=x.yzx;
 vec3 grad=vec3(density(hit-x)-density(hit+x),density(hit-y)-density(hit+y),density(hit-z)-density(hit+z))/uPitch;
 vec3 n=dot(grad,face)>0.001?normalize(mix(face,normalize(grad),0.85)):face;
 vec3 halfway=normalize(uLight+uView);
 vec3 color;
 if(uMaterial>0.5)color=finishedMaterial(vPosition,uBoard,n,n,halfway);
 else{
  float key=max(dot(n,uLight),0.0),fill=max(dot(n,normalize(vec3(-uLight.xy,0.65))),0.0);
  float spec=pow(max(dot(n,halfway),0.0),72.0+56.0*uRaking);
  color=vec3(0.57,0.59,0.61)*(0.22-0.07*uRaking+(0.65+0.13*uRaking)*key+0.12*fill)+vec3(0.7*spec);
  color*=stockVisibility(vPosition,n,vec2(0));
 }
 color=pow(max(color,vec3(0)),vec3(0.454545));
 outColor=vec4((color-0.5)*uContrast+0.5,1);
}`;
}

function setupGL(canvas,gl,helpers){
 const program=gl.createProgram();
 for(const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment(helpers.stockSurfaceShader)]]){
  const shader=gl.createShader(type);
  gl.shaderSource(shader,source);gl.compileShader(shader);
  const error=gl.getShaderInfoLog(shader);
  if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)){
   gl.deleteShader(shader);gl.deleteProgram(program);throw Error(error||'GLSL');
  }
  gl.attachShader(program,shader);gl.deleteShader(shader);
 }
 gl.linkProgram(program);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS)){
  const info=gl.getProgramInfoLog(program);gl.deleteProgram(program);throw Error(info||'WebGL2');
 }
 const maxSize=gl.getParameter(gl.MAX_3D_TEXTURE_SIZE),u={};
 for(const name of ['Depth','Stock','Dir','View','Light','Low','Pitch','Size','Raking','Contrast','Material','Corner','Across','Down','Board','Grid','Grain','Surface','Preview']){
  u[name]=gl.getUniformLocation(program,'u'+name);
 }
 // Reuse the exact same periodic grain texture as the XYZ renderer.
 // The unused 2D elevation texture can be a single texel.
 const maps=helpers.createStockMaps(gl,{x0:0,y0:0,nx:1,ny:1,dx:1,dy:1,bottom:0,heights:[1]});
 let texture=null,volume=null,revision;
 function clear(){if(texture)gl.deleteTexture(texture);texture=volume=null;}
 function sync(v){
  const {nx,ny,nz}=v;
  gl.activeTexture(gl.TEXTURE2);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);
  if(volume!==v){
   clear();texture=gl.createTexture();gl.bindTexture(gl.TEXTURE_3D,texture);
   for(const p of [gl.TEXTURE_WRAP_R,gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_3D,p,gl.CLAMP_TO_EDGE);
   for(const p of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_3D,p,gl.LINEAR);
   gl.texImage3D(gl.TEXTURE_3D,0,gl.R8,nx,ny,nz,0,gl.RED,gl.UNSIGNED_BYTE,v.cells);
   volume=v;
  }else{
   gl.bindTexture(gl.TEXTURE_3D,texture);
   if(revision===v.revision)return;
   const {x0,y0,z0,x1,y1,z1}=v.dirty??{x0:0,y0:0,z0:0,x1:nx,y1:ny,z1:nz};
   gl.pixelStorei(gl.UNPACK_ROW_LENGTH,nx);gl.pixelStorei(gl.UNPACK_IMAGE_HEIGHT,ny);
   gl.texSubImage3D(gl.TEXTURE_3D,0,x0,y0,z0,x1-x0,y1-y0,z1-z0,gl.RED,gl.UNSIGNED_BYTE,v.cells,x0+nx*(y0+ny*z0));
   gl.pixelStorei(gl.UNPACK_ROW_LENGTH,0);gl.pixelStorei(gl.UNPACK_IMAGE_HEIGHT,0);
  }
  const error=gl.getError();if(error!==gl.NO_ERROR)throw Error('WebGL2 '+error);
  revision=v.revision;v.dirty=null;
 }
 function draw(ctx,v,c,w,h,options,id){
  if(Math.max(v.nx,v.ny,v.nz)>maxSize)return false;
  const ratio=Math.max(.5,Math.min(2,(ctx.canvas?.width??w)/w));
  const scale=Math.min(ratio,Math.sqrt((options.preview?490000:2400000)/(w*h)));
  const width=Math.max(1,Math.round(w*scale)),height=Math.max(1,Math.round(h*scale));
  if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;}
  gl.viewport(0,0,width,height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  if(options.scene){gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);}else gl.disable(gl.DEPTH_TEST);
  gl.useProgram(program);
  maps.bind(u,1);
  sync(v);
  gl.uniform2f(u.Depth,options.mid??0,options.depth??1e7);
  gl.uniform1i(u.Stock,2);gl.uniform3f(u.Size,v.nx,v.ny,v.nz);
  gl.uniform4f(u.Board,v.x0,v.y0,v.dx*v.nx,v.dy*v.ny);
  gl.uniform4f(u.Grid,v.dx,v.dy,v.z0,v.dz*v.nz);
  gl.uniform3fv(u.Pitch,c.step);gl.uniform3fv(u.Low,c.low);
  gl.uniform3fv(u.Dir,c.dir);gl.uniform3fv(u.Corner,c.corner);
  gl.uniform3fv(u.Across,c.right.map(x=>x*w));gl.uniform3fv(u.Down,c.down.map(x=>x*h));
  gl.uniform3fv(u.View,c.view);gl.uniform3fv(u.Light,c.light);
  gl.uniform1f(u.Material,id);gl.uniform1f(u.Contrast,c.contrast);
  gl.uniform1f(u.Raking,c.raking);gl.uniform1f(u.Preview,options.preview?1:0);
  if(c.x1>c.x0&&c.y1>c.y0){
  gl.enable(gl.SCISSOR_TEST);
  gl.scissor(Math.floor(c.x0*width/w),Math.floor((h-c.y1)*height/h),Math.ceil((c.x1-c.x0)*width/w)+1,Math.ceil((c.y1-c.y0)*height/h)+1);
  gl.drawArrays(gl.TRIANGLES,0,3);gl.disable(gl.SCISSOR_TEST);
  }
  options.scene?.draw(gl,options.world,w,h,options.mid,options.depth);
  const error=gl.getError();if(error!==gl.NO_ERROR)throw Error('WebGL2 '+error);
  ctx.drawImage(canvas,0,0,w,h);
  return true;
 }
 return {draw,clear,dispose(){clear();maps.dispose();gl.deleteProgram(program);}};
}

// Software fallback uses the full occupancy grid too. Only the number of
// screen rays is reduced during playback. Never project down to an XY height
// map: the underside and the far wall of a through-hole have to survive.
function software(canvas,helpers){
 const ctx=canvas.getContext('2d');
 let image=null;
 return (target,v,c,options,id)=>{
  const {nx,ny,nz,cells,dx,dy,dz}=v,plane=nx*ny;
  const [rx,ry,rz]=c.dir,ix=1/rx,iy=1/ry,iz=1/rz;
  const ax=Math.abs(ix),ay=Math.abs(iy),az=Math.abs(iz),sx=Math.sign(ix),sy=Math.sign(iy),sz=Math.sign(iz);
  const wx=c.x1-c.x0,wy=c.y1-c.y0;
  const budget=options.preview?(id?45000:85000):(id?180000:360000);
  const scale=Math.min(1,Math.sqrt(budget/(wx*wy)));
  const w=Math.max(1,Math.round(wx*scale)),h=Math.max(1,Math.round(wy*scale));
  if(!image||image.width!==w||image.height!==h){
   canvas.width=w;canvas.height=h;image=ctx.createImageData(w,h);
  }
  const pixels=image.data;pixels.fill(0);
  const [lx,ly,lz]=c.light,[hx,hy,hz]=unit(c.light.map((l,i)=>l+c.view[i]));
  const [fx,fy,fz]=unit([-lx,-ly,.65]),r=c.raking;
  const sampleStock={...v,bottom:v.z0,maxInitialHeight:v.z0+nz*dz};
  const base={base:[.57,.59,.61],specular:.7,power:72+56*r};
  const channel=x=>255*((Math.pow(x,.454545)-.5)*c.contrast+.5);
  const X=c.right.map(q=>q*wx/w);
  const first=c.corner.map((q,i)=>q+c.right[i]*c.x0+c.down[i]*c.y0);
  for(let row=0;row<h;row++){
   const q=(row+.5)*wy/h;
   const bx=first[0]+c.down[0]*q,by=first[1]+c.down[1]*q,bz=first[2]+c.down[2]*q;
   for(let col=0;col<w;col++){
    const px=bx+X[0]*(col+.5),py=by+X[1]*(col+.5),pz=bz+X[2]*(col+.5);
    const tx=((sx>0?0:nx)-px)*ix,ty=((sy>0?0:ny)-py)*iy,tz=((sz>0?0:nz)-pz)*iz;
    const near=Math.max(tx,ty,tz),far=Math.min(tx+ax*nx,ty+ay*ny,tz+az*nz);
    if(near>=far)continue;
    const x=px+near*rx,y=py+near*ry,z=pz+near*rz;
    let i=Math.min(nx-1,Math.max(0,Math.floor(x+.0001*rx)));
    let j=Math.min(ny-1,Math.max(0,Math.floor(y+.0001*ry)));
    let k=Math.min(nz-1,Math.max(0,Math.floor(z+.0001*rz)));
    let u=(i+(sx>0?1:0)-x)*ix,b=(j+(sy>0?1:0)-y)*iy,f=(k+(sz>0?1:0)-z)*iz;
    let t=0,face=tx===near?0:ty===near?1:2;
    while(i>=0&&j>=0&&k>=0&&i<nx&&j<ny&&k<nz){
     const index=i+j*nx+k*plane;
     if(cells[index]){
      let a=((i?cells[index-1]:0)-(i+1<nx?cells[index+1]:0))/dx;
      let m=((j?cells[index-nx]:0)-(j+1<ny?cells[index+nx]:0))/dy;
      let n=((k?cells[index-plane]:0)-(k+1<nz?cells[index+plane]:0))/dz;
      const len=Math.sqrt(a*a+m*m+n*n);
      if(!len||a*rx+m*ry+n*rz>=0){a=face===0?-sx:0;m=face===1?-sy:0;n=face===2?-sz:0;}
      else{a/=len;m/=len;n/=len;}
      const param=id?helpers.stockSurfaceSample(id,[v.x0+dx*(x+rx*t),v.y0+dy*(y+ry*t),v.z0+dz*(z+rz*t)],r,sampleStock):base;
      const key=Math.max(0,a*lx+m*ly+n*lz),fill=Math.max(0,a*fx+m*fy+n*fz);
      const light=.22-.07*r+(.65+.13*r)*key+.12*fill;
      const spec=param.specular*Math.pow(Math.max(0,a*hx+m*hy+n*hz),param.power);
      const p=(col+w*row)*4;
      pixels[p]=channel(param.base[0]*light+spec);
      pixels[p+1]=channel(param.base[1]*light+spec);
      pixels[p+2]=channel(param.base[2]*light+spec);pixels[p+3]=255;
      break;
     }
     t=Math.min(u,b,f);
     if(u===t){i+=sx;u+=ax;face=0;}
     if(b===t){j+=sy;b+=ay;face=1;}
     if(f===t){k+=sz;f+=az;face=2;}
    }
   }
  }
  ctx.putImageData(image,0,0);target.drawImage(canvas,c.x0,c.y0,wx,wy);
  return true;
 };
}

export function createRotaryRenderer(helpers={}){
 const makeCanvas=helpers.makeCanvas??(()=>document.createElement('canvas'));
 let gpu=null,cpu=null,attempted=false,backend=null,reason=null;
 function initialize(){
  attempted=true;
  const canvas=makeCanvas(),gl=canvas.getContext('webgl2',{alpha:true,antialias:false,depth:true,stencil:false});
  if(!gl){reason='WebGL2';return;}
  canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();gpu=null;reason='context-lost';});
  canvas.addEventListener('webglcontextrestored',()=>{attempted=false;});
  gpu=setupGL(canvas,gl,helpers);
 }
 function draw(ctx,v,project,w,h,options={}){
  if(!v||!ctx||w<=0||h<=0||v.cells?.length!==v.nx*v.ny*v.nz)return false;
  const c=camera(v,project,w,h,options),id=helpers.stockMaterialId(options.material);
  if(!options.scene&&(c.x1<=c.x0||c.y1<=c.y0))return true;
  try{
   if(!attempted)initialize();
   if(gpu&&gpu.draw(ctx,v,c,w,h,options,id)){backend='webgl2';reason=null;return true;}
   if(gpu)reason='MAX_3D_TEXTURE_SIZE';
  }catch(error){
   reason=String(error?.message??error);gpu?.dispose();gpu=null;
  }
  if(!cpu)cpu=software(makeCanvas(),helpers);
  backend='cpu';
  return cpu(ctx,v,c,options,id);
 }
 return {draw,clear(){gpu?.clear();cpu=null;},getStats:()=>({backend,reason})};
}
