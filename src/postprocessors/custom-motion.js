import {plannedMotionEvents,toWork,motionFeedValue} from '../cam/engine.js';
import {mach3ArcPlane,mach3ArcSamples} from '../cam/arc-motion.js';
import {cpsArcEquivalent} from './cps-geometry.js';

// The existing planner certifies links, fixture clearance, and form-tool exits
// on a three-decimal work grid. More printed places must not move those points.
const round=(n,d=3)=>Number(n.toFixed(d));
const grid=point=>point.map(n=>round(n));
const planeName={G17:'xy',G18:'xz',G19:'yz'};
const identity={position:[0,0,0]};
const checkedFeed=v=>{
 if(!Number.isFinite(v)||v<=0||v>1e6)throw Error('Avanço inválido. Recalcule a operação.');
 return motionFeedValue(v);
};
const positive=v=>Number.isFinite(v)&&v>0;
function invalid(){throw Error('Percurso inválido. Confira a altura de segurança, as coordenadas e os avanços.');}
function arcError(){throw Error('Arco incompatível com o pós-processador. Confira o plano, a precisão e a conversão em retas.');}
function rotaryError(){throw Error('Verifique a indexação, a parada exata, o avanço inverso e a precisão do eixo rotativo.');}

// Preserve the certified metric path. Quantize positive Z toward clearance
// and linear F toward zero. Reject insufficient decimal places before any
// block is returned (including for a preview). A coarse format can still be
// used for exact inch grids. Arc centres have a separate precision contract.
export function profileInchWord(p,key,value){
 const feed=key==='feed',up=key==='safeZ'||key==='z';
 const digits=feed?p.units.inchFeedDecimals:['radius','i','j','k'].includes(key)?9:p.units.inchDecimals;
 const factor=10**digits,units=value/25.4*factor,nearest=Math.round(units);
 const integer=Math.abs(units-nearest)<1e-7?nearest:feed?Math.floor(units):up?Math.ceil(units):nearest;
 const output=integer/factor,drift=output*25.4-value;
 if(!Number.isSafeInteger(integer)||!Number.isFinite(drift))throw Error('OFPOST · invalid numeric value');
 if(feed){
  if(output<=0||drift>1e-8||-drift>Math.min(.001,value*.0001))throw Error('OFPOST · inchFeedDecimals · unitPrecision');
 }else if(Math.abs(drift)>.00000026||up&&drift< -1e-9)throw Error('OFPOST · inchDecimals · unitPrecision');
 return [output,digits];
}

// Reconstruct the actual arc after inch rounding, including the conditioning
// of a radius word close to a semicircle. If it does not fit the original
// arc budget, use the existing certified linearization / rejection path.
function verifiedInchArc(arc,plane,profile,start,part){
 const [u,v]=plane.axes,w=plane.normal;
 const mm=(key,value)=>profileInchWord(profile,key,value)[0]*25.4;
 const key=i=>'xyz'[i];
 const a=start.map((value,i)=>mm(key(i),value));
 const b=[0,1,2].map(i=>mm(key(i),part[key(i)]));
 const dx=b[u]-a[u],dy=b[v]-a[v],chord=Math.hypot(dx,dy);
 let cx,cy;
 if('radius' in part){
  const r=mm('radius',part.radius);
  if(chord<.002||r<chord/2)return false;
  const h=(arc.clockwise?-1:1)*Math.sqrt((r-chord/2)*(r+chord/2))/chord;
  cx=a[u]+dx/2-dy*h;cy=a[v]+dy/2+dx*h;
 }else{
  [cx,cy]=plane.offsets.map((letter,i)=>{
   const k=letter.toLowerCase();
   return mm(k,part[k])+(profile.arcMode==='absolute'?0:a[plane.axes[i]]);
  });
 }
 const centerShift=Math.hypot(cx-arc.center[0],cy-arc.center[1]);
 const radial=point=>Math.abs(Math.hypot(point[u]-cx,point[v]-cy)-arc.radius);
 const error=centerShift+Math.max(radial(a),radial(b))+Math.max(Math.abs(a[w]-start[w]),Math.abs(b[w]-part[key(w)]));
 const turn=Math.atan2((arc.clockwise?-1:1)*((a[u]-cx)*dy-(a[v]-cy)*dx),(a[u]-cx)*(b[u]-cx)+(a[v]-cy)*(b[v]-cy));
 const sweep=turn>0?turn:turn+2*Math.PI;
 return (chord>0||profile.fullCircles)&&sweep<=profile.maxSweep*Math.PI/180+1e-9&&error<=.000002&&arc.maxDeviation+error<=arc.tolerance+1e-10;
}

