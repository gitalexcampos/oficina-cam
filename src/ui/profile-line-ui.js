import {contourAngleLimit} from '../cam/2d/profile-entry.js';
import {chainSelectedEdges} from '../cam/2d/edge-chains.js';
import {formLateralShift} from '../cam/2d/form-lateral.js';
import {isLateralForm} from '../tools/cutter.js';
import {assemblyChamferSources} from '../assembly/assembly-chamfer.js';
import {drawHangerEntry} from './slot-tool-ui.js';
import {drawingContourLines,lineDisplacement,matchesLineEndpoints,reversibleProfileLine} from '../cam/2d/profile-lines.js';
import {modelContourLines,pickModelContourLine,resolveModelContourLine} from '../cam/2d/model-lines.js';

const prompt='Clique em uma linha reta visível. As setas indicam o sentido de referência para o lado de corte.';
const stale='A linha selecionada mudou ou não está disponível. Selecione novamente no modelo.';
const $=id=>document.getElementById(id);

export function profileLineSources(view,options,lines){
 if(!lines?.length)throw Error('Selecione uma ou mais linhas retas no modelo.');
 if(view.assemblyParts&&options?.layout&&options.includeArcs)
  return assemblyChamferSources(options.layout,view,options.ids,lines);
 const reversible=reversibleProfileLine(options)&&!options.includeArcs;
 const seen=new Map(view.dxf?drawingContourLines(view.dxf).map(l=>[l.id,l]):[]);
 return lines.map(line=>{
  const match=view.dxf?seen.get(line.id):resolveModelContourLine(view,line,options);
  if(!matchesLineEndpoints(line,match,reversible)||reversible&&(line.arc!==undefined||line.points!==undefined))throw Error(stale);
  return match;
 });
}

export function hitLineArrow(placed,x,y){
 return placed.find(b=>Math.hypot(x-b.x,y-b.y)<=13)??null;
}

export function flipProfileArrow(selected,id){
 return selected.map(edge=>edge.id===id?{...edge,a:edge.b,b:edge.a}:edge);
}

export function selectContourLine(view,options,project,x,y,selected){
 const lines=view.dxf?drawingContourLines(view.dxf):modelContourLines(view,options);
 const found=pickModelContourLine(view,project,x,y,{...options,lines,tolerance:10});
 if(!found)throw Error(options?.includeArcs?'Não foi possível identificar a aresta. Aproxime a vista e clique longe dos vértices.':'Nenhuma linha reta visível foi identificada com segurança. Aproxime a vista e clique longe dos vértices.');
 return selected.some(l=>l.id===found.id)?selected.filter(l=>l.id!==found.id):[...selected,found];
}

export function readLineParameters(p,lines){
 p.profileLines=structuredClone(lines);p.profileLineSide=p.slotMode==='hanger'?'center':$('profileLineSide').value;
 p.profileTabs=false;p.profileTabPoints=[];p.profileWidth=0;p.areaFaces=[];
 if(p.profileLineSide==='center'){p.allowance=0;delete p.profileOffsetEnabled;delete p.profileOffset;}
 if(['dovetail','t-slot','keyhole'].includes(p.tool)||p.tool==='form'&&isLateralForm(p))p.profilePassMode='single';
}

// Selection changes replace the array. Avoid rebuilding the endpoint graph
// for every redraw, especially for circular STL rims with many short edges.
const lineChains=new WeakMap();
function selectedChains(selected){
 if(!lineChains.has(selected)){
  const inputs=selected.map(({id,a,b,points,arc})=>({
   id,z:a[2],closed:false,arc,points:(points??[a,b]).map(q=>q.slice(0,2))
  }));
  lineChains.set(selected,chainSelectedEdges(inputs));
 }
 return lineChains.get(selected);
}

