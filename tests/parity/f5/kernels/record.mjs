// @ts-check
// Loaded with node --import before one of the reference's own scripts. Writes
// each call to the real WebAssembly of the application, in the order made, with
// the buffers that it read and the ones that it left. Several instances stay
// alive at once, as in the application, and every row names its instance.
import {closeSync,openSync,writeSync} from 'node:fs';

const file=process.env.OFICINA_TRACE;
if(!file)throw Error('OFICINA_TRACE');
// Each instance keeps a prefix of its own calls, so the rest can be dropped.
const perInstance=Number(process.env.OFICINA_TRACE_CALLS??40000);
const total=Number(process.env.OFICINA_TRACE_BYTES??96e6);
const every=64;
const out=openSync(file,'w');
const names=[];
const counts={};
const untraced={};
// A few of the values that each call returned, to show that they vary.
const returned={};
let instances=0;
let written=0;
let pending=[];
let size=0;
function flush(){
 for(const part of pending)writeSync(out,part);
 pending=[];
 size=0;
}
function push(bytes){
 pending.push(bytes);
 size+=bytes.length;
 written+=bytes.length;
 if(size>4e6)flush();
}
// The sign and payload of a NaN are not fixed by WebAssembly.
function f64(values){
 const copy=Float64Array.from(values);
 const bits=new BigUint64Array(copy.buffer);
 for(let i=0;i<copy.length;i++)if(Number.isNaN(copy[i]))bits[i]=0x7ff8000000000000n;
 return Buffer.from(copy.buffer);
}
const raw=view=>Buffer.from(view.slice().buffer);
function digest(bytes){
 const padded=Buffer.alloc((bytes.length+3)&~3);
 bytes.copy(padded);
 const words=new Uint32Array(padded.buffer,padded.byteOffset,padded.length/4);
 let a=0x811c9dc5;
 let b=0x9747b28c;
 for(const w of words){
  a=Math.imul(a^w,16777619)>>>0;
  b=(Math.imul(b^w,0x85ebca6b)>>>0)+1>>>0;
  b=(b<<13|b>>>19)>>>0;
 }
 const result=Buffer.alloc(8);
 result.writeUInt32LE(a,0);
 result.writeUInt32LE(b,4);
 return result;
}
function row(s,name,args,ret,input=null,output=null){
 if(s.calls>=perInstance||written>=total)return;
 s.calls++;
 counts[name]=(counts[name]??0)+1;
 const seen=returned[name]??=[];
 if(seen.length<3&&!seen.includes(Number(ret)))seen.push(Number(ret));
 let op=names.indexOf(name);
 if(op<0){
  op=names.push(name)-1;
  const label=Buffer.from(name);
  push(Buffer.concat([Buffer.from([255,label.length]),label]));
 }
 const short=output&&output.length>64?digest(output):output??Buffer.alloc(0);
 const head=Buffer.alloc(16);
 head.writeUInt8(op,0);
 head.writeUInt8(args.length,1);
 head.writeUInt16LE(s.id,2);
 head.writeUInt32LE(input?.length??0,4);
 // All ones: nothing to compare besides the returned value.
 head.writeUInt32LE(output?output.length:0xffffffff,8);
 head.writeUInt32LE(short.length,12);
 push(Buffer.concat([head,f64([ret,...args].map(Number)),input??Buffer.alloc(0),short]));
}

