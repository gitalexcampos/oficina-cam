import {leadTransition} from './lead-motion.js';
import {leadErrors} from './options.js';
import {leadMarkerPair} from './selection.js';
import {sweptStock} from '../adaptive/adaptive-2d.js';
import {adaptiveLinkSweepIsClear} from '../adaptive/adaptive-2d-links.js';

const active=s=>s.radius||s.length||s.vertical;
const leadLimits={
 engagement:{
  noRoom:'A ligação do Adaptativo 2D não cabe na área livre. Reduza a tangente ou os raios, altere o lado do arco ou desative a personalização.',
  high:'A aproximação do Adaptativo 2D excede o Z seguro. Reduza o raio vertical ou aumente a altura de segurança.'
 },
 trochoidal:{
  noRoom:'A ligação do Trocoidal não cabe na área livre. Reduza a tangente ou os raios, altere o lado do arco ou desative a personalização.',
  high:'A aproximação do Trocoidal excede o Z seguro. Reduza o raio vertical ou aumente a altura de segurança.'
 },
 auto:{
  noRoom:'A ligação do modo automático não cabe na área livre. Reduza a tangente ou os raios, altere o lado do arco ou desative a personalização.',
  high:'A aproximação do modo automático excede o Z seguro. Reduza o raio vertical ou aumente a altura de segurança.'
 }
};

// Construct an empty stock index for this pocket only. Use the actual level's
// horizontal sweeps, including the final helix lap, never the descending turns,
// projected profile, or a shortcut from one row to the next. Around blended
// vertices credit only the guaranteed inset of the swept cutter.
function clearedLevel(result,count,bounds){
 const {p,paths,pathExactStops,pathRampEnds,adaptive2d}=result;
 const stock=sweptStock(p.diameter/2,{stockBounds:bounds},bounds);
 const z=adaptive2d.layers[0];
 for(let i=0;i<count;i++){
  const row=paths[i],stops=pathExactStops&&!pathRampEnds[i]?new Set(pathExactStops[i]):null;
  const blended=j=>stops&&j>0&&j<row.length-1&&!stops.has(j);
  for(let j=1;j<row.length;j++){
   const a=row[j-1],b=row[j];
   if(a[2]!==z||b[2]!==z)continue;
   if(blended(j-1)||blended(j)){
    stock.acceptInset(a,b,adaptive2d.hybrid.deviation);
    if(!blended(j-1))stock.accept(a,a);
    if(!blended(j))stock.accept(b,b);
   }
   else stock.accept(a,b);
  }
 }
 return stock;
}

// At the last wall contact a whole-disk test may be inconclusive: the
// trailing side touches untouched material exactly. With a proven initial
// disk, every new point enters the sweep through the forward semicircle.
// Bound entire patches of that moving arc by disks, never just test samples.
export function adaptiveDepartureClear(stock,a,b,radius){
 if(!stock.coversAxis(a,a))return false;
 const dx=b[0]-a[0],dy=b[1]-a[1],length=Math.hypot(dx,dy);
 if(!length)return true;
 let budget=4096;
 function covered(t,dt,angle,half){
  if(--budget<0)return false;
  const x=a[0]+t*dx+radius*Math.cos(angle),y=a[1]+t*dy+radius*Math.sin(angle);
  const linear=dt*length,angular=2*radius*Math.sin(half/2);
  if(stock.certifies(x,y,linear+angular+1e-9))return true;
  if(!stock.clear(x,y)||linear+angular<.001)return false;
  if(linear>angular)return covered(t-dt/2,dt/2,angle,half)&&covered(t+dt/2,dt/2,angle,half);
  return covered(t,dt,angle-half/2,half/2)&&covered(t,dt,angle+half/2,half/2);
 }
 return covered(.5,.5,Math.atan2(dy,dx),Math.PI/2);
}

