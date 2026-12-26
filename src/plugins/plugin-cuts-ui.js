import {cutContract,reviewRecipe,candidateSetup,rectangleSelection,cutterFields,prepareCuts,acceptCuts,stageCuts} from './plugin-cuts.js';
import {pluginText} from './plugin-labels.js';
import {rotaryContract,rotarySetup,rotaryFields,prepareRotary,acceptRotary,stageRotary} from './plugin-rotary.js';
import {drawRotary,rotaryEditors} from './plugin-rotary-ui.js';

function node(parent,tag,text,id){
 const el=document.createElement(tag);
 if(text!==undefined)el.textContent=text;
 if(id)el.id='cuts-'+id;
 parent.append(el);
 return el;
}
function button(parent,text,id,fn){
 const b=node(parent,'button',text,id);
 b.type='button';
 b.onclick=event=>{if(event.isTrusted&&!b.disabled)fn();};
 return b;
}
function draw(canvas,view,boxes,review,sim){
 const ctx=canvas.getContext('2d'),[w,h]=view.size;
 const scale=Math.min((canvas.width-16)/w,(canvas.height-16)/h);
 ctx.resetTransform();ctx.clearRect(0,0,canvas.width,canvas.height);
 ctx.translate((canvas.width-w*scale)/2,(canvas.height+h*scale)/2);ctx.scale(scale,-scale);
 ctx.fillStyle='#627e91';ctx.fillRect(0,0,w,h);
 if(sim){
  const {nx,ny,dx,dy,heights}=sim.stock;
  ctx.fillStyle='#103546';
  // Standard simulation is bounded to 100 × 100 samples. Merge adjacent
  // cells in a scanline, keeping the engine's full stock grid untouched.
  for(let j=0;j<ny;j++){
   let start=-1;
   for(let i=0;i<=nx;i++){
    if(i<nx&&heights[j*nx+i]<0){if(start<0)start=i;}
    else if(start>=0){ctx.fillRect(start*dx,j*dy,(i-start)*dx+.2/scale,dy+.2/scale);start=-1;}
   }
  }
 }
 const {lo,hi}=boxes[1];
 ctx.fillStyle='#ffc77a';ctx.fillRect(lo[0]/1000,lo[1]/1000,(hi[0]-lo[0])/1000,(hi[1]-lo[1])/1000);
 if(!review)return;
 const {paths,p}=review.result;
 ctx.strokeStyle=sim?'#b9e7ef77':'#abf3fc';ctx.lineWidth=1.4/scale;
 ctx.beginPath();
 for(const [a,b] of paths){ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);}
 ctx.stroke();
 if(sim){
  ctx.strokeStyle='#fff';ctx.beginPath();ctx.arc(sim.position[0],sim.position[1],p.diameter/2,0,2*Math.PI);ctx.stroke();
 }
}

