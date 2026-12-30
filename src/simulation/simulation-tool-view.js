import {stockMargins} from '../geometry/stock.js';
import {drawingLength} from '../ui/unit-display.js';
import {componentBounds,componentGeometry} from '../safety/fixtures.js';
import {sweptTaperHeight} from './simulation.js';
import {cutterProfile,isUndercutTool,isSpecialMill} from '../tools/cutter.js';

// Use exactly the mounting distances and component envelopes that are checked
// for collisions. The mesh of the workpiece never limits the visible stickout.
const shapeKeys=['tool','diameter','flute','taperAngle','cornerRadius','barrelRadius','leadAngle','bodyDiameter','bodyLength','vAngle','tipDiameter','drillAngle','drillKind','drillTipDiameter','drillPilotLength','drillPilotAngle',
 'reach','shankDiameter','holderDiameter','holderLength','dovetailAngle','neckDiameter','neckLength','neckCutting','threadAngle','threadTeeth','threadPitchMin','threadPitchMax'];
let lastShape;
export function toolShape(p){
 const points=p.tool==='form'?JSON.stringify(p.formProfile):null;
 if(lastShape&&points===lastShape.points&&shapeKeys.every(k=>lastShape.key[k]===p[k]))return lastShape;
 const {components,missing}=componentGeometry(p);
 const parts=components.map(c=>{
  const heights=[c.low];
  let flared;
  if(c.name==='cutter'&&!c.neck){
   const profile=cutterProfile(p);
   // Keep both sides of a flat shoulder at identical Z. Looking up
   // radiusAtHeight alone would turn every radial step into a cone.
   if(profile.form)return {name:c.name,radius:c.radius,rings:profile.sections.map(([z,r])=>({z:z+profile.cutLow,r})),
    lateral:profile.lateral,flared:profile.lateral?null:profile};
   if(profile.roundover)flared=profile;
   if(isSpecialMill(p)||profile.threadMill||p.tool==='drill')heights.push(...profile.sectionHeights);
   else if(p.tool==='ball'||p.tool==='tapered-ball'){
    const r=p.diameter/2,angle=Math.PI/2-(p.tool==='ball'?0:p.taperAngle*Math.PI/180);
    for(let i=1;i<=16;i++)heights.push(r*(1-Math.cos(angle*i/16)));
   }else if(p.tool==='vbit')heights.push(profile.coneHeight);
  }
  const rings=heights.filter(z=>z===c.low||z<c.high-1e-9).concat(c.high)
   .filter((z,i,array)=>!i||z>array[i-1]).map(z=>({z,r:c.radiusAt(z)}));
  return {name:c.name,radius:c.radius,rings,flared};
 });
 if(components[0].lateral)parts.sort((a,b)=>a.rings[0].z-b.rings[0].z);
 const bounds=componentBounds(components);
 const guide=missing.includes('shank')?shankGuide(parts):null;
 return lastShape={key:Object.fromEntries(shapeKeys.map(k=>[k,p[k]])),points,parts,bounds,guide,incomplete:missing.length>0};
}

// Visual continuity only. Keep the diameter unknown in the tool, safety query and bounds.
// Only bridge two known ends, and never extend the flute itself.
function shankGuide(parts){
 const holder=parts.at(-1);
 if(holder?.name!=='holder')return null;
 const lower=parts.at(-2)?.rings.at(-1);
 const upper=holder.rings[0];
 if(!lower||lower.z>=upper.z)return null;
 const r=Math.min(lower.r,upper.r);
 return r>0?[{z:lower.z,r},{z:upper.z,r}]:null;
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
 // A reverse taper can hide the entire upper ring when viewed from above.
 const tangent=(lo,hi)=>Math.asin(Math.max(-1,Math.min(1,tilt*(hi.r-lo.r)/(up*(hi.z-lo.z)))));
 let start=half;
 for(let i=0;i<rings.length;i++){
  const {z,r}=rings[i],next=rings[i+1];
  const end=next?tangent(rings[i],next):-half;
  if(end===half)continue;
  if(r&&end<start)ctx.ellipse(0,-z*up,r*s,r*tilt,0,start,end,true);
  else ctx.lineTo(r*s*Math.cos(end),-z*up+r*tilt*Math.sin(end));
  start=end;
 }
 start=-half;
 for(let i=rings.length-1;i>=0;i--){
  const {z,r}=rings[i],prev=rings[i-1];
  const end=prev?tangent(prev,rings[i]):half;
  if(start===half)break;
  if(r&&end>start)ctx.ellipse(0,-z*up,r*s,r*tilt,0,-Math.PI-start,-Math.PI-end,true);
  else ctx.lineTo(-r*s*Math.cos(end),-z*up+r*tilt*Math.sin(end));
  start=end;
 }
 ctx.closePath();
}

