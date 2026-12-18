// Pass angles are measured in the G54 XY plane. Only the scan coordinates
// rotate: the STL, setup origin and final tool positions stay in model space.
export function parallelFrame(p,origin){
 const requested=p.parallelAngle===undefined?(p.direction==='y'?90:0):p.parallelAngle;
 if(!Number.isFinite(requested)||Math.abs(requested)>1e8)throw Error('Ângulo dos passes: informe um número entre -100000000 e 100000000 graus.');
 const angle=((requested%360)+360)%360,quadrant=Math.round(angle/90),cardinal=Math.abs(angle-quadrant*90)<1e-12;
 const c=cardinal?[1,0,-1,0,1][quadrant]:Math.cos(angle*Math.PI/180),s=cardinal?[0,1,0,-1,0][quadrant]:Math.sin(angle*Math.PI/180);
 const directions={'x+':[1,0],'y+':[0,1],'x-':[-1,0],'y-':[0,-1]},x=origin?.axes?.[0]??directions[origin?.axisX??'x+'],y=origin?.axes?.[1]??[-x[1],x[0]],clean=value=>value===0?0:value;
 const along=[clean(c*x[0]+s*y[0]),clean(c*x[1]+s*y[1])],cross=[clean(-s*x[0]+c*y[0]),clean(-s*x[1]+c*y[1])];
 const toScan=point=>[point[0]*along[0]+point[1]*along[1],point[0]*cross[0]+point[1]*cross[1],...point.slice(2)];
 const fromScan=point=>[point[0]*along[0]+point[1]*cross[0],point[0]*along[1]+point[1]*cross[1],...point.slice(2)];
 return {angle,along,cross,toScan,fromScan};
}

// bounds are the actual model-space stock rectangle. Its projected bounding
// box locates the rows; each row must then be clipped with the slab interval.
export function parallelScanBounds(frame,bounds){
 const points=[[bounds.minX,bounds.minY],[bounds.maxX,bounds.minY],[bounds.maxX,bounds.maxY],[bounds.minX,bounds.maxY]].map(frame.toScan);
 return {minU:Math.min(...points.map(p=>p[0])),maxU:Math.max(...points.map(p=>p[0])),minV:Math.min(...points.map(p=>p[1])),maxV:Math.max(...points.map(p=>p[1]))};
}
export function parallelScanInterval(frame,cross,bounds){
 let lo=-Infinity,hi=Infinity;
 for(let axis=0;axis<2;axis++){
  const low=axis?bounds.minY:bounds.minX,high=axis?bounds.maxY:bounds.maxX,offset=frame.cross[axis]*cross,slope=frame.along[axis];
  if(slope===0){if(offset<low-1e-9||offset>high+1e-9)return null;continue;}
  const a=(low-offset)/slope,b=(high-offset)/slope;lo=Math.max(lo,Math.min(a,b));hi=Math.min(hi,Math.max(a,b));
 }
 return Number.isFinite(lo)&&Number.isFinite(hi)&&hi>lo+1e-9?[lo,hi]:null;
}
