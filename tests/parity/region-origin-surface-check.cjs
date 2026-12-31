// @ts-check
// Strict data and RGBA comparison. --measure reports pixel drift, never
// relaxes expected values. No image of a hypothetical post-exit editor.
'use strict';
const fs=require('node:fs');
const {join,dirname}=require('node:path');
const assert=require('node:assert/strict');
const {PNG}=require(join(dirname(require.resolve('playwright-core/package.json')),'lib/utilsBundle.js'));
const pair=require('./viewport-pair.cjs');
const {dir,sha,hash,reference,actions}=require('./region-origin-surface-input.cjs');
const flow=process.env.OFICINA_LIVE_PICKER;
assert.ok(['motion','surface','dismiss'].includes(flow));
const web=process.argv.includes('--web-samples');
const route=web?process.env.OFICINA_LIVE_BACKEND:'native';
assert.ok(web?['web','gl','absent'].includes(route):route==='native');
const only=process.env.OFICINA_ONLY;
const get=name=>fs.readFileSync(join(dir,name));
const put=(name,b)=>fs.writeFileSync(join(dir,name),b,{flag:'wx'});
const ref=reference(flow);
const panels=reference('surface');
const exit=reference('dismiss');
const motions=reference('motion');
const empty=[-1,-1,-1,-1];
const preset=['iso','topview','sideview','fit'];
const entries=[];
function box(bounds,origin){
 if(!bounds)return empty;
 return [bounds[0]-origin[0],bounds[1]-origin[1],bounds[2],bounds[3]];
}
function compare(mode,s,v,description){
 const of=ref=>ref.runs.find(r=>r.mode===mode).states;
 const state=s.state, motion=flow==='motion', closed=state==='escape'||state==='touch-close-after-escape';
 const panel=of(panels);
 const first=panel.find(r=>r.state==='pick');
 const p=motion?first:panel.find(r=>r.state===state);
 const pick=of(exit).find(r=>r.state===(state==='pick'?'pick':'side'));
 const stock=motion?s.stock:p.stock;
 const origin=[Math.round(p.screen[0]),Math.round(p.screen[1])];
 // Same coordinates as region-commands-check and region-live-check.
 // Readout starts at the physical pixel. The hint is inside the CSS canvas.
 const d=s.dimensions;
 const group=motion?(d?[d[0]+s.screen[0]-origin[0],d[1]+s.screen[1]-origin[1],...d.slice(2)]:null)
  :box(p.dimensions.box,origin);
 const visible=group!==null&&group[0]>=0;
 const expanded=motion?(mode!=='classic'&&visible?1:-1):p.expanded===null?-1:+(p.expanded==='true');
 const sizeFocus=s.focus==='touch-size'||(motion&&s.focus==='BUTTON'&&mode!=='classic'&&visible);
 const project=motion?[s.revision,s.edits,+s.project[0],s.project[1]]:[p.project[0],p.project[1],+p.project[2],p.project[3]];
 const expected=[...s.view,...project,+!closed,+!closed,+!closed,...box(p.size.box,origin),...(group||empty),
  expanded,+sizeFocus,+(s.focus==='viewport-dimensions'),+(sizeFocus&&s.ring)];
 if(closed){
  // The last value is a focus REQUEST. It is not an observation of the
  // native ribbon which is outside this isolated exercise.
  const escape=of(exit).find(a=>a.state==='escape');
  assert.deepEqual(s.view,escape.view);
  expected.push(+p.overlays.limits,+p.overlays.paths,+p.overlays.simPaths,+(escape.focus==='pick-zero'));
 }else{
  const handles=motion?s.handles.map(h=>h.box||empty):pick.handles.map(h=>box(h.visibility,pick.screen));
  assert.equal(handles.length,18);
  if(!motion)assert.deepEqual(p.view,pick.view);
  const id=preset.indexOf(s.focus)+1;
  expected.push(...box(p.mouse.box,p.screen),+(s.focus==='view'),+(s.focus==='pick-zero'),id,id&&s.ring?id:0);
  if(motion)expected.push(s.clock[0],stock[0],stock[1],+s.paused,+s.acknowledged);
  else expected.push(stock.time,stock.revision,stock.volume,+stock.paused,+stock.acknowledged);
  expected.push(...handles.flat());
 }
 const [kind,model,block]=p.values;
 assert.equal(description,visible?kind+' '+model+' Bloco '+block:'',mode+' '+state+' description');
 assert.equal(v.length,expected.length);
 const differences=[];
 for(let i=0;i<v.length;i++){
  if(v[i]!==expected[i])differences.push([i,expected[i],v[i]]);
 }
 if(differences.length)console.log('DRIFT',mode,state,differences.length,differences.slice(0,4));
 return {state,values:v,description,differences};
}

function image(r,s,stem){
 const png=fs.readFileSync(join(ref.root,s.shot.file));
 assert.equal(hash(png),s.shot.hash);
 const [x,y,w,h]=(s.handleGroup||s.group||s.visibility?.group).map(Math.round);
 const crop=(buf,original)=>{
  const src=PNG.sync.read(buf);
  assert.deepEqual([src.width,src.height],original?[r.width,r.height]:[r.width-x,h]);
  const out=new PNG({width:w,height:h});
  PNG.bitblt(src,out,original?x:0,original?y:0,w,h,0,0);
  return PNG.sync.write(out);
 };
 const left=crop(png,true);
 const name=stem+'-'+s.state+'.'+route;
 return pair({ref:()=>left,get:n=>crop(get(n),false),put,hash,PNG},'Superficie',name,{file:s.shot.file,hash:hash(left)});
}

for(const run of ref.runs.filter(r=>!only||r.mode===only)){
 const mode=run.mode,stem=mode+'-'+flow;
 const input=get(stem+'.actions').toString();
 assert.equal(input,actions(flow,run));
 const log=get(stem+'.'+route+'.txt').toString().trimEnd().split(/\r?\n/);
 const states=run.states.filter(s=>s.state!=='stop');
 const heights=web?get(stem+'.'+route+'.sha256').toString():hash(get(stem+'.native.bin'));
 assert.equal(log.length,states.length);
 const rows=[];
 for(const [i,s] of states.entries()){
  const [state,nums,description]=log[i].split('|');
  assert.equal(state,s.state);
  assert.equal(heights,flow==='motion'?s.stock[2]:s.stock.heights);
  const row=compare(mode,s,nums.split(' ').map(Number),description);
  if(s.shot&&s.picking!==false&&!process.argv.includes('--probe'))row.shot=image(run,s,stem);
  rows.push(row);
 }
 entries.push({mode,route,heights,rows});
 console.log(mode,route,flow,rows.length,'states',rows.reduce((n,r)=>n+r.values.length,0),'fields',
  rows.filter(r=>r.shot).map(r=>r.shot.different));
}
assert.ok(entries.length);
const rows=entries.flatMap(r=>r.rows);
if(!process.argv.includes('--probe')){
 const report={sha,flow,references:[ref.digest,panels.digest,exit.digest,motions.digest],entries};
 put([flow,only||'all',route].join('-')+'.json',JSON.stringify(report,null,2)+'\n');
}
assert.equal(rows.filter(r=>r.differences.length).length,0,'divergent states');
if(!process.argv.includes('--measure')&&!process.argv.includes('--probe')){
 assert.ok(rows.some(r=>r.shot)&&rows.every(r=>!r.shot||!r.shot.different),'pixel differences');
}
