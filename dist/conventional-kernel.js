import {roughingKernel} from './roughing-kernel.js';

// Keep stock coverage across all roughing levels. A new offset can grow Wasm
// memory, so only snapshots of live data cross a call that may allocate.
export function createConventionalGrid(nx,ny,h,x0,y0,adaptive,selection){
 if(typeof process!=='undefined'&&process.env?.OFICINA_CONVENTIONAL_JS==='1')return null;
 const k=roughingKernel(),n=nx*ny;
 if(!k?.conventional_init||!k.conventional_init(nx,ny,h,x0,y0,adaptive,selection))return null;
 const view=(id,Type=Float64Array,count=n)=>new Type(k.memory.buffer,k.conventional_buffer(id),count);
 const probe=(a,b,r,z,kind)=>k.conventional_probe(a[0],a[1],b[0],b[1],r,z,kind);
 return {
  seed(initial,model,stock,selected){
   view(0).set(initial);view(1).set(model);view(2,Uint8Array).set(stock);view(3,Uint8Array).set(selected);
   if(selection){k.conventional_selection();return view(10).slice();}
   return null;
  },
  mask(z,allowance,outside){
   k.conventional_mask(z,allowance,outside);
   return view(4,Uint8Array).slice();
  },
  layer(mask,fresh,threshold,z){
   view(4,Uint8Array).set(mask);
   if(fresh)view(5,Uint8Array).set(fresh);
   const size=k.conventional_layer(threshold,!fresh),data=view(8,Float64Array,size),components=[];
   for(let i=0;i<size;i+=4){
    const cell=data[i+2],seed=[x0+(cell%nx+.5)*h,y0+(Math.floor(cell/nx)+.5)*h,z];
    components.push({id:components.length,external:!!data[i],max:data[i+1],seed,stock:data[i+3]});
   }
   return {components,distance:view(6).slice(),labels:view(7,Int32Array).slice()};
  },
  fronts(level){
   const size=k.conventional_fronts(level),data=view(8,Float64Array,size),rows=[];
   for(let i=0;i<size;){
    const length=data[i++],points=[];
    for(let j=0;j<Math.abs(length);j++)points.push([data[i++],data[i++]]);
    rows.push({points,closed:length>0});
   }
   return rows;
  },
  cut:(a,b,r,z)=>k.conventional_cut(a[0],a[1],b[0],b[1],r,z,false),
  disk:(x,y,r,z)=>k.conventional_cut(x,y,x,y,r,z,true),
  highest:(a,b,r)=>probe(a,b,r,0,0),
  clear:(x,y,r,z)=>!k.conventional_probe(x,y,x,y,r,z,1),
  remaining:(a,b,r,z)=>!!probe(a,b,r,z,2),
  gain:(a,r,z)=>!!probe(a,a,r,z,3),
  point:(i,x,y,z)=>!!k.conventional_point(i,x,y,z),
  safe:(a,b,r,allowance,extra)=>!!k.conventional_safe(a[0],a[1],b[0],b[1],r,allowance,extra),
  cleared:()=>view(9)
 };
}
