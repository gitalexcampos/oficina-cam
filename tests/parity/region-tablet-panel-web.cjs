// Exercise the real canvas with the recorded CSS positions, wheel and keys.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {join} = require('node:path');
const {dir} = require('./region-origin-surface-input.cjs');

module.exports = async ({page,mode,tablet,write,route,hash,settle,initial,flow}) => {
 if(flow==='editor-empty-input'||flow==='editor-empty')return require('./region-editor-empty-web.cjs')({page,mode,tablet,write,route,hash,settle});
 if(flow==='editor-legend')return require('./region-editor-legend-web.cjs')({page,mode,tablet,write,route,hash,settle});
 if(flow==='reopen')return require('./region-editor-reopen-web.cjs')({page,mode,tablet,write,route,hash,settle});
 if(flow==='editor-zero')return require('./region-editor-origin-web.cjs')({page,mode,tablet,write,route,hash,settle});
 if(flow==='exit')return require('./region-machine-exit-web.cjs')({page,mode,tablet,write,route,hash,settle});
 if(flow==='machine'||flow==='machine-finish')return require('./region-machine-display-web.cjs')({page,mode,tablet,write,route,hash,settle,flow});
 if(flow==='classic-tree')return require('./region-classic-tree-web.cjs')({page,mode,tablet,write,route,hash,settle});
 if(flow==='classic-inspector')return require('./region-classic-inspector-web.cjs')({page,mode,tablet,write,route,hash,settle});
 assert.ok(tablet);
 if(flow==='finish-resume')return require('./region-tablet-finish-resume-web.cjs')({page,mode,tablet,write,route,hash,settle});
 const [portrait,fields] = {
  tree:[13,182], inspector:[10,200], holder:[22,210], light:[38,232], material:[29,240], finish:[4,78], view:[12,97], end:[10,88]
 }[flow];
 const finish = flow === 'finish';
 const view = flow === 'view';
 const end = flow === 'end';
 const stem = mode + '-' + flow;
 const commands = fs.readFileSync(join(dir,stem+'.actions'),'utf8').trim().split('\n');
 const landscapeExtra = {tree:1, inspector:1, holder:1, view:2}[flow] ?? 0;
 assert.equal(commands.length,portrait + (mode === 'landscape' ? landscapeExtra : 0));
 const sample = () => page.evaluate(flow => {
  const p = window.detailProbe;
  if(p.playing() || p.playback_refusal())throw Error('unexpected playback transition');
  const labels = {finish:'finish_labels',view:'view_labels',end:'end_labels'}[flow] ?? 'labels';
  return {values: Array.from(p[flow+'_metrics']()),labels: p[labels]()};
 },flow);
 const rows=[];
 for(const [i, command] of commands.entries()) {
  const [name,...args]=command.split(' ');
  if(finish) {
   assert.equal(name,['stop','inspect-finish','quality-focus','return-detailed'][i]);
   if(i===1) {
    assert.equal(args.length,3);
    assert.equal(args[0],'tap');
    assert.ok(args.slice(1).every(x=>Number.isFinite(Number(x))));
   } else assert.deepEqual(args,i===0?[]:['key',i===2?'Shift+Tab':'ArrowUp']);
  }
  if(!i)assert.equal(name,'stop');
  else {
   const [kind,x,y,dy]=args;
   if (kind==='tap') await page.touchscreen.tap(+x,+y);
   else if (kind==='key') await page.keyboard.press(x);
   else if (kind==='drag') {
    assert.equal(args.length,9);
    const session=await page.context().newCDPSession(page);
    try {
     for(let j=1;j<args.length;j+=2){
      await session.send('Input.dispatchTouchEvent',{type:j===1?'touchStart':'touchMove',
       touchPoints:[{id:1,x:Number(args[j]),y:Number(args[j+1])}]});
     }
     await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    } finally { await session.detach(); }
   }
   else {
    assert.equal(kind,'wheel');
    await page.mouse.move(+x,+y);
    await page.mouse.wheel(0,+dy);
   }
  }
  await settle();
  const next = await sample();
  const v = next.values;
  assert.equal(v.length,fields,name);
  if(finish || end) {
   const paused = ['return-detailed','near-bottom'].includes(name) ? 0 : 1;
   assert.deepEqual(v.slice(4,6),[paused,0],name+' pause and acknowledgment');
   const side = ['inspect-finish','quality-focus'].includes(name) ? 576 : 288;
   write(stem+'-'+name+'.'+route+'.sha256',await hash(side));
  } else if(view) {
   assert.deepEqual(v.slice(2,5),[0,1,0],name+' play, pause and acknowledgment');
   assert.equal(v[9],1,name+' collision');
   assert.equal(await hash(),initial,name+' stock heights');
  } else {
   assert.deepEqual(v.slice(144,146),[1,0]);
   assert.equal(v[152],1);
   assert.equal(await hash(),initial);
  }
  rows.push([name,v.join(' '),next.labels].join('|'));
  console.log(mode,route,name,view?v.slice(0,10):(finish||end)?v.slice(0,6):v.slice(153,162));
  write(stem+'-'+name+'.'+route+'.png',await page.screenshot());
  assert.deepEqual(await sample(),next);
 }
 if(!finish&&!end)write(stem+'.'+route+'.sha256',initial);
 write(stem+'.'+route+'.txt',rows.join('\n')+'\n');
};


// No projection, colors, tool visibility or expected vertices in the input.
async function loadLayer(page, input, method) {
 const data=fs.readFileSync(join(dir,input));
 const alignment=method==='display_model'?72:8;
 assert.ok(data.length>0&&data.length%alignment===0,input);
 const encoded=await page.evaluate(({data,method})=>{
  const bytes=Uint8Array.from(atob(data),ch=>ch.charCodeAt(0));
  const packed=window.detailProbe[method](new Float64Array(bytes.buffer));
  if(!(packed instanceof Uint8Array)||!packed.length)throw Error('missing prepared '+method+' data');
  let text='';
  for(let i=0;i<packed.length;i+=8192)text+=String.fromCharCode(...packed.subarray(i,i+8192));
  return btoa(text);
 },{data:data.toString('base64'),method});
 return Buffer.from(encoded,'base64');
}

module.exports.loadMotion = async (page,mode,route,write,flow) => {
 const extra=flow==='editor-zero'?'-close-button':flow==='exit'?'-'+process.env.OFICINA_EXIT:'';
 if(flow==='editor-zero')flow='exit';
 if(extra) assert.ok(['-close-button','-escape'].includes(extra));
 const stem=(flow==='classic-inspector'||flow==='classic-tree'?flow:mode+'-'+flow)+extra+'.'+route;
 write(stem+'.packed',await loadLayer(page,mode+'-motion.bin','display_motion'));
 const meshInput=mode+'-mesh.f64';
 if(flow==='editor-empty-input'||flow==='editor-empty'||flow==='editor-legend'||flow==='reopen'||flow==='exit'||flow==='view'||flow==='machine'||flow==='machine-finish'||flow==='classic-inspector'||flow==='classic-tree'||(flow==='finish-resume'&&fs.existsSync(join(dir,meshInput)))) {
  write(stem+'.mesh',await loadLayer(page,meshInput,'display_model'));
 }
};
