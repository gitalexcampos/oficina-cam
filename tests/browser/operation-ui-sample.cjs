// For an isolated web, portable or desktop page. Use only generated projects.
// node tests/helpers/operation-ui.mjs <empty fixture directory>
// After startup use #project-file.setInputFiles(...) with demo9.ofcam, etc.
// Wait for #project-name.value === 'Grid' and the active count of pending rows.
// const sample=require('./tests/browser/operation-ui-sample.cjs');
// const result=await page.evaluate(sample,{active:9,n:30});
// active is the pre-add count in the visible setup (9 for 29/49 fixtures).
// gap is max(dispatch to first RAF, first to second RAF), not GPU completion.
// Use nearest-rank P95 across result.samples, without removing slow samples.
module.exports=async function operationUISample({active,n=30}){
 const q=selector=>document.querySelector(selector),frame=()=>new Promise(r=>requestAnimationFrame(()=>r(performance.now())));
 const list=q('#program-list'),rows=()=>[...list.querySelectorAll('.program-row')],ids=()=>rows().map(r=>r.dataset.operationId);
 const initial=ids(),samples=[],background=[],longtasks=[];
 const fail=msg=>{throw Error(msg+' '+JSON.stringify({active,n,ids:ids(),status:q('#status')?.textContent?.slice(0,78),dialogs:[...document.querySelectorAll('dialog[open]')].map(d=>d.id)}))};
 if(initial.length!==active||rows().some(r=>r.dataset.state!=='pending'))fail('initial state');
 const observer=new PerformanceObserver(entries=>{for(const e of entries.getEntries())longtasks.push([e.startTime,e.duration])});
 if(PerformanceObserver.supportedEntryTypes.includes('longtask'))observer.observe({type:'longtask'});
 const t0=performance.now();let prev=await frame();
 for(let j=0;j<8;j++){const next=await frame();background.push(next-prev);prev=next}
 let last,record;
 const go=async(name,ctrl,action)=>{
  await frame();const target=typeof ctrl==='string'?q(ctrl):ctrl();
  if(!target||target.disabled)fail('missing '+name);
  const t=performance.now();
  if(action)action(target);else target.click();
  const dt=performance.now()-t,one=await frame(),two=await frame();
  record[name]={t:t-t0,dt,frame:one-t,tail:two-one,gap:Math.max(one-t,two-one)};
 };
 for(let i=0;i<n;i++){
  record={};
  const before=rows();
  await go('open','button[data-cam-help="face"]:not([data-op])');
  await go('modify','#operation-name',field=>{field.value='Draft';field.dispatchEvent(new Event('input',{bubbles:true}));});
  await go('close','#close-inspector');
  if(!q('#operation-confirm')?.open)fail('add prompt');
  await go('add','#operation-confirm-save');
  if(rows().length!==active+1||rows().at(-1).dataset.state!=='pending')fail('add state');
  const id=ids().at(-1);
  const inserted=()=>list.querySelector('[data-operation-id="'+id+'"]');
  record.retained=before.filter(e=>e.isConnected).length;
  await go('edit',()=>inserted().querySelector('.operation-node'));
  const name='PENDING '+i;
  await go('name','#operation-name',el=>{el.value=name;el.dispatchEvent(new Event('input',{bubbles:true}))});
  await go('closeEdit','#close-inspector');
  if(!q('#operation-confirm')?.open)fail('edit prompt');
  await go('commit','#operation-confirm-save');
  if(!inserted()?.textContent.includes(name))fail('rename');
  if(active){
   await go('move',()=>inserted().querySelector('.program-actions button:first-child'));
   if(ids().at(-2)!==id)fail('move');
  }
  await go('remove',()=>inserted().querySelector('.program-actions button:last-child'));
  if(ids().join('/')!==initial.join('/')||rows().some(e=>e.dataset.state!=='pending'))fail('restore');
  samples.push(record);
 }
 const idle=[];last=await frame();
 for(let i=0;i<14;i++){const now=await frame();idle.push(now-last);last=now}
 observer.disconnect();
 return {samples,background,idle,longtasks,t0,elapsed:performance.now()-t0};
};