// Never use signed major-radius arcs, whose convention varies by controller.
// Recover the centre a controller would infer from the *printed* positive
// radius and endpoints. A near-diameter chord can be badly conditioned.
function radiusWord(arc,plane){
 const [u,v]=plane.axes,[x,y]=[arc.startPoint[u],arc.startPoint[v]];
 const dx=arc.endPoint[u]-x,dy=arc.endPoint[v]-y,chord=Math.hypot(dx,dy);
 const radius=round(arc.radius,6);
 if(!(chord>=.002&&radius>=chord/2&&arc.sweep<=Math.PI+1e-10))return null;
 const h=(arc.clockwise?-1:1)*Math.sqrt((radius-chord/2)*(radius+chord/2))/chord;
 const error=Math.hypot(x+dx/2-dy*h-arc.center[0],y+dy/2+dx*h-arc.center[1])+Math.abs(radius-arc.radius);
 return error<=.000002&&arc.maxDeviation+error<=arc.tolerance+1e-10?radius:null;
}

// Charge both split-point drift and six-place IJ formatting before giving
// the CPS replay any of the certified arc's remaining error budget. The
// endpoint phase errors bound their linear interpolation over this piece.
function cpsPieceTolerance(arc,part,a,from,to,limit){
 const {radius,center:[cx,cy]}=arc;
 const dx=part.x-a[0],dy=part.y-a[1],i=round(part.i),j=round(part.j);
 // The rounded centre must still respect this profile's maximum turn.
 const du=round(part.x)-round(a[0]),dv=round(part.y)-round(a[1]);
 const signed=Math.atan2((arc.clockwise?-1:1)*(du*j-dv*i),i*(i-du)+j*(j-dv));
 const sweep=signed===-Math.PI?Math.PI:signed;
 if(!(sweep>0&&sweep<=limit+1e-12))return 0;
 const u=-part.i,v=-part.j,x=dx+u,y=dy+v;
 const shift=Math.hypot(cx-a[0]+u,cy-a[1]+v);
 const radial=Math.max(Math.abs(Math.hypot(u,v)-radius),Math.abs(Math.hypot(x,y)-radius));
 const wrap=t=>Math.abs(Math.atan2(Math.sin(t),Math.cos(t)));
 const phase=Math.max(wrap(Math.atan2(v,u)-from),wrap(Math.atan2(y,x)-to));
 return arc.tolerance-arc.maxDeviation-shift-radial-radius*phase;
}

