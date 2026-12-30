import {bindImageNavigation} from '../ui/touch-gestures.js';
import {cutterProfile} from '../tools/cutter.js';
import {photoWoodView} from './photo-wood.js';

// Use a local frame with u along each pass and v across it. All disjoint
// runs of the same pass share a centre, including after an alpha-mask gap.
// The input is the final NC-rounded plan with stock top at Z = 0.
export function photoEnvelope(plan,tool){
 const profile=cutterProfile(tool),lines=[];
 let c=1,s=0;
 const first=plan.paths.find(row=>row.length>1);
 if(first){
  const [x,y]=first[0],[a,b]=first.at(-1),length=Math.hypot(a-x,b-y);
  if(length){
   c=(a-x)/length;s=(b-y)/length;
   // The NC alternates direction. Keep light fixed when the first pass flips.
   if(c<0||(!c&&s<0)){c=-c;s=-s;}
  }
 }
 for(const row of plan.paths){
  if(row.length<2)continue;
  const v=s*row[0][0]-c*row[0][1];
  let line=lines.at(-1);
  if(!line||Math.abs(line.v-v)>1e-8){
   line={v,r:0,pieces:[]};lines.push(line);
  }
  for(let j=1;j<row.length;j++){
   const p=row[j-1],q=row[j];
   if(p[2]>=0&&q[2]>=0)continue;
   let a=c*p[0]+s*p[1],b=c*q[0]+s*q[1];
   let r=profile.radiusAtHeight(-p[2]),t=profile.radiusAtHeight(-q[2]);
   if(a>b){[a,b]=[b,a];[r,t]=[t,r];}
   line.r=Math.max(line.r,r,t);
   // A contained end disc contributes no outer tangent.
   if(b-a<=Math.abs(t-r)){
    if(r>t){b=a;t=r;}else{a=b;r=t;}
   }
   const k=a===b?0:(t-r)/(b-a);
   line.pieces.push({a,b,r,t,k,cos:Math.sqrt(1-k*k)});
  }
 }
 for(const line of lines)line.pieces.sort((a,b)=>a.a-b.a);
 lines.sort((a,b)=>a.v-b.v);
 return {c,s,lines};
}

// Half-width at u of the convex hull of the endpoint discs. The two
// contact points have abscissae a-r*k and b-t*k, not a and b.
function halfWidth({a,b,r,t,k,cos},u){
 if(u<=a-r*k)return Math.sqrt(Math.max(0,r*r-(u-a)**2));
 if(u>=b-t*k)return Math.sqrt(Math.max(0,t*t-(u-b)**2));
 return (r+(u-a)*k)/cos;
}

// Integrate the union of all cuts, so neither a repeated run nor a wider
// neighbouring pass adds opacity where material has already been removed.
// In wood mode use a pixel footprint. For tone comparison use a full pitch.
export function paintPhotoMask({lines},image,u0,v0,scale,pitch=0){
 const {width,height,data}=image,step=1/scale,span=Math.max(step,pitch);
 const visible=lines.filter(({v,r,pieces})=>pieces.length&&v+r>=v0-span/2&&v-r<=v0+height*step+span/2);
 const cursors=new Uint32Array(visible.length),edges=new Float64Array(visible.length*2);
 for(let x=0;x<width;x++){
  const u=u0+(x+.5)*step;
  let count=0;
  for(let j=0;j<visible.length;j++){
   const {v,r,pieces}=visible[j];
   let i=cursors[j],radius=0;
   while(i<pieces.length&&pieces[i].b<u-r)i++;
   cursors[j]=i;
   for(;i<pieces.length&&pieces[i].a<=u+r;i++){
    const piece=pieces[i];
    if(Math.max(piece.r,piece.t)>radius)radius=Math.max(radius,halfWidth(piece,u));
   }
   if(!radius)continue;
   let lo=v-radius,hi=v+radius;
   while(count&&edges[count-1]>=lo){
    hi=Math.max(hi,edges[--count]);lo=Math.min(lo,edges[--count]);
   }
   edges[count++]=lo;edges[count++]=hi;
  }
  // Two moving integrals for the low and high ends of the sampling window.
  // Each edge is visited at most twice per column, even at high zoom.
  let l=0,h=0,low=0,high=0;
  for(let y=0;y<height;y++){
   const mid=v0+(y+.5)*step,a=mid-span/2,b=mid+span/2;
   while(l<count&&edges[l+1]<=a){low+=edges[l+1]-edges[l];l+=2;}
   while(h<count&&edges[h+1]<=b){high+=edges[h+1]-edges[h];h+=2;}
   const start=low+(l<count?Math.max(0,a-edges[l]):0);
   const end=high+(h<count?Math.max(0,b-edges[h]):0);
   const i=4*(y*width+x);
   data[i+3]=255*(end-start)/span;
   if(pitch){data[i]=data[i+1]=data[i+2]=0;continue;}
   // Shade only inside the merged silhouette. No drop shadow enlarges a cut.
   const shade=l<count?Math.max(-1,Math.min(1,(2*mid-edges[l]-edges[l+1])/(edges[l+1]-edges[l]))):0;
   data[i]=61+shade*19;data[i+1]=38+shade*13;data[i+2]=24+shade*8;
  }
 }
}

