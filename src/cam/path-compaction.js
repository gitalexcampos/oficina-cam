// Remove only exactly collinear forward vertices on the exported 0.001 mm
// G54 lattice. Integer cross products preserve the geometric path, including
// steep slopes and reversals, with no finishing-tolerance approximation.
export function compactLinearPaths(result){
 if(result.p.operation==='adaptive3d'||result.p.operation==='contours2d'||result.pathArcs?.some(arcs=>arcs?.length))return result;
 const {origin}=result,axes=origin.axes??[[1,0,0],[0,1,0],[0,0,1]],quant=point=>{const d=point.map((v,i)=>v-origin.position[i]);return axes.map(axis=>Math.round(Number(axis.reduce((s,v,i)=>s+v*d[i],0).toFixed(3))*1000));};
 let removed=0;
 result.paths=result.paths.map(row=>{
  if(row.length<3)return row;
  const output=[],coords=[];
  for(const point of row){const c=quant(point);while(coords.length>=2){const a=coords.at(-2),b=coords.at(-1),u=b.map((v,i)=>v-a[i]),v=c.map((n,i)=>n-b[i]);if(u[0]*v[1]!==u[1]*v[0]||u[0]*v[2]!==u[2]*v[0]||u[1]*v[2]!==u[2]*v[1]||u.reduce((sum,n,i)=>sum+n*v[i],0)<0)break;coords.pop();output.pop();removed++;}coords.push(c);output.push(point);}
  return output;
 });
 result.motionOptimization={...result.motionOptimization,linearPointsRemoved:removed};return result;
}
