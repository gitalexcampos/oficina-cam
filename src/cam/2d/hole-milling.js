import {appendHelix} from '../helix.js';
import {validateThreadMill} from '../../tools/thread-mill.js';
import {DRILL_MAX_HOLES} from './drilling.js';

// All lengths are in mm. Circular paths are built in model coordinates and
// use the same positive-Z setup transform as the drilling selection.
const holeTurn=2*Math.PI;
const holeGuard=.01;
const holePointBudget=1500000;
function holeNumber(n,min,max=100000){return Number.isFinite(n)&&n>=min&&n<=max;}
function holeCount(n,min,max){return Number.isInteger(n)&&n>=min&&n<=max;}
function holePassCount(width,step){return Math.max(1,Math.ceil(width/step-1e-10));}

function boreDimensions(p,hole,toolRadius){
 const diameter=p.boreDiameter===0?2*hole.radius:p.boreDiameter;
 const outer=diameter/2+p.radialCorrection-p.allowance,wall=outer-toolRadius;
 const pilot=p.pilotDiameter/2;
 if(!holeNumber(diameter,.001)||wall<holeGuard||outer<=pilot+holeGuard)
  throw Error('Confira o diâmetro final, o pré-furo e a folga da fresa no furo.');
 // A small first orbit sweeps the centre with positive overlap. Subsequent
 // orbits overlap the previous disk even on a chord-only controller.
 const core=pilot?pilot-toolRadius:Math.min(.8*toolRadius,wall);
 const rings=pilot?holePassCount(wall-core,p.step):1+Math.max(0,Math.ceil((wall-core)/p.step-1e-10));
 return {xy:hole.xy,outer,wall,core,rings,blank:outer};
}

// Anchor the first full-profile turn on the same 1 µm grid as the
// programmed bottom. Otherwise a quarter-lead of 0.3125 alternates
// between rounding up/down at consecutive nominally identical phases.
export function threadRunout(lead){return Math.ceil(lead*250-1e-8)/1000;}
function threadDimensions(p,depth,toolRadius){
 const internal=p.threadSide==='internal';
 if(!['internal','external'].includes(p.threadSide)||!['right','left'].includes(p.threadHand)||
    !holeCount(p.threadStarts,1,4)||!holeCount(p.threadPasses,1,20)||!holeNumber(p.threadDiameter,.01)||!holeNumber(p.threadPitch,.01,2000))
  throw Error('Confira o diâmetro, o passo, o sentido, as entradas e as passadas da rosca.');
 const profile=validateThreadMill(p,p.threadPitch);
 if(p.threadTeeth>1&&p.threadStarts!==1)
  throw Error('Para uma rosca com várias entradas, use uma fresa de perfil único.');
 if(Math.abs(p.threadAngle-60)>1e-8&&p.threadStandard!=='custom')
  throw Error('Use uma fresa de rosca de 60° para este padrão.');
 if(depth+holeGuard>p.flute+p.neckLength||depth+holeGuard>p.reach)
  throw Error('O pescoço ou o comprimento livre não alcança o fundo da rosca.');
 if(!holeNumber(p.holeClearance,internal?holeGuard:p.diameter+.25))
  throw Error('Confirme a folga no fundo do pré-furo ou ao redor do ressalto.');
 const pilot=p.pilotDiameter/2;
 if(!internal&&Math.abs(p.threadDiameter-p.pilotDiameter)>.001)
  throw Error('O diâmetro do ressalto preparado deve coincidir com o nominal da rosca.');
 const minor=p.threadMinorDiameter??0;
 if(!internal&&(!holeNumber(minor,0)||minor>=p.threadDiameter||(!minor&&Math.abs(p.threadAngle-60)>1e-8)))
  throw Error('Informe um diâmetro menor válido para a rosca externa.');
 // Basic external root diameter for the ISO 60° profile. A supplied minor
 // diameter takes priority. This is geometry, not a thread tolerance class.
 const root=(internal?p.threadDiameter:minor||p.threadDiameter-1.226869*p.threadPitch)/2+p.radialCorrection;
 const penetration=internal?root-pilot:pilot-root;
 if(root<holeGuard||penetration<holeGuard||penetration>=toolRadius-p.neckDiameter/2-holeGuard||
    2*penetration*Math.tan(p.threadAngle*Math.PI/360)>=p.threadPitch-.002)
  throw Error('Confira o pré-furo, a profundidade do perfil e a folga do pescoço na rosca.');
 if(internal&&pilot-toolRadius<2*holeGuard)
  throw Error('O pré-furo não permite introduzir e retirar a fresa de rosca.');
 const lead=p.threadPitch*p.threadStarts,runout=threadRunout(lead);
 const usableDepth=depth-profile.firstTooth-runout;
 if(usableDepth<lead-1e-8)
  throw Error('A altura não comporta uma volta completa, a ponta e a saída da rosca.');
 const gap=internal?Math.min((pilot-toolRadius)/2,.15):.15;
 const freeRadius=internal?pilot-toolRadius-gap:pilot+toolRadius+gap;
 return {internal,root,penetration,pilot,lead,runout,usableDepth,freeRadius,
  firstTooth:profile.firstTooth,lastTooth:profile.lastTooth,
  outer:internal?root:freeRadius+toolRadius,blank:internal?root:pilot};
}

