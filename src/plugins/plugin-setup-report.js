// @ts-check
import {installedPlugins,pluginSupervisor} from './plugin-runtime.js';
import {copySummary,copyReport,requirePlugin} from './plugin-protocol.js';
import {setupLabels} from './plugin-setup-labels.js';
import {directoryLabels} from './plugin-directory-labels.js';

const states=['ready','pending','dirty','stale','review','calculating','error','collision'];
const seconds=n=>Number.isFinite(n)&&n>=0?n:null;

function stockOf(host){
 const {indexed,parameters:p,size,wrapped}=host;
 const alongY=host.selectedMachine.rotaryA?.orientation==='B';
 const axis=alongY?'B':'A';
 const first=host.entries[0]?.parameters??host.entries[0]?.result?.p;
 const cylinder=wrapped&&(first?.cylinderTrace??first?.rotaryFinish);
 let zero=host.origin?.position;
 let stock;
 if(cylinder){
  const {length,diameter,offsetX,offsetY,offsetZ}=cylinder;
  stock=[length,diameter,diameter];
  zero=first.rotaryFinish&&Number.isFinite(offsetY)
   ?[size[0]/2-offsetX,size[1]/2+offsetY,-size[2]/2+offsetZ]:[0,0,0];
 }else if(indexed){
  stock=[indexed.length,indexed.width,indexed.shape==='box'?indexed.height:indexed.width];
 }else{
  const margins=[p.marginX??p.margin,p.marginY??p.margin,p.top,p.bottomMargin??0];
  requirePlugin(margins.every(n=>Number.isFinite(n)&&n>=0));
  stock=[size[0]+2*margins[0],size[1]+2*margins[1],size[2]+margins[2]+margins[3]];
 }
 requirePlugin(!host.rotationPending&&stock.every(n=>Number.isFinite(n)&&n>0));
 return {stock,zero,axis:wrapped||indexed?axis:null};
}

// The local print model retains names. Only the validated, numeric summary enters QuickJS.
export function captureSheet(host){
 const {entries,config,unit,offset,selectedMachine,selectedPostProcessor,fixtures}=host;
 const {stock,zero,axis}=stockOf(host);
 const tools=[],names=[],labels=[],angles=[];
 const registered=new Map();
 const translate=host.translateText;
 function toolRef(number,p){
  const label=translate(host.cutterLabel(p));
  const tool={number,diameter:p.diameter,reach:p.reach??null};
  const key=JSON.stringify([tool,label,p.tool,p.vAngle,p.tipDiameter,p.cornerRadius,p.toolId]);
  if(!registered.has(key)){
   registered.set(key,tools.length);
   tools.push(tool);
   names.push(label);
  }
  return registered.get(key);
 }
 const operations=entries.map((e,i)=>{
  const state=host.operationState(e,{
   running:host.running===e.id,edited:host.editingId===e.id&&host.editingDirty,
   approved:item=>host.programReady(item.result.p?.rotaryFinish?.useRest?entries.slice(0,i+1):[item])
  });
  const p=e.result?.p;
  labels.push(e.name===host.operationNames[p?.operation??e.parameters?.operation]?translate(e.name):e.name);
  angles.push(state==='ready'?p.rotaryAngle:null);
  const refs=[];
  if(state==='ready'&&!config?.externalOperation){
   const rough=p.formRoughTool??(p.jointType==='male'?p.jointRoughTool:null);
   if(rough)refs.push(toolRef(rough.toolNumber,rough));
   refs.push(toolRef(e.toolNumber,p));
  }
  return {state:config?.externalOperation?3:states.indexOf(state),tools:refs,seconds:null};
 });
 const complete=!config?.externalOperation&&operations.length>0&&operations.every(o=>o.state===0)&&host.programReady(entries);
 let total=null;
 if(complete){
  try{
   const timing=host.wrapped?host.wrappedTiming():host.indexed?host.indexedTiming():
    host.machiningTimeSummary(entries,{machine:selectedMachine,motionPost:selectedPostProcessor});
   for(const [i,operation] of operations.entries()){
    operation.seconds=seconds(timing.perOperation?.find(row=>row.id===entries[i].id)?.duration);
   }
   if(operations.every(o=>o.seconds!==null))total=seconds(timing.duration);
  }catch{
   // A missing estimate never turns into a zero-length cycle.
  }
 }
 const hardware=fixtures.map(f=>[Number(f.type==='cylinder'),f.x,f.y,f.z,
  f.type==='cylinder'?f.diameter:f.width,f.type==='cylinder'?f.diameter:f.depth,f.height,f.rotation,Number(f.anchor==='table')]);
 const input=copySummary({schema:'setup-summary',stock,zero,offset,fixtures:hardware,tools,operations,seconds:total});
 return {input,unit,axis,axisX:host.origin?.axisX,setup:config?.name||translate('Configuração 1'),blocked:!!config?.externalOperation,
  names,labels,angles,fixtureNames:fixtures.map(f=>f.name),machine:selectedMachine?.id,post:selectedPostProcessor};
}

