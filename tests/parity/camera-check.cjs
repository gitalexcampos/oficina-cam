// Compare regional camera commands through real inputs. Only the four
// orientation/fit controls belong to this probe, never the zero picker.
'use strict';
const assert=require('node:assert/strict');
const states=['pause','topview','sideview','iso','fit'];
const buttons=['iso','topview','sideview','fit'];
async function exercise({page,r,route,put}){
 const backend=await page.evaluate(()=>window.detailProbe.backend());
 assert.equal(backend,route==='gpu'?'BrowserWebGpu':'Gl');
 const key=route+'-'+r.mode+'-';
 const events=[];
 for(const state of states){
  if(events.length){
   const i=buttons.indexOf(state);
   const [x,y,w,h]=events.at(-1).metrics.slice(i*4,i*4+4);
   if(r.hasTouch)await page.touchscreen.tap(x+w/2,y+h/2);
   else await page.mouse.click(x+w/2,y+h/2);
  }
  await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(done)))));
  const value=await page.evaluate(async()=>{
   const p=window.detailProbe;
   const digest=await crypto.subtle.digest('SHA-256',p.heights());
   return {metrics:Array.from(p.camera()),heights:Array.from(new Uint8Array(digest),v=>v.toString(16).padStart(2,'0')).join('')};
  });
  events.push({state,...value});
  put(key+state+'.png',await page.screenshot());
 }
 put(key+'events.json',JSON.stringify({backend,events}));
 console.log(key,backend,events.map(e=>[e.state,...e.metrics.slice(16,18),e.metrics[22]].join('/')).join(' '));
}
function measure({reference,sha,raw,hash,ref,get,put,backends,PNG}){
 const rows=[];
 for(const r of reference.runs)for(const b of ['windows',...backends]){
  const key=b+'-'+r.mode+'-';
  const web=b==='windows'?null:JSON.parse(get(key+'events.json'));
  assert.deepEqual(r.states.map(s=>s.state),states);
  if(web){
   assert.equal(web.backend,b==='gpu'?'BrowserWebGpu':'Gl');
   assert.deepEqual(web.events.map(e=>e.state),states);
  }
  for(const [n,s] of r.states.entries()){
   const name=key+s.state;
   const actual=web?web.events[n].metrics:Array.from(new Float64Array(Uint8Array.from(get(name+'.metrics')).buffer));
   const tools=s.tools.slice(1);
   assert.deepEqual(tools.map(t=>t.id),buttons);
   assert.ok(tools.every(t=>!t.disabled));
   assert.equal(s.focus,n?s.state:'sim-end');
   assert.equal(s.axis,0);
   const expected=[...tools.flatMap(t=>t.box),...s.view,buttons.indexOf(s.focus)+1,s.time,s.revision,s.removed,Number(s.paused),...s.samples.flat()];
   assert.equal(actual.length,expected.length);
   const differences=expected.flatMap((v,i)=>v===actual[i]?[]:[[i,v,actual[i]]]);
   const heights=web?web.events[n].heights:hash(get(key+'pause.heights'));
   assert.equal(heights,s.heights);
   if(differences.length)console.log(name,differences.slice(0,4));
   const source=ref(s.shot.file);
   const candidate=get(name+'.png');
   assert.equal(hash(source),s.shot.hash);
   const left=PNG.sync.read(source),right=PNG.sync.read(candidate);
   const {width,height}=left;
   assert.deepEqual([right.width,right.height],[width,height]);
   let different=0;
   for(let i=0;i<left.data.length;i+=4)if(left.data.readUInt32LE(i)!==right.data.readUInt32LE(i))different++;
   const pair=new PNG({width:width*2,height});
   PNG.bitblt(left,pair,0,0,width,height,0,0);
   PNG.bitblt(right,pair,0,0,width,height,width,0);
   const file='Oficina-CAM-131-Vista-'+name+'.png';
   put(file,PNG.sync.write(pair));
   rows.push({name,differences,heights,file,different,width,height,source:s.shot.hash,candidate:hash(candidate)});
  }
 }
 put('comparison.json',JSON.stringify({sha,reference:hash(raw),rows},null,2)+'\n');
 assert.equal(rows.length,60);
 assert.ok(rows.every(r=>!r.differences.length),'camera, focus, stock or projection mismatch');
 if(!process.argv.includes('--measure'))assert.ok(rows.every(r=>!r.different),'visual differences');
 console.log('Camera metrics passed',rows.length);
}
module.exports={measure,exercise};
