import {test} from 'node:test';
import assert from 'node:assert/strict';
import {finishingContext,retainsPreclear} from '../../../src/ui/preclear-region.js';

for(const [operation,tool] of [['zContour','ball'],['scallop','ball'],['parallel','barrel'],['parallel','form']]){
 test(operation+' '+tool+' keeps only confirmed selections and narrowing',()=>{
  const model={size:[80,50,10]};
  const a={planeZ:-3,loops:[[[1,1],[2,2]]]},b={planeZ:-3,loops:[[[21,1],[22,2]]]};
  const params={operation,tool,areaMode:'faces',zRegion:[[9,9],[1,1]],zSlopeMin:15,zSlopeMax:80,
   cadFaces:['a','b'],areaCavities:[a,b],diameter:4};
  const stamp=change=>finishingContext(model,{...params,...change},{top:0,bottom:-5},1);
  const first=stamp({});
  for(const change of [{feed:200},{rpm:999},{cadFaces:['b']},{areaCavities:[a]},
   {zRegion:[[1,1],[8,8]]},{zSlopeMin:30,zSlopeMax:70}]){
   assert.ok(retainsPreclear(first,stamp(change),false));
   assert.equal(retainsPreclear(first,stamp(change),true),!!(change.feed||change.rpm));
  }
  for(const change of [{zRegion:[[12,1],[23,10]]},{zRegion:null},{zSlopeMin:10},{zSlopeMax:81},{tool:'other'},
   {marginX:5},{cadFaces:[]},{cadFaces:['c']},{cadFaces:['a','b','c']},{areaCavities:[]},{areaMode:'stock'},
   {limitBottomOffset:-1},{diameter:3},{assemblyIds:['second']}]){
   assert.equal(retainsPreclear(first,stamp(change),false),false,JSON.stringify(change));
  }
  assert.equal(retainsPreclear(first,{...first,model:{...model}},false),false);
 });
}
