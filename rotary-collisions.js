const {drillPointLength,drillKindLabel,hasSpecialDrillProfile,validateDrillGeometry,drillCuttingProfile}=(()=>{
// All axial measurements start at the lowest physical point of the drill.
// A combined center drill's pilot projection includes its own conical point.
function drillPointLength(diameter,angle){
 if(!Number.isFinite(diameter)||diameter<=0)throw Error('Informe o diâmetro da broca.');
 if(!Number.isFinite(angle)||angle<.1||angle>180)throw Error('Ângulo total da ponta da broca inválido (0,1° a 180°).');
 return angle===180?0:diameter/2/Math.tan(angle*Math.PI/360);
}

function drillKindLabel(p){
 switch(p.drillKind){
  case 'center':return 'Broca de centro';
  case 'countersink':return 'Escareador';
  case 'reamer':return 'Alargador';
  case 'boring':return 'Ferramenta de mandrilar';
  default:return 'Broca';
 }
}

// Only a conventional drill can use the single-cone Wasm representation.
function hasSpecialDrillProfile(p){
 return p?.tool==='drill'&&(p.drillKind??'twist')!=='twist';
}

function drillDimensions(p){
 const kind=p.drillKind??'twist',diameter=p.diameter;
 if(!['twist','center','countersink','reamer','boring'].includes(kind))throw Error('Tipo de ferramenta de furação inválido.');
 if(!Number.isFinite(diameter)||diameter<=0)throw Error('Informe o diâmetro da broca.');
 if(kind==='boring')return {pointLength:0};
 const tip=kind==='twist'?0:p.drillTipDiameter??0;
 if(!Number.isFinite(tip)||tip<0||tip>=diameter||(kind==='reamer'&&tip===0))throw Error('Informe o diâmetro de entrada ou piloto, menor que o diâmetro da ferramenta.');
 const cone=drillPointLength(diameter-tip,p.drillAngle);
 let pilot=0,pilotPoint=0;
 if(kind==='center'&&tip>0){
  pilot=p.drillPilotLength;
  const angle=p.drillPilotAngle;
  if(!Number.isFinite(pilot)||pilot<=0||!Number.isFinite(angle)||angle<.1||angle>180||pilot+1e-9<drillPointLength(tip,angle))throw Error('Confira o comprimento e o ângulo da ponta piloto da broca de centro.');
  pilotPoint=Math.min(pilot,drillPointLength(tip,angle));
 }
 return {pointLength:pilot+cone,pilot,pilotPoint,tipRadius:tip/2};
}

function validateDrillGeometry(p){
 const {pointLength}=drillDimensions(p);
 if(!Number.isFinite(pointLength)||!Number.isFinite(p.flute)||p.flute<=0||pointLength>p.flute+1e-9)throw Error('A ponta da broca deve caber no comprimento útil.');
 return pointLength;
}

function drillCuttingProfile(p){
 if(p.drillKind==='boring')throw Error('O mandrilamento ainda não está disponível.');
 const {pointLength,pilot,pilotPoint,tipRadius}=drillDimensions(p),radius=p.diameter/2;
 // Match the conventional drill arithmetic in the accelerated geometry
 // kernels, including the order of floating-point operations at contact.
 if(!tipRadius)return {radius,offset:d=>d/radius*pointLength,
  radiusAtHeight:z=>pointLength>0?Math.max(0,Math.min(radius,z/pointLength*radius)):radius,
  sectionHeights:[0,pointLength],pointLength,pilot};
 // The smallest Z swept at a given radius is the lower edge of the pilot,
 // even where its cylinder and the main cone share the same radius.
 const offset=d=>d<=tipRadius?(pilotPoint?d/tipRadius*pilotPoint:0):
  pilot+(d-tipRadius)/(radius-tipRadius)*(pointLength-pilot);
 function radiusAtHeight(z){
  if(z<pilot)return pilotPoint?Math.min(1,Math.max(0,z/pilotPoint))*tipRadius:tipRadius;
  if(z>=pointLength||pointLength===pilot)return radius;
  return tipRadius+(radius-tipRadius)*Math.max(0,z-pilot)/(pointLength-pilot);
 }
 const sectionHeights=pilot?[0,pilotPoint,pilot,pointLength]:[0,pointLength];
 return {radius,offset,radiusAtHeight,sectionHeights,pointLength,pilot};
}

return {drillPointLength,drillKindLabel,hasSpecialDrillProfile,validateDrillGeometry,drillCuttingProfile};
})();
// The factory jaws move with the blank. Never infer the opening of a
// measured chuck. Non-square blanks can have a gap, reported by rotaryGrip.
export function rotaryStockAxis(axis,stock){
 if(!axis?.exampleHardware||!axis.jaws)return axis;
 const j=axis.jaws,w=stock.width??stock.diameter,h=stock.height??w;
 if(!Number.isInteger(j.count)||j.count<2||j.count>12)return axis;
 let opening=w;
 if(stock.shape==='box'){
  opening=0;
  for(let i=0;i<j.count;i++){
   const a=(j.phase+360*i/j.count)*Math.PI/180;
   opening=Math.max(opening,w*Math.abs(Math.cos(a))+h*Math.abs(Math.sin(a)));
  }
 }
 const gripDiameter=Math.max(opening,j.width/Math.tan(Math.PI/j.count));
 return {...axis,jaws:{...j,gripDiameter}};
}
// G54 is fixed at the stock centre. x0 -> x1 is oriented; reversing X never changes jaw phase.
export function rotaryFixtureSolids(a,length,signedAngle=0){
 const solids=[];
 if(!a)return solids;
 const {chuck,jaws,tailstock}=a,dir=a.side==='x+'?1:-1,face=dir*length/2;
 if(chuck)solids.push({part:'chuck',x0:face,x1:face+dir*chuck.length,r0:chuck.diameter/2,r1:chuck.diameter/2});
 if(jaws){
  for(let i=0;i<jaws.count;i++){
   const angle=(jaws.phase+signedAngle+360*i/jaws.count)*Math.PI/180;
   solids.push({part:'jaws',jaw:i+1,x0:face,x1:face-dir*jaws.depth,cos:Math.cos(angle),sin:Math.sin(angle),
    inner:jaws.gripDiameter/2,outer:jaws.gripDiameter/2+jaws.height,halfWidth:jaws.width/2});
  }
 }
 if(tailstock){
  const shoulder=-face-dir*tailstock.tipLength;
  solids.push({part:'tip',x0:-face,x1:shoulder,r0:0,r1:tailstock.tipDiameter/2},
   {part:'tailstock',x0:shoulder,x1:shoulder-dir*tailstock.length,r0:tailstock.diameter/2,r1:tailstock.diameter/2});
 }
 return solids;
}
const radialExtent=f=>f.part==='jaws'?Math.hypot(f.outer,f.halfWidth):Math.max(f.r0,f.r1);
export function rotaryFixtureRadius(a){
 return Math.max(0,...rotaryFixtureSolids(a,0).map(radialExtent));
}
export function rotarySafetyMargin(axis){
 const margin=axis?.safetyMargin;
 if(margin===undefined)return 0;
 if(!Number.isFinite(margin)||margin<0||margin>1000)throw Error();
 return margin;
}
// The programmed sweep plane must clear both limits. A lift exactly at
// the requested gap is still a tangency for the conservative GJK test.
// Round the lift up in the planner, leaving room for the NC precision.
export function rotaryWorkholdingClearance(axis,clearance){
 const margin=rotarySafetyMargin(axis);
 return axis?.chuck||axis?.tailstock?Math.max(clearance,margin+.002):clearance;
}

