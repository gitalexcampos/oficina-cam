// @ts-check
// P33. Drive the frozen application through the saved 3+1 sequence and record
// what it shows after each action. The same actions are replayed in egui.
// Usage: CAM_BROWSER=… OFICINA_REFERENCE=<portable fe9df17 html> node <file> [--write]
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync} from 'node:fs';
import {pathToFileURL,fileURLToPath} from 'node:url';

const {chromium}=createRequire(import.meta.url)('playwright-core');
const html=process.env.OFICINA_REFERENCE;
assert(html&&process.env.CAM_BROWSER);
// The portable file built from fe9df17, as identified in CAPTURAS-F0.md.
const frozen='39e525bd1a78416901a07609ec672aab43c4a3d38dc052c4bd66b210e4e03d49';
assert.equal(createHash('sha256').update(readFileSync(html)).digest('hex'),frozen);
const out=fileURLToPath(new URL('./rotary-sequence.json',import.meta.url));
const locales=['pt','en','es','de','it','fr','ru','tr','pl','zh-TW'];

const click=click=>({click});
const type=(key,value)=>({key,type:String(value)});
const host=(axis,patch={})=>({machine:{axis,patch}});
const holes={holes:[[3,-4],[-5.25,6.5]]};
const full={full:true};
const row=(id,...parts)=>({row:id,parts});
const disabled=disabled=>({disabled});
const enabled=enabled=>({enabled});
const batch=[holes,click('multiple'),click('angle-90'),click('angle-180'),click('calculate'),full,click('save'),full];

const chuck={diameter:72,length:20};
const jaws={count:4,phase:0,depth:5,width:5,height:7,gripDiameter:36};
const tailstock={diameter:26,length:22,tipLength:12,tipDiameter:12};
function flows(axis){
 const other=axis==='A'?'B':'A';
 return {
  machine:[...batch,disabled('apply'),disabled('rotation-apply'),host({},{name:'Outra'}),full,
   host({maxAngle:120}),full,host(null),full,host({maxFeed:200}),full,row(1,'title','detail','state','reason'),
   click('recalculate'),full,click('axis-'+other),full,click('recalculate'),full,row(3,'title','detail','state'),
   host({},{holderDiameter:20}),full,click('recalculate'),host({},{holderDiameter:20}),full],
  orientation:[type('rotateX',17),{pending:true},disabled('angle-90'),click('dock-90'),full,disabled('apply'),
   type('rotateY',21),type('rotateZ',33),click('rotation-apply'),full,
   click('rotateZ-plus'),full,click('rotateX-minus'),full,type('rotateY','abc'),click('rotation-apply'),full,
   type('rotateY',400000),click('rotation-apply'),full,click('rotation-reset'),full,
   type('width',30),{inert:'rotation-apply'},click('apply'),full,type('rotateZ',90),click('rotation-apply'),full,
   click('rotation-reset'),full,holes,click('calculate'),disabled('rotation-apply'),disabled('apply'),click('save'),
   disabled('rotation-apply'),click('delete-1'),full,enabled('rotation-apply'),click('rotateX-plus'),full],
  // Solid workholding is not calculated yet (F6/P19). Only its effect on the
  // saved positions is compared here.
  holding:[...batch,host({chuck,jaws}),full,row(1,'state','reason'),
   host({chuck,jaws:{...jaws,gripDiameter:60}}),full,host({tailstock}),full,
   host({jaws:{...jaws,depth:30}}),full,
   host({chuck:undefined,jaws:undefined,tailstock:undefined}),full,click('recalculate'),full],
  review:[{review:true},click('calculate'),full,click('save'),full,click('recalculate'),full,row(1,'state','reason'),
   holes,click('calculate'),full,click('save'),full,click('recalculate'),full,row(1,'state','reason'),row(2,'state','reason')],
  locked:[type('rotateX',17),click('calculate'),full,disabled('rotation-apply'),disabled('apply'),disabled('angle-90'),
   click('dock-90'),full],
  position:[click('dock-90'),full,holes,click('dock-0'),full,click('calculate'),full,type('angle',45),full,
   click('save'),full,click('calculate'),full,type('angle',90),click('calculate'),full,click('angle-180'),full,
   click('calculate'),full,click('angle-0'),full,holes,click('calculate'),full,click('save'),full,
   click('dock-180'),full,holes,click('save'),full,row(2,'title','detail','state'),click('recalculate'),full],
  repeated:[holes,click('calculate'),click('save'),click('repeats'),type('count',3),type('pitch',90),click('repeat'),full,
   row(2,'title','detail','state'),click('repeats'),click('repeat'),full,click('recalculate'),full,
   click('select-2'),click('select-3'),type('count',3),type('pitch',-45),click('repeat'),full,
   host({minAngle:-60}),full,click('delete-5'),host({minAngle:-60}),full,click('recalculate'),full],
  draft:[click('multiple'),click('angle-90'),click('dock-90'),holes,click('calculate'),full,host({},{name:'Outra'}),full,
   click('calculate'),full,host({maxFeed:200}),full,click('calculate'),full,host({maxAngle:45}),full,
   click('axis-'+other),full,click('calculate'),click('save'),full]
 };
}
// Cancel while the first or the second saved position is still calculating.
const interrupted=[...batch,host({maxFeed:200}),{interrupt:0},full,{interrupt:1},full,row(1,'state','reason'),row(2,'state','reason'),
 click('recalculate'),full];