export function validateHoleMilling(model,p,{origin,limits,bounds}){
 const thread=p.operation==='thread';
 if(!['bore','thread'].includes(p.operation)||p.tool!==(thread?'threadMill':'flat')||(p.areaMode??'stock')!=='stock'||
    p.rotaryAngle!==undefined||p.cylinderTrace||p.rotaryFinish)
  throw Error('Use uma fresa de topo reto para furos ou uma fresa de rosca para roscar em três eixos.');
 if(!holeNumber(p.diameter,.05,2000)||!holeNumber(p.flute,.001,2000)||!holeNumber(p.reach??p.flute,.001,2000)||
    !holeNumber(p.feed,.001,1e6)||!holeNumber(p.plunge,.001,1e6)||!holeNumber(p.rpm,1,1e6)||
    !holeNumber(p.meshTolerance,.001,10)||!holeNumber(p.radialCorrection,-1000,1000)||!holeNumber(p.pilotDiameter,0)||
    !holeCount(p.finishPasses,0,5)||!['climb','conventional'].includes(p.millDirection))
  throw Error('Confira ferramenta, avanços, tolerância, correção e passadas de acabamento.');
 if((thread||p.pilotDiameter>0)&&(p.blankConfirmed!==true||!p.pilotDiameter))
  throw Error('Confirme o pré-furo ou o ressalto já preparado antes de calcular.');
 const oz=origin.position[2],zUp=z=>oz+Math.ceil((z-oz)*1000-1e-8)/1000;
 // A user may place the upper limit in air. Compute the usable thread
 // length and the available flute length from the actual stock opening.
 const top=zUp(p.top),bottom=zUp(limits.bottom+(thread?0:p.axialAllowance));
 const depth=top-bottom,toolRadius=p.diameter/2;
 if(limits.assumesClearedAbove||!holeNumber(p.top,0)||!holeNumber(limits.top-p.top,-1e-8)||!holeNumber(depth,.001-1e-9)||
    bottom>=p.top-1e-8||!holeNumber(p.safe-zUp(limits.top),.001-1e-9))
  throw Error('Use o topo do bloco, um fundo abaixo dele e Z seguro acima da abertura.');
 let geometry=null;
 if(thread){
  geometry=threadDimensions(p,depth,toolRadius);
 }else{
  if(!holeNumber(p.boreDiameter,0)||!holeNumber(p.allowance,0)||!holeNumber(p.axialAllowance,0)||
    !holeNumber(p.step,.001,p.diameter-holeGuard)||!holeNumber(p.depth,.001,p.flute)||
    !['helical','circular'].includes(p.boreMode))
   throw Error('Confira o diâmetro do furo, os passos e os sobremetais.');
  // A shoulder wider than the cutter must stay above the opening even at
  // full depth. Reserve more than the coordinate rounding budget.
  const shoulder=p.shankDiameter>p.diameter?holeGuard:0;
  const holder=p.holderDiameter>p.diameter?holeGuard:0;
  if(Math.min(p.flute-shoulder,(p.reach??p.flute)-holder)<depth-1e-8)
   throw Error('A profundidade do furo excede o corte útil ou o comprimento livre.');
  if(p.pilotDiameter>0&&p.pilotDiameter<p.diameter+2*holeGuard)
   throw Error('O pré-furo precisa ser maior que a fresa para a entrada livre.');
 }
 const holes=p.drillHoles;
 if(!Array.isArray(holes)||!holes.length||holes.length>DRILL_MAX_HOLES)
  throw Error('Selecione de 1 a 1000 centros para furar.');
 const [minX,minY,maxX,maxY]=bounds,targets=[];
 let turns=0;
 for(const hole of holes){
  const xy=hole?.xy;
  if(!Array.isArray(xy)||xy.length!==2||!xy.every(Number.isFinite)||
    !['manual','step','dxf'].includes(hole.kind)||hole.kind!=='manual'&&!holeNumber(hole.radius,.001)||
    hole.kind==='dxf'&&!model.dxf||hole.kind==='step'&&model.dxf)
   throw Error('Centro de usinagem inválido. Selecione o círculo novamente.');
  const target=thread?{...geometry,xy}:boreDimensions(p,hole,toolRadius);
  const b=target.blank;
  if(xy[0]-b<minX-1e-8||xy[1]-b<minY-1e-8||xy[0]+b>maxX+1e-8||xy[1]+b>maxY+1e-8)
   throw Error('O diâmetro selecionado ultrapassa o bloco.');
  for(const prev of targets){
   const distance=Math.hypot(xy[0]-prev.xy[0],xy[1]-prev.xy[1]);
   if(distance<Math.max(target.outer+prev.blank,target.blank+prev.outer)+holeGuard)
    throw Error('Há furos sobrepostos ou sem folga entre as peças selecionadas.');
  }
  targets.push(target);
  turns+=thread?p.threadStarts*(p.threadPasses+p.finishPasses)*(1+Math.ceil(depth/geometry.lead)):
   (target.rings+p.finishPasses)*(holePassCount(depth,p.depth)+2);
  if(turns>100000)throw Error('Percurso de furos muito extenso. Revise passos, alturas e quantidade de furos.');
 }
 return {targets,thread,geometry,top,bottom,depth,toolRadius};
}

