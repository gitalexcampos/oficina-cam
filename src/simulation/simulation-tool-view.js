import {componentGeometry} from '../safety/fixtures.js';
import {cutterProfile} from '../tools/cutter.js';

// Use exactly the mounting distances and component envelopes that are checked
// for collisions. The mesh of the workpiece never limits the visible stickout.
const shapeKeys=['tool','diameter','flute','taperAngle','vAngle','tipDiameter','drillAngle',
 'reach','shankDiameter','holderDiameter','holderLength'];
let lastShape;
function toolShape(p){
 if(lastShape&&shapeKeys.every(k=>lastShape.key[k]===p[k]))return lastShape;
 const {components,missing}=componentGeometry(p);
 const parts=components.map(c=>{
  const heights=[c.low];
  if(c.name==='cutter'){
   const profile=cutterProfile(p);
   if(p.tool==='ball'||p.tool==='tapered-ball'){
    const r=p.diameter/2,angle=Math.PI/2-(p.tool==='ball'?0:p.taperAngle*Math.PI/180);
    for(let i=1;i<=16;i++)heights.push(r*(1-Math.cos(angle*i/16)));
   }else if(p.tool==='vbit')heights.push(profile.coneHeight);
   else if(p.tool==='drill')heights.push(profile.offset(c.radius));
  }
  const rings=heights.filter(z=>z===c.low||z<c.high-1e-9).concat(c.high)
   .filter((z,i,array)=>!i||z>array[i-1]).map(z=>({z,r:c.radiusAt(z)}));
  return {name:c.name,radius:c.radius,rings};
 });
 const bounds={height:Math.max(...components.map(c=>c.high)),radius:Math.max(...components.map(c=>c.radius))};
 return lastShape={key:Object.fromEntries(shapeKeys.map(k=>[k,p[k]])),parts,bounds,incomplete:missing.length>0};
}

export function simulationToolBounds(p){return toolShape(p).bounds;}

// In the viewport's orthographic projection each ring is an ellipse. Use the
// common tangents of adjacent rings for the outline, also when viewed end-on.
// This draws each component once, so transparency does not depend on tessellation.
function outline(ctx,rings,s,up,tilt){
 ctx.beginPath();
 if(tilt<1e-9){
  for(const {z,r} of rings)ctx.lineTo(r*s,-z*up);
  for(let i=rings.length-1;i>=0;i--)ctx.lineTo(-rings[i].r*s,-rings[i].z*up);
  ctx.closePath();return;
 }
 const half=Math.PI/2;
 let start=half;
 for(let i=0;i<rings.length;i++){
  const {z,r}=rings[i],next=rings[i+1];
  const end=next?Math.asin(Math.min(1,tilt*(next.r-r)/(up*(next.z-z)))):-half;
  if(end===half)continue;
  if(r&&end<start)ctx.ellipse(0,-z*up,r*s,r*tilt,0,start,end,true);
  else ctx.lineTo(r*s*Math.cos(end),-z*up+r*tilt*Math.sin(end));
  start=end;
 }
 start=-half;
 for(let i=rings.length-1;i>=0;i--){
  const {z,r}=rings[i],prev=rings[i-1];
  const end=prev?Math.asin(Math.min(1,tilt*(r-prev.r)/(up*(z-prev.z)))):half;
  if(start===half)break;
  if(r&&end>start)ctx.ellipse(0,-z*up,r*s,r*tilt,0,-Math.PI-start,-Math.PI-end,true);
  else ctx.lineTo(-r*s*Math.cos(end),-z*up+r*tilt*Math.sin(end));
  start=end;
 }
 ctx.closePath();
}

const finishes={
 cutter:['#126141','#66e7a1','#bdfadc'],shank:['#314d52','#96bdb9','#e4f8f6'],
 holder:['#165450','#54be9d','#c6f5e6'],unknown:['#384c60','#9eb2c5','#e2ecf5'],
 near:['#8d400b','#ffab36','#ffe3a6'],collision:['#8e1723','#ff4856','#ffc0be']
};

function paintPart(ctx,part,s,up,tilt,above,palette,transparent){
 const [shade,base,light]=palette,r=part.radius*s;
 const metal=ctx.createLinearGradient(-r,0,r,0);
 metal.addColorStop(0,shade);metal.addColorStop(.16,base);metal.addColorStop(.32,light);
 metal.addColorStop(.51,base);metal.addColorStop(.91,shade);metal.addColorStop(1,base);
 outline(ctx,part.rings,s,up,tilt);
 ctx.globalAlpha=transparent ? .30 : 1;
 ctx.fillStyle=metal;ctx.fill();
 ctx.globalAlpha=1;
 ctx.strokeStyle=transparent?base:'#10232dc9';ctx.lineWidth=1;ctx.stroke();
 const face=above?part.rings.at(-1):part.rings[0];
 if(tilt*face.r>.2){
  const y=-face.z*up,rx=s*face.r,ry=tilt*face.r;
  ctx.beginPath();ctx.ellipse(0,y,rx,ry,0,0,2*Math.PI);
  if(!transparent){
   const cap=ctx.createLinearGradient(-rx,y-ry,rx,y+ry);
   cap.addColorStop(0,above?light:base);cap.addColorStop(.58,above?base:shade);cap.addColorStop(1,shade);
   ctx.fillStyle=cap;ctx.fill();
  }
  ctx.strokeStyle=above?light:base;ctx.lineWidth=.85;ctx.stroke();
 }
}

export function drawSimulationTool(ctx,project,position,p,{transparent=false,level='normal',component=null}={}){
 const {parts,incomplete}=toolShape(p);
 const [x,y,z]=position,tip=project(position),top=project([x,y,z+1]);
 const dx=top[0]-tip[0],dy=top[1]-tip[1],depth=top[2]-tip[2];
 // The three projected basis vectors have a combined squared length of 2*s².
 const px=project([x+1,y,z]),py=project([x,y+1,z]);
 const s=Math.hypot(dx,dy,px[0]-tip[0],px[1]-tip[1],py[0]-tip[0],py[1]-tip[1])/Math.SQRT2;
 const up=Math.max(s*1e-10,Math.hypot(dx,dy)),tilt=Math.abs(depth)*s;
 const warning=level==='near'||level==='collision',neutral=incomplete||level==='unknown';
 ctx.save();
 try{
  ctx.translate(tip[0],tip[1]);
  if(up>s*1e-9)ctx.rotate(Math.atan2(dx,-dy));
  for(let i=0;i<parts.length;i++){
   const part=parts[depth>=0?i:parts.length-1-i];
   const key=warning&&(!component||component===part.name)?level:neutral?'unknown':part.name;
   paintPart(ctx,part,s,up,tilt,depth>=0,finishes[key],transparent&&part.name==='holder');
  }
 }finally{ctx.restore();}
 return finishes[warning?level:neutral?'unknown':'cutter'][1];
}