function duration(n){
 if(n===null)return '—';
 const v=Math.round(n);
 return [Math.floor(v/3600),Math.floor(v/60)%60,v%60].map(x=>String(x).padStart(2,'0')).join(':');
}

export function drawSheet(parent,sheet,result,lang,node){
 const {input,unit,axis}=sheet;
 const t=setupLabels(lang);
 const {sections,tools}=copyReport(result,input.tools.length);
 const format=new Intl.NumberFormat(lang,{maximumFractionDigits:unit==='in'?5:4});
 const number=n=>format.format(unit==='in'?n/25.4:n);
 const dimensions=values=>values.map(number).join(' × ');
 const xyz=values=>values.map((v,i)=>'XYZ'[i]+' '+number(v)).join('   ');
 const article=node(parent,'article');
 article.className='setup-sheet';
 const title=node(article,'div');
 title.className='sheet-heading';
 node(title,'small','OFICINA CAM   /   '+t.title);
 node(title,'h2',sheet.setup||t.configuration);
 node(title,'span',new Date().toLocaleDateString(lang)+'   ·   '+unit+'   ·   '+t.saved);
 if(input.seconds===null||sheet.blocked){
  const warning=node(article,'strong',t.incomplete+' · '+(sheet.blocked?t.blocked:t.time+' —'));
  warning.className='setup-incomplete';
 }
 function table(name,headers,rows,empty){
  const section=node(article,'div');
  node(section,'h3',name);
  if(!rows.length){
   node(section,'p',empty);
   return;
  }
  const grid=node(section,'table');
  const head=node(node(grid,'thead'),'tr');
  for(const label of headers)node(head,'th',label);
  const body=node(grid,'tbody');
  for(const row of rows){
   const line=node(body,'tr');
   for(const cell of row)node(line,'td',cell);
  }
 }
 const toolNumber=i=>'T'+input.tools[i].number;
 const draw=[
  ()=>{
   const block=node(article,'div');
   node(block,'h3',t.stock+' · '+unit+(axis?' · '+t.stockAxis+' '+axis:''));
   node(block,'b',dimensions(input.stock));
   node(block,'p',input.offset+' · '+t.zero+' · '+t.coords);
   node(block,'b',xyz(input.zero)+(sheet.axisX?'   /   X+ → '+sheet.axisX.toUpperCase():''));
  },
  ()=>table(t.fixtures,[t.fixtures,t.position+' · '+t.coords,t.size],
   input.fixtures.map(([round,x,y,z,w,d,h,rotation,onTable],i)=>[
    sheet.fixtureNames[i]+(onTable?' · '+t.table:''),xyz([x,y,z])+'   '+rotation+'°',
    round?'Ø'+dimensions([w,h]):dimensions([w,d,h])
   ]),t.none),
  ()=>table(t.tools,['T',t.tool,'Ø', 'L'],tools.map(i=>{
   const tool=input.tools[i];
   return [toolNumber(i),sheet.names[i],number(tool.diameter),tool.reach===null?'—':number(tool.reach)];
  }),t.unavailable),
  ()=>table(t.operations,['#',t.operations,t.tool,t.time],
   input.operations.map((o,i)=>{
    const angle=Number.isFinite(sheet.angles[i])?' · '+axis+sheet.angles[i]+'°':'';
    const status=o.state?t[states[o.state]==='stale'?'outdated':states[o.state]]:'';
    return [String(i+1),sheet.labels[i]+angle,status||o.tools.map(toolNumber).join(' → '),duration(o.seconds)];
   }),t.empty)
 ];
 for(const index of sections)draw[index]();
 const foot=node(article,'div');
 foot.className='sheet-total';
 node(foot,'span',t.estimate);
 node(foot,'strong',t.time+'   '+duration(sheet.blocked?null:input.seconds));
 return article;
}

