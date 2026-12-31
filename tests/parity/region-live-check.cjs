// Paired component crops, not screenshots of a complete migrated window.
'use strict';
const fs=require('node:fs');
const {join,resolve,dirname}=require('node:path');
const {createHash}=require('node:crypto');
const {execFileSync}=require('node:child_process');
const assert=require('node:assert/strict');
const {PNG}=require(join(dirname(require.resolve('playwright-core/package.json')),'lib/utilsBundle.js'));
const pair=require('./viewport-pair.cjs');
const sha='fe9df17bdc9875d3366f924650b79fb10d4da0c5';
execFileSync('git',['diff','--quiet',sha,'--','src','tests/auto'],{windowsHide:true});
const root=resolve('artifacts/131/region-live'),dir=resolve(process.env.OFICINA_REGION_FIELDS||'');
assert.equal(dirname(dir),root);
assert.match(dir.slice(root.length+1),/^run-\d+$/);
const hash=b=>createHash('sha256').update(b).digest('hex');
const source=(name,file)=>fs.readFileSync(join(root,'..',name,'reference',file));
const get=file=>fs.readFileSync(join(dir,file));
const put=(file,data)=>fs.writeFileSync(join(dir,file),data,{flag:'wx'});
function reference(name,digest,count=6){
 const raw=source(name,'report.json');
 assert.equal(hash(raw),digest);
 const ref=JSON.parse(raw);
 assert.equal(ref.sha,sha);
 assert.equal(ref.runs.length,count);
 assert.equal(hash(fs.readFileSync(join(__dirname,name+'.cjs'),'utf8').replaceAll('\r\n','\n')),ref.script);
 assert.ok(ref.runs.every(r=>r.passed&&!r.errors.length));
 return ref;
}
const manifests={
 'region-alert':'66253d60a96d1343ed95c91e02ce0870776451f922c800e3698797a130f7af12',
 'region-live':'75c8fcf8386eae4c6710cc01a870fdb0b9e19ef2b0372059c4186d410b1b978c',
 'region-stop':'781e0ea66f703d6613be24a3d7c4204e708c8f0376efc5eb9f15c2d71f0e5002',
 'region-plunge':'bae7c7685ff95b970443134133812cfbc6ad3f54f2b3d2092d96ea2248bb4570',
 'region-frame':'4224d406faad15c0a74887670e5c00a8e58869324ef4094fd9c007374ce4dd53',
};
const [alerts,live,stop,plunge,frame]=Object.entries(manifests).map(([k,v])=>reference(k,v,3));
const style=reference('region-style','660377ee33419e6b62bd05daab1b2ab5664edbdeac6c838a7e990c8be25d462a');
for(const report of [live,stop,plunge,frame,alerts,style]){
 assert.equal(report.bundle,live.bundle);
 assert.equal(report.browser,live.browser);
 if(report!==style)assert.equal(report.producer,hash(fs.readFileSync(join(__dirname,'assembly-reference.cjs'),'utf8').replaceAll('\r\n','\n')));
}
const orbit=process.env.OFICINA_LIVE_ORBIT?
 reference('region-orbit','98bf9e8a6fbd12bd01eae1f041375a24bc1dda5141ac75e577b2b23db41f46df',3):null;
if(orbit){
 for(const k of ['producer','bundle','browser'])assert.equal(orbit[k],live[k]);
 assert.ok(orbit.runs.every(r=>r.states.map(s=>s.state).join(',')==='advance,enlarged,i1,right,step,whole,home'));
}
const playing=process.env.OFICINA_LIVE_PLAYING?
 reference('region-playing','5fc2e489b16dd72123474f171ba40e031017c21115c8dc89713df86f53346a70',3):null;
if(playing){
 assert.ok(!orbit);
 for(const k of ['producer','bundle','browser'])assert.equal(playing[k],live[k]);
 assert.ok(playing.runs.every(r=>r.states.map(s=>s.state).join(',')==='advance,i1,whole,standard'));
}
const drag=process.env.OFICINA_LIVE_DRAG?
 reference('region-drag','30b6382babdd6a9cd48e03557572317ac9cd3883d957625b038d24badde23fc6',3):null;
