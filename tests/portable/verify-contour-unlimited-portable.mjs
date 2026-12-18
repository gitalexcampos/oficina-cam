import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';

const html=fs.readFileSync(process.argv[2]??new URL('../../portable-output/Oficina-CAM.html',import.meta.url),'utf8');
const script=html.match(/<script>([\s\S]*)<\/script>/)[1];new vm.Script(script);
const marker='const workerURL=URL.createObjectURL(new Blob([',start=script.indexOf(marker)+marker.length,end=script.indexOf('],{type:"text/javascript"}));',start);
assert.ok(start>=marker.length&&end>start);
const worker=JSON.parse(script.slice(start,end));
const source=fs.readFileSync(new URL('../auto/2d/contour-unlimited.test.mjs',import.meta.url),'utf8');
const fixture=source.slice(source.indexOf('function pocket('),source.indexOf('const countPoints='));
const {pocket,parameters}=new Function(fixture+'return {pocket,parameters};')();
let result,progress=[];
const self={postMessage(data){if(data.error)throw Error(data.error);if(data.result)result=data.result;if(data.progress)progress.push(data.progress);}};
new Function('self',worker)(self);
const begun=performance.now();
self.onmessage({data:{model:pocket(),p:{...parameters,depth:.1}}});
assert.ok(result);assert.equal(result.adaptive3d.levels.length,160);assert.equal(result.adaptive3d.mainLayers,160);
assert.equal(result.adaptive3d.levels.at(-1).z,-15.998);
assert.equal(result.paths.reduce((n,row)=>n+row.length,0),209280,'embedded worker retains the full source path beyond 150 heights');
assert.ok(progress.some(event=>event.message.includes('160/160')));
result=null;progress=[];
self.onmessage({data:{model:pocket(.2),p:{...parameters,depth:.2,adaptiveRampAngle:.00007}}});
const points=result.paths.reduce((n,row)=>n+row.length,0);
assert.equal(points,1652060,'embedded worker generates the complete real >1.5m-point stress fixture');
assert.equal(result.adaptive3d.levels[0].z,-.198);assert.ok(result.pathRampEnds[0]>1500000);

// Run the exact packaged calculate/cancel/invalidate handlers with a worker
// stub. The test controls timers rather than waiting two minutes in real time.
const invalidate=script.match(/function invalidate\(\)\{[^\n]*\}/)?.[0];
const cancel=script.match(/\$\('cancel-calc'\)\.onclick=[^\n]+/)?.[0];
const calculateStart=script.indexOf("$('generate').onclick=()=>{"),calculateEnd=script.indexOf('function exportTarget()',calculateStart);
assert.ok(invalidate&&cancel&&calculateStart>=0&&calculateEnd>calculateStart);
const calculate=script.slice(calculateStart,calculateEnd);
for(const operation of ['adaptive3d','parallel','rough','face','contours2d']){
 const nodes=new Map(),timers=[],workers=[];
 const context={version:0,worker:null,cavityWorker:null,result:null,calculationTimer:0,editingId:null,editingDirty:false,pickingZero:false,rotationPending:false,workerURL:'test-worker',model:{},
  $(id){if(!nodes.has(id))nodes.set(id,{hidden:true,disabled:false,textContent:'',scrollIntoView(){}});return nodes.get(id);},
  readParameters:()=>({operation,areaMode:'stock'}),
  setTimeout(callback,delay){timers.push({callback,delay,active:true});return timers.length;},
  clearTimeout(id){if(timers[id-1])timers[id-1].active=false;},
  Worker:class{constructor(){this.messages=[];this.terminated=false;workers.push(this);}postMessage(data){this.messages.push(data);}terminate(){this.terminated=true;}}
 };
 for(const name of ['cancelCavityDetection','updateMeshUI','updateToolUI','clearSimulation','updateOriginPreview','updateLimitsPreview','updateFacePreview','updateAreaUI','renderProgram','draw','status','validate','setAreaPicking','prepareSimulation'])context[name]=()=>{};
 vm.runInNewContext(invalidate+'\n'+cancel+'\n'+calculate,context);
 context.$('generate').onclick();
 assert.equal(workers.length,1);assert.equal(workers[0].messages[0].p.operation,operation);
 assert.equal(context.$('cancel-calc').hidden,false);
 if(operation==='adaptive3d')assert.equal(timers.length,0,'Contornos 3D must not have an implicit wall-clock cutoff');
 else{assert.equal(timers.length,1);assert.equal(timers[0].delay,120000,'other strategies retain the existing timeout');}
 context.$('cancel-calc').onclick();
 assert.ok(workers[0].terminated,'the packaged Cancel button terminates the active worker');assert.equal(context.worker,null);
 assert.equal(context.$('cancel-calc').hidden,true);assert.equal(context.$('generate').disabled,false);
 assert.ok(timers.every(timer=>!timer.active));
}
console.log('PASS: portable worker generates 160 heights and '+points+' points; packaged handlers retain cancellation and apply the 120 s cutoff only to other operations. '+JSON.stringify({elapsedMs:performance.now()-begun}));
