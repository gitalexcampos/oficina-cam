const invalid='Escolha arestas horizontais válidas no mesmo nível do limite superior.';
const duplicate='Selecione arestas distintas, sem segmentos repetidos.';
const branch='Selecione arestas sem ramificações.';
const sideError='Confira o lado de corte das arestas da mesma cadeia.';
const point=q=>Array.isArray(q)&&q.length===2&&Number.isFinite(q[0])&&Number.isFinite(q[1]);
const issue=(message,...ids)=>Object.assign(Error(message),{chamferIds:[...new Set(ids.map(String))]});

// Buckets only limit the search. Accept floating-point roundoff at a shared
// endpoint (e.g. the end of a sampled arc), never a drawing or CAM tolerance.
function coincident(a,b,radius=0){
 const scale=Math.max(1,radius,Math.abs(a[0]),Math.abs(a[1]),Math.abs(b[0]),Math.abs(b[1]));
 return Math.hypot(a[0]-b[0],a[1]-b[1])<=Math.min(1e-9,8*Number.EPSILON*scale);
}

function linkEnds(parts){
 const cells=new Map(),interior=new Map(),segments=new Map(),ids=new Map();
 function unique(map,key,id,message=duplicate){
  if(map.has(key))throw issue(message,map.get(key),id);
  map.set(key,id);
 }
 for(const part of parts){
  const {edge,id}=part,{points,circle,z,closed}=edge;
  unique(ids,id,id);
  if(circle){
   if(!closed||!point(circle.center)||!Number.isFinite(circle.radius)||circle.radius<=0)throw issue(invalid,id);
   unique(segments,'circle:'+z+':'+circle.center+':'+circle.radius,id);
   if(points===undefined)continue;
  }
  if(!Array.isArray(points)||points.length<(closed?3:2)||!points.every(point))throw issue(invalid,id);
  const loop=closed&&!coincident(points[0],points.at(-1));
  for(let i=1;i<points.length+Number(loop);i++){
   const a=points[i-1],b=points[i%points.length];
   if(coincident(a,b))throw issue(invalid,id);
   const forward=a[0]<b[0]||a[0]===b[0]&&a[1]<b[1];
   unique(segments,z+':'+(forward?a+'|'+b:b+'|'+a),id);
   if(!closed&&i<points.length-1)unique(interior,z+':'+b,id,branch);
  }
 }
 // A closed selection is already a complete contour, even if another
 // selected path starts at one of its vertices. Only open ends can mate.
 for(const part of parts){
  const {points,closed,z}=part.edge;
  if(closed)continue;
  part.ends=[points[0],points.at(-1)].map((q,end)=>{
   if(interior.has(z+':'+q))throw issue(branch,part.id,interior.get(z+':'+q));
   const port={part,end,q},x=Math.floor(q[0]*1e9),y=Math.floor(q[1]*1e9);
   for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++){
    for(const other of cells.get(z+':'+(x+dx)+','+(y+dy))??[]){
     // At the origin a trigonometric residual scales with the source radius.
     const radius=Math.max(part.edge.arc?.radius??0,other.part.edge.arc?.radius??0);
     if(!coincident(q,other.q,radius))continue;
     if(port.mate||other.mate)throw issue(branch,part.id,other.part.id,(port.mate??other.mate).part.id);
     port.mate=other;other.mate=port;
    }
   }
   const key=z+':'+x+','+y;
   if(!cells.has(key))cells.set(key,[]);
   cells.get(key).push(port);
   return port;
  });
 }
}

function chainSide(parts,closed,points){
 let side,area=0;
 if(closed&&points?.length){
  const [x,y]=points[0];
  for(let i=2;i<points.length;i++){
   const a=points[i-1],b=points[i];
   area+=(a[0]-x)*(b[1]-y)-(a[1]-y)*(b[0]-x);
  }
 }
 for(const {part,reversed} of parts){
  let s=part.edge.side;
  if(s===undefined)continue;
  if(s==='auto'){side??='auto';continue;}
  if(s==='left'||s==='right'){
   const left=(s==='left')!==reversed;
   if(closed&&!area)throw issue(sideError,part.id);
   s=closed?(left===(area>0)?'inside':'outside'):(left?'left':'right');
  }else if(!closed||!['inside','outside'].includes(s))throw issue(sideError,part.id);
  if(side&&side!=='auto'&&side!==s)throw issue(sideError,...parts.filter(q=>q.part.edge.side&&q.part.edge.side!=='auto').map(q=>q.part.id));
  side=s;
 }
 return side;
}

// Grow both ends without changing the direction of the first selected edge.
// Member ranges include both endpoints, with one shared point at every join.
export function chainSelectedEdges(edges){
 if(!Array.isArray(edges))throw Error(invalid);
 const parts=Array.from(edges,(edge,i)=>{
  if(typeof edge?.closed!=='boolean'||edge.z!==undefined&&!Number.isFinite(edge.z)||
     edge.id!==undefined&&typeof edge.id!=='string'&&!Number.isFinite(edge.id))throw issue(invalid,edge?.id??i);
  return {edge,id:edge.id??i};
 });
 linkEnds(parts);
 const used=new Set(),chains=[];
 function extend(seed,end){
  const path=[];
  let port=seed.ends?.[end].mate;
  while(port&&!used.has(port.part)){
   used.add(port.part);
   path.push({part:port.part,reversed:port.end===end});
   port=port.part.ends[1-port.end].mate;
  }
  return path;
 }
 for(const seed of parts){
  if(used.has(seed))continue;
  used.add(seed);
  const after=extend(seed,1);
  const closed=seed.edge.closed||used.has(seed.ends[0].mate?.part);
  const before=closed?[]:extend(seed,0);
  const ordered=[...before.reverse(),{part:seed,reversed:false},...after];
  const chain={...seed.edge,closed,members:[]},points=[];
  for(const {part,reversed} of ordered){
   const {points:row=[],arc}=part.edge,from=Math.max(points.length-1,0);
   for(let i=points.length?1:0;i<row.length;i++)points.push(row[reversed?row.length-1-i:i].slice());
   const member={id:part.id,reversed,from,to:Math.max(0,points.length-1)};
   if(arc!==undefined)member.arc=structuredClone(arc);
   chain.members.push(member);
  }
  if(closed&&!seed.edge.closed){
   if(points.length<4)throw issue(duplicate,...ordered.map(q=>q.part.id));
   points[points.length-1]=points[0].slice();
  }
  if(points.length)chain.points=points;
  if(ordered.length>1)delete chain.arc;
  const side=chainSide(ordered,closed,points);
  if(side!==undefined)chain.side=side;
  chains.push(chain);
 }
 return chains;
}
