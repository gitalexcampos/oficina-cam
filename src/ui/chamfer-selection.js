import {chamferCADId,chamferSelections,chamferResolvedSelections,chamferEdges} from '../cam/2d/chamfer-geometry.js';
import {previewChamfer} from '../cam/2d/chamfer.js';
import {chamferPickTargets} from '../cam/2d/chamfer-picking.js';
import {assemblyCAD} from '../assembly/assembly-cad.js';
import {assemblyText} from '../assembly/assembly-i18n.js';
import {assemblyChamferBindings} from '../assembly/assembly-chamfer.js';
import {assemblyChamferJobs,checkChamferNeighbors} from '../assembly/assembly-machining.js';
import {dxfPaths} from '../importers/dxf.js';
import {profileLineSources} from './profile-line-ui.js';
import {translateText} from '../i18n/i18n.js';

const field=id=>document.getElementById(id);
const opposite={left:'right',right:'left',inside:'outside',outside:'inside'};
const label={left:'Esquerda',right:'Direita',inside:'Dentro',outside:'Fora'};
const group=mode=>['cad-profile','model-lines'].includes(mode)?'edges':mode;
const colors={reference:'#ff92de',tool:'#73ddff',manual:'#ffd078',path:'#72f0ae',error:'#ff6174'};

function lineAnchor(edge){
 const {points,closed}=edge;
 const last=points.length-1;
 let length=0,area=0;
 for(let i=1;i<=last;i++){
  const a=points[i-1],b=points[i];
  length+=Math.hypot(b[0]-a[0],b[1]-a[1]);
  area+=(a[0]-points[0][0])*(b[1]-points[0][1])-(b[0]-points[0][0])*(a[1]-points[0][1]);
 }
 // A closed wire has no natural midpoint. Place its handle along a span,
 // away from a rectangular corner. On an arc use the tangent at half length.
 let end=1,span=0,d=length/2;
 for(let i=1;i<=last;i++){
  const a=points[i-1],b=points[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]);
  if(!l)continue;
  if(closed){if(l>span){span=l;end=i;}}
  else if(d<=l){end=i;span=l;break;}
  else d-=l;
 }
 if(!span)return null;
 const a=points[end-1],b=points[end],dx=(b[0]-a[0])/span,dy=(b[1]-a[1])/span;
 const along=closed?span/2:d;
 const left=closed?(edge.side==='inside')===(area>0):edge.side!=='right';
 return {x:a[0]+dx*along,y:a[1]+dy*along,dx,dy,sign:left?1:-1};
}

function drawBadge(ctx,anchor,project,z,color,active,placed){
 const {x,y,dx,dy,sign}=anchor;
 const a=project([x,y,z]),b=project([x+dx,y+dy,z]),normal=project([x-sign*dy,y+sign*dx,z]);
 const tx=b[0]-a[0],ty=b[1]-a[1],nx=normal[0]-a[0],ny=normal[1]-a[1];
 const length=Math.hypot(tx,ty);
 if(length<1e-6||Math.abs(tx*ny-ty*nx)<1e-7)return;
 const s=Math.sign(tx*ny-ty*nx),ux=-ty*s/length,uy=tx*s/length;
 const x0=a[0]+ux*25,y0=a[1]+uy*25;
 if(placed.some(q=>Math.hypot(q.x-x0,q.y-y0)<31))return;
 ctx.save();
 ctx.translate(a[0],a[1]);ctx.rotate(Math.atan2(ty,tx));
 ctx.strokeStyle='#182634';ctx.fillStyle='#fff';ctx.lineWidth=2;
 ctx.beginPath();ctx.moveTo(6,0);ctx.lineTo(-5,-4);ctx.lineTo(-5,4);ctx.closePath();ctx.stroke();ctx.fill();
 ctx.restore();
 ctx.save();ctx.translate(x0,y0);ctx.rotate(Math.atan2(uy,ux));
 ctx.strokeStyle=color;ctx.fillStyle='#112432';ctx.lineWidth=active?2.5:1.5;
 ctx.beginPath();ctx.moveTo(-20,0);ctx.lineTo(-11,0);ctx.stroke();
 ctx.beginPath();ctx.arc(0,0,active?12:10,0,2*Math.PI);ctx.fill();ctx.stroke();
 ctx.lineWidth=2;ctx.lineCap='round';ctx.lineJoin='round';
 ctx.beginPath();ctx.moveTo(-5,0);ctx.lineTo(5,0);ctx.moveTo(1,-4);ctx.lineTo(5,0);ctx.lineTo(1,4);ctx.stroke();
 ctx.restore();
 return {x:x0,y:y0};
}