const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const minus=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const plus=(a,v,s)=>[a[0]+s*v[0],a[1]+s*v[1],a[2]+s*v[2]];
const E=1e-8;
const finitePoint=p=>Array.isArray(p)&&p.length===3&&p.every(v=>Number.isFinite(v)&&Math.abs(v)<1e8);

// Support points extremize the projection of each convex solid along a
// direction. The cone is a hull of its end disks, the jaw an oriented box.
function supportFixture(f,[x,y,z]){
 if(f.part==='jaws'){
  const u=y*f.cos+z*f.sin>=0?f.outer:f.inner,v=-y*f.sin+z*f.cos>=0?f.halfWidth:-f.halfWidth;
  return [x*(f.x1-f.x0)>0?f.x1:f.x0,u*f.cos-v*f.sin,u*f.sin+v*f.cos];
 }
 const k=Math.hypot(y,z),far=x*(f.x1-f.x0)+k*(f.r1-f.r0)>0,r=far?f.r1:f.r0;
 return [far?f.x1:f.x0,k?r*y/k:0,k?r*z/k:0];
}
function prepareSolid(f){
 const min=[],max=[];
 for(let i=0;i<3;i++){
  const axis=[0,0,0];axis[i]=1;max[i]=supportFixture(f,axis)[i];
  axis[i]=-1;min[i]=supportFixture(f,axis)[i];
 }
 return {...f,min,max};
}

