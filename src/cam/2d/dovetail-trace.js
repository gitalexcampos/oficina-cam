import {lineDisplacement} from './profile-lines.js';
import {lateralLeads} from '../leads/lateral.js';
import {planDovetailMale} from './dovetail-male.js';
import {stockMargins} from '../../geometry/stock.js';
import {hangerPaths,validateSlotMode,validateSlotSetup} from './slot-tools.js';
import {cutterProfile,isSlotTool,isUndercutTool} from '../../tools/cutter.js';

const invalidLine='Selecione um canal reto e aberto, sem curvas, retornos ou ramificações.';
const noEntry='O canal deve chegar à borda real do bloco. Confira as margens e a entrada lateral.';
const unsafe='Saída lateral da fresa não comprovada. Recalcule o percurso antes de exportar.';
const epsilon=1e-7;
const finiteXY=q=>Array.isArray(q)&&q.length===2&&q.every(Number.isFinite);

export function validateDovetailTrace(p){
 const contour=p.operation==='profile2d'&&p.areaMode==='model-lines';
 if(p.operation==='profile2d'&&!contour)throw Error('Para esta fresa no Contorno 2D, selecione linhas retas com entrada lateral e defina a profundidade em Alturas.');
 if(p.jointType!==undefined&&(!['male','female'].includes(p.jointType)||contour))throw Error(isSlotTool(p)?'Escolha Macho ou Fêmea para o encaixe.':'Escolha Macho ou Fêmea para a fresa rabo de andorinha.');
 if(isSlotTool(p))validateSlotMode(p);
 else if(p.slotMode!==undefined)throw Error('Configuração de canal ou encaixe incompatível com a ferramenta.');
 if(!isUndercutTool(p)||!contour&&(p.operation!=='trace'||!['dxf-profile','model-lines'].includes(p.areaMode))||p.rotaryAngle!==undefined||p.cylinderTrace||p.rotaryFinish||p.assemblyIds!==undefined)
  throw Error(isSlotTool(p)?'Escolha uma linha reta de 3 eixos na Gravação em Linha ou no Contorno 2D.':'Use a fresa rabo de andorinha na Gravação em Linha de 3 eixos ou em linhas retas no Contorno 2D.');
}

// Use the original vector entities. A shallow arc displayed as a single
// chord is still an arc. Never connect two disconnected chains.
export function dovetailChannel(drawing,path){
 const edges=path.segmentIds??[Number(path.id.slice(1))];
 if(path.kind!=='open'||path.chains.length!==1||edges.some(i=>!drawing.segments[i]||drawing.segments[i].c))throw Error(invalidLine);
 const points=path.chains[0],a=points[0],b=points.at(-1);
 if(!finiteXY(a)||!finiteXY(b))throw Error(invalidLine);
 const dx=b[0]-a[0],dy=b[1]-a[1],length=Math.hypot(dx,dy);
 if(length<.001)throw Error(invalidLine);
 let last=-Infinity;
 for(const q of points){
  const x=q[0]-a[0],y=q[1]-a[1],along=(x*dx+y*dy)/length;
  if(!finiteXY(q)||Math.abs(x*dy-y*dx)>epsilon*length||along<=last)throw Error(invalidLine);
  last=along;
 }
 return [a.slice(),b.slice()];
}

export function lateralChannelPath([a,b],bounds,radius,z,shift=[0,0],blindRadius=radius){
 if(!finiteXY(a)||!finiteXY(b))throw Error(invalidLine);
 const clearance=radius+2; // Extra space in air, including NC rounding.
 const length=Math.hypot(b[0]-a[0],b[1]-a[1]);
 if(length<.001)throw Error(invalidLine);
 // Only extend AWAY from a real stock edge. An uncut margin is material,
 // even when a vector endpoint is on the edge of the drawing.
 function outside(q,other){
  let travel=Infinity;
  for(let axis=0;axis<2;axis++){
   const [lo,hi]=bounds[axis],v=(q[axis]-other[axis])/length;
   if(q[axis]<lo-epsilon||q[axis]>hi+epsilon)throw Error(noEntry);
   if(Math.abs(q[axis]-lo)<=epsilon&&v<0||Math.abs(q[axis]-hi)<=epsilon&&v>0)
    travel=Math.min(travel,(clearance+Math.abs(shift[axis]))/Math.abs(v));
  }
  if(!Number.isFinite(travel))return null;
  // Do not create a long extension for a nearly tangential approach.
  if(travel>5*clearance)throw Error('Entrada quase tangente à borda. Escolha um canal com aproximação lateral mais direta.');
  return [q[0]+shift[0]+(q[0]-other[0])*travel/length,q[1]+shift[1]+(q[1]-other[1])*travel/length,z];
 }
 const start=outside(a,b),end=outside(b,a);
 if(!start&&!end)throw Error(noEntry);
 if(start&&end)return [start,end];
 const entry=start??end,stop=(start?b:a).map((v,i)=>v+shift[i]);
 if(bounds.some(([lo,hi],i)=>Math.min(stop[i]-lo,hi-stop[i])<=blindRadius+.001))
  throw Error('A ponta cega fica perto demais de outra borda do bloco. Verifique o diâmetro e o fim do canal.');
 // One uninterrupted row. Returning on the same centre line at feed is
 // mandatory. No Z change, lift, rapid or shortcut at the blind end.
 return [entry,[...stop,z],entry.slice()];
}

