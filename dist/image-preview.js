import {reliefFraction} from './heightmap.js';

export function drawReliefSurface(canvas,raster,options,height){
 canvas.width=320;canvas.height=160;
 const ctx=canvas.getContext('2d'),w=options.widthMM,h=height,range=options.reliefMM,base=options.baseMM;
 const scale=Math.min(300/(w+.42*h),145/(.46*h+range+base+.18*w));
 const point=(i,j)=>{
  const x=i*w/(raster.width-1),y=j*h/(raster.height-1),z=reliefFraction(raster,j*raster.width+i,options.invert);
  return [160+(x-w/2-.42*(y-h/2))*scale,150+(.46*(y-h)+.18*(x-w)-(base+range*z))*scale,z];
 };
 const step=Math.max(1,Math.ceil(Math.max(raster.width,raster.height)/48));
 const face=(pts,color)=>{ctx.fillStyle=color;ctx.beginPath();for(const v of pts)ctx.lineTo(v[0],v[1]);ctx.closePath();ctx.fill();};
 for(let j=0;j<raster.height-1;j+=step)for(let i=0;i<raster.width-1;i+=step){
  const u=Math.min(i+step,raster.width-1),v=Math.min(j+step,raster.height-1);
  const a=point(i,j),b=point(u,j),c=point(u,v),d=point(i,v);
  const shade=Math.max(25,Math.min(80,55+35*(a[2]-c[2])+9*a[2]));
  face([a,b,c,d],'hsl(34 39% '+shade+'%)');
  const foot=q=>[q[0],q[1]+scale*(base+range*q[2])];
  if(u===raster.width-1)face([b,c,foot(c),foot(b)],'#9c7752');
  if(v===raster.height-1)face([d,c,foot(c),foot(d)],'#b28d64');
 }
}