// Split only if intermediate coordinates survive NC quantisation on the
// original certified circle. Bound the radius, angular sweep and axial error
// at both ends. Phase and axial offset interpolate linearly throughout a span.
function arcPieces(arc,profile){
 const plane=mach3ArcPlane(arc),name=planeName[plane.code];
 if(!profile.arcs||!profile[name]||arc.kind==='helix'&&!profile.helical)return null;
 const [u,v]=plane.axes,w=plane.normal,mode=profile.arcMode,limit=profile.maxSweep*Math.PI/180;
 if(!positive(limit)||limit>2*Math.PI)arcError();
 const full=arc.sweep>=2*Math.PI-1e-10;
 const step=Math.min(limit,mode==='radius'||full&&!profile.fullCircles?Math.PI:2*Math.PI);
 const n=Math.max(1,Math.ceil(arc.sweep/step-1e-10));
 if(n>720)return null;
 const [cx,cy]=arc.center,start=arc.startPoint,end=arc.endPoint;
 const phase=p=>Math.atan2(p[v]-cy,p[u]-cx),initial=phase(start),sense=arc.clockwise?-1:1;
 const cpsXY=profile.cps&&profile.xyz&&name==='xy'&&mode==='incremental'&&arc.kind!=='helix'&&!full&&
  ['mach3mill','uccnc','grbl','estlcam'].includes(profile.cps.dialect);
 // An axis-aligned half turn may split exactly between two grid points.
 // Keep that point in CAM precision until the script formats both quarters.
 const splitDiameter=cpsXY&&n===2&&Math.abs(arc.sweep-Math.PI)<1e-10&&
  (start[0]===cx&&end[0]===cx||start[1]===cy&&end[1]===cy);
 const pieces=[];
 let a=start,prior=0;
 for(let m=1;m<=n;m++){
  const target=arc.sweep*m/n,q=initial+sense*target;
  const b=m===n?end:start.slice();
  if(m<n){
   b[u]=round(cx+arc.radius*Math.cos(q),splitDiameter?6:profile.decimals);
   b[v]=round(cy+arc.radius*Math.sin(q),splitDiameter?6:profile.decimals);
   b[w]=round(start[w]+(end[w]-start[w])*m/n,profile.decimals);
  }
  const phaseError=Math.atan2(Math.sin(phase(b)-q),Math.cos(phase(b)-q));
  const actual=target+phaseError*sense,sweep=actual-prior;
  if(sweep>step+1e-9||sweep<1e-8)return null;
  const radius=Math.hypot(b[u]-cx,b[v]-cy);
  if(Math.abs(radius-arc.radius)>.000002)return null;
  if(m<n){
   const drift=Math.abs(radius-arc.radius)+Math.abs(phaseError)*arc.radius+Math.abs(b[w]-(start[w]+(end[w]-start[w])*m/n));
   if(drift>.000002||arc.maxDeviation+drift>arc.tolerance+1e-10)return null;
  }
  const part={type:arc.clockwise?'cw':'ccw',plane:name,...(arc.kind==='helix'?{helical:true}:{}),x:b[0],y:b[1],z:b[2]};
  if(mode==='radius'){
   part.radius=radiusWord({...arc,startPoint:a,endPoint:b,sweep},plane);
   if(part.radius===null)return null;
  }else{
   if(!['absolute','incremental'].includes(mode))arcError();
   for(const [i,key] of plane.offsets.entries())part[key.toLowerCase()]=round(arc.center[i]-(mode==='absolute'?0:a[plane.axes[i]]),6);
   if(cpsXY&&sweep<=Math.PI+1e-10){
    const budget=cpsPieceTolerance(arc,part,a,initial+sense*arc.sweep*(m-1)/n,q,limit);
    if(positive(budget))part.cpsArcTolerance=budget;
    if(splitDiameter&&[a[0],a[1],b[0],b[1]].some(value=>value!==round(value))){
     const words={X:round(b[0]),Y:round(b[1]),I:round(part.i),J:round(part.j)};
     if(!cpsArcEquivalent({x:round(a[0]),y:round(a[1]),z:a[2]},part,words,budget,
       {x:a[0],y:a[1],z:a[2]},profile.maxSweep))return null;
    }
   }
  }
  if(profile.outputUnit==='in'&&!verifiedInchArc(arc,plane,profile,a,part))return null;
  pieces.push(part);
  prior=actual;a=b;
 }
 return pieces;
}

// A STEP circle is certified by the CAM as four quadrants. It may be
// represented as a single IJK turn only if every quadrant survived, no
// exact stop or feed transition is crossed and the endpoint closes exactly.
function combineQuarterArcs(arcs,contour=false){
 const combined=[];
 for(let i=0;i<arcs.length;i++){
  const start=arcs[i],pieces=arcs.slice(i,i+4);
  // A continuous Contour row has one feed. Join only two certified halves
  // whose rounded midpoint lies on the identical constant-pitch helix.
  const next=pieces[1];
  if(contour&&start.kind==='helix'&&next?.kind==='helix'&&start.end===next.start&&
    start.clockwise===next.clockwise&&start.center.every((v,k)=>v===next.center[k])&&
    Math.abs(start.sweep-Math.PI)<1e-10&&Math.abs(next.sweep-Math.PI)<1e-10&&
    start.startPoint.slice(0,2).every((v,k)=>v===next.endPoint[k])&&
    Math.abs(start.startPoint[2]+next.endPoint[2]-2*start.endPoint[2])<1e-10){
   combined.push({...start,end:next.end,endPoint:next.endPoint,sweep:Math.PI*2,
    tolerance:Math.min(start.tolerance,next.tolerance),maxDeviation:Math.max(start.maxDeviation,next.maxDeviation)});
   i++;
   continue;
  }
  if(pieces.length===4&&pieces.every((arc,j)=>arc.kind==='step-circle'&&arc.clockwise===start.clockwise&&
    arc.center.every((v,k)=>v===start.center[k])&&Math.abs(arc.radius-start.radius)<1e-9&&
    (!j||arc.start===pieces[j-1].end)&&Math.abs(arc.sweep-Math.PI/2)<1e-9)&&
    start.startPoint.every((v,k)=>v===pieces[3].endPoint[k])){
   combined.push({...start,end:pieces[3].end,endPoint:pieces[3].endPoint,sweep:Math.PI*2,
    maxDeviation:Math.max(...pieces.map(a=>a.maxDeviation))});
   i+=3;
  }else combined.push(start);
 }
 return combined;
}