if(drag){
 assert.ok(!orbit&&!playing);
 for(const k of ['producer','bundle','browser'])assert.equal(drag[k],live[k]);
 for(const r of drag.runs){
  const {mouse,touch,coarse}=r.hints;
  assert.equal(coarse,r.mode!=='classic');
  assert.equal(touch.visible,false);
  assert.equal(mouse.visible,!coarse);
  assert.equal(mouse.text,'Esquerdo: girar · Direito: pan · Roda: zoom');
  if(!coarse){
   assert.equal(mouse.color,'rgb(165, 175, 187)');
   assert.equal(mouse.size,'10px');
   assert.deepEqual(mouse.rect,[16,r.states[0].rect[3]-26,217.515625,14]);
   assert.deepEqual(mouse.ranges.map(v=>v[1]-16),[0,77.3125,87.484375,152.3125,162.484375]);
  }
 }
 assert.ok(drag.runs.every(r=>r.states.map(s=>s.state).join(',')==='advance,rotate,pan,i1,whole'));
}
const focus=process.env.OFICINA_LIVE_FOCUS?
 reference('region-focus','341060aae8d0c8b83ebc005fbe73743f84ec5ae1d9a24b35239f1ff86cceea00',3):null;
if(focus){
 assert.ok(!orbit&&!playing&&!drag);
 for(const k of ['producer','bundle','browser'])assert.equal(focus[k],live[k]);
 for(const r of focus.runs){
  assert.equal(r.states.map(s=>s.state).join(','),'iso,tab-top,top,tab-side,side,back,fit');
  assert.ok(r.states.every(s=>s.time===0&&s.revision===1&&!s.paused&&!s.playing));
 }
}
const resetCycle=process.env.OFICINA_LIVE_RESUME==='reset';
const resumeName=resetCycle?'region-resume-reset':'region-resume';
const resumeHash=resetCycle?'233defd6600513ab41525947068b3293de901bfdcc8c0aa2bf9b77c1d7a47eca':
 '5f710957d2efac1c5d289fe38ded30d9b6673b2bd67f71bf07e5e0f33cc54773';
const resume=process.env.OFICINA_LIVE_RESUME?reference(resumeName,resumeHash,3):null;
const resumeUI=require('./region-resume-ui.cjs');
if(resume){
 assert.ok(!orbit&&!playing&&!drag&&!focus);
 for(const k of ['producer','bundle','browser'])assert.equal(resume[k],live[k]);
 for(const r of resume.runs){
  const old=stop.runs.find(t=>t.mode===r.mode&&t.op===r.op);
  assert.deepEqual({...r.setup,motion:r.setup.motion.slice(0,3)},old.setup);
  assert.equal(r.states.map(s=>s.state).join(','),resetCycle?'stop,second-stop,reset,again':'stop,second-stop');
  if(resetCycle){
   assert.deepEqual(r.states.map(s=>s.revision),[3,4,5,7]);
   assert.equal(r.resetTrace.samples.length,5);
   assert.ok([r.resetTrace.immediate,...r.resetTrace.samples].every(s=>s.heights===r.states[2].heights&&s.time===0&&!s.hit));
   assert.deepEqual(r.states[0].heights,r.states[3].heights);
   assert.deepEqual(r.states[0].shot.hash,r.states[3].shot.hash);
  }
 }
}
const qualityChange=process.env.OFICINA_LIVE_STOP_QUALITY?
 reference('region-stop-quality','cc398994e42d11fbcaeaebe36a0b48c25d8d72ec1455ff9ed657841c69f48d0f',3):null;
if(qualityChange){
 assert.ok(!orbit&&!playing&&!drag&&!focus&&!resume);
 for(const k of ['producer','bundle','browser'])assert.equal(qualityChange[k],live[k]);
 for(const r of qualityChange.runs){
  assert.deepEqual(r.setup,stop.runs.find(t=>t.mode===r.mode&&t.op===r.op).setup);
  assert.deepEqual(r.states.map(s=>s.state),['stop','standard','detail','finish','reset']);
  assert.deepEqual(r.states.map(s=>s.level),['collision','near','collision','collision','normal']);
  assert.ok(r.states.slice(1,4).every(s=>s.trace.replaced&&s.trace.newStock&&s.action.outcome==='changed'));
  assert.equal(r.states[0].heights,r.states[2].heights);
 }
}
const regionChange=process.env.OFICINA_LIVE_STOP_SWITCH?
 reference('region-stop-switch','3c1d9526ce1ef43d082bb7d97fd433a0977d5fd3043e2ad3a4706626ec95cb9b',3):null;
