import {formAttachmentBands} from './form-assembly.js';
import {stockMaterialId,stockSurfaceSample} from '../simulation/stock-materials.js';

// Both previews are derived from the same meridian used by the CAM. No mesh
// from this visual approximation is ever used as the cutting geometry.
function previewContext(canvas){
 const w=canvas.clientWidth,h=canvas.clientHeight;
 if(!w||!h)return;
 const dpr=Math.min(devicePixelRatio,2);
 canvas.width=w*dpr;canvas.height=h*dpr;
 const ctx=canvas.getContext('2d');ctx.scale(dpr,dpr);
 return {ctx,w,h};
}
export function drawFormTool(canvas,profile,shankDiameter){
 const view=previewContext(canvas);if(!view||!profile)return;
 const {ctx,w,h}=view,{height,radius,cutLow,assemblyHeight,assemblyRadius}=profile;
 const shank=shankDiameter>0?shankDiameter/2:radius;
 const tilt=.23,top=assemblyHeight+Math.max(height*.5,radius),size=Math.max(assemblyRadius,shank);
 const scale=Math.min((w-36)/(2*size),(h-22)/(top+2*tilt*size));
 if(!(scale>0))return;
 const x=w/2,y=z=>h-10-scale*(tilt*size+z+cutLow);
 const sections=[[profile.sections,'cut']];
 for(const {z,r,h:rise,kind} of formAttachmentBands(profile)){
  sections.push([[[z,r],[z+rise,r]],kind]);
 }
 sections.sort(([a],[b])=>a[0][0]-b[0][0]);
 sections.push([[[assemblyHeight-cutLow,shank],[top-cutLow,shank]],'shank']);
 const ring=(z,r)=>{ctx.beginPath();ctx.ellipse(x,y(z),r*scale,r*scale*tilt,0,0,Math.PI*2);};
 // Project one full ring at each sample. Draw the upper surfaces last.
 let last=0;
 for(const [rows,body] of sections){
  const [base,r]=rows[0];
  if(last>r){ring(base,last);ctx.fillStyle='#728da1';ctx.fill();}
  if(r>last){ring(base,r);ctx.fillStyle=body==='bearing'?'#976a39':'#57768a';ctx.fill();}
  last=rows.at(-1)[1];
  for(let i=1;i<rows.length;i++){
   const [za,ra]=rows[i-1],[zb,rb]=rows[i],end=Math.max(ra,rb)*scale;
   if(!end)continue;
   const metal=ctx.createLinearGradient(x-end,0,x+end,0);
   const brightness=.94-.43*Math.sin(Math.atan2(rb-ra,zb-za));
   for(const [u,k] of [[0,.38],[.12,.72],[.27,1.06],[.4,.79],[.69,.41],[.9,.57],[1,.9]]){
    const rgb=body==='bearing'?[255,197,104]:body==='cut'?[138,214,255]:[195,209,219];
    metal.addColorStop(u,'rgb('+rgb.map(c=>Math.round(c*k*brightness)).join(',')+')');
   }
   ctx.fillStyle=metal;
   ctx.beginPath();
   ctx.ellipse(x,y(za),ra*scale,ra*scale*tilt,0,0,Math.PI);
   ctx.ellipse(x,y(zb),rb*scale,rb*scale*tilt,0,Math.PI,0,true);
   ctx.closePath();ctx.fill();ctx.strokeStyle=metal;ctx.lineWidth=.85;ctx.stroke();
   if(za===zb&&rb<ra){ring(za,ra);ctx.fillStyle='#6586a0';ctx.fill();}
  }
 }
 ring(top-cutLow,shank);ctx.fillStyle='#d8e2eb';ctx.fill();
 const r=profile.referenceRadius,z=profile.referenceHeight;
 ctx.setLineDash([4,3]);ctx.strokeStyle='#ffcc71';ctx.lineWidth=1.4;
 ring(z,r);ctx.stroke();
 ctx.fillStyle='#ffcc71';ctx.beginPath();ctx.arc(x+r*scale,y(z),4,0,2*Math.PI);ctx.fill();
}

