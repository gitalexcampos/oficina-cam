// @ts-check
import {rotaryAirLink,limitRotaryTrace} from '../../../src/cam/rotary/rotary-trace-plan.js';
import {trimTrace} from '../../../src/cam/rotary/rotary-avoidance.js';
import {cutterProfile} from '../../../src/tools/cutter.js';

export function cases(){
 const out=[];
 function sample(input,fn){
  const id='rotary-'+out.length;
  try{
   out.push({id,input,expected:fn()});
  }catch(e){
   if(!(e instanceof Error))throw e;
   out.push({id,input,error:e.message});
  }
 }
 const paths=[[[0,2,0],[15,2,-1],[31,4,-1],[39,32,-1],[35,34,-1],[12,34,-1],[0,2,-1]],
  [[5,1,-1],[5,3,-1],[10,4,-1],[30,4,-1],[30,4,-2],[32,9,-1]]];
 function trim(patch,lang='pt'){
  const p={tool:'flat',diameter:4,depth:1.5301,flute:12,plunge:150,feed:300,rpm:12000,
   cylinderTrace:{length:40,diameter:20,offsetX:.25},...patch};
  const input={probe:'trim',p,lang,modelSize:[40,40,10],paths};
  sample(input,()=>limitRotaryTrace(structuredClone(input),{cutterProfile},lang,{trimTrace}).paths);
 }
 for(const lang of ['pt','en','es','de','it','fr','ru','tr','pl','zh-TW','xx']){
  for(const patch of [{depth:10},{rpm:0},{cylinderTrace:null},{rotarySides:{left:20,right:20}}]){
   trim(patch,lang);
  }
 }
 const tools=[{tool:'flat'},{tool:'ball'},{tool:'vbit',vAngle:60,tipDiameter:.2},{tool:'tapered-ball',taperAngle:7}];
 for(const tool of tools){
  for(const depth of [.05,1.1234,2.53,6])for(const [left,right] of [[0,0],[0,5],[5,0],[3.5,7],[18.5,20]]){
   trim({...tool,depth,rotarySides:{left,right}});
  }
 }
 trim({tool:'vbit',vAngle:180});
 trim({tool:'tapered-ball',taperAngle:46});
 trim({tool:'flat',rotarySides:{left:39,right:0}});
 const safeZ=23;
 for(const orientation of ['A','B'])for(const continuous of [true,false])for(const feed of [120,1200,3500]){
  const p={rotaryFinish:{diameter:30},feed,plunge:300};
  const machine={maxFeed:2400,acceleration:100,rapidFeed:2500,axes:{
   x:{maxFeed:2000,acceleration:90},y:{maxFeed:1200,acceleration:40},z:{maxFeed:700,acceleration:25}},
   rotaryA:{orientation,continuous,maxFeed:1800,acceleration:80}};
  for(const path of [[[0,0,15],[4,360,14],[12,720,13.3]],[[0,0,15],[0,0,15],[12,720,13.3]]]){
   for(const z of [15,23])sample({probe:'link',p,machine,safeZ:z,path},()=>rotaryAirLink(p,machine,z)(path,0,2));
  }
  for(const angle of [1,45,90,180,270,359,360,720,-360]){
   const path=[[0,0,15],[4,angle/2,14],[12,angle,13.3]];
   sample({probe:'link',p,machine,safeZ,path},()=>rotaryAirLink(p,machine,safeZ)(path,0,2));
  }
 }
 return out;
}
