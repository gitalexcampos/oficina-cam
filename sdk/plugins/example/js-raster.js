// SDK 1. One ordered batch in model coordinates. Integer micrometres
// keep grid membership identical across engines at the island boundary.
function run({input}){
 const [lo,hi,ilo,ihi,[diameter,pitch,z],[gap]]=input.points.map(p=>p.map(n=>Math.round(n*1000)));
 const margin=diameter/2+gap,paths=[];
 for(let axis=0;axis<2;axis++){
  const other=1-axis;
  for(let y=lo[other]+margin;y<=hi[other]-margin;y+=pitch){
   const point=x=>axis?[y/1000,x/1000,z/1000]:[x/1000,y/1000,z/1000];
   const a=lo[axis]+margin,b=hi[axis]-margin;
   if(y<ilo[other]-margin||y>ihi[other]+margin)paths.push([point(a),point(b)]);
   else paths.push([point(a),point(ilo[axis]-margin)],[point(ihi[axis]+margin),point(b)]);
  }
 }
 return {kind:'cuts',unit:'mm',paths};
}