// Use the same cutter sections as the fixture engine. Along -Z the support
// of a ball tool is on its spherical cap or cone, that of a drill or V bit
// on the tip or the shoulder. The shaft and holder are separate cylinders.
function prepareTool(p,c){
 const r=p.diameter/2,tool=c.name==='cutter'?p.tool:'flat';
 let shoulder,stations;
 if(tool==='vbit')shoulder=(p.diameter-p.tipDiameter)/2/Math.tan(p.vAngle*Math.PI/360);
 if(tool==='drill'){
  stations=drillCuttingProfile(p).sectionHeights;
  shoulder=stations.at(-1);
  if(!(shoulder<=c.high+1e-9))throw Error();
 }
 if(tool==='ball'||tool==='tapered-ball')shoulder=tool==='ball'?r:r*(1-Math.sin(p.taperAngle*Math.PI/180));
 return {...c,support([x,y,z]){
  const k=Math.hypot(x,y);
  let h=c.high;
  if(z<0){
   if(tool==='flat')h=c.low;
   else if(stations){
    // The support of a compound drill lies on one of its section rims.
    for(const t of stations)if(k*(c.radiusAt(t)-c.radiusAt(h))+z*(t-h)>0)h=t;
   }else if(tool==='ball'||tool==='tapered-ball'){
    const cap=r*(1+z/Math.hypot(k,z));
    if(cap<=shoulder)h=Math.max(0,cap);
    else if(tool==='ball')h=shoulder;
   }else{
    h=Math.min(c.high,shoulder);
    if(k*(c.radiusAt(h)-c.radiusAt(0))+z*h<0)h=0;
   }
  }
  const radius=c.radiusAt(h);
  return [k?radius*x/k:0,k?radius*y/k:0,h];
 }};
}

// Closest vertex, edge or triangle of a simplex. Only a negative support
// bound can certify separation, so degeneracies, an enclosed origin, a
// tangency or an iteration limit all conservatively report interference.
function closest(points){
 let best=Infinity,face,point;
 function consider(p,...indices){
  const d=dot(p,p);
  if(d<best){best=d;point=p;face=indices.map(i=>points[i]);}
 }
 for(let i=0;i<points.length;i++){
  const a=points[i];consider(a,i);
  for(let j=i+1;j<points.length;j++){
   const ab=minus(points[j],a),u=dot(ab,ab),q=-dot(a,ab);
   if(q>0&&q<u)consider(plus(a,ab,q/u),i,j);
   for(let k=j+1;k<points.length;k++){
    const ac=minus(points[k],a),v=dot(ac,ac),w=dot(ab,ac),s=-dot(a,ac);
    const det=u*v-w*w;
    if(det<=0)continue;
    const t=(v*q-w*s)/det,r=(u*s-w*q)/det;
    if(t>0&&r>0&&t+r<1)consider(plus(plus(a,ab,t),ac,r),i,j,k);
   }
  }
 }
 return {point,face};
}

// GJK on the Minkowski difference of fixture and complete swept tool.
// G1 uses the convex hull of both tool poses. G0 covers every monotone
// dog-leg in the axis-aligned travel box, even a controller's Z-last rapid.
function intersects(f,c,a,b,rapid,margin,endFixture=null){
 if(!endFixture&&(Math.min(a[0],b[0])-c.radius>f.max[0]+margin||Math.max(a[0],b[0])+c.radius<f.min[0]-margin||
    Math.min(a[1],b[1])-c.radius>f.max[1]+margin||Math.max(a[1],b[1])+c.radius<f.min[1]-margin||
    Math.min(a[2],b[2])+c.low>f.max[2]+margin||Math.max(a[2],b[2])+c.high<f.min[2]-margin))return false;
 let simplex=[],d=[0,0,-1];
 for(let i=0;i<48;i++){
  const opposite=d.map(v=>-v);
  let w;
  if(endFixture){
   // Pair each tool position with the jaw at that same instant. The two
   // support points bound the convex hull of both relative configurations.
   const first=minus(a,supportFixture(f,opposite)),last=minus(b,supportFixture(endFixture,opposite));
   w=plus(dot(first,d)>dot(last,d)?first:last,c.support(d),1);
  }else{
   const start=rapid?a.map((value,j)=>(b[j]-value)*d[j]>0?b[j]:value):dot(a,d)>dot(b,d)?a:b;
   w=minus(plus(start,c.support(d),1),supportFixture(f,opposite));
  }
  if(dot(w,d)< -margin)return false;
  simplex.push(w);
  const {point,face}=closest(simplex);
  const distance=Math.hypot(...point);
  if(distance<=margin)return true;
  d=point.map(v=>-v/distance);simplex=face;
 }
 return true;
}

