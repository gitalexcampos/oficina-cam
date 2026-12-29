// @ts-check
import {referenceCase} from './cam-reference.mjs';
import {outline} from '../../benchmarks/reference/outlines.mjs';
import {readMotion} from '../../benchmarks/reference/motion.mjs';
import {sweep,wallExtrema} from '../../benchmarks/reference/geometry.mjs';
import {wallProfile} from '../../benchmarks/reference/wall-profile.mjs';

export const necks=[
 ['islands-b',{}],['blocked',{gap:-.05}],['limit',{gap:0}],['thin',{gap:.05}],['narrow',{gap:.1}],['wide',{gap:1}],
 ['vertical',{angle:90}],['diagonal',{angle:45,gap:.05}],['rotated',{angle:17,gap:.1}],
 ['between',{between:true}],['circle',{circle:true}],['zero',{allowance:0}],['bull',{bull:true}],
 ['single',{single:true}],['layer',{layer:true}],['reverse',{reverse:true}],['origin',{custom:true}]
];

export async function neckCase({gap=.4,allowance=.3,angle=0,between,circle,bull,single,layer,reverse,custom}={}){
 const input=await referenceCase('islands-b');
 const {model,p}=input,cavity=p.areaCavities[0];
 p.allowance=allowance;
 if(single)Object.assign(p,{contourMultiLayer:false,contourHeight:'lower'});
 if(layer)p.contourOrder='layer';
 if(bull)Object.assign(p,{tool:'bull',cornerRadius:.6});
 if(reverse)p.leads={enabled:true,reverse:true};
 if(custom)Object.assign(p,{originRef:'custom',originAxis:'x-',originX:9.1234,originY:3.7456,originZ:'custom',originZValue:1});
 const theta=angle*Math.PI/180,c=Math.cos(theta),s=Math.sin(theta);
 const ox=Math.min(0,-54*s),oy=Math.min(0,70*s);
 function transform(x,y){
  if(between){
   if(x===41)x=33.6+gap;
   if(y===25)y=30;
   if(y===15)y=17;
  }else if(y===15)y=14+2*allowance+gap;
  return [x*c-y*s-ox,x*s+y*c-oy];
 }
 model.size=[70*c+54*s,70*s+54*c,12];
 model.triangles=model.triangles.map(row=>[0,3,6].flatMap(i=>[...transform(row[i],row[i+1]),row[i+2]]));
 cavity.seed=transform(...cavity.seed);
 cavity.loops=cavity.loops.map(loop=>loop.map(point=>transform(...point)));
 const outer=cavity.loops[0],axis=i=>outer.map(pt=>pt[i]);
 cavity.bounds={min:[0,1].map(i=>Math.min(...axis(i))),max:[0,1].map(i=>Math.max(...axis(i)))};
 if(circle){
  // The selection itself protects the polygonal boss on this planar floor.
  model.triangles=[[0,0,-5,70,0,-5,70,54,-5],[0,0,-5,70,54,-5,0,54,-5]];
  cavity.loops[2]=Array.from({length:96},(_,i)=>[46+5*Math.cos(i*Math.PI/48),20+5*Math.sin(i*Math.PI/48)]);
 }
 const [frame,...islands]=cavity.loops.map(loop=>loop.map(([x,y])=>({x,y})));
 input.drawing.regions=[{outer:frame,islands,z:-5}];
 return input;
}

// Independent NC replay. The shoulder controls collision and the flat tip
// controls floor removal. The 3 micron guard excludes zero-width passages.
export function inspectNeck({model,p,drawing},nc,step=8){
 const part=outline(drawing.regions[0]),r=p.diameter/2,foot=r-(p.cornerRadius??0);
 const guard=.003;
 const rays=part.rays(r,p.allowance+guard).filter((_,i)=>i%step===0)
  .map(([x,y,u,v])=>[x+u*(r-foot-guard),y+v*(r-foot-guard),u,v]);
 const floor=-5+p.allowance;
 const levels=p.contourMultiLayer?[-2.5,floor]:[floor];
 const profiles=levels.map(z=>wallProfile(model,{diameter:2*foot},z,.0005,rays));
 const crossings=levels.map(()=>new Set());
 const pitch=step>1?.25:.125,nx=Math.ceil(model.size[0]/pitch),ny=Math.ceil(model.size[1]/pitch);
 const heights=new Float64Array(nx*ny);
 let axial=0,rapid=0,seconds=0,clearance=Infinity,minZ=0;
 for(const m of readMotion(nc,[p])){
  if(m.dwell!==undefined){
   seconds+=m.dwell;
   continue;
  }
  seconds+=60*m.length/m.feed;
  if(Math.min(m.a[2],m.b[2])>=0)continue;
  minZ=Math.min(minZ,m.a[2],m.b[2]);
  clearance=Math.min(clearance,part.closest(m).d-r-p.allowance);
  const height=sweep(m,{tool:'flat'},foot);
  if(!m.rapid)for(let i=0;i<levels.length;i++){
   if(Math.abs(m.b[2]-levels[i])>=1e-7)continue;
   profiles[i].include(m,height);
   // At the centre of the reference neck, collect all horizontal sweeps.
   if(!m.center&&m.a[1]===m.b[1]&&m.b[1]<15&&(m.a[0]-46)*(m.b[0]-46)<=0)crossings[i].add(m.b[1]);
  }
  const pts=wallExtrema(m);
  const bounds=(axis,n)=>{
   const v=pts.map(pt=>pt[axis]);
   return [Math.max(0,Math.floor((Math.min(...v)-foot)/pitch)),Math.min(n,Math.ceil((Math.max(...v)+foot)/pitch))];
  };
  const [x0,x1]=bounds(0,nx),[y0,y1]=bounds(1,ny);
  for(let j=y0;j<y1;j++)for(let i=x0;i<x1;i++){
   const k=j*nx+i;
   if(Math.min(m.a[2],m.b[2])>=heights[k])continue;
   const z=height((i+.5)*pitch,(j+.5)*pitch);
   if(z>=heights[k])continue;
   if(m.rapid)rapid=Math.max(rapid,heights[k]-z);
   else{
    axial=Math.max(axial,heights[k]-z);
    heights[k]=z;
   }
  }
 }
 const film=profiles.map(profile=>profile.finish().reduce((max,row)=>Math.max(max,row[2]),0));
 return {film,axial,rapid,clearance,seconds,minZ,crossings:crossings.map(set=>[...set])};
}
