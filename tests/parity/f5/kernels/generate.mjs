// @ts-check
// Calls that the reference's own scripts leave out: refusals, limits, budgets
// and, for every kernel, calculations taking turns. Run under record.mjs.
import {camKernel} from '../../../../src/cam/cam-kernel.js';
import {orderSurfaceIds} from '../../../../src/cam/3d/parallel-kernel.js';

let seed=0x1310f5;
const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const between=(a,b)=>a+(b-a)*random();
const pick=list=>list[Math.floor(random()*list.length)];
const times=(n,make)=>Array.from({length:n},(_,i)=>make(i));
// Some values on a coarse lattice give ties and exact contacts.
const near=(a,b)=>random()<.4?Math.round(between(a,b)*2)/2:between(a,b);
function kernel(){
 const k=camKernel();
 if(!k)throw Error('the WebAssembly of the application must start');
 return k;
}
const write=(k,at,values,Type=Float64Array)=>new Type(k.memory.buffer,at,values.length).set(values);
// Two or more calculations of the same kind advance one step at a time.
function interleave(...runs){
 const live=[...runs];
 while(live.length){
  const i=Math.floor(random()*live.length);
  if(live[i].next().done)live.splice(i,1);
 }
}
const triangle=(w,d,low,high)=>{
 const x=near(-1,w);
 const y=near(-1,d);
 return times(3,()=>[x+near(-3,3),y+near(-3,3),random()<.2?high:near(low,high)]).flat();
};
function extents(points,stride){
 const out=new Float64Array(4*points.length);
 points.forEach((t,i)=>{
  const xs=t.filter((_,j)=>j%stride===0);
  const ys=t.filter((_,j)=>j%stride===1);
  out.set([Math.min(...xs),Math.max(...xs),Math.min(...ys),Math.max(...ys)],4*i);
 });
 return out;
}

function* geometry(){
 const k=kernel();
 for(const count of [1400,0,9]){
  const ptr=k.geometry_start(near(-6,-1));
  for(let first=0;first<count;first+=1024){
   const rows=times(Math.min(1024,count-first),()=>triangle(40,30,-8,0));
   write(k,ptr,rows.flat());
   k.geometry_append(rows.length);
   yield;
  }
  k.geometry_finish();
  for(let i=0;i<300;i++){
   k.geometry_point(near(-5,45),near(-5,35),pick([250000000,250000000,5,0]));
   k.geometry_segment(near(-5,45),near(-5,35),near(-5,45),near(-5,35),pick([250000000,40,1]),pick([0,0,.5,2]));
   yield;
  }
 }
}
function facesLimit(){
 const k=kernel();
 const ptr=k.geometry_start(-5);
 write(k,ptr,times(1024,i=>[i,0,0,i+1,0,0,i,1,0]).flat());
 while(k.geometry_append(1024));
}

function* pocket(){
 const k=kernel();
 for(const [nx,ny,h] of [[2,9,.5],[9,2,.5],[700,900,.5],[9,9,0],[9,9,-1],[9,9,NaN],[9,9,Infinity]])k.pocket_init(nx,ny,h);
 const [nx,ny,h]=[30+Math.floor(random()*30),25,pick([.5,.37])];
 const at=k.pocket_init(nx,ny,h);
 const mask=new Uint8Array(nx*ny);
 for(let y=1;y<ny-1;y++)for(let x=1;x<nx-1;x++)mask[y*nx+x]=random()<.96?1:0;
 write(k,at,mask,Uint8Array);
 const maximum=k.pocket_field();
 for(let i=0;i<12;i++){
  k.pocket_level(i===0?0:i===1?h:between(0,maximum*1.1));
  yield;
 }
 k.pocket_cover_init(0,5,0,0,.2);
 k.pocket_cover_init(1300,1300,0,0,.2);
 k.pocket_cover_init(5,5,0,0,0);
 const fine=h/3;
 const [cx,cy]=[3*(nx-2),3*(ny-2)];
 const cover=k.pocket_cover_init(cx,cy,-1,-2,fine);
 write(k,cover,times((nx-2)*(ny-2),()=>random()<.9?1:0),Uint8Array);
 k.pocket_covered();
 for(let i=0;i<200;i++){
  const a=[near(-4,cx*fine+2),near(-4,cy*fine+2)];
  const b=i%5?[near(-4,cx*fine+2),near(-4,cy*fine+2)]:a;
  k.pocket_paint(...a,...b,pick([.1,.5,1,2.5]));
  yield;
 }
 k.pocket_segments(0);
 k.pocket_segments(2000001);
 const rows=times(120,()=>[near(0,20),near(0,20),near(0,20),near(0,20)]);
 write(k,k.pocket_segments(rows.length),rows.flat());
 for(let i=0;i<200;i++){
  k.pocket_candidate(near(-2,22),near(-2,22),Math.floor(random()*130),pick([Infinity,0,.5,3]));
  yield;
 }
}