const translated=axis=>[holes,click('multiple'),click('angle-90'),click('calculate'),{field:'save'},click('save'),
 row(2,'title','detail','state'),host({maxFeed:200}),row(2,'title','detail','state','reason'),click('recalculate'),
 click('dock-90'),click('calculate'),{holes:holes.holes},click('dock-0'),host(null),{labels:true}];

const browser=await chromium.launch({executablePath:process.env.CAM_BROWSER,headless:true,args:['--enable-unsafe-swiftshader']});
async function open(axis,locale){
 const page=await browser.newPage({offline:true,viewport:{width:1440,height:900},reducedMotion:'reduce'});
 page.setDefaultTimeout(15000);
 await page.goto(pathToFileURL(html).href);
 await page.locator('#startup-continue').click();
 await page.evaluate(({axis,locale})=>{
  // The bundle keeps its editor state in the page scope.
  setLanguage(locale,{persist:false});
  const points=[[0,0,0],[34,1,3],[5,19,6],[9,5,12]];
  const faces=[[0,2,1],[0,1,3],[1,2,3],[2,0,3]];
  setModel(normalize(faces.map(face=>face.flatMap(i=>points[i]))),'Peça');
  applyProjectMachine({...defaultMachineProfile(),name:'CNC',holderDiameter:14,holderLength:24,
   rotaryA:{orientation:axis,minAngle:-180,maxAngle:270,maxFeed:290,acceleration:72,side:'x-'}});
  machineLibraryUI.resetToProject();
 },{axis,locale});
 await page.locator('#ribbon-four-axis').click();
 await page.locator('#workbench-indexed').click();
 await page.locator('#rotary-settings').waitFor();
 return page;
}

const selectors={
 'rotation-apply':'#apply-rotation','rotation-reset':'#reset-rotation',calculate:'#generate',save:'#save-operation',
 recalculate:'#program-recalculate',repeats:'#rotary-repeats summary',rotateX:'#rotate-x',rotateY:'#rotate-y',rotateZ:'#rotate-z'
};
function selector(id){
 if(selectors[id])return selectors[id];
 const turn=id.match(/^rotate([XYZ])-(plus|minus)$/u);
 if(turn)return `[data-rotate-axis="${'XYZ'.indexOf(turn[1])}"][data-rotate-step="${turn[2]==='plus'?90:-90}"]`;
 const dock=id.match(/^(dock|angle)-(\d+)$/u);
 if(dock)return `#rotary-${dock[1]==='dock'?'dock':'position'} [data-a="${dock[2]}"]`;
 const saved=id.match(/^(select|delete)-(\d+)$/u);
 if(saved){
  const control=saved[1]==='select'?'.operation-select':'.program-actions button:last-child';
  return `#program-list [data-operation-id="${saved[2]}"] ${control}`;
 }
 return '#rotary-'+id;
}

