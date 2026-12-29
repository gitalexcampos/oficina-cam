import {cutterProfile,isLateralForm,isUndercutTool,planarCutRadius} from '../../tools/cutter.js';
import {profileRapidHeight,contourAngleLimit,verifyRampResolution} from './profile-entry.js';
import {stockMargins} from '../../geometry/stock.js';

// Straight, independent open passes in setup XY. Never join ends by proximity.
const stale='A linha selecionada mudou ou não está disponível. Selecione novamente no modelo.';
const sideError='Lado ou deslocamento da linha inválido.';
const heightError='O limite inferior deve respeitar a altura de corte e a base do bloco.';
const optionsError='Use linhas retas sem guias nem largura adicional, com o limite superior no topo do bloco.';

// Only ordinary end mills use the arrow solely as a compensation reference.
// A side-entry tool, form tool or Trace may depend on the actual starting end.
export function reversibleProfileLine(p){
 return p?.operation==='profile2d'&&['flat','bull','tapered-flat'].includes(p.tool);
}

export function matchesLineEndpoints(line,source,reversible){
 const same=(a,b)=>Array.isArray(a)&&Array.isArray(b)&&a.length===3&&b.length===3&&
  [0,1,2].every(i=>Number.isFinite(a[i])&&a[i]===b[i]);
 return !!source&&line.id===source.id&&(same(line.a,source.a)&&same(line.b,source.b)||
  reversible&&same(line.a,source.b)&&same(line.b,source.a));
}

export function drawingContourLines(drawing){
 const lines=[];
 for(const [i,edge] of drawing.segments.entries()){
  let {a,b}=edge;
  if(edge.c||Math.hypot(a[0]-b[0],a[1]-b[1])<.001)continue;
  if(a[0]>b[0]||a[0]===b[0]&&a[1]>b[1])[a,b]=[b,a];
  lines.push({id:'dxf-'+i,a:[...a,0],b:[...b,0]});
 }
 return lines;
}

export function lineDisplacement({a,b},p,bottom){
 const side=p.profileLineSide??'center',extra=p.profileOffsetEnabled?p.profileOffset:0;
 if(!['center','left','right'].includes(side)||p.profileOffsetEnabled&&!(Number.isFinite(extra)&&extra>0&&extra<=2000))throw Error(sideError);
 const dx=b[0]-a[0],dy=b[1]-a[1],length=Math.hypot(dx,dy);
 if(length<.001||!Number.isFinite(length))throw Error(stale);
 if(side==='center'){
  if(extra||p.allowance)throw Error(sideError);
  return [0,0];
 }
 const d=(side==='left'?1:-1)*(planarCutRadius(p,bottom)+p.allowance+extra)/length;
 return [-dy*d,dx*d];
}

export function validateLineSelection(p){
 const lines=p.profileLines;
 if(!lines?.length)throw Error('Selecione uma ou mais linhas retas no modelo.');
 if(!Array.isArray(lines)||lines.length>2000||new Set(lines.map(l=>l?.id)).size!==lines.length)throw Error(stale);
 for(const l of lines){
  if(typeof l?.id!=='string'||![l.a,l.b].every(q=>Array.isArray(q)&&q.length===3&&q.every(Number.isFinite))||Math.abs(l.a[2]-l.b[2])>1e-7)throw Error(stale);
  lineDisplacement(l,p);
 }
}

export function validateProfileLines(p,limits){
 validateLineSelection(p);
 const lateral=isLateralForm(p),sideEntry=lateral||isUndercutTool(p);
 if(!['flat','bull','tapered-flat','roundover','form','dovetail','t-slot','keyhole'].includes(p.tool)||p.profileTabs||p.profileWidth||p.assemblyIds||p.rotaryAngle!==undefined||p.cylinderTrace||p.rotaryFinish||
    !['single','multiple'].includes(p.profilePassMode??'multiple')||sideEntry&&p.profilePassMode!=='single')throw Error(optionsError);
 if(!sideEntry&&!((p.profileRampAngle??2)>=.1&&Number.isFinite(p.profileRampAngle??2)&&(p.profileRampAngle??2)<=contourAngleLimit(p.profilePassMode,p.tool)))throw Error(optionsError);
 if(!limits)return;
 if(Math.abs(limits.top-p.top)>.001001||limits.spoilboardTop!==undefined)throw Error(optionsError);
 const depth=p.top-limits.bottom;
 if(!(depth>=.001&&(lateral||['keyhole','t-slot'].includes(p.tool)||depth<=p.flute+1e-9)))throw Error(heightError);
}