function* conventional(adaptive,selection){
 const k=kernel();
 for(const [nx,ny,h] of [[0,4,1],[500,500,1],[4,4,0],[4,4,-1],[4,4,NaN]])k.conventional_init(nx,ny,h,0,0,adaptive,selection);
 const [nx,ny,h,x0,y0]=[42,31,.5,-2.3,1.7];
 const n=nx*ny;
 k.conventional_init(nx,ny,h,x0,y0,adaptive,selection);
 const put=(id,values,Type)=>write(k,k.conventional_buffer(id),values,Type);
 put(0,times(n,()=>random()<.05?Infinity:near(-1,1)));
 const hill=i=>{
  const [x,y]=[i%nx-20,Math.floor(i/nx)-15];
  return -9+Math.max(0,8-Math.hypot(x,y)*.9);
 };
 put(1,times(n,hill));
 put(2,times(n,()=>random()<.97?1:0),Uint8Array);
 put(3,times(n,i=>i%nx>1&&i%nx<nx-2?1:0),Uint8Array);
 if(selection)k.conventional_selection();
 const at=()=>[near(x0-3,x0+nx*h+3),near(y0-3,y0+ny*h+3)];
 for(const z of [-2,-4.5,-7]){
  k.conventional_mask(z,pick([0,.2]),random()<.5);
  const components=k.conventional_layer(pick([.5,1.2]),true);
  yield;
  for(let i=0;i<4;i++){k.conventional_fronts(between(.1,3));yield;}
  for(let i=0;i<120;i++){
   const a=at();
   const b=i%6?at():a;
   const r=pick([.3,1,2.5]);
   k.conventional_cut(...a,...b,r,z,i%6===0);
   for(const what of [0,1,2,3])k.conventional_probe(...a,...at(),r,z,what);
   if(!adaptive||selection)k.conventional_safe(...a,...b,r,pick([0,.2]),pick([0,.01]));
   if(adaptive)k.conventional_point(Math.floor(random()*n),...a,z);
   yield;
  }
  const fresh=k.conventional_buffer(5);
  write(k,fresh,times(n,()=>random()<.5?1:0),Uint8Array);
  k.conventional_layer(.4,false);
  for(let i=0;i<20;i++)k.conventional_probe(...at(),...at(),2,z,3);
  if(!components)yield;
 }
}
function* transfers(){
 const k=kernel();
 k.link_grid_init(600,600,1,0,0);
 k.link_grid_init(0,1,1,0,0);
 const [nx,ny]=[30,20];
 k.link_grid_init(nx,ny,.7,-1,-2);
 write(k,k.conventional_buffer(0),times(nx*ny,()=>near(-1,1)));
 write(k,k.conventional_buffer(2),times(nx*ny,()=>random()<.9?1:0),Uint8Array);
 const at=()=>[near(-4,24),near(-4,16)];
 for(let i=0;i<300;i++){
  k.conventional_cut(...at(),...at(),pick([.4,1,3]),near(-6,0),false);
  k.conventional_probe(...at(),...at(),pick([.4,1,3]),0,0);
  yield;
 }
}