// The configured feed applies at the cutting edge. Scale the centreline
// inside a bore, including the axial component. Never raise an outside feed
// above the configured value. A descent also respects the plunge limit.
function holeFeed(p,radius,pitch=0,external=false){
 const length=Math.hypot(holeTurn*radius,pitch);
 const corrected=external?p.feed:p.feed*length/Math.hypot(holeTurn*(radius+p.diameter/2),pitch);
 const value=pitch?Math.min(corrected,p.plunge*length/pitch):corrected;
 if(value<.001)throw Error('Avanço corrigido abaixo da resolução do programa CNC.');
 return Math.floor(value*1000+1e-9)/1000;
}

function holeWriter(p,origin,out){
 const row=[],arcs=[],feeds=[];
 function fill(feed){
  if(out.count+row.length>holePointBudget)throw Error('Percurso de furos muito extenso. Revise passos, alturas e quantidade de furos.');
  while(feeds.length<row.length)feeds.push(feed);
 }
 function arc(center,radius,startAngle,sweep,clockwise,zStart,zEnd,feed){
  appendHelix(row,arcs,{center,radius,startAngle,sweep,clockwise,zStart,zEnd,tolerance:p.meshTolerance,origin});
  fill(feed);
 }
 function line(point,feed){row.push(point);fill(feed);}
 function finish(){
  out.count+=row.length;
  out.paths.push(row);out.pathArcs.push(arcs);out.pathSegmentFeeds.push(feeds);
 }
 return {arc,line,finish,hasPoints:()=>row.length>0};
}

function boreRows(p,origin,plan,target,out){
 const {top,bottom,depth}=plan,{xy,core,wall,rings}=target;
 const layers=holePassCount(depth,p.depth),clockwise=p.millDirection==='conventional';
 const radiusAt=i=>p.pilotDiameter?core+(wall-core)*(i+1)/rings:rings===1?wall:core+(wall-core)*i/(rings-1);
 // Opposite halves of the same tangent circle. The tool enters and finishes
 // on the axis, never travelling through the wall or across another hole.
 function enter(w,r,z){w.arc([xy[0]+r/2,xy[1]],r/2,Math.PI,Math.PI,clockwise,z,z,holeFeed(p,r/2));}
 function leave(w,r,z){w.arc([xy[0]+r/2,xy[1]],r/2,0,Math.PI,clockwise,z,z,holeFeed(p,r/2));}
 function orbit(w,r,z,turns=1){w.arc(xy,r,0,holeTurn*turns,clockwise,z,z,holeFeed(p,r));}
 function ramp(w,r,start,end,turns){w.arc(xy,r,0,holeTurn*turns,clockwise,start,end,holeFeed(p,r,(start-end)/turns));}
 if(p.boreMode==='helical'){
  for(let ring=0;ring<rings;ring++){
   const w=holeWriter(p,origin,out),r=radiusAt(ring);
   enter(w,r,top);
   ramp(w,r,top,bottom,layers);
   // One complete rim at the final plane removes the ramp wedge.
   orbit(w,r,bottom,1+(ring===rings-1?p.finishPasses:0));
   leave(w,r,bottom);w.finish();
  }
 }else{
  const w=holeWriter(p,origin,out);
  for(let layer=1;layer<=layers;layer++){
   const z=top-depth*layer/layers,previous=top-depth*(layer-1)/layers;
   for(let ring=0;ring<rings;ring++){
    const r=radiusAt(ring);
    if(ring===0&&!p.pilotDiameter){
     // In solid stock, the centre is opened by a helix before widening.
     enter(w,r,previous);ramp(w,r,previous,z,1);
    }else{
     if(ring===0)w.line([...xy,z],p.plunge);
     enter(w,r,z);
    }
    orbit(w,r,z,1+(ring===rings-1?p.finishPasses:0));
    leave(w,r,z);
   }
  }
  w.finish();
 }
}