function rotationEnvelope(config,a){
 const envelope=rotaryFixtureSolids(a,config.length).map(f=>({part:f.part,radius:radialExtent(f)}));
 const radius=config.shape==='box'?Math.hypot(config.width,config.height)/2:config.width/2;
 envelope.push({part:'stock',radius},{part:'fixture',radius:config.fixtureRadius??0});
 return envelope.reduce((largest,f)=>f.radius>largest.radius?f:largest);
}

// Input is the grouped program AFTER common retract normalization. A single
// result may also be supplied as groups[0].program for calculation feedback.
// Neither the direction of a G0 nor a second sampling of user paths is used
// as a substitute for the final, rounded simulation/NC stream.
export function checkRotaryCollisions(sequence,config,machine,helpers={}){
 const a=rotaryStockAxis(machine?.rotaryA,config);
 if(!a?.chuck&&!a?.jaws&&!a?.tailstock)return null;
 const {simulationMotionSegments,createFixtureCollisionQuery}=helpers;
 let angle=sequence?.groups?.[0]?.angle,index=1,missing=null;
 try{
  if(!sequence?.groups?.length||!Number.isFinite(sequence.safeZ)||!Number.isFinite(config.length)||config.length<=0||
     !Number.isFinite(config.clearance)||config.clearance<.1||!['box','cylinder'].includes(config.shape)||
     ![config.width,config.height].every(v=>Number.isFinite(v)&&v>0)||!['x-','x+'].includes(a.side)||
     a.jaws&&(!a.chuck||!Number.isInteger(a.jaws.count)||a.jaws.count<2||a.jaws.count>12))throw Error();
  // During A motion the entire tool is above this plane, including at any
  // intermediate angle, independently of which XY was left by the last cut.
  // It also covers the transfer between groups which starts at this same Z.
  const safetyMargin=rotarySafetyMargin(a);
  const {part,radius}=rotationEnvelope(config,a),required=radius+rotaryWorkholdingClearance(a,config.clearance);
  if(!Number.isFinite(required))throw Error();
  const unsafe=()=>({kind:'unsafe',part,tool:'cutter',angle,index,required});
  if(Number(sequence.safeZ.toFixed(3))+E<required)return unsafe();
  let base=1;
  for(const group of sequence.groups){
   angle=group.angle;index=base;
   if(!Number.isFinite(angle)||Math.abs(angle)>360)throw Error();
   const solids=rotaryFixtureSolids(a,config.length,config.reverse?-angle:angle).map(prepareSolid);
   if(solids.some(f=>!finitePoint(f.min)||!finitePoint(f.max)))throw Error();
   const program=group.program,origin=program.origin.position;
   if(!finitePoint(origin)||program.origin.axisX&&program.origin.axisX!=='x+'||
      program.origin.axes&&JSON.stringify(program.origin.axes)!=='[[1,0,0],[0,1,0],[0,0,1]]')throw Error();
   const tools=(program.operations??[{result:program}]).map(({result},i)=>{
    index=base+i;
    const p={...result.p,holderDiameter:machine.holderDiameter,holderLength:machine.holderLength};
    if(!Number.isFinite(p.safe)||p.rotaryAngle!==angle||!finitePoint(result.origin.position)||
       result.origin.position.some((v,i)=>Math.abs(v-origin[i])>E))throw Error();
    const {components,missing:unknown}=createFixtureCollisionQuery(p,[]);
    if(unknown.length)missing??={kind:'unknown',tool:unknown[0],missing:unknown,angle,index};
    return {parts:components.map(c=>prepareTool(p,c)),safe:Number((p.safe-origin[2]).toFixed(3))};
   });
   for(const [i,tool] of tools.entries()){
    index=base+i;
    if(tool.safe+E<required)return unsafe();
   }
   let checked=0;
   for(const move of simulationMotionSegments(program)){
    const op=move.operationIndex??0;
    index=base+op;
    if(!Number.isInteger(op)||!tools[op]||!finitePoint(move.a)||!finitePoint(move.b)||
       !['cut','plunge','rapid','dwell'].includes(move.kind))throw Error();
    checked++;
    const from=minus(move.a,origin),to=minus(move.b,origin);
    // Half a micron per rounded XYZ axis, plus the .001 mm maximum sagitta
    // and centre rounding of mach3ArcSamples in G17, G18 or G19.
    const margin=safetyMargin+.001+E+(move.arc?.0011:0);
    for(const f of solids)for(const c of tools[op].parts){
     if(!intersects(f,c,from,to,move.kind==='rapid',margin))continue;
     return {kind:'collision',part:f.part,jaw:f.jaw,tool:c.name,angle,index,safetyMargin,
      motion:move.kind,arc:!!move.arc,pathIndex:move.localPathIndex??move.pathIndex,from,to};
    }
   }
   if(!checked)throw Error();
   base+=tools.length;
  }
  return missing;
 }catch{
  // Invalid input or an incomplete motion stream never authorizes export.
  return {kind:'invalid',angle,index};
 }
}

