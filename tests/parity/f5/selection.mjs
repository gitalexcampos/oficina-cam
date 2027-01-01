// @ts-check
import {chainSelectedEdges} from '../../../src/cam/2d/edge-chains.js';
import {connectedChamferLines,toggleChamferLines} from '../../../src/cam/2d/chamfer-picking.js';
import {cadFaceSelection} from '../../../src/geometry/selection-geometry.js';

export function cases(){
 const list=[];
 function sample(id,input,resolve){
  try{
   list.push({id:'selection-'+id,input,expected:resolve()});
  }catch(e){
   if(!(e instanceof Error))throw e;
   list.push({id:'selection-'+id,input,error:e.message});
  }
 }
 const a=[0,0],b=[10,0],c=[10,10],d=[0,10];
 const edge=(id,u,v,extra={})=>({id,closed:false,points:[u,v],...extra});
 const rim=[edge(0,a,b,{side:'auto'}),edge(1,c,b,{side:'right'}),edge(2,d,a,{side:'inside'}),edge(3,c,d,{side:'left'})];
 const loop={id:'rim',points:[a,b,c,d,a],closed:true,side:'outside'};
 const circle={id:'hole',circle:{center:[5,5],radius:2},closed:true,side:'inside'};
 const arc={id:1,points:[c,[15,5],b],closed:false,arc:{center:[10,5],radius:5,sweep:-Math.PI}};
 const sets=[[],rim,[rim[1],rim[0],rim[3],rim[2]],rim.slice(0,2),[rim[0],arc,edge(2,c,d)],
  [loop,circle,edge(1,a,[-3,1])],[circle,{...circle,id:'duplicate'}],[...rim,edge(5,b,d)],
  [rim[0],edge(1,b,a)],[rim[0],edge(0,b,c)],[edge(0,a,b,{side:'left'}),edge(1,c,b,{side:'left'})],
  [edge(0,a,b,{side:'inside'})],[edge(0,a,a)],[{closed:false,points:[a,b,c]},edge(4,b,d)],
  [edge('bc',b,c),edge('other',[40,0],[41,1]),edge('dc',d,c),edge('ba',b,a)],
  [edge(0,a,b),edge(1,b,c,{z:0}),edge(2,c,d,{z:-.00001})]];
 for(const gap of [2e-15,1e-11,1e-7,.0001,.005])sets.push([edge(1,a,b),edge(2,[10+gap,0],c)]);
 sets.forEach((edges,i)=>sample('chain-'+i,{probe:'edges',edges},()=>chainSelectedEdges(edges)));
 const lines=rim.map(({id,points:[u,v]})=>({id:'step-'+id,a:[...u,-1],b:[...v,-1]}));
 const branch={id:'branch',a:[...b,-1],b:[...d,-1]};
 const other={...branch,id:'far',a:[20,20,-1],b:[30,20,-1]};
 const add=[...lines,other,{...branch,a:[...b,0],b:[...d,0]}];
 function pick(id,parts,seed=0,single=false,closedOnly=false,selected=[],referenceZ=-1){
  sample('pick-'+id,{probe:'pick',lines:parts,seed,single,closedOnly,selected,referenceZ},()=>{
   const picked=single?[parts[seed]]:connectedChamferLines(parts,parts[seed],closedOnly);
   return {picked,selected:toggleChamferLines(selected,picked,referenceZ)};
  });
 }
 for(let i=0;i<4;i++){
  pick('loop-'+i,add,i,false,true);
  pick('one-'+i,add,i,true,false,[lines[0]]);
  pick('remove-'+i,add,i,false,true,structuredClone(lines));
 }
 pick('open',lines.slice(0,2));
 pick('open-loop',lines.slice(0,2),0,false,true);
 pick('branch',[...lines,branch]);
 pick('far',[...lines,branch,other],5);
 pick('height',add,0,false,false,[],0);
 pick('same-height',add,0,false,false,[],-1.001);
 const triangles=[[0,0,0,5,0,0,0,5,0],[0,5,0,5,0,0,5,5,0],[0,0,0,0,5,0,0,5,5],[0,0,0,0,5,0,1e-12,5,5]];
 const top={id:'top',first:0,last:1};
 const wall={id:'wall',first:2,last:3};
 for(const [index,ranges] of [[top,wall],[top,wall,top],[{...top,last:4}],[{...top,first:-1}]].entries()){
  for(const [k,ids] of [['top','wall','top'],['wall'],['wall','top'],['missing'],[],[1]].entries()){
   const model={triangles,cadFaceRanges:ranges};
   sample('cad-'+index+'-'+k,{probe:'faces',model,ids},()=>cadFaceSelection(model,ids));
  }
 }
 return list;
}
