import assert from 'node:assert/strict';
import {vectorSession} from '../../../src/images/vector-session.js';
import {vectorProcessor,vectorFeasibility} from '../../../src/images/vector-job.js';
import {rasterInkMask,outlineInkMask} from '../../../src/images/raster-vector.js';
import {prepareDXFDrawing,validateDXFDrawing} from '../../../src/importers/dxf.js';
import {vcarveRegions,estimateVCarveWork} from '../../../src/cam/2d/vector-vcarve.js';

const width=168,height=120,tones=Uint8Array.from({length:width*height},(_,i)=>{
 const x=i%width,y=i/width|0;
 if(x>34&&x<130&&y>38&&y<80)return 12;
 return Math.max(0,Math.min(255,Math.round(210-150*Math.cos(x/15)*Math.sin(y/20)-y)));
});
const raster={width,height,tones,alpha:new Uint8Array(tones.length).fill(255)};
const job=vectorProcessor(),params={raster,width:84,height:60,source:1,quality:'compact',tolerance:.105,options:{method:'mixed'},output:'edges',view:'edges',compare:true,spur:.2};
const result=job(params),target=result.target;
assert.ok(target.drawing?.segments.length>30,target.error);
assert.ok(result.original.edges>target.edges);
assert.equal(target.drawing.sourceFormat,'bitmap');
assert.deepEqual(validateDXFDrawing(JSON.parse(JSON.stringify(target.drawing))),target.drawing);
const inspection={tool:{tool:'vbit',tipDiameter:.1,vAngle:60,diameter:6,flute:15},depth:3,tolerance:.1};
assert.ok(vectorFeasibility(target,inspection).fits);
assert.ok(job({...params,inspection}).cost.fits);
assert.equal(job({...params,options:{method:'layers'}}).target,undefined);
for(const method of ['fine','mixed','hatch','balanced','detail','light']){
 const output=['fine','mixed'].includes(method)?'edges':'trace';
 const item=job({...params,options:{method},output,view:output,compare:false}).target;
 assert.ok(item.drawing?.segments.length>0,method+' '+item.error);
}
const logo={...params,quality:'original',options:{method:'logo',threshold:128,minArea:0,invert:false},view:'both'};
const drawing=job(logo).target.drawing;
const original=outlineInkMask(rasterInkMask(raster,84,60,logo.options));
assert.deepEqual(drawing,prepareDXFDrawing(original,{name:'bitmap',unit:'mm',thickness:1}));
assert.ok(job({...logo,spur:-1}).visible.center.error);
assert.ok(job({...logo,spur:-1}).target.drawing);
const small={...params,options:{...logo.options,threshold:110},output:'center',view:'both',adjusted:true};
assert.ok(job(small).target.drawing.vectorPaths.every(p=>p.rule==='none'));
assert.notDeepEqual(job({...logo,width:80}).target.drawing,drawing);
assert.equal(vectorFeasibility({topology:{verified:false}},inspection).fits,false);
assert.throws(()=>job({...logo,options:{method:'other'}}));
assert.ok(job(params).target.drawing);
const circle={unit:'mm',segments:[{a:[8,5],b:[8,5],c:[5,5],r:3,t:0,s:2*Math.PI,full:true}]};
const disk=prepareDXFDrawing(circle,{name:'disk',unit:'mm',thickness:2});
assert.ok(vcarveRegions(disk,[0])[0].circular);
assert.equal(estimateVCarveWork(disk,{...inspection.tool,dxfProfileIds:[0]},2).work,0);
// A late reply must neither enable a stale drawing nor overwrite the next dialog.
const originalWorker=globalThis.Worker,workers=[];
globalThis.Worker=class{
 constructor(){workers.push(this);}
 postMessage(message){this.message=message;this.started?.();}
 terminate(){this.terminated=true;}
 finish(value){this.onmessage({data:{id:this.message.id,result:value}});}
};
try{
 const session=vectorSession({getElementById:()=>null});
 const sleep=()=>new Promise(resolve=>setTimeout(resolve,75));
 const first=session.run(params);await sleep();
 const superseded=session.run(small),newest=session.run(logo);
 assert.equal(await superseded,null);
 workers[0].finish('old');assert.equal(await first,null);
 assert.equal(workers[0].message.request,logo);
 workers[0].finish('ready');assert.equal((await newest).result,'ready');
 const cancelled=session.run(logo);await sleep();session.close();
 assert.equal(await cancelled,null);assert.ok(workers[0].terminated);
 const pending=session.run(params);await sleep();
 workers[0].finish('stale');workers[1].finish('current');
 assert.equal((await pending).result,'current');
 const broken=session.run(params);await sleep();
 workers[1].onerror({preventDefault(){}});
 assert.match((await broken).error,/Falha/);
 session.close();
}finally{if(originalWorker)globalThis.Worker=originalWorker;else delete globalThis.Worker;}
console.log('Vector jobs: masks, original parity, traces, V budget, invalid secondary and drawing round trip passed.');