// Relative to the moving tool tip, any material point on a jaw is the
// difference between a linear XYZ move and a rotation about X. On a unit
// interval its second derivative is bounded by R * deltaRadians^2. Therefore
// the entire trajectory lies within R * deltaRadians^2 / 8 of its chord.
// Only a separating bound can discard an interval. Refine ambiguous ones,
// including intervals crossing a full revolution, without A modulo wrapping.
function movingJawContact(f,c,from,to,first,last,reverse,traceMargin,playback=null){
 const r=radialExtent(f);
 if(Math.min(from[0],to[0])-c.radius>f.max[0]+traceMargin||
    Math.max(from[0],to[0])+c.radius<f.min[0]-traceMargin||
    Math.min(from[2],to[2])+c.low>r+traceMargin)return null;
 const radians=(reverse?-1:1)*Math.PI/180;
 function oriented(angle){
  const cos=Math.cos(angle*radians),sin=Math.sin(angle*radians);
  return {...f,cos:f.cos*cos-f.sin*sin,sin:f.sin*cos+f.cos*sin};
 }
 if(first===last)return intersects(prepareSolid(oriented(first)),c,from,to,false,traceMargin)?first:null;
 function contact(a,b,start,end,fa,fb,lo,hi){
  const error=r*((end-start)*radians)**2/8;
  if(!intersects(fa,c,a,b,false,traceMargin+error,fb))return null;
  const middle=(start+end)/2;
  // Also bound the displayed contact angle for small tools on a small blank.
  const mid=(lo+hi)/2;
  if(playback){
   // A tiny angle change may accompany a long XYZ traverse. Bound both
   // errors and return the block fraction directly, even on a multi-turn A.
   if(mid===lo||mid===hi)return lo;
   if(error<=.0005&&(playback==='near'||
      Math.abs(end-start)<=.001&&Math.max(Math.abs(a[0]-b[0]),Math.abs(a[1]-b[1]),Math.abs(a[2]-b[2]))<=.0005)){
    return lo===0&&intersects(fa,c,a,a,false,traceMargin,fa)?0:mid;
   }
  }else if(error<=.0005&&Math.abs(end-start)<=.001)return middle;
  const p=a.map((v,i)=>(v+b[i])/2),fm=oriented(middle);
  return contact(a,p,start,middle,fa,fm,lo,mid)??contact(p,b,middle,end,fm,fb,mid,hi);
 }
 return contact(from,to,first,last,oriented(first),oriented(last),0,1);
}

