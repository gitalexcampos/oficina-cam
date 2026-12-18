import {createStockRenderer} from '../simulation/stock-renderer.js';
import {stockSurfaceSample,stockMaterialId} from '../simulation/stock-materials.js';

// The photo planner has already rounded Z and clipped the runs to the stock.
// In pass coordinates a linear segment has surface radius r(u) with slope k.
// The lowest point of the swept cone at (u,v) is attained at an endpoint,
// on the flat tip, or where the derivative of r(u) equals that of distance.
// This is the V-bit specialization of the simulator's sweptTaperHeight.
export function photoGrooveStock(envelope,tool,region){
 const {c,s,lines}=envelope,{x0,y0,nx,ny,dx,dy,bottom}=region;
 const heights=new Float32Array(nx*ny);
 const tip=tool.tipDiameter/2,slope=Math.tan(tool.vAngle*Math.PI/360);
 const left=x0+dx/2,low=y0+dy/2;
 let budget=18000000;
 for(const {v,pieces} of lines)for(const {a,b,r,t,k,cos} of pieces){
  const radius=Math.max(r,t);
  const ax=c*a+s*v,ay=s*a-c*v,bx=c*b+s*v,by=s*b-c*v;
  const xMin=Math.max(0,Math.ceil((Math.min(ax,bx)-radius-left)/dx));
  const xMax=Math.min(nx-1,Math.floor((Math.max(ax,bx)+radius-left)/dx));
  if(xMin>xMax)continue;
  const j0=Math.max(0,Math.ceil((Math.min(ay,by)-radius-low)/dy));
  const j1=Math.min(ny-1,Math.floor((Math.max(ay,by)+radius-low)/dy));
  for(let j=j0;j<=j1;j++){
   const y=low+j*dy;
   // Intersect with the pass strip to avoid scanning large diagonal rectangles.
   let i0=xMin,i1=xMax;
   if(Math.abs(s)>1e-8){
    const center=(v+c*y)/s,span=radius/Math.abs(s);
    i0=Math.max(i0,Math.ceil((center-span-left)/dx));
    i1=Math.min(i1,Math.floor((center+span-left)/dx));
   }
   if(i0>i1)continue;
   // Unusually dense, overlapping runs keep the analytical coverage view.
   if((budget-=i1-i0+1)<0)return null;
   for(let i=i0;i<=i1;i++){
    const x=left+i*dx,u=c*x+s*y,dv=Math.abs(s*x-c*y-v);
    if(dv>=radius)continue;
    let shift=k*dv/cos;
    if(k&&dv<tip)shift=Math.sign(k)*Math.max(Math.abs(shift),Math.sqrt(tip*tip-dv*dv));
    const at=Math.max(a,Math.min(b,u+shift)),du=u-at;
    const z=(Math.max(tip,Math.sqrt(du*du+dv*dv))-r-(at-a)*k)/slope;
    const index=j*nx+i;
    if(z<heights[index])heights[index]=Math.max(bottom,z);
   }
  }
 }
 return {...region,heights,top:0};
}

// Low-resolution material sample under the analytical groove mask for
// browsers without WebGL. Coordinates still refer to the complete workpiece.
function canvasBoard(ctx,stock,appearance){
 const {nx,ny,x0,y0,dx,dy,blankWidth,blankHeight}=stock;
 const scale=Math.min(1,450/Math.max(nx,ny));
 const w=Math.max(1,Math.round(nx*scale)),h=Math.max(1,Math.round(ny*scale));
 ctx.canvas.width=w;ctx.canvas.height=h;
 const pixels=ctx.createImageData(w,h),id=stockMaterialId(appearance.material);
 const board={...stock,x0:0,y0:0,nx:1,ny:1,dx:blankWidth,dy:blankHeight};
 const contrast=.8+.7*(appearance.contrast??.6);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const p=[x0+(x+.5)*nx*dx/w,y0+(h-y-.5)*ny*dy/h,0];
  const {base}=stockSurfaceSample(id,p,0,board),off=4*(y*w+x);
  for(let i=0;i<3;i++)pixels.data[off+i]=255*((Math.pow(base[i]*.89,.454545)-.5)*contrast+.5);
  pixels.data[off+3]=255;
 }
 ctx.putImageData(pixels,0,0);
}

export function photoWoodView(doc){
 const tile=doc.createElement('canvas'),surface=doc.createElement('canvas');
 const ctx=tile.getContext('2d'),renderer=createStockRenderer({canvas:surface,overhead:true});
 let cache;
 function draw(target,frame,envelope,bounds,ratio,appearance){
  const {box,w,h,l,t,scale}=bounds,{plan,tool,spacing,thickness}=frame;
  const {width:blankWidth,height:blankHeight}=plan;
  const xMin=Math.max(0,-l/scale),xMax=Math.min(blankWidth,(box.width-l)/scale);
  const yMin=Math.max(0,(t+h-box.height)/scale),yMax=Math.min(blankHeight,(t+h)/scale);
  if(!cache||cache.plan!==plan||cache.scale!==scale||cache.ratio!==ratio||
     cache.x0>xMin||cache.x1<xMax||cache.y0>yMin||cache.y1<yMax){
   // Pad the visible rectangle for drag and contact shadows. Zoom resamples
   // the rounded cuts instead of enlarging a low-resolution board texture.
   const pad=Math.max(5,.1*Math.max(box.width,box.height)/scale);
   const x0=Math.max(0,xMin-pad),x1=Math.min(blankWidth,xMax+pad);
   const y0=Math.max(0,yMin-pad),y1=Math.min(blankHeight,yMax+pad);
   const width=x1-x0,height=y1-y0;
   const ppm=Math.min(Math.max(2*scale*ratio,9/spacing),2048/Math.max(width,height),Math.sqrt(2100000/(width*height)));
   const nx=Math.ceil(width*ppm),ny=Math.ceil(height*ppm);
   const region={x0,y0,nx,ny,dx:width/nx,dy:height/ny,blankWidth,blankHeight,bottom:-thickness};
   // Sub-pixel grooves are better represented by the exact integrated mask.
   const grooves=spacing*ppm>=4?photoGrooveStock(envelope,tool,region):null;
   const stock=grooves??{...region,heights:new Float32Array(nx*ny),top:0};
   cache={plan,scale,ratio,x0,y0,x1,y1,stock,grooves};
  }
  const {stock,x0,y0,x1,y1}=cache;
  if(cache.material!==appearance.material){
   const {nx,ny,dx,dy}=stock;
   tile.width=nx;tile.height=ny;
   const project=([x,y,z])=>[(x-x0)/dx,(y1-y)/dy,z];
   const rendered=renderer.draw(ctx,stock,project,nx,ny,{...appearance,pixelRatio:1});
   if(!rendered)canvasBoard(ctx,stock,appearance);
   cache.material=appearance.material;
   cache.shaded=!!(rendered&&cache.grooves);
  }
  target.drawImage(tile,l+x0*scale,t+h-y1*scale,(x1-x0)*scale,(y1-y0)*scale);
  return cache.shaded;
 }
 function clear(){cache=null;renderer.clear();tile.width=tile.height=1;}
 return {draw,clear,dispose(){clear();renderer.dispose();surface.width=surface.height=1;}};
}
