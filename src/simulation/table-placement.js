// @ts-check
import {stockMargins} from '../geometry/stock.js';

// Coordinates are signed offsets of the stock centre from the selected surface centre.
// Transform vectors, not the work zero. This is the same frame as router() in machine-motion-view.
export function tableFootprint({size,p,origin,toWork,fixtures=[]}){
 const [mx,my]=stockMargins(p);
 const [w,d]=size;
 const center=toWork([w/2,d/2,0],origin);
 const project=v=>toWork(v,origin).slice(0,2).map((n,i)=>n-center[i]);
 const outline=[[-mx,-my],[w+mx,-my],[w+mx,d+my],[-mx,d+my]].map(([x,y])=>project([x,y,0]));
 const half=i=>Math.max(...outline.map(q=>Math.abs(q[i])));
 const clamps=fixtures.map(triangles=>hull(triangles.flatMap(t=>[0,3,6].map(i=>project(t.slice(i,i+3))))));
 if(![...outline,...clamps.flat()].flat().every(Number.isFinite)||!(half(0)>0&&half(1)>0))throw Error('plane');
 return {outline,clamps,width:half(0)*2,depth:half(1)*2};
}

// The small plan view shows the outer span of each fixture. The simulator still uses its exact triangles.
function hull(points){
 const sorted=points.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
 function edge(list){
  const line=[];
  for(const p of list){
   while(line.length>1){
    const a=line.at(-2),b=line.at(-1);
    if((b[0]-a[0])*(p[1]-a[1])>(b[1]-a[1])*(p[0]-a[0]))break;
    line.pop();
   }
   line.push(p);
  }
  line.pop();
  return line;
 }
 return [...edge(sorted),...edge(sorted.reverse())];
}

export function tableSpace(surface,footprint){
 const round=n=>Math.abs(n)<.00001?0:n;
 return {x:round((surface.width-footprint.width)/2),y:round((surface.depth-footprint.depth)/2)};
}

export function placementIssue({x,y,board,support=0},space){
 if(![x,y,board,support].every(Number.isFinite)||support<0||support>1000000||board<0||board>1000000)return 'invalid';
 if(space.x<0||space.y<0)return 'oversize';
 if(Math.abs(x)>space.x+.00001||Math.abs(y)>space.y+.00001)return 'outside';
 return '';
}

export function placeOnTable(surface,footprint,id,revision,requested){
 const space=tableSpace(surface,footprint);
 const stale=requested&&(requested.machineId!==id||requested.revision!==revision);
 const neutral={machineId:id,revision,x:0,y:0,board:0};
 const selection=stale||!requested?neutral:requested;
 const issue=placementIssue(selection,space)||(stale?'stale':'');
 // A stock resize can invalidate XY without changing the thickness of the plate.
 const centered=issue==='outside'||issue==='oversize';
 const value=centered?{...selection,x:0,y:0}:issue?neutral:selection;
 const overhang=footprint.clamps.some(poly=>poly.some(([x,y])=>
  Math.abs(x+value.x)>surface.width/2+.00001||Math.abs(y+value.y)>surface.depth/2+.00001));
 return {value,space,issue,overhang};
}