function* rest(){
 const k=kernel();
 const bounds=[0,12,-1,9];
 for(const [nx,ny,h] of [[0,3,1],[1000,751,1],[4,4,0],[4,4,NaN],[4,4,Infinity]])k.rest_init(nx,ny,0,0,h,...bounds,-8,0);
 k.rest_init(41,35,-.2,-1.1,.3,...bounds,-8,pick([0,.4]));
 const cutters=[[0,1,1,0,0,0,0,7],[1,1.5,1.5,0,0,0,0,3],[2,2,.5,.49,-.1,.07,0,7],[3,1.2,1.2,0,0,0,.7,9],[4,3,.1,0,0,.577,0,4]];
 for(const cutter of cutters){
  k.rest_tool(...cutter);
  for(let i=0;i<120;i++){
   const a=[near(-3,15),near(-3,12),near(-9,1)];
   const b=i%4===0?[a[0],a[1],near(-9,1)]:[near(-3,15),near(-3,12),random()<.5?a[2]:near(-9,1)];
   k.rest_sweep(...a,...b,i%9===0?1:0);
   if(i%40===0)k.rest_stats();
   yield;
  }
 }
}

// Trigonometric tables as the planners fill them, without their step order.
function* stock(radius,rounds){
 const k=kernel();
 for(const [r,...area] of [[0,0,0,1,1],[NaN,0,0,1,1],[.01,-1e4,-1e4,1e4,1e4],[1,5,0,1,1],[1,0,0,Infinity,1],[1e-310,0,0,1,1]])k.stock_init(r,...area);
 const span=9*radius;
 k.stock_init(radius,0,0,span,span);
 const degree=Math.PI/180;
 const sectors=times(180,i=>{const t=(2*i+1)*degree;return [Math.cos(t),Math.sin(t)];});
 write(k,k.widths_ptr(),times(180,i=>2*degree*Math.abs(Math.cos((2*i+1)*degree))));
 write(k,k.offsets_ptr(),sectors.flatMap(([x,y])=>[x*radius,y*radius]));
 write(k,k.samples_ptr(),times(32,h=>times(20,i=>{
  const t=h*Math.PI/16+(i+.5-10)*9*degree;
  return [radius*Math.cos(t),radius*Math.sin(t)];
 })).flat(2));
 write(k,k.passage_probes_ptr(),times(12,i=>[Math.cos(i*Math.PI/6),Math.sin(i*Math.PI/6)]).flat());
 k.nominal_init();
 const at=()=>[near(-.3,1.3)*span,near(-.3,1.3)*span];
 const near2=([x,y])=>[x+between(-1,1)*radius,y+between(-1,1)*radius];
 let last=at();
 let anchors=0;
 let trials=0;
 for(let i=0;i<rounds;i++){
  const a=random()<.7?last:at();
  const b=i%7===0?a:near2(a);
  last=b;
  const r=i%3?radius:radius*.98;
  k.stock_add(...a,...b,r);
  k.nominal_add(...a,...b);
  const c=random()<.6?near2(b):at();
  const d=near2(c);
  const margin=pick([0,1e-3,.1*radius,.4*radius]);
  k.stock_clear(...c);
  k.stock_certifies(...c,margin);
  k.stock_disk(...c,pick([.3,1,2])*radius);
  k.stock_witness(...c,margin);
  k.nominal_witness(...c,margin);
  k.stock_axis(...a,...b);
  k.stock_axis(...c,...d);
  k.stock_nearby(...c);
  const length=Math.hypot(d[0]-c[0],d[1]-c[1]);
  const count=Math.max(1,Math.ceil(length/(radius*.05)));
  const half=length/count/2;
  const check=[count,half,2*radius*Math.sin(degree/2),pick([5,30,90.7,180]),pick([Infinity,.3*radius,radius])];
  k.check_cut(...c,...d,...check,false);
  if(i%16===0){k.trial_reset();trials=0;}
  k.trial_append(...a,...c);
  trials++;
  k.trial_contains(...d,margin);
  k.check_cut(...c,...d,...check,trials>0);
  const heading=Math.floor(random()*32);
  k.wave_estimate(...c,...d,heading,pick([40,90,180]));
  const ranked=times(Math.floor(random()*21),j=>[...near2(c),Math.floor(random()*32),j%6]);
  write(k,k.wave_rank_ptr(),ranked.flat());
  k.wave_rank(...c,pick([40,90,180]),random()<.3,random()<.5,ranked.length);
  if(i===0||i%80===79){k.anchors_reset();anchors=0;}
  k.anchors_push(...c);
  anchors++;
  if(i%3===0&&anchors){k.anchors_pop(...b,.02,pick([Infinity,.25]));anchors--;}
  k.anchors_len();
  k.stock_sweep_clear(...c,...d,i%2===0,...a,...b);
  if(length>0)k.stock_rectangle_clear(...c,...d,length);
  k.stock_link_clear(...a,...b);
  k.stock_link_clear(...c,...d);
  yield;
 }
}