// Side section of the sweep along a straight line. A single height field
// would erase the wood above a groove. Evaluate each row in tool coordinates.
function drawFormSection(view,profile,material,depth,trace){
 const {ctx,w,h}=view,offset=trace?0:profile.referenceRadius;
 const R=profile.assemblyRadius,span=Math.max(R,offset)*1.7;
 const top=Math.max(profile.assemblyHeight,depth),bottom=-Math.max(depth*.25,R*.3);
 const scale=Math.min((w-24)/(2*span),(h-20)/(top-bottom));
 if(!(scale>0))return;
 const W=Math.ceil(2*span*scale),H=Math.ceil((top-bottom)*scale);
 const x0=(w-W)/2,y0=(h-H)/2,X=r=>x0+W/2+r*scale,Y=z=>y0+(top-z)*scale;
 const board={x0:trace?-span:offset,y0:0,dx:2*span,dy:span,nx:1,ny:1,bottom,top:depth};
 const id=stockMaterialId(material);
 const src=document.createElement('canvas');src.width=W;src.height=H;
 const plane=src.getContext('2d'),pixels=plane.createImageData(W,H);
 const bands=formAttachmentBands(profile);
 for(let j=0;j<H;j++){
  const z=top-(j+.5)/scale,local=z-profile.cutLow;
  const r=local>=0&&local<=profile.height?profile.radiusAtHeight(local):-1;
  const band=bands.find(b=>local>=b.z&&local<b.z+b.h);
  for(let i=0;i<W;i++){
   const x=(i+.5-W/2)/scale,k=4*(i+j*W);
   const wood=z<=depth&&x>=board.x0;
   if(band&&Math.abs(x)<=band.r){
    const color=wood?[252,109,91]:band.kind==='bearing'?[248,195,102]:[152,181,198];
    pixels.data.set([...color,230],k);
   }else if(wood&&Math.abs(x)>r){
    const {base}=stockSurfaceSample(id,[x,0,z],0,board);
    for(let c=0;c<3;c++)pixels.data[k+c]=255*Math.pow(base[c]*.88,.57);
    pixels.data[k+3]=255;
   }
  }
 }
 plane.putImageData(pixels,0,0);ctx.drawImage(src,x0,y0);
 ctx.beginPath();ctx.strokeStyle='#91d5fb';ctx.lineWidth=1.4;
 for(const side of [-1,1]){
  ctx.moveTo(X(0),Y(profile.cutLow));
  for(const [z,r] of profile.sections)ctx.lineTo(X(side*r),Y(z+profile.cutLow));
 }
 ctx.stroke();ctx.beginPath();ctx.strokeStyle='#ffd37d';ctx.setLineDash([4,4]);
 ctx.moveTo(X(board.x0),Y(depth));ctx.lineTo(X(span),Y(depth));ctx.stroke();
 if(bands.some(b=>b.kind==='bearing'&&b.z+profile.cutLow<=depth+.001&&b.r>board.x0))
  return 'O rolamento atingiria o bloco nesta prévia.';
 if(bands.some(b=>b.kind==='neck'&&b.z+profile.cutLow<=depth+.001&&b.r>=board.x0))
  return 'O rolamento, o pescoço ou a haste atingiria o bloco. Use uma borda externa com folga ou reduza a profundidade.';
 if(depth<=profile.cutLow||profile.maxRadiusBetween(0,depth-profile.cutLow)<=offset)
  return 'Sem contato de corte nesta prévia.';
}

