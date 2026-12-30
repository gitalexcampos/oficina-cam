import {retainsPreclear} from './preclear-region.js';
import {leadPositions,leadPositionLimit} from '../cam/leads/options.js';
import {originPointLabel} from './unit-display.js';
import {initDovetailAccess} from './dovetail-access.js';

// The picker uses an operation's active geometry, never the entire drawing.
// Screen-space distances match the viewport zoom, XY references stay in model space.
export function pickLeadReference({paths,project,x,y,kind,endpoints=false,freeXY=false,tolerance=16}){
 if(kind==='point'&&freeXY&&!endpoints){
  // Invert the viewport projection. The stored XY is independent of the
  // selected work zero, view zoom, pan and in-plane rotation.
  if(!paths.length)return null;
  const z=paths[0].z??0,[u,v]=project([0,0,z]),a=project([1,0,z]),b=project([0,1,z]);
  const ax=a[0]-u,ay=a[1]-v,bx=b[0]-u,by=b[1]-v,det=ax*by-ay*bx;
  if(!Number.isFinite(det)||Math.abs(det)<1e-9)return null;
  const px=((x-u)*by-(y-v)*bx)/det,py=((y-v)*ax-(x-u)*ay)/det;
  return Number.isFinite(px)&&Number.isFinite(py)?{kind,x:px,y:py,z}:null;
 }
 let best=null,distance=tolerance;
 function candidate(point,z,type){
  const [u,v]=project([point[0],point[1],z]);
  const d=Math.hypot(x-u,y-v);
  if(d<distance){distance=d;best={x:point[0],y:point[1],z,kind:type};}
 }
 for(const {points,z=0,circle,vertices,centers=[]} of paths){
  if(!points?.length)continue;
  if(endpoints){
   for(const p of [points[0],points.at(-1)])candidate(p,z,'vertex');
  }else if(kind==='center'){
   if(circle)candidate(circle.center,z,kind);
  }else if(kind==='arc-center'){
   for(const c of centers)candidate(c,z,kind);
  }else if(kind==='vertex'){
   if(!circle)for(const point of vertices??points)candidate(point,z,kind);
  }else{
   for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i],p=project([a[0],a[1],z]),q=project([b[0],b[1],z]);
    const dx=q[0]-p[0],dy=q[1]-p[1],len=dx*dx+dy*dy;
    if(len<1e-12)continue;
    const t=Math.min(1,Math.max(0,((x-p[0])*dx+(y-p[1])*dy)/len));
    let px=a[0]+t*(b[0]-a[0]),py=a[1]+t*(b[1]-a[1]);
    if(circle){
     const [cx,cy]=circle.center,angle=Math.atan2(py-cy,px-cx);
     px=cx+circle.radius*Math.cos(angle);py=cy+circle.radius*Math.sin(angle);
    }
    candidate([px,py],z,'edge');
   }
  }
 }
 return best;
}

// STEP floors retain the points of their source wires after orientation.
// Only expose a circle center when the selected wire matches the full CAD
// profile. Polygonal mesh boundaries must never acquire fitted centers.
export function pocketLeadLoops(selections,profiles=[],displayZ){
 return selections.flatMap(({loops,planeZ})=>loops.map(loop=>{
  const source=profiles.find(p=>p.circle&&Math.abs(p.z-planeZ)<1e-5&&p.points.length===loop.length&&
   loop.every(([x,y],i)=>Math.hypot(x-p.points[i][0],y-p.points[i][1])<1e-5));
  return {points:[...loop,loop[0]],z:displayZ??planeZ,circle:source?.circle};
 }));
}

