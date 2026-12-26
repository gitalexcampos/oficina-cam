import {readPluginFiles,vectorProposal,pathLayer} from './plugin-geometry.js';
import {pluginText} from './plugin-labels.js';

function node(parent,tag,text,id){
 const item=document.createElement(tag);
 if(text!==undefined)item.textContent=text;
 if(id)item.id=id;
 parent.append(item);return item;
}
function button(parent,label,handler,id){
 const b=node(parent,'button',label,id);b.type='button';b.onclick=handler;return b;
}
const fmt=value=>String(+value.toFixed(4));
const circle=p=>p.circle??p.drillCircle;

// Both views use the same IDs from the native path reader. SVG elements and
// viewport decorations are owned by this presentation, never by guest code.
function inspect(root,{paths,size},t,highlight){
 const [w,h]=size,buttons=[],shapes=new Map();
 const box=node(root,'div');box.className='plugin-inspection';
 node(box,'h3',size.map(fmt).join(' × ')+' mm');
 node(box,'small',t('xyFrame'));
 const svg=(name,attrs)=>{
  const el=document.createElementNS('http://www.w3.org/2000/svg',name);
  for(const [key,value] of Object.entries(attrs))el.setAttribute(key,value);
  return el;
 };
 const pad=Math.max(w,h)*.05;
 const image=svg('svg',{viewBox:[-pad,-pad,w+2*pad,h+2*pad].join(' '),role:'img','aria-label':t('layers')});
 box.append(image);
 const points=chain=>chain.map(([x,y])=>x+','+(h-y)).join(' ');
 for(const path of paths){
  const shape=svg('g',{'data-kind':pathLayer(path)});
  for(const chain of path.chains)shape.append(svg('polyline',{points:points(chain)}));
  shapes.set(path.id,shape);image.append(shape);
 }
 const line=svg('polyline',{'class':'selected'});image.append(line);
 function mark(b,ids,measure){
  for(const item of buttons)item.setAttribute('aria-pressed',String(item===b));
  for(const [id,shape] of shapes)shape.classList.toggle('selected',ids.includes(id));
  line.setAttribute('points',measure?points(measure):'');
  highlight?.(ids,measure);
 }
 function control(parent,label,ids,measure){
  const b=button(parent,label,()=>mark(b,ids,measure));
  b.setAttribute('aria-pressed','false');buttons.push(b);return b;
 }
 node(box,'h3',t('layers'));
 for(const kind of ['closed','open','circle']){
  const matches=paths.filter(p=>pathLayer(p)===kind);
  if(!matches.length)continue;
  const row=node(box,'div');
  control(row,t(kind)+' · '+matches.length,matches.map(p=>p.id)).dataset.layer=kind;
  if(kind!=='circle')for(const p of matches)control(row,'#'+p.id,[p.id]).dataset.profile=p.id;
 }
 const holes=paths.filter(circle);
 if(holes.length){
  const table=node(box,'table');table.setAttribute('aria-label',t('circle')+' · mm');
  const head=table.insertRow();
  for(const text of ['ID','X','Y','Ø'])node(head,'th',text);
  for(const p of holes){
   const row=table.insertRow(),{center,radius}=circle(p);
   control(row.insertCell(),'#'+p.id,[p.id]).dataset.profile=p.id;
   for(const n of [...center,radius*2])row.insertCell().textContent=fmt(n);
  }
  if(holes.length>1){
   node(box,'h3',t('spacing'));
   for(const [i,p] of holes.slice(1).entries()){
    const a=holes[i],pair=[circle(a).center,circle(p).center],[[x,y],[u,v]]=pair;
    const label='#'+a.id+' ↔ #'+p.id+' · '+fmt(Math.hypot(x-u,y-v))+' mm';
    control(box,label,[a.id,p.id],pair).dataset.distance=a.id+'-'+p.id;
   }
  }
 }
 const clear=()=>mark(null,[]);
 button(box,t('clearHighlight'),clear,highlight?'plugin-clear':'plugin-preview-clear');
 return clear;
}
export function vectorPanel(panel,ports){
 const {vectors}=ports.pluginProject,view=vectors.current();
 if(!view)return;
 const clear=inspect(panel,view,key=>pluginText(ports.getLanguage(),key),(ids,pair)=>{
  if(panel.isConnected)vectors.highlight(ids.length?view.drawing:null,ids,pair);
 });
 return {drawing:view.drawing,clear,dispose:()=>vectors.highlight(null)};
}

