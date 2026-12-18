import {createLinkMotion} from '../link-kernel.js';
import {sweptStock,sweepAlreadyClear} from './adaptive-2d.js';
import {createCavityGeometry} from '../3d/cavity.js';
import {createAdaptiveGeometry} from './adaptive-geometry.js';
import {stoppedLinearMotionDuration} from '../../machines/machine-motion.js';
import {toWork,fromWork,motionFeedValue} from '../engine.js';
// The endpoint disks plus the oriented rectangle are the entire swept capsule.
export function rectangleProof(stock,a,b,r){
 const length=Math.hypot(b[0]-a[0],b[1]-a[1]);
 if(!length)return stock.coversAxis(a,a);
 if(!stock.coversAxis(a,a)||!stock.coversAxis(b,b))return false;
 const kernel=stock.passageKernel?.(r);
 if(kernel)return !!kernel.stock_rectangle_clear(a[0],a[1],b[0],b[1],length);
 const ux=(b[0]-a[0])/length,uy=(b[1]-a[1])/length;
 const point=(s,t)=>[a[0]+ux*s-uy*t,a[1]+uy*s+ux*t];
 const inside=(s,x,y)=>{
  const px=x-s.a[0],py=y-s.a[1],u=s.den?Math.max(0,Math.min(1,(px*s.dx+py*s.dy)/s.den)):0;
  return (px-u*s.dx)**2+(py-u*s.dy)**2<=s.r*s.r;
 };
 const cache=new Map();
 function witnesses(x,y){
  const key=Math.floor(x/r)+','+Math.floor(y/r);
  if(!cache.has(key))cache.set(key,[...stock.nearbySweeps([x,y])].reverse());
  return cache.get(key);
 }
 let budget=1800;
 function cover(s,t,hw,hh){
  if(--budget<0)return false;
  const [x,y]=point(s,t);
  if(stock.certifies(x,y,Math.hypot(hw,hh)))return true;
  const corners=[point(s-hw,t-hh),point(s+hw,t-hh),point(s-hw,t+hh),point(s+hw,t+hh)];
  if(corners.some(([cx,cy])=>!stock.clear(cx,cy)))return false;
  // Capsules are convex: four enclosed corners certify the closed rectangle.
  if(witnesses(x,y).some(c=>inside(c,x,y)&&corners.every(([cx,cy])=>inside(c,cx,cy))))return true;
  if(Math.max(hw,hh)<.02)return false;
  if(hw>=hh)return cover(s-hw/2,t,hw/2,hh)&&cover(s+hw/2,t,hw/2,hh);
  return cover(s,t-hh/2,hw,hh/2)&&cover(s,t+hh/2,hw,hh/2);
 }
 return cover(length/2,0,length/2,r);
}

export function adaptiveLinkSweepIsClear(stock,from,to,radius){
 const kernel=stock.passageKernel?.(radius,true);
 if(kernel)return !!kernel.stock_link_clear(from[0],from[1],to[0],to[1]);
 return stock.coversAxis(from,to)||
  sweepAlreadyClear(stock,from,to,radius)||
  rectangleProof(stock,from,to,radius);
}

const equal=(a,b)=>a.every((v,i)=>v===b[i]);
const xy=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1]);

// Every event is a destination. A new row represents the original safe-Z transfer.
function originalEvents(r){
 const links=new Set(r.adaptive2d.clearedLinks.map(v=>v.path+','+v.point));
 return r.paths.flatMap((row,i)=>row.map((point,j)=>({
  point,start:j===0,entryZ:r.pathEntryHeights[i],ramp:j>0&&j<=r.pathRampEnds[i],
  link:links.has(i+','+j),feed:r.pathSegmentFeeds[i][j]
 })));
}

