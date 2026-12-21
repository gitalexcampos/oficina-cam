import {stockBottom,stockMargins} from '../../geometry/stock.js';
import {cutterProfile,isLateralForm} from '../../tools/cutter.js';
import {lateralChannelPath} from './dovetail-trace.js';
import {lineDisplacement} from './profile-lines.js';
import {lateralLeads} from '../leads/lateral.js';

const invalid='Use uma linha reta aberta com entrada pela borda do bloco e uma única passagem em Z.';
const unsafe='Saída lateral da fresa não comprovada. Recalcule o percurso antes de exportar.';
const collision='O rolamento, o pescoço ou a haste atingiria o bloco. Use uma borda externa com folga ou reduza a profundidade.';
const misses='A aresta de corte não alcança o material nesta posição. Confira a profundidade e a compensação.';
const wrongSide='Escolha o lado externo da borda para manter o rolamento fora do bloco.';
const vertical='A ponta deve ficar acima da base do bloco e o porta-ferramenta deve ficar acima do topo.';
const clearance=.001,guideGap=.002,eps=1e-7;
const boundsFor=(size,p)=>stockMargins(p).map((m,i)=>[-m,size[i]+m]);

export function validateFormLateral(p,model){
 const contour=p.operation==='profile2d'&&p.areaMode==='model-lines'&&p.profilePassMode==='single';
 const trace=p.operation==='trace'&&['dxf-profile','model-lines'].includes(p.areaMode);
 if(!isLateralForm(p)||!(trace||contour)||p.rotaryAngle!==undefined||p.cylinderTrace||p.rotaryFinish||
    p.jointType!==undefined||p.slotMode!==undefined||p.assemblyIds!==undefined||model?.assemblyParts||
    contour&&(p.profileWidth||p.profileTabs||p.limitBottomRef==='spoilboard'))throw Error(invalid);
}

// An outside reference must be a real face of the rectangular blank, not
// just a model silhouette or a drawing boundary inside uncut margins.
function stockEdge([a,b],bounds){
 if(![a,b].every(q=>Array.isArray(q)&&q.length>=2&&bounds.every(([lo,hi],k)=>
     Number.isFinite(q[k])&&q[k]>=lo-eps&&q[k]<=hi+eps))||Math.hypot(a[0]-b[0],a[1]-b[1])<.001)throw Error(invalid);
 for(const [axis,faces] of bounds.entries())for(const [i,value] of faces.entries()){
  if([a,b].every(q=>Math.abs(q[axis]-value)<=eps))return {axis,value,sign:i?1:-1};
 }
 return null;
}

function shiftFor([a,b],edge,p,profile){
 const guide=profile.bearing,contour=p.operation==='profile2d';
 if(!contour||(p.profileLineSide??'center')==='center'){
  if(contour)lineDisplacement({a,b},p);
  const shift=[0,0];
  if(edge&&guide)shift[edge.axis]=edge.sign*(guide.diameter/2+guideGap);
  return shift;
 }
 const shift=lineDisplacement({a,b},p);
 if(guide&&edge){
  if(shift[edge.axis]*edge.sign<=0)throw Error(wrongSide);
  if(p.formProfile.reference==='bearing')shift[edge.axis]+=edge.sign*guideGap;
 }
 return shift;
}

export function formLateralShift(channel,size,p){
 return shiftFor(channel,stockEdge(channel,boundsFor(size,p)),p,cutterProfile(p));
}

// Physical Z starts at the bottom of the whole tool, including a lower
// bearing. We assume no pre-cleared material anywhere in the blank.
function sectionAt(size,p,profile,z){
 const depth=p.top-z,{bearing,neck,cutLow,cutHigh,assemblyHeight}=profile;
 if(!(z>=stockBottom(size,p)+clearance&&p.reach-depth>=clearance))throw Error(vertical);
 if(depth<=cutLow+clearance)throw Error(misses);
 if(p.operation==='profile2d'&&(p.profileLineSide??'center')!=='center'&&p.formProfile.reference!=='bearing'&&
    cutLow+profile.referenceHeight>depth+1e-9)
  throw Error('A profundidade não alcança o ponto de compensação do perfil personalizado. Aumente a profundidade ou escolha outro ponto.');
 let keepOut=0;
 if(bearing&&(bearing.position==='lower'||depth+clearance>=cutHigh))keepOut=bearing.diameter/2;
 if(neck&&depth+clearance>=assemblyHeight-neck.height)keepOut=Math.max(keepOut,neck.diameter/2);
 if(depth+clearance>=assemblyHeight)keepOut=Math.max(keepOut,p.shankDiameter/2);
 const cutting=profile.maxRadiusBetween(0,Math.min(profile.height,depth-cutLow-clearance));
 if(!(cutting>0))throw Error(misses);
 return {cutting,keepOut};
}

// Feed in and out laterally for an edge fragment. On a whole edge extend
// tangent to the line, so the cutter also clears the corners before rising.
function edgePass(channel,edge,bounds,envelope,z,shift){
 const {axis,value,sign}=edge,along=1-axis,free=envelope+2;
 const contact=channel.map(q=>[q[0]+shift[0],q[1]+shift[1],z]);
 const outside=contact.map(q=>{
  const air=q.slice();
  const corner=bounds[along].find(v=>Math.abs(q[along]-v)<eps);
  if(corner!==undefined)air[along]=corner+(corner===bounds[along][0]?-free:free);
  else air[axis]=value+sign*free;
  return air;
 });
 return [outside[0],...contact,outside[1]];
}

