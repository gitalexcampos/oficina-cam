import {componentGeometry,simulationFixtureProbe} from './fixtures.js';
import {simulationStockClearance} from './simulation-stock-clearance.js';
import {simulationToolBounds} from '../simulation/simulation-tool-view.js';

// This is a playback monitor. It never changes an operation, an NC move or the
// independent export checks. Each sweep is tested BEFORE clearing its material.
export function monitorSimulation(sim,machine,fixtures=[],margin=1){
 const tools=new WeakMap(),stock=sim.stock;
 const fixture=fixtures.length&&!sim.indexed?simulationFixtureProbe(fixtures,margin):null;
 const rotaryProbe=sim.makeRotaryProbe?.();
 const sign=sim.config?.reverse?-Math.PI/180:Math.PI/180;
 const missingHardware=sim.indexed?['chuck','jaws'].filter(k=>!machine.rotaryA?.[k]):[];
 function tool(p){
  let entry=tools.get(p);
  if(!entry){
   // An absent machine holder must never be replaced by a stale tool preset.
   const mounted={...p,holderLength:machine.holderLength??null,holderDiameter:machine.holderDiameter??null};
   const geometry=componentGeometry(mounted);
   entry={mounted,components:geometry.components,missing:[...geometry.missing,...missingHardware],bounds:simulationToolBounds(mounted)};
   tools.set(p,entry);
  }
  return entry;
 }
 const bounds={height:0,radius:0,top:0};
 function include(p){
  const {height,radius}=tool(p).bounds;
  bounds.height=Math.max(bounds.height,height);
  bounds.radius=Math.max(bounds.radius,radius);
  bounds.top=Math.max(bounds.top,(p.safe??0)+height);
 }
 if(sim.indexed)for(const group of sim.plan.groups)for(const e of group.program.operations)include(e.result.p);
 else if(sim.result.operations)for(const e of sim.result.operations)include(e.result.p);
 else include(sim.result.p);
 let acknowledged=null;
 // Constant-time rejection for intervals above the stock and between the
 // jaws and centre. Never skip over an active contact or a clearance limit.
 const axis=machine.rotaryA,hw=axis&&(axis.chuck||axis.jaws||axis.tailstock);
 const left=axis?.side==='x-',grip=axis?.jaws?.depth??0;
 const half=sim.config?.length/2,radial=sim.config?.width/2;
 const lowX=-half+(left?grip:0),highX=half-(left?0:grip);
 const padding=(axis?.safetyMargin??0)+margin+.002;
 const jaws=axis?.jaws;
 const hardwareTop=Math.max((axis?.chuck?.diameter??0)/2,(axis?.tailstock?.diameter??0)/2,(axis?.tailstock?.tipDiameter??0)/2,
  jaws?Math.hypot(jaws.gripDiameter/2+jaws.height,jaws.width/2):0);
 const monitor={tool,bounds,margin,paused:false,event:null,
  reset(){this.event=null;this.paused=false;acknowledged=null;this.recent=null;},
  // Hold a brief approach long enough to see it at accelerated playback.
  // The latch is visual only. Collision decisions always use current geometry.
  beginFrame(){this.recent=null;},
  clear(){this.event=null;acknowledged=null;},
  clearCylinder(p,m){
   const {a,b,kind}=m;
   if(kind!=='cut'&&kind!=='plunge')return false;
   if(Math.min(a[2],b[2])+p.flute<=radial+margin)return false;
   if(!hw)return true;
   const z=Math.min(a[2],b[2]),x0=Math.min(a[0],b[0]),x1=Math.max(a[0],b[0]);
   for(const c of tool(p).components){
    if(z+c.low>hardwareTop+padding)continue;
    const pad=c.radius+padding;
    if(x0<=lowX+pad||x1>=highX-pad)return false;
   }
   return true;
  },
  resume(){if(this.paused){acknowledged=this.event;this.paused=false;}},
  check(p,a,b,kind,first=0,last=0,origin=null,field=null,arc=false){
   if(this.paused)return 0;
   const {components,mounted}=tool(p);
   let hit=fixture?.(components,a,b,arc,kind);
   if(rotaryProbe){
    const from=sim.cylindrical?a:a.map((x,i)=>x-origin[i]);
    const to=sim.cylindrical?b:b.map((x,i)=>x-origin[i]);
    const h=rotaryProbe(mounted,from,to,first,last,kind,margin,arc);
    if(h)hit={...h,component:h.tool,obstacle:h.part,collision:h.kind==='collision'};
   }
   const material=simulationStockClearance(stock,components,a,b,margin,sim.indexed?
    {origin,rotation:first*sign,endRotation:last*sign,config:sim.config,field,rapid:kind==='rapid'||kind==='index'}:
    {rapid:kind==='rapid'});
   if(material&&(!hit||material.collision&&(!hit.collision||material.fraction<hit.fraction)))hit=material;
   const same=acknowledged&&hit?.collision&&hit.fraction*Math.max(Math.abs(first-last),
    Math.abs(a[0]-b[0]),Math.abs(a[1]-b[1]),Math.abs(a[2]-b[2]))<=.001&&hit.component===acknowledged.component&&hit.obstacle===acknowledged.obstacle&&
    hit.id===acknowledged.id&&hit.jaw===acknowledged.jaw&&p===acknowledged.toolParameters;
   if(!same)acknowledged=null;
   this.event=hit||null;
   if(hit&&!hit.collision)this.recent=hit;
   if(hit?.collision&&!same){
    hit.toolParameters=p;
    this.paused=true;
    return Math.max(0,Math.min(1,hit.fraction??0));
   }
   return 1;
  }
 };
 sim.safety=monitor;
 return monitor;
}