export function cutsAction(command,{pluginProject:project,getLanguage,ribbon},done){
 if(command.operation.family==='rotary.native')return rotaryEditors(command,{pluginProject:project,getLanguage,ribbon},done);
 const rotary=command.operation.mode==='rotary';
 const {read,engine,save,context:target}=rotary?project.rotary:project.cuts;
 let kit,axis,saved,keep,update,updateApproved=false;
 const t=key=>pluginText(getLanguage(),key);
 const dialog=document.createElement('dialog');
 dialog.id='plugin-cuts';dialog.dataset.i18nSkip='';dialog.setAttribute('aria-labelledby','cuts-name');
 node(dialog,'h2',command.name,'name');
 node(dialog,'small',command.id+' · '+command.version+' · '+command.operation.algorithm);
 node(dialog,'p',t(rotary?'rotaryTemporary':'cutsTemporary'));
 const fields=node(dialog,'div',undefined,'fields');
 const canvas=node(dialog,'canvas',undefined,'view');canvas.width=496;canvas.height=258;
 const status=node(dialog,'p',undefined,'status');status.setAttribute('role','status');
 const code=node(dialog,'pre',undefined,'text');code.hidden=true;
 code.tabIndex=0;code.setAttribute('aria-label',t('cutsCode'));
 const mount=node(dialog,'section',undefined,'mount');mount.hidden=true;
 const summaryText=node(mount,'p'),label=node(mount,'label');
 const confirmation=node(label,'input',undefined,'confirm');confirmation.type='checkbox';
 label.append(t('cutsConfirm'));
 const actions=node(dialog,'div',undefined,'actions');
 let closed=false,timer,frame,epoch=0,review,supervisor,lease,contract,view,boxes,stamp,run,simulate,show,download,approved;
 const controls=new Map();
 const cancel=button(actions,t('cancel'),'cancel',close);
 dialog.onkeydown=e=>{e.stopPropagation();if(e.key==='Escape'){e.preventDefault();close();}};
 dialog.onclose=close;
 function fit(){
  const top=Math.max(ribbon.getBoundingClientRect().bottom,
   document.querySelector('.project-tabs-bar')?.getBoundingClientRect().bottom??0);
  dialog.style.setProperty('--cuts-top',Math.min(Math.ceil(top)+6,Math.max(0,window.innerHeight-200))+'px');
 }
 document.body.append(dialog);fit();dialog.show();window.addEventListener('resize',fit);
 function close(){
  if(closed)return;
  closed=true;epoch++;clearInterval(timer);cancelAnimationFrame(frame);supervisor?.cancel();
  lease?.signal.removeEventListener('abort',close);window.removeEventListener('resize',fit);
  dialog.close();dialog.remove();done();
 }
 function capture(){
  const state=read();
  if(closed||document.hidden||lease?.signal.aborted||!rotary&&state.model.dxf!==view.drawing)throw Error('stale');
  const {machine,fixtures,options,postProcessor,workOffset,setup,units}=state;
  const stored=state.setups?.find(row=>row.id===state.setupId)?.externalOperation;
  if(!stamp)saved=stored;
  const key=JSON.stringify([target(),view?.drawing,machine,fixtures,options,postProcessor,workOffset,setup,units,stored]);
  if(stored!==saved)throw Error('stale');
  if(!stamp)stamp=key;
  if(key!==stamp)throw Error('stale');
  if(rotary)axis=rotarySetup(engine,state,command.operation);
  else candidateSetup(state,view);
  return state;
 }
 function values(){
  return Object.fromEntries([...controls].map(([k,input])=>[k,input.type==='checkbox'?input.checked:
   input.type==='number'?input.valueAsNumber:Number(input.value)]));
 }
 function check(ticket){
  const state=capture();
  if(ticket!==epoch||review&&JSON.stringify(values())!==JSON.stringify(review.job.values))throw Error('stale');
  return state;
 }
 async function authorize(ticket){
  check(ticket);await lease.assertCurrent();check(ticket);
 }
 function busy(working){
  run.disabled=working||!!update&&!updateApproved;
  keep.disabled=working||!review;
  if(update)update.disabled=working;
  for(const b of [simulate,show])b.disabled=working||!review;
  download.disabled=working||!approved||!!axis?.example||!!update;
  confirmation.disabled=working||!!axis?.example||!!update;
  for(const input of controls.values())input.disabled=working;
  cancel.textContent=t(working?'cancel':'close');
 }
 function resetApproval(){
  approved=null;confirmation.checked=false;mount.hidden=true;code.hidden=true;code.textContent='';
  download.disabled=true;
 }
 confirmation.onchange=event=>{
  if(!event.isTrusted||confirmation.disabled||mount.hidden||!review)return;
  approved=confirmation.checked?code.textContent:null;
  download.disabled=!approved;
 };
 function render(sim){
  if(rotary)drawRotary(canvas,review,sim);
  else draw(canvas,view,boxes,review,sim);
 }
 function clear(){
  review=null;resetApproval();render();busy(false);
 }
 function failed(error,ticket){
  if(closed||ticket!==epoch)return;
  if(run)clear();
  const group={compatibility:'compatibility',selection:'cutsSelection',setup:'cutsSetup',post:'cutsPost',limit:'cutsLimit',
   parameters:'cutsTool',tool:'cutsTool',holder:'cutsTool',grid:'cutsTool',fixtures:'cutsFixtures',clearance:'cutsSelection'};
  if(rotary)Object.assign(group,{setup:'rotarySetup',post:'rotaryPost',travel:'rotaryTravel',limit:'rotaryTravel',
   order:'rotaryOrder',motion:'rotaryOrder',fixtures:'rotaryFixtures',parameters:'rotaryTool',tool:'rotaryTool'});
  status.textContent=t(Object.hasOwn(group,error.message)?group[error.message]:'failed');
 }
 function description(){
  const {job,result}=review,{frame,values:v}=job;
  return [frame.mount+' · NC '+frame.letter+' · G54 '+t('rotaryCentre')+' · Mach3 G21 G61',
   'Ø'+v.stockDiameter+' × '+v.length+' mm · Z+'+result.rotaryNC.safeZ.toFixed(3)+' mm',
   (job.indexed?result.rotaryNC.groups.map(g=>g.angle+'°').join(' → '):'G93 · 0° → '+job.end+'°')].join(' · ');
 }
 function summary(){
  if(rotary)return description()+' · '+review.sim.plan.duration.toFixed(2)+' s · '+review.engine;
  return review.result.paths.length+' × 2 XYZ · '+review.sim.plan.duration.toFixed(2)+' s · '+review.engine;
 }
 async function stage(ticket,preview,consent){
  return (rotary?stageRotary:stageCuts)(engine,{...review,read:()=>check(ticket),authorize:()=>authorize(ticket),preview,consent});
 }
 async function calculate(){
  const ticket=++epoch;
  clear();busy(true);status.textContent=t('working');
  try{
   const state=check(ticket),params=values();
   const consent=updateApproved&&update?.checked;
   const job=rotary?prepareRotary(engine,contract,state,params,consent):prepareCuts(engine,contract,state,view,params,consent);
   if(rotary)kit=await engine.loadRotary();
   await authorize(ticket);
   const {token,id,action}=command;
   const batch=await supervisor.run({token,id,action,input:job.input});
   await authorize(ticket);
   const native=rotary?acceptRotary(engine,kit,job,batch):null;
   const result=native?.result??acceptCuts(engine,job,batch);
   const sim=native?.sim??new engine.Simulation(result,{machine:state.machine});
   review={job,result,sim,recipe:job.change.recipe,engine:supervisor.report().engine};
   await stage(ticket,true);
   check(ticket);render();status.textContent=summary();busy(false);
  }catch(error){failed(error,ticket);}
 }
 async function keepRecipe(){
  const ticket=++epoch;
  resetApproval();busy(true);
  try{
   const out=await stage(ticket,true);
   out.check();
   const commit=project.stageRecipe(saved,review.recipe);
   await authorize(ticket);out.check();
   if(update&&(!updateApproved||!update.checked))throw Error('compatibility');
   commit();close();
  }catch(error){failed(error,ticket);}
 }
 async function simulateCuts(){
  const ticket=++epoch;
  resetApproval();busy(true);
  try{
   await authorize(ticket);
   const {sim}=review;sim.reset();
   const start=performance.now();
   function step(now){
    try{
     check(ticket);
     const target=sim.plan.duration*Math.min(1,(now-start)/3500);
     sim.advance(target,40,8);
     render(sim);
     status.textContent=summary()+' · '+Math.floor(100*sim.time/sim.plan.duration)+'%';
     if(sim.time<sim.plan.duration-1e-8)frame=requestAnimationFrame(step);
     else{
      status.textContent=summary()+' · '+sim.stock.removed.toFixed(2)+' mm³';
      busy(false);
     }
    }catch(error){failed(error,ticket);}
   }
   frame=requestAnimationFrame(step);
  }catch(error){failed(error,ticket);}
 }
 async function output(preview){
  const ticket=++epoch;
  const consent=approved;
  if(!preview&&update)return;
  if(!preview&&(!consent||!confirmation.checked||code.hidden||mount.hidden||consent!==code.textContent))return;
  resetApproval();busy(true);
  try{
   const out=await stage(ticket,preview,consent);
   const fresh=()=>{check(ticket);out.check();};
   fresh();
   if(preview){
    const {p,origin,modelSize}=rotary?review.job:review.result;
    const setup=rotary?[description(),axis.example?t('rotaryExample'):t('rotaryMeasured')]:
     ['G54 XYZ ['+origin.position.join(', ')+'] mm · X → '+origin.axisX,
      'Mach3 G61 · '+read().options.outputUnit+' · '+modelSize.join(' × ')+' mm'];
    summaryText.textContent=[...setup,
     t('cutsManual')+' Ø'+p.holderDiameter+' × '+p.holderLength+' mm',
     'Ø'+p.diameter+' · '+t('cuts_shankDiameter')+' '+p.shankDiameter+' · '+t('cuts_flute')+' '+p.flute+
     ' · '+t('cuts_reach')+' '+p.reach+' mm',t('cutsLimits')].join('\n');
    mount.hidden=false;
    code.textContent=out.text;code.hidden=false;code.scrollTop=0;
    code.focus({preventScroll:true});code.scrollIntoView({block:'start'});
   }
   else{
    if(consent!==await out.blob.text())throw Error('stale');
    fresh();await save(out.blob,fresh,()=>authorize(ticket));
   }
   fresh();busy(false);
  }catch(error){failed(error,ticket);}
 }
 async function init(){
  if(!rotary){view=project.vectors.current();boxes=rectangleSelection(view);}
  const state=capture(),context=target();
  const {installedPlugins,pluginSupervisor}=await import('./plugin-runtime.js');
  capture();
  lease=await installedPlugins().lease(command.token,command.id,command.action);
  capture();
  contract=(rotary?rotaryContract:cutContract)(command,lease,context);
  lease.signal.addEventListener('abort',close,{once:true});
  supervisor=pluginSupervisor(target);
  const {machine,options}=state;
  node(fields,'small',t('cutsManual')+' · Ø'+machine.holderDiameter+' × '+machine.holderLength+' mm · Mach3 G54 G61 · '+options.outputUnit);
  if(rotary){
   const a=machine.rotaryA;
   node(fields,'small',axis.mount+' · NC '+axis.letter+' · '+a.minAngle+'° … '+a.maxAngle+'° · '+a.maxFeed+' °/min');
   node(fields,'small',axis.example?t('rotaryExample'):t('rotaryMeasured')+' · Ø'+a.jaws.gripDiameter+' mm');
   for(const [key,[v,min,max]] of Object.entries(rotaryFields))field(key,v,min,max,'mm');
   const reverse=node(node(fields,'label',t('cuts_reverse')),'input',undefined,'reverse');
   reverse.type='checkbox';controls.set('reverse',reverse);
   if(command.operation.family==='rotary.cylinder')field('quarters',1,1,4,'90°');
  }
  if(!rotary)for(const [i,key] of ['outer','island'].entries()){
   const select=node(node(fields,'label',t('cuts_'+key)),'select',undefined,key);
   for(const {id,lo,hi} of boxes)node(select,'option','#'+id+' · '+hi.map((v,d)=>(v-lo[d])/1000).join(' × ')).value=id;
   select.value=boxes[i].id;controls.set(key,select);
  }
  function field(key,value,min,max,unit){
   const input=node(node(fields,'label',t('cuts_'+key)+' · '+unit),'input',undefined,key);
   input.type='number';input.min=min;input.max=max;input.step=key==='quarters'?'1':'any';input.value=value;
   controls.set(key,input);
  }
  for(const [k,{initial,min,max,unit}] of Object.entries(contract.operation.strategy.parameters))field(k,initial,min,max,unit);
  for(const [k,[v,min,max]] of Object.entries(cutterFields))
   field(k,v,min,max,k==='rpm'?'rpm':['feed','plunge'].includes(k)?'mm/min':'mm');
  if(saved){
   const change=reviewRecipe(contract,saved.values,view,axis,saved);
   for(const [key,input] of controls){
    const v=saved.values[key];
    if(input.type==='checkbox')input.checked=v;
    else input.value=String(v);
   }
   if(!Object.keys(saved.values).every(k=>saved.values[k]===values()[k]))throw Error('selection');
   if(change.update){
    const description=c=>[c.version,c.algorithm,c.abi,...c.helpers.map(h=>h.id+'.'+h.function+' '+h.version)].join(' · ');
    const consent=node(fields,'label',t('cutsUpdate')+' '+description(saved.calculation)+' → '+description(change.recipe.calculation));
    update=node(consent,'input',undefined,'update');update.type='checkbox';
    update.oninput=event=>{updateApproved=event.isTrusted&&update.checked;};
   }
  }
  keep=button(actions,t('cutsKeep'),'keep',keepRecipe);
  run=button(actions,t('cutsRun'),'run',calculate);
  simulate=button(actions,t('cutsSimulate'),'simulate',simulateCuts);
  show=button(actions,t('cutsCode'),'code',()=>output(true));
  download=button(actions,t('cutsExport'),'export',()=>output(false));
  actions.append(keep,cancel);
  fields.oninput=()=>{
   epoch++;supervisor.cancel();cancelAnimationFrame(frame);clear();status.textContent=t('cutsReview');
  };
  clear();status.textContent=t('cutsReview');
  timer=setInterval(()=>{try{check(epoch);}catch{close();}},200);
 }
 void init().catch(e=>failed(e,0));
 return close;
}
