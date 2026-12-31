// Compare the actual viewport without masking omitted controls. The
// experimental canvas has the two selectors outside the scene at the original
// positions, without reproducing unrelated parts of the inspector.
'use strict';
const fs=require('node:fs');
const {join}=require('node:path');
const assert=require('node:assert/strict');
module.exports=function frameTest({source,hash,observations,config,targets,encode,dir,put,get,PNG,pair,sequence}){
 const raw=source('region-frame','report.json');
 assert.equal(hash(raw),'4224d406faad15c0a74887670e5c00a8e58869324ef4094fd9c007374ce4dd53');
 const ref=JSON.parse(raw);
 assert.equal(ref.script,hash(fs.readFileSync(join(__dirname,'region-frame.cjs'),'utf8').replaceAll('\r\n','\n')));
 for(const k of ['sha','browser','producer','bundle'])assert.equal(ref[k],observations[k]);
 assert.deepEqual(ref.runs.map(r=>r.mode),['classic','landscape','portrait']);
 const flow={advanced:[],enlarged:-120,i1:sequence.i1,reduced:60,whole:sequence.whole,
  standard:sequence.standard,finish:sequence.finish,detail:sequence.detail};
 function settings(r){
  const earlier=observations.runs.find(t=>t.mode===r.mode);
  assert.ok(r.passed&&!r.errors.length&&r.op==='parallel');
  assert.deepEqual(r.states.map(s=>s.state),Object.keys(flow));
  const {input,key}=config(earlier);
  const [vx,vy,w,h]=r.states[0].rect;
  const [x,y]=earlier.states[0].controls[0];
  const {view,mount,upper}=r.states[0];
  assert.deepEqual(view.slice(3),[0,0,1]);
  assert.deepEqual(mount,[0,-14.53,10,75,14]);
  assert.equal(upper,85);
  const {components,motion}=earlier.prefix;
  const extra=encode([w,h,...view.slice(0,3),upper,x-vx,y-Math.round(vy),
   ...components.flatMap(c=>[c.low,c.high,c.radius]),...motion[0].a,...mount]);
  return {input:Buffer.concat([input,extra]),key,width:r.width-vx,height:Math.round(h),earlier};
 }
 function crop(bytes,r,reference){
  const png=PNG.sync.read(bytes);
  const [x,y,width,height]=r.states[0].rect.map(Math.round);
  const expected=reference?[r.width,r.height]:[r.width-x,height];
  assert.deepEqual([png.width,png.height],expected);
  const target=new PNG({width,height});
  PNG.bitblt(png,target,reference?x:0,reference?y:0,width,height,0,0);
  return PNG.sync.write(target);
 }
 if(process.argv.includes('--prepare')){
  fs.mkdirSync(dir);
  for(const r of ref.runs){
   const {key,input}=settings(r);
   put(key+'.input',input);
  }
  return;
 }
 if(process.argv.includes('--web')){
  const steps=process.env.OFICINA_REGION_COMMANDS?
    {advanced:[],enlarged:-120,i1:sequence.i1,whole:sequence.whole,toggle:'toggle',restore:'toggle',top:'top',side:'side',iso:'iso',fit:'fit'}:flow;
  require('./region-fields-web.cjs')({observations:ref,config:settings,get,put,targets,encode,sequence:steps})
   .catch(e=>{console.error(e);process.exitCode=1});
  return;
 }
 const rows=[];
 const inspect=process.argv.includes('--diagnose');
 for(const r of ref.runs){
  const {earlier,key}=settings(r);
  for(const s of r.states){
   const original=earlier.states.find(t=>t.state===s.base);
   assert.equal(s.heights,original.heights);
   const sourceShot=source('region-frame',s.shot.file);
   assert.equal(hash(sourceShot),s.shot.hash);
   const left=inspect?null:crop(sourceShot,r,true);
   for(const route of ['windows',...targets]){
    const name=route+'-'+key+'-'+s.state;
    if(inspect&&!fs.existsSync(join(dir,name+'.metrics')))continue;
    const actual=Array.from(new Float64Array(Uint8Array.from(get(name+'.metrics')).buffer));
    const focus=s.focus==='sim-region'?1:s.focus==='sim-quality'?2:0;
    const m=original.material;
    const expected=[focus,+!!focus,['standard','detail','finish'].indexOf(original.quality),+!!s.selected,
     s.time,s.revision,s.volume,m.nx,m.ny,m.dx,m.dy,m.requestedSpacing,m.effectiveSpacing,+m.samplingLimited,
     ...s.position,original.index,...s.view.slice(3),...s.samples.flat()];
    assert.equal(actual.length,24+expected.length);
    const delta=expected.flatMap((v,i)=>v===actual[i+24]?[]:[[i+24,actual[i+24],v]]);
    const heights=route==='windows'?hash(get(name+'.heights')):get(name+'.digest').toString();
    if(heights!==s.heights)delta.push(['heights']);
    if(delta.length)console.log(name,delta.length,delta.slice(0,2));
    const comparison=inspect?{}:pair({ref:()=>left,get:f=>crop(get(f),r,false),hash,put,PNG},
     'Enquadramento',name,{file:s.shot.file,hash:hash(left)});
    rows.push({name,...comparison,heights,delta,actual});
   }
  }
 }
 console.log('frames',rows.length,'mismatch',rows.filter(r=>r.delta.length).length);
 if(inspect)return;
 assert.equal(rows.length,96);
 put('comparison.json',JSON.stringify({sha:ref.sha,rows},null,2)+'\n');
 assert.ok(rows.every(r=>!r.delta.length),'projection or simulation mismatch');
 if(!process.argv.includes('--measure'))assert.ok(rows.every(r=>!r.different),'visual differences');
};