// The lead-in/out uses the same angular pitch as the cutting helix. Easing
// the radius with zero radial slope at each end preserves tangency and avoids
// cutting a horizontal groove across the finished threads. The bound on the
// second derivative includes both radius change and angular motion.
function threadBlend(w,p,xy,r0,r1,z0,z1,a0,a1,external){
 const delta=Math.abs(r0-r1),sweep=Math.abs(a1-a0);
 const curvature=6*delta+3*delta*sweep+Math.max(r0,r1)*sweep*sweep;
 const n=Math.max(4,Math.ceil(Math.sqrt(curvature/(8*(Math.min(.003,p.meshTolerance)-.00087)))));
 const feed=holeFeed(p,Math.min(r0,r1),p.threadPitch*p.threadStarts,external);
 for(let i=w.hasPoints()?1:0;i<=n;i++){
  const u=i/n,r=r0+(r1-r0)*u*u*(3-2*u),angle=a0+(a1-a0)*u;
  w.line([xy[0]+r*Math.cos(angle),xy[1]+r*Math.sin(angle),z0+(z1-z0)*u],feed);
 }
}

function threadRows(p,origin,plan,target,out){
 const {top,bottom,toolRadius}=plan;
 const {internal,lead,pilot,penetration,freeRadius,runout,lastTooth,xy}=target;
 const clockwise=internal?p.millDirection==='conventional':p.millDirection==='climb';
 const ascending=(p.threadHand==='right')!==clockwise;
 const low=bottom+runout;
 const high=Math.max(low+lead,top-Math.floor(lastTooth*1000+1e-8)/1000);
 const highExit=high+Math.min(runout,top-high);
 const [entry,start,end,exit]=ascending?[bottom,low,high,highExit]:[highExit,high,low,bottom];
 const sign=p.threadHand==='right'?1:-1;
 for(let pass=1;pass<=p.threadPasses+p.finishPasses;pass++){
  const removal=penetration*Math.min(pass,p.threadPasses)/p.threadPasses;
  const r=internal?pilot+removal-toolRadius:pilot-removal+toolRadius;
  for(let index=0;index<p.threadStarts;index++){
   const angle=z=>index*holeTurn/p.threadStarts+sign*(z-low)*holeTurn/lead;
   const w=holeWriter(p,origin,out);
   threadBlend(w,p,xy,freeRadius,r,entry,start,angle(entry),angle(start),!internal);
   w.arc(xy,r,angle(start),holeTurn*(high-low)/lead,clockwise,start,end,holeFeed(p,r,lead,!internal));
   threadBlend(w,p,xy,r,freeRadius,end,exit,angle(end),angle(exit),!internal);
   w.finish();
  }
 }
}

export function generateHoleMilling(model,p,context){
 const plan=validateHoleMilling(model,p,context),{origin,limits}=context;
 const out={paths:[],pathArcs:[],pathSegmentFeeds:[],count:0};
 for(const target of plan.targets){
  if(plan.thread)threadRows(p,origin,plan,target,out);
  else boreRows(p,origin,plan,target,out);
 }
 const {paths,pathArcs,pathSegmentFeeds}=out,detail=plan.geometry;
 const holeMilling={holes:plan.targets.length,passes:paths.length,
  ...(detail&&{lead:detail.lead,runout:detail.runout,firstTooth:detail.firstTooth,usableDepth:detail.usableDepth})};
 return {paths,pathArcs,pathSegmentFeeds,p,origin,limits,modelSize:model.size,holeMilling};
}
