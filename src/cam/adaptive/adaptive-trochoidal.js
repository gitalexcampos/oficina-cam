// One clockwise revolution with a translating centre. The entry orbit fixes
// the phase, so a branch can start at an actual endpoint of an earlier turn.
const tau=2*Math.PI;
const directions=Array.from({length:32},(_,i)=>[Math.cos(i*tau/32),Math.sin(i*tau/32)]);
const length=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);

// A speculative turn can use the preceding chords of that turn, but no
// future material. A failed turn leaves both the stock and the ledger intact.
function proveTurn(points,radius,stock,safe,check,memo){
 for(let i=1;i<points.length;i++)if(!safe(points[i-1],points[i]))return false;
 const previous=memo?.turn(points);
 // Only a fully proved turn is reusable. A failed check still contributes
 // to the rejection budget, and the endpoints alone never identify a turn.
 if(previous?.ring?.length===points.length&&
    points.every((p,i)=>Object.is(p[0],previous.ring[i][0])&&Object.is(p[1],previous.ring[i][1])))return true;
 const kernel=stock.radius===radius?stock.kernel:null;
 if(kernel)kernel.trial_reset();
 const edges=kernel?null:[];
 const trial={checkCut:kernel?stock.checkCut:null,radius,tentative:true,certifies(x,y,margin){
  if(stock.certifies(x,y,margin))return true;
  if(kernel)return !!kernel.trial_contains(x,y,margin);
  if(margin>radius)return false;
  for(let i=edges.length-1;i>=0;i--){
   const {a,dx,dy,q}=edges[i],u=x-a[0],v=y-a[1];
   const t=Math.max(0,Math.min(1,(dx*u+dy*v)/q));
   if((u-t*dx)**2+(v-t*dy)**2<=(radius-margin)**2)return true;
  }
  return false;
 }};
 for(let i=1;i<points.length;i++){
  const a=points[i-1],b=points[i],dx=b[0]-a[0],dy=b[1]-a[1],q=dx*dx+dy*dy;
  if(q<1e-12||!check(trial,a,b))return false;
  if(kernel)kernel.trial_append(a[0],a[1],b[0],b[1]);
  else edges.push({a,dx,dy,q});
 }
 if(previous)previous.ring=points;
 return true;
}

export function trochoidalPasses({automatic,center,ring,stock,radius,orbit,radialEngagement,
 clearance,room,safe,check,snap,certifiedAir,accept,finish,complete,stats,memo}){
 const n=ring.length,reach=radius+orbit;
 // Intersect two consecutive orbit envelopes for a first pitch estimate.
 // The independent load test below decides every actual rounded chord.
 const x=radius-radialEngagement;
 const pitch=(automatic ? .54 : .56)*(Math.sqrt(x*x+orbit*(2*radius+orbit))-x-orbit);
 if(pitch<.003||n>1024)return;
 const stride=radius*.5,side=radius*2.2,flank=automatic ? .45 : .58;
 const offset=(a,d,s)=>[a[0]+s*d[0],a[1]+s*d[1]];
 const roots=[{center,start:ring[0],tried:new Set()}];
 const phase=ring.map((_,i)=>[orbit*Math.cos(tau*i/n),-orbit*Math.sin(tau*i/n)]);
 let budget=60000,probes=0;
 // Only use these samples to rank directions. Final clearance also includes
 // the holder, previous Z layer and complete swept footprint of every chord.
 function choose(){
  let best=null;
  for(const root of roots)for(const d of directions){
   if(root.tried.has(d))continue;
   const normal=[-d[1],d[0]];
   let first=0,last=0,narrow=0,score=0,run=0;
   for(let j=1;j<=256;j++){
    if(++probes>160000)return best;
    const a=offset(root.center,d,j*stride);
    if(room(...a)<clearance+orbit+.001)break;
    const tip=offset(a,d,reach-.002);
    // Reject rays that only graze a sliver on the leading edge. A full
    // revolution is wasteful there compared with the adaptive boundary pass.
    const shoulder=offset(a,d,reach*Math.sqrt(1-flank*flank)-.002);
    if(stock.clear(...tip)||stock.clear(...offset(shoulder,normal,flank*reach))&&
       stock.clear(...offset(shoulder,normal,-flank*reach))){
     if(first)break;
     continue;
    }
    if(!first)first=j;
    const channel=automatic&&[-side,side].every(s=>room(...offset(a,normal,s))<clearance);
    run=channel?run+1:0;narrow=Math.max(narrow,run);
    score+=1+Number(channel)*2;
    last=j;
   }
   // Require sustained confinement on both sides, not a lone wall.
   if(!first||last-first<2||automatic&&(narrow<3||narrow<.42*(last-first+1)))continue;
   score/=(1+.08*(first-1));
   if(!best||score>best.score)best={root,d,first,last,score};
  }
  return best;
 }
 for(let attempt=0;attempt<48&&budget>=n&&!complete();attempt++){
  const lane=choose();
  if(!lane)break;
  const {root,d,first,last}=lane;
  root.tried.add(d);
  // Where the adaptive opening already cleared the start of a corridor,
  // advance the starting station only over a proved empty landing disk.
  let skip=(first-1)*stride,start=root.start;
  for(;skip>0;skip-=stride){
   const point=offset(root.start,d,skip).map(snap);
   if(safe(point,point)&&certifiedAir(stock,point,point)){start=point;break;}
  }
  const path=[start];
  let distance=skip,lastRoot=skip,cycles=0,station=root.center;
  while(distance<last*stride&&budget>=n&&!complete()){
   let next=null,points;
   for(const factor of [1,.75,.5]){
    if(budget<n)break;
    budget-=n;
    const advance=pitch*factor;
    points=[path.at(-1)];
    for(let j=1;j<=n;j++){
     const a=offset(root.center,d,distance+advance*j/n),v=phase[j%n];
     points.push([snap(a[0]+v[0],0),snap(a[1]+v[1],1)]);
    }
    if(proveTurn(points,radius,stock,safe,check,memo)){next=advance;break;}
   }
   if(!next)break;
   for(let j=1;j<=n;j++){
    const a=points[j-1],b=points[j],v=phase[j%n];
    accept(a,b,j,n,cycles);
    path.push(b);
    stats[v[0]*d[0]+v[1]*d[1]>=0?'cutLength':'returnLength']+=length(a,b);
   }
   distance+=next;cycles++;stats.cycles++;stats.advance+=next;
   station=offset(root.center,d,distance);
   if(distance-lastRoot>=1.8*radius&&roots.length<40){
    roots.push({center:station,start:path.at(-1),tried:new Set()});lastRoot=distance;
   }
  }
  if(cycles){
   if(distance-lastRoot>radius*.5&&roots.length<40)roots.push({center:station,start:path.at(-1),tried:new Set()});
   finish(path);stats.lanes++;
  }
 }
 if(budget<n||probes>=160000)stats.bounded=true;
}
