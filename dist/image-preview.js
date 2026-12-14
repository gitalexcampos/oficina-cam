import {cutterProfile} from './cutter.js';
import {reliefFraction} from './heightmap.js';

export function drawPhotoWood(canvas,plan,p){
 const scale=Math.min(520/plan.width,260/plan.height);
 canvas.width=Math.max(1,Math.round(plan.width*scale));canvas.height=Math.max(1,Math.round(plan.height*scale));
 const ctx=canvas.getContext('2d');
 ctx.fillStyle='#d8b383';ctx.fillRect(0,0,canvas.width,canvas.height);
 for(let y=1;y<canvas.height;y+=3){
  ctx.strokeStyle='rgba(119,75,37,.12)';ctx.beginPath();
  for(let x=0;x<=canvas.width+8;x+=8)ctx.lineTo(x,y+1.2*Math.sin(x/37+y/8));ctx.stroke();
 }
 const profile=cutterProfile(p);
 ctx.scale(scale,scale);ctx.translate(0,plan.height);ctx.scale(1,-1);
 for(const row of plan.paths){
  ctx.beginPath();
  for(let i=0;i<row.length;i++){
   const [x,y,z]=row[i],r=profile.radiusAtHeight(-z);
   ctx.moveTo(x+r,y);ctx.arc(x,y,r,0,2*Math.PI);
   if(!i)continue;
   const [a,b,prev]=row[i-1],s=profile.radiusAtHeight(-prev),len=Math.hypot(x-a,y-b);
   if(len<=Math.abs(r-s))continue;
   const dx=(x-a)/len,dy=(y-b)/len,v=(s-r)/len,t=Math.sqrt(1-v*v);
   const ux=v*dx-t*dy,uy=v*dy+t*dx,vx=v*dx+t*dy,vy=v*dy-t*dx;
   ctx.moveTo(a+s*ux,b+s*uy);ctx.lineTo(a+s*vx,b+s*vy);ctx.lineTo(x+r*vx,y+r*vy);ctx.lineTo(x+r*ux,y+r*uy);ctx.closePath();
  }
  ctx.fillStyle='rgba(62,37,22,.73)';ctx.fill();
 }
}

export function drawReliefSurface(canvas,raster,options,height){
 canvas.width=320;canvas.height=160;
 const ctx=canvas.getContext('2d'),w=options.widthMM,h=height,range=options.reliefMM,base=options.baseMM;
 const scale=Math.min(300/(w+.42*h),145/(.46*h+range+base+.18*w));
 const point=(i,j)=>{
  const x=i*w/(raster.width-1),y=j*h/(raster.height-1),z=reliefFraction(raster,j*raster.width+i,options.invert);
  return [160+(x-w/2-.42*(y-h/2))*scale,150+(.46*(y-h)+.18*(x-w)-(base+range*z))*scale,z];
 };
 const depthPhoto=options.method==='depth-v2-small';
 const step=Math.max(1,Math.ceil(Math.max(raster.width,raster.height)/(depthPhoto?144:48)));
 const face=(pts,color)=>{ctx.fillStyle=color;ctx.beginPath();for(const v of pts)ctx.lineTo(v[0],v[1]);ctx.closePath();ctx.fill();};
 for(let j=0;j<raster.height-1;j+=step)for(let i=0;i<raster.width-1;i+=step){
  const u=Math.min(i+step,raster.width-1),v=Math.min(j+step,raster.height-1);
  const a=point(i,j),b=point(u,j),c=point(u,v),d=point(i,v);
  let shade=Math.max(25,Math.min(80,55+35*(a[2]-c[2])+9*a[2]));
  if(depthPhoto){
   const dx=(b[2]+c[2]-a[2]-d[2])*range*(raster.width-1)/(2*(u-i)*w);
   const dy=(c[2]+d[2]-a[2]-b[2])*range*(raster.height-1)/(2*(v-j)*h);
   const light=(.7*dx+.5*dy+.62)/Math.hypot(1,dx,dy);
   shade=35+38*Math.max(0,Math.min(1,light));
  }
  face([a,b,c,d],'hsl(34 39% '+shade+'%)');
  const foot=q=>[q[0],q[1]+scale*(base+range*q[2])];
  if(u===raster.width-1)face([b,c,foot(c),foot(b)],'#9c7752');
  if(v===raster.height-1)face([d,c,foot(c),foot(d)],'#b28d64');
 }
}
