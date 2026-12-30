// Give each distinct coordinate one number. A text key per corner cost most of
// the time spent opening a large STL, so compare the numbers themselves.
function pointIndex(capacity){
 let size=16;while(size<capacity*2)size*=2;
 const slots=new Int32Array(size),points=new Float64Array(capacity*3),words=new Uint32Array(6),probe=new Float64Array(words.buffer);
 let count=0;
 return (x,y,z)=>{
  probe[0]=x+0;probe[1]=y+0;probe[2]=z+0; // -0 is the same place as 0.
  let hash=0;for(const word of words)hash=Math.imul(hash^word^(hash>>>15),0x9e3779b1);
  for(let slot=(hash^(hash>>>16))&(size-1);;slot=(slot+1)&(size-1)){
   const at=slots[slot]-1;
   if(at<0){points.set(probe,count*3);slots[slot]=++count;return count-1;}
   if(points[at*3]===x&&points[at*3+1]===y&&points[at*3+2]===z)return at;
  }
 };
}
// The display mesh retains every STL triangle. Smoothing changes only normals,
// never the imported geometry, picking indices or machining model.
export function modelRendererMesh(model,creaseDegrees=45){
 const triangles=model?.triangles;if(!Array.isArray(triangles)||!triangles.length)throw Error('Modelo STL vazio.');
 const count=triangles.length,corners=count*3,vertices=new Float32Array(count*18),normals=new Float64Array(corners),areas=new Float64Array(count);
 const bounds={min:[Infinity,Infinity,Infinity],max:[-Infinity,-Infinity,-Infinity]},threshold=Math.cos(creaseDegrees*Math.PI/180);
 // Corners at the same point form a linked list: groups[corner] → heads → next.
 const pointAt=pointIndex(corners),groups=new Int32Array(corners),heads=new Int32Array(corners).fill(-1),sizes=new Int32Array(corners),next=new Int32Array(corners);
 for(let i=0;i<count;i++){
  const t=triangles[i];if(t.length!==9||!t.every(Number.isFinite))throw Error('Geometria STL inválida.');
  const ux=t[3]-t[0],uy=t[4]-t[1],uz=t[5]-t[2],vx=t[6]-t[0],vy=t[7]-t[1],vz=t[8]-t[2];
  const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx,length=Math.sqrt(nx*nx+ny*ny+nz*nz);
  areas[i]=length;normals[i*3]=length?nx/length:0;normals[i*3+1]=length?ny/length:0;normals[i*3+2]=length?nz/length:1;
  for(let j=0;j<3;j++){
   const corner=i*3+j,offset=corner*6,x=t[j*3],y=t[j*3+1],z=t[j*3+2];vertices[offset]=x;vertices[offset+1]=y;vertices[offset+2]=z;
   for(let k=0;k<3;k++){const value=t[j*3+k];if(value<bounds.min[k])bounds.min[k]=value;if(value>bounds.max[k])bounds.max[k]=value;}
   // Exact coordinate welding is for lighting only; nearby distinct details
   // must not be merged or shifted. STL facet order and winding are arbitrary.
   const group=groups[corner]=pointAt(x,y,z);next[corner]=heads[group];heads[group]=corner;sizes[group]++;
  }
 }
 for(let f=0,corner=0;f<count;f++){
  const n=f*3,nx=normals[n],ny=normals[n+1],nz=normals[n+2];
  for(const end=corner+3;corner<end;corner++){
   let sx=nx,sy=ny,sz=nz;
   // Bound pathological high-valence/duplicate meshes without omitting faces.
   // Such vertices retain their original facet lighting instead of quadratic work.
   if(sizes[groups[corner]]<=64&&areas[f]){
    sx=sy=sz=0;
    for(let at=heads[groups[corner]];at>=0;at=next[at]){
     const other=(at/3)|0,o=other*3,dot=nx*normals[o]+ny*normals[o+1]+nz*normals[o+2];
     if(Math.abs(dot)+1e-12>=threshold){const weight=areas[other]*(dot<0?-1:1);sx+=normals[o]*weight;sy+=normals[o+1]*weight;sz+=normals[o+2]*weight;}
    }
   }
   const length=Math.sqrt(sx*sx+sy*sy+sz*sz)||1,offset=corner*6+3;vertices[offset]=sx/length;vertices[offset+1]=sy/length;vertices[offset+2]=sz/length;
  }
 }
 return {vertices,bounds,triangles:count,vertexCount:corners};
}