// Common tangents alone can run behind the flared shoulder. In each
// projected column, the lowest visible point minimizes z - y*tilt/up.
// This is the same minimization as the swept cut on a descending ramp.
function flaredOutline(ctx,part,s,up,tilt){
 const profile=part.flared,M=profile.radius,slope=tilt/up;
 if(part.slope!==slope){
  const a=[0,0,0],b=[0,M,-M*slope],xs=[profile.flatRadius];
  if(profile.form)for(const point of profile.vertices)xs.push(point.r);
  for(let i=0;i<=48;i++)xs.push(M*Math.sin(i*Math.PI/96));
  part.edge=[...new Set(xs)].sort((x,y)=>x-y).map(x=>[x,x===M?profile.offset(M):sweptTaperHeight(x,0,a,b,profile)]);
  part.slope=slope;
 }
 ctx.beginPath();
 for(const [x,z] of part.edge)ctx.lineTo(x*s,-z*up);
 ctx.ellipse(0,-profile.height*up,M*s,M*tilt,0,0,-Math.PI,true);
 for(let i=part.edge.length-1;i>0;i--){
  const [x,z]=part.edge[i];
  ctx.lineTo(-x*s,-z*up);
 }
 ctx.closePath();
}

const finishes={
 bearing:['#5c4916','#f7bd49','#fff0b2'],neck:['#344551','#9daebf','#e4ecf5'],
 body:['#273440','#6e8792','#bdd2db'],
 cutter:['#126141','#66e7a1','#bdfadc'],shank:['#314d52','#96bdb9','#e4f8f6'],
 holder:['#165450','#54be9d','#c6f5e6'],unknown:['#384c60','#9eb2c5','#e2ecf5'],
 near:['#8d400b','#ffab36','#ffe3a6'],collision:['#8e1723','#ff4856','#ffc0be']
};

function metalGradient(ctx,r,[shade,base,light]){
 const metal=ctx.createLinearGradient(-r,0,r,0);
 metal.addColorStop(0,shade);metal.addColorStop(.16,base);metal.addColorStop(.32,light);
 metal.addColorStop(.51,base);metal.addColorStop(.91,shade);metal.addColorStop(1,base);
 return metal;
}

// A subdued centre stroke behind the measured parts, with no solid end faces.
function paintGuide(ctx,guide,s,up){
 const [a,b]=guide;
 const radius=a.r*s;
 ctx.save();
 ctx.beginPath();
 ctx.lineTo(0,-a.z*up);
 ctx.lineTo(0,-b.z*up);
 ctx.lineCap='butt';
 ctx.lineWidth=2*radius;
 ctx.strokeStyle=metalGradient(ctx,radius,finishes.unknown);
 ctx.globalAlpha=.66;
 ctx.stroke();
 ctx.restore();
}

function paintPart(ctx,part,s,up,tilt,above,palette,transparent){
 const [shade,base,light]=palette;
 ctx.fillStyle=metalGradient(ctx,part.radius*s,palette);
 if(part.lateral&&tilt>=1e-9){
  // Each meridian interval is a convex frustum. Draw its projection
  // separately so a later shoulder cannot hide an earlier wider rim.
  for(let i=1;i<part.rings.length;i++){
   const a=part.rings[i-1],b=part.rings[i];
   if(a.z===b.z)continue;
   outline(ctx,[a,b],s,up,tilt);ctx.fill();
  }
 }else{
  if(part.flared&&tilt>=1e-9)flaredOutline(ctx,part,s,up,tilt);
  else outline(ctx,part.rings,s,up,tilt);
  ctx.globalAlpha=transparent ? .30 : 1;
  ctx.fill();
  ctx.globalAlpha=1;
  ctx.strokeStyle=transparent?base:'#10232dc9';ctx.lineWidth=1;ctx.stroke();
 }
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
 const {parts,guide,incomplete}=toolShape(p);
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
  if(guide&&up>s*1e-9)paintGuide(ctx,guide,s,up);
  for(let i=0;i<parts.length;i++){
   const part=parts[depth>=0?i:parts.length-1-i];
   const key=warning&&(!component||component===part.name)?level:neutral?'unknown':part.name;
   paintPart(ctx,part,s,up,tilt,depth>=0,finishes[key],transparent&&part.name==='holder');
  }
 }finally{ctx.restore();}
 return finishes[warning?level:neutral?'unknown':'cutter'][1];
}

