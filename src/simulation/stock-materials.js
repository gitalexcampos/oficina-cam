// Appearance only. All positions and radii use the simulated blank's millimetres.
// Keep old project keys. Numeric material codes are private to the renderer.
const materials={default:0,walnut:1,graphite:2,aluminum:3,oak:4,pine:5,ipe:6,peroba:7,mdf:8,plywood:9,steel:10};
export function stockMaterialId(name){
 if(name==='wood')return materials.walnut;
 return Object.hasOwn(materials,name)?materials[name]:materials.default;
}

// Red and green store two consecutive slices of a periodic scalar noise volume.
// One bilinear lookup + a mix gives a trilinear sample, including on WebGL 1.
const size=256, sliceY=43, sliceZ=79;
let noise;
function grainTable(){
 if(noise)return noise;
 noise=new Uint8Array(size*size*4);
 let seed=0x71a96135;
 for(let i=0;i<noise.length;i+=4){
  seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;
  noise[i]=seed>>>24;
 }
 for(let z=0;z<size;z++)for(let y=0;y<size;y++){
  noise[4*(z*size+y)+1]=noise[4*(((z+sliceZ)%size)*size+(y+sliceY)%size)];
 }
 return noise;
}

// Encode the actual height grid into two normalized channels. Linear filtering
// commutes with decoding; no float texture/filter extension is needed. Only
// the bounding box of changed tiles is repacked, even after hiding the material.
export function createStockMaps(gl,stock){
 const {nx,ny,bottom}=stock;
 let grain=null,depth=null,span=0,packed=null,dirty=null;
 function invalidate(x,y,w,h){
  if(!dirty)dirty=[x,y,x+w,y+h];
  else{
   dirty[0]=Math.min(dirty[0],x);dirty[1]=Math.min(dirty[1],y);
   dirty[2]=Math.max(dirty[2],x+w);dirty[3]=Math.max(dirty[3],y+h);
  }
 }
 function allocate(wrap){
  const tex=gl.createTexture();
  if(!tex)throw Error('WebGL texture allocation failed');
  gl.bindTexture(gl.TEXTURE_2D,tex);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,wrap);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,wrap);
  return tex;
 }
 function bind(uniforms,maxHeight){
  gl.activeTexture(gl.TEXTURE0);
  if(!grain){
   grain=allocate(gl.REPEAT);
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,size,size,0,gl.RGBA,gl.UNSIGNED_BYTE,grainTable());
  }
  gl.uniform1i(uniforms.Grain,0);
  gl.activeTexture(gl.TEXTURE1);
  if(!depth){
   depth=allocate(gl.CLAMP_TO_EDGE);
   packed=new Uint8Array(4*nx*ny);
  }
  if(!span||maxHeight>span+bottom+1e-8){
   span=Math.max(0.01,Math.max(maxHeight,stock.maxInitialHeight??stock.top??maxHeight)-bottom);
   invalidate(0,0,nx,ny);
  }
  if(dirty){
   const [x0,y0,x1,y1]=dirty,w=x1-x0,h=y1-y0;
   let p=0;
   for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){
    const code=Math.min(65535,Math.max(0,Math.round((stock.heights[y*nx+x]-bottom)*65535/span)));
    packed[p]=code>>>8;packed[p+1]=code&255;p+=4;
   }
   if(w===nx&&h===ny)gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,nx,ny,0,gl.RGBA,gl.UNSIGNED_BYTE,packed);
   else gl.texSubImage2D(gl.TEXTURE_2D,0,x0,y0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,packed.subarray(0,p));
   dirty=null;
  }
  gl.activeTexture(gl.TEXTURE0);
  gl.uniform1i(uniforms.Surface,1);
  gl.uniform4f(uniforms.Board,stock.x0,stock.y0,stock.dx*nx,stock.dy*ny);
  gl.uniform4f(uniforms.Grid,stock.dx,stock.dy,bottom,span);
 }
 function dispose(){
  if(grain)gl.deleteTexture(grain);
  if(depth)gl.deleteTexture(depth);
  grain=depth=packed=null;
 }
 return {bind,invalidate,dispose,bytes:4*(nx*ny+size*size)};
}

