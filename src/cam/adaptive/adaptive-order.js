// Bound one lateral sweep at a time, never the whole job or its helix points.
// Check both the estimate and the actual offsets: floating-point addition
// can stop advancing or require more steps than the quotient predicts.
export function checkRoughingSteps(count,advances=true){
 if(!advances||!Number.isSafeInteger(count)||count>1500000)
  throw Error('A área excede o limite de cálculo. Reduza a área ou aumente o espaçamento.');
}

// Keep offset dependencies, but finish nearby independent contour branches
// before travelling across the stock for the next fragment of the same ring.
export function visitAdaptiveFronts(groups,getPosition,visit,padding=0){
 const bounds=points=>{const box=[Infinity,Infinity,-Infinity,-Infinity];for(const p of points){box[0]=Math.min(box[0],p[0]);box[1]=Math.min(box[1],p[1]);box[2]=Math.max(box[2],p[0]);box[3]=Math.max(box[3],p[1]);}return box;};
 const gap=(a,b)=>Math.hypot(Math.max(0,a[0]-b[2],b[0]-a[2]),Math.max(0,a[1]-b[3],b[1]-a[3]));
 const tasks=[];let previous=[];
 for(const group of groups){
  const current=group.fronts.filter(front=>front.points.length>1).map(front=>({front,offset:group.offset,target:group.target,box:bounds(front.points),children:[],waiting:0,index:tasks.length}));
  for(const task of current){
   let parents=previous.filter(parent=>gap(parent.box,task.box)<=Math.abs(parent.offset-task.offset)+padding);
   // No proven separate parent: preserve the previous offset's completion.
   if(!parents.length)parents=previous;
   task.waiting=parents.length;for(const parent of parents)parent.children.push(task);
   task.index=tasks.length;tasks.push(task);
  }
  if(current.length)previous=current;
 }
 const ready=tasks.filter(task=>task.waiting===0);let processed=0;
 while(ready.length){
  const position=getPosition();let chosen=0,best=Infinity;
  if(position)for(let i=0;i<ready.length;i++){
   const task=ready[i],lower=Math.hypot(Math.max(0,task.box[0]-position[0],position[0]-task.box[2]),Math.max(0,task.box[1]-position[1],position[1]-task.box[3]));
   if(lower>best)continue;
   let distance=Infinity;const points=task.front.points,closed=task.front.closed;
   if(closed){for(const p of points)distance=Math.min(distance,Math.hypot(p[0]-position[0],p[1]-position[1]));}
   else distance=Math.min(Math.hypot(points[0][0]-position[0],points[0][1]-position[1]),Math.hypot(points.at(-1)[0]-position[0],points.at(-1)[1]-position[1]));
   if(distance<best-1e-9){best=distance;chosen=i;}
  }
  const task=ready.splice(chosen,1)[0];visit(task.front,task.target);processed++;
  for(const child of task.children)if(--child.waiting===0)ready.push(child);
  task.front=null;task.children=[];
 }
 if(processed!==tasks.length)throw Error('Dependência circular na ordenação dos contornos.');
 return processed;
}