// A displaced channel can lie completely outside the blank. Require a
// positive-length intersection with stock before treating it as a slot.
function crossesBlank([a,b],bounds){
 let start=0,end=1;
 for(const [axis,[lo,hi]] of bounds.entries()){
  const step=b[axis]-a[axis];
  if(Math.abs(step)<eps){if(a[axis]<=lo||a[axis]>=hi)return false;continue;}
  const u=(lo-a[axis])/step,v=(hi-a[axis])/step;
  start=Math.max(start,Math.min(u,v));end=Math.min(end,Math.max(u,v));
 }
 return end-start>eps;
}

function provePass(row,edge,bounds,envelope,section){
 const {keepOut,cutting}=section;
 if(row.some(q=>!q.every(Number.isFinite)||q[2]!==row[0][2]))throw Error(unsafe);
 for(const q of [row[0],row.at(-1)]){
  if(!bounds.some(([lo,hi],axis)=>Math.max(lo-q[axis],q[axis]-hi)>=envelope+1.99))throw Error(unsafe);
 }
 if(edge){
  // A half-space is convex. With the same external support plane for
  // every endpoint, every point of every linear feed clears the guide.
  const distance=q=>(q[edge.axis]-edge.value)*edge.sign;
  if(keepOut&&row.some(q=>distance(q)<keepOut+clearance))throw Error(collision);
  if(row.slice(1,-1).some(q=>distance(q)>=cutting-clearance))throw Error(misses);
 }else{
  if(keepOut)throw Error(collision);
  if(!crossesBlank(row,bounds))throw Error(misses);
 }
}

const envelopeRadius=(p,profile)=>Math.max(profile.assemblyRadius,p.shankDiameter/2,(p.holderDiameter??0)/2);

// Saved jobs regenerate paths from the drawing. For a live worker result,
// also keep the checked blank, geometry and selections independent of
// mutable operation parameters. A program may only raise the shared safe Z.
function proofInputs(size,p){
 return JSON.stringify([size,stockMargins(p),p.top,p.bottomMargin??0,p.formProfile,p.reach,p.shankDiameter,
  p.holderDiameter,p.holderLength,p.operation,p.areaMode==='model-lines'?p.profileLines:p.dxfProfileIds]);
}

export function planFormLateral(channels,size,p,z){
 validateFormLateral(p);
 if(!Array.isArray(channels)||!channels.length)throw Error(invalid);
 const profile=cutterProfile(p),bounds=boundsFor(size,p),section=sectionAt(size,p,profile,z);
 const envelope=envelopeRadius(p,profile),shifts=[];
 const paths=channels.map(channel=>{
  const edge=stockEdge(channel,bounds),shift=shiftFor(channel,edge,p,profile);
  shifts.push(shift);
  if(!edge&&section.keepOut)throw Error(collision);
  if(edge&&shift[edge.axis]*edge.sign<-eps)throw Error(profile.bearing?wrongSide:invalid);
  const row=edge?edgePass(channel,edge,bounds,envelope,z,shift):
   lateralChannelPath(channel,bounds,envelope,z,shift,section.cutting);
  provePass(row,edge,bounds,envelope,section);
  return row;
 });
 return {...lateralLeads(channels,paths,p),formLateral:{channels,shifts,proof:proofInputs(size,p),minSafe:p.safe},p:{...p,pathControl:'exact'}};
}

// Replay the proof in work coordinates at NC precision. Never accept
// alternate link, ramp, continuity, arc or per-segment motion metadata.
export function assertFormLateral(result,z,limits,round){
 const {p,paths,modelSize,formLateral}=result,channels=formLateral?.channels;
 const lines=p.areaMode==='model-lines',ids=lines?p.profileLines:p.dxfProfileIds;
 if(!isLateralForm(p)||result.dovetailTrace||p.pathControl!=='exact'||!Array.isArray(channels)||!channels.length||
    !Array.isArray(ids)||ids.length!==channels.length||!Array.isArray(paths)||paths.length!==channels.length||
    formLateral.proof!==proofInputs(modelSize,p)||!(p.safe>=formLateral.minSafe)||
    result.limits?.assumesClearedAbove!==false||result.limits.stockTop!==p.top||
    Object.keys(result).some(k=>k.startsWith('path')&&k!=='paths'&&result[k]!=null)||
    !(z>=limits.bottom-1e-9&&z<=limits.top+1e-9&&z<p.top&&round([0,0,p.safe])[2]>p.top))throw Error(unsafe);
 if(lines&&channels.some(([a,b],i)=>[a,b].some((q,j)=>q.some((v,k)=>ids[i][j?'b':'a'][k]!==v))))throw Error(unsafe);
 const plan=planFormLateral(channels,modelSize,p,z);
 if(plan.lateralLeadProof!==result.lateralLeadProof||JSON.stringify(plan.formLateral.shifts)!==JSON.stringify(formLateral.shifts))throw Error(unsafe);
 const profile=cutterProfile(p),bounds=boundsFor(modelSize,p),envelope=envelopeRadius(p,profile);
 const section=sectionAt(modelSize,p,profile,round([0,0,z])[2]);
 for(const [i,row] of paths.entries()){
  const expected=plan.paths[i];
  if(!Array.isArray(row)||row.length!==expected.length||row.some((pt,j)=>!Array.isArray(pt)||pt.length!==3||
     pt.some((v,k)=>v!==expected[j][k])))throw Error(unsafe);
  provePass(row.map(q=>round(q)),stockEdge(channels[i],bounds),bounds,envelope,section);
 }
}
