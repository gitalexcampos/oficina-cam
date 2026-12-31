// One series starts with Reset, Play, then the actual frame timestamps.
// The visual comparison is separate from exact state and material checks.
'use strict';
const assert=require('node:assert/strict');
const pair=require('./viewport-pair.cjs');

function expected(f){
 const event=f.alert;
 if(event)assert.deepEqual(event.slice(0,2),['shank','stock']);
 return [f.target,f.last,f.time,+f.playing,+f.paused,
   ['ready','dwell','plunge','cut'].indexOf(f.kind),f.index,...f.position,
   f.revision,f.removed,f.progress,...(event?[+event[2],event[3],event[4]]:[-1,-1,-1]),f.speed];
}

module.exports=function measure({reference,sha,raw,hash,ref,get,put,backends,PNG}){
 const all=[],shots=[],live=[];
 const stable=require('./play-placement.cjs')({hash,ref,PNG,reference});
 const read=name=>new Float64Array(Uint8Array.from(get(name)).buffer);
 const words=name=>Array.from(read(name));
 const inspect=process.argv.includes('--diagnose');
 const differences=[];
 const equal=(context,a,b)=>{
  if(a.length!==b.length)differences.push([context,'length',a.length,b.length]);
  for(let i=0;i<b.length;i++)if(a[i]!==b[i])differences.push([context,i,a[i],b[i]]);
 };
 for(const r of reference.runs)for(const route of ['windows',...backends]){
  const digest=name=>route==='windows'?hash(get(name+'.heights')):get(name+'.digest').toString();
  for(const series of r.series){
   const {id,frames}=series;
   const key=route+'-'+id+'-';
   if(inspect){try{get(key+'pause.metrics')}catch{continue}}
   assert.deepEqual(words(id+'.clock'),frames.slice(2).map(f=>f.now));
   const before=differences.length;
   for(const [state,f] of [['reset',frames[0]],['start',frames[1]],['pause',frames.at(-1)]]){
    const name=key+state;
    equal(name,words(name+'.metrics'),expected(f));
    const boxes=words(name+'.boxes');
    // The unimplemented continuation has a reserved area only. Do not count
    // its focus or box as an implemented button, even when the panel matches.
    const wanted=[...f.boxes.flat(),f.focus==='sim-reset'?3:5,f.speed];
    if(state==='pause'){
     // The MutationObserver runs before ResizeObserver. Verify the final
     // geometry against a separate settled DOM reading and the current PNG.
     const settled=stable.get(id);
     equal(name+' published size',boxes.slice(6,8),wanted.slice(6,8));
     equal(name+' published panel size',boxes.slice(10,12),wanted.slice(10,12));
     equal(name+' settled layout',boxes.slice(4,12),settled.boxes);
     assert.equal(boxes[13],f.speed);
    }else equal(name+' layout',boxes,wanted);
    equal(name+' labels',get(name+'.labels').toString().split('\t'),f.labels);
    if(state==='start')continue;
    assert.equal(digest(name),f.heights,name+' full grid');
    if(!inspect)shots.push(pair({ref,get,put,hash,PNG},'Reproducao',name,{file:id+'-'+state+'.png',hash:series[state]}));
   }
   // This fixture starts with a flat, single-valued zero-height grid.
   // Check the entire initial grid before reconstructing changed cells.
   const grid=new Float64Array(r.data.grid.nx*r.data.grid.ny).fill(r.data.grid.top);
   let height=hash(grid);
   assert.equal(height,frames[0].heights);
   const data=read(key+'frames.metrics');
   const labels=get(key+'frames.labels').toString().split('\n');
   assert.equal(labels.pop(),'');
   assert.equal(labels.length,frames.length-2);
   let off=0,changed=0,near=0;
   for(const [n,f] of frames.slice(2).entries()){
    const name=key+'frame-'+n;
    const goal=expected(f);
    equal(name,data.subarray(off,off+goal.length),goal);
    off+=goal.length;
    equal(name+' labels',labels[n].split('\t'),f.labels);
    const count=data[off++];
    assert.ok(Number.isSafeInteger(count)&&count>=0&&count<=grid.length);
    let last=-1;
    for(let j=0;j<count;j++){
     const i=data[off++],z=data[off++];
     assert.ok(Number.isInteger(i)&&i>last&&i<grid.length&&Number.isFinite(z));
     last=i;
     grid[i]=z;
    }
    if(count){height=hash(grid);changed++}
    if(f.alert&&!f.paused)near++;
    equal(name+' heights',[height],[f.heights]);
   }
   assert.equal(off,data.length);
   const row={route,id,states:frames.length,ticks:labels.length,changed,near,finalHeight:height,
    trace:hash(data),differences:differences.length-before};
   all.push(row);
   console.log(key,row.states,'states',near,'near',row.differences,'differences');
  }
  if(inspect)continue;
  const name=route+'-'+r.mode+'-live';
  const m=words(name+'.metrics');
  assert.equal(m[0],m[2]);
  assert.deepEqual([m[1],...m.slice(3,7),m[13],m[16]],[0,0,1,3,2,1,200]);
  assert.equal(digest(name),r.data.heights);
  assert.equal(get(name+'.labels').toString(),r.series.at(-1).frames.at(-1).labels.join('\t'));
  live.push({name,metrics:m,digest:digest(name)});
 }
 if(differences.length)console.log('Sample',differences.slice(0,6));
 if(inspect)return;
 assert.equal(differences.length,0,'playback mismatch');
 assert.equal(all.length,16);assert.equal(live.length,12);assert.equal(shots.length,32);
 put('comparison.json',JSON.stringify({sha,reference:hash(raw),all,live,shots,placements:Object.fromEntries(stable)},null,2)+'\n');
 if(!process.argv.includes('--measure'))assert.ok(shots.every(r=>!r.different),'visual differences');
 console.log('Matched',all.reduce((a,v)=>a+v.states,0),'states and',live.length,'live safety stops.');
};