function* surface(kind){
 const k=kernel();
 const shape=[kind,2,kind===2?.6:2,kind===2?.59:0,kind===2?-.2:0,kind===2?.09:0];
 k.parallel_start(0,...shape,-8,.004);
 k.parallel_start(2000001,...shape,-8,.004);
 const rows=times(1300,()=>triangle(30,20,-8,0));
 const at=k.parallel_start(rows.length,...shape,-8,.004);
 let order=0;
 for(let first=0;first<rows.length;first+=1024){
  const part=rows.slice(first,first+1024);
  write(k,at,part.flat());
  order=k.parallel_append(part.length);
  yield;
 }
 const ids=new Uint32Array(rows.length);
 orderSurfaceIds(extents(rows,3),ids);
 write(k,order,ids,Uint32Array);
 k.parallel_finish();
 const point=()=>[near(-3,33),near(-3,23),near(-9,2)];
 for(let i=0;i<500;i++){
  const a=point();
  k.parallel_query(...a,...(i%3?point():a),i%3,pick([Infinity,Infinity,30,2]));
  if(i%12===0){
   const t=between(0,Math.PI);
   const cardinal=random()<.5;
   k.parallel_row(...(cardinal?[1,0,0,1]:[Math.cos(t),Math.sin(t),-Math.sin(t),Math.cos(t)]),near(-3,23),cardinal);
  }
  yield;
 }
}
function* support(kind){
 const k=kernel();
 for(const [nx,ny,h,z] of [[0,4,1,5],[4,-1,1,5],[600,301,1,5],[4,4,0,5],[4,4,NaN,5],[4,4,1,Infinity]])k.parallel_grid_init(nx,ny,h,z,true);
 const plain=k.parallel_grid_init(40,40,1,8,false);
 write(k,plain,triangle(30,20,-8,0));
 k.parallel_grid_append(1);
 const at=k.parallel_grid_init(75,50,.4,8,true);
 for(let i=0;i<4;i++){
  write(k,at,times(700,()=>triangle(30,20,-8,0)).flat());
  k.parallel_grid_append(700);
  yield;
 }
 k.parallel_grid_cells();
 k.parallel_grid_tool(kind,1.5,kind===2?.5:1.5,kind===2?.49:0,kind===2?-.2:0,kind===2?.07:0,.4,pick([0,.1]));
 for(let i=0;i<300;i++){k.parallel_grid_height(near(-4,34),near(-4,24));yield;}
 let first=0;
 for(const count of [200,256,31]){
  write(k,at,times(count,()=>[near(0,30),near(0,20)]).flat());
  k.parallel_grid_heights(first,count);
  first+=count;
  yield;
 }
 k.parallel_grid_heights(first+1,4);
 k.parallel_grid_heights(first,4);
}
function gridLimits(){
 const k=kernel();
 // Work limit while loading, then the one of the queries.
 const at=k.parallel_grid_init(400,400,.1,5,false);
 write(k,at,times(1024,()=>[0,0,-1,40,0,-1,0,40,-1]).flat());
 k.parallel_grid_append(1024);
 const next=k.parallel_grid_init(400,400,.1,5,true);
 write(k,next,[0,0,-1,40,0,-1,0,40,-2]);
 k.parallel_grid_append(1);
 k.parallel_grid_tool(1,30,30,0,0,0,.1,0);
 for(let i=0;i<400;i++)k.parallel_grid_height(20,20);
 const last=k.parallel_grid_init(40,40,1,5,true);
 k.parallel_grid_tool(0,1,1,0,0,0,0,0);
 write(k,last,[1,1,2,NaN,3,3]);
 k.parallel_grid_heights(0,3);
}
function* reach(kind){
 const k=kernel();
 const shape=[kind,1,kind===2?.3:1,kind===2?.29:0,kind===2?-.1:0,kind===2?.2:0];
 k.reach_init(0,...shape,4);
 k.reach_init(5,3,...shape.slice(1),4);
 const rows=times(900,()=>triangle(24,18,-8,0));
 const ids=new Uint32Array(rows.length);
 orderSurfaceIds(extents(rows,3),ids,12);
 const at=k.reach_init(rows.length,...shape,4);
 const input=Array.from(ids,id=>{
  const t=rows[id];
  const [u,v]=[0,1].map(i=>times(3,j=>t[3*(i+1)+j]-t[j]));
  const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
  const length=Math.hypot(...n);
  return [...t,...(length?n.map(x=>x/length*Math.sign(n[2]||1)):[0,0,0])];
 });
 write(k,at,input.flat());
 k.reach_append(input.length);
 const patch=k.reach_build();
 for(let i=0;i<500;i++){
  const plane=i%3>0;
  const facet=i%3>1;
  const t=pick(rows);
  const pose=[t[0],t[1],near(-8,1)];
  if(plane){
   write(k,patch,[...pose,...pick(input).slice(9)]);
   if(facet)write(k,patch+48,[0,0,between(0,1),...t]);
  }
  const body=i%4===0?[0,pick([2,4]),2,0,0,0]:shape;
  const result=k.reach_prepare(...pose,-12,...body,plane,facet);
  if(result<0){
   const near=new Float64Array(k.memory.buffer,k.reach_extents(),-4*result).slice();
   const order=new Uint32Array(-result);
   orderSurfaceIds(near,order);
   write(k,k.reach_order(),order,Uint32Array);
   k.reach_resolve();
  }
  yield;
 }
}

