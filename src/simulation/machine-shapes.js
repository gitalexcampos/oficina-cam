// @ts-check
// All router dimensions other than stock, workholding and the tool stack are illustrative, in mm.
import {mountMachine} from './machine-mount.js';
import {point,relative} from './machine-chain.js';

function mesh() {
 const data=[];
 const ranges=[];
 function group(id,part='') {
  ranges.push({id,part,first:data.length/9});
 }
 function triangle(a,b,c,rgb) {
  const u=b.map((x,i)=>x-a[i]);
  const v=c.map((x,i)=>x-a[i]);
  const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
  const length=Math.hypot(...n);
  if (length<1e-12) return;
  const normal=n.map(x=>x/length);
  for(const p of [a,b,c]) data.push(...p,...normal,...rgb);
 }
 function quad(a,b,c,d,rgb) {
  triangle(a,b,c,rgb);
  triangle(a,c,d,rgb);
 }
 function box(color,x,y,z,w,d,h) {
  const corners=[0,1,2,3,4,5,6,7].map(i=>[x+(i&1?w:-w)/2,y+(i&2?d:-d)/2,z+(i&4?h:0)]);
  for(const [a,b,c,e] of [[0,2,3,1],[4,5,7,6],[0,1,5,4],[2,6,7,3],[0,4,6,2],[1,3,7,5]]) {
   quad(corners[a],corners[b],corners[c],corners[e],color);
  }
 }
 function lathe(color,rings,capped=true) {
  const path=capped?[{z:rings[0].z,r:0},...rings,{z:rings.at(-1).z,r:0}]:rings;
  const vertex=({z,r},a)=>[r*Math.cos(a),r*Math.sin(a),z];
  for(let i=0;i<40;i++) {
   const a=i*Math.PI/20;
   const b=(i+1)*Math.PI/20;
   for(let j=1;j<path.length;j++) {
    const lo=path[j-1],hi=path[j];
    quad(vertex(lo,a),vertex(lo,b),vertex(hi,b),vertex(hi,a),color);
   }
  }
 }
 function finish() {
  const vertices=new Float32Array(data);
  if(!vertices.every(Number.isFinite)) throw Error('machineGeometry');
  return {vertices,ranges:ranges.map((r,i)=>({...r,count:(ranges[i+1]?.first??vertices.length/9)-r.first}))};
 }
 return {box,group,lathe,triangle,finish};
}

const blue=[.21,.49,.81],navy=[.115,.28,.49],sky=[.38,.67,.95];
const dark=[.14,.2,.26],frame=[.30,.39,.47],metal=[.79,.84,.9],rail=[.54,.67,.77];
const colors={cutter:[.25,.9,.72],shank:[.7,.8,.89],holder:[.29,.4,.52],bearing:[.81,.65,.35]};

export function stackMesh(parts,guide=null) {
 const {lathe,group,finish}=mesh();
 if(guide){
  group('tool','shankGuide');
  lathe(rail,guide,false);
 }
 for(const p of parts) {
  group('tool',p.name);
  lathe(colors[p.name]??rail,p.rings);
 }
 return finish();
}

// Solids come from the same dimensions and phase as the rotary collision probe.
// The tailstock is attached to the stationary spindle axis, never to the chuck.
export function rotaryHardwareMesh(solids){
 const {group,finish,triangle}=mesh();
 function face(a,b,c,d,color){
  triangle(a,b,c,color);
  triangle(a,c,d,color);
 }
 for(const s of solids){
  group(['jaws','chuck'].includes(s.part)?'stock':'piece');
  if(s.part==='jaws'){
   const points=Array.from({length:8},(_,i)=>{
    const r=i&2?s.outer:s.inner,w=i&4?s.halfWidth:-s.halfWidth;
    return [i&1?s.x1:s.x0,r*s.cos-w*s.sin,r*s.sin+w*s.cos];
   });
   for(const [i,j,k,l] of [[0,2,3,1],[4,5,7,6],[0,1,5,4],[2,6,7,3],[0,4,6,2],[1,3,7,5]]){
    face(points[i],points[j],points[k],points[l],metal);
   }
  }else{
   const point=(end,i)=>{
    const radius=end?s.r1:s.r0,a=i*Math.PI/24;
    return [end?s.x1:s.x0,radius*Math.cos(a),radius*Math.sin(a)];
   };
   for(let i=0;i<48;i++){
    const a=point(0,i),b=point(0,i+1),c=point(1,i+1),d=point(1,i);
    face(a,b,c,d,s.part==='chuck'?navy:frame);
    triangle([s.x0,0,0],b,a,rail);
    triangle([s.x1,0,0],d,c,rail);
   }
  }
 }
 return finish();
}

