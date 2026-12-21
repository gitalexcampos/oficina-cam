// Keep the original stock-aware planner in charge of the cuts. A row can
// pass another row only if their complete swept envelopes are disjoint.
// The reverse walk makes a common shallow cut the parent of both pockets,
// even when a wall only appears well below the top of the stock.
const rowTables=['paths','pathFeeds','pathEntryHeights','pathRetractHeights','pathContinuations',
 'pathRampEnds','pathArcs','pathMicroLifts','pathSegmentFeeds','pathExactStops'];

function microTransfer(result,i){
 return result.pathMicroLifts[i].some(m=>m.start===-1);
}
function tied(result,i){
 return result.pathContinuations[i]||microTransfer(result,i);
}

// A conservative XY supercover. For each short slice of a line, the box of
// both endpoints, expanded by radius, contains the entire swept disk. Cell
// aliasing can keep two nearby regions together but cannot separate a cut
// from the stock, entry column or link on which it depends. Include both
// the source G1 chords and the largest allowed deviation of fitted arcs.
function sweepIndex(result,radius){
 const {paths,adaptive3d}=result;
 const pad=radius+.02+.002+(adaptive3d.hybrid?.deviation??0);
 let left=Infinity,right=-Infinity,front=Infinity,back=-Infinity;
 for(const row of paths)for(const [x,y] of row){
  left=Math.min(left,x);right=Math.max(right,x);front=Math.min(front,y);back=Math.max(back,y);
 }
 const pitch=Math.max(pad/4,adaptive3d.resolution/2,(right-left)/4096,(back-front)/4096,
  Math.sqrt((right-left)*(back-front)/750000));
 left-=pad;front-=pad;
 const nx=2+Math.ceil((right+pad-left)/pitch),ny=2+Math.ceil((back+pad-front)/pitch);
 const owners=new Int32Array(nx*ny).fill(-1);
 function line(a,b,visit){
  const dx=b[0]-a[0],dy=b[1]-a[1];
  const steps=Math.max(1,Math.ceil(Math.min(Math.abs(dx),Math.abs(dy))/pitch));
  let x=a[0],y=a[1];
  for(let i=1;i<=steps;i++){
   const xx=i===steps?b[0]:a[0]+dx*i/steps,yy=i===steps?b[1]:a[1]+dy*i/steps;
   const x1=Math.max(0,Math.floor((Math.min(x,xx)-pad-left)/pitch)),x2=Math.floor((Math.max(x,xx)+pad-left)/pitch);
   const y1=Math.max(0,Math.floor((Math.min(y,yy)-pad-front)/pitch)),y2=Math.floor((Math.max(y,yy)+pad-front)/pitch);
   for(let j=y1;j<=y2;j++)for(let k=j*nx+x1;k<=j*nx+x2;k++){
    if(visit(k,owners[k]))return true;
   }
   x=xx;y=yy;
  }
  return false;
 }
 function row(i,visit){
  const points=paths[i];
  let previous=i&&tied(result,i)?paths[i-1].at(-1):points[0];
  for(const point of points){line(previous,point,visit);previous=point;}
 }
 return {row,line,owners};
}

function schedule(result,regions,grid){
 const {paths,adaptive3d:{levels}}=result;
 const parent=Int32Array.from(paths,(_,i)=>i);
 function root(i){
  while(parent[i]!==i){parent[i]=parent[parent[i]];i=parent[i];}
  return i;
 }
 function join(a,b){
  const x=root(a),y=root(b);
  if(x!==y)parent[Math.max(x,y)]=Math.min(x,y);
 }
 // A main descent and the step-ups that refine it are one generation.
 // Respect a continuation or transfer micro-lift even at a level boundary.
 const starts=[];
 for(const level of levels){
  const i=level.pathStart;
  if(level.kind==='main'&&i<paths.length&&i!==starts.at(-1)&&!tied(result,i))starts.push(i);
 }
 let active=[],end=paths.length;
 for(let j=starts.length-1;j>=0;j--){
  const start=starts[j];
  for(let i=start;i<end;i++){
   if(tied(result,i))join(i,i-1);
   if(regions[i]!==undefined)join(i,regions[i]);
   grid.row(i,(cell,other)=>{
    if(other<0)grid.owners[cell]=i;
    else if(other!==i)join(i,other);
   });
  }
  // Preserve the original order within each connected region. Only
  // disjoint siblings may trade places. No recursion on deep jobs.
  const batches=new Map();
  for(let i=start;i<end;i++){
   const id=root(i);
   if(!batches.has(id))batches.set(id,{first:i,rows:[],children:[]});
   batches.get(id).rows.push(i);
  }
  const next=[...batches.values()];
  for(const child of active){
   const batch=batches.get(root(child.first));
   if(batch)batch.children.push(child);
   else next.push(child);
  }
  active=next;end=start;
 }
 const order=[],pockets=[];
 let count=0;
 const stack=active.reverse();
 while(stack.length){
  const node=stack.pop(),index=node.index??++count;
  for(const row of node.rows){order.push(row);pockets.push(index);}
  if(node.children.length===1)node.children[0].index=index;
  for(let j=node.children.length-1;j>=0;j--)stack.push(node.children[j]);
 }
 return {order,pockets};
}

