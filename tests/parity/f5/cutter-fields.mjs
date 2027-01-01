// @ts-check
// Re-entry of values required by tapping-ui.js. A change of tool kind or
// pitch must not silently reuse a pilot or the previous lead measurement.
import assert from 'node:assert/strict';
import {tapFeed} from '../../../src/tools/tap-tool.js';
import {generate} from '../../../src/cam/engine.js';
import {cases} from './holes.mjs';

const click=click=>({click});
const read=(field,v)=>({field,text:String(v)});
const disabled=disabled=>({disabled});
const pending={invalidated:true};

export function scenarios(){
 const rows=cases();
 return ['drill-center','drill-ream','drill-countersink','drill-peck','tap-right','tap-left'].map((name,i)=>{
  const request=structuredClone(rows.find(r=>r.id==='holes-'+name).input);
  if(request.p.operation==='drill')request.p.plunge=request.p.feed;
  const locale=['ru','pt','de','pt','pt','zh-TW'][i];
  const {model,p,...job}=structuredClone(request);
  const id='cutter-'+name;
  const steps=[];
  const pilot=!!p.blankConfirmed;
  const edit=(key,n)=>{
   steps.push({key,type:String(n)},pending);
   p[key]=n;
   if(pilot){
    p.blankConfirmed=false;
    steps.push(read('pilot',false));
   }
  };
  const confirm=()=>{
   steps.push(click('pilot'),read('pilot',true));
   p.blankConfirmed=true;
  };
  const run=(reject=false)=>{
   steps.push(click('calculate'));
   let result;
   try{result=generate(model,structuredClone(p),undefined,job);}
   catch(error){
    if(!reject||!(error instanceof Error))throw Error(id,{cause:error});
    assert.equal(locale,'pt');
    steps.push({error:error.message},pending);
    return;
   }
   assert(!reject,id);
   for(const path of result.paths)assert(path.every(point=>point.every(Number.isFinite)));
   steps.push({result});
  };
  run();
  if(p.operation==='tap'){
   const kind=p.tapKind==='cut'?'form':'cut';
   steps.push(click('tapKind'),click('tapKind:'+kind),read('tapKind',kind),pending,
    read('pilot',false),read('rpm',''),read('feed',''),read('pilotDiameter',''),read('tapLeadLength',''),disabled('calculate'));
   p.tapKind=kind;
   edit('rpm',320);
   p.plunge=p.feed=tapFeed(p);
   steps.push(read('feed',p.feed),disabled('calculate'));
   edit('pilotDiameter',kind==='form'?5.5:5.1);
   steps.push(disabled('calculate'));
   edit('tapLeadLength',1.95);
   confirm();
   run();
   edit('threadPitch',.875);
   p.plunge=p.feed=tapFeed(p);
   steps.push(read('feed',p.feed),read('pilotDiameter',''),read('tapLeadLength',''),disabled('calculate'));
   edit('pilotDiameter',5.2);
   edit('tapLeadLength',2.125);
   if(locale==='pt')run(true);
   confirm();
   run();
  }else if(name==='drill-center'){
   edit('drillPilotLength',2.2);
   edit('drillPilotAngle',125);
   run();
   edit('drillTipDiameter',0);
   delete p.drillPilotLength;
   delete p.drillPilotAngle;
   steps.push(disabled('drillPilotLength'),disabled('drillPilotAngle'));
   run();
   edit('drillTipDiameter',2);
   p.drillPilotLength=2.2;
   p.drillPilotAngle=125;
   steps.push(read('drillPilotLength',2.2),read('drillPilotAngle',125));
   run();
  }else if(pilot){
   edit('drillTipDiameter',name==='drill-ream'?5.5:.95);
   if(locale==='pt')run(true);
   confirm();
   run();
   edit('drillAngle',100);
   confirm();
   run();
  }else{
   edit('drillAngle',181);
   run(true);
   edit('drillAngle',125);
   run();
  }
  steps.push(click('save'));
  return {id,request,locale,steps};
 });
}
