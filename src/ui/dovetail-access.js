import {dxfTracePaths} from '../importers/dxf.js';
import {stockMargins} from '../geometry/stock.js';
import {dovetailChannel,lateralChannelPath} from '../cam/2d/dovetail-trace.js';
import {lineDisplacement} from '../cam/2d/profile-lines.js';

const blind='Ponta cega. Marque a abertura lateral para entrar e sair.';
const margin='A margem cobre a abertura. Confira as dimensões reais do bloco em Configuração.';
const maleRule='Para o macho, selecione uma única linha central reta em X ou Y que atravesse o bloco de borda a borda.';
const straight='Selecione um canal reto e aberto, sem curvas, retornos ou ramificações.';
const edge='O canal deve chegar à borda real do bloco. Confira as margens e a entrada lateral.';
const epsilon=1e-7;

// Only check end access here. This is not clearance approval: the actual
// depth, fixtures, assembly and rounded NC coordinates still need preflight.
export function dovetailAccessPreview(model,p){
 if(p?.tool!=='dovetail'||!['trace','profile2d'].includes(p.operation)||model.assemblyParts)return null;
 const lines=p.areaMode==='model-lines',selected=(lines?p.profileLines:p.dxfProfileIds)??[];
 if(!selected.length||!lines&&!model.dxf)return null;
 const size=model.size,margins=stockMargins(p),male=p.jointType==='male';
 const bounds=margins.map((m,i)=>[-m,size[i]+m]);
 const byId=lines?null:dxfTracePaths(model.dxf).byId;
 const ids=lines?null:new Set(selected);
 const axes=new Set();
 const rows=selected.map(item=>{
  let points,z=0;
  try{
   if(lines){
    points=[item.a.slice(0,2),item.b.slice(0,2)];z=item.a[2];
   }else{
    const path=byId.get(item);
    if(!path||ids.has(path.parentId))throw Error(straight);
    points=dovetailChannel(model.dxf,path);
   }
  }catch{return {ends:[],error:straight};}
  const [a,b]=points,dx=b[0]-a[0],dy=b[1]-a[1];
  const ends=points.map(point=>({point:[...point,z],open:false}));
  // A positive margin may cover an end that was flush with a MODEL edge.
  // Never extend that end across material to manufacture an opening.
  function diagnoseMargins(){
   for(const [i,m] of margins.entries())if(m>epsilon&&Math.abs(a[i]-b[i])>epsilon&&
    points.some(q=>Math.abs(q[i])<=epsilon||Math.abs(q[i]-size[i])<=epsilon))axes.add(i);
  }
  let error;
  if(!(p.diameter>0&&Number.isFinite(p.diameter))||!margins.every(m=>Number.isFinite(m)&&m>=0))
   error='Confira o diâmetro da fresa e as margens do bloco.';
  else if(male&&(selected.length!==1||Math.abs(dx)>epsilon&&Math.abs(dy)>epsilon))error=maleRule;
  else{
   try{
    const shift=p.operation==='profile2d'?lineDisplacement(item,p):[0,0];
    const row=lateralChannelPath(points,bounds,p.diameter/2,z,shift);
    if(row.length===3){
     if(male)throw Error(maleRule);
     // The compensated row can be shifted to either side of the source.
     const start=(row[1][0]-row[0][0])*dx+(row[1][1]-row[0][1])*dy>0?0:1;
     ends[start].open=true;ends[1-start].reason=blind;
    }else for(const end of ends)end.open=true;
   }catch(e){
    error=e.message;
    if(error===edge||error===maleRule||error==='A ponta cega fica perto demais de outra borda do bloco. Verifique o diâmetro e o fim do canal.')diagnoseMargins();
   }
  }
  if(error)for(const end of ends)end.reason=error;
  return {ends,error,sameEnd:male||ends.filter(e=>e.open).length===1};
 });
 const error=axes.size?margin:rows.find(row=>row.error)?.error;
 return {rows,error,margins:[...axes].map(i=>['XY'[i],margins[i]]),male};
}

// Never switch to a nearby open end when the user actually clicked a
// blocked one. References remain on the source edge, not on the air move.
export function dovetailPickIssue(preview,hit){
 if(!preview)return;
 const matches=preview.rows.flatMap(row=>row.ends).filter(({point})=>Math.hypot(point[0]-hit.x,point[1]-hit.y)<epsilon);
 if(matches.length!==1)return matches.length?'Extremidade compartilhada. Selecione um canal de cada vez.':preview.error??straight;
 if(!matches[0].open)return preview.margins.length&&matches[0].reason===edge?margin:matches[0].reason;
}