function supportsFullTurns(result,profile){
 return profile.fullCircles&&profile.arcs&&profile.xy&&profile.maxSweep===360&&profile.arcMode!=='radius'&&
  result.p.pathControl!=='exact'&&profile.continuous;
}

// Check the same sweep, decimal precision and dialect as the event writer.
// Unsupported halves keep the CAM's separately validated linear samples.
export function contourSimulationArcs(arcs,result,profile){
 const planned=supportsFullTurns(result,profile)?combineQuarterArcs(arcs,true):arcs;
 return planned.filter(arc=>arc.kind!=='helix'||arcPieces(arc,profile)!==null);
}

function eventWriter(result,origin,profile){
 const oz=origin.position[2],safe=round(result.p.safe-oz);
 if(!(safe+oz>(result.p.top??0))||result.p.safe+1e-9<(result.fixtureAvoidance?.safeZ??-Infinity))invalid();
 let pending=[],last=[null,null,null];
 function move(event){
  const next=[event.x??last[0],event.y??last[1],event.z??last[2]];
  if(next.some(v=>v!==null&&(!Number.isFinite(v)||Math.abs(v)>1e7)))invalid();
  if(event.type!=='retract'&&event.type!=='rapid'&&next.every((v,k)=>v===last[k]))return;
  last=next;pending.push(event);
 }
 return {
  planArcs:supportsFullTurns(result,profile)?arcs=>combineQuarterArcs(arcs,result.p.operation==='profile2d'):null,
  rapidZ(z,approach){move({type:approach?'rapid':'retract',z:round(z-oz)});},
  rapidXY(point){const [x,y]=grid(toWork(point,origin));move({type:'rapid',x,y});},
  plunge(z,feed){move({type:'linear',z:round(z-oz),feed:checkedFeed(feed)});},
  line(point,v,drill,ramp){
   const [x,y,z]=grid(toWork(point,origin)),feed=checkedFeed(v);
   if(drill&&(x!==last[0]||y!==last[1]))invalid();
   move(drill?{type:'linear',z,feed}:{type:ramp?'ramp':'linear',x,y,z,feed});
  },
  // Unsupported helices must use their authored, separately checked G1 row.
  // The CAM also checks this variant against registered fixtures.
  keepHelix(arc){
   if(arcPieces(arc,profile))return true;
   if(!profile.linearize)arcError();
   return false;
  },
  *arcEvents(arc,plane,v){
   if(arc.startPoint.some((n,i)=>n!==last[i]))arcError();
   const feed=checkedFeed(v),pieces=arcPieces(arc,profile);
   if(pieces){
    for(const piece of pieces){
     const turn=result.p.operation==='profile2d'&&piece.helical&&pieces.length===1&&arc.sweep===2*Math.PI;
     yield {...piece,feed,...(turn?{fullTurn:true}:{})};
    }
    last=arc.endPoint;return;
   }
   if(!profile.linearize||arc.kind==='helix')arcError();
   // The working points of the certified arc are already in the setup frame.
   // Match the fixture checker's sampling, tightening only for a small CAM
   // tolerance. Reserve a separate budget for XYZ grid rounding.
   const tolerance=result.p.meshTolerance??.1;
   const sag=Math.min(.001,tolerance-arc.maxDeviation-Math.sqrt(3)*.0005);
   if(!positive(sag))arcError();
   let count=0;
   for(const point of mach3ArcSamples(arc,identity,sag)){
    if(++count>2000000)arcError();
    const next=grid(point);
    if(next.every((n,i)=>n===last[i]))continue;
    last=next;
    yield {type:'linear',x:next[0],y:next[1],z:next[2],feed};
   }
  },
  exact(on){pending.push({type:on?'exactOn':'exactOff'});},
  finish(){move({type:'retract',z:safe});},
  ready:()=>pending.length>=512,
  flush(){const batch=pending;pending=[];return batch;}
 };
}

