// @ts-check
// Second verification of the stock left under every rapid of a roughing. It
// replays the moves of the frozen simulator and shares no code, unit or search
// with rough_stock.rs. Floating point only chooses what the integers check, on
// both sides: a clear square has a cut over it, an obstruction has its place.
//
// Seen from one cut, the height of the cutter over a place, z(t)+c(distance),
// is a convex function of the place and of the position t along the cut. So a
// square is clear as soon as each of its four corners is, by the same cut.
import assert from 'node:assert/strict';
import {simulationMotionSegments} from '../../../src/simulation/simulation.js';

/** Units of one micrometre. Every binary64 coordinate is whole in them. */
const ONE=1n<<80n;
/** Parts of one cut, and bits of the sine and the cosine. */
const PARTS=1n<<32n;
const BITS=160n;
/** Clearance already required by the reference, and its contact strip. */
const CLEARANCE=500n*ONE;
const STRIP=ONE/999_999n;
/** A square below this size without a cut of its own stays open. */
const SMALLEST=ONE/64n;

const view=new DataView(new ArrayBuffer(8));
/** Millimetres of a binary64 value as a whole number of units. */
function exact(v){
 assert(Number.isFinite(v));
 view.setFloat64(0,v);
 const bits=view.getBigUint64(0);
 const exponent=Number(bits>>52n&0x7ffn);
 const mantissa=bits&(1n<<52n)-1n|(exponent?1n<<52n:0n);
 const shift=(exponent||1)-1075+80;
 const back=BigInt(Math.max(0,-shift));
 assert.equal(mantissa&(1n<<back)-1n,0n);
 const n=(mantissa<<BigInt(Math.max(0,shift))>>back)*1000n;
 return bits>>63n?-n:n;
}
const real=v=>Number(v)/Number(ONE)/1000;
/** Error of the floating point which chooses, in millimetres. */
const NOISE=1e-9;
/** Squares of one size which the search of an obstruction may visit. */
const WIDEST=6000;

/** Largest whole root not above the one of `v`. */
function root(v){
 if(v<2n)return v<0n?0n:v;
 let x=1n<<BigInt(v.toString(2).length+1>>1);
 for(;;){
  const y=x+v/x>>1n;
  if(y>=x)return x;
  x=y;
 }
}

/** pi from 16 atan(1/5) - 4 atan(1/239), with both sides of the error. */
function pi(){
 const atan=n=>{
  let [power,sum]=[(1n<<BITS)/n,0n];
  for(let k=0n;power>0n;k++){
   sum+=(k%2n?-power:power)/(2n*k+1n);
   power/=n*n;
  }
  return sum;
 };
 const middle=16n*atan(5n)-4n*atan(239n);
 return [middle-4000n,middle+4000n];
}

/** Bounds of the sine and the cosine of an angle under 45 degrees. */
function trig(degrees){
 const angle=exact(degrees);
 const side=pi().map(v=>v*angle/(180_000n*ONE));
 const series=x=>{
  let [s,c,term]=[0n,0n,1n<<BITS];
  for(let n=1n;term>0n;n++){
   if(n%2n)c+=n%4n===1n?term:-term;
   else s+=n%4n===2n?term:-term;
   term=(term*x>>BITS)/n;
  }
  return [s,c];
 };
 const [[s0,c1],[s1,c0]]=side.map(series);
 const error=1000n;
 return {sin:[s0-error,s1+error],cos:[c0-error,c1+error]};
}

/** Nominal cutter. Each bound says on which side of the real one it is. */
function cutter(p){
 const r=exact(p.diameter)/2n;
 if(p.tool==='flat')return {r,round:false,least:r,rim:r+STRIP};
 if(p.tool==='ball')return {r,round:true,least:r,rim:r+STRIP};
 assert.equal(p.tool,'tapered-ball');
 const {sin,cos}=trig(p.taperAngle);
 const flute=exact(p.flute);
 const tangent=[r*cos[0]>>BITS,(r*cos[1]>>BITS)+1n];
 const join=[r-(r*sin[1]>>BITS)-1n,r-(r*sin[0]>>BITS)];
 const wide=(h,k)=>h*sin[k]/cos[1-k];
 const least=tangent[0]+wide(flute-join[1],0)-1n;
 const rim=tangent[1]+wide(flute-join[0],1)+1n+STRIP;
 return {r,round:true,cone:{sin,cos,tangent,join},least,rim};
}

