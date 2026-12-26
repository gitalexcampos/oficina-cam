// JS selects the developed vertices or the six raw face extents.
// Rust offsets the outer ends by the cutter radius and pairs face paths.
function run({input}){
 const [[span,,z],[,,arc]]=input.points,points=input.points.slice();
 if(arc)for(const [i,x] of [-1,0,1,0,-1].entries())points.push([x*span/2,arc*i/4,z]);
 else for(let i=0;i<6;i++)points.push([span/2-i,0,z]);
 return wasm.call('pattern.inset',{unit:'mm',points});
}
