// F0 default Faceamento. Compare the same 27 frames before and after the frame pass.
// --measure never changes a verdict, and never skips integrity checks.
'use strict';
const fs=require('node:fs');
const {join,dirname,resolve}=require('node:path');
const assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
const {PNG}=require(join(dirname(require.resolve('playwright-core/package.json')),'lib/utilsBundle.js'));
const {compare}=require('./add-check.cjs');
const hash=b=>createHash('sha256').update(b).digest('hex');
const root=resolve(__dirname,'../../artifacts/131');
const base=join(root,'frame-reference/reference');
const ribbon=process.argv.includes('--ribbon');
const old=join(root,'default-check'),current=join(root,ribbon?'default-ribbon':'default-frame');
const sha='fe9df17bdc9875d3366f924650b79fb10d4da0c5';
const hashes={
 reference:'b14572cb41456defcd87415419516df1415706388ceb584e4a3ccdf59cfee4f0',
 previous:'e401790b3537b9cca7a65b4b80c2e6ba9fb1d0fa5ba1a7f36f73036fbbf2f3fc',
 windowsPrevious:'c7c276c9018eaaa507f19953696b9b8228dec1bf3be2901cd13ee6be11b879bf'
};
function read(folder,name,digest){
 const bytes=fs.readFileSync(join(folder,name));
 if(digest)assert.equal(hash(bytes),digest,'SHA-256 '+name);
 return bytes;
}
function references(){
 const manifest=JSON.parse(read(base,'report.json',hashes.reference));
 assert.equal(manifest.sha,sha);
 const frames=[];
 for(const mode of ['classic','landscape','portrait']){
  const run=manifest.runs.find(r=>r.variant===mode);
  assert.ok(run.passed&&!run.blocked&&!run.errors.length);
  for(const stage of ['tool','draft','saved']){
   const meta=run.stages.find(s=>s.stage===stage),name=mode+'-'+stage;
   const data=JSON.parse(read(base,name+'.json',meta.json));
   assert.deepEqual([data.sha,data.variant,data.stage,data.png,data.reference,data.dpr],
    [sha,mode,stage,meta.png,meta.reference,1]);
   const image=read(base,name+'.png',meta.png),png=PNG.sync.read(image);
   assert.deepEqual(data.viewport,[png.width,png.height]);
   const strips=probes(data);
   // The reference itself must be uniform over every pixel in every inset and divider.
   for(const p of strips){
    const count=solid(png,p);
    assert.equal(count,0,name+' '+p.name+' is not a uniform F0 stripe');
   }
   frames.push({mode,stage,name,data,image,png,meta,strips,labels:labels(data)});
  }
 }
 return frames;
}
// Device edge coordinates are independently rounded at DPR 1. These strips are
// chosen from F0 layout and padding, never by sampling the candidate's colors.
function edges([x,y,w,h]){
 return [Math.round(x),Math.round(y),Math.round(x+w),Math.round(y+h)];
}
function probes(frame){
 const {nodes:n,variant}=frame;
 const patches=[];
 function strip(name,key,side,depth,offset=0,trim=0,paint=key,border=-1){
  if(!n[key]?.inClip)return;
  const [x,y,r,b]=edges(n[key].clip);
  const rect=side==='left'?[x+offset,y+trim,depth,b-y-2*trim]:
   side==='right'?[r-offset-depth,y+trim,depth,b-y-2*trim]:
   [x+trim,side==='top'?y+offset:b-offset-depth,r-x-2*trim,depth];
  const rgba=border<0?n[paint].background:n[paint].borders[border].rgba;
  if(border>=0)assert.equal(n[paint].borders[border].width,depth,key);
  assert.equal(rgba[3],1,key);
  patches.push({name,rect,rgba:[...rgba.slice(0,3),255]});
 }
 for(const key of ['header','projectTabs','ribbon']){
  strip(key+'.inset',key,'left',4,0,2);
  strip(key+'.bottom',key,'bottom',1,0,0,key,2);
 }
 strip('tree.divider','tree','right',1,0,0,'tree',1);
 strip('tree.header','treeHeading','top',6);
 strip('tree.headerBottom','treeHeading','bottom',1,0,0,'treeHeading',2);
 strip('tree.inset','treeScroll','left',5,0,0,'tree');
 strip('tree.footerTop','treeFooter','top',1,0,0,'treeFooter',0);
 strip('tree.footer','treeFooter','top',10,1);
 strip('scene.top','scene','top',6);
 strip('scene.bottom','scene','bottom',6);
 strip('inspector.divider','inspector','left',1,0,0,'inspector',3);
 strip('inspector.header','inspectorHeading','left',8);
 strip('inspector.tabsBottom','tabs','bottom',1,0,0,'tabs',2);
 strip('inspector.content','content','left',7,0,0,'inspector');
 strip('editor.footerTop','editorFooter','top',1,0,0,'editorFooter',0);
 strip('editor.footer','editorFooter','left',5,0,1);
 strip('status.top','statusBar','top',1,0,0,'statusBar',0);
 strip('status.inset','statusBar','left',6,0,1);
 if(variant==='classic'){
  for(let i=1;n['group'+i];i++){
   const key='group'+i;
   if(n[key].borders[1].width===1)strip(key+'.divider',key,'right',1,0,0,key,1);
  }
 }
 strip('header.top','header','top',2);
 strip('ribbon.bottomInset','ribbon','bottom',1,1);
 strip('tree.scrollTop','treeScroll','top',6,0,5,'tree');
 strip('tree.footerBottom','treeFooter','bottom',6);
 strip('inspector.contentTop','content','top',6,0,7,'inspector');
 strip('editor.footerInset','editorFooter','top',3,1,5);
 strip('status.inner','statusBar','top',2,1,6);
 return patches;
}