export function routerMesh({piece,size,margins,bottom,top,fixtures,highest,radius,custom,
 bed=/** @type {{width:number,depth:number}|null} */(null),board=0}) {
 const {box,group,lathe,triangle,finish}=mesh();
 const [mx,my]=margins;
 const [w,d]=size;
 const extents=[0,0,top-bottom];
 function include(p) {
  const xyz=point(piece,p);
  for(let i=0;i<3;i++) extents[i]=Math.max(extents[i],Math.abs(xyz[i]));
 }
 for(const x of [-mx,w+mx]) for(const y of [-my,d+my]) include([x,y,top]);
 group('fixtures');
 for(const f of fixtures) {
  for(const t of f) {
   const a=t.slice(0,3),b=t.slice(3,6),c=t.slice(6);
   include(a);
   include(b);
   include(c);
   triangle(a,b,c,[.16,.78,.66]);
  }
 }
 const [sx,sy,sz]=extents;
 const unit=Math.max(0.5,Math.min(3,Math.max(sx,sy)*.006));
 const pad=Math.max(33*unit,radius+8*unit);
 const X=sx+pad+49*unit;
 const Y=sy+pad+115*unit;
 const beam=Math.max(sz+27*unit,highest-bottom-35*unit);
 const nose=Math.max(26*unit,radius+4*unit);
 const back=nose+48*unit;
 const baseY=Y+Math.max(0,back-64*unit);
 const gap=2*unit;
 const B=box;
 const tableY=custom?.mapping?.version>=2;
 group(tableY?'tableY':'base');
 if(custom){
  // The selected surface is Z0 of the visual assembly. A plate rides with its support.
  if(board>0&&bed)B([.65,.45,.31],0,0,0,bed.width,bed.depth,board);
  const travel=[[sx+pad,sx+pad],[sy+pad,sy+pad],[0,highest-bottom]];
  const machine=mountMachine(custom.model,custom.mapping,piece,travel);
  const bounds=machine.bounds.slice();
  const spanY=Math.max(sy+pad,(bed?.depth??0)/2)+(tableY?sy+pad:0);
  const spanX=Math.max(sx+pad,(bed?.width??0)/2)+(custom.mapping.version===3?sx+pad:0);
  for(const x of [-spanX,spanX])for(const y of [-spanY,spanY])for(const z of [0,Math.max(sz,highest-bottom)]){
   bounds.push(relative(piece,[x,y,z]));
  }
  return {...finish(),bounds,machine};
 }
 B(frame,0,0,-45*unit,2*X+51*unit,2*baseY,27*unit);
 const half=X-27*unit;
 B(dark,0,0,-18*unit,half*2,2*baseY,4*unit);
 const count=Math.max(6,Math.ceil(half/(18*unit)));
 const stride=half*2/count;
 for(let i=0;i<count;i++) B(rail,-half+(i+.5)*stride,0,-14*unit,stride-gap,2*baseY-8*unit,5*unit);
 B([.65,.45,.31],0,0,-9*unit,2*(sx+pad),2*(sy+pad),9*unit);
 for(const s of [-1,1]) {
  B(navy,s*X,0,-18*unit,50*unit,2*baseY,18*unit);
  B(metal,s*X,0,0,25*unit,2*baseY-8*unit,7*unit);
  for(const t of [-1,1]) B(dark,s*X,t*(baseY-27*unit),-56*unit,48*unit,39*unit,11*unit);
 }
 group('gantry');
 for(const s of [-1,1]) {
  B(dark,s*X,back-22*unit,7*unit,38*unit,121*unit,13*unit);
  B(blue,s*X,back-22*unit,20*unit,48*unit,135*unit,14*unit);
  B(blue,s*X,back-12*unit,34*unit,38*unit,96*unit,beam+35*unit);
  B(navy,s*(X+20*unit),back,40*unit,3*unit,47*unit,beam+20*unit);
  B(sky,s*X,back-12*unit,beam+69*unit,41*unit,98*unit,6*unit);
  for(const j of [-1,1]) B(metal,s*X,back-12*unit+j*37*unit,beam+75*unit,9*unit,9*unit,3*unit);
 }
 B(blue,0,back,beam,2*X-38*unit,46*unit,68*unit);
 B(navy,0,back-24*unit,beam+29*unit,2*X-42*unit,3*unit,10*unit);
 for(const z of [7,50]) B(metal,0,back-26*unit,beam+z*unit,2*X-41*unit,6*unit,10*unit);
 group('carriage');
 B(navy,0,back-34*unit,beam-5*unit,84*unit,10*unit,82*unit);
 for(const s of [-1,1]) B(rail,s*30*unit,back-42*unit,beam,10*unit,6*unit,72*unit);
 group('head');
 const plateH=Math.max(106*unit,beam-(top-bottom)+42*unit);
 B(frame,0,nose,4*unit,72*unit,6*unit,plateH);
 const body=(color,r,z,h)=>lathe(color,[{r,z:z*unit},{r,z:(z+h)*unit}]);
 body(rail,nose*.75,0,12);
 body(metal,nose,12,92);
 body(dark,nose*1.02,104,10);
 body(frame,nose*.8,114,15);
 for(const z of [23,78]) {
  B(blue,0,0,z*unit,nose*2+18*unit,nose*2+4*unit,13*unit);
  for(const s of [-1,1]) B(metal,s*nose,-nose-3*unit,(z+3)*unit,5*unit,3*unit,5*unit);
 }
 const height=highest-bottom+Math.max(134*unit,plateH+5*unit);
 const bounds=[];
 for(const x of [-X-27*unit,X+27*unit]) for(const y of [-baseY,baseY]) for(const z of [-56*unit,height]) {
  bounds.push(relative(piece,[x,y,z]));
 }
 return {...finish(),bounds};
}
