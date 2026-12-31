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
const root=resolve('artifacts/131/region-fields'),dir=resolve(process.env.OFICINA_REGION_FIELDS||'');
assert.equal(dirname(dir),root);
assert.match(dir.slice(root.length+1),/^run-\d+$/);
const hash=b=>createHash('sha256').update(b).digest('hex');
const source=(name,file)=>fs.readFileSync(join(root,'..',name,'reference',file));
const get=file=>fs.readFileSync(join(dir,file));
const put=(file,data)=>fs.writeFileSync(join(dir,file),data,{flag:'wx'});
const encode=values=>Buffer.from(new Float64Array(values).buffer);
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
const frame=!!process.env.OFICINA_REGION_FRAME;
const plunge=frame||!!process.env.OFICINA_REGION_PLUNGE;
const capture=plunge?'region-plunge':'region-switch';
const observations=plunge?reference(capture,'bae7c7685ff95b970443134133812cfbc6ad3f54f2b3d2092d96ea2248bb4570',3):reference(capture,'136f5d52bbced7cbfd63336e411a358a013e4776fd15614c1debbdd85fc12f47');
const styles=reference('region-style','660377ee33419e6b62bd05daab1b2ab5664edbdeac6c838a7e990c8be25d462a');
assert.equal(observations.browser,styles.browser);
assert.equal(observations.bundle,styles.bundle);
const pointer=process.env.OFICINA_REGION_POINTER?require('./region-pointer-check.cjs'):null;
assert.ok(!plunge||!pointer,'one sequence per run');
if(plunge)assert.equal(observations.producer,hash(fs.readFileSync(join(__dirname,'assembly-reference.cjs'),'utf8').replaceAll('\r\n','\n')));
const runs=pointer?.source(source,hash,observations);
const key=r=>r.mode+'-'+r.op;
const targets=['gpu','gl','absent'];
const sequence={advanced:[],i1:['Tab','ArrowDown'],whole:['ArrowUp'],standard:['Tab','Home'],finish:['End'],detail:['ArrowUp']};
function config(r){
 const initial=r.states[0],p=initial.tool;
 assert.deepEqual(Object.keys(sequence),r.states.map(s=>s.state));
 const style=styles.runs.find(t=>key(t)===key(r)).states[0];
 const [kind,start,end,a,b]=style.dwell;
 assert.equal(kind,'dwell');assert.equal(start,0);assert.deepEqual(a,b);
 if(!plunge)assert.deepEqual(a,initial.position);
 assert.deepEqual(initial.options,[['','Bloco inteiro'],['i1','1 · Superfície de exemplo']]);
 assert.deepEqual([p.tool,p.diameter,p.marginX,p.marginY], [r.op==='parallel'?'ball':'flat',4,0,0]);
 if(!plunge){
  assert.equal(initial.progress,'1');
  assert.equal(initial.material.removed,0);
  assert.ok(initial.target<end);
 }
 const [x,y,width]=initial.controls[0];
 // Only the allocation and its fractional top come from the layout parent.
 // No output box, measured time, selected ID or stock data enters Rust.
 const data=[...initial.size,p.diameter,r.op==='parallel'?p.step:0,p.resolution,initial.duration,end,width,8+(y-Math.floor(y)),+r.hasTouch];
 if(plunge)data.push(...require('./region-plunge-input.cjs')(r,style));
 assert.ok(data.every(Number.isFinite));
 return {key:key(r),input:encode(data),width:width+16,height:r.hasTouch?160:146,x:x-8,y:Math.floor(y)-8};
}
function prepare(){
 fs.mkdirSync(root,{recursive:true});
 fs.mkdirSync(dir);
 for(const r of observations.runs){
  const c=config(r);
  put(c.key+'.input',c.input);
  for(const s of r.states){
   const file=c.key+'-'+s.state+'.png';
   assert.equal(file,s.shot.file);
   const png=source(capture,file);
   assert.equal(hash(png),s.shot.hash);
   const original=PNG.sync.read(png);
   assert.deepEqual([original.width,original.height],[r.width,r.height]);
   const shot=new PNG({width:c.width,height:c.height});
   PNG.bitblt(original,shot,c.x,c.y,c.width,c.height,0,0);
   put('base-'+file,PNG.sync.write(shot));
  }
 }
}
function compare(){
 const rows=[];
 const inspect=process.argv.includes('--diagnose');
 for(const r of observations.runs)for(const b of ['windows',...targets]){
  const c=config(r);
  for(const s of r.states){
   const suffix=c.key+'-'+s.state;
   const name=b+'-'+suffix;
   if(inspect&&!fs.existsSync(join(dir,name+'.metrics')))continue;
   const metrics=Array.from(new Float64Array(Uint8Array.from(get(name+'.metrics')).buffer));
   const [x,y]=s.controls[0];
   const values=s.controls.flatMap(rect=>rect?[rect[0]-x,rect[1]-y,rect[2],rect[3]]:[-1,-1,-1,-1]);
   const m=s.material;
   const focus=s.focus==='sim-region'?1:s.focus==='sim-quality'?2:0;
   values.push(focus,+!!focus,['standard','detail','finish'].indexOf(s.quality),+!!s.region,
     s.clock,m.revision,m.removed,m.nx,m.ny,m.dx,m.dy,m.requestedSpacing,m.effectiveSpacing,+m.samplingLimited);
   if(plunge)values.push(...s.position,s.index);
   assert.equal(metrics.length,values.length);
   const delta=values.flatMap((v,i)=>v===metrics[i]?[]:[[i,metrics[i],v]]);
   const text=[s.labels[1],...s.options.map(v=>v[1]),s.selected,s.region?s.labels[3]:''].join('\t');
   const actual=get(name+'.labels').toString();
   if(text!==actual)delta.push(['labels',actual,text]);
   const heights=b==='windows'?hash(get(name+'.heights')):get(name+'.digest').toString();
   if(heights!==s.heights)delta.push(['stock',heights,s.heights]);
   if(delta.length)console.log(name,delta.slice(0,5));
   if(inspect)continue;
   // Exclude the next unrelated button when the hint replaces Quality.
   const trim=bytes=>{
    const src=PNG.sync.read(bytes);
    assert.deepEqual([src.width,src.height],[c.width,c.height]);
    if(!s.region)return bytes;
    const h=Math.ceil(s.controls[0][1]+s.controls[0][3]-c.y)+6;
    const dst=new PNG({width:c.width,height:h});
    PNG.bitblt(src,dst,0,0,c.width,h,0,0);
    return PNG.sync.write(dst);
   };
   const file='base-'+suffix+'.png',base=trim(get(file));
   const proof=source(capture,s.shot.file);
   assert.equal(hash(proof),s.shot.hash);
   const raw=PNG.sync.read(proof),crop=PNG.sync.read(base);
   for(let row=0;row<crop.height;row++){
    const i=((c.y+row)*raw.width+c.x)*4;
    assert.deepEqual(raw.data.subarray(i,i+crop.width*4),crop.data.subarray(row*crop.width*4,(row+1)*crop.width*4));
   }
   rows.push({...pair({ref:()=>base,get:f=>trim(get(f)),hash,put,PNG},plunge?'Mergulho':'Regiao',name,{file,hash:hash(base)}),
    delta,heights,focus,x:c.x,y:c.y});
  }
 }
 pointer?.compare({runs,targets,hash,put,get,inspect});
 if(inspect)return;
 assert.equal(rows.length,plunge?72:144);
 assert.ok(rows.every(r=>!r.delta.length),'region fields mismatch');
 put('comparison.json',JSON.stringify({sha,rows},null,2)+'\n');
 console.log('Region state passed',rows.length);
 if(!process.argv.includes('--measure'))assert.ok(rows.every(r=>!r.different),'visual differences');
}
if(frame)require('./region-frame-check.cjs')({source,hash,observations,config,targets,encode,dir,put,get,PNG,pair,sequence});
else if(process.argv.includes('--prepare'))prepare();
else if(process.argv.includes('--web'))require('./region-fields-web.cjs')({observations,config,get,put,targets,encode,sequence,pointer,runs})
 .catch(e=>{console.error(e);process.exitCode=1});
else compare();