export function syncProfileLineUI(available,active,required,picking,selected,trace=false,chain=false){
 const button=$('pick-model-lines'),hanger=active&&$('tool')?.value==='keyhole'&&$('slotMode')?.value==='hanger';
 const center=trace||hanger||$('profileLineSide').value==='center';
 $('profileLineSide').disabled=!!hanger;
 if(hanger)$('profileLineSide').value='center';
 button.hidden=!available;button.setAttribute('aria-pressed',String(picking));
 button.textContent=picking?'Concluir linhas':'Selecionar linhas';
 $('profile-line-controls').hidden=!active;
 const lateral=required&&$('tool')?.value==='form';
 const centerOption=$('profileLineSide').querySelector?.('[value=center]');
 if(centerOption)centerOption.textContent=lateral&&$('tool').formProfile?.bearing?'Centro / rolamento automático':'Centro da fresa';
 $('profile-line-hint').textContent=lateral?'Use uma reta aberta com acesso lateral. A fresa só sobe fora do bloco.':$('tool')?.value==='form'?'A compensação lateral usa o ponto do perfil. A profundidade é medida na ponta.':$('tool')?.value==='roundover'?'Aproximação em rampa pelo próprio traço. Use apenas uma fresa de ponta cortante sem rolamento.':hanger?'Selecione uma linha interna. A fresa retorna ao furo de entrada antes de subir.':required?'Para esta fresa no Contorno 2D, selecione linhas retas com entrada lateral e defina a profundidade em Alturas.':'Na linha, a compensação lateral usa o raio máximo da fresa. A profundidade é definida em Alturas.';
 for(const id of ['profileTabs','profileWidth'])$(id).closest('label').hidden=active||['form','roundover'].includes($('tool')?.value);
 $('profileOffsetEnabled').closest('label').hidden=active&&center;
 $('profile-fields').hidden=required||$('profile-geometry').hidden;
 if(required||trace)for(const id of ['pick-silhouette','pick-dxf-profile','pick-cavity','pick-curved-boundary','profile-area-mode'])$(id).hidden=true;
 $('profile-silhouette-status').hidden=active;
 if(required)$('depthlabel').style.display='none';
 if(!active){if(available)$('allowance-field').hidden=false;return;}
 $('allowance-field').hidden=center;
 $('profile-silhouette-status').hidden=$('profile-tab-fields').hidden=$('silhouette-side-field').hidden=$('step-field').hidden=true;
 $('profile-offset-field').hidden=center||!$('profileOffsetEnabled').checked;
 $('area-clear').disabled=!selected.length;
 const label=document.createElement('span');label.textContent='Linhas selecionadas';
 $('area-summary').hidden=false;
 $('area-summary').replaceChildren(label,' · '+selected.length);
 if(chain&&selected.length){
  try{
   const count=selectedChains(selected).length;
   const title=document.createElement('span');title.textContent='Cadeias de arestas';
   $('area-summary').append('  /  ',title,' · '+count);
  }catch(error){
   const warning=document.createElement('span');warning.textContent=error.message;
   $('area-summary').append(document.createElement('br'),warning);
  }
 }
 if(trace){
  $('area-message').hidden=false;
  $('area-message').textContent='Selecione arestas retas horizontais. O traço usa a projeção em XY e a profundidade a partir do topo do bloco.';
  return;
 }
 const flip=!center&&selected.length&&reversibleProfileLine({operation:'profile2d',tool:$('tool')?.value});
 $('area-message').textContent=hanger?'A fresa entra pelo círculo, segue a seta e volta ao mesmo furo antes de subir.':flip?'Clique nas setas para inverter o lado de corte.':prompt;
}

