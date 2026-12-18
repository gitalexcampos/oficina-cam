import {sweptStock,sweepAlreadyClear} from './adaptive-2d.js';
import {rectangleProof} from './adaptive-2d-links.js';
import {stoppedLinearMotionDuration} from '../../machines/machine-motion.js';
import {toWork,motionFeedValue} from '../engine.js';

const distance=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1]);

// Compare against the nominal retreat, including its final feed descent.
// Hybrid protects the transfer endpoints. G64 uses the same conservative
// budget even when more of the approach will be performed at plunge feed.
function transferTime(a,b,retract,entry,p,origin,machine,motion){
 const highA=[a[0],a[1],retract],highB=[b[0],b[1],retract],lowB=[b[0],b[1],entry];
 const duration=(x,y,kind)=>motion?motion(x,y,kind,motionFeedValue(p.plunge)):stoppedLinearMotionDuration(toWork(x,origin),toWork(y,origin),
  kind,motionFeedValue(p.plunge),machine);
 return duration(a,highA,'rapid')+duration(highA,highB,'rapid')+
  duration(highB,lowB,'rapid')+duration(lowB,b,'plunge');
}

// This index contains only complete horizontal rows that have already been
// emitted at this exact Z. The planner's live stock may already include the
// whole NEXT row, so it cannot certify the transfer to its start.
export function createHybridLinks({bounds,radius,z,p,origin,snap,safeModel,linkTiming,retractHeight,linkSegments,stats}){
 const prior=sweptStock(radius,{stockBounds:bounds},bounds);
 let previous=null;
 // The selection-grid guard adds half the probe interval at the two ends.
 // Split only its proof, never the emitted G1 or the swept-stock test.
 function modelClear(a,b,depth=0){
  if(safeModel([a,b]))return true;
  if(depth>=14||distance(a,b)<.002)return false;
  const mid=[(a[0]+b[0])/2,(a[1]+b[1])/2,z];
  return modelClear(a,mid,depth+1)&&modelClear(mid,b,depth+1);
 }
 function route(from,to,budget){
  const a=from.slice(0,2),b=to.slice(0,2),span=distance(a,b);
  if(!span||span>8*radius||linkTiming.lowerBound(span)>=budget)return null;
  const choices=[];
  function propose(...via){
   let seconds=0,last=a;
   const points=[];
   for(const point of [...via,b]){
    if(distance(last,point)<1e-8)continue;
    seconds+=linkTiming.cut(last,point);
    if(seconds>=budget-1e-6)return;
    points.push(point);last=point;
   }
   choices.push({seconds,points});
  }
  propose();
  // Back up along the incoming track, or approach the target through a
  // previously swept neighbor. Never infer a shortcut from mere proximity.
  const neighbors=point=>{
   const points=[];
   for(const sweep of prior.nearbySweeps(point)){
    const start=sweep.a,end=[sweep.a[0]+sweep.dx,sweep.a[1]+sweep.dy];
    if(distance(point,start)<1e-8)points.push(end.map(snap));
    else if(distance(point,end)<1e-8)points.push(start.slice(0,2));
    if(points.length>=4)break;
   }
   return points;
  };
  const out=neighbors(a),into=neighbors(b);
  for(const x of out){
   propose(x);
   for(const y of into)propose(x,y);
  }
  for(const y of into)propose(y);
  // A shallow dogleg into the cleared side can bypass a chord through a
  // residual sliver. Both legs and the entire intermediate disk need proof.
  const middle=[(a[0]+b[0])/2,(a[1]+b[1])/2];
  for(const fraction of [.0625,.15,.35,.65,1,1.5]){
   for(const side of [-1,1]){
    const offset=side*fraction*radius/span;
    propose([middle[0]-(b[1]-a[1])*offset,middle[1]+(b[0]-a[0])*offset].map(snap));
   }
  }
  choices.sort((x,y)=>x.seconds-y.seconds);
  const disks=new Map(),edges=new Map();
  const proofStock={...prior,coversAxis(x,y){
   if(prior.coversAxis(x,y))return true;
   if(x!==y)return false;
   if(!disks.has(x))disks.set(x,sweepAlreadyClear(prior,x,x,radius));
   return disks.get(x);
  }};
  const certified=(x,y)=>{
   const key=x+'>'+y;
   if(!edges.has(key)){
    const clear=prior.coversAxis(x,y)||rectangleProof(proofStock,x,y,radius);
    edges.set(key,clear&&modelClear([...x,z],[...y,z]));
   }
   return edges.get(key);
  };
  return choices.find(({points})=>points.every((point,i)=>certified(i?points[i-1]:a,point)));
 }

 return function connect(row,entryHeight,rampEnd){
  let output=row;
  const first=row[0];
  if(!rampEnd&&previous&&previous[2]===z&&first[2]===z&&distance(previous,first)>1e-8){
   const entry=Math.max(z,Math.min(p.safe,entryHeight));
   const retract=retractHeight(previous,first,entry);
   const budget=transferTime(previous,first,retract,entry,p,origin,linkTiming.machine,linkTiming.motion);
   const path=route(previous,first,budget);
   if(path){
    const destinations=path.points.map(point=>[...point,z]);
    for(const point of destinations)linkSegments.add(point);
    // Identity labels refer to destinations only. A repeated first point
    // must not inherit a link label from the preceding row.
    output=[previous.slice(),...destinations,...row.slice(1)];
    stats.avoidedRetracts++;
    stats.linkSecondsSaved+=budget-path.seconds;
   }
  }
  for(let i=1;i<row.length;i++){
   if(row[i-1][2]===z&&row[i][2]===z)prior.accept(row[i-1].slice(0,2),row[i].slice(0,2));
  }
  previous=row.at(-1);
  return output;
 };
}
