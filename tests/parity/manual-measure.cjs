// Check the full confirmed motion between operator commands independently of
// how many paints the host scheduled. Compare settled UI images separately.
'use strict';
const assert=require('node:assert/strict');
const pair=require('./viewport-pair.cjs');
function expected(e,duration){
 assert.ok(!e.paused&&!e.alert&&e.speed===1);
 const progress=Math.round(e.time/duration*1000);
 if('progress' in e)assert.equal(e.progress,progress);
 return [e.target,e.last,e.time,+e.playing,0,['ready','dwell','plunge'].indexOf(e.kind),
  e.index,...e.position,e.revision,e.removed,progress,-1,-1,-1,e.speed];
}
module.exports=function measure({reference,sha,raw,hash,ref,get,put,backends,PNG}){
 const rows=[],shots=[];
 const diagnose=process.argv.includes('--diagnose');
 const read=name=>new Float64Array(Uint8Array.from(get(name)).buffer);
 for(const r of reference.runs)for(const route of ['windows',...backends]){
  const key=route+'-'+r.mode+'-';
  const state=name=>Array.from(read(key+name+'.metrics'));
  if(diagnose){try{state('reset')}catch{continue}}
  const grid=new Float64Array(r.data.grid.nx*r.data.grid.ny).fill(r.data.grid.top);
  const verify=(actual,e,label)=>assert.deepEqual(actual,expected(e,r.data.duration),key+label);
  const settled=name=>{
   const e=r.manual[name];
   verify(state(name),e,name);
   const target=key+name;
   const bytes=route==='windows'?hash(get(target+'.heights')):get(target+'.digest').toString();
   assert.equal(bytes,e.heights);
   assert.deepEqual(get(target+'.labels').toString().split('\t'),e.labels);
   assert.deepEqual(Array.from(read(target+'.boxes')),[...e.boxes,e.focus==='sim-play'?5:3,e.speed]);
   assert.equal(e.shot.file,r.mode+'-'+name+'.png');
   if(!diagnose)shots.push(pair({ref,get,put,hash,PNG},'Pausa',target,e.shot));
  };
  settled('ready');
  assert.equal(hash(grid),r.manual.ready.heights);
  for(const [phase,end] of [['start','hold'],['resume','reset']]){
   const events=r.manual[phase];
   const active=events.filter(e=>e.playing);
   const before=end==='hold'?r.manual.ready:r.manual.hold;
   assert.equal(active[0].time,before.time);
   assert.equal(active[1].time,before.time);
   const words=read(key+phase+'.metrics');
   let offset=0,changes=0;
   for(const [n,e] of active.slice(1).entries()){
    verify(Array.from(words.subarray(offset,offset+17)),e,phase+' '+n);
    offset+=17;
    const edits=words[offset++];
    assert.ok(Number.isSafeInteger(edits)&&edits>=0&&edits<=grid.length);
    let prev=-1;
    for(let j=0;j<edits;j++){
     const i=words[offset++],value=words[offset++];
     assert.ok(i>prev&&Number.isInteger(i)&&i<grid.length&&Number.isFinite(value));
     prev=i;
     grid[i]=value;
    }
    changes+=edits;
   }
   assert.equal(offset,words.length);
   assert.ok(changes>0);
   const actors=events.slice(-2);
   verify(state(end+'-command'),actors[0],end+' action');
   verify(state(end),actors[1],end+' pending tick');
   assert.equal(actors[0].time,actors[1].time);
   assert.equal(actors[0].revision,actors[1].revision);
   assert.ok(actors[1].last>actors[0].last);
   if(end==='hold')assert.equal(hash(grid),r.manual.hold.heights);
   else assert.equal(r.manual.reset.heights,r.manual.ready.heights);
   settled(end);
   const last=active.at(-1);
   rows.push({route,mode:r.mode,phase,ticks:active.length-1,changes,time:last.time,removed:last.removed,
    revision:last.revision,after:r.manual[end].revision,hash:hash(words),stock:r.manual[end].heights});
   console.log(key+end,active.length-1,'published ticks',last.time,'s',last.revision,'->',r.manual[end].revision);
  }
 }
 if(diagnose)return;
 assert.equal(rows.length,24);
 assert.equal(shots.length,36);
 put('comparison.json',JSON.stringify({sha,reference:hash(raw),rows,shots},null,2)+'\n');
 if(!process.argv.includes('--measure'))assert.ok(shots.every(s=>!s.different),'visual differences');
 console.log('Manual matched',rows.reduce((v,r)=>v+r.ticks,0),'ticks',shots.length,'settled images');
};