const join=(...parts)=>Buffer.concat(parts);
function instance(k){
 const s={id:instances++,calls:0};
 const p={};
 const F=(at,n)=>f64(new Float64Array(k.memory.buffer,at,n));
 const U=(at,n)=>raw(new Uint32Array(k.memory.buffer,at,n));
 const B=(at,n)=>raw(new Uint8Array(k.memory.buffer,at,n));
 const last={};
 // A fixed table is sent when the kernel is about to read a changed copy.
 function table(name,at,n){
  const now=F(at,n);
  if(last[name]?.equals(now))return;
  last[name]=now;
  row(s,name,[],0,now);
 }
 const sectors=()=>{table('set_widths',k.widths_ptr(),180);table('set_offsets',k.offsets_ptr(),360);};
 const samples=()=>table('set_samples',k.samples_ptr(),1280);
 const probes=()=>table('set_probes',k.passage_probes_ptr(),24);
 const hybrid=()=>table('set_table',k.hybrid_table_ptr(),181+720+8+16*255*2);
 const buffer=id=>k.conventional_buffer(id);
 function seed(selection=null){
  if(p.seeded)return;
  p.seeded=true;
  const {n,transfers}=p.grid;
  const input=transfers?join(F(buffer(0),n),B(buffer(2),n))
   :join(F(buffer(0),n),F(buffer(1),n),B(buffer(2),n),B(buffer(3),n));
  row(s,transfers?'transfer_seed':'conventional_seed',[],0,input,selection);
 }
 let steps=0;
 const tick=(name,read)=>{if(++steps%every===0)row(s,name,[],0,null,read());};
 const cleared=()=>row(s,'conventional_cleared',[],0,null,F(buffer(9),p.grid.n));
 function loadSegments(){
  if(!p.segments)return;
  const {at,count}=p.segments;
  p.segments=null;
  row(s,'pocket_segments',[count],1,F(at,4*count));
 }
 function loadMesh(){
  if(!p.mesh)return;
  const {at,count}=p.mesh;
  p.mesh=null;
  row(s,'assembly_mesh',[count],1,F(at,9*count));
 }
 const special={
  geometry_start(z){const r=k.geometry_start(z);p.geometry=r;row(s,'geometry_start',[z],0);return r;},
  geometry_append(n){
   const input=F(p.geometry,9*n);
   const r=k.geometry_append(n);
   row(s,'geometry_append',[n],r,input);
   return r;
  },
  geometry_finish(){const r=k.geometry_finish();p.level=r;row(s,'geometry_finish',[],0,null,F(r,4));return r;},
  geometry_point(...a){const r=k.geometry_point(...a);row(s,'geometry_point',a,0,null,F(p.level,4));return r;},
  geometry_segment(...a){const r=k.geometry_segment(...a);row(s,'geometry_segment',a,0,null,F(p.level,4));return r;},

  pocket_init(...a){
   const r=k.pocket_init(...a);
   p.pocket={at:r,nx:a[0],ny:a[1]};
   if(!r)row(s,'pocket_refused',a,0);
   else p.pocket.args=a;
   return r;
  },
  pocket_field(){
   const {at,nx,ny,args}=p.pocket;
   const input=B(at,nx*ny);
   const r=k.pocket_field();
   row(s,'pocket_field',args,r,input);
   return r;
  },
  pocket_level(v){
   const r=k.pocket_level(v);
   row(s,'pocket_level',[v],r,null,r<0?null:F(k.pocket_points(),r));
   return r;
  },
  pocket_cover_init(...a){
   const r=k.pocket_cover_init(...a);
   p.cover={at:r,args:a};
   if(!r)row(s,'pocket_cover',a,0);
   return r;
  },
  pocket_covered(){
   const {at,args}=p.cover;
   const input=B(at,(p.pocket.nx-2)*(p.pocket.ny-2));
   const r=k.pocket_covered();
   p.cells={at:r,n:args[0]*args[1]};
   row(s,'pocket_cover',args,1,input,B(r,p.cells.n));
   return r;
  },
  pocket_paint(...a){
   k.pocket_paint(...a);
   row(s,'pocket_paint',a,0);
   tick('pocket_cells',()=>B(p.cells.at,p.cells.n));
  },
  pocket_segments(n){
   if(p.cells)row(s,'pocket_cells',[],0,null,B(p.cells.at,p.cells.n));
   p.cells=null;
   const r=k.pocket_segments(n);
   if(r)p.segments={at:r,count:n};
   else row(s,'pocket_segments',[n],0);
   return r;
  },
  pocket_candidate(...a){
   loadSegments();
   const r=k.pocket_candidate(...a);
   row(s,'pocket_candidate',a,r);
   return r;
  },

  conventional_init(...a){
   const r=k.conventional_init(...a);
   p.grid={n:a[0]*a[1]};
   p.seeded=false;
   row(s,'conventional_init',a,r);
   return r;
  },
  link_grid_init(...a){
   const r=k.link_grid_init(...a);
   p.grid={n:a[0]*a[1],transfers:true};
   p.seeded=false;
   row(s,'link_grid_init',a,r);
   return r;
  },
  conventional_selection(){k.conventional_selection();seed(F(buffer(10),p.grid.n));},
  conventional_mask(...a){seed();k.conventional_mask(...a);row(s,'conventional_mask',a,0,null,B(buffer(4),p.grid.n));},
  conventional_layer(threshold,main){
   seed();
   const {n}=p.grid;
   const input=main?B(buffer(4),n):join(B(buffer(4),n),B(buffer(5),n));
   const r=k.conventional_layer(threshold,main);
   row(s,'conventional_layer',[threshold,main],r,input,join(F(buffer(8),r),F(buffer(6),n),U(buffer(7),n)));
   return r;
  },
  conventional_fronts(v){
   seed();
   const r=k.conventional_fronts(v);
   row(s,'conventional_fronts',[v],r,null,F(buffer(8),r));
   return r;
  },
  conventional_cut(...a){
   seed();
   const r=k.conventional_cut(...a);
   row(s,'conventional_cut',a,r);
   tick('conventional_cleared',()=>F(buffer(9),p.grid.n));
   return r;
  },

  rest_init(...a){const r=k.rest_init(...a);p.rest={at:r,n:a[0]*a[1]};row(s,'rest_init',a,r?1:0);return r;},
  rest_stats(){
   const r=k.rest_stats();
   row(s,'rest_stats',[],0,null,join(F(r,3),F(p.rest.at,p.rest.n)));
   return r;
  },

  stock_nearby(...a){
   const r=k.stock_nearby(...a);
   const ids=new Uint32Array(k.memory.buffer,k.neighbors_ptr(),r).slice();
   const at=k.sweeps_ptr();
   row(s,'stock_nearby',a,r,null,join(raw(ids),...Array.from(ids,id=>F(at+48*id,6))));
   return r;
  },
  check_cut(...a){sectors();const r=k.check_cut(...a);row(s,'check_cut',a,r);return r;},
  wave_estimate(...a){samples();const r=k.wave_estimate(...a);row(s,'wave_estimate',a,r);return r;},
  wave_rank(...a){
   samples();
   const at=k.wave_rank_ptr();
   const input=F(at,4*a[5]);
   const r=k.wave_rank(...a);
   row(s,'wave_rank',a,r,input,F(at,r));
   return r;
  },
  stock_sweep_clear(...a){probes();const r=k.stock_sweep_clear(...a);row(s,'stock_sweep_clear',a,r);return r;},
  stock_rectangle_clear(...a){probes();const r=k.stock_rectangle_clear(...a);row(s,'stock_rectangle_clear',a,r);return r;},
  stock_link_clear(...a){probes();const r=k.stock_link_clear(...a);row(s,'stock_link_clear',a,r);return r;},
  hybrid_turn(...a){hybrid();const r=k.hybrid_turn(...a);row(s,'hybrid_turn',a,r);return r;},
  hybrid_preserved(...a){hybrid();const r=k.hybrid_preserved(...a);row(s,'hybrid_preserved',a,r);return r;},

  parallel_start(...a){
   const r=k.parallel_start(...a);
   p.surface={at:r,n:a[0]};
   row(s,'parallel_start',a,r?1:0);
   return r;
  },
  parallel_append(n){
   const input=F(p.surface.at,9*n);
   const r=k.parallel_append(n);
   p.surface.order=r;
   row(s,'parallel_append',[n],0,input);
   return r;
  },
  parallel_finish(){
   const input=U(p.surface.order,p.surface.n);
   const r=k.parallel_finish();
   p.surface.result=r;
   row(s,'parallel_finish',[],0,input);
   return r;
  },
  parallel_query(...a){k.parallel_query(...a);row(s,'parallel_query',a,0,null,F(p.surface.result,6));},
  parallel_row(...a){
   const r=k.parallel_row(...a);
   const counted=F(p.surface.result,2);
   row(s,'parallel_row',a,0,null,join(counted,F(r,4*counted.readDoubleLE(0))));
   return r;
  },
  parallel_grid_init(...a){
   const r=k.parallel_grid_init(...a);
   p.support={at:r,n:a[4]?a[0]*a[1]:0};
   row(s,'parallel_grid_init',a,r?1:0);
   return r;
  },
  parallel_grid_append(n){
   const input=F(p.support.at,9*n);
   const r=k.parallel_grid_append(n);
   row(s,'parallel_grid_append',[n],r,input);
   return r;
  },
  parallel_grid_cells(){const r=k.parallel_grid_cells();row(s,'parallel_grid_cells',[],0,null,F(r,p.support.n));return r;},
  parallel_grid_heights(start,count){
   const input=count>0&&count<=4096?F(p.support.at,2*count):null;
   const r=k.parallel_grid_heights(start,count);
   row(s,'parallel_grid_heights',[start,count],r,input,r>0?F(p.support.at,r):null);
   return r;
  },

  reach_init(...a){const r=k.reach_init(...a);p.reach={at:r};row(s,'reach_init',a,r?1:0);return r;},
  reach_append(n){const input=F(p.reach.at,12*n);k.reach_append(n);row(s,'reach_append',[n],0,input);},
  reach_build(){const r=k.reach_build();p.reach.patch=r;row(s,'reach_build',[],0);return r;},
  reach_prepare(...a){
   const patch=F(p.reach.patch,18);
   const r=k.reach_prepare(...a);
   if(r<0)p.reach.query={a,patch,extents:F(k.reach_extents(),-4*r),n:-r};
   else row(s,'reach_query',a,r,patch);
   return r;
  },
  reach_resolve(){
   const {a,patch,extents,n}=p.reach.query;
   const input=join(patch,U(k.reach_order(),n));
   const r=k.reach_resolve();
   row(s,'reach_query',a,r,input,extents);
   return r;
  },

  z_contour_start(...a){
   const r=k.z_contour_start(...a);
   p.sections={at:r,args:a};
   if(!r)row(s,'z_contour_load',[...a,0],0);
   return r;
  },
  z_contour_append(n){
   const {at,args}=p.sections;
   const input=F(at,args[0]);
   const r=k.z_contour_append(n);
   row(s,'z_contour_load',[...args,n],r,input);
   return r;
  },
  z_contour_plane(z){
   const r=k.z_contour_plane(z);
   row(s,'z_contour_plane',[z],0,null,F(r,14*k.z_contour_count()));
   return r;
  },

  planar_alloc(triangles,n){
   const r=k.planar_alloc(triangles,n);
   p.planar={...p.planar,at:r,n};
   if(!r)row(s,'planar_refused',[triangles,n],0);
   return r;
  },
  planar_build(triangles,split){
   const {at,n}=p.planar;
   const input=join(F(at,n*(triangles?6:4)),U(k.planar_order(triangles),n));
   k.planar_build(triangles,split);
   row(s,'planar_build',[triangles,split,n],0,input);
  },
  planar_query(...a){const r=k.planar_query(...a);row(s,'planar_query',a,r,null,F(k.planar_info(),3));return r;},
  planar_wall(...a){const r=k.planar_wall(...a);row(s,'planar_wall',a,r,null,F(k.planar_info(),3));return r;},
  planar_sample(...a){const r=k.planar_sample(...a);row(s,'planar_sample',a,r,null,F(k.planar_info(),3));return r;},
  planar_field(n){
   const r=k.planar_field(n);
   p.planar={...p.planar,field:r};
   row(s,'planar_field',[n],r?1:0,null,r?F(r,n):null);
   return r;
  },
  planar_offsets(...a){
   const input=F(p.planar.field,a[0]*a[1]);
   const r=k.planar_offsets(...a);
   row(s,'planar_offsets',a,r,input,r<0?null:F(k.planar_output(),r));
   return r;
  },
  planar_exposed(...a){
   const r=k.planar_exposed(...a);
   row(s,'planar_exposed',a,r,null,join(F(k.planar_info(),3),r<0?Buffer.alloc(0):F(k.planar_output(),r)));
   return r;
  },
  planar_split(...a){
   const r=k.planar_split(...a);
   row(s,'planar_split',a,r,null,join(F(k.planar_info(),3),r<0?Buffer.alloc(0):F(k.planar_output(),r)));
   return r;
  },

  assembly_alloc(slot,n){
   const r=k.assembly_alloc(slot,n);
   p.shape={at:r,slot,n};
   if(!r)row(s,'assembly_load',[slot,n],0);
   return r;
  },
  assembly_build(slot){
   const input=F(p.shape.at,6*p.shape.n);
   const r=k.assembly_build(slot);
   row(s,'assembly_load',[slot,p.shape.n],r,input);
   return r;
  },
  assembly_mesh(n){
   loadMesh();
   const r=k.assembly_mesh(n);
   if(r)p.mesh={at:r,count:n};
   else row(s,'assembly_mesh',[n],0);
   return r;
  },
  assembly_bounds(...a){
   loadMesh();
   const r=k.assembly_bounds(...a);
   row(s,'assembly_bounds',a,0,null,F(r,6));
   return r;
  },
  assembly_hit(...a){loadMesh();const r=k.assembly_hit(...a);row(s,'assembly_hit',a,r);return r;},

  vcarve_input(n){
   const r=k.vcarve_input(n);
   p.rings={at:r,n};
   if(!r)row(s,'vcarve_refused',[n],0);
   return r;
  },
  vcarve_load(...a){
   const input=F(p.rings.at,p.rings.n);
   const r=k.vcarve_load(...a);
   if(r)p.rings.count=a[0];
   row(s,'vcarve_load',a,r,input);
   return r;
  },
  vcarve_topology(){const r=k.vcarve_topology();row(s,'vcarve_topology',[],0,null,B(r,p.rings.count**2));return r;},
  vcarve_sample(...a){
   const r=k.vcarve_sample(...a);
   row(s,'vcarve_sample',a,Math.min(r>>>0,2),null,r>>>0>1?F(r,3):null);
   return r;
  },
  vcarve_spans(){const r=k.vcarve_spans();row(s,'vcarve_spans',[],r,null,F(k.vcarve_output(),4*r));return r;}
 };
 // The arguments and the returned value tell everything about these.
 const plain=['conventional_probe','conventional_point','conventional_safe','rest_tool','rest_sweep',
  'stock_init','stock_add','stock_clear','stock_certifies','stock_disk','stock_witness','stock_axis',
  'nominal_init','nominal_add','nominal_witness','trial_reset','trial_contains','trial_append',
  'anchors_reset','anchors_push','anchors_len','anchors_pop','parallel_grid_tool','parallel_grid_height',
  'planar_select','planar_inside','planar_validate','assembly_clear','assembly_conflict','assembly_sweep',
  'vcarve_near','vcarve_safe','vcarve_begin_map','vcarve_paint','link_motion','link_duration'];
 for(const name of plain)special[name]=(...a)=>{
  if(name.startsWith('conventional_'))seed();
  const r=k[name](...a);
  row(s,name,a,r??0);
  return r;
 };
 // Addresses only. The rows above read what they point to.
 const addresses=['memory','kernel_version','widths_ptr','offsets_ptr','samples_ptr','neighbors_ptr','sweeps_ptr',
  'hybrid_table_ptr','passage_probes_ptr','wave_rank_ptr','conventional_buffer','pocket_points','planar_order',
  'planar_info','planar_output','reach_extents','reach_order','z_contour_count','vcarve_output'];
 const api={};
 for(const [name,value] of Object.entries(k)){
  if(special[name]||addresses.includes(name)||typeof value!=='function')api[name]=special[name]??value;
  else api[name]=(...a)=>{untraced[name]=(untraced[name]??0)+1;return value(...a);};
 }
 s.finish=()=>{
  loadSegments();
  loadMesh();
  if(p.cells)row(s,'pocket_cells',[],0,null,B(p.cells.at,p.cells.n));
  if(p.grid&&p.seeded)cleared();
  if(p.rest?.at)special.rest_stats();
 };
 return {api,s};
}

const Original=WebAssembly.Instance;
const made=new WeakMap();
const all=[];
WebAssembly.Instance=class extends Original{
 get exports(){
  const real=super.exports;
  if(typeof real.stock_init!=='function')return real;
  let entry=made.get(this);
  if(!entry){
   entry=instance(real);
   made.set(this,entry);
   all.push(entry.s);
  }
  return entry.api;
 }
};
process.on('exit',()=>{
 for(const s of all)s.finish();
 flush();
 closeSync(out);
 console.log('TRACE '+JSON.stringify({instances,bytes:written,counts,untraced,returned}));
});