/** Height of the cutter at the distance `d`, never above the real one. */
function lower({r,round,cone},d){
 if(!round)return 0n;
 if(cone&&d>=cone.tangent[1])return cone.join[0]+(d-cone.tangent[1])*cone.cos[0]/cone.sin[1];
 const near=cone&&d>cone.tangent[0]?cone.tangent[0]:d;
 return near>=r?r:r-root(r*r-near*near)-1n;
}

/** Height of the cutter at the distance `d`, never below the real one. */
function upper({r,round,cone},d){
 if(!round)return 0n;
 const ball=d>=r?r:r-root(r*r-d*d);
 if(!cone||d<=cone.tangent[0])return ball;
 const along=cone.join[1]+(d-cone.tangent[0])*cone.cos[1]/cone.sin[0]+1n;
 return d<cone.tangent[1]&&ball>along?ball:along;
}

/** The cutter at the height `h` over the tip reaches a place at sqrt(d2). */
function reaches({r,round,cone,least},d2,h){
 // Everything here is multiplied by PARTS.
 const k=PARTS;
 const within=v=>v>=0n&&d2<=v*v;
 if(h<0n||!within(least*k))return false;
 if(!round)return true;
 if(within(r*k)){
  const rest=r*k-h;
  if(rest<=0n||r*r*k*k-d2>=rest*rest)return true;
 }
 if(!cone)return false;
 const {sin,cos,tangent,join}=cone;
 const over=h-join[1]*k;
 return over>=0n&&d2>=(tangent[1]*k)**2n&&within(tangent[0]*k+over*sin[0]/cos[1]);
}

/**
 * Lowest height of the cutter over a place along one cut, and positions which
 * may already reach it, from the nearest one to the lowest one.
 */
function best(tool,cut,x,y){
 const {u,v}=cut.at;
 const [ex,ey,ez]=[v[0]-u[0],v[1]-u[1],v[2]-u[2]];
 const q=ex*ex+ey*ey;
 const middle=q?((x-u[0])*ex+(y-u[1])*ey)/q:0;
 const clamp=t=>Math.min(1,Math.max(0,t));
 const height=t=>{
  const d=Math.hypot(x-u[0]-ex*t,y-u[1]-ey*t);
  if(d>tool.size.least+NOISE)return Infinity;
  const {r,tangent,join,slope}=tool.size;
  if(!tool.round)return u[2]+ez*t;
  if(d>tangent)return u[2]+ez*t+join+(d-tangent)/slope;
  return u[2]+ez*t+r-Math.sqrt(Math.max(0,r*r-d*d));
 };
 const near=q?clamp(middle):ez<0?1:0;
 if(!ez||!q)return {z:height(near),at:[near]};
 const across=Math.hypot(x-u[0]-ex*middle,y-u[1]-ey*middle);
 const room=(tool.size.least+NOISE)**2-across**2;
 if(room<0)return {z:Infinity,at:[]};
 const span=Math.sqrt(room/q);
 let [lo,hi]=[clamp(middle-span),clamp(middle+span)];
 for(let n=0;n<60;n++){
  const [a,b]=[lo+(hi-lo)/3,hi-(hi-lo)/3];
  if(height(a)<=height(b))hi=b;
  else lo=a;
 }
 const low=(lo+hi)/2;
 const at=[0,.5,.9,.99,.999,.9999,1].map(k=>near+(low-near)*k);
 return {z:Math.min(...at.map(height)),at};
}

/** The cut clears the corner down to `limit`, in whole numbers. */
function clears(tool,cut,x,y,limit,t){
 const {u,v}=cut;
 const k=BigInt(Math.round(t*Number(PARTS)));
 const gap=i=>(i?y:x)*PARTS-u[i]*PARTS-(v[i]-u[i])*k;
 const h=(limit-u[2])*PARTS-(v[2]-u[2])*k;
 const [dx,dy]=[gap(0),gap(1)];
 return reaches(tool,dx*dx+dy*dy,h);
}

/**
 * The cut already stood at least 0.5 mm under every position from `a` to `b`.
 * The same cutter leaves nothing which it touches again from there.
 */
function stood({u,v},a,b,limit){
 const e=[v[0]-u[0],v[1]-u[1]];
 const q=e[0]*e[0]+e[1]*e[1];
 return [a,b].every(p=>{
  const w=[p[0]-u[0],p[1]-u[1]];
  if(!q)return !w[0]&&!w[1]&&(u[2]<=limit||v[2]<=limit);
  const t=w[0]*e[0]+w[1]*e[1];
  return w[0]*e[1]===w[1]*e[0]&&t>=0n&&t<=q&&u[2]*q+(v[2]-u[2])*t<=limit*q;
 });
}