function scan(image,rect,visit){
 const [x,y,w,h]=rect;
 assert.ok(x>=0&&y>=0&&w>0&&h>0&&x+w<=image.width&&y+h<=image.height,JSON.stringify(rect));
 for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++){
  const offset=4*(j*image.width+i);
  visit(image.data.readUInt32BE(offset),offset,i,j);
 }
}
function solid(image,p){
 const expected=Buffer.from(p.rgba).readUInt32BE();
 let changed=0;
 scan(image,p.rect,color=>{if(color!==expected)changed++;});
 return changed;
}
function labels(data){
 const items=[];
 const keys=data.textIds.static;
 for(const key of keys){
  const n=key.startsWith('more.')?data.more[Number(key.slice(5))]:data.nodes[key];
  assert.ok(n.inClip&&n.kind==='static');
  for(const run of n.runs)for(const line of run.lines){
   const [x,y,right,bottom]=edges(line.clip);
   if(right<=x||bottom<=y||!line.text.trim())continue;
   items.push({key,id:n.id||n.cls||key,text:line.text,rect:[x,y,right-x,bottom-y],
    cssBox:line.box,font:n.fonts?.map(f=>f.postScriptName),size:n.css.fontSize,weight:n.css.fontWeight,color:n.color});
  }
 }
 return items;
}
// Do not infer spelling or font identity from a PNG. Count ink relative to the
// most common pixel in each text rectangle, and retain the unfiltered RGBA delta.
function textMetrics(image,reference,rect){
 const frequencies=new Map();
 let changed=0;
 scan(image,rect,(c,offset)=>{
  if(c!==reference.data.readUInt32BE(offset))changed++;
  frequencies.set(c,(frequencies.get(c)||0)+1);
 });
 let dominant,maximum=0;
 for(const [c,n] of frequencies)if(n>maximum){maximum=n;dominant=c;}
 const b=[image.width,image.height,-1,-1];
 scan(image,rect,(c,offset,x,y)=>{
  if(c===dominant)return;
  b[0]=Math.min(b[0],x);b[1]=Math.min(b[1],y);
  b[2]=Math.max(b[2],x);b[3]=Math.max(b[3],y);
 });
 const nonDominant=rect[2]*rect[3]-maximum;
 return {changed,nonDominant,boundsInclusive:nonDominant?b:null};
}
function candidate(folder){
 const isPrevious=folder===old;
 const bytes=read(folder,'report.json',isPrevious?hashes.previous:null),report=JSON.parse(bytes);
 assert.equal(report.sha,sha);
 assert.equal(report.runs.length,6);
 const visualBytes=read(folder,'visual.json',isPrevious?hashes.windowsPrevious:null);
 const visual=JSON.parse(visualBytes);
 assert.equal(visual.sha,sha);assert.equal(visual.web,hash(bytes));assert.equal(visual.frames.length,27);
 function capture({mode,stage,meta,data},engine){
  let file,expected,status;
  if(engine==='windows'){
   file=['windows',mode,stage].join('-')+'.png';
   expected=visual.frames.find(f=>f.mode===mode&&f.step===stage&&f.engine===engine).actual;
   // *.bar files are test inputs in this harness, not a Windows text observation.
  }else{
   const run=report.runs.find(r=>r.mode===mode&&r.route===engine);
   assert.ok(run.passed);
   assert.equal(run.backend,engine==='auto'?'BrowserWebGpu':'Gl');
   const shot=run.pristine[stage];
   assert.equal(shot.referenceHash,meta.reference); // original default-face
   file=['default',engine,mode,stage].join('-')+'.png';
   assert.equal(file,shot.file);
   expected=shot.hash;
   const content=key=>data.nodes[key]?.inClip?data.nodes[key].runs.map(r=>r.raw).join(''):'';
   status={message:shot.bar.message,total:shot.bar.total,
    messageExact:shot.bar.message===content('status'),totalExact:shot.bar.total===content('estimate')};
  }
  const prior=visual.frames.find(f=>f.mode===mode&&f.step===stage&&f.engine===engine);
  assert.equal(prior.source,meta.reference);
  assert.equal(expected,prior.actual);
  assert.match(expected,/^[0-9a-f]{64}$/);
  const image=read(folder,file,expected);
  return {image,file,status};
 }
 return {capture,hash:hash(bytes),visual:hash(visualBytes)};
}