// The library snapshot supplies tool fields only. Work offsets, safe heights,
// fixtures and the machine's holder are always shared with the finish stage.
export function jointRoughParameters(p){
 const tool=p.jointRoughTool;
 const omitted=new Set(['leads','neckCutting','keyholePlunge','neckDiameter','neckLength','dovetailAngle']);
 const shared=Object.fromEntries(Object.entries(p).filter(([key])=>
  !key.startsWith('joint')&&!key.startsWith('slot')&&!omitted.has(key)));
 const rough={...shared,tool:'flat',depth:p.jointStepdown,step:p.jointStepover};
 for(const key of ['diameter','flute','flutes','shankDiameter','reach','rpm','feed','plunge','toolNumber','name','id']){
  if(tool[key]!=null)rough[key]=tool[key];else delete rough[key];
 }
 rough.flutes??=2;
 return rough;
}

export function assertJointSequence(entries){
 const invalid=()=>{throw Error('O desbaste e o acabamento exigem ferramentas diferentes. Recalcule o encaixe.');};
 for(const [i,entry] of entries.entries()){
  const finish=entry.result,p=finish?.p;
  if(finish?.jointStage==='rough'&&entries[i+1]?.result?.jointStage!=='finish')invalid();
  if(!p||!(p.jointType==='male'&&p.jointRoughing!=='none'||finish.jointStage==='finish'))continue;
  const prior=entries[i-1],r=prior?.result;
  if(!r||r.jointStage!=='rough'||finish.jointStage!=='finish'||entry.toolNumber!==p.jointFinishNumber||
     prior.toolNumber!==p.jointRoughTool?.toolNumber||entry.toolNumber===prior.toolNumber||!finish.dovetailTrace)invalid();
  for(const k of ['origin','modelSize','orientation','limits'])if(JSON.stringify(r[k])!==JSON.stringify(finish[k]))invalid();
  const expected=jointRoughParameters(p);
  for(const k of ['tool','feed','plunge','rpm','diameter','flutes','flute','reach','shankDiameter','holderDiameter','holderLength','pathControl','safe'])
   if(expected[k]!==r.p[k])invalid();
  const plan=planDovetailMale(finish.dovetailTrace.channels,finish.modelSize,p,finish.paths.at(-1)[0][2]);
  if(!plan.roughPaths.length||JSON.stringify(finish.paths)!==JSON.stringify(plan.paths)||
     JSON.stringify(finish.dovetailTrace.section)!==JSON.stringify(plan.section)||
     r.paths.length!==plan.roughPaths.length||plan.roughPaths.some((row,i)=>row.length!==r.paths[i].length||
      row.some((pt,j)=>pt.some((v,k)=>v!==r.paths[i][j][k])))||
     Object.keys(r).some(k=>k.startsWith('path')&&k!=='paths'&&r[k]!=null))invalid();
 }
}

// The flat roughing stage inherits the finish cutter's exact-stop mode.
// Only after assertJointSequence has reconstructed both stages, verify that
// every actual NC row crosses the stock in a single straight cut, completely
// free at both ends. No corner or change of Z inside the blank is allowed.
export function assertJointRoughAccess(result,round){
 const {paths,p,modelSize}=result,margins=stockMargins(p);
 if(result.jointStage!=='rough'||p.tool!=='flat'||p.operation!=='trace'||p.pathControl!=='exact'||
    !(round([0,0,p.safe])[2]>p.top))throw Error(unsafe);
 const clearance=p.diameter/2+1.99;
 for(const row of paths){
  if(row.length!==2)throw Error(unsafe);
  const [a,b]=row.map(round);
  if(a[2]!==b[2]||a[2]>p.top||!margins.some((m,i)=>Math.abs(a[1-i]-b[1-i])<epsilon&&
     Math.min(a[i],b[i])<-m-clearance&&Math.max(a[i],b[i])>modelSize[i]+m+clearance))throw Error(unsafe);
 }
}

