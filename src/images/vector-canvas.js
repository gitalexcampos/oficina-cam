import {bindImageNavigation} from '../ui/touch-gestures.js';
import {dxfPaths} from '../importers/dxf.js';
import {narrowInkPixels} from './raster-simplify.js';

// The two canvases share one camera in *image* coordinates. Project coordinates
// have a bottom-left origin at the bounds of the ink, not the full image.
export function vectorViewport(el,doc,onFocus,onCompare){
 const node=id=>el('vector-'+id),left=node('original'),prepared=node('prepared'),right=node('preview');
 const canvases=[left,prepared,right];
 const button=(id,on)=>node(id).setAttribute('aria-pressed',String(on));
 let frame,reference='image',fill=true,vertices=false,overlay=false,focusMode=false,drag;
 let zoom=1,x=.5,y=.5,paintId,markers,samples;
 const clamp=(v,low=0,high=1)=>Math.min(high,Math.max(low,v));
 function group(id,key,value){
  for(const b of node(id).querySelectorAll('[data-'+key+']'))b.setAttribute('aria-pressed',String(b.dataset[key]===value));
 }
 function layout(value){
  node('frames').dataset.layout=value;group('layout','layout',value);paint();
 }
 function source(value){
  const recalculate=(reference==='original')!==(value==='original');
  reference=value;group('source','source',value);
  left.hidden=value==='mask';prepared.hidden=!left.hidden;
  button('compare',value==='original');
  if(recalculate)onCompare();
  paint();
 }
 function bounds(canvas){
  const box=canvas.getBoundingClientRect(),scale=zoom*Math.min((box.width-18)/frame.width,(box.height-18)/frame.height);
  const w=frame.width*scale,h=frame.height*scale;
  return {box,w,h,l:box.width/2-x*w,t:box.height/2-y*h};
 }
 function pointer(e,b){
  return [(e.clientX-b.box.x-b.l)/b.w,(e.clientY-b.box.y-b.t)/b.h];
 }
 function magnify(factor,event,{dx=0,dy=0}={}){
  const next=clamp(zoom*factor,1,48);
  if(event&&frame){
   const b=bounds(event.currentTarget);
   const [u,v]=pointer(event,b);
   x=clamp(u+(x-u-dx/b.w)*zoom/next);
   y=clamp(v+(y-v-dy/b.h)*zoom/next);
  }
  zoom=next;if(zoom===1&&!event?.gesture)x=y=.5;paint();
 }
 function tile(pixel){
  const c=doc.createElement('canvas');
  c.width=frame.raster.width;c.height=frame.raster.height;
  const ctx=c.getContext('2d'),data=ctx.createImageData(c.width,c.height);
  for(let i=0;i<c.width*c.height;i++)pixel(data.data,i*4,i);
  ctx.putImageData(data,0,0);return c;
 }
 function ink(ctx,b,item,kind,solid){
  if(!item?.drawing)return;
  const [ox,oy]=item.drawing.originMM,s=b.w/frame.width;
  const px=X=>b.l+(ox+X)*s,py=Y=>b.t+b.h-(oy+Y)*s;
  const paths=dxfPaths(item.drawing),lines=kind!=='edges';
  ctx.beginPath();
  for(const {chains} of paths)for(const chain of chains){
   chain.forEach(([X,Y],i)=>ctx[i?'lineTo':'moveTo'](px(X),py(Y)));
   if(!lines)ctx.closePath();
  }
  if(!lines&&solid){ctx.fillStyle='#112328';ctx.fill('evenodd');}
  else{
   ctx.lineWidth=lines?1.35:1.2;
   ctx.strokeStyle=lines?'#8bd0ff':overlay?'#00cf86':'#6cedbb';
   ctx.lineJoin='round';ctx.stroke();
  }
  if(vertices){
   ctx.fillStyle='#ed9352';
   for(const p of paths)for(const q of p.chains[0])ctx.fillRect(px(q[0])-1.6,py(q[1])-1.6,3.2,3.2);
  }
  if(frame.inspect&&item.isolated){
   ctx.strokeStyle=ctx.fillStyle='#ff535b';ctx.lineWidth=2;
   for(const [X,Y] of item.isolated)ctx.fillRect(b.l+X*s-2,b.t+b.h-Y*s-2,4,4);
   for(const chain of item.pruned){
    ctx.beginPath();
    chain.forEach(([X,Y],i)=>ctx[i?'lineTo':'moveTo'](b.l+X*s,b.t+b.h-Y*s));
    ctx.stroke();
   }
  }
 }
 function draw(c){
  if(!c.clientWidth||!c.clientHeight)return;
  const b=bounds(c),ratio=Math.min(2,doc.defaultView.devicePixelRatio||1);
  c.width=Math.round(b.box.width*ratio);c.height=Math.round(b.box.height*ratio);
  const ctx=c.getContext('2d');ctx.scale(ratio,ratio);
  const {crop,bitmap,result,inspect,tip,alternative}=frame;
  const target=c===right,photo=!target&&reference==='image'&&!alternative;
  const {mask,layers,shades}=result??{};
  const solid=fill&&!overlay&&frame.view==='edges';
  ctx.fillStyle=photo||solid||layers?'#fff':'#10212b';
  ctx.fillRect(b.l,b.t,b.w,b.h);
  if(photo||(target&&overlay)){
   ctx.imageSmoothingQuality='high';ctx.drawImage(bitmap,crop.x,crop.y,crop.w,crop.h,b.l,b.t,b.w,b.h);
   if(!photo){ctx.fillStyle='rgba(9,22,30,.35)';ctx.fillRect(b.l,b.t,b.w,b.h);}
  }
  if(photo&&(drag?.focus||frame.focus)){
   const [u,v,w,h]=drag?.focus??frame.focus;
   ctx.strokeStyle='#64c2ff';ctx.lineWidth=2;ctx.fillStyle='rgba(60,160,255,.18)';
   ctx.fillRect(b.l+b.w*u,b.t+b.h*v,w*b.w,h*b.h);ctx.strokeRect(b.l+b.w*u,b.t+b.h*v,w*b.w,h*b.h);
  }
  if(!result||photo)return;
  if((target&&layers)||(!target&&reference==='mask'&&mask&&!alternative)){
   samples??=tile((d,j,i)=>{
    const on=mask&&mask.field[i]>=mask.level,g=layers?.[i]??shades?.[i]??(on?16:255);
    d[j]=on&&shades?15:g;d[j+1]=on&&shades?113:g;d[j+2]=on&&shades?172:g;d[j+3]=255;
   });
   ctx.imageSmoothingEnabled=false;ctx.drawImage(samples,b.l,b.t,b.w,b.h);return;
  }
  if(!target){ink(ctx,b,alternative?result.target:result.original,frame.output,solid);return;}
  for(const [kind,item] of Object.entries((alternative??result).visible??{}))ink(ctx,b,item,kind,solid);
  if(inspect&&mask&&!alternative){
   if(!markers||markers.tip!==tip){
    const narrow=narrowInkPixels(mask,tip);
    markers={tip,canvas:tile((d,j,i)=>{
     if(mask.removedPixels[i]||narrow[i]){d[j]=255;d[j+1]=mask.removedPixels[i]?60:195;d[j+2]=60;d[j+3]=213;}
    })};
   }
   ctx.imageSmoothingEnabled=false;ctx.drawImage(markers.canvas,b.l,b.t,b.w,b.h);
  }
 }
 function paint(){
  cancelAnimationFrame(paintId);
  paintId=requestAnimationFrame(()=>{
   if(!frame)return;
   node('zoom').textContent=Math.round(zoom*100)+'%';
   node('prepared-caption').textContent=frame.alternative?frame.currentLabel:
    reference==='original'?frame.originalLabel:reference==='mask'?'Máscara de tinta':frame.imageLabel;
   for(const c of canvases)draw(c);
  });
 }
 function focus(on){
  focusMode=on;button('focus',on);left.classList.toggle('select-focus',on);
  if(on){source('image');layout('both');}
 }
 const releaseTouches=bindImageNavigation(canvases,id=>{
  if(drag?.id!==id)return;
  drag=null;
  paint();
 },(...args)=>{if(frame)magnify(...args);});
 for(const c of canvases){
  c.onwheel=e=>{e.preventDefault();magnify(e.deltaY<0?1.2:1/1.2,e);};
  c.onkeydown=e=>{
   if(e.key==='+'||e.key==='=')magnify(1.4);
   else if(e.key==='-')magnify(1/1.4);
   else if(e.key==='Home')magnify(0);
   else if(e.key.startsWith('Arrow')){
    x=clamp(x+((e.key==='ArrowRight')-(e.key==='ArrowLeft'))*.1/zoom);
    y=clamp(y+((e.key==='ArrowDown')-(e.key==='ArrowUp'))*.1/zoom);paint();
   }else return;
   e.preventDefault();
  };
  c.onpointerdown=e=>{
   if(!frame||e.button!==0||drag)return;
   const b=bounds(c),[u,v]=pointer(e,b);
   drag={id:e.pointerId,c,b,u,v,x,y,focus:c===left&&focusMode?[clamp(u),clamp(v),0,0]:null};
   c.setPointerCapture(e.pointerId);
  };
  c.onpointermove=e=>{
   if(drag?.c!==c||drag.id!==e.pointerId)return;
   const [u,v]=pointer(e,drag.b);
   if(drag.focus)drag.focus=[Math.min(clamp(u),clamp(drag.u)),Math.min(clamp(v),clamp(drag.v)),Math.abs(clamp(u)-clamp(drag.u)),Math.abs(clamp(v)-clamp(drag.v))];
   else if(zoom>1){x=clamp(drag.x+drag.u-u);y=clamp(drag.y+drag.v-v);}
   paint();
  };
  c.onpointerup=e=>{
   if(drag?.id!==e.pointerId)return;
   const area=drag?.focus;drag=null;
   if(area&&area[2]>.003&&area[3]>.003){focus(false);onFocus(area);}
   paint();
  };
  c.onlostpointercapture=e=>{if(drag?.id===e.pointerId){drag=null;paint();}};
 }
 node('minus').onclick=()=>magnify(1/1.4);node('plus').onclick=()=>magnify(1.4);node('fit').onclick=()=>magnify(0);
 node('layout').onclick=e=>{if(e.target.dataset.layout)layout(e.target.dataset.layout);};
 node('source').onclick=e=>{if(e.target.dataset.source)source(e.target.dataset.source);};
 node('render').onclick=e=>{
  if(e.target.dataset.render){fill=e.target.dataset.render==='fill';group('render','render',e.target.dataset.render);paint();}
 };
 node('vertices').onclick=()=>{button('vertices',vertices=!vertices);paint();};
 node('compare').onclick=()=>{source(reference==='original'?'image':'original');layout('both');};
 node('superpose').onclick=()=>{button('superpose',overlay=!overlay);paint();};
 node('focus').onclick=()=>focus(!focusMode);
 const observer=new ResizeObserver(paint);
 for(const c of canvases)observer.observe(c);
 return {
  get compare(){return reference==='original';},
  update(next){
   if(next.result!==frame?.result){samples=markers=null;}
   if(next.method!==frame?.method)focus(false);
   if(!next.canCompare&&reference==='original'||next.noMask&&reference==='mask'){
    reference='image';left.hidden=false;prepared.hidden=true;button('compare',false);group('source','source','image');
   }
   if(next.alternative&&!frame?.alternative){layout('both');overlay=false;button('superpose',false);focus(false);}
   frame=next;
   node('source').hidden=!!next.alternative;
   node('source').querySelector('[data-source=original]').hidden=!next.canCompare;
   node('source').querySelector('[data-source=mask]').hidden=next.noMask;
   node('render').querySelector('[data-render=fill]').hidden=next.view!=='edges';
   node('render').querySelector('[data-render=lines]').hidden=next.view!=='edges';
   node('render').hidden=next.method==='layers';
   paint();
  },
  reset(){focus(false);source('image');},
  close(){releaseTouches();observer.disconnect();cancelAnimationFrame(paintId);frame=drag=markers=samples=null;}
 };
}
