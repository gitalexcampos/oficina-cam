import {CAM_HELP,CAM_COMMAND_HELP,CAM_TAB_HELP} from './help-content.js';

// Illustrations are local SVG schematics; all help text is inserted as text.
const camHelpDrawings={
 'stock-xy':'<rect x="43" y="16" width="174" height="80" rx="5" class="stock"/><rect x="75" y="33" width="110" height="46" rx="3" class="part"/><path d="M43 56h30m114 0h30M130 16v15m0 50v15" class="dimension"/><text x="53" y="49">X</text><text x="200" y="49">X</text><text x="137" y="28">Y</text><text x="137" y="94">Y</text>',
 'stock-z':'<rect x="52" y="14" width="156" height="88" rx="3" class="stock"/><path d="M80 40h100v38H80z" class="part"/><path d="M64 14v26m0 38v24M56 40h18m-18 38h18" class="dimension"/><text x="91" y="30">margem superior</text><text x="92" y="94">margem inferior</text>',
 origin:'<path d="M63 31h134v58H63z" class="stock"/><path d="M63 89h95m-95 0V40m0 49-23 17" class="dimension"/><circle cx="63" cy="89" r="5" class="zero"/><text x="166" y="94">X+</text><text x="53" y="30">Y+</text><text x="20" y="110">G54</text><circle cx="197" cy="31" r="3"/><circle cx="130" cy="60" r="3"/><circle cx="197" cy="89" r="3"/>',
 rotation:'<rect x="87" y="31" width="86" height="56" rx="3" transform="rotate(-18 130 59)" class="part"/><path d="M60 78a76 45 0 1 1 142 6m-13-1 14 1 2-14" class="cut"/><text x="116" y="65">STL</text>',
 'tool-flat':'<path d="M105 12h50v79h-50z" class="part"/><path d="m106 61 49-29m-49 48 49-29M105 101h50M166 30v61" class="dimension"/><text x="122" y="113">Ø</text><text x="175" y="66">Corte útil</text>',
 'tool-ball':'<path d="M105 12h50v58a25 25 0 0 1-50 0z" class="part"/><path d="M105 103h50m-25-33 18 18" class="dimension"/><text x="122" y="114">Ø</text><text x="153" y="83">R = Ø/2</text>',
 'tool-taper':'<path d="M88 14h84l-30 74a12 12 0 0 1-24 0z" class="part"/><path d="M130 13v75m0-52q15 0 29 6M117 105h26" class="dimension"/><text x="164" y="48">α por lado</text><text x="108" y="117">Ø ponta</text>',
 stepover:'<path d="M49 30h162M49 57h162M49 84h162" class="cut"/><circle cx="105" cy="57" r="21" class="tool"/><path d="M222 30v27m-6-27h12m-12 27h12" class="dimension"/><text x="44" y="109">distância entre passadas em XY</text>',
 stepdown:'<path d="M49 25h160v75H49z" class="stock"/><path d="M49 48h160M49 76h160" class="cut"/><path d="M223 25v23m-6-23h12m-12 23h12" class="dimension"/><text x="64" y="113">descida de uma camada em Z</text>',
 stepup:'<path d="M63 92h37V70h31V48h32V26h35" class="part-line"/><path d="M72 86h21m15-22h16m15-22h17m15-22h20" class="cut"/><path d="M218 88V31m-7 9 7-9 7 9" class="dimension"/><text x="61" y="113">subidas menores junto à parede</text>',
 heights:'<path d="M70 39h120v57H70z" class="part"/><path d="M36 28h188" class="upper"/><path d="M36 83h188" class="lower"/><text x="40" y="19">linha superior</text><text x="40" y="111">linha inferior</text><path d="M211 31v49" class="dimension"/>',
 helix:'<path d="M81 31v60c0 18 98 18 98 0V31" class="stock"/><ellipse cx="130" cy="31" rx="49" ry="14" class="stock"/><path d="M159 27c-53-22-79 12-29 17s50-18 0-18-50 24 0 29 50-18 0-18-50 24 0 29 50-18 0-18-50 24 0 29" class="entry"/><path d="M103 94h54" class="dimension"/><text x="83" y="113">órbita do centro da fresa</text>',
 parallel:'<path d="M38 74q38-70 82-22t101-16M38 85q38-70 82-22t101-16M38 96q38-70 82-22t101-16" class="cut"/><text x="74" y="113">acompanha a superfície</text>',
 contour:'<rect x="52" y="18" width="156" height="83" rx="36" class="stock"/><rect x="62" y="28" width="136" height="63" rx="27" class="cut"/><rect x="72" y="38" width="116" height="43" rx="19" class="cut"/><rect x="82" y="48" width="96" height="23" rx="11" class="cut"/>',
 'contour-side':'<text x="35" y="14">Interna</text><text x="165" y="14">Externa</text><rect x="18" y="30" width="100" height="66" rx="25" class="part"/><rect x="28" y="40" width="80" height="46" rx="18" class="cut"/><rect x="164" y="40" width="62" height="46" rx="16" class="part"/><rect x="153" y="29" width="84" height="68" rx="26" class="cut"/><text x="23" y="114">dentro do limite</text><text x="151" y="114">fora do limite</text>',
 'flat-finish':'<text x="12" y="15">Cobertura da área</text><rect x="14" y="31" width="111" height="65" rx="23" class="stock"/><rect x="23" y="40" width="93" height="47" rx="19" class="cut"/><rect x="32" y="49" width="75" height="29" rx="12" class="cut"/><rect x="41" y="58" width="57" height="11" rx="5" class="cut"/><path d="M116 63.5H98M49 63.5h41" class="cut"/><text x="140" y="15">Proteção das paredes</text><path d="M145 34h23v43h77v18H145z" class="part"/><path d="M168 34h10v43" class="dimension"/><path d="M195 29h12v48h-12z M195 59h12 M195 67l12-8 M195 75l12-8" class="tool"/><path d="M178 77h67" class="cut"/><path d="M180 45h13 M180 42v6 M193 42v6" class="dimension"/><text x="181" y="91">Haste livre</text><text x="15" y="115">Contornos no mesmo plano Z</text>',
 profile:'<text x="13" y="15">Dentro ou fora da silhueta</text><rect x="24" y="32" width="79" height="42" rx="16" class="part"/><rect x="32" y="40" width="63" height="26" rx="10" class="cut"/><rect x="160" y="39" width="57" height="30" rx="10" class="part"/><rect x="151" y="30" width="75" height="48" rx="18" class="cut"/><path d="M23 87 62 109" class="entry"/><path d="M62 109h40l8-13h19l8 13h90" class="cut"/><text x="139" y="95">rampa e guias</text>',
 adaptive3d:`<text x="12" y="13">1 · Contornos em camadas de Z</text>
  <path d="m34 50 96-25 96 25-96 25Z M34 50v40l96 25 96-25V50 M130 75v40" class="stock"/>
  <g transform="matrix(1 .26 -1 .26 130 52)" opacity=".4"><rect x="-47" y="-38" width="94" height="76" rx="14" class="cut"/></g>
  <g transform="matrix(1 .26 -1 .26 130 70)" opacity=".65"><rect x="-47" y="-38" width="94" height="76" rx="14" class="cut"/></g>
  <g transform="matrix(1 .26 -1 .26 130 88)"><rect x="-47" y="-38" width="94" height="76" rx="14" class="cut"/><rect x="-34" y="-25" width="68" height="50" rx="12" class="cut"/><rect x="-21" y="-12" width="42" height="24" rx="10" class="cut"/></g>
  <path d="M95 47c-26-9-32 7-11 10s25-10 5-10-23 17-3 20 25-10 5-10-23 17-3 20 25-10 5-10-23 17-3 20" class="entry"/>
  <path d="M17 43v51m-5-7 5 7 5-7" class="dimension"/><text x="9" y="36">Z</text>
  <path d="M12 124h236" fill="none" stroke="#3f5368" stroke-width="1"/>
  <text x="12" y="142">2 · Subidas menores junto à parede</text>
  <path d="M34 156h55l70 43h65v9H34Z" class="part"/>
  <path d="M151 194h27M135 184h27M119 174h27M102 164h27" class="cut"/>
  <path d="m216 190-43-27m3 8-3-8 9-1" class="dimension"/>`,
 face:'<path d="M55 46h141v53H55z" class="stock"/><path d="M37 46h180" class="cut"/><path d="M77 8h24v38H77z" class="part"/><text x="113" y="23">topo do bloco</text>',
 tolerance:'<path d="M31 92q53-112 106-42t94-21" class="part-line"/><path d="M31 92 46 65 63 45 81 35 99 36 118 45 137 50 158 69 180 72 199 63 217 47 231 29" class="cut"/><g class="samples"><circle cx="31" cy="92" r="3"/><circle cx="63" cy="45" r="3"/><circle cx="81" cy="35" r="3"/><circle cx="99" cy="36" r="3"/><circle cx="137" cy="50" r="3"/><circle cx="180" cy="72" r="3"/><circle cx="199" cy="63" r="3"/><circle cx="231" cy="29" r="3"/></g><text x="57" y="112">mais pontos onde a curva muda</text>'
};

