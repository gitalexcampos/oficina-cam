// Zhang–Suen thinning, with an explicit zero border. Each half-pass reads
// one snapshot and deletes simultaneously. Only boundary pixels can change.
function thin(mask){
 const {w,h,field,level}=mask,stride=w+2,bits=new Uint8Array(stride*(h+2));
 const directions=[-stride,1-stride,1,stride+1,stride,stride-1,-1,-stride-1];
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)bits[(y+1)*stride+x+1]=Number(field[y*w+x]>=level);
 const component=new Int32Array(bits.length),queue=new Int32Array(w*h);
 let label=0;const representatives=[0];
 for(let i=stride;i<bits.length-stride;i++){
  if(!bits[i]||component[i])continue;
  let size=1;queue[0]=i;component[i]=++label;representatives.push(i);
  for(let j=0;j<size;j++)for(const d of [-stride,1,stride,-1]){
   const q=queue[j]+d;
   if(bits[q]&&!component[q]){component[q]=label;queue[size++]=q;}
  }
 }
 const boundary=new Set();
 for(let i=stride;i<bits.length-stride;i++)if(bits[i]&&directions.some(d=>!bits[i+d]))boundary.add(i);
 let changed;
 do{
  changed=false;
  for(let pass=0;pass<2;pass++){
   const drop=[];
   for(const i of boundary){
    let count=0,starts=0,prev=bits[i+directions[7]]&&component[i+directions[7]]===component[i];
    for(const d of directions){
     const bit=bits[i+d]&&component[i+d]===component[i];
     if(bit){count++;if(!prev)starts++;}prev=bit;
    }
    if(count<2||count>6||starts!==1)continue;
    const n=bits[i-stride],e=bits[i+1],s=bits[i+stride],w=bits[i-1];
    if(pass===0?n&&e&&s||e&&s&&w:n&&e&&w||n&&s&&w)continue;
    drop.push(i);
   }
   for(const i of drop){bits[i]=0;boundary.delete(i);}
   for(const i of drop)for(const d of directions)if(bits[i+d])boundary.add(i+d);
   if(drop.length)changed=true;
  }
 }while(changed);
 // A vanishing 2×2 component has no direction; report it as an isolated dot.
 const surviving=new Uint8Array(label+1);
 for(let i=0;i<bits.length;i++)if(bits[i])surviving[component[i]]=1;
 for(let id=1;id<=label;id++)if(!surviving[id])bits[representatives[id]]=1;
 return {bits,stride,directions,component};
}

function simplifyLine(points,tolerance,budget){
 const keep=new Uint8Array(points.length),stack=[[0,points.length-1]];
 keep[0]=keep[points.length-1]=1;
 while(stack.length){
  const [lo,hi]=stack.pop(),[x,y]=points[lo],dx=points[hi][0]-x,dy=points[hi][1]-y,len=dx*dx+dy*dy;
  budget.remaining-=hi-lo-1;
  if(budget.remaining<0)throw Error('A linha central excede o limite de cálculo. Reduza a grade ou recorte a imagem.');
  let best=tolerance*tolerance,idx=-1;
  for(let i=lo+1;i<hi;i++){
   const sx=points[i][0]-x,sy=points[i][1]-y,t=len?Math.min(1,Math.max(0,(sx*dx+sy*dy)/len)):0;
   const d=(sx-t*dx)**2+(sy-t*dy)**2;
   if(d>best){best=d;idx=i;}
  }
  if(idx!==-1){keep[idx]=1;stack.push([lo,idx],[idx,hi]);}
 }
 return points.filter((_,i)=>keep[i]);
}