/** Every position of the cut leaves the place up to `h`, in whole numbers. */
function leaves(tool,{u,v},x,y,h){
 const at=k=>[0,1,2].map(i=>u[i]*PARTS+(v[i]-u[i])*k);
 const parts=[[0n,PARTS]];
 while(parts.length){
  const [i,j]=parts.pop();
  const [a,b]=[at(i),at(j)];
  const e=[b[0]-a[0],b[1]-a[1]];
  const w=[x*PARTS-a[0],y*PARTS-a[1]];
  const q=e[0]*e[0]+e[1]*e[1];
  const t=w[0]*e[0]+w[1]*e[1];
  let d2=w[0]*w[0]+w[1]*w[1];
  if(q&&t>=q)d2=(w[0]-e[0])**2n+(w[1]-e[1])**2n;
  else if(q&&t>0n)d2=(e[0]*w[1]-e[1]*w[0])**2n/q;
  // The nearest position and the lowest end are below every other one.
  const d=root(d2)/PARTS;
  const low=a[2]<b[2]?a[2]:b[2];
  if(d>tool.rim||low+lower(tool,d)*PARTS>=h*PARTS)continue;
  if(j-i<2n)return false;
  const half=(i+j)/2n;
  parts.push([i,half],[half,j]);
 }
 return true;
}

/**
 * Every rapid of the finished motion against the cuts before it. 'free' is
 * proven over the whole rectangle of the G0. 'cut' has one place of the blank,
 * also proven, which no cut reached and which stays nearer than 0.5 mm. 'open'
 * has neither, and no count may take it for one of them.
 */
export function rapids({result,p}){
 const o=result.origin.position;
 const tool={...cutter(p),size:{r:p.diameter/2,least:0,rim:0,tangent:0,join:0,slope:1}};
 tool.size.least=real(tool.least);
 tool.size.rim=real(tool.rim);
 if(tool.cone){
  const a=p.taperAngle*Math.PI/180;
  Object.assign(tool.size,{tangent:p.diameter/2*Math.cos(a),join:p.diameter/2*(1-Math.sin(a)),slope:Math.tan(a)});
 }else tool.size.tangent=Infinity;
 // Whole micrometres of the program, over its zero and the model axes.
 const place=q=>q.map((v,i)=>BigInt(Math.round(Number((v-o[i]).toFixed(3))*1000))*ONE);
 const low=[-p.marginX,-p.marginY].map((v,i)=>exact(v)-exact(o[i]));
 const high=[p.marginX,p.marginY].map((v,i)=>exact(result.modelSize[i])+exact(v)-exact(o[i]));
 const top=exact(p.top)-exact(o[2]);
 const cuts=[];
 const out=[];
 for(const move of simulationMotionSegments({...result,p},3000)){
  const [u,v]=[place(move.a),place(move.b)];
  if(move.kind==='cut'){
   cuts.push({u,v,at:{u:u.map(real),v:v.map(real)}});
   continue;
  }
  const still=u[0]===v[0]&&u[1]===v[1];
  if(move.kind!=='rapid'||still&&v[2]>=u[2])continue;
  const row=out[move.pathIndex]??='free';
  if(row!=='free')continue;
  out[move.pathIndex]=crossing(tool,cuts,{low,high,top},u,v);
 }
 return Array.from({length:result.paths.length},(_,i)=>out[i]??'free');
}