export function initContextHelp(){
 const doc=document,win=window,delay=1500;
 const popup=doc.createElement('div');popup.id='cam-context-help';popup.className='cam-context-help';popup.setAttribute('role','tooltip');popup.hidden=true;doc.body.append(popup);
 let anchor=null,shown=null,timer=0,exitTimer=0,lastPoint=null,keyboard=false,dismissed=null;
 const listen=(node,type,fn,options)=>node.addEventListener(type,fn,options);
 function resolve(target){
  if(!(target instanceof Element)||popup.contains(target))return null;
  let node=target.closest('button,input,select,textarea,label,[data-cam-help]');
  if(!node)return null;
  const label=node.tagName==='LABEL'?node:null;
  if(label)node=label.control??label.querySelector('input,select,textarea')??label;
  let info=CAM_HELP[node.id]??CAM_COMMAND_HELP[node.dataset.camHelp]??CAM_COMMAND_HELP[node.dataset.op]??CAM_TAB_HELP[node.dataset.page];
  if(info&&node.disabled&&['face','rough','adaptive3d','contours2d','parallel'].includes(node.dataset.op??node.dataset.camHelp))info={...info,text:info.text+' O tipo da operação salva não pode ser alterado durante a edição. Use Nova operação para escolher esta estratégia.'};
  if(!info&&node.hasAttribute('data-origin-point'))info={title:'Posição do zero em XY',text:'Define '+node.getAttribute('aria-label')+' como origem XY, usando os limites do bloco ou do modelo escolhidos acima. A altura do zero é definida separadamente em Referência Z.',diagram:'origin'};
  if(!info&&node.hasAttribute('data-rotate-axis'))info={title:'Girar a peça em 90°',text:'Acrescenta '+node.dataset.rotateStep+'° à rotação em '+['X','Y','Z'][Number(node.dataset.rotateAxis)]+'. Aplica a orientação e ajusta o bloco à peça girada, conservando as margens.',diagram:'rotation'};
  return info?{node:label&&!node.getClientRects().length?label:node,info}:null;
 }
 function removeDescription(node){if(!node)return;const ids=(node.getAttribute('aria-describedby')??'').split(/\s+/).filter(id=>id&&id!==popup.id);if(ids.length)node.setAttribute('aria-describedby',ids.join(' '));else node.removeAttribute('aria-describedby');}
 function hide(){win.clearTimeout(timer);win.clearTimeout(exitTimer);timer=exitTimer=0;removeDescription(shown);shown=null;popup.hidden=true;}
 function visible(node){const rect=node.getBoundingClientRect();return node.isConnected&&node.getClientRects().length&&!node.closest('[hidden]')&&rect.bottom>0&&rect.top<win.innerHeight&&rect.right>0&&rect.left<win.innerWidth;}
 function position(node){
  const r=node.getBoundingClientRect(),p=popup.getBoundingClientRect(),gap=12,pad=10;
  let left=r.right+gap,top=r.top;
  if(left+p.width>win.innerWidth-pad)left=r.left-p.width-gap;
  if(left<pad){left=r.left;top=r.bottom+gap;if(top+p.height>win.innerHeight-pad)top=r.top-p.height-gap;}
  popup.style.left=Math.max(pad,Math.min(left,win.innerWidth-p.width-pad))+'px';
  popup.style.top=Math.max(pad,Math.min(top,win.innerHeight-p.height-pad))+'px';
 }
 function show(item){
  if(anchor?.node!==item.node||dismissed===item.node||!visible(item.node))return;
  const title=doc.createElement('strong'),body=doc.createElement('p'),hint=doc.createElement('small');title.textContent=item.info.title;body.textContent=item.info.text;hint.textContent=hold?'×':'Esc para fechar';popup.replaceChildren(title,body);
  if(camHelpDrawings[item.info.diagram]){const drawing=doc.createElement('div');drawing.className='cam-help-diagram';drawing.setAttribute('aria-hidden','true');drawing.dataset.diagram=item.info.diagram;drawing.innerHTML='<svg viewBox="0 0 260 '+(item.info.diagram==='adaptive3d'?218:120)+'" xmlns="http://www.w3.org/2000/svg">'+camHelpDrawings[item.info.diagram]+'</svg>';popup.append(drawing);}
  popup.append(hint);popup.hidden=false;shown=item.node;
  const ids=new Set((shown.getAttribute('aria-describedby')??'').split(/\s+/).filter(Boolean));ids.add(popup.id);shown.setAttribute('aria-describedby',[...ids].join(' '));position(shown);
 }
 function schedule(item){win.clearTimeout(timer);timer=win.setTimeout(()=>{timer=0;show(item);},delay);}
 function enter(item,point){
  win.clearTimeout(exitTimer);
  if(!item){if(shown)exitTimer=win.setTimeout(()=>{hide();anchor=null;},220);else{hide();anchor=null;}return;}
  if(anchor?.node===item.node)return;
  hide();anchor=item;lastPoint=point;dismissed=null;
  // Avoid competing native title bubbles on controls with contextual help.
  if(item.node.hasAttribute('title'))item.node.removeAttribute('title');
  schedule(item);
 }
 listen(doc,'pointerover',event=>{if(event.pointerType==='touch')return;if(popup.contains(event.target)){win.clearTimeout(exitTimer);return;}enter(resolve(event.target),{x:event.clientX,y:event.clientY});});
 listen(doc,'pointermove',event=>{
  if(event.pointerType==='touch'||event.buttons||popup.contains(event.target))return;
  if(!anchor){enter(resolve(event.target),{x:event.clientX,y:event.clientY});return;}
  if(shown||dismissed===anchor.node)return;
  if(!lastPoint||Math.hypot(event.clientX-lastPoint.x,event.clientY-lastPoint.y)>4){lastPoint={x:event.clientX,y:event.clientY};schedule(anchor);}
 });
 listen(doc,'pointerout',event=>{if(event.pointerType==='touch')return;if(popup.contains(event.relatedTarget)){win.clearTimeout(exitTimer);return;}const next=resolve(event.relatedTarget);if(next?.node===anchor?.node)return;enter(next,next?{x:event.clientX,y:event.clientY}:null);});
 listen(doc,'focusin',event=>{if(keyboard)enter(resolve(event.target),null);});
 listen(doc,'focusout',event=>{if(keyboard&&resolve(event.relatedTarget)?.node!==anchor?.node){hide();anchor=null;}});
 listen(doc,'pointerdown',()=>{keyboard=false;dismissed=anchor?.node;hide();},true);
 // A deliberate hold opens the same help as hover. Suppress only the resulting tap.
 let hold=null,shownByTouch=false;
 listen(doc,'pointerdown',event=>{
  shownByTouch=false;
  hold=null;
  if(event.pointerType!=='touch'||!event.isPrimary||!doc.body?.classList?.contains('tablet'))return;
  const target=resolve(event.target);
  if(!target)return;
  hold={id:event.pointerId,x:event.clientX,y:event.clientY};
  anchor=target;
  dismissed=null;
  timer=win.setTimeout(()=>{
   if(!hold)return;
   show(target);
   shownByTouch=shown===target.node;
  },650);
 },true);
 listen(doc,'pointermove',event=>{
  if(hold&&hold.id===event.pointerId&&Math.hypot(event.clientX-hold.x,event.clientY-hold.y)>9){
   hold=null;
   hide();
  }
 },true);
 for(const name of ['pointerup','pointercancel'])listen(doc,name,event=>{
  if(!hold||hold.id!==event.pointerId)return;
  win.clearTimeout(timer);
  hold=null;
 },true);
 listen(doc,'click',event=>{
  if(!shownByTouch)return;
  shownByTouch=false;
  event.preventDefault();
  event.stopImmediatePropagation();
 },true);
 listen(doc,'keydown',event=>{
  if(event.key==='Escape'){const wasOpen=!popup.hidden;dismissed=anchor?.node;hide();if(wasOpen){event.preventDefault();event.stopImmediatePropagation();}return;}
  if(event.key==='Tab'){keyboard=true;hide();anchor=null;}else if(event.key!=='Shift'){dismissed=anchor?.node;hide();}
 },true);
 listen(doc,'input',()=>{dismissed=anchor?.node;hide();},true);
 listen(doc,'scroll',event=>{if(!popup.contains(event.target)){hide();anchor=null;}},true);
 listen(win,'resize',()=>{hide();anchor=null;});
 listen(win,'blur',()=>{hide();anchor=null;});
 listen(doc,'visibilitychange',()=>{if(doc.hidden){hide();anchor=null;}});
 // A panel may disappear without mouse motion (e.g. operation completes).
 new MutationObserver(()=>{if(anchor&&!visible(anchor.node)){hide();anchor=null;}}).observe(doc.querySelector('main'),{subtree:true,attributes:true,attributeFilter:['hidden','style'],childList:true});
 return {hide};
}