// Recheck reduced-height G0s. The grid now records the earliest original
// index of every sweep still to come in the new order. If a former stock
// witness along a transfer was postponed, use the full safe Z instead.
function updateTransfers(result,order,grid){
 const {p,paths,pathRetractHeights,adaptive3d:{links}}=result;
 grid.owners.fill(paths.length);
 links.fullRetracts=links.localRetracts=links.savedVerticalDistance=0;
 for(let j=order.length-1;j>=0;j--){
  const i=order[j],previous=order[j-1];
  if(!j)pathRetractHeights[i]=p.safe;
  else if(!tied(result,i)){
   if(previous!==i-1||pathRetractHeights[i]<p.safe&&
     grid.line(paths[previous].at(-1),paths[i][0],(_,earliest)=>earliest<i))pathRetractHeights[i]=p.safe;
   if(pathRetractHeights[i]<p.safe-.001){
    links.localRetracts++;links.savedVerticalDistance+=2*(p.safe-pathRetractHeights[i]);
   }else links.fullRetracts++;
  }
  grid.row(i,(cell,earliest)=>{if(i<earliest)grid.owners[cell]=i;});
 }
}

function remapLevels(stats,order,pockets){
 // Stock/engagement statistics belong to complete geometric levels, not
 // each visit to the same Z. Keep them once, separate from execution spans.
 const source=new Int32Array(order.length);
 stats.levelSummaries=stats.levels.map(({pathStart,pathEnd,...level},i)=>{
  source.fill(i,pathStart,pathEnd);
  return level;
 });
 const levels=[];
 for(let i=0;i<order.length;i++){
  const levelIndex=source[order[i]],pocketIndex=pockets[i],{kind,z}=stats.levelSummaries[levelIndex];
  const previous=levels.at(-1);
  if(previous?.levelIndex===levelIndex&&previous.pocketIndex===pocketIndex){
   previous.pathEnd++;previous.pathCount++;
  }else levels.push({levelIndex,pocketIndex,kind,z,pathStart:i,pathEnd:i+1,pathCount:1});
 }
 stats.levels=levels;
}

// Store one representative per original clearance component. This also
// keeps sparse rest cuts of a single pocket together when they do not touch.
export function recordRoughingRegions(regions,paths,start,componentAt){
 const representative=new Map();
 for(let i=start;i<paths.length;i++){
  for(const q of paths[i]){
   const id=componentAt(q[0],q[1]);
   if(id<0)continue;
   if(!representative.has(id))representative.set(id,i);
   regions[i]=representative.get(id);
   break;
  }
 }
}

export function orderRoughingPockets(result,regions,radius){
 const {paths,adaptive3d}=result;
 if(paths.length<2||adaptive3d.levels.length<2)return result;
 const grid=sweepIndex(result,radius);
 const {order,pockets}=schedule(result,regions,grid);
 if(order.length!==paths.length||order.every((i,j)=>i===j))return result;
 // Keep an inseparable ramp/continuation intact even for an unexpected
 // schedule on the boundary of two consecutive main depths.
 if(order.some((i,j)=>tied(result,i)&&order[j-1]!==i-1))return result;
 updateTransfers(result,order,grid);
 remapLevels(adaptive3d,order,pockets);
 for(const key of rowTables){
  const rows=result[key];
  if(rows)result[key]=order.map(i=>rows[i]);
 }
 if(result.hybridLinks){
  const inverse=new Int32Array(order.length);
  order.forEach((i,j)=>{inverse[i]=j;});
  result.hybridLinks=result.hybridLinks.map(([i,to])=>[inverse[i],to]).sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
 }
 return result;
}