const rotaryBatches=new WeakSet();
function rotaryProfile(profile,wrapped){
 if(!profile.exact||profile.angleDecimals<(wrapped?5:3)||profile.feedDecimals<3||
    (wrapped?!profile.simultaneous||!profile.inverseTime:!profile.indexed))rotaryError();
}
function attachRotary(entry,data){
 if(!entry?.result?.p||entry.needsAreaReview)rotaryError();
 const customRotary=Object.freeze(data);
 rotaryBatches.add(customRotary);
 const p={...entry.result.p};
 if(data.moves)p.pathControl='exact';
 return {...entry,result:{...entry.result,p,customRotary}};
}
// Accept the native, machine-checked operation groups or frozen XA/XZA moves
// from the rotary planners. A saved parameter named customRotary cannot grant
// raw XYZ access to cylindrical or indexed paths.
export function customRotaryEntries(seq,profile){
 const {safeZ,rate,cylindrical}=seq;
 const frame=seq.rotaryFrame,alongY=frame?.orientation==='B';
 const warning=seq.rotaryWarning?.replace(/[^A-Za-z0-9 .-]/g,'').trim();
 rotaryProfile(profile,cylindrical);
 // Existing X-mounted projects may already use a profile-defined alias.
 // An explicit machine address or a Y mount must match the printed word.
 if(alongY||frame?.explicit){
  const valid=profile.axisA===frame.letter&&['index',...(cylindrical?['linear']:[])].every(key=>{
   const words=[...profile.templates[key].matchAll(/([A-Za-z]*)=?\{a\}/g)];
   return words.length===1&&['A',frame.letter].includes(words[0][1]);
  });
  if(!valid){
   const i=['pt','en','es','de','it','fr','ru','tr','pl','zh-TW'].indexOf(frame.language);
   throw Error('OFPOST · '+[
    'Confira a letra do eixo rotativo no pós e na máquina.',
    'Check the rotary axis letter in both the post and the machine.',
    'Revise la letra del eje giratorio en el posprocesador y en la máquina.',
    'Prüfen Sie den Drehachsbuchstaben in Postprozessor und Maschine.',
    'Controlla la lettera dell’asse rotativo nel post e nella macchina.',
    'Vérifiez la lettre de l’axe rotatif du post-processeur et de la machine.',
    'Проверьте букву поворотной оси в постпроцессоре и на станке.',
    'Post işlemci ve makinedeki döner eksen harfini kontrol edin.','Sprawdź literę osi obrotowej w postprocesorze i w maszynie.','請在後處理器與機台中檢查旋轉軸代號。'
   ][i<0?1:i]);
  }
 }
 if(!positive(safeZ)||!positive(rate)||rate>360000)rotaryError();
 if(!cylindrical){
  if(!seq.groups?.length)rotaryError();
  return seq.groups.flatMap(({angle,program},g)=>{
   if(!Number.isFinite(angle)||Math.abs(angle)>360||!program.operations?.length)rotaryError();
   return program.operations.map((entry,i)=>{
    const {p,origin}=entry.result;
    if(angle!==p.rotaryAngle||round(p.safe-origin.position[2])!==safeZ)rotaryError();
    return attachRotary(entry,{alongY,safeZ,...(!i?{index:angle,rate}:{}),...(!i&&!g&&warning?{warning}:{})});
   });
  });
 }
 if(!seq.operations?.length||!seq.moves?.length)rotaryError();
 const rows=seq.operations.map(()=>[]);
 let previous=0;
 for(const m of seq.moves){
  const i=m.operationIndex;
  if(!Number.isInteger(i)||i<previous||i>=rows.length)rotaryError();
  rows[i].push(m);previous=i;
 }
 return seq.operations.map((entry,i)=>{
  if(!rows[i].length||!(entry.result.p.cylinderTrace||entry.result.p.rotaryFinish))rotaryError();
  const signed=typeof seq.verifiedBand==='function'&&seq.verifiedBand(seq.moves,safeZ)===true;
  return attachRotary(entry,{alongY,moves:rows[i],safeZ,signed,...(!i?{rate,warning}:{})});
 });
}