// Reject paths wholly outside the job, including a large offset whose
// endpoints are on different sides of an extended corner of the block.
function touchesStock(edge,p,size,bottom){
 const margins=stockMargins(p),shift=lineDisplacement(edge,p,bottom);
 const a=shift.map((v,k)=>edge.a[k]+v),b=shift.map((v,k)=>edge.b[k]+v);
 const bounds=margins.map((m,k)=>[-m,size[k]+m]),delta=a.map((v,k)=>b[k]-v);
 let start=0,end=1;
 for(const [i,[lo,hi]] of bounds.entries()){
  if(Math.abs(delta[i])<1e-10){if(a[i]<lo||a[i]>hi)end=-1;continue;}
  const f=(lo-a[i])/delta[i],g=(hi-a[i])/delta[i];
  start=Math.max(start,Math.min(f,g));end=Math.min(end,Math.max(f,g));
 }
 if(start<=end)return true;
 const distance=q=>Math.hypot(...q.map((v,i)=>Math.max(0,bounds[i][0]-v,v-bounds[i][1])));
 let nearest=Math.min(distance(a),distance(b));
 for(const x of bounds[0])for(const y of bounds[1]){
  const t=Math.min(1,Math.max(0,((x-a[0])*delta[0]+(y-a[1])*delta[1])/(delta[0]**2+delta[1]**2)));
  nearest=Math.min(nearest,Math.hypot(a[0]+delta[0]*t-x,a[1]+delta[1]*t-y));
 }
 const reach=p.tool==='roundover'||p.tool==='form'?cutterProfile(p).radiusAtHeight(p.top-bottom):planarCutRadius(p,bottom);
 return nearest<=reach+1e-7;
}

// CAD/mesh lines have been looked up on the UI thread against the current
// source. Repeat the identity and endpoint checks at the worker boundary.
export function verifiedProfileLines(model,p,job,bottom){
 const source=model.dxf?drawingContourLines(model.dxf):job?.profileLineSources;
 if(!Array.isArray(source))throw Error(stale);
 const index=new Map(source.map(l=>[l?.id,l]));
 if(index.size!==source.length)throw Error(stale);
 return p.profileLines.map(line=>{
  const match=index.get(line.id);
  if(!matchesLineEndpoints(line,match,reversibleProfileLine(p))||
     [line,match].some(l=>l.arc!==undefined||l.points!==undefined))throw Error(stale);
  if(!isLateralForm(p)&&!touchesStock(line,p,model.size,bottom))throw Error(sideError);
  // Keep ramp and cutting direction on the source, even if the arrow flipped.
  return [match.a.slice(0,2),match.b.slice(0,2)];
 });
}

