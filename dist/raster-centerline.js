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

export function simplifyRasterStroke(points,tolerance,budget){
 const keep=new Uint8Array(points.length),stack=[[0,points.length-1]];
 keep[0]=keep[points.length-1]=1;
 while(stack.length){
  const [lo,hi]=stack.pop(),[x,y]=points[lo],dx=points[hi][0]-x,dy=points[hi][1]-y,len=dx*dx+dy*dy;
  budget.remaining-=hi-lo-1;
  if(budget.remaining<0){
   if(budget.keepOriginal)return points;
   throw Error('A linha central excede o limite de cálculo. Reduza a grade ou recorte a imagem.');
  }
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

// Probe the original ink field, not the simplified outlines. All normals come
// from the same unmodified path, so a correction cannot steer its neighbours.
function inkSampler({field,w,h,pitchX,pitchY}){
 return (x,y)=>{
  const u=x/pitchX-.5,v=h-.5-y/pitchY;
  if(u<0||u>=w-1||v<0||v>=h-1)return NaN;
  const i=Math.floor(u),j=Math.floor(v),k=i+j*w,a=u-i,b=v-j;
  return (1-b)*((1-a)*field[k]+a*field[k+1])+b*((1-a)*field[k+w]+a*field[k+w+1]);
 };
}

function recenter({points,closed,start},pixel,level,sample){
 const n=points.length-Number(closed);
 if(n<7)return points;
 let result;
 for(let i=0;i<n;i++){
  if(!i&&start!==undefined)continue;
  const reach=closed?4:Math.min(4,i,n-i-1);
  if(reach<2)continue;
  const [x,y]=points[i],[ax,ay]=points[(i+n-reach)%n],[bx,by]=points[(i+reach)%n];
  const chord=Math.hypot(bx-ax,by-ay);
  if(chord<pixel||(x-ax)*(bx-x)+(y-ay)*(by-y)<.72*Math.hypot(x-ax,y-ay)*Math.hypot(bx-x,by-y))continue;
  const nx=pixel*(ay-by)/chord,ny=pixel*(bx-ax)/chord,center=sample(x,y);
  if(!(center>=level))continue;
  function margin(sign){
   let previous=center;
   for(let d=.5;d<=14;d+=.5){
    const value=sample(x+sign*nx*d,y+sign*ny*d);
    if(!Number.isFinite(value))break;
    if(value<level)return d-.5*(level-value)/(previous-value);
    previous=value;
   }
   return NaN;
  }
  const left=margin(1),right=margin(-1),offset=(left-right)/2;
  if(!Number.isFinite(offset)||left+right<1.5||Math.abs(offset)>1.15)continue;
  const target=[x+nx*offset,y+ny*offset];
  if(sample(...target)>=level){result??=points.slice();result[i]=target;}
 }
 if(result&&closed)result[n]=result[0];
 return result??points;
}

// Reject newly created intersections, including contacts with the interior
// of another segment. Common graph endpoints share the same point objects.
function conflict(a,b,c,d){
 const turn=(p,q,r)=>(q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]);
 if(a===c||a===d||b===c||b===d){
  const p=a===c||a===d?a:b,q=p===a?b:a,r=p===c?d:c;
  return turn(p,q,r)===0&&(q[0]-p[0])*(r[0]-p[0])+(q[1]-p[1])*(r[1]-p[1])>0;
 }
 const overlaps=(j)=>Math.min(a[j],b[j])<=Math.max(c[j],d[j])&&Math.min(c[j],d[j])<=Math.max(a[j],b[j]);
 return overlaps(0)&&overlaps(1)&&turn(a,b,c)*turn(a,b,d)<=0&&turn(c,d,a)*turn(c,d,b)<=0;
}

function refineStrokes(strokes,mask,budget){
 const {pitchX,pitchY,w,level}=mask,pixel=Math.min(pitchX,pitchY),sample=inkSampler(mask);
 const error=pixel*(mask.field.some(v=>v>0&&v<255)?.24:.45);
 const bins=new Map(),stride=Math.ceil(w/8)+1;
 let work=3000000,reverted=0;
 function visit(line,fn){
  for(let i=1;i<line.length;i++){
   const a=line[i-1],b=line[i];
   const x0=Math.floor(Math.min(a[0],b[0])/(8*pitchX)),x1=Math.floor(Math.max(a[0],b[0])/(8*pitchX));
   const y0=Math.floor(Math.min(a[1],b[1])/(8*pitchY)),y1=Math.floor(Math.max(a[1],b[1])/(8*pitchY));
   for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
    if(--work<0||!fn(y*stride+x,a,b))return false;
   }
  }
  return true;
 }
 function register(line,stroke){
  return visit(line,(key,a,b)=>{
   if(!bins.has(key))bins.set(key,[]);
   bins.get(key).push({a,b,stroke});return true;
  });
 }
 // Both the original and any accepted replacement stay indexed. If a later
 // stroke falls back, every already accepted stroke is still safe.
 for(const stroke of strokes)if(!register(stroke.line,stroke))return strokes.length;
 for(const stroke of strokes){
  const adjusted=recenter(stroke,pixel,level,sample);
  if(adjusted===stroke.points)continue;
  const line=simplifyRasterStroke(adjusted,error,budget);
  if(stroke.closed&&(line.length<4||line[0]!==line.at(-1))){reverted++;continue;}
  const pending={};
  const ok=visit(line,(key,a,b)=>{
   if(a[0]===b[0]&&a[1]===b[1])return false;
   if(!bins.has(key))bins.set(key,[]);
   const bucket=bins.get(key);
   for(const other of bucket){
    if(--work<0)return false;
    if(other.stroke!==stroke&&!other.stroke.failed&&conflict(a,b,other.a,other.b))return false;
   }
   bucket.push({a,b,stroke:pending});return true;
  });
  if(ok)stroke.line=line;
  else{pending.failed=true;reverted++;}
 }
 return reverted;
}

export function skeletonizeInk(mask,spurMM=0,{adjusted=false}={}){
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
 const strokes=paths.filter(p=>!p.skip);
 for(const p of strokes)p.line=simplifyRasterStroke(p.points,tolerance,budget);
 const reverted=adjusted?refineStrokes(strokes,mask,budget):0;
 for(const p of strokes){
  const {line}=p,first=segments.length;
  for(let j=1;j<line.length;j++)if(line[j][0]!==line[j-1][0]||line[j][1]!==line[j-1][1])segments.push({a:line[j-1],b:line[j]});
  if(segments.length>40000)throw Error('O vetor excede o limite de segmentos.');
  if(segments.length>first)vectorPaths.push({first,count:segments.length-first,closed:p.closed,group:first,rule:'none'});
 }
 if(!segments.length)throw Error('Nenhuma linha central contínua. Confira as manchas isoladas e a escala.');
 return {unit:'mm',sourceFormat:'bitmap',segments,vectorPaths,removed:mask.removed,pruned,isolated,dots:isolated.length,junctions,...(adjusted?{reverted}:{})};
}