export function skeletonizeInk(mask,spurMM=0){
 if(!Number.isFinite(spurMM)||spurMM<0)throw Error('Confira o comprimento máximo das ramificações.');
 const {w,h,pitchX,pitchY}=mask,{bits,stride,directions,component}=thin(mask);
 const adjacent=new Map();
 for(let i=stride;i<bits.length-stride;i++){
  if(!bits[i])continue;
  // Avoid a diagonal shortcut across a cardinal corner.
  const neighbors=directions.flatMap((d,k)=>{
   if(!bits[i+d]||component[i+d]!==component[i])return [];
   if(k%2&&(bits[i+directions[k-1]]||bits[i+directions[(k+1)%8]]))return [];
   return [i+d];
  });
  adjacent.set(i,neighbors);
  if(adjacent.size>150000)throw Error('O vetor excede o limite de segmentos.');
 }
 const xy=i=>[(i%stride-.5)*pitchX,(h+.5-Math.floor(i/stride))*pitchY];
 // Contract adjacent junction pixels into one node. Arcs terminate at this
 // node; no incoming branch is ever paired with an outgoing branch.
 const owner=new Map(),nodes=new Map();
 const isolated=[];let junctions=0;
 for(const [i,links] of adjacent){
  if(links.length===2||owner.has(i))continue;
  const group=[i];owner.set(i,i);
  if(links.length>2){
   junctions++;
   for(let j=0;j<group.length;j++)for(const q of adjacent.get(group[j])){
    if(adjacent.get(q).length>2&&!owner.has(q)){group.push(q);owner.set(q,i);}
   }
  }
  if(!links.length)isolated.push(xy(i));
  // Use an actual medial pixel instead of a centroid outside the ink.
  const mean=group.reduce((p,q)=>{const [x,y]=xy(q);return [p[0]+x/group.length,p[1]+y/group.length];},[0,0]);
  const distance=q=>{const [x,y]=xy(q);return (x-mean[0])**2+(y-mean[1])**2;};
  const middle=group.reduce((a,b)=>distance(a)<=distance(b)?a:b);
  nodes.set(i,{point:xy(middle),group,terminal:links.length===1});
 }
 const visited=new Set(),paths=[],key=(a,b)=>Math.min(a,b)*bits.length+Math.max(a,b);
 function walk(first,second){
  if(visited.has(key(first,second)))return;
  const start=owner.get(first),points=[nodes.get(start)?.point??xy(first)];
  let prev=first,next=second;
  for(;;){
   visited.add(key(prev,next));
   const end=owner.get(next);
   if(end!==undefined||next===first){
    points.push(nodes.get(end)?.point??xy(next));paths.push({start,end,closed:next===first||start!==undefined&&start===end,points});return;
   }
   points.push(xy(next));const links=adjacent.get(next),after=links[0]===prev?links[1]:links[0];
   prev=next;next=after;
  }
 }
 for(const [id,node] of nodes)for(const i of node.group)for(const q of adjacent.get(i))if(owner.get(q)!==id)walk(i,q);
 for(const [i,links] of adjacent)if(!owner.has(i))for(const q of links)walk(i,q);
 const degree=new Map();
 for(const p of paths)for(const id of [p.start,p.end])degree.set(id,(degree.get(id)??0)+1);
 // Keep real crossings intact. Only trim a terminal arm of a three-way fork
 // when both alternatives are substantially longer, within the user's limit.
 const lengths=new Map(),armsAt=new Map();
 for(const p of paths){
  const length=p.points.slice(1).reduce((sum,q,i)=>sum+Math.hypot(q[0]-p.points[i][0],q[1]-p.points[i][1]),0);
  lengths.set(p,length);
  for(const id of [p.start,p.end]){
   if(!armsAt.has(id))armsAt.set(id,[]);armsAt.get(id).push(p);
  }
 }
 const pruned=[];
 for(const p of paths){
  if(p.closed||nodes.get(p.start)?.terminal===nodes.get(p.end)?.terminal)continue;
  const hub=nodes.get(p.start)?.terminal?p.end:p.start,length=lengths.get(p);
  if(length>spurMM||degree.get(hub)!==3||armsAt.get(hub).some(other=>other!==p&&lengths.get(other)<length*3))continue;
  p.skip=true;pruned.push(p.points);degree.set(hub,2);
 }
 // A former fork with just two remaining arms is now one continuous stroke.
 const active=new Map();
 for(const p of paths)if(!p.skip&&!p.closed)for(const id of [p.start,p.end]){
  if(!active.has(id))active.set(id,new Set());active.get(id).add(p);
 }
 for(const [id,arms] of active){
  if(arms.size!==2||degree.get(id)!==2)continue;
  const [a,b]=arms;
  const left=a.end===id?a.points:a.points.slice().reverse(),right=b.start===id?b.points:b.points.slice().reverse();
  const start=a.end===id?a.start:a.end,end=b.start===id?b.end:b.start;
  const joined={start,end,closed:start===end,points:left.concat(right.slice(1))};
  a.skip=b.skip=true;paths.push(joined);
  for(const other of [start,end]){
   const links=active.get(other);links?.delete(a);links?.delete(b);
   if(!joined.closed)links?.add(joined);
  }
 }
 const segments=[],vectorPaths=[],budget={remaining:20000000},tolerance=.45*Math.min(pitchX,pitchY);
 for(const p of paths){
  if(p.skip)continue;
  const line=simplifyLine(p.points,tolerance,budget),first=segments.length;
  for(let j=1;j<line.length;j++)if(line[j][0]!==line[j-1][0]||line[j][1]!==line[j-1][1])segments.push({a:line[j-1],b:line[j]});
  if(segments.length>40000)throw Error('O vetor excede o limite de segmentos.');
  if(segments.length>first)vectorPaths.push({first,count:segments.length-first,closed:p.closed,group:first,rule:'none'});
 }
 if(!segments.length)throw Error('Nenhuma linha central contínua. Confira as manchas isoladas e a escala.');
 return {unit:'mm',sourceFormat:'bitmap',segments,vectorPaths,removed:mask.removed,pruned,isolated,dots:isolated.length,junctions};
}