const regions=['header','projectTabs','ribbon','treeHeading','treeScroll','treeFooter','scene',
 'inspectorHeading','tabs','content','editorFooter','statusBar','view'];
function evaluate(frame,run){
 const {image,file,status}=run;
 const diff=compare(frame.image,image,frame.data.nodes.view.box);
 const png=PNG.sync.read(image);
 const zones={};
 for(const key of regions){
  const area=frame.data.nodes[key];
  if(!area?.inClip)continue;
  const [x,y,r,b]=edges(area.clip),rect=[x,y,r-x,b-y];
  let changed=0;
  scan(png,rect,(c,i)=>{if(c!==frame.png.data.readUInt32BE(i))changed++;});
  zones[key]={rect,pixels:(r-x)*(b-y),changed};
 }
 const strips=frame.strips.map(p=>solid(png,p));
 const text=frame.labels.map(l=>textMetrics(png,frame.png,l.rect));
 return {file,hash:hash(image),full:diff,changedOutsideView:diff.changed-diff.buttonChanged,
  zones,strips,text,observedBar:status??null};
}
function main(){
 const previous=candidate(old),next=candidate(current);
 const report={sha,...hashes,current:next.hash,windowsCurrent:next.visual,
  script:hash(fs.readFileSync(__filename,'utf8').replaceAll('\r\n','\n')),
  note:'Raw RGBA counts. Full frames include controls and canvas. Strips are disjoint samples. Text boxes may overlap. Ink bounds are descriptive. Only observedBar carries runtime strings. No acceptance of missing controls.',
  frames:[],runs:[],totals:{}};
 for(const frame of references()){
  const {mode,stage,meta,strips,labels}=frame;
  const pixels=strips.reduce((n,p)=>n+p.rect[2]*p.rect[3],0);
  report.frames.push({mode,stage,png:meta.png,json:meta.json,priorFace:meta.reference,
   strips,labels:labels.map(l=>({...l,reference:textMetrics(frame.png,frame.png,l.rect)}))});
  for(const engine of ['windows','auto','absent']){
   const before=evaluate(frame,previous.capture(frame,engine));
   const after=evaluate(frame,next.capture(frame,engine));
   const barMatch=!after.observedBar||after.observedBar.messageExact&&after.observedBar.totalExact;
   const misses=strips.filter((p,i)=>after.strips[i]).map(p=>p.name);
   const row={mode,stage,engine,before,after,misses,
    screenChange:after.full.changed-before.full.changed,
    passiveSamplesMatch:!misses.length,textRectsMatch:after.text.every(t=>!t.changed),
    wholeFrameMatch:!after.full.changed};
   report.runs.push(row);
   const t=report.totals[engine]??={frames:0,fullPixels:0,oldChanged:0,newChanged:0,oldOutside:0,newOutside:0,
    samplePixels:0,oldSampleChanged:0,newSampleChanged:0,samples:0,sampleFailures:0,
    textBoxes:0,oldTextDifferences:0,newTextDifferences:0,barObservations:0,barFailures:0};
   t.frames++;t.fullPixels+=after.full.pixels;t.oldChanged+=before.full.changed;t.newChanged+=after.full.changed;
   t.oldOutside+=before.changedOutsideView;t.newOutside+=after.changedOutsideView;
   t.samplePixels+=pixels;t.samples+=strips.length;t.sampleFailures+=misses.length;
   t.oldSampleChanged+=before.strips.reduce((n,x)=>n+x,0);
   t.newSampleChanged+=after.strips.reduce((n,x)=>n+x,0);
   t.textBoxes+=labels.length;t.oldTextDifferences+=before.text.filter(o=>o.changed).length;
   t.newTextDifferences+=after.text.filter(o=>o.changed).length;
   if(after.observedBar)t.barObservations++;
   if(!barMatch)t.barFailures++;
   console.log(frame.name,engine,before.full.changed,after.full.changed,misses.join(','));
  }
 }
 assert.equal(report.runs.length,27);
 report.wholeFramesEqual=report.runs.every(r=>r.wholeFrameMatch);
 report.passiveSamplesEqual=report.runs.every(r=>r.passiveSamplesMatch);
 report.observedStringsEqual=Object.values(report.totals).every(t=>!t.barFailures);
 const data=Buffer.from(JSON.stringify(report,null,2)+'\n');
 const file=join(current,'frame-check.json');
 if(fs.existsSync(file)){
  const previousBytes=fs.readFileSync(file);
  // The archived measurement predates --ribbon. Recheck all fields except
  // the collector revision only for that exact, pinned, original report.
  if(!ribbon&&hash(previousBytes)==='a7c12ba9a10883592ee1f78350ed95ee7d4e75d0b0418b9f28f093dafdf3aee3'){
   const archived=JSON.parse(previousBytes);
   const observed=JSON.parse(data);
   assert.deepEqual(archived,{...observed,script:archived.script},'archived measurement differs');
  }else assert.ok(previousBytes.equals(data),'keep previous evidence');
 }else fs.writeFileSync(file,data,{flag:'wx'});
 console.log(hash(fs.readFileSync(file)),report.totals);
 if(!process.argv.includes('--measure'))assert.ok(report.wholeFramesEqual&&report.passiveSamplesEqual&&report.observedStringsEqual,
  'strict frame comparison failed');
}
if(require.main===module)main();
module.exports={references};
