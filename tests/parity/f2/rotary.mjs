// @ts-check
import assert from 'node:assert/strict';
import {portable} from './editor.mjs';
import {hash} from './meter.mjs';

// tests/browser/rotary-multiple-browser.cjs, retaining all four indexed poses.
function block(){
 const p=[[0,0,0],[50,0,0],[50,30,0],[0,30,0],[0,0,-20],[50,0,-20],[50,30,-20],[0,30,-20]];
 const triangles=[];
 for(const [a,b,c,d] of [[0,1,2,3],[7,6,5,4],[4,5,1,0],[5,6,2,1],[6,7,3,2],[7,4,0,3]]){
  triangles.push([...p[a],...p[b],...p[c]],[...p[a],...p[c],...p[d]]);
 }
 return {size:[50,30,20],triangles};
}

async function prepare(page){
 await page.evaluate(obj=>setModel(obj,'F2'),block());
 for(const id of ['ribbon-four-axis','workbench-indexed'])await page.click('#'+id);
 for(const [key,value] of Object.entries({width:34,height:24,fixtureRadius:26}))await page.fill('#rotary-'+key,String(value));
 await page.click('#rotary-apply');
 await page.locator('[data-cam-help="face"]:visible').first().click();
 await page.locator('[data-page="area"]:visible').first().click();
 await page.evaluate(()=>{
  for(const [key,value] of Object.entries({diameter:4,flute:14,step:2,feed:900,plunge:160,depth:1,faceExtraPasses:1,safe:24})){
   const node=document.getElementById(key);
   node.value=String(value);
   node.dispatchEvent(new Event('input',{bubbles:true}));
  }
  document.getElementById('faceMultiPass').checked=true;
  document.getElementById('tool-number').value='1';
 });
 await page.check('#rotary-multiple');
 for(const angle of [90,180,270])await page.click('#rotary-position [data-a="'+angle+'"]');
 await page.click('#generate');
 await page.waitForFunction(()=>!worker&&!document.getElementById('generate').disabled);
 const nc=()=>page.evaluate(()=>Array.from(exportLines(exportTarget())).join('\n'));
 const before=await nc();
 assert.deepEqual(before.match(/^G1 A[^\n]+/gm),[0,90,180,270].map(a=>'G1 A'+a+'.000 F360.000'));
 await page.click('#save-operation');
 assert.equal(await nc(),before);
 await page.check('#showpath');
 const poses=await page.evaluate(()=>entries.map(e=>[e.parameters.rotaryAngle,e.result.paths.length]));
 assert.deepEqual(poses.map(p=>p[0]),[0,90,180,270]);
 assert.ok(poses.every(p=>p[1]>0));
 return {poses,nc:hash(before)};
}

// One view at a time is the frozen editor's behavior for an indexed program.
async function frames(){
 const c=spaceMouseCamera;
 if(document.hidden||devicePixelRatio!==1.5||simActive||visibleToolpathResults().length!==1)throw Error('Unexpected view');
 W=2300;
 H=1757/1.5;
 canvas.width=3450;
 canvas.height=1757;
 ctx.setTransform(1.5,0,0,1.5,0,0);
 const read=()=>ctx.getImageData(1725,878,1,1);
 const start=performance.now();
 draw();
 read();
 const first=performance.now()-start;
 const initial=c.getViewMatrix();
 const center=c.getPivotPosition();
 const backend=canvas.dataset.pathRenderer;
 const visible=visibleToolpathResults()[0];
 const count=pathDisplayCache.get(visible)?.segments.length;
 if(!count||!backend||backend==='pending')throw Error('Unprepared rotary preview');
 const check=()=>{
  if(canvas.width!==3450||canvas.height!==1757||visibleToolpathResults()[0]!==visible||
   canvas.dataset.pathRenderer!==backend||pathRenderer?.getStats().reduced||
   pathDisplayCache.get(visible)?.segments.length!==count)throw Error('Frame load changed');
 };
 const move=[],still=[];
 for(const target of [move,still]){
  let last;
  for(let i=0;i<24;i++){
   await new Promise(done=>requestAnimationFrame(done));
   const angle=2*Math.PI*(i+1)/24;
   const s=Math.sin(angle),co=Math.cos(angle);
   const m=initial.slice();
   for(const k of [0,4,8,12]){
    const x=k===12?center[0]:0;
    const y=k===12?center[1]:0;
    m[k]=x+(initial[k]-x)*co-(initial[k+1]-y)*s;
    m[k+1]=y+(initial[k]-x)*s+(initial[k+1]-y)*co;
   }
   const t=performance.now();
   if(target===move){
    if(!c.setViewMatrix(m))throw Error('Matrix rejected');
   }else draw();
   const submitted=performance.now();
   read();
   const end=performance.now();
   const frame={submit:submitted-t,readback:end-submitted,total:end-t};
   if(last!==undefined)frame.interval=end-last;
   target.push(frame);
   last=end;
   check();
   if(c.getViewMatrix().some((v,j)=>Math.abs(v-(target===move?m:initial)[j])>1e-6))throw Error('Camera drift');
  }
 }
 return {initial,backend,count,angle:visible.p.rotaryAngle,first,move,still};
}

export async function rotary(browser,scope,meter){
 const {page,errors}=await portable(browser,1.5);
 try{
  const record=await prepare(page);
  const result=await meter.batch(scope,()=>page.evaluate(frames));
  const after=await page.evaluate(()=>Array.from(exportLines(exportTarget())).join('\n'));
  assert.equal(hash(after),record.nc);
  assert.deepEqual(errors,[]);
  return {...record,...result};
 }finally{await page.close();}
}
