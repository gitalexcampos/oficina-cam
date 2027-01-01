// @ts-check
import {normalize} from '../../../src/cam/engine.js';
import {instanceGeometry} from '../../../src/assembly/assembly.js';
import {assemblyCamModel,assemblyTargetView} from '../../../src/assembly/assembly-cam.js';
import {assemblyHeightParameters} from '../../../src/assembly/assembly-machining.js';

export function cases(){
 const list=[];
 const points=[[0,0,0],[34,1,3],[5,19,6],[9,5,12]];
 const model=normalize([[0,2,1],[0,1,3],[1,2,3],[2,0,3]].map(face=>face.flatMap(i=>points[i])));
 model.cadFaceRanges=[{id:'occt:0123456789abcdef',first:0,last:1}];
 model.cadTessellationToleranceMM=.01;
 const sources=[{id:'source',name:'Piece',model,source:{format:'step',step:{toleranceMM:.01}}}];
 const instances=[0,1].map(i=>({id:'i'+i,name:'piece '+i,sourceId:'source',rotation:[0,0,0],position:[2+i*60,3,2+i*4]}));
 const initial={sources,instances,size:[135,80,60],selectedId:'i0'};
 function sample(layout,patch={}){
  const p={operation:'parallel',assemblyIds:['i1'],top:1.25,limitTopRef:'model-top',limitTopOffset:.03,limitBottomOffset:.75,...patch};
  const id='assembly-'+list.length;
  const input={probe:'assembly',layout,p};
  try{
   const m=assemblyCamModel(layout);
   const parts=m.assemblyParts;
   const transforms=layout.instances.map(i=>instanceGeometry(layout,i));
   const parameters=assemblyHeightParameters(m,p);
   const selected=[...assemblyTargetView(m,p.assemblyIds).selected];
   const expected={parts,transforms,parameters,selected,triangles:m.triangles,faces:m.cadFaceRanges??[]};
   list.push({id,input,expected});
  }catch(e){
   if(!(e instanceof Error))throw e;
   list.push({id,input,error:e.message});
  }
 }
 for(const angles of [[0,0,0],[0,90,0],[27,32,77],[-14,93,-33],[0,0,180]]){
  for(const assemblyIds of [['i0'],['i1'],['i1','i0'],['missing']]){
   const layout=structuredClone(initial);
   layout.instances[1].rotation=angles;
   sample(layout,{assemblyIds});
   sample({...layout,instances:layout.instances.toReversed()},{assemblyIds,operation:'face'});
  }
 }
 sample(initial,{limitTopOffset:100001});
 sample(initial,{limitTopRef:'custom',limitBottomRef:'stock-bottom'});
 sample({...initial,selectedId:'missing'});
 sample({...initial,size:[135,80,0]});
 sample({...initial,instances:[instances[0],instances[0]]});
 for(const patch of [{id:'*'},{sourceId:'missing'},{position:[1,2]},{rotation:[0,0,360001]}]){
  sample({...initial,instances:[instances[0],{...instances[1],...patch}]});
 }
 return list;
}