export function drawContourLines(ctx,view,options,project,line,picking,selected,p,bottom){
 const lines=view.dxf?drawingContourLines(view.dxf):modelContourLines(view,options);
 const placed=[],flip=reversibleProfileLine(p)&&['left','right'].includes(p.profileLineSide);
 const lateral=p.tool==='form'&&isLateralForm(p);
 const stroke=(edge,color,width)=>{
  if(!edge.arc)return line(edge.a,edge.b,color,width);
  for(let i=1;i<edge.points.length;i++)line(edge.points[i-1],edge.points[i],color,width);
 };
 if(picking||view.dxf)for(const edge of lines)stroke(edge,'#79b9e6',1.5);
 ctx.save();
 let arrows;
 if(p.operation==='chamfer'&&p.chamferAutoChain){
  try{
   arrows=new Map();
   for(const chain of selectedChains(selected)){
    // One reference direction per chain, on a long span in the current view.
    let best=-1,key;
    for(const {from,to,id} of chain.members){
     const a=project([...chain.points[from],chain.z]),b=project([...chain.points[to],chain.z]);
     const length=Math.hypot(b[0]-a[0],b[1]-a[1]);
     if(length>best){best=length;key=id;}
    }
    const member=chain.members.find(m=>m.id===key);
    arrows.set(key,member.reversed);
   }
  }catch{arrows=null;} // Keep the original picks visible for correction.
 }
 for(const edge of selected){
  const {a,b}=edge;
  stroke(edge,'#ff86cf',3);
  if(p.slotMode==='hanger'){
   const ring=(loop,z,color,width)=>{for(let i=1;i<loop.length;i++)line([...loop[i-1],z],[...loop[i],z],color,width);};
   if(p.diameter>0)drawHangerEntry(ctx,project,ring,[a.slice(0,2),b.slice(0,2)],p,a[2]);
   continue;
  }
  if(arrows&&!arrows.has(edge.id))continue;
  const mid=edge.arc?Math.floor(edge.points.length/2):0;
  const A=project(mid?edge.points[mid-1]:a),B=project(mid?edge.points[mid]:b);
  const x=(A[0]+B[0])/2,y=(A[1]+B[1])/2;
  if(flip&&!edge.arc&&!edge.points)placed.push({id:edge.id,x,y});
  ctx.save();ctx.translate(x,y);
  ctx.rotate(Math.atan2(B[1]-A[1],B[0]-A[0])+(arrows?.get(edge.id)?Math.PI:0));
  ctx.beginPath();ctx.moveTo(9,0);ctx.lineTo(-6,-6);ctx.lineTo(-6,6);ctx.closePath();
  ctx.fillStyle='#fff';ctx.fill();ctx.restore();
  if(p.operation==='chamfer')continue; // The planner uses the contact radius, not the overall diameter.
  try{
   const [dx,dy]=lateral?formLateralShift([a,b],view.size,p):lineDisplacement(edge,p,bottom);
   if(dx||dy)line([a[0]+dx,a[1]+dy,a[2]],[b[0]+dx,b[1]+dy,b[2]],'#ffcf60',2);
  }catch{/* Invalid offsets are reported by the planner. */}
 }
 ctx.restore();
 return placed;
}

// Keep the internal vertical mode for saved jobs and all existing guards.
// Only an intentional edit at exactly 90° can turn a ramp into a plunge.
export function bindContourAngle($,selectPlungeTool){
 const angle=$('profileRampAngle'),mode=$('profilePassMode');
 mode.addEventListener('input',()=>{
  if(angle.valueAsNumber===90&&mode.value!=='vertical')angle.value=angle.dataset.beforeVertical||angle.defaultValue;
  delete angle.dataset.beforeVertical;
 });
 angle.addEventListener('input',event=>{
  if(!event.isTrusted)return;
  if(mode.value==='multiple'&&angle.valueAsNumber===90&&!$('profile-vertical-option').disabled){
   mode.value='vertical';
   $('plunge').value='';
   selectPlungeTool(event);
  }else if(mode.value==='vertical'&&angle.valueAsNumber!==90){
   mode.value='multiple';
   selectPlungeTool(event);
  }
 });
}

export function syncContourPasses($,area,xyz){
 const vertical=$('profilePassMode').value==='vertical';
 const mode=$('profilePassMode').value,continuous=mode==='continuous';
 const compatible=area.value!=='model-lines'&&['flat','bull','tapered-flat'].includes($('tool').value);
 $('profile-direction-field').hidden=!compatible;
 $('profile-direction-legacy').hidden=$('profileDirection').value!=='legacy';
 $('profile-ramp-option').disabled=!compatible;
 const closed=['silhouette','faces','cavity','cad-profile','dxf-profile'].includes(area.value);
 $('profile-vertical-option').disabled=!xyz||!closed||$('tool').value!=='flat'||$('profileWidth').valueAsNumber!==0||!!$('lead-enabled')?.checked;
 $('profile-vertical-note').hidden=!vertical;
 $('profile-vertical-feed-note').hidden=Number($('plunge').value)>0;
 const angle=$('profileRampAngle');
 const axial=vertical||mode==='multiple'&&!$('profile-vertical-option').disabled;
 angle.max=String(axial?90:contourAngleLimit(mode,$('tool').value));
 if(vertical&&angle.valueAsNumber!==90){
  angle.dataset.beforeVertical=angle.value;
  angle.value='90';
 }
 $('profile-angle-field').hidden=false;
 $('profile-angle-limit').textContent=' ≤ '+angle.max+'°';
 $('profileWidth').readOnly=vertical&&$('profileWidth').valueAsNumber===0;
 $('profile-ramp-fields').hidden=!continuous||!compatible;
 $('profile-ramp-incompatible').hidden=compatible||!continuous;
 $('profile-angle-caption').textContent=continuous?'Ângulo máximo da rampa · °':'Ângulo da rampa · °';
 $('depthlabel').style.display=mode==='multiple'||vertical?'block':'none';
 $('step-field').hidden=!(Number($('profileWidth').value)>0);
}