if(regionChange){
 assert.ok(!orbit&&!playing&&!drag&&!focus&&!resume&&!qualityChange);
 for(const k of ['producer','bundle','browser'])assert.equal(regionChange[k],live[k]);
 for(const r of regionChange.runs){
  assert.deepEqual(r.setup,stop.runs.find(t=>t.mode===r.mode&&t.op===r.op).setup);
  assert.deepEqual(r.states.map(s=>s.state),['stop','i1','whole','reset']);
  assert.deepEqual(r.states.map(s=>s.level),['collision','collision','near','normal']);
  assert.ok(r.states.slice(1,3).every(s=>s.trace.replaced&&s.trace.newStock));
  assert.deepEqual(r.states.map(s=>s.stockQuality),['detail','finish','detail','detail']);
  assert.ok(r.states.every(s=>s.quality==='detail'));
  assert.ok(r.states[1].time<r.states[0].time&&r.states[2].time===r.states[1].time);
 }
}
const switched=regionChange||qualityChange;
function input(r){
 const same=m=>m.mode===r.mode&&m.op==='parallel';
 const p=plunge.runs.find(same),s=style.runs.find(same).states[0];
 const f=frame.runs.find(same).states[0],setup=stop.runs.find(same).setup;
 const [x,y,w,h]=f.rect,[gx,gy,gw]=p.states[0].controls[0];
 const {size:[a,b,z],diameter,step,resolution,components,duration,initial}=setup;
 assert.deepEqual(components,p.prefix.components);
 assert.deepEqual(setup.motion,p.prefix.motion);
 const prefix=require('./region-plunge-input.cjs')(p,s).slice(1);
 // The host allocates a viewport and a column. No results, output boxes,
 // contact details, height buffers or state transitions in this input.
 const origin=alerts.runs.find(same).states.find(t=>t.state==='origin');
 const clip=origin.scrolls['.inspector-content'];
 const parent=[clip.rect[1]-Math.round(y),parseFloat(clip.scrollPadding)||0,
  origin.boxes['#sim-safety'].rect[1]-Math.round(y)];
 const values=[5,a,b,z,0,0,0,0,f.upper,0,a,0,b,w,h,...f.view,diameter,step,duration,
  ...components.flatMap(c=>[c.low,c.high,c.radius]),...initial,...f.mount,
  ...prefix,resolution,gx-x,gy-Math.round(y),gw,...parent];
 assert.ok(values.every(Number.isFinite));
 assert.equal(values.length,88);
 return values.join(' ')+'\n';
}
assert.deepEqual(live.runs.map(r=>r.mode),['classic','landscape','portrait']);
if(process.argv.includes('--prepare')){
 const inputs=live.runs.map(r=>[r.mode+'.input',input(r)]);
 fs.mkdirSync(dir);
 for(const [name,data] of inputs)put(name,data);
 if(resume)for(const r of resume.runs)for(const [file,data] of resumeUI.inputs(r))put(file,data);
 if(playing)for(const r of playing.runs)for(const s of r.states)if(s.trace){
  assert.ok(s.trace.ticks.length>=2&&s.trace.ticks.every(t=>Number.isFinite(t)&&t>0));
  put(r.mode+'-'+s.state+'.ticks',s.trace.ticks.join(' ')+'\n');
 }
 return;
}