// Lower-frequency version for the bounded Canvas compatibility renderer.
function noiseAt(x,y,z){
 const table=grainTable(),i=Math.floor(x);
 y+=sliceY*i;z+=sliceZ*i;
 const j=Math.floor(y),k=Math.floor(z),t=x-i;
 const value=(a,b)=>{
  const q=4*((a&255)+size*(b&255));
  return (table[q]*(1-t)+table[q+1]*t)/255;
 };
 return (value(j,k)*(1-y+j)+value(j+1,k)*(y-j))*(1-z+k)
        +(value(j,k+1)*(1-y+j)+value(j+1,k+1)*(y-j))*(z-k);
}
// Visual approximation of an odd, balanced lay-up. Dimensions of the veneers
// are cosmetic and follow the original thickness, never the current pocket floor.
const plyThickness=1.5;
export function stockSurfaceSample(id,position,raking=0,stock){
 if(id===materials.default)return {base:[.57,.59,.61],specular:.7,power:72+56*raking};
 const width=stock?stock.dx*stock.nx:0,height=stock?stock.dy*stock.ny:0;
 let x=position[0]-(stock?.x0??0)-width*.5,y=position[1]-(stock?.y0??0)-height*.5;
 if(height>width+1e-6)[x,y]=[y,-x];
 const bottom=stock?.bottom??0,z=position[2]-bottom;
 const thickness=Math.max(.01,(stock?.maxInitialHeight??stock?.top??18)-bottom);
 const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*Math.min(1,Math.max(0,t)));
 if(id===materials.graphite){
  const g=.104+.024*noiseAt(x*2,y*2,z*2);
  return {base:[g,g*1.08,g*1.19],specular:.026,power:16};
 }
 if(id===materials.aluminum||id===materials.steel){
  const steel=id===materials.steel;
  const v=(noiseAt(x*.6,y*5,z*5)-.5)*.04;
  return {base:(steel?[.34,.388,.453]:[.68,.73,.79]).map(c=>c+v),specular:steel?.52:.36,power:(steel?114:76)+36*raking};
 }
 if(id===materials.mdf){
  const core=Math.min(1,Math.max(0,Math.min(z,thickness-z)*2));
  const tone=.67-.24*core+.33*(noiseAt(x*2.4,y*2.4,z*2.4)-.5);
  return {base:mix([.34,.172,.075],[.69,.44,.214],tone),specular:.012,power:12};
 }
 if(id===materials.plywood){
  const count=2*Math.floor(thickness/(2*plyThickness))+1;
  const h=Math.max(0,Math.min(count-.001,z*count/thickness)),layer=Math.floor(h);
  if(layer%2)[x,y]=[y,-x];
  const glue=Math.round(h)>0&&Math.round(h)<count&&Math.abs(h-Math.round(h))<.035;
  const tone=glue?0:.79-.29*(layer%2)+.33*(noiseAt(x*.05,y*.98,layer)-.5);
  return {base:mix([.22,.08,.024],[.87,.62,.32],tone),specular:.025,power:20};
 }
 const bend=noiseAt(x*.009,y*.025,z*.026)-.5;
 const pine=id===materials.pine,oak=id===materials.oak;
 if(id===materials.ipe||id===materials.peroba){
  const ipe=id===materials.ipe;
  const fiber=noiseAt(x*.06,(y+2*bend)*(ipe?2.1:1.2),z*1.4);
  const t=.48+.36*bend+.34*(fiber-.5)+.14*Math.sin(y*.82+z*.56+bend*5);
  return {base:ipe?mix([.045,.021,.007],[.235,.124,.032],t):mix([.216,.05,.024],[.73,.307,.148],t),
    specular:ipe?.055:.034,power:ipe?36:22};
 }
 const radius=Math.hypot(y+(pine?4:oak?21:12)+4*bend,z+34+12*Math.sin(.0037*x)+3*bend);
 const phase=radius/(pine?3.8:oak?2.85:2.4)+.4*noiseAt(x*.018,y*.09,z*.11);
 const bands=noiseAt(0,phase*1.2,1.3);
 const tone=.57+.53*(bands-.5)+.22*(noiseAt(x*.07,y*.93,z*.95)-.5)
   -(pine?.36:.16)*Math.pow(Math.max(0,Math.cos(phase*2*Math.PI)),4);
 const dark=pine?[.39,.166,.049]:oak?[.19,.078,.026]:[.058,.021,.011];
 const pale=pine?[.92,.69,.39]:oak?[.69,.404,.162]:[.31,.142,.064];
 return {base:dark.map((c,i)=>c+(pale[i]-c)*tone),specular:.032,power:22};
}
export function stockContact(stock,position,n){
 if(!stock||n[2]<-.99)return 1;
 const {nx,ny,dx,dy,heights,x0,y0}=stock;
 let sum=0;
 for(const [a,b] of [[1,0],[0,1],[-1,0],[0,-1]]){
  let shade=0;
  for(const r of [Math.max(dx,dy,.45),2.5]){
   const i=Math.floor((position[0]+a*r-x0)/dx),j=Math.floor((position[1]+b*r-y0)/dy);
   if(i<0||j<0||i>=nx||j>=ny)continue;
   const dz=heights[j*nx+i]-position[2];
   shade=Math.max(shade,((n[0]*a+n[1]*b)*r+n[2]*dz)/Math.hypot(r,dz)-.08);
  }
  sum+=shade;
 }
 return 1-.16*sum;
}