// Probe one playback interval in fixed G54 coordinates. Angles are absolute
// controller values, before applying the configured A direction. The caller
// converts a swept block fraction to its own acceleration-aware clock.
export function createRotarySimulationProbe(config,machine,engine){
 const axis=rotaryStockAxis(machine?.rotaryA,config);
 const solids=rotaryFixtureSolids(axis,config.length).map(prepareSolid);
 if(!solids.length)return ()=>null;
 const safetyMargin=rotarySafetyMargin(axis);
 const outer=Math.max(...solids.map(radialExtent));
 const cache=new WeakMap();
 let fixedAngle=0,fixed=solids;
 function tool(p){
  if(cache.has(p))return cache.get(p);
  const mounted={...p,holderLength:machine.holderLength,holderDiameter:machine.holderDiameter};
  const {components}=engine.createFixtureCollisionQuery(mounted,[]);
  const parts=components.map(c=>prepareTool(mounted,c));
  const value={parts,radius:Math.max(...parts.map(c=>c.radius))};
  cache.set(p,value);
  return value;
 }
 return function probe(p,from,to,first,last,kind,gap=1,arc=false){
  const margin=safetyMargin+.001+E+(arc?.0011:0);
  const warning=margin+(Number.isFinite(gap)?Math.max(0,gap):1);
  const z=Math.min(from[2],to[2]);
  if(z>outer+warning)return null;
  const {parts,radius}=tool(p);
  const x0=Math.min(from[0],to[0]),x1=Math.max(from[0],to[0]);
  const rapid=kind==='rapid';
  let hit=null;
  for(let i=0;i<solids.length;i++){
   let f=solids[i];
   if(x0>f.max[0]+radius+warning||x1<f.min[0]-radius-warning)continue;
   const rotating=f.part==='jaws'&&first!==last;
   if(f.part==='jaws'&&!rotating){
    if(first!==fixedAngle){
     fixed=rotaryFixtureSolids(axis,config.length,config.reverse?-first:first).map(prepareSolid);
     fixedAngle=first;
    }
    f=fixed[i];
   }
   const height=rotating?radialExtent(f):f.max[2];
   for(const c of parts){
    const limit=hit?margin:warning;
    if(z+c.low>height+limit||x0>f.max[0]+c.radius+limit||x1<f.min[0]-c.radius-limit)continue;
    const movingContact=(distance,mode)=>movingJawContact(f,c,from,to,first,last,config.reverse,distance,mode);
    let fraction=rotating?movingContact(margin,'collision'):intersects(f,c,from,to,rapid,margin)?1:null;
    const collision=fraction!==null;
    if(!collision){
     if(hit||gap<=0)continue;
     fraction=rotating?movingContact(warning,'near'):intersects(f,c,from,to,rapid,warning)?1:null;
     if(fraction===null)continue;
    }else if(!rotating){
     // Segment prefixes (and the enclosing boxes for dog-leg G0s) are
     // nested. Bisect to find the first protected position, not the end.
     if(intersects(f,c,from,from,false,margin))fraction=0;
     else{
      const delta=minus(to,from),span=Math.max(...delta.map(Math.abs));
      let lo=0;
      while((fraction-lo)*span>.0005){
       const mid=(lo+fraction)/2;
       if(intersects(f,c,from,plus(from,delta,mid),rapid,margin))fraction=mid;
       else lo=mid;
      }
     }
    }
    if(hit?.kind==='collision'&&fraction>=hit.fraction)continue;
    // Distinguish a margin, rounding allowance or a possible controller
    // dog-leg from physical interference on the interpolated centreline.
    const conservative=collision&&(rotating?movingContact(E,'collision')===null:!intersects(f,c,from,to,false,E));
    hit={kind:collision?'collision':'near',part:f.part,jaw:f.jaw,tool:c.name,
     angle:first+(last-first)*fraction,fraction,safetyMargin,conservative};
    if(collision&&fraction===0)return hit;
   }
  }
  return hit;
 };
}