// Compare each settled scene, not an internally forced widget state.
const diagnose=process.argv.includes('--diagnose');
const measure=process.argv.includes('--measure');
const preview=process.argv.includes('--preview');
const targets=preview?[process.env.OFICINA_LIVE_BACKEND||'native']:['native','web','gl','absent'];
assert.ok(targets.every(t=>['native','web','gl','absent'].includes(t)));
const rows=[];
function crop(bytes,r,s,main){
 const image=PNG.sync.read(bytes);
 const [x,y,width,height]=s.rect.map(Math.round);
 assert.deepEqual([image.width,image.height],main?[r.width,r.height]:[r.width-x,height]);
 const scene=new PNG({width,height});
 PNG.bitblt(image,scene,main?x:0,main?y:0,width,height,0,0);
 return PNG.sync.write(scene);
}
const active=[
 [regionChange,'region-stop-switch','whole','Retorno-bloco','Troca-regiao',12],
 [qualityChange,'region-stop-quality','standard','Proximidade','Troca-qualidade',15],
 [resume,resumeName,resetCycle?'reset':'stop',resetCycle?'Reiniciar':'Continuar',resetCycle?'Reinicio':'Retomada',resetCycle?12:6],
 [focus,'region-focus','tab-side','Teclado','Foco',21],
 [drag,'region-drag','pan','Arraste','Giro-pan',15],
 [playing,'region-playing','standard','Pausa-automatica','Em-movimento',12],
 [orbit,'region-orbit','right','Vista','Cubo-integrado',21],
].find(([ref])=>ref);
const [scenario,folder,previewState,shortName,fullName,count]=active||[null,null,'detail','Comparacao','Simulacao',39];
const focusCodes={view:6,'sim-play':5,'sim-progress':4,'sim-reset':3};
const selectorCodes={'sim-region':1,'sim-quality':2};
function compare(r,s,paused,route){
 if(preview&&process.env.OFICINA_ONLY&&r.mode!==process.env.OFICINA_ONLY)return;
 if(preview&&(s.state!==previewState||(!scenario&&!paused)))return;
 const key=r.mode+'-'+(paused&&!resume?'stop-':'')+s.state+'.'+route;
 if(diagnose&&!fs.existsSync(join(dir,key+'.txt')))return;
 const [nums,words]=get(key+'.txt').toString().trimEnd().split(/\r?\n/);
 const m=nums.split(' ').map(Number),labels=words.split('\t');
 assert.equal(m.length,102);
 assert.ok(m.every(Number.isFinite));
 const heights=route==='native'?hash(get(key+'.bin')):get(key+'.sha256').toString();
 const delta=[];
 function check(group,a,b){
  if(!require('node:util').isDeepStrictEqual(a,b))delta.push({group,actual:a,expected:b});
 }
 const [x,y]=s.rect;
 const place=box=>box?[box[0]+x-Math.round(x),box[1]+y-Math.round(y),...box.slice(2)]:[-1,-1,-1,-1];
 check('material',[m[37],m[38],m[86],m[87],heights],[s.revision,s.volume,s.nx,s.ny,s.heights]);
 check('time',[m[39],m[40],m[45],...m.slice(46,49)],[s.time,s.progress,s.index,...s.position]);
 check('lock',[m[41],m[88],m[89],m[96],m[97]],[+!!s.contact,+s.paused,+s.playing,s.hit?.fraction??-1,s.hit?.gap??-1]);
 if(paused||switched)check('request',m[44],resume?1000:s.requested);
 check('selector',m.slice(84,86),[['standard','detail','finish'].indexOf(s.quality),+!!s.selected]);
 check('focus',[m[36],m[83]],[focusCodes[s.focus]??0,selectorCodes[s.focus]??0]);
 if(resetCycle){
  if(s.state==='reset'){
   check('cleared',[m[44],...labels.slice(5,7),labels[8]],[-1,s.alertTitle,s.alertHit,s.contact]);
  }
 }
 // The reference JSON converts -workAxisAngle() = -0 to 0.
 const angles=m.slice(49,55);
 check('camera',focus?angles.map(v=>v===0?0:v):angles,s.view);
 // Reference reports serialize numbers with JSON.stringify, so the sign
 // of projected zero cannot be recovered. Retain it in the diagnostic.
 const points=[...m.slice(55,67),...m.slice(90,96)];
 const negativeZero=points.flatMap((v,i)=>Object.is(v,-0)?[i]:[]);
 check('points',points.map(v=>v===0?0:v),[...s.samples.flatMap(p=>p.slice(0,2)),...s.samples.map(p=>p[2])]);
 check('readouts',[...labels.slice(0,5),labels[7]],s.texts);
 if(paused||switched)check('alert',[labels[5],labels[6],labels[8]],[s.alertTitle,s.alertHit,s.contact]);
 for(let i=0;i<9;i++)check('timeline-'+i,m.slice(i*4,i*4+4),s.timeline[i]);
 check('cube',m.slice(67,75),[s.cube,s.home].flatMap(box=>box||[-1,-1,-1,-1]));
 check('fields',m.slice(75,83),s.fields.flatMap(place));
 // Reset after a collision retains the inspector scroll. The region-live
 // reset at 1.9% has never scrolled to an alert and still uses origin.
 const alertState=paused?'stop':resetCycle&&s.state==='reset'?'reset':'origin';
 const allocation=alerts.runs.find(a=>a.mode===r.mode).states.find(t=>t.state===alertState);
 if(resetCycle){
  const [left,top,width,height]=allocation.boxes['#sim-safety'].rect;
  check('inspector-allocation',s.safetyBox,[left-x,top-y,width,height]);
 }
 const box=allocation.boxes['.sim-alert-message'].rect;
 const expectedMessage=switched?place(s.messageBox):[box[0]-Math.round(x),box[1]-Math.round(y),...box.slice(2)];
 check('message',m.slice(98),expectedMessage);
 let controls;
 if(focus){
  controls=get(key+'.view').toString().trim().split(' ').map(Number);
  assert.ok(controls.length===19&&controls.every(Number.isFinite));
  const index=s.tools.findIndex(t=>t.id===s.focus)+1;
  assert.ok(index);
  const clicks=r.states.slice(0,r.states.indexOf(s)+1).flatMap(t=>t.clicks);
  assert.ok(clicks.every(t=>t.trusted));
  check('viewButtons',controls.slice(0,16),s.tools.flatMap(t=>t.box));
  check('viewFocus',controls.slice(16),[index,s.ring?index:0,clicks.length]);
 }
 if(orbit||drag||focus){
  const [face,ring]=get(key+'.cube').toString().trim().split(' ').map(Number);
  check('cubeFocus',face,s.cubeFocus);
  if(face!==-1)check('cubeRing',ring,Number(s.ring));
 }
 if(playing&&s.trace)verifyExchange(get,key,s,check);
 const continuation=resume&&s.state==='second-stop'?resumeUI.verify(r,route,get,check):undefined;
 const shot=source(folder||(paused?'region-stop':'region-live'),s.shot.file);
 assert.equal(hash(shot),s.shot.hash);
 const left=diagnose?null:crop(shot,r,s,true);
 const comparison=diagnose?{}:pair({ref:()=>left,get:file=>crop(get(file),r,s,false),put,hash,PNG},
   preview?shortName:fullName,key,{file:s.shot.file,hash:hash(left)});
 rows.push({key,...comparison,heights,values:m,controls,continuation,labels,negativeZero,delta});
}
const shown=new Set();
for(const route of targets)for(const data of scenario?[scenario]:[live,stop])for(const r of data.runs){
 assert.equal(get(r.mode+'.input').toString(),input(r));
 for(const s of r.states)compare(r,s,data===stop||(data===resume&&s.state!=='reset'),route);
}
for(const row of rows)for(const d of row.delta)if(!shown.has(d.group)){
 console.log(row.key,d.group,JSON.stringify([d.actual,d.expected]).slice(0,330));shown.add(d.group);
}
for(const route of targets){
 const set=rows.filter(r=>r.key.endsWith('.'+route));
 console.log(route,set.length,'states, exact',set.filter(r=>!r.delta.length).length,
  'samples',set.reduce((n,r)=>n+r.values[86]*r.values[87],0));
}
if(diagnose)return;
if(preview){
 assert.equal(rows.length,process.env.OFICINA_ONLY?1:3);
 assert.equal(shown.size,0);
 console.log(rows.map(r=>[r.file,r.different]));
 return;
}
assert.equal(rows.length,targets.length*count);
const sources={sha,browser:live.browser,manifests,orbit:orbit?.script,playing:playing?.script,drag:drag?.script,focus:focus?.script};
put('comparison.json',JSON.stringify({...sources,resume:resume?.script,qualityChange:qualityChange?.script,regionChange:regionChange?.script,rows},null,2)+'\n');
assert.equal(shown.size,0,'different behavior or geometry');
if(!measure)assert.ok(rows.every(r=>!r.different),'scene pixels differ');

