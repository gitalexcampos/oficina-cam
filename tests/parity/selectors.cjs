// F0: replay a pre-existing synthetic input in a read-only viewer and cancel
// a temporary cutter edit. No post-processing, approval, machine or export.
const fs=require('node:fs');
const {resolve,join}=require('node:path');
const {pathToFileURL}=require('node:url');
const {createHash}=require('node:crypto');
const {execFileSync}=require('node:child_process');
const assert=require('node:assert/strict');
const {chromium}=require('playwright-core');
const sha='fe9df17bdc9875d3366f924650b79fb10d4da0c5';
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const app=resolve('portable-output/Oficina-CAM.html');
const source='tests/auto/rotary/external-nc.test.mjs';
const script=fs.readFileSync(__filename,'utf8');
assert.ok(!script.includes('\r')&&script.endsWith('\n')&&!script.endsWith('\n\n'));
const label=process.argv[2];
assert.match(label,/^[A-Za-z0-9_-]+$/);
const folder=resolve('artifacts/131/selectors',label);
assert.ok(!fs.existsSync(folder),'Use a fresh run label.');
execFileSync('git',['diff','--exit-code',sha,'--','src','scripts/build','package.json','package-lock.json',source]);
// Only the existing test constant, in memory. No NC file written.
const basic=fs.readFileSync(source,'utf8').match(/^const basic='([^']+)';/m)[1].replaceAll('\\n','\n');
const input={name:'Example131.ngc',mimeType:'text/plain',buffer:Buffer.from(basic)};
const profiles={classic:[1440,900],tablet:[1024,768],portrait:[768,1024]};
const definitions=[
 ['UI-9C2F12754420','#rotary-nc-preview input[name="reverse"]','checkbox','Inverter rotação'],
 ['UI-624D3365A818','#rotary-nc-preview input[name="seek"]','slider','Percurso'],
 ['UI-1B5D22A21A43','#rotary-nc-preview input[name="paths"]','checkbox','Percurso'],
 ['UI-261C5386881D','dialog.form-editor select[data-f="bearing"]','combobox','Rolamento'],
];
const report={sha,app:hash(fs.readFileSync(app)),script:hash(script),node:process.version,
 source,fixture:hash(input.buffer),definitions,runs:[]};