export function drawDovetailAccess(ctx,project,preview){
 if(!preview)return;
 ctx.save();
 ctx.font='bold 12px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
 for(const row of preview.rows)for(const [i,{point,open}] of row.ends.entries()){
  const [x,y]=project(point),ink=open?'#86dcff':'#ff8691';
  ctx.beginPath();
  if(open){
   ctx.moveTo(x,y-6);ctx.lineTo(x+6,y);ctx.lineTo(x,y+6);ctx.lineTo(x-6,y);ctx.closePath();
  }else{
   ctx.moveTo(x-5,y-5);ctx.lineTo(x+5,y+5);ctx.moveTo(x+5,y-5);ctx.lineTo(x-5,y+5);
  }
  ctx.strokeStyle='#15202d';ctx.lineWidth=5;ctx.stroke();
  ctx.strokeStyle=ink;ctx.lineWidth=2.5;ctx.stroke();
  if(preview.rows.length===1){
   const label=i?'B':'A';
   ctx.lineWidth=4;ctx.strokeStyle='#15202d';ctx.fillStyle=ink;
   ctx.strokeText(label,x,y-18);ctx.fillText(label,x,y-18);
  }
 }
 ctx.restore();
}

export function initDovetailAccess(element,choose){
 const panel=document.createElement('div');
 panel.className='dovetail-access';panel.hidden=true;
 panel.innerHTML=`<div class="dovetail-key"><span>Abertura lateral</span><span>Extremidade bloqueada</span></div>
  <p class="hint" role="status"></p><b></b>`;
 const area=panel.cloneNode(true);
 area.id='dovetail-area-access';panel.id='dovetail-link-access';
 document.getElementById('area-summary')?.after(area);
 element.querySelector('#lead-enabled').closest('label').after(panel);
 const directions=document.createElement('div');
 directions.className='field-grid';directions.id='dovetail-directions';directions.hidden=true;
 element.querySelector('#lead-access').after(directions);
 const buttons=['A','B'].map((label,i)=>{
  const button=document.createElement('button');
  button.id='dovetail-start-'+label;button.type='button';
  button.onclick=()=>{
   const row=preview?.rows[0];
   if(!row?.ends[i]?.open||preview.rows.length!==1)return;
   choose(row.ends[i].point,row.ends[row.sameEnd?i:1-i].point);
  };
  directions.append(button);
  return button;
 });
 let preview=null;
 function sync(model,p){
  if(!p&&!preview)return;
  preview=dovetailAccessPreview(model,p);
  const row=preview?.rows.length===1?preview.rows[0]:null;
  const direction=row?.ends.some(end=>end.open);
  directions.hidden=!direction;
  element.querySelector('#lead-reverse').disabled=!!preview&&!preview.rows.some(item=>item.ends.length===2&&item.ends.every(end=>end.open));
  for(const node of [panel,area]){
   node.hidden=!preview;
   if(!preview)continue;
   node.classList.toggle('access-error',!!preview.error);
   const hint=preview.error??(preview.male?'Os dois flancos são usinados em sentidos opostos. Escolha o início do primeiro flanco.':
    row?.sameEnd?'Canal cego. A fresa retorna à mesma abertura antes de subir.':
    'Escolha o sentido em Ligações. Calcule para verificar a folga e a fixação.');
   node.querySelector('p').textContent=hint;
   node.querySelector('b').textContent=preview.margins.map(([axis,v])=>axis+' +'+v+' mm').join(' · ');
  }
  if(direction)buttons.forEach((button,i)=>{
   button.disabled=!row.ends[i].open;
   const start=i?'B':'A',end=i?'A':'B';
   button.textContent=preview.male?start+' → '+end+' → '+start:row.sameEnd?start+' ↩ '+start:start+' → '+end;
   button.title='Posição de entrada';
   const selected=(ref,q)=>ref?.mode!=='auto'&&ref?.x===q[0]&&ref?.y===q[1];
   const active=selected(p.leads?.entry,row.ends[i].point)&&selected(p.leads?.exit,row.ends[row.sameEnd?i:1-i].point);
   button.setAttribute('aria-pressed',String(active&&!button.disabled));
  });
 }
 return {sync,issue:hit=>dovetailPickIssue(preview,hit),paint:(ctx,project)=>drawDovetailAccess(ctx,project,preview),
  visible:()=>!!preview};
}