function drawWire(line,points,z,color,width){
 for(let i=1;i<points.length;i++)line([points[i-1][0],points[i-1][1],z],[points[i][0],points[i][1],z],color,width);
}
function wireCount(edges){
 return edges.reduce((n,edge)=>n+(edge.members?.length??1),0);
}

// UI state is scoped to the current operation. Only explicit corrections
// are persisted. Inferred sides are recomputed from the current source.
export function createChamferEditor({invalidate,redraw,startPicking}){
 const controls=field('chamfer-pick-modes'),panel=field('chamfer-review');
 const menu=field('chamfer-edge'),side=field('chamfer-side');
 const choices=new Map(),callout=field('chamfer-callout');
 let kind='edge',focusId,selection,mode,placed=[],timer=0,generation=-1,sourceModel;
 function reset(){
  clearTimeout(timer);generation=-1;selection=null;placed=[];focusId=null;
  choices.clear();panel.hidden=true;callout.hidden=true;
 }
 function restore(p={}){
  reset();mode=group(p.areaMode);
  kind=p.areaMode==='dxf-profile'&&!p.dxfProfileIds?.some(id=>typeof id==='string')?'chain':'edge';
  for(const {id,side} of p.chamferSides??[])choices.set(id,side);
 }
 function apply(p){
  if(choices.size&&mode===group(p.areaMode))p.chamferSides=Array.from(choices,([id,side])=>({id,side}));
 }
 function drop(id){choices.delete(id);if(focusId===id)focusId=null;}
 // Only an explicit face/cavity edit can retire an old rim. Never discard
 // a stale override while loading, changing heights, or refreshing CAD.
 function editRegion(model,p,limits,layout){
  if(!choices.size||!['faces','cavity'].includes(p.areaMode))return;
  let kept;
  try{
   kept=model.assemblyParts?assemblyChamferBindings(layout,model,{...p,chamferSides:undefined},limits):
    new Set(chamferSelections(model,p,{limits}).map(q=>q.id));
  }catch{return;} // Keep invalid geometry visible for review.
  for(const id of choices.keys())if(!kept.has(id))drop(id);
 }
 function keepParts(ids){
  const active=new Set(ids);
  for(const id of choices.keys())if(!active.has(id.split(':')[0]))drop(id);
 }
 function change(id,value){
  if(!selection?.picks.some(q=>q.id===id))return;
  focusId=id;
  if(value)choices.set(id,value);else choices.delete(id);
  field('chamferPrepared').checked=false;invalidate();
 }
 function flip(id){
  const pick=selection?.picks.find(e=>e.id===id);
  if(pick)change(id,opposite[pick.side]??(pick.closed?'inside':'left'));
 }
 function showFocus(){
  const pick=selection?.picks.find(e=>e.id===focusId);
  if(!pick)return;
  menu.value=String(selection.picks.indexOf(pick));
  side.replaceChildren();
  menu.title=pick.partName??'';
  const inferred=selection.defaultSides?.get(pick.id);
  const caption=translateText(selection.automatic?'Automático':'Padrão da operação');
  const initial=document.createElement('option');
  initial.value='';initial.textContent=caption+(inferred?' · '+translateText(label[inferred]):'');
  side.append(initial);
  for(const value of pick.closed?['inside','outside']:['left','right']){
   const opt=document.createElement('option');opt.value=value;opt.textContent=translateText(label[value]);side.append(opt);
  }
  side.value=choices.get(pick.id)??'';
  field('chamfer-reset-sides').disabled=!choices.size;
 }
 function show(){
  const {picks,error,problem,edges}=selection;
  panel.hidden=!picks.length&&!error;
  field('chamfer-choice').hidden=!picks.length;
  const warning=field('chamfer-error');warning.hidden=!error;
  callout.hidden=!error||!visible();
  if(error){
   const ids=picks.flatMap((e,i)=>(selection.firstProblem??problem).has(e.id)?[i+1]:[]);
   const message=error.message.startsWith('assembly.')?assemblyText(error.message):translateText(error.message);
   warning.textContent=(selection.problemPart?selection.problemPart+' · ':'')+(ids.length?'#'+ids.slice(0,5).join(', #')+(ids.length>5?'…':'')+' · ':'')+message;
   callout.textContent=warning.textContent;
  }
  const summary=field('area-summary');
  if(picks.length){
   if(!picks.some(e=>e.id===focusId))focusId=picks.find(q=>problem.has(q.id))?.id??picks[0].id;
   const fragment=document.createDocumentFragment();
   for(const [i,pick] of picks.entries()){
    const opt=document.createElement('option');
    opt.value=String(i);
    opt.textContent=(problem.has(pick.id)?'⚠ ':choices.has(pick.id)?'● ':'')+'#'+(i+1)+' · '+
     translateText(pick.circle?'Círculo':pick.closed?'Contorno fechado':pick.arc?'Arco':'Aresta')+(pick.partName?' · '+pick.partName:'');
    if(pick.partName)opt.title=pick.partName;
    fragment.append(opt);
   }
   menu.replaceChildren(fragment);showFocus();
   if(edges.length){
    summary.hidden=false;
    summary.textContent=translateText('Arestas selecionadas')+' · '+wireCount(edges)+' / '+translateText('Cadeias de arestas')+' · '+edges.length;
   }
  }
 }
 function evaluateAssembly(model,p,context,options){
  const state={picks:[],edges:[],chains:[],problem:new Set(),defaultSides:new Map(),
   automatic:!!p.chamferAutoSide,z:context.limits?.top??p.top};
  try{
   if(p.profileLines?.length)context.job.profileLineSources=profileLineSources(model,options,p.profileLines);
   if(p.areaMode==='cad-profile')assemblyCAD(options.layout,model).validate(p);
   for(const child of assemblyChamferJobs(model,p,context.job)){
    const part=child.part,prefix=part.id+':';
    const local=e=>({...e,id:prefix+e.id,partName:part.name,
     ...(e.members?{members:e.members.map(m=>({...m,id:prefix+m.id}))}:{})});
    const sub=evaluate(child.model,child.p,{...context,job:child.job,
     checkNeighbors:result=>checkChamferNeighbors(model,part,result)},options);
    for(const e of sub.picks)state.picks.push(local(e));
    for(const e of sub.edges)state.edges.push(local(e));
    for(const {edge,xy} of sub.chains)state.chains.push({edge:local(edge),xy});
    for(const [id,side] of sub.defaultSides??[])state.defaultSides.set(prefix+id,side);
    for(const id of sub.problem)state.problem.add(prefix+id);
    if(sub.error&&!state.error){
     state.error=sub.error;state.problemPart=part.name;
     state.firstProblem=new Set([...sub.problem].map(id=>prefix+id));
    }
   }
  }catch(error){state.error=error;}
  return state;
 }
 function evaluate(model,p,context,options){
  if(model.assemblyParts)return evaluateAssembly(model,p,context,options);
  const state={picks:[],edges:[],chains:[],problem:new Set(),automatic:!!p.chamferAutoSide,z:context.limits?.top??p.top};
  try{
   if(!context.limits||!context.origin)throw Error('Confira as alturas e a origem da peça.');
   if(p.profileLines?.length&&!context.job.profileLineSources)context.job.profileLineSources=profileLineSources(model,options,p.profileLines);
   const raw=chamferSelections(model,p,context);
   state.picks=raw;
   const corrected=chamferResolvedSelections(model,p,context,raw);
   state.picks=corrected;
   const defaults=choices.size?chamferResolvedSelections(model,{...p,chamferSides:undefined},context,raw):corrected;
   state.defaultSides=new Map(defaults.map(e=>[e.id,e.side]));
   state.edges=chamferEdges(model,p,context,raw,corrected);
   const preview=previewChamfer(model,p,context,state.edges);
   state.chains=preview.chains;
   if(preview.error)throw preview.error;
  }catch(error){
   state.error=error;
   state.problem=new Set(error.chamferIds??[]);
   for(const pick of state.picks)if(pick.error)state.problem.add(pick.id);
   if(!state.problem.size)for(const pick of state.picks)state.problem.add(pick.id);
  }
  return state;
 }
 function sync(model,p,version,context,options){
  const family=group(p.areaMode);
  if(family!==mode){reset();mode=family;}
  controls.hidden=false;
  if(model.assemblyParts&&!p.assemblyIds?.length){reset();return;}
  if(model.dxf)field('trace-segments').checked=kind==='edge';
  for(const button of controls.querySelectorAll('button'))button.setAttribute('aria-pressed',String(kind===button.dataset.kind));
  const empty=(family==='edges'&&!p.profileLines?.length&&!p.cadProfile&&!p.cadProfiles?.length)||
    (family==='dxf-profile'&&!p.dxfProfileIds?.length)||(family==='faces'&&!p.areaFaces?.length)||
    (family==='cavity'&&!p.areaCavities?.length&&!p.areaCavity);
  if(empty){reset();return;}
  if(!visible()){
   clearTimeout(timer);generation=-1;selection=null;placed=[];panel.hidden=true;callout.hidden=true;
   return;
  }
  if(version===generation&&sourceModel===model){if(selection)show();return;}
  generation=version;sourceModel=model;
  clearTimeout(timer);selection=null;placed=[];panel.hidden=true;
  // Don't recalculate geometry on every camera frame or transient keystroke.
  timer=setTimeout(()=>{
   if(version!==generation||model!==sourceModel)return;
   selection=evaluate(model,p,context,options);
   show();redraw();
  },45);
 }
 function paint(ctx,project,line,model,options,picking,cadLoops,showResult){
  placed=[];
  const activeTab=visible();
  callout.hidden=!activeTab||!selection?.error;
  if(!activeTab&&!picking)return false;
  const z=selection?.z??0;
  if(model.dxf)for(const path of dxfPaths(model.dxf)){
   for(const points of path.chains)drawWire(line,points,z,path.kind==='closed'?'#79b9e6':'#e4a552',1);
  }
  if(picking&&field('areaMode').value==='model-lines'){
   try{
    const {lines,loops}=chamferPickTargets(model,options,kind);
    for(const edge of lines){
     if(edge.arc)drawWire(line,edge.points,edge.a[2],'#79b9e6',1.5);
     else line(edge.a,edge.b,'#79b9e6',1.5);
    }
    for(const loop of loops)drawWire(line,loop.points,loop.profile.z,'#79b9e6',1.5);
   }catch{/* The click handler reports inaccessible source geometry. */}
  }
  if(picking)for(const profile of cadLoops)drawWire(line,[...profile.points,profile.points[0]],profile.z,'#79b9e6',2);
  if(!selection)return true;
  const {picks,chains,problem}=selection;
  for(const pick of picks){
   const active=pick.id===focusId,blocked=problem.has(pick.id);
   drawWire(line,pick.points,pick.z??z,blocked?colors.error:colors.reference,active?4:2.5);
  }
  if(!showResult)for(const {xy,edge} of chains){
   const blocked=problem.has(edge.id)||edge.members?.some(m=>problem.has(m.id));
   drawWire(line,xy,edge.z??z,blocked?colors.error:colors.path,1.5);
  }
  // The focused edge always has priority. The selector can reach even
  // segments whose projected arrows overlap in a densely faceted STL.
  const active=picks.find(e=>e.id===focusId);
  function place(pick){
   if(!pick.anchor)pick.anchor=lineAnchor(pick);
   if(!pick.anchor)return;
   const color=problem.has(pick.id)?colors.error:choices.has(pick.id)?colors.manual:colors.tool;
   const pos=drawBadge(ctx,pick.anchor,project,pick.z??z,color,pick===active,placed);
   if(pos)placed.push({...pos,id:pick.id});
  }
  if(active)place(active);
  for(const pick of picks)if(pick!==active)place(pick);
  return true;
 }
 const visible=()=>!field('chamfer-auto-fields').hidden&&field('chamfer-auto-fields').getClientRects().length>0;
 function hit(x,y){
  if(!placed.length||!visible())return null;
  return placed.find(b=>Math.hypot(x-b.x,y-b.y)<=13)??null;
 }
 function click(x,y){
  const arrow=hit(x,y);
  if(!arrow)return false;
  flip(arrow.id);return true;
 }
 controls.addEventListener('click',event=>{
  const button=event.target.closest('button[data-kind]');
  if(!button)return;
  kind=button.dataset.kind;
  startPicking(kind);
 });
 menu.onchange=()=>{
  focusId=selection?.picks[Number(menu.value)]?.id;
  showFocus();redraw();
 };
 side.onchange=()=>change(focusId,side.value);
 field('chamfer-flip').onclick=()=>flip(focusId);
 field('chamfer-reset-sides').onclick=()=>{
  choices.clear();field('chamferPrepared').checked=false;invalidate();
 };
 return {reset,restore,apply,drop,editRegion,keepParts,sync,paint,click,hit,kind:()=>kind,refresh:()=>{if(selection)show();}};
}