// Every full depth repeats the first layer in XY. The shortened bottom ramp
// is clipped to its floor and still includes that entire planar sweep.
// Validate the lead geometry once, after choosing the unmodified cut layout.
export function addAdaptiveLeads(result,bounds,safeModel){
 const {p,paths,origin,adaptive2d:stats}=result;
 // The selected strategy can be pure adaptive even in automatic mode.
 // Keep diagnostics tied to the strategy the operator is editing.
 const {noRoom,high}=leadLimits[p.adaptive2dStrategy];
 const {layers}=stats, count=paths.length/layers.length;
 if(!Number.isInteger(count)||!count||!result.pathRampEnds[0])throw Error(noRoom);
 const first=paths[0],last=paths[count-1],tip=last.at(-1);
 const incoming=p.leads.in,outgoing=p.leads.match?incoming:p.leads.out;
 const sides=s=>s.side==='auto'?['right','left']:[s.side];
 const stock=active(outgoing)||active(incoming)&&layers.length>1?clearedLevel(result,count,bounds):null;
 const snap=point=>point.map((v,i)=>origin.position[i]+Number((v-origin.position[i]).toFixed(3)));
 const clear=(a,b)=>adaptiveLinkSweepIsClear(stock,a,b,p.diameter/2)||adaptiveDepartureClear(stock,a,b,p.diameter/2);
 const fits=(row,checkStock)=>{
  if(!safeModel(row))return false;
  if(checkStock)for(let j=1;j<row.length;j++)if(!clear(row[j-1],row[j]))return false;
  return true;
 };
 function transition(row,entering,side){
  try{
   // Validate the actual rounded G1 chords below, including the connector.
   const points=leadTransition(p,row,entering,side,()=>true).map(snap);
   const unique=points.filter((a,i)=>!i||a.some((v,k)=>v!==points[i-1][k]));
   return unique.length>1?unique:null;
  }catch(e){
   if(e.message!==leadErrors.unsafe)throw e;
   if(entering)throw Error(high);
   return null;
  }
 }
 function approach(){
  if(!active(incoming))return null;
  for(const side of sides(incoming)){
   const row=transition(first,true,side);
   if(!row)continue;
   // Run into the first chord from above with the programmed helix slope.
   // Keep the vertical fillet intact by lifting it as a unit. The actual
   // helix, its starting Z and the feed on every descending chord stay fixed.
   const slope=Math.tan((p.adaptive2dRampAngle??4)*Math.PI/180);
   let lift=0;
   for(let i=row.length-2;i>=0;i--){
    const a=row[i],b=row[i+1];
    // Round each air chord down like the helix so quantization never
    // creates a steeper approach. The extra stand-off is at most 0.2 mm.
    if(a[2]===row.at(-1)[2])
     lift=Math.min(200,lift+Math.floor(Math.hypot(a[0]-b[0],a[1]-b[1])*slope*1000));
    a[2]+=lift/1000;
   }
   if(row[0][2]>p.safe+1e-9)throw Error(high);
   if(fits(row,layers.length>1))return row;
  }
  throw Error(noRoom);
 }
 function departure(){
  if(!active(outgoing))return null;
  // Prefer the final cutting tangent. At a wall or a corner, try a short
  // feed move into already swept stock before beginning the tangent arc.
  const span=Math.min(p.step/2,p.diameter/4);
  for(let i=-1;i<16;i++){
   const angle=i*Math.PI/8;
   const base=i<0?last:[tip,snap([tip[0]+span*Math.cos(angle),tip[1]+span*Math.sin(angle),tip[2]])];
   if(i>=0&&!fits(base,true))continue;
   for(const side of sides(outgoing)){
    const row=transition(base,false,side);
    if(row&&fits(row,true))return i<0?row:[tip,...row];
   }
  }
  throw Error(noRoom);
 }
 const entry=approach(),exit=departure();
 result.leadMarkers=leadMarkerPair({},first[0],tip);
 const extra=Number(!!entry)+Number(!!exit);
 if(!extra)return;
 if(paths.reduce((n,row)=>n+row.length,0)+layers.length*((entry?.length??0)+(exit?.length??0))>2000000)
  throw Error('Too many Adaptive 2D layers.');
 const fields=['paths','pathFeeds','pathSegmentFeeds','pathContinuations','pathEntryHeights','pathRampEnds'];
 if(result.pathExactStops)fields.push('pathExactStops');
 const updated=Object.fromEntries(fields.map(key=>[key,[]]));
 function append(template,join,entering){
  const anchor=entering?template.at(-1):template[0];
  const row=template.map(([x,y,z])=>[x,y,join[2]+(z-anchor[2])]);
  row[entering?row.length-1:0]=join;
  if(row.some(pt=>pt[2]>p.safe+1e-9))throw Error(high);
  const feed=entering?p.plunge:p.feed;
  updated.paths.push(row);
  updated.pathFeeds.push(feed);
  updated.pathSegmentFeeds.push(new Array(row.length).fill(feed));
  updated.pathContinuations.push(!entering);
  // Always rapid to an approach plane above the blank, even on a deep pass.
  updated.pathEntryHeights.push(entering?Math.min(p.safe,template[0][2]+.5):p.safe);
  updated.pathRampEnds.push(entering?row.length-1:0);
  if(updated.pathExactStops){
   // Protect the new moves. Do not change the certified turns in the cuts.
   const stops=entering?[]:Array.from({length:row.length-2},(_,i)=>i+1);
   updated.pathExactStops.push(stops);
   stats.hybrid.exact+=stops.length;
  }
 }
 for(let start=0;start<paths.length;start+=count){
  if(entry)append(entry,paths[start][0],true);
  for(let i=start;i<start+count;i++){
   for(const key of fields)updated[key].push(result[key][i]);
   if(entry&&i===start)updated.pathContinuations[updated.paths.length-1]=true;
  }
  if(exit)append(exit,paths[start+count-1].at(-1),false);
 }
 for(const pair of result.hybridLinks??[])pair[0]+=Math.floor(pair[0]/count)*extra+Number(!!entry);
 Object.assign(result,updated);
}