// Consume the very same rounded absolute [X,Y,Z,A] endpoints used for NC.
// A pure index and any non-cutting lateral transfer must remain above the
// complete sweep. A simultaneous cutting block is checked at cutting height.
export function checkCylindricalCollisions(plan,config,machine,helpers={}){
 let index=1,angle=0,missing=null;
 try{
  const axis=rotaryStockAxis(machine?.rotaryA,config);
  if(!axis||!['x-','x+'].includes(axis.side)||!Number.isFinite(axis.minAngle)||!Number.isFinite(axis.maxAngle)||
     axis.minAngle>0||axis.maxAngle<0||axis.minAngle>=axis.maxAngle||
     config.shape!=='cylinder'||config.width!==config.height||typeof config.reverse!=='boolean'||
     ![config.width,config.length].every(v=>Number.isFinite(v)&&v>0&&v<=10000)||
     !Number.isFinite(config.clearance)||config.clearance<.1||!Number.isFinite(plan.safeZ)||
     !plan.moves?.length||!plan.operations?.length||
     axis.jaws&&(!axis.chuck||!Number.isInteger(axis.jaws.count)||axis.jaws.count<2||axis.jaws.count>12))throw Error();
  const safetyMargin=rotarySafetyMargin(axis),traceMargin=safetyMargin+.001+E;
  const {radius,part}=rotationEnvelope(config,axis),required=radius+rotaryWorkholdingClearance(axis,config.clearance);
  if(!Number.isFinite(required))throw Error();
  const unsafe=()=>({kind:'unsafe',part,tool:'cutter',angle,index,required});
  if(plan.safeZ+E<required)return unsafe();
  const fixtures=rotaryFixtureSolids(axis,config.length).map(prepareSolid);
  if(fixtures.some(f=>!finitePoint(f.min)||!finitePoint(f.max)))throw Error();
  const tools=fixtures.length?plan.operations.map(({result},i)=>{
   index=i+1;
   const p={...result.p,holderLength:machine.holderLength,holderDiameter:machine.holderDiameter};
   const {components,missing:unknown}=helpers.createFixtureCollisionQuery(p,[]);
   if(unknown.length)missing??={kind:'unknown',tool:unknown[0],missing:unknown,index};
   return components.map(c=>prepareTool(p,c));
  }):[];
  // Only a preflighted finishing program on a continuous drive can travel
  // beyond the index limits. Keep absolute A through every revolution.
  const continuous=plan.rotaryFinish===true&&axis.continuous===true&&plan.operations.every(({result:r})=>
   r.p.operation==='parallel'&&(r.p.rotaryFinish?.prepared===true||r.p.rotaryFinish?.roughing===true||r.p.rotaryFinish?.useRest===true&&r.surfaceStats?.restApplied===true)&&!r.p.cylinderTrace);
  const valid=p=>Array.isArray(p)&&p.length===4&&p.every(v=>Number.isFinite(v)&&Math.abs(v)<1e8)&&
   p[1]===0&&(continuous?Math.abs(p[3])<=1e7:p[3]>=axis.minAngle&&p[3]<=axis.maxAngle);
  const same=(a,b)=>a.every((x,i)=>x===b[i]);
  let prev=null,operation=-1,cut=false;
  for(const move of plan.moves){
   const {a,b,kind,operationIndex:op}=move;
   if(!Number.isInteger(op)||op<0||op>=plan.operations.length||!valid(a)||!valid(b)||
      prev&&!same(prev,a))throw Error();
   index=op+1;angle=a[3];
   if(op!==operation){
    if(op!==operation+1||operation!==-1&&!cut)throw Error();
    if(a[2]+E<plan.safeZ)return unsafe();
    operation=op;cut=false;
   }
   prev=b;
   const lifted=Math.min(a[2],b[2])+E>=plan.safeZ;
   if(kind==='index'||kind==='dwell'||kind==='rapid'&&a[0]!==b[0]){
    if(!lifted)return unsafe();
    if(kind==='dwell'&&!same(a,b)||kind==='index'&&(a[0]!==b[0]||a[2]!==b[2]))throw Error();
   }else if(kind!=='rapid'&&kind!=='cut'&&kind!=='plunge')throw Error();
   if(kind!=='cut'&&kind!=='index'&&a[3]!==b[3])throw Error();
   if(kind==='cut')cut=true;
   if(lifted||!fixtures.length)continue;
   const from=a.slice(0,3),to=b.slice(0,3);
   for(const f of fixtures)for(const c of tools[op]){
    let at=angle;
    if(f.part==='jaws'){
     at=movingJawContact(f,c,from,to,angle,b[3],config.reverse,traceMargin);
     if(at===null)continue;
    }else if(!intersects(f,c,from,to,kind==='rapid',traceMargin))continue;
    return {kind:'collision',part:f.part,jaw:f.jaw,tool:c.name,angle:+at.toFixed(5),index,safetyMargin,
     motion:kind,pathIndex:move.pathIndex,from:a,to:b};
   }
  }
  if(operation+1!==plan.operations.length||!cut)throw Error();
  if(prev[2]+E<plan.safeZ)return unsafe();
  return missing;
 }catch{
  return {kind:'invalid',angle,index};
 }
}