export function stockSurfaceShader(webgl2,derivatives,shadows){
 const lookup=webgl2?'texture':'texture2D';
 return `
${Object.entries(materials).map(([name,id])=>'const float MAT_'+name.toUpperCase()+' = '+id+'.0;').join('\n')}
uniform sampler2D uGrain;
uniform sampler2D uSurface;
uniform float uPreview;
uniform vec4 uBoard; // XY origin and extent
uniform vec4 uGrid;  // sample pitch, bottom, encoded Z range

float timberNoise(vec3 p){
 vec3 cell=floor(p);
 vec3 f=fract(p);f=f*f*(3.0-2.0*f);
 vec2 uv=cell.yz+vec2(${sliceY}.0,${sliceZ}.0)*cell.x+f.yz;
 vec2 pair=${lookup}(uGrain,(uv+0.5)/${size}.0).rg;
 return mix(pair.x,pair.y,f.x)-0.5;
}

${shadows??`// Approximate horizon occlusion in the local tangent frame. A ramp on its
// own plane casts no contact shadow. Outside the blank there is no occluder.
float stockHorizon(vec3 p,vec3 n,vec2 offset){
 vec2 uv=(p.xy+offset-uBoard.xy)/uBoard.zw;
 vec2 sampleRG=${lookup}(uSurface,uv).rg;
 if(min(uv.x,uv.y)<0.0||max(uv.x,uv.y)>1.0)return 0.0;
 float height=uGrid.z+dot(sampleRG,vec2(256.0,1.0))*(uGrid.w/257.0);
 vec3 ray=vec3(offset,height-p.z);
 return max(0.0,dot(n,ray)*inversesqrt(dot(ray,ray))-0.065);
}
float stockVisibility(vec3 p,vec3 n,vec2 jitter){
 if(n.z< -0.99)return 1.0;
 float stepMM=max(0.24,max(uGrid.x,uGrid.y)*1.1);
 vec2 dir=normalize(vec2(1.0,0.64*jitter.y));
 float occlusion=0.0;
 for(int k=0;k<8;k++){
  float nearH=stockHorizon(p,n,dir*stepMM);
  float midH=stockHorizon(p,n,dir*(stepMM+1.0+jitter.x));
  float farH=uPreview>0.5?0.0:stockHorizon(p,n,dir*(stepMM+4.2+3.5*jitter.x));
  float horizon=max(nearH,max(midH*0.74,farH*0.36));
  occlusion+=horizon*(1.0+0.54*dot(dir,uLight.xy));
  jitter=vec2(-jitter.y,jitter.x);
  if(uPreview>0.5){
   if(k==3)break;
   dir=vec2(-dir.y,dir.x);
  }else dir=vec2(dir.x-dir.y,dir.x+dir.y)*0.70710678;
 }
 return clamp(1.0-occlusion*(uPreview>0.5?0.25:0.135),0.23,1.0);
}

// Short, soft shadow of the remaining stock on the direct key only.
// Sample towards the source at increasing distances with a widening penumbra.
float stockBlocker(vec3 p,vec2 jitter){
 float occlusion=0.0;
 float run=max(0.3,1.1*max(uGrid.x,uGrid.y))+0.4*jitter.x;
 vec2 dir=normalize(uLight.xy);
 dir+=vec2(-dir.y,dir.x)*(0.38*jitter.y);
 float slope=uLight.z/length(uLight.xy)*(1.0+0.48*jitter.x);
 for(int k=0;k<7;k++){
  vec2 uv=(p.xy+dir*run-uBoard.xy)/uBoard.zw;
  if(min(uv.x,uv.y)<0.0||max(uv.x,uv.y)>1.0)break;
  vec2 sampleRG=${lookup}(uSurface,uv).rg;
  float dz=uGrid.z+dot(sampleRG,vec2(256.0,1.0))*(uGrid.w/257.0)-p.z;
  float blocker=smoothstep(-0.24,0.45,(dz-0.04)/run-slope);
  occlusion=max(occlusion,blocker/(1.0+0.14*run));
  run=run*1.6+0.25;
 }
 return occlusion;
}

`}vec3 solidWood(vec3 p,vec3 axis,vec3 n,vec3 detail,vec3 halfVector,vec3 light,float key,float pixel){
 // Saw through a bent log off its axis. The pith is below the bottom of
 // the blank. The longitudinal axis follows the longer side of the board.
 bool pine=uMaterial==MAT_PINE;
 bool oak=uMaterial==MAT_OAK;
 bool ipe=uMaterial==MAT_IPE;
 bool peroba=uMaterial==MAT_PEROBA;
 float fine=1.0-smoothstep(0.09,0.48,pixel);
 float broad=timberNoise(p*vec3(0.009,0.025,0.026));
 float wave=timberNoise(p*vec3(0.028,0.079,0.092)+12.5);
 float ripple=timberNoise(p*vec3(0.064,0.31,0.39)+5.7);
 vec2 section=p.yz+vec2(pine?4.0:oak?21.0:12.0,34.0+12.0*sin(0.0037*p.x))
                +vec2(4.0,3.0)*broad+vec2(0.85,1.08)*wave+0.095*ripple;
 // Interlocked fibres and fine golden streaks in ipe, wider undulations in peroba.
 if(ipe||peroba){
  float drift=timberNoise(p*vec3(0.016,0.056,0.084)+8.1);
  section.x+=(ipe?1.3:2.9)*drift+(ipe?0.16:0.28)*sin(0.094*p.x+drift*5.0);
  section.y+=0.9*drift;
 }
 float radius=length(section);
 float annual=radius/(pine?3.8:oak?2.85:ipe?1.75:peroba?3.15:2.4);
 float spacing=timberNoise(vec3(0.0,annual*0.85,1.3));
 float phase=annual+0.40*spacing+0.08*wave;
 float rings=1.0-smoothstep(0.45,1.5,pixel);
 float age=fract(phase);
 float band=smoothstep(0.52,0.95,age)*(1.0-smoothstep(0.94,1.0,age));
 float late=band*rings;
 float early=smoothstep(0.0,0.06,age)*(1.0-smoothstep(0.08,0.29,age))*rings;
 float tint=timberNoise(vec3(p.x*0.006,phase*1.25,0.72));
 // Tubular fibres cross all exposed planes, including end grain and floors.
 vec3 q=vec3(p.x,section);
 float strands=timberNoise(q*vec3(0.064,1.35,1.65));
 float threads=timberNoise(q*vec3(0.14,5.2,5.7));
 float pores=smoothstep(0.21,0.47,threads)*fine;
 float hair=timberNoise(q*vec3(0.38,11.5,12.0))*(1.0-smoothstep(0.045,0.17,pixel));
 float figure=0.51+0.39*broad+0.15*wave+0.34*tint+0.11*ripple;
 figure+=rings*(0.25*strands+0.075*spacing)+fine*0.32*threads+0.28*hair;
 vec3 dark,pale;
 if(pine){
  dark=vec3(0.39,0.166,0.049);pale=vec3(0.92,0.69,0.39);
  figure+=0.13-0.57*late+0.08*early;
 }else if(oak){
  dark=vec3(0.19,0.078,0.026);pale=vec3(0.69,0.404,0.162);
  float rays=timberNoise(vec3(p.x*0.21,atan(section.x,section.y)*145.0,radius*0.34));
  figure+=0.08-0.09*late-0.17*early+0.23*smoothstep(0.26,0.46,rays)*fine;
 }else if(ipe){
  dark=vec3(0.045,0.021,0.007);pale=vec3(0.235,0.124,0.032);
  float streak=timberNoise(q*vec3(0.032,2.9,2.5));
  figure=0.46+0.36*broad+0.27*wave+0.27*strands*rings+0.22*threads*fine
    -0.07*late+0.21*smoothstep(0.22,0.46,streak)*fine+0.10*tint;
 }else if(peroba){
  dark=vec3(0.216,0.05,0.024);pale=vec3(0.73,0.307,0.148);
  float streak=timberNoise(q*vec3(0.027,0.72,0.58));
  figure=0.44+0.37*broad+0.26*wave+0.24*tint+0.13*strands*rings
    +0.21*threads*fine-0.19*smoothstep(0.18,0.43,streak)*rings-0.09*late;
 }else{
  dark=vec3(0.058,0.021,0.011);pale=vec3(0.31,0.142,0.064);
  figure-=0.20*late+0.06*early;
 }
 vec3 albedo=mix(dark,pale,clamp(figure,0.0,1.0));
 float endGrain=abs(dot(axis,n));
 albedo*=1.0-0.16*endGrain-pores*(pine?0.08:oak?0.33+0.26*early:0.26);
 vec3 tangent=axis-n*dot(axis,n);
 float longitudinal=dot(tangent,halfVector);
 float sheen=pow(max(0.0,dot(detail,halfVector)),16.0)
   *exp(-30.0*longitudinal*longitudinal);
 float fresnel=pow(1.0-clamp(dot(n,uView),0.0,1.0),4.0);
 float gloss=((ipe?0.048:0.028)+0.061*fresnel)*(1.0+0.45*strands)*(1.0-0.5*pores);
 return albedo*light+gloss*sheen*key;
}

// Show the denser pressed faces and the short, unordered fibres of raw MDF.
vec3 mdfBoard(vec3 p,float pixel,vec3 light,float highlight){
 float core=smoothstep(0.03,0.52,min(p.z,uGrid.w-p.z));
 float flecks=timberNoise(p*vec3(2.6,3.2,3.1));
 float dust=timberNoise(p*vec3(6.0,6.9,6.6)+13.2);
 float tone=0.67-0.24*core+0.085*timberNoise(p*0.33)
   +(0.25+0.19*core)*flecks*(1.0-smoothstep(0.18,0.54,pixel))
   +0.30*dust*(1.0-smoothstep(0.07,0.30,pixel));
 vec3 base=mix(vec3(0.34,0.172,0.075),vec3(0.69,0.44,0.214),clamp(tone,0.0,1.0));
 return base*light+highlight*(0.018-0.012*core);
}

vec3 plywoodBoard(vec3 p,vec3 axis,vec3 n,float pixel,float zPixel,vec3 light,float highlight){
 float count=2.0*floor(uGrid.w/${(2*plyThickness).toFixed(2)})+1.0;
 float pitch=uGrid.w/count;
 float layerZ=clamp(p.z/pitch,0.0,count-0.001);
 float layer=floor(layerZ);
 float crossGrain=mod(layer,2.0);
 if(crossGrain>0.5){
  p.xy=vec2(p.y,-p.x);
  axis=vec3(-axis.y,axis.x,0.0);
 }
 // Filter across a screen pixel on sloping cuts. No glue line on either skin.
 float aa=clamp(zPixel/pitch*0.55,0.01,0.45);
 float boundary=floor(layerZ+0.5);
 float glue=boundary>0.0&&boundary<count?
  (1.0-smoothstep(0.025-aa,0.025+aa,abs(layerZ-boundary)))*min(1.0,0.048/aa):0.0;
 vec3 q=vec3(p.xy,layer*7.0);
 float bend=timberNoise(q*vec3(0.017,0.05,1.0));
 q.y+=2.0*bend+0.034*p.x;
 float fibres=timberNoise(q*vec3(0.071,1.8,1.0));
 float grain=timberNoise(q*vec3(0.025,0.32,1.0));
 float tone=0.78-0.28*crossGrain-0.145*abs(dot(axis,n))+0.21*grain+0.19*bend
  +0.23*fibres*(1.0-smoothstep(0.20,0.63,pixel))-0.53*glue;
 tone=mix(tone,0.55,smoothstep(0.5,1.3,zPixel/pitch));
 return mix(vec3(0.22,0.08,0.024),vec3(0.87,0.62,0.32),clamp(tone,0.0,1.0))*light+0.025*highlight;
}

// A small analytic studio environment. Reflections follow the view and light,
// while the fine satin texture remains fixed to the solid in millimetres.
vec3 satinMetal(vec3 p,vec3 detail,float pixel,vec3 light,float key){
 bool steel=uMaterial==MAT_STEEL;
 vec3 tint=steel?vec3(0.74,0.82,0.93):vec3(0.94,0.97,1.0);
 float finish=timberNoise(p*vec3(0.48,5.8,5.8))*(1.0-smoothstep(0.08,0.42,pixel));
 float micro=timberNoise(p*vec3(3.9,4.2,4.7))*(1.0-smoothstep(0.12,0.53,pixel));
 vec3 relative=(vPosition-vec3(uBoard.xy+0.5*uBoard.zw,uGrid.z+0.5*uGrid.w))/max(uBoard.z,uBoard.w);
 vec3 reflected=normalize(reflect(-uView,detail)+0.54*relative);
 vec2 forward=normalize(uLight.xy),side=vec2(-forward.y,forward.x);
 float stripe=dot(reflected.xy,side)+finish*0.012;
 float softbox=exp(-(steel?26.0:10.0)*pow(abs(stripe-0.18),2.0));
 float horizon=smoothstep(-0.34,0.72,reflected.z);
 float rim=pow(1.0-clamp(dot(detail,uView),0.0,1.0),4.0);
 float hot=pow(max(0.0,dot(reflected,uLight)),steel?42.0:17.0);
 float studio=0.06+0.145*horizon+(steel?0.29:0.22)*softbox;
 vec3 color=tint*((steel?0.13:0.32)*light+studio*(0.43+0.57*key));
 color+=vec3(0.54*hot*key+0.13*rim);
 color*=1.0+0.105*finish+0.04*micro;
 // Compress the brightest reflections so the rim remains legible after contrast.
 vec3 peak=max(color-0.54,vec3(0.0));
 return min(color,vec3(0.54))+0.37*peak/(peak+0.37);
}

// A cropped overhead view still samples the original, full-size board.
vec3 finishedMaterial(vec3 position,vec4 board,vec3 n,vec3 detail,vec3 halfVector){
 vec3 p=position-vec3(board.xy+0.5*board.zw,uGrid.z);
 bool alongY=board.w>board.z+0.00001;
 if(alongY)p.xy=vec2(p.y,-p.x);
 vec3 axis=alongY?vec3(0.0,1.0,0.0):vec3(1.0,0.0,0.0);
 float pixel=${derivatives?'max(length(dFdx(p)),length(dFdy(p)))':'max(uGrid.x,uGrid.y)'};
 float zPixel=${derivatives?'fwidth(p.z)':'pixel*(1.0-abs(n.z))'};
 // Broad studio key, sky fill and a satin lobe elongated along the grain.
 // Two complementary samples of the area light break up discrete shadow
 // bands on deep cuts. Anchor their offsets to the board, not the camera.
 vec2 jitter=${lookup}(uGrain,(floor(p.xy*9.0)+0.5)/${size}.0).rg-0.5;
 float visibility=stockVisibility(position,n,jitter);
 float key=max(0.0,(dot(detail,uLight)+0.085)/1.085);
 if(uPreview<0.5&&n.z> -0.99&&key>0.0)
  key*=1.0-0.39*(stockBlocker(position,jitter)+stockBlocker(position,-jitter));
 float fill=max(0.0,dot(n,normalize(vec3(-uLight.xy,0.5))));
 float sky=0.21+0.10*n.z-0.075*uRaking;
 vec3 light=vec3(1.0,0.985,0.96)*key*(0.78+uRaking*0.21)
           +vec3(0.91,0.96,1.0)*(sky+0.18*fill);
 float highlight=pow(max(0.0,dot(detail,halfVector)),18.0)*key;
 vec3 color;
 if(uMaterial==MAT_ALUMINUM||uMaterial==MAT_STEEL){
  color=satinMetal(p,detail,pixel,light,key);
 }else if(uMaterial==MAT_GRAPHITE){
  float flecks=timberNoise(p*3.2)*(1.0-smoothstep(0.15,0.64,pixel));
  color=vec3(0.096,0.104,0.116)*(1.0+0.20*flecks)*(light+0.055)+0.052*highlight;
 }else if(uMaterial==MAT_MDF){
  color=mdfBoard(p,pixel,light,highlight);
 }else if(uMaterial==MAT_PLYWOOD){
  color=plywoodBoard(p,axis,n,pixel,zPixel,light,highlight);
 }else color=solidWood(p,axis,n,detail,halfVector,light,key,pixel);
 return color*visibility;
}
`;
}