// Both supported form tools have a cutting tip and no pilot bearing. Ramp along each
// selected chain, never across the gap between two strokes. Return to its
// start at the target level before making the uninterrupted finishing pass.
export function roundoverLinePasses(chains,p,origin,levels){
 const paths=[],pathRampEnds=[],pathEntryHeights=[],pathFeeds=[],pathContinuations=[];
 const slope=Math.tan((p.operation==='trace'?2:p.profileRampAngle??2)*Math.PI/180);
 const [ox,oy,oz]=origin.position,entry=oz+Math.ceil((p.top+.002-oz)*1000-1e-8)/1000;
 const short='O traço é curto demais para uma entrada em rampa segura.';
 let budget=1500000;
 for(const [i,chain] of chains.entries()){
  const [dx,dy]=p.operation==='trace'?[0,0]:lineDisplacement(p.profileLines[i],p,levels.at(-1));
  // Merge only coincident XY positions at the post's 0.001 mm precision.
  const xy=[],lengths=[];
  let length=0;
  for(const [x,y] of chain){
   const pt=[ox+Math.round((x+dx-ox)*1000)/1000,oy+Math.round((y+dy-oy)*1000)/1000],last=xy.at(-1);
   const d=last?Math.hypot(pt[0]-last[0],pt[1]-last[1]):0;
   if(last&&d<1e-8)continue;
   length+=d;lengths.push(length);xy.push(pt);
  }
  if(!(length>=.001-1e-9))throw Error(short);
  const closed=xy[0][0]===xy.at(-1)[0]&&xy[0][1]===xy.at(-1)[1];
  let start=entry;
  for(const z of levels){
   const drop=start-z;if(drop<.000999)continue;
   const lap=closed?length:2*length,turns=Math.ceil(drop/(slope*lap));
   budget-=xy.length*(1+turns*(closed?1:2));
   if(!Number.isSafeInteger(turns)||turns>500||budget<0)throw Error(short);
   const ramp=[[...xy[0],start]];
   for(let turn=0;turn<turns;turn++){
    const at=d=>start-drop*((turn+d/lap)/turns);
    for(let j=1;j<xy.length;j++)ramp.push([...xy[j],at(lengths[j])]);
    if(!closed)for(let j=xy.length-2;j>=0;j--)ramp.push([...xy[j],at(lap-lengths[j])]);
   }
   ramp.at(-1)[2]=z;
   const cut=xy.map(point=>[...point,z]);
   if(!closed)for(let j=xy.length-2;j>=0;j--)cut.push([...xy[j],z]);
   paths.push(ramp,cut);pathRampEnds.push(ramp.length-1,0);pathFeeds.push(p.plunge,p.feed);
   pathContinuations.push(start!==entry,true);
   pathEntryHeights.push(p.operation==='profile2d'&&start===entry?profileRapidHeight(p,oz,start):entry,p.safe);
   start=z;
  }
 }
 if(!paths.length)throw Error(short);
 return {paths,pathRampEnds,pathEntryHeights,pathFeeds,pathContinuations,levels};
}

export function flatLinePasses(channels,p,origin,limits){
 const paths=[],pathRampEnds=[],pathEntryHeights=[],pathFeeds=[],pathContinuations=[],levels=[];
 const depth=p.top-limits.bottom,down=p.profilePassMode==='single'?depth:p.depth;
 const count=Math.ceil(depth/down-1e-9),slope=Math.tan((p.profileRampAngle??2)*Math.PI/180);
 if(!Number.isSafeInteger(count)||count<1||down<.001||count*channels.length>50000)throw Error(heightError);
 const oz=origin.position[2],ceil=z=>oz+Math.ceil((z-oz)*1000-1e-8)/1000;
 for(let i=1;i<=count;i++)levels.push(i===count?limits.bottom:ceil(p.top-down*i));
 if(p.tool==='roundover'||p.tool==='form')return roundoverLinePasses(channels,p,origin,levels);
 for(const [i,[a,b]] of channels.entries()){
  const shift=lineDisplacement(p.profileLines[i],p,limits.bottom);
  const A=a.map((v,k)=>v+shift[k]),B=b.map((v,k)=>v+shift[k]);
  const length=Math.hypot(A[0]-B[0],A[1]-B[1]);
  const entry=ceil(p.top+.002);
  const rapid=p.operation==='profile2d'?profileRapidHeight(p,oz,entry):entry;
  let start=entry;
  for(const z of levels){
   const d=(start-z)/slope;
   if(d>length+1e-8)throw Error('A rampa não cabe na linha selecionada. Aumente o ângulo ou reduza o passo vertical.');
   const end=A.map((v,k)=>v+(B[k]-v)*d/length);
   const row=[[...A,start],[...end,z]];
   if(p.profileRampAngle>10)verifyRampResolution(row,origin);
   if(length-d>.0001)row.push([...B,z]);
   row.push([...A,z]);
   paths.push(row.slice(0,2),row.slice(1));pathRampEnds.push(1,0);pathFeeds.push(p.plunge,p.feed);
   pathContinuations.push(false,true);
   pathEntryHeights.push(rapid,p.safe);
   start=z;
  }
 }
 return {paths,pathRampEnds,pathEntryHeights,pathFeeds,pathContinuations,levels};
}
