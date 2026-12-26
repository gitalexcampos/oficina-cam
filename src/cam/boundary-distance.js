// Squared Euclidean distance to an excluded cell, in grid units.
// A mask with no excluded cells retains the finite sentinel in every cell.
export function squaredBoundaryDistance(mask,nx,ny){
 const field=Float64Array.from(mask,v=>v?1e12:0),n=Math.max(nx,ny),
  f=new Float64Array(n),d=new Float64Array(n),v=new Int32Array(n),z=new Float64Array(n+1);
 const transform=count=>{
  let k=0;
  v[0]=0;z[0]=-Infinity;z[1]=Infinity;
  for(let q=1;q<count;q++){
   let s;
   do{
    s=((f[q]+q*q)-(f[v[k]]+v[k]*v[k]))/(2*(q-v[k]));
    if(s<=z[k])k--;else break;
   }while(k>=0);
   k++;v[k]=q;z[k]=s;z[k+1]=Infinity;
  }
  k=0;
  for(let q=0;q<count;q++){
   while(z[k+1]<q)k++;
   d[q]=(q-v[k])**2+f[v[k]];
  }
 };
 for(let y=0;y<ny;y++){
  for(let x=0;x<nx;x++)f[x]=field[y*nx+x];
  transform(nx);
  for(let x=0;x<nx;x++)field[y*nx+x]=d[x];
 }
 for(let x=0;x<nx;x++){
  for(let y=0;y<ny;y++)f[y]=field[y*nx+x];
  transform(ny);
  for(let y=0;y<ny;y++)field[y*nx+x]=d[y];
 }
 return field;
}