export function showSetupReport({command,dialog,body,node,close,getLanguage,pluginContext,pluginProject}){
 const language=getLanguage();
 const t=setupLabels(language);
 const context=JSON.stringify(pluginContext());
 const supervisor=pluginSupervisor(pluginContext);
 let disposed=false,lease,sheet,timer;
 dialog.classList.add('setup-review');
 function action(label,handler){
  const button=node(body,'button',label);
  button.type='button';
  button.onclick=handler;
  return button;
 }
 function invalidate(message){
  clearInterval(timer);
  dialog.classList.remove('printing');
  body.replaceChildren();
  node(body,'p',message).setAttribute('role','alert');
  action(t.close,close);
 }
 function current(){
  return !disposed&&!lease.signal.aborted&&context===JSON.stringify(pluginContext())&&language===getLanguage();
 }
 function fresh(){
  try{return current()&&JSON.stringify(sheet)===JSON.stringify(captureSheet(pluginProject.setup()));}
  catch{return false;}
 }
 function beforePrint(){
  if(!disposed&&dialog.classList.contains('printing')&&!fresh())invalidate(t.stale);
 }
 function afterPrint(){dialog.classList.remove('printing');}
 async function run(){
  try{
   node(body,'progress').setAttribute('aria-label',t.title);
   action(t.close,close);
   lease=await installedPlugins().lease(command.token,command.id,command.action);
   if(disposed)return;
   requirePlugin(current()&&lease.entry.input==='setup-summary'&&lease.entry.output==='setup-report');
   sheet=captureSheet(pluginProject.setup());
   const report=await supervisor.run({token:command.token,id:command.id,action:command.action,input:sheet.input});
   if(disposed)return;
   if(!fresh())return invalidate(t.stale);
   body.replaceChildren();
   const print=action(t.print,async()=>{
    print.disabled=true;
    try{
     await lease.assertCurrent();
     if(disposed)return;
     if(!fresh())return invalidate(t.stale);
     dialog.classList.add('printing');
     window.print();
    }catch{if(!disposed)invalidate(t.stale);}
    finally{print.disabled=false;}
   });
   action(t.close,close);
   drawSheet(body,sheet,report,language,node);
   window.addEventListener('beforeprint',beforePrint);
   window.addEventListener('afterprint',afterPrint);
   timer=setInterval(()=>{
    if(!current())invalidate(t.stale);
   },400);
   if(typeof window.print==='function')print.focus();
   else{
    print.disabled=true;
    print.textContent=directoryLabels(language).noPrint;
   }
  }catch{if(!disposed)invalidate(t.failed);}
 }
 void run();
 return ()=>{
  disposed=true;
  clearInterval(timer);
  supervisor.cancel();
  window.removeEventListener('beforeprint',beforePrint);
  window.removeEventListener('afterprint',afterPrint);
 };
}