// Keep the nominal section independent of the 3D stock sampling grid.
// Use the actual programmed Z after NC rounding.
export function dovetailSection(result){
 if(result.p.jointType==='male'){
  const {height,topWidth,rootWidth,capHeight}=result.dovetailTrace.section;
  return {depth:height,topWidth,rootWidth,...(capHeight!=null?{capHeight}:{})};
 }
 const {p,paths}=result,profile=cutterProfile(p),depth=p.top-paths[0][0][2];
 if(p.tool!=='dovetail')return {depth,mouth:p.neckCutting?p.neckDiameter:p.slotWidth,base:p.diameter,capHeight:depth-p.flute};
 return {depth,mouth:2*profile.radiusAtHeight(Math.min(depth,p.flute)),base:2*profile.radius};
}

// The nominal transverse section shows the cutter and the distinct
// non-cutting zones. Clip wood at an exterior edge when only one side of
// the cutter touches the blank. Axial dimensions start at physical Z0.
function drawFormSection(ctx,op,index,lang){
 const {p,formLateral:{channels,shifts},modelSize}=op;
 index=channels[index]?index:0;
 const [a,b]=channels[index],shift=shifts[index],profile=cutterProfile(p);
 const [mx,my]=stockMargins(p),cx=(a[0]+b[0])/2+shift[0],cy=(a[1]+b[1])/2+shift[1];
 // Clip the actual transverse line at the blank, including unshifted
 // edge passes and diagonal slots near a corner.
 const dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy);
 let start=-Infinity,end=Infinity;
 for(const [c,n,lo,hi] of [[cx,-dy/len,-mx,modelSize[0]+mx],[cy,dx/len,-my,modelSize[1]+my]]){
  if(Math.abs(n)<1e-12)continue;
  const u=(lo-c)/n,v=(hi-c)/n;
  start=Math.max(start,Math.min(u,v));end=Math.min(end,Math.max(u,v));
 }
 const depth=p.top-op.paths[index][0][2],x=252,H=Math.max(depth,profile.assemblyHeight);
 const scale=Math.min(130/H,179/profile.assemblyRadius),base=150,y=base-depth*scale;
 const x0=Math.max(18,x+start*scale),x1=Math.min(486,x+end*scale);
 ctx.clearRect(0,0,640,180);
 ctx.fillStyle='#9c784b';if(x1>x0)ctx.fillRect(x0,y,x1-x0,171-y);
 ctx.beginPath();
 const edge=(sign,[z,r])=>ctx.lineTo(x+sign*r*scale,base-(profile.cutLow+z)*scale);
 for(const section of profile.sections)edge(1,section);
 for(let i=profile.sections.length-1;i>=0;i--)edge(-1,profile.sections[i]);
 ctx.closePath();ctx.fillStyle='#162632';ctx.fill();
 ctx.strokeStyle='#8bdaff';ctx.lineWidth=2;ctx.stroke();
 for(const part of componentGeometry(p).components){
  if(part.name!=='neck'&&part.name!=='bearing')continue;
  const radius=part.radius*scale;
  ctx.fillStyle=finishes[part.name][1];
  ctx.fillRect(x-radius,base-part.high*scale,2*radius,(part.high-part.low)*scale);
 }
 ctx.beginPath();
 for(const z of [y,base]){ctx.moveTo(496,z);ctx.lineTo(520,z);}
 ctx.moveTo(508,y);ctx.lineTo(508,base);ctx.stroke();
 ctx.font='bold 24px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
 ctx.fillStyle='#ebf8ff';ctx.fillText(drawingLength(depth,lang),579,(y+base)/2,113);
}