export function vectorAction(command,ports,panel,onClosed){
 const {pluginProject,getLanguage}=ports,{vectors}=pluginProject;
 const t=key=>pluginText(getLanguage(),key);
 const dialog=document.createElement('dialog'),origin=JSON.stringify(pluginProject.context());
 let disposed=false,supervisor,lease;
 dialog.id='plugin-geometry';dialog.dataset.i18nSkip='';
 dialog.setAttribute('aria-labelledby','plugin-geometry-name');
 node(dialog,'small',command.id);
 node(dialog,'h2',command.name,'plugin-geometry-name');
 const body=node(dialog,'div'),status=node(dialog,'p',t('working')),actions=node(dialog,'div');
 body.className='plugin-review-body';actions.className='plugin-review-actions';
 status.setAttribute('role','status');
 const cancel=button(actions,t('cancel'),close);
 function close(){
  if(disposed)return;
  disposed=true;supervisor?.cancel();dialog.close();dialog.remove();onClosed();
 }
 function check(committing=false){
  if(disposed||document.hidden||lease?.signal.aborted||!origin||origin==='null'||
     origin!==JSON.stringify(pluginProject.context(committing)))throw Error('stale');
 }
 async function authorize(committing=false){
  check(committing);await lease.assertCurrent();check(committing);
 }
 async function run(input){
  check();
  const {token,id,action}=command;
  const result=await supervisor.run({token,id,action,input});
  await authorize();
  return result.text;
 }
 function failed(error){
  if(disposed)return;
  status.textContent=t(error.message==='pending'?'editorPending':command.vector==='operation'?'editorUnavailable':'invalidDrawing');
  cancel.focus();
 }
 function importer(rule){
  status.textContent=t('checkScale')+' · ≤ '+rule.maxBytes+' B';
  const inputs=new Map();
  for(const {role,extensions,maxBytes} of rule.files){
   const label=node(body,'label',role+' · '+extensions.join(', ')+' · ≤ '+maxBytes+' B');
   const input=node(label,'input');input.type='file';input.accept=extensions.join(',');
   input.dataset.role=role;inputs.set(role,input);
  }
  const preview=button(actions,t('previewDrawing'),async event=>{
   if(!event.isTrusted||preview.disabled)return;
   preview.disabled=true;status.textContent=t('working');
   for(const field of inputs.values())field.disabled=true;
   try{
    const picks=new Map([...inputs].map(([role,field])=>[role,field.files[0]]));
    const proposal=vectorProposal(await run(await readPluginFiles(rule,picks)));
    const view=vectors.prepare(proposal);
    if(!view||proposal.counts.some((n,i)=>view.paths.filter(p=>pathLayer(p)===['closed','open','circle'][i]).length!==n))
     throw Error('geometry');
    body.replaceChildren();dialog.classList.add('reviewing');inspect(body,view,t);body.scrollTop=0;
    status.textContent=t('checkScale');
    const accept=button(actions,t('importTab'),async e=>{
     if(!e.isTrusted||accept.disabled)return;
     accept.disabled=true;
     try{
      await authorize();
      if(!await vectors.importDrawing(view.drawing,()=>authorize(true)))throw Error('stale');
      close();
     }catch(error){failed(error);}
    },'plugin-accept');
    preview.remove();cancel.focus({preventScroll:true});
   }catch(error){
    preview.disabled=false;
    for(const field of inputs.values())field.disabled=false;
    failed(error);
   }
  },'plugin-preview');
 }
 async function start(){
  const {pluginSupervisor,installedPlugins}=await import('./plugin-runtime.js');
  check();
  const {token,id,action,vector}=command;
  lease=await installedPlugins().lease(token,id,action);
  check();
  if(lease.entry.output!==vector)throw Error('stale');
  supervisor=pluginSupervisor(pluginProject.context);
  if(vector==='geometry')return importer(lease.contributions.importers.find(i=>i.action===action));
  if(!panel)throw Error('selection');
  const request=JSON.parse(await run(null));
  check();panel.clear();vectors.open(request,panel.drawing,t('checkDrill'));close();
 }
 dialog.oncancel=event=>{event.preventDefault();close();};
 dialog.onkeydown=event=>event.stopPropagation();
 document.body.append(dialog);dialog.showModal();void start().catch(failed);
 return close;
}