function* sections(){
 const k=kernel();
 k.z_contour_start(0,0,1,1.1);
 const radius=1;
 const patches=times(40,()=>times(3,()=>[near(0,20),near(0,20),near(-9,1),near(0,20),near(0,20),near(-9,1),between(-.2,1)]).flat());
 const polygons=times(160,i=>{
  const n=3+Math.floor(random()*4);
  const t=between(0,7);
  const slope=i%5?between(0,1):0;
  const [x,y]=[near(0,20),near(0,20)];
  const body=times(n,()=>[x+near(-4,4),y+near(-4,4),near(-9,1)]).flat();
  return [n,Math.cos(t)*Math.sqrt(1-slope**2),Math.sin(t)*Math.sqrt(1-slope**2),slope,...body];
 });
 const load=(rows,cad,count)=>{
  const data=rows.flat();
  const at=k.z_contour_start(data.length,cad,radius,radius+.1);
  write(k,at,data);
  return k.z_contour_append(count);
 };
 load([...patches,...polygons],40,39);
 load([...patches,...polygons],40,201);
 load([[2,0,0,1,0,0,0,1,1,1,1,1,1]],0,1);
 load([...patches,...polygons],40,200);
 for(let i=0;i<150;i++){k.z_contour_plane(near(-10,2));yield;}
}

