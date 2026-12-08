// Fixture coordinates belong to the setup, not to a model rotation or G54.
// These translucent overlays remain selectable even behind the machining model.
export function pointOnFixturePlane(project,x,y,z){
 if(typeof project!=='function')return null;
 const a=project([0,0,z]),u=project([1,0,z]),v=project([0,1,z]);
 const ux=u[0]-a[0],uy=u[1]-a[1],vx=v[0]-a[0],vy=v[1]-a[1],det=ux*vy-uy*vx;
 if(Math.abs(det)<1e-7)return null;
 return [((x-a[0])*vy-(y-a[1])*vx)/det,((y-a[1])*ux-(x-a[0])*uy)/det,z];
}
export function fixturePolygons(f){
 const angle=f.rotation*Math.PI/180,c=Math.cos(angle),s=Math.sin(angle);
 const xy=f.type==='cylinder'?Array.from({length:40},(_,i)=>{const a=i*Math.PI/20;return [Math.cos(a)*f.diameter/2,Math.sin(a)*f.diameter/2];}):[[-f.width/2,-f.depth/2],[f.width/2,-f.depth/2],[f.width/2,f.depth/2],[-f.width/2,f.depth/2]];
 const ring=z=>xy.map(([x,y])=>[f.x+x*c-y*s,f.y+x*s+y*c,z]),bottom=ring(f.z),top=ring(f.z+f.height);
 return [bottom,top,...bottom.map((p,i)=>[p,bottom[(i+1)%bottom.length],top[(i+1)%top.length],top[i]])];
}
function inside(point,polygon){let hit=false;for(let i=0,j=polygon.length-1;i<polygon.length;j=i++){const a=polygon[i],b=polygon[j];if((a[1]>point[1])!==(b[1]>point[1])&&point[0]<(b[0]-a[0])*(point[1]-a[1])/(b[1]-a[1])+a[0])hit=!hit;}return hit;}
export function pickFixture(fixtures,project,x,y){
 let found=null,depth=-Infinity;
 for(const f of fixtures)for(const polygon of fixturePolygons(f)){
  const points=polygon.map(project),d=points.reduce((sum,p)=>sum+p[2],0)/points.length;
  if(d>=depth&&inside([x,y],points)){found=f.id;depth=d;}
 }
 return found;
}
export function drawFixtureOverlays(ctx,fixtures,project,{selectedId=null,report=null,editable=false}={}){
 const collided=new Set((report?.collisions??[]).map(c=>c.fixtureId));
 const faces=fixtures.flatMap(f=>fixturePolygons(f).map((polygon,index)=>({f,index,points:polygon.map(project)})));
 faces.sort((a,b)=>a.points.reduce((n,p)=>n+p[2],0)/a.points.length-b.points.reduce((n,p)=>n+p[2],0)/b.points.length);
 ctx.save();
 for(const {f,index,points}of faces){
  const active=f.id===selectedId,color=collided.has(f.id)?'#ff5757':active?'#ffc269':'#799cdb';
  ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.closePath();ctx.globalAlpha=index===1?.55:.25;ctx.fillStyle=color;ctx.fill();ctx.globalAlpha=active?.95:.65;ctx.strokeStyle=color;ctx.lineWidth=active?1.4:.7;ctx.stroke();
 }
 ctx.globalAlpha=1;ctx.font='12px sans-serif';
 for(const f of fixtures){
  const p=project([f.x,f.y,f.z+f.height]),active=f.id===selectedId;ctx.fillStyle=collided.has(f.id)?'#ff9999':active?'#ffe0ac':'#b9d2ff';
  if(editable){ctx.beginPath();ctx.arc(p[0],p[1],active?6:4,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#17212d';ctx.lineWidth=2;ctx.stroke();}
  if(active||fixtures.length<=8)ctx.fillText(f.name,p[0]+10,p[1]-9);
 }
 ctx.strokeStyle='#ff4c60';ctx.lineWidth=3;ctx.globalAlpha=.95;
 for(const hit of report?.collisions??[]){if(!hit.a||!hit.b)continue;const a=project(hit.a),b=project(hit.b);ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.stroke();}
 ctx.restore();
}