function* cylindricalEvents(data,finish){
 const {safeZ,rate,moves}=data;
 const axial=data.alongY?'y':'x';
 let inverse=false,cut=false;
 yield {type:'retract',z:safeZ};
 if(rate){
  yield {type:'rapid',x:0,y:0};
  yield {type:'index',a:0,feed:rate};
 }
 let last=rate?[0,0,safeZ,0]:moves[0].a;
 for(const m of moves){
  const [x,y,z,a]=m.b;
  if(![x,y,z,a].every(Number.isFinite)||y!==0||!data.signed&&z<=0||z>safeZ||
    !m.a.every((n,i)=>n===last[i])||m.kind!=='dwell'&&!positive(m.feed))rotaryError();
  const [px,,pz,pa]=last;last=m.b;
  if(m.kind==='dwell'){
   if(z!==safeZ||px!==x||pa!==a||pz!==z)rotaryError();
   continue; // Spindle wait and tool-change time belong to the program layer.
  }
  if(m.kind==='cut'){
   if(z===safeZ||pz===safeZ||!finish&&pz!==z)rotaryError();
   if(!inverse){yield {type:'inverseOn'};inverse=true;}
   yield {type:'linear',[axial]:x,...(finish?{z}:{}),a,feed:m.feed};cut=true;
   continue;
  }
  if(inverse){yield {type:'inverseOff'};inverse=false;}
  if(m.kind==='rapid'){
   if(z!==safeZ||pa!==a||pz!==safeZ&&x!==px)rotaryError();
   yield pz!==safeZ?{type:'retract',z}:{type:'rapid',[axial]:x};
  }else if(m.kind==='index'){
   if(z!==safeZ||pz!==safeZ||px!==x)rotaryError();
   yield {type:'index',a,feed:m.feed};
  }else if(m.kind==='plunge'){
   if(pz!==safeZ||px!==x||pa!==a||z>=safeZ)rotaryError();
   yield {type:'linear',z,feed:m.feed};
  }else rotaryError();
 }
 if(!cut||inverse||last[2]!==safeZ)rotaryError();
}

export function* customMotion(result,profile,options={}){
 if(!(profile.decimals>=3)||!Number.isInteger(profile.decimals)||profile.decimals>9)invalid();
 const data=result.customRotary;
 if(result.p.pathControl==='exact'&&!profile.exact)throw Error('O percurso exige parada exata.');
 if(data){
  if(!rotaryBatches.has(data))rotaryError();
  rotaryProfile(profile,!!data.moves);
  if(data.moves){yield* cylindricalEvents(data,!!result.p.rotaryFinish);return;}
  if(data.index!==undefined){
   yield {type:'exactOn'};
   yield {type:'retract',z:data.safeZ};
   yield {type:'index',a:data.index,feed:data.rate};
   if(result.p.pathControl!=='exact')yield {type:'exactOff'};
  }
  const {rotaryAngle,...p}=result.p;
  result={...result,p};
 }
 yield* plannedMotionEvents(result,origin=>eventWriter(result,origin,profile),options.inProgram===true,data?.alongY===true);
}

// Small deterministic air-cut examples for the library. Actual job output
// always goes through the rotary planners and their machine/fixture guards.
export function customRotarySample(kind){
 const p={operation:'parallel',tool:'flat',diameter:4,safe:16,top:10,feed:600,plunge:150,rpm:10000,flute:15,step:1,pathControl:'exact'};
 const entry={id:1,name:'Rotary',toolNumber:1,result:{p,origin:{position:[0,0,0]},modelSize:[40,20,20],paths:[[[-5,0,9],[5,0,9]]]}};
 if(kind==='indexed'){
  p.rotaryAngle=90;
  return {safeZ:16,rate:300,groups:[{angle:90,program:{operations:[entry]}}]};
 }
 if(kind!=='simultaneous')rotaryError();
 p.operation='trace';p.cylinderTrace={diameter:20,length:40,clearance:6};
 const points=[[0,0,16,0],[-5,0,16,0],[-5,0,16,20],[-5,0,9,20],[5,0,9,65],[5,0,16,65]];
 const moves=['rapid','index','plunge','cut','rapid'].map((kind,i)=>({
  kind,a:points[i],b:points[i+1],feed:[1000,300,150,12.345678,1000][i],operationIndex:0
 }));
 return {cylindrical:true,safeZ:16,rate:300,operations:[entry],moves};
}
