const epsilon=1e-8;
const entryClearance=.5;

// Only a full rectangular stock boundary can be treated as air on all sides.
// A selected rectangle inside stock, or an island with an unsupported shape,
// continues through the closed-region planner.
export function adaptive2DOpenStock(pocket,bounds){
 const {outer,islands}=pocket,{min,max}=bounds;
 if(outer.length!==4||islands.length!==1||outer.some((point,i)=>{
  const next=outer[(i+1)%outer.length];
  return point.some((v,axis)=>Math.min(Math.abs(v-min[axis]),Math.abs(v-max[axis]))>epsilon)||
   next.every((v,axis)=>Math.abs(v-point[axis])>epsilon)||next.every((v,axis)=>Math.abs(v-point[axis])<=epsilon);
 }))return null;
 if(new Set(outer.map(point=>point.map((v,i)=>v>(min[i]+max[i])/2).join(','))).size!==4)return null;
 const wire=islands[0];
 if(wire.length<12)return null;
 const [a,b,c]=[0,1,2].map(i=>wire[Math.floor(wire.length*i/3)]);
 const u=b.map((v,i)=>v-a[i]),v=c.map((v,i)=>v-a[i]),det=2*(u[0]*v[1]-u[1]*v[0]);
 if(Math.abs(det)<epsilon)return null;
 const du=u[0]**2+u[1]**2,dv=v[0]**2+v[1]**2;
 const center=[a[0]+(du*v[1]-dv*u[1])/det,a[1]+(u[0]*dv-v[0]*du)/det];
 const radius=Math.hypot(a[0]-center[0],a[1]-center[1]);
 if(wire.some(point=>Math.abs(Math.hypot(point[0]-center[0],point[1]-center[1])-radius)>1e-6))return null;
 const angles=wire.map(p=>Math.atan2(p[1]-center[1],p[0]-center[0]));
 const turns=angles.map((angle,i)=>Math.atan2(Math.sin(angles[(i+1)%angles.length]-angle),Math.cos(angles[(i+1)%angles.length]-angle)));
 if(Math.abs(Math.abs(turns.reduce((sum,v)=>sum+v,0))-2*Math.PI)>epsilon||
    ![1,-1].some(sign=>turns.every(v=>v*sign>0&&v*sign<Math.PI/4)))return null;
 return {min,max,island:{center,radius}};
}

export function adaptive2DOpenClearance(stock,a,b,toolRadius,clearance){
 const {min,max,island}=stock;
 const reach=toolRadius+entryClearance+.001;
 if([a,b].some(point=>[0,1].some(axis=>point[axis]<min[axis]-reach||point[axis]>max[axis]+reach)))return false;
 const dx=b[0]-a[0],dy=b[1]-a[1],x=island.center[0]-a[0],y=island.center[1]-a[1],q=dx*dx+dy*dy;
 const t=q?Math.max(0,Math.min(1,(x*dx+y*dy)/q)):0;
 return Math.hypot(x-dx*t,y-dy*t)>=island.radius+clearance-1e-9;
}

// Interpolate between a rounded stock outline in air and the island's offset.
// Straights stay long while the corners gradually become an orbit around
// the island. Each candidate still needs the evolving-stock certificate.
export function traceAdaptive2DOpenSpiral({stockBounds,radius,radialEngagement,clearance,tolerance,snap,enter,cut,advanceFactor}){
 const {min,max,island}=stockBounds;
 const center=island.center,air=radius+.02;
 const sag=Math.min(.025,tolerance*.18),rim=island.radius+clearance+sag+.002;
 if(center.some((v,i)=>v-rim<=min[i]||v+rim>=max[i]))return false;
 const corners=[[max[0],min[1]],max,[min[0],max[1]],min];
 const shrink=Math.max(...corners.map(p=>Math.hypot(p[0]-center[0],p[1]-center[1])))-(rim-air);
 const turns=Math.ceil(shrink/(radialEngagement*advanceFactor));
 if(turns<1||turns>250)return false;
 const point=(corner,angle,t)=>{
  const r=air+(rim-air)*t;
  return [Math.cos(angle),Math.sin(angle)].map((u,i)=>snap(corner[i]+(center[i]-corner[i])*t+r*u,i));
 };
 const approach=[snap(max[0],0),snap(min[1]-radius-entryClearance,1)];
 if(!enter(approach)||!cut(point(corners[0],-Math.PI/2,0)))return false;
 for(let turn=0;turn<=turns;turn++){
  for(let i=0;i<4;i++){
   const corner=corners[i],angle=(i-1)*Math.PI/2;
   const progress=Math.min(1,(turn+(i+.5)/4)/turns),arcR=air+(rim-air)*progress;
   const chordSag=sag+Math.min(.08,tolerance*.5)*(1-progress);
   const steps=Math.max(4,Math.ceil(Math.PI/(4*Math.acos(1-chordSag/arcR))));
   for(let j=1;j<=steps;j++){
    const t=Math.min(1,(turn+(i+j/(2*steps))/4)/turns);
    if(!cut(point(corner,angle+j/steps*Math.PI/2,t)))return false;
   }
   const t=Math.min(1,(turn+(i+1)/4)/turns);
   if(!cut(point(corners[(i+1)%4],angle+Math.PI/2,t)))return false;
  }
 }
 return true;
}