function positions(role){
 const prefix='lead-'+role+'-';
 return `<fieldset class="lead-position" id="${prefix}position"><legend><span>${role==='entry'?'Posição de entrada':'Posição de saída'}</span><span id="${prefix}count" class="lead-position-count" hidden></span></legend>
  <div class="field-grid">
   <label>Prioridade<select id="${prefix}mode">
    <option value="auto">Automática</option><option value="preferred">Preferencial</option><option value="required">Obrigatória</option>
    ${role==='entry'?'<option value="helix" hidden disabled>Hélice obrigatória com centro automático</option>':''}
   </select></label>
   <label>Referência<select id="${prefix}kind">
    <option value="edge">Sobre a linha ou arco</option><option value="vertex">Vértice</option>
    <option value="center">Centro do círculo</option><option value="arc-center">Centro do arco</option>
    <option value="point">Coordenadas XY</option>
   </select></label>
  </div>
  <div class="field-grid lead-buttons"><button type="button" aria-pressed="false" id="${prefix}pick">
   <span id="${prefix}start">${role==='entry'?'Marcar entrada':'Marcar saída'}</span><span id="${prefix}finish" hidden>Concluir seleção</span></button>
   <button type="button" id="${prefix}clear"><span id="${prefix}single">${role==='entry'?'Limpar entrada':'Limpar saída'}</span><span id="${prefix}all" hidden>Limpar pontos</span></button></div>
  <div class="lead-position-list" id="${prefix}list" hidden></div>
  <div class="field-grid" id="${prefix}xy">
   <label>X · mm<input type="number" id="${prefix}x" step="any"></label>
   <label>Y · mm<input type="number" id="${prefix}y" step="any"></label>
  </div>
  <button type="button" class="lead-position-add" id="${prefix}add" hidden>+ Nova posição XY</button>
 </fieldset>`;
}
function shape(side){
 const prefix='lead-'+side+'-';
 return `<fieldset class="lead-shape" id="lead-${side}"><legend>${side==='in'?'Aproximação':'Afastamento'}</legend>
  <div class="field-grid">
   <label>Tangente · mm<input id="${prefix}length" type="number" min="0" step="any" value="0"></label>
   <label>Raio horizontal · mm<input id="${prefix}radius" type="number" min="0" step="any" value="0"></label>
   <label>Ângulo do arco · °<input id="${prefix}angle" type="number" min="1" max="180" step="any" value="90"></label>
   <label>Raio vertical · mm<input id="${prefix}vertical" type="number" min="0" step="any" value="0"></label>
   <label class="lead-side">Lado do arco<select id="${prefix}side"><option value="auto">Automático</option><option value="left">Esquerda</option><option value="right">Direita</option></select></label>
  </div>
 </fieldset>`;
}
const roles=['entry','exit'],sides=['in','out'],shapeFields=['length','radius','angle','vertical','side'];
const reviewHint='O modelo mudou. Em Ligações, marque novamente ou limpe os pontos em vermelho. Confira a região em Geometria.';
const straight=()=>({length:0,radius:0,angle:90,vertical:0,side:'auto'});
export function initLeadUI({context,origin,toWork,fromWork,paths,geometryKey,preclearContext,preparePick,change,draw,status,formatTime}){
 const element=document.createElement('section');
 element.id='lead-options';
 element.innerHTML=`<h2>Entradas e saídas</h2>
  <label class="lead-check"><input id="lead-enabled" type="checkbox"> Personalizar entrada e saída</label>
  <p id="lead-finish-parallel" class="hint" hidden>O Paralelo 3D mantém as viradas entre passadas. A entrada e a saída usam extremos disponíveis de cada trecho independente.</p>
  <p id="lead-finish-z" class="hint" hidden>Em contornos fechados, marque uma entrada por grupo de níveis. A saída acompanha a emenda. Trechos abertos usam apenas as extremidades.</p>
  <p id="lead-finish-scallop" class="hint" hidden>Na Crista Constante, a preferência pode deslocar a emenda de um anel fechado independente. Trechos abertos ou já ligados usam apenas as extremidades.</p>
  <p id="lead-spatial" class="hint" hidden>No Desbaste 3D, a aproximação precede a entrada de cada trecho independente. O afastamento usa a área livre e mantém o sentido de corte.</p>
  <p id="lead-spatial-area" class="hint" hidden>Selecione cavidades em Geometria para indicar posições XY de entrada e saída.</p>
  <p id="lead-adaptive" class="hint" hidden>A aproximação começa acima do bloco, antes da hélice. A saída usa a área já usinada. O centro da hélice é validado automaticamente e o limite de carga é mantido.</p>
  <p id="lead-trochoidal" class="hint" hidden>No Trocoidal, a fresa se aproxima antes da hélice e se afasta pela área já usinada ao fim de cada camada. As medidas preservam as voltas trocoidais e o limite de carga.</p>
  <p id="lead-auto" class="hint" hidden>O modo automático escolhe o percurso de cada cavidade. Em cada camada, a aproximação vem antes da hélice e a saída usa a área já usinada. As ligações preservam os cortes e o limite de carga.</p>
  <p id="lead-profiles" class="hint">Escolha os perfis em Geometria. A posição preferencial permite uma alternativa segura. A obrigatória bloqueia o cálculo se não for atendida.</p>
  <p id="lead-pockets" class="hint" hidden>Clique nas cavidades para adicionar pontos. Esc conclui a seleção. Cada cavidade usa uma entrada e uma saída em todas as camadas. Sem marcação, a escolha é automática.</p>
  <div id="lead-settings" hidden>
   <div id="lead-preclear" hidden>
    <label class="lead-check"><input id="lead-precleared" type="checkbox"> Confirmo o desbaste prévio para aproximar a fresa junto à superfície</label>
    <p class="hint">Sem confirmação, a aproximação e o afastamento são feitos acima do bloco.</p>
   </div>
   <p id="lead-finish-stock" class="hint" hidden>Na região pré-desbastada, a aproximação e o afastamento podem remover parte do sobremetal de acabamento. Verifique a simulação.</p>
   <p id="lead-finish-review" class="hint" role="status" hidden>${reviewHint}</p>
   <div id="lead-follow" hidden><label class="lead-check"><input id="lead-follow-surface" type="checkbox" checked> Acompanhar a inclinação da superfície</label></div>
   <fieldset id="lead-finish-links" hidden>
    <legend>Entre passadas</legend>
    <label class="lead-check"><input id="lead-optimize-transfers" type="checkbox" aria-describedby="lead-transfer-help"> Otimizar transferências</label>
    <p class="hint" id="lead-transfer-help">Reduz a subida em Z entre níveis ou trechos quando há folga e ganho de tempo.</p>
    <label class="lead-check"><input id="lead-reduce-fragments" type="checkbox"> Unir trechos próximos</label>
    <p class="hint" id="lead-fragment-help">Conecta cortes próximos dentro da área selecionada. Se não houver folga, mantém a retração.</p>
    <p class="hint" id="lead-fragment-restricted" hidden>A união de trechos fica indisponível em múltiplas camadas ou com pré-desbaste automático.</p>
    <p class="hint" id="lead-fragment-confirm" hidden>Para unir trechos, confirme o desbaste prévio acima.</p>
    <p class="hint" id="lead-fragment-area" hidden>Para unir trechos, confirme o desbaste prévio na aba Geometria.</p>
    <div id="lead-finish-report" role="status" hidden>
     <dl>
      <dt>Trechos de corte</dt><dd id="lead-chain-count"></dd>
      <dt>Transferências otimizadas</dt><dd id="lead-transfer-count"></dd>
      <dt>Uniões de trechos</dt><dd id="lead-join-count"></dd>
      <dt>Retrações evitadas</dt><dd id="lead-retract-count"></dd>
      <dt>Economia estimada</dt><dd id="lead-saved-time"></dd>
     </dl>
     <p class="hint" id="lead-unchanged" hidden>Nenhuma alternativa mais rápida passou nas verificações. O percurso original foi mantido.</p>
    </div>
   </fieldset>
   <div id="lead-positions">
   <p id="lead-finish-tip" class="hint" hidden>Marque pontos na vista superior ou digite XY a partir do zero de trabalho. Esc conclui a seleção. Se um ponto for inviável, confira a alternativa calculada.</p>
   <div id="lead-direction"><label class="lead-check"><input id="lead-reverse" type="checkbox"> Inverter sentido do percurso</label></div>
   <p id="lead-spatial-tip" class="hint" hidden>Clique na cavidade ou digite XY a partir do zero de trabalho. A entrada sugere o centro da hélice e a saída, um ponto na área já usinada. Sem folga, o CAM busca uma alternativa segura.</p>
   <p id="lead-access" class="hint" hidden>Marque as extremidades do canal. Em canal cego, a saída usa a mesma abertura. A fresa só sobe após sair do canal.</p>
   <p id="lead-pocket-tip" class="hint" hidden>Pontos preferenciais na mesma cavidade são alternativas. Marque apenas um ponto obrigatório de cada tipo por cavidade. Se ele não for acessível, o cálculo será bloqueado.</p>
   <p class="hint" id="lead-helix-tip" hidden>O ponto define o centro da hélice. A órbita e o diâmetro varrido aparecem na prévia. Uma posição obrigatória não será deslocada.</p>
   ${positions('entry')}${positions('exit')}
   <p class="hint" id="lead-used" hidden><span>Centro da hélice usada</span> <span id="lead-used-coordinates" data-no-i18n></span></p>
   <p class="hint" id="lead-pocket-axis" hidden>Na borda ou no vértice, o CAM compensa o raio da fresa e o sobremetal. Centros e coordenadas XY indicam o eixo da fresa. Em Coordenadas XY, clique na cavidade ou digite a posição a partir do zero de trabalho.</p>
   <p class="hint" id="lead-tip">XY a partir do zero de trabalho. O centro indica uma preferência de posição, sem autorizar mergulho.</p>
   <p class="hint" id="lead-legend">Círculo vazio indica a posição pedida. Após o cálculo, verde indica entrada e laranja indica saída.</p>
   </div>
   <div id="lead-shapes">
    <p class="hint" id="lead-trace">Na Gravação em linha, os prolongamentos em profundidade de corte também removem material.</p>
    <p class="hint" id="lead-ramp">No Contorno 2D, a entrada em rampa é mantida.</p>
    ${shape('in')}
    <label class="lead-check"><input id="lead-match" type="checkbox" checked> Usar as mesmas medidas na saída</label>
    ${shape('out')}
    <p class="hint" id="lead-dimensions">Use zero para desativar cada medida. Em uma linha aberta, escolha o lado do arco no sentido do corte.</p>
    <p class="hint" id="lead-adaptive-dimensions" hidden>Use zero para desativar uma medida. Ajuste o diâmetro e o ângulo da hélice em Passadas.</p>
   </div>
  </div>`;
 const warning=document.createElement('p');
 warning.id='lead-warning';warning.hidden=true;warning.setAttribute('role','status');
 const missedNotice=document.createElement('span'),raisedNotice=document.createElement('span');
 missedNotice.textContent='A posição preferencial não pôde ser atendida. Confira a entrada e a saída calculadas.';
 raisedNotice.textContent='Algumas manobras de entrada ou saída só couberam acima do bloco. Confira o percurso calculado.';
 warning.append(missedNotice,' ',raisedNotice);
 const get=id=>element.querySelector('#lead-'+id);
 const field=(group,name)=>get(group+'-'+name);
 let picking=null,previousOrigin='',latestOrigin=null,confirmedStock=null;
 const refs={entry:[],exit:[]},active={entry:0,exit:0},listKeys={};
 const multiple=({operation,cavityCount,finishing}=context())=>finishing||operation==='adaptive2d'||operation==='contours2d'||operation==='adaptive3d'&&cavityCount>1;
 const freeXY=({operation,finishing}=context())=>finishing||['contours2d','adaptive3d','adaptive2d'].includes(operation);
 const planes=new WeakMap();
 function available(){return context().available;}
 const canJoin=state=>!!(state.finishing&&!state.restrictedFinish&&(state.allowPreclear?get('precleared').checked:state.regionPreclear?.checked));
 function reviewMessage(){
  return get('enabled').checked&&(context().finishing||context().operation==='adaptive2d')&&roles.some(role=>refs[role].some(ref=>ref.id==='review'))?reviewHint:'';
 }
 function number(input){return input.value.trim()===''?NaN:Number(input.value);}
 function read({draft=false}={}){
  if(!get('enabled').checked)return;
  const state=context();
  if(!state.available&&!draft)return;
  const adaptive=state.operation==='adaptive2d',spatial=state.operation==='adaptive3d';
  const option={enabled:true,reverse:!state.directed&&!adaptive&&!spatial&&!state.finishing&&get('reverse').checked,match:get('match').checked};
  if(state.finishing&&state.operation!=='zContour')option.followSurface=get('follow-surface').checked;
  if(state.allowPreclear&&get('precleared').checked)option.precleared=true;
  if(state.finishing&&get('optimize-transfers').checked)option.optimizeTransfers=true;
  if(canJoin(state)&&get('reduce-fragments').checked)option.reduceFragments=true;
  for(const key of roles){
   const mode=adaptive&&key==='exit'||spatial&&!state.cavityCount?'auto':field(key,'mode').value;
   const [first,...others]=refs[key];
   option[key]=mode==='auto'||mode==='helix'?{mode}:{...first,mode,kind:first?.kind??field(key,'kind').value};
   if(mode!=='auto'&&mode!=='helix'&&multiple(state)&&others.length)option[key].additional=others.map(ref=>({...ref}));
  }
  for(const key of sides){
   option[key]=state.shapes?Object.fromEntries(shapeFields.map(name=>{
    const input=field(key,name);
    return [name,name==='side'?input.value:number(input)];
   })):straight();
  }
  if(option.match)option.out={...option.in};
  return option;
 }
 function fillXY(role){
  const ref=refs[role][active[role]];
  const point=ref&&latestOrigin?toWork([ref.x,ref.y,0],latestOrigin):[];
  for(const [index,key] of ['x','y'].entries())field(role,key).value=Number.isFinite(point[index])?String(+point[index].toFixed(6)):'';
 }
 function clear(role){
  refs[role]=[];active[role]=0;
  const {operation,finishing,endpoints}=context();
  field(role,'mode').value='auto';field(role,'kind').value=finishing||['adaptive3d','adaptive2d'].includes(operation)?'point':endpoints?'vertex':'edge';
  fillXY(role);
 }
 function syncList(role,multi,originKey){
  const list=field(role,'list'),count=field(role,'count'),points=refs[role];
  const visible=multi&&points.length>0;
  list.hidden=count.hidden=field(role,'add').hidden=!visible;
  if(!visible){
   if(listKeys[role]){
    list.replaceChildren();count.textContent='';delete listKeys[role];
   }
   return;
  }
  field(role,'add').disabled=points.length>=leadPositionLimit||active[role]===points.length;
  const key=JSON.stringify([originKey,active[role],points]);
  if(listKeys[role]===key)return;
  listKeys[role]=key;
  count.textContent=String(points.length);
  const fragment=document.createDocumentFragment();
  const coordinate=n=>Number.isFinite(n)?String(+n.toFixed(3)):'—';
  for(const [i,ref] of points.entries()){
   const [x,y]=latestOrigin?toWork([ref.x,ref.y,0],latestOrigin):[];
   const row=document.createElement('div'),select=document.createElement('button'),remove=document.createElement('button');
   row.className='lead-position-row';
   select.type=remove.type='button';
   select.dataset.select=String(i);remove.dataset.remove=String(i);
   select.setAttribute('aria-pressed',String(i===active[role]));
   select.id='lead-'+role+'-position-'+i;
   const badge=document.createElement('b');
   badge.textContent=String(i+1);
   if(ref.id==='review'){badge.dataset.review='true';badge.textContent+=' !';}
   const xy=context().operation==='adaptive2d'&&Number.isFinite(x)&&Number.isFinite(y)?originPointLabel([x,y]):null;
   select.append(badge,xy??('X '+coordinate(x)+'   Y '+coordinate(y)));
   select.title='Editar posição';
   remove.textContent='×';
   remove.title='Remover posição';
   remove.setAttribute('aria-label',remove.title);
   remove.setAttribute('aria-describedby',select.id);
   row.append(select,remove);fragment.append(row);
  }
  list.replaceChildren(fragment);
  const selected=list.children[active[role]];
  if(selected){
   if(selected.offsetTop<list.scrollTop)list.scrollTop=selected.offsetTop;
   else if(selected.offsetTop+selected.offsetHeight>list.scrollTop+list.clientHeight)
    list.scrollTop=selected.offsetTop+selected.offsetHeight-list.clientHeight;
  }
 }
 function sync(){
  const state=context(),{available,shapes,endpoints,operation,strategy,cavityCount,finishing}=state;
  const adaptive=operation==='adaptive2d',spatial=operation==='adaptive3d',pointOnly=spatial||finishing;
  const positionsHidden=spatial&&!cavityCount;
  const helix=field('entry','mode').querySelector('option[value="helix"]');
  helix.hidden=helix.disabled=!adaptive;
  get('helix-tip').hidden=!adaptive;
  field('exit','position').hidden=adaptive;
  if(!available||!get('enabled').checked||positionsHidden)picking=null;
  get('spatial').hidden=!spatial;
  get('spatial-area').hidden=!spatial||!!cavityCount;
  get('direction').hidden=pointOnly||adaptive||!!state.directed;
  get('finish-parallel').hidden=operation!=='parallel';
  get('finish-z').hidden=operation!=='zContour';
  get('finish-scallop').hidden=operation!=='scallop';
  get('finish-tip').hidden=!finishing;
  get('finish-stock').hidden=!finishing;
  get('follow').hidden=!finishing||operation==='zContour';
  get('preclear').hidden=!state.allowPreclear;
  // A pre-roughing confirmation belongs to this stock, region, tool and
  // height range. Never carry it into another context, even for the same job.
  const precleared=get('precleared');
  if(!available||!state.allowPreclear||!get('enabled').checked)precleared.checked=false;
  const optimizing=available&&get('enabled').checked&&(get('optimize-transfers').checked||get('reduce-fragments').checked);
  const confirmation=state.allowPreclear?precleared:state.regionPreclear;
  if(confirmation?.checked){
   const current=preclearContext();
   const strict=state.allowPreclear||optimizing||state.refiningScallop;
   if(!retainsPreclear(confirmedStock,current,strict))confirmation.checked=false;
   confirmedStock=confirmation.checked?current:null;
  }else confirmedStock=null;
  get('finish-links').hidden=!finishing;
  const join=canJoin(state);
  get('reduce-fragments').disabled=!join;
  if(!join)get('reduce-fragments').checked=false;
  const reason=join?'help':state.restrictedFinish?'restricted':state.allowPreclear?'confirm':'area';
  for(const hint of ['help','restricted','confirm','area'])get('fragment-'+hint).hidden=hint!==reason;
  get('reduce-fragments').setAttribute('aria-describedby','lead-fragment-'+reason);
  get('spatial-tip').hidden=!spatial;
  get('adaptive').hidden=strategy!=='engagement';
  get('trochoidal').hidden=strategy!=='trochoidal';
  get('auto').hidden=strategy!=='auto';
  get('adaptive-dimensions').hidden=!adaptive&&!spatial;
  get('positions').hidden=positionsHidden;
  get('dimensions').hidden=adaptive||spatial;
  get('settings').hidden=!get('enabled').checked;
  get('shapes').hidden=!shapes;
  get('trace').hidden=operation!=='trace';get('ramp').hidden=operation!=='profile2d';
  get('profiles').hidden=get('tip').hidden=adaptive||pointOnly||operation==='contours2d';
  get('pockets').hidden=get('pocket-tip').hidden=get('pocket-axis').hidden=operation!=='contours2d';
  get('access').hidden=!endpoints;
  get('out').hidden=get('match').checked;
  const multi=multiple(state);
  // A preferred point belongs to the actual selected machining region.
  // Never carry it silently into another strategy's changed selection.
  const currentKey=(adaptive||finishing||spatial&&cavityCount)&&roles.some(role=>refs[role].length)?geometryKey():null;
  for(const role of roles){
   if(spatial&&!cavityCount||pointOnly&&refs[role].some(ref=>ref.id&&ref.id!==currentKey&&!(finishing&&ref.id==='review')))clear(role);
   const required=field(role,'mode').querySelector('option[value="required"]');
   required.hidden=required.disabled=pointOnly;
   field(role,'kind').disabled=pointOnly||adaptive;
   if(pointOnly||adaptive)field(role,'kind').value='point';
   if(adaptive)for(const ref of refs[role])if(ref.id&&ref.id!==currentKey)ref.id='review';
   field(role,'pick').setAttribute('aria-pressed',String(picking===role));
   field(role,'start').hidden=multi&&picking===role;
   field(role,'finish').hidden=!field(role,'start').hidden;
   field(role,'single').hidden=multi;
   field(role,'all').hidden=!multi;
  }
  get('finish-review').hidden=!reviewMessage();
  if(!available||!get('enabled').checked)return;
  latestOrigin=origin();
  const key=JSON.stringify([latestOrigin?.position,latestOrigin?.axes]);
  for(const role of roles){
   const kind=field(role,'kind'),mode=field(role,'mode').value;
   if(endpoints&&kind.value!=='point')kind.value='vertex';
   for(const option of kind.options)option.disabled=endpoints&&!['vertex','point'].includes(option.value);
   field(role,'clear').disabled=mode==='auto'&&!refs[role].length&&role!==picking;
   field(role,'xy').hidden=mode==='helix'||mode==='auto'&&kind.value!=='point';
   if(key!==previousOrigin)fillXY(role);
   syncList(role,multi,key);
  }
  previousOrigin=key;
  for(const key of sides){
   const noArc=number(field(key,'radius'))===0;
   field(key,'angle').disabled=field(key,'side').disabled=noArc;
  }
 }
 function stop(){if(!picking)return;picking=null;sync();draw();}
 function restore(value){
  picking=null;previousOrigin='';confirmedStock=null;
  get('enabled').checked=!!value?.enabled;
  get('reverse').checked=!!value?.reverse;
  get('follow-surface').checked=value?.followSurface!==false;
  get('precleared').checked=value?.precleared===true;
  get('optimize-transfers').checked=value?.optimizeTransfers===true;
  get('reduce-fragments').checked=value?.reduceFragments===true;
  get('finish-report').hidden=true;
  get('match').checked=value?.match!==false;
  for(const role of roles){
   const ref=value?.[role];
   clear(role);
   if(ref&&ref.mode!=='auto'){
    refs[role]=leadPositions(ref).map(({mode,...point})=>point);
    field(role,'mode').value=ref.mode;field(role,'kind').value=ref.kind??'point';
   }
  }
  for(const key of sides)for(const name of shapeFields)field(key,name).value=String(value?.[key]?.[name]??straight()[name]);
  for(const role of roles)field(role,'pick').setAttribute('aria-pressed','false');
  warning.hidden=true;
 }
 function setXY(role,ref){
  const mode=field(role,'mode');
  if(mode.value==='auto')mode.value='preferred';
  if(mode.value==='helix')mode.value='required';
  field(role,'kind').value=ref.kind;
  const next={kind:ref.kind,x:ref.x,y:ref.y,id:geometryKey()};
  refs[role][active[role]]=next;
  return next;
 }
 const dovetail=initDovetailAccess(element,(start,end)=>{
  picking=null;
  for(const [role,point] of [['entry',start],['exit',end]]){
   planes.set(setXY(role,{kind:'vertex',x:point[0],y:point[1]}),point[2]);
   fillXY(role);
  }
  sync();change();
 });
 const pickingTip='Clique para acrescentar pontos. Concluir seleção ou Esc mantém os pontos marcados.';
 for(const role of roles){
  field(role,'pick').onclick=()=>{
   if(picking===role){stop();return;}
   if(!paths().length){status('Selecione a geometria do corte antes de marcar uma posição.','error');return;}
   preparePick();
   const point=field(role,'kind').value==='point';
   if(point&&!freeXY())field(role,'kind').value=context().endpoints?'vertex':'edge';
   picking=role;sync();draw();
   status(multiple()?pickingTip:context().operation==='adaptive3d'?'Clique dentro da cavidade. Esc cancela a seleção.':'Clique na referência destacada. Esc cancela a seleção.');
  };
  field(role,'clear').onclick=()=>{picking=null;clear(role);sync();change();};
  field(role,'add').onclick=()=>{
   if(!multiple()||refs[role].length>=leadPositionLimit)return;
   picking=null;active[role]=refs[role].length;
   field(role,'kind').value='point';
   fillXY(role);sync();field(role,'x').focus();
  };
  field(role,'list').onclick=event=>{
   const button=event.target.closest('button');
   if(!button||!multiple())return;
   const remove=button.hasAttribute('data-remove'),index=Number(button.dataset.remove??button.dataset.select);
   if(!refs[role][index])return;
   picking=null;
   if(remove)refs[role].splice(index,1);
   if(!refs[role].length)clear(role);
   else{
    active[role]=Math.min(index,refs[role].length-1);
    field(role,'kind').value=refs[role][active[role]].kind;
    fillXY(role);
   }
   sync();
   if(remove)change();else draw();
  };
 }
 element.addEventListener('input',event=>{
  const fieldId=event.target.id.slice(5);
  for(const role of roles){
   if(fieldId===role+'-mode'&&['auto','helix'].includes(event.target.value)){
    const mode=event.target.value;
    clear(role);
    field(role,'mode').value=mode;
   }
   if(fieldId===role+'-kind'){
    if(picking===role||multiple()){sync();draw();return;}
    // Changing the snap mode does not silently rebind an existing reference.
   }
   if([role+'-x',role+'-y'].includes(fieldId)){
    const x=number(field(role,'x')),y=number(field(role,'y'));
    const point=Number.isFinite(x)&&Number.isFinite(y)&&latestOrigin?fromWork([x,y,0],latestOrigin):[NaN,NaN];
    setXY(role,{x:point[0],y:point[1],kind:'point'});
   }
  }
  picking=null;sync();change();
  if(fieldId.endsWith('-kind')&&event.target.value!=='point')status('Clique em Marcar entrada ou Marcar saída para substituir a posição.');
 });
 function pick(x,y,project){
  if(!picking||!project)return;
  const role=picking;
  const {endpoints}=context();
  const hit=pickLeadReference({paths:paths(),project,x,y,kind:field(role,'kind').value,endpoints,freeXY:freeXY()});
  if(!hit){status('Referência não encontrada. Clique mais perto da geometria selecionada ou escolha outro tipo.','error');return;}
  const issue=dovetail.issue(hit);
  if(issue){status(issue,'error');return;}
  if(multiple()){
   const index=refs[role].findIndex(ref=>Math.hypot(ref.x-hit.x,ref.y-hit.y)<1e-6);
   if(index<0&&refs[role].length>=leadPositionLimit){
    status('Limite de pontos atingido. Remova uma posição para adicionar outra.','error');return;
   }
   active[role]=index<0?refs[role].length:index;
  }else picking=null;
  planes.set(setXY(role,hit),hit.z);fillXY(role);sync();change();
  if(picking)status(pickingTip);
 }
 let lastReport=null,lastLocale='';
 function showFinishingReport(data){
  const box=get('finish-report');
  if(!data){if(!box.hidden)box.hidden=true;return;}
  const locale=element.ownerDocument.documentElement.lang||'en';
  if(!box.hidden&&lastReport===data&&lastLocale===locale)return;
  lastReport=data;lastLocale=locale;
  const {originalChains,finalChains,transfers,joins,avoidedRetracts,savedSeconds}=data;
  get('chain-count').textContent=originalChains+' → '+finalChains;
  get('transfer-count').textContent=String(transfers);
  get('join-count').textContent=String(joins);
  get('retract-count').textContent=String(avoidedRetracts);
  get('saved-time').textContent=savedSeconds>=60?formatTime(savedSeconds):savedSeconds.toLocaleString(locale,{maximumFractionDigits:2})+' s';
  get('unchanged').hidden=!!(transfers||joins);
  box.hidden=false;
 }
 function paint(ctx,project,result,z){
  const active=get('enabled').checked&&available(),markers=active?result?.leadMarkers??[]:[];
  showFinishingReport(active&&result?.finishingLinks);
  const missed=markers.some(m=>m.requested&&!m.matched);
  const raised=active&&(result?.spatialLeads?.raised>0||result?.finishingLeads?.raised>0);
  if(missedNotice.hidden===missed)missedNotice.hidden=!missed;
  if(raisedNotice.hidden===raised)raisedNotice.hidden=!raised;
  const show=missed||raised;
  if(warning.hidden===show)warning.hidden=!show;
  if(!result||picking)dovetail.paint(ctx,project);
  const {operation,diameter,orbitDiameter}=context();
  const adaptive=operation==='adaptive2d';
  const centers=markers.filter(m=>adaptive&&m.orbit>0);
  const label=get('used-coordinates');
  get('used').hidden=!centers.length;
  const coordinates=centers.map(m=>originPointLabel(toWork(m.actual,result.origin).slice(0,2))).join(' · ');
  if(label.textContent!==coordinates)label.textContent=coordinates;
  if(!active)return;
  ctx.save();
  function orbitPreview([x,y,h],orbit,color){
   if(!(orbit>0&&diameter>0))return;
   mark([x+orbit,y,h],color,3,true);
   for(const radius of [orbit,orbit+diameter/2]){
    ctx.beginPath();
    for(let k=0;k<=64;k++){
     const angle=k*Math.PI/32;
     const [u,v]=project([x+radius*Math.cos(angle),y+radius*Math.sin(angle),h]);
     if(k===0)ctx.moveTo(u,v);
     else ctx.lineTo(u,v);
    }
    ctx.lineWidth=1.5;
    ctx.strokeStyle=color;
    ctx.setLineDash(radius===orbit?[4,3]:[]);
    ctx.stroke();
   }
  }
  function mark(point,color,radius,filled=false){
   if(!point||!Number.isFinite(point[0])||!Number.isFinite(point[1]))return;
   const [u,v]=project([point[0],point[1],point[2]??z]);
   ctx.beginPath();ctx.arc(u,v,radius,0,2*Math.PI);ctx.strokeStyle='#172233';ctx.lineWidth=4;ctx.stroke();
   ctx.strokeStyle=ctx.fillStyle=color;ctx.lineWidth=2;
   if(filled)ctx.fill();else ctx.stroke();
  }
  if(picking&&!dovetail.visible()){
   const kind=field(picking,'kind').value;
   for(const {points,circle,centers,vertices,z:height=z} of paths()){
    let candidates=[];
    if(context().endpoints)candidates=[points[0],points.at(-1)];
    else if(kind==='center'&&circle)candidates=[circle.center];
    else if(kind==='arc-center')candidates=centers??[];
    else if(kind==='vertex'&&!circle)candidates=vertices??points;
    // Avoid covering an entire silhouette with thousands of overlapping dots.
    if(candidates.length<=300)for(const point of candidates)if(point)mark([point[0],point[1],height],'#91daff',3,true);
   }
  }
  for(const role of roles){
   const color=role==='entry'?'#55efae':'#ffac52';
   const multi=multiple();
   for(const [i,ref] of refs[role].entries()){
    if(!Number.isFinite(ref.x)||!Number.isFinite(ref.y))continue;
    // Reconstruct only the display plane after reopening. XY stays tied
    // to the original reference, even if the model has changed since.
    if(!planes.has(ref)){
     const hit=pickLeadReference({paths:paths(),project:p=>p,x:ref.x,y:ref.y,kind:ref.kind,tolerance:.01,freeXY:freeXY()});
     planes.set(ref,hit?.z??z);
    }
    const missed=markers.some(m=>m.role===role&&m.requested&&!m.matched&&
     (!multi||Math.hypot(m.requested[0]-ref.x,m.requested[1]-ref.y)<1e-6));
    const point=[ref.x,ref.y,planes.get(ref)],ink=missed||ref.id==='review'?'#ff7a88':color;
    if(adaptive&&(!centers.length||missed))orbitPreview(point,(orbitDiameter||diameter/2)/2,ink);
    mark(point,ink,role==='entry'?10:7);
    if(multi){
     const [u,v]=project(point),entry=role==='entry';
     const x=u+(entry?-15:15),y=v+(entry?-14:14);
     ctx.font='bold 12px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
     ctx.lineWidth=4;ctx.strokeStyle='#172233';ctx.fillStyle=ink;
     ctx.strokeText(String(i+1),x,y);ctx.fillText(String(i+1),x,y);
    }
   }
   for(const m of markers)if(m.role===role){
    if(adaptive&&m.orbit)orbitPreview(m.actual,m.orbit,color);
    mark(m.actual,color,role==='entry'?5:3,true);
   }
  }
  ctx.restore();
 }
 // Include lateral air endpoints and the whole lead in Fit, even if the
 // selected line lies exactly on a stock boundary. Process each result once.
 const frames=new WeakMap();
 function framingPoints(result){
  if(!result?.leadMarkers?.length||!get('enabled').checked||!available())return [];
  if(!frames.has(result)){
   const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
   for(const row of result.paths)for(const q of row)for(let k=0;k<3;k++){
    lo[k]=Math.min(lo[k],q[k]);hi[k]=Math.max(hi[k],q[k]);
   }
   const corners=[];
   if(lo.every(Number.isFinite))for(const x of [lo[0],hi[0]])for(const y of [lo[1],hi[1]])for(const z of [lo[2],hi[2]])corners.push([x,y,z]);
   frames.set(result,corners);
  }
  return frames.get(result);
 }
 return {element,warning,available,read,restore,sync,syncDovetail:dovetail.sync,stop,pick,paint,framingPoints,reviewMessage,picking:()=>picking};
}