function sampleGrid(doc,{width,height,tones,alpha}){
 const grid=doc.createElement('canvas');
 grid.width=width;grid.height=height;
 const ctx=grid.getContext('2d'),image=ctx.createImageData(width,height);
 for(let i=0;i<tones.length;i++){
  const j=i*4;
  image.data[j]=image.data[j+1]=image.data[j+2]=tones[i];image.data[j+3]=alpha[i];
 }
 ctx.putImageData(image,0,0);return grid;
}

export function photoViewport(el,doc,appearance){
 const node=id=>el('photo-'+id),left=node('original'),right=node('preview'),canvases=[left,right];
 const win=doc.defaultView,mask=doc.createElement('canvas'),maskCtx=mask.getContext('2d');
 const clamp=(v,min=0,max=1)=>Math.min(max,Math.max(min,v));
 let frame,envelope,grid,wood,cache,drag,queued,zoom=1,x=.5,y=.5,source='image',render='wood';
 function bounds(canvas){
  const box=canvas.getBoundingClientRect(),{width,height}=frame.plan;
  const scale=zoom*Math.max(.001,Math.min((box.width-16)/width,(box.height-16)/height));
  const w=width*scale,h=height*scale;
  return {box,scale,w,h,l:box.width/2-x*w,t:box.height/2-y*h};
 }
 function engrave(ctx,bounds,ratio){
  const {box,scale,l,t,w,h}=bounds;
  if(!frame.plan.paths.length)return;
  envelope??=photoEnvelope(frame.plan,frame.tool);
  if(render==='wood'){
   wood??=photoWoodView(doc);
   if(wood.draw(ctx,frame,envelope,bounds,ratio,{...appearance,material:node('material').value}))return;
   ctx.globalCompositeOperation='multiply';
  }
  const {c,s}=envelope;
  // Bound the temporary mask to the visible part of the workpiece, even
  // when zoomed into a small detail of a large or oblique plan.
  let xl=Math.max(0,-l),xr=Math.min(w,box.width-l);
  let yb=Math.max(0,t+h-box.height),yt=Math.min(h,t+h);
  const pitch=render==='coverage'?frame.spacing:0;
  // Retain a small border so most pointer moves can just blit the last mask.
  if(!cache||cache.scale!==scale||cache.ratio!==ratio||cache.pitch!==pitch||
     cache.xl>xl||cache.xr<xr||cache.yb>yb||cache.yt<yt){
   const tx=box.width*.12,ty=box.height*.12;
   xl=Math.max(0,xl-tx);xr=Math.min(w,xr+tx);
   yb=Math.max(0,yb-ty);yt=Math.min(h,yt+ty);
   const u=(c*(xl+xr)+s*(yb+yt))/2,v=(s*(xl+xr)-c*(yb+yt))/2;
   const du=Math.abs(c)*(xr-xl)+Math.abs(s)*(yt-yb);
   const dv=Math.abs(s)*(xr-xl)+Math.abs(c)*(yt-yb);
   const density=Math.min(2*ratio,Math.sqrt(2200000/(du*dv)));
   const u0=Math.floor((u-du/2)*density)-1,v0=Math.floor((v-dv/2)*density)-1;
   const mw=Math.ceil(du*density)+3,mh=Math.ceil(dv*density)+3;
   if(mask.width!==mw)mask.width=mw;
   if(mask.height!==mh)mask.height=mh;
   const image=maskCtx.createImageData(mw,mh),ppm=scale*density;
   paintPhotoMask(envelope,image,u0/ppm,v0/ppm,ppm,pitch);
   maskCtx.putImageData(image,0,0);
   cache={scale,ratio,pitch,xl,xr,yb,yt,u0,v0,mw,mh,density};
  }
  const {u0,v0,mw,mh,density}=cache;
  ctx.translate(l,t+h);ctx.transform(c,-s,s,c,0,0);
  ctx.drawImage(mask,u0/density,v0/density,mw/density,mh/density);
 }
 function draw(canvas){
  if(!canvas.clientWidth||!canvas.clientHeight||canvas===right&&!frame.plan.paths.length)return;
  const b=bounds(canvas),{box,l,t,w,h}=b,ratio=Math.min(2,win.devicePixelRatio||1);
  const width=Math.round(box.width*ratio),height=Math.round(box.height*ratio);
  if(canvas.width!==width)canvas.width=width;
  if(canvas.height!==height)canvas.height=height;
  const ctx=canvas.getContext('2d'),{bitmap,crop,raster}=frame;
  ctx.clearRect(0,0,width,height);ctx.save();ctx.scale(ratio,ratio);
  ctx.beginPath();ctx.rect(l,t,w,h);ctx.clip();
  if(canvas!==right||render!=='wood'){ctx.fillStyle='#fff';ctx.fillRect(l,t,w,h);}
  ctx.imageSmoothingQuality='high';
  if(canvas===right)engrave(ctx,b,ratio);
  else if(source==='grid'){
   ctx.imageSmoothingEnabled=false;ctx.drawImage(grid??=sampleGrid(doc,raster),l,t,w,h);
  }else ctx.drawImage(bitmap,crop.x,crop.y,crop.w,crop.h,l,t,w,h);
  ctx.restore();
 }
 function paint(){
  if(queued!=null||!frame)return;
  queued=win.requestAnimationFrame(()=>{
   queued=null;
   if(frame)for(const canvas of canvases)draw(canvas);
  });
 }
 function magnify(factor,event,{dx=0,dy=0}={}){
  const next=clamp(zoom*factor,1,48);
  if(event&&frame){
   const b=bounds(event.currentTarget);
   const u=clamp((event.clientX-b.box.left-b.l)/b.w),v=clamp((event.clientY-b.box.top-b.t)/b.h);
   x=clamp(u+(x-u-dx/b.w)*zoom/next);
   y=clamp(v+(y-v-dy/b.h)*zoom/next);
  }
  zoom=next;if(zoom===1&&!event?.gesture)x=y=.5;
  node('zoom').textContent=Math.round(100*zoom)+'%';
  node('minus').disabled=zoom===1;node('plus').disabled=zoom===48;
  for(const canvas of canvases)canvas.style.cursor=zoom>1?'grab':'zoom-in';
  paint();
 }
 function options(name,initial,apply){
  const buttons=node(name).querySelectorAll('[data-'+name+']');
  function select(value){
   for(const button of buttons)button.setAttribute('aria-pressed',String(button.dataset[name]===value));
   apply(value);paint();
  }
  for(const button of buttons)button.onclick=()=>select(button.dataset[name]);
  select(initial);
 }
 function materialState(){node('material').disabled=render!=='wood'||node('frames').dataset.layout==='left';}
 options('layout','both',value=>{node('frames').dataset.layout=value;materialState();});
 options('source',source,value=>{source=value;});
 options('render',render,value=>{render=value;materialState();});
 node('minus').onclick=()=>magnify(1/1.4);node('plus').onclick=()=>magnify(1.4);node('fit').onclick=()=>magnify(0);
 const observer=new win.ResizeObserver(paint);
 const releaseTouches=bindImageNavigation(canvases,id=>{
  if(drag?.id!==id)return;
  drag=null;
  for(const canvas of canvases)canvas.style.cursor=zoom>1?'grab':'zoom-in';
 },(...args)=>{if(frame)magnify(...args);});
 for(const canvas of canvases){
  observer.observe(canvas);
  canvas.onwheel=e=>{if(!frame||!e.deltaY)return;e.preventDefault();magnify(e.deltaY<0?1.2:1/1.2,e);};
  canvas.onpointerdown=e=>{
   if(!frame||e.button!==0||drag)return;
   drag={id:e.pointerId,b:bounds(canvas),x,y,px:e.clientX,py:e.clientY};
   canvas.setPointerCapture(e.pointerId);if(zoom>1)canvas.style.cursor='grabbing';
  };
  canvas.onpointermove=e=>{
   if(drag?.id!==e.pointerId||zoom===1)return;
   x=clamp(drag.x-(e.clientX-drag.px)/drag.b.w);y=clamp(drag.y-(e.clientY-drag.py)/drag.b.h);paint();
  };
  canvas.onpointerup=e=>{
   if(drag?.id!==e.pointerId)return;
   if(zoom===1&&Math.hypot(e.clientX-drag.px,e.clientY-drag.py)<4)magnify(2,e);
   drag=null;canvas.style.cursor=zoom>1?'grab':'zoom-in';
  };
  canvas.onlostpointercapture=canvas.onpointercancel=e=>{
   if(drag?.id===e.pointerId){drag=null;canvas.style.cursor=zoom>1?'grab':'zoom-in';}
  };
  canvas.onkeydown=e=>{
   if(e.key==='+'||e.key==='=')magnify(1.4);
   else if(e.key==='-')magnify(1/1.4);
   else if(e.key==='Home'||e.key==='0')magnify(0);
   else if(zoom>1&&e.key.startsWith('Arrow')){
    x=clamp(x+((e.key==='ArrowRight')-(e.key==='ArrowLeft'))*.1/zoom);
    y=clamp(y+((e.key==='ArrowDown')-(e.key==='ArrowUp'))*.1/zoom);paint();
   }else return;
   e.preventDefault();
  };
 }
 magnify(0);
 function clear(){
  if(queued!=null)win.cancelAnimationFrame(queued);
  queued=frame=envelope=cache=grid=drag=null;wood?.clear();
  for(const canvas of canvases)canvas.getContext('2d').clearRect(0,0,canvas.width,canvas.height);
 }
 return {
  update(next){
   if(frame?.raster!==next.raster)grid=null;
   if(frame?.plan!==next.plan||frame?.tool!==next.tool)envelope=cache=null;
   frame=next;paint();
  },
  clear,paint,
  close(){releaseTouches();observer.disconnect();clear();wood?.dispose();wood=null;mask.width=mask.height=1;}
 };
}