function crossing(tool,cuts,{low,high,top},u,v){
 const z=u[2]<v[2]?u[2]:v[2];
 if(z-top>=CLEARANCE)return 'free';
 const least=[0,1].map(i=>u[i]<v[i]?u[i]:v[i]);
 const most=[0,1].map(i=>u[i]<v[i]?v[i]:u[i]);
 const first=[0,1].map(i=>least[i]-tool.rim>low[i]?least[i]-tool.rim:low[i]);
 const last=[0,1].map(i=>most[i]+tool.rim<high[i]?most[i]+tool.rim:high[i]);
 const side=(cut,i)=>{
  const ends=[cut.at.u[i],cut.at.v[i]];
  const reach=tool.size.rim+NOISE;
  return Math.min(...ends)-reach<=real(last[i])&&Math.max(...ends)+reach>=real(first[i]);
 };
 const near=cuts.filter(cut=>side(cut,0)&&side(cut,1)).reverse();
 const rapid={least,most,z,top,low,high};
 // Halves of a square, or nothing when it is clear. `previous` is only a guess.
 let previous=null;
 const halves=([a,b])=>{
  if(a[0]>b[0]||a[1]>b[1])return [];
  const gap=away(rapid,a,b);
  const d=root(gap[0]*gap[0]+gap[1]*gap[1]);
  if(d>tool.rim)return [];
  const limit=z-CLEARANCE+lower(tool,d);
  if(top<=limit)return [];
  const corners=[[a[0],a[1]],[a[0],b[1]],[b[0],a[1]],[b[0],b[1]]];
  const points=corners.map(q=>q.map(real));
  const bound=real(limit)+NOISE;
  const covers=cut=>{
   const found=points.map(([x,y])=>best(tool,cut,x,y));
   if(found.some(v=>v.z>bound))return false;
   return corners.every(([x,y],i)=>found[i].at.some(t=>clears(tool,cut,x,y,limit,t)));
  };
  // The nearest positions of the rapid to a square are a smaller rectangle.
  const [from,to]=[a,b].map(q=>q.map((v,i)=>v<least[i]?least[i]:v>most[i]?most[i]:v));
  const line=from[0]===to[0]||from[1]===to[1];
  if(line&&near.some(cut=>stood(cut,from,to,z-CLEARANCE)))return [];
  const found=previous&&covers(previous)?previous:near.find(covers);
  if(found){
   previous=found;
   return [];
  }
  const i=b[1]-a[1]>b[0]-a[0]?1:0;
  const half=(a[i]+b[i])/2n;
  const [left,right]=[b.slice(),a.slice()];
  left[i]=half;
  right[i]=half;
  return [[a,left],[right,b]];
 };
 const center=([a,b])=>[0,1].map(i=>(a[i]+b[i])/2n);
 const blocked=q=>lack(tool,near,rapid,q)>NOISE&&obstructs(tool,near,rapid,q);
 const list=[[first,last]];
 while(list.length){
  const square=list.pop();
  const parts=halves(square);
  if(!parts.length)continue;
  if(blocked(center(square)))return 'cut';
  const [a,b]=square;
  if(b[0]-a[0]<SMALLEST&&b[1]-a[1]<SMALLEST)break;
  list.push(...parts);
 }
 if(!list.length)return 'free';
 // One small square is open. Look for a place in all of them, by size.
 let level=[[first,last]];
 while(level.length&&level.length<WIDEST){
  const spots=level.flatMap(([a,b])=>[center([a,b]),a,b,[a[0],b[1]],[b[0],a[1]]]);
  const found=spots.map(q=>({q,by:lack(tool,near,rapid,q)})).filter(v=>v.by>NOISE);
  found.sort((a,b)=>b.by-a.by);
  if(found.slice(0,8).some(({q})=>obstructs(tool,near,rapid,q)))return 'cut';
  level=level.flatMap(halves);
 }
 return 'open';
}

/** Distance of a square to the rectangle of the rapid, in each axis. */
function away({least,most},a,b){
 return [0,1].map(i=>{
  const [before,after]=[least[i]-b[i],a[i]-most[i]];
  const g=before>after?before:after;
  return g>0n?g:0n;
 });
}

/** Clearance missing at one place, in millimetres. It only chooses a place. */
function lack(tool,cuts,rapid,q){
 const d=Math.hypot(...away(rapid,q,q).map(real));
 if(d>tool.size.least)return -Infinity;
 const {r,tangent,join,slope}=tool.size;
 const over=!tool.round?0:d>tangent?join+(d-tangent)/slope:r-Math.sqrt(Math.max(0,r*r-d*d));
 const bound=real(rapid.z)-.5+over;
 const at=q.map(real);
 let left=real(rapid.top)-bound;
 for(const cut of cuts){
  if(left<=NOISE)break;
  left=Math.min(left,best(tool,cut,...at).z-bound);
 }
 return left;
}

/** The blank is there, no cut reached it and the rapid is nearer than 0.5 mm. */
function obstructs(tool,cuts,rapid,[x,y]){
 const {low,high,top,z}=rapid;
 if(x<low[0]||x>high[0]||y<low[1]||y>high[1])return false;
 const gap=away(rapid,[x,y],[x,y]);
 const d=root(gap[0]*gap[0]+gap[1]*gap[1])+1n;
 if(d>tool.least)return false;
 const h=z-CLEARANCE+upper(tool,d)+1n;
 return h<=top&&cuts.every(cut=>leaves(tool,cut,x,y,h));
}