const box=(x,y,w,d)=>[[x,y],[x+w,y],[x+w,y+d],[x,y+d]];
function* planar(solid){
 const k=kernel();
 const load=(rows,triangles,split=false)=>{
  const at=k.planar_alloc(triangles,rows.length);
  if(!at)return;
  write(k,at,rows.flat());
  const ids=new Uint32Array(rows.length);
  orderSurfaceIds(extents(rows,2),ids,split?12:8);
  write(k,k.planar_order(triangles),ids,Uint32Array);
  k.planar_build(triangles,split);
 };
 load([],true);
 load([],false);
 k.planar_alloc(false,4000001);
 k.planar_field(180001);
 const cells=[];
 if(solid){
  for(let y=0;y<8;y++)for(let x=0;x<9;x++){
   if(x===4&&y>2&&y<6)continue;
   const [a,b,c,d]=box(2*x,2*y,2,2).map(([u,v])=>[u+(u>0&&u<18?.3*Math.sin(v):0),v]);
   cells.push([...a,...b,...c],[...a,...c,...d]);
  }
  load(cells,true);
 }
 const budget=150000000;
 for(let id=0;id<4;id++){
  k.planar_select(id);
  const edges=[];
  for(let i=0;i<(solid?1:6);i++){
   const loop=id===3?times(5,()=>[near(0,18),near(0,16)]):box(near(0,8),near(0,8),between(3,10),between(3,8));
   loop.forEach((a,j)=>edges.push([...a,...loop[(j+1)%loop.length]]));
  }
  if(solid)for(const [i,t] of cells.entries())for(let side=0;side<3;side++){
   if(random()<.3)k.planar_exposed(i,side,pick([25000000,25000000,3]));
  }
  load(edges,false,id===2);
  for(let i=0;i<edges.length;i++)k.planar_validate(i,i%4===3?i-3:i+1,i%4?i-1:i+3);
  yield;
 }
 for(let i=0;i<500;i++){
  k.planar_select(Math.floor(random()*4));
  const a=[near(-2,20),near(-2,18)];
  const b=[near(-2,20),near(-2,18)];
  k.planar_inside(...a);
  k.planar_query(0,...a,...a,random()<.3);
  if(solid)k.planar_query(1,Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[0],b[0])+.1,Math.max(a[1],b[1])+.1,false);
  k.planar_query(2,...a,...b,random()<.3);
  k.planar_split(...a,...b,1e-8,pick([25000000,4]));
  k.planar_wall(false,...a,...a);
  k.planar_wall(true,...a,...b);
  yield;
 }
 for(const kind of solid?[0,1,2]:[0,2]){
  const [nx,ny,h]=[45,40,.5];
  for(let first=0;first<ny;first+=16)k.planar_sample(nx,ny,first,Math.min(ny,first+16),-1,-1.5,h,.25,.125,kind,kind===0,budget);
  k.planar_sample(nx,ny,0,ny,0,0,h,0,0,kind,false,50);
  const at=k.planar_field(nx*ny);
  for(const level of [.3,1])k.planar_offsets(nx,ny,h,level);
  write(k,at,times(nx*ny,i=>Math.sin(i%nx/4)+Math.cos(Math.floor(i/nx)/5)));
  k.planar_offsets(nx,ny,h,1.2);
  k.planar_offsets(nx,ny,h,-.2);
  yield;
 }
 k.planar_sample(600,301,0,1,0,0,1,0,0,0,false,budget);
 k.planar_sample(5,5,4,3,0,0,1,0,0,0,false,budget);
}

function* shapes(){
 const k=kernel();
 const load=(slot,rows)=>{
  const at=k.assembly_alloc(slot,rows.length);
  if(!at)return;
  write(k,at,rows.flat());
  k.assembly_build(slot);
 };
 load(3,[[0,0,1,0,0,1]]);
 k.assembly_alloc(0,250001);
 k.assembly_alloc(0,0);
 for(const [slot,n] of [[0,300],[1,20],[2,4],[3,1]]){
  load(slot,times(n,i=>{
   const [x,y]=[near(0,12),near(0,9)];
   if(i%9===0)return [x,y,x,y+1,x,y+2];
   return [x,y,x+between(.2,2),y+near(-1,1),x+near(-1,1),y+between(.2,2)];
  }));
  yield;
 }
 load(1,[[NaN,0,1,0,0,1]]);
 load(1,[[0,0,4,0,0,4]]);
 for(let i=0;i<600;i++){
  k.assembly_conflict(Math.floor(random()*5),Math.floor(random()*5),near(-14,14),near(-11,11),pick([0,1e-7,.5,2]));
  const a=[near(-4,16),near(-4,13)];
  const b=i%5?[near(-4,16),near(-4,13)]:[a[0],near(-4,13)];
  k.assembly_sweep(Math.floor(random()*5),...a,...b,pick([0,.5,3]),random()<.5);
  yield;
 }
 k.assembly_clear();
 k.assembly_conflict(0,1,0,0,1);
}
function* mesh(){
 const k=kernel();
 k.assembly_mesh(0);
 k.assembly_mesh(250001);
 const rows=times(400,()=>triangle(20,15,-6,0));
 write(k,k.assembly_mesh(rows.length),rows.flat());
 for(let i=0;i<60;i++){
  const t=between(0,7);
  const turn=[Math.cos(t),-Math.sin(t),0,Math.sin(t),Math.cos(t),0,0,0,1];
  k.assembly_bounds(...turn);
  k.assembly_hit(...turn,near(-2,2),near(-2,2),near(-2,2),pick([1,2.5]),near(-10,20),near(-10,20));
  yield;
 }
}