const controls=['dock-90','angle-90','calculate','save','rotation-apply','apply','select-1','delete-1','recalculate','repeats'];
const snapshot=page=>page.evaluate(()=>{
 const brief=r=>({p:r.p,paths:r.paths});
 const rows=entries.map(entry=>{
  const {id,name,toolNumber,coolant}=entry;
  const item=document.querySelector(`#program-list [data-operation-id="${id}"]`);
  return {id,name,toolNumber,...(coolant===undefined?{}:{coolant}),selected:entry.selected!==false,
   needsAreaReview:!!entry.needsAreaReview,parameters:operationParameters(entry),state:item.dataset.state,
   reason:item.querySelector('.operation-state').title||null,result:entry.result?brief(entry.result):null};
 });
 const preview=!result?null:rotaryUI.multi()?rotaryUI.batchRows(indexedEntry(result)).map(e=>brief(e.result)):[brief(result)];
 return structuredClone({config:rotary.config,view:rotary.view,rotation:appliedRotation,rows,preview,
  draft:draftPending,pendingRotation:rotationPending});
});
const ready=page=>page.waitForFunction(()=>!worker&&!recalculationRun&&!document.getElementById('generate').disabled);

async function record(id,axis,locale,actions){
 const page=await open(axis,locale);
 const errors=[];
 page.on('pageerror',error=>errors.push(error.message));
 const values={length:62,width:48,height:36,offsetY:1.375,offsetZ:-.7125,fixtureRadius:18};
 await page.evaluate(values=>{
  for(const [key,value] of Object.entries(values)){
   const field=document.getElementById('rotary-'+key);
   field.value=String(value);
   field.dispatchEvent(new Event('input',{bubbles:true}));
  }
  document.getElementById('rotary-apply').click();
 },values);
 await page.locator('[data-cam-help="drill"]:visible').first().click();
 const toReview=actions[0].review;
 if(toReview)actions=actions.slice(1);
 const request=await page.evaluate(({toReview,centers})=>{
  // A project reopened with a draft whose region still waits for review.
  if(toReview){
   const q=readParameters();
   const own=centers.map(([x,y])=>({kind:'manual',xy:[x+Number(q.originX),y+Number(q.originY)]}));
   const tool=defaultToolForOperation([],'drill','twist');
   applyParameterInputs({...q,...tool,operation:'drill',drillCycle:'simple',drillHoles:own,feed:280,rpm:3600,
    flute:50,reach:60,shankDiameter:4,limitBottomRef:'custom',limitBottomOffset:1.0021});
   draftNeedsAreaReview=true;
   draftPending=true;
   invalidate();
  }
  return structuredClone({probe:'poses',action:'preview',model:originalModel,config:rotary.config,rotation:appliedRotation,
   angle:rotary.view.angle,machine:selectedMachine,p:readParameters(),entries:[],
   toolNumber:Number(document.getElementById('tool-number').value),name:'',state:{},...(toReview?{needsAreaReview:true}:{})});
 },{toReview,centers:holes.holes});
 const steps=[];
 let prior=await page.evaluate(()=>document.getElementById('status').textContent);
 // The application uses one line for results and refusals.
 const told=async()=>{
  const now=await page.evaluate(()=>{
   const refused=document.getElementById('calculation-status').dataset.kind==='error';
   return {text:document.getElementById('status').textContent,refused};
  });
  if(now.text===prior)return;
  prior=now.text;
  steps.push({field:now.refused?'message':'status',text:now.text});
 };
 for(const action of actions){
  if(action.click){
   const target=selector(action.click);
   if(action.click.startsWith('axis-')){
    const orientation=action.click.slice(5);
    await page.evaluate(orientation=>{
     const rotaryA={...selectedMachine.rotaryA,orientation};
     applyProjectMachine({...selectedMachine,rotaryA});
    },orientation);
   }else{
    await page.evaluate(target=>{
     const node=document.querySelector(target);
     if(!node||node.disabled)throw Error('Unavailable '+target);
     node.click();
    },target);
   }
   await ready(page);
   steps.push({click:action.click});
   await told();
  }else if('key' in action){
   await page.evaluate(({target,value})=>{
    const field=document.querySelector(target);
    if(!field||field.disabled)throw Error('Unavailable '+target);
    field.value=value;
    field.dispatchEvent(new Event('input',{bubbles:true}));
   },{target:selector(action.key),value:action.type});
   steps.push({key:action.key,type:action.type});
   await told();
  }else if(action.holes){
   const p=await page.evaluate(centers=>{
    const q=readParameters();
    const own=centers.map(([x,y])=>({kind:'manual',xy:[x+Number(q.originX),y+Number(q.originY)]}));
    const tool=defaultToolForOperation([],'drill','twist');
    applyParameterInputs({...q,...tool,operation:'drill',drillCycle:'simple',drillHoles:own,feed:280,rpm:3600,
     flute:50,reach:60,shankDiameter:4,limitBottomRef:'custom',limitBottomOffset:1.0021});
    draftNeedsAreaReview=false;
    invalidate();
    return structuredClone(readParameters());
   },action.holes);
   steps.push({host:{operation:p}});
   await told();
  }else if(action.machine){
   const {axis:change,patch}=action.machine;
   const {machine,error}=await page.evaluate(({change,patch})=>{
    const machine={...selectedMachine,...patch};
    if(change){
     const fields=Object.entries({...selectedMachine.rotaryA,...change});
     machine.rotaryA=Object.fromEntries(fields.filter(([,value])=>value!==undefined));
    }
    else delete machine.rotaryA;
    try{
     applyProjectMachine(structuredClone(machine));
     return {machine,error:''};
    }catch(error){
     return {machine,error:error.message};
    }
   },{change,patch});
   steps.push({host:{machine},...(error?{refusal:true}:{})});
   if(error)steps.push({field:'message',text:error});
   await told();
  }else if(action.row){
   const texts=await page.evaluate(id=>{
    const item=document.querySelector(`#program-list [data-operation-id="${id}"]`);
    const state=item.querySelector('.operation-state');
    const [detail]=item.querySelectorAll('small');
    return {title:item.querySelector('strong').textContent,detail:detail.textContent,state:state.textContent,
     reason:state.title};
   },action.row);
   for(const part of action.parts)steps.push({field:'row-'+action.row+'-'+part,text:texts[part]});
  }else if(action.inert){
   // The old button stays lit but ignores the click. Here it is disabled.
   const before=await snapshot(page);
   await page.evaluate(target=>document.querySelector(target).click(),selector(action.inert));
   assert.deepEqual(await snapshot(page),before);
   steps.push({disabled:action.inert});
  }else if('interrupt' in action){
   const step=await page.evaluate(async({after,ids})=>{
    const list=()=>entries.filter(e=>e.result).length;
    document.getElementById('program-recalculate').click();
    const limit=performance.now()+10000;
    while(!recalculationRun||list()!==after){
     if(performance.now()>limit)throw Error('No saved position finished');
     await new Promise(done=>setTimeout(done,0));
    }
    const disabled=Object.entries(ids).filter(([,target])=>{
     const node=document.querySelector(target);
     return !node||node.disabled||!!node.closest('fieldset:disabled');
    }).map(([id])=>id);
    const machine={...selectedMachine,name:'Tardia',holderDiameter:20};
    let refusal='';
    try{
     applyProjectMachine(structuredClone(machine));
    }catch(error){
     refusal=error.message;
    }
    const cancel=document.getElementById('project-cancel');
    const label=cancel.textContent;
    cancel.click();
    // The interface translates the status right after this task.
    await new Promise(done=>setTimeout(done,50));
    return {after,disabled,machine,refusal,label,status:document.getElementById('status').textContent};
   },{after:action.interrupt,ids:Object.fromEntries(controls.map(id=>[id,selector(id)]))});
   prior=step.status;
   steps.push({interrupted:step});
  }else if(action.full){
   const expected=await snapshot(page);
   // Browser versions disagree on the last bit of sin and cos. Only a pose
   // that depends on them may differ, and by far less than any tolerance.
   const turned=expected.rotation.some(angle=>angle%90!==0);
   steps.push({expected,...(turned?{within:1e-12}:{})});
  }
  else if(action.pending)assert(await page.evaluate(()=>rotationPending));
  else if(action.field==='save'){
   steps.push({field:'save',text:await page.evaluate(()=>document.getElementById('save-operation').textContent)});
  }else if(action.labels){
   const labels=await page.evaluate(()=>({
    indexed:document.querySelector('#rotary-dock [data-i="indexed"]').textContent,
    'ui.applyRotation':document.getElementById('apply-rotation').textContent,
    'ui.resetRotation':document.getElementById('reset-rotation').textContent,
    'ui.rotateX':document.getElementById('rotate-x').closest('label').firstChild.nodeValue,
    'ui.orientation':document.querySelector('.rotation-panel h2').textContent,
    'ui.orientationHint':document.querySelector('.rotation-panel .hint').textContent,
    'ui.recalculate':document.getElementById('program-recalculate').textContent,
    next:document.querySelector('#rotary-dock p').textContent
   }));
   for(const [key,text] of Object.entries(labels))steps.push({field:'label.'+key,text});
  }else{
   const id=action.disabled??action.enabled;
   const off=await page.evaluate(target=>{
    const node=document.querySelector(target);
    return !node||node.disabled||!!node.closest('fieldset:disabled')||node.hidden;
   },selector(id));
   assert.equal(off,!!action.disabled,id+' after '+JSON.stringify(steps.slice(-3)).slice(0,900));
   steps.push(action);
  }
 }
 assert.deepEqual(errors,[],id);
 await page.close();
 return {id:'rotary-sequence-'+id,request,locale,steps};
}

