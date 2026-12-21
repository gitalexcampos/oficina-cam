// Two isolated 20 mm pockets. Any transfer between them crosses a solid web.
export function plate(){
 const triangles=[];
 const quad=(a,b,c,d)=>triangles.push([...a,...b,...c],[...a,...c,...d]);
 const corners=(x,w,z)=>[[x,15-w,z],[x+2*w,15-w,z],[x+2*w,15+w,z],[x,15+w,z]];
 function join(a,b){
  for(let i=0;i<4;i++){const j=(i+1)%4;quad(a[i],a[j],b[j],b[i]);}
 }
 for(const x of [0,42]){
  const rim=corners(x+5,10,0),floor=corners(x+5,10,-6.5);
  join(corners(x,15,0),rim);join(rim,floor);quad(...floor);
 }
 quad([30,0,0],[42,0,0],[42,30,0],[30,30,0]);
 const outline=z=>[[0,0,z],[72,0,z],[72,30,z],[0,30,z]];
 join(outline(0),outline(-8.5));quad(...outline(-8.5).reverse());
 return {size:[72,30,8.5],triangles};
}
