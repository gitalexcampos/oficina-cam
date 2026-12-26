// Fixed-grid ball finishing on a narrow strip with alternating ramps.
export function parallelGridFixture(width=824,depth=6){
 const p={operation:'parallel',tool:'ball',diameter:1,flute:8,reach:12,taperAngle:4.18,
  step:.32,resolution:.2,feed:1000,plunge:200,rpm:12000,safe:8,depth:2,allowance:.05,
  marginX:.2,marginY:.2,top:1,bottomMargin:0,direction:'x',meshMode:'fixed',meshTolerance:.09,
  originRef:'stock',originPoint:4,originZ:'stock-top',limitTopRef:'model-top',limitTopOffset:0,
  limitBottomRef:'model-bottom',limitBottomOffset:0};
 const triangles=[];
 for(let i=0;i<8;i++){
  const x=width*i/8,u=width*(i+1)/8,z=i%2?-3:-.5,w=i%2?-.5:-3;
  triangles.push([x,0,z,u,0,w,u,depth,w+.5],[x,0,z,u,depth,w+.5,x,depth,z+.5]);
 }
 return {model:{size:[width,depth,4],triangles},p};
}