const jobs=[];
for(const axis of ['A','B']){
 const locale=axis==='A'?'pt':'en';
 for(const [name,actions] of Object.entries(flows(axis)))jobs.push([name+'-'+axis,axis,locale,actions]);
}
for(const axis of ['A','B'])jobs.push(['interrupted-'+axis,axis,axis==='A'?'pt':'de',interrupted]);
locales.forEach((locale,i)=>jobs.push(['texts-'+locale,i%2?'B':'A',locale,translated(i%2?'B':'A')]));
const only=process.argv.find(arg=>arg.startsWith('--only='))?.slice(7);
const selected=jobs.filter(([id])=>!only||id.startsWith(only));
const rows=[];
try{
 const queue=selected.map((job,index)=>({job,index}));
 const lane=async()=>{
  for(let next=queue.shift();next;next=queue.shift()){
   try{
    rows[next.index]=await record(...next.job);
   }catch(error){
    throw Error(next.job[0],{cause:error});
   }
  }
 };
 await Promise.all([lane(),lane(),lane(),lane()]);
}finally{await browser.close()}
const text=JSON.stringify({reference:'fe9df17bdc9875d3366f924650b79fb10d4da0c5',rows},null,0)+'\n';
if(only)writeFileSync(process.env.OFICINA_SAMPLE??'/dev/null',text);
else if(process.argv.includes('--write'))writeFileSync(out,text);
else assert.equal(readFileSync(out,'utf8').trim(),text.trim());
console.log(JSON.stringify({rows:rows.length,steps:rows.reduce((n,r)=>n+r.steps.length,0),bytes:text.length}));