assert.equal(report.app,'39e525bd1a78416901a07609ec672aab43c4a3d38dc052c4bd66b210e4e03d49');
fs.mkdirSync(folder,{recursive:true});
const write=(name,data)=>{fs.writeFileSync(join(folder,name),data);return hash(data);};
const json=(name,data)=>write(name+'.json',JSON.stringify(data,null,2)+'\n');
function inspect(definitions){
 const modal=document.querySelector('dialog[open]');
 const mount=modal?.querySelector('[data-f="mount-tab"]');
 const mountHit=mount&&(()=>{
  const b=mount.getBoundingClientRect();
  const c=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2);
  return {rect:[b.x,b.y,b.width,b.height],center:c?.tagName,cls:c?.className,
   hit:!!c&&(c===mount||mount.contains(c)),focused:document.activeElement===mount};
 })();
 const observed=definitions.flatMap(([ref,selector])=>{
  const matches=[...document.querySelectorAll(selector)];
  return matches.map(el=>{
   const rect=el.getBoundingClientRect(),css=getComputedStyle(el);
   const box=!!(rect.width&&rect.height&&css.visibility==='visible');
   const center=document.elementFromPoint(rect.x+rect.width/2,rect.y+rect.height/2);
   return {ref,selector,matches:matches.length,id:el.id,name:el.name,field:el.dataset.f,tag:el.tagName.toLowerCase(),
    type:el.type,checked:el.checked,disabled:el.disabled,hidden:el.hidden,value:el.value,defaultValue:el.defaultValue,
    defaultChecked:el.defaultChecked,min:el.min,max:el.max,step:el.step,tabIndex:el.tabIndex,
    focused:el===document.activeElement,ariaLabel:el.getAttribute('aria-label'),labels:[...el.labels].map(l=>l.innerText),
    options:el.options&&[...el.options].map(o=>({value:o.value,text:o.text,selected:o.selected,disabled:o.disabled,hidden:o.hidden})),
    box,rect:[rect.x,rect.y,rect.width,rect.height],hit:box&&!!center&&(center===el||el.contains(center))};
  });
 });
 const field=key=>modal?.querySelector('[data-f="'+key+'"]');
 return {mountHit,offline:!navigator.onLine,dpr:devicePixelRatio,tablet:document.body.classList.contains('tablet'),
  dialog:modal?.getAttribute('aria-labelledby'),status:modal?.querySelector('[role="status"]')?.textContent,
  observed,events:window.selectorEvents131.splice(0),
  bearingFieldsHidden:field('bearing-fields')?.hidden,bearingReferenceDisabled:field('bearing-ref')?.disabled,
  selectedMountTab:field('mount-tab')?.getAttribute('aria-pressed'),
  previewDisabled:modal?.querySelector('button[type=submit]')?.disabled,playDisabled:modal?.querySelector('.play')?.disabled,
  blockedDialogs:document.querySelectorAll('#rotary-output-confirm,#rotary-output-ack,#rotary-output-ddcs-ack').length};
}
async function run(browser,mode,kind){
 const [width,height]=profiles[mode],touch=mode!=='classic';
 const record={mode,kind,width,height,touch,errors:[],blocked:0,steps:[]};
 report.runs.push(record);
 const context=await browser.newContext({viewport:{width,height},locale:'pt-BR',hasTouch:touch,offline:true,
  serviceWorkers:'block',acceptDownloads:false,deviceScaleFactor:1});
 const page=await context.newPage();
 await context.route(/^https?:/i,route=>{record.blocked++;return route.abort();});
 page.setDefaultTimeout(5000);
 page.on('pageerror',e=>record.errors.push(e.message.split('\n')[0].slice(0,115)));
 page.on('dialog',d=>{record.errors.push('Unexpected dialog');void d.dismiss();});
 page.on('download',d=>{record.errors.push('Unexpected download');void d.cancel();});
 await page.addInitScript(defs=>{
  window.selectorEvents131=[];
  for(const type of ['keydown','click','change','input','focusin','focusout','pointerdown','pointerup']){
   document.addEventListener(type,e=>{
    const def=defs.find(([,s])=>e.target.matches?.(s));
    if(def)window.selectorEvents131.push({ref:def[0],type,trusted:e.isTrusted,key:e.key,pointer:e.pointerType,
     value:e.target.value,checked:e.target.checked});
   },true);
  }
 },definitions);
 const q=s=>page.locator(s),actions=[];
 async function hit(s){
  actions.push([touch?'tap':'click',s]);
  if(touch)await q(s).tap();else await q(s).click();
 }
 async function key(k){actions.push(['key',k]);await page.keyboard.press(k);}
 async function tabTo(s){
  for(let i=0;i<18;i++){
   if(await q(s).evaluate(el=>el===document.activeElement))return;
   await key('Tab');
  }
  assert.fail('Natural tab order did not reach '+s);
 }
 async function capture(state){
  const name=mode+'-'+kind+'-'+state;
  await page.evaluate(async()=>{await document.fonts.ready;await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())));});
  const data={sha,browser:browser.version(),viewport:[width,height],...await page.evaluate(inspect,definitions)};
  for(const x of data.observed){
   const [,,role,label]=definitions.find(([ref])=>ref===x.ref);
   x.role=role;x.accessibleName=label;
   x.accessibleMatches=await page.getByRole(role,{name:label,exact:true}).and(q(x.selector)).count();
  }
  const image=await page.screenshot({animations:'disabled'});
  const aria=await q('body').ariaSnapshot();
  const hashes={json:json(name,data),png:write(name+'.png',image),aria:write(name+'.aria.txt',aria)};
  record.steps.push({name,hashes,actions:actions.splice(0)});
  assert.ok(data.offline&&data.dpr===1&&data.tablet===touch);
  assert.equal(data.blockedDialogs,0);
  assert.deepEqual([image.readUInt32BE(16),image.readUInt32BE(20)],[width,height]);
  assert.equal(data.observed.length,kind==='bearing'?1:3);
  for(const x of data.observed){
   assert.equal(x.matches,1);assert.equal(x.id,'');
   assert.equal(x.accessibleMatches,x.box?1:0,x.selector);
  }
  console.log(name);
  return data;
 }
 async function viewer(){
  if(touch)await hit('.touch-sim>.touch-trigger');
  if(!await q('#ribbon-rotary-nc').isVisible())await hit('button[aria-controls="ribbon-actions-menu"]');
  await hit('#ribbon-rotary-nc');
  const modal='#rotary-nc-preview',by=s=>modal+' '+s;
  const [reverse,seek,paths]=definitions.slice(0,3).map(d=>d[1]);
  await q(modal).waitFor();
  assert.equal(await q('#external-nc-title').textContent(),'NC rotativo · somente leitura');
  const start=await capture('initial');
  const [rev,slider,path]=start.observed;
  assert.deepEqual([rev.checked,path.checked,slider.disabled,slider.value,slider.min,slider.max,slider.step],
   [false,true,true,'0','0','10000','1']);
  assert.ok(start.previewDisabled&&start.playDisabled);
  const [chooser]=await Promise.all([page.waitForEvent('filechooser'),hit(by('.choose'))]);
  assert.equal(await chooser.element().evaluate(e=>e.closest('dialog').id),'rotary-nc-preview');
  await chooser.setFiles(input);actions.push(['chooser',input.name]);
  const preview=by('button[type=submit]');
  await q(preview+':enabled').waitFor();
  assert.equal(await q(preview).textContent(),'Visualizar');
  for(const [name,value] of [['dia','20'],['length','30']]){
   await q(by('[name="'+name+'"]')).fill(value);actions.push(['fill',name,value]);
  }
  const cutter=await q(by('[name=cutter] option')).evaluateAll(opts=>opts.find(o=>o.text.includes('Ø4 mm'))?.value);
  assert.ok(cutter);
  record.cutter=cutter;
  record.cutterLabel=await q(by('[name=cutter] option[value="'+cutter+'"]')).textContent();
  for(const [name,v] of [['origin','center'],['zOrigin','surface'],['cutter',cutter]]){
   await q(by('[name="'+name+'"]')).selectOption(v);actions.push(['selectOption',name,v]);
  }
  await hit(preview);
  const ready=await capture('preview');
  assert.equal(ready.playDisabled,false,ready.status);
  assert.equal(ready.observed[1].disabled,false);
  await tabTo(seek);
  await key('End');
  await page.waitForFunction(()=>document.querySelector('#rotary-nc-preview [role=status]').textContent.includes('100%'));
  const end=await capture('end');
  assert.equal(end.observed[1].value,'10000');
  assert.ok(end.observed[1].focused);
  await key('Home');
  await page.waitForFunction(()=>document.querySelector('#rotary-nc-preview [role=status]').textContent.includes('· 0%'));
  const home=await capture('home');
  assert.equal(home.observed[1].value,'0');
  // Keep the pointer outcome distinct from the proven keyboard interaction.
  await hit(seek);
  const center=await capture('center');
  assert.equal(center.observed[1].disabled,false);
  record.centerValue=center.observed[1].value;
  await hit(paths);
  const hide=await capture('paths-off');
  assert.equal(hide.observed[2].checked,false);
  assert.equal(hide.observed[1].disabled,false);
  await tabTo(paths);await key('Space');
  const show=await capture('paths-on');
  assert.equal(show.observed[2].checked,true);
  await hit(reverse);
  const flipped=await capture('reverse');
  assert.ok(flipped.observed[0].checked&&flipped.observed[1].disabled&&flipped.playDisabled);
  assert.equal(flipped.status,'');
  await tabTo(reverse);await key('Space');
  const reset=await capture('reset');
  assert.equal(reset.observed[0].checked,false);
  assert.equal(reset.observed[1].disabled,true);
  await hit(by('button.close'));
  await q(modal).waitFor({state:'detached'});
 }
 async function bearing(){
  if(touch)await hit('.touch-more>.touch-trigger');
  await hit('.ribbon [data-panel="library"]');
  await hit('#library-new');
  await q('#library-tool').selectOption('form');actions.push(['selectOption','library-tool','form']);
  await hit('#library-edit-profile');
  const modal='dialog.form-editor';
  await q(modal).waitFor();
  const field=definitions[3][1];
  const edge=await capture('edge');
  assert.equal(edge.observed[0].box,false);
  const mountTab=modal+' [data-f="mount-tab"]';
  if(edge.mountHit.hit){
   record.mountRoute=touch?'tap':'click';
   await hit(mountTab);
  }else{
   // Real keyboard route if the drawing pane obscures the center of the tab.
   record.mountRoute='keyboard';
   await tabTo(mountTab);
   await key('Space');
  }
  await q(field).waitFor();
  const initial=await capture('mount');
  assert.equal(initial.selectedMountTab,'true');
  assert.ok(initial.bearingFieldsHidden&&initial.bearingReferenceDisabled);
  assert.equal(initial.observed[0].value,'');
  assert.deepEqual(initial.observed[0].options.map(o=>[o.value,o.text]),
   [['','Sem rolamento'],['upper','Superior'],['lower','Inferior']]);
  await tabTo(field);
  for(const [state,k,v] of [['upper','ArrowDown','upper'],['lower','ArrowDown','lower'],['none','Home','']]){
   await key(k);
   const step=await capture(state);
   assert.equal(step.observed[0].value,v);
   assert.equal(step.bearingFieldsHidden,v==='');
   assert.equal(step.bearingReferenceDisabled,v==='');
   assert.equal(step.status,v===''?'':'Confira o diâmetro e a altura do rolamento e sua posição acima ou abaixo do corte.');
  }
  await hit(modal+' [data-f="cancel"]');
  await q(modal).waitFor({state:'detached'});
 }
 try{
  await page.goto(pathToFileURL(app).href);
  await hit('#startup-continue');
  await q('#cam-boot').waitFor({state:'detached'});
  await ({viewer,bearing})[kind]();
  assert.equal(record.blocked,0);assert.deepEqual(record.errors,[]);
  record.status='observed';
 }catch(e){
  record.status='failed';record.errors.push(String(e).split('\n')[0].slice(0,150));
  console.error(mode,kind,actions,String(e).slice(0,545));
  await capture('failure').catch(()=>{});
  process.exitCode=1;
 }finally{await context.close();json('report',report);}
}
async function main(){
 const browser=await chromium.launch({headless:true,executablePath:process.env.CAM_BROWSER});
 report.browser=browser.version();
 try{
  const modes=process.argv[3]?[process.argv[3]]:Object.keys(profiles);
  const kinds=process.argv[4]?[process.argv[4]]:['viewer','bearing'];
  for(const m of modes)for(const k of kinds)await run(browser,m,k);
 }finally{await browser.close();}
}
main().catch(e=>{console.error(String(e).slice(0,240));process.exitCode=1;});