// The worker can still owe one presentation. The synchronous candidate
// consumes that clock sample immediately. Compare the requested target in
// both cases and compare the old physical grid only for published frames.
// The successor grid, hit and labels must always match independently.
function verifyExchange(get,key,s,check){
 const t=s.trace,b=t.before;
 assert.ok(t.trusted&&t.newOwner&&t.newStock&&t.sameOwner);
 assert.equal(t.newAfter,s.heights);
 assert.equal(t.oldBefore,t.oldAfter);
 const rows=get(key+'.before').toString().trim().split(/\r?\n/).map(x=>x.split(/\s+/).map(Number));
 assert.equal(rows.length,t.ticks.length);
 assert.equal(rows.length,t.frames.length+Number(t.unpublished));
 const duration=stop.runs.find(r=>key.startsWith(r.mode+'-')).setup.duration;
 for(const [i,v] of rows.entries()){
  assert.equal(v.length,17);
  assert.ok(v.every(Number.isFinite));
  const frame=t.frames[i],request=frame||b;
  check('exchange-clock',v.slice(0,5),[request.target,request.last,request.target,1,0]);
  check('exchange-status',v.slice(13),[-1,-1,-1,1]);
  if(frame)check('exchange-stock',v.slice(5,13),[2,frame.index,...frame.position,
     frame.revision,frame.volume,Math.round(1000*frame.time/duration)]);
 }
 check('exchange-settled',s.time,b.target);
}