// Cross-section of an edge pass (or a centered groove) extruded along Y.
// Sample the same material in mm as the simulated stock, including end grain.
export function drawFormStock(canvas,profile,material,depth,trace){
 const view=previewContext(canvas);if(!view||!profile||!(depth>0))return;
 if(profile.lateral)return drawFormSection(view,profile,material,depth,trace);
 const {ctx,w,h}=view,r=profile.radiusAtHeight(depth),offset=trace?0:profile.referenceRadius;
 const margin=Math.max(r*.74,depth*.34,.5),left=trace?-r-margin:offset,right=Math.max(r,offset)+margin;
 const bottom=-Math.max(depth*.28,margin*.35),span=right-left;
 // A longer extrusion lets the curved wall catch the light even when the
 // reference is close to the maximum diameter.
 const length=span*(trace ? .91 : 1.55),dx=-.82,dy=.35,slant=-.18,up=.92;
 const sx=span-length*dx,sy=-span*slant+length*dy+up*(depth-bottom);
 const scale=Math.min((w-24)/sx,(h-20)/sy),ox=(w-sx*scale)/2,oy=(h+sy*scale)/2+slant*span*scale;
 const id=stockMaterialId(material),board={x0:left,y0:0,dx:span,dy:length,nx:1,ny:1,bottom,top:depth};
 const X=(x,y)=>ox+scale*(x-left+dx*(y-length)),Y=(x,y,z)=>oy+scale*(slant*(x-right)-dy*y-up*(z-bottom));
 const outline=profile.sections.filter(([z,x])=>z<depth&&(trace||x>=left));
 const side=[[0,0],...outline,[depth,r],[depth,right]];
 const edge=trace?[[bottom,left],...side.slice(1).reverse().map(([z,x])=>[z,-x]),...side]:
  [[bottom,left],[Math.min(depth,profile.offset(left)),left],...outline,[depth,Math.max(r,left)],[depth,right]];
 // Rasterize in oblique coordinates. Each section is a line parallel to
 // the wood grain, with its own normal. The end face is drawn last.
 const W=Math.ceil(w),H=Math.ceil(h),pixels=ctx.createImageData(W,H);
 function paint(ix,iy,x,y,z,light){
  const {base}=stockSurfaceSample(id,[x,y,z],0,board),k=(ix+iy*W)*4;
  for(let c=0;c<3;c++)pixels.data[k+c]=255*Math.pow(base[c]*light,.57);
  pixels.data[k+3]=255;
 }
 for(let i=edge.length-1;i>0;i--){
  const [z0,x0]=edge[i-1],[z1,x1]=edge[i],ax=x1-x0,az=z1-z0;
  const A=X(x0,0),B=Y(x0,0,z0),a=ax*scale,b=(slant*ax-up*az)*scale;
  const determinant=a*dy+b*dx;
  if(Math.abs(determinant)<1e-10)continue;
  const shade=(1-.29*az/Math.hypot(ax,az))*(ax===0 ? .7 : 1);
  // Index scanlines perpendicular to the extrusion so each pixel is
  // evaluated at its physical point in the material, without texture seams.
  const start=Math.max(0,Math.floor(A+scale*length*dx)),end=Math.min(W,Math.ceil(A+a));
  for(let ix=start;ix<end;ix++){
   const v=ix+.5-A,lo=B-dy*v/dx;
   const j0=Math.max(0,Math.floor(lo+Math.min(0,determinant/dx)));
   const j1=Math.min(H,Math.ceil(lo+Math.max(0,determinant/dx)));
   for(let iy=j0;iy<j1;iy++){
    const t=(iy+.5-lo)*dx/determinant,y=(v-t*a)/(scale*dx);
    if(t<0||t>1||y<0||y>length)continue;
    const z=z0+az*t;
    paint(ix,iy,x0+ax*t,y,z,shade*(.82+.28*(z-bottom)/(depth-bottom)));
   }
  }
 }
 for(let i=1;i<edge.length;i++){
  const [z0,x0]=edge[i-1],[z1,x1]=edge[i];if(x1<=x0)continue;
  for(let ix=Math.floor(X(x0,0));ix<X(x1,0);ix++){
   const x=left+(ix+.5-X(left,0))/scale;
   if(x<x0||x>x1)continue;
   const z=z0+(z1-z0)*(x-x0)/(x1-x0),baseY=Y(x,0,bottom);
   for(let iy=Math.max(0,Math.floor(Y(x,0,z)));iy<Math.min(H,baseY);iy++)
    paint(ix,iy,x,0,bottom+(baseY-iy)/(scale*up),.58);
  }
 }
 if(canvas.width===W&&canvas.height===H)ctx.putImageData(pixels,0,0);
 else{
  const source=document.createElement('canvas');source.width=W;source.height=H;
  source.getContext('2d').putImageData(pixels,0,0);ctx.clearRect(0,0,w,h);ctx.drawImage(source,0,0,w,h);
 }
 ctx.strokeStyle='#ffd37d';ctx.setLineDash([4,4]);ctx.lineWidth=1.3;
 ctx.beginPath();ctx.moveTo(X(left,0),Y(left,0,trace?depth:Math.min(depth,profile.offset(left))));
 ctx.lineTo(X(left,0),Y(left,0,depth));ctx.lineTo(X(right,0),Y(right,0,depth));ctx.stroke();
}