// Reach analysis uses a separate subdivided display mesh. Never recolor or
// replace the machining model, and never interpolate a status across a patch.
export function reachStatusColor(status){return status==='reachable'?'#5ec99b':status==='unreachable'?'#ef5c5c':'#e6b94c';}
export function modelReachFlags(model,vertexCount,selection=new Set(),eligible){
 const flags=new Float32Array(vertexCount);
 if(eligible)for(const index of eligible)flags.fill(5,index*3,index*3+3);
 if(Array.isArray(model.reachStatuses)){
  for(let i=0;i<vertexCount/3;i++){const status=model.reachStatuses[i];flags.fill(status==='reachable'?2:status==='unreachable'?3:4,i*3,i*3+3);}
 }else for(const index of selection)if(Number.isInteger(index)&&index>=0&&index<vertexCount/3)flags.fill(1,index*3,index*3+3);
 return flags;
}

export function createModelRenderer(configuration={}){
 // Optional per-fragment selection for a separate editor view. The normal
 // display keeps its original shaders, buffers and face-picking indices.
 const tint=configuration.tint;
 let canvas=configuration.canvas??null,gl=null,program=null,locations=null,webgl2=false,lost=false,disposed=false,cache=null,failed=null;
 const stats={builds:0,draws:0,triangles:0,vertices:0,gpuBytes:0,buildMs:0,selectionUploads:0,reason:null};
 const release=()=>{if(cache&&gl&&!lost){gl.deleteBuffer(cache.vertexBuffer);gl.deleteBuffer(cache.selectionBuffer);}cache=null;stats.gpuBytes=stats.triangles=stats.vertices=0;};
 const shader=(type,source)=>{const value=gl.createShader(type);gl.shaderSource(value,source);gl.compileShader(value);if(!gl.getShaderParameter(value,gl.COMPILE_STATUS)){const message=gl.getShaderInfoLog(value);gl.deleteShader(value);throw Error(message||'Shader do modelo indisponível.');}return value;};
 const initialize=()=>{
  if(gl&&program)return true;if(disposed||lost)return false;
  if(!canvas){if(typeof document==='undefined')return false;canvas=document.createElement('canvas');}
  if(!gl){const options={alpha:true,antialias:true,depth:true,stencil:false,premultipliedAlpha:true,preserveDrawingBuffer:false};gl=canvas.getContext('webgl2',options);webgl2=!!gl;if(!gl)gl=canvas.getContext('webgl',options);if(!gl)return false;
   canvas.addEventListener?.('webglcontextlost',event=>{event.preventDefault();lost=true;cache=null;program=null;failed=null;stats.gpuBytes=stats.triangles=stats.vertices=0;stats.reason='context-lost';});
   canvas.addEventListener?.('webglcontextrestored',()=>{lost=false;program=null;cache=null;failed=null;stats.reason=null;configuration.onRestore?.();});
  }
  const header=webgl2?'#version 300 es\n':'',attribute=webgl2?'in':'attribute',varyingOut=webgl2?'out':'varying',varyingIn=webgl2?'in':'varying';let vertex=null,fragment=null;
  try{
   vertex=shader(gl.VERTEX_SHADER,header+`precision highp float;${attribute} vec3 aPosition;${attribute} vec3 aNormal;${attribute} float aSelected;uniform vec4 uX;uniform vec4 uY;uniform vec4 uZ;${varyingOut} vec3 vNormal;${varyingOut} float vSelected;${tint?varyingOut+' vec3 vSource;':''}void main(){${tint?'vSource=aPosition;':''}vec4 p=vec4(aPosition,1.0);gl_Position=vec4(dot(uX,p),dot(uY,p),dot(uZ,p),1.0);vNormal=aNormal;vSelected=aSelected;}`);
   fragment=shader(gl.FRAGMENT_SHADER,header+`precision highp float;${varyingIn} vec3 vNormal;${varyingIn} float vSelected;${tint?varyingIn+' vec3 vSource;'+tint.uniforms:''}uniform vec3 uLight;uniform vec3 uView;uniform float uHighlightAll;${webgl2?'out vec4 outColor;':''}void main(){vec3 n=normalize(vNormal);if(dot(n,uView)<0.0)n=-n;float diffuse=max(dot(n,uLight),0.0);vec3 h=normalize(uLight+uView);float specular=pow(max(dot(n,h),0.0),54.0);float rim=pow(1.0-max(dot(n,uView),0.0),3.0);vec3 color=vec3(0.57,0.60,0.64)*(0.28+0.68*diffuse)+vec3(0.25)*specular+vec3(0.045)*rim;color=pow(max(color,vec3(0.0)),vec3(0.454545));if(vSelected>4.5){color=mix(color,vec3(0.10,0.57,0.99),0.72);}else if(vSelected>1.5){vec3 reachColor=vSelected<2.5?vec3(0.369,0.788,0.608):vSelected<3.5?vec3(0.937,0.361,0.361):vec3(0.902,0.725,0.298);color=reachColor*(0.60+0.40*diffuse);}else{color=mix(color,vec3(0.90,0.59,0.87),0.45*max(vSelected,uHighlightAll));}${tint?.paint??''}${webgl2?'outColor':'gl_FragColor'}=vec4(color,1.0);}`);
   program=gl.createProgram();gl.attachShader(program,vertex);gl.attachShader(program,fragment);gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program)||'Renderização do modelo indisponível.');
  }catch(error){if(program)gl.deleteProgram(program);program=null;throw error;}finally{if(vertex)gl.deleteShader(vertex);if(fragment)gl.deleteShader(fragment);}
  locations={position:gl.getAttribLocation(program,'aPosition'),normal:gl.getAttribLocation(program,'aNormal'),selected:gl.getAttribLocation(program,'aSelected')};for(const name of ['X','Y','Z','Light','View','HighlightAll'])locations[name]=gl.getUniformLocation(program,'u'+name);return true;
 };
 const synchronize=(model,selection,eligible)=>{
  if(!cache||cache.model!==model||cache.triangles!==model.triangles){release();const started=performance.now(),mesh=modelRendererMesh(model),vertexBuffer=gl.createBuffer(),selectionBuffer=gl.createBuffer();
   try{gl.bindBuffer(gl.ARRAY_BUFFER,vertexBuffer);gl.bufferData(gl.ARRAY_BUFFER,mesh.vertices,gl.STATIC_DRAW);gl.bindBuffer(gl.ARRAY_BUFFER,selectionBuffer);gl.bufferData(gl.ARRAY_BUFFER,mesh.vertexCount*4,gl.DYNAMIC_DRAW);if(gl.getError()!==gl.NO_ERROR)throw Error('Não foi possível carregar o STL na GPU.');}catch(error){gl.deleteBuffer(vertexBuffer);gl.deleteBuffer(selectionBuffer);throw error;}
   cache={model,triangles:model.triangles,vertexBuffer,selectionBuffer,bounds:mesh.bounds,count:mesh.vertexCount,selected:null};stats.builds++;stats.triangles=mesh.triangles;stats.vertices=mesh.vertexCount;stats.gpuBytes=mesh.vertices.byteLength+mesh.vertexCount*4;stats.buildMs=performance.now()-started;
  }
  const selected=selection??new Set();let changed=cache.eligible!==eligible||!cache.selected||cache.selected.size!==selected.size;if(!changed)for(const index of selected)if(!cache.selected.has(index)){changed=true;break;}
  if(changed){const flags=modelReachFlags(model,cache.count,selected,eligible);cache.eligible=eligible;gl.bindBuffer(gl.ARRAY_BUFFER,cache.selectionBuffer);gl.bufferData(gl.ARRAY_BUFFER,flags,gl.DYNAMIC_DRAW);cache.selected=new Set(selected);stats.selectionUploads++;}
 };
 const draw=(ctx,model,project,W,H,options={})=>{
  try{
   if(failed===model||!ctx||!model||!Number.isFinite(W)||!Number.isFinite(H)||W<=0||H<=0||!initialize())return false;synchronize(model,options.areaMode==='faces'?options.selectedFaces:null,options.eligible);
   const ratio=Math.max(.5,Math.min(2,options.pixelRatio??Math.max((ctx.canvas?.width??W)/W,(ctx.canvas?.height??H)/H))),pixelScale=Math.min(ratio,Math.sqrt(6000000/(W*H))),width=Math.max(1,Math.round(W*pixelScale)),height=Math.max(1,Math.round(H*pixelScale));
   if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;}gl.viewport(0,0,width,height);gl.clearColor(0,0,0,0);gl.clearDepth(1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.disable(gl.CULL_FACE);gl.disable(gl.BLEND);gl.useProgram(program);
   if(tint)tint.bind(gl,program);
   const origin=project([0,0,0]),basis=[[1,0,0],[0,1,0],[0,0,1]].map(axis=>project(axis).map((value,i)=>value-origin[i]));if(![...origin,...basis.flat()].every(Number.isFinite))throw Error('Projeção do modelo inválida.');let lo=Infinity,hi=-Infinity;
   for(const x of [cache.bounds.min[0],cache.bounds.max[0]])for(const y of [cache.bounds.min[1],cache.bounds.max[1]])for(const z of [cache.bounds.min[2],cache.bounds.max[2]]){const value=project([x,y,z])[2];lo=Math.min(lo,value);hi=Math.max(hi,value);}
   if(options.scene) for(const p of options.scene.bounds){
    const depth=project(p)[2];
    lo=Math.min(lo,depth);
    hi=Math.max(hi,depth);
   }
   const middle=(lo+hi)/2,span=Math.max(1,(hi-lo)/2)*1.1,view=basis.map(axis=>axis[2]),viewLength=Math.hypot(...view)||1,right=basis.map(axis=>axis[0]),rightLength=Math.hypot(...right)||1,up=basis.map(axis=>-axis[1]),upLength=Math.hypot(...up)||1;
   gl.uniform4f(locations.X,2*basis[0][0]/W,2*basis[1][0]/W,2*basis[2][0]/W,2*origin[0]/W-1);gl.uniform4f(locations.Y,-2*basis[0][1]/H,-2*basis[1][1]/H,-2*basis[2][1]/H,1-2*origin[1]/H);gl.uniform4f(locations.Z,-basis[0][2]/span,-basis[1][2]/span,-basis[2][2]/span,(middle-origin[2])/span);
   const light=view.map((value,i)=>.65*value/viewLength+.7*up[i]/upLength-.45*right[i]/rightLength),lightLength=Math.hypot(...light)||1;gl.uniform3f(locations.Light,...light.map(v=>v/lightLength));gl.uniform3f(locations.View,...view.map(v=>v/viewLength));gl.uniform1f(locations.HighlightAll,options.areaMode==='silhouette'?1:0);
   gl.enableVertexAttribArray(locations.position);gl.enableVertexAttribArray(locations.normal);gl.enableVertexAttribArray(locations.selected);gl.bindBuffer(gl.ARRAY_BUFFER,cache.vertexBuffer);gl.vertexAttribPointer(locations.position,3,gl.FLOAT,false,24,0);gl.vertexAttribPointer(locations.normal,3,gl.FLOAT,false,24,12);gl.bindBuffer(gl.ARRAY_BUFFER,cache.selectionBuffer);gl.vertexAttribPointer(locations.selected,1,gl.FLOAT,false,4,0);gl.drawArrays(gl.TRIANGLES,0,cache.count);

   options.scene?.draw(gl,project,W,H,middle,span);
   ctx.drawImage(canvas,0,0,W,H);stats.draws++;stats.reason=null;return true;
  }catch(error){stats.reason=String(error?.message??error);failed=model;release();return false;}
 };
 return {draw,clear(){release();failed=null;stats.reason=null;},getStats:()=>({...stats}),dispose(){release();if(gl&&program&&!lost)gl.deleteProgram(program);program=null;disposed=true;}};
}
