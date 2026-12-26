import {pluginText} from './plugin-labels.js';
import {rotaryContract} from './plugin-rotary.js';

// Orthographic development of the actual simulated occupancy grid. Read the
// outer radial cells in the stock frame, keeping the seam fixed at the top.
export function drawRotary(canvas,review,sim){
 const ctx=canvas.getContext('2d');
 ctx.resetTransform();ctx.clearRect(0,0,canvas.width,canvas.height);
 if(!review)return;
 const {job,result}=review,{config:{length,width,reverse},indexed,frame}=job;
 const x=u=>54+414*(u/length+.5),y=a=>24+202*a/360;
 ctx.fillStyle='#627e91';ctx.fillRect(54,24,414,202);
 if(sim){
  const {cells,nx,ny,nz,dx,dy,dz,x0,y0,z0}=sim.stock;
  ctx.fillStyle='#103546';
  for(let j=0;j<101;j++){
   const a=(j+.5)*2*Math.PI/101,s=Math.sin(a),c=Math.cos(a);
   // Sample inside the original surface to avoid empty boundary voxels.
   const radius=width/2-Math.hypot(dy,dz)/2;
   const row=Math.floor((radius*s-y0)/dy),layer=Math.floor((radius*c-z0)/dz);
   for(let i=0;i<nx;i++)if(!cells[(layer*ny+row)*nx+i])
    ctx.fillRect(x(x0+i*dx),24+2*j,414/nx+.2,2);
  }
 }
 ctx.font='14px sans-serif';ctx.fillStyle='#eff6ff';
 ctx.fillText(frame.axial+' −'+length/2+' mm',54,15);
 ctx.fillText(frame.axial+' +'+length/2+' mm',379,15);
 for(let a=0;a<=360;a+=60){
  ctx.strokeStyle='#a2bbcc88';ctx.beginPath();ctx.moveTo(54,y(a));ctx.lineTo(468,y(a));ctx.stroke();
  ctx.fillText((reverse?-a:a)+'°',4,y(a)+5);
 }
 ctx.strokeStyle='#a1f4ff';ctx.lineWidth=2.5;
 for(const [i,path] of result.external.paths.entries()){
  ctx.beginPath();
  for(const [j,[u,v]] of path.entries()){
   const Y=y(indexed?i*60:v*360/(Math.PI*width));
   if(j)ctx.lineTo(x(u),Y);else ctx.moveTo(x(u),Y);
  }
  ctx.stroke();
 }
 if(sim){
  const [u,,z]=sim.position,axial=u-(indexed?length/2:0),h=z+(indexed?width/2:0);
  ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(x(axial),y(Math.abs(sim.angle)),5,0,2*Math.PI);ctx.fill();
  ctx.fillText(frame.axial+axial.toFixed(3)+'  Z'+h.toFixed(3)+'  '+frame.letter+sim.angle.toFixed(3)+'°',54,249);
 }
}

const commands=['face','contours2d','profile2d','adaptive3d','parallel','zContour','scallop','drill','rough','model','relief','trace'];
export function proposedEditors(result,eligible){
 if(result.kind!=='message')throw Error('invalid');
 const ids=JSON.parse(result.text);
 if(!Array.isArray(ids)||!ids.length||ids.length>commands.length||new Set(ids).size!==ids.length||
  !ids.every(id=>commands.includes(id)))throw Error('invalid');
 return ids.filter(id=>eligible.includes(id));
}
export function rotaryEditors(command,{pluginProject:{rotary:port},getLanguage,ribbon},done){
 const t=key=>pluginText(getLanguage(),key);
 const dialog=document.createElement('dialog');
 dialog.id='plugin-cuts';dialog.dataset.i18nSkip='';dialog.setAttribute('aria-labelledby','cuts-name');
 dialog.style.setProperty('--cuts-top',Math.ceil(ribbon.getBoundingClientRect().bottom)+6+'px');
 function add(tag,text,id,parent=dialog){
  const el=document.createElement(tag);el.textContent=text;el.id='cuts-'+id;parent.append(el);return el;
 }
 add('h2',command.name,'name');add('small',command.id+' · '+command.version,'id');
 const status=add('p',t('working'),'status'),actions=add('div','','actions');
 const closeButton=add('button',t('cancel'),'cancel',actions);
 let closed=false,lease,supervisor,timer;
 const start=JSON.stringify(port.context()),mount=port.mount();
 function close(){
  if(closed)return;
  closed=true;supervisor?.cancel();clearInterval(timer);lease?.signal.removeEventListener('abort',close);
  dialog.close();dialog.remove();done();
 }
 function check(){
  if(closed||document.hidden||lease?.signal.aborted||!port.context()||JSON.stringify(port.context())!==start||
   port.mount()!==mount||!command.operation.mounts.includes(mount))throw Error('stale');
 }
 function failed(){
  supervisor?.cancel();
  if(!closed){status.textContent=t('rotaryEditors');actions.replaceChildren(closeButton);}
 }
 async function offer(){
  check();
  const {installedPlugins,pluginSupervisor}=await import('./plugin-runtime.js');
  const {token,id,action}=command;
  check();lease=await installedPlugins().lease(token,id,action);check();
  rotaryContract(command,lease,port.context());lease.signal.addEventListener('abort',close,{once:true});
  const eligible=port.editors();
  if(!eligible.length)throw Error('setup');
  timer=setInterval(()=>{try{check();}catch{close();}},200);
  supervisor=pluginSupervisor(port.context);
  const response=await supervisor.run({id,token,action,input:null});
  await lease.assertCurrent();check();
  const ids=proposedEditors(response,eligible);
  if(!ids.length)throw Error('setup');
  status.textContent=mount+' · '+t('rotaryOpen');
  for(const id of ids){
   const button=add('button',t('rotary_'+id),'native-'+id,actions);
   button.onclick=async e=>{
    if(!e.isTrusted||closed||button.disabled)return;
    for(const item of actions.children)if(item!==closeButton)item.disabled=true;
    try{
     await port.ready();await lease.assertCurrent();check();
     if(!port.editors().includes(id))throw Error('stale');
     port.open(id);close();
    }catch{failed();}
   };
  }
  actions.append(closeButton);
 }
 closeButton.onclick=close;dialog.onclose=close;
 dialog.onkeydown=e=>{e.stopPropagation();if(e.key==='Escape'){e.preventDefault();close();}};
 document.body.append(dialog);dialog.show();void offer().catch(failed);
 return close;
}