function* vcarve(tip){
 const k=kernel();
 k.vcarve_input(0);
 k.vcarve_input(30000);
 const ring=points=>{
  const sides=points.map((a,i)=>[a,points[(i+1)%points.length]]);
  const area=sides.reduce((n,[a,b])=>n+a[0]*b[1]-b[0]*a[1],0)/2;
  return [points.length,area,random()<.3?1:0,...sides.flatMap(([a,b])=>[...a,...b,Math.hypot(b[0]-a[0],b[1]-a[1])])];
 };
 const round=(x,y,r,n,turn=1)=>times(n,i=>[x+r*Math.cos(turn*2*Math.PI*i/n),y+r*Math.sin(turn*2*Math.PI*i/n)]);
 const load=(rings,count,...rest)=>{
  const data=rings.flat();
  write(k,k.vcarve_input(data.length),data);
  return k.vcarve_load(count,...rest);
 };
 const rings=[ring(box(0,0,14,11)),ring(round(4,5,2,24,-1)),ring(round(10,6,1.5,7,-1))];
 const tool=[tip,3,Math.tan(Math.PI/6),.2];
 load([ring([[0,0],[4,0]])],1,...tool,2,.002,2);
 load(rings,2,...tool,2,.002,2);
 load(rings,4,...tool,2,.002,2);
 load([...rings,ring(box(13,2,5,5))],4,...tool,2,.002,2);
 k.vcarve_topology();
 load(rings,3,...tool,2,.002,2.4);
 k.vcarve_topology();
 const poses=[];
 for(let edge=0;edge<35;edge++){
  k.vcarve_near(edge);
  for(let i=0;i<30;i++){
   const t=between(0,7);
   k.vcarve_sample(near(0,14),near(0,11),Math.cos(t),Math.sin(t));
   const a=[near(-1,15),near(-1,12),between(-2,.2)];
   const b=i%4?[near(-1,15),near(-1,12),between(-2,.2)]:a;
   poses.push([a,b]);
   k.vcarve_safe(...a,...b,random()<.5);
  }
  yield;
 }
 for(const [cell,nx,ny] of [[.2,182,10],[.02,10,10],[NaN,10,10],[.2,0,9]])k.vcarve_begin_map(0,0,cell,nx,ny);
 k.vcarve_begin_map(-1,-1,.2,80,65);
 for(const [a,b] of poses.slice(0,200))k.vcarve_paint(...a,...b);
 k.vcarve_spans();
 k.vcarve_begin_map(-1,-1,.1,181,181);
 for(let i=0;i<2000&&k.vcarve_paint(0,0,-2,14,11,-2);i++);
}

function* motion(){
 const k=kernel();
 k.link_motion(6000,4000,500,pick([6000,800]),5000,1500,pick([500,90]),400,200);
 for(let i=0;i<200;i++){
  const d=i%9?[near(-30,30),near(-30,30),near(-5,5)]:[0,0,0];
  k.link_duration(...d,Math.hypot(...d),pick([100,900,9000]),random()<.5);
  yield;
 }
}

interleave(geometry(),geometry());
facesLimit();
interleave(pocket(),pocket());
interleave(conventional(true,true),conventional(false,false),conventional(true,false),transfers(),transfers());
interleave(rest(),rest());
interleave(stock(2,260),stock(.35,260),stock(6.5,160));
interleave(surface(0),surface(1),surface(2));
interleave(support(0),support(1),support(2));
gridLimits();
interleave(reach(0),reach(1),reach(2));
interleave(sections(),sections());
interleave(planar(true),planar(false),planar(true));
interleave(shapes(),shapes(),mesh(),mesh());
interleave(vcarve(0),vcarve(.3));
interleave(motion(),motion());
// Every kind at once, as in a hybrid level with its projections.
interleave(geometry(),pocket(),conventional(true,true),transfers(),rest(),stock(1.5,120),surface(1),support(1),
 reach(1),sections(),planar(true),shapes(),mesh(),vcarve(.1),motion());