export function planDovetailTrace(channels,size,p,z){
 validateDovetailTrace(p);
 const head=cutterProfile(p),[mx,my]=stockMargins(p);
 const bounds=[[-mx,size[0]+mx],[-my,size[1]+my]];
 const depth=p.top-z,shoulder=p.flute+p.neckLength;
 // A wider shoulder at the surface could rub the uncut lips of the slot.
 const shoulderTouches=depth>=shoulder-epsilon&&p.shankDiameter>2*head.radiusAtHeight(p.flute);
 if(isSlotTool(p)){
  validateSlotSetup(p,size,z);
  if(p.slotMode==='hanger')return {...lateralLeads(channels,hangerPaths(channels,bounds,p,z),p),dovetailTrace:{channels},p:{...p,pathControl:'exact'}};
 }else if(!Number.isFinite(depth)||depth<=0||depth>p.flute+epsilon||depth>=p.reach-epsilon||shoulderTouches)
  throw Error('A haste ou o porta-ferramenta pode tocar o bloco. Reduza a profundidade ou confira a montagem.');
 if(p.jointType==='male'){
  const {paths,roughPaths,section,leadMarkers,lateralLeadProof}=planDovetailMale(channels,size,p,z);
  return {paths,roughPaths,...(leadMarkers?{leadMarkers,lateralLeadProof}:{}),dovetailTrace:{channels,section},p:{...p,pathControl:'exact'}};
 }
 const paths=channels.map((channel,index)=>lateralChannelPath(channel,bounds,head.radius,z,
  p.operation==='profile2d'?lineDisplacement(p.profileLines[index],p):undefined));
 return {...lateralLeads(channels,paths,p),dovetailTrace:{channels},p:{...p,pathControl:'exact'}};
}

// Independent of cached previews. Reconstruct the permitted moves before
// streaming NC, including the actual quantized work coordinates.
export function assertDovetailTrace(result,z,limits,round){
 const {p,paths,modelSize,dovetailTrace}=result,channels=dovetailTrace?.channels;
 const contour=p.operation==='profile2d',male=p.jointType==='male',lines=p.areaMode==='model-lines';
 if(!isUndercutTool(p)||p.pathControl!=='exact'||!Array.isArray(channels)||!channels.length||!Array.isArray(paths)||
    !paths.length||channels.length!==(lines?p.profileLines:p.dxfProfileIds)?.length||
    Object.keys(result).some(k=>k.startsWith('path')&&k!=='paths'&&result[k]!=null))
  throw Error(unsafe);
 if(contour)z=limits.bottom;
 if(lines&&channels.some(([a,b],i)=>[a,b].some((q,j)=>q.some((v,k)=>p.profileLines[i][j?'b':'a'][k]!==v))))throw Error(unsafe);
 if(!((contour||p.depth>=.001&&(isSlotTool(p)||p.depth<=p.flute))&&z>=limits.bottom-1e-9&&z<=limits.top+1e-9&&z<p.top&&round([0,0,p.safe])[2]>p.top))throw Error(unsafe);
 const plan=planDovetailTrace(channels,modelSize,p,z),expected=plan.paths;
 if(paths.length!==expected.length||plan.lateralLeadProof!==result.lateralLeadProof)throw Error(unsafe);
 if(isSlotTool(p))validateSlotSetup(p,modelSize,round([0,0,z])[2]);
 if(male&&JSON.stringify(plan.dovetailTrace.section)!==JSON.stringify(dovetailTrace.section))throw Error(unsafe);
 const [mx,my]=stockMargins(p);
 for(const [i,row] of paths.entries()){
  if(!Array.isArray(row)||row.length!==expected[i].length||
     row.some((pt,j)=>!Array.isArray(pt)||pt.length!==3||!pt.every((v,k)=>v===expected[i][j][k])))throw Error(unsafe);
  if(p.slotMode==='hanger'){
   const [a,b,c]=row.map(point=>round(point));
   if(a.some((v,k)=>v!==c[k])||a[2]!==b[2]||Math.hypot(a[0]-b[0],a[1]-b[1])<=p.diameter/2)throw Error(unsafe);
   continue;
  }
  for(const point of [row[0],row.at(-1)]){
   const [x,y]=round(point);
   if(!(Math.max(-mx-x,x-modelSize[0]-mx,-my-y,y-modelSize[1]-my)>p.diameter/2+1.99))throw Error(unsafe);
  }
 }
}
