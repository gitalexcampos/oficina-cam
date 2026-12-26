import {componentGeometry,simulationFixtureProbe} from '../safety/fixtures.js';
import {simulationStockClearance} from '../safety/simulation-stock-clearance.js';
import {withMachineHolder} from '../machines/machine-tool.js';
import {holeCenters} from '../application/plate-target.js';

const maxContacts=256,axes=['X','Y','Z'];
const near=(x,y)=>Math.abs(x-y)<1e-7;

// A retract reference supplies a span, never an absolute XYZ work offset.
// Track extrema across the tool change as well as within each operation.
export function plateChecks(program,{machine,fixtures,support,tools},grid){
 const checks=[],contacts=[],pending=new Set(['DESIGN_TOLERANCE_UNKNOWN','GRID_UNCERTAINTY','MACHINE_ZERO',
  'MACHINE_ENVELOPE','SPINDLE_RANGE','TOOL_CHANGE_MOTION','INITIAL_APPROACH','FINAL_RETURN','CONTROLLER_MOTION']);
 const ref=machine.retractReference,limits=[ref?.parkXY,ref?.parkXY,ref];
 const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
 if(!ref?.parkXY)pending.add('MACHINE_TRAVEL');
 if(!machine.toolChangeSeconds)pending.add('TOOL_CHANGE_TIME');
 const probes=fixtures.map(f=>simulationFixtureProbe([f],0));
 if(!probes.length)pending.add('FIXTURE_REVIEW');
 const bounds=support?.bounds;
 const mounted=support?.confirmed===true&&near(support.top,-10)&&Number.isFinite(support.maxPenetration)&&support.maxPenetration>0&&
  bounds?.length===4&&bounds.every(Number.isFinite)&&bounds[0]<bounds[2]&&bounds[1]<bounds[3];
 if(!mounted)pending.add('SUPPORT_REQUIRED');
 let contactCount=0;
 const operations=program.operations.map(({id,result,toolNumber})=>{
  const p=withMachineHolder(result.p,machine),{components,missing}=componentGeometry(p);
  const measured=tools?.find(t=>t.toolNumber===toolNumber&&t.measured===true);
  if(!measured||!p.holderDiameter||measured.holderDiameter!==p.holderDiameter||measured.holderLength!==p.holderLength)
   pending.add('HOLDER_UNVERIFIED');
  if(p.reach>p.flute&&(!measured||!p.shankDiameter||measured.shankDiameter!==p.shankDiameter))pending.add('SHANK_UNVERIFIED');
  const [cutter,...other]=components;
  const check={operationId:id,segments:0,rapidSegments:0,contactCount:0,clearanceMm:null,clearanceWitness:null,
   supportMarginMm:null,supportSegmentIndex:null,missing,
   components:components.map(c=>c.name),fixtures:probes.length,support:Boolean(mounted),travelAxes:axes.filter((_,i)=>limits[i]),
   status:'incomplete'};
  for(const name of missing)pending.add('MISSING_'+name.toUpperCase());
  checks.push(check);
  const blocked=p.flute<(id===1?4:10);
  if(blocked)pending.add('CUTTING_LENGTH');
  return {p,cutter,other,components,check,blocked};
 });

 function inspect(s,index){
  const {operationIndex,a,b,kind,arc}=s,{cutter,components,other,check}=operations[operationIndex];
  check.segments++;
  const rapid=kind==='rapid';
  if(rapid)check.rapidSegments++;
  function contact(type,component,obstacle,t=0,clearanceMm=0,limitMm=0,obstacleIndex=null,conservative=false){
   check.contactCount++;contactCount++;
   pending.add('CONTACTS');
   if(contacts.length>=maxContacts){pending.add('CONTACTS_TRUNCATED');return;}
   contacts.push({operationId:check.operationId,segmentIndex:index,pathIndex:s.pathIndex,type,component,obstacle,obstacleIndex,
    kind,transfer:s.motionGeometry?.commandId==='connector',position:a.map((v,i)=>v+t*(b[i]-v)),
    clearanceMm,limitMm,conservative});
  }
  for(let i=0;i<3;i++){
   const axis=axes[i],limit=limits[i];
   if(!limit)continue;
   const span=limit['max'+axis]-limit['min'+axis];
   for(const x of [a[i],b[i]]){
    if(x>=lo[i]&&x<=hi[i])continue;
    lo[i]=Math.min(lo[i],x);hi[i]=Math.max(hi[i],x);
    if(hi[i]-lo[i]>span+1e-8){
     contact('travel','cutter','machine-'+axis,x===a[i]?0:1,span-(hi[i]-lo[i]),span);
    }
   }
  }
  // Check all available bodies before removal. Splitting the probes prevents
  // an early holder or fixture contact from hiding another body or the rest
  // of the stream. Stock contacts are against the evolving material.
  if(rapid){
   const hit=simulationStockClearance(grid.stock,[cutter],a,b,0,{rapid:true});
   if(hit)contact('rapid-stock','cutter','stock',hit.fraction);
  }
  const part=simulationStockClearance(grid.target,[cutter],a,b,0,{rapid:true});
  if(part)contact('part','cutter','part',part.fraction);
  for(const c of other){
   // The evolving stock lies entirely below its original top. This is a
   // lower bound for the available non-cutting bodies, not a machine gap.
   const point=a[2]<b[2]?a:b,gap=Math.max(0,point[2]+c.low-grid.stock.top);
   if(gap<(check.clearanceMm??Infinity)){
    check.clearanceMm=gap;
    check.clearanceWitness={component:c.name,obstacle:'stock',basis:'top-plane-lower-bound',segmentIndex:index,position:point.slice()};
   }
   const hit=simulationStockClearance(grid.stock,rapid?[c]:[cutter,c],a,b,0);
   if(hit)contact('stock',c.name,'stock',hit.fraction);
  }
  for(const c of components){
   for(let i=0;i<probes.length;i++){
    const hit=probes[i]([c],a,b,arc,kind);
    if(hit)contact('fixture',c.name,'fixture',hit.fraction,hit.conservative?null:0,fixtures[i].clearance,i,!!hit.conservative);
   }
   if(!mounted)continue;
   const z=Math.min(a[2],b[2])+c.low,depth=support.top-z;
   if(depth<=1e-7)continue;
   const axial=near(a[0],b[0])&&near(a[1],b[1]);
   const allowed=operationIndex===1&&c===cutter&&axial&&(!rapid||b[2]>=a[2])&&
    holeCenters.some(([x,y])=>near(x,a[0])&&near(y,a[1]))&&
    Math.min(a[0]-bounds[0],bounds[2]-a[0],a[1]-bounds[1],bounds[3]-a[1])>=c.radius;
   const limit=allowed?support.maxPenetration:0;
   if(limit-depth<(check.supportMarginMm??Infinity)){
    check.supportMarginMm=limit-depth;check.supportSegmentIndex=index;
   }
   if(depth>limit+1e-7)contact('support',c.name,'support',a[2]<b[2]?0:1,limit-depth,limit,null,!axial);
  }
 }
 return {inspect,checks,contacts,pending,unreachable:operations.map(o=>o.blocked),count:()=>contactCount};
}