export function optimizeAdaptive2DLinks(r,model,machine,fixtures=[]){
 const {p,origin}=r, radius=p.diameter/2;
 const stats={tested:0,direct:0,via:0,kept:0,skipped:0,avoided:0,saved:0};
 const lowest=Math.min(...r.adaptive2d.layers);
 // This experiment is restricted to vertical flat mills whose entire swept
 // height within the physical stock is covered by the cylindrical flutes.
 // Any fixture or unknown setup is retained verbatim.
 if(!machine||model?.cadFaceRanges||model?.dxf||p.areaMode!=='cavity'||r.adaptive2d.geometrySource||r.adaptive2d.regionCount>1||r.adaptive2d.entryMode||
    !Number.isFinite(p.flute)||!Number.isFinite(p.reach)||fixtures.length||r.fixtureFingerprint||r.fixtureReport||p.holderDiameter||p.holderLength||
    p.tool!=='flat'||p.pathControl!=='exact'||p.areaCavities?.length!==1||
    (p.shankDiameter??p.diameter)>p.diameter||
    Math.max(0,p.top)-lowest>Math.min(p.flute,p.reach)||
    r.orientation?.some(angle=>angle!==0))return {result:r,stats};
 const boundary=createCavityGeometry(model,p);
 const protectedModel=createAdaptiveGeometry(model,{...p,allowance:0}).level(lowest-p.allowance+.002);
 const events=originalEvents(r),layers=new Map(),neighbors=new Map();
 const result={...r,paths:[],pathSegmentFeeds:[],pathEntryHeights:[],pathRampEnds:[],
  adaptive2d:{...r.adaptive2d,clearedLinks:[]}};
 const cutFeed=motionFeedValue(p.feed),motion=createLinkMotion(origin,machine);
 const stopped=(a,b,kind)=>motion?motion(a,b,kind,cutFeed):stoppedLinearMotionDuration(toWork(a,origin),toWork(b,origin),kind,
  kind==='rapid'?machine.rapidFeed:cutFeed,machine);
 const rounded=point=>fromWork(toWork(point,origin).map(v=>Number(v.toFixed(3))),origin);
 const append=e=>{
  if(e.start){
   result.paths.push([e.point]);result.pathEntryHeights.push(e.entryZ);
   result.pathRampEnds.push(0);result.pathSegmentFeeds.push([]);return;
  }
  const path=result.paths.length-1,point=result.paths[path].length;
  result.paths[path].push(e.point);
  if(e.ramp)result.pathRampEnds[path]=point;
  if(e.feed!=null)result.pathSegmentFeeds[path][point]=e.feed;
  if(e.link)result.adaptive2d.clearedLinks.push({path,point});
 };
 const acceptCut=(a,b)=>{
  if(a[2]!==b[2]||!r.adaptive2d.layers.includes(b[2]))return;
  const z=b[2];
  if(!layers.has(z)){
   layers.clear();neighbors.clear();
   // The first point is already reached. Start with an empty (zero-radius)
   // seed, not a presumed pilot opening. Add only actual flat-floor sweeps.
   layers.set(z,sweptStock(radius,{center:a.slice(0,2),radius:0},p.areaCavities[0].bounds));
  }
  layers.get(z).accept(a.slice(0,2),b.slice(0,2));
  for(const [at,next] of [[a,b],[b,a]]){
   const key=at.join(',');
   if(!neighbors.has(key))neighbors.set(key,[]);
   const list=neighbors.get(key);
   if(list.length<4&&!list.some(v=>equal(v,next)))list.push(next);
  }
 };
 const checkRoute=(group,from,stock)=>{
  const to=group.at(-1).point,originalRetracts=group.filter(e=>e.start).length;
  let original=0,prev=from;
  for(const e of group){
   if(e.start){
    const up=[prev[0],prev[1],p.safe],across=[e.point[0],e.point[1],p.safe];
    original+=stopped(prev,up,'rapid')+stopped(up,across,'rapid')+stopped(across,e.point,'rapid');
   }else original+=stopped(prev,e.point,'cut');
   prev=e.point;
  }
  const candidates=[],seen=new Set();
  const propose=(...via)=>{
   const points=[...via,to].filter((q,i,all)=>!equal(q,i?all[i-1]:from));
   const key=JSON.stringify(points);
   if(seen.has(key))return;
   seen.add(key);
   const seconds=points.reduce((t,b,i)=>t+stopped(i?points[i-1]:from,b,'cut'),0);
   if(seconds<original-1e-6)candidates.push({points,seconds});
  };
  propose();
  // Existing waypoints preserve obstacles. Transverse probes let a transfer
  // that originally retracted try either side of a small uncleared sliver.
  for(let n=1;n<=5&&group.length>1;n++)propose(group[Math.floor((group.length-1)*n/6)].point);
  const d=xy(from,to);
  if(d>0){
   const mx=(from[0]+to[0])/2,my=(from[1]+to[1])/2;
   for(const offset of [-2,-1,-.5,.5,1,2]){
    const f=radius*offset/d;
    propose(rounded([mx-f*(to[1]-from[1]),my+f*(to[0]-from[0]),to[2]]));
   }
  }
  const outgoing=neighbors.get(from.join(','))??[],incoming=neighbors.get(to.join(','))??[];
  for(const a of outgoing){
   propose(a);
   for(const b of incoming)propose(a,b);
  }
  for(const b of incoming)propose(b);
  candidates.sort((a,b)=>a.seconds-b.seconds);
  const cache=new Map();
  const clear=(a,b)=>{
   const key=a+'>'+b;
   if(cache.has(key))return cache.get(key);
   const x=a.slice(0,2),y=b.slice(0,2);
   const ok=boundary.segmentClearance(a,b)>=radius+p.allowance+.002&&
    protectedModel.segmentClearance(a,b)>=radius+p.allowance+.002&&
    adaptiveLinkSweepIsClear(stock,x,y,radius);
   cache.set(key,ok);return ok;
  };
  for(const route of candidates){
   if(route.points.every((b,i)=>clear(i?route.points[i-1]:from,b))){
    stats[route.points.length>1?'via':'direct']++;
    stats.avoided+=originalRetracts;stats.saved+=original-route.seconds;
    return route.points;
   }
  }
  stats.kept++;return null;
 };
 let i=0;
 while(i<events.length){
  const e=events[i];
  if(i===0||(!e.start&&!e.link)){
   if(i&&!e.start)acceptCut(events[i-1].point,e.point);
   append(e);i++;continue;
  }
  let j=i+1;
  while(j<events.length&&(events[j].start||events[j].link))j++;
  const group=events.slice(i,j),from=events[i-1].point,stock=layers.get(from[2]);
  let route=null;
  if(stock&&j<events.length&&!events[j].ramp&&events[j].point[2]===from[2]&&
     group.every(q=>q.point[2]===from[2]&&(!q.start||q.entryZ===q.point[2])&&(!q.feed||q.feed===p.feed))){
   stats.tested++;route=checkRoute(group,from,stock);
  }else stats.skipped++;
  if(route)for(const point of route)append({point,link:true});
  else for(const old of group)append(old);
  i=j;
 }
 return {result,stats};
}