const sectionViews=new WeakMap();
export function syncDovetailSection(doc,sim){
 const panel=doc.getElementById('sim-dovetail');
 if(!panel)return;
 const canvas=doc.getElementById('sim-dovetail-section');
 if(!sim||sim.indexed||sim.cylindrical){panel.hidden=true;sectionViews.delete(canvas);return;}
 const {result,operationIndex}=sim,lang=doc.documentElement.lang||'en';
 const cached=sectionViews.get(canvas);
 const pathIndex=sim.pathIndex??0;
 if(cached?.result===result&&cached.index===operationIndex&&cached.lang===lang&&
    (!cached.lateral||cached.pathIndex===pathIndex))return;
 const view={result,index:operationIndex,lang,pathIndex};
 sectionViews.set(canvas,view);
 // Keep the last relevant section visible during later operations.
 let op=result;
 if(result.operations){
  op=null;
  // A preceding female section must not be mistaken for the two shoulders
  // currently being cleared by a straight end mill.
  if(result.operations[operationIndex]?.result.jointStage==='rough'){
   panel.hidden=true;return;
  }
  for(let i=operationIndex;i>=0;i--){
   const item=result.operations[i].result;
   if(item.formLateral||isUndercutTool(item.p)){op=item;break;}
  }
 }
 panel.hidden=!op||(!op.formLateral&&!isUndercutTool(op.p));
 if(panel.hidden)return;
 const title=panel.querySelector?.('strong'),note=panel.querySelector?.('.sim-note'),ctx=canvas.getContext('2d');
 if(op.formLateral){
  if(title)title.textContent='Seção nominal do perfil';
  if(note)note.textContent='O volume estimado inclui os rebaixos internos. O rolamento e o pescoço não removem material.';
  view.lateral=true;
  let local=pathIndex;
  if(result.operations)for(const entry of result.operations){
   if(entry.result===op)break;
   local-=entry.result.paths.length;
  }
  drawFormSection(ctx,op,local,lang);
  return;
 }
 const male=op.p.jointType==='male',section=dovetailSection(op);
 const stepped=op.p.tool!=='dovetail',hanger=op.p.tool==='keyhole'&&op.p.slotMode==='hanger';
 if(title)title.textContent=stepped?
  (male?'Seção nominal do macho em T':hanger?'Seção nominal do rasgo Keyhole':'Seção nominal do canal em T'):
  (male?'Seção nominal do macho':'Seção nominal do canal');
 if(note)note.textContent=male?
  (stepped&&op.p.jointRoughing==='none'?'A prévia pressupõe ombros já abertos. O volume estimado inclui os rebaixos sob a cabeça do macho em T.':
   stepped?'Gire a peça para ver os rebaixos sob a cabeça do macho em T. Eles entram no volume estimado.':
   'Gire a peça para ver as laterais inclinadas do macho. O volume estimado inclui os rebaixos.'):
  hanger?'A vista superior mostra a entrada circular e a abertura estreita. O volume estimado inclui o rebaixo interno.':
  stepped&&!op.p.neckCutting?'A prévia pressupõe o pré-rasgo informado. O volume estimado inclui o rebaixo feito pela cabeça da fresa.':
  'Gire a peça para ver o rebaixo pela lateral. O volume estimado inclui o corte sob a borda.';
 const top=male?section.topWidth:section.mouth,base=male?section.rootWidth:section.base,depth=section.depth;
 const scale=Math.min(342/Math.max(top,base),94/depth),x=256,y=90-depth*scale/2,b=180-y;
 const halfTop=top*scale/2,halfBase=base*scale/2;
 ctx.clearRect(0,0,640,180);
 const wood='#9c784b',background='#162632';
 ctx.fillStyle=wood;ctx.fillRect(18,male?b:y,470,170-(male?b:y));
 // Both T sections have a square step. For the female slot capHeight
 // measures the stock above the head, for the male it is the top flange.
 function side(sign,down){
  if(stepped){
   const shoulder=y+section.capHeight*scale;
   ctx.lineTo(x+sign*(down?halfTop:halfBase),shoulder);
   ctx.lineTo(x+sign*(down?halfBase:halfTop),shoulder);
  }
  ctx.lineTo(x+sign*(down?halfBase:halfTop),down?b:y);
 }
 ctx.beginPath();ctx.moveTo(x-halfTop,y);side(-1,true);
 ctx.lineTo(x+halfBase,b);side(1,false);
 ctx.fillStyle=male?wood:background;ctx.fill();
 if(male){
  // Stroke only the exposed contour. The narrow root joins solid stock.
  ctx.beginPath();ctx.moveTo(18,b);ctx.lineTo(x-halfBase,b);side(-1,false);
  ctx.lineTo(x+halfTop,y);side(1,true);ctx.lineTo(488,b);
 }
 ctx.lineWidth=3;ctx.strokeStyle='#8bdaff';ctx.stroke();
 ctx.beginPath();
 for(const z of [y,b]){ctx.moveTo(496,z);ctx.lineTo(520,z);}
 ctx.moveTo(508,y);ctx.lineTo(508,b);ctx.stroke();
 ctx.font='bold 25px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
 ctx.fillStyle='#ebf8ff';ctx.fillText(drawingLength(top,lang),x,y-21);
 ctx.fillStyle='#162632';ctx.fillText(drawingLength(base,lang),x,b+18);
 ctx.fillStyle='#ebf8ff';ctx.fillText(drawingLength(depth,lang),579,90,113);
}

export function drawTipLabel(ctx,tip,label,color){
 ctx.save();ctx.beginPath();ctx.arc(tip[0],tip[1],3,0,2*Math.PI);
 ctx.strokeStyle='#17232c';ctx.lineWidth=2;ctx.stroke();ctx.fillStyle='#fff';ctx.fill();
 ctx.font='11px sans-serif';ctx.lineJoin='round';ctx.lineWidth=3;
 ctx.strokeText(label,tip[0]+10,tip[1]-8);ctx.fillStyle=color;ctx.fillText(label,tip[0]+10,tip[1]-8);ctx.restore();
}
